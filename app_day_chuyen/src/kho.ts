// Trạng thái dây chuyền trên app (11/12/2026 — MỘT NGƯỜI GHI): máy chủ là nơi duy nhất thay đổi tập phim.
// Trình duyệt chỉ: (1) đọc tập từ /api/du-lieu, (2) gửi LỆNH tới /api/lenh và nhận lại tập mới nhất, (3) hỏi tiến độ.
// Không còn ghi cả tập lên máy chủ, không còn "làm lại thao tác khi xung đột" (gốc của dòng lịch sử trùng và tiền đếm hai lần).
import { useEffect, useState } from 'react'
import { LUAT, TRAM, type Luat, type Phieu, type Tap, type TruyenMay, type KetCham } from './du_lieu/mau'

type TrangThaiApp = { tap: Tap[]; luat: Luat[] }
const KHOA = 'nmh-day-chuyen-v3' // bản sao đọc nhanh khi mở app (không bao giờ gửi lên máy chủ)
function docBanSao(): TrangThaiApp {
  try { const s = localStorage.getItem(KHOA); if (s) return { ...(JSON.parse(s) as TrangThaiApp), luat: LUAT } } catch { /* bỏ qua */ }
  return { tap: [], luat: LUAT }
}
let trangThai: TrangThaiApp = docBanSao()
const nghe = new Set<() => void>()
const baoDoi = () => nghe.forEach((f) => f())
export const dongBo = { loi: '', daTai: false }

function luuBanSao() { try { localStorage.setItem(KHOA, JSON.stringify({ tap: trangThai.tap })) } catch { /* bỏ qua */ } }
const thuTu = (t: Tap) => (t.mau ? 0 : 1) * 100000 + (Number(t.ma.replace(/\D/g, '')) || 0)
function datTap(t: Tap | null | undefined) {
  if (!t) return
  const ds = trangThai.tap.filter((x) => x.ma !== t.ma)
  trangThai = { ...trangThai, tap: [...ds, t].sort((a, b) => thuTu(a) - thuTu(b)) }
  luuBanSao(); baoDoi()
}

export async function taiMayChu() {
  try {
    const r = await fetch('/api/du-lieu', { cache: 'no-store' })
    if (!r.ok) throw new Error()
    const d = (await r.json()) as { tap: Tap[] }
    trangThai = { tap: d.tap.sort((a, b) => thuTu(a) - thuTu(b)), luat: LUAT }
    luuBanSao(); dongBo.daTai = true; dongBo.loi = ''
  } catch { dongBo.loi = 'Không tải được dữ liệu từ máy chủ — đang xem bản lưu gần nhất' }
  baoDoi()
}
async function taiTap(ma: string) {
  const r = await fetch(`/api/du-lieu?ma=${encodeURIComponent(ma)}`, { cache: 'no-store' })
  if (r.ok) datTap(((await r.json()) as { tap: Tap | null }).tap)
}

// Gửi một lệnh; máy chủ trả tập mới nhất
type KqLenh = { tap?: Tap | null; k?: KetQuaGh | null; loi?: string; ma_loi?: string }
async function lenh(ten: string, ma?: string, them: object = {}): Promise<KqLenh> {
  const r = await fetch('/api/lenh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lenh: ten, ma, ...them }) })
  const d = (await r.json().catch(() => ({ loi: `HTTP ${r.status}` }))) as KqLenh
  if (d.tap) datTap(d.tap)
  if (!r.ok) { const e = new Error(d.loi ?? `HTTP ${r.status}`) as Error & { ma_loi?: string }; e.ma_loi = d.ma_loi; throw e }
  return d
}

export function useKho() {
  const [, set] = useState(0)
  useEffect(() => { const f = () => set((x) => x + 1); nghe.add(f); return () => { nghe.delete(f) } }, [])
  return trangThai
}

export const congCuaTram = (so: number) => TRAM[so - 1]?.cong
// Anh Hải 04/12: phim nào dứt phim đó — còn tập dở (chưa xong) thì không đặt phim mới
export const tapDo = (ds: Tap[]) => ds.filter((t) => !t.mau && t.trang_thai !== 'xong')

export async function xoaTap(ma: string) {
  const r = await fetch(`/api/du-lieu?ma=${encodeURIComponent(ma)}`, { method: 'DELETE' })
  if (!r.ok) throw new Error('Máy chủ chưa xóa được, thử lại')
  trangThai = { ...trangThai, tap: trangThai.tap.filter((t) => t.ma !== ma) }
  luuBanSao(); baoDoi()
}

export async function datPhim(p: Phieu): Promise<string> {
  const d = await lenh('dat', undefined, { phieu: p })
  return d.tap!.ma
}
export const duyet = (ma: string, ghiChu: string) => lenh('duyet', ma, { ghi_chu: ghiChu })
export const traLai = (ma: string, ghiChu: string) => lenh('tra_lai', ma, { ghi_chu: ghiChu })
export const chonY = (ma: string, chon: number, ghiChu: string) => lenh('chon_y', ma, { chon, ghi_chu: ghiChu })
export const veC0 = (ma: string) => lenh('ve_c0', ma)
export const veC1 = (ma: string) => lenh('ve_c1', ma)
export const xetLaiDoDai = (ma: string) => lenh('xet_lai_do_dai', ma)
export const chayTram1 = async (ma: string, _bao?: (s: string) => void) => { await lenh('chay_tram1', ma) }

// ---------------- Việc chạy nền: hỏi tiến độ, máy chủ tự áp kết quả ----------------
export const SO_LAN_VIET = 3
type KqViec = { trang_thai: 'cho' | 'dang_chay' | 'xong' | 'loi'; tien_do?: string; loi?: string; ket_qua?: unknown }
async function doiViec(ma: string, id: string, baoTienDo: (s: string) => void) {
  const batDau = Date.now()
  let loiMang = 0
  while (Date.now() - batDau < 16 * 60_000) {
    await new Promise((ok) => setTimeout(ok, 4000))
    let v: KqViec
    try { v = await (await fetch(`/api/viec/${id}`, { cache: 'no-store' })).json(); loiMang = 0 } catch { if (++loiMang > 5) throw new Error('Mất kết nối khi hỏi tiến độ'); continue }
    if (v.trang_thai === 'xong' || v.trang_thai === 'loi') {
      // Máy nền đã tự áp vào tập; gọi đồng bộ một lần cho chắc (áp lại không sinh trùng) rồi đọc tập mới nhất
      await lenh('dong_bo', ma).catch(() => taiTap(ma))
      if (v.trang_thai === 'loi') throw new Error(v.loi ?? 'Máy báo lỗi')
      return v.ket_qua
    }
    baoTienDo(v.tien_do ?? 'Đang chờ máy nhận việc…')
  }
  throw new Error('Quá 16 phút chưa xong')
}
async function chayViec(ma: string, tenLenh: string, baoTienDo: (s: string) => void) {
  let t = trangThai.tap.find((x) => x.ma === ma)
  if (!t?.viec) { baoTienDo('Đang gửi việc cho máy…'); t = (await lenh(tenLenh, ma)).tap ?? undefined }
  if (t?.viec) await doiViec(ma, t.viec, baoTienDo)
}
// Mở lại trang khi máy đang chạy dở: chỉ hỏi tiếp, không gửi trùng
export const theoDoiViec = async (ma: string, baoTienDo: (s: string) => void) => { const t = trangThai.tap.find((x) => x.ma === ma); if (t?.viec) await doiViec(ma, t.viec, baoTienDo) }
export const chayTram2 = (ma: string, bao: (s: string) => void) => chayViec(ma, 'chay_tram2', bao)
export const chayTram3 = (ma: string, _truyen: unknown, bao: (s: string) => void) => chayViec(ma, 'chay_tram3', bao)
export async function vietLaiLoiBinh(ma: string, baoTienDo: (s: string) => void) {
  await chayViec(ma, 'viet_lai_loi_binh', baoTienDo)
  const t = trangThai.tap.find((x) => x.ma === ma)
  return { dat: !!t?.gh, ghi_chu: t?.lich_su[t.lich_su.length - 1]?.ghi_chu }
}

// Chấm thử một truyện có sẵn (không ghi vào tập)
export async function chamTruyen(truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string; kho_id?: string }, baoTienDo: (s: string) => void = () => {}) {
  const id = crypto.randomUUID()
  const r = await fetch('/api/may', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, loai: 'cham', truyen }) })
  if (r.status !== 202 && !r.ok) throw new Error(`Không gửi được việc (HTTP ${r.status})`)
  const batDau = Date.now()
  while (Date.now() - batDau < 5 * 60_000) {
    await new Promise((ok) => setTimeout(ok, 4000))
    const v = (await (await fetch(`/api/viec/${id}`, { cache: 'no-store' })).json()) as KqViec
    if (v.trang_thai === 'xong') return v.ket_qua as { cham: KetCham[]; ket_luan: 'dat' | 'truot'; nhan_xet: string; chi_phi_usd: number }
    if (v.trang_thai === 'loi') throw new Error(v.loi ?? 'Máy báo lỗi')
    baoTienDo(v.tien_do ?? 'Đang chờ máy…')
  }
  throw new Error('Quá 5 phút chưa xong')
}

// ---------------- Trạm 3 · Phân cảnh (kiểu dữ liệu) ----------------
export type KetQuaPhanCanh = {
  kich_ban: { ten: string; nv: Record<string, Record<string, (string | null)[]>>; loi: Record<string, { ai: string; chu: string }>; canh: { kieu: string; anh?: string; nen?: string; loi: string[]; nv?: { id: string; bieu?: string }[]; hieu_ung?: string[] }[]; the: { nhom: string; tieu_de: string; y?: string[]; doan?: string; lien_he?: string; hoi: string } }
  spec: { anh: { ten: string; size: string; tu?: string; prompt: string }[]; chep_tu_tap_2d_ho: string[] }
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string }[]
  loi_binh?: { van_ban: string; hoi?: string; khai_niem?: string; ung_dung?: string; lien_he: string; nhan_xet: string; dat?: boolean } | null
  kiem: string[]; dat: boolean; lan: number; chi_phi_usd: number; luc?: string; uoc_giay?: number; uoc_usd?: number; can_anh?: boolean
}

// ---------------- Trạm 4–6 trên GitHub ----------------
import { NGAN_SACH_TAP, GIA_ANH, uocTram45, uocCaPhim, TRAN_USD, TOI_DA_TRAM2, TOI_DA_TRAM3 } from './du_lieu/gia'
export { NGAN_SACH_TAP, GIA_ANH, uocTram45, uocCaPhim, TRAN_USD, TOI_DA_TRAM2, TOI_DA_TRAM3 }

export async function guiTram45(ma: string) {
  try { await lenh('chay_tram45', ma) } catch (e) {
    const err = e as Error & { ma_loi?: string }
    if (err.ma_loi !== 'can_xac_nhan' || !confirm(`${err.message}\n\nVẼ LẠI TOÀN BỘ?`)) throw e
    await lenh('chay_tram45', ma, { ve_lai: true })
  }
}
export const guiTram6 = async (ma: string) => { await lenh('chay_tram6', ma) }

type KetQuaGh = { buoc: string; trang_thai: 'dang_chay' | 'xong' | 'loi' | 'cho_chay_lai'; run: string; loi?: string }
const dangTheoDoi = new Set<string>()
// Hỏi máy chủ mỗi 15 giây; máy chủ đọc GitHub và tự áp kết quả. Mở lại trang tập là hỏi tiếp.
export async function theoDoiGh(ma: string, baoTienDo: (s: string) => void) {
  if (dangTheoDoi.has(ma)) return
  dangTheoDoi.add(ma)
  const batDau = Date.now()
  try {
    while (Date.now() - batDau < 70 * 60_000) {
      const truoc = trangThai.tap.find((t) => t.ma === ma)
      if (!truoc?.gh) return
      const buoc = truoc.gh
      let d: KqLenh | null = null
      try { d = await lenh('dong_bo', ma) } catch (e) { baoTienDo(`Chưa hỏi được máy chủ (${(e as Error).message}), thử lại…`) }
      const sau = d?.tap
      if (sau && !sau.gh) { const cuoi = sau.lich_su[sau.lich_su.length - 1]; if (cuoi?.ghi_chu.startsWith('Lỗi')) throw new Error(cuoi.ghi_chu); return }
      const k = d?.k, phut = Math.round((Date.now() - batDau) / 60000)
      if (!k || k.trang_thai === 'cho_chay_lai') baoTienDo(buoc === 'tai_san' ? `Trạm 4–5: GitHub đang nhận việc… (${phut} phút)` : `Trạm 6: GitHub đang nhận việc… (${phut} phút)`)
      else if (k.trang_thai === 'dang_chay') baoTienDo(buoc === 'tai_san' ? `Trạm 4–5: đang vẽ ảnh và đọc tiếng (thường 5–15 phút; đã ${phut} phút)` : `Trạm 6: đang dựng phim (thường 5–10 phút; đã ${phut} phút)`)
      await new Promise((ok) => setTimeout(ok, 15000))
    }
    throw new Error('Quá 70 phút GitHub chưa xong')
  } finally { dangTheoDoi.delete(ma) }
}

// Máy chủ có thể đổi tập lúc app đang mở (máy nền, điều phối): tải lại mỗi 20 giây và khi quay lại tab.
// Trên điện thoại (4G) không tải lại cả kho mỗi lần: mỗi 20 giây chỉ đọc lại các tập đang chạy (nhẹ); quay lại tab thì tải cả kho.
if (typeof window !== 'undefined') {
  setInterval(() => { if (document.visibilityState === 'visible') for (const t of tapDo(trangThai.tap)) void taiTap(t.ma) }, 20_000)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void taiMayChu() })
}
export type BaoCaoGiamSat = { luc: string | null; canh_bao: { ma: string; noi_dung: string; luc: string }[]; nhat_ky: { ma: string; viec: string; luc: string }[] }
export async function docGiamSat(): Promise<BaoCaoGiamSat> {
  const r = await fetch('/api/giam-sat', { cache: 'no-store' })
  return r.json()
}
export type { TruyenMay }
