// Trả nguyên văn bản gốc của một truyện trong kho (để anh Hải đọc khi chọn truyện, và để kiểm tra nguồn).
import { napNguyenVan, NV_MAP } from '../lib/ai.mts'
import { napKhoSangTac } from '../lib/sang_tac.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'
export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // khái niệm Động cơ B tạo trong app
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (id.startsWith('st-')) await napKhoSangTac() // truyện sáng tác: nguyên văn chính là bản anh duyệt
  await napNguyenVan(id)
  const v = NV_MAP[id]
  if (new URL(req.url).searchParams.has('doc') && v) {
    const esc = (x: string) => x.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!))
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(v.ten_goc)}</title><body style="max-width:680px;margin:24px auto;padding:0 16px;font:17px/1.7 Georgia,serif;color:#2b2118;background:#fdfbf6"><h2>${esc(v.ten_goc)}</h2><div style="white-space:pre-wrap">${esc(v.van ?? 'Chưa lấy được nguyên văn.')}</div></body>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  }
  return Response.json(v ? { id, ten_goc: v.ten_goc, van: v.van ?? null } : { loi: 'không có' }, { status: v ? 200 : 404 })
}
export const config = { path: '/api/nguyen-van' }
