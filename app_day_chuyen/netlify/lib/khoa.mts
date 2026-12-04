// Khóa an toàn (audit 04/12): mọi lệnh ghi, xóa hoặc gây tốn tiền phải kèm mã truy cập của NMH.
// Mã nằm trong biến môi trường MA_TRUY_CAP của site Netlify (anh Hải tự đặt). Chưa đặt mã thì khóa hết, không mở.
import { createHash, timingSafeEqual } from 'node:crypto'

const bam = (x: string) => createHash('sha256').update(x).digest()

export function coMa(req: Request) {
  const dung = Netlify.env.get('MA_TRUY_CAP') ?? ''
  if (dung.length < 6) return false
  return timingSafeEqual(bam(req.headers.get('x-ma-nmh') ?? ''), bam(dung))
}

export const tuChoi = () =>
  Response.json({ loi: 'Cần mã truy cập NMH. Mở app, nhập mã khi được hỏi.', ma_loi: 'can_ma' }, { status: 401 })
