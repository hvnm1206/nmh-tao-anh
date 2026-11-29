# Ghép tập "Mệnh lệnh của vua Hổ" bản video thật: mỗi cảnh là đoạn Seedance 5 giây, kéo vừa thời lượng cảnh
# theo đúng lịch của bản dựng trước (cùng giọng, nhạc, thẻ quản trị). Tiếng và phần thẻ lấy nguyên từ bản trước.
# python3 ghep_video.py <index.html bản trước> <phim bản trước.mp4> <thư mục video cảnh> <ra.mp4>
import json, os, re, subprocess, sys, tempfile
html, cu, vdir, ra = sys.argv[1:5]
D = json.loads(re.search(r'const D = (\{.*?\});\n', open(html, encoding='utf-8').read()).group(1))
tmp = tempfile.mkdtemp(); run = lambda a: subprocess.run(a, check=True, capture_output=True)
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
segs = []
for i, c in enumerate(D['canh']):
    f = os.path.join(vdir, c['id'] + '.mp4'); nk = round(c['kt'] * 24) - round(c['bd'] * 24); d = nk / 24; L = dur(f)  # đếm theo khung để không trôi tiếng
    k = min(d / L, 1.5)                       # chậm lại tối đa 1,5 lần cho tự nhiên; phần thiếu giữ khung cuối
    vf = (f"setpts=PTS*{k:.4f},scale=1944:1080:flags=lanczos,crop=1920:1080,fps=24,"
          f"tpad=stop_mode=clone:stop_duration={max(0, d - L * k) + 0.5:.3f},trim=end_frame={nk},setpts=PTS-STARTPTS,"
          f"fade=t=in:st=0:d={0.6 if i == 0 else 0.25},fade=t=out:st={d - 0.25:.4f}:d=0.25,format=yuv420p")
    o = os.path.join(tmp, f'{i:02d}.mp4'); run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-vf', vf, '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', o]); segs.append(o); print(c['id'], nk, round(dur(o)*24))
# phần thẻ quản trị: cắt nguyên từ bản trước
fin = D['the']['bd']; the = os.path.join(tmp, 'the.mp4')
nthe = round(D['tong'] * 24) - round(fin * 24)
run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '0' if os.environ.get('THE_RIENG') else f'{round(fin * 24) / 24:.4f}', '-i', cu, '-an', '-vf', f'fps=24,tpad=stop_mode=clone:stop_duration=1,trim=end_frame={nthe},format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', the]); segs.append(the)
print('the', nthe, round(dur(the)*24)); lst = os.path.join(tmp, 'ds.txt'); open(lst, 'w').write(''.join(f"file '{s}'\n" for s in segs))
hinh = os.path.join(tmp, 'hinh.mp4'); ins = sum((['-i', x] for x in segs), [])
run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ''.join(f'[{i}:v]' for i in range(len(segs))) + f'concat=n={len(segs)}:v=1:a=0[v]', '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-r', '24', hinh])
print('hinh', round(dur(hinh) * 24))
# phụ đề + tên phim (ASS, chữ Inter)
def ts(t): t = max(0, t); return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "", "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: PD,Inter,42,&H00E6F8FF,&H00E6F8FF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,2.5,1.5,2,200,200,56,1",
       "Style: TD,Inter Display,104,&H00BDE3F7,&H00BDE3F7,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,4,5,100,100,0,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
ass.append(f"Dialogue: 0,{ts(0.6)},{ts(3.4)},TD,,0,0,0,,{{\\fad(600,700)}}Mệnh lệnh của vua Hổ\\N{{\\fs28\\b0}}NMH · NGỤ NGÔN QUẢN TRỊ")
for l in D['loi']:
    if l['bd'] >= fin: continue
    ai = (r"{\c&H7CC5F2&}" + l['ai'] + r":{\c&H00E6F8FF&} ") if l['ai'] else ''
    ass.append(f"Dialogue: 0,{ts(l['bd'] - 0.05)},{ts(min(l['kt'] + 0.3, fin - 0.1))},PD,,0,0,0,,{ai}{l['text']}")
af = os.path.join(tmp, 'pd.ass'); open(af, 'w', encoding='utf-8').write('\n'.join(ass) + '\n')
# Âm thanh dựng lại từ nguồn: mỗi câu thoại chuẩn hóa về cùng độ to (-16 LUFS), nhạc nền -32 LUFS và tự hạ khi có lời.
# (Gốc lỗi: giọng TTS các vai lệch nhau 13 dB, giọng kể nhỏ ngang nhạc nền nên bị chìm.)
src = open(html, encoding='utf-8').read(); adir = os.path.dirname(html)
cau = [(m.group(1), float(m.group(2))) for m in re.finditer(r'<audio src="a/(\w+)\.wav" data-start="([\d.]+)">', src) if m.group(1) != 'nen']
ins, fl = [], []
for i, (ten, bd) in enumerate(cau):
    ins += ['-i', os.path.join(adir, 'a', ten + '.wav')]
    fl.append(f"[{i}:a]aresample=48000,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,adelay={int(bd * 1000)}:all=1[v{i}]")
n = len(cau); ins += ['-i', os.path.join(adir, 'a', 'nen.wav')]
fl.append(''.join(f'[v{i}]' for i in range(n)) + f"amix=inputs={n}:normalize=0:duration=longest,apad,atrim=0:{D['tong']:.3f},asplit=2[gong][khoa]")
fl.append(f"[{n}:a]aresample=48000,loudnorm=I=-32:TP=-9,aresample=48000[nhac]")
fl.append("[nhac][khoa]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[nhacg]")
fl.append("[gong][nhacg]amix=inputs=2:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1:LRA=9[out]")
tieng = os.path.join(tmp, 'tieng.wav')
run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[out]', '-ar', '48000', '-ac', '2', tieng])
run(['ffmpeg', '-y', '-loglevel', 'error', '-i', hinh, '-i', tieng, '-map', '0:v', '-map', '1:a', '-vf', f"subtitles={af}",
     '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', f"{round(D['tong'] * 24) / 24:.4f}", ra])
print('xong', ra, f'{dur(ra):.1f}s')
