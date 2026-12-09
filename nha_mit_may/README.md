# Máy NHÀ MÍT — tự sinh phim chibi theo phần

Mỗi lượt = 1 phần trọn vẹn: 3 tập (30–45 giây/tập) + bản ghép ~2 phút kết "Còn tiếp…". Không cần người nhập.

- Chạy: workflow `nha_mit` (che_do `lam_tiep`). `kich_ban` = chỉ sinh kịch bản để đọc trước, lượt `lam_tiep` sau dựng tiếp từ đó.
- Trạm: Lập phần (GPT-4.1) → Viết từng tập (GPT-4.1) → Kiểm (luật máy + GPT-4.1-mini chấm; trượt thì viết lại kèm lý do, tối đa 3 lần) → Đóng gói (`dong_goi.py`, cùng định dạng Phần 1) → `day_chuyen` tai_san/dung từng tập → ghép phần → ghi sổ.
- `the_gioi.json`: bối cảnh IP đã duyệt (nhân vật, vòng, logic 5 bước, nhịp, mạch mùa). Không chứa tình huống/câu thoại.
- `nang_luc.json`: kho năng lực chó có nguồn nghiên cứu thật; máy chỉ được dùng các mục này.
- `so.json`: sổ nhân quả (phần/tập đã ra, cặp người–năng lực đã dùng, quan hệ, móc mở, mạch mùa).
- `dang_lam.json`: phần đang làm dở (có khi chạy `kich_ban` hoặc khi lượt trước dừng giữa chừng).
- `nhat_ky.jsonl`: mỗi lượt một dòng — link phim, điểm chấm, chi phí thật (GPT + ảnh/giọng).
- Kho hình `nha_mit_chibi/` + danh mục `kho.json`: hình vẽ mới được cất lại để tập sau dùng, không vẽ lại.
- Chốt an toàn: 1 lượt tốn > 3 USD thì dừng (chống lỗi lặp, không phải ngân sách).
- Đổi model trạm Viết: biến môi trường `MO_HINH_VIET`.
