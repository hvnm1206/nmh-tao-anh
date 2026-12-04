// Truyện anh Hải đánh dấu "nhạt" → không đưa ra chọn nữa (lưu ở Netlify Blobs "du_lieu", khóa "bo_truyen").
import { getStore } from '@netlify/blobs'
import { coMa, tuChoi } from '../lib/khoa.mts'
export default async (req: Request) => {
  const s = getStore({ name: 'du_lieu', consistency: 'strong' })
  const ds = ((await s.get('bo_truyen', { type: 'json' })) as string[] | null) ?? []
  if (req.method === 'GET') return Response.json(ds, { headers: { 'Cache-Control': 'no-store' } })
  if (!coMa(req)) return tuChoi()
  const b = await req.json().catch(() => null) as { id?: string; bo?: boolean } | null
  if (!b?.id || !/^[a-z0-9-]{3,40}$/.test(b.id)) return Response.json({ loi: 'id không hợp lệ' }, { status: 400 })
  const moi = b.bo === false ? ds.filter((x) => x !== b.id) : [...new Set([...ds, b.id])]
  await s.setJSON('bo_truyen', moi)
  return Response.json(moi)
}
export const config = { path: '/api/bo-truyen' }
