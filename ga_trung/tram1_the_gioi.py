"""Trạm 1 (Thế giới) và khởi tạo. Mọi nội dung suy ra từ gene và trạng thái; prompt không chứa ví dụ."""
import json
from core import goi, MODEL_SANG_TAO, MODEL_RE

BAT_BUOC_CD = ("loai", "co_so_sinh_hoc", "loi_van_hoa", "lop_thu_cap", "phuong_an_vai_ve",
               "muon_gi_tu_ga", "muon_gi_tu_trung", "bat_cong_san_co")


def khoi_tao_nhan_vat(gene):
    system = "ROLE: trạm Thế giới, bước khởi tạo. Chỉ suy ra từ gene được cho. Trả JSON."
    user = f"""Gene: {json.dumps(gene, ensure_ascii=False)}
Suy ra trạng thái ban đầu của hai nhân vật chính và câu hỏi nguồn gốc khiến họ lên đường.
JSON: {{"nhan_vat": [{{"id": "ga|trung", "muc_tieu": "...", "khuyet_diem": "một khuyết điểm ổn định",
  "niem_tin": ["niềm tin về vai vế của chính mình"], "tinh_trang": "..."}}],
 "khoi_hanh": "vì sao họ rời chỗ cũ, mô tả ngắn",
 "cau_hoi_nguon_goc": ["câu hỏi đang mở"],
 "huong_di_dau_tien": "đặc điểm môi trường của nơi họ đi tới, suy từ câu hỏi nguồn gốc"}}"""
    return goi(system, user, MODEL_SANG_TAO, 0.9)


def sinh_vung(gene, boi_canh, da_co):
    """boi_canh: vì sao đoàn tới đây / vùng kề. da_co: tóm tắt vùng, loài đã có để thế giới không lặp."""
    system = ("ROLE: trạm Thế giới. Bạn dựng một vùng đất mới theo chuỗi suy diễn, mỗi tầng chỉ suy ra "
              "từ tầng trước và từ gene; không dùng phép thuật. Trả JSON.")
    user = f"""Gene: {json.dumps(gene, ensure_ascii=False)}
Bối cảnh đoàn tới đây: {boi_canh}
Đã có trong thế giới (không lặp lại loài hay kiểu vùng này): {json.dumps(da_co, ensure_ascii=False)}

Suy diễn theo thứ tự:
1. Địa sinh thái (địa hình, khí hậu, mùa) hợp với bối cảnh.
2. Liệt kê nhanh trong đầu nhiều loài thật sống được ở đó. Chọn 1-2 loài có đặc điểm sinh sản hoặc nuôi con RIÊNG của loài đó (không phải điều loài nào cũng có), và đặc điểm đó phải dẫn tới một cách nhìn về vai vế khác hẳn những gì đã có trong thế giới. Ghi đúng đặc điểm sinh học thật đó.
3. Lõi văn hóa của cộng đồng suy từ cách kiếm sống và sinh sản; lớp thứ cấp suy từ lõi.
4. Từ đặc điểm riêng ở bước 2, đưa ra 4 phương án tiêu chuẩn vai vế KHÁC NHAU về logic (mỗi phương án dựa vào một khía cạnh khác của đặc điểm đó). Chưa chọn.
5. Bất công sẵn có do tiêu chuẩn vai vế gây ra (viết chung cho các phương án); cộng đồng muốn gì từ Gà, muốn gì từ Trứng.
6. Luật vùng (2-3), mỗi luật ghi nguồn gốc.
7. 2-4 cư dân có tên, mục tiêu, khuyết điểm; quan hệ giữa họ và với cộng đồng.
8. Căng thẳng cấu trúc của vùng (ai đứng trên ai, vì sao, ai đang bất mãn).
JSON: {{"vung": {{"ten": "...", "dia_sinh_thai": {{"dia_hinh": "...", "khi_hau": "...", "mua": "..."}}, "cang_thang_cau_truc": "..."}},
 "cong_dong": [{{"key": "cd1", "loai": "...", "co_so_sinh_hoc": "...", "loi_van_hoa": {{"kiem_song": "...", "sinh_san_giu_trung": "...", "tu_ve": "...", "to_chuc": "..."}},
   "lop_thu_cap": {{"tin_nguong": "...", "nghi_le": "...", "dieu_kieng": "..."}}, "phuong_an_vai_ve": ["...", "...", "...", "..."],
   "bat_cong_san_co": "...", "muon_gi_tu_ga": "...", "muon_gi_tu_trung": "..."}}],
 "luat": [{{"noi_dung": "...", "pham_vi": "vung|cong_dong", "nguon_goc": "sinh_thai|phe_lap_ra", "giai_thich_nguon_goc": "..."}}],
 "cu_dan": [{{"key": "nv1", "ten": "...", "loai": "...", "cong_dong": "cd1", "muc_tieu": "...", "khuyet_diem": "...", "niem_tin": ["..."]}}],
 "quan_he": [{{"a": "nv1|cd1", "b": "nv2|cd1", "kieu": "an|oan|no|hua|lien_minh|chong_lung|quen_biet|doi_thu", "trong_so": 0, "vi_sao": "..."}}]}}"""
    return goi(system, user, MODEL_SANG_TAO, 0.9)


def kiem_cau_truc(v):
    """Kiểm theo cấu trúc: đủ trường, tham chiếu hợp lệ. Không kiểm nội dung bằng danh sách."""
    loi = []
    if not v.get("vung", {}).get("cang_thang_cau_truc"):
        loi.append("thiếu căng thẳng cấu trúc")
    keys = {c.get("key") for c in v.get("cong_dong", [])} | {n.get("key") for n in v.get("cu_dan", [])}
    for c in v.get("cong_dong", []):
        loi += [f"{c.get('key')} thiếu {f}" for f in BAT_BUOC_CD if not c.get(f)]
    if len(v.get("luat", [])) < 2:
        loi.append("ít hơn 2 luật")
    for n in v.get("cu_dan", []):
        if n.get("cong_dong") not in keys:
            loi.append(f"{n.get('key')} trỏ cộng đồng không tồn tại")
    for q in v.get("quan_he", []):
        if q.get("a") not in keys | {"ga", "trung"} or q.get("b") not in keys | {"ga", "trung"}:
            loi.append(f"quan hệ trỏ sai: {q.get('a')}-{q.get('b')}")
    return loi


def kiem_gene(gene, v):
    """Vai kiểm gene (trạm 9 rút gọn), model rẻ, chỉ đối chiếu với luật cố định trong gene."""
    system = "ROLE: kiểm gene. Chỉ đối chiếu dữ liệu với các luật trong gene. Trả JSON."
    user = f"""Luật cố định và ràng buộc trong gene: {json.dumps(gene['luat_the_gioi_co_dinh'] + gene['rang_buoc_noi_dung'], ensure_ascii=False)}
Dữ liệu vùng: {json.dumps(v, ensure_ascii=False)}
Chỉ đối chiếu với các luật của GENE ở trên. Luật vùng và mâu thuẫn giữa cư dân là chất liệu truyện, không phải vi phạm.
Liệt kê mọi chỗ vi phạm luật gene, trích đúng phần dữ liệu vi phạm và luật gene bị vi phạm. Đặc điểm sinh học nào bạn nghi là sai khoa học thì ghi vào nghi_sai_khoa_hoc.
JSON: {{"vi_pham": [{{"trich": "...", "luat": "..."}}], "nghi_sai_khoa_hoc": [{{"trich": "...", "vi_sao": "..."}}]}}"""
    return goi(system, user, MODEL_RE, 0.0)


def chon_vai_ve(v, da_co):
    """Hội tụ (vai riêng): với mỗi cộng đồng, chọn phương án vai vế gắn chặt nhất với đặc điểm sinh học
    và khác nhất với các tiêu chuẩn đã có trong thế giới. Đồng thời kiểm đặc điểm sinh học có đúng không."""
    system = "ROLE: thẩm định thế giới, khắt khe. Trả JSON."
    cds = [{"key": c["key"], "loai": c["loai"], "co_so_sinh_hoc": c["co_so_sinh_hoc"],
            "phuong_an_vai_ve": c["phuong_an_vai_ve"]} for c in v["cong_dong"]]
    da = [t for d in da_co for t in d.get("tieu_chuan_vai_ve", [])]
    user = f"""Các cộng đồng và phương án: {json.dumps(cds, ensure_ascii=False)}
Tiêu chuẩn vai vế đã có trong thế giới: {json.dumps(da, ensure_ascii=False)}
Với mỗi cộng đồng:
- dung_khoa_hoc: đặc điểm sinh học có đúng với loài đó không (true/false) và vì sao.
- chon: số thứ tự (0-3) của phương án mà (a) nếu bỏ đặc điểm sinh học đi thì nó không còn lý do tồn tại, và (b) có LOGIC khác nhất so với các tiêu chuẩn đã có (khác về cơ sở xếp hạng, không chỉ khác chữ).
- vi_sao_chon.
JSON: {{"ket_qua": [{{"key": "cd1", "dung_khoa_hoc": true, "ly_do_khoa_hoc": "...", "chon": 0, "vi_sao_chon": "..."}}]}}"""
    kq = {r["key"]: r for r in goi(system, user, MODEL_SANG_TAO, 0.0)["ket_qua"]}
    for c in v["cong_dong"]:
        r = kq.get(c["key"], {})
        c["tieu_chuan_vai_ve"] = c["phuong_an_vai_ve"][int(r.get("chon", 0)) % len(c["phuong_an_vai_ve"])]
        c["kiem_khoa_hoc"] = {"dung": r.get("dung_khoa_hoc"), "ly_do": r.get("ly_do_khoa_hoc")}
    return v
