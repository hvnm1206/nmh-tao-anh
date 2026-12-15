// Bản đồ Ngôi nhà trong phim (15/12/2026, anh Hải: "tổng cả kho là hệ thống tổng, mỗi truyện post lên là 1 đánh dấu").
// Mỗi khái niệm có vị trí trên Ngôi nhà (VI_TRI) là một viên; viên sáng khi khái niệm đã có phim (tập xong).
// Viên của phim đang làm (idHien) cũng sáng và được khoanh trong phim. Hàm thuần: app gọi lúc gửi trạm 4–5, ghi vào kich_ban.the.ban_do.kho.
// Một nguồn: vị trí lấy từ VI_TRI (khai_niem.ts), trạng thái lấy từ danh sách tập — không nhập tay.
import { NHA, VI_TRI } from './khai_niem'
import type { Tap } from './mau'

export type VienNha = { id: string; co: boolean; hien: boolean }

export function khoNha(ds: Tap[], idHien?: string): Record<string, VienNha[]> {
  const coPhim = new Set(ds.filter((t) => !t.mau && t.trang_thai === 'xong' && t.phieu?.khai_niem).map((t) => t.phieu!.khai_niem!))
  const kq: Record<string, VienNha[]> = Object.fromEntries(NHA.map((n) => [n.ma, [] as VienNha[]]))
  for (const [id, v] of Object.entries(VI_TRI)) {
    if (!kq[v.vi]) continue
    kq[v.vi].push({ id, co: coPhim.has(id) || id === idHien, hien: id === idHien })
  }
  for (const ma of Object.keys(kq)) kq[ma].sort((a, b) => Number(b.co) - Number(a.co) || a.id.localeCompare(b.id))
  return kq
}
