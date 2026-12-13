// DÂY CHUYỀN SÁNG TÁC (NMH Fable Writer) — anh Hải 10/12/2026 11:36: "Tạo dây chuyền đi … nối với dây chuyền làm phim đang chạy".
// Cách viết đã kiểm bằng thí nghiệm 2 (thu_sang_tac/thi_nghiem_2.py): giọng ngụ ngôn v2 — "Người đọc phải hiểu ngay trong phạm vi chuyện.
// Còn suy ngẫm sâu xa đến đâu phụ thuộc mỗi người." Giám khảo đã qua bài kiểm trên ngụ ngôn thật (6/6 truyện thật, 0/6 truyện văn vẻ).
// Luồng: hạt nhân ĐÃ DUYỆT → người viết (chỉ thấy hạt nhân) viết 3 truyện → giám khảo mù → giám khảo đối chiếu → trượt hết thì viết lại 1 lần
// → anh Hải đọc, duyệt từng truyện vào kho → dây chuyền phim lấy như truyện sưu tầm (nhãn "Sáng tác").
// Dữ liệu ở Blobs "sang_tac": 'kho' (truyện đã duyệt), 'hat_nhan' (hạt nhân anh duyệt/máy soạn), 'ban/<mã>' (một lượt viết), 'ds_ban' (chỉ mục).
import { getStore } from '@netlify/blobs'
import { DANH_SACH_VANG, themSangTac, type TruyenVang } from '../../src/du_lieu/danh_sach_vang.ts'
import { HAT_NHAN } from '../../src/du_lieu/hat_nhan.ts'
import { KHAI_NIEM, timKhaiNiem } from '../../src/du_lieu/khai_niem.ts'
import { NV_MAP, goiGpt, type Usage } from './ai.mts'
import SO from '../../src/du_lieu/so_lieu.json' with { type: 'json' }
import { tienGpt } from '../../src/du_lieu/gia.ts'

export const kho = () => getStore({ name: 'sang_tac', consistency: 'strong' })
// Giá và ngưỡng: một nguồn ở so_lieu.json (11/12)
export const tien = (u: Usage) => tienGpt(u)
export const NGAN_SACH_LUOT = SO.sang_tac.usd_moi_luot // trần mỗi lần bấm "Sáng tác" (thí nghiệm 2 đo ~0,03–0,04 USD/vòng)
const CHU_TOI_DA = SO.sang_tac.chu_toi_da_ma
const MO_HINH = () => Netlify.env.get('SANG_TAC_MO_HINH') || 'gpt-6.2-sol'

export type HatNhanHienHanh = { kn: string; hat_nhan: string; tranh_nham: string[]; duyet: boolean; nguon: 'bang' | 'anh_sua' | 'may_soan' | 'dong_co_b'; luc?: string }
export type BanTruyen = {
  ten: string; loai_vat: string; noi_dung: string; lan: number; so_chu: number; diem: number; dat: boolean; ly_do_truot: string[]
  cham: Record<string, unknown>; khop: Record<string, unknown>; trang_thai: 'cho' | 'duyet' | 'gach'; kho_id?: string
}
export type Ban = { id: string; kn: string; hat_nhan: string; tao_luc: string; chi_phi_usd: number; giay: number; mo_hinh: string; ghi_chu: string[]; truyen: BanTruyen[] }
export type MucBan = { id: string; kn: string; tao_luc: string; so_dat: number; so_truyen: number; chi_phi_usd: number }

// ---------- Kho truyện sáng tác đã duyệt → danh sách vàng của dây chuyền phim ----------
export async function docKho(): Promise<TruyenVang[]> {
  return ((await kho().get('kho', { type: 'json' })) as TruyenVang[] | null) ?? []
}
// Gọi ở đầu mọi hàm máy chủ có tra danh sách vàng / nguyên văn (máy, dữ liệu, nguyên văn).
export async function napKhoSangTac() {
  try {
    const ds = await docKho()
    themSangTac(ds)
    for (const v of ds) NV_MAP[v.id] = { ten_goc: `${v.ten} (sáng tác NMH)`, van: v.tom_tat } as (typeof NV_MAP)[string]
  } catch { /* Blobs lỗi thì dây chuyền phim vẫn chạy với truyện sưu tầm */ }
}

// ---------- Hạt nhân ----------
export async function bangHatNhan(): Promise<Record<string, HatNhanHienHanh>> {
  const tren = ((await kho().get('hat_nhan', { type: 'json' })) as Record<string, HatNhanHienHanh> | null) ?? {}
  const ra: Record<string, HatNhanHienHanh> = {}
  for (const d of HAT_NHAN) ra[d.kn] = { kn: d.kn, hat_nhan: d.hat_nhan, tranh_nham: d.tranh_nham, duyet: d.duyet, nguon: 'bang' }
  for (const [kn, h] of Object.entries(tren)) if (timKhaiNiem(kn)) ra[kn] = h
  return ra
}
const moTaTranh = (ds: string[]) => ds.map((t) => { const k = timKhaiNiem(t); return k ? `${k.ten}: ${k.mo_ta}` : t })

// ---------- Luật (giọng ngụ ngôn v2) ----------
const MAU = `«Chuột đào hang»: Chuột đào hang dưới gốc đa được nửa ngày thì vướng rễ to. Sóc trên cành bảo: "Sang gò bên kia mà đào, đất mềm." Chuột lắc đầu: "Tao đào sâu thế này rồi, bỏ sao được." Nó gặm rễ đến mòn cả răng. Chiều xuống, mưa to, nước tràn đầy cái hố đào dở. Chuột ướt sũng, chạy sang gò, đào lại từ đầu.

«Gà mẹ và hai con»: Gà mẹ có hai con, đứa nào mổ thóc cũng vụng. Gà mẹ mắng con lớn: "Đồ vụng, chẳng nên trò gì." Gà mẹ bảo con bé: "Rồi con sẽ mổ giỏi." Con lớn thôi tập, chỉ chờ mẹ bới cho ăn. Con bé hụt lại mổ, ngày nào cũng mổ. Mùa rét, gà mẹ ốm nằm ổ. Con bé tự kiếm no bụng, còn con lớn đứng kêu đói bên mẹ.`

const VIET = `Bạn kể ngụ ngôn kiểu dân gian, mộc mạc như truyện kể cho trẻ con và người lớn cùng nghe.
CHUẨN CAO NHẤT (anh Hải): người đọc phải HIỂU NGAY chuyện gì xảy ra và vì sao, chỉ sau một lần đọc, trong phạm vi câu chuyện. Còn suy ngẫm sâu xa đến đâu là việc của mỗi người đọc, không phải việc của truyện.
Hai truyện mẫu đúng giọng (CHỈ để học giọng; KHÔNG dùng lại loài vật, tình huống của mẫu):
${MAU}
Luật:
- ${SO.sang_tac.chu_viet[0]}–${SO.sang_tac.chu_viet[1]} chữ tiếng Việt, câu ngắn, lời nói thường ngày.
- Thường là hai nhân vật đối lập. Dùng loài vật mà người Việt ai cũng biết và có sẵn tính cách trong dân gian; không dùng loài lạ phải giải thích.
- Loài vật được nói năng và làm những việc đời thường của làng quê theo lối ngụ ngôn dân gian. KHÔNG mặc quần áo; KHÔNG đồ công sở, phố xá, máy móc hiện đại, tiền bạc, giấy tờ.
- Một tình huống, một lựa chọn, một kết cục rõ ràng. Không tả cảnh, không chi tiết sinh học, không ẩn ý phải giải mã.
- Được có câu nói của nhân vật, kể cả câu chốt ở cuối. Người kể KHÔNG giảng đạo lý; không "từ đó...", "bài học là...".
- Không thuật ngữ quản trị, kinh doanh. Không chép truyện ngụ ngôn đã có.
Bạn nhận một HẠT NHÂN và danh sách truyện đã viết. Viết 3 truyện mang hạt nhân đó, khác hẳn nhau và khác các truyện đã viết (khác loài, khác tình huống).`

const NEO = `Ví dụ chuẩn để bạn chỉnh thước (đã được người duyệt chấm):
- ĐÚNG CHẤT (hieu_ngay=true): ${MAU.split('\n\n').join('\n- ĐÚNG CHẤT (hieu_ngay=true): ')}
- CHƯA ĐẠT (hieu_ngay=false, văn vẻ, phải giải mã): «Mái cát»: Qua ba mùa khô, con chồn đất đầu đàn dẫn cả bầy khoét chân gò cát. … Sáng ra, mấy con mẹ lại sang nền sỏi. Lần này, miệng chúng không ngậm gì.

`
const CHAM = `Bạn là người đọc bình thường, rồi mới là biên tập viên ngụ ngôn. Bạn KHÔNG biết người viết định nói gì; đừng diễn giải hộ để bào chữa cho truyện.
Ngụ ngôn đúng chất: mộc mạc, chân chất; ai đọc một lần cũng hiểu ngay chuyện gì xảy ra và vì sao, trong phạm vi câu chuyện; suy ngẫm sâu xa là việc của người đọc.
Với từng truyện:
- ke_lai: kể lại chuyện trong MỘT câu (ai làm gì, kết cục ra sao, vì sao).
- bai_hoc: bài học tự nhiên rút ra (một câu).
- hieu_ngay: true chỉ khi một người đọc bình thường đọc MỘT lần là hiểu rõ chuyện và kết cục, không phải đọc lại, không phải đoán ẩn ý, không cần biết tập tính loài lạ. Kết lửng, kết bằng hình ảnh phải giải mã, chi tiết rối, loài lạ → false.
- moc_mac (0–25): chân chất, giản dị, lời thường, không văn vẻ.
- ket_ro (0–20): một tình huống, một lựa chọn, kết cục rõ ràng và có nhân quả.
- suy_ngam (0–15): truyện đơn giản mà gợi được suy ngẫm rộng hơn chính câu chuyện.
- hinh_anh (0–10): kể được bằng hành động, hình ảnh.
Cờ loại (true là trượt): bai_giang (người kể hay nhân vật giảng đạo lý, truyện chỉ để minh họa bài học), phi_logic, ep_buoc, sao_chep (ghi tên truyện giống vào giong_truyen), thuat_ngu, lac_boi_canh (con vật mặc quần áo, hoặc có đồ công sở, phố xá, máy móc hiện đại, tiền bạc, giấy tờ).
- nhan_xet: một câu, chỗ mạnh và yếu cụ thể nhất.
Trả đúng thứ tự truyện.`

const KHOP = `Cho một HẠT NHÂN, danh sách Ý DỄ NHẦM, và từng TRUYỆN kèm phần đọc hiểu của một người đọc KHÔNG biết hạt nhân.
Đọc chính truyện (không chỉ phần đọc hiểu). Với từng truyện:
- khop: true chỉ khi diễn biến truyện thể hiện đúng CƠ CHẾ của hạt nhân (cùng nguyên nhân dẫn tới cùng hệ quả), không chỉ cùng chủ đề chung chung, và không được mô tả đúng hơn bởi một ý dễ nhầm.
- nghieng_ve: ý dễ nhầm mà truyện gần hơn, nếu có; không thì "".
- dung_ban_chat (0–30). - ly_do: một câu.
Không tự diễn giải hộ truyện cho khớp. Trả đúng thứ tự truyện.`

const SOAN = `Bạn soạn HẠT NHÂN cho một khái niệm quản trị, để người viết ngụ ngôn (không được biết tên khái niệm) viết truyện.
Hạt nhân là cơ chế nhân quả cốt lõi của khái niệm, viết bằng MỘT câu đời thường, không thuật ngữ, dùng "kẻ, con, bầy" để kể được bằng loài vật, thường có hai vế đối lập (làm sai thì ra sao / làm đúng thì ra sao).
Chỉ dựa vào mô tả khái niệm được cho; không bịa thêm định nghĩa. Chọn 1–3 khái niệm DỄ NHẦM nhất từ danh mục (ghi đúng mã id).
Ví dụ hạt nhân đã được duyệt:
${HAT_NHAN.filter((d) => d.duyet).map((d) => `- ${timKhaiNiem(d.kn)?.ten}: ${d.hat_nhan}`).join('\n')}`

const s = (o: Record<string, object>) => ({ type: 'object', additionalProperties: false, required: Object.keys(o), properties: o })
const STR = { type: 'string' }, BOOL = { type: 'boolean' }, INT = { type: 'integer' }
const SC_VIET = s({ truyen: { type: 'array', items: s({ ten: STR, loai_vat: STR, noi_dung: STR }) } })
const CO = ['bai_giang', 'phi_logic', 'ep_buoc', 'sao_chep', 'thuat_ngu', 'lac_boi_canh'] as const
const SC_CHAM = s({ cham: { type: 'array', items: s({ ke_lai: STR, bai_hoc: STR, hieu_ngay: BOOL, moc_mac: INT, ket_ro: INT, suy_ngam: INT, hinh_anh: INT, ...Object.fromEntries(CO.map((c) => [c, BOOL])), giong_truyen: STR, nhan_xet: STR }) } })
const SC_KHOP = s({ khop: { type: 'array', items: s({ khop: BOOL, nghieng_ve: STR, dung_ban_chat: INT, ly_do: STR }) } })
const SC_SOAN = s({ hat_nhan: STR, tranh_nham: { type: 'array', items: STR } })

const so = (x: Record<string, unknown>, k: string, tran: number) => Math.max(0, Math.min(tran, Math.round(Number(x[k]) || 0)))
const chu = (t: { noi_dung: string }) => t.noi_dung.trim().split(/\s+/).filter(Boolean).length
export const diem = (c: Record<string, unknown>, k: Record<string, unknown>) => so(k, 'dung_ban_chat', 30) + so(c, 'moc_mac', 25) + so(c, 'ket_ro', 20) + so(c, 'suy_ngam', 15) + so(c, 'hinh_anh', 10)
export function lyDoTruot(t: { noi_dung: string }, c: Record<string, unknown>, k: Record<string, unknown>) {
  const ly: string[] = CO.filter((x) => c[x] === true).map((x) => ({ bai_giang: 'bài giảng', phi_logic: 'phi logic', ep_buoc: 'ép buộc', sao_chep: 'giống truyện có sẵn', thuat_ngu: 'thuật ngữ', lac_boi_canh: 'lạc bối cảnh' })[x])
  if (c.hieu_ngay !== true) ly.push('không hiểu ngay')
  if (chu(t) > CHU_TOI_DA) ly.push(`dài ${chu(t)} chữ`)
  if (k.khop !== true) ly.push('không khớp hạt nhân')
  if (diem(c, k) < SO.sang_tac.diem_dat) ly.push(`${diem(c, k)}/100 điểm`)
  return ly
}

// Một vòng: viết 3 truyện → chấm mù → đối chiếu. Trả truyện đã chấm và tiền tiêu.
export async function motVong(hn: HatNhanHienHanh, daViet: string[], gopY: string) {
  let usd = 0
  const dem = (u: Usage) => { usd += tien(u) }
  const v = await goiGpt(MO_HINH(), VIET, `HẠT NHÂN: ${hn.hat_nhan}\n\nTRUYỆN ĐÃ VIẾT (không lặp loài, tình huống):\n${daViet.map((x) => `- ${x}`).join('\n') || '(chưa có)'}${gopY}`, 'viet', SC_VIET)
  dem(v.usage)
  const ds = (v.ket.truyen as { ten: string; loai_vat: string; noi_dung: string }[]).filter((t) => t.noi_dung?.trim()).slice(0, 3)
  if (!ds.length) throw new Error('Người viết không trả truyện nào')
  const c = await goiGpt(MO_HINH(), NEO + CHAM, ds.map((t, i) => `TRUYỆN ${i + 1}: ${t.ten}\n${t.noi_dung}`).join('\n\n'), 'cham', SC_CHAM)
  dem(c.usage)
  const cs = c.ket.cham as Record<string, unknown>[]
  if (cs.length !== ds.length) throw new Error(`Giám khảo trả ${cs.length} phiếu cho ${ds.length} truyện`)
  const k = await goiGpt(MO_HINH(), KHOP, `HẠT NHÂN: ${hn.hat_nhan}\n\nÝ DỄ NHẦM:\n${moTaTranh(hn.tranh_nham).map((x) => `- ${x}`).join('\n')}\n\n`
    + ds.map((t, i) => `TRUYỆN ${i + 1}: ${t.ten}\n${t.noi_dung}\nĐọc hiểu: ${cs[i].ke_lai} | bài học: ${cs[i].bai_hoc}`).join('\n\n'), 'khop', SC_KHOP)
  dem(k.usage)
  const ks = k.ket.khop as Record<string, unknown>[]
  if (ks.length !== ds.length) throw new Error(`Đối chiếu trả ${ks.length} phiếu cho ${ds.length} truyện`)
  return { usd, mo_hinh: v.mo_hinh, truyen: ds.map((t, i) => { const ly = lyDoTruot(t, cs[i], ks[i]); return { ...t, so_chu: chu(t), diem: diem(cs[i], ks[i]), dat: !ly.length, ly_do_truot: ly, cham: cs[i], khop: ks[i] } }) }
}

export async function soanHatNhan(kn: string) {
  const k = timKhaiNiem(kn)
  if (!k) throw new Error('Không có khái niệm này')
  const danhMuc = KHAI_NIEM.filter((x) => x.id !== kn).map((x) => `${x.id}: ${x.ten}`).join('; ')
  const r = await goiGpt(MO_HINH(), SOAN, `KHÁI NIỆM: ${k.ten} (${k.goc})\nMÔ TẢ: ${k.mo_ta}${k.luu_y ? `\nLƯU Ý: ${k.luu_y}` : ''}\n\nDANH MỤC ĐỂ CHỌN Ý DỄ NHẦM (id: tên): ${danhMuc}`, 'soan', SC_SOAN)
  const tranh = (r.ket.tranh_nham as string[]).filter((x) => timKhaiNiem(x) && x !== kn).slice(0, 3)
  return { hat_nhan: String(r.ket.hat_nhan).trim(), tranh_nham: tranh, usd: tien(r.usage) }
}

export const ghiBan = async (b: Ban) => {
  await kho().setJSON(`ban/${b.id}`, b)
  const ds = ((await kho().get('ds_ban', { type: 'json' })) as MucBan[] | null) ?? []
  const muc = { id: b.id, kn: b.kn, tao_luc: b.tao_luc, so_dat: b.truyen.filter((t) => t.dat).length, so_truyen: b.truyen.length, chi_phi_usd: b.chi_phi_usd }
  await kho().setJSON('ds_ban', [muc, ...ds.filter((x) => x.id !== b.id)].slice(0, 300))
}
export const docBan = async (id: string) => (await kho().get(`ban/${id}`, { type: 'json' })) as Ban | null
export const daVietCua = async (kn: string) => {
  const ds = (((await kho().get('ds_ban', { type: 'json' })) as MucBan[] | null) ?? []).filter((x) => x.kn === kn).slice(0, 8)
  const bans = await Promise.all(ds.map((x) => docBan(x.id)))
  return [...new Set(bans.flatMap((b) => b?.truyen.map((t) => `${t.ten} (${t.loai_vat})`) ?? []))].slice(0, 30)
}
export const truyenVangSangTac = () => DANH_SACH_VANG.filter((v) => v.loai === 'sang_tac')
