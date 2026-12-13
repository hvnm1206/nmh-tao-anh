// Thử thật máy nghiên cứu Động cơ B bằng ĐÚNG mã của app (netlify/lib/nghien_cuu.mts) — 13/12, anh duyệt ~0,9 USD cho 3 hiện tượng.
import fs from 'node:fs'
;(globalThis as any).Netlify = { env: { get: (k: string) => process.env[k] } }
const { nghienCuu } = await import('../app_day_chuyen/netlify/lib/nghien_cuu.mts')
const CHU_DE = (process.env.CHU_DE || '').split('||').map((x) => x.trim()).filter(Boolean)
const ra: any[] = []
let tong = 0
for (const [i, c] of CHU_DE.entries()) {
  try { const k = await nghienCuu(c, `THU-${i + 1}`, process.env.OPENAI_API_KEY!); tong += k.usd; ra.push(k); console.log(`${c}: ${k.usd} USD, ${k.so_lan_tim} lần tìm, ${k.tong_diem}/100, đạt=${k.dat}, ${k.hat_nhan.length} hạt nhân, ${k.giay}s`) }
  catch (e) { ra.push({ dau_vao: c, loi: (e as Error).message }); console.log(c, 'LỖI', (e as Error).message) }
  if (tong > 1.0) { console.log('Dừng: vượt 1 USD'); break }
}
fs.writeFileSync('thu_tim_web/ket_qua_nc.json', JSON.stringify(ra, null, 1))
console.log('TỔNG', tong.toFixed(4), 'USD')
