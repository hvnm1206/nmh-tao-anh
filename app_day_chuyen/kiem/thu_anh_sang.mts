// 27/12 THỬ bộ luật ánh sáng mới (anh Hải đồng ý ~0,25–0,35 USD): chạy PHÂN CẢNH THẬT theo luật mới cho 2 truyện
// (Vua và con khỉ — truyện ban ngày từng ra tối/xỉn; Cú dẫn đường — truyện đêm), rồi chọn 4 ảnh để vẽ:
// khỉ: 2 tranh (đúng đoạn từng tối: ong đậu lên vua, khỉ chém) + 1 nền cảnh nv; cú: 1 tranh đêm.
// Ghi phim/THU-SANG-27/{spec.json, kich_ban.json, phan_canh_*.json}; vẽ bằng tao_tai_san.mjs ở bước sau của workflow.
import fs from 'node:fs'
;(globalThis as any).Netlify = { env: { get: (k: string) => process.env[k] } }
const { phanCanh, doiSangKichBan, moTaThuVien } = await import('../netlify/lib/ai.mts')
const { tienGpt } = await import('../src/du_lieu/gia.ts')
const GOC = new URL('../../', import.meta.url).pathname
const RA = GOC + 'phim/THU-SANG-27'
fs.mkdirSync(RA + '/tai_san', { recursive: true })

const banChu = (k: any) => Object.values(k.loi).map((l: any) => (l.ai === 'ke' ? l.chu : '– ' + l.chu)).join('\n')
let usd = 0, loi: string[] = []
const anh: any[] = []
let phong = ''
const kb: any = { ten: 'THU-SANG-27', kho_doc: true, toc_do: 1, moc: '', nv: {}, loi: {}, canh: [], the: {} }
const CAM = /\b(shade|shaded|shadow|shadows|dappled|dusk|dim|murky|gloom|late light|filtered)\b/i

for (const [thu, ten, chu_de] of [['P-043-0b9715', 'Vua và con khỉ cận vệ', 'Lòng trung thành không thay được năng lực phán đoán'], ['P-019-b62aba', 'Cú dẫn đường', 'Cách dẫn dắt hợp lúc này có thể hỏng lúc khác']] as const) {
  const kCu = JSON.parse(fs.readFileSync(`${GOC}phim/${thu}/kich_ban.json`, 'utf8'))
  const { pc, usage } = await phanCanh({ ten, chu_de, nguon: 'thử', vai: 'người kể', ban_chu: banChu(kCu) }, moTaThuVien())
  usd += tienGpt(usage)
  fs.writeFileSync(`${RA}/phan_canh_${thu}.json`, JSON.stringify(pc, null, 1))
  const { kich_ban, spec } = doiSangKichBan(pc, ten)
  phong = spec.phong_cach
  console.log(`\n== ${ten}: anh_sang tranh = ${pc.canh.filter((c: any) => c.kieu === 'tranh').map((c: any) => c.anh_sang).join(',')} · bối cảnh = ${pc.boi_canh.map((b: any) => b.ten + ':' + b.anh_sang).join(', ')}`)
  for (const c of pc.canh.filter((c: any) => c.kieu === 'tranh')) { const m = c.mo_ta_anh.match(CAM); if (m) loi.push(`${ten}: mo_ta_anh còn tả ánh sáng/bóng ("${m[0]}")`); console.log(`  [${c.anh_sang}] ${c.mo_ta_anh}`) }
  for (const b of pc.boi_canh) { const m = b.mo_ta.match(CAM); if (m) loi.push(`${ten}: bối cảnh ${b.ten} còn tả bóng ("${m[0]}")`) }
  // chọn ảnh vẽ thử
  const tranhCua = (cau: string) => kich_ban.canh.find((c: any) => c.kieu === 'tranh' && c.loi.some((m: string) => kich_ban.loi[m]?.chu.includes(cau)))
  let chon: any[] = []
  if (thu === 'P-043-0b9715') {
    const t1 = tranhCua('ong bay'), t2 = tranhCua('chém')
    const nvCanh = kich_ban.canh.find((c: any) => c.kieu === 'nv' && c.loi.some((m: string) => kich_ban.loi[m]?.chu.includes('chợp mắt'))) ?? kich_ban.canh.find((c: any) => c.kieu === 'nv')
    chon = [t1?.anh, t2?.anh, nvCanh?.nen].filter(Boolean)
    if (chon.length < 3) loi.push(`khỉ: chỉ tìm được ${chon.length}/3 ảnh để thử`)
  } else {
    const d = kich_ban.canh.find((c: any) => c.kieu === 'tranh' && c.anh_sang === 'dem')
    if (!d) loi.push('cú: truyện đêm mà không có cảnh tranh nào anh_sang = "dem"')
    chon = [d?.anh].filter(Boolean)
  }
  const tienTo = thu === 'P-043-0b9715' ? 'khi_' : 'cu_'
  for (const ma of chon) {
    const a = spec.anh.find((x: any) => x.ten === ma)
    if (!a) continue
    const b = { ...a, ten: tienTo + a.ten }
    // nhân vật tham chiếu: truyện khỉ dùng lại đúng ảnh nhân vật đã vẽ (vua, khi, hau); không có thì vẽ không tham chiếu
    if (b.tu) {
      const tu = [].concat(b.tu).filter((x: string) => thu === 'P-043-0b9715' && fs.existsSync(`${GOC}phim/${thu}/tai_san/${x}.png`))
      for (const x of tu) fs.copyFileSync(`${GOC}phim/${thu}/tai_san/${x}.png`, `${RA}/tai_san/${x}.png`)
      if (tu.length) b.tu = tu; else delete b.tu
    }
    anh.push(b)
  }
}
fs.writeFileSync(RA + '/kich_ban.json', JSON.stringify(kb))
fs.writeFileSync(RA + '/spec.json', JSON.stringify({ phong_cach: phong, anh }, null, 1))
console.log(`\nẢnh sẽ vẽ (${anh.length}): ${anh.map((a) => a.ten + (a.anh_sang ? '[' + a.anh_sang + ']' : '')).join(', ')}`)
console.log(`Chi phí phân cảnh: ${usd.toFixed(4)} USD`)
if (loi.length) { console.log('LỖI LUẬT:\n- ' + loi.join('\n- ')); process.exitCode = 1 }
