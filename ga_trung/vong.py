"""Vòng sinh tập ở mức chuỗi sự kiện (GĐ2 bước 3). Trạm 2,3,4,5,6,7 + ghi hệ quả + di chuyển vùng.
Mọi prompt chỉ chứa cấu trúc; nội dung lấy từ gene và kho."""
import json, statistics
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from core import goi, MODEL_SANG_TAO as M4, MODEL_RE as MINI
import tram1_the_gioi as T1

J = lambda x: json.dumps(x, ensure_ascii=False)


# ---------- Trạm 2: lát cắt (code, không AI) ----------
def lat_cat(kho, so_su_kien=6, so_tuyen=6):
    doan = kho.lay("doan")[0]
    vung = next(v for v in kho.lay("vung") if v["id"] == doan["vi_tri"])
    cds = [c for c in kho.lay("cong_dong") if c["vung"] == vung["id"]]
    nvs = [n for n in kho.lay("nhan_vat") if n.get("vi_tri") == vung["id"] or n["id"] in ("ga", "trung")]
    luat = [l for l in kho.lay("luat") if l["id"] in vung["luat"] and not l.get("bi_thay_boi")]
    sk = sorted(kho.lay("su_kien"), key=lambda s: (s["tap"], s["id"]))[-so_su_kien:]
    tt = sorted([t for t in kho.lay("tuyen_treo") if t["trang_thai"] != "da_giai"],
                key=lambda t: -t.get("do_chin", 0))[:so_tuyen]
    ids = {n["id"] for n in nvs} | {c["id"] for c in cds}
    qh = [q for q in kho.lay("quan_he") if q["a"] in ids or q["b"] in ids]
    tat = sorted(kho.lay("su_kien"), key=lambda s: s["tap"])
    o_day = [s for s in tat if s.get("vung") == vung["id"]]
    ct = kho.lay("chan_troi")[0]
    tts = kho.lay("tuyen_treo")
    gan = {s["id"] for s in tat[-3:]}
    hanh_trinh = {"so_tap_o_vung_nay": len(o_day), "tong_so_tap": len([s for s in tat if s["tap"] > 0]),
                  "so_vung_da_qua": len(kho.lay("vung")),
                  "manh_moi_nguon_goc_tu_vung_nay": sum(1 for m in ct["manh_moi"] if m["tu_su_kien"] in {s["id"] for s in o_day}),
                  "tuyen_mo_3_tap_gan": sum(1 for t in tts if t["sinh_tu_su_kien"] in gan),
                  "tuyen_dang_mo": sum(1 for t in tts if t["trang_thai"] != "da_giai")}
    return {"vung": vung, "cong_dong": cds, "luat": luat, "nhan_vat": nvs, "quan_he": qh,
            "su_kien_gan_day": sk, "tuyen_treo": tt, "chan_troi": ct, "doan": doan, "hanh_trinh": hanh_trinh}


def tan_suat(kho, n=5):
    """Chỉ số chống lối mòn: kiểu lời giải đã dùng trong n tập gần nhất (đưa cho trạm 7 xem, không cấm)."""
    sk = [s for s in kho.lay("su_kien") if s.get("kieu_loi_giai")]
    sk = sorted(sk, key=lambda s: s["tap"])[-n:]
    return dict(Counter(s["kieu_loi_giai"] for s in sk))


# ---------- Trạm 3: sinh biến cố ----------
def tram3(gene, lc):
    system = "ROLE: trạm Sinh biến cố. Bạn chỉ dùng dữ liệu được cho. Trả JSON."
    user = f"""Gene: {J(gene)}
Lát cắt trạng thái: {J(lc)}
Sinh 3 biến cố KHÁC LOẠI cho tập tới (hiểm nguy, cơ hội, cám dỗ, va chạm vai vế...), lấy từ ba nguồn khác nhau:
(1) tự nhiên: địa sinh thái, mùa, thời tiết, kẻ săn mồi của vùng;
(2) xã hội: ham muốn, bất công, hành động của cộng đồng hay cư dân, kể cả việc xảy ra khi đoàn không có mặt;
(3) nội tại: khuyết điểm, niềm tin của Gà/Trứng hoặc một tuyến treo đã chín.
Mỗi biến cố phải liệt kê goc: các id có trong lát cắt làm nên nó.
JSON: {{"bien_co": [{{"key": "b1", "loai": "...", "mo_ta": "...", "goc": ["id"], "dat_cuoc": "Gà/Trứng có thể mất gì"}}]}}"""
    return goi(system, user, M4, 0.9)["bien_co"]


# ---------- Trạm 7: chọn hướng ----------
def tram7_chon(gene, lc, bien_co, tan, tap):
    system = "ROLE: trạm Đạo diễn tuyến. Bạn điều nhịp cả hành trình, không chỉ tập này. Trả JSON."
    user = f"""Gene: {J(gene)}
Tập số {tap}. Lát cắt: {J(lc)}
Các biến cố ứng viên: {J(bien_co)}
Kiểu lời giải đã dùng gần đây (tránh lặp nếu có thể): {J(tan)}
Hành trình tìm nguồn gốc là động cơ của truyện. Xem số liệu hanh_trinh trong lát cắt: đoàn chỉ nên ở lại vùng này khi vùng còn mang lại điều MỚI cho câu hỏi nguồn gốc hoặc mở tuyến mới.
Chọn một biến cố cho tập này, giọng chủ đạo, và tuyến treo nào được đẩy tiếp.
JSON: {{"chon": "b1", "giong": "...", "day_tuyen": ["id"], "vi_sao": "..."}}"""
    return goi(system, user, M4, 0.3)


# ---------- Trạm 4: nhân vật phản ứng (mỗi nhân vật một lời nói riêng trong cùng một lượt gọi) ----------
def tram4(gene, lc, bc):
    system = ("ROLE: trạm Nhân vật. Mỗi nhân vật chỉ biết điều mình biết và hành động theo mục tiêu, khuyết điểm, "
              "niềm tin của chính mình. Trả JSON.")
    user = f"""Gene: {J(gene)}
Lát cắt: {J(lc)}
Biến cố: {J(bc)}
Mỗi nhân vật liên quan (luôn có Gà và Trứng) cho biết họ muốn gì lúc này và làm gì. Rồi tóm lại tình thế: ai đứng phía nào, Gà và Trứng mắc kẹt ở đâu.
JSON: {{"phan_ung": [{{"id": "...", "muon": "...", "lam": "..."}}], "tinh_the": "...", "rang_buoc": ["Gà và Trứng phải sống", "không phá luật vùng"]}}"""
    return goi(system, user, M4, 0.8)


# ---------- Trạm 5: lối thoát phân kỳ ----------
def tram5(gene, lc, the):
    system = "ROLE: trạm Đề xuất lối thoát. Sinh nhiều cách giải thuộc NHIỀU LOẠI khác nhau, chưa chọn. Trả JSON."
    user = f"""Gene: {J(gene)}
Lát cắt: {J(lc)}
Tình thế: {J(the)}
Đưa ra 8 lối thoát khác loại. Mỗi lối ghi dua_vao: các id trong lát cắt làm nó có thể xảy ra.
JSON: {{"loi_giai": [{{"key": "g1", "kieu": "tên ngắn của loại cơ chế", "mo_ta": "2-3 câu", "dua_vao": ["id"]}}]}}"""
    return goi(system, user, M4, 1.0)["loi_giai"]


# ---------- Trạm 6: thẩm định đồng thuận (3 lượt độc lập, lấy đa số / trung vị) ----------
def _cham_mot(gene, lc, the, lg, luot):
    system = "ROLE: trạm Thẩm định, khắt khe, chỉ dựa vào gene và lát cắt. Trả JSON."
    user = f"""Gene: {J(gene)}
Lát cắt: {J(lc)}
Tình thế: {J(the)}
Lời giải: {J(lg)}
Với mỗi lời giải trả lời:
- hop_le (true/false): Gà và Trứng sống, không phá luật vùng hay luật gene.
- co_goc (true/false): lối thoát bắt nguồn từ chi tiết có thật trong lát cắt; trich_goc: trích nguyên văn chi tiết đó.
- dung_gene (true/false): còn đúng chất của gene.
- doc_dao (1-5): 1 = lối đầu tiên ai cũng nghĩ ra; 5 = bất ngờ mà nghe xong thấy tất yếu.
(lượt {luot})
JSON: {{"cham": [{{"key": "g1", "hop_le": true, "co_goc": true, "trich_goc": "...", "dung_gene": true, "doc_dao": 3}}]}}"""
    return {c["key"]: c for c in goi(system, user, MINI, 0.7)["cham"]}


def tram6(gene, lc, the, lg, n=3):
    with ThreadPoolExecutor(n) as ex:
        luot = list(ex.map(lambda i: _cham_mot(gene, lc, the, lg, i), range(n)))
    kq, dong_y = [], []
    for g in lg:
        cs = [l[g["key"]] for l in luot if g["key"] in l]
        bo = {k: sum(bool(c.get(k)) for c in cs) for k in ("hop_le", "co_goc", "dung_gene")}
        dong_y += [max(v, len(cs) - v) / len(cs) for v in bo.values()] if cs else []
        kq.append({**g, **{k: v * 2 > len(cs) for k, v in bo.items()},
                   "doc_dao": statistics.median([c.get("doc_dao", 0) for c in cs]) if cs else 0})
    return kq, round(sum(dong_y) / len(dong_y), 3) if dong_y else 0


# ---------- Trạm 7: chốt chuỗi sự kiện ----------
def tram7_chot(gene, lc, bc, the, ung_vien, tap):
    system = "ROLE: trạm Đạo diễn tuyến, chốt tập. Trả JSON."
    user = f"""Gene: {J(gene)}
Tập {tap}. Lát cắt: {J(lc)}
Biến cố: {J(bc)}. Tình thế: {J(the)}
Lời giải đã qua thẩm định (xếp theo độc đáo): {J(ung_vien)}
Chọn một lời giải và chốt chuỗi sự kiện của tập (khoảng 6 nhịp, hợp một phim 1 phút), có cuộc cãi vai vế của Gà và Trứng.
Nêu hệ quả để lại và móc cho tập sau.
Quyết định roi_vung dựa trên số liệu hanh_trinh: nếu vùng không còn mang lại điều mới cho câu hỏi nguồn gốc hoặc không còn mở tuyến mới thì roi_vung=true, hướng đi suy từ manh mối và câu hỏi đang mở. Ghi ly_do_o_hay_di.
JSON: {{"chon": "g1", "nhip": ["..."], "he_qua": ["..."], "moc": "...", "roi_vung": false, "huong_di": "...", "ly_do_o_hay_di": "..."}}"""
    return goi(system, user, M4, 0.5)


# ---------- Ghi hệ quả vào kho (trạm 2) ----------
def ghi_he_qua(gene, kho, lc, tap, bc, chot, kieu):
    system = "ROLE: trạm Sổ nhân quả. Rút hệ quả có cấu trúc từ tập vừa xong. Chỉ ghi điều có trong tập. Trả JSON."
    user = f"""Lát cắt trước tập: {J(lc)}
Tập {tap}: biến cố {J(bc)}; chuỗi sự kiện {J(chot)}
JSON: {{"su_kien": "tóm tắt tập 1-2 câu",
 "quan_he_moi": [{{"a": "id", "b": "id", "kieu": "an|oan|no|hua|lien_minh|chong_lung|quen_biet|doi_thu", "trong_so": 0}}],
 "tuyen_mo": [{{"kieu": "no|loi_hua|han_thu|bi_mat|the_kho|manh_moi_nguon_goc|nhom_that_lac", "cac_ben": ["id"], "dieu_kien_mo_khoa": "..."}}],
 "tuyen_dong": ["id tuyến đã giải trong tập"],
 "luat_doi": [{{"luat_cu": "id", "noi_dung_moi": "...", "vi_sao": "..."}}],
 "manh_moi_nguon_goc": "điều mới hé lộ về nguồn gốc (rỗng nếu không)", "cau_hoi_moi": "câu hỏi mới mở ra (rỗng nếu không)",
 "nhan_vat_doi": [{{"id": "ga|trung|...", "khuyet_diem": "...", "niem_tin": ["..."]}}]}}"""
    h = goi(system, user, MINI, 0.2)
    sid = f"sk{tap}"
    kho.ghi("su_kien", {"id": sid, "tap": tap, "vung": lc["vung"]["id"], "tham_gia": ["ga", "trung"],
                        "mo_ta": h["su_kien"], "nguyen_nhan": bc.get("goc", []), "he_qua": [],
                        "kieu_loi_giai": kieu, "tren_man_hinh": True})
    ton_tai = {x["id"] for l in kho.LOAI for x in kho.lay(l)}
    for k, q in enumerate(h.get("quan_he_moi", []), 1):
        if q.get("a") in ton_tai and q.get("b") in ton_tai:
            kho.ghi("quan_he", {**q, "id": f"{sid}.qh{k}", "sinh_tu_su_kien": sid})
    so_mo = 0
    for k, t in enumerate(h.get("tuyen_mo", []), 1):
        so_mo += 1
        kho.ghi("tuyen_treo", {**t, "id": f"{sid}.tt{k}", "sinh_tu_su_kien": sid, "do_chin": 0.2, "trang_thai": "mo"})
    so_dong = 0
    for t in kho.lay("tuyen_treo"):
        if t["id"] in h.get("tuyen_dong", []):
            t["trang_thai"] = "da_giai"; so_dong += 1
        elif t["trang_thai"] != "da_giai":
            t["do_chin"] = round(min(1.0, t.get("do_chin", 0) + 0.15), 2)
        kho.ghi("tuyen_treo", t)
    for k, l in enumerate(h.get("luat_doi", []), 1):
        cu = next((x for x in kho.lay("luat") if x["id"] == l.get("luat_cu")), None)
        if cu:
            moi = {"id": f"{sid}.lu{k}", "pham_vi": cu["pham_vi"], "noi_dung": l["noi_dung_moi"],
                   "nguon_goc": "bien_co", "giai_thich_nguon_goc": l.get("vi_sao"), "hieu_luc_tu_tap": tap, "bi_thay_boi": None}
            kho.ghi("luat", moi); cu["bi_thay_boi"] = moi["id"]; kho.ghi("luat", cu)
            v = next(x for x in kho.lay("vung") if x["id"] == lc["vung"]["id"]); v["luat"].append(moi["id"]); kho.ghi("vung", v)
    ct = kho.lay("chan_troi")[0]
    if h.get("manh_moi_nguon_goc"):
        ct["manh_moi"].append({"id": f"{sid}.mm", "noi_dung": h["manh_moi_nguon_goc"], "tu_su_kien": sid})
    if h.get("cau_hoi_moi"):
        ct["cau_hoi_dang_mo"].append(h["cau_hoi_moi"])
    kho.ghi("chan_troi", ct)
    for d in h.get("nhan_vat_doi", []):
        n = next((x for x in kho.lay("nhan_vat") if x["id"] == d.get("id")), None)
        if n:
            n.update({k: v for k, v in d.items() if k != "id" and v}); kho.ghi("nhan_vat", n)
    return {"tuyen_mo": so_mo, "tuyen_dong": so_dong, "luat_doi": len(h.get("luat_doi", [])),
            "manh_moi": bool(h.get("manh_moi_nguon_goc"))}


def di_chuyen(gene, kho, tap, huong):
    vs = kho.lay("vung"); cu = next(v for v in vs if v["id"] == kho.lay("doan")[0]["vi_tri"])
    da_co = [{"vung": v["ten"], "loai": [c["loai"] for c in kho.lay("cong_dong") if c["vung"] == v["id"]],
              "tieu_chuan_vai_ve": [c.get("tieu_chuan_vai_ve") for c in kho.lay("cong_dong") if c["vung"] == v["id"]]} for v in vs]
    boi = f"Đoàn rời {cu['ten']} ({cu['dia_sinh_thai']}). Hướng đi: {huong}. Vùng mới kề và chuyển tiếp hợp lý."
    v = T1.chon_vai_ve(T1.sinh_vung(gene, boi, da_co), da_co)
    vid = f"v{len(vs) + 1}"; idmap = {}
    for k, c in enumerate(v["cong_dong"], 1):
        idmap[c["key"]] = f"{vid}.cd{k}"; kho.ghi("cong_dong", {**c, "id": idmap[c["key"]], "vung": vid})
    for k, n in enumerate(v["cu_dan"], 1):
        idmap[n["key"]] = f"{vid}.nv{k}"
        kho.ghi("nhan_vat", {**n, "id": idmap[n["key"]], "cong_dong": idmap.get(n["cong_dong"]), "vi_tri": vid, "tai_san_phim": None})
    lids = []
    for k, l in enumerate(v["luat"], 1):
        lids.append(f"{vid}.lu{k}"); kho.ghi("luat", {**l, "id": lids[-1], "hieu_luc_tu_tap": tap, "bi_thay_boi": None})
    for k, q in enumerate(v["quan_he"], 1):
        kho.ghi("quan_he", {**q, "id": f"{vid}.qh{k}", "a": idmap.get(q["a"], q["a"]), "b": idmap.get(q["b"], q["b"]), "sinh_tu_su_kien": f"sk{tap}"})
    cu["ke_voi"].append(vid); kho.ghi("vung", cu)
    kho.ghi("vung", {**v["vung"], "id": vid, "ke_voi": [cu["id"]], "luat": lids, "cong_dong": list(idmap[c["key"]] for c in v["cong_dong"]),
                     "da_den": True, "tap_den_lan_cuoi": tap})
    for n in kho.lay("nhan_vat"):
        if n["id"] in ("ga", "trung"):
            n["vi_tri"] = vid; kho.ghi("nhan_vat", n)
    d = kho.lay("doan")[0]; d["vi_tri"] = vid; d["muc_tieu_hien_tai"] = huong; kho.ghi("doan", d)
    return v["vung"]["ten"]


def mot_tap(gene, kho, tap):
    lc = lat_cat(kho)
    bcs = tram3(gene, lc)
    huong = tram7_chon(gene, lc, bcs, tan_suat(kho), tap)
    bc = next((b for b in bcs if b["key"] == huong["chon"]), bcs[0])
    the = tram4(gene, lc, bc)
    lg = tram5(gene, lc, the)
    cham, dong_thuan = tram6(gene, lc, the, lg)
    ung = sorted([c for c in cham if c["hop_le"] and c["co_goc"] and c["dung_gene"]], key=lambda c: -c["doc_dao"]) or cham
    chot = tram7_chot(gene, lc, bc, the, ung[:4], tap)
    kieu = next((c["kieu"] for c in cham if c["key"] == chot["chon"]), "?")
    so = ghi_he_qua(gene, kho, lc, tap, bc, chot, kieu)
    vung_moi = di_chuyen(gene, kho, tap, chot.get("huong_di", "")) if chot.get("roi_vung") else None
    return {"tap": tap, "vung": lc["vung"]["ten"], "bien_co": bc, "giong": huong.get("giong"), "tinh_the": the["tinh_the"],
            "so_loi_giai": len(lg), "qua_tham_dinh": sum(1 for c in cham if c["hop_le"] and c["co_goc"] and c["dung_gene"]),
            "so_kieu": len({c["kieu"] for c in lg}), "dong_thuan_tram6": dong_thuan, "kieu_chon": kieu,
            "nhip": chot["nhip"], "moc": chot.get("moc"), "he_qua_kho": so, "vung_moi": vung_moi}
