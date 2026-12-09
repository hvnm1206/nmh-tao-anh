"""Trạm Đóng gói NHÀ MÍT: kịch bản dạng máy viết → phim/<ma>/kich_ban.json + spec.json theo đúng định dạng Phần 1
(cùng hằng số vẽ với nha_mit_may/tay/chibi.py). Hình thiếu thì đặt vẽ một lần; vẽ xong cất vào kho nha_mit_chibi/."""
import copy, json, os, shutil
from pathlib import Path

GOC = Path(__file__).parent
REPO = GOC.parent
KHO_DIR = REPO / "nha_mit_chibi"
PC = json.loads((REPO / "phim" / "MIT-002C" / "spec.json").read_text())["phong_cach"]
NVD = "Isolated on a transparent background: no ground, no shadow, no background, no other characters."
FULL = "Full body, entire figure visible with a small margin, three-quarter view facing toward the RIGHT side of the image. "
SAME = "The SAME character as the reference (same design, colours, markings, outfit and chibi art style). "
MAY_TRANH = [[1, 1.12, -0.2, 0.2, 0, 0], [1, 1.18, 0, 0, 0, 0.1], [1, 1.2, 0, 0, 0, 0], [1, 1.1, 0.2, -0.1, 0, 0]]
X = {1: [960], 2: [700, 1300], 3: [520, 1080, 1500]}
MAX_NV_TRANH = 5  # tranh có tối đa 5 nhân vật, ai cũng kèm hình mẫu (cắt bớt mẫu = nhân vật bị vẽ thành người khác)


def kho():
    return json.loads((KHO_DIR / "kho.json").read_text())


def co_trong_kho(ten):
    return (KHO_DIR / f"{ten}.png").exists()


def anh_goc(i):
    return i  # hình gốc 'thuong' của nhân vật i luôn tên là i (mit, bo, me, khoi…)


def yeu_cau_ve(h, tg, da_co):
    """Một hình mới → mục spec.anh (prompt theo đúng mẫu đã dùng ở Phần 1)."""
    if h["loai"] == "goc":
        return {"ten": h["ten"], "size": "1024x1536", "background": "transparent", "tu": "bo",
                "prompt": "Use the reference ONLY for art style. Draw a DIFFERENT character, a chibi HUMAN: " + h["mo_ta_en"] + " " + FULL + NVD}
    if h["loai"] == "net_mat":
        cho = tg["nhan_vat"].get(h["nv"], {}).get("loai") == "cho"
        return {"ten": h["ten"], "size": "1536x1024" if cho else "1024x1536", "background": "transparent", "tu": anh_goc(h["nv"]),
                "prompt": SAME + "Now " + h["mo_ta_en"] + " " + FULL + NVD}
    if h["loai"] == "nen":
        return {"ten": h["ten"], "size": "1536x1024", "background": "opaque", "quality": "low", "tu": "sanh_c",
                "prompt": "Use the reference ONLY for art style. EMPTY background plate, absolutely NO people and NO animals: " + h["mo_ta_en"]
                          + " The lower-middle is open floor. Eye-level, wide shot."}
    nv = [h["nv"]] if isinstance(h.get("nv"), str) else (h.get("nv") or [])
    tu = [anh_goc(i) for i in nv][:MAX_NV_TRANH] + ([h["nen"]] if h.get("nen") and h["nen"] in da_co else [])  # mọi nhân vật có mặt đều kèm hình mẫu
    return {"ten": h["ten"], "size": "1536x1024", "background": "opaque", "tu": tu or ["mit"],
            "prompt": "Single full-frame illustration of ONE frozen moment in ONE single panel (NOT a comic page, no panels, no grid, no split "
                      "screen), in the SAME chibi art style, the SAME characters (same faces, hair, glasses, outfits) and places as the references: "
                      + h["mo_ta_en"] + " Facial expressions exactly as described. No text."}


def dong_goi(ma, kb, tg, ve_truoc, bang_truoc=None):
    """kb: kịch bản máy viết (đã qua kiểm). ve_truoc: tên các hình đã đặt vẽ ở tập trước trong cùng phần (sẽ có trong kho lúc tập này chạy).
    Trả (tên các hình tập này phải vẽ, mô tả kho cần thêm)."""
    K = kho(); m = {c["id"]: f"l{i + 1:02d}" for i, c in enumerate(kb["cau"])}
    loi = {}
    for c in kb["cau"]:
        d = {"ai": c["ai"], "chu": c["chu"].strip()}
        if c["ai"] in ("mit", "vong"):
            d["long"] = True
        if c.get("rung"):
            d["rung"] = True
        loi[m[c["id"]]] = d
    can_ve, them_kho = [], {"nhan_vat": {}, "nen": [], "tranh": [], "mo_ta": {}}
    co = lambda t: co_trong_kho(t) or t in ve_truoc
    # nhân vật xuất hiện trong cảnh nhân vật hoặc trong tranh mới
    dung_nv = {n["id"] for cn in kb["canh"] if cn["kieu"] == "nv" for n in cn["nv"]}
    for h in kb.get("hinh_moi") or []:
        if h["loai"] == "tranh":
            dung_nv |= set([h["nv"]] if isinstance(h.get("nv"), str) else h.get("nv") or [])
        if h["loai"] == "net_mat":
            dung_nv.add(h["nv"])
    for i in sorted(dung_nv):  # hình gốc nhân vật chưa có thì vẽ trước tiên
        if not co(anh_goc(i)):
            can_ve.append({"ten": anh_goc(i), "loai": "goc", "mo_ta_en": tg["nhan_vat"][i]["ngoai_hinh_en"]})
            them_kho["nhan_vat"].setdefault(i, {})["thuong"] = anh_goc(i)
            them_kho["mo_ta"][anh_goc(i)] = tg["nhan_vat"][i]["ten"] + " dáng bình thường"
    thu_tu = {"net_mat": 1, "nen": 2, "tranh": 3}
    for h in sorted(kb.get("hinh_moi") or [], key=lambda h: thu_tu[h["loai"]]):
        if co(h["ten"]):
            continue
        can_ve.append(h); them_kho["mo_ta"][h["ten"]] = h.get("mo_ta_en", "")
        if h["loai"] == "net_mat":
            them_kho["nhan_vat"].setdefault(h["nv"], {})[h["bieu"]] = h["ten"]
        else:
            them_kho[h["loai"]].append(h["ten"])
    # bảng nét mặt của tập: kho + hình mới
    bang = {i: {**K["nhan_vat"].get(i, {}), **(bang_truoc or {}).get(i, {})} for i in dung_nv}  # kho + hình đã đặt vẽ ở tập trước cùng phần
    for i, d in them_kho["nhan_vat"].items():
        bang.setdefault(i, {}).update(d)
    for h in (kb.get("hinh_moi") or []):
        if h["loai"] == "net_mat":
            bang.setdefault(h["nv"], {})[h["bieu"]] = h["ten"]
    canh, nv_kb, tranh_i = [], {}, 0
    for cn in kb["canh"]:
        ds = [m[x] for x in cn["cau"]]
        if cn["kieu"] == "tranh":
            canh.append({"kieu": "tranh", "anh": cn["anh"], "loi": ds, "may": MAY_TRANH[tranh_i % len(MAY_TRANH)], "hieu_ung": ["nang"]}); tranh_i += 1
            continue
        nvs = []
        for k, n in enumerate(cn["nv"]):
            i = n["id"]; dung = {n.get("bieu") or "thuong", "thuong"} | set((n.get("doi") or {}).values())
            nv_kb.setdefault(i, {}).update({b: [bang[i][b], None, None] for b in dung})
            v = {"id": i, "x": X[len(cn["nv"])][k], "h": tg["nhan_vat"][i]["h"], "huong": "phai",
                 "dong": [{"luc": m[d["cau"]], "kieu": d["kieu"], "tre": 0.15} for d in n.get("dong") or []]}
            if n.get("bieu") and n["bieu"] != "thuong":
                v["bieu"] = n["bieu"]
            if n.get("doi"):
                v["doi"] = {m[c]: b for c, b in n["doi"].items()}
            nvs.append(v)
        canh.append({"kieu": "nv", "nen": cn["nen"], "loi": ds, "nv": nvs, "hieu_ung": []})
    ghi(ma, kb["ten"], loi, canh, nv_kb, tg, [yeu_cau_ve(h, tg, {x["ten"] for x in can_ve} | set(ve_truoc) | set(K["canh"]["nen"])) for h in can_ve])
    return [h["ten"] for h in can_ve], them_kho


def ghi(ma, ten, loi, canh, nv_kb, tg, anh_moi):
    moi = {a["ten"] for a in anh_moi}
    can = {f for d in nv_kb.values() for v in d.values() for f in [v[0]]} | {c.get("anh") or c.get("nen") for c in canh}
    can |= {t for a in anh_moi for t in ([a["tu"]] if isinstance(a.get("tu"), str) else a.get("tu", []))}
    kb = {"ten": ten, "toc_do": 1, "kenh": tg["kenh"], "nv": nv_kb, "loi": loi, "canh": canh, "mo_dau": {"loi": "l01"}, "khong_bong_doc": True}
    giong = [{"ten": k, "ai": v["ai"], "text": v["chu"], "google": {"toc_do": 1, "cao_do": 1, **tg["giong"][v["ai"]]}} for k, v in loi.items()]
    d = REPO / "phim" / ma; d.mkdir(parents=True, exist_ok=True)
    (d / "kich_ban.json").write_text(json.dumps(kb, ensure_ascii=False, indent=1))
    (d / "spec.json").write_text(json.dumps({"phong_cach": PC, "kho": {"thu_muc": "nha_mit_chibi", "anh": sorted(can - moi)}, "anh": anh_moi, "giong": giong},
                                            ensure_ascii=False, indent=1))


def cat_kho(ma, them_kho):
    """Sau khi tai_san xong: chép hình mới vào nha_mit_chibi/ và ghi danh mục kho.json. Trả danh sách hình đã cất."""
    K = kho(); da = []
    ts = REPO / "phim" / ma / "tai_san"
    def chep(t):
        if (ts / f"{t}.png").exists() and not co_trong_kho(t):
            shutil.copy(ts / f"{t}.png", KHO_DIR / f"{t}.png")
        if co_trong_kho(t):
            da.append(t); return True
    for i, d in them_kho["nhan_vat"].items():
        for b, t in d.items():
            if chep(t):
                K["nhan_vat"].setdefault(i, {})[b] = t
    for loai in ("nen", "tranh"):
        for t in them_kho[loai]:
            if chep(t) and t not in K["canh"][loai]:
                K["canh"][loai].append(t)
    K.setdefault("mo_ta", {}).update({t: m for t, m in them_kho.get("mo_ta", {}).items() if t in da})
    (KHO_DIR / "kho.json").write_text(json.dumps(K, ensure_ascii=False, indent=1))
    return da


def ghep_phan(ma_phan, ten, ds_ma, tg):
    """Ghép 3 tập thành 1 phần (như seg.py của Phần 1): đánh số lại câu, giữ nguyên cảnh, thêm 'Còn tiếp…'.
    Chép sẵn giọng của từng tập sang để không tốn tiền đọc lại."""
    loi, canh, nv_kb, n, doi_ten = {}, [], {}, 0, {}
    for ma in ds_ma:
        k = json.loads((REPO / "phim" / ma / "kich_ban.json").read_text()); m = {}
        for i, b in k["nv"].items():
            nv_kb.setdefault(i, {}).update(b)
        for old, v in k["loi"].items():
            n += 1; m[old] = f"l{n:02d}"; loi[m[old]] = v; doi_ten[m[old]] = (ma, old)
        for c in k["canh"]:
            c = copy.deepcopy(c); c["loi"] = [m[x] for x in c["loi"]]
            for v in c.get("nv", []):
                v["dong"] = [{**d, "luc": m[d["luc"]]} for d in v["dong"]]
                if "doi" in v:
                    v["doi"] = {m[a]: b for a, b in v["doi"].items()}
            canh.append(c)
    if not loi[f"l{n:02d}"]["chu"].rstrip(" .…").endswith("Còn tiếp"):  # tập cuối chưa tự kết bằng câu chốt phần thì thêm
        n += 1; loi[f"l{n:02d}"] = {"ai": "ke", "chu": "Còn tiếp…"}; canh[-1]["loi"].append(f"l{n:02d}")
    ghi(ma_phan, ten, loi, canh, nv_kb, tg, [])
    ts = REPO / "phim" / ma_phan / "tai_san"; ts.mkdir(exist_ok=True)
    for moi, (ma, old) in doi_ten.items():
        f = REPO / "phim" / ma / "tai_san" / f"{old}.wav"
        if f.exists():
            shutil.copy(f, ts / f"{moi}.wav")
