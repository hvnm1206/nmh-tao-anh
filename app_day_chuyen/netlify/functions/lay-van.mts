// Lấy nguyên văn truyện từ các thư viện sách công cộng (chỉ đọc, chỉ các trang trong danh sách dưới).
// Dùng để nạp nguồn truyện mới vào kho; không gọi GPT, không tốn tiền.
const TRANG = ['wikisource.org', 'gutenberg.org', 'standardebooks.org', 'sacred-texts.com', 'ctext.org', 'archive.org', 'wikipedia.org']
const TOI_DA = 3_000_000

export default async (req: Request) => {
  const q = new URL(req.url).searchParams.get('url') ?? ''
  let u: URL
  try { u = new URL(q) } catch { return Response.json({ loi: 'url sai' }, { status: 400 }) }
  const hop = u.protocol === 'https:' && TRANG.some((t) => u.hostname === t || u.hostname.endsWith('.' + t))
  if (!hop) return Response.json({ loi: 'trang không nằm trong danh sách được phép', cho_phep: TRANG }, { status: 403 })
  const r = await fetch(u, { headers: { 'User-Agent': 'NMH-day-chuyen/1.0 (doc nguyen van ngu ngon)' }, redirect: 'follow' })
  const cuoi = new URL(r.url)
  if (!TRANG.some((t) => cuoi.hostname === t || cuoi.hostname.endsWith('.' + t))) return Response.json({ loi: 'chuyển hướng ra ngoài danh sách' }, { status: 403 })
  const buf = await r.arrayBuffer()
  if (buf.byteLength > TOI_DA) return Response.json({ loi: 'tệp quá lớn' }, { status: 413 })
  return new Response(buf, { status: r.status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Nguon': r.url } })
}
export const config = { path: '/api/lay-van' }
