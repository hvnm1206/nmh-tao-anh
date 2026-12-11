// Kiểm THẬT giám khảo lời bình (tốn ~0,03 USD): lời bình đúng của P-025 phải ĐẠT, lời bình bịa chi tiết truyện phải TRƯỢT.
import { readFileSync } from 'node:fs'
;(globalThis as any).Netlify = { env: { get: (k: string) => process.env[k] } }
const { chamLoiBinh } = await import('../netlify/lib/ai.mts')
const d = JSON.parse(readFileSync(new URL('../../thu_sang_tac/gk_p25.json', import.meta.url), 'utf8'))
let usd = 0, ok = true
for (const [ten, lb, can] of [['dung', d.dung, true], ['sai', d.sai, false]] as const) {
  const c = await chamLoiBinh(d.truyen, lb, 'Giúp người xem hiểu và áp dụng hiệu ứng người ngoài cuộc')
  usd += (c.usage.input_tokens * 2 + c.usage.output_tokens * 10) / 1e6
  const dat = c.dat === can; ok &&= dat
  console.log(`${dat ? 'ĐÚNG' : 'SAI '} | ${ten}: giám khảo cho dat=${c.dat} (cần ${can}) | ${c.nhan_xet}`)
}
console.log(`Chi phí ${usd.toFixed(4)} USD`); if (!ok) process.exit(1)
