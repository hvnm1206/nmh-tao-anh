// Trạm 5 (giọng) và nối lại thư mục đã vẽ — chuyển từ functions/gh.mts sang lib (11/12) để máy chủ gửi trạm 4–5 trực tiếp.
import { createHash } from 'node:crypto'
import type { getStore } from '@netlify/blobs'
import { docTep, dsThuMucPhim } from './gh.mts'
import { GIONG_KE, GIONG_LOI_BINH, phanGiong, type GiongNoi } from '../../src/du_lieu/giong.ts'

type Loi = { ai: string; chu: string }
type KichBan = { ten: string; loi: Record<string, Loi>; the: { tieu_de: string; y?: string[]; doan?: string; hoi: string; loi?: string[] }; [k: string]: unknown }
type NhanVat = { id: string; loai: string; co?: string; giong_noi?: Partial<GiongNoi> }

// Trạm 5: giọng Google Chirp3-HD tiếng Việt. Mỗi vai có thoại được phân một giọng + cao độ riêng (src/du_lieu/giong.ts).
export function themGiong(kb: KichBan, nhanVat: NhanVat[]) {
  const noi = [...new Set(Object.values(kb.loi).map((l) => l.ai).filter((a) => a !== 'ke'))]
  const cauHinh = phanGiong(noi.map((id) => nhanVat.find((n) => n.id === id) ?? { id }))
  const giong = Object.entries(kb.loi).map(([ten, l]) => ({ ten, ai: l.ai, text: l.chu.replace(/^[–—-]\s*/, ''), google: l.ai === 'ke' ? GIONG_KE : cauHinh[l.ai] }))
  giong.push({ ten: 't01', ai: 'loi_binh', text: kb.the.doan ? `${kb.the.tieu_de} ${kb.the.doan}` : `${kb.the.tieu_de}. ${(kb.the.y ?? []).join('. ')}.`, google: GIONG_LOI_BINH })
  const coHoi = !!kb.the.hoi?.trim() // Chuẩn 1.1: lời bình có thể không có câu hỏi
  if (coHoi) giong.push({ ten: 't02', ai: 'loi_binh', text: kb.the.hoi, google: GIONG_LOI_BINH })
  return { kb: { ...kb, toc_do: 1, the: { ...kb.the, loi: coHoi ? ['t01', 't02'] : ['t01'] } }, giong }
}

// Thư mục đã vẽ đúng bộ ảnh này: đọc từ khóa vẽ; khóa cũ (chưa ghi thư mục) thì dò thư mục của tập có spec.anh trùng dấu băm.
export async function thuMucDaVe(ma: string, bamAnh: string, s: ReturnType<typeof getStore>): Promise<string | null> {
  const khoa = (await s.get(`ve/${ma}/${bamAnh}`, { type: 'json' })) as { thu_muc?: string } | null
  if (khoa?.thu_muc) return khoa.thu_muc
  for (const tm of (await dsThuMucPhim()).filter((x) => x.startsWith(`${ma}-`)).reverse()) {
    const raw = await docTep(`phim/${tm}/spec.json`)
    if (!raw) continue
    const anh = (JSON.parse(raw) as { anh?: unknown[] }).anh
    if (createHash('sha256').update(JSON.stringify(anh)).digest('hex').slice(0, 16) === bamAnh) return tm
  }
  return null
}

