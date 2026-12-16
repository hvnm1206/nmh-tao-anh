// Số liệu Facebook của trang (14/12/2026, anh Hải: "có cách nào để mày theo dõi trang?").
// Đọc qua Graph API chính thức (Video Insights cho Reels). Chỉ ĐỌC, không đăng, không sửa gì trên trang.
// Mã khóa: FB_APP_ID, FB_APP_SECRET trong biến môi trường Netlify (anh tự dán). Mã trang (không hết hạn) đổi trên máy chủ, cất trong Blobs "fb" — không trả ra trình duyệt.
import { getStore } from '@netlify/blobs'
import { dsTap } from './chuyen.mts'

const GV = 'v25.0', G = `https://graph.facebook.com/${GV}`
export const khoFb = () => getStore({ name: 'fb', consistency: 'strong' })
type KetNoi = { page_id: string; page_name: string; token: string; luc: string }
type Trang = { id: string; name: string; access_token: string }

async function goi(duong: string, q: Record<string, string>) {
  const u = new URL(`${G}/${duong}`)
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v)
  const r = await fetch(u.toString())
  const d = (await r.json().catch(() => ({}))) as any
  if (!r.ok || d.error) throw new Error(d.error?.message ?? `HTTP ${r.status}`)
  return d
}

// Mã người dùng ngắn hạn (Graph API Explorer) → mã dài hạn → mã TRANG không hết hạn
export async function ketNoi(maNgan: string, trangId?: string) {
  const id = Netlify.env.get('FB_APP_ID'), bm = Netlify.env.get('FB_APP_SECRET')
  if (!id || !bm) throw new Error('Thiếu FB_APP_ID hoặc FB_APP_SECRET trong biến môi trường Netlify.')
  const dai = await goi('oauth/access_token', { grant_type: 'fb_exchange_token', client_id: id, client_secret: bm, fb_exchange_token: maNgan.trim() })
  const ds = ((await goi('me/accounts', { access_token: dai.access_token, fields: 'id,name,access_token', limit: '100' })).data ?? []) as Trang[]
  if (!ds.length) throw new Error('Mã không thấy trang nào. Khi tạo mã, chọn đúng trang và đủ 3 quyền: pages_show_list, pages_read_engagement, read_insights.')
  const t = trangId ? ds.find((x) => x.id === trangId) : ds.length === 1 ? ds[0] : undefined
  if (!t) return { can_chon: ds.map((x) => ({ id: x.id, ten: x.name })) }
  const kn: KetNoi = { page_id: t.id, page_name: t.name, token: t.access_token, luc: new Date().toISOString() }
  await khoFb().setJSON('ket_noi', kn)
  return { trang: t.name }
}

const CHI_SO = ['blue_reels_play_count', 'fb_reels_total_plays', 'fb_reels_replay_count', 'post_impressions_unique', 'post_video_avg_time_watched', 'post_video_view_time', 'post_video_followers', 'post_video_social_actions', 'post_video_retention_graph', 'post_video_views']
// 16/12: post_video_views = lượt xem ≥3 giây (Meta). Thử thêm — Reels có thể không trả; mỗi chỉ số kéo riêng, lỗi chỉ ghi vào loi_chi_so, không làm hỏng chỉ số khác.

// Đường giữ chân → % còn xem ở giây s. Meta trả các điểm chia đều thời lượng (khóa 0…n-1); quy ra giây theo độ dài phim.
export function giuChan(rg: Record<string, number> | undefined, dai: number, s: number) {
  if (!rg || !dai) return null
  const k = Object.keys(rg).map(Number).filter((x) => !Number.isNaN(x)).sort((a, b) => a - b)
  if (k.length < 2) return null
  const n = k[k.length - 1], vi = (s / dai) * n, a = Math.floor(vi), b = Math.min(n, a + 1)
  const va = rg[String(a)], vb = rg[String(b)]
  if (va == null || vb == null) return null
  return (va + (vb - va) * (vi - a)) * 100
}

// Khớp bài Facebook ↔ phim trong app (14/12: khớp theo thời lượng ±0,6 giây nhầm P-028 thành P-026 vì cùng 39,3 giây, bỏ sót P-030).
// Thứ tự ưu tiên (thử trên 24 bài thật ngày 14/12):
//   1) thời lượng khớp (≤ 0,6 giây) và đã duyệt C3 trước giờ đăng → phim duyệt C3 gần giờ đăng nhất (P-026/P-028 cùng 39,3 giây);
//   2) lệch ≤ 3 giây và đã duyệt C3 trước giờ đăng → như trên (bản đăng là lần dựng khác, P-030);
//   3) thời lượng khớp, không cần C3 (phim cũ thiếu dấu C3 hoặc duyệt sau khi đăng) → lệch ít nhất.
// Mỗi lần duyệt C3 của phim (phim dựng lại có thể duyệt C3 nhiều lần; bỏ dòng thiếu/hỏng giờ)
const cacGioC3 = (t: any): number[] => (t.lich_su ?? []).filter((x: any) => x?.cong === 'C3' && x.hanh_dong === 'duyet' && typeof x.luc === 'string')
  .map((x: any) => Date.parse(`${x.luc.slice(0, 16)}:00+07:00`)).filter((n: number) => !Number.isNaN(n))
export function khopPhim(taps: any[], dai: number, dang: string) {
  const luc = Date.parse(String(dang).replace(/\+0000$/, 'Z'))
  if (!dai || Number.isNaN(luc)) return undefined
  const ds = taps.map((t) => ({ t, c3: Math.max(-Infinity, ...cacGioC3(t).filter((n) => n <= luc + 60_000)), lech: Math.abs((t.phim?.thoi_luong ?? 0) - dai) }))
  const truoc = (x: { c3: number }) => Number.isFinite(x.c3) // lần duyệt C3 muộn nhất mà vẫn trước giờ đăng
  const theoC3 = (a: { c3: number; lech: number }, b: { c3: number; lech: number }) => b.c3 - a.c3 || a.lech - b.lech
  return (ds.filter((x) => x.lech <= 0.6 && truoc(x)).sort(theoC3)[0]
    ?? ds.filter((x) => x.lech <= 3 && truoc(x)).sort(theoC3)[0]
    ?? ds.filter((x) => x.lech <= 0.6).sort((a, b) => a.lech - b.lech)[0])?.t
}

export async function keo() {
  const kn = (await khoFb().get('ket_noi', { type: 'json' })) as KetNoi | null
  if (!kn) throw new Error('Chưa kết nối trang Facebook.')
  const reels = ((await goi(`${kn.page_id}/video_reels`, { access_token: kn.token, fields: 'id,description,created_time,length,permalink_url', limit: '50' })).data ?? []) as any[]
  const taps = (await dsTap()).filter((t) => t?.phim?.thoi_luong)
  const ds = []
  for (const r of reels) {
    const cs: Record<string, any> = {}, loi: Record<string, string> = {}
    await Promise.all(CHI_SO.map(async (m) => {
      try { const d = await goi(`${r.id}/video_insights`, { access_token: kn.token, metric: m }); cs[m] = d.data?.[0]?.values?.[0]?.value ?? null } catch (e) { loi[m] = (e as Error).message }
    }))
    let tuongTac: any = null
    try { tuongTac = await goi(r.id, { access_token: kn.token, fields: 'likes.summary(true).limit(0),comments.summary(true).limit(0)' }) } catch { /* không bắt buộc */ }
    const dai = Number(r.length) || 0
    const t = khopPhim(taps as any, dai, r.created_time)
    const kb = t?.phan_canh?.kich_ban as any
    ds.push({
      id: r.id, mo_ta: r.description ?? '', luc: r.created_time, dai, link: r.permalink_url,
      luot_phat: cs.blue_reels_play_count ?? cs.fb_reels_total_plays ?? null, nguoi_xem: cs.post_impressions_unique ?? null, phat_lai: cs.fb_reels_replay_count ?? null,
      xem_tb_giay: cs.post_video_avg_time_watched != null ? cs.post_video_avg_time_watched / 1000 : null,
      giu_3: giuChan(cs.post_video_retention_graph, dai, 3), giu_6: giuChan(cs.post_video_retention_graph, dai, 6), giu_10: giuChan(cs.post_video_retention_graph, dai, 10),
      // 16/12 (phân tích claude/PHAN_TICH_giu_chan_16-12.md): tỷ lệ dừng lướt = lượt xem ≥3 giây / lượt phát; phim bùng ~51–53%, phim không lên 33–39%
      xem_3s: typeof cs.post_video_views === 'number' ? cs.post_video_views : null,
      dung_luot: typeof cs.post_video_views === 'number' && (cs.blue_reels_play_count ?? cs.fb_reels_total_plays) ? (cs.post_video_views / (cs.blue_reels_play_count ?? cs.fb_reels_total_plays)) * 100 : null,
      thich: tuongTac?.likes?.summary?.total_count ?? null, binh_luan: tuongTac?.comments?.summary?.total_count ?? null,
      theo_doi_moi: cs.post_video_followers ?? null, hanh_dong: cs.post_video_social_actions ?? null,
      giu_chan: cs.post_video_retention_graph ?? null, loi_chi_so: loi,
      tap: t ? { ma: t.ma, ten: t.ten, moc: kb?.moc ?? null, canh_dau: kb?.canh?.[0]?.kieu ?? null } : null,
    })
  }
  const kq = { luc: new Date().toISOString(), trang: kn.page_name, ds }
  await khoFb().setJSON('so_lieu', kq)
  return kq
}

export async function keoNeuCu(gio = 6) {
  const kn = await khoFb().get('ket_noi', { type: 'json' })
  if (!kn) return null
  const cu = (await khoFb().get('so_lieu', { type: 'json' })) as { luc: string } | null
  if (cu && Date.now() - Date.parse(cu.luc) < gio * 3600_000) return null
  return keo()
}
