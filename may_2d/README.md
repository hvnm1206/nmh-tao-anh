# Máy dựng phim hoạt hình 2D (phong cách đã chốt 03/12/2026)

Quy chuẩn hình: Project "NMH Ngụ ngôn Quản trị" → `thu_vien/nhan_vat/VISUAL_BIBLE_v2_2D.md`. Tập mẫu: `../tap_2d_ho/`.

```bash
# cần: Python 3 + numpy, ffmpeg, Node 22, GiveMotion + Chrome
GIVEMOTION=<đường dẫn>/givemotion/src/cli.js python3 may_2d/dung_2d.py tap_2d_ho ra.mp4
python3 may_2d/dung_2d.py tap_2d_ho ra.mp4 --chi-trang   # chỉ sinh trang HTML để soát
```

Đầu vào trong thư mục tập: `kich_ban.json` (nhân vật + biểu cảm, lời, cảnh, thẻ quản trị) và `tai_san/` (ảnh png, giọng wav gốc chưa tăng tốc).
Đầu ra: MP4 1920×1080 24 fps, tiếng −14 LUFS; thư mục `<ra>.dung/` chứa trang HTML và tệp trung gian.

## Chuyển động bằng mã (05/12/2026, không tốn thêm ảnh/giọng)
- Cảnh `nv`, mỗi nhân vật: `huong` (`trai`/`phai`: hướng của ảnh gốc), `dong`: `[{luc: mã lời, kieu, tre}]`.
  `kieu`: dung_len, buoc_toi, vao_trai, vao_phai, ra_trai, ra_phai, gat_dau, lac_dau, giat_minh, nhay, cui, run. Mốc = lúc câu `luc` bắt đầu + `tre` giây.
- Người nghe tự quay mặt về người đang nói (lật ảnh mượt 0,2 giây).
- `mo_dau: {loi: mã}` ở gốc kịch bản: phát trước câu đó ở cận cảnh ngay giây đầu; tên truyện thành dải chữ dưới.
- Hiệu ứng `reo`: cả cảnh nảy theo nhịp. Tranh: máy quay vào–ra êm, đẩy nhẹ đầu cảnh, trôi nhẹ như cầm tay.

## Bản dọc toàn màn hình (05/12/2026, không tốn thêm)
- `dung_2d.py` dựng thêm một lượt trang không chữ (`index_doc.html`), cắt khung 896×1080 bám theo người đang nói (gần đúng theo máy quay của trang), phóng 1080×1300 → `<ra>.canh_doc.mp4`; lúc lời bình thì giữa khung, hiện hình ngôi nhà quản trị.
- `doc_916.py` thấy `canh_doc` trong lịch chữ thì dùng bố cục toàn màn hình: đầu khung gọn (tên truyện, khái niệm · hệ thống), cảnh ở giữa, chữ đang đọc lớn ở dưới. Bỏ qua bằng `--khong-doc` ở `dung_2d.py`.
