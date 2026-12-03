// Trạm 4–6: app gửi phân cảnh sang GitHub, bấm workflow day_chuyen, đọc kết quả.
//   POST {hanh_dong:'tai_san', ma, kich_ban, spec, nhan_vat}  → ghi phim/<thu_muc>/ + chạy trạm 4–5 → {thu_muc}
//   POST {hanh_dong:'dung', thu_muc}                         → chạy trạm 6
//   GET  ?thu_muc=…                                           → {tai_san: ket_qua|null, dung: ket_qua|null}
import type { Config } from '@netlify/functions'
import { chayWorkflow, docTep, ghiTep } from '../lib/gh.mts'

type Loi = { ai: string; chu: string }
type KichBan = { ten: string; loi: Record<string, Loi>; the: { tieu_de: string; y?: string[]; doan?: string; hoi: string; loi?: string[] }; [k: string]: unknown }
type NhanVat = { id: string; loai: string }

// Giọng theo hồ sơ nhân vật (Visual Bible v2 mục 6 + bộ nhân vật v1); loài mới lấy lần lượt giọng còn lại.
const GIONG_CO: Record<string, string> = { ke: 'sage', cu: 'sage', ho: 'onyx', trau: 'echo', cao: 'verse', khi: 'ash' }
const GIONG_THEM = ['ash', 'coral', 'echo', 'ballad', 'verse', 'onyx', 'shimmer']
const HD_KE = 'Người kể chuyện tiếng Việt cuốn hút, nhịp NHANH vừa phải như kể chuyện trên YouTube, giọng rõ, có năng lượng, nhấn nhá cảm xúc, không kéo dài, không ngắt nghỉ lâu giữa các câu.'

function themGiong(kb: KichBan, nhanVat: NhanVat[]) {
  const dung = new Map<string, string>()
  let i = 0
  const giongCua = (ai: string) => {
    if (GIONG_CO[ai]) return GIONG_CO[ai]
    if (!dung.has(ai)) dung.set(ai, GIONG_THEM[i++ % GIONG_THEM.length])
    return dung.get(ai)!
  }
  const giong = Object.entries(kb.loi).map(([ten, l]) => {
    const loai = nhanVat.find((n) => n.id === l.ai)?.loai ?? l.ai
    return { ten, voice: giongCua(l.ai), text: l.chu, huong_dan: l.ai === 'ke' ? HD_KE : `Nhân vật ${loai} trong truyện ngụ ngôn: đọc lời thoại tiếng Việt tự nhiên, rõ ràng, đúng cảm xúc của câu, nhịp nhanh vừa, không kéo dài.` }
  })
  giong.push({ ten: 't01', voice: 'sage', text: kb.the.doan ? `${kb.the.tieu_de} ${kb.the.doan}` : `${kb.the.tieu_de}. ${(kb.the.y ?? []).join('. ')}.`, huong_dan: 'Giọng điềm tĩnh, ấm, như người cố vấn trò chuyện với người quản lý; nhịp chậm vừa, ngắt hơi tự nhiên giữa các câu.' })
  giong.push({ ten: 't02', voice: 'sage', text: kb.the.hoi, huong_dan: 'Giọng điềm tĩnh, gợi suy nghĩ, như đặt câu hỏi thảo luận.' })
  return { kb: { ...kb, the: { ...kb.the, loi: ['t01', 't02'] } }, giong }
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
      const thuMuc = `${ma}-${crypto.randomUUID().slice(0, 6)}`
      const { kb, giong } = themGiong(kich_ban, nhan_vat ?? [])
      const tep: Record<string, string> = {
        [`phim/${thuMuc}/kich_ban.json`]: JSON.stringify(kb, null, 1),
        [`phim/${thuMuc}/spec.json`]: JSON.stringify({ ...spec, giong }, null, 1),
      }
      // Ảnh nhân vật đã có trong thư viện 2D (spec.chep_tu_tap_2d_ho): workflow tự chép sang trước khi vẽ → không vẽ lại.
      await ghiTep(tep, `app: ${thuMuc} gửi trạm 4–5`)
      await chayWorkflow(thuMuc, 'tai_san')
      return Response.json({ thu_muc: thuMuc })
    }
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
