// Máy điều phối chạy theo lịch, 5 phút một lần (không cần ai mở app).
import type { Config } from '@netlify/functions'
import { dieuPhoi } from '../lib/dieu_phoi.mts'
export default async () => { await dieuPhoi() }
export const config: Config = { schedule: '*/5 * * * *' }
