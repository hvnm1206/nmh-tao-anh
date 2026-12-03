// Đọc tiến độ / kết quả một việc chạy nền.
import type { Config, Context } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
export default async (_req: Request, context: Context) => {
  const id = context.params.id
  if (!/^[\w-]{8,64}$/.test(id ?? '')) return Response.json({ loi: 'Mã việc không hợp lệ' }, { status: 400 })
  const v = await getStore({ name: 'viec', consistency: 'strong' }).get(id, { type: 'json' })
  if (v === null) return Response.json({ trang_thai: 'cho' })
  return Response.json(v, { headers: { 'Cache-Control': 'no-store' } })
}
export const config: Config = { path: '/api/viec/:id', method: 'GET' }
