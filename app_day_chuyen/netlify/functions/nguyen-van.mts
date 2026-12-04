// Trả nguyên văn bản gốc của một truyện trong kho (để anh Hải đọc khi chọn truyện, và để kiểm tra nguồn).
import { napNguyenVan, NV_MAP } from '../lib/ai.mts'
export default async (req: Request) => {
  const id = new URL(req.url).searchParams.get('id') ?? ''
  await napNguyenVan(id)
  const v = NV_MAP[id]
  return Response.json(v ? { id, ten_goc: v.ten_goc, van: v.van ?? null } : { loi: 'không có' }, { status: v ? 200 : 404 })
}
export const config = { path: '/api/nguyen-van' }
