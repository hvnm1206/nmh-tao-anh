"""Khâu PHIM của máy NHÀ MÍT: chuyện của một ngày (ngay/<ngày>.json) → 1 tập phim chibi.
  python3 lam_phim.py <YYYY-MM-DD>
Trạm: chuyển thể (GPT: chuyện ngày → kịch bản 1 tập, hình kể chuyện, lời ít) → luật máy dựng → đóng gói (dong_goi.py)
→ vẽ/đọc (day_chuyen tai_san) → cất kho hình → dựng (day_chuyen dung). Chạy trong GitHub Actions.
Chỉ làm phim từ chuyện đã vào đời Mít (đạt kiểm, hoặc anh Hải nhận: biến NHAN="<lời anh>")."""
import datetime, json, os, sys
from pathlib import Path
import tram as T
import dong_goi as G
import chay as C
import sang_tac as S

GOC = Path(__file__).parent
MAX_HINH = 8           # khung vẽ mới tối đa mỗi tập (hình kể chuyện)
SO_CAU = (8, 14)       # 30–60 giây
MH_CHUYEN_THE = os.environ.get("MH_CHUYEN_THE", "gpt-5.4")


def chuyen_the(ch, dan, tg, gop_y=None, ban_truoc=None):
    kho = T.kho_hinh()
    he = ("Bạn chuyển thể chuyện một ngày của series phim ngắn chibi tiếng Việt 'NHÀ MÍT' thành kịch bản MỘT tập 30–60 giây. "
          "Giữ đúng chuyện, không thêm tình tiết. HÌNH KỂ CHUYỆN: chọn những khoảnh khắc chính theo đúng mạch ngày và mỗi hành động chính "
          "có một khung hình riêng — dùng cảnh 'tranh' (khung minh họa toàn cảnh) cho hành động của Mít và người; mô tả tranh (mo_ta_en) phải "
          "vẽ ĐÚNG việc đang xảy ra trong các câu của cảnh đó, là MỘT khoảnh khắc đứng yên (không tả chuỗi hành động nối tiếp — "
          "hai việc nối nhau thì tách thành hai tranh), và ghi rõ nét mặt, tư thế của TỪNG nhân vật đúng cảm xúc lúc đó (chuyện căng thì "
          "không ai cười). Mỗi tranh tối đa 5 nhân vật, liệt kê đủ id mọi nhân vật có mặt trong 'nv'. Lời trong cảnh phải khớp hình của cảnh (không nói một đằng, hình một nẻo). "
          "LỜI ÍT: người xem hiểu chuyện qua hình; lời kể (ke) chỉ là câu rất ngắn nối thời gian/chỗ; tiếng lòng Mít (ai=mit) rất ít, ngắn, "
          "cảm giác chó; lời người (đúng tên nhân vật) tự nhiên kiểu Hà Nội. Mít không nói với người; người không nghe thấy Mít. "
          "Không dùng vòng nếu chuyện không dùng. Trường 'chu' là đúng lời được đọc thành tiếng, không có ngoặc, không lời dẫn. "
          f"Tối đa {MAX_HINH} hình mới; nền/tranh/nét mặt có sẵn trong kho dùng lại khi khớp. Nhân vật chưa có hình vẫn dùng được (máy tự vẽ "
          "hình gốc). Động tác chỉ chọn trong danh sách cho phép. Mọi câu nằm trong đúng một cảnh, đúng thứ tự. Câu tối đa 20 chữ. "
          "Chỉ trả JSON đúng mẫu.")
    nd = {"chuyen_ngay": ch, "dan_chuyen": {k: dan.get(k) for k in ("chuoi_nhan_qua", "nguoi_hieu", "ket_ngay")},
          "nhan_vat": tg["nhan_vat"], "kho_hinh": T.mo_ta_kho(tg, kho), "dong_tac_cho_phep": T.dong_tac_hop_le(), "mau_tra_ve": T.MAU_TAP}
    if gop_y:
        nd["ban_truoc"] = ban_truoc; nd["ban_truoc_bi_tra_lai_vi"] = gop_y
        nd["yeu_cau_sua"] = "Sửa đúng các lỗi trên, trả lại TOÀN BỘ kịch bản theo mẫu."
    return T.goi(MH_CHUYEN_THE, he, json.dumps(nd, ensure_ascii=False), suy_luan="medium")


def main(ngay):
    f = S.THU_MUC_NGAY / f"{ngay}.json"; d = json.loads(f.read_text())
    if not d.get("dat"):
        if not os.environ.get("NHAN"):
            raise T.DungLai(f"Chuyện {ngay} chưa đạt và anh chưa nhận — không làm phim.")
        so = S.doc_so()
        if ngay <= so.get("ngay_cuoi", ""):
            raise T.DungLai("Sổ đã qua ngày này.")
        d["dat"] = True; d["nhan_boi_anh"] = os.environ["NHAN"]; f.write_text(json.dumps(d, ensure_ascii=False, indent=1))
        S.ghi_so(so, ngay, d["dan_chuyen"], d["chuyen"]); C.git_day(f"NHÀ MÍT: anh Hải nhận chuyện {ngay} vào đời Mít")
    ma = "MIT-N" + ngay.replace("-", "")
    tg = T.the_gioi({}); kho = T.kho_hinh(); kb = None; gop = None
    if not (C.REPO / "phim" / ma / "kich_ban.json").exists():
        for lan in range(3):
            kb = chuyen_the(d["chuyen"], d["dan_chuyen"], tg, gop, kb)
            loi = T.kiem_luat(kb, set(tg["nhan_vat"]), set(tg["giong"]), kho, [], max_hinh=MAX_HINH, so_cau=SO_CAU)
            print(f"chuyển thể lần {lan + 1}:", loi or "đạt luật máy", flush=True)
            if not loi:
                break
            gop = loi
        else:
            raise T.DungLai(f"chuyển thể 3 lần chưa đạt luật máy: {gop}")
        ve, tk = G.dong_goi(ma, kb, tg, [], None)
        (C.REPO / "phim" / ma / "them_kho.json").write_text(json.dumps(tk, ensure_ascii=False, indent=1))
        print("vẽ mới:", ve, flush=True)
        C.git_day(f"NHÀ MÍT {ma}: kịch bản phim từ chuyện {ngay}")
    tk = json.loads((C.REPO / "phim" / ma / "them_kho.json").read_text())
    if not C.da_xong(ma, "tai_san"):
        T.kiem_chot(); kq = C.chay_buoc(ma, "tai_san"); T.CHI["anh_giong"] += kq.get("usd") or 0
        if kq.get("trang_thai") != "xong":
            raise T.DungLai(f"{ma}: vẽ/đọc lỗi ({kq.get('trang_thai')}) — xem phim/{ma}/log_tai_san.txt")
    cat = G.cat_kho(ma, tk); C.git_day(f"NHÀ MÍT {ma}: cất {len(cat)} hình vào kho")
    if not C.da_xong(ma, "dung"):
        kq = C.chay_buoc(ma, "dung")
        if kq.get("trang_thai") != "xong":
            raise T.DungLai(f"{ma}: dựng lỗi — xem phim/{ma}/log_dung.txt")
    return ma


if __name__ == "__main__":
    ngay = sys.argv[1]; dong = {"luc": datetime.datetime.utcnow().isoformat(timespec="seconds") + "Z", "loai": "phim_ngay", "ngay": ngay}
    try:
        ma = main(ngay); dong.update({"ket_qua": "xong", "ma": ma, "phim": C.XEM.format(ma)})
    except Exception as e:
        import traceback; traceback.print_exc(); dong.update({"ket_qua": "dung", "ly_do": f"{type(e).__name__}: {e}"})
    dong.update({"usd_luot_nay": T.tong_chi(), "usd_gpt": round(T.CHI["gpt"], 4), "usd_anh_giong": round(T.CHI["anh_giong"], 4), "mo_hinh": sorted(T.DUNG)})
    with open(S.NHAT_KY, "a") as fh:
        fh.write(json.dumps(dong, ensure_ascii=False) + "\n")
    C.git_day(f"NHÀ MÍT phim {ngay}: {dong['ket_qua']}")
    print(json.dumps(dong, ensure_ascii=False, indent=1), flush=True)
    sys.exit(0 if dong["ket_qua"] == "xong" else 1)
