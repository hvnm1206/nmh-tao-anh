// MỘT NGƯỜI GHI (11/12/2026, sau audit): mọi thay đổi trạng thái tập phim chỉ xảy ra ở máy chủ, qua các hàm dưới đây.
// Trước đây trình duyệt và máy điều phối cùng ghi một tập, còn "làm lại thao tác" khi xung đột → dòng lịch sử trùng (P-025),
// chi phí đếm hai lần (P-015: 1,93 USD = 2 × 0,96), vẽ lại oan (P-007).
// Nguyên tắc:
//  - suaTap: đọc → áp hàm → ghi có điều kiện (etag), xung đột thì đọc lại và áp lại hàm trên bản mới nhất. Hàm áp tự kiểm điều kiện,
//    nên áp lại không sinh trùng.
//  - Kết quả một việc chỉ được áp khi tap.viec === mã việc đó (áp xong thì xóa tap.viec) → áp lần hai là không làm gì.
//  - Kết quả GitHub chỉ được áp khi tap.gh === bước đó (áp xong thì xóa tap.gh) → như trên.
import { getStore } from '@netlify/blobs'
import type { Tap, Phieu, YTruyen } from '../../src/du_lieu/mau.ts'
import { vangCua, vangTheoKhaiNiem } from '../../src/du_lieu/danh_sach_vang.ts'
import { timKhaiNiem } from '../../src/du_lieu/khai_niem.ts'
import { khoNha } from '../../src/du_lieu/ban_do_kho.ts'
import { TRAN_USD, uocCaPhim, uocTram45, daTieuGpt } from '../../src/du_lieu/gia.ts'
import { uocTuTruyen, giayHien, chiVuongDoDai, GIAY_TOI_DA, GIAY_UOC_TOI_DA } from '../../src/du_lieu/thoi_luong.ts'
import { createHash } from 'node:crypto'
import { chayWorkflow, docTep, dsThuMucPhim, ghiTep } from './gh.mts'
import { themGiong, thuMucDaVe } from './giong_gh.mts'

/* eslint-disable @typescript-eslint/no-explicit-any */
export const khoTap = () => getStore({ name: 'du_lieu', consistency: 'strong' })
export const khoViec = () => getStore({ name: 'viec', consistency: 'strong' })
export const bayGio = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 16) // giờ Việt Nam
const ls = (t: Tap, x: Partial<Tap['lich_su'][number]> & { ghi_chu: string }) => [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong' as const, tu: t.tram, den: t.tram, ...x }]

export async function docTap(ma: string) { return (await khoTap().get(`tap/${ma}`, { type: 'json' })) as Tap | null }

// Áp f lên bản mới nhất, ghi có điều kiện; f trả null = không đổi gì. Trả bản sau cùng.
export async function suaTap(ma: string, f: (t: Tap) => Tap | null): Promise<Tap | null> {
  const s = khoTap()
  for (let lan = 0; lan < 6; lan++) {
    const doc = await s.getWithMetadata(`tap/${ma}`, { type: 'json' })
    const cu = doc?.data as Tap | undefined
    if (!cu || !doc?.etag) return null
    const moi = f(structuredClone(cu))
    if (!moi || JSON.stringify(moi) === JSON.stringify(cu)) return cu
    const ghi = { ...moi, ban: (cu.ban ?? 0) + 1 }
    const kq = await s.setJSON(`tap/${ma}`, ghi, { onlyIfMatch: doc.etag })
    if (kq.modified) {
      // 14/12 (giám sát): truyện bị máy chặn được ghi vào sổ CHUNG mọi tập — xóa tập không xóa chặn; chỉ hết chặn khi trọng tâm truyện được sửa
      const moiChan = (ghi.bi_dung ?? []).filter((x) => !(cu.bi_dung ?? []).some((y) => y.kho_id === x.kho_id && y.vi_sao === x.vi_sao))
      if (moiChan.length) { const so = ((await s.get('truyen_bi_chan', { type: 'json' })) as { kho_id: string; vi_sao: string }[] | null) ?? []; await s.setJSON('truyen_bi_chan', [...so.filter((x) => !moiChan.some((y) => y.kho_id === x.kho_id)), ...moiChan]) }
      return ghi
    }
    await new Promise((ok) => setTimeout(ok, 150 + Math.random() * 400))
  }
  throw new Error(`Tập ${ma} đang được cập nhật dồn dập, thử lại sau vài giây`)
}

export const tapDo = (ds: Tap[]) => ds.filter((t) => !t.mau && t.trang_thai !== 'xong')
export async function dsTap(): Promise<Tap[]> {
  const s = khoTap(); const { blobs } = await s.list({ prefix: 'tap/' })
  return (await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' }) as Promise<Tap | null>))).filter(Boolean) as Tap[]
}

// ---------------- Đặt phim ----------------
export async function datPhim(p: Phieu): Promise<Tap> {
  if (!p?.khai_niem || !timKhaiNiem(p.khai_niem)) throw new Error('Phiếu phải chọn một khái niệm trong danh mục.')
  if (!vangTheoKhaiNiem(p.khai_niem).length) throw new Error('Khái niệm này chưa có truyện trong danh sách vàng — chọn khái niệm khác (Chuẩn 1.1).')
  const ds = await dsTap()
  const dang = tapDo(ds)
  if (dang.length) throw new Error(`Đang có tập chưa xong: ${dang.map((t) => t.ma).join(', ')}. Làm tiếp hoặc xóa tập đó trước (phim nào dứt phim đó).`)
  const s = khoTap()
  for (let lan = 0; lan < 5; lan++) {
    const so = Math.max(0, ...(await dsTap()).filter((t) => /^P-\d+$/.test(t.ma)).map((t) => Number(t.ma.slice(2)))) + 1 + lan
    const ma = `P-${String(so).padStart(3, '0')}`
    const tap: Tap = { ma, ten: p.nhu_cau.length > 48 ? p.nhu_cau.slice(0, 48) + '…' : p.nhu_cau, chu_de: 'chờ trạm 1', tram: 1, trang_thai: 'dang_lam', phieu: p, ban: 1,
      lich_su: [{ luc: bayGio(), hanh_dong: 'tao', ghi_chu: 'Phiếu đặt phim', tu: 0, den: 1 }] }
    const kq = await s.setJSON(`tap/${ma}`, tap, { onlyIfNew: true })
    if (kq.modified) return await chayTram1(ma) ?? tap
  }
  throw new Error('Không cấp được mã tập mới, thử lại')
}

// ---------------- Trạm 1: danh sách vàng (không GPT, làm ngay) ----------------
export function yTuKhoVang(khaiNiemId: string, boQua: string[] = []): YTruyen[] {
  return vangTheoKhaiNiem(khaiNiemId).filter((v) => !boQua.includes(v.id)).map((v) => ({
    loai: v.loai ?? 'suu_tam', kho_id: v.id, ten_tam: v.ten, nguon: v.nguon, vai: v.vai, co_che: v.vi_sao, cot_truyen: v.tom_tat, cu_dao: '', cau_chot: '',
    vi_sao_hay: v.loai === 'sang_tac' ? 'Truyện sáng tác của NMH, anh Hải đã duyệt vào kho: dùng nguyên văn bản đã duyệt, không viết lại.' : v.khop === 'ro' ? 'Khớp rõ với khái niệm (danh sách vàng).' : 'Khớp vừa: lời bình phải giải thích thêm một bước.',
  }))
}
export async function chayTram1(ma: string) {
  const boQua = ((await khoTap().get('bo_truyen', { type: 'json' })) as string[] | null) ?? []
  return suaTap(ma, (t) => {
    if (t.tram !== 1 || t.viec) return null
    const y = yTuKhoVang(t.phieu.khai_niem ?? '', boQua)
    if (!y.length) return { ...t, lich_su: ls(t, { ghi_chu: `Danh sách vàng chưa có truyện cho khái niệm "${timKhaiNiem(t.phieu.khai_niem)?.ten ?? t.phieu.khai_niem}".` }) }
    return { ...t, y_truyen: { ds: y, chi_phi_usd: 0 }, trang_thai: 'cho_duyet', chu_de: timKhaiNiem(t.phieu.khai_niem)?.ten ?? t.chu_de,
      lich_su: ls(t, { tu: 1, den: 1, ghi_chu: `Trạm 1 xong: ${y.length} truyện vàng (${y.map((x) => x.ten_tam).join(' · ')}). Chờ C0.` }) }
  })
}

// ---------------- Việc chạy nền (trạm 2, 3, viết lại lời bình) ----------------
export type LoaiViec = 'tram2' | 'tram3' | 'loi_binh_lai'

// Đầu vào của việc dựng từ chính tập trên máy chủ (trình duyệt không gửi luật hay truyện lên nữa)
function yeuCauViec(t: Tap, loai: LoaiViec) {
  const y = t.y_truyen?.chon != null ? t.y_truyen.ds[t.y_truyen.chon] : undefined
  // 14/12 (giám sát): chỉ lấy lời trả lại SAU lần chọn truyện ở C0 cuối cùng — lời trả lại của truyện cũ không được gửi làm góp ý cho truyện mới
  const c0 = t.lich_su.map((l) => l.cong === 'C0' && l.hanh_dong === 'duyet').lastIndexOf(true)
  const tl = (cong: string[]) => t.lich_su.slice(c0 + 1).reverse().find((l) => l.hanh_dong === 'tra_lai' && cong.includes(l.cong ?? ''))
  if (loai === 'tram2') {
    const c1 = tl(['C1'])
    return { phieu: t.phieu, y_chon: y, ghi_chu_y: t.y_truyen?.ghi_chu || undefined, gop_y: c1 ? `Anh Hải trả lại ở cổng duyệt bản chữ: ${c1.ghi_chu}` : undefined, ban_truoc: c1 && t.truyen ? t.truyen.ban_chu : undefined }
  }
  const truyen = t.truyen ? { ...t.truyen, ...(y?.kho_id ? { kho_id: y.kho_id } : {}) } : undefined
  if (loai === 'tram3') { const c = tl(['C2', 'C3']); return { phieu: t.phieu, truyen, gop_y: c ? `Anh Hải trả lại ở ${c.cong}: ${c.ghi_chu}` : undefined, chi_phi: t.chi_phi } }
  return { phieu: t.phieu, truyen, thu_muc: t.thu_muc }
}

// Gửi việc: ghi mã việc vào tập TRƯỚC (ghi có điều kiện), rồi mới gọi máy nền. Gọi máy lỗi thì gỡ mã việc.
export async function guiViec(ma: string, loai: LoaiViec, goc: string) {
  const id = crypto.randomUUID()
  let body: object | null = null
  const t1 = await suaTap(ma, (t) => {
    if (t.viec || t.gh) return null
    if (loai === 'tram2' && t.tram !== 2) return null
    // 14/12 (P-031): truyện đã ĐẠT chất lượng, chỉ vướng độ dài → kể lại không gọn hơn được, chỉ tốn tiền. Chặn ở máy chủ, không chỉ ẩn nút.
    if (loai === 'tram2' && t.trang_thai !== 'cho_duyet' && chiVuongDoDai(t.truyen as never)) throw new Error('Truyện này đạt mọi luật chất lượng, chỉ quá dài; kể lại không gọn hơn được mà vẫn tốn tiền. Bấm "Chọn truyện khác" (không tốn tiền).')
    if (loai === 'tram3' && t.tram !== 3) return null
    if (loai === 'loi_binh_lai' && !(t.thu_muc && t.phan_canh && t.truyen)) return null
    body = { id, ma, loai, ...yeuCauViec(t, loai) }
    return { ...t, viec: id, trang_thai: 'dang_lam', lich_su: ls(t, { ghi_chu: `Đã gửi việc ${loai === 'tram2' ? 'trạm 2 (kể lại + chấm)' : loai === 'tram3' ? 'trạm 3 (lời bình + phân cảnh)' : 'viết lại lời bình'} cho máy.` }) }
  })
  if (!t1 || t1.viec !== id || !body) throw new Error('Tập không ở đúng trạm hoặc đang có việc chạy')
  const r = await fetch(`${goc}/api/may`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ma-nmh': Netlify.env.get('MA_TRUY_CAP') ?? '' }, body: JSON.stringify(body) }).catch((e) => ({ ok: false, status: 0, e }))
  if (!r.ok && (r as Response).status !== 202) {
    await suaTap(ma, (t) => (t.viec === id ? { ...t, viec: undefined, lich_su: ls(t, { ghi_chu: `Không gửi được việc cho máy (HTTP ${(r as Response).status ?? 0}). Bấm chạy lại.` }) } : null))
    throw new Error('Không gửi được việc cho máy, thử lại')
  }
  return id
}

// Áp kết quả một việc vào tập. Chỉ áp khi tập đang chờ ĐÚNG việc này → áp lại (máy nền, điều phối, trình duyệt cùng gọi) không sinh trùng.
export function apKetQuaViec(t: Tap, v: { id: string; loai: LoaiViec | 'y_truyen'; trang_thai: string; ket_qua?: any; loi?: string; chi_phi_usd?: number }): Tap | null {
  if (t.viec !== v.id) return null
  if (v.trang_thai === 'loi') {
    const cp = v.chi_phi_usd ?? 0, k = v.loai === 'tram2' ? 't12' : 't3'
    return { ...t, viec: undefined, chi_phi: { ...t.chi_phi, [k]: (t.chi_phi?.[k] ?? 0) + cp }, lich_su: ls(t, { ghi_chu: `Lỗi ${v.loai}, chưa lưu gì: ${v.loi ?? ''}. Chi phí đã tốn ${cp.toFixed(3)} USD. Máy không tự chạy lại (tốn tiền); anh bấm chạy lại nếu muốn.` }) }
  }
  if (v.trang_thai !== 'xong') return null
  const kq = v.ket_qua, luc = bayGio()
  if (v.loai === 'tram2') {
    if (t.tram !== 2) return { ...t, viec: undefined }
    const dat = kq.ket_luan === 'dat'
    const uoc = uocTuTruyen(kq.ban_chu ?? '')
    return { ...t, viec: undefined, ten: kq.ten, chu_de: kq.chu_de, truyen: { ...kq, luc, uoc_giay: giayHien(uoc.giay), sat_tran: uoc.sat_tran || undefined }, trang_thai: dat ? 'cho_duyet' : 'dang_lam',
      bi_dung: (kq.dung || kq.truot_lap) && kq.kho_id ? [...(t.bi_dung ?? []).filter((x) => x.kho_id !== kq.kho_id), { kho_id: kq.kho_id, vi_sao: vangCua(kq.kho_id)?.vi_sao ?? '' }] : t.bi_dung,
      chi_phi: { ...t.chi_phi, t12: (t.chi_phi?.t12 ?? 0) + kq.chi_phi_usd },
      lich_su: ls(t, { tu: 2, den: 2, ghi_chu: dat ? `Trạm 2 xong: "${kq.ten}" đạt ${kq.mo_dau_chua_dat ? 'các luật khác (mở đầu chưa đạt TR-08)' : 'đủ luật'} ở lần ${kq.lan} (${kq.so_chu} chữ, ước phim ~${giayHien(uoc.giay)} giây${uoc.sat_tran ? `, SÁT TRẦN: trạm 3 tính lại theo cảnh thật, trạm 4 đo giọng thật trước khi vẽ ảnh` : ''}), chờ C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.`
        : kq.truot_lap ? `Dừng: trượt đúng luật ${kq.truot_lap} hai lần liền — kể lại không chữa được, máy không gọi lần 3. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD. Anh xem lý do từng luật rồi trả lại kèm ghi chú hoặc chọn truyện khác.`
        : kq.dung ? `Dừng: truyện không thể hiện trọng tâm đã duyệt; viết lại không chữa được, anh chọn truyện khác. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.`
        : kq.qua_dai ? `Dừng (TR-06): truyện đạt chất lượng nhưng ước phim ${kq.qua_dai} giây > ${GIAY_UOC_TOI_DA} giây${kq.khong_gon_duoc ? ' và kể gọn không ngắn hơn được' : ` sau ${kq.lan} lần kể gọn`} mà phải giữ đủ tình tiết — máy không cắt truyện, không kể lại nữa. Anh chọn truyện khác. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : `Trượt luật sau ${kq.lan} lần viết, không đưa lên C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` }) }
  }
  if (v.loai === 'tram3') {
    if (t.tram !== 3 || t.gh) return { ...t, viec: undefined }
    return { ...t, viec: undefined, phan_canh: { ...kq, luc }, tram: kq.dat ? 4 : 3, trang_thai: 'dang_lam', thu_muc: undefined, gh: undefined, tai_san: undefined, phim: undefined,
      chi_phi: { ...t.chi_phi, t3: (t.chi_phi?.t3 ?? 0) + kq.chi_phi_usd },
      lich_su: ls(t, { tu: 3, den: kq.dat ? 4 : 3, ghi_chu: kq.dat ? `Trạm 3 xong: ${kq.kich_ban.canh.length} cảnh, ước phim ${kq.uoc_giay} giây, cần vẽ ${kq.spec.anh.length} ảnh, ước cả phim ${kq.uoc_usd.toFixed(2)} USD. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : `Trạm 3 chưa đạt${kq.can_anh ? ' — cần anh quyết' : ` sau ${kq.lan} lần`}: ${kq.kiem.join('; ')}` }) }
  }
  if (v.loai === 'loi_binh_lai') {
    const cp = { ...t.chi_phi, t3: (t.chi_phi?.t3 ?? 0) + kq.chi_phi_usd }
    if (!kq.dat || !t.phan_canh) return { ...t, viec: undefined, chi_phi: cp, lich_su: ls(t, { ghi_chu: kq.ghi_chu ?? 'Lời bình mới chưa đạt, phim giữ nguyên.' }) }
    return { ...t, viec: undefined, chi_phi: cp, phan_canh: { ...t.phan_canh, loi_binh: kq.loi_binh, kich_ban: { ...t.phan_canh.kich_ban, the: kq.the } }, gh: 'dung', tram: 6, trang_thai: 'dang_lam', phim: undefined,
      lich_su: ls(t, { ghi_chu: `Viết lại lời bình: "${kq.the?.tieu_de}" — đã đọc lại và giao dựng lại phim. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` }) }
  }
  return { ...t, viec: undefined }
}

// Đọc việc của tập và áp nếu đã xong/lỗi (dùng cho đồng bộ, điều phối)
export async function dongBoViec(ma: string) {
  const t = await docTap(ma)
  if (!t?.viec) return t
  const v = await khoViec().get(t.viec, { type: 'json' }) as any
  if (!v || (v.trang_thai !== 'xong' && v.trang_thai !== 'loi')) return t
  return suaTap(ma, (x) => apKetQuaViec(x, { ...v, id: t.viec! }))
}

// ---------------- Cổng duyệt ----------------
const congCua = (tram: number) => ({ 1: 'C0', 2: 'C1', 5: 'C2', 6: 'C3' } as Record<number, string>)[tram]

export async function chonY(ma: string, chon: number, ghiChu: string) {
  // 14/12 (giám sát): truyện bị chặn ở BẤT KỲ tập nào (dừng vì trọng tâm / trượt lặp) cũng không chọn lại được khi trọng tâm chưa sửa
  const chanMoi = [...(((await khoTap().get('truyen_bi_chan', { type: 'json' })) as { kho_id: string; vi_sao: string }[] | null) ?? []), ...(await dsTap()).flatMap((x) => x?.bi_dung ?? [])]
  const t = await suaTap(ma, (t) => {
    if (t.tram !== 1 || t.trang_thai !== 'cho_duyet' || !t.y_truyen?.ds[chon]) return null
    const y = t.y_truyen.ds[chon]
    if (vangCua(y.kho_id)?.an) throw new Error(`Truyện "${y.ten_tam}" đang tạm ẩn (${vangCua(y.kho_id)!.an}). Chọn truyện khác.`)
    { // 14/12 (rà soát 2.3; P-032 bị dừng 2 lần cùng một lý do, mất 0,072 USD): truyện đã bị cổng trọng tâm dừng thì không chọn lại khi trọng tâm chưa sửa
      const d = [...(t.bi_dung ?? []), ...chanMoi].find((x) => x.kho_id === y.kho_id)
      if (d && d.vi_sao === (vangCua(y.kho_id)?.vi_sao ?? '')) throw new Error(`Truyện "${y.ten_tam}" đã bị máy dừng (trọng tâm không thể hiện được bằng tình tiết bản gốc, hoặc trượt cùng luật hai lần liền); chọn lại sẽ dừng y như vậy và mất tiền. Chọn truyện khác.`)
    }
    const x: Tap = { ...t, y_truyen: { ...t.y_truyen, chon, ghi_chu: ghiChu }, tram: 2, trang_thai: 'dang_lam', truyen: undefined,
      lich_su: [...t.lich_su, { luc: bayGio(), cong: 'C0', hanh_dong: 'duyet', ghi_chu: `Chọn: "${y.ten_tam}"${ghiChu ? ' — ' + ghiChu : ''}`, tu: 1, den: 2 }] }
    // Truyện sáng tác anh đã duyệt (11/12): dùng NGUYÊN VĂN bản đã duyệt, không cho GPT kể lại, không tốn tiền → lên C1 ngay
    const v = vangCua(y.kho_id)
    if (y.loai === 'sang_tac' && v) {
      const ban = v.tom_tat.trim(), so = ban.split(/\s+/).length, uoc = uocTuTruyen(ban)
      if (uoc.giay > GIAY_UOC_TOI_DA) throw new Error(`Truyện sáng tác "${v.ten}" dùng nguyên văn, ước phim ${giayHien(uoc.giay)} giây > ${GIAY_UOC_TOI_DA} giây (TR-06). Chọn truyện khác.`)
      x.truyen = { ten: v.ten, chu_de: timKhaiNiem(t.phieu.khai_niem)?.ten ?? '', co_che: v.vi_sao, nguon: 'Truyện: sáng tác của NMH (anh Hải đã duyệt)', vai: v.vai, ban_chu: ban, ly_do_hop_chu_de: v.vi_sao,
        cham: [], ket_luan: 'dat', nhan_xet: 'Truyện sáng tác anh đã duyệt ở dây chuyền sáng tác: giữ nguyên văn, không viết lại, không chấm lại.', so_chu: so, lan: 0, chi_phi_usd: 0, luc: bayGio(), mo_hinh: 'nguyen_van', kho_id: v.id, khai_niem: t.phieu.khai_niem, uoc_giay: giayHien(uoc.giay), sat_tran: uoc.sat_tran || undefined } as any
      x.ten = v.ten; x.trang_thai = 'cho_duyet'
      x.lich_su = [...x.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 2, den: 2, ghi_chu: `Trạm 2: truyện sáng tác đã duyệt, dùng nguyên văn (${so} chữ, ước phim ~${giayHien(uoc.giay)} giây${uoc.sat_tran ? ', SÁT TRẦN: trạm 3 tính lại theo cảnh thật, trạm 4 đo giọng thật trước khi vẽ ảnh' : ''}). Chờ C1.` }]
    }
    return x
  })
  return t
}

// 14/12: truyện đã đạt chất lượng, bị chặn chỉ vì độ dài theo cách ước CŨ (cộng dự phòng 3,5 giây) — xét lại bằng cách ước hiện hành,
// dùng nguyên bản chữ đã chấm, KHÔNG gọi GPT, không tốn tiền. Vẫn quá trần thì báo, không đổi gì.
export async function xetLaiDoDai(ma: string) {
  let loi = ''
  const t = await suaTap(ma, (t) => {
    if (t.tram !== 2 || t.viec || !chiVuongDoDai(t.truyen as never)) { loi = 'Tập không ở trạng thái "đạt chất lượng, chỉ vướng độ dài" ở trạm 2.'; return null }
    const uoc = uocTuTruyen(t.truyen!.ban_chu ?? '')
    if (uoc.giay > GIAY_UOC_TOI_DA) { loi = `Vẫn ước ${giayHien(uoc.giay)} giây > ${GIAY_UOC_TOI_DA} giây. Anh chọn truyện khác.`; return null }
    return { ...t, trang_thai: 'cho_duyet', truyen: { ...t.truyen!, ket_luan: 'dat', qua_dai: undefined, uoc_giay: giayHien(uoc.giay), sat_tran: uoc.sat_tran || undefined } as never,
      lich_su: ls(t, { tu: 2, den: 2, ghi_chu: `Xét lại độ dài (không tốn tiền): "${t.truyen!.ten}" ${t.truyen!.so_chu} chữ, ước phim ~${giayHien(uoc.giay)} giây ≤ ${GIAY_UOC_TOI_DA}${uoc.sat_tran ? ', SÁT TRẦN: trạm 3 tính lại theo cảnh thật, trạm 4 đo giọng thật trước khi vẽ ảnh' : ''}. Chờ C1.` }) }
  })
  if (loi) throw new Error(loi)
  return t
}

export async function veC0(ma: string) {
  return suaTap(ma, (t) => (t.tram > 4 || t.gh ? null : { ...t, truyen: undefined, viec: undefined, phan_canh: undefined, tram: 1, trang_thai: 'cho_duyet',
    lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tra_lai', ghi_chu: `Truyện "${t.truyen?.ten ?? ''}" không dùng — quay lại C0 chọn truyện khác.`, tu: t.tram, den: 1 }] }))
}
// Trạm 3 dừng vì phim quá dài: về C1 để anh xem lại truyện (trả lại kèm ghi chú thì máy kể lại)
export async function veC1(ma: string) {
  // 13/12: mang số ước của trạm 3 (đã chia cảnh, có lời bình thật) về truyện, để C1 chặn tiếp nếu vẫn quá trần — không lặp vòng
  return suaTap(ma, (t) => (t.tram !== 3 || t.viec || !t.truyen ? null : { ...t, tram: 2, trang_thai: 'cho_duyet', phan_canh: undefined, truyen: { ...t.truyen, uoc_giay: Math.max(t.truyen.uoc_giay ?? 0, t.phan_canh?.uoc_giay ?? 0) },
    lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tra_lai', ghi_chu: 'Về C1 để anh xem lại truyện (trạm 3 báo phim dài quá 60 giây).', tu: 3, den: 2 }] }))
}

export async function duyet(ma: string, ghiChu: string) {
  return suaTap(ma, (t) => {
    const cong = congCua(t.tram)
    if (!cong || cong === 'C0' || t.trang_thai !== 'cho_duyet') return null
    if (cong === 'C3' && t.phim?.kiem?.length) return null // cổng tự kiểm sau dựng chưa đạt: không cho duyệt phim
    if (cong === 'C1' && (t.truyen?.uoc_giay ?? 0) > GIAY_UOC_TOI_DA) return null // TR-06 (13/12): truyện ước quá trần không được duyệt — kể gọn lại hoặc chọn truyện khác
    const cuoi = t.tram === 6, den = cuoi ? 6 : t.tram === 2 ? 3 : t.tram + 1
    return { ...t, tram: den, trang_thai: cuoi ? 'xong' : 'dang_lam', lich_su: [...t.lich_su, { luc: bayGio(), cong, hanh_dong: 'duyet', ghi_chu: ghiChu || '—', tu: t.tram, den }] }
  })
}

export async function traLai(ma: string, ghiChu: string) {
  if (!ghiChu.trim()) throw new Error('Trả lại phải có ghi chú để máy sửa theo')
  return suaTap(ma, (t) => {
    const cong = congCua(t.tram)
    if (!cong || t.trang_thai !== 'cho_duyet') return null
    const den = cong === 'C0' ? 1 : cong === 'C1' ? 2 : 3
    return { ...t, tram: den, trang_thai: den === 1 ? 'cho_duyet' : 'dang_lam', ...(den === 3 ? { thu_muc: undefined, tai_san: undefined, phim: undefined } : {}),
      lich_su: [...t.lich_su, { luc: bayGio(), cong, hanh_dong: 'tra_lai', ghi_chu: ghiChu, tu: t.tram, den }] }
  })
}

// ---------------- Trạm 4–6 (GitHub) ----------------
export const tenPhim = (url?: string) => url?.match(/\/([\w-]+\.(?:mp4|jpg))$/)?.[1]

// Kết quả GitHub: chỉ áp khi tập đang chờ đúng bước đó
export function apKetQuaGh(t: Tap, buoc: 'tai_san' | 'dung', k: any): Tap | null {
  if (t.gh !== buoc || !k) return null
  if (k.trang_thai === 'loi') return { ...t, gh: undefined, lich_su: ls(t, { ghi_chu: `Lỗi ${buoc === 'tai_san' ? 'trạm 4–5' : 'trạm 6'}: ${k.loi ?? 'xem workflow'} (https://github.com/hvnm1206/nmh-tao-anh/actions/runs/${k.run}). Bấm chạy lại — ảnh/tiếng đã có không tốn tiền lần hai.` }) }
  if (k.trang_thai !== 'xong') return null
  if (buoc === 'tai_san' && k.qua_dai != null) { // PC-03 (11/12): đo thật quá trần → máy không vẽ ảnh, dừng chờ anh (chỉ tốn tiền đọc giọng)
    const msg = `PC-03: đọc giọng xong, máy dựng đo phim thật ${k.qua_dai} giây > ${GIAY_TOI_DA} giây. Máy KHÔNG vẽ ảnh, không tự cắt truyện. Anh chọn: về C1 xem lại truyện, hoặc chọn truyện khác.`
    return { ...t, gh: undefined, thu_muc: undefined, tram: 3, trang_thai: 'dang_lam', chi_phi: { ...t.chi_phi, t45: k.usd ?? 0 },
      phan_canh: t.phan_canh ? { ...t.phan_canh, dat: false, can_anh: true, kiem: [msg] } : t.phan_canh, lich_su: ls(t, { tu: 4, den: 3, ghi_chu: msg }) }
  }
  if (buoc === 'tai_san') {
    const uoc = uocTram45(k.so_anh ?? 0, k.so_giong ?? 0), t45 = k.usd ?? uoc // usd = chi phí thật cả tập do máy tính từ token: GÁN, không cộng dồn
    const tp = (k.tuong_phan ?? []) as { anh: string; nen: string; ti_le: number; dat: boolean }[], kem = tp.filter((x) => !x.dat)
    return { ...t, gh: undefined, tram: 5, trang_thai: 'cho_duyet', tai_san: { so_anh: k.so_anh ?? 0, so_giong: k.so_giong ?? 0, run: k.run, chi_phi_uoc: uoc, tuong_phan: tp } as any, chi_phi: { ...t.chi_phi, t45 },
      lich_su: ls(t, { tu: 4, den: 5, ghi_chu: `Trạm 4–5 xong: vẽ mới ${k.so_anh} ảnh, đọc ${k.so_giong} câu (${k.usd != null ? 'thật ' + k.usd.toFixed(2) : 'ước ' + uoc.toFixed(2)} USD ảnh + giọng). ${kem.length ? `TƯƠNG PHẢN KÉM ở ${kem.length} chỗ (xem C2).` : 'Tương phản đạt.'} Chờ C2.` }) }
  }
  const kiem = (k.kiem ?? []) as string[]
  return { ...t, gh: undefined, tram: 6, trang_thai: 'cho_duyet', phim: { url: k.phim, thoi_luong: k.thoi_luong ?? 0, run: k.run, doc: k.phim_doc, bia: k.phim_bia, kiem, mep: k.mep ?? [] } as any,
    lich_su: ls(t, { tu: 6, den: 6, ghi_chu: `Trạm 6 xong: phim ${Math.round(k.thoi_luong ?? 0)} giây. ${kiem.length ? `CỔNG TỰ KIỂM CHƯA ĐẠT: ${kiem.join('; ')}` : 'Cổng tự kiểm đạt.'} Chờ C3.` }) }
}

// 14/12 (P-031): phim đã có mà được DỰNG LẠI ngoài nút của app (sửa máy dựng rồi dựng lại miễn phí) → app vẫn trỏ lần dựng cũ.
// Áp lần dựng mới nhất nếu nó ĐẠT cổng tự kiểm; giữ nguyên trạng thái duyệt (C3 đã duyệt vẫn là đã duyệt). Lần dựng mới chưa đạt thì giữ bản cũ.
export function apDungLai(t: Tap, k: any): Tap | null {
  if (t.gh || !t.phim || t.tram !== 6 || !k || k.buoc !== 'dung' || k.trang_thai !== 'xong' || !k.run || String(k.run) === String(t.phim.run)) return null
  if ((k.kiem ?? []).length || (k.mep ?? []).length) return null
  return { ...t, phim: { ...t.phim, url: k.phim, thoi_luong: k.thoi_luong ?? t.phim.thoi_luong, run: k.run, doc: k.phim_doc, bia: k.phim_bia, kiem: [], mep: [] } as any,
    lich_su: ls(t, { ghi_chu: `Phim được dựng lại (không tốn tiền, lần chạy ${k.run}, ${Math.round(k.thoi_luong ?? 0)} giây, cổng tự kiểm đạt): app đã trỏ sang bản mới.` }) }
}
const lamNongCdn = async (k: any, goc?: string) => { if (goc) for (const u of [k.phim_bia, k.phim_doc, k.phim]) { const ten = tenPhim(u); if (ten) await fetch(`${goc}/xem-phim/${ten}?v=${k.run}`).then((r) => r.arrayBuffer()).catch(() => {}) } }
export async function dongBoDungLai(ma: string, goc?: string) {
  const t = await docTap(ma)
  if (!t || t.gh || !t.phim || !t.thu_muc || t.tram !== 6) return t
  const raw = await docTep(`phim/${t.thu_muc}/ket_qua_dung.json`), k = raw ? JSON.parse(raw) : null
  const moi = await suaTap(ma, (x) => apDungLai(x, k))
  if (moi && moi.phim?.run === k?.run && String(t.phim.run) !== String(k?.run)) await lamNongCdn(k, goc)
  return moi ?? t
}

// Hỏi GitHub và áp kết quả nếu có. Trả cả kết quả thô để giao diện báo tiến độ.
export async function dongBoGh(ma: string, goc?: string) {
  const t = await docTap(ma)
  if (!t?.gh && t?.phim && t.tram === 6) return { tap: await dongBoDungLai(ma, goc), k: null }
  if (!t?.gh || !t.thu_muc) return { tap: t, k: null }
  const raw = await docTep(`phim/${t.thu_muc}/ket_qua_${t.gh}.json`)
  const k = raw ? JSON.parse(raw) : null
  const buoc = t.gh
  const moi = await suaTap(ma, (x) => apKetQuaGh(x, buoc, k))
  if (buoc === 'tai_san' && k?.qua_dai != null) await danhDauQuaDai(ma, t.thu_muc)
  // Phim mới dựng xong: gọi trước một lần để CDN của app giữ sẵn bản dọc (lần anh bấm Lưu là lấy từ CDN, không qua hàm)
  if (buoc === 'dung' && k?.trang_thai === 'xong' && goc) for (const u of [k.phim_bia, k.phim_doc, k.phim]) { const ten = tenPhim(u); if (ten) await fetch(`${goc}/xem-phim/${ten}?v=${k.run}`).then((r) => r.arrayBuffer()).catch(() => {}) }
  return { tap: moi, k }
}

// Trần 1 USD cho CẢ phim (anh Hải 11/12): máy chủ chặn cứng, không phụ thuộc giao diện
export function kiemTienTruocVe(t: Tap) {
  const pc = t.phan_canh
  if (!pc?.spec) throw new Error('Tập chưa có phân cảnh')
  const soCau = Object.keys(pc.kich_ban.loi).length + 2, uoc = uocCaPhim(t.chi_phi, pc.spec.anh.length, soCau)
  if (uoc > TRAN_USD) throw new Error(`Ước cả phim ${uoc.toFixed(2)} USD (GPT đã tiêu ${daTieuGpt(t.chi_phi).toFixed(2)} + ảnh, giọng ${uocTram45(pc.spec.anh.length, soCau).toFixed(2)}) vượt trần ${TRAN_USD} USD — máy không gửi vẽ. Anh trả lại C1/C3 hoặc chọn truyện khác.`)
  return uoc
}

// Đặt lại tệp kết quả trước khi chạy, để không ai đọc nhầm kết quả của lần chạy trước
async function chayBuoc(thuMuc: string, buoc: 'tai_san' | 'dung') {
  await ghiTep({ [`phim/${thuMuc}/ket_qua_${buoc}.json`]: JSON.stringify({ buoc, trang_thai: 'cho_chay_lai' }) }, `app: ${thuMuc} chạy ${buoc}`)
  await chayWorkflow(thuMuc, buoc)
}

export async function chayTram6(ma: string) {
  const t = await docTap(ma)
  if (!t?.thu_muc || t.gh || t.tram !== 6) throw new Error('Tập chưa ở trạm 6 hoặc đang chạy')
  await chayBuoc(t.thu_muc, 'dung')
  return suaTap(ma, (x) => (x.gh || x.tram !== 6 ? null : { ...x, gh: 'dung', phim: undefined, trang_thai: 'dang_lam', lich_su: ls(x, { tu: 6, den: 6, ghi_chu: 'Đã giao trạm 6 (dựng phim) cho GitHub.' }) }))
}

// Trạm 4–5: gửi vẽ ảnh + đọc tiếng. Chặn vẽ lặp (mỗi bộ ảnh một lần, vẽ lại phải có xác nhận của anh) và chặn trần tiền cả phim.
export async function guiTram45(ma: string, veLai: boolean) {
  const t = await docTap(ma)
  if (!t || t.tram !== 4 || t.gh || t.viec || !t.phan_canh?.spec) throw new Error('Tập chưa ở trạm 4 hoặc đang chạy')
  const pc = t.phan_canh, s = khoTap()
  if (t.thu_muc) { // đã gửi trước đó (lỗi giữa chừng): chạy lại cùng thư mục, ảnh/tiếng đã có không vẽ lại
    await chayBuoc(t.thu_muc, 'tai_san')
    return suaTap(ma, (x) => (x.gh ? null : { ...x, gh: 'tai_san', lich_su: ls(x, { tu: 4, den: 4, ghi_chu: 'Chạy lại trạm 4–5 (ảnh/tiếng đã có giữ nguyên).' }) }))
  }
  const uoc = kiemTienTruocVe(t)
  const spec = pc.spec as { anh: unknown[]; phong_cach: string }
  const bamAnh = createHash('sha256').update(JSON.stringify(spec.anh)).digest('hex').slice(0, 16)
  const daGui = (await s.list({ prefix: `ve/${ma}/` })).blobs.map((b) => b.key.split('/').pop())
  let thuMuc: string | null = null, noiLai = false
  if (daGui.includes(bamAnh)) {
    thuMuc = await thuMucDaVe(ma, bamAnh, s); noiLai = true
    if (!thuMuc) throw new Error('Bộ ảnh này đã gửi vẽ nhưng chưa thấy thư mục trên GitHub — đợi 1–2 phút rồi bấm lại.')
  } else {
    // Thư mục dừng vì phim quá dài (chỉ đọc giọng, chưa vẽ ảnh) không tính là "đã từng vẽ"
    const khoaCu = await Promise.all(daGui.map((b) => s.get(`ve/${ma}/${b}`, { type: 'json' }) as Promise<{ thu_muc?: string; qua_dai?: boolean } | null>))
    const boQua = new Set(khoaCu.filter((x) => x?.qua_dai).map((x) => x!.thu_muc))
    const thuMucCu = (await dsThuMucPhim()).filter((x) => x.startsWith(`${ma}-`) && !boQua.has(x))
    if ((thuMucCu.length || khoaCu.some((x) => !x?.qua_dai)) && !veLai) { const e = new Error(`Tập ${ma} đã từng vẽ ảnh (${thuMucCu.map((x) => 'phim/' + x).join(', ') || daGui.length + ' lần'}). Vẽ lại toàn bộ ${spec.anh.length} ảnh, ước cả phim ${uoc.toFixed(2)} USD — cần anh xác nhận.`); (e as any).ma_loi = 'can_xac_nhan'; throw e }
    // 15/12: bản đồ Ngôi nhà — đọc trạng thái kho TRƯỚC khi khóa bộ ảnh (đọc lỗi thì chưa khóa gì, bấm lại được; giám sát G-20261215-09)
    const dsKho = await dsTap()
    const khoa = await s.setJSON(`ve/${ma}/${bamAnh}`, { luc: new Date().toISOString(), so_anh: spec.anh.length, uoc }, { onlyIfNew: true })
    if (!khoa.modified) throw new Error('Bộ ảnh này vừa được gửi vẽ.')
    thuMuc = `${ma}-${crypto.randomUUID().slice(0, 6)}`
    await s.setJSON(`ve/${ma}/${bamAnh}`, { luc: new Date().toISOString(), so_anh: spec.anh.length, uoc, thu_muc: thuMuc })
    const { kb, giong } = themGiong(pc.kich_ban as any, (pc.nhan_vat ?? []) as any)
    if (kb.the?.ban_do) kb.the.ban_do.kho = khoNha(dsKho, t.phieu?.khai_niem)
    try {
      await ghiTep({ [`phim/${thuMuc}/kich_ban.json`]: JSON.stringify(kb, null, 1), [`phim/${thuMuc}/spec.json`]: JSON.stringify({ ...spec, giong }, null, 1) }, `app: ${thuMuc} gửi trạm 4–5`)
      await chayWorkflow(thuMuc, 'tai_san')
    } catch (e) { await s.delete(`ve/${ma}/${bamAnh}`); throw e } // gửi không thành thì mở khóa để bấm lại được
  }
  return suaTap(ma, (x) => (x.gh || x.tram !== 4 ? null : { ...x, thu_muc: thuMuc!, gh: 'tai_san',
    lich_su: ls(x, { tu: 4, den: 4, ghi_chu: noiLai ? `Nối lại trạm 4–5 với thư mục đã vẽ (phim/${thuMuc}), không vẽ lại.` : `Đã giao trạm 4–5 cho GitHub (phim/${thuMuc}): vẽ ${spec.anh.length} ảnh, ước cả phim ${uoc.toFixed(2)} USD.` }) }))
}

// Khóa vẽ của thư mục dừng vì quá dài: đánh dấu để lần gửi sau (sau khi anh sửa truyện) không bị hỏi "vẽ lại toàn bộ"
export async function danhDauQuaDai(ma: string, thuMuc: string) {
  const s = khoTap()
  for (const b of (await s.list({ prefix: `ve/${ma}/` })).blobs) {
    const v = (await s.get(b.key, { type: 'json' })) as { thu_muc?: string } | null
    if (v?.thu_muc === thuMuc) await s.setJSON(b.key, { ...v, qua_dai: true })
  }
}
