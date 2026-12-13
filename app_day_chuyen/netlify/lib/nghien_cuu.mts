// ĐỘNG CƠ B — máy nghiên cứu hiện tượng (13/12, anh Hải duyệt cách 2; theo bản "Yêu cầu nâng cấp động cơ sáng tác V2").
// Hiện tượng bất kỳ → tìm web (OpenAI Responses + web_search) → kiểm chứng → câu hỏi nghiên cứu → cơ chế → hạt nhân → chấm đề tài.
// - Lệnh cho máy SINH RA từ luật NC-* (src/du_lieu/luat.ts), số từ so_lieu.json. Lệnh không chứa ví dụ chủ đề nào (bộ kiểm chặn).
// - Phần "ma" của luật do mã làm sau khi máy trả về: gạch nguồn không có trong trích dẫn thật, hạ cơ chế mất căn cứ thành giả thuyết,
//   kiểm từng hạt nhân, cộng điểm và áp điều kiện loại. Máy không tự quyết đạt/trượt.
import SO from '../../src/du_lieu/so_lieu.json' with { type: 'json' }
import { dongLuat, luatNC } from '../../src/du_lieu/luat.ts'
import { KHAI_NIEM, NHA, type ViNha } from '../../src/du_lieu/khai_niem.ts'
import { DIEU_LOAI, LOAI_TIN, NHOM_CO_CHE, type CoChe, type HatNhanB, type HienTuongB, type KetQuaNC } from '../../src/du_lieu/nghien_cuu_kieu.ts'
export * from '../../src/du_lieu/nghien_cuu_kieu.ts'

const NC = SO.nghien_cuu
export const MO_HINH_NC = () => (globalThis as { Netlify?: { env: { get(k: string): string | undefined } } }).Netlify?.env.get('NGHIEN_CUU_MO_HINH') || 'gpt-6.2-sol'
const GIA = { vao: SO.tien.gpt_vao_moi_trieu, ra: SO.tien.gpt_ra_moi_trieu } // USD / 1 triệu token

const VI_NHA = NHA.filter((n) => n.khu !== 'mai').map((n) => n.ma) as ViNha[]
const s = { type: 'string' }, n = { type: 'number' }, b = { type: 'boolean' }
const arr = (items: object) => ({ type: 'array', items }), en = (e: readonly string[]) => ({ type: 'string', enum: [...e] })
const o = (p: Record<string, object>) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false })
export const SCHEMA_NC = o({
  ten: s, linh_vuc: s, mo_ta: s, muc_quan_tam: s,
  nguon: arr(o({ id: s, tieu_de: s, don_vi: s, url: s, ngay_dang: s, ngay_su_kien: s })),
  thong_tin: arr(o({ noi_dung: s, loai: en(LOAI_TIN), nguon_ids: arr(s) })),
  tra_loi: arr(o({ so: n, tra_loi: s, nguon_ids: arr(s) })),
  co_che: arr(o({ ma: s, ten: s, nhom: en(NHOM_CO_CHE), bang_chung: en(['co_bang_chung', 'gia_thuyet_ai']), can_cu: s, nguon_ids: arr(s) })),
  hat_nhan: arr(o({ cau: s, co_che_ma: s, ten_khai_niem: s, nganh: s, day_du_nganh: s, vai: s, vi: en(VI_NHA), cau_cham_quan_tri: s, trung_voi: s })),
  diem: o({ quan_tam: n, chieu_sau: n, pho_quat: n, thanh_phim: n, lau_dai: n, ly_do: s }),
  loai_tru: arr(o({ dieu: en(DIEU_LOAI), co: b, ly_do: s })),
})

// Lệnh chung cho MỌI hiện tượng — chỉ gồm luật NC (ap 'nghien'), cách điền mẫu, và danh mục khái niệm để chặn trùng.
export const HUONG_DAN_NC = `Bạn là nhà nghiên cứu của một xưởng phim ngụ ngôn. Người điều hành đưa một HIỆN TƯỢNG của đời sống (lĩnh vực bất kỳ). Dùng công cụ tìm web (tối đa ${NC.toi_da_tim} lần) để nghiên cứu nó, ưu tiên nguồn uy tín, độc lập, gần đây. Làm đúng các luật sau:
${dongLuat(luatNC('nghien'))}

Cách điền mẫu trả về:
- nguon: mỗi nguồn một id (N1, N2…), don_vi là cơ quan đăng; ngày không biết thì để chuỗi rỗng.
- thong_tin: các nhận định chính về hiện tượng, mỗi cái một loại, nguon_ids trỏ tới nguồn.
- tra_loi: đủ 10 câu theo NC-03, so = số câu (1–10).
- co_che: mỗi cơ chế một mã (C1, C2…).
- hat_nhan: co_che_ma trỏ tới cơ chế; ten_khai_niem là tên khái niệm học thuật bằng tiếng Việt (lời bình đọc to); nganh là ngành của nó; day_du_nganh là một cụm ngắn giải thích ngành đó nghiên cứu gì; vai là vai của khái niệm trong ngành (vd "một thiên kiến kinh điển", "một quy luật nền tảng"); vi là chỗ trên Ngôi nhà quản trị mà cơ chế chạm tới nhiều nhất (${NHA.filter((x) => x.khu !== 'mai').map((x) => `${x.ma} = ${x.ten}`).join('; ')}); cau_cham_quan_tri là một câu cơ chế này hiện ra thế nào trong tổ chức, doanh nghiệp; trung_voi là mã khái niệm đã có nếu trùng (NC-06), không trùng thì chuỗi rỗng.
- diem: chấm theo NC-07, không vượt mức tối đa từng mục.
- loai_tru: đủ ${DIEU_LOAI.length} điều theo thứ tự ${DIEU_LOAI.join(', ')}.`

export const danhMucChoNC = () => KHAI_NIEM.map((k) => `${k.id}: ${k.ten}`).join('; ')

// ----- Phần mã của luật -----
const chuan = (u: string) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase() } catch { return u.trim().toLowerCase() } }
const nho = (x: string) => x.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim()
// Tên riêng = từ viết hoa chữ đầu không đứng đầu câu (dấu hiệu tên người, địa danh, tổ chức). Không dùng danh sách từ.
export const tenRieng = (cau: string) => cau.split(/(?<=[.!?…:;])\s+/).flatMap((c) => c.trim().split(/\s+/).slice(1)).filter((w) => /^[\p{Lu}]/u.test(w.replace(/^[«"“‘'(]+/, '')))
export function kiemHatNhan(h: HatNhanB, coChe: CoChe[]) {
  const loi: string[] = []
  const soChu = h.cau.trim().split(/\s+/).filter(Boolean).length
  if (soChu < NC.hat_nhan_chu[0] || soChu > NC.hat_nhan_chu[1]) loi.push(`NC-05: ${soChu} chữ, cần ${NC.hat_nhan_chu[0]}–${NC.hat_nhan_chu[1]}`)
  const tr = tenRieng(h.cau); if (tr.length) loi.push(`NC-05: có từ viết hoa giữa câu (có thể là tên riêng): ${tr.join(', ')}`)
  if (h.ten_khai_niem && nho(h.cau).includes(nho(h.ten_khai_niem))) loi.push('NC-05: câu hạt nhân chứa tên khái niệm học thuật')
  if (!coChe.some((c) => c.ma === h.co_che_ma)) loi.push('NC-05: không trỏ tới cơ chế nào')
  // trùng: tên này nằm trong tên khái niệm đã có hoặc ngược lại (vd "chi phí chìm" ⊂ "bẫy chi phí chìm") — so chuỗi đã chuẩn hóa, không danh sách từ
  const tk = ` ${nho(h.ten_khai_niem)} `, daCo = tk.trim().length >= 4 ? KHAI_NIEM.find((k) => { const t = ` ${nho(k.ten)} `; return t.trim().length >= 4 && (t.includes(tk) || tk.includes(t)) }) : undefined  // so theo ranh giới từ
  if (daCo && h.trung_voi !== daCo.id) loi.push(`NC-06: trùng tên khái niệm đã có "${daCo.ten}" (${daCo.id})`)
  if (h.trung_voi && !KHAI_NIEM.some((k) => k.id === h.trung_voi)) loi.push(`NC-06: mã trùng "${h.trung_voi}" không có trong danh mục`)
  return loi
}

export function hauKiem(k: KetQuaNC, trichDan: string[]): Pick<HienTuongB, 'tong_diem' | 'dat' | 'ly_do_khong_dat' | 'ghi_chu'> & { ket: KetQuaNC } {
  const ghi: string[] = []
  const that = new Set(trichDan.map(chuan))
  // NC-02: nguồn không nằm trong trích dẫn thật của công cụ tìm → gạch (that=false), không dùng làm căn cứ
  for (const x of k.nguon) { x.that = that.has(chuan(x.url)); if (!x.that) ghi.push(`NC-02: nguồn ${x.id} (${x.url}) không có trong trích dẫn thật của công cụ tìm — gạch`) }
  const ok = new Set(k.nguon.filter((x) => x.that).map((x) => x.id))
  // NC-04: cơ chế "có bằng chứng" mà không còn nguồn thật nào → hạ thành giả thuyết
  for (const c of k.co_che) if (c.bang_chung === 'co_bang_chung' && !c.nguon_ids.some((i) => ok.has(i))) { c.bang_chung = 'gia_thuyet_ai'; c.ha_cap = true; ghi.push(`NC-04: cơ chế ${c.ma} hạ thành giả thuyết (không còn nguồn thật)`) }
  for (const t of k.thong_tin) if (t.loai === 'su_kien_xac_minh' && !t.nguon_ids.some((i) => ok.has(i))) { t.loai = 'du_lieu_chua_du'; ghi.push('NC-02: một "sự kiện xác minh" không còn nguồn thật — hạ thành dữ liệu chưa đủ') }
  for (const h of k.hat_nhan) h.loi = kiemHatNhan(h, k.co_che)
  k.hat_nhan = k.hat_nhan.slice(0, NC.hat_nhan_toi_da)
  // NC-07: mã cộng điểm (cắt theo mức tối đa) và áp điều kiện loại
  const T = NC.diem_toi_da as Record<string, number>
  const tong = (Object.keys(T) as (keyof typeof T)[]).reduce((a, x) => a + Math.max(0, Math.min(T[x], Number((k.diem as Record<string, unknown>)[x]) || 0)), 0)
  const lyDo: string[] = []
  if (tong < NC.diem_dat) lyDo.push(`NC-07: ${tong}/100, dưới ngưỡng ${NC.diem_dat}`)
  for (const l of k.loai_tru) if (l.co) lyDo.push(`NC-07 loại: ${l.dieu} — ${l.ly_do}`)
  const thieu = DIEU_LOAI.filter((d) => !k.loai_tru.some((l) => l.dieu === d)); if (thieu.length) lyDo.push(`NC-07: máy không xét đủ điều kiện loại (${thieu.join(', ')})`)
  if (ok.size === 0) lyDo.push('NC-02: không còn nguồn thật nào')
  if (!k.hat_nhan.some((h) => !h.loi?.length)) lyDo.push('NC-05: không có hạt nhân nào qua kiểm')
  const soCau = new Set(k.tra_loi.filter((x) => x.so >= 1 && x.so <= 10 && x.tra_loi.trim()).map((x) => x.so)); if (soCau.size < 10) lyDo.push(`NC-03: mới trả lời ${soCau.size}/10 câu hỏi nghiên cứu`)
  return { ket: k, tong_diem: tong, dat: lyDo.length === 0, ly_do_khong_dat: lyDo, ghi_chu: ghi }
}

// ----- Gọi máy (một lần; không tự thử lại để không tốn gấp đôi) -----
export async function nghienCuu(dauVao: string, ma: string, khoa: string): Promise<HienTuongB> {
  const t0 = Date.now(), moHinh = MO_HINH_NC()
  const r = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${khoa}` },
    body: JSON.stringify({
      model: moHinh, instructions: HUONG_DAN_NC, tools: [{ type: 'web_search' }], max_tool_calls: NC.toi_da_tim,
      input: `HIỆN TƯỢNG: ${dauVao}\n\nDANH MỤC KHÁI NIỆM ĐÃ CÓ (mã: tên) — để chặn trùng theo NC-06:\n${danhMucChoNC()}`,
      text: { format: { type: 'json_schema', name: 'nghien_cuu_hien_tuong', schema: SCHEMA_NC, strict: true } },
    }),
  })
  const j = await r.json().catch(() => ({})) as Record<string, any>
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${j?.error?.message ?? j?.error?.code ?? 'lỗi'}`)
  const out = (j.output ?? []) as any[]
  const tim = out.filter((x) => x.type === 'web_search_call')
  const soTim = tim.filter((x) => (x.action?.type ?? 'search') === 'search').length
  const u = j.usage ?? {}
  const usd = +(((u.input_tokens ?? 0) * GIA.vao + (u.output_tokens ?? 0) * GIA.ra) / 1e6 + soTim * NC.usd_moi_lan_tim).toFixed(4)
  const txt = out.find((x) => x.type === 'message')?.content?.find((c: any) => c.type === 'output_text')
  const trichDan = [...new Set(((txt?.annotations ?? []) as any[]).filter((a) => a.type === 'url_citation').map((a) => String(a.url)))]
  // nguồn máy đã mở bằng hành động open_page cũng là nguồn thật đã đọc
  for (const x of tim) if (x.action?.type === 'open_page' && x.action?.url) trichDan.push(String(x.action.url))
  for (const x of tim) for (const s2 of (x.action?.sources ?? []) as any[]) if (s2?.url) trichDan.push(String(s2.url))
  let ket: KetQuaNC
  try { ket = JSON.parse(txt?.text ?? '') } catch { throw new Error(`Máy trả về không đúng mẫu (đã tốn ${usd} USD)`) }
  const h = hauKiem(ket, trichDan)
  return {
    ...h.ket, ma, dau_vao: dauVao, tao_luc: new Date().toISOString(), mo_hinh: String(j.model ?? moHinh), usd, so_lan_tim: soTim,
    cau_tim: tim.map((x) => x.action?.query ?? (x.action?.queries ?? []).join(' | ') ?? x.action?.url ?? x.action?.type).map(String),
    giay: Math.round((Date.now() - t0) / 1000), tong_diem: h.tong_diem, dat: h.dat, ly_do_khong_dat: h.ly_do_khong_dat, trich_dan: [...new Set(trichDan)], ghi_chu: h.ghi_chu,
  }
}
