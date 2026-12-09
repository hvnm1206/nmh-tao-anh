"""MÁY SÁNG TÁC CHUYỆN THƯỜNG NGÀY CỦA MÍT (thiết kế: claude/thiet-ke-mo-phong.md bản 2, anh Hải duyệt 09/12/2026).
Mỗi lượt = chuyện của MỘT ngày, đầu ra là chữ. Không dựng phim (khâu dựng nối sau khi anh duyệt chất lượng chữ).

  python3 sang_tac.py nguyen_lieu [YYYY-MM-DD]   → chỉ gom nguyên liệu (lịch, thời tiết, sổ) — KHÔNG gọi GPT, không tốn tiền
  python3 sang_tac.py viet [YYYY-MM-DD]          → sáng tác chuyện của ngày, kiểm, ghi sổ, ghi ngay/<ngày>.md + .json

Các trạm: 1 gom nguyên liệu (code) → 2a sinh tình tiết → 2b logic sinh chuyện → 3 nhập vai Mít → 4 kiểm (luật máy + biên tập) → 5 ghi sổ.
Không chứa tình huống, câu chữ, nhân vật mới hay sườn truyện nào: prompt chỉ có cấu trúc + tiêu chí; nội dung đến từ hiến chương,
kho hiểu chó, kho đời thường, nhân vật đã duyệt, ngày thật và sổ."""
import datetime, json, os, re, sys
from pathlib import Path
import tram as T
import nguyen_lieu as NL

GOC = Path(__file__).parent
KHO = GOC / "kho"
SO = GOC / "so_ngay.json"
THU_MUC_NGAY = GOC / "ngay"
NHAT_KY = GOC / "nhat_ky.jsonl"

MH = {  # (model, mức suy luận) từng trạm — đổi bằng biến môi trường, không sửa code
    "tinh_tiet": (os.environ.get("MH_TINH_TIET", "gpt-5.4"), os.environ.get("SL_TINH_TIET", "low")),
    "logic": (os.environ.get("MH_LOGIC", "gpt-5.4"), os.environ.get("SL_LOGIC", "medium")),
    "nhap_vai": (os.environ.get("MH_NHAP_VAI", "gpt-5.4"), os.environ.get("SL_NHAP_VAI", "medium")),
    "kiem": (os.environ.get("MH_KIEM", "gpt-5.4"), os.environ.get("SL_KIEM", "medium")),
}
SO_VONG_TOI_DA = 3
DB_MIN, DB_MAX = 5, 14          # số diễn biến
TL_MAX_CHU = 16                 # chữ / câu tiếng lòng
LOI_MAX_CHU = 25                # chữ / lời người mỗi diễn biến

# Nhãn phân loại để MÁY kiểm lặp dạng (là thang đo, không phải nội dung truyện)
NGUON = ["sinh_hoat_nguoi", "moi_truong", "suc_khoe", "tam_ly", "tu_nhien"]
HANH_VI = ["cho_cua", "di_theo", "nam_sat", "mang_do", "nhin_chu_chu", "ren", "sua", "bo_an", "ngui", "cao", "chan_loi",
           "huc_mui", "mung_cuong", "tron_nup", "run_so", "choi", "liem", "keo_giu", "doi_cho_nam", "im_lang_xa_cach", "khac"]
TANG = ["gan_bo_thuong_ngay", "cho_doi", "xa_cach_gap_lai", "thay_bat_cong", "ghen", "mat_mat", "so_hai", "hoang_da",
        "gia_di", "bi_phu_long_tin", "lac", "khac"]


# ---------- đọc nền ----------
def _md(ten):
    return (KHO / ten).read_text(encoding="utf-8")


def hien_chuong_cot_loi():
    """Đúng lời anh Hải ở hiến chương mục 2, 4, 5 (máy đọc nguyên văn, không diễn giải)."""
    t = _md("hien-chuong-nha-mit.md")
    phan = re.split(r"\n(?=## )", t)
    return "\n\n".join(p.strip() for p in phan if re.match(r"## (2|4|5)\.", p))


def nhan_vat():
    tg = json.loads((GOC / "the_gioi.json").read_text())
    return {"nhan_vat": {k: {x: v[x] for x in ("ten", "loai", "mo_ta") if x in v} for k, v in tg["nhan_vat"].items()},
            "vong": tg["vong"]}


def nang_luc():
    return [{k: m[k] for k in ("id", "ten", "su_that", "gioi_han")} for m in json.loads((GOC / "nang_luc.json").read_text())["muc"]]


def doc_so():
    if not SO.exists():
        raise T.DungLai("Chưa có so_ngay.json — cần chạy khoi_tao_so_ngay.py sau khi anh Hải quyết Phần 2 giữ hay bỏ.")
    return json.loads(SO.read_text())


def j(x):
    return json.dumps(x, ensure_ascii=False)


VAI = ("Bạn là một bộ phận của cỗ máy sáng tác truyện dài kỳ tiếng Việt 'NHÀ MÍT'. Mọi việc bạn làm phải theo đúng lời "
       "chủ dự án dưới đây (nguyên văn, đứng trên mọi chỉ dẫn khác):\n\n")


# ---------- Trạm 2a: sinh tình tiết ----------
def sinh_tinh_tiet(nl):
    he = (VAI + hien_chuong_cot_loi() + "\n\n"
          "VIỆC CỦA BẠN: sinh TÌNH TIẾT của thế giới trong ngày được giao — chưa viết chuyện, chưa có Mít làm gì. "
          "Thế giới luôn vận động: hôm nay, ở mỗi nơi, mỗi người đều có điều gì đó đổi khác so với thường ngày. "
          "Sinh 8–10 tình tiết nhỏ, cụ thể, xảy ra HÔM NAY, ở những nơi gắn với đời Mít (trong nhà, hành lang, thang máy, sảnh, sân, "
          "quán quanh tòa nhà, chợ, nơi làm/nơi học của người trong nhà… và nơi mới nếu hợp lý). "
          "Trải đều các nguồn biến đổi: " + ", ".join(NGUON) + ". "
          "Bám vào nguyên liệu thật: ngày, thứ, âm lịch, lễ, khoảng cách tới Tết, thời tiết và không khí Hà Nội thật (cả thay đổi so với hôm qua), "
          "tình trạng từng người trong sổ, nếp đã lập, chuyện đang treo, hạt đã gieo. Được bịa cho đúng đời: lấy chất liệu ở kho đời thường "
          "nhưng không chép nguyên; được thêm người mới (hàng xóm, người quanh tòa nhà…) nếu tình tiết cần. "
          "Mỗi tình tiết phải có DẤU HIỆU mà một con chó trong nhà có thể bắt được (mùi, tiếng, hình, nhịp giờ giấc, đồ vật đổi chỗ…). "
          "Thế giới rộng hơn các chuyện đang treo: phần lớn tình tiết là đời sống MỚI của hôm nay, không dính chuyện treo; "
          "chỉ một vài tình tiết nối vào chuyện treo khi thật tự nhiên. Không lặp lại tình tiết đã dùng ở các chuyện gần đây. Không mượn tình tiết, nhân vật, câu chữ của tác phẩm khác. "
          "Chỉ trả JSON đúng mẫu.")
    mau = {"tinh_tiet": [{"id": "t1", "nguon": "một trong " + "|".join(NGUON), "ai": ["id người có sẵn, hoặc 'moi:<mô tả ngắn>'"],
                          "noi": "...", "gio": "HH:MM hoặc buổi", "dieu_doi_khac": "điều gì khác thường ngày, cụ thể",
                          "dau_hieu_cho_bat_duoc": "Mít có thể cảm được gì, bằng giác quan nào",
                          "noi_voi": "chuyện treo / hạt gieo mà tình tiết này nối vào — để rỗng nếu là đời sống mới"}]}
    nd = {"nguyen_lieu_ngay": nl, "nhan_vat": nhan_vat()["nhan_vat"], "kho_doi_thuong": _md("kho-doi-thuong.md"), "mau_tra_ve": mau}
    m, sl = MH["tinh_tiet"]
    return T.goi(m, he, j(nd), suy_luan=sl)


# ---------- Trạm 2b: logic sinh chuyện ----------
MAU_DAN = {
    "moi": "id tình tiết làm mồi",
    "tinh_tiet_dung": ["id các tình tiết khác được nối vào"],
    "chuoi_nhan_qua": ["các mắt xích nhân quả theo giờ trong ngày, mỗi mắt một câu"],
    "dieu_lech_di": "điều gì lệch khỏi nếp hôm nay",
    "mit_bat_duoc": "Mít bắt được điều đó trước người bằng giác quan / năng lực nào (id kho năng lực nếu có)",
    "mit_cam_nghi": "Mít cảm, nghĩ theo kiểu chó — điều nó muốn CHO CHÍNH NÓ",
    "mit_trao_doi": "Mít trao đổi bằng những hành vi nào",
    "nguoi_hieu": "người hiểu ra hay hiểu lầm, ai, vì sao",
    "dung_vong": {"co": False, "vi_sao_hanh_vi_khong_du": "", "gia_phai_tra": ""},
    "ket_ngay": "ngày khép lại thế nào",
    "hat_gieo": ["điều gieo hôm nay có thể nở ngày sau"],
    "dang": {"nguoi_chinh": "id", "nguon": "|".join(NGUON), "hanh_vi_chinh": "|".join(HANH_VI), "tang_tam_tu": "|".join(TANG), "noi_chinh": "..."},
}


def logic_sinh_chuyen(nl, tt, gop_y=None, ban_truoc=None):
    he = (VAI + hien_chuong_cot_loi() + "\n\n"
          "VIỆC CỦA BẠN: LOGIC SINH CHUYỆN. Từ nguyên liệu và các tình tiết của ngày, chọn một tình tiết làm mồi, nối với thông tin của ngày "
          "và chuyện đang treo bằng NHÂN QUẢ để thành MỘT chuyện trong ngày: điều gì lệch đi → Mít bắt được trước người → Mít cảm, nghĩ "
          "theo kiểu chó → Mít trao đổi bằng hành vi → người hiểu ra hoặc hiểu lầm → kết của ngày + hạt gieo cho ngày sau. "
          "Chuyện phải là chuyện THẬT (có thay đổi, có nhân quả), không phải một ngày trôi qua. "
          "ĐỘNG CƠ CỦA MÍT LÀ CỦA CHÓ: Mít chỉ muốn điều cho chính nó (gần người thân, tránh cái làm nó sợ hay khó chịu, ăn, chơi, ngủ ấm, đợi người vắng…). Mít KHÔNG nhắm tới việc giúp người hiểu ra, biết thông tin, phát hiện hay giải quyết việc của người; người được lợi hay hiểu lầm chỉ là HỆ QUẢ ngoài ý Mít. "
          "Bám nếp của ngày (thứ, ngày thường/cuối tuần/lễ, ai đi vắng, giờ xuống sân) theo hiến chương mục 5 và nếp đã lập trong sổ. "
          "Mọi điều về chó phải có căn cứ trong kho hiểu chó / kho năng lực và không vượt 'gioi_han'. "
          "Vòng cổ chỉ được dùng khi hành vi của Mít thật sự không gỡ được, và phải có giá. "
          "Chuyện đang treo chỉ là MỘT nguồn, không phải ngày nào cũng xoay quanh nó; Mít không lần manh mối. "
          "Không lặp dạng các chuyện gần đây (xem 'dang' của chúng: người chính + nguồn, hành vi chính, tầng tâm tư). "
          "Không mượn tình tiết, nhân vật, câu chữ của tác phẩm khác. Chỉ trả JSON đúng mẫu.")
    nd = {"nguyen_lieu_ngay": nl, "tinh_tiet": tt, "nhan_vat_va_vong": nhan_vat(), "kho_hieu_cho": _md("kho-hieu-cho.md"),
          "kho_nang_luc": nang_luc(), "mau_tra_ve": MAU_DAN}
    if gop_y:
        nd["ban_truoc"] = ban_truoc; nd["ban_truoc_bi_tra_lai_vi"] = gop_y
        nd["yeu_cau"] = "Dựng lại dàn chuyện, sửa tận gốc các lỗi trên (được chọn mồi khác)."
    m, sl = MH["logic"]
    return T.goi(m, he, j(nd), suy_luan=sl)


# ---------- Trạm 3: nhập vai Mít ----------
MAU_CHUYEN = {
    "ten": "tên chuyện ngắn",
    "tom_tat": "2–3 câu",
    "dien_bien": [{"gio": "HH:MM", "noi": "...", "co_mat": ["id"],
                   "thay_duoc": "điều quay được thành hình: ai làm gì, Mít làm gì — chỉ việc mắt thấy",
                   "mit_cam": "từ bên trong Mít: điều NỔI NHẤT nó cảm lúc đó (giác quan nào nổi thì kể giác quan đó, hoặc cảm giác trong người: lạnh, đói, buồn ngủ, nhớ…) → cảm xúc → muốn gì; 1–2 câu",
                   "tam_trang_mit": "một cụm ngắn",
                   "loi_nguoi": "lời người nói thành tiếng (ngắn, tự nhiên kiểu Hà Nội) hoặc rỗng",
                   "tieng_long": "0–1 câu rất ngắn Mít tự nói trong đầu, hoặc rỗng"}],
    "can_cu": [{"dien_bien": 1, "dua_tren": "mục kho hiểu chó hoặc id kho năng lực"}],
    "dung_vong": {"co": False, "vi_sao_hanh_vi_khong_du": "", "gia_phai_tra": ""},
    "he_qua": {
        "nguoi": {"<id>": {"trang_thai": "tình trạng mới (việc, sức khỏe, tâm lý)", "quan_he_voi_mit": "nếu đổi"}},
        "nguoi_moi": [{"id": "chữ thường không dấu", "ten": "...", "mo_ta": "..."}],
        "mit": {"suc_khoe": "...", "tam_trang_keo_dai": "..."},
        "noi_moi": ["nơi mới xuất hiện (nếu có)"],
        "nep_moi": ["nếp sống ổn định vừa lộ ra (ai dắt Mít buổi nào, thói quen…) — để các ngày sau giữ đúng"],
        "chuyen_treo_moi": ["..."], "chuyen_treo_da_xong": ["chép đúng câu chuyện treo đã khép"],
        "hat_gieo": ["..."]},
}


def nhap_vai(nl, tt, dan, gop_y=None, ban_truoc=None):
    he = (VAI + hien_chuong_cot_loi() + "\n\n"
          "VIỆC CỦA BẠN: NHẬP VAI MÍT, viết chuyện của ngày theo dàn chuyện được giao, từ bên trong một con chó thật. "
          "Đi theo giờ trong ngày; tâm trạng Mít chạy cả ngày theo buổi (sáng – một mình ban ngày – chiều chờ – tối đông đủ, hoặc theo nếp "
          "của ngày nghỉ). Chó cảm mùi trước hình, nhưng KHÔNG kể diễn biến nào cũng bắt đầu bằng mùi: "
          "mỗi lúc chỉ kể điều nổi nhất — có lúc là tiếng, hơi ấm, cái bụng đói, cơn buồn ngủ, một người vắng. Không loanh quanh ngửi. Mít không hiểu khái niệm của người (tiền, giờ đồng hồ, "
          "chữ, luật, chức tước, máy móc); Mít chỉ thấy ai tử tế, ai sợ, ai mệt, ai buồn, ai vắng. Không suy luận kiểu thám tử. "
          "Tiếng lòng ngắn, cảm giác trước ý nghĩ, không triết lý; nhiều diễn biến không cần tiếng lòng. "
          "Mít trao đổi bằng HÀNH VI chó thật, bằng nhiều cách; người không nghe thấy Mít. "
          "ĐỘNG CƠ CỦA MÍT LÀ CỦA CHÓ: Mít chỉ muốn điều cho chính nó (gần người thân, tránh cái làm nó sợ hay khó chịu, ăn, chơi, ngủ ấm, đợi người vắng…). Mít KHÔNG nhắm tới việc giúp người hiểu ra, biết thông tin, phát hiện hay giải quyết việc của người; người được lợi hay hiểu lầm chỉ là HỆ QUẢ ngoài ý Mít. "
          "'thay_duoc' phải quay được thành hình và khớp đúng với lời/tiếng lòng cùng diễn biến (không nói một đằng, hình một nẻo). "
          "Lời ít, hình nhiều. Không bình luận, không nói ra bài học. Mỗi cảm nghĩ/hành vi lớn của Mít ghi căn cứ vào 'can_cu'. "
          "Trong lời kể, gọi người trong nhà đúng như tên trong 'nhan_vat' (Bố, Mẹ, Khôi, Tũn…), không gọi 'ông', 'bà', 'cậu ấy' thay tên. "
          "'he_qua' chỉ ghi điều thật sự đổi sau ngày hôm nay. Không mượn tình tiết, nhân vật, câu chữ của tác phẩm khác. "
          f"GIỚI HẠN CỨNG (máy đếm, vượt là trượt): {DB_MIN}–{DB_MAX} diễn biến; mỗi 'loi_nguoi' tối đa {LOI_MAX_CHU} chữ; "
          f"mỗi 'tieng_long' tối đa {TL_MAX_CHU} chữ; số diễn biến có tiếng lòng không quá một nửa; diễn biến đúng thứ tự giờ. "
          "Chỉ trả JSON đúng mẫu.")
    nd = {"dan_chuyen": dan, "tinh_tiet_ngay": tt, "nguyen_lieu_ngay": nl, "nhan_vat_va_vong": nhan_vat(),
          "kho_hieu_cho": _md("kho-hieu-cho.md"), "kho_nang_luc": nang_luc(), "mau_tra_ve": MAU_CHUYEN}
    if gop_y:
        nd["ban_truoc"] = ban_truoc; nd["ban_truoc_bi_tra_lai_vi"] = gop_y
        nd["yeu_cau"] = "Viết lại, sửa tận gốc các lỗi trên; giữ những gì đã ổn; trả lại TOÀN BỘ theo mẫu."
    m, sl = MH["nhap_vai"]
    return T.goi(m, he, j(nd), suy_luan=sl)


# ---------- Trạm 4: kiểm ----------
def kiem_luat(dan, ch, so):
    """Luật máy — không trông vào trí nhớ của ai. Trả (lỗi dàn, lỗi nhập vai)."""
    ld, lv = [], []
    d = dan.get("dang") or {}
    for k, ds in (("nguon", NGUON), ("hanh_vi_chinh", HANH_VI), ("tang_tam_tu", TANG)):
        if d.get(k) not in ds:
            ld.append(f"dang.{k} '{d.get(k)}' không thuộc thang đo")
    gan = [c.get("dang") or {} for c in so.get("nhat_ky_chuyen", [])]
    for g in gan[-3:]:
        if (g.get("nguoi_chinh"), g.get("nguon")) == (d.get("nguoi_chinh"), d.get("nguon")):
            ld.append(f"lặp dạng: người chính '{d.get('nguoi_chinh')}' với nguồn '{d.get('nguon')}' đã có trong 3 chuyện gần nhất")
            break
    if d.get("hanh_vi_chinh") != "khac" and any(g.get("hanh_vi_chinh") == d.get("hanh_vi_chinh") for g in gan[-2:]):
        ld.append(f"lặp dạng: hành vi chính '{d.get('hanh_vi_chinh')}' đã là hành vi chính trong 2 chuyện gần nhất")
    if len(gan) >= 2 and d.get("tang_tam_tu") not in ("khac", "gan_bo_thuong_ngay") and all(g.get("tang_tam_tu") == d.get("tang_tam_tu") for g in gan[-2:]):
        ld.append(f"lặp dạng: tầng tâm tư '{d.get('tang_tam_tu')}' đã liền 2 ngày")
    vong = (ch.get("dung_vong") or {}).get("co") or (dan.get("dung_vong") or {}).get("co")
    if vong:
        if any(c.get("dung_vong") for c in so.get("nhat_ky_chuyen", [])[-SO_VONG_TOI_DA:]):
            ld.append(f"vòng đã được dùng trong {SO_VONG_TOI_DA} ngày gần nhất — vòng không được thành cách gỡ chính")
        v = ch.get("dung_vong") or dan.get("dung_vong") or {}
        if not (v.get("vi_sao_hanh_vi_khong_du") and v.get("gia_phai_tra")):
            lv.append("dùng vòng nhưng không nói rõ vì sao hành vi không đủ và giá phải trả")
    db = ch.get("dien_bien") or []
    if not DB_MIN <= len(db) <= DB_MAX:
        lv.append(f"có {len(db)} diễn biến, cần {DB_MIN}–{DB_MAX}")
    for i, x in enumerate(db, 1):
        if not (x.get("thay_duoc") or "").strip():
            lv.append(f"diễn biến {i}: thiếu 'thay_duoc' (phải quay được thành hình)")
        if len((x.get("tieng_long") or "").split()) > TL_MAX_CHU:
            lv.append(f"diễn biến {i}: tiếng lòng quá dài ({len(x['tieng_long'].split())} chữ)")
        if len((x.get("loi_nguoi") or "").split()) > LOI_MAX_CHU:
            lv.append(f"diễn biến {i}: lời người quá dài")
    co_tl = sum(1 for x in db if (x.get("tieng_long") or "").strip())
    if db and co_tl > (len(db) + 1) // 2:
        lv.append(f"tiếng lòng ở {co_tl}/{len(db)} diễn biến — lời nhiều hình ít; tối đa một nửa")
    gio = [x.get("gio", "") for x in db]
    if gio != sorted(gio):
        lv.append("diễn biến không đi theo thứ tự giờ")
    if not ch.get("can_cu"):
        lv.append("thiếu căn cứ cho tâm tư/hành vi của Mít")
    return ld, lv


TIEU_CHI = [  # (mã, nhóm, nội dung) — nhóm 'dan' trượt thì dựng lại dàn; 'vai' trượt thì viết lại nhập vai
    ("dong_co_cho", "dan", "Động cơ của Mít là của chó, cho chính nó; Mít không nhắm giúp người hiểu ra, biết tin, phát hiện hay giải quyết việc của người — lợi cho người chỉ là hệ quả ngoài ý Mít."),
    ("co_chuyen", "dan", "Có chuyện thật: có điều lệch khỏi nếp, có nhân quả, cuối ngày có gì đó đã đổi — không phải một ngày trôi qua."),
    ("dinh_ngay_that", "dan", "Ít nhất một điều thật của ngày (thời tiết, lịch, mùa, nếp ngày thường/cuối tuần) tác động trực tiếp lên chuyện, và chuyện dính đời thật của người trong nhà; cụ thể, không chung chung. Không đòi chuyện phải dính mọi mốc."),
    ("khe_hieu_lam", "dan", "Khe 'chó hiểu người, người chưa hiểu chó' hiện rõ qua việc, rồi người hiểu ra hoặc hiểu lầm — không giảng."),
    ("hap_dan", "dan", "Đọc xong muốn biết ngày mai; có hạt gieo tự nhiên."),
    ("mit_la_cho", "vai", "Mít là chó thật, không phải người đội lốt chó: không suy luận kiểu thám tử, không hiểu khái niệm người (tiền, giờ, chữ, luật, chức tước, máy móc); cảm mùi trước hình; tiếng lòng ngắn, cảm giác trước ý nghĩ."),
    ("can_cu", "vai", "Mỗi cảm nghĩ, hành vi lớn của Mít có căn cứ trong kho hiểu chó / kho năng lực, không vượt giới hạn."),
    ("hanh_vi_la_cach_chinh", "vai", "Mít trao đổi bằng hành vi chó, nhiều cách; vòng (nếu có) chỉ vào khi hành vi không gỡ được và có giá."),
    ("tam_trang_ca_ngay", "vai", "Tâm trạng Mít chạy cả ngày theo buổi và theo nếp của ngày đó (ai vắng, ai ở nhà, giờ xuống sân)."),
    ("ke_bang_hinh", "vai", "Mỗi diễn biến quay được thành hình; lời/tiếng lòng khớp đúng với hình cùng diễn biến; lời ít, hình nhiều; không kể lể, không nói ra bài học."),
    ("phong_phu", "vai", "Giàu chi tiết đời thường cụ thể; không loanh quanh lặp một kiểu hành vi hay một giác quan (không phải diễn biến nào cũng là ngửi)."),
    ("khong_lan_manh_moi", "dan", "Chuyện không thành lần manh mối / phá án: Mít không theo dấu ai, không 'ghi nhớ để sau này phát hiện'."),
    ("khop_so", "vai", "Không mâu thuẫn với sổ (người, quan hệ, nếp đã lập, chuyện treo) và với nguyên liệu thật của ngày."),
    ("khong_muon", "vai", "Không mượn tình tiết, nhân vật, câu chữ của tác phẩm khác."),
]


def kiem_bien_tap(nl, dan, ch):
    he = (VAI + hien_chuong_cot_loi() + "\n\n"
          "VIỆC CỦA BẠN: BIÊN TẬP VIÊN KHẮT KHE. Đọc chuyện của ngày như người xem thật. Chấm TỪNG tiêu chí đạt hay không, nêu chỗ cụ thể "
          "vi phạm và cách sửa tận gốc. Một tiêu chí không đạt là cả chuyện không đạt. Không châm chước vì 'máy đã chạy'. "
          "Với mỗi tiêu chí không đạt, chấm MỨC: 'nang' nếu làm hỏng cốt lõi (Mít thành người đội lốt chó, không có chuyện, động cơ "
          "không phải của chó, lần manh mối, mâu thuẫn sổ, lời/hình lệch nhau rõ) — người xem thấy sai ngay; 'nhe' nếu chỉ là chỗ "
          "có thể hay hơn. Không bới lỗi nhẹ thành nặng. Chỉ rõ GỐC lỗi nằm ở đâu: 'dan_chuyen' nếu lỗi đã có từ dàn chuyện (động cơ, cảm nghĩ, "
          "nhân quả, hạt gieo trong dàn) — viết lại chuyện mà giữ dàn thì không sửa được; 'chuyen' nếu dàn ổn và chỉ cách viết sai. "
          "Trả JSON: {\"tieu_chi\": [{\"ma\": \"...\", \"dat\": true|false, \"vi_sao\": \"...\", \"goc_loi\": \"dan_chuyen|chuyen\", \"muc\": \"nang|nhe\"}], \"nhan_xet_nguoi_xem\": \"2-3 câu\"}")
    nd = {"tieu_chi": [{"ma": m, "noi_dung": n} for m, _, n in TIEU_CHI], "chuyen": ch, "dan_chuyen": dan,
          "nguyen_lieu_ngay": nl, "kho_hieu_cho": _md("kho-hieu-cho.md"), "kho_nang_luc": nang_luc(), "nhan_vat_va_vong": nhan_vat()}
    m, sl = MH["kiem"]
    r = T.goi(m, he, j(nd), suy_luan=sl)
    nhom = {m: g for m, g, _ in TIEU_CHI}
    da_cham = {x.get("ma") for x in r.get("tieu_chi") or []}
    thieu = [m for m in nhom if m not in da_cham]
    # lỗi được trả về đúng trạm sinh ra nó: gốc ở dàn thì dựng lại dàn (sửa chuyện mà giữ dàn lỗi thì không bao giờ đạt)
    def goc(x):
        g = x.get("goc_loi")
        return g if g in ("dan_chuyen", "chuyen") else ("dan_chuyen" if nhom.get(x.get("ma")) == "dan" else "chuyen")
    # chỉ lỗi NẶNG mới trả viết lại; lỗi nhẹ ghi thành góp ý (LLM chấm luôn bới được chỗ nhỏ — trượt vì thế là đốt tiền vô ích)
    hong = [x for x in r.get("tieu_chi") or [] if not x.get("dat") and x.get("muc") != "nhe"]
    r["gop_y_nhe"] = [f"{x['ma']}: {x.get('vi_sao', '')}" for x in r.get("tieu_chi") or [] if not x.get("dat") and x.get("muc") == "nhe"]
    ld = [f"{x['ma']}: {x.get('vi_sao', '')}" for x in hong if goc(x) == "dan_chuyen"]
    lv = [f"{x['ma']}: {x.get('vi_sao', '')}" for x in hong if goc(x) == "chuyen"]
    if thieu:
        lv.append("biên tập bỏ sót tiêu chí: " + ", ".join(thieu))
    return r, ld, lv


# ---------- Trạm 5: ghi sổ ----------
def ghi_so(so, ngay, dan, ch):
    hq = ch.get("he_qua") or {}
    for i, v in (hq.get("nguoi") or {}).items():
        so.setdefault("nguoi", {}).setdefault(i, {}).update({k: x for k, x in v.items() if x})
    for n in hq.get("nguoi_moi") or []:
        if n.get("id") and n["id"] not in so["nguoi"]:
            so["nguoi"][n["id"]] = {"ten": n.get("ten", ""), "mo_ta": n.get("mo_ta", ""), "tu_ngay": ngay}
    so.setdefault("mit", {}).update({k: x for k, x in (hq.get("mit") or {}).items() if x})
    so["noi_chon"] = so.get("noi_chon", []) + [x for x in hq.get("noi_moi") or [] if x not in so.get("noi_chon", [])]
    so["nep_da_lap"] = so.get("nep_da_lap", []) + [x for x in hq.get("nep_moi") or [] if x not in so.get("nep_da_lap", [])]
    xong = set(hq.get("chuyen_treo_da_xong") or [])
    so["chuyen_treo"] = [x for x in so.get("chuyen_treo", []) if (x["noi_dung"] if isinstance(x, dict) else x) not in xong]
    so["chuyen_treo"] += [{"tu_ngay": ngay, "noi_dung": x} for x in hq.get("chuyen_treo_moi") or []]
    so["hat_gieo"] = (so.get("hat_gieo", []) + [{"ngay": ngay, "noi_dung": x} for x in (hq.get("hat_gieo") or dan.get("hat_gieo") or [])])[-20:]
    so["nhat_ky_chuyen"] = (so.get("nhat_ky_chuyen", []) + [{"ngay": ngay, "ten": ch.get("ten"), "tom_tat": ch.get("tom_tat"),
                                                             "dang": dan.get("dang"), "dung_vong": bool((ch.get("dung_vong") or {}).get("co"))}])[-60:]
    so["ngay_cuoi"] = ngay
    SO.write_text(json.dumps(so, ensure_ascii=False, indent=1))


# ---------- xuất bản đọc ----------
def ban_doc(ngay, nl, tt, dan, ch, kq_kiem, chi, dat, ly_do):
    n = nl["ngay"]; tt_hn = nl["thoi_tiet_ha_noi"]
    L = [f"# {ch.get('ten', '(chưa có tên)')}", f"**{n['thu']} {ngay}** · âm lịch {n['am']} · {n['loai_ngay']} · còn {n['con_ngay_toi_tet']} ngày tới Tết"]
    if n["le_hom_nay"]:
        L.append("Lễ/ngày đặc biệt: " + "; ".join(n["le_hom_nay"]))
    if "hom_qua_nay_mai" in tt_hn:
        h = tt_hn["hom_qua_nay_mai"]
        L.append("Thời tiết Hà Nội (Open-Meteo): " + " | ".join(f"{x['ngay'][5:]}: {x['troi']}, {x['nhiet_thap']}–{x['nhiet_cao']}°C, mưa {x['mua_mm']} mm" for x in h))
        kk = tt_hn.get("khong_khi", {})
        if kk.get("aqi_us_cao_nhat") is not None:
            L.append(f"Không khí: AQI {kk['aqi_us_thap_nhat']}–{kk['aqi_us_cao_nhat']}, PM2.5 trung bình {kk['pm2_5_tb']}")
    else:
        L.append("Thời tiết: " + tt_hn.get("loi", "không có"))
    L += ["", f"**Kết quả kiểm: {'ĐẠT' if dat else 'KHÔNG ĐẠT'}**" + ("" if dat else " — " + "; ".join(ly_do)), "",
          "## Tóm tắt", ch.get("tom_tat", ""), "", "## Chuyện"]
    for x in ch.get("dien_bien") or []:
        L.append(f"**{x.get('gio')} · {x.get('noi')}** — {x.get('thay_duoc')}")
        if x.get("mit_cam"):
            L.append(f"  - Mít cảm: {x['mit_cam']} _({x.get('tam_trang_mit', '')})_")
        if x.get("loi_nguoi"):
            L.append(f"  - Lời: {x['loi_nguoi']}")
        if x.get("tieng_long"):
            L.append(f"  - Tiếng lòng Mít: _{x['tieng_long']}_")
    v = ch.get("dung_vong") or {}
    L += ["", "## Vòng", (f"Có dùng — vì: {v.get('vi_sao_hanh_vi_khong_du')}; giá: {v.get('gia_phai_tra')}" if v.get("co") else "Không dùng.")]
    L += ["", "## Dàn chuyện (logic sinh chuyện)", f"- Mồi: {dan.get('moi')} · nối: {', '.join(dan.get('tinh_tiet_dung') or [])}"]
    L += [f"- {x}" for x in dan.get("chuoi_nhan_qua") or []]
    L += [f"- Dạng: {j(dan.get('dang'))}", f"- Hạt gieo: {'; '.join(dan.get('hat_gieo') or [])}", "", "## Tình tiết máy sinh hôm nay"]
    L += [f"- [{x.get('id')}] ({x.get('nguon')}, {x.get('gio')}, {x.get('noi')}) {x.get('dieu_doi_khac')} — Mít bắt được: {x.get('dau_hieu_cho_bat_duoc')}"
          for x in tt.get("tinh_tiet") or []]
    if kq_kiem:
        L += ["", "## Biên tập chấm", kq_kiem.get("nhan_xet_nguoi_xem", "")]
        L += [f"- {'✓' if x.get('dat') else ('✗ nặng' if x.get('muc') != 'nhe' else '△ nhẹ')} {x.get('ma')}: {x.get('vi_sao', '')}" for x in kq_kiem.get("tieu_chi") or []]
    L += ["", f"## Chi phí thật lượt này: {chi['usd']} USD (model: {', '.join(chi['mo_hinh'])}; {chi['so_vong_viet']} vòng viết)"]
    return "\n".join(L) + "\n"


# ---------- chạy ----------
def viet(ngay):
    so = doc_so()
    if ngay <= so.get("ngay_cuoi", ""):
        raise T.DungLai(f"Ngày {ngay} không sau ngày cuối trong sổ ({so.get('ngay_cuoi')}) — đời Mít chỉ đi tới.")
    out = THU_MUC_NGAY / f"{ngay}.json"
    if out.exists() and json.loads(out.read_text()).get("dat") and not os.environ.get("CHO_VIET_LAI"):
        raise T.DungLai(f"Ngày {ngay} đã có chuyện ĐẠT ({out.name}). Muốn viết lại phải đặt CHO_VIET_LAI=1.")
    if out.exists():  # bản không đạt (sổ chưa ghi): giữ lại để đối chiếu, rồi viết lại ngày này
        out.rename(out.with_name(f"{ngay}_khong_dat_{len(list(THU_MUC_NGAY.glob(ngay + '_khong_dat_*.json'))) + 1}.json"))
        md = THU_MUC_NGAY / f"{ngay}.md"
        if md.exists():
            md.rename(md.with_name(out.stem + f"_khong_dat_{len(list(THU_MUC_NGAY.glob(ngay + '_khong_dat_*.md'))) + 1}.md"))
    nl = NL.gom(datetime.date.fromisoformat(ngay), so)
    if ngay > hom_nay():
        nl["ngay"]["ghi_chu"] = "ngày này chưa tới: thời tiết là dự báo"
    tt = sinh_tinh_tiet(nl)
    dan = ch = kq = None; gop_dan = gop_vai = None; dat = False; ly_do = []; vong_viet = 0
    for vong_viet in range(1, 4):
        if dan is None or gop_dan:
            dan = logic_sinh_chuyen(nl, tt, gop_dan, dan); ch = None; gop_vai = None
        ch = nhap_vai(nl, tt, dan, gop_vai, ch)
        ld, lv = kiem_luat(dan, ch, so)
        if not ld and not lv:
            kq, ld, lv = kiem_bien_tap(nl, dan, ch)
        print(f"vòng {vong_viet}: lỗi dàn {ld} | lỗi nhập vai {lv}", flush=True)
        if not ld and not lv:
            dat = True; break
        gop_dan = ld or None; gop_vai = lv if not ld else None; ly_do = ld + lv
    chi = {"usd": T.tong_chi(), "mo_hinh": sorted(T.DUNG), "so_vong_viet": vong_viet}
    THU_MUC_NGAY.mkdir(exist_ok=True)
    ket = {"ngay": ngay, "dat": dat, "ly_do_khong_dat": [] if dat else ly_do, "nguyen_lieu": nl, "tinh_tiet": tt,
           "dan_chuyen": dan, "chuyen": ch, "bien_tap": kq, "chi_phi": chi}
    out.write_text(json.dumps(ket, ensure_ascii=False, indent=1))
    (THU_MUC_NGAY / f"{ngay}.md").write_text(ban_doc(ngay, nl, tt, dan, ch, kq, chi, dat, ly_do), encoding="utf-8")
    if dat:
        ghi_so(so, ngay, dan, ch)  # chỉ chuyện ĐẠT mới thành chuyện đã xảy ra trong đời Mít
    with NHAT_KY.open("a") as f:
        f.write(j({"luc": datetime.datetime.utcnow().isoformat(timespec="seconds") + "Z", "loai": "sang_tac_ngay", "ngay": ngay,
                   "ten": (ch or {}).get("ten"), "dat": dat, "ly_do": ly_do if not dat else [], "usd_luot_nay": chi["usd"],
                   "mo_hinh": chi["mo_hinh"], "so_vong_viet": vong_viet}) + "\n")
    print(f"{'ĐẠT' if dat else 'KHÔNG ĐẠT'} · {ngay} · {(ch or {}).get('ten')} · {chi['usd']} USD", flush=True)
    return dat


def hom_nay():
    return (datetime.datetime.utcnow() + datetime.timedelta(hours=7)).date().isoformat()


def ngay_mac_dinh():
    """Hôm nay (giờ Hà Nội); nếu hôm nay đã có trong sổ thì là ngày kế tiếp sau ngày cuối của sổ."""
    d = hom_nay()
    if SO.exists():
        cuoi = json.loads(SO.read_text()).get("ngay_cuoi", "")
        if d <= cuoi:
            d = (datetime.date.fromisoformat(cuoi) + datetime.timedelta(days=1)).isoformat()
    return d


def main():
    che_do = sys.argv[1] if len(sys.argv) > 1 else "nguyen_lieu"
    ngay = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else ngay_mac_dinh()
    if che_do == "nguyen_lieu":
        so = json.loads(SO.read_text()) if SO.exists() else {}
        print(json.dumps(NL.gom(datetime.date.fromisoformat(ngay), so), ensure_ascii=False, indent=1))
        return
    if che_do == "viet":
        try:
            viet(ngay)
        except Exception as e:  # mọi lỗi đều ghi chi phí thật đã tiêu
            print("DỪNG:", type(e).__name__, e, flush=True)
            with NHAT_KY.open("a") as f:
                f.write(j({"luc": datetime.datetime.utcnow().isoformat(timespec="seconds") + "Z", "loai": "sang_tac_ngay", "ngay": ngay,
                           "ket_qua": "dung", "ly_do": f"{type(e).__name__}: {e}", "usd_luot_nay": T.tong_chi(), "mo_hinh": sorted(T.DUNG)}) + "\n")
            sys.exit(1)
        return
    raise SystemExit("chế độ: nguyen_lieu | viet")


if __name__ == "__main__":
    main()
