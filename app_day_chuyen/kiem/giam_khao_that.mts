// Kiểm THẬT giám khảo lời bình theo bộ luật LB 11/12 (tốn ~0,03 USD — chỉ chạy khi anh Hải đồng ý):
// lời bình đúng luật (11/12 là 3 việc; từ 17/12 phần đọc 2 câu) của P-025 phải ĐẠT, lời bình bịa chi tiết truyện phải TRƯỢT ở LB-02. Mã kiểm (LB-04, LB-07) cũng phải đạt với bản đúng.
import { readFileSync } from 'node:fs'
;(globalThis as any).Netlify = { env: { get: (k: string) => process.env[k] } }
const { chamLoiBinh, kiemLoiBinh } = await import('../netlify/lib/ai.mts')
const { tienGpt } = await import('../src/du_lieu/gia.ts')
const d = JSON.parse(readFileSync(new URL('../../thu_sang_tac/gk_p25.json', import.meta.url), 'utf8'))
let usd = 0, ok = true
for (const [ten, lb, can] of [['dung_v2', d.dung_v2, true], ['sai_v2', d.sai_v2, false]] as const) {
  const c = await chamLoiBinh(d.truyen, lb, 'Giúp người xem hiểu và áp dụng hiệu ứng người ngoài cuộc', 'nguoi_ngoai_cuoc')
  usd += tienGpt(c.usage)
  const ma = kiemLoiBinh(lb), dat = c.dat === can && (!can || ma.length === 0) && (can || c.cham.find((x: { ma: string; dat: boolean }) => x.ma === 'LB-02')?.dat === false); ok &&= dat
  console.log(`${dat ? 'ĐÚNG' : 'SAI '} | ${ten}: giám khảo dat=${c.dat} (cần ${can}) | mã kiểm: ${ma.join('; ') || 'đạt'} | ${c.nhan_xet}`)
}
console.log(`Chi phí ${usd.toFixed(4)} USD`); if (!ok) process.exit(1)
