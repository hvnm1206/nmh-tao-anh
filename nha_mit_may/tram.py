"""Các trạm sinh truyện NHÀ MÍT: Lập phần → Viết tập → Kiểm (luật máy + GPT chấm).
Không chứa tình huống, câu thoại hay ví dụ truyện nào: mọi nội dung đến từ the_gioi.json, nang_luc.json, so.json và kho hình."""
import json, os, re, time, urllib.request
from pathlib import Path

GOC = Path(__file__).parent
REPO = GOC.parent
MO_HINH_LAP = os.environ.get("MO_HINH_LAP", "gpt-5.4")   # 'manh_nhat' = model GPT-5 mới nhất tài khoản có (anh Hải duyệt 09/12/2026)
MO_HINH_VIET = os.environ.get("MO_HINH_VIET", "gpt-5.4")
MO_HINH_CHAM = os.environ.get("MO_HINH_CHAM", "gpt-4.1")
GIA = {"gpt-4.1": (2.0, 8.0), "gpt-4.1-mini": (0.4, 1.6), "gpt-5": (1.25, 10.0), "gpt-5-mini": (0.25, 2.0), "gpt-5.1": (1.25, 10.0),
       "gpt-5.2": (1.75, 14.0), "gpt-5.4": (2.5, 15.0), "gpt-5.5": (5.0, 30.0)}  # giá niêm yết OpenAI (kiểm 09/12/2026)
GIA_KHONG_RO = (5.0, 20.0)  # model chưa có giá trong bảng: tính cao để chốt an toàn không bị hụt; nhật ký ghi rõ là ước  # USD / 1 triệu token (vào, ra)
CHOT_AN_TOAN_USD = float(os.environ.get("CHOT_AN_TOAN_USD", "3"))  # chống lỗi lặp: 1 lượt vượt mức này thì dừng (không phải ngân sách)
CHI = {"gpt": 0.0, "anh_giong": 0.0}
DUNG = set()


class DungLai(Exception):
    pass


def tong_chi():
    return round(CHI["gpt"] + CHI["anh_giong"], 4)


def kiem_chot():
    if tong_chi() > CHOT_AN_TOAN_USD:
        raise DungLai(f"Chốt an toàn: lượt này đã tốn {tong_chi()} USD > {CHOT_AN_TOAN_USD} USD — dừng để kiểm lỗi")


_DS_MO_HINH = None


def chon_mo_hinh(ten):
    """'manh_nhat' → model gpt-5.x mới nhất có trong danh sách thật của tài khoản (không đoán tên)."""
    global _DS_MO_HINH
    if ten != "manh_nhat":
        return ten
    if _DS_MO_HINH is None:
        req = urllib.request.Request("https://api.openai.com/v1/models", headers={"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]})
        with urllib.request.urlopen(req, timeout=60) as r:
            _DS_MO_HINH = sorted(m["id"] for m in json.loads(r.read())["data"])
        print("model GPT tài khoản có:", [m for m in _DS_MO_HINH if m.startswith("gpt-")], flush=True)
    ung = [m for m in _DS_MO_HINH if re.fullmatch(r"gpt-5(\.\d+)?", m)]
    chon = max(ung, key=lambda m: [int(x) for x in re.findall(r"\d+", m)]) if ung else "gpt-4.1"
    return chon


def goi(model, he_thong, nguoi_dung, nhiet=0.8, suy_luan=None):
    kiem_chot()
    model = chon_mo_hinh(model)
    body = {"model": model, "response_format": {"type": "json_object"},
            "messages": [{"role": "system", "content": he_thong}, {"role": "user", "content": nguoi_dung}]}
    if model.startswith("gpt-5"):
        body["reasoning_effort"] = suy_luan or os.environ.get("MUC_SUY_LUAN", "medium")  # model suy luận không nhận temperature
    else:
        body["temperature"] = nhiet
    for lan in range(3):
        try:
            req = urllib.request.Request("https://api.openai.com/v1/chat/completions", json.dumps(body).encode(),
                                         {"Content-Type": "application/json", "Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]})
            with urllib.request.urlopen(req, timeout=900) as r:
                d = json.loads(r.read())
            u = d.get("usage", {}); pin, pout = GIA.get(model, GIA_KHONG_RO)
            DUNG.add(model)
            CHI["gpt"] += u.get("prompt_tokens", 0) / 1e6 * pin + u.get("completion_tokens", 0) / 1e6 * pout
            return json.loads(d["choices"][0]["message"]["content"])
        except Exception:
            if lan == 2:
                raise
            time.sleep(5 * (lan + 1))


# ---------- dữ liệu ----------
def doc(p):
    return json.loads(Path(p).read_text())


def the_gioi(so):
    tg = doc(GOC / "the_gioi.json")
    for i, n in so.get("nhan_vat_moi", {}).items():  # nhân vật do máy thêm ở các phần trước
        tg["nhan_vat"][i] = n
        tg["giong"][i] = n["giong"]
    return tg


def kho_hinh():
    return doc(REPO / "nha_mit_chibi" / "kho.json")


def dong_tac_hop_le():
    """Đọc danh sách động tác máy dựng thật sự hỗ trợ (không chép tay)."""
    t = (REPO / "may_2d" / "trang.html").read_text(encoding="utf-8")
    return sorted(set(re.findall(r"k === '([a-z_]+)'", t)))


def mo_ta_kho(tg, kho):
    mt = kho.get("mo_ta", {})
    nv = {i: {"ten": tg["nhan_vat"][i]["ten"], "net_mat_co_san": {b: mt.get(f, "") for b, f in kho["nhan_vat"].get(i, {}).items()}} for i in tg["nhan_vat"]}
    return {"nhan_vat": nv, "nen_co_san": {f: mt.get(f, "") for f in kho["canh"]["nen"]},
            "tranh_co_san": {f: mt.get(f, "") for f in kho["canh"]["tranh"]},
            "ghi_chu": "Mỗi hình vẽ đúng một tư thế/khoảnh khắc như mô tả; chỉ dùng hình khi cảnh khớp mô tả. 'thuong' là dáng mặc định."}


# ---------- Trạm Lập phần ----------
def lap_phan(so, ngay):
    tg = the_gioi(so); nl = doc(GOC / "nang_luc.json")["muc"]
    he = (
        "Bạn là biên kịch trưởng kiêm người giữ mạch của series phim ngắn chibi tiếng Việt '" + tg["ten"] + "'. "
        "Bạn tự sáng tạo toàn bộ; không ai viết hộ. Lập kế hoạch cho PHẦN tiếp theo: đúng 3 tập liền mạch, ghép lại thành một đoạn trọn vẹn "
        "khoảng 2 phút (tập 1 mở xung đột, tập 2 đẩy lên căng nhất, tập 3 gỡ xong một nút nhỏ rồi kết lửng mở sang phần sau). "
        "Bắt buộc: mỗi tập đi đủ 'logic_tap'; năng lực chó chỉ lấy theo id có trong kho năng lực, dùng đúng 'su_that' và không vượt 'gioi_han'; "
        "không lặp lại cặp (người gặp bế tắc, năng lực) đã có trong 'da_dung'; bế tắc phải là chuyện đời thường có thật, hợp thời điểm trong năm theo ngày hôm nay; "
        "đẩy 'mach_mua' tiến đúng một bước; nối tiếp các móc đang mở; giới thiệu dần nhân vật chưa xuất hiện khi hợp lý. "
        "Được thêm tối đa 1 nhân vật mới (cư dân hoặc người quanh tòa nhà) nếu thật cần — phải mô tả ngoại hình bằng tiếng Anh để vẽ chibi. "
        "Chỉ trả JSON đúng mẫu.")
    mau = {"ten_phan": "tên ngắn, gợi tò mò", "y_tuong": "2-3 câu: phần này nói điều gì thật về chó, người xem sẽ thương chó hơn ở điểm nào",
           "tap": [{"so": 1, "nguoi_be_tac": "id nhân vật", "be_tac": "...", "nang_luc_id": "id trong kho năng lực",
                    "mit_phat_hien": "Mít nhận ra bằng giác quan/bản năng nào, cụ thể", "mit_bi_hieu_lam": "...", "mit_ra_tay": "Mít (và vòng nếu cần) chủ động làm gì để gỡ bế tắc — bế tắc không được tự hết nhờ người khác hay ngẫu nhiên",
                    "cong_cu_vong": "vòng giúp thế nào (hoặc 'chưa dùng')", "cu_lat": "...", "ket_lung": "..."}],
           "nhan_vat_moi": [{"id": "chữ thường không dấu", "ten": "...", "gioi": "nam|nu", "tuoi": 0, "mo_ta": "...", "ngoai_hinh_en": "..."}],
           "thay_doi_quan_he": [{"nguoi": "id", "quan_he_moi": "..."}],
           "cong_cu_vong_moi": ["khả năng mới của vòng lộ ra trong phần này (nếu có)"],
           "moc_mo_sau": ["các móc còn mở sau phần này"], "mach_mua_sau": "mạch mùa sau phần này"}
    nd = json.dumps({"hom_nay": ngay, "the_gioi": tg, "kho_nang_luc": [{k: m[k] for k in ("id", "ten", "su_that", "gioi_han")} for m in nl],
                     "so_nhan_qua": {k: so[k] for k in ("tom_tat_phan", "nguoi", "da_dung", "cong_cu_vong_da_mo", "moc_mo", "mach_mua")},
                     "mau_tra_ve": mau}, ensure_ascii=False)
    kh = goi(MO_HINH_LAP, he, nd, 0.9)
    ids = {m["id"] for m in nl}
    loi = [f"tập {t.get('so')}: nang_luc_id '{t.get('nang_luc_id')}' không có trong kho" for t in kh.get("tap", []) if t.get("nang_luc_id") not in ids]
    if len(kh.get("tap", [])) != 3:
        loi.append("phải đúng 3 tập")
    if len(kh.get("nhan_vat_moi") or []) > 1:
        loi.append("tối đa 1 nhân vật mới")
    return kh, loi


# ---------- Trạm Viết ----------
MAU_TAP = {
    "ten": "tên tập ngắn",
    "tom_tat": "2-3 câu tóm tắt để ghi sổ",
    "cau": [{"id": "c1", "ai": "id người nói: ke | mit | vong | la | id nhân vật", "chu": "câu thoại", "rung": False}],
    "canh": [
        {"kieu": "nv", "nen": "tên nền", "cau": ["c1", "c2"],
         "nv": [{"id": "id nhân vật có mặt (tối đa 3)", "bieu": "KHÓA nét mặt lúc vào cảnh (một khóa trong net_mat_co_san của nhân vật, hoặc 'bieu' của hinh_moi; không phải tên file)",
                 "doi": {"c2": "KHÓA nét mặt đổi sang tại câu c2"},
                 "dong": [{"cau": "c1", "kieu": "một động tác THÂN NGƯỜI trong dong_tac_cho_phep (nét mặt không phải động tác)"}]}]},
        {"kieu": "tranh", "anh": "tên tranh", "cau": ["c3"]}],
    "hinh_moi": [
        {"ten": "tên file mới, chữ thường không dấu, nối bằng _", "loai": "net_mat | nen | tranh",
         "nv": "id nhân vật (net_mat) hoặc danh sách id nhân vật có trong tranh (tranh)", "bieu": "tên nét mặt (net_mat)",
         "nen": "tên nền làm tham chiếu (tranh, không bắt buộc)", "mo_ta_en": "mô tả bằng tiếng Anh để vẽ"}]}


def viet_tap(so, ke_hoach, so_tap, cac_tap_truoc, gop_y=None, ban_truoc=None):
    tg = the_gioi(so); kho = kho_hinh(); nl = {m["id"]: m for m in doc(GOC / "nang_luc.json")["muc"]}
    t = ke_hoach["tap"][so_tap - 1]
    he = (
        "Bạn là biên kịch series phim ngắn chibi tiếng Việt '" + tg["ten"] + "'. Viết kịch bản MỘT tập theo kế hoạch được giao. "
        "Yêu cầu: " + tg["nhip"] + " " + tg["hinh_thuc"] + " "
        "Câu thoại tối đa 20 chữ, tự nhiên như người Hà Nội nói. Câu đầu tiên phải vào thẳng xung đột/nghi vấn. "
        "Điều về chó phải hiện ra qua hành động và tiếng lòng của Mít, đúng sự thật khoa học được giao, không giảng giải, không nêu tên nghiên cứu. "
        "Mít không bao giờ nói với người; người không bao giờ nghe thấy Mít hay vòng. "
        "Cảnh: dùng nền/tranh/nét mặt có sẵn trong kho; chỉ khi thật cần mới thêm vào 'hinh_moi' (tối đa 4 hình mỗi tập; nét mặt mới chỉ cho nhân vật). "
        "Cảnh 'nv' là cảnh nhân vật đứng trên nền; cảnh 'tranh' là một khung minh họa toàn cảnh (dùng cho khoảnh khắc đặc biệt, cận cảnh, ban đêm…). "
        "Trường 'chu' là đúng lời được đọc thành tiếng: tuyệt đối không viết lời dẫn, hành động hay chú thích trong ngoặc; hành động thể hiện bằng nét mặt (bieu/doi), động tác (dong) hoặc một câu kể ngắn của ke. "
        "Vòng chỉ nói với Mít (xưng hô với Mít), không bao giờ nói với người. Bước 4 bắt buộc: chính Mít chủ động ra tay gỡ bế tắc. "
        "Mọi câu phải nằm trong đúng một cảnh, theo đúng thứ tự. Động tác chỉ chọn trong danh sách cho phép. "
        "Nhân vật chưa có hình vẫn được dùng: máy sẽ tự vẽ hình gốc 'thuong'; nét mặt khác 'thuong' của họ thì phải khai trong hinh_moi. "
        "Chỉ trả JSON đúng mẫu.")
    nd = {"ke_hoach_phan": {k: ke_hoach[k] for k in ("ten_phan", "y_tuong")}, "tap_nay": t, "so_tap_trong_phan": f"{so_tap}/3",
          "nang_luc_dung": nl.get(t.get("nang_luc_id")), "nhan_vat": tg["nhan_vat"], "vong": tg["vong"],
          "nhan_vat_moi_cua_phan": ke_hoach.get("nhan_vat_moi") or [],
          "cac_tap_truoc_trong_phan": cac_tap_truoc, "kho_hinh": mo_ta_kho(tg, kho), "dong_tac_cho_phep": dong_tac_hop_le(),
          "mau_tra_ve": MAU_TAP}
    if gop_y:
        nd["ban_truoc"] = ban_truoc
        nd["ban_truoc_bi_tra_lai_vi"] = gop_y
        nd["yeu_cau_sua"] = "Sửa đúng các lỗi trên trong ban_truoc, giữ nguyên những phần đã ổn; trả lại TOÀN BỘ kịch bản theo mẫu."
    return goi(MO_HINH_VIET, he, json.dumps(nd, ensure_ascii=False), 0.85)


# ---------- Trạm Kiểm ----------
def kiem_luat(kb, nv_hop_le, giong_hop_le, kho, hinh_moi_truoc, max_hinh=4, so_cau=(7, 14)):
    """Kiểm bằng luật máy: những lỗi làm hỏng dựng phim hoặc sai định dạng."""
    loi = []; dt = set(dong_tac_hop_le())
    cau = kb.get("cau") or []; ids = [c.get("id") for c in cau]
    if not so_cau[0] <= len(cau) <= so_cau[1]:
        loi.append(f"tập có {len(cau)} câu, cần {so_cau[0]}–{so_cau[1]}")
    for c in cau:
        if c.get("ai") not in giong_hop_le:
            loi.append(f"{c.get('id')}: người nói '{c.get('ai')}' không hợp lệ")
        if len((c.get("chu") or "").split()) > 22:
            loi.append(f"{c.get('id')}: câu quá dài ({len(c['chu'].split())} chữ)")
        if re.search(r"[()\[\]*]", c.get("chu") or ""):
            loi.append(f"{c.get('id')}: có lời dẫn/chú thích trong ngoặc — máy đọc sẽ đọc thành tiếng; bỏ ra, thể hiện bằng nét mặt/động tác/câu kể")
        if not (c.get("chu") or "").strip():
            loi.append(f"{c.get('id')}: câu rỗng")
    thu_tu = [x for cn in kb.get("canh") or [] for x in cn.get("cau") or []]
    if thu_tu != ids:
        loi.append("các cảnh phải chứa đủ mọi câu, mỗi câu một lần, đúng thứ tự")
    hm = {h.get("ten"): h for h in kb.get("hinh_moi") or []}
    if len(hm) > max_hinh:
        loi.append(f"quá {max_hinh} hình mới")
    net = {i: set(d) for i, d in kho["nhan_vat"].items()}
    for h in list(hinh_moi_truoc) + list(hm.values()):
        if h.get("loai") == "net_mat":
            net.setdefault(h.get("nv"), set()).add(h.get("bieu"))
    for i in nv_hop_le:
        net.setdefault(i, set()).add("thuong")
    nen = set(kho["canh"]["nen"]) | {h["ten"] for h in list(hinh_moi_truoc) + list(hm.values()) if h.get("loai") == "nen"}
    tranh = set(kho["canh"]["tranh"]) | {h["ten"] for h in list(hinh_moi_truoc) + list(hm.values()) if h.get("loai") == "tranh"}
    for h in hm.values():
        if h.get("loai") not in ("net_mat", "nen", "tranh"):
            loi.append(f"hình mới {h.get('ten')}: loại không hợp lệ")
        if not re.fullmatch(r"[a-z0-9_]{3,40}", h.get("ten") or ""):
            loi.append(f"hình mới '{h.get('ten')}': tên phải chữ thường không dấu")
        if h.get("loai") == "net_mat" and h.get("nv") not in nv_hop_le:
            loi.append(f"hình mới {h.get('ten')}: nhân vật '{h.get('nv')}' không có")
        if h.get("loai") == "tranh":
            for i in ([h.get("nv")] if isinstance(h.get("nv"), str) else h.get("nv") or []):
                if i not in nv_hop_le:
                    loi.append(f"tranh {h.get('ten')}: nhân vật '{i}' không có")
    for cn in kb.get("canh") or []:
        if cn.get("kieu") == "nv":
            if cn.get("nen") not in nen:
                loi.append(f"nền '{cn.get('nen')}' không có trong kho hay hình mới")
            if not 1 <= len(cn.get("nv") or []) <= 3:
                loi.append("cảnh nhân vật cần 1–3 nhân vật")
            for n in cn.get("nv") or []:
                if n.get("id") not in nv_hop_le:
                    loi.append(f"nhân vật '{n.get('id')}' không có"); continue
                for b in [n.get("bieu") or "thuong"] + list((n.get("doi") or {}).values()):
                    if b not in net.get(n["id"], set()):
                        loi.append(f"{n['id']}: nét mặt '{b}' chưa có, phải khai trong hinh_moi")
                for c in (n.get("doi") or {}):
                    if c not in cn.get("cau", []):
                        loi.append(f"{n['id']}: đổi nét mặt ở câu {c} không thuộc cảnh")
                for d in n.get("dong") or []:
                    if d.get("kieu") not in dt:
                        loi.append(f"động tác '{d.get('kieu')}' không hỗ trợ")
                    if d.get("cau") not in cn.get("cau", []):
                        loi.append(f"{n['id']}: động tác ở câu {d.get('cau')} không thuộc cảnh")
        elif cn.get("kieu") == "tranh":
            if cn.get("anh") not in tranh:
                loi.append(f"tranh '{cn.get('anh')}' không có trong kho hay hình mới")
        else:
            loi.append(f"kiểu cảnh '{cn.get('kieu')}' không hợp lệ")
    return loi


def cham(so, ke_hoach, so_tap, kb):
    tg = the_gioi(so); nl = {m["id"]: m for m in doc(GOC / "nang_luc.json")["muc"]}
    t = ke_hoach["tap"][so_tap - 1]
    tc = ["đi đủ 5 bước của logic_tap, đặc biệt bước 4: chính Mít chủ động ra tay gỡ bế tắc (không phải người khác hay ngẫu nhiên gỡ hộ)",
          "câu đầu vào thẳng xung đột/nghi vấn", "có cú lật giữa tập", "kết lửng, khiến người xem muốn xem tiếp",
          "điều về chó đúng 'su_that', không vượt 'gioi_han', hiện qua hành động/tiếng lòng của Mít, không giảng",
          "Mít không nói với người; vòng chỉ nói với Mít; người không nghe thấy hai bên",
          "thoại tự nhiên, ngắn, đúng tính cách; không có câu vô nghĩa hay mâu thuẫn tình huống",
          "hình/nét mặt chọn khớp với tình huống câu đó (hình có sẵn: xem mô tả trong kho_hinh; hình trong kich_ban.hinh_moi: xem mo_ta_en)",
          "khớp kế hoạch tập, nối được các tập trước", "không có lời bình/bài học nói thẳng"]
    he = ("Bạn là biên tập viên khắt khe của series '" + tg["ten"] + "', bảo vệ chất lượng như phim chiếu thật. "
          "Chấm TỪNG tiêu chí là đạt hay không, nêu câu cụ thể vi phạm. Một tiêu chí không đạt là cả kịch bản không đạt. "
          "Lưu ý: các hình khai trong kich_ban.hinh_moi sẽ được máy vẽ mới trước khi dựng — dùng chúng là HỢP LỆ; việc hình có tồn tại hay không đã được máy kiểm riêng, không chấm điều đó. "
          "Trả JSON: {\"tieu_chi\": [{\"tieu_chi\": \"...\", \"dat\": true|false, \"vi_sao\": \"...\"}], \"diem\": 1-10, \"loi\": [\"lỗi cụ thể để sửa\"]}")
    nd = {"the_gioi": {k: tg[k] for k in ("muc_dich", "logic_tap", "nhip", "hinh_thuc")}, "nhan_vat": tg["nhan_vat"],
          "ke_hoach_tap": t, "nang_luc": nl.get(t.get("nang_luc_id")), "kho_hinh": mo_ta_kho(tg, kho_hinh()), "tieu_chi": tc, "kich_ban": kb}
    r = goi(MO_HINH_CHAM, he, json.dumps(nd, ensure_ascii=False), 0.2)
    r["dat"] = bool(r.get("tieu_chi")) and all(x.get("dat") for x in r["tieu_chi"])
    if not r["dat"] and not r.get("loi"):
        r["loi"] = [x.get("tieu_chi", "") + ": " + x.get("vi_sao", "") for x in r.get("tieu_chi", []) if not x.get("dat")]
    return r
