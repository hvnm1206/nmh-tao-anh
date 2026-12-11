// Tạo ảnh và giọng cho phép so sánh bằng API OpenAI (chạy trên GitHub Actions, khóa ở Secrets).
// Tệp đã có thì bỏ qua (không tốn tiền hai lần). Ghi nhật ký chi phí vào tai_san/nhat_ky.json.
import fs from 'node:fs'; import path from 'node:path';
const K = process.env.OPENAI_API_KEY; if (!K) throw new Error('thiếu OPENAI_API_KEY');
const D = process.argv[2] || '.'; const S = JSON.parse(fs.readFileSync(path.join(D, 'spec.json'), 'utf8')); const OUT = path.join(D, 'tai_san'); fs.mkdirSync(OUT, { recursive: true });
const nk = []; const H = { authorization: 'Bearer ' + K };
// 11/12: CHI=giong → chỉ đọc giọng (rẻ, để ĐO THẬT thời lượng phim trước); CHI=anh → chỉ vẽ ảnh (sau khi đo đạt ≤ 60 giây)
const CHI = process.env.CHI || '';
// Chọn mô hình theo danh sách thật của tài khoản (không đoán tên): ảnh = gpt-image mới nhất, giọng = *tts mới nhất.
const ds = (await (await fetch('https://api.openai.com/v1/models', { headers: H })).json()).data.map(m => m.id).sort();
console.log('mô hình ảnh/giọng có:', ds.filter(m => /image|tts/.test(m)).join(', '));
const uuTien = (re, loai) => ds.filter(m => re.test(m) && !loai.test(m)).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0];
const MA = process.env.MO_HINH_ANH || uuTien(/^gpt-image/, /mini|\d{4}-\d\d-\d\d/); const MG = process.env.MO_HINH_GIONG || uuTien(/tts/, /\d{4}-\d\d-\d\d|^tts-1/) || 'tts-1-hd';
console.log('dùng ảnh:', MA, '· giọng:', MG); if (!MA) throw new Error('tài khoản không có mô hình gpt-image');
for (const a of CHI === 'giong' ? [] : S.anh) {
  const f = path.join(OUT, a.ten + '.png'); if (fs.existsSync(f)) { console.log('có rồi', f); continue; }
  const prompt = S.phong_cach + '\n' + a.prompt; const t0 = Date.now(); let r;
  const tu = a.tu ? [].concat(a.tu) : []; const thieu = tu.filter(x => !fs.existsSync(path.join(OUT, x + '.png')));
  if (thieu.length) { console.error(a.ten, 'thiếu ảnh gốc', thieu.join(',')); process.exitCode = 1; continue; }
  if (tu.length) {
    const fd = new FormData(); fd.append('model', MA); fd.append('prompt', prompt); fd.append('size', a.size);
    fd.append('background', a.background); fd.append('quality', a.quality || 'medium');
    for (const x of tu) fd.append(tu.length > 1 ? 'image[]' : 'image', new Blob([fs.readFileSync(path.join(OUT, x + '.png'))], { type: 'image/png' }), x + '.png');
    r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: H, body: fd });
  } else {
    r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { ...H, 'content-type': 'application/json' },
      body: JSON.stringify({ model: MA, prompt, size: a.size, background: a.background, quality: a.quality || 'medium', output_format: 'png' }) });
  }
  const j = await r.json(); if (!r.ok) { console.error(a.ten, JSON.stringify(j).slice(0, 400)); process.exitCode = 1; continue; }
  fs.writeFileSync(f, Buffer.from(j.data[0].b64_json, 'base64'));
  nk.push({ loai: 'anh', ten: a.ten, giay: (Date.now() - t0) / 1000, usage: j.usage });
  console.log('tạo', f, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(j.usage));
}
// Giọng: vai có "google" → Google Cloud TTS (Chirp3-HD tiếng Việt, cách của Ngáo), khóa GOOGLE_TTS_KEY; vai cũ chỉ có "voice" → OpenAI.
const KG = process.env.GOOGLE_TTS_KEY;
for (const g of CHI === 'anh' ? [] : S.giong) {
  const f = path.join(OUT, g.ten + '.wav'); if (fs.existsSync(f)) continue; const t0 = Date.now();
  if (g.google) {
    if (!KG) { console.error(g.ten, 'thiếu GOOGLE_TTS_KEY'); process.exitCode = 1; continue; }
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KG },
      body: JSON.stringify({ input: { text: g.text }, voice: { languageCode: 'vi-VN', name: 'vi-VN-Chirp3-HD-' + g.google.giong },
        audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: 24000, speakingRate: g.google.toc_do ?? 1 } }) });
    const j = await r.json(); if (!r.ok) { console.error(g.ten, JSON.stringify(j).slice(0, 400)); process.exitCode = 1; continue; }
    fs.writeFileSync(f, Buffer.from(j.audioContent, 'base64'));
    nk.push({ loai: 'giong', nguon: 'google', ten: g.ten, ky_tu: g.text.length, giay: (Date.now() - t0) / 1000 });
  } else {
    const r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { ...H, 'content-type': 'application/json' },
      body: JSON.stringify({ model: MG, voice: g.voice, input: g.text, instructions: g.huong_dan, response_format: 'wav' }) });
    if (!r.ok) { console.error(g.ten, (await r.text()).slice(0, 300)); process.exitCode = 1; continue; }
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); nk.push({ loai: 'giong', ten: g.ten, ky_tu: g.text.length, giay: (Date.now() - t0) / 1000 });
  }
  console.log('giọng', f, g.google ? g.google.giong : g.voice);
}
const cu = fs.existsSync(path.join(OUT, 'nhat_ky.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'nhat_ky.json'))) : [];
fs.writeFileSync(path.join(OUT, 'nhat_ky.json'), JSON.stringify([...cu, ...nk], null, 1));
