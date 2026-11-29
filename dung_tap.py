# Dựng một tập hoàn chỉnh từ thư mục tập (ảnh, giọng, video Seedance) — không cần GiveMotion.
# python3 dung_tap.py <thư mục tập, vd tap_vo> <ra.mp4>
# spec.json của tập: giong[] có "canh" (s01..; "the" = thẻ quản trị); khối "phim": {ten, toc_do, the: {nhan, tieu_de, y[], hoi}}.
# Luật dựng (đã chốt từ tập vua Hổ): tốc độ giọng 1,3 giữ cao độ; mỗi câu -16 LUFS; nhạc -32 LUFS tự hạ khi có lời; tổng -14 LUFS;
# đếm theo khung hình 24 fps; video chậm tối đa 1,5 lần rồi giữ khung cuối; cảnh không có video thì dùng khung cuối cảnh trước, đẩy máy chậm.
import json, os, subprocess, sys, tempfile, html as H
TAP, RA = sys.argv[1:3]
S = json.load(open(os.path.join(TAP, 'spec.json'), encoding='utf-8')); P = S['phim']; FPS = 24
TS, VD = os.path.join(TAP, 'tai_san'), os.path.join(TAP, 'video'); tmp = tempfile.mkdtemp()
run = lambda a: subprocess.run(a, check=True, capture_output=True)
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
# 1. tốc độ giọng
for g in S['giong']:
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(TS, g['ten'] + '.wav'), '-af', f"atempo={P.get('toc_do', 1.3)}", os.path.join(tmp, g['ten'] + '.wav')])
    g['d'] = dur(os.path.join(tmp, g['ten'] + '.wav'))
# 2. lịch cảnh: gom câu theo cảnh, giữ thứ tự
canh, t = [], 0.0
for g in S['giong']:
    if g['canh'] == 'the': continue
    if not canh or canh[-1]['id'] != g['canh']: canh.append({'id': g['canh'], 'cau': []})
    canh[-1]['cau'].append(g)
loi = []
for i, c in enumerate(canh):
    c['bd'] = t; n = t + (2.4 if i == 0 else 0.3)
    for k, g in enumerate(c['cau']):
        loi.append({'ten': g['ten'], 'bd': n, 'kt': n + g['d'], 'text': g['text'], 'thoai': g['voice'] != S['giong'][0]['voice']}); n += g['d'] + 0.25
    c['kt'] = n + (1.6 if i == len(canh) - 1 else 0.35); t = c['kt']
fin = t; tg = [g for g in S['giong'] if g['canh'] == 'the']; nt = fin + 1.2
for g in tg: loi.append({'ten': g['ten'], 'bd': nt, 'kt': nt + g['d'], 'text': g['text'], 'the': 1}); nt += g['d'] + 0.8
tong = nt + 2.0
# 3. hình từng cảnh
segs, khung_cuoi = [], None
for i, c in enumerate(canh):
    nk = round(c['kt'] * FPS) - round(c['bd'] * FPS); d = nk / FPS; o = os.path.join(tmp, f'{i:02d}.mp4'); f = os.path.join(VD, c['id'] + '.mp4')
    fade = f"fade=t=in:st=0:d={0.8 if i == 0 else 0.25},fade=t=out:st={d - 0.25:.4f}:d=0.25,format=yuv420p"
    if os.path.exists(f):
        L = dur(f); k = min(d / L, 1.5)
        vf = (f"setpts=PTS*{k:.4f},scale=1944:1080:flags=lanczos,crop=1920:1080,fps={FPS},tpad=stop_mode=clone:stop_duration={max(0, d - L * k) + 0.5:.3f},"
              f"trim=end_frame={nk},setpts=PTS-STARTPTS,{fade}")
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-vf', vf, '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', o])
        khung_cuoi = os.path.join(tmp, f'cuoi{i}.png'); run(['ffmpeg', '-y', '-loglevel', 'error', '-sseof', '-0.1', '-i', f, '-frames:v', '1', khung_cuoi])
    else:  # cảnh tĩnh (câu chốt): khung cuối cảnh trước, đẩy máy chậm
        anh = khung_cuoi or os.path.join(TS, c['id'] + '.png')
        vf = (f"scale=3840:2160,zoompan=z='1+0.08*on/{nk}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={nk}:s=1920x1080:fps={FPS},{fade}")
        run(['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-i', anh, '-vf', vf, '-frames:v', str(nk), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', o])
    segs.append(o); print(c['id'], nk, 'khung')
# 4. thẻ quản trị: trang HTML chụp bằng Chrome, mờ vào từ đen
T = P['the']; the_html = os.path.join(tmp, 'the.html'); the_png = os.path.join(tmp, 'the.png')
open(the_html, 'w', encoding='utf-8').write(f"""<html><body style="margin:0;width:1920px;height:1080px;background:radial-gradient(ellipse at 30% 30%,#2a2016,#0d0a08 75%);color:#f4ead6;font-family:Inter;position:relative;overflow:hidden">
<div style="position:absolute;left:140px;top:120px;font-size:26px;letter-spacing:.25em;color:#d9a85c">{H.escape(T['nhan'])}</div>
<div style="position:absolute;left:136px;top:175px;font:700 70px 'Inter Display';color:#fbe6bf;max-width:1650px;line-height:1.18">{H.escape(T['tieu_de'])}</div>
<div style="position:absolute;left:140px;top:470px;display:flex;gap:26px">{''.join(f'<span style="font-size:38px;font-weight:700;padding:18px 32px;border:2px solid rgba(242,197,124,.6);border-radius:14px;color:#f2c57c">{H.escape(y)}</span>' for y in T['y'])}</div>
<div style="position:absolute;left:140px;top:660px;font-size:50px;line-height:1.35;max-width:1640px">{H.escape(T['hoi'])}</div>
<div style="position:absolute;left:140px;bottom:90px;font-size:26px;letter-spacing:.2em;color:#a88b62">NMH · NGỤ NGÔN QUẢN TRỊ</div></body></html>""")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page(viewport={'width': 1920, 'height': 1080})
    pg.goto('file://' + the_html); pg.screenshot(path=the_png); b.close()
nthe = round(tong * FPS) - round(fin * FPS); o = os.path.join(tmp, 'the.mp4')
run(['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-i', the_png, '-vf', f"fps={FPS},fade=t=in:st=0:d=0.8,fade=t=out:st={nthe / FPS - 1.2:.3f}:d=1.2,format=yuv420p",
     '-frames:v', str(nthe), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', o]); segs.append(o)
hinh = os.path.join(tmp, 'hinh.mp4'); ins = sum((['-i', x] for x in segs), [])
run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ''.join(f'[{i}:v]' for i in range(len(segs))) + f'concat=n={len(segs)}:v=1:a=0[v]', '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-r', str(FPS), hinh])
# 5. phụ đề (ASS) + tên phim; không phụ đề trên thẻ (thẻ đã có chữ)
def ts(t): t = max(0, t); return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "", "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: PD,Inter,42,&H00E6F8FF,&H00E6F8FF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,2.5,1.5,2,200,200,56,1",
       "Style: TD,Inter Display,104,&H00BDE3F7,&H00BDE3F7,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,4,5,100,100,0,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
       f"Dialogue: 0,{ts(0.4)},{ts(2.3)},TD,,0,0,0,,{{\\fad(500,600)}}{P['ten']}\\N{{\\fs28\\b0}}NMH · NGỤ NGÔN QUẢN TRỊ"]
srt = []
for l in loi:
    if l.get('the'): continue
    x = ('{\\c&H7CC5F2&}– ' + l['text'] + '{\\c&H00E6F8FF&}') if l['thoai'] else l['text']
    ass.append(f"Dialogue: 0,{ts(l['bd'] - 0.05)},{ts(min(l['kt'] + 0.3, fin - 0.1))},PD,,0,0,0,,{x}")
    srt.append(l)
af = os.path.join(tmp, 'pd.ass'); open(af, 'w', encoding='utf-8').write('\n'.join(ass) + '\n')
st = lambda t: f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(t * 1000 % 1000):03d}"
open(os.path.splitext(RA)[0] + '.srt', 'w', encoding='utf-8').write(''.join(f"{i + 1}\n{st(l['bd'])} --> {st(l['kt'] + 0.3)}\n{('– ' if l['thoai'] else '') + l['text']}\n\n" for i, l in enumerate(srt)))
# 6. âm thanh: từng câu -16 LUFS, nhạc nền tổng hợp -32 LUFS tự hạ khi có lời, tổng -14 LUFS
nen = os.path.join(tmp, 'nen.wav')
run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i',
     f"aevalsrc='0.05*sin(2*PI*55*t)*(0.6+0.4*sin(2*PI*0.07*t))+0.035*sin(2*PI*82.4*t)*(0.6+0.4*sin(2*PI*0.05*t+1))+0.025*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*0.09*t+2))+0.012*sin(2*PI*164.8*t)*(0.5+0.5*sin(2*PI*0.11*t))':s=48000:d={tong:.2f}",
     '-af', f"lowpass=f=900,afade=t=in:d=3,afade=t=out:st={tong - 4:.2f}:d=4", nen])
ins, fl = [], []
for i, l in enumerate(loi):
    ins += ['-i', os.path.join(tmp, l['ten'] + '.wav')]
    fl.append(f"[{i}:a]aresample=48000,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,adelay={int(l['bd'] * 1000)}:all=1[v{i}]")
n = len(loi); ins += ['-i', nen]
fl.append(''.join(f'[v{i}]' for i in range(n)) + f"amix=inputs={n}:normalize=0:duration=longest,apad,atrim=0:{tong:.3f},asplit=2[gong][khoa]")
fl.append(f"[{n}:a]aresample=48000,loudnorm=I=-32:TP=-9,aresample=48000[nhac]")
fl.append("[nhac][khoa]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[nhacg]")
fl.append("[gong][nhacg]amix=inputs=2:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1:LRA=9[out]")
tieng = os.path.join(tmp, 'tieng.wav')
run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[out]', '-ar', '48000', '-ac', '2', tieng])
run(['ffmpeg', '-y', '-loglevel', 'error', '-i', hinh, '-i', tieng, '-map', '0:v', '-map', '1:a', '-vf', f"subtitles={af}",
     '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', f"{round(tong * FPS) / FPS:.4f}", RA])
print('xong', RA, f'{dur(RA):.1f}s', '· phim', f'{fin:.1f}s')
