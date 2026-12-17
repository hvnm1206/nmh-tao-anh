// Ước thời lượng phim TRƯỚC khi vẽ ảnh (audit 11/12: trước đây chỉ biết sau khi dựng, lúc tiền đã tiêu).
// Cùng công thức khoảng nghỉ với máy dựng may_2d/dung_2d.py (cả hai đọc so_lieu.json); giọng đo 0,27 giây/chữ.
import SO from './so_lieu.json' with { type: 'json' }

const dem = (x: string) => (x ?? '').trim().split(/\s+/).filter(Boolean).length

export type DauVaoUoc = { canh: string[][]; binh: string[] } // canh: các câu của từng cảnh; binh: các tệp đọc lời bình (đoạn đọc, câu hỏi)
export function uocGiay({ canh, binh }: DauVaoUoc) {
  const N = SO.doc.nghi, s = SO.doc.giay_moi_chu
  const soCau = canh.reduce((a, c) => a + c.length, 0)
  const chu = canh.flat().reduce((a, x) => a + dem(x), 0) + binh.reduce((a, x) => a + dem(x), 0)
  const nghi = N.dau + Math.max(0, canh.length - 1) * N.giua_canh + soCau * N.giua_cau + canh.length * N.cuoi_canh
    + (binh.length ? N.truoc_binh + binh.length * N.giua_binh : 0) + N.cuoi
  return { giay: chu * s + nghi, chu, nghi }
}

// Từ kịch bản đã phân cảnh (kich_ban.json) và lời bình
export function uocTuKichBan(kb: { loi: Record<string, { chu: string }>; canh: { loi: string[] }[] }, the: { tieu_de?: string; doan?: string; hoi?: string }) {
  const binh = [`${the.tieu_de ?? ''} ${the.doan ?? ''}`.trim(), (the.hoi ?? '').trim()].filter(Boolean)
  return uocGiay({ canh: kb.canh.map((c) => c.loi.map((m) => kb.loi[m]?.chu ?? '')), binh })
}

// Ước sớm ở trạm 2 / C1 (chưa chia cảnh: mỗi đoạn coi là một cảnh).
// 13/12 (P-029 lần 2): KHÔNG giả định lời bình dài tối đa nữa — truyện là phần chính, lời bình co giãn theo NGÂN SÁCH còn lại (so_lieu.loi_binh; 17/12: 16–34 chữ, 2 câu).
// Truyện vừa ⇔ còn chỗ cho lời bình ngắn nhất (chu_toi_thieu). Dự phòng chia cảnh chỉ để báo "sát trần" (14/12). Trạm 3 bắt lời bình nằm trong ngân sách (mã kiểm LB-07).
const L = SO.loi_binh, NG = SO.doc.nghi, S = SO.doc.giay_moi_chu, DU_PHONG = SO.phim.du_phong_giay
const NGHI_BINH = NG.truoc_binh + 2 * NG.giua_binh // giả định có cả đoạn đọc và câu hỏi
const chiaTruyen = (banChu: string) => banChu.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((d) => d.split(/(?<=[.!?…])\s+/).filter(Boolean))
export const uocChiTruyen = (banChu: string) => uocGiay({ canh: chiaTruyen(banChu), binh: [] })
// Số chữ tối đa cho lời bình (đoạn đọc + câu hỏi) để cả phim ≤ trần, không vượt mức tối đa của lời bình
// 14/12 (P-031 lần 2): ngân sách lời bình KHÔNG trừ dự phòng. Trừ dự phòng ở đây là phạt hai lần: P-031 bị ép đúng 25 chữ cho cả 3 việc (luật lúc đó),
// giám khảo chê "chưa giải nghĩa" 3 lần, phí 0,08 USD. Sai số ước theo đoạn đã có chốt: trạm 3 chia cảnh xong tính lại theo CẢNH THẬT
// và viết lại lời bình gọn nếu quá trần (nganSachLoiBinhTuKichBan); trạm 4 đo giọng thật trước khi vẽ ảnh.
// Truyện qua cổng trạm 2 ⇔ ngân sách này ≥ chu_toi_thieu (sàn chỉ để phòng thủ).
export function nganSachLoiBinh(banChu: string) {
  const g = uocChiTruyen(banChu).giay
  return Math.max(L.chu_toi_thieu, Math.min(L.chu_toi_da + L.hoi_chu_toi_da, Math.floor((SO.phim.giay_uoc_toi_da - g - NGHI_BINH) / S + 1e-9)))  // +1e-9: chống sai số số thực ngay tại trần
}
// 14/12 (P-031 "Sói gầy và chó béo" bị chặn 6 lần, tốn 0,30 USD): dự phòng 3,5 giây trước đây là TƯỜNG CỨNG ở trạm 2 → truyện 149 chữ
// (ước thật ~57 giây) bị loại, trong khi P-029 158 chữ đo thật 59,4 giây. Sai số ±3 giây là của ƯỚC, không phải của truyện;
// chỗ chắc chắn là trạm 4 (đọc giọng, đo thật, quá trần thì KHÔNG vẽ ảnh). Nên:
//   giay      = truyện + lời bình ngắn nhất (KHÔNG cộng dự phòng) → cổng chặn (C1, trạm 2)
//   sat_tran  = giay + dự phòng > trần → vẫn lên C1, kèm cảnh báo "sát trần"
//   ngan_sach_chu = số chữ truyện để HẾT sát trần (mục tiêu khi máy kể gọn); ngan_sach_chu_toi_da = số chữ tối đa để qua cổng
export function uocTuTruyen(banChu: string) {
  const r = uocChiTruyen(banChu), chuTruyen = r.chu
  const giay = r.giay + NGHI_BINH + L.chu_toi_thieu * S // truyện + lời bình NGẮN NHẤT
  const chuToiDa = (duPhong: number) => Math.max(0, Math.floor((SO.phim.giay_uoc_toi_da - duPhong - r.nghi - NGHI_BINH) / S + 1e-9) - L.chu_toi_thieu)
  return { giay, giay_du_phong: giay + DU_PHONG, sat_tran: giay <= SO.phim.giay_uoc_toi_da && giay + DU_PHONG > SO.phim.giay_uoc_toi_da,
    chu: chuTruyen + L.chu_toi_thieu, nghi: r.nghi + NGHI_BINH, chu_truyen: chuTruyen, ngan_sach_lb: nganSachLoiBinh(banChu),
    ngan_sach_chu: chuToiDa(DU_PHONG), ngan_sach_chu_toi_da: chuToiDa(0) }
}

// Truyện ĐẠT mọi luật chất lượng, chỉ vướng độ dài (TR-06). Một nguồn cho máy chủ (chặn kể lại vô ích) và app (đổi nút).
export const chiVuongDoDai = (t?: { dung?: boolean; ket_luan?: string; qua_dai?: number; cham?: { dat: boolean }[] } | null) =>
  !!t && !t.dung && t.ket_luan !== 'dat' && t.qua_dai != null && !!t.cham?.length && t.cham.every((x) => x.dat)

// Ngân sách lời bình CHÍNH XÁC sau khi đã chia cảnh (trạm 3): cảnh thật, không cần dự phòng
export function nganSachLoiBinhTuKichBan(kb: { loi: Record<string, { chu: string }>; canh: { loi: string[] }[] }) {
  const g = uocTuKichBan(kb, {}).giay
  return Math.min(L.chu_toi_da + L.hoi_chu_toi_da, Math.floor((SO.phim.giay_uoc_toi_da - g - NGHI_BINH) / S + 1e-9))
}
// Số giây hiện cho anh: LÀM TRÒN LÊN để khớp điều kiện chặn "> trần" (không bao giờ hiện "60 > 60")
export const giayHien = (g: number) => Math.ceil(g - 1e-9)

export const GIAY_UOC_TOI_DA = SO.phim.giay_uoc_toi_da
export const GIAY_TOI_DA = SO.phim.giay_toi_da

// 14/12 (TR-08, thiết kế claude/THIET_KE_3_giay_dau.md): truyện chỉ trượt luật mở đầu bằng xung đột — mọi luật khác đạt, không quá dài,
// trọng tâm đạt. Máy chủ (trạm 2) kể lại tối đa 1 lần cho luật này rồi đưa lên C1 kèm nhãn; không bao giờ thành vòng tốn tiền.
export function chiVuongMoDau(t: { dung?: boolean; ket_luan?: string; qua_dai?: number | null; cham?: { ma: string; dat: boolean }[] }) {
  const truot = (t.cham ?? []).filter((c) => !c.dat)
  return !t.dung && t.ket_luan !== 'dat' && t.qua_dai == null && truot.length > 0 && truot.every((c) => c.ma === 'TR-08')
}
