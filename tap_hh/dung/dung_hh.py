# Dựng cảnh hoạt hình 2D phẳng: lật miệng theo độ to của giọng, chớp mắt, đổi biểu cảm theo câu, bong bóng thoại.
# python3 dung_hh.py <thư mục tài sản> <thư mục ra> [hệ số tốc độ giọng]
import json, os, shutil, subprocess, sys, wave, numpy as np
TS, OUT = sys.argv[1], sys.argv[2]; TD = float(sys.argv[3]) if len(sys.argv) > 3 else 1.2
FPS = 24; os.makedirs(OUT + '/a', exist_ok=True)
for f in os.listdir(TS):
    if f.endswith('.png'): shutil.copy(os.path.join(TS, f), OUT + '/a/' + f)
# Kịch bản cảnh: ai nói, câu nào, biểu cảm khi nói và sau khi nói của từng nhân vật
CAU = [('h1', 'ho', 'Từ mai, kho phải đầy hơn. Làm nhanh lên!', {'ho': 'ho', 'trau': 'trau'}),
       ('t1', 'trau', 'Dạ... đầy hơn là bao nhiêu ạ? Mà tới khi nào ạ?', {'ho': 'ho', 'trau': 'trau'}),
       ('h2', 'ho', 'Ta nói rồi! Đầy! Hơn!', {'ho': 'ho_gian', 'trau': 'trau_lo'}),
       ('t2', 'trau', 'Dạ... vâng ạ. Đầy hơn... là đầy hơn.', {'ho': 'ho_gian', 'trau': 'trau_lo'})]
MO = {'ho': 'ho_mo', 'ho_gian': 'ho_gian', 'trau': 'trau_mo', 'trau_lo': 'trau_lo_mo'}       # ảnh miệng mở theo biểu cảm
DONG = {'ho': 'ho', 'ho_gian': 'ho_gian_dong', 'trau': 'trau', 'trau_lo': 'trau_lo'}         # ảnh miệng đóng
NHAM = {'ho': 'ho_nham', 'trau': 'trau_nham'}                                                # chớp mắt (chỉ ở biểu cảm thường)
t = 0.8; loi = []
for ten, ai, chu, bieu in CAU:
    w = f'{OUT}/a/{ten}.wav'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{TS}/{ten}.wav', '-af', f'atempo={TD},loudnorm=I=-16:TP=-2,aresample=48000', '-ac', '1', w], check=True)
    with wave.open(w) as f: sr = f.getframerate(); x = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(float)
    n = int(len(x) / sr * FPS); hop = sr // FPS
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) if (i + 1) * hop <= len(x) else 0 for i in range(n)])
    nguong = 0.22 * np.percentile(rms, 95); mo = (rms > nguong).astype(int)
    for i in range(2, n):                                            # miệng không mở liền quá 4 khung: đóng 1 khung cho ra nhịp nói
        if mo[i] and mo[i - 1] and mo[i - 2] and mo[i - 3] if i >= 3 else False: mo[i] = 0
    loi.append({'ten': ten, 'ai': ai, 'chu': chu, 'bd': t, 'kt': t + len(x) / sr, 'mo': ''.join(map(str, mo)), 'bieu': bieu})
    t += len(x) / sr + (0.55 if ten == 'h1' else 0.4)
tong = t + 1.0
rng = np.random.default_rng(7); chop = {k: [] for k in ('ho', 'trau')}
for k in chop:
    s = rng.uniform(0.8, 2.0)
    while s < tong: chop[k].append(round(s, 2)); s += rng.uniform(2.2, 4.0)
D = {'tong': tong, 'loi': loi, 'chop': chop, 'MO': MO, 'DONG': DONG, 'NHAM': NHAM}
anh = sorted({v for d in (MO, DONG, NHAM) for v in d.values()} | {'nen'})
html = open(os.path.join(os.path.dirname(__file__), 'trang.html'), encoding='utf-8').read()
html = html.replace('__D__', json.dumps(D, ensure_ascii=False)).replace('__ANH__', json.dumps(anh)).replace('__TONG__', f'{tong:.3f}')
html = html.replace('__AUDIO__', '\n'.join(f'<audio src="a/{l["ten"]}.wav" data-start="{l["bd"]:.3f}"></audio>' for l in loi))
open(OUT + '/index.html', 'w', encoding='utf-8').write(html); print('tong', round(tong, 2), 's')
