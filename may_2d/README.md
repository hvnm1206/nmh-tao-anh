# Máy dựng phim hoạt hình 2D (phong cách đã chốt 03/12/2026)

Quy chuẩn hình: Project "NMH Ngụ ngôn Quản trị" → `thu_vien/nhan_vat/VISUAL_BIBLE_v2_2D.md`. Tập mẫu: `../tap_2d_ho/`.

```bash
# cần: Python 3 + numpy, ffmpeg, Node 22, GiveMotion + Chrome
GIVEMOTION=<đường dẫn>/givemotion/src/cli.js python3 may_2d/dung_2d.py tap_2d_ho ra.mp4
python3 may_2d/dung_2d.py tap_2d_ho ra.mp4 --chi-trang   # chỉ sinh trang HTML để soát
```

Đầu vào trong thư mục tập: `kich_ban.json` (nhân vật + biểu cảm, lời, cảnh, thẻ quản trị) và `tai_san/` (ảnh png, giọng wav gốc chưa tăng tốc).
Đầu ra: MP4 1920×1080 24 fps, tiếng −14 LUFS; thư mục `<ra>.dung/` chứa trang HTML và tệp trung gian.
