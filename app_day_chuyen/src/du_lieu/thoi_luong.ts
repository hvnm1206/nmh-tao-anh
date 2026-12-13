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

// Ước sớm ở trạm 2 / C1, khi mới có truyện (chưa chia cảnh): giả định số cảnh theo số đoạn và lời bình DÀI TỐI ĐA đúng như trạm 3 đọc
// (13/12: trước chỉ giả định 1 đoạn 50 chữ, thiếu câu hỏi 18 chữ + 1 khoảng nghỉ ≈ 5 giây → truyện sát trần lọt C1 rồi trạm 3 mới chặn).
export const BINH_TOI_DA = ['x '.repeat(SO.loi_binh.chu_toi_da).trim(), 'x '.repeat(SO.loi_binh.hoi_chu_toi_da).trim()]
export function uocTuTruyen(banChu: string) {
  const doan = banChu.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)
  const cau = doan.map((d) => d.split(/(?<=[.!?…])\s+/).filter(Boolean))
  const r = uocGiay({ canh: cau, binh: BINH_TOI_DA })
  const chuBinh = SO.loi_binh.chu_toi_da + SO.loi_binh.hoi_chu_toi_da
  // chu_truyen: chữ của riêng truyện; ngan_sach_chu: số chữ truyện tối đa để cả phim vừa trần (giữ nguyên số khoảng nghỉ)
  return { ...r, chu_truyen: r.chu - chuBinh, ngan_sach_chu: Math.max(0, Math.floor((SO.phim.giay_uoc_toi_da - r.nghi) / SO.doc.giay_moi_chu) - chuBinh) }
}

export const GIAY_UOC_TOI_DA = SO.phim.giay_uoc_toi_da
export const GIAY_TOI_DA = SO.phim.giay_toi_da
