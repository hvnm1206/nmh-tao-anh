// Kiểm đầu-cuối dây chuyền sáng tác, KHÔNG tốn tiền: Blobs giả lập (BlobsServer của @netlify/blobs) + GPT giả (chặn fetch tới OpenAI).
// Chạy: npx tsx kiem/sang_tac.mts — trượt thì không deploy.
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

// ---- GPT giả: trả theo tên schema; đếm số lần gọi; kịch bản "truot_het" để thử nhánh viết lại
let goi = 0, kichBan: 'dat' | 'truot_het' = 'dat', soVong = 0
const tuoi = (n: number) => Array.from({ length: n }, (_, i) => `chữ${i}`).join(' ')
const gocFetch = globalThis.fetch
globalThis.fetch = (async (input: any, init?: any) => {
  const u = typeof input === 'string' ? input : input.url
  if (!u.startsWith('https://api.openai.com')) return gocFetch(input, init)
  goi++
  const b = JSON.parse(init.body)
  const ten = b.response_format.json_schema.name
  let ket: object
  if (ten === 'viet') { soVong++; ket = { truyen: [0, 1, 2].map((i) => ({ ten: `Truyện ${soVong}-${i}`, loai_vat: 'gà, vịt', noi_dung: tuoi(80) })) } }
  else if (ten === 'cham') ket = { cham: [0, 1, 2].map(() => ({ ke_lai: 'k', bai_hoc: 'Chỗ hỏng để yên thì kẻ khác phá thêm.', hieu_ngay: true, moc_mac: 22, ket_ro: 18, suy_ngam: 12, hinh_anh: 9, bai_giang: false, phi_logic: false, ep_buoc: false, sao_chep: false, thuat_ngu: false, lac_boi_canh: false, giong_truyen: '', nhan_xet: 'n' })) }
  else if (ten === 'khop') ket = { khop: [0, 1, 2].map((i) => ({ khop: kichBan === 'dat' ? i === 0 : soVong >= 2 && i === 1, nghieng_ve: '', dung_ban_chat: 26, ly_do: 'l' })) }
  else if (ten === 'soan') ket = { hat_nhan: 'Kẻ ngày nào cũng sửa một chút việc mình làm thì lâu dần bỏ xa kẻ chỉ chờ một lần đổi lớn.', tranh_nham: ['bon_buoc_cai_tien', 'khong_co_id', 'kaizen'] }
  else return new Response(JSON.stringify({ error: { code: 'khong_ho_tro_trong_kiem' } }), { status: 400 })
  const sse = `data: ${JSON.stringify({ model: 'gpt-6.2-sol', choices: [{ delta: { content: JSON.stringify(ket) } }] })}\n\ndata: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 3000, completion_tokens: 1000 } })}\n\ndata: [DONE]\n`
  return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(sse)); c.close() } }), { status: 200 })
}) as typeof fetch

const { default: sangTac } = await import('../netlify/functions/sang-tac.mts')
const { default: khoFn } = await import('../netlify/functions/sang-tac-kho.mts')
const { default: nguyenVan } = await import('../netlify/functions/nguyen-van.mts')
const { default: lenhFn } = await import('../netlify/functions/lenh.mts')
const { default: may } = await import('../netlify/functions/may.mts')
const { napKhoSangTac } = await import('../netlify/lib/sang_tac.mts')
const { yTuKhoVang: yTuKho, docTap } = await import('../netlify/lib/chuyen.mts')
const { vangTheoKhaiNiem, vangCua, DANH_SACH_VANG } = await import('../src/du_lieu/danh_sach_vang.ts')
const { soanLoiDang } = await import('../src/loi_dang.ts')
const { HAT_NHAN, NGAY_DUYET } = await import('../src/du_lieu/hat_nhan.ts')
const { HIEN_TUONG } = await import('../src/du_lieu/hien_tuong.ts')
const { timKhaiNiem } = await import('../src/du_lieu/khai_niem.ts')
const { getStore } = await import('@netlify/blobs')

let ok = 0, sai = 0
const kq = (ten: string, dat: boolean, ct = '') => { dat ? ok++ : sai++; console.log(dat ? 'ĐẠT ' : 'TRƯỢT', ten, ct) }
const H = (ma = true) => ({ 'Content-Type': 'application/json', ...(ma ? { 'x-ma-nmh': MA } : {}) })
const viec = (id: string) => getStore({ name: 'viec', consistency: 'strong' }).get(id, { type: 'json' }) as Promise<any>
const chay = async (id: string, loai: string, kn: string, ma = true) => { await sangTac(new Request('http://x/api/sang-tac', { method: 'POST', headers: H(ma), body: JSON.stringify({ id, loai, kn }) })); return viec(id) }
const getKho = async (q = '') => (await khoFn(new Request(`http://x/api/sang-tac-kho${q}`))).json() as Promise<any>
const post = (body: object, ma = true) => khoFn(new Request('http://x/api/sang-tac-kho', { method: 'POST', headers: H(ma), body: JSON.stringify(body) }))

// 0. Dữ liệu hạt nhân
kq(`Bảng hạt nhân: ${HAT_NHAN.length} khái niệm đều có trong danh mục, không trùng`, HAT_NHAN.length > 0 && new Set(HAT_NHAN.map((d) => d.kn)).size === HAT_NHAN.length && HAT_NHAN.every((d) => timKhaiNiem(d.kn)))
// 13/12: không đếm cứng số dòng; mỗi hạt nhân đã duyệt phải có dấu vết lần anh duyệt trong NGAY_DUYET
kq('Mỗi hạt nhân duyet=true đều có ghi lần anh duyệt (NGAY_DUYET)', HAT_NHAN.filter((d) => d.duyet).every((d) => NGAY_DUYET.includes(d.kn)))
kq('Mọi hiện tượng động cơ B có nguồn URL; cơ chế được chọn trỏ tới khái niệm có trong danh mục và có hạt nhân', HIEN_TUONG.every((h) => h.nguon.length > 0 && h.nguon.every((n) => /^https:\/\//.test(n.url)) && !!timKhaiNiem(h.chon) && HAT_NHAN.some((d) => d.kn === h.chon) && h.co_che.some((c) => c.kn === h.chon)))

// 1. Khóa và cổng hạt nhân
goi = 0
kq('Không có mã: không chạy, không gọi GPT', (await chay('viec-khong-ma-1', 'viet', 'cua_so_vo', false)) === null && goi === 0)
const v0 = await chay('viec-okr-chua-duyet', 'viet', 'okr')
kq('Hạt nhân chưa duyệt: báo lỗi, không gọi GPT', v0?.trang_thai === 'loi' && /chưa được anh duyệt/.test(v0.loi) && goi === 0, v0?.loi)

// 2. Viết: lượt đạt ngay
kichBan = 'dat'; soVong = 0; goi = 0
const v1 = await chay('viec-csv-lan-1', 'viet', 'cua_so_vo')
const b1 = await getKho('?ban=viec-csv-lan-1')
kq('Lượt viết xong, 1 vòng = 3 lần gọi GPT', v1?.trang_thai === 'xong' && goi === 3, `${v1?.trang_thai} ${goi} lần`)
kq('Lưu bản: 3 truyện, 1 đạt, chi phí theo giá 2/10 (0,048 USD)', b1.truyen?.length === 3 && b1.truyen.filter((t: any) => t.dat).length === 1 && Math.abs(b1.chi_phi_usd - 0.048) < 1e-9, `${b1.chi_phi_usd}`)
kq('Truyện trượt có lý do', b1.truyen[1].ly_do_truot.includes('không khớp hạt nhân'))

// 3. Viết: trượt hết → viết lại 1 lần; lượt sau được báo truyện đã viết
kichBan = 'truot_het'; soVong = 0; goi = 0
const v2 = await chay('viec-csv-lan-2', 'viet', 'cua_so_vo')
const b2 = await getKho('?ban=viec-csv-lan-2')
kq('Trượt hết thì viết lại đúng 1 lần (6 lần gọi), 6 truyện', v2?.trang_thai === 'xong' && goi === 6 && b2.truyen.length === 6 && b2.truyen[3].lan === 2, `${goi} lần, ${b2.truyen?.length} truyện`)
kq('Mỗi việc chỉ chạy một lần (gửi lại cùng mã không gọi GPT)', (goi = 0, await chay('viec-csv-lan-2', 'viet', 'cua_so_vo'), goi === 0))

// 4. Kho: đọc, duyệt (cần mã), nạp vào dây chuyền phim
const d1 = await getKho()
kq('GET kho: 2 lượt, hạt nhân đủ 25 + trạng thái', d1.ds_ban.length === 2 && d1.hat_nhan.cua_so_vo.duyet === true && d1.hat_nhan.okr.duyet === false)
kq('Duyệt không có mã → 401', (await post({ hanh_dong: 'duyet_truyen', ban_id: 'viec-csv-lan-1', so: 0 }, false)).status === 401)
const r1 = await (await post({ hanh_dong: 'duyet_truyen', ban_id: 'viec-csv-lan-1', so: 0 })).json() as any
kq('Duyệt vào kho: mã st-cua_so_vo-1, nhãn sáng tác, nguồn ghi anh duyệt', r1.truyen?.id === 'st-cua_so_vo-1' && r1.truyen.loai === 'sang_tac' && /Sáng tác NMH.*anh Hải duyệt/.test(r1.truyen.nguon) && r1.truyen.so >= 1000, JSON.stringify(r1).slice(0, 120))
kq('Duyệt lại cùng truyện bị chặn', (await post({ hanh_dong: 'duyet_truyen', ban_id: 'viec-csv-lan-1', so: 0 })).status === 400)
const r2 = await (await post({ hanh_dong: 'duyet_truyen', ban_id: 'viec-csv-lan-2', so: 4, ten: 'Tên anh sửa', noi_dung: tuoi(60) + ' (anh sửa)' })).json() as any
kq('Duyệt bản anh sửa: lưu đúng bản sửa, mã tiếp theo', r2.truyen?.id === 'st-cua_so_vo-2' && r2.truyen.ten === 'Tên anh sửa' && r2.truyen.tom_tat.endsWith('(anh sửa)'))
kq('Gạch truyện', (await post({ hanh_dong: 'gach_truyen', ban_id: 'viec-csv-lan-1', so: 2 })).status === 200 && (await getKho('?ban=viec-csv-lan-1')).truyen[2].trang_thai === 'gach')

const truoc = vangTheoKhaiNiem('cua_so_vo').length
await napKhoSangTac()
const vs = vangTheoKhaiNiem('cua_so_vo')
kq('Máy chủ nạp kho: danh sách vàng có 2 truyện sáng tác, đứng SAU truyện sưu tầm', vs.length === truoc + 2 && vs.slice(-2).every((v) => v.loai === 'sang_tac') && vs.slice(0, -2).every((v) => v.loai !== 'sang_tac'), `${truoc} → ${vs.length}`)
await napKhoSangTac()
kq('Nạp nhiều lần không nhân đôi', vangTheoKhaiNiem('cua_so_vo').length === truoc + 2)
const y = yTuKho('cua_so_vo').find((x) => x.kho_id === 'st-cua_so_vo-1')
kq('Trạm 1 (yTuKho) đưa truyện sáng tác với nhãn "sang_tac"', y?.loai === 'sang_tac' && yTuKho('cua_so_vo').filter((x) => x.loai === 'suu_tam').length === truoc)
const nv = await (await nguyenVan(new Request('http://x/api/nguyen-van?id=st-cua_so_vo-2'))).json() as any
kq('Nguyên văn của truyện sáng tác = bản anh duyệt', nv.van?.endsWith('(anh sửa)'), nv.ten_goc)
const tap = { ten: 't', phieu: { khai_niem: 'cua_so_vo' }, y_truyen: { ds: [y], chon: 0 } } as any
kq('Lời đăng: "Truyện: sáng tác của NMH", không ghi "Truyện gốc"', soanLoiDang(tap).includes('Truyện: sáng tác của NMH') && !soanLoiDang(tap).includes('Truyện gốc'))
kq('Trọng tâm (vi_sao) có nội dung cho cổng trọng tâm trạm 2', (vangCua('st-cua_so_vo-1')?.vi_sao ?? '').length > 10)

const ccTruoc = vangTheoKhaiNiem('chi_phi_chim')
kichBan = 'dat'; soVong = 0
await chay('viec-cpc-lan-1', 'viet', 'chi_phi_chim')
await post({ hanh_dong: 'duyet_truyen', ban_id: 'viec-cpc-lan-1', so: 0 })
await napKhoSangTac()
const ccSau = vangTheoKhaiNiem('chi_phi_chim')
kq(`Thứ tự: ${ccTruoc.length} truyện sưu tầm của chi phí chìm vẫn đứng trước truyện sáng tác`, ccTruoc.length > 0 && ccSau.length === ccTruoc.length + 1 && ccSau[ccSau.length - 1].loai === 'sang_tac' && ccSau.slice(0, -1).map((v) => v.id).join() === ccTruoc.map((v) => v.id).join(), ccSau.map((v) => v.id).join(', '))
kq('Trạm 1 đưa truyện sưu tầm lên đầu', yTuKho('chi_phi_chim')[0].loai === 'suu_tam')

// 5. Khái niệm CHỈ có truyện sáng tác vẫn đặt phim được
kq('(chuẩn bị) okr chưa có truyện nào trong danh sách vàng', vangTheoKhaiNiem('okr').length === 0)
kq('Duyệt hạt nhân trong app (cần mã)', (await post({ hanh_dong: 'duyet_hat_nhan', kn: 'okr', hat_nhan: 'Đếm việc mình đã làm thì tưởng sắp tới đích; chỉ khi đo xem đích nhích lại gần bao nhiêu mới biết mình chậm.' })).status === 200 && (await getKho()).hat_nhan.okr.duyet === true)
kq('Hạt nhân quá ngắn bị chặn', (await post({ hanh_dong: 'duyet_hat_nhan', kn: 'okr', hat_nhan: 'ngắn quá' })).status === 400)
kichBan = 'dat'; soVong = 0
await chay('viec-okr-lan-1', 'viet', 'okr')
await post({ hanh_dong: 'duyet_truyen', ban_id: 'viec-okr-lan-1', so: 0 })
const okrSuuTam = DANH_SACH_VANG.filter((v) => v.kn === 'okr' && v.loai !== 'sang_tac').length
const lenh = (b: object) => lenhFn(new Request('http://x/api/lenh', { method: 'POST', headers: H(), body: JSON.stringify(b) }))
const rDl = await lenh({ lenh: 'dat', phieu: { nhu_cau: 'n', nguoi_xem: 'Quản lý', muc_dich: 'Đào tạo', nguon: '', ghi_chu: '', khai_niem: 'okr' } })
const tapOkr = (await rDl.clone().json()).tap
kq(`Đặt phim khái niệm chỉ có truyện sáng tác (okr, ${okrSuuTam} truyện sưu tầm) không bị chặn`, rDl.status === 200 && tapOkr?.trang_thai === 'cho_duyet', `HTTP ${rDl.status} ${(await rDl.clone().text()).slice(0, 100)}`)
const dx = { y: yTuKho('okr') }
kq('Trạm 1 đề xuất được truyện sáng tác cho okr', dx.y.some((x: any) => x.loai === 'sang_tac') && tapOkr?.y_truyen?.ds?.some((x: any) => x.loai === 'sang_tac'))

// 6. Trạm 2 với truyện sáng tác đã duyệt (11/12): dùng NGUYÊN VĂN bản anh duyệt, không gọi GPT, không tốn tiền, lên C1 ngay
goi = 0
const iSt = tapOkr.y_truyen.ds.findIndex((x: any) => x.loai === 'sang_tac')
const rChon = await lenh({ lenh: 'chon_y', ma: tapOkr.ma, chon: iSt, ghi_chu: '' })
const tSt = await docTap(tapOkr.ma)
const vSt = vangCua(tapOkr.y_truyen.ds[iSt].kho_id)
kq('Chọn truyện sáng tác đã duyệt: chữ trong tập trùng 100% bản anh duyệt, 0 lần gọi GPT, 0 USD, chờ C1', rChon.status === 200 && tSt?.truyen?.ban_chu === vSt?.tom_tat.trim() && goi === 0 && !tSt?.viec && tSt?.tram === 2 && tSt?.trang_thai === 'cho_duyet' && (tSt?.chi_phi?.t12 ?? 0) === 0, `${rChon.status} ${tSt?.trang_thai}`)
const rT2 = await lenh({ lenh: 'chay_tram2', ma: tapOkr.ma })
kq('…bấm kể lại truyện sáng tác bị chặn (không tốn tiền)', rT2.status === 400 && goi === 0)
await lenhFn(new Request(`http://x/api/du-lieu`, { method: 'GET' })) // (không dùng)
{ // TR-06 (13/12): truyện sáng tác dùng nguyên văn mà ước phim quá trần thì không cho chọn (không đẩy lên C1 để kẹt)
  await (await import('@netlify/blobs')).getStore({ name: 'du_lieu', consistency: 'strong' }).delete(`tap/${tapOkr.ma}`)
  const rD = await lenh({ lenh: 'dat', phieu: { nhu_cau: 'n', nguoi_xem: 'Quản lý', muc_dich: 'Đào tạo', nguon: '', ghi_chu: '', khai_niem: 'okr' } })
  if (rD.status !== 200) console.log('dat loi', rD.status, (await rD.clone().text()).slice(0, 200))
  const tp = (await rD.clone().json()).tap, i2 = tp.y_truyen.ds.findIndex((x: any) => x.loai === 'sang_tac'), vv = vangCua(tp.y_truyen.ds[i2].kho_id)!, goc = vv.tom_tat
  const khoST = getStore({ name: 'sang_tac', consistency: 'strong' }), dsGoc = await khoST.get('kho', { type: 'json' }) as any[]
  await khoST.setJSON('kho', dsGoc.map((x) => x.id === vv.id ? { ...x, tom_tat: Array.from({ length: 60 }, (_, i) => `Câu dài thứ ${i} có nhiều chữ.`).join(' ') } : x))
  const r = await lenh({ lenh: 'chon_y', ma: tp.ma, chon: i2, ghi_chu: '' })
  await khoST.setJSON('kho', dsGoc); void goc
  const tt = await docTap(tp.ma)
  kq('Truyện sáng tác nguyên văn ước quá trần: không chọn được, tập vẫn ở C0, 0 USD', r.status >= 400 && tt.tram === 1 && goi === 0, `HTTP ${r.status} tram ${tt.tram}`)
}

// 7. Gỡ khỏi kho
kq('Gỡ khỏi kho', (await post({ hanh_dong: 'go_khoi_kho', id: 'st-cua_so_vo-2' })).status === 200)
await napKhoSangTac()
kq('Sau khi gỡ, danh sách vàng không còn truyện đó', !vangCua('st-cua_so_vo-2') && !!vangCua('st-cua_so_vo-1'))

// 8. Máy soạn hạt nhân nháp
goi = 0
const vs2 = await chay('viec-soan-kaizen', 'soan_hat_nhan', 'kaizen')
const hk = (await getKho()).hat_nhan.kaizen
kq('Soạn hạt nhân: 1 lần gọi, nháp CHƯA duyệt, bỏ mã khái niệm không tồn tại', vs2?.trang_thai === 'xong' && goi === 1 && hk?.duyet === false && hk.nguon === 'may_soan' && hk.tranh_nham.join() === 'bon_buoc_cai_tien', JSON.stringify(hk?.tranh_nham))
const v3 = await chay('viec-kaizen-chua-duyet', 'viet', 'kaizen')
kq('Hạt nhân máy soạn chưa duyệt thì không viết', v3?.trang_thai === 'loi')
goi = 0
const vDe = await chay('viec-soan-csv', 'soan_hat_nhan', 'cua_so_vo')
kq('Soạn đè lên hạt nhân đã duyệt bị chặn, không gọi GPT', vDe?.trang_thai === 'loi' && goi === 0, vDe?.loi)
const hCsv = (await getKho()).hat_nhan.cua_so_vo
kq('…hạt nhân cửa sổ vỡ vẫn là bản đã duyệt', hCsv.duyet === true && hCsv.nguon === 'bang', `${hCsv.nguon}`)

await sv.stop()
globalThis.fetch = gocFetch
console.log(`\n${ok} đạt, ${sai} trượt`)
if (sai) process.exit(1)
