// Trạm 4–6: app gửi phân cảnh sang GitHub, bấm workflow day_chuyen, đọc kết quả.
//   POST {hanh_dong:'tai_san', ma, kich_ban, spec, nhan_vat}  → ghi phim/<thu_muc>/ + chạy trạm 4–5 → {thu_muc}
//   POST {hanh_dong:'dung', thu_muc}                         → chạy trạm 6
//   GET  ?thu_muc=…                                           → {tai_san: ket_qua|null, dung: ket_qua|null}
import type { Config } from '@netlify/functions'
import { createHash } from 'node:crypto'
import { getStore } from '@netlify/blobs'
import { chayWorkflow, docTep, dsThuMucPhim, ghiTep } from '../lib/gh.mts'
import { coMa, tuChoi } from '../lib/khoa.mts'
import { uocTram45 } from '../../src/du_lieu/gia.ts'
import { GIONG_KE, GIONG_LOI_BINH, phanGiong, type GiongNoi } from '../../src/du_lieu/giong.ts'

type Loi = { ai: string; chu: string }
type KichBan = { ten: string; loi: Record<string, Loi>; the: { tieu_de: string; y?: string[]; doan?: string; hoi: string; loi?: string[] }; [k: string]: unknown }
type NhanVat = { id: string; loai: string; co?: string; giong_noi?: Partial<GiongNoi> }

// Trạm 5: giọng Google Chirp3-HD tiếng Việt. Mỗi vai có thoại được phân một giọng + cao độ riêng (src/du_lieu/giong.ts).
export function themGiong(kb: KichBan, nhanVat: NhanVat[]) {
  const noi = [...new Set(Object.values(kb.loi).map((l) => l.ai).filter((a) => a !== 'ke'))]
  const cauHinh = phanGiong(noi.map((id) => nhanVat.find((n) => n.id === id) ?? { id }))
  const giong = Object.entries(kb.loi).map(([ten, l]) => ({ ten, ai: l.ai, text: l.chu.replace(/^[–—-]\s*/, ''), google: l.ai === 'ke' ? GIONG_KE : cauHinh[l.ai] }))
  giong.push({ ten: 't01', ai: 'loi_binh', text: kb.the.doan ? `${kb.the.tieu_de} ${kb.the.doan}` : `${kb.the.tieu_de}. ${(kb.the.y ?? []).join('. ')}.`, google: GIONG_LOI_BINH })
  const coHoi = !!kb.the.hoi?.trim() // Chuẩn 1.1: lời bình có thể không có câu hỏi
  if (coHoi) giong.push({ ten: 't02', ai: 'loi_binh', text: kb.the.hoi, google: GIONG_LOI_BINH })
  return { kb: { ...kb, toc_do: 1, the: { ...kb.the, loi: coHoi ? ['t01', 't02'] : ['t01'] } }, giong }
}

// Thư mục đã vẽ đúng bộ ảnh này: đọc từ khóa vẽ; khóa cũ (chưa ghi thư mục) thì dò thư mục của tập có spec.anh trùng dấu băm.
async function thuMucDaVe(ma: string, bamAnh: string, s: ReturnType<typeof getStore>): Promise<string | null> {
  const khoa = (await s.get(`ve/${ma}/${bamAnh}`, { type: 'json' })) as { thu_muc?: string } | null
  if (khoa?.thu_muc) return khoa.thu_muc
  for (const tm of (await dsThuMucPhim()).filter((x) => x.startsWith(`${ma}-`)).reverse()) {
    const raw = await docTep(`phim/${tm}/spec.json`)
    if (!raw) continue
    const anh = (JSON.parse(raw) as { anh?: unknown[] }).anh
    if (createHash('sha256').update(JSON.stringify(anh)).digest('hex').slice(0, 16) === bamAnh) return tm
  }
  return null
}

export default async (req: Request) => {
  try {
    if (req.method === 'GET') {
      const tm = new URL(req.url).searchParams.get('thu_muc') ?? ''
      if (!/^[A-Za-z0-9_-]{4,64}$/.test(tm)) return Response.json({ loi: 'thu_muc không hợp lệ' }, { status: 400 })
      const doc = async (b: string) => { const t = await docTep(`phim/${tm}/ket_qua_${b}.json`); return t ? JSON.parse(t) : null }
      const [tai_san, dung] = await Promise.all([doc('tai_san'), doc('dung')])
      return Response.json({ tai_san, dung }, { headers: { 'Cache-Control': 'no-store' } })
    }
    const body = await req.json()
    if (JSON.stringify(body).length > 200_000) return Response.json({ loi: 'Quá lớn' }, { status: 413 })
    if (body.hanh_dong === 'tai_san') {
      const { ma, kich_ban, spec, nhan_vat } = body as { ma: string; kich_ban: KichBan; spec: { anh: unknown[]; phong_cach: string; chep_tu_tap_2d_ho?: string[] }; nhan_vat: NhanVat[] }
      if (!/^[A-Za-z0-9-]{1,20}$/.test(ma) || !kich_ban?.loi || !Array.isArray(spec?.anh)) return Response.json({ loi: 'Thiếu dữ liệu' }, { status: 400 })
      // Chặn vẽ lặp (audit 04/12, P-007 bị vẽ 3 lần): mỗi bộ ảnh của một tập chỉ được gửi vẽ một lần;
      // tập đã từng vẽ thì phải có xác nhận "ve_lai" của anh Hải (trình duyệt hỏi kèm số tiền).
      const s = getStore({ name: 'du_lieu', consistency: 'strong' })
      const bamAnh = createHash('sha256').update(JSON.stringify(spec.anh)).digest('hex').slice(0, 16)
      const daGui = (await s.list({ prefix: `ve/${ma}/` })).blobs.map((b) => b.key.split('/').pop())
      if (daGui.includes(bamAnh)) {
        // 09/12 (P-020): bộ ảnh đã gửi vẽ nhưng tập mất dấu thư mục → nối lại đúng thư mục đã vẽ, không vẽ lại, không tốn tiền.
        const tm = await thuMucDaVe(ma, bamAnh, s)
        if (tm) return Response.json({ thu_muc: tm, noi_lai: true })
        return Response.json({ loi: 'Bộ ảnh này của tập đã gửi vẽ nhưng chưa thấy thư mục trên GitHub — đợi 1–2 phút rồi bấm lại.', ma_loi: 'da_gui' }, { status: 409 })
      }
      const thuMucCu = (await dsThuMucPhim()).filter((x) => x.startsWith(`${ma}-`))
      const uoc = uocTram45(spec.anh.length, Object.keys(kich_ban.loi).length + 2)
      if ((thuMucCu.length || daGui.length) && body.ve_lai !== true)
        return Response.json({ loi: `Tập ${ma} đã từng vẽ ảnh (${thuMucCu.map((x) => 'phim/' + x).join(', ') || daGui.length + ' lần'}). Vẽ lại toàn bộ ${spec.anh.length} ảnh, ước ${uoc.toFixed(2)} USD — cần anh xác nhận.`, ma_loi: 'can_xac_nhan', uoc, thu_muc_cu: thuMucCu }, { status: 409 })
      if (!coMa(req)) return tuChoi()
      // Khóa một lần: hai lần bấm liền nhau thì lần sau bị từ chối
      const khoa = await s.setJSON(`ve/${ma}/${bamAnh}`, { luc: new Date().toISOString(), so_anh: spec.anh.length, uoc }, { onlyIfNew: true })
      if (!khoa.modified) return Response.json({ loi: 'Bộ ảnh này vừa được gửi vẽ.', ma_loi: 'da_gui' }, { status: 409 })
      const thuMuc = `${ma}-${crypto.randomUUID().slice(0, 6)}`
      await s.setJSON(`ve/${ma}/${bamAnh}`, { luc: new Date().toISOString(), so_anh: spec.anh.length, uoc, thu_muc: thuMuc }) // ghi kèm thư mục để nối lại được
      const { kb, giong } = themGiong(kich_ban, nhan_vat ?? [])
      const tep: Record<string, string> = {
        [`phim/${thuMuc}/kich_ban.json`]: JSON.stringify(kb, null, 1),
        [`phim/${thuMuc}/spec.json`]: JSON.stringify({ ...spec, giong }, null, 1),
      }
      // Ảnh nhân vật đã có trong thư viện 2D (spec.chep_tu_tap_2d_ho): workflow tự chép sang trước khi vẽ → không vẽ lại.
      try {
        await ghiTep(tep, `app: ${thuMuc} gửi trạm 4–5`)
        await chayWorkflow(thuMuc, 'tai_san')
      } catch (e) { await s.delete(`ve/${ma}/${bamAnh}`); throw e } // gửi không thành thì mở khóa để bấm lại được
      return Response.json({ thu_muc: thuMuc })
    }
    if (!coMa(req)) return tuChoi()
    if (body.hanh_dong === 'chay_lai') { // chạy lại trên cùng thư mục: tệp đã có không làm lại (không tốn tiền hai lần)
      const tm = String(body.thu_muc ?? ''), buoc = body.buoc === 'dung' ? 'dung' : 'tai_san'
      if (!/^[A-Za-z0-9_-]{4,64}$/.test(tm)) return Response.json({ loi: 'thu_muc không hợp lệ' }, { status: 400 })
      await ghiTep({ [`phim/${tm}/ket_qua_${buoc}.json`]: JSON.stringify({ buoc, trang_thai: 'cho_chay_lai' }) }, `app: ${tm} chạy lại ${buoc}`)
      await chayWorkflow(tm, buoc)
      return Response.json({ ok: true })
    }
    if (body.hanh_dong === 'dung') {
      const tm = String(body.thu_muc ?? '')
      if (!/^[A-Za-z0-9_-]{4,64}$/.test(tm)) return Response.json({ loi: 'thu_muc không hợp lệ' }, { status: 400 })
      await chayWorkflow(tm, 'dung')
      return Response.json({ ok: true })
    }
    return Response.json({ loi: 'hanh_dong không hợp lệ' }, { status: 400 })
  } catch (e) {
    return Response.json({ loi: String((e as Error).message ?? e) }, { status: 502 })
  }
}

export const config: Config = { path: '/api/gh', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
