// Kho của dây chuyền sáng tác.
// GET            → { kho, ds_ban, hat_nhan } (kho: truyện anh đã duyệt; app và máy chủ nạp vào danh sách vàng).
// GET ?ban=<mã>  → một lượt viết đầy đủ.   GET ?chi=kho → chỉ kho (app nạp lúc mở).
// POST (cần mã truy cập): duyet_truyen | gach_truyen | go_khoi_kho | duyet_hat_nhan. Không lệnh nào tốn tiền GPT.
import type { Config } from '@netlify/functions'
import { coMa, tuChoi } from '../lib/khoa.mts'
import { KHAI_NIEM, timKhaiNiem } from '../../src/du_lieu/khai_niem.ts'
import type { TruyenVang } from '../../src/du_lieu/danh_sach_vang.ts'
import { docKhaiNiemB } from '../lib/khai_niem_b.mts'
import { kiemHatNhan, type HienTuongB, type MucHT } from '../lib/nghien_cuu.mts'
import { dangKyKhaiNiemB, type KhaiNiemB } from '../../src/du_lieu/khai_niem.ts'
import { bangHatNhan, docBan, docKho, ghiBan, kho, type HatNhanHienHanh, type MucBan } from '../lib/sang_tac.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'

const ngay = () => new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' })
const sai = (loi: string, status = 400) => Response.json({ loi }, { status })

export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // khái niệm Động cơ B tạo trong app
  const u = new URL(req.url)
  if (req.method === 'GET') {
    const ma = u.searchParams.get('ht')
    if (ma) { const h = /^HT-\d{3,}$/.test(ma) ? await kho().get(`ht/${ma}`, { type: 'json' }) : null; return h ? Response.json(h, { headers: { 'Cache-Control': 'no-store' } }) : sai('Không có hiện tượng này', 404) }
    const id = u.searchParams.get('ban')
    if (id) { const b = /^[\w-]{8,64}$/.test(id) ? await docBan(id) : null; return b ? Response.json(b, { headers: { 'Cache-Control': 'no-store' } }) : sai('Không có lượt này', 404) }
    const k = await docKho()
    const knB = await docKhaiNiemB()
    if (u.searchParams.get('chi') === 'kho') return Response.json({ kho: k, khai_niem_b: knB }, { headers: { 'Cache-Control': 'no-store' } })
    const ds = ((await kho().get('ds_ban', { type: 'json' })) as MucBan[] | null) ?? []
    const dsHt = ((await kho().get('ds_ht', { type: 'json' })) as MucHT[] | null) ?? []
    return Response.json({ kho: k, ds_ban: ds, hat_nhan: await bangHatNhan(), khai_niem_b: knB, ds_ht: dsHt }, { headers: { 'Cache-Control': 'no-store' } })
  }
  if (!coMa(req)) return tuChoi()
  const b = await req.json().catch(() => null) as null | { hanh_dong: string; ma?: string; ban_id?: string; so?: number; ten?: string; noi_dung?: string; id?: string; kn?: string; hat_nhan?: string }
  if (!b) return sai('Thiếu dữ liệu')

  if (b.hanh_dong === 'duyet_truyen' || b.hanh_dong === 'gach_truyen') {
    const ban = b.ban_id ? await docBan(b.ban_id) : null
    const t = ban?.truyen[b.so ?? -1]
    if (!ban || !t) return sai('Không tìm thấy truyện', 404)
    if (t.trang_thai === 'duyet') return sai('Truyện này đã vào kho')
    if (b.hanh_dong === 'gach_truyen') { t.trang_thai = 'gach'; await ghiBan(ban); return Response.json({ ok: true }) }
    const ten = (b.ten ?? t.ten).trim(), noiDung = (b.noi_dung ?? t.noi_dung).trim()
    if (ten.length < 2 || noiDung.split(/\s+/).length < 20) return sai('Tên hoặc nội dung truyện quá ngắn')
    const ds = await docKho()
    let n = 1; while (ds.some((x) => x.id === `st-${ban.kn}-${n}`)) n++
    const moi: TruyenVang = {
      so: 1000 + ds.length + 1, id: `st-${ban.kn}-${n}`, ten, loai: 'sang_tac',
      nguon: `Sáng tác NMH (dây chuyền sáng tác, anh Hải duyệt ${ngay()})`, vai: t.loai_vat, kn: ban.kn, khop: 'ro',
      tom_tat: noiDung,
      // Trọng tâm = bài học người đọc mù rút ra (đã khớp hạt nhân). Anh sửa truyện thì trọng tâm vẫn lấy theo bản máy chấm — xem lại nếu sửa nhiều.
      vi_sao: String(t.cham.bai_hoc ?? '') || ban.hat_nhan,
    }
    await kho().setJSON('kho', [...ds, moi])
    t.trang_thai = 'duyet'; t.kho_id = moi.id
    if (noiDung !== t.noi_dung || ten !== t.ten) { t.noi_dung = noiDung; t.ten = ten }
    await ghiBan(ban)
    return Response.json({ ok: true, truyen: moi })
  }

  if (b.hanh_dong === 'go_khoi_kho') {
    const ds = await docKho()
    if (!ds.some((x) => x.id === b.id)) return sai('Không có trong kho', 404)
    await kho().setJSON('kho', ds.filter((x) => x.id !== b.id))
    return Response.json({ ok: true })
  }

  // Động cơ B: anh duyệt một hạt nhân của hiện tượng đã nghiên cứu → tạo khái niệm mới (nhóm "Hiện tượng đời sống") + hạt nhân đã duyệt.
  if (b.hanh_dong === 'duyet_hat_nhan_b') {
    const ht = b.ma && /^HT-\d{3,}$/.test(b.ma) ? (await kho().get(`ht/${b.ma}`, { type: 'json' })) as HienTuongB | null : null
    const h = ht?.hat_nhan[b.so ?? -1]
    if (!ht || !h) return sai('Không tìm thấy hạt nhân', 404)
    if (!ht.dat) return sai(`Hiện tượng chưa qua bộ lọc đề tài: ${ht.ly_do_khong_dat.join('; ')}`)
    const cau = (b.hat_nhan ?? h.cau).trim(), ten = (b.ten ?? h.ten_khai_niem).trim()
    const loi = kiemHatNhan({ ...h, cau, ten_khai_niem: ten }, ht.co_che)
    if (loi.length) return sai(loi.join('; '))
    if (h.trung_voi) return sai(`Trùng khái niệm đã có (${h.trung_voi}) — dùng khái niệm đó, không tạo bản trùng`)
    const ds = await docKhaiNiemB()
    const goc = ten.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'kn_b'
    let id = goc, i = 2; while (KHAI_NIEM.some((k) => k.id === id)) id = `${goc}_${i++}`
    const c = ht.co_che.find((x) => x.ma === h.co_che_ma)
    const moi: KhaiNiemB = { id, ten: ten.charAt(0).toLowerCase() + ten.slice(1), goc: `${h.nganh}; nguồn: hiện tượng ${ht.ma} "${ht.ten}"`, mo_ta: cau, luu_y: c?.bang_chung === 'gia_thuyet_ai' ? 'Cơ chế này mới là giả thuyết giải thích, chưa có nguồn nghiên cứu riêng cho hiện tượng gốc — lời bình không khẳng định quá.' : undefined, nganh: h.nganh, day_du: h.day_du_nganh, vai: h.vai, vi: h.vi, ht: ht.ma, cham: h.cau_cham_quan_tri }
    await kho().setJSON('khai_niem_b', [...ds, moi]); dangKyKhaiNiemB([moi])
    const tren = ((await kho().get('hat_nhan', { type: 'json' })) as Record<string, HatNhanHienHanh> | null) ?? {}
    tren[id] = { kn: id, hat_nhan: cau, tranh_nham: [], duyet: true, nguon: 'dong_co_b', luc: new Date().toISOString() }
    await kho().setJSON('hat_nhan', tren)
    h.kn_tao = id; await kho().setJSON(`ht/${ht.ma}`, ht)
    return Response.json({ ok: true, khai_niem: moi })
  }

  if (b.hanh_dong === 'duyet_hat_nhan') {
    if (!b.kn || !timKhaiNiem(b.kn)) return sai('Không có khái niệm này')
    const cau = (b.hat_nhan ?? '').trim()
    if (cau.split(/\s+/).length < 8) return sai('Hạt nhân quá ngắn')
    const ht = (await bangHatNhan())[b.kn]
    const tren = ((await kho().get('hat_nhan', { type: 'json' })) as Record<string, HatNhanHienHanh> | null) ?? {}
    tren[b.kn] = { kn: b.kn, hat_nhan: cau, tranh_nham: (ht?.tranh_nham ?? []).filter((x) => !KHAI_NIEM.some((k) => k.id === x) || x !== b.kn), duyet: true, nguon: ht && cau === ht.hat_nhan && ht.nguon !== 'anh_sua' ? ht.nguon : 'anh_sua', luc: new Date().toISOString() }
    await kho().setJSON('hat_nhan', tren)
    return Response.json({ ok: true, hat_nhan: tren[b.kn] })
  }
  return sai('Hành động không hợp lệ')
}
export const config: Config = { path: '/api/sang-tac-kho', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
