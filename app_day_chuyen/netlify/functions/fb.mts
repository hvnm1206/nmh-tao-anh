// /api/fb — số liệu Facebook của trang (chỉ đọc).
//   GET  → { ket_noi: { trang, luc } | null, so_lieu }   (công khai: số liệu của chính trang, không có mã khóa)
//   POST { lenh: 'ket_noi', ma_ngan, trang_id? } → đổi mã ngắn hạn lấy mã trang không hết hạn (cần mã truy cập NMH)
//   POST { lenh: 'keo' } → kéo số liệu ngay (cần mã truy cập NMH)
import type { Config } from '@netlify/functions'
import { coMa, tuChoi } from '../lib/khoa.mts'
import { keo, ketNoi, khoFb } from '../lib/fb.mts'

export default async (req: Request) => {
  if (req.method === 'GET') {
    const kn = (await khoFb().get('ket_noi', { type: 'json' })) as { page_name: string; luc: string } | null
    return Response.json({ ket_noi: kn ? { trang: kn.page_name, luc: kn.luc } : null, so_lieu: await khoFb().get('so_lieu', { type: 'json' }) }, { headers: { 'Cache-Control': 'no-store' } })
  }
  if (!coMa(req)) return tuChoi()
  const b = (await req.json().catch(() => ({}))) as { lenh?: string; ma_ngan?: string; trang_id?: string }
  try {
    if (b.lenh === 'ket_noi') {
      if (!b.ma_ngan || b.ma_ngan.length < 20) return Response.json({ loi: 'Dán mã từ Graph API Explorer vào ô.' }, { status: 400 })
      const kq = await ketNoi(b.ma_ngan, b.trang_id)
      if ('trang' in kq) await keo().catch(() => null)
      return Response.json(kq)
    }
    if (b.lenh === 'keo') return Response.json({ so_lieu: await keo() })
    return Response.json({ loi: 'Lệnh không có' }, { status: 400 })
  } catch (e) { return Response.json({ loi: (e as Error).message }, { status: 400 }) }
}

export const config: Config = { path: '/api/fb', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
