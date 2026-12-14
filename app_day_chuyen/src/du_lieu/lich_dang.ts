// Lịch đăng Facebook và đọc đường giữ chân (14/12/2026) — hàm thuần, dùng chung cho trang phim và trang Số liệu FB.
import SO from './so_lieu.json' with { type: 'json' }

export type BaiFb = { luc: string }
// Bài Reels gần nhất (theo lần kéo số liệu) và giờ nên đăng bài kế: cách ≥ so_lieu.dang_fb.cach_toi_thieu_gio
export function goiYDang(ds: BaiFb[], bayGio: number, gio = SO.dang_fb.cach_toi_thieu_gio) {
  const ts = ds.map((x) => Date.parse(String(x.luc).replace(/\+0000$/, 'Z'))).filter((n) => !Number.isNaN(n))
  if (!ts.length) return null
  const ganNhat = Math.max(...ts), nenSau = ganNhat + gio * 3600_000
  return { ganNhat, nenSau, du: bayGio >= nenSau, conGio: Math.max(0, (nenSau - bayGio) / 3600_000) }
}
// Phần trăm lượt phát còn xem ở p% thời lượng phim (đường post_video_retention_graph có 41 điểm, mỗi điểm 2,5% thời lượng)
export function giuPhan(rg: Record<string, number> | null | undefined, p: number) {
  if (!rg) return null
  const x = p / 2.5, a = Math.floor(x), b = Math.min(40, a + 1), va = rg[String(a)], vb = rg[String(b)] ?? va
  return va == null ? null : 100 * (va + (vb - va) * (x - a))
}
