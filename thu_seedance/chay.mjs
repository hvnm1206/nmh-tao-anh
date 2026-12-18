// Thử Seedance image-to-video ngoài dây chuyền (17/12). Chỉ dùng token miễn phí; chặn khi vượt trần.
import fs from 'node:fs';
const K = (process.env.BYTEPLUS_API_KEY || '').trim().replace(/^["']|["']$/g, '').replace(/^Bearer\s+/i, '');
if (!K) throw new Error('thiếu BYTEPLUS_API_KEY');
const BASE = 'https://ark.ap-southeast.bytepluses.com/api/v3', H = { authorization: 'Bearer ' + K, 'content-type': 'application/json' };
const C = JSON.parse(fs.readFileSync('thu_seedance/chay.json', 'utf8')); fs.mkdirSync('thu_seedance/ra', { recursive: true });
const m = await (await fetch(BASE + '/models', { headers: H })).json();
const ds = (m.data || []).map(x => x.id).filter(x => /seedance/i.test(x)); console.log('seedance thấy được:', ds.join(', '));
const model = ds.find(x => new RegExp(C.dong_mau).test(x)); if (!model) throw new Error('không thấy mô hình ' + C.dong_mau);
console.log('dùng', model);
const nk = []; let tong = 0; const ngu = ms => new Promise(r => setTimeout(r, ms));
async function mot(id, pv) {
  const prompt = typeof pv === 'string' ? pv : pv.p, co = typeof pv === 'string' ? C.co : pv.co;
  const ra = `thu_seedance/ra/${id}.mp4`; if (fs.existsSync(ra)) return;
  if (tong > C.tran_token) return console.error(id, 'DỪNG: chạm trần token');
  const img = 'data:image/png;base64,' + fs.readFileSync(`thu_seedance/vao/${id}.png`).toString('base64');
  const r = await fetch(BASE + '/contents/generations/tasks', { method: 'POST', headers: H, body: JSON.stringify({ model, content: [{ type: 'text', text: prompt + ' ' + co }, { type: 'image_url', image_url: { url: img } }] }) });
  const j = await r.json(); if (!r.ok || !j.id) { console.error(id, r.status, JSON.stringify(j).slice(0, 400)); process.exitCode = 1; return; }
  const t0 = Date.now();
  for (;;) {
    await ngu(8000); const q = await (await fetch(BASE + '/contents/generations/tasks/' + j.id, { headers: H })).json();
    if (q.status === 'succeeded') { fs.writeFileSync(ra, Buffer.from(await (await fetch(q.content.video_url)).arrayBuffer()));
      tong += q.usage?.total_tokens || 0; nk.push({ id, model, giay: (Date.now() - t0) / 1000, usage: q.usage }); console.log('XONG', id, JSON.stringify(q.usage)); return; }
    if (['failed', 'cancelled', 'expired'].includes(q.status)) { console.error(id, q.status, JSON.stringify(q.error || q).slice(0, 400)); process.exitCode = 1; return; }
    if (Date.now() - t0 > 900000) { console.error(id, 'quá 15 phút'); process.exitCode = 1; return; }
  }
}
for (const [id, p] of Object.entries(C.canh)) await mot(id, p);
fs.writeFileSync('thu_seedance/ra/nhat_ky.json', JSON.stringify(nk, null, 1)); console.log('tổng token', tong);
