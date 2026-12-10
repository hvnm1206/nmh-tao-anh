// Sinh thu_sang_tac/hat_nhan.json từ bảng hạt nhân (Project: claude/HAT_NHAN_v1.md).
// Chạy: npx tsx thu_sang_tac/tao_hat_nhan.mts
// - "duyet" chỉ được đổi thành true khi anh Hải đã duyệt dòng đó trong chat (ghi ngày giờ vào HAT_NHAN_v1.md).
// - "tranh_nham": id khái niệm (lấy mô tả từ khai_niem.ts, dữ liệu anh đã duyệt) hoặc một dòng chữ thường.
//   Chỉ giám khảo 2 thấy phần này; người viết chỉ thấy câu hạt nhân.
import { writeFileSync } from 'node:fs'
import { KHAI_NIEM } from '../app_day_chuyen/src/du_lieu/khai_niem.ts'

import { HAT_NHAN as BANG, NGAY_DUYET } from '../app_day_chuyen/src/du_lieu/hat_nhan.ts'

const tim = (id: string) => KHAI_NIEM.find((k) => k.id === id)
const ra = BANG.map((d) => {
  const k = tim(d.kn)
  if (!k) throw new Error(`Không có khái niệm ${d.kn} trong khai_niem.ts`)
  const tranh = d.tranh_nham.map((t) => {
    const n = tim(t)
    return n ? `${n.ten}: ${n.mo_ta}` : t
  })
  return { kn: d.kn, ten_kn: k.ten, hat_nhan: d.hat_nhan, hop: d.hop, tranh_nham: tranh, duyet: d.duyet }
})
if (ra.length !== 25 || new Set(ra.map((r) => r.kn)).size !== 25) throw new Error('Bảng phải đủ 25 khái niệm, không trùng')
writeFileSync(new URL('./hat_nhan.json', import.meta.url), JSON.stringify({ nguon: 'Project: claude/HAT_NHAN_v1.md', ngay_duyet: NGAY_DUYET, bang: ra }, null, 1) + '\n')
console.log(`Ghi ${ra.length} hạt nhân, đã duyệt: ${ra.filter((r) => r.duyet).length}`)
