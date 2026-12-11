# Máy dựng phim hoạt hình 2D phẳng từ kịch bản dạng dữ liệu (kich_ban.json).
# Cảnh "nv": nhân vật đứng trên nền, miệng mở/đóng theo độ to giọng, chớp mắt, đổi biểu cảm, bong bóng thoại, máy quay theo người nói.
# Cảnh "tranh": một ảnh cảnh, máy quay trượt/đẩy chậm, lời kể thành phụ đề.
# Dùng: python3 dung_2d.py <thư mục tập> <tệp mp4 ra> [--chi-trang]
import json, os, shutil, subprocess, sys, wave, numpy as np

TAP, RA = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
GM = os.environ.get('GIVEMOTION', '/home/claude/goc/may_phim/cong_cu/givemotion/src/cli.js')
DAY = os.path.dirname(os.path.abspath(__file__)); FPS = 24
K = json.load(open(os.path.join(TAP, 'kich_ban.json'), encoding='utf-8'))
TS = os.path.join(TAP, 'tai_san'); OUT = RA + '.dung'; shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT + '/a')

def chay(*a): subprocess.run(a, check=True)

SPEC = json.load(open(os.path.join(TAP, 'spec.json'), encoding='utf-8')) if os.path.exists(os.path.join(TAP, 'spec.json')) else {}

def f0_cau(path):  # cao độ (Hz) từng khung có tiếng của một tệp giọng
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', '24000', '-f', 's16le', '-'], capture_output=True, check=True).stdout, np.int16).astype(float)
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
t, loi, canh = 0.0, [], []
DS_CANH = list(K['canh']); MO = K.get('mo_dau')
if MO:
    goc_canh = next(c for c in K['canh'] if MO['loi'] in c['loi'])
    DS_CANH.insert(0, dict(goc_canh, loi=[MO['loi']], gan=True, mo_dau=True,
                           nv=[dict(n, dong=[]) for n in goc_canh.get('nv', [])]))
for ci, c in enumerate(DS_CANH):
    bd = t; t += (0.25 if c.get('mo_dau') else 1.2) if ci == 0 else 0.45
    for ma in c['loi']:
        L = K['loi'][ma]; d, mo = giong(ma)
        loi.append({'ma': ma, 'ai': L['ai'], 'chu': L['chu'], 'bd': round(t, 3), 'kt': round(t + d, 3), 'mo': mo, 'rung': L.get('rung', False), 'long': L.get('long', False), 'canh': ci})
        t += d + 0.35
    t += 0.4; canh.append(dict(c, bd=round(bd, 3), kt=round(t, 3)))
TD_KT = round(canh[0]['kt'] + 0.6, 3) if MO else 3.9  # dải tên truyện hiện suốt đoạn mở đầu
# Kênh (tùy chọn, K['kenh'] = {'ten', 'ban_quyen'}): mặc định là NMH Ngụ ngôn Quản trị. Thẻ cuối (K['the']) tùy chọn: phim không lời bình thì không có.
KENH = K.get('kenh') or {}; K.setdefault('the', {'nhom': '', 'tieu_de': '', 'hoi': '', 'loi': []}); CO_THE = bool(K['the'].get('loi'))
the = dict(K['the'], bd=round(t, 3) if CO_THE else 1e6); t += 1.0 if CO_THE else 0; am_the = []; dai_the = []
for ma in the['loi']:
    d, _ = giong(ma); am_the.append((ma, t)); dai_the.append(d); t += d + 0.7
tong = round(t + (2.0 if CO_THE else 1.2), 3); the['tong'] = tong; the['t1'] = am_the[0][1] if am_the else 1e6; the['t2'] = am_the[-1][1] if am_the else 1e6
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

rng = np.random.default_rng(7); chop = {}
for ma in K['nv']:  # lịch chớp mắt riêng cho từng nhân vật
    s, ds = rng.uniform(0.6, 2.0), []
    while s < tong: ds.append(round(s, 2)); s += rng.uniform(2.2, 4.2)
    chop[ma] = ds

anh = sorted({x for c in canh for x in ([c.get('anh')] if c['kieu'] == 'tranh' else [c['nen']]) } |
             {x for nv in K['nv'].values() for b in nv.values() for x in b if x})
for a in anh: shutil.copy(f'{TS}/{a}.png', f'{OUT}/a/{a}.png')
# Dòng bản quyền: chủ sở hữu là anh Phạm Hải (NMH chưa đăng ký pháp nhân; anh Hải chốt 05/12/2026)
import datetime
BAN_QUYEN = KENH.get('ban_quyen') or f'© {datetime.date.today().year} Phạm Hải · NMH Ngụ ngôn Quản trị'
D = {'kenh': KENH.get('ten'), 'bq': BAN_QUYEN, 'td_kt': TD_KT, 'tong': tong, 'canh': canh, 'loi': loi, 'nv': K['nv'], 'chop': chop, 'the': the, 'anh': anh, 'ten': K['ten'], 'khong_bong_doc': bool(K.get('khong_bong_doc'))}  # tùy chọn: bản dọc đã có phụ đề lớn bên dưới thì bỏ bong bóng che hình (mặc định giữ như cũ)
MAU = open(os.path.join(DAY, 'trang.html'), encoding='utf-8').read().replace('__TONG__', f'{tong:.3f}')
open(OUT + '/index.html', 'w', encoding='utf-8').write(MAU.replace('__D__', json.dumps(D, ensure_ascii=False)))
open(OUT + '/index_doc.html', 'w', encoding='utf-8').write(MAU.replace('__D__', json.dumps(dict(D, doc=True), ensure_ascii=False)))  # bản dọc: cùng cảnh, không chữ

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
        f.write(f"{t:.2f} crop x {int(min(1920 - CW, max(0, x0 - CW / 2)))};\n")
print(f'tong {tong:.1f}s, {len(canh)} cảnh, {len(loi)} câu')
# Lịch chữ cho bản dọc 9:16 (may_2d/doc_916.py): mỗi câu đọc + thời điểm.
chu_the = [f"{K['the'].get('tieu_de', '')} {K['the'].get('doan', '')}".strip(), K['the'].get('hoi', '')]
json.dump({'kenh': KENH.get('ten'), 'bq': BAN_QUYEN, 'canh_doc': None if '--khong-doc' in sys.argv else RA + '.canh_doc.mp4', 'ban_do': K['the'].get('ban_do'), 'ten': K['ten'], 'hoi': K['the'].get('hoi', ''), 'khai_niem': K['the'].get('khai_niem', ''), 'tong': tong,
           'cau': [{'bd': l['bd'], 'kt': l['kt'], 'chu': l['chu'], 'ai': l['ai']} for l in loi]
                  + [{'bd': round(b, 3), 'kt': round(b + d, 3), 'chu': c, 'ai': 'loi_binh'} for (_, b), d, c in zip(am_the, dai_the, chu_the)], 'tieng_long': [m for m, v in K['loi'].items() if v.get('long')]},
          open(RA + '.thoi_gian.json', 'w', encoding='utf-8'), ensure_ascii=False)
if '--chi-trang' in sys.argv: sys.exit()

# Hình: GiveMotion dựng trang thành video (không tiếng)
chay('node', GM, 'render', OUT + '/index.html', '--no-cache', '-o', OUT + '/hinh.mp4')
if '--khong-doc' not in sys.argv:
    chay('node', GM, 'render', OUT + '/index_doc.html', '--no-cache', '-o', OUT + '/hinh_doc.mp4')
    chay('ffmpeg', '-loglevel', 'error', '-y', '-i', OUT + '/hinh_doc.mp4', '-vf', f"sendcmd=f={OUT}/cat_doc.txt,crop={CW}:1080:{(1920 - CW) // 2}:0,scale=1080:1300", '-an',
         '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', RA + '.canh_doc.mp4')

# Tiếng: các câu đặt đúng giây + NHẠC NỀN THẬT (may_2d/nhac/*.ogg, soạn bằng tao_nhac.py: sáo trúc, đàn tranh, mõ — 11/12/2026).
# Bài nhạc: kich_ban["nhac"] nếu có (nhe | vui | tram), không thì chọn ổn định theo tên thư mục. Lặp cho đủ dài, vào/ra êm.
# Mức: nhạc -30 LUFS đều suốt phim, hạ nhẹ và chậm khi có lời, tổng -14 LUFS. Nhạc phải là nhạc thu thật có giấy phép (nhạc soạn bằng mã bị chê 'nhà quê').
import hashlib
_NHAC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nhac')
_ds_nhac = sorted(f[:-4] for f in os.listdir(_NHAC_DIR) if f.endswith('.ogg')) if os.path.isdir(_NHAC_DIR) else []
_chon = K.get('nhac') if K.get('nhac') in _ds_nhac else (_ds_nhac[int(hashlib.md5(os.path.basename(os.path.normpath(TAP)).encode()).hexdigest(), 16) % len(_ds_nhac)] if _ds_nhac else None)
if _chon:
    print('nhạc nền:', _chon)
    chay('ffmpeg', '-y', '-loglevel', 'error', '-stream_loop', '-1', '-i', f'{_NHAC_DIR}/{_chon}.ogg', '-t', f'{tong:.2f}',
         '-af', f'aresample=48000,afade=t=in:d=1.5,afade=t=out:st={max(0, tong - 3):.2f}:d=3', '-ac', '1', OUT + '/nhac.wav')
else:  # không có tệp nhạc: im lặng (không còn tiếng ù tổng hợp cũ)
    chay('ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', f'anullsrc=r=48000:cl=mono', '-t', f'{tong:.2f}', OUT + '/nhac.wav')
cau = [(l['ma'], l['bd']) for l in loi] + am_the
ins, fl = [], []
for i, (ma, bd) in enumerate(cau):
    ins += ['-i', f'{OUT}/a/{ma}.wav']; fl.append(f'[{i}:a]adelay={int(bd * 1000)}:all=1[v{i}]')
n = len(cau); ins += ['-i', OUT + '/nhac.wav', '-i', OUT + '/hinh.mp4']
fl.append(''.join(f'[v{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0:duration=longest,apad,atrim=0:{tong:.3f},asplit=2[gong][khoa]')
# Trộn kiểu chuyên nghiệp (anh Hải 11/12: 'hở ra là chèn' không chấp nhận): nhạc nằm ĐỀU, THẤP dưới giọng; chỉ hạ nhẹ ~3 dB, nhả rất chậm, không nhấp nhô theo từng câu.
fl.append(f'[{n}:a]loudnorm=I=-30:TP=-10,aresample=48000[nhac]')
fl.append('[nhac][khoa]sidechaincompress=threshold=0.05:ratio=2:attack=400:release=2500:makeup=1[nhacg]')
fl.append('[gong][nhacg]amix=inputs=2:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1:LRA=9,aresample=48000[out]')
chay('ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', f'{n + 1}:v', '-map', '[out]',
     '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', f'{tong:.3f}', '-movflags', '+faststart', RA)
print('xong', RA)
