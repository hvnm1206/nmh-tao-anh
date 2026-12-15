# Ca kiểm HÀNH VI Ngôi nhà quản trị trong phim (15/12, sau giám sát G-20261215-09: ca kiểm dò chữ để lọt lỗi).
# Dựng trang phim thật của một tập (dung_2d.py --chi-trang: chỉ tạo trang, không dựng video, 0 USD), mở trong Chromium
# với gm giả, cho chạy từng 0,1 giây, rồi TỰ TÍNH LẠI (không dùng hàm của trang) và đối chiếu với cái trang thật hiện:
#  1) bản đồ nhỏ đang hiện thì không được chạm hộp nhân vật / bong bóng, không được nằm trên nền có hình rõ nét;
#  2) có lúc bản đồ nhỏ hiện (không ẩn suốt phim);
#  3) nhà lớn: phóng ra ở đầu lời bình, các phần khác mờ đi + khoanh hiện, rồi tắt hẳn sau giu_giay + mo_giay;
#  4) vị trí bản đồ nhỏ / nhà lớn đúng so_lieu.nha_phim; 5) có nhãn "Truyện vừa xem: …".
# In một dòng JSON {"loi": [...]} — rỗng là đạt. Dùng: python3 kiem/trang_nha.py [thư mục tập]
import json, os, sys, subprocess, tempfile, threading, http.server, functools, re
GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TAP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(GOC, 'phim', 'P-029-d11a21')
SO = json.load(open(os.path.join(GOC, 'app_day_chuyen', 'src', 'du_lieu', 'so_lieu.json'), encoding='utf-8'))
NP, BD = SO['nha_phim'], SO['ban_doc']
loi = []
tmp = tempfile.mkdtemp(prefix='kiem_nha_')
r = subprocess.run(['python3', os.path.join(GOC, 'may_2d', 'dung_2d.py'), TAP, os.path.join(tmp, 'o.mp4'), '--chi-trang'], capture_output=True, text=True, timeout=600)
if r.returncode: print(json.dumps({'loi': ['dung_2d --chi-trang lỗi: ' + (r.stderr or r.stdout)[-400:]]}, ensure_ascii=False)); sys.exit(0)
OUT = next(os.path.join(tmp, d) for d in os.listdir(tmp) if os.path.isdir(os.path.join(tmp, d)) and os.path.exists(os.path.join(tmp, d, 'index.html')))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=OUT))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
kV = 1080 / 896
def san(r, doc):  # khung dọc → sân khấu (tính độc lập với trang)
    return (512 + r[0] / kV, BD['cat_y'] + (r[1] - BD['hinh_y']) / kV, r[2] / kV, r[3] / kV) if doc else tuple(r)
GM = """window.__anNV = false; window.__nvTen = null; window.__nvVe = [];
const di = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
  if (this.canvas.id === 'cv' && window.__nvTen && img && img.src && window.__nvTen.has(decodeURIComponent(img.src.split('/').pop()).replace(/\\.png$/, ''))) {
    const m = this.getTransform(); window.__nvVe.push([m.e, m.f, this.globalAlpha]); if (window.__anNV) return; }
  return di.call(this, img, ...a) };
window.__waits = []; window.__chu = []; window.gm = { wait(p) { __waits.push(p) }, onFrame(f) {} };
const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { __chu.push(String(t)); return ft.call(this, t, ...a) };"""
DO = """([t, nguong]) => { const N = window.__nha; N.KHUNG(t); const cv = document.getElementById('cv'), c = cv.getContext('2d');
  const r = N.R_NHO, x = Math.round(r.x), y = Math.round(r.y), w = Math.round(r.w), h = Math.round(r.h), d = c.getImageData(x, y, w, h).data;
  let n = 0, ro = 0; const L = (i) => .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2];
  for (let j = 0; j + 2 < h; j++) for (let i = 0; i + 2 < w; i++) { const p = (j * w + i) * 4; n++; if (Math.abs(L(p + 8) - L(p)) + Math.abs(L(p + 2 * w * 4) - L(p)) > 40) ro++; }
  const st = (k) => { const e = N.NHA_CV[k]; return { a: +e.style.opacity, x: parseFloat(e.style.left), y: parseFloat(e.style.top), w: parseFloat(e.style.width), h: parseFloat(e.style.height) } };
  const hop = []; const bb = document.getElementById('bb'), bo = +getComputedStyle(bb).opacity;
  if (bo > .3) { const q = bb.getBoundingClientRect(); hop.push([q.left, q.top, q.right, q.bottom, 1, 'bong bóng']) }
  if (N.D.canh.some((c) => c.kieu === 'tranh' && t >= c.bd && t < c.kt)) hop.push([0, 0, 1920, 1080, 1, 'cảnh tranh'])
  const x6 = x - 6, y6 = y - 6, w6 = w + 12, h6 = h + 12, co = c.getImageData(x6, y6, w6, h6).data; window.__anNV = true; N.KHUNG(t); window.__anNV = false;
  const ko = c.getImageData(x6, y6, w6, h6).data; let nv = 0; for (let i = 0; i < co.length; i += 4) if (Math.abs(co[i] - ko[i]) + Math.abs(co[i + 1] - ko[i + 1]) + Math.abs(co[i + 2] - ko[i + 2]) > 60) nv++;
  if (nv > 30) hop.push([x6, y6, x6 + w6, y6 + h6, 1, `nhân vật (${nv} điểm ảnh trong ô)`]); N.KHUNG(t);
  return { hop, ro: ro / n, nho: st('nho'), lon: st('lon'), mo: st('mo'), khoanh: st('khoanh') }; }"""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    for trang, doc in (('index_doc.html', True), ('index.html', False)):
        ten = 'bản dọc' if doc else 'bản ngang'
        pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.add_init_script(GM)
        pg.on('pageerror', lambda e: loi.append(f'{ten}: lỗi trang {e}'))
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/{trang}'); pg.wait_for_function('window.__nha && window.__waits.length >= 3', timeout=30000)
        pg.evaluate('Promise.all(window.__waits)')
        pg.evaluate("() => { const t = new Set(); for (const v of Object.values(window.__nha.D.nv)) for (const bs of Object.values(v)) for (const x of bs) if (typeof x === 'string') t.add(x); window.__nvTen = t }")
        D = pg.evaluate('window.__nha.D'); bd = D['the']['bd'] if D['the'].get('bd', 1e6) < 1e5 else None
        en, el = san(NP['nho_doc' if doc else 'nho_ngang'], doc), san(NP['lon_doc' if doc else 'lon_ngang'], doc)
        co_hien, xau = 0, []
        for i in range(int(D['tong'] * 10)):
            t = i / 10; k = pg.evaluate(DO, [t, NP['nen_ro']]); a = k['nho']['a']
            if abs(k['nho']['x'] - en[0]) > .5 or abs(k['nho']['y'] - en[1]) > .5 or abs(k['nho']['w'] - en[2]) > .5: xau.append(f'{t}s vị trí bản đồ nhỏ {k["nho"]} khác so_lieu {en}')
            if a > .01:
                co_hien += a > .99
                cham = [h for h in k['hop'] if h[4] > .3 and h[0] < en[0] + en[2] and h[2] > en[0] and h[1] < en[1] + en[3] and h[3] > en[1]]
                if cham: xau.append(f'{t}s bản đồ nhỏ hiện ({a:.2f}) mà chạm {cham[0][5]} {[round(v) for v in cham[0][:4]]}')
                if k['ro'] > NP['nen_ro']: xau.append(f'{t}s bản đồ nhỏ hiện ({a:.2f}) trên nền rõ nét {k["ro"]:.3f}')
        if not co_hien: xau.append('bản đồ nhỏ không hiện rõ lúc nào trước/ngoài lời bình')
        if bd is not None:
            g = pg.evaluate(DO, [bd + NP['mo_giay'] + .05, 0])
            if g['lon']['a'] + g['mo']['a'] < .9 or abs(g['lon']['x'] - el[0]) > 1 or abs(g['lon']['w'] - el[2]) > 1: xau.append(f'nhà lớn không phóng đúng chỗ/không hiện sau mo_giay: {g["lon"]} cần {el}')
            g = pg.evaluate(DO, [bd + NP['khoanh_giay'] + .6, 0])
            if g['mo']['a'] < .5 or g['lon']['a'] > .5: xau.append(f'các phần khác không mờ đi lúc khoanh: lon {g["lon"]["a"]}, mo {g["mo"]["a"]}')
            if g['khoanh']['a'] < .5: xau.append(f'không thấy vòng khoanh: {g["khoanh"]["a"]}')
            for dt in (NP['giu_giay'] + NP['mo_giay'] + .05, NP['giu_giay'] + NP['mo_giay'] + 2):
                g = pg.evaluate(DO, [bd + dt, 0])
                if max(g['lon']['a'], g['mo']['a'], g['khoanh']['a']) > .01: xau.append(f'nhà lớn còn hiện ở {bd + dt:.1f}s (quá giu_giay + mo_giay)')
        if bd is not None:  # 'mo' phải thật sự mờ các phần khác: tổng độ đậm nét vẽ (tối × alpha, giấy có nền) của canvas mờ phải nhỏ hơn rõ canvas lớn
            am = pg.evaluate("() => { const s = (k) => { const c = window.__nha.NHA_CV[k], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += (255 - (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2])) * d[i + 3] / 255; return t }; return [s('lon'), s('mo')] }")
            if not am[0] or am[1] > .85 * am[0]: xau.append(f'bản "mờ các phần khác" không mờ hơn bản lớn (đậm {am[1]:.0f} so với {am[0]:.0f})')
        # phép đo nền rõ (hai tập thật hiện chưa có lúc nào nền rõ mà không có nhân vật che sẵn, nên kiểm trực tiếp): sọc đậm → phải ẩn, nền trơn → không ẩn
        nr = pg.evaluate("() => { const N = window.__nha, c = document.getElementById('cv').getContext('2d'), r = N.R_NHO; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);"
                         " c.fillStyle = '#f3ead8'; c.fillRect(r.x, r.y, r.w, r.h); const tron = N.nhaNenRo();"
                         " c.fillStyle = '#222'; for (let x = r.x; x < r.x + r.w; x += 8) c.fillRect(x, r.y, 3, r.h); const soc = N.nhaNenRo(); c.restore(); return [tron, soc] }")
        if nr != [False, True]: xau.append(f'phép đo nền rõ sai: nền trơn → {nr[0]} (cần false), nền sọc → {nr[1]} (cần true)')
        dung = pg.evaluate("""() => { const N = window.__nha, r = N.R_NHO, goc = { ...r }, kq = []; const bb = document.getElementById('bb');
          const thu = (ten, t, x, y) => { Object.assign(r, { x, y }); N.nhaTruoc(); N.KHUNG(t); kq.push([ten, t, +N.NHA_CV.nho.style.opacity]); };
          for (let i = 0; i < N.D.tong * 10 && kq.length < 1; i++) { const t = i / 10; N.KHUNG(t); if (+getComputedStyle(bb).opacity > .9) { const q = bb.getBoundingClientRect(); thu('bong bóng', t, q.left + 10, q.top + 5) } }
          for (let i = 0; i < N.D.tong * 10 && kq.length < 2; i++) { const t = (i + .5) / 10; if (N.D.canh.some((c) => c.kieu === 'tranh' && t >= c.bd && t < c.kt)) continue; window.__nvVe.length = 0; N.KHUNG(t);
            const v = window.__nvVe.find((p) => p[2] > .9 && p[0] > 300 && p[0] < 1600 && p[1] > 400); if (v) thu('nhân vật', t, v[0] - r.w / 2, v[1] - r.h - 40) }
          Object.assign(r, goc); N.nhaTruoc(); return kq }""")
        if not doc and not any(d[0] == 'bong bóng' for d in dung): xau.append('ca dựng sẵn: không tìm được lúc có bong bóng để thử')
        if not any(d[0] == 'nhân vật' for d in dung): xau.append('ca dựng sẵn: không tìm được lúc có nhân vật để thử')
        for ten_, t_, a_ in dung:
            if a_ > .01: xau.append(f'ca dựng sẵn: dời bản đồ nhỏ đè lên {ten_} lúc {t_:.1f}s mà bản đồ vẫn hiện ({a_:.2f})')
        chu = pg.evaluate('window.__chu')
        kn = (D['the'].get('khai_niem') or ''); nhan = 'Truyện vừa xem: ' + kn[:1].upper() + kn[1:]
        if bd is not None and (not kn or nhan not in chu): xau.append(f'thiếu nhãn đúng tên truyện "{nhan}"')
        loi += [f'{ten}: {x}' for x in xau[:6]] + ([f'{ten}: … và {len(xau) - 6} lỗi nữa'] if len(xau) > 6 else [])
        pg.close()
    b.close()
srv.shutdown()
print(json.dumps({'loi': loi, 'tap': os.path.basename(TAP)}, ensure_ascii=False))
