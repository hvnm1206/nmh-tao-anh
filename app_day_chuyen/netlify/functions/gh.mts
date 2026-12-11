// Trạm 4–6: đọc kết quả GitHub của một thư mục phim (chỉ đọc). Gửi việc trạm 4–6 nay đi qua /api/lenh (máy chủ là người ghi duy nhất, 11/12).
//   GET ?thu_muc=… → {tai_san: ket_qua|null, dung: ket_qua|null}
import type { Config } from '@netlify/functions'
import { docTep } from '../lib/gh.mts'

export default async (req: Request) => {
  try {
    if (req.method !== 'GET') return Response.json({ loi: 'Gửi việc trạm 4–6 qua /api/lenh' }, { status: 405 })
    const tm = new URL(req.url).searchParams.get('thu_muc') ?? ''
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(tm)) return Response.json({ loi: 'thu_muc không hợp lệ' }, { status: 400 })
    const doc = async (b: string) => { const t = await docTep(`phim/${tm}/ket_qua_${b}.json`); return t ? JSON.parse(t) : null }
    const [tai_san, dung] = await Promise.all([doc('tai_san'), doc('dung')])
    return Response.json({ tai_san, dung }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return Response.json({ loi: String((e as Error).message ?? e) }, { status: 502 })
  }
}

export const config: Config = { path: '/api/gh', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
