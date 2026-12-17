// Kiểm ĐẦU–CUỐI dây chuyền phim theo kiến trúc MỘT NGƯỜI GHI (11/12/2026), KHÔNG tốn tiền:
// Blobs giả (BlobsServer), GPT giả, GitHub giả (kho tệp trong bộ nhớ), máy nền /api/may gọi trực tiếp.
// Chạy: npx tsx kiem/day_chuyen.mts — trượt thì không deploy.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BlobsServer } from '@netlify/blobs/server'

const MA = 'ma-thu-123456'
;(globalThis as any).Netlify = { env: { get: (k: string) => ({ MA_TRUY_CAP: MA, OPENAI_API_KEY: 'gia', GITHUB_TOKEN: 'gia', URL: 'http://x', FB_APP_ID: 'app1', FB_APP_SECRET: 'bimat' } as Record<string, string>)[k] } }
const token = 'tk'
const sv = new BlobsServer({ directory: mkdtempSync(join(tmpdir(), 'blobs-')), token, port: 0 })
const { port } = await sv.start()
const url = `http://localhost:${port}`
;(globalThis as any).netlifyBlobsContext = Buffer.from(JSON.stringify({ siteID: 'thu', token, edgeURL: url, uncachedEdgeURL: url, primaryRegion: 'us-east-1' })).toString('base64')

const { DANH_SACH_VANG } = await import('../src/du_lieu/danh_sach_vang.ts')
const { timKhaiNiem, heMe } = await import('../src/du_lieu/khai_niem.ts')
const { luatTR, luatLB } = await import('../src/du_lieu/luat.ts')
const SO = (await import('../src/du_lieu/so_lieu.json', { with: { type: 'json' } })).default
// Truyện vàng sưu tầm có khái niệm có hệ thống mẹ (để thử luật LB-04 đủ)
const V = DANH_SACH_VANG.find((v) => v.loai !== 'sang_tac' && heMe(v.kn) && timKhaiNiem(v.kn))!
const KN = timKhaiNiem(V.kn)!, HM = heMe(V.kn)!

// ---------- GPT giả ----------
let goi = 0, soLb = 0, goiCham = 0, cheDo: { truyenDai?: boolean; daiCoSua?: boolean; lbTruot?: boolean; gptLoi?: boolean; truyenChu?: number; lbDayNganSach?: boolean; motCauMotCanh?: boolean; doanHaiCau?: boolean; chamTruot?: (string | null)[] } = {}
const chu = (n: number) => Array.from({ length: n }, (_, i) => `chữ${i}`).join(' ')
const cau = (n: number, m = 9) => Array.from({ length: Math.ceil(n / m) }, (_, i) => `${chu(m)} câu${i}.`).join(' ')
// Truyện chia đoạn đúng như phân cảnh giả (2 câu một cảnh) — ước theo đoạn ở trạm 2 khớp cảnh thật ở trạm 3 (truyện thật: mỗi đoạn ≈ một cảnh)
const cauDoan = (n: number) => { const cs = cau(n).split(/(?<=\.)\s+/); return Array.from({ length: Math.ceil(cs.length / 2) }, (_, i) => cs.slice(2 * i, 2 * i + 2).join(' ')).join('\n\n') }
function traGpt(ten: string, b: any): object {
  if (ten === 'truyen') return { ten: V.ten, chu_de: 'c', co_che: 'cơ chế', nguon: V.nguon, vai: V.vai, ban_chu: cheDo.truyenChu ? (cheDo.doanHaiCau ? cauDoan(cheDo.truyenChu) : cau(cheDo.truyenChu)) : cau(cheDo.truyenDai || (cheDo.daiCoSua && !JSON.stringify(b).includes('TR-06 trượt')) ? 300 : 90), ly_do_hop_chu_de: 'l' }
  if (ten === 'cham_truyen') { const tr = cheDo.chamTruot?.[goiCham++] ?? null; return { cham: Object.fromEntries(luatTR('cham').map((l) => [l.ma, { dat: l.ma !== tr, bang_chung: 'b', ly_do: 'l' }])), diem_hay: 8, nhan_xet_hay: 'n', nhan_xet: 'n' } } // chamTruot[k]: luật trượt ở lần chấm thứ k
  if (ten === 'loi_binh') {
    soLb++
    const dau = `Quy luật chung. ${KN.ten} thuộc ${HM.he}.` /* 17/12: lời bình 2 câu, 16–34 chữ */, ns = Number(String(b.messages[1].content).match(/tổng tối đa (\d+) chữ/)?.[1] ?? 0)
    const them = cheDo.lbDayNganSach && ns ? Math.max(1, Math.min(ns, SO.loi_binh.chu_toi_da) - dau.split(/\s+/).length) : Math.max(1, Math.min(14, SO.loi_binh.chu_toi_da - dau.split(/\s+/).length)) // người viết dùng hết ngân sách được báo
    return { van_ban: `${dau} ${chu(them)}.`, hoi: '', khai_niem: KN.ten, ung_dung: chu(70), lien_he: '' }
  }
  if (ten === 'cham_loi_binh') return { cham: Object.fromEntries(luatLB('cham').map((l) => [l.ma, { dat: !cheDo.lbTruot, bang_chung: 'b', ly_do: 'l' }])), nhan_xet: 'n' }
  if (ten === 'phan_canh') {
    const ban = String(b.messages[1].content).split('BẢN CHỮ ĐÃ DUYỆT:\n')[1].split('\nLỜI BÌNH')[0]
    const cs = ban.split(/(?<=\.)\s+/).filter(Boolean)
    const loi = cs.map((c, i) => ({ ma: `l${i}`, ai: 'ke', chu: c }))
    // PC-07 (14/12): cảnh đầu là cảnh nhân vật chính
    const m = cheDo.motCauMotCanh ? 1 : 2, canh = Array.from({ length: Math.ceil(loi.length / m) }, (_, i) => i === 0
      ? { kieu: 'nv', loi: loi.slice(0, m).map((l) => l.ma), nen: 'b1', mo_ta_anh: '', nv_trong_tranh: [], nv: [{ id: 'chinh', bieu: 'binh_thuong', dong: [{ luc: loi[0].ma, kieu: 'gat_dau', tre: 0.2 }] }], hieu_ung: [] } // PC-08: nhân vật chính động ngay lời đầu
      : { kieu: 'tranh', loi: loi.slice(i * m, i * m + m).map((l) => l.ma), nen: '', mo_ta_anh: 'scene', nv_trong_tranh: [], nv: [], hieu_ung: [] })
    const nhanVat = [{ id: 'chinh', loai: 'pig', mo_ta_hinh: 'a pig', huong: 'phai', co: 'vua', bieu_cam: ['binh_thuong'], giong_noi: { gioi: 'nam', tuoi: 'trung_nien', chat: 'tram_am' } }]
    return { loi, canh, nhan_vat: nhanVat, boi_canh: [{ ten: 'b1', mo_ta: 'field' }], moc: 'Củ khoai to nhất nằm dưới chân ai?', the: { nhom: 'LỜI BÌNH', tieu_de: 't', doan: 'd', lien_he: '', hoi: '' } }
  }
  throw new Error('schema lạ ' + ten)
}

// ---------- GitHub giả ----------
const repo = new Map<string, string>(), chay: { thu_muc: string; buoc: string }[] = []
let sha = 0
function gh(u: string, init?: any): Response {
  const duong = u.replace('https://api.github.com/repos/hvnm1206/nmh-tao-anh', '')
  const j = (x: object, s = 200) => new Response(JSON.stringify(x), { status: s })
  if (duong.startsWith('/contents/phim?')) return j([...new Set([...repo.keys()].filter((k) => k.startsWith('phim/')).map((k) => k.split('/')[1]))].map((name) => ({ name, type: 'dir' })))
  if (duong.startsWith('/contents/')) { const p = duong.slice(10).split('?')[0]; const c = repo.get(p); return c == null ? j({}, 404) : j({ content: Buffer.from(c).toString('base64') }) }
  if (duong === '/git/ref/heads/main') return j({ object: { sha: String(sha) } })
  if (duong.startsWith('/git/commits/')) return j({ tree: { sha: 't' } })
  if (duong === '/git/trees') { for (const f of JSON.parse(init.body).tree) repo.set(f.path, f.content); return j({ sha: 't2' }) }
  if (duong === '/git/commits') return j({ sha: String(++sha) })
  if (duong === '/git/refs/heads/main') return j({})
  if (duong === '/actions/workflows/day_chuyen.yml/dispatches') { chay.push(JSON.parse(init.body).inputs); return new Response(null, { status: 204 }) }
  return j({ loi: 'gh giả không có ' + duong }, 500)
}
const viecDangChay: Promise<unknown>[] = []
let may: (r: Request) => Promise<unknown>
const gocFetch = globalThis.fetch
globalThis.fetch = (async (input: any, init?: any) => {
  const u = typeof input === 'string' ? input : input.url
  if (u.startsWith('https://api.openai.com')) {
    goi++
    if (cheDo.gptLoi) return new Response(JSON.stringify({ error: { code: 'insufficient_quota' } }), { status: 429 === 0 ? 0 : 400 })
    const b = JSON.parse(init.body), ket = traGpt(b.response_format.json_schema.name, b)
    const sse = `data: ${JSON.stringify({ model: 'gpt-6.2-sol', choices: [{ delta: { content: JSON.stringify(ket) } }] })}\n\ndata: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 5000, completion_tokens: 1000 } })}\n\ndata: [DONE]\n`
    return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(sse)); c.close() } }), { status: 200 })
  }
  if (u.startsWith('https://graph.facebook.com/')) { // 14/12: Graph API giả cho số liệu Facebook
    const q = new URL(u), p = q.pathname.replace(/^\/v[\d.]+\//, '')
    if (p === 'oauth/access_token') return Response.json(q.searchParams.get('client_secret') === 'bimat' && q.searchParams.get('fb_exchange_token') === 'MA_NGAN_'.padEnd(30, 'x') ? { access_token: 'MA_DAI' } : { error: { message: 'sai mã' } }, { status: 200 })
    if (p === 'me/accounts') return Response.json({ data: q.searchParams.get('access_token') === 'MA_DAI' ? [{ id: 'PG1', name: 'Ngụ ngôn Quản trị', access_token: 'MA_TRANG' }] : [] })
    if (q.searchParams.get('access_token') !== 'MA_TRANG') return Response.json({ error: { message: 'sai mã trang' } }, { status: 400 })
    if (p === 'PG1/video_reels') return Response.json({ data: [{ id: 'R1', description: 'Theo thói quen…', created_time: '2026-12-13T10:00:00+0000', length: 59.6, permalink_url: 'https://fb/r1' }] })
    if (p === 'R1/video_insights') {
      const m = q.searchParams.get('metric')
      const v: Record<string, unknown> = { blue_reels_play_count: 16697, post_video_avg_time_watched: 12000, post_video_retention_graph: Object.fromEntries(Array.from({ length: 41 }, (_, i) => [String(i), 1 - i * 0.02])) }
      return m && m in v ? Response.json({ data: [{ values: [{ value: v[m] }] }] }) : Response.json({ error: { message: `(#100) metric ${m} không hợp lệ` } }, { status: 400 })
    }
    if (p === 'R1') return Response.json({ likes: { summary: { total_count: 139 } }, comments: { summary: { total_count: 0 } } })
    return Response.json({ error: { message: 'không có ' + p } }, { status: 404 })
  }
  if (u.startsWith('https://api.github.com')) return gh(u, init)
  if (u === 'http://x/api/may') { viecDangChay.push(may(new Request(u, { method: 'POST', headers: init.headers, body: init.body }))); return new Response(null, { status: 202 }) }
  if (u.startsWith('http://x/xem-phim/')) return new Response('mp4')
  if (u.startsWith('https://zh.wikisource.org')) return new Response('', { status: 404 })
  return gocFetch(input, init)
}) as typeof fetch

may = (await import('../netlify/functions/may.mts')).default as any
const { default: lenhFn } = await import('../netlify/functions/lenh.mts')
const { docTap, suaTap, khoTap } = await import('../netlify/lib/chuyen.mts')
const { dieuPhoi } = await import('../netlify/lib/dieu_phoi.mts')
const { default: duLieu } = await import('../netlify/functions/du-lieu.mts')

let ok = 0, sai = 0; const kq = (ten: string, dat: boolean, ct = '') => { dat ? ok++ : sai++; console.log(dat ? 'ĐẠT ' : 'TRƯỢT', ten, ct) }
const H = () => ({ 'Content-Type': 'application/json', 'x-ma-nmh': MA })
const lenh = async (b: object) => { const r = await lenhFn(new Request('http://x/api/lenh', { method: 'POST', headers: H(), body: JSON.stringify(b) })); return { s: r.status, d: await r.json() as any } }
const xongViec = async () => { while (viecDangChay.length) await viecDangChay.shift() }
const dem = (t: any, re: RegExp) => t.lich_su.filter((l: any) => re.test(l.ghi_chu)).length
const phieu = { nhu_cau: 'n', nguoi_xem: 'Quản lý', muc_dich: 'Đào tạo', nguon: '', ghi_chu: '', khai_niem: V.kn }
// Áp đồng thời từ mọi phía: 4 lần đồng bộ (như 2 tab điện thoại + máy tính) + 2 lần máy điều phối
const apDonDap = () => Promise.all([lenh({ lenh: 'dong_bo', ma: 'P-001' }), lenh({ lenh: 'dong_bo', ma: 'P-001' }), dieuPhoi(), lenh({ lenh: 'dong_bo', ma: 'P-001' }), dieuPhoi(), lenh({ lenh: 'dong_bo', ma: 'P-001' })])

// 0. Trình duyệt không ghi tập trực tiếp nữa
const r0 = await duLieu(new Request('http://x/api/du-lieu', { method: 'POST', headers: H(), body: JSON.stringify({ tap: [{ ma: 'P-999' }] }) }))
kq('Trình duyệt ghi thẳng tập bị từ chối (410) — chỉ máy chủ ghi', r0.status === 410)
kq('Lệnh không có mã truy cập bị từ chối', (await lenhFn(new Request('http://x/api/lenh', { method: 'POST', body: '{"lenh":"dat"}' }))).status === 401)

// 1. Đặt phim → trạm 1 làm ngay (không GPT)
goi = 0
const d1 = await lenh({ lenh: 'dat', phieu })
kq('Đặt phim: trạm 1 lấy truyện vàng ngay, 0 lần gọi GPT, chờ C0', d1.s === 200 && d1.d.tap.ma === 'P-001' && d1.d.tap.trang_thai === 'cho_duyet' && goi === 0 && d1.d.tap.y_truyen.ds.length > 0)
kq('Phim nào dứt phim đó: đặt phim thứ hai bị chặn', (await lenh({ lenh: 'dat', phieu })).s === 400)

// 2. Chọn truyện → máy kể lại; kết quả áp ĐÚNG MỘT LẦN dù mọi phía cùng áp
const iV = d1.d.tap.y_truyen.ds.findIndex((y: any) => y.kho_id === V.id)
await lenh({ lenh: 'chon_y', ma: 'P-001', chon: iV, ghi_chu: '' })
await xongViec(); await apDonDap(); await apDonDap()
let t = await docTap('P-001') as any
kq('Trạm 2: kết quả áp đúng 1 lần (6 phía áp đồng thời × 2 đợt)', dem(t, /^Trạm 2 xong/) === 1 && !t.viec && t.trang_thai === 'cho_duyet', `${dem(t, /^Trạm 2 xong/)} dòng`)
const gia1 = (5000 * SO.tien.gpt_vao_moi_trieu + 1000 * SO.tien.gpt_ra_moi_trieu) / 1e6
kq('Trạm 2: chi phí cộng đúng 1 lần (2 lần gọi GPT)', Math.abs(t.chi_phi.t12 - 2 * gia1) < 1e-9, `${t.chi_phi.t12}`)
kq('Trạm 2: có ước thời lượng ở C1', typeof t.truyen.uoc_giay === 'number')
kq('Giám khảo chấm đủ mọi luật TR (cham), không hơn không kém', t.truyen.cham.map((c: any) => c.ma).join() === luatTR('cham').map((l) => l.ma).join())

// 3. Duyệt C1 → máy tự làm lời bình + phân cảnh; áp 1 lần
await lenh({ lenh: 'duyet', ma: 'P-001', ghi_chu: '' })
await xongViec(); await apDonDap()
t = await docTap('P-001')
kq('Trạm 3: đạt, ước phim ≤ trần, áp đúng 1 lần', t.tram === 4 && t.phan_canh.dat && t.phan_canh.uoc_giay <= SO.phim.giay_uoc_toi_da && dem(t, /^Trạm 3 xong/) === 1, `${t.tram} ${t.phan_canh?.kiem}`)
kq('Lời bình: giám khảo chấm từng luật LB, phần đọc có tên khái niệm và hệ thống mẹ', t.phan_canh.loi_binh.van_ban.includes(KN.ten) && t.phan_canh.loi_binh.van_ban.includes(HM.he))

// 4. Trần 1 USD cho cả phim: GPT đã tiêu lớn → máy chủ chặn, không gửi vẽ
const chayTruoc = chay.length
await suaTap('P-001', (x: any) => ({ ...x, chi_phi: { ...x.chi_phi, t12: 0.95 } }))
const d4 = await lenh({ lenh: 'chay_tram45', ma: 'P-001' })
kq('Trần 1 USD cả phim: vượt thì máy chủ chặn, không gửi GitHub', d4.s === 400 && /vượt trần/.test(d4.d.loi) && chay.length === chayTruoc, d4.d.loi)
await suaTap('P-001', (x: any) => ({ ...x, chi_phi: { ...x.chi_phi, t12: 2 * gia1 } }))

// 5. Trạm 4–5: gửi vẽ; kết quả GitHub áp 1 lần; tiền ảnh GÁN (không cộng hai lần)
const d5 = await lenh({ lenh: 'chay_tram45', ma: 'P-001' })
t = await docTap('P-001')
kq('Trạm 4–5: gửi GitHub đúng 1 lần, tập ghi đang chờ', d5.s === 200 && chay.length === chayTruoc + 1 && t.gh === 'tai_san' && !!t.thu_muc)
kq('Bấm vẽ lần hai bị chặn (không vẽ lặp)', (await lenh({ lenh: 'chay_tram45', ma: 'P-001' })).s === 400 && chay.length === chayTruoc + 1)
repo.set(`phim/${t.thu_muc}/ket_qua_tai_san.json`, JSON.stringify({ buoc: 'tai_san', trang_thai: 'xong', run: 'r1', so_anh: 4, so_giong: 10, usd: 0.2, tuong_phan: [{ anh: 'a', nen: 'n', ti_le: 2.1, dat: false }] }))
await apDonDap(); await apDonDap()
t = await docTap('P-001')
kq('Trạm 4–5: áp đúng 1 lần, tiền ảnh = 0,20 (không nhân đôi), báo tương phản kém', dem(t, /^Trạm 4–5 xong/) === 1 && t.chi_phi.t45 === 0.2 && t.tram === 5 && /TƯƠNG PHẢN KÉM/.test(t.lich_su.at(-1).ghi_chu))

// 6. Duyệt C2 → máy dựng; kết quả cũ không bị đọc nhầm; cổng tự kiểm chặn C3 khi chưa đạt
repo.set(`phim/${t.thu_muc}/ket_qua_dung.json`, JSON.stringify({ buoc: 'dung', trang_thai: 'xong', run: 'CU', phim: 'x', thoi_luong: 99 }))
await lenh({ lenh: 'duyet', ma: 'P-001', ghi_chu: '' })
await apDonDap()
t = await docTap('P-001')
kq('Trạm 6: đặt lại kết quả trước khi chạy — không áp nhầm kết quả dựng cũ', t.gh === 'dung' && !t.phim && JSON.parse(repo.get(`phim/${t.thu_muc}/ket_qua_dung.json`)!).trang_thai === 'cho_chay_lai')
repo.set(`phim/${t.thu_muc}/ket_qua_dung.json`, JSON.stringify({ buoc: 'dung', trang_thai: 'xong', run: 'r2', phim: 'https://github.com/hvnm1206/nmh-tao-anh/releases/download/phim/P-001-x.mp4', phim_doc: 'https://github.com/hvnm1206/nmh-tao-anh/releases/download/phim/P-001-x-doc.mp4', thoi_luong: 63, kiem: ['DU-01: phim 63.0 giây > 60 giây'] }))
await apDonDap()
const d6 = await lenh({ lenh: 'duyet', ma: 'P-001', ghi_chu: '' })
t = await docTap('P-001')
kq('Cổng tự kiểm chưa đạt: C3 không duyệt được', t.trang_thai === 'cho_duyet' && t.tram === 6 && d6.d.tap.trang_thai !== 'xong' && dem(t, /^Trạm 6 xong/) === 1)

// 7. Thời lượng (TR-06, 13/12): chặn ngay ở trạm 2, không để lọt lên C1 rồi trạm 3 mới chặn (lỗi P-029 "Sáo và cò")
await khoTap().delete('tap/P-001')
cheDo = { truyenDai: true }
const d7 = await lenh({ lenh: 'dat', phieu })
const g7 = goi
await lenh({ lenh: 'chon_y', ma: d7.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
t = await docTap(d7.d.tap.ma)
kq('Truyện kể gọn vẫn quá 60 giây: dừng ở trạm 2, KHÔNG lên C1, báo chọn truyện khác', t.tram === 2 && t.trang_thai !== 'cho_duyet' && dem(t, /^Dừng \(TR-06\)/) === 1, t.lich_su.at(-1)?.ghi_chu)
kq('…kể gọn lần 2 KHÔNG ngắn hơn lần 1 → dừng ngay, không gọi lần 3 (14/12: P-031 tốn 6 lần vô ích)', !t.phan_canh && goi - g7 === 2 * 2 && t.truyen.khong_gon_duoc === true && /không ngắn hơn/.test(t.lich_su.at(-1)?.ghi_chu ?? ''), String(goi - g7))
{
  const g = goi, r = await lenh({ lenh: 'chay_tram2', ma: t.ma })
  kq('…máy chủ TỪ CHỐI kể lại truyện đạt chất lượng chỉ vướng độ dài (không tốn thêm tiền)', r.s === 400 && /Chọn truyện khác/.test(r.d.loi ?? '') && goi === g && !(await docTap(t.ma)).viec, `${r.s} ${r.d.loi}`)
  const x = await lenh({ lenh: 'xet_lai_do_dai', ma: t.ma })
  kq('…"Xét lại độ dài" với truyện quá trần thật: báo vẫn quá, KHÔNG đổi gì', x.s === 400 && /Vẫn ước/.test(x.d.loi ?? '') && (await docTap(t.ma)).trang_thai !== 'cho_duyet', `${x.s} ${x.d.loi}`)
}
const d7c = await lenh({ lenh: 'duyet', ma: t.ma, ghi_chu: '' })
kq('…C1 không duyệt được', (await docTap(t.ma)).tram === 2 && d7c.d.tap?.tram !== 3)
await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
cheDo = { daiCoSua: true }
const d7d = await lenh({ lenh: 'dat', phieu })
await lenh({ lenh: 'chon_y', ma: d7d.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
t = await docTap(d7d.d.tap.ma)
kq('Lần 1 quá dài → máy tự bắt kể gọn (góp ý TR-06 có ngân sách chữ) → lần 2 vừa → lên C1', t.tram === 2 && t.trang_thai === 'cho_duyet' && t.truyen.lan === 2 && t.truyen.uoc_giay <= SO.phim.giay_uoc_toi_da, `${t.truyen?.lan} ${t.truyen?.uoc_giay}`)
await khoTap().setJSON(`tap/${t.ma}`, { ...t, truyen: { ...t.truyen, uoc_giay: SO.phim.giay_uoc_toi_da + 13 } })
await lenh({ lenh: 'duyet', ma: t.ma, ghi_chu: '' })
kq('C1 chặn ở máy chủ mọi truyện ước quá trần (phòng thủ thêm)', (await docTap(t.ma)).tram === 2)
t = await docTap(t.ma)
await khoTap().setJSON(`tap/${t.ma}`, { ...t, tram: 3, trang_thai: 'dang_lam', truyen: { ...t.truyen, uoc_giay: SO.phim.giay_uoc_toi_da - 5 }, phan_canh: { can_anh: true, dat: false, uoc_giay: SO.phim.giay_uoc_toi_da + 10, kiem: ['PC-03'] } })
await lenh({ lenh: 've_c1', ma: t.ma })
const t7e = await docTap(t.ma)
await lenh({ lenh: 'duyet', ma: t.ma, ghi_chu: '' })
kq('Trạm 3 đo quá trần → "Về C1" mang số đo trạm 3 về, C1 không duyệt lại được (hết lặp vòng vùng sát trần)', t7e.tram === 2 && t7e.truyen.uoc_giay === SO.phim.giay_uoc_toi_da + 10 && (await docTap(t.ma)).tram === 2, String(t7e.truyen?.uoc_giay))
await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */

// 7b. Truyện qua cổng trạm 2 nhưng sau khi chia cảnh thật thì quá trần → máy tính lại ngân sách lời bình theo cảnh thật, viết lại lời bình gọn, KHÔNG dừng
{
  const TL = await import('../src/du_lieu/thoi_luong.ts')
  const dau = `Quy luật chung của truyện. ${KN.ten} là một phần của ${HM.he}.`.split(/\s+/).length
  const kbCua = (k: number, nlb: number) => { const cs = cau(k).split(/(?<=\.)\s+/); const loi: Record<string, { chu: string }> = {}; cs.forEach((c, i) => { loi[`l${i}`] = { chu: c } }); const canh = cs.map((_, i) => ({ loi: [`l${i}`] })); return TL.uocTuKichBan({ loi, canh }, { tieu_de: chu(nlb) }) }
  let k = 0
  for (let x = 60; x <= 260 && !k; x++) { const ns = TL.nganSachLoiBinh(cau(x)); if (TL.uocTuTruyen(cau(x)).giay <= SO.phim.giay_uoc_toi_da && ns >= dau + 1 && kbCua(x, Math.min(ns, SO.loi_binh.chu_toi_da)).giay > SO.phim.giay_uoc_toi_da) k = x }
  kq('Có ca thử (mỗi câu một cảnh): qua cổng theo đoạn nhưng quá trần theo cảnh thật khi lời bình dùng hết ngân sách', k > 0, String(k))
  if (k) {
    cheDo = { truyenChu: k, lbDayNganSach: true, motCauMotCanh: true }; soLb = 0
    const d = await lenh({ lenh: 'dat', phieu })
    await lenh({ lenh: 'chon_y', ma: d.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
    await lenh({ lenh: 'duyet', ma: d.d.tap.ma, ghi_chu: '' }); await xongViec(); await apDonDap()
    t = await docTap(d.d.tap.ma)
    kq('…máy viết lại lời bình gọn theo cảnh thật, phim ≤ trần, đi tiếp (không dừng PC-03)', t.tram === 4 && t.phan_canh?.dat === true && t.phan_canh.uoc_giay <= SO.phim.giay_uoc_toi_da && soLb >= 2, `tram ${t.tram} uoc ${t.phan_canh?.uoc_giay} lb ${soLb} ${t.phan_canh?.kiem?.[0] ?? ''}`)
    const th = t.phan_canh?.kich_ban?.the ?? {}, soChu = `${th.tieu_de ?? ''} ${th.doan ?? ''} ${th.hoi ?? ''}`.trim().split(/\s+/).length
    kq('…thẻ lời bình trong kịch bản là lời bình MỚI, trong ngân sách theo cảnh thật', soChu <= TL.nganSachLoiBinhTuKichBan(t.phan_canh.kich_ban) && TL.uocTuKichBan(t.phan_canh.kich_ban, th).giay <= SO.phim.giay_uoc_toi_da, String(soChu))
    await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
  }
}

// 7c (14/12, P-031 "Sói gầy và chó béo"): truyện SÁT TRẦN (vừa khi chưa cộng dự phòng) → lên C1 ngay lần 1, gắn sát trần; trạm 3 viết được lời bình (ngân sách ≥ tối thiểu)
{
  const TL = await import('../src/du_lieu/thoi_luong.ts')
  let k = 0
  for (let x = 60; x <= 260 && !k; x++) { const u = TL.uocTuTruyen(cauDoan(x)); if (u.sat_tran && Math.floor((SO.phim.giay_uoc_toi_da - SO.phim.du_phong_giay - TL.uocChiTruyen(cauDoan(x)).giay - SO.doc.nghi.truoc_binh - 2 * SO.doc.nghi.giua_binh) / SO.doc.giay_moi_chu) < SO.loi_binh.chu_toi_thieu) k = x }
  kq('Có ca thử sát trần mà ngân sách nếu trừ dự phòng < tối thiểu lời bình (đúng ca P-031)', k > 0, String(k))
  const P31 = 'Chó canh kỹ, Sói đói trơ xương. Gặp Chó ngao béo lạc đường, Sói muốn xé thịt, ngặt Chó khỏe, bèn hạ giọng khen béo.\n\n— Muốn béo như tôi thì bỏ rừng theo tôi. Ở rừng, miếng ăn phải giành giật.\n\n— Tôi phải làm gì?\n\n— Chẳng mấy: đuổi kẻ cầm gậy, người ăn xin; nịnh người nhà, chiều chủ. Tha hồ xương gà, xương bồ câu, lại được vuốt ve.\n\nSói mừng rơi nước mắt. Dọc đường, thấy cổ Chó trụi lông, Sói hỏi. Chó bảo chẳng có gì. Sói gặng, Chó mới nói chắc tại cái vòng người ta xích mình.\n\n— Xích à? Anh không được chạy đâu tùy thích?\n\n— Không phải lúc nào cũng được. Có sao?\n\n— Có chứ! Bữa ăn tôi chẳng cần. Đến kho báu tôi cũng chẳng chịu xích!\n\nNói rồi Sói chạy mất, đến giờ vẫn chạy.'
  const u31 = TL.uocTuTruyen(P31)
  kq('Bản P-031 thật (149 chữ, đạt đủ luật): qua cổng (≤ trần) — 17/12 lời bình ngắn hơn nên không còn sát trần', u31.chu_truyen === 149 && u31.giay <= SO.phim.giay_uoc_toi_da, `${u31.giay.toFixed(2)} ${u31.sat_tran}`)
  kq('…lời bình P-031 được chỗ thật còn lại (≥ 33 chữ), không bị ép 25 chữ (P-031 lần 2: trượt 3 lần vì 25 chữ không đủ 3 việc)', TL.nganSachLoiBinh(P31) >= 33, String(TL.nganSachLoiBinh(P31)))
  if (k) {
    cheDo = { truyenChu: k, lbDayNganSach: true, doanHaiCau: true }; soLb = 0
    const g = goi, d = await lenh({ lenh: 'dat', phieu })
    await lenh({ lenh: 'chon_y', ma: d.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
    t = await docTap(d.d.tap.ma)
    kq('…sát trần: lên C1 ở lần 1 (2 lần gọi), có cảnh báo sát trần', t.tram === 2 && t.trang_thai === 'cho_duyet' && t.truyen.lan === 1 && t.truyen.sat_tran === true && goi - g === 2 && /SÁT TRẦN/.test(t.lich_su.at(-1)?.ghi_chu ?? ''), `${t.trang_thai} ${t.truyen?.lan} ${goi - g}`)
    await lenh({ lenh: 'duyet', ma: t.ma, ghi_chu: '' }); await xongViec(); await apDonDap()
    t = await docTap(t.ma)
    kq('…C1 duyệt được; trạm 3 viết lời bình trong ngân sách ≥ tối thiểu, đạt, sang trạm 4', t.tram === 4 && t.phan_canh?.dat === true && t.phan_canh.uoc_giay <= SO.phim.giay_uoc_toi_da, `tram ${t.tram} ${t.phan_canh?.kiem?.join('; ') ?? ''}`)
    await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
    // 7d. Tập bị chặn theo cách ước CŨ (cộng dự phòng) — đúng trạng thái P-031 trên máy chủ: xét lại miễn phí → lên C1, không gọi GPT
    const d2 = await lenh({ lenh: 'dat', phieu })
    await lenh({ lenh: 'chon_y', ma: d2.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
    t = await docTap(d2.d.tap.ma)
    const cu = { ...t, trang_thai: 'dang_lam', truyen: { ...t.truyen, ket_luan: 'truot', qua_dai: 61, uoc_giay: 61, sat_tran: undefined, lan: 3 } }
    await khoTap().setJSON(`tap/${t.ma}`, cu)
    const g2 = goi, x = await lenh({ lenh: 'xet_lai_do_dai', ma: t.ma })
    const t2 = await docTap(t.ma)
    kq('…tập bị chặn oan theo cách ước cũ: "Xét lại độ dài" đưa lên C1, giữ nguyên bản chữ, không gọi GPT', x.s === 200 && t2.trang_thai === 'cho_duyet' && t2.truyen.ket_luan === 'dat' && t2.truyen.qua_dai == null && t2.truyen.ban_chu === cu.truyen.ban_chu && goi === g2 && /Xét lại độ dài \(không tốn tiền\)/.test(t2.lich_su.at(-1)?.ghi_chu ?? ''), `${x.s} ${x.d.loi ?? ''}`)
    const x2 = await lenh({ lenh: 'xet_lai_do_dai', ma: t.ma })
    kq('…xét lại lần 2 (đã lên C1): từ chối, không sinh trùng lịch sử', x2.s === 400 && dem(await docTap(t.ma), /^Xét lại độ dài/) === 1)
    await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
  }
}

// 7e (giám sát G-20261214-01): đã có bản ĐẠT chất lượng chỉ vướng độ dài thì không bao giờ bị bản sau tệ hơn thay thế
for (const [ten, tr, soGoi] of [['lần sau trượt chất lượng (TR-04) cả 2 lần', [null, 'TR-04', 'TR-04'], 6], ['lần sau bị cổng trọng tâm dừng (TR-02)', [null, 'TR-02'], 4]] as const) {
  cheDo = { truyenDai: true, chamTruot: [...tr] }; goiCham = 0
  const g = goi, d = await lenh({ lenh: 'dat', phieu })
  await lenh({ lenh: 'chon_y', ma: d.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
  t = await docTap(d.d.tap.ma)
  kq(`Bản đạt chất lượng chỉ vướng độ dài được GIỮ khi ${ten}: trả bản đó, báo đúng lý do TR-06, không lên C1`, t.tram === 2 && t.trang_thai !== 'cho_duyet' && !t.truyen.dung && t.truyen.cham.every((x: any) => x.dat) && t.truyen.qua_dai != null && dem(t, /^Dừng \(TR-06\)/) === 1 && goi - g === soGoi, `${goi - g} dung=${t.truyen?.dung} ${t.lich_su.at(-1)?.ghi_chu}`)
  await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
}
cheDo = {}; goiCham = 0

// 7f (14/12, TR-08 — thiết kế claude/THIET_KE_3_giay_dau.md): trượt CHỈ vì mở đầu chưa nêu xung đột → kể lại tối đa 1 lần,
// rồi lên C1 kèm nhãn để anh quyết; không bao giờ thành vòng tốn tiền. Đạt ở lần kể lại thì lên C1 bình thường, không nhãn.
for (const [ten, tr, soGoi, nhan] of [['trượt TR-08 cả 2 lần', ['TR-08', 'TR-08', 'TR-08'], 4, true], ['lần 2 đạt trọn', ['TR-08', null], 4, false], ['lần 2 lại trượt luật khác (TR-04)', ['TR-08', 'TR-04'], 4, true], ['lần 2 bị dừng trọng tâm (TR-02): bản trượt trọng tâm KHÔNG lên C1', ['TR-08', 'TR-02'], 4, true]] as const) {
  cheDo = { chamTruot: [...tr] }; goiCham = 0
  const g = goi, d = await lenh({ lenh: 'dat', phieu })
  await lenh({ lenh: 'chon_y', ma: d.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
  t = await docTap(d.d.tap.ma)
  kq(`TR-08 ${ten}: đúng 2 lần kể + 2 lần chấm, lên C1 duyệt được${nhan ? ', kèm nhãn "mở đầu chưa nêu xung đột", giữ bản chỉ vướng mở đầu' : ', không nhãn'}`,
    t.trang_thai === 'cho_duyet' && t.truyen.ket_luan === 'dat' && goi - g === soGoi && (nhan ? !!t.truyen.mo_dau_chua_dat && t.truyen.cham.filter((x: any) => !x.dat).every((x: any) => x.ma === 'TR-08') : !t.truyen.mo_dau_chua_dat),
    JSON.stringify({ tt: t.trang_thai, kl: t.truyen?.ket_luan, goi: goi - g, nhan: t.truyen?.mo_dau_chua_dat, truot: t.truyen?.cham?.filter((x: any) => !x.dat).map((x: any) => x.ma) }))
  await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
}
cheDo = {}; goiCham = 0

// 7g (14/12, rà soát 2.4): trượt ĐÚNG cùng luật 2 lần liền → dừng, không gọi lần 3 (luật chặn nhau thì kể lại không chữa được)
{
  cheDo = { chamTruot: ['TR-04', 'TR-04', 'TR-04'] }; goiCham = 0
  const g = goi, d = await lenh({ lenh: 'dat', phieu })
  await lenh({ lenh: 'chon_y', ma: d.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
  t = await docTap(d.d.tap.ma)
  kq('Trượt TR-04 hai lần liền: dừng sau 2 lượt (4 lần gọi, không gọi lần 3), không lên C1, ghi rõ lý do', goi - g === 4 && t.trang_thai === 'dang_lam' && t.truyen.truot_lap === 'TR-04' && /hai lần liền/.test(t.lich_su.at(-1).ghi_chu), JSON.stringify({ goi: goi - g, tl: t.truyen?.truot_lap }))
  await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
  cheDo = { chamTruot: ['TR-04', 'TR-05', null] }; goiCham = 0
  const g2 = goi, d2 = await lenh({ lenh: 'dat', phieu })
  await lenh({ lenh: 'chon_y', ma: d2.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
  t = await docTap(d2.d.tap.ma)
  kq('…trượt luật KHÁC nhau thì vẫn kể tiếp (lần 3 đạt, lên C1)', goi - g2 === 6 && t.trang_thai === 'cho_duyet' && !t.truyen.truot_lap)
  await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
}
// 7h (14/12, rà soát 2.3): truyện bị cổng trọng tâm dừng → không chọn lại được khi trọng tâm chưa sửa (P-032 mất 0,072 USD vì chọn lại)
{
  cheDo = { chamTruot: ['TR-02'] }; goiCham = 0
  const d = await lenh({ lenh: 'dat', phieu })
  await lenh({ lenh: 'chon_y', ma: d.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
  const ve = await lenh({ lenh: 've_c0', ma: d.d.tap.ma })
  const g = goi, lai = await lenh({ lenh: 'chon_y', ma: d.d.tap.ma, chon: iV, ghi_chu: '' })
  t = await docTap(d.d.tap.ma)
  { const ln = await lenh({ lenh: 'chay_tram2', ma: d.d.tap.ma }); kq('…máy chủ cũng chặn lệnh chạy trạm 2 trực tiếp khi tập đang ở C0 / truyện đã bị chặn (không chỉ giao diện)', ln.s === 400 && goi === g, JSON.stringify(ln.d)) }
  { await khoTap().delete(`tap/${d.d.tap.ma}`) // xóa tập cũ (chỉ được một tập dở) — chặn vẫn phải còn
    const d2 = await lenh({ lenh: 'dat', phieu }), k = await lenh({ lenh: 'chon_y', ma: d2.d.tap.ma, chon: iV, ghi_chu: '' })
    kq('…xóa tập rồi đặt tập MỚI cũng không chọn lại được truyện đó (sổ chặn chung, không tốn tiền)', k.s === 400 && goi === g, JSON.stringify(k.d))
    await khoTap().delete(`tap/${d2.d.tap.ma}`); await khoTap().delete('truyen_bi_chan') }
  kq('Chọn lại truyện vừa bị dừng vì trọng tâm: từ chối, không gửi việc, không tốn tiền', ve.s === 200 && lai.s === 400 && /đã bị máy dừng/.test(lai.d.loi ?? '') && goi === g && !t.viec, JSON.stringify({ ve: ve.s, lai: lai.s, loi: lai.d?.loi }))
  await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
}
cheDo = {}; goiCham = 0

// 8. Lời bình trượt 3 lần: dừng chờ anh; chi phí cộng 1 lần
await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
cheDo = { lbTruot: true }
const d8 = await lenh({ lenh: 'dat', phieu })
await lenh({ lenh: 'chon_y', ma: d8.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec()
await lenh({ lenh: 'duyet', ma: d8.d.tap.ma, ghi_chu: '' }); await xongViec(); await apDonDap()
t = await docTap(d8.d.tap.ma)
kq('Lời bình trượt 3 lần: dừng ở trạm 3, chi phí 6 lần gọi cộng đúng 1 lần', t.tram === 3 && !t.phan_canh.dat && Math.abs(t.chi_phi.t3 - 6 * gia1) < 1e-9 && dem(t, /^Trạm 3 chưa đạt/) === 1, `${t.chi_phi.t3}`)

// 9. GPT lỗi: việc lỗi áp 1 lần, gỡ mã việc, ghi lỗi; không tự chạy lại
await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
cheDo = { gptLoi: true }
const d9 = await lenh({ lenh: 'dat', phieu })
await lenh({ lenh: 'chon_y', ma: d9.d.tap.ma, chon: iV, ghi_chu: '' }); await xongViec(); await apDonDap()
t = await docTap(d9.d.tap.ma)
kq('GPT lỗi: ghi lỗi đúng 1 dòng, gỡ mã việc, không tự gửi lại', !t.viec && dem(t, /^Lỗi tram2/) === 1 && t.tram === 2)

// 10. Trạm 4 đo thật quá 60 giây (đọc giọng trước): không vẽ ảnh, về trạm 3 chờ anh; gửi lại sau khi sửa không bị hỏi "vẽ lại toàn bộ"
await khoTap().delete(`tap/${t.ma}`); await khoTap().delete('truyen_bi_chan') /* mỗi ca thử độc lập: xóa sổ chặn chung */
cheDo = {}
const d10 = await lenh({ lenh: 'dat', phieu }); const m10 = d10.d.tap.ma
await lenh({ lenh: 'chon_y', ma: m10, chon: iV, ghi_chu: '' }); await xongViec()
await lenh({ lenh: 'duyet', ma: m10, ghi_chu: '' }); await xongViec(); await apDonDap()
await lenh({ lenh: 'chay_tram45', ma: m10 })
t = await docTap(m10)
const tm10 = t.thu_muc
repo.set(`phim/${tm10}/ket_qua_tai_san.json`, JSON.stringify({ buoc: 'tai_san', trang_thai: 'xong', run: 'r9', so_anh: 0, so_giong: 12, usd: 0.01, qua_dai: 63.4 }))
await Promise.all([lenh({ lenh: 'dong_bo', ma: m10 }), dieuPhoi(), lenh({ lenh: 'dong_bo', ma: m10 })])
t = await docTap(m10)
kq('Đo thật 63,4 giây: không vẽ ảnh, về trạm 3 chờ anh, ghi 1 dòng, tiền = tiền giọng', t.tram === 3 && t.phan_canh.can_anh && !t.thu_muc && dem(t, /^PC-03: đọc giọng xong/) === 1 && t.chi_phi.t45 === 0.01)
await lenh({ lenh: 've_c1', ma: m10 }); await lenh({ lenh: 'duyet', ma: m10, ghi_chu: '' }); await xongViec(); await apDonDap()
cheDo = {}
const d10b = await lenh({ lenh: 'chay_tram45', ma: m10 })
kq('…sau khi sửa, gửi vẽ lại không bị hỏi "vẽ lại toàn bộ" (thư mục cũ chưa vẽ ảnh nào)', d10b.s === 200 && d10b.d.tap.gh === 'tai_san', `${d10b.s} ${d10b.d.loi ?? ''}`)

// 14/12 (P-031): phim đã duyệt mà được dựng lại ngoài app → app trỏ bản mới nếu đạt cổng tự kiểm; giữ trạng thái duyệt
{
  const { apDungLai } = await import('../netlify/lib/chuyen.mts')
  const t0: any = { ma: 'X', tram: 6, trang_thai: 'xong', thu_muc: 'X-1', phim: { url: 'u1', run: 'r1', doc: 'd1', bia: 'b1', kiem: [], mep: [] }, lich_su: [] }
  const k = { buoc: 'dung', trang_thai: 'xong', run: 'r2', phim: 'u2', phim_doc: 'd2', phim_bia: 'b2', thoi_luong: 59.6, kiem: [], mep: [] }
  const a = apDungLai(t0, k)
  kq('Dựng lại phim đã duyệt, đạt tự kiểm → app trỏ bản mới, vẫn "xong"', a?.phim?.run === 'r2' && a.phim.doc === 'd2' && a.trang_thai === 'xong' && a.tram === 6 && a.lich_su.length === 1)
  kq('…lần dựng mới CHƯA đạt tự kiểm (kiem/mép) → giữ bản cũ', apDungLai(t0, { ...k, kiem: ['DU-01'] }) === null && apDungLai(t0, { ...k, mep: [{}] }) === null)
  kq('…cùng lần chạy / đang chạy GitHub / chưa xong → không đổi (áp lại không sinh trùng)', apDungLai(t0, { ...k, run: 'r1' }) === null && apDungLai({ ...t0, gh: 'dung' }, k) === null && apDungLai(t0, { ...k, trang_thai: 'cho_chay_lai' }) === null && apDungLai(a!, k) === null)
}
// 14/12: số liệu Facebook — kết nối một lần, kéo chỉ đọc, khớp phim theo thời lượng, không lộ mã trang
{
  const fb = (await import('../netlify/functions/fb.mts')).default as any, F = await import('../netlify/lib/fb.mts')
  const ma = 'P-FB1'; await khoTap().setJSON(`tap/${ma}`, { ma, ten: 'Sáo và cò', tram: 6, trang_thai: 'xong', phim: { url: 'u', run: 'r', thoi_luong: 59.4 }, phan_canh: { kich_ban: { moc: 'Vừa về nhà cò, sao sáo chỉ kêu «chiu chiu»?', canh: [{ kieu: 'nv' }] } }, lich_su: [{ luc: '2026-12-13T16:50', cong: 'C3', hanh_dong: 'duyet' }] })
  const goiFb = (b: object, coMa = true) => fb(new Request('http://x/api/fb', { method: 'POST', headers: coMa ? { 'x-ma-nmh': MA, 'Content-Type': 'application/json' } : {}, body: JSON.stringify(b) }))
  kq('Số liệu FB: không có mã truy cập NMH thì không kết nối được', (await goiFb({ lenh: 'ket_noi', ma_ngan: 'MA_NGAN_'.padEnd(30, 'x') }, false)).status === 401)
  const r = await goiFb({ lenh: 'ket_noi', ma_ngan: 'MA_NGAN_'.padEnd(30, 'x') }), d = await r.json()
  const g = await (await fb(new Request('http://x/api/fb'))).json(), dong = g.so_lieu?.ds?.[0]
  kq('…kết nối đổi mã ngắn → mã trang, kéo ngay; GET không trả mã trang', r.status === 200 && d.trang === 'Ngụ ngôn Quản trị' && g.ket_noi?.trang === 'Ngụ ngôn Quản trị' && !JSON.stringify(g).includes('MA_TRANG') && !JSON.stringify(g).includes('MA_DAI'), JSON.stringify(d))
  kq('…số liệu reel: lượt phát, xem TB, thích, bình luận; chỉ số Meta không có thì ghi lỗi riêng, không làm hỏng cả lần kéo', dong?.luot_phat === 16697 && dong.xem_tb_giay === 12 && dong.thich === 139 && dong.binh_luan === 0 && Object.keys(dong.loi_chi_so).length === 7 && dong.phat_lai === null && dong.dung_luot === null && 'giu_10' in dong, JSON.stringify(dong?.loi_chi_so)) // 16/12: thêm post_video_views (dừng lướt) — Meta không trả thì dung_luot = null, không hỏng lần kéo
  kq('…khớp đúng phim trong app theo thời lượng (lệch ≤ 0,6 giây), kèm câu móc và cảnh đầu', dong?.tap?.ma === ma && dong.tap.canh_dau === 'nv' && /chiu chiu/.test(dong.tap.moc))
  const g3 = F.giuChan(Object.fromEntries(Array.from({ length: 41 }, (_, i) => [String(i), 1 - i * 0.02])), 60, 3), g6 = F.giuChan({ '0': 1, '1': 0.5 }, 10, 5)
  kq('…đường giữ chân quy ra % còn xem ở giây s (nội suy theo thời lượng)', Math.abs((dong?.giu_3 ?? 0) - (100 - 3 / 59.6 * 40 * 2)) < 0.01 && Math.abs(g3! - 96) < 1e-9 && Math.abs(g6! - 75) < 1e-9, `${dong?.giu_3} ${g3} ${g6}`)
  { // khớp đúng ca thật 14/12: P-026 và P-028 cùng 39,3 giây; P-030 bản đăng 36,9 giây
    const T = (ma: string, tl: number, c3: string) => ({ ma, phim: { thoi_luong: tl }, lich_su: [{ luc: c3, cong: 'C3', hanh_dong: 'duyet' }] })
    const ds = [T('P-026', 39.33, '2026-12-11T19:20'), T('P-028', 39.29, '2026-12-12T17:56'), T('P-030', 38.83, '2026-12-13T22:22'), T('P-029', 59.4, '2026-12-13T21:20'), T('P-008', 47.9, '2026-12-04T21:10')]
    const k = (dai: number, dang: string) => F.khopPhim(ds, dai, dang)?.ma
    kq('…khớp phim theo giờ duyệt C3 trước giờ đăng + thời lượng ≤ 3 giây (ca thật P-026/P-028/P-030, P-008 đăng lại)', k(39.3, '2026-12-11T12:38:00+0000') === 'P-026' && k(39.3, '2026-12-12T11:03:00+0000') === 'P-028' && k(36.9, '2026-12-13T15:25:00+0000') === 'P-030' && k(59.4, '2026-12-13T14:35:00+0000') === 'P-029' && k(48.0, '2026-12-12T18:10:00+0000') === 'P-008' && k(48.0, '2026-12-01T00:00:00+0000') === 'P-008' && k(45.0, '2026-12-01T00:00:00+0000') === undefined
      && F.khopPhim([{ ma: 'A', phim: { thoi_luong: 40 }, lich_su: [{ luc: '2026-12-10T10:00', cong: 'C3', hanh_dong: 'duyet' }, { cong: 'C3', hanh_dong: 'duyet' }, { luc: '2026-12-13T10:00', cong: 'C3', hanh_dong: 'duyet' }] }, { ma: 'B', phim: { thoi_luong: 40.2 }, lich_su: [{ luc: '2026-12-09T10:00', cong: 'C3', hanh_dong: 'duyet' }] }], 40, '2026-12-12T00:00:00+0000')?.ma === 'A') // duyệt C3 lại sau khi đăng + dòng thiếu giờ // đăng trước C3: chỉ nhận khi thời lượng khớp ≤ 0,6 giây
  }
  kq('…mã ngắn sai → báo lỗi, không ghi gì', (await goiFb({ lenh: 'ket_noi', ma_ngan: 'SAI'.padEnd(30, 'y') })).status === 400)
  await khoTap().delete(`tap/${ma}`)
}
await sv.stop()
globalThis.fetch = gocFetch
console.log(`\n${ok} đạt, ${sai} trượt`)
if (sai) process.exit(1)
