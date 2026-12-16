# Máy dựng phim hoạt hình 2D phẳng từ kịch bản dạng dữ liệu (kich_ban.json).
# Cảnh "nv": nhân vật đứng trên nền, miệng mở/đóng theo độ to giọng, chớp mắt, đổi biểu cảm, bong bóng thoại, máy quay theo người nói.
# Cảnh "tranh": một ảnh cảnh, máy quay trượt/đẩy chậm, lời kể thành phụ đề.
# Dùng: python3 dung_2d.py <thư mục tập> <tệp mp4 ra> [--chi-trang]
import json, os, shutil, subprocess, sys, wave, numpy as np

TAP, RA = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
GM = os.environ.get('GIVEMOTION', '/home/claude/goc/may_phim/cong_cu/givemotion/src/cli.js')
DAY = os.path.dirname(os.path.abspath(__file__)); FPS = 24
# Một nguồn số liệu (11/12): khoảng nghỉ, khung dọc… đọc từ app_day_chuyen/src/du_lieu/so_lieu.json — app ước thời lượng bằng đúng các số này
SO = json.load(open(os.path.join(DAY, '..', 'app_day_chuyen', 'src', 'du_lieu', 'so_lieu.json'), encoding='utf-8'))
NGHI, BD = SO['doc']['nghi'], SO['ban_doc']
K = json.load(open(os.path.join(TAP, 'kich_ban.json'), encoding='utf-8'))
# 16/12 DỌC GỐC (kich_ban.kho_doc, so_lieu.ban_doc.goc): tranh/nền vẽ khổ dọc; trang dọc cao goc.cat_y + goc.cat_cao, khung cắt 896 × goc.cat_cao
# phóng thẳng 1080×1920 (hinh_y = 0) — kín khung, không dải lót. Phim cũ (không kho_doc) giữ nguyên số cũ.
DG = bool(K.get('kho_doc'))
if DG: BD = dict(BD, cat_y=BD['goc']['cat_y'], cat_cao=BD['goc']['cat_cao'], hinh_y=0)
CAO_DOC = BD['cat_y'] + BD['cat_cao'] if DG else 1080  # chiều cao trang bản dọc (sân khấu kéo dài xuống dưới; bản ngang vẫn 1080)
TS = os.path.join(TAP, 'tai_san'); OUT = RA + '.dung'; shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT + '/a')

def chay(*a, han=300):
    # 12/12: trên máy GitHub, bước sau dựng hình đôi khi treo không in gì (11/12 09:05, 12/12 00:03, 12/12 08:20 P-028).
    # ffmpeg mặc định đọc stdin để nhận phím lệnh; tiến trình chạy nền với stdin là ống mở có thể kẹt. Gốc: tắt hẳn stdin (-nostdin, DEVNULL).
    # Thêm hạn giờ + in rõ lệnh nào để nếu còn treo thì biết ngay chỗ, và chạy lại một lần (không tốn tiền).
    import time
    if a and a[0] == 'ffmpeg' and '-nostdin' not in a: a = (a[0], '-nostdin') + tuple(a[1:])
    for lan in (1, 2):
        bd = time.time()
        try:
            subprocess.run(a, check=True, stdin=subprocess.DEVNULL, timeout=han); print(f'{a[0]} xong sau {time.time() - bd:.0f} s', flush=True); return
        except subprocess.TimeoutExpired:
            print(f'{a[0]} TREO quá {han} s (lần {lan}): {" ".join(map(str, a))[:300]}', flush=True)
    raise SystemExit(f'{a[0]} treo hai lần')

SPEC = json.load(open(os.path.join(TAP, 'spec.json'), encoding='utf-8')) if os.path.exists(os.path.join(TAP, 'spec.json')) else {}

def f0_cau(path):  # cao độ (Hz) từng khung có tiếng của một tệp giọng
    x = np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', '24000', '-f', 's16le', '-'], capture_output=True, check=True, stdin=subprocess.DEVNULL, timeout=120).stdout, np.int16).astype(float)
    sr, n, o = 24000, 1024, []
    for i in range(0, len(x) - n, n // 2):
        s = x[i:i + n]
        if np.sqrt(np.mean(s ** 2)) < 800: continue
        s = s - s.mean(); c = np.correlate(s, s, 'full')[n - 1:]; lo, hi = sr // 450, sr // 65; k = lo + np.argmax(c[lo:hi])
        if c[k] > 0.4 * c[0]: o.append(sr / k)
    return o

# Mỗi vai: đo cao độ thật trên chính các câu của tập, chỉnh cho trúng cao độ mục tiêu (hz) của vai → các vai cách nhau đúng như đã phân.
CAO, TEMPO, HZ = {}, {}, {}
CACH = 1.16  # hai vai (kể cả người kể) phải lệch cao độ ít nhất 16%
vai = {}
for g in SPEC.get('giong', []):
    if g.get('google'): vai.setdefault(g.get('ai', g['ten']), []).append(g)
goc = {ai: (float(np.median(x)) if (x := [h for g in ds for h in f0_cau(f'{TS}/{g["ten"]}.wav')]) else 0) for ai, ds in vai.items()}
# vai không có mục tiêu (người kể, lời bình) giữ nguyên; vai có mục tiêu: lấy mục tiêu, nếu sát vai đã đặt thì dời dần ra xa
for ai, ds in sorted(vai.items(), key=lambda x: bool(x[1][0]['google'].get('hz'))):
    gc = ds[0]['google']; muc = gc.get('hz'); g0 = goc[ai]
    if muc and g0:
        dat = [h for a2, h in HZ.items() if a2 != 'loi_binh']
        xa = lambda hz: all(max(h, hz) / min(h, hz) >= CACH for h in dat)
        ke = HZ.get('ke', muc); thu = [1, 1 / 1.08, 1.08, 1 / 1.16, 1.16, 1 / 1.25, 1.25, 1 / 1.35, 1.35]
        if muc > ke: thu = [1 / k for k in thu]  # vai cao hơn người kể thì ưu tiên dời lên, thấp hơn thì dời xuống
        hop = [muc * k for k in thu if 0.88 <= muc * k / g0 <= 1.4]
        hz = next((x for x in hop if xa(x)), hop[0] if hop else muc)
        cd = min(1.4, max(0.88, hz / g0))
    else:
        cd = 1 if muc else gc.get('cao_do', 1)
    for g in ds:
        CAO[g['ten']] = cd; TEMPO[g['ten']] = 1 / (gc.get('toc_do', 1) * cd) if muc and g0 else 1
    HZ[ai] = round(g0 * cd)
    print(f'giọng {ai}: {gc["giong"]} gốc {g0:.0f} Hz → {HZ[ai]} Hz (mục tiêu {muc or "-"}), cao độ ×{cd:.2f}')
h = sorted(((a, v) for a, v in HZ.items() if v > 0), key=lambda x: x[1])  # vai không đo được cao độ (câu quá ngắn như 'Hừm…') thì bỏ khỏi phép kiểm, tránh chia cho 0
gan = [(a, b, round(hb / ha, 2)) for (a, ha), (b, hb) in zip(h, h[1:]) if a != 'loi_binh' and b != 'loi_binh' and hb / ha < CACH - 0.01]
print('KIỂM PHÂN BIỆT GIỌNG:', 'đạt' if not gan else f'CẢNH BÁO các vai gần nhau {gan}')

def giong(ten):  # cắt lặng đầu/cuối, đổi cao độ theo vai (giữ nhịp nói), chỉnh tốc độ nếu kịch bản yêu cầu, chuẩn độ to; trả (thời lượng, chuỗi miệng mở theo khung)
    w = f'{OUT}/a/{ten}.wav'; cd = CAO.get(ten, 1); tp = TEMPO.get(ten, 1) * K.get('toc_do', 1.3)
    cat = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
    af = ['aresample=24000', cat] + ([f'asetrate={round(24000 * cd)}', 'aresample=24000'] if abs(cd - 1) > 0.01 else []) + ([f'atempo={tp:.3f}'] if abs(tp - 1) > 0.02 else [])
    chay('ffmpeg', '-loglevel', 'error', '-y', '-i', f'{TS}/{ten}.wav', '-af', ','.join(af + ['loudnorm=I=-16:TP=-2:LRA=7', 'aresample=48000']), '-ac', '1', w)
    with wave.open(w) as f: sr = f.getframerate(); x = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(float)
    if len(x) < sr * 0.3:  # câu rất ngắn/nhỏ (vd 'Hừm…') bị cắt lặng gần hết: làm lại không cắt lặng
        chay('ffmpeg', '-loglevel', 'error', '-y', '-i', f'{TS}/{ten}.wav', '-af', ','.join([a for a in af if a != cat] + ['loudnorm=I=-16:TP=-2:LRA=7', 'aresample=48000']), '-ac', '1', w)
        with wave.open(w) as f: sr = f.getframerate(); x = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(float)
    n = int(len(x) / sr * FPS); hop = sr // FPS
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    mo = (rms > 0.22 * np.percentile(rms, 95)).astype(int) if n else np.zeros(0, int)
    for i in range(4, n):  # không mở liền quá 4 khung: chèn 1 khung đóng cho ra nhịp nói
        if mo[i] and mo[i - 1] and mo[i - 2] and mo[i - 3] and mo[i - 4]: mo[i] = 0
    return len(x) / sr, ''.join(map(str, mo))

# Lịch thời gian: mỗi cảnh nối tiếp, mỗi câu cách nhau một nhịp ngắn
# Mở đầu (tùy chọn, K['mo_dau'] = {'loi': mã}): phát trước một câu móc của nhân vật (thường là câu hỏi then chốt) ở cận cảnh,
# để người xem có tiếng nói và nhân vật ngay giây đầu; không tốn thêm ảnh hay giọng vì dùng lại câu sẵn có.
# 11/12: bỏ câu móc đọc lặp ở đầu phim (tốn 3–4 giây, câu đó đọc hai lần); tên truyện hiện trên cảnh đầu ~3,5 giây.
t, loi, canh = 0.0, [], []
DS_CANH = list(K['canh'])
for ci, c in enumerate(DS_CANH):
    bd = t; t += NGHI['dau'] if ci == 0 else NGHI['giua_canh']
    for ma in c['loi']:
        L = K['loi'][ma]; d, mo = giong(ma)
        loi.append({'ma': ma, 'ai': L['ai'], 'chu': L['chu'], 'bd': round(t, 3), 'kt': round(t + d, 3), 'mo': mo, 'rung': L.get('rung', False), 'long': L.get('long', False), 'canh': ci})
        t += d + NGHI['giua_cau']
    t += NGHI['cuoi_canh']; canh.append(dict(c, bd=round(bd, 3), kt=round(t, 3)))
TD_KT = 6.4  # 12/12: tên truyện hiện sau câu móc (giây 3,0 → 6,4)
MOC_KT = 3.1  # câu móc hiện từ 0 đến 3,1 giây (mờ dần từ 2,5); bản dọc: doc_916 vẽ câu móc ở dải chữ dưới, sân khấu không vẽ
MOC = (K.get('moc') or '').strip()
# Kênh (tùy chọn, K['kenh'] = {'ten', 'ban_quyen'}): mặc định là NMH Ngụ ngôn Quản trị. Thẻ cuối (K['the']) tùy chọn: phim không lời bình thì không có.
KENH = K.get('kenh') or {}; K.setdefault('the', {'nhom': '', 'tieu_de': '', 'hoi': '', 'loi': []}); CO_THE = bool(K['the'].get('loi'))
the = dict(K['the'], bd=round(t, 3) if CO_THE else 1e6); t += NGHI['truoc_binh'] if CO_THE else 0; am_the = []; dai_the = []
for ma in the['loi']:
    d, _ = giong(ma); am_the.append((ma, t)); dai_the.append(d); t += d + NGHI['giua_binh']
tong = round(t + NGHI['cuoi'], 3); the['tong'] = tong
# Lời bình chạy trên nền các cảnh của truyện chiếu lại (mỗi cảnh ≥ 2,5 giây), không còn màn đứng yên
MON = None
if CO_THE:
    _dai = tong - the['bd']; _m = max(1, min(len(canh), int(_dai // 2.5))); _ds = sorted({round(i * (len(canh) - 1) / max(1, _m - 1)) for i in range(_m)}) if _m > 1 else [len(canh) - 1]
    MON = {'bd': the['bd'], 'dt': round(_dai / len(_ds), 3), 'ds': _ds}; the['t1'] = am_the[0][1] if am_the else 1e6; the['t2'] = am_the[-1][1] if am_the else 1e6
# Chuẩn 1.1 (f): lời bình đọc trên nền cảnh cuối, chữ hiện từng câu theo lúc đọc (không còn màn chữ đứng yên).
# Mỗi tệp đọc được tách câu, chia thời gian theo số chữ; câu hỏi (tệp cuối) hiện kiểu riêng.
import re as _re
_chu = [f"{K['the'].get('tieu_de', '')} {K['the'].get('doan', '')}".strip() or '. '.join(K['the'].get('y', [])), K['the'].get('hoi', '')]
the['cau'] = []
for k, ((ma, b), d) in enumerate(zip(am_the, dai_the)):
    cs = [x for x in _re.split(r'(?<=[.!?…])\s+', _chu[k] if k < len(_chu) else '') if x.strip()] or ['']
    def _chia(x):  # câu dài (>80 ký tự) tách ở dấu phẩy gần giữa để mỗi dòng chữ không đứng quá lâu
        if len(x) <= 80: return [x]
        p = [m.end() for m in _re.finditer(r',\s', x) if 25 <= m.end() <= len(x) - 25]  # hai nửa đều đủ dài để đọc kịp
        if not p: return [x]
        g = min(p, key=lambda i: abs(i - len(x) / 2)); return _chia(x[:g].strip()) + _chia(x[g:].strip())
    cs = [y for x in cs for y in _chia(x)]
    n = sum(len(x) for x in cs) or 1
    for x in cs:
        dd = d * len(x) / n; the['cau'].append({'bd': round(b, 3), 'kt': round(b + dd, 3), 'chu': x, 'hoi': k == len(am_the) - 1 and len(am_the) > 1}); b += dd

if '--chi-do' in sys.argv:  # 11/12: đo thời lượng THẬT từ giọng đã đọc, trước khi vẽ ảnh (không cần ảnh)
    print(json.dumps({'tong': tong})); sys.exit()
rng = np.random.default_rng(7); chop = {}
for ma in K['nv']:  # lịch chớp mắt riêng cho từng nhân vật
    s, ds = rng.uniform(0.6, 2.0), []
    while s < tong: ds.append(round(s, 2)); s += rng.uniform(2.2, 4.2)
    chop[ma] = ds

anh = sorted({x for c in canh for x in ([c.get('anh')] if c['kieu'] == 'tranh' else [c['nen']]) } |
             {x for nv in K['nv'].values() for b in nv.values() for x in b if x})
for a in anh: shutil.copy(f'{TS}/{a}.png', f'{OUT}/a/{a}.png')
# 15/12: Ngôi nhà quản trị vẽ tay trong phim (trang.html) — thư viện nét vẽ rough.js + phông Pangolin nằm sẵn trong may_2d/ve (không tải mạng lúc dựng)
for f in ('rough.js', 'pangolin-vi.woff2', 'pangolin-latin.woff2'):
    if not os.path.exists(os.path.join(DAY, 've', f)): raise SystemExit(f'thiếu may_2d/ve/{f} (Ngôi nhà quản trị)')
shutil.copytree(os.path.join(DAY, 've'), f'{OUT}/ve', dirs_exist_ok=True)
# Dòng bản quyền: chủ sở hữu là anh Phạm Hải (NMH chưa đăng ký pháp nhân; anh Hải chốt 05/12/2026)
import datetime
BAN_QUYEN = KENH.get('ban_quyen') or f'© {datetime.date.today().year} Phạm Hải · NMH Ngụ ngôn Quản trị'
D = {'kenh': KENH.get('ten'), 'bq': BAN_QUYEN, 'td_kt': TD_KT, 'tong': tong, 'canh': canh, 'loi': loi, 'nv': K['nv'], 'chop': chop, 'the': the, 'anh': anh, 'ten': K['ten'], 'mon': MON, 'moc': MOC or K['ten'], 'moc_rieng': bool(MOC), 'moc_kt': MOC_KT, 'cat_y': BD['cat_y'], 'at_doc': dict(BD['an_toan'], hinh_y=BD['hinh_y'], tranh_phong=BD['tranh_phong']), 'nen_doc': {'x': (1920 - BD['cat_rong']) // 2 - BD['nen_le'], 'y': BD['cat_y'] - BD['nen_le'], 'w': BD['cat_rong'] + 2 * BD['nen_le'], 'h': CAO_DOC - BD['cat_y'] + 2 * BD['nen_le']}, 'doc_goc': DG, 'cao_doc': CAO_DOC,
     'khong_bong_doc': K.get('khong_bong_doc', True), 'nha_phim': SO['nha_phim']}  # 11/12 DU-04: bản dọc đã có phụ đề lớn bên dưới → bỏ bong bóng (trước đây lặp đúng câu phụ đề)
MAU = open(os.path.join(DAY, 'trang.html'), encoding='utf-8').read().replace('__TONG__', f'{tong:.3f}')
open(OUT + '/index.html', 'w', encoding='utf-8').write(MAU.replace('__D__', json.dumps(D, ensure_ascii=False)))
open(OUT + '/index_doc.html', 'w', encoding='utf-8').write(MAU.replace('__D__', json.dumps(dict(D, doc=True), ensure_ascii=False)).replace('data-height="1080"', f'data-height="{CAO_DOC}"').replace('<canvas id="cv" width="1920" height="1080">', f'<canvas id="cv" width="1920" height="{CAO_DOC}">'))  # bản dọc: cùng cảnh, không chữ

# Bản dọc toàn màn hình: cắt một khung dọc từ cảnh ngang, khung bám theo người đang nói (cảnh nhân vật), giữa khung với cảnh tranh.
# Tính gần đúng theo máy quay của trang (mayNV): tâm máy quay dịch 45% về người nói, phóng nhẹ.
CW = 896  # khung cắt 896×1080 → phóng 1080×1300 trong bản dọc
def _sm(x, a, b):
    x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def tam_doc(t):
    return 960  # bản dọc: trang tự xếp nhân vật và tranh vào giữa khung (trang.html: doc())
    if t >= the['bd'] - .3: return 960  # lời bình: giữa khung, hình ngôi nhà quản trị nằm giữa
    c = next((c for c in canh if c['bd'] <= t < c['kt']), canh[-1])
    if c['kieu'] != 'nv' or not c.get('nv'): return 960
    tam = c.get('tam', 960); xs = [n['x'] for n in c['nv']]
    w, sx = 0.0, sum(xs) / len(xs)
    for l in loi:
        if l['canh'] != canh.index(c): continue
        n = next((n for n in c['nv'] if n['id'] == l['ai']), None)
        if not n: continue
        q = _sm(t, l['bd'] - .45, l['bd'] + .15) * (1 - _sm(t, l['kt'] + .1, l['kt'] + .7))
        if q > w: w, sx = q, n['x']
    if c.get('gan'): return 960
    if w < 0.05: sx = sum(xs) / len(xs)  # chưa ai nói: giữa các nhân vật
    cx = tam + (sx - tam) * .45 * w; z = 1.0 + .035 * _sm(t, c['bd'], c['kt']) + .08 * w
    return 960 + (sx - cx) * z
with open(OUT + '/cat_doc.txt', 'w') as f:
    x0 = None
    for i in range(int(tong * 10) + 1):
        t = i / 10; x = tam_doc(t)
        x0 = x if x0 is None else x0 + (x - x0) * 0.25  # làm mượt để khung không giật
        f.write(f"{t:.2f} crop x {int(min(1920 - CW, max(0, x0 - CW / 2)))};\n")  # bản dọc luôn giữa khung (tam_doc = 960)
print(f'tong {tong:.1f}s, {len(canh)} cảnh, {len(loi)} câu')
# Lịch chữ cho bản dọc 9:16 (may_2d/doc_916.py): mỗi câu đọc + thời điểm.
chu_the = [f"{K['the'].get('tieu_de', '')} {K['the'].get('doan', '')}".strip(), K['the'].get('hoi', '')]
json.dump({'kenh': KENH.get('ten'), 'bq': BAN_QUYEN, 'doc_goc': DG, 'canh_doc': None if '--khong-doc' in sys.argv else RA + '.canh_doc.mp4', 'ban_do': K['the'].get('ban_do'), 'ten': K['ten'], 'hoi': K['the'].get('hoi', ''), 'khai_niem': K['the'].get('khai_niem', ''), 'tong': tong, 'moc': MOC or K['ten'], 'moc_kt': MOC_KT,
           'cau': [{'bd': l['bd'], 'kt': l['kt'], 'chu': l['chu'], 'ai': l['ai']} for l in loi]
                  + [{'bd': round(b, 3), 'kt': round(b + d, 3), 'chu': c, 'ai': 'loi_binh'} for (_, b), d, c in zip(am_the, dai_the, chu_the)], 'tieng_long': [m for m, v in K['loi'].items() if v.get('long')]},
          open(RA + '.thoi_gian.json', 'w', encoding='utf-8'), ensure_ascii=False)
if '--chi-trang' in sys.argv: sys.exit()

# Hình: GiveMotion dựng trang thành video (không tiếng)
MEP, ATV, NHA_TK = [], [], {}  # NHA_TK: thống kê bản đồ nhỏ Ngôi nhà theo từng trang (index.html = bản ngang, index_doc.html = bản dọc)
def dung_trang(trang, ra):  # GiveMotion dựng trang; trang tự ghi 'MEP {…}' mỗi lần nhân vật ra ngoài khung nhìn thấy (DU-02)
    # 12/12: GiveMotion (Chrome không giao diện) thỉnh thoảng treo trên máy GitHub, không in gì. Mỗi lần dựng có hạn giờ;
    # quá hạn thì giết cả nhóm tiến trình (kể cả Chrome con), in phần nhật ký đã có để tìm gốc, rồi dựng lại (dựng không tốn tiền).
    import signal, tempfile, time
    han = int(os.environ.get('HAN_DUNG_GIAY', '480'))
    for lan in (1, 2):
        nk = tempfile.TemporaryFile('w+')
        p = subprocess.Popen(['node', GM, 'render', trang, '--no-cache', '--verbose', '-o', ra], stdin=subprocess.DEVNULL, stdout=nk, stderr=subprocess.STDOUT, text=True, start_new_session=True)
        bd = time.time()
        try: ma = p.wait(timeout=han)
        except subprocess.TimeoutExpired:
            os.killpg(p.pid, signal.SIGKILL); p.wait(); ma = None
        nk.seek(0); log = nk.read(); nk.close()
        print(f'GiveMotion {os.path.basename(trang)} lần {lan}: {"TREO quá " + str(han) + " s" if ma is None else "mã " + str(ma)} sau {time.time() - bd:.0f} s', flush=True)
        if ma == 0: break
        print(log[-3000:], flush=True)
        if ma is not None or lan == 2: raise SystemExit(f'GiveMotion lỗi khi dựng {trang}')
    for dong in log.splitlines():
        if 'MEP {' in dong: MEP.append(json.loads(dong.split('MEP ', 1)[1]))
        if 'ATV {' in dong: ATV.append(json.loads(dong.split('ATV ', 1)[1]))
        if 'NHA {' in dong: NHA_TK.setdefault(os.path.basename(trang), json.loads(dong.split('NHA ', 1)[1]))
dung_trang(OUT + '/index.html', OUT + '/hinh.mp4')
if '--khong-doc' not in sys.argv:
    dung_trang(OUT + '/index_doc.html', OUT + '/hinh_doc.mp4')
    chay('ffmpeg', '-loglevel', 'error', '-y', '-i', OUT + '/hinh_doc.mp4', '-vf', f"sendcmd=f={OUT}/cat_doc.txt,crop={CW}:{BD['cat_cao']}:{(1920 - CW) // 2}:{BD['cat_y']},scale=1080:{BD['cao'] if DG else 2 * round(BD['cat_cao'] * 1080 / CW / 2)},setsar=1", '-an',
         '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', RA + '.canh_doc.mp4')  # (khung cắt: xem CAT_DOC)  # bản trung gian: nén nhẹ để bản dọc cuối không vỡ hai lần

# Tiếng: các câu đặt đúng giây; tổng -14 LUFS. 13/12: apad có độ dài hữu hạn (whole_dur) — apad vô hạn + loudnorm làm ffmpeg trên máy GitHub treo ở P-030 (2 lần × 300 s). 11/12 (anh Hải, Q4): BỎ nhạc nền soạn bằng mã ("nhà quê", "hở ra là chèn").
# 14/12: anh chọn 5 bản nhạc thật có giấy phép (Meta Sound Collection) → trộn ở dưới.
cau = [(l['ma'], l['bd']) for l in loi] + am_the
ins, fl = [], []
for i, (ma, bd) in enumerate(cau):
    ins += ['-i', f'{OUT}/a/{ma}.wav']; fl.append(f'[{i}:a]adelay={int(bd * 1000)}:all=1[v{i}]')
n = len(cau); ins += ['-i', OUT + '/hinh.mp4']
# 14/12: nhạc nền thật có giấy phép (may_2d/nhac/danh_sach.json — Meta Sound Collection, anh Hải chọn). Một bản cho cả phim, lặp nếu ngắn hơn phim.
# Mức nhạc KHÔNG ĐỔI suốt phim (anh Hải 14/12: bản đầu tự hạ nhạc khi có giọng rồi nâng lên khi ngắt lời → nhạc phập phồng, cạnh tranh giọng, khó chịu).
# Vì vậy: chuẩn hóa giọng riêng trước (-14 LUFS như cũ), cộng nhạc ở một mức cố định (SO['nhac'].muc_nen_lufs, chỉnh tuyến tính theo độ to đo sẵn của từng bản),
# sau khi cộng chỉ chặn đỉnh — KHÔNG loudnorm lần nữa (loudnorm động sẽ kéo nhạc to lên ở chỗ ngắt lời). Số của nhạc: so_lieu.json mục nhac (một nguồn).
NS = json.load(open(os.path.join(DAY, 'nhac', 'danh_sach.json'), encoding='utf-8')); NH = SO['nhac']; BAN = {b['ma']: b for b in NS['ban']}
ma_nhac = K.get('nhac') or SPEC.get('nhac')
if not ma_nhac:
    import re
    so_tap = re.match(r'P-(\d+)', os.path.basename(TAP)); ma_nhac = NS['ban'][int(so_tap.group(1)) % len(NS['ban'])]['ma'] if so_tap else NS['ban'][0]['ma']
if ma_nhac != 'khong' and ma_nhac not in BAN: raise SystemExit(f'nhạc "{ma_nhac}" không có trong may_2d/nhac/danh_sach.json')
giong = ''.join(f'[v{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0:duration=longest,apad=whole_dur={tong:.3f},atrim=0:{tong:.3f},alimiter=limit=0.89,loudnorm=I=-14:TP=-1:LRA=9,aresample=48000'
if ma_nhac == 'khong':
    fl.append(giong + '[out]')
else:
    b = BAN[ma_nhac]; ins += ['-stream_loop', '-1', '-i', os.path.join(DAY, 'nhac', ma_nhac + '.m4a')]
    fl.append(giong + '[gi]')
    fl.append(f"[{n + 1}:a]aresample=48000,atrim=0:{tong:.3f},asetpts=N/SR/TB,{NH['san_bang']},volume={NH['muc_nen_lufs'] - b['lufs']:.1f}dB,afade=t=in:d={NH['vao_giay']},afade=t=out:st={max(0, tong - NH['ra_giay']):.3f}:d={NH['ra_giay']}[nh]")
    fl.append('[gi][nh]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89:attack=5:release=200[out]')
print('nhạc nền:', ma_nhac, flush=True)
chay('ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', f'{n}:v', '-map', '[out]',
     '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', f'{tong:.3f}', '-movflags', '+faststart', RA)
json.dump({'tong': tong, 'mep': MEP, 'atv': ATV, 'nhac': ma_nhac}, open(RA + '.kiem.json', 'w'), ensure_ascii=False)
print('vùng an toàn câu móc:', 'đạt' if not ATV else ATV)
print('mép khung:', 'không có' if not MEP else MEP)
for _ten, _b in (('index_doc.html', 'bản dọc'), ('index.html', 'bản ngang')):
    if _ten in NHA_TK: print(f"bản đồ nhỏ Ngôi nhà ({_b}): hiện {NHA_TK[_ten]['hien']}% thời gian trước lời bình; giây 0,6 {'có' if NHA_TK[_ten]['giay_dau'] else 'không có'} bản đồ" + (' (ảnh bìa lấy từ bản dọc)' if _ten == 'index_doc.html' else ''))
print('xong', RA)
