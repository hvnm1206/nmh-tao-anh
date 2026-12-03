// Lưu trạng thái dây chuyền trên máy chủ (Netlify Blobs "du_lieu"): mỗi tập một khóa tap/<ma>, bộ luật ở khóa "luat".
// Thay cho lưu trong trình duyệt: đổi máy, đổi trình duyệt, mở nhiều tab vẫn thấy cùng dữ liệu.
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'

const kho = () => getStore({ name: 'du_lieu', consistency: 'strong' })

export default async (req: Request) => {
  const s = kho()
  if (req.method === 'GET') {
    const { blobs } = await s.list({ prefix: 'tap/' })
    const tap = (await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' })))).filter(Boolean)
    const luat = await s.get('luat', { type: 'json' })
    return Response.json({ tap, luat }, { headers: { 'Cache-Control': 'no-store' } })
  }
  if (req.method === 'DELETE') { // xóa một tập (dọn tập thử)
    const ma = new URL(req.url).searchParams.get('ma') ?? ''
    if (!/^[A-Za-z0-9-]{1,20}$/.test(ma)) return Response.json({ loi: 'Mã tập không hợp lệ' }, { status: 400 })
    await s.delete(`tap/${ma}`)
    return Response.json({ ok: true })
  }
  if (req.method !== 'POST') return Response.json({ loi: 'GET, POST hoặc DELETE' }, { status: 405 })
  const body = await req.json().catch(() => null) as null | { tap?: { ma: string }[]; luat?: unknown[] }
  if (!body || JSON.stringify(body).length > 1_000_000) return Response.json({ loi: 'Dữ liệu không hợp lệ' }, { status: 400 })
  for (const t of body.tap ?? []) {
    if (!t || !/^[A-Za-z0-9-]{1,20}$/.test(t.ma)) return Response.json({ loi: 'Mã tập không hợp lệ' }, { status: 400 })
    await s.setJSON(`tap/${t.ma}`, t)
  }
  if (Array.isArray(body.luat)) await s.setJSON('luat', body.luat)
  return Response.json({ ok: true })
}

export const config: Config = { path: '/api/du-lieu', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
