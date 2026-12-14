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


// 15/12 (giám sát G-20261215-02/-04): số "đã làm / đang làm" chỉ đếm trong các truyện ĐANG HIỆN ở Kho truyện,
// để khớp với số nhãn trên trang. Tập cũ dùng truyện không còn trong danh sách vàng thì đếm riêng theo TỪNG TẬP (ngoai), không lẫn vào, không ẩn.
export function demKho(idHien: string[], ds: Tap[]) {
  const co = new Set(idHien), tt = trangThaiTruyen(ds)
  const trong = idHien.map((id) => tt[id]).filter(Boolean)
  const ngoai = ds.filter((t) => !t.mau && khoIdCua(t) && !co.has(khoIdCua(t)!))
  return { tong: co.size, xong: trong.filter((s) => s.loai === 'xong').length, dang: trong.filter((s) => s.loai === 'dang').length, ngoai }
}

// Dòng tiêu đề Kho truyện — hàm thuần để bộ kiểm chắc chắn tập cũ luôn được nêu (không ẩn)
export function tieuDeKho(d: ReturnType<typeof demKho>) {
  const cu = d.ngoai.length ? ` · ${d.ngoai.length} tập cũ dùng truyện không còn trong danh sách vàng (${d.ngoai.map((x) => x.ma).sort().join(', ')})` : ''
  return `${d.tong} truyện · ${d.xong} đã làm xong · ${d.dang} đang làm${cu} · bấm "Làm phim truyện này" không tốn tiền (tiền chỉ tính khi anh bấm "Chọn truyện" ở C0)`
}
