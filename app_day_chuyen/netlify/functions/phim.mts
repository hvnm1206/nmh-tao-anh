// Phát phim từ bản phát hành "phim" của repo với đúng nhãn video/mp4 (GitHub trả application/octet-stream + attachment,
// Safari iPhone không phát trong trang). Chuyển tiếp yêu cầu Range để tua được (iPhone bắt buộc 206 Partial Content).
import type { Config, Context } from '@netlify/functions'

export default async (req: Request, ctx: Context) => {
  const ten = ctx.params.ten ?? ''
  if (!/^[A-Za-z0-9_-]{1,80}\.(mp4|jpg)$/.test(ten)) return new Response('Tên phim không hợp lệ', { status: 400 })
  const h: Record<string, string> = {}
  const range = req.headers.get('range'); if (range) h.range = range
  const r = await fetch(`https://github.com/hvnm1206/nmh-tao-anh/releases/download/phim/${ten}`, { headers: h, redirect: 'follow' })
  if (!r.ok && r.status !== 206) return new Response('Không tìm thấy phim', { status: r.status === 404 ? 404 : 502 })
  const u = new URL(req.url), coBan = /^\w{1,40}$/.test(u.searchParams.get('v') ?? '')
  const ra = new Headers({ 'Content-Type': ten.endsWith('.jpg') ? 'image/jpeg' : 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=3600', 'Content-Disposition': `${u.searchParams.has('tai') ? 'attachment' : 'inline'}; filename="${ten}"` }) // ?tai=1: trình duyệt tải về thay vì phát
  // 11/12: đường có ?v=<lần dựng> là bản cố định → CDN của Netlify giữ lâu, dùng chung mọi vùng (durable); máy chủ gọi trước một lần khi phim dựng xong,
  // nên điện thoại tải thẳng từ CDN, không qua hàm này (hàm bị giới hạn thời gian — nghi phạm "kẹt" khi tải trên 4G)
  if (coBan && r.status === 200) ra.set('Netlify-CDN-Cache-Control', 'public, durable, max-age=31536000, immutable')
  for (const k of ['content-length', 'content-range', 'etag', 'last-modified']) { const v = r.headers.get(k); if (v) ra.set(k, v) }
  return new Response(req.method === 'HEAD' ? null : r.body, { status: r.status, headers: ra })
}

export const config: Config = { path: '/xem-phim/:ten' }
