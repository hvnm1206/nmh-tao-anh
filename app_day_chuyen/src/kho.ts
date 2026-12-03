// Trạng thái Bước A: lưu trong trình duyệt (chưa có CSDL). Bước B thay bằng CSDL VPS.
import { useEffect, useState } from 'react'
import { LUAT, TAP_MAU, TRAM, type KetCham, type Luat, type Phieu, type Tap, type TruyenMay } from './du_lieu/mau'

const KHOA = 'nmh-day-chuyen-v2' // v2: luật TR-04/05/07 sửa theo anh Hải 03/12
type TrangThaiApp = { tap: Tap[]; luat: Luat[] }

function doc(): TrangThaiApp {
  try {
    const s = localStorage.getItem(KHOA)
    if (s) return JSON.parse(s)
  } catch { /* bỏ qua, dùng mẫu */ }
  return { tap: structuredClone(TAP_MAU), luat: structuredClone(LUAT) }
}

let trangThai: TrangThaiApp = doc()
// Nhiều tab cùng mở app: mỗi lần sửa phải đọc lại bản mới nhất trong trình duyệt, nếu không tab cũ ghi đè làm mất phiếu tab khác vừa tạo.
const lamMoi = () => { trangThai = doc() }
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KHOA) { lamMoi(); nghe.forEach((f) => f()) } })
const nghe = new Set<() => void>()
function ghi(moi: TrangThaiApp) {
  trangThai = moi
  try { localStorage.setItem(KHOA, JSON.stringify(moi)) } catch { /* trình duyệt chặn lưu: vẫn chạy trong phiên */ }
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

export function datPhim(p: Phieu): string {
  lamMoi()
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
    const den = Math.max(1, t.tram - 1)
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

function luuKetQua(ma: string, kq: TruyenMay) {
  sua(ma, (t) => ({
    ...t, ten: kq.ten, chu_de: kq.chu_de, truyen: kq, tram: 2, viec: undefined,
    trang_thai: kq.ket_luan === 'dat' ? 'cho_duyet' : 'dang_lam',
    lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: 2,
      ghi_chu: kq.ket_luan === 'dat' ? `Trạm 1–2 xong: "${kq.ten}" đạt đủ luật ở lần ${kq.lan}, chờ C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : `Trượt luật sau ${SO_LAN_VIET} lần viết, không đưa lên C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` }],
  }))
}

async function theoDoi(ma: string, id: string, baoTienDo: (s: string) => void) {
  try {
    const kq = (await doiViec(id, baoTienDo)) as TruyenMay
    luuKetQua(ma, { ...kq, luc: bayGio() })
  } catch (e) {
    const loi = String((e as Error).message ?? e)
    // Không lưu nửa sản phẩm: giữ nguyên tập, chỉ ghi lịch sử.
    sua(ma, (t) => ({ ...t, viec: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Lỗi trạm 1–2, chưa lưu gì: ${loi}. Bấm chạy lại.`, tu: t.tram, den: t.tram }] }))
    throw e
  }
}

export async function chayTram2(ma: string, baoTienDo: (s: string) => void) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap) return
  if (tap.viec && tap.tram <= 2) return theoDoi(ma, tap.viec, baoTienDo) // đang có việc chạy dở: hỏi tiếp, không gửi trùng
  const luat = trangThai.luat.filter((l) => l.tram === 2).map(({ ma, noi_dung }) => ({ ma, noi_dung }))
  const traLaiCuoi = [...tap.lich_su].reverse().find((l) => l.hanh_dong === 'tra_lai' && l.cong === 'C1')
  baoTienDo('Đang gửi việc cho máy…')
  const id = await guiViec({
    loai: 'tram2', phieu: tap.phieu, luat,
    gop_y: traLaiCuoi ? `Anh Hải trả lại ở cổng duyệt bản chữ: ${traLaiCuoi.ghi_chu}` : undefined,
    ban_truoc: traLaiCuoi && tap.truyen ? tap.truyen.ban_chu : undefined,
  })
  sua(ma, (t) => ({ ...t, viec: id }))
  return theoDoi(ma, id, baoTienDo)
}

// ---------------- Trạm 3 · Phân cảnh (chạy nền) ----------------
export type KetQuaPhanCanh = {
  kich_ban: { ten: string; nv: Record<string, Record<string, (string | null)[]>>; loi: Record<string, { ai: string; chu: string }>; canh: { kieu: string; anh?: string; nen?: string; loi: string[]; nv?: { id: string; bieu?: string }[]; hieu_ung?: string[] }[]; the: { nhom: string; tieu_de: string; y: string[]; hoi: string } }
  spec: { anh: { ten: string; size: string; tu?: string; prompt: string }[]; chep_tu_tap_2d_ho: string[] }
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string }[]
  kiem: string[]; dat: boolean; lan: number; chi_phi_usd: number; luc?: string
}
// Sau khi anh duyệt C1: tự giao việc phân cảnh cho máy (dây chuyền kéo — trạm đủ đầu vào thì tự nhận việc).
export async function guiTram3(ma: string, truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string }) {
  const id = await guiViec({ loai: 'tram3', truyen, luat: [] })
  sua(ma, (t) => ({ ...t, viec: id }))
}

export async function chayTram3(ma: string, truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string }, baoTienDo: (s: string) => void) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap) return
  let id = tap.viec
  if (!id) {
    baoTienDo('Đang gửi việc phân cảnh cho máy…')
    id = await guiViec({ loai: 'tram3', truyen, luat: [] })
    sua(ma, (t) => ({ ...t, viec: id }))
  }
  try {
    const kq = (await doiViec(id, baoTienDo)) as KetQuaPhanCanh
    sua(ma, (t) => ({
      ...t, viec: undefined, phan_canh: { ...kq, luc: bayGio() }, tram: kq.dat ? 4 : 3,
      lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 3, den: kq.dat ? 4 : 3,
        ghi_chu: kq.dat ? `Trạm 3 xong: ${kq.kich_ban.canh.length} cảnh, lời trùng nguyên văn bản đã duyệt; cần vẽ ${kq.spec.anh.length} ảnh ở trạm 4. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : `Trạm 3 chưa đạt sau ${kq.lan} lần: ${kq.kiem.join('; ')}` }],
    }))
  } catch (e) {
    const loi = String((e as Error).message ?? e)
    sua(ma, (t) => ({ ...t, viec: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Lỗi trạm 3, chưa lưu gì: ${loi}. Bấm chạy lại.`, tu: 3, den: 3 }] }))
    throw e
  }
}
