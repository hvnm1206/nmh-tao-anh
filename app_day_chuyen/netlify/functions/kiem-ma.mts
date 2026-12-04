// Trình duyệt hỏi xem mã truy cập đang giữ có đúng không (không làm gì khác, không tốn tiền).
import type { Config } from '@netlify/functions'
import { coMa, tuChoi } from '../lib/khoa.mts'

export default async (req: Request) => (coMa(req) ? Response.json({ ok: true }) : tuChoi())

export const config: Config = { path: '/api/kiem-ma', method: 'POST', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
