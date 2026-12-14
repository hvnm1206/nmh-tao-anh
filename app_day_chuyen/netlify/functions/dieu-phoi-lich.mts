// Máy điều phối chạy theo lịch, 5 phút một lần (không cần ai mở app).
import type { Config } from '@netlify/functions'
import { dieuPhoi } from '../lib/dieu_phoi.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'
import { keoNeuCu } from '../lib/fb.mts'
// 14/12: kéo số liệu Facebook của trang mỗi 6 giờ (chỉ đọc; chưa kết nối thì bỏ qua)
export default async () => { await napKhaiNiemB().catch(() => []); await dieuPhoi(); await keoNeuCu(6).catch(() => null) }
export const config: Config = { schedule: '*/5 * * * *' }
