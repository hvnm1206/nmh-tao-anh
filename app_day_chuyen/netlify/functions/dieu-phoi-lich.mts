// Máy điều phối chạy theo lịch, 5 phút một lần (không cần ai mở app).
import type { Config } from '@netlify/functions'
import { dieuPhoi } from '../lib/dieu_phoi.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'
export default async () => { await napKhaiNiemB().catch(() => []); await dieuPhoi() }
export const config: Config = { schedule: '*/5 * * * *' }
