// Biến từng ảnh cảnh thành đoạn video 5 giây bằng Seedance (BytePlus ModelArk). Đoạn đã có thì bỏ qua. Ghi token đã dùng.
import fs from 'node:fs';
const K0 = process.env.BYTEPLUS_API_KEY || ''; const K = K0.trim().replace(/^["']|["']$/g, '').replace(/^Bearer\s+/i, ''); if (!K) throw new Error('thiếu BYTEPLUS_API_KEY');
// Chỉ in hình dạng khóa (độ dài, có khoảng trắng/dấu nháy/xuống dòng), không in nội dung.
console.log('khóa: dài', K0.length, '→', K.length, '· có khoảng trắng trong', /\s/.test(K), '· có xuống dòng', /\n/.test(K0), '· dạng uuid', /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(K));
const BASE = process.env.ARK_BASE || 'https://ark.ap-southeast.bytepluses.com/api/v3';
const TAP = process.env.TAP || 'tap_ho'; const S = JSON.parse(fs.readFileSync(`${TAP}/video/spec_video.json`, 'utf8'));  // sổ token dùng chung: tap_ho/video/nhat_ky.json
const chi = (process.env.CHI || '').split(',').filter(Boolean); const H = { authorization: 'Bearer ' + K, 'content-type': 'application/json' };
// Liệt kê mô hình video tài khoản thấy được, để chọn đúng mã đã kích hoạt.
try { const m = await (await fetch(BASE + '/models', { headers: H })).json();
  const ds = (m.data || []).map(x => x.id).filter(x => /seedance/i.test(x)); console.log('mô hình seedance thấy được:', ds.join(', ') || JSON.stringify(m).slice(0, 300)); } catch (e) { console.log('không liệt kê được mô hình', e.message); }
// Chỉ dùng mô hình có token miễn phí (anh Hải: chỉ trong khung free). Chặn cứng khi tổng token đã dùng vượt TRAN.
const MO_HINH = [S.model]; const TRAN = 1970000;  // khung miễn phí 2.000.000; chừa ~30.000 an toàn (anh Hải 29/11: dùng nốt phần free)
const daDung = () => { const f = 'tap_ho/video/nhat_ky.json'; return (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : []).concat(nk).reduce((a, x) => a + (x.usage?.total_tokens || 0), 0); };
const nk = []; const ngu = ms => new Promise(r => setTimeout(r, ms));
async function mot(id, prompt) {
  const ra = `${TAP}/video/${id}.mp4`; if (fs.existsSync(ra)) return console.log('có rồi', id);
  if (daDung() + 50000 > TRAN) { console.error(id, 'DỪNG: sắp vượt khung token miễn phí', daDung()); process.exitCode = 1; return; }
  const img = 'data:image/png;base64,' + fs.readFileSync(`${TAP}/tai_san/${id}.png`).toString('base64');
  // Thử lần lượt các mô hình (rẻ trước); mô hình chưa kích hoạt thì sang mô hình sau. Kiểu tham số: cờ trong câu lệnh, hoặc trường riêng.
  let j, r, dung;
  for (const model of MO_HINH) {
    for (const kieu of ['co', 'truong']) {
      const body = kieu === 'co' ? { model, content: [{ type: 'text', text: prompt + ' ' + S.co }, { type: 'image_url', image_url: { url: img } }] }
        : { model, content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: img } }], resolution: '480p', duration: 5, ratio: '16:9' };
      r = await fetch(BASE + '/contents/generations/tasks', { method: 'POST', headers: H, body: JSON.stringify(body) }); j = await r.json();
      if (r.ok && j.id) { dung = model + ' (' + kieu + ')'; break; }
      console.error(id, model, kieu, r.status, JSON.stringify(j.error || j).slice(0, 300));
      if (j.error?.code === 'ModelNotOpen') break;
    }
    if (dung) break;
  }
  if (!dung) { process.exitCode = 1; return; }
  console.log(id, 'dùng', dung);
  const t0 = Date.now();
  for (;;) {
    await ngu(8000); const q = await (await fetch(BASE + '/contents/generations/tasks/' + j.id, { headers: H })).json();
    if (q.status === 'succeeded') {
      const v = await fetch(q.content.video_url); fs.writeFileSync(ra, Buffer.from(await v.arrayBuffer()));
      nk.push({ id, mo_hinh: dung, giay: (Date.now() - t0) / 1000, usage: q.usage }); console.log('XONG', id, ((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(q.usage)); return;
    }
    if (['failed', 'cancelled', 'expired'].includes(q.status)) { console.error(id, q.status, JSON.stringify(q.error || q).slice(0, 400)); process.exitCode = 1; return; }
    if (Date.now() - t0 > 600000) { console.error(id, 'quá 10 phút'); process.exitCode = 1; return; }
  }
}
const ds = Object.entries(S.canh).filter(([id]) => !chi.length || chi.includes(id));
for (let i = 0; i < ds.length; i += 4) await Promise.all(ds.slice(i, i + 4).map(([id, p]) => mot(id, p)));
const f = 'tap_ho/video/nhat_ky.json'; const cu = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : [];
fs.writeFileSync(f, JSON.stringify([...cu, ...nk], null, 1));
console.log('tổng token lần này', nk.reduce((s, x) => s + (x.usage?.total_tokens || x.usage?.completion_tokens || 0), 0));
