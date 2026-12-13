// Kiểm Động cơ B (máy nghiên cứu hiện tượng) — KHÔNG tốn tiền: Blobs giả, OpenAI giả (chặn fetch).
// Chạy: npx tsx kiem/nghien_cuu.mts — trượt thì không deploy.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BlobsServer } from '@netlify/blobs/server'

const MA = 'ma-thu-123456'
;(globalThis as any).Netlify = { env: { get: (k: string) => ({ MA_TRUY_CAP: MA, OPENAI_API_KEY: 'gia' } as Record<string, string>)[k] } }
const token = 'tk'
const sv = new BlobsServer({ directory: mkdtempSync(join(tmpdir(), 'blobs-')), token, port: 0 })
const { port } = await sv.start()
const url = `http://localhost:${port}`
;(globalThis as any).netlifyBlobsContext = Buffer.from(JSON.stringify({ siteID: 'thu', token, edgeURL: url, uncachedEdgeURL: url, primaryRegion: 'us-east-1' })).toString('base64')

let ok = 0, sai = 0
const kq = (ten: string, dung: boolean, chiTiet = '') => { if (dung) { ok++; console.log('ĐẠT  ', ten) } else { sai++; console.log('TRƯỢT', ten, chiTiet) } }

// ---- OpenAI giả: /v1/responses trả theo kịch bản; /v1/chat/completions cho dây chuyền sáng tác
type KB = { diem: Record<string, number>; loai: Record<string, boolean>; thieuLoai?: boolean; hatNhan: any[] }
let kb: KB, goiNc = 0, goiChat = 0, lenhNc = ''
const NGUON = [
  { id: 'N1', tieu_de: 'Bài báo A', don_vi: 'Báo A', url: 'https://baoa.vn/bai-1', ngay_dang: '2026-11-01', ngay_su_kien: '' },
  { id: 'N2', tieu_de: 'Nghiên cứu B', don_vi: 'Tạp chí B', url: 'https://tapchib.org/nc-2', ngay_dang: '2020-01-01', ngay_su_kien: '' },
  { id: 'N3', tieu_de: 'Nguồn bịa', don_vi: 'Không có', url: 'https://khong-ton-tai.vn/bia', ngay_dang: '', ngay_su_kien: '' },
]
const tuoi = (n: number) => Array.from({ length: n }, (_, i) => `chữ${i}`).join(' ')
const gocFetch = globalThis.fetch
globalThis.fetch = (async (input: any, init?: any) => {
  const u = typeof input === 'string' ? input : input.url
  if (!u.startsWith('https://api.openai.com')) return gocFetch(input, init)
  const b = JSON.parse(init.body)
  if (u.endsWith('/v1/responses')) {
    goiNc++; lenhNc = b.instructions
    const ket = {
      ten: 'Hiện tượng thử', linh_vuc: 'Thử', mo_ta: 'Mô tả', muc_quan_tam: 'Cao, nhiều bài gần đây',
      nguon: NGUON,
      thong_tin: [{ noi_dung: 'Sự kiện có nguồn', loai: 'su_kien_xac_minh', nguon_ids: ['N1'] }, { noi_dung: 'Sự kiện chỉ có nguồn bịa', loai: 'su_kien_xac_minh', nguon_ids: ['N3'] }],
      tra_loi: Array.from({ length: (kb as any).thieuCau ? 7 : 10 }, (_, i) => ({ so: i + 1, tra_loi: 't', nguon_ids: ['N1'] })),
      co_che: [{ ma: 'C1', ten: 'Cơ chế thật', nhom: 'tam_ly', bang_chung: 'co_bang_chung', can_cu: 'c', nguon_ids: ['N2'] }, { ma: 'C2', ten: 'Cơ chế dựa nguồn bịa', nhom: 'loi_ich', bang_chung: 'co_bang_chung', can_cu: 'c', nguon_ids: ['N3'] }],
      hat_nhan: kb.hatNhan,
      diem: { ...kb.diem, ly_do: 'l' },
      loai_tru: ['khong_du_can_cu', 'khong_ro_hat_nhan', 'nguy_co_cong_kich', 'khong_doc_lap', 'trung_lap'].filter((d) => !(kb.thieuLoai && d === 'trung_lap')).map((d) => ({ dieu: d, co: !!kb.loai[d], ly_do: 'l' })),
    }
    const out = [
      { type: 'web_search_call', action: { type: 'search', query: 'q1', sources: [{ url: 'https://baoa.vn/bai-1' }] } },
      { type: 'web_search_call', action: { type: 'search', query: 'q2' } },
      { type: 'web_search_call', action: { type: 'open_page', url: 'https://www.tapchib.org/nc-2/' } },
      { type: 'message', content: [{ type: 'output_text', text: JSON.stringify(ket), annotations: [{ type: 'url_citation', url: 'https://baoa.vn/bai-1' }] }] },
    ]
    return new Response(JSON.stringify({ model: 'gpt-6.2-sol', output: out, usage: { input_tokens: 40000, output_tokens: 3000 } }), { status: 200 })
  }
  goiChat++
  const ten = b.response_format.json_schema.name
  let ket: object
  if (ten === 'viet') ket = { truyen: [0, 1, 2].map((i) => ({ ten: `Truyện ${i}`, loai_vat: 'gà, vịt', noi_dung: tuoi(80) })) }
  else if (ten === 'cham') ket = { cham: [0, 1, 2].map(() => ({ ke_lai: 'k', bai_hoc: 'b', hieu_ngay: true, moc_mac: 22, ket_ro: 18, suy_ngam: 12, hinh_anh: 9, bai_giang: false, sai_doi: false, nhan_xet: 'n' })) }
  else if (ten === 'khop') ket = { khop: [0, 1, 2].map((i) => ({ khop: i === 0, nghieng_ve: '', dung_ban_chat: 26, ly_do: 'l' })) }
  else return new Response(JSON.stringify({ error: { code: 'khong_ho_tro' } }), { status: 400 })
  const sse = `data: ${JSON.stringify({ model: 'gpt-6.2-sol', choices: [{ delta: { content: JSON.stringify(ket) } }] })}\n\ndata: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 3000, completion_tokens: 1000 } })}\n\ndata: [DONE]\n\n`
  return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(sse)); c.close() } }), { status: 200 })
}) as typeof fetch

const SO = (await import('../src/du_lieu/so_lieu.json', { with: { type: 'json' } })).default
const { LUAT, dongLuat, luatNC } = await import('../src/du_lieu/luat.ts')
const { HIEN_TUONG } = await import('../src/du_lieu/hien_tuong.ts')
const { KHAI_NIEM, NHOM_B, timKhaiNiem, heMe, tangCua } = await import('../src/du_lieu/khai_niem.ts')
const NCm = await import('../netlify/lib/nghien_cuu.mts')
const { default: ncFn } = await import('../netlify/functions/nghien-cuu.mts')
const { default: khoFn } = await import('../netlify/functions/sang-tac-kho.mts')
const { default: sangTac } = await import('../netlify/functions/sang-tac.mts')
const { bangHatNhan } = await import('../netlify/lib/sang_tac.mts')
const { ngCanhLoiBinh } = await import('../netlify/lib/ai.mts')
const { getStore } = await import('@netlify/blobs')
const viec = getStore({ name: 'viec', consistency: 'strong' })
const hdr = { 'Content-Type': 'application/json', 'x-ma-nmh': MA }
const goiNcFn = async (id: string, dau_vao: string, ma = true) => { await ncFn(new Request('http://x/api/nghien-cuu', { method: 'POST', headers: ma ? hdr : { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, dau_vao }) })); return viec.get(id, { type: 'json' }) as Promise<any> }
const kho = async (body: object) => { const r = await khoFn(new Request('http://x/api/sang-tac-kho', { method: 'POST', headers: hdr, body: JSON.stringify(body) })); return { s: r.status, d: await r.json() as any } }
const docHt = async (ma: string) => (await khoFn(new Request(`http://x/api/sang-tac-kho?ht=${ma}`))).json() as Promise<any>

// 1. Lệnh sinh từ luật một nguồn; không chứa ví dụ chủ đề (anh Hải 13/12: không vá theo ví dụ)
const H = NCm.HUONG_DAN_NC
const thieu = luatNC('nghien').filter((l) => !H.includes(`${l.ma}: ${l.noi_dung}`)).map((l) => l.ma)
kq('Lệnh nghiên cứu chứa nguyên văn mọi luật NC (ap nghien)', luatNC('nghien').length >= 8 && !thieu.length, thieu.join(','))
const moc = [...HIEN_TUONG.flatMap((h) => [h.ten, ...h.co_che.map((c) => c.ten)]), ...KHAI_NIEM.filter((k) => k.nhom === NHOM_B).map((k) => k.ten), 'làm giàu', 'khóa học', 'bệnh thành tích', 'cơn sốt AI']
const lo = moc.filter((x) => x.length > 1 && new RegExp(`(^|[^\\p{L}])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'iu').test(H))
kq('Lệnh nghiên cứu KHÔNG chứa tên chủ đề/hiện tượng/khái niệm B nào', !lo.length, lo.join(' | '))
kq('Luật NC nào ap "ma" đều có mô tả cách mã kiểm', LUAT.filter((l) => l.ma.startsWith('NC-') && l.ap.includes('ma')).every((l) => l.kiem.startsWith('Mã')))

// 2. Thiếu mã truy cập → không gọi OpenAI
const t0 = goiNc
await goiNcFn('viec-khong-ma-01', 'thử', false)
kq('Không có mã truy cập → không gọi máy tốn tiền', goiNc === t0)

// 3. Nghiên cứu: đạt điểm, có hạt nhân tốt và hạt nhân lỗi
const TOT = { cau: 'Khi người ta chỉ thấy những ai thành công được đem ra khoe, họ tưởng con đường ấy an toàn và lao vào mà không hỏi bao nhiêu người đã thất bại.', co_che_ma: 'C1', ten_khai_niem: 'Thiên lệch người thắng', nganh: 'Tâm lý học hành vi', day_du_nganh: 'ngành nghiên cứu vì sao con người phán đoán lệch', vai: 'một thiên kiến kinh điển', vi: 'C', cau_cham_quan_tri: 'Doanh nghiệp học theo đối thủ thành công mà không thấy những kẻ làm y hệt đã phá sản.', trung_voi: '' }
kb = { diem: { quan_tam: 30, chieu_sau: 22, pho_quat: 18, thanh_phim: 17, lau_dai: 13 }, loai: {}, hatNhan: [
  TOT,
  { ...TOT, cau: 'Ở Hà Nội ai cũng tin rằng chỉ cần nhìn người thành công là biết đường đi, nên cứ thế lao theo mà không hỏi ai đã ngã.' },
  { ...TOT, cau: 'Vì thiên lệch người thắng nên ai cũng chỉ nhìn người thành công mà lao theo, không hỏi ai đã thất bại trên đường ấy.' },
  { ...TOT, cau: 'Càng bỏ nhiều công sức vào một việc, người ta càng khó bỏ dù thấy rõ việc ấy đang hỏng dần mỗi ngày.', ten_khai_niem: 'Chi phí chìm', trung_voi: '' },
] }
const v1 = await goiNcFn('viec-nc-000001', 'Một hiện tượng thử nghiệm')
kq('Việc nghiên cứu chạy xong, có mã hiện tượng', v1?.trang_thai === 'xong' && /^HT-\d{3}$/.test(v1.ket_qua.ma), JSON.stringify(v1))
const h1 = await docHt(v1.ket_qua.ma)
kq('Mã hiện tượng nối tiếp kho tĩnh (HT-001 đã có)', h1.ma === `HT-${String(HIEN_TUONG.length + 1).padStart(3, '0')}`, h1.ma)
kq('Tiền tính đúng: 2 lần tìm (không tính mở trang) + token theo giá so_lieu', Math.abs(h1.usd - (40000 * SO.tien.gpt_vao_moi_trieu / 1e6 + 3000 * SO.tien.gpt_ra_moi_trieu / 1e6 + 2 * SO.nghien_cuu.usd_moi_lan_tim)) < 1e-6 && h1.so_lan_tim === 2, String(h1.usd))
kq('NC-02: nguồn bịa (không có trong trích dẫn/nguồn đã mở) bị gạch; nguồn mở trang và nguồn trong kết quả tìm được giữ', h1.nguon.find((x: any) => x.id === 'N3').that === false && h1.nguon.find((x: any) => x.id === 'N2').that === true && h1.nguon.find((x: any) => x.id === 'N1').that === true)
kq('NC-04: cơ chế dựa nguồn bịa bị hạ thành giả thuyết; cơ chế có nguồn thật giữ nguyên', h1.co_che.find((c: any) => c.ma === 'C2').bang_chung === 'gia_thuyet_ai' && h1.co_che.find((c: any) => c.ma === 'C1').bang_chung === 'co_bang_chung')
kq('NC-02: "sự kiện xác minh" chỉ dựa nguồn bịa bị hạ thành dữ liệu chưa đủ', h1.thong_tin[1].loai === 'du_lieu_chua_du' && h1.thong_tin[0].loai === 'su_kien_xac_minh')
kq('NC-07: điểm vượt mức tối đa bị cắt (quan tâm 30 → 20), tổng do mã cộng', h1.tong_diem === 20 + 22 + 18 + 17 + 13 && h1.dat === true, `${h1.tong_diem} ${h1.ly_do_khong_dat}`)
kq('NC-05: hạt nhân tốt không lỗi', (h1.hat_nhan[0].loi ?? []).length === 0, JSON.stringify(h1.hat_nhan[0].loi))
kq('NC-05: hạt nhân có tên riêng (chữ hoa giữa câu) bị bắt', h1.hat_nhan[1].loi.some((x: string) => x.includes('viết hoa')))
kq('NC-05: hạt nhân chứa tên khái niệm bị bắt', h1.hat_nhan[2].loi.some((x: string) => x.includes('tên khái niệm')))
kq('NC-06: tên trùng khái niệm đã có mà không khai trùng → bị bắt', h1.hat_nhan[3].loi.some((x: string) => x.startsWith('NC-06')))

// 4. Duyệt hạt nhân → khái niệm mới dùng được ở mọi nơi
const sx = await kho({ hanh_dong: 'duyet_hat_nhan_b', ma: h1.ma, so: 1 })
kq('Không duyệt được hạt nhân có lỗi kiểm', sx.s === 400, JSON.stringify(sx))
const dx = await kho({ hanh_dong: 'duyet_hat_nhan_b', ma: h1.ma, so: 0 })
const id = dx.d?.khai_niem?.id
kq('Duyệt hạt nhân tốt → tạo khái niệm mới nhóm "Hiện tượng đời sống"', dx.s === 200 && timKhaiNiem(id)?.nhom === NHOM_B, JSON.stringify(dx))
kq('Khái niệm mới có ngành (lời bình cách a) và chỗ trên Ngôi nhà', heMe(id)?.he === TOT.nganh && tangCua(id)?.ma === 'C')
kq('Hạt nhân của khái niệm mới đã duyệt, nguồn động cơ B', (await bangHatNhan())[id]?.duyet === true && (await bangHatNhan())[id]?.nguon === 'dong_co_b')
const g = await (await khoFn(new Request('http://x/api/sang-tac-kho?chi=kho'))).json() as any
kq('Trình duyệt nạp được khái niệm B lúc mở app', g.khai_niem_b?.some((k: any) => k.id === id))
const nc = ngCanhLoiBinh({ ten: 't', chu_de: '', nguon: '', vai: '', ban_chu: '' } as any, '', id).dong
kq('Lời bình: ngữ cảnh gọi tên khái niệm mới và ngành của nó, kèm câu chạm quản trị', nc.includes(`"${timKhaiNiem(id)!.ten}"`) && nc.includes(TOT.nganh) && nc.includes(TOT.cau_cham_quan_tri), nc.slice(0, 300))
const lai = await kho({ hanh_dong: 'duyet_hat_nhan_b', ma: h1.ma, so: 0 })
kq('Hạt nhân đã duyệt không tạo trùng lần hai', lai.s === 400 || (await (await khoFn(new Request('http://x/api/sang-tac-kho?chi=kho'))).json() as any).khai_niem_b.length === 1)

// 5. Khái niệm mới đi vào dây chuyền sáng tác
const c0 = goiChat
await sangTac(new Request('http://x/api/sang-tac', { method: 'POST', headers: hdr, body: JSON.stringify({ id: 'viec-st-b-0001', loai: 'viet', kn: id }) }))
const vs = await viec.get('viec-st-b-0001', { type: 'json' }) as any
kq('Sáng tác chạy được cho khái niệm Động cơ B (người viết chỉ thấy hạt nhân)', vs?.trang_thai === 'xong' && goiChat > c0, JSON.stringify(vs))

// 6. Bộ lọc: điều kiện loại thắng điểm cao; thiếu điều kiện loại → không đạt; hiện tượng không đạt thì không duyệt được
kb = { ...kb, diem: { quan_tam: 20, chieu_sau: 25, pho_quat: 20, thanh_phim: 20, lau_dai: 15 }, loai: { nguy_co_cong_kich: true }, hatNhan: [TOT] }
const v2 = await goiNcFn('viec-nc-000002', 'Hiện tượng hai')
const h2 = await docHt(v2.ket_qua.ma)
kq('100 điểm nhưng có điều kiện loại → KHÔNG đạt', h2.tong_diem === 100 && h2.dat === false && h2.ly_do_khong_dat.some((x: string) => x.includes('nguy_co_cong_kich')))
const d2 = await kho({ hanh_dong: 'duyet_hat_nhan_b', ma: h2.ma, so: 0 })
kq('Hiện tượng không qua bộ lọc thì không duyệt hạt nhân được', d2.s === 400)
kb = { ...kb, loai: {}, thieuLoai: true }
const h3 = await docHt((await goiNcFn('viec-nc-000003', 'Hiện tượng ba')).ket_qua.ma)
kq('Máy không xét đủ 5 điều kiện loại → KHÔNG đạt', h3.dat === false && h3.ly_do_khong_dat.some((x: string) => x.includes('không xét đủ')))
kb = { ...kb, thieuLoai: false, diem: { quan_tam: 10, chieu_sau: 10, pho_quat: 10, thanh_phim: 10, lau_dai: 10 } }
const h4 = await docHt((await goiNcFn('viec-nc-000004', 'Hiện tượng bốn')).ket_qua.ma)
kq(`Dưới ngưỡng ${SO.nghien_cuu.diem_dat} → KHÔNG đạt`, h4.dat === false && h4.tong_diem === 50)
const ds = (await (await khoFn(new Request('http://x/api/sang-tac-kho'))).json() as any).ds_ht
kq('Danh sách hiện tượng đủ 4 (trước ca 5), mã không trùng', ds.length === 4 && new Set(ds.map((x: any) => x.ma)).size === 4)

kb = { ...kb, diem: { quan_tam: 20, chieu_sau: 25, pho_quat: 20, thanh_phim: 20, lau_dai: 15 }, thieuCau: true } as any
const h5 = await docHt((await goiNcFn('viec-nc-000005', 'Hiện tượng năm')).ket_qua.ma)
kq('NC-03: thiếu câu hỏi nghiên cứu → KHÔNG đạt', h5.dat === false && h5.ly_do_khong_dat.some((x: string) => x.startsWith('NC-03')))
// 7. Tên riêng: không bắt nhầm chữ đầu câu
kq('Kiểm tên riêng không bắt chữ hoa đầu câu', NCm.tenRieng('Người ta làm vậy. Họ không hỏi.').length === 0 && NCm.tenRieng('Người ở Sài Gòn làm vậy.').length === 2)

globalThis.fetch = gocFetch
await sv.stop()
console.log(`\n${ok} đạt, ${sai} trượt`)
process.exit(sai ? 1 : 0)
