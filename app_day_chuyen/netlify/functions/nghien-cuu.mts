// Động cơ B: hàm chạy nền nghiên cứu MỘT hiện tượng (tối đa 15 phút). Tốn tiền (tìm web + GPT) → bắt buộc mã truy cập.
// Tiến độ ghi Blobs "viec" theo mã việc (app hỏi /api/viec/:id). Kết quả lưu Blobs "sang_tac": ht/<mã> và danh sách ds_ht.
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import SO from '../../src/du_lieu/so_lieu.json' with { type: 'json' }
import { coMa } from '../lib/khoa.mts'
import { kho } from '../lib/sang_tac.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'
import { nghienCuu, type HienTuongB, type MucHT } from '../lib/nghien_cuu.mts'
import { HIEN_TUONG } from '../../src/du_lieu/hien_tuong.ts'


export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // danh mục đủ cả khái niệm B để chặn trùng
  if (!coMa(req)) return
  const body = await req.json().catch(() => null) as null | { id: string; dau_vao: string }
  const dauVao = (body?.dau_vao ?? '').trim()
  if (!body || !/^[\w-]{8,64}$/.test(body.id ?? '') || dauVao.length < 3 || dauVao.length > 500) return
  const viec = getStore({ name: 'viec', consistency: 'strong' })
  if ((await viec.get(body.id)) !== null) return // mỗi mã việc chạy một lần
  const ghi = (x: object) => viec.setJSON(body.id, { ...x, loai: 'nghien_cuu', cap_nhat: new Date().toISOString() })
  try {
    const ds = ((await kho().get('ds_ht', { type: 'json' })) as MucHT[] | null) ?? []
    const so = HIEN_TUONG.length + ds.length + 1
    const ma = `HT-${String(so).padStart(3, '0')}`
    await ghi({ trang_thai: 'dang_chay', tien_do: `Đang nghiên cứu ${ma}: tìm nguồn, kiểm chứng, bóc cơ chế (thường 1–3 phút, ước ${SO.nghien_cuu.usd_uoc} USD)…` })
    const kq: HienTuongB = await nghienCuu(dauVao, ma, Netlify.env.get('OPENAI_API_KEY') ?? '')
    await kho().setJSON(`ht/${ma}`, kq)
    await kho().setJSON('ds_ht', [{ ma, ten: kq.ten, dau_vao: dauVao, tao_luc: kq.tao_luc, tong_diem: kq.tong_diem, dat: kq.dat, usd: kq.usd, so_hat_nhan: kq.hat_nhan.length }, ...ds])
    await ghi({ trang_thai: 'xong', ket_qua: { ma, chi_phi_usd: kq.usd, tong_diem: kq.tong_diem, dat: kq.dat } })
  } catch (e) {
    await ghi({ trang_thai: 'loi', loi: (e as Error).message })
  }
}
export const config: Config = { path: '/api/nghien-cuu', background: true, rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
