import json, os, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PC = json.load(open(f"{R}/phim/MIT-002C/spec.json"))["phong_cach"]
KENH = {"ten": "Nhà Mít", "ban_quyen": "© 2026 Phạm Hải · NHÀ MÍT"}
NVD = "Isolated on a transparent background: no ground, no shadow, no background, no other characters."
FULL = "Full body, entire figure visible with a small margin, three-quarter view facing toward the RIGHT side of the image. "
SAME = "The SAME character as the reference (same design, colours, markings, outfit and chibi art style). "
G = {"ke": {"giong": "Sulafat"}, "bo": {"giong": "Charon", "hz": 118}, "bac_tu": {"giong": "Algenib"}, "me": {"giong": "Kore"},
     "mit": {"giong": "Leda", "toc_do": 1.03, "hz": 285}, "vong": {"giong": "Despina"}, "la": {"giong": "Rasalgethi"}}
NV = {"mit": {"thuong": "mit", "ngui": "mit_ngui", "lo": "mit_lo", "can": "mit_can", "vui": "mit_vui", "sua": "mit_sua"},
      "bo": {"thuong": "bo", "hoang": "bo_hoang", "dt": "bo_dt"}, "bac_tu": {"thuong": "bac_tu", "met": "bac_tu_met", "diu": "bac_tu_diu"},
      "me": {"thuong": "me", "lo": "me_lo"}}
def L(ai, chu, **k): return {"ai": ai, "chu": chu, **k}
def nv(i, x, h, dong=(), **k): return {"id": i, "x": x, "h": h, "huong": "phai", "dong": [{"luc": a, "kieu": b, "tre": c} for a, b, c in dong], **k}
def tranh(anh, loi, may): return {"kieu": "tranh", "anh": anh, "loi": loi, "may": may, "hieu_ung": ["nang"]}
def dong_goi(ma, ten, loi, canh, anh_moi, mo="l01", khong_bong=True):
    ids = {n["id"] for c in canh if c["kieu"] == "nv" for n in c["nv"]}
    nvk = {i: {b: [f, None, None] for b, f in NV[i].items()} for i in ids}
    can = {f for i in ids for f in NV[i].values()} | {c.get("anh") or c.get("nen") for c in canh}
    moi = {a["ten"] for a in anh_moi}
    can |= {t for a in anh_moi for t in ([a["tu"]] if isinstance(a.get("tu"), str) else a.get("tu", []))}
    kho = sorted(x for x in can if x not in moi and os.path.exists(f"{R}/nha_mit_chibi/{x}.png"))
    thieu = sorted(x for x in can if x not in moi and x not in kho)
    nvk = {i: {b: v for b, v in d.items() if v[0] in moi or v[0] in kho} for i, d in nvk.items()}
    kb = {"ten": ten, "toc_do": 1, "kenh": KENH, "nv": nvk, "loi": loi, "canh": canh, "mo_dau": {"loi": mo}, "khong_bong_doc": khong_bong}
    giong = [{"ten": k, "ai": v["ai"], "text": v["chu"], "google": {"toc_do": 1, "cao_do": 1, **G[v["ai"]]}} for k, v in loi.items()]
    os.makedirs(f"{R}/phim/{ma}", exist_ok=True)
    json.dump(kb, open(f"{R}/phim/{ma}/kich_ban.json", "w"), ensure_ascii=False, indent=1)
    json.dump({"phong_cach": PC, "kho": {"thu_muc": "nha_mit_chibi", "anh": kho}, "anh": anh_moi, "giong": giong}, open(f"{R}/phim/{ma}/spec.json", "w"), ensure_ascii=False, indent=1)
    print(ma, len(loi), "câu, vẽ mới:", sorted(moi), "kho:", kho, "THIẾU:" if thieu else "", thieu or "")
