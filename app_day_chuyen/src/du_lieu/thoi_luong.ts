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
// 13/12 (P-029 lần 2): KHÔNG giả định lời bình dài tối đa nữa — truyện là phần chính, lời bình co giãn 25–50 chữ theo NGÂN SÁCH còn lại.
// Truyện vừa ⇔ còn chỗ cho lời bình ngắn nhất (chu_toi_thieu) + dự phòng chia cảnh. Trạm 3 bắt lời bình nằm trong ngân sách (mã kiểm LB-07).
const L = SO.loi_binh, NG = SO.doc.nghi, S = SO.doc.giay_moi_chu, DU_PHONG = SO.phim.du_phong_giay
const NGHI_BINH = NG.truoc_binh + 2 * NG.giua_binh // giả định có cả đoạn đọc và câu hỏi
const chiaTruyen = (banChu: string) => banChu.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((d) => d.split(/(?<=[.!?…])\s+/).filter(Boolean))
export const uocChiTruyen = (banChu: string) => uocGiay({ canh: chiaTruyen(banChu), binh: [] })
// Số chữ tối đa cho lời bình (đoạn đọc + câu hỏi) để cả phim ≤ trần, không vượt mức tối đa của lời bình
export function nganSachLoiBinh(banChu: string) {
  const g = uocChiTruyen(banChu).giay
  return Math.min(L.chu_toi_da + L.hoi_chu_toi_da, Math.floor((SO.phim.giay_uoc_toi_da - DU_PHONG - g - NGHI_BINH) / S + 1e-9))  // +1e-9: chống sai số số thực ngay tại trần
}
export function uocTuTruyen(banChu: string) {
  const r = uocChiTruyen(banChu), chuTruyen = r.chu
  const giay = r.giay + NGHI_BINH + L.chu_toi_thieu * S + DU_PHONG // truyện + lời bình NGẮN NHẤT + dự phòng
  return { giay, chu: chuTruyen + L.chu_toi_thieu, nghi: r.nghi + NGHI_BINH + DU_PHONG, chu_truyen: chuTruyen, ngan_sach_lb: nganSachLoiBinh(banChu),
    ngan_sach_chu: Math.max(0, Math.floor((SO.phim.giay_uoc_toi_da - DU_PHONG - r.nghi - NGHI_BINH) / S + 1e-9) - L.chu_toi_thieu) }
}

// Ngân sách lời bình CHÍNH XÁC sau khi đã chia cảnh (trạm 3): cảnh thật, không cần dự phòng
export function nganSachLoiBinhTuKichBan(kb: { loi: Record<string, { chu: string }>; canh: { loi: string[] }[] }) {
  const g = uocTuKichBan(kb, {}).giay
  return Math.min(L.chu_toi_da + L.hoi_chu_toi_da, Math.floor((SO.phim.giay_uoc_toi_da - g - NGHI_BINH) / S + 1e-9))
}
// Số giây hiện cho anh: LÀM TRÒN LÊN để khớp điều kiện chặn "> trần" (không bao giờ hiện "60 > 60")
export const giayHien = (g: number) => Math.ceil(g - 1e-9)

export const GIAY_UOC_TOI_DA = SO.phim.giay_uoc_toi_da
export const GIAY_TOI_DA = SO.phim.giay_toi_da
