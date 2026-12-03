// Liệt kê tên mô hình OpenAI tài khoản dùng được (không trả khóa). Dùng để chọn mô hình giám khảo.
import type { Config } from '@netlify/functions'
export default async () => {
  const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${Netlify.env.get('OPENAI_API_KEY')}` } })
  if (!r.ok) return Response.json({ loi: `OpenAI ${r.status}` }, { status: 502 })
  const d = await r.json()
  return Response.json({ mo_hinh: d.data.map((m: { id: string }) => m.id).filter((id: string) => /^(gpt|o\d)/.test(id)).sort() })
}
export const config: Config = { path: '/api/mo-hinh', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
