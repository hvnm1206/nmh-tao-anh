# NMH Story Engine — IP Gà & Trứng

Tự sinh truyện dài kỳ Gà & Trứng và đưa qua dây chuyền làm phim, không cần người nhập.

- Chạy: Actions → workflow `ga_trung` → nhập số tập.
- Mỗi tập: sinh chuỗi sự kiện (trạm 1–7) → viết (trạm 8) → kiểm gene (trạm 9) → đóng gói `phim/GT-xxx` (trạm 10) → `day_chuyen` (tai_san, dung).
- `kho/kho.sqlite`: trạng thái thế giới (vùng, luật, cộng đồng, nhân vật, quan hệ, sự kiện, tuyến treo); tập sau đọc tiếp từ đây.
- `nhan_vat/`: ảnh nhân vật đã vẽ, dùng lại qua các tập.
- `nhat_ky.jsonl`: nhật ký từng tập (bằng chứng không có đầu vào thủ công).
- `chi_phi.json`: tiền GPT theo tháng; trần 5 USD/tháng, chạm trần tự dừng.
- Không sửa gì của dây chuyền Ngụ ngôn Quản trị.
