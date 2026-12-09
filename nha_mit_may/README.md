# MÁY SÁNG TÁC CHUYỆN THƯỜNG NGÀY CỦA MÍT (từ 09/12/2026 — thay khâu sáng tác cũ)

Thiết kế: tài liệu dự án `claude/thiet-ke-mo-phong.md` bản 2. Căn cứ: hiến chương (bản chép `kho/hien-chuong-nha-mit.md`).
Mỗi lượt = chuyện của MỘT ngày, đầu ra là chữ (`ngay/<ngày>.md` để đọc, `.json` đầy đủ). Chưa dựng phim.

- Chạy: workflow `nha_mit_ngay` — `nguyen_lieu` (miễn phí, chỉ gom) | `viet` (tốn tiền GPT, chỉ khi anh Hải cho phép).
- Trạm: gom nguyên liệu (`lich.py` âm lịch/lễ/Tết, `nguyen_lieu.py` thời tiết + không khí Hà Nội thật từ Open-Meteo, sổ)
  → sinh tình tiết → logic sinh chuyện → nhập vai Mít → kiểm (luật máy + biên tập GPT, trượt thì làm lại có lý do, tối đa 3 vòng) → ghi sổ.
- Luật máy (`kiem_luat`): lặp dạng (người chính + nguồn, hành vi chính, tầng tâm tư), vòng không quá 1 lần / 3 ngày và phải có giá,
  mỗi diễn biến phải quay được thành hình, tiếng lòng ngắn và tối đa nửa số diễn biến, đúng thứ tự giờ, có căn cứ.
- Nền: `kho/kho-hieu-cho.md`, `kho/kho-doi-thuong.md`, `nang_luc.json`, nhân vật + vòng trong `the_gioi.json` (chỉ đọc `nhan_vat`, `vong`).
- Sổ: `so_ngay.json` (khởi tạo bằng `khoi_tao_so_ngay.py giu_phan2|bo_phan2` theo quyết định của anh). Chỉ chuyện ĐẠT mới ghi sổ; đời Mít chỉ đi tới.
- Chi phí thật mỗi lượt ghi ở `nhat_ky.jsonl` (loai = sang_tac_ngay), kể cả lượt hỏng. Chốt an toàn 3 USD/lượt.
- Model từng trạm đổi bằng biến môi trường `MH_*` / `SL_*` (xem đầu `sang_tac.py`).

Khâu dựng phim giữ nguyên (`dong_goi.py`, `chay.py`, kho hình `nha_mit_chibi/`), sẽ nối sau khi anh duyệt chữ.
KHÔNG chạy workflow `nha_mit` cũ (che_do lam_tiep|kich_ban): nó dùng khâu sáng tác cũ đã bỏ (lap_phan/viet_tap/cham, logic 5 bước).

---
## (CŨ — đã bỏ khâu sáng tác) Máy tự sinh phim theo phần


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
