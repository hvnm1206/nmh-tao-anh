// Tạo ảnh và giọng cho phép so sánh bằng API OpenAI (chạy trên GitHub Actions, khóa ở Secrets).
// Tệp đã có thì bỏ qua (không tốn tiền hai lần). Ghi nhật ký chi phí vào tai_san/nhat_ky.json.
import fs from 'node:fs'; import path from 'node:path';
const K = process.env.OPENAI_API_KEY; if (!K) throw new Error('thiếu OPENAI_API_KEY');
const S = JSON.parse(fs.readFileSync('spec.json', 'utf8')); const OUT = 'tai_san'; fs.mkdirSync(OUT, { recursive: true });
const nk = []; const H = { authorization: 'Bearer ' + K };
for (const a of S.anh) {
  const f = path.join(OUT, a.ten + '.png'); if (fs.existsSync(f)) { console.log('có rồi', f); continue; }
  const prompt = S.phong_cach + '\n' + a.prompt; const t0 = Date.now(); let r;
  if (a.tu) {
    const fd = new FormData(); fd.append('model', 'gpt-image-1'); fd.append('prompt', prompt); fd.append('size', a.size);
    fd.append('background', a.background); fd.append('quality', 'medium'); fd.append('input_fidelity', 'high');
    fd.append('image', new Blob([fs.readFileSync(path.join(OUT, a.tu + '.png'))], { type: 'image/png' }), a.tu + '.png');
    r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: H, body: fd });
  } else {
    r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { ...H, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-1', prompt, size: a.size, background: a.background, quality: 'medium', output_format: 'png' }) });
  }
  const j = await r.json(); if (!r.ok) { console.error(a.ten, JSON.stringify(j).slice(0, 400)); process.exitCode = 1; continue; }
  fs.writeFileSync(f, Buffer.from(j.data[0].b64_json, 'base64'));
  nk.push({ loai: 'anh', ten: a.ten, giay: (Date.now() - t0) / 1000, usage: j.usage });
  console.log('tạo', f, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(j.usage));
}
for (const g of S.giong) {
  const f = path.join(OUT, g.ten + '.wav'); if (fs.existsSync(f)) continue; const t0 = Date.now();
  const r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { ...H, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: g.voice, input: g.text, instructions: g.huong_dan, response_format: 'wav' }) });
  if (!r.ok) { console.error(g.ten, (await r.text()).slice(0, 300)); process.exitCode = 1; continue; }
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); nk.push({ loai: 'giong', ten: g.ten, ky_tu: g.text.length, giay: (Date.now() - t0) / 1000 });
  console.log('giọng', f);
}
const cu = fs.existsSync(path.join(OUT, 'nhat_ky.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'nhat_ky.json'))) : [];
fs.writeFileSync(path.join(OUT, 'nhat_ky.json'), JSON.stringify([...cu, ...nk], null, 1));
