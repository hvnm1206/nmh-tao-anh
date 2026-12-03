// Trạng thái Bước A: lưu trong trình duyệt (chưa có CSDL). Bước B thay bằng CSDL VPS.
import { useEffect, useState } from 'react'
import { LUAT, TAP_MAU, TRAM, type Luat, type Phieu, type Tap } from './du_lieu/mau'

const KHOA = 'nmh-day-chuyen-v1'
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

const bayGio = () => new Date().toISOString().slice(0, 16)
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
