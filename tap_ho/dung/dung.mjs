// Dựng tập "Mệnh lệnh của vua Hổ": mỗi cảnh = 1 ảnh AI + chuyển động máy (đẩy, lia) + lớp hiệu ứng (mưa, bụi, ruồi, nắng)
// + chuyển cảnh mềm; giọng từng câu; cuối phim là thẻ quản trị. node dung.mjs <thư mục tài sản> <thư mục ra>
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const [TS, OUT] = process.argv.slice(2); fs.mkdirSync(OUT + '/a', { recursive: true });
const S = JSON.parse(fs.readFileSync(path.join(TS, '..', 'spec.json'), 'utf8'));
const dur = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
const TEN = { onyx: 'Vua Hổ' }; const AI = { l13: 'Cú', l14: 'Cú' };
// máy quay từng cảnh: [zoom đầu, zoom cuối, lệch x đầu, lệch x cuối, lệch y đầu, lệch y cuối] (lệch tính theo phần dư khung), hiệu ứng, nghỉ thêm
const MAY = {
  s01: [[1.0, 1.12, 0, .3, 0, -.2], 'nang', .8], s02: [[1.18, 1.02, 0, 0, -.4, .1], 'bui', 0], s03: [[1.05, 1.22, 0, 0, .2, -.2], 'rung', .2],
  s04: [[1.15, 1.05, -.3, .3, 0, 0], '', .3], s05: [[1.05, 1.18, .4, -.2, 0, 0], 'mua', 0], s06: [[1.2, 1.05, -.3, .2, -.2, 0], 'la', 0],
  s07: [[1.0, 1.15, .3, -.3, 0, 0], 'bui', .3], s08: [[1.12, 1.0, 0, 0, .2, 0], 'nang', .3], s09: [[1.0, 1.25, 0, 0, 0, .2], 'nong', 1.6],
  s10: [[1.25, 1.05, 0, .2, 0, 0], 'ruoi', .2], s11: [[1.05, 1.15, -.4, .4, 0, 0], 'bui', .4], s12: [[1.1, 1.3, 0, 0, 0, 0], 'rung', .1],
  s13: [[1.15, 1.05, .3, 0, 0, 0], '', .3], s14: [[1.05, 1.25, 0, 0, 0, 0], '', 1.4], s15: [[1.0, 1.12, 0, .2, .2, 0], 'nang', .5],
  s16: [[1.12, 1.0, 0, 0, 0, .1], 'nang', 1.2]
};
let t = 0; const canh = [], loi = [], am = [];
S.giong.filter(g => g.ten.startsWith('l')).forEach((g, i) => {
  const sid = 's' + g.ten.slice(1); const d = dur(path.join(TS, g.ten + '.wav')); const [m, hu, them] = MAY[sid];
  const bd = t, noi = bd + (i === 0 ? 2.2 : .3), kt = noi + d + .35 + them * .6;  // nhịp nhanh hơn (anh Hải: chậm, buồn ngủ)
  canh.push({ id: sid, bd, kt, m, hu }); loi.push({ bd: noi, kt: noi + d, text: g.text, ai: AI[g.ten] || TEN[g.voice] || '' });
  am.push([g.ten, noi]); fs.copyFileSync(path.join(TS, g.ten + '.wav'), OUT + '/a/' + g.ten + '.wav');
  fs.copyFileSync(path.join(TS, sid + '.png'), OUT + '/a/' + sid + '.png'); t = kt;
});
const finBd = t; const t1 = dur(path.join(TS, 't01.wav')), t2 = dur(path.join(TS, 't02.wav'));
const the = { bd: finBd, t1: finBd + 1.0, t2: finBd + 1.0 + t1 + 0.7 }; the.kt = the.t2 + t2 + 2.5;
for (const x of ['t01', 't02']) fs.copyFileSync(path.join(TS, x + '.wav'), OUT + '/a/' + x + '.wav');
am.push(['t01', the.t1], ['t02', the.t2]); const tong = the.kt;
// nhạc nền: hợp âm trầm tổng hợp, mờ vào/ra, nhỏ dưới giọng
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i',
  `aevalsrc='0.05*sin(2*PI*55*t)*(0.6+0.4*sin(2*PI*0.07*t))+0.035*sin(2*PI*82.4*t)*(0.6+0.4*sin(2*PI*0.05*t+1))+0.025*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*0.09*t+2))+0.012*sin(2*PI*164.8*t)*(0.5+0.5*sin(2*PI*0.11*t))':s=48000:d=${tong.toFixed(2)}`,
  '-af', `lowpass=f=900,afade=t=in:d=3,afade=t=out:st=${(tong - 4).toFixed(2)}:d=4`, OUT + '/a/nen.wav']);
const D = { tong, canh, loi, the };
fs.writeFileSync(OUT + '/index.html', `<!doctype html>
<html data-width="1920" data-height="1080" data-fps="24" data-background="#000"><head><meta charset="utf-8"><title>Mệnh lệnh của vua Hổ</title>
<style>body{margin:0;background:#000}canvas{position:absolute;inset:0}
#pd{position:absolute;left:50%;bottom:54px;transform:translateX(-50%);max-width:1500px;text-align:center;font:600 42px/1.3 Inter,sans-serif;color:#fff8e6;text-shadow:0 2px 8px #000,0 0 20px rgba(0,0,0,.7);padding:4px 20px}
#pd:empty{display:none}#pd em{font-style:normal;color:#f2c57c}
#td{position:absolute;left:0;right:0;top:400px;text-align:center;color:#f7e3bd;font-family:'Playfair Display',serif;opacity:0}
#td b{display:block;font-size:110px;font-weight:700;text-shadow:0 4px 24px rgba(0,0,0,.8)}#td i{display:block;font:500 28px Inter,sans-serif;letter-spacing:.3em;margin-top:14px;font-style:normal}
#the{position:absolute;inset:0;background:radial-gradient(ellipse at 30% 30%,#2a2016,#0d0a08 75%);opacity:0;color:#f4ead6;font-family:Inter,sans-serif}
#the .n{position:absolute;left:140px;top:120px;font-size:26px;letter-spacing:.25em;color:#d9a85c}
#the h1{position:absolute;left:136px;top:170px;margin:0;font:700 76px 'Playfair Display',serif;color:#fbe6bf;max-width:1650px;line-height:1.15}
#the .y{position:absolute;left:140px;top:430px;display:flex;gap:26px}
#the .y span{font-size:40px;font-weight:700;padding:18px 34px;border:2px solid rgba(242,197,124,.6);border-radius:14px;color:#f2c57c;opacity:0}
#the .h{position:absolute;left:140px;top:640px;font-size:52px;line-height:1.35;max-width:1640px;opacity:0}
#the .l{position:absolute;left:140px;bottom:90px;font-size:26px;letter-spacing:.2em;color:#a88b62}</style></head>
<body><main><section data-duration="${tong.toFixed(3)}"></section></main><canvas id="cv" width="1920" height="1080"></canvas>
<div id="td"><b>Mệnh lệnh của vua Hổ</b><i>NMH · NGỤ NGÔN QUẢN TRỊ</i></div>
<div id="the"><div class="n">THẺ QUẢN TRỊ · GIAO VIỆC (SMART)</div><h1>Mục tiêu mơ hồ thì mỗi người tự chọn thước đo dễ đạt nhất với mình</h1>
<div class="y"><span>Có con số</span><span>Có hạn chót</span><span>Có người kiểm</span></div>
<div class="h">Lệnh gần nhất anh giao, cấp dưới có thể hiểu theo mấy cách?</div><div class="l">NMH NGỤ NGÔN QUẢN TRỊ</div></div>
<div id="pd"></div>
<audio src="a/nen.wav" data-start="0"></audio>
${am.map(([f, s]) => `<audio src="a/${f}.wav" data-start="${s.toFixed(3)}"></audio>`).join('\n')}
<script>
const D = ${JSON.stringify(D)};
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (t, a, b) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); }, lp = (a, b, x) => a + (b - a) * x;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d'), I = {};
gm.wait(Promise.all(D.canh.map(c => new Promise((ok, er) => { const i = new Image(); i.onload = () => { I[c.id] = i; ok(); }; i.onerror = () => er(new Error(c.id)); i.src = 'a/' + c.id + '.png'; }))));
let seed = 1; const R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const HAT = Array.from({ length: 140 }, () => [R(), R(), R(), R()]);
function veCanh(c, t, a) {
  const q = sm(t, c.bd, c.kt + .4), [z0, z1, x0, x1, y0, y1] = c.m, z = lp(z0, z1, q), img = I[c.id];
  const k = Math.max(1920 / img.width, 1080 / img.height) * z, w = img.width * k, h = img.height * k;
  let dx = (1920 - w) / 2 + lp(x0, x1, q) * (w - 1920) / 2, dy = (1080 - h) / 2 + lp(y0, y1, q) * (h - 1080) / 2;
  if (c.hu === 'rung' && t > c.bd + .4) { const e = Math.max(0, 1 - (t - c.bd - .4) * .9); dx += Math.sin(t * 47) * 9 * e; dy += Math.cos(t * 53) * 6 * e; }
  ctx.globalAlpha = a; ctx.drawImage(img, dx, dy, w, h);
  ctx.save(); hieuUng(c.hu, t - c.bd); ctx.restore(); ctx.globalAlpha = 1;
}
function hieuUng(hu, s) {
  if (hu === 'mua') { ctx.strokeStyle = 'rgba(210,225,235,.35)'; ctx.lineWidth = 2; for (const [a, b] of HAT) { const x = (a * 2200 + s * 120) % 2200 - 140, y = (b * 1200 + s * 1400) % 1200 - 60; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 12, y + 46); ctx.stroke(); } }
  if (hu === 'bui' || hu === 'nong') for (const [a, b, c2, d] of HAT) { const x = (a * 1920 + s * (20 + c2 * 40)) % 1920, y = (b * 1080 - s * (8 + d * 20) + 1080) % 1080; ctx.fillStyle = hu === 'nong' ? 'rgba(255,190,120,.18)' : 'rgba(255,230,190,.22)'; ctx.beginPath(); ctx.arc(x, y, 1 + c2 * 2.5, 0, 7); ctx.fill(); }
  if (hu === 'la') for (const [a, b, c2] of HAT.slice(0, 26)) { const x = (a * 1920 + Math.sin(s * 2 + c2 * 9) * 40), y = (b * 1080 + s * (60 + c2 * 80)) % 1080; ctx.fillStyle = 'rgba(90,120,50,.7)'; ctx.beginPath(); ctx.ellipse(x, y, 9, 4, s * 2 + c2 * 6, 0, 7); ctx.fill(); }
  if (hu === 'ruoi') for (const [a, b, c2] of HAT.slice(0, 12)) { const x = 700 + a * 700 + Math.sin(s * (5 + c2 * 6) + a * 9) * 90, y = 300 + b * 500 + Math.cos(s * (4 + c2 * 5) + b * 9) * 70; ctx.fillStyle = 'rgba(15,12,10,.85)'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
  if (hu === 'nang') { const g = ctx.createRadialGradient(1500, 120, 0, 1500, 120, 1100); g.addColorStop(0, 'rgba(255,214,150,' + (.16 + .05 * Math.sin(s * .8)) + ')'); g.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080); }
  if (hu === 'nong') { ctx.fillStyle = 'rgba(255,120,40,' + (.06 + .03 * Math.sin(s * 3)) + ')'; ctx.fillRect(0, 0, 1920, 1080); }
}
const vg = ctx.createRadialGradient(960, 540, 420, 960, 540, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
const $ = id => document.getElementById(id), the = $('the'), sp = [...the.querySelectorAll('.y span')], hq = the.querySelector('.h');
gm.onFrame(t => {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080);
  const i = D.canh.findIndex(c => t >= c.bd && t < c.kt), c = D.canh[i];
  if (c) { veCanh(c, t, 1); const n = D.canh[i + 1], X = .45; if (n && t > c.kt - X) veCanh(n, t, sm(t, c.kt - X, c.kt)); }
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1920, 1080);
  const den = (1 - sm(t, 0, 1.2)) + sm(t, D.the.bd - .8, D.the.bd); ctx.fillStyle = 'rgba(0,0,0,' + cl(den) + ')'; ctx.fillRect(0, 0, 1920, 1080);
  $('td').style.opacity = sm(t, .6, 1.4) * (1 - sm(t, 2.6, 3.4));
  const th = sm(t, D.the.bd, D.the.bd + .8) * (1 - sm(t, D.tong - 1.2, D.tong)); the.style.opacity = th;
  sp.forEach((s, k) => s.style.opacity = sm(t, D.the.t1 + 2.5 + k * 1.1, D.the.t1 + 3 + k * 1.1)); hq.style.opacity = sm(t, D.the.t2 - .3, D.the.t2 + .3);
  const l = D.loi.find(l => t >= l.bd - .05 && t <= l.kt + .3); $('pd').innerHTML = l ? (l.ai ? '<em>' + l.ai + ':</em> ' : '') + l.text : '';
});
</script></body></html>`);
console.log('tong', tong.toFixed(1), 's · phim', finBd.toFixed(1), 's · thẻ', (tong - finBd).toFixed(1), 's');
