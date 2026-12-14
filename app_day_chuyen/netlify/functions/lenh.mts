// LỆNH của app (11/12/2026): trình duyệt chỉ gửi lệnh, MÁY CHỦ thay đổi tập (một người ghi). Trả về tập mới nhất.
// POST {lenh, ma, ...}. Mọi lệnh cần mã truy cập NMH (ghi, có thể tốn tiền).
import type { Config } from '@netlify/functions'
import { coMa, tuChoi } from '../lib/khoa.mts'
import { napKhoSangTac } from '../lib/sang_tac.mts'
import { chayTram1, chayTram6, chonY, datPhim, docTap, dongBoGh, dongBoViec, duyet, guiTram45, guiViec, traLai, veC0, veC1, xetLaiDoDai } from '../lib/chuyen.mts'
import { vangCua } from '../../src/du_lieu/danh_sach_vang.ts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'

const MA = /^[A-Za-z0-9-]{1,20}$/

export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // khái niệm Động cơ B tạo trong app
  if (req.method !== 'POST') return Response.json({ loi: 'POST' }, { status: 405 })
  if (!coMa(req)) return tuChoi()
  const b = await req.json().catch(() => null) as null | { lenh: string; ma?: string; phieu?: never; chon?: number; ghi_chu?: string; ve_lai?: boolean }
  if (!b?.lenh) return Response.json({ loi: 'Thiếu lệnh' }, { status: 400 })
  const goc = new URL(req.url).origin
  await napKhoSangTac()
  try {
    if (b.lenh === 'dat') return Response.json({ tap: await datPhim(b.phieu as never) })
    const ma = String(b.ma ?? '')
    if (!MA.test(ma)) return Response.json({ loi: 'Mã tập không hợp lệ' }, { status: 400 })
    let tap = await docTap(ma)
    if (!tap) return Response.json({ loi: 'Không có tập này' }, { status: 404 })
    let k: unknown = null
    switch (b.lenh) {
      case 'chay_tram1': tap = await chayTram1(ma); break
      case 'chon_y': {
        tap = await chonY(ma, Number(b.chon), String(b.ghi_chu ?? ''))
        if (tap?.tram === 2 && !tap.truyen && !tap.viec) { await guiViec(ma, 'tram2', goc); tap = await docTap(ma) }
        break
      }
      case 'chay_tram2': {
        const y = tap.y_truyen?.chon != null ? tap.y_truyen.ds[tap.y_truyen.chon] : undefined
        if (y?.kho_id && !vangCua(y.kho_id)) throw new Error('Truyện này đã bị bỏ khỏi danh sách vàng. Bấm "Chọn truyện khác".')
        if (tap.truyen?.dung && tap.truyen.kho_id === y?.kho_id) throw new Error('Truyện này đã bị cổng trọng tâm dừng; viết lại không chữa được. Bấm "Chọn truyện khác".')
        if (y?.loai === 'sang_tac') throw new Error('Truyện sáng tác đã duyệt dùng nguyên văn, không kể lại.')
        if (y?.kho_id && vangCua(y.kho_id)?.an) throw new Error(`Truyện này đang tạm ẩn (${vangCua(y.kho_id)!.an}). Bấm "Chọn truyện khác".`)
        if (tap.truyen?.truot_lap && tap.truyen.kho_id === y?.kho_id) throw new Error(`Truyện này vừa trượt đúng luật ${tap.truyen.truot_lap} hai lần liền — kể lại không chữa được. Bấm "Chọn truyện khác".`)
        await guiViec(ma, 'tram2', goc); tap = await docTap(ma); break
      }
      case 've_c0': tap = await veC0(ma); break
      case 've_c1': tap = await veC1(ma); break
      case 'xet_lai_do_dai': tap = await xetLaiDoDai(ma); break
      case 'duyet': {
        const tram = tap.tram
        tap = await duyet(ma, String(b.ghi_chu ?? ''))
        // Dây chuyền kéo: qua cổng là trạm sau tự nhận việc (C1 → trạm 3; C2 → trạm 6). Việc tốn tiền vẽ ảnh (trạm 4–5) vẫn chờ anh bấm.
        if (tap && tram === 2 && tap.tram === 3) { await guiViec(ma, 'tram3', goc); tap = await docTap(ma) }
        if (tap && tram === 5 && tap.tram === 6) { tap = await chayTram6(ma) }
        break
      }
      case 'tra_lai': {
        tap = await traLai(ma, String(b.ghi_chu ?? ''))
        if (tap?.tram === 1) tap = await chayTram1(ma)
        else if (tap?.tram === 2) { await guiViec(ma, 'tram2', goc); tap = await docTap(ma) }
        else if (tap?.tram === 3) { await guiViec(ma, 'tram3', goc); tap = await docTap(ma) }
        break
      }
      case 'chay_tram3': await guiViec(ma, 'tram3', goc); tap = await docTap(ma); break
      case 'chay_tram45': tap = await guiTram45(ma, b.ve_lai === true); break
      case 'chay_tram6': tap = await chayTram6(ma); break
      case 'viet_lai_loi_binh': await guiViec(ma, 'loi_binh_lai', goc); tap = await docTap(ma); break
      case 'dong_bo': { // áp kết quả việc nền / GitHub nếu đã có (gọi bao nhiêu lần cũng không sinh trùng)
        tap = await dongBoViec(ma)
        const g = await dongBoGh(ma, goc); if (g.tap) tap = g.tap; k = g.k
        break
      }
      default: return Response.json({ loi: `Lệnh không có: ${b.lenh}` }, { status: 400 })
    }
    return Response.json({ tap: tap ?? (await docTap(ma)), k }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    const err = e as Error & { ma_loi?: string }
    return Response.json({ loi: String(err.message ?? e), ma_loi: err.ma_loi }, { status: err.ma_loi === 'can_xac_nhan' ? 409 : 400 })
  }
}

export const config: Config = { path: '/api/lenh', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
