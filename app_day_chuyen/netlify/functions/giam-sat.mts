// GET: báo cáo lần điều phối gần nhất (cảnh báo + nhật ký việc máy tự làm). POST: chạy điều phối ngay.
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { dieuPhoi } from '../lib/dieu_phoi.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'
export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // khái niệm Động cơ B tạo trong app
  if (req.method === 'POST') return Response.json(await dieuPhoi(), { headers: { 'Cache-Control': 'no-store' } })
  const bc = await getStore({ name: 'du_lieu', consistency: 'strong' }).get('giam_sat', { type: 'json' })
  return Response.json(bc ?? { luc: null, canh_bao: [], nhat_ky: [] }, { headers: { 'Cache-Control': 'no-store' } })
}
export const config: Config = { path: '/api/giam-sat', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
