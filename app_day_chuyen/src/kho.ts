// Trạng thái dây chuyền: nguồn chính trên máy chủ (/api/du-lieu, Netlify Blobs); trình duyệt giữ bản sao để mở nhanh.
import { useEffect, useState } from 'react'
import { viecConHieuLuc } from './du_lieu/viec'
import { vangCua } from './du_lieu/danh_sach_vang'
import { LUAT, PHIEN_LUAT, TAP_MAU, TRAM, type KetCham, type Luat, type Phieu, type Tap, type TruyenMay } from './du_lieu/mau'

const KHOA = 'nmh-day-chuyen-v2' // v2: luật TR-04/05/07 sửa theo anh Hải 03/12
type TrangThaiApp = { tap: Tap[]; luat: Luat[] }

// Tập từng bị bấm "Thử: trạm xong" (nút giả lập cũ) ở trạm 4–6 mà chưa có ảnh thật: đưa về trạm 4 để chạy thật.
function chuanHoa(t: Tap): Tap {
  if (t.mau === 'ho' || t.tram < 4 || t.thu_muc) return t
  return { ...t, tram: t.phan_canh ? 4 : 3, trang_thai: 'dang_lam' }
}
function doc(): TrangThaiApp {
  try {
    const s = localStorage.getItem(KHOA)
    if (s) { const d = JSON.parse(s) as TrangThaiApp; return { ...d, tap: d.tap.map(chuanHoa) } }
  } catch { /* bỏ qua, dùng mẫu */ }
  return { tap: structuredClone(TAP_MAU), luat: structuredClone(LUAT) }
}

let trangThai: TrangThaiApp = doc()
// Nhiều tab cùng mở app: mỗi lần sửa phải đọc lại bản mới nhất trong trình duyệt, nếu không tab cũ ghi đè làm mất phiếu tab khác vừa tạo.
let luuDuoc = true
const lamMoi = () => { if (luuDuoc) trangThai = doc() }
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KHOA) { lamMoi(); nghe.forEach((f) => f()) } })
const nghe = new Set<() => void>()
export const dongBo = { loi: '', daTai: false }
let dangGui = 0
// Thao tác đã áp trong trình duyệt nhưng máy chủ chưa nhận: giữ lại để làm lại trên bản mới nhất nếu bị từ chối vì ghi chéo.
const choLuu = new Map<string, ((t: Tap) => Tap)[]>()
const lamLai = new Map<string, number>()
let hang: Promise<void> = Promise.resolve() // gửi lần lượt, tránh hai lần ghi cùng tập chạy chéo nhau
function guiMayChu(body: { tap?: Tap[]; luat?: Luat[]; luat_phien?: string }) {
  dangGui++
  hang = hang.then(() => guiMayChuThat(body)).finally(() => { dangGui-- })
  return hang
}
async function guiMayChuThat(body: { tap?: Tap[]; luat?: Luat[]; luat_phien?: string }) {
  // Lấy bản mới nhất của từng tập ngay lúc gửi (kèm số phiên bản vừa được máy chủ cấp)
  const tap = body.tap?.map((t) => trangThai.tap.find((x) => x.ma === t.ma) ?? t)
  const daGom = Object.fromEntries((tap ?? []).map((t) => [t.ma, choLuu.get(t.ma)?.length ?? 0])) // số thao tác đã nằm trong lần gửi này
  for (let thu = 0; thu < 3; thu++) {
    try {
      const r = await fetch('/api/du-lieu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, tap }) })
      if (r.ok) {
        const kq = await r.json().catch(() => ({})) as { ban?: Record<string, number>; xung_dot?: string[] }
        if (kq.ban && Object.keys(kq.ban).length) datBan(kq.ban)
        for (const ma of Object.keys(kq.ban ?? {})) { const ds = choLuu.get(ma); if (ds) { ds.splice(0, daGom[ma] ?? 0); if (!ds.length) { choLuu.delete(ma); lamLai.delete(ma) } } }
        if (kq.xung_dot?.length) {
          // 09/12 (P-020): trước đây thao tác bị từ chối thì mất luôn, thao tác sau lại chồng lên bản cũ của máy chủ.
          // Nay: tải bản mới nhất rồi làm lại đúng các thao tác chưa lưu, theo thứ tự, trên bản đó (mỗi thao tác tự kiểm điều kiện).
          const lam = kq.xung_dot.map((ma) => [ma, choLuu.get(ma) ?? []] as const)
          kq.xung_dot.forEach((ma) => choLuu.delete(ma))
          await taiMayChu()
          for (const [ma, ds] of lam) {
            const lan = (lamLai.get(ma) ?? 0) + 1
            if (!ds.length) continue
            if (lan > 3) { lamLai.delete(ma); dongBo.loi = `Tập ${ma} bị cập nhật chéo nhiều lần — đã tải bản mới nhất, thao tác vừa rồi chưa lưu, anh làm lại.`; nghe.forEach((f) => f()); continue }
            lamLai.set(ma, lan)
            sua(ma, (t) => ds.reduce((x, f) => f(x), t))
          }
          return
        }
        if (dongBo.loi) { dongBo.loi = ''; nghe.forEach((f) => f()) }
        return
      }
    } catch { /* thử lại */ }
    await new Promise((ok) => setTimeout(ok, 2000 * (thu + 1)))
  }
  dongBo.loi = 'Chưa lưu được lên máy chủ — kiểm mạng rồi tải lại trang'; nghe.forEach((f) => f())
}
// Ghi số phiên bản máy chủ vừa cấp vào bản trong trình duyệt (không gửi lại)
function datBan(ban: Record<string, number>) {
  lamMoi()
  trangThai = { ...trangThai, tap: trangThai.tap.map((t) => (ban[t.ma] ? { ...t, ban: ban[t.ma] } : t)) }
  try { localStorage.setItem(KHOA, JSON.stringify(trangThai)) } catch { /* bỏ qua */ }
}
function ghi(moi: TrangThaiApp) {
  const cu = trangThai
  trangThai = moi
  try { localStorage.setItem(KHOA, JSON.stringify(moi)); luuDuoc = true } catch { luuDuoc = false /* trình duyệt đầy/chặn lưu: dùng bản trong bộ nhớ, không đọc lại bản cũ */ }
  nghe.forEach((f) => f())
  const doi = moi.tap.filter((t) => JSON.stringify(t) !== JSON.stringify(cu.tap.find((x) => x.ma === t.ma)))
  const luatDoi = JSON.stringify(moi.luat) !== JSON.stringify(cu.luat)
  if (doi.length || luatDoi) void guiMayChu({ tap: doi, ...(luatDoi ? { luat: moi.luat } : {}) })
}

// Mở app: lấy dữ liệu trên máy chủ. Máy chủ còn trống (lần đầu) thì đẩy dữ liệu đang có trong trình duyệt lên.
export async function taiMayChu() {
  try {
    const r = await fetch('/api/du-lieu', { cache: 'no-store' })
    const d = (await r.json()) as { tap: Tap[]; luat: Luat[] | null; luat_phien?: string | null }
    if (!r.ok) throw new Error()
    // Tập chỉ có trong trình duyệt này (chưa lên máy chủ) thì đẩy lên; trùng mã thì bản trên máy chủ thắng.
    // Tập ở trình duyệt này trùng mã với tập KHÁC trên máy chủ (hai máy cùng đặt P-001): đổi sang mã mới, không bỏ mất.
    let soLon = Math.max(0, ...[...d.tap, ...trangThai.tap].filter((t) => /^P-\d+$/.test(t.ma)).map((t) => Number(t.ma.slice(2))))
    const local = trangThai.tap.map((t) => {
      const tren = d.tap.find((x) => x.ma === t.ma)
      if (tren && /^P-/.test(t.ma) && tren.phieu.nhu_cau !== t.phieu.nhu_cau) return { ...t, ma: `P-${String(++soLon).padStart(3, '0')}` }
      return t
    })
    const chiCoODay = local.filter((t) => !d.tap.some((x) => x.ma === t.ma))
    if (chiCoODay.length || !d.luat) await guiMayChu({ tap: chiCoODay, ...(d.luat ? {} : { luat: trangThai.luat }) })
    d.tap = [...d.tap, ...chiCoODay]
    {
      const thuTu = (t: Tap) => (TAP_MAU.findIndex((m) => m.ma === t.ma) + 1 || 99) * 1000 + (Number(t.ma.replace(/\D/g, '')) || 0)
      // Bộ luật trong mã đổi phiên bản (vd Chuẩn 1.1) → thay hẳn bản đang lưu trên máy chủ bằng bản trong mã
      const doiPhien = d.luat_phien !== PHIEN_LUAT
      const luatMay = doiPhien ? LUAT : d.luat ?? trangThai.luat
      // Bộ luật DNA (03/12 22:30): luật Truyện cũ trên máy chủ thay bằng bản DNA; luật khác giữ phần anh đã sửa
      // Nhóm luật (TR, LB…) mà bản mặc định có mã mới chưa có trên máy chủ → thay cả nhóm bằng bản mặc định; nhóm khác giữ phần anh đã sửa
      const nhom = (ma: string) => ma.split('-')[0]
      const cu = new Set(LUAT.filter((l) => !luatMay.some((x) => x.ma === l.ma)).map((l) => nhom(l.ma)).filter((n) => luatMay.some((x) => nhom(x.ma) === n)))
      if (!luatMay.some((x) => x.ma === 'LB-01')) cu.add('TR')
      const nen = luatMay.filter((x) => !cu.has(nhom(x.ma)))
      const thieu = LUAT.filter((l) => !nen.some((x) => x.ma === l.ma))
      trangThai = { tap: d.tap.map(chuanHoa).sort((a, b) => thuTu(a) - thuTu(b)), luat: [...nen, ...thieu] }
      if (thieu.length || doiPhien) void guiMayChu({ luat: trangThai.luat, luat_phien: PHIEN_LUAT })
      try { localStorage.setItem(KHOA, JSON.stringify(trangThai)) } catch { /* bỏ qua */ }
    }
    dongBo.daTai = true
  } catch { dongBo.loi = 'Không tải được dữ liệu từ máy chủ — đang xem bản lưu trong trình duyệt' }
  nghe.forEach((f) => f())
}

export function useKho() {
  const [, set] = useState(0)
  useEffect(() => {
    const f = () => set((x) => x + 1)
    nghe.add(f)
    return () => { nghe.delete(f) }
  }, [])
  return trangThai
}

const bayGio = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) } // giờ máy người dùng
export const congCuaTram = (so: number) => TRAM[so - 1]?.cong

// Anh Hải 04/12: phim nào dứt phim đó — còn tập dở (chưa xong) thì không đặt phim mới
export const tapDo = (ds: Tap[]) => ds.filter((t) => !t.mau && t.trang_thai !== 'xong')

export async function xoaTap(ma: string) {
  const r = await fetch(`/api/du-lieu?ma=${encodeURIComponent(ma)}`, { method: 'DELETE' })
  if (!r.ok) throw new Error('Máy chủ chưa xóa được, thử lại')
  lamMoi()
  trangThai = { ...trangThai, tap: trangThai.tap.filter((t) => t.ma !== ma) }
  try { localStorage.setItem(KHOA, JSON.stringify(trangThai)) } catch { /* bỏ qua */ }
  nghe.forEach((f) => f())
}

export function datPhim(p: Phieu): string {
  lamMoi()
  const dang = tapDo(trangThai.tap)
  if (dang.length) throw new Error(`Đang có tập chưa xong: ${dang.map((t) => t.ma).join(', ')}. Làm tiếp hoặc xóa tập đó trước.`)
  const so = Math.max(0, ...trangThai.tap.filter((t) => /^P-\d+$/.test(t.ma)).map((t) => Number(t.ma.slice(2)))) + 1
  const ma = `P-${String(so).padStart(3, '0')}`
  const tap: Tap = {
    ma, ten: p.nhu_cau.length > 48 ? p.nhu_cau.slice(0, 48) + '…' : p.nhu_cau, chu_de: 'chờ trạm 1 chuẩn hóa',
    tram: 1, trang_thai: 'dang_lam', phieu: p,
    lich_su: [{ luc: bayGio(), hanh_dong: 'tao', ghi_chu: 'Phiếu đặt phim', tu: 0, den: 1 }],
  }
  ghi({ ...trangThai, tap: [...trangThai.tap, tap] })
  return ma
}

function sua(ma: string, f: (t: Tap) => Tap) {
  lamMoi()
  choLuu.set(ma, [...(choLuu.get(ma) ?? []), f])
  ghi({ ...trangThai, tap: trangThai.tap.map((t) => (t.ma === ma ? f(t) : t)) })
}

// Bước A: trạm chưa chạy máy thật → nút thử đánh dấu trạm xong.
export function tramXong(ma: string) {
  sua(ma, (t) => {
    const cong = congCuaTram(t.tram)
    if (cong) return { ...t, trang_thai: 'cho_duyet', lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Trạm ${t.tram} xong, chờ ${cong.ma}`, tu: t.tram, den: t.tram }] }
    return { ...t, tram: t.tram + 1, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Trạm ${t.tram} xong`, tu: t.tram, den: t.tram + 1 }] }
  })
}

export function duyet(ma: string, ghiChu: string) {
  sua(ma, (t) => {
    const cong = congCuaTram(t.tram)!
    const cuoi = t.tram === TRAM.length
    return {
      ...t, tram: cuoi ? t.tram : t.tram + 1, trang_thai: cuoi ? 'xong' : 'dang_lam',
      lich_su: [...t.lich_su, { luc: bayGio(), cong: cong.ma, hanh_dong: 'duyet', ghi_chu: ghiChu || '—', tu: t.tram, den: cuoi ? t.tram : t.tram + 1 }],
    }
  })
}

export function traLai(ma: string, ghiChu: string) {
  sua(ma, (t) => {
    const cong = congCuaTram(t.tram)!
    // C1 trả lại → viết lại truyện (trạm 1); C2, C3 trả lại → phân cảnh lại theo ghi chú (trạm 3), vẽ/dựng lại từ đó.
    const den = cong.ma === 'C0' ? 1 : cong.ma === 'C1' ? 2 : 3 // C0: đề xuất lại ý; C1: viết lại theo ý đã chọn + ghi chú
    return { ...t, tram: den, trang_thai: 'dang_lam', lich_su: [...t.lich_su, { luc: bayGio(), cong: cong.ma, hanh_dong: 'tra_lai', ghi_chu: ghiChu, tu: t.tram, den }] }
  })
}

export function suaLuat(ma: string, noi_dung: string) {
  lamMoi()
  ghi({ ...trangThai, luat: trangThai.luat.map((l) => (l.ma === ma ? { ...l, noi_dung } : l)) })
}

export function datLai() {
  ghi({ tap: structuredClone(TAP_MAU), luat: structuredClone(LUAT) })
}

// ---------------- Trạm 1–2 chạy thật (Bước B) ----------------
// Máy chạy nền trên Netlify (/api/may, tối đa 15 phút), ghi tiến độ vào kho; app hỏi /api/viec/:id.
// Đóng trang hay tải lại thì máy vẫn chạy; mở lại trang tập là app tự hỏi tiếp.
export const SO_LAN_VIET = 3
type KqViec = { trang_thai: 'cho' | 'dang_chay' | 'xong' | 'loi'; tien_do?: string; loi?: string; ket_qua?: unknown; chi_phi_usd?: number }

async function guiViec(body: object): Promise<string> {
  const id = crypto.randomUUID()
  const r = await fetch('/api/may', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...body }) })
  if (r.status !== 202 && !r.ok) throw new Error(r.status === 429 ? 'Gọi quá dày, đợi một phút rồi chạy lại' : `Không gửi được việc (HTTP ${r.status})`)
  return id
}

async function doiViec(id: string, baoTienDo: (s: string) => void): Promise<unknown> {
  const batDau = Date.now()
  let loiMang = 0
  while (Date.now() - batDau < 16 * 60_000) {
    await new Promise((ok) => setTimeout(ok, 4000))
    let v: KqViec
    try { v = await (await fetch(`/api/viec/${id}`, { cache: 'no-store' })).json(); loiMang = 0 } catch { if (++loiMang > 5) throw new Error('Mất kết nối khi hỏi tiến độ'); continue }
    if (v.trang_thai === 'xong') return v.ket_qua
    if (v.trang_thai === 'loi') throw new Error(v.loi ?? 'Máy báo lỗi')
    baoTienDo(v.tien_do ?? 'Đang chờ máy nhận việc…')
  }
  throw new Error('Quá 16 phút chưa xong')
}

export async function chamTruyen(truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string }, baoTienDo: (s: string) => void = () => {}) {
  const luat = trangThai.luat.filter((l) => l.tram === 2).map(({ ma, noi_dung }) => ({ ma, noi_dung }))
  const id = await guiViec({ loai: 'cham', truyen, luat })
  return (await doiViec(id, baoTienDo)) as { cham: KetCham[]; ket_luan: 'dat' | 'truot'; nhan_xet: string; chi_phi_usd: number }
}

// 09/12 (P-021 bấm viết lại 3 lần mất 0,13 USD): cổng trọng tâm đã kết luận truyện này không mang trọng tâm,
// viết lại truyện sưu tầm không đổi được kết quả → chặn, không cho tốn tiền, buộc chọn truyện khác.
function chanVietLaiVoIch(ma: string) {
  const t = trangThai.tap.find((x) => x.ma === ma)
  const kho = t?.y_truyen?.ds[t.y_truyen.chon ?? -1]?.kho_id
  if (kho && !vangCua(kho)) throw new Error('Truyện này đã bị bỏ khỏi danh sách vàng. Bấm "Chọn truyện khác".')
  if (t?.truyen?.dung && kho && t.truyen.kho_id === kho) throw new Error('Truyện này đã bị cổng trọng tâm dừng; viết lại không chữa được. Bấm "Chọn truyện khác".')
}

function luuKetQua(ma: string, kq: TruyenMay, id?: string) {
  sua(ma, (t) => !viecConHieuLuc(t, 'tram2', id) ? { ...t, viec: t.viec === id ? undefined : t.viec } : ({
    ...t, ten: kq.ten, chu_de: kq.chu_de, truyen: kq, tram: 2, viec: undefined, chi_phi: { ...t.chi_phi, t12: (t.chi_phi?.t12 ?? 0) + kq.chi_phi_usd },
    trang_thai: kq.ket_luan === 'dat' ? 'cho_duyet' : 'dang_lam',
    lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: 2,
      ghi_chu: kq.ket_luan === 'dat' ? `Trạm 1–2 xong: "${kq.ten}" đạt đủ luật ở lần ${kq.lan}, chờ C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : kq.dung ? `Dừng: truyện không thể hiện trọng tâm đã duyệt; viết lại không chữa được, phải chọn truyện khác. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : `Trượt luật sau ${kq.lan ?? SO_LAN_VIET} lần viết, không đưa lên C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` }],
  }))
}

async function theoDoi(ma: string, id: string, baoTienDo: (s: string) => void) {
  try {
    const kq = (await doiViec(id, baoTienDo)) as TruyenMay
    luuKetQua(ma, { ...kq, luc: bayGio() }, id)
  } catch (e) {
    const loi = String((e as Error).message ?? e)
    // Không lưu nửa sản phẩm: giữ nguyên tập, chỉ ghi lịch sử.
    sua(ma, (t) => ({ ...t, viec: t.viec === id ? undefined : t.viec, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Lỗi trạm 1–2, chưa lưu gì: ${loi}. Bấm chạy lại.`, tu: t.tram, den: t.tram }] }))
    throw e
  }
}

export async function chayTram2(ma: string, baoTienDo: (s: string) => void) {
  chanVietLaiVoIch(ma)
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap) return
  if (tap.viec && tap.tram <= 2) return theoDoi(ma, tap.viec, baoTienDo) // đang có việc chạy dở: hỏi tiếp, không gửi trùng
  const luat = trangThai.luat.filter((l) => l.tram === 2).map(({ ma, noi_dung }) => ({ ma, noi_dung }))
  const traLaiCuoi = [...tap.lich_su].reverse().find((l) => l.hanh_dong === 'tra_lai' && l.cong === 'C1')
  baoTienDo('Đang gửi việc cho máy…')
  const yChon = tap.y_truyen?.chon !== undefined ? tap.y_truyen.ds[tap.y_truyen.chon] : undefined
  const id = await guiViec({
    loai: 'tram2', phieu: tap.phieu, luat, y_chon: yChon, ghi_chu_y: tap.y_truyen?.ghi_chu || undefined,
    gop_y: traLaiCuoi ? `Anh Hải trả lại ở cổng duyệt bản chữ: ${traLaiCuoi.ghi_chu}` : undefined,
    ban_truoc: traLaiCuoi && tap.truyen ? tap.truyen.ban_chu : undefined,
  })
  sua(ma, (t) => ({ ...t, viec: id }))
  return theoDoi(ma, id, baoTienDo)
}

// ---------------- Trạm 3 · Phân cảnh (chạy nền) ----------------
export type KetQuaPhanCanh = {
  kich_ban: { ten: string; nv: Record<string, Record<string, (string | null)[]>>; loi: Record<string, { ai: string; chu: string }>; canh: { kieu: string; anh?: string; nen?: string; loi: string[]; nv?: { id: string; bieu?: string }[]; hieu_ung?: string[] }[]; the: { nhom: string; tieu_de: string; y?: string[]; doan?: string; lien_he?: string; hoi: string } }
  spec: { anh: { ten: string; size: string; tu?: string; prompt: string }[]; chep_tu_tap_2d_ho: string[] }
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string }[]
  loi_binh?: { van_ban: string; hoi?: string; khai_niem?: string; ung_dung?: string; lien_he: string; nhan_xet: string; dat?: boolean } | null
  kiem: string[]; dat: boolean; lan: number; chi_phi_usd: number; luc?: string
}
// Sau khi anh duyệt C1: tự giao việc phân cảnh cho máy (dây chuyền kéo — trạm đủ đầu vào thì tự nhận việc).
function gopYTram3(tap: Tap) {
  const tl = [...tap.lich_su].reverse().find((l) => l.hanh_dong === 'tra_lai' && (l.cong === 'C2' || l.cong === 'C3'))
  return tl && tap.tram === 3 ? `Anh Hải trả lại ở ${tl.cong}: ${tl.ghi_chu}` : undefined
}
// Mã truyện vàng anh chọn ở C0 đi kèm truyện sang trạm 3 (lời bình lấy trọng tâm theo mã, không đoán theo tên).
const kemMa = <T extends object>(tap: Tap, truyen: T) => { const y = tap.y_truyen?.chon != null ? tap.y_truyen.ds[tap.y_truyen.chon] : undefined; return y?.kho_id ? { ...truyen, kho_id: y.kho_id } : truyen }
export async function guiTram3(ma: string, truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string }) {
  const tap = trangThai.tap.find((t) => t.ma === ma)!
  const id = await guiViec({ loai: 'tram3', truyen: kemMa(tap, truyen), phieu: tap.phieu, luat: [], gop_y: gopYTram3(tap) })
  sua(ma, (t) => ({ ...t, viec: id }))
}

export async function chayTram3(ma: string, truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string }, baoTienDo: (s: string) => void) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap) return
  let id = tap.viec
  if (!id) {
    baoTienDo('Đang gửi việc phân cảnh cho máy…')
    id = await guiViec({ loai: 'tram3', truyen: kemMa(tap, truyen), phieu: tap.phieu, luat: [], gop_y: gopYTram3(tap) })
    sua(ma, (t) => ({ ...t, viec: id }))
  }
  try {
    const kq = (await doiViec(id, baoTienDo)) as KetQuaPhanCanh
    const tuDong = kq.dat && uocTram45(kq.spec.anh.length, Object.keys(kq.kich_ban.loi).length + 2) <= NGAN_SACH_TAP
    sua(ma, (t) => !viecConHieuLuc(t, 'tram3', id) ? { ...t, viec: t.viec === id ? undefined : t.viec } : ({
      ...t, viec: undefined, phan_canh: { ...kq, luc: bayGio() }, tram: kq.dat ? 4 : 3, trang_thai: 'dang_lam', thu_muc: undefined, gh: undefined, tai_san: undefined, phim: undefined,
      chi_phi: { ...t.chi_phi, t3: (t.chi_phi?.t3 ?? 0) + kq.chi_phi_usd },
      lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 3, den: kq.dat ? 4 : 3,
        ghi_chu: kq.dat ? `Trạm 3 xong: ${kq.kich_ban.canh.length} cảnh, lời trùng nguyên văn bản đã duyệt; cần vẽ ${kq.spec.anh.length} ảnh ở trạm 4. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : `Trạm 3 chưa đạt sau ${kq.lan} lần: ${kq.kiem.join('; ')}` }],
    }))
    void tuDong // 04/12 anh Hải: bước tốn tiền (vẽ ảnh, đọc tiếng) KHÔNG tự chạy — chờ anh bấm
  } catch (e) {
    const loi = String((e as Error).message ?? e)
    sua(ma, (t) => ({ ...t, viec: t.viec === id ? undefined : t.viec, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Lỗi trạm 3, chưa lưu gì: ${loi}. Bấm chạy lại.`, tu: 3, den: 3 }] }))
    throw e
  }
}

// ---------------- Viết lại lời bình cho phim đã xong (09/12 anh Hải) ----------------
// Máy viết lại lời bình theo luật hiện hành, thay thẻ cuối, đọc lại riêng câu lời bình rồi dựng lại; ảnh giữ nguyên (≈ 0,05 USD).
export async function vietLaiLoiBinh(ma: string, baoTienDo: (s: string) => void) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap?.truyen || !tap.thu_muc || !tap.phan_canh) throw new Error('Tập chưa có phim để viết lại lời bình')
  baoTienDo('Đang gửi việc cho máy…')
  const id = await guiViec({ loai: 'loi_binh_lai', truyen: kemMa(tap, tap.truyen), phieu: tap.phieu, luat: [], thu_muc: tap.thu_muc })
  const kq = (await doiViec(id, baoTienDo)) as { dat: boolean; loi_binh: KetQuaPhanCanh['loi_binh']; the?: KetQuaPhanCanh['kich_ban']['the']; chi_phi_usd: number; ghi_chu?: string }
  sua(ma, (t) => ({
    ...t, chi_phi: { ...t.chi_phi, t3: (t.chi_phi?.t3 ?? 0) + kq.chi_phi_usd },
    ...(kq.dat && t.phan_canh && kq.the ? { phan_canh: { ...t.phan_canh, loi_binh: kq.loi_binh, kich_ban: { ...t.phan_canh.kich_ban, the: kq.the } }, gh: 'dung' as const } : {}),
    lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram,
      ghi_chu: kq.dat ? `Viết lại lời bình: "${kq.the?.tieu_de}" — đã đọc lại và giao dựng lại phim. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : (kq.ghi_chu ?? 'Lời bình mới chưa đạt, phim giữ nguyên.') }],
  }))
  return kq
}

// ---------------- Trạm 4–6 trên GitHub Actions (workflow day_chuyen, repo nmh-tao-anh) ----------------
import { NGAN_SACH_TAP, GIA_ANH, uocTram45 } from './du_lieu/gia'
export { NGAN_SACH_TAP, GIA_ANH, uocTram45 }

async function gh<T>(init?: RequestInit, query = ''): Promise<T> {
  const r = await fetch('/api/gh' + query, { cache: 'no-store', ...init })
  const d = await r.json().catch(() => ({ loi: `HTTP ${r.status}` }))
  if (!r.ok) throw new Error(d.loi ?? `HTTP ${r.status}`)
  return d as T
}

export async function guiTram45(ma: string) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap?.phan_canh || tap.gh) return
  const pc = tap.phan_canh
  if (tap.thu_muc) { // đã gửi trước đó (lỗi giữa chừng): chạy lại cùng thư mục
    await gh({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hanh_dong: 'chay_lai', thu_muc: tap.thu_muc, buoc: 'tai_san' }) })
    sua(ma, (t) => ({ ...t, gh: 'tai_san', lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 4, den: 4, ghi_chu: 'Chạy lại trạm 4–5 (ảnh/tiếng đã có giữ nguyên).' }] }))
    return
  }
  const gui = (ve_lai?: boolean) => gh<{ thu_muc: string; noi_lai?: boolean }>({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hanh_dong: 'tai_san', ma, kich_ban: pc.kich_ban, spec: pc.spec, nhan_vat: pc.nhan_vat, ve_lai }) })
  let kq: { thu_muc: string; noi_lai?: boolean }
  try { kq = await gui() } catch (e) {
    // Máy chủ chặn vẽ lặp: tập đã từng vẽ thì chỉ gửi khi anh xác nhận rõ số tiền
    const loi = String((e as Error).message ?? e)
    if (!loi.includes('cần anh xác nhận') || !confirm(`${loi}\n\nVẼ LẠI TOÀN BỘ?`)) throw e
    kq = await gui(true)
  }
  const { thu_muc } = kq
  sua(ma, (t) => ({ ...t, thu_muc, gh: 'tai_san', lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 4, den: 4, ghi_chu: kq.noi_lai ? `Nối lại trạm 4–5 với thư mục đã vẽ (phim/${thu_muc}), không vẽ lại.` : `Đã giao trạm 4–5 cho GitHub (phim/${thu_muc}): vẽ ${pc.spec.anh.length} ảnh, đọc ${Object.keys(pc.kich_ban.loi).length + 2} câu.` }] }))
}

export async function guiTram6(ma: string) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap?.thu_muc || tap.gh) return
  await gh({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hanh_dong: 'chay_lai', thu_muc: tap.thu_muc, buoc: 'dung' }) })
  sua(ma, (t) => ({ ...t, gh: 'dung', lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 6, den: 6, ghi_chu: 'Đã giao trạm 6 (dựng phim) cho GitHub.' }] }))
}

type KetQuaGh = { buoc: string; trang_thai: 'dang_chay' | 'xong' | 'loi'; run: string; loi?: string; so_anh?: number; so_giong?: number; usd?: number; phim?: string; phim_doc?: string; thoi_luong?: number }
const dangTheoDoi = new Set<string>()
// Hỏi GitHub mỗi 15 giây tới khi bước xong. Mở lại trang tập là hỏi tiếp (máy trên GitHub vẫn chạy khi đóng trang).
export async function theoDoiGh(ma: string, baoTienDo: (s: string) => void) {
  if (dangTheoDoi.has(ma)) return
  dangTheoDoi.add(ma)
  const batDau = Date.now()
  try {
    while (Date.now() - batDau < 70 * 60_000) {
      const tap = trangThai.tap.find((t) => t.ma === ma)
      if (!tap?.gh || !tap.thu_muc) return
      const buoc = tap.gh
      let kq: { tai_san: KetQuaGh | null; dung: KetQuaGh | null } | null = null
      try { kq = await gh(undefined, `?thu_muc=${tap.thu_muc}`) } catch (e) { baoTienDo(`Chưa hỏi được GitHub (${(e as Error).message}), thử lại…`) }
      const k = kq?.[buoc]
      const phut = Math.round((Date.now() - batDau) / 60000)
      if (!k || (k.trang_thai as string) === 'cho_chay_lai') baoTienDo(buoc === 'tai_san' ? `Trạm 4–5: GitHub đang nhận việc… (${phut} phút)` : `Trạm 6: GitHub đang nhận việc… (${phut} phút)`)
      else if (k.trang_thai === 'dang_chay') baoTienDo(buoc === 'tai_san' ? `Trạm 4–5: đang vẽ ảnh và đọc tiếng (thường 5–15 phút; đã ${phut} phút)` : `Trạm 6: đang dựng phim (thường 5–10 phút; đã ${phut} phút)`)
      else if (k.trang_thai === 'loi') {
        sua(ma, (t) => ({ ...t, gh: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: `Lỗi ${buoc === 'tai_san' ? 'trạm 4–5' : 'trạm 6'}: ${k.loi ?? 'xem workflow'} (https://github.com/hvnm1206/nmh-tao-anh/actions/runs/${k.run}). Bấm chạy lại — ảnh/tiếng đã có không tốn tiền lần hai.` }] }))
        throw new Error(k.loi ?? 'GitHub báo lỗi')
      } else if (buoc === 'tai_san') {
        const uoc = uocTram45(k.so_anh ?? 0, k.so_giong ?? 0)
        sua(ma, (t) => ({ ...t, gh: undefined, tram: 5, trang_thai: 'cho_duyet', tai_san: { so_anh: k.so_anh ?? 0, so_giong: k.so_giong ?? 0, run: k.run, chi_phi_uoc: uoc }, chi_phi: { ...t.chi_phi, t45: k.usd ?? uoc }, // usd = chi phí thật cả tập (cộng mọi lần vẽ) do máy tính từ token; gán, không cộng dồn (trước đây cộng hai lần)
          lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 4, den: 5, ghi_chu: `Trạm 4–5 xong: vẽ mới ${k.so_anh} ảnh, đọc ${k.so_giong} câu (${k.usd != null ? 'thật ' + k.usd.toFixed(2) : 'ước ' + uoc.toFixed(2)} USD cả tập). Chờ C2.` }] }))
        return
      } else {
        sua(ma, (t) => ({ ...t, gh: undefined, tram: 6, trang_thai: 'cho_duyet', phim: { url: k.phim!, thoi_luong: k.thoi_luong ?? 0, run: k.run, doc: k.phim_doc },
          lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 6, den: 6, ghi_chu: `Trạm 6 xong: phim ${Math.round(k.thoi_luong ?? 0)} giây. Chờ C3.` }] }))
        return
      }
      await new Promise((ok) => setTimeout(ok, 15000))
    }
    throw new Error('Quá 70 phút GitHub chưa xong')
  } finally { dangTheoDoi.delete(ma) }
}

// ---------------- Trạm 1 · 3 ý truyện → cổng C0 ----------------
export async function chayTram1(ma: string, baoTienDo: (s: string) => void) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap) return
  let id = tap.viec
  if (!id) {
    const luat = trangThai.luat.filter((l) => l.tram === 2).map(({ ma, noi_dung }) => ({ ma, noi_dung }))
    const tl = [...tap.lich_su].reverse().find((l) => l.hanh_dong === 'tra_lai' && l.cong === 'C0')
    baoTienDo('Đang gửi việc cho máy…')
    id = await guiViec({ loai: 'y_truyen', phieu: tap.phieu, luat, gop_y: tl ? tl.ghi_chu : undefined })
    sua(ma, (t) => ({ ...t, viec: id }))
  }
  try {
    const kq = (await doiViec(id, baoTienDo)) as { y: import('./du_lieu/mau').YTruyen[]; chi_phi_usd: number }
    sua(ma, (t) => !viecConHieuLuc(t, 'y_truyen', id) ? { ...t, viec: t.viec === id ? undefined : t.viec } : ({ ...t, viec: undefined, y_truyen: { ds: kq.y, chi_phi_usd: kq.chi_phi_usd }, tram: 1, trang_thai: 'cho_duyet',
      chi_phi: { ...t.chi_phi, t1: (t.chi_phi?.t1 ?? 0) + kq.chi_phi_usd },
      lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 1, den: 1, ghi_chu: `Trạm 1 xong: 3 ý truyện (${kq.y.map((x) => x.ten_tam).join(' · ')}). Chờ C0. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` }] }))
  } catch (e) {
    const loi = String((e as Error).message ?? e)
    sua(ma, (t) => ({ ...t, viec: t.viec === id ? undefined : t.viec, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Lỗi trạm 1, chưa lưu gì: ${loi}. Bấm chạy lại.`, tu: 1, den: 1 }] }))
    throw e
  }
}

// Gửi việc viết + chấm (không chờ): trang tập tự hỏi tiến độ
export async function guiTram2(ma: string) {
  chanVietLaiVoIch(ma)
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap || tap.viec) return
  const luat = trangThai.luat.filter((l) => l.tram === 2).map(({ ma, noi_dung }) => ({ ma, noi_dung }))
  const traLaiCuoi = [...tap.lich_su].reverse().find((l) => l.hanh_dong === 'tra_lai' && l.cong === 'C1')
  const yChon = tap.y_truyen?.chon !== undefined ? tap.y_truyen.ds[tap.y_truyen.chon] : undefined
  const id = await guiViec({ loai: 'tram2', phieu: tap.phieu, luat, y_chon: yChon, ghi_chu_y: tap.y_truyen?.ghi_chu || undefined,
    gop_y: traLaiCuoi ? `Anh Hải trả lại ở cổng duyệt bản chữ: ${traLaiCuoi.ghi_chu}` : undefined, ban_truoc: traLaiCuoi && tap.truyen ? tap.truyen.ban_chu : undefined })
  sua(ma, (t) => ({ ...t, viec: id }))
}

// C0: anh chọn một ý (kèm ghi chú) → sang trạm 2, máy viết luôn
export function chonY(ma: string, chon: number, ghiChu: string) {
  sua(ma, (t) => ({ ...t, y_truyen: { ...t.y_truyen!, chon, ghi_chu: ghiChu }, tram: 2, trang_thai: 'dang_lam',
    lich_su: [...t.lich_su, { luc: bayGio(), cong: 'C0', hanh_dong: 'duyet', ghi_chu: `Chọn ý ${chon + 1}: "${t.y_truyen!.ds[chon].ten_tam}"${ghiChu ? ' — ' + ghiChu : ''}`, tu: 1, den: 2 }] }))
}

// Truyện đã chọn không đạt: quay lại C0 chọn truyện khác trong danh sách cũ (không tốn tiền chạy lại trạm 1)
export function veC0(ma: string) {
  sua(ma, (t) => ({ ...t, truyen: undefined, viec: undefined, tram: 1, trang_thai: 'cho_duyet',
    lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tra_lai', ghi_chu: `Truyện "${t.truyen?.ten ?? ''}" không đạt — quay lại C0 chọn truyện khác.`, tu: t.tram, den: 1 }] }))
}

// Máy điều phối trên máy chủ có thể đổi tập lúc app đang mở: tải lại mỗi 20 giây và khi quay lại tab (không tải khi đang lưu dở).
if (typeof window !== 'undefined') {
  const tai = () => { if (dangGui === 0 && document.visibilityState === 'visible') void taiMayChu() }
  setInterval(tai, 20_000)
  document.addEventListener('visibilitychange', tai)
}
export type BaoCaoGiamSat = { luc: string | null; canh_bao: { ma: string; noi_dung: string; luc: string }[]; nhat_ky: { ma: string; viec: string; luc: string }[] }
export async function docGiamSat(): Promise<BaoCaoGiamSat> {
  const r = await fetch('/api/giam-sat', { cache: 'no-store' })
  return r.json()
}
