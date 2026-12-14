// Trạng thái từng truyện vàng theo các tập đã/đang làm (14/12, trang Kho truyện) — hàm thuần, kiểm được bằng bộ kiểm
import type { Tap } from './mau'

export type TrangThai = { loai: 'xong' | 'dang' | 'chua'; tap?: Tap }
const khoIdCua = (t: Tap) => t.truyen?.kho_id ?? (t.y_truyen?.chon != null ? t.y_truyen.ds[t.y_truyen.chon]?.kho_id : undefined)

export function trangThaiTruyen(ds: Tap[]): Record<string, TrangThai> {
  const kq: Record<string, TrangThai> = {}
  for (const t of ds) {
    if (t.mau) continue
    const id = khoIdCua(t); if (!id) continue
    const loai = t.trang_thai === 'xong' ? 'xong' : 'dang'
    if (!kq[id] || (kq[id].loai === 'dang' && loai === 'xong')) kq[id] = { loai, tap: t }
  }
  return kq
}


// 15/12 (giám sát G-20261215-02): số "đã làm / đang làm" chỉ đếm trong các truyện ĐANG HIỆN ở Kho truyện,
// để khớp với số nhãn trên trang. Tập cũ dùng truyện không còn trong danh sách vàng thì đếm riêng (ngoai), không lẫn vào.
export function demKho(idHien: string[], tt: Record<string, TrangThai>) {
  const co = new Set(idHien)
  const trong = Object.entries(tt).filter(([id]) => co.has(id)).map(([, s]) => s)
  const ngoai = Object.entries(tt).filter(([id]) => !co.has(id)).map(([, s]) => s.tap!).filter(Boolean)
  return { tong: co.size, xong: trong.filter((s) => s.loai === 'xong').length, dang: trong.filter((s) => s.loai === 'dang').length, ngoai }
}
