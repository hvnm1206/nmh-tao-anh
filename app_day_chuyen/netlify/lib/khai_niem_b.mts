// Khái niệm Động cơ B tạo trong app: nạp từ Blobs và đăng ký vào danh mục chung MỖI lần hàm chạy (dữ liệu có thể đổi giữa các lần gọi).
import { kho } from './sang_tac.mts'
import { dangKyKhaiNiemB, type KhaiNiemB } from '../../src/du_lieu/khai_niem.ts'
export async function docKhaiNiemB() { return ((await kho().get('khai_niem_b', { type: 'json' })) as KhaiNiemB[] | null) ?? [] }
export async function napKhaiNiemB() { const ds = await docKhaiNiemB(); dangKyKhaiNiemB(ds); return ds }
