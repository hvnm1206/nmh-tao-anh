// Dữ liệu dây chuyền trên máy chủ (Netlify Blobs "du_lieu"): mỗi tập một khóa tap/<ma>.
// 11/12/2026 (một người ghi): trình duyệt CHỈ ĐỌC ở đây; mọi thay đổi tập đi qua /api/lenh. Luật nằm trong mã (src/du_lieu/luat.ts).
//   GET            → { tap: [...] } (tất cả tập)
//   GET ?ma=P-026  → { tap: {...} } (một tập — nhẹ, dùng khi theo dõi tiến độ trên điện thoại)
//   DELETE ?ma=…   → xóa một tập (cần mã truy cập)
import type { Config } from '@netlify/functions'
import { coMa, tuChoi } from '../lib/khoa.mts'
import { docTap, dsTap, khoTap } from '../lib/chuyen.mts'
import { LUAT, PHIEN_LUAT } from '../../src/du_lieu/luat.ts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'

export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // khái niệm Động cơ B tạo trong app
  const url = new URL(req.url)
  if (req.method === 'GET') {
    const ma = url.searchParams.get('ma')
    if (ma) return Response.json({ tap: /^[A-Za-z0-9-]{1,20}$/.test(ma) ? await docTap(ma) : null }, { headers: { 'Cache-Control': 'no-store' } })
    return Response.json({ tap: await dsTap(), luat: LUAT, luat_phien: PHIEN_LUAT }, { headers: { 'Cache-Control': 'no-store' } })
  }
  if (!coMa(req)) return tuChoi()
  if (req.method === 'DELETE') {
    const ma = url.searchParams.get('ma') ?? ''
    if (!/^[A-Za-z0-9-]{1,20}$/.test(ma)) return Response.json({ loi: 'Mã tập không hợp lệ' }, { status: 400 })
    await khoTap().delete(`tap/${ma}`)
    return Response.json({ ok: true })
  }
  return Response.json({ loi: 'Từ 11/12 trình duyệt không ghi tập trực tiếp nữa: mọi thay đổi đi qua /api/lenh. Tải lại trang để nhận bản app mới.' }, { status: 410 })
}

export const config: Config = { path: '/api/du-lieu', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
