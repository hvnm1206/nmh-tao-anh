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
  const so = trangThai.tap.filter((t) => t.ma.startsWith('P-')).length + 1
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
  ghi({ ...trangThai, luat: trangThai.luat.map((l) => (l.ma === ma ? { ...l, noi_dung } : l)) })
}

export function datLai() {
  ghi({ tap: structuredClone(TAP_MAU), luat: structuredClone(LUAT) })
}

// ---------------- Trạm 1–2 chạy thật (Bước B) ----------------
// Giá gpt-6.2-sol theo bảng giá OpenAI công bố (USD / 1 triệu token): vào 2, ra 10.
const GIA = { vao: 2, ra: 10 }
type Usage = { prompt_tokens: number; completion_tokens: number }
const tien = (u: Usage) => (u.prompt_tokens * GIA.vao + u.completion_tokens * GIA.ra) / 1e6

async function goi<T>(duong: string, body: unknown): Promise<T> {
  let loiCuoi = ''
  for (let thu = 0; thu < 2; thu++) {
    try {
      const r = await fetch(duong, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const d = await r.json().catch(() => ({ loi: `HTTP ${r.status}` }))
      if (r.ok) return d as T
      loiCuoi = d.loi ?? `HTTP ${r.status}`
      if (r.status < 500 && r.status !== 429) break
    } catch (e) { loiCuoi = String(e) }
    await new Promise((ok) => setTimeout(ok, 3000))
  }
  throw new Error(loiCuoi)
}

type KqViet = { truyen: Omit<TruyenMay, 'cham' | 'ket_luan' | 'nhan_xet' | 'so_chu' | 'lan' | 'chi_phi_usd' | 'luc' | 'mo_hinh'>; usage: Usage; mo_hinh: string }
type KqCham = { cham: KetCham[]; ket_luan: 'dat' | 'truot'; nhan_xet: string; so_chu: number; usage: Usage; mo_hinh: string }

export const SO_LAN_VIET = 3
export const dangChay = new Set<string>()

export async function chamTruyen(truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string }) {
  const luat = trangThai.luat.filter((l) => l.tram === 2).map(({ ma, noi_dung }) => ({ ma, noi_dung }))
  const kq = await goi<KqCham>('/api/cham', { truyen, luat })
  return { ...kq, chi_phi_usd: tien(kq.usage) }
}

export async function chayTram2(ma: string, baoTienDo: (s: string) => void) {
  const tap = trangThai.tap.find((t) => t.ma === ma)
  if (!tap || dangChay.has(ma)) return
  dangChay.add(ma)
  const luat = trangThai.luat.filter((l) => l.tram === 2).map(({ ma, noi_dung }) => ({ ma, noi_dung }))
  const traLaiCuoi = [...tap.lich_su].reverse().find((l) => l.hanh_dong === 'tra_lai' && l.cong === 'C1')
  let gopY = traLaiCuoi ? `Anh Hải trả lại ở cổng duyệt bản chữ: ${traLaiCuoi.ghi_chu}` : ''
  let banTruoc = traLaiCuoi && tap.truyen ? tap.truyen.ban_chu : ''
  let chiPhi = 0
  let cuoi: TruyenMay | null = null
  try {
    for (let lan = 1; lan <= SO_LAN_VIET; lan++) {
      baoTienDo(`Lần ${lan}/${SO_LAN_VIET}: đang viết truyện…`)
      const v = await goi<KqViet>('/api/viet', { phieu: tap.phieu, luat, gop_y: gopY || undefined, ban_truoc: banTruoc || undefined })
      chiPhi += tien(v.usage)
      baoTienDo(`Lần ${lan}/${SO_LAN_VIET}: giám khảo đang chấm "${v.truyen.ten}"…`)
      const c = await goi<KqCham>('/api/cham', { truyen: v.truyen, luat })
      chiPhi += tien(c.usage)
      cuoi = { ...v.truyen, cham: c.cham, ket_luan: c.ket_luan, nhan_xet: c.nhan_xet, so_chu: c.so_chu, lan, chi_phi_usd: chiPhi, luc: bayGio(), mo_hinh: v.mo_hinh }
      if (c.ket_luan === 'dat') break
      gopY = c.cham.filter((x) => !x.dat).map((x) => `${x.ma} trượt — trích: "${x.bang_chung}" — ${x.ly_do}`).join('\n')
      banTruoc = v.truyen.ban_chu
    }
  } catch (e) {
    dangChay.delete(ma)
    // Không lưu nửa sản phẩm: lỗi thì giữ nguyên tập, chỉ ghi lịch sử.
    sua(ma, (t) => ({ ...t, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', ghi_chu: `Lỗi trạm 1–2, chưa lưu gì: ${String((e as Error).message ?? e)}. Bấm chạy lại.`, tu: t.tram, den: t.tram }] }))
    throw e
  }
  dangChay.delete(ma)
  const kq = cuoi!
  sua(ma, (t) => ({
    ...t, ten: kq.ten, chu_de: kq.chu_de, truyen: kq, tram: 2,
    trang_thai: kq.ket_luan === 'dat' ? 'cho_duyet' : 'dang_lam',
    lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: 2,
      ghi_chu: kq.ket_luan === 'dat' ? `Trạm 1–2 xong: "${kq.ten}" đạt đủ luật ở lần ${kq.lan}, chờ C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` : `Trượt luật sau ${SO_LAN_VIET} lần viết, không đưa lên C1. Chi phí ${kq.chi_phi_usd.toFixed(3)} USD.` }],
  }))
}
