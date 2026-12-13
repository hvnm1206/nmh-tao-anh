// Hàm chạy nền của dây chuyền sáng tác (tối đa 15 phút). Tiến độ và kết quả ghi vào Blobs "viec" theo mã việc; app hỏi qua /api/viec/:id.
//  - loai 'viet': hạt nhân ĐÃ DUYỆT → viết 3 truyện → chấm mù → đối chiếu → trượt hết thì viết lại 1 lần (nếu còn trong trần) → lưu bản.
//  - loai 'soan_hat_nhan': máy soạn hạt nhân nháp cho khái niệm chưa có; nháp CHƯA được dùng cho tới khi anh Hải duyệt.
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { coMa } from '../lib/khoa.mts'
import { timKhaiNiem } from '../../src/du_lieu/khai_niem.ts'
import { NGAN_SACH_LUOT, bangHatNhan, daVietCua, ghiBan, kho, motVong, soanHatNhan, type Ban, type BanTruyen, type HatNhanHienHanh } from '../lib/sang_tac.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'

export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // khái niệm Động cơ B tạo trong app
  if (!coMa(req)) return
  const body = await req.json().catch(() => null) as null | { id: string; loai: 'viet' | 'soan_hat_nhan'; kn: string }
  if (!body || !/^[\w-]{8,64}$/.test(body.id ?? '') || !timKhaiNiem(body.kn)) return
  const viec = getStore({ name: 'viec', consistency: 'strong' })
  if ((await viec.get(body.id)) !== null) return // mỗi mã việc chỉ chạy một lần
  const ghi = (x: object) => viec.setJSON(body.id, { ...x, loai: `sang_tac_${body.loai}`, cap_nhat: new Date().toISOString() })
  const t0 = Date.now()
  try {
    if (body.loai === 'soan_hat_nhan') {
      // Chặn TRƯỚC khi gọi GPT, và xét cả bảng gốc lẫn bản đã duyệt trong app (lỗi bộ kiểm bắt được 10/12: từng chỉ xét bản trong app)
      if ((await bangHatNhan())[body.kn]?.duyet) throw new Error('Hạt nhân khái niệm này đã được duyệt; máy không soạn đè.')
      await ghi({ trang_thai: 'dang_chay', tien_do: 'Máy đang soạn hạt nhân nháp…' })
      const r = await soanHatNhan(body.kn)
      const tren = ((await kho().get('hat_nhan', { type: 'json' })) as Record<string, HatNhanHienHanh> | null) ?? {}
      tren[body.kn] = { kn: body.kn, hat_nhan: r.hat_nhan, tranh_nham: r.tranh_nham, duyet: false, nguon: 'may_soan', luc: new Date().toISOString() }
      await kho().setJSON('hat_nhan', tren)
      await ghi({ trang_thai: 'xong', ket_qua: { chi_phi_usd: r.usd } })
      return
    }
    const hn = (await bangHatNhan())[body.kn]
    if (!hn?.duyet) throw new Error('Hạt nhân của khái niệm này chưa được anh duyệt — máy không viết.')
    const daViet = await daVietCua(body.kn)
    const ban: Ban = { id: body.id, kn: body.kn, hat_nhan: hn.hat_nhan, tao_luc: new Date().toISOString(), chi_phi_usd: 0, giay: 0, mo_hinh: '', ghi_chu: [], truyen: [] }
    let gopY = ''
    for (let lan = 1; lan <= 2; lan++) {
      await ghi({ trang_thai: 'dang_chay', tien_do: lan === 1 ? 'Đang viết 3 truyện, rồi chấm mù và đối chiếu (khoảng 1–2 phút)…' : 'Cả 3 truyện trượt — đang viết lại một lần theo lời chê…' })
      const v = await motVong(hn, [...daViet, ...ban.truyen.map((t) => `${t.ten} (${t.loai_vat})`)], gopY)
      ban.chi_phi_usd += v.usd; ban.mo_hinh = v.mo_hinh
      ban.truyen.push(...v.truyen.map((t) => ({ ...t, lan, trang_thai: 'cho' as const }) as BanTruyen))
      if (v.truyen.some((t) => t.dat)) break
      if (lan === 1 && ban.chi_phi_usd * 2.2 > NGAN_SACH_LUOT) { ban.ghi_chu.push(`Không viết lại vì sẽ vượt trần ${NGAN_SACH_LUOT} USD.`); break }
      gopY = '\n\nBản trước bị chê:\n' + v.truyen.map((t) => `- ${t.ten}: ${t.ly_do_truot.join(', ')}; ${String(t.cham.nhan_xet ?? '')}`).join('\n') + '\nViết 3 truyện MỚI, đổi cốt truyện.'
    }
    if (!ban.truyen.some((t) => t.dat)) ban.ghi_chu.push('Chưa có truyện đạt chuẩn máy chấm. Anh vẫn đọc được các truyện trượt; bấm Sáng tác để thử lượt khác.')
    ban.giay = Math.round((Date.now() - t0) / 1000)
    await ghiBan(ban)
    await ghi({ trang_thai: 'xong', ket_qua: { ban_id: ban.id, chi_phi_usd: ban.chi_phi_usd, so_dat: ban.truyen.filter((t) => t.dat).length } })
  } catch (e) {
    await ghi({ trang_thai: 'loi', loi: (e as Error).message })
  }
}
export const config: Config = { path: '/api/sang-tac', background: true, rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
