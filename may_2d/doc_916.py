# Bản dọc 9:16 cho reels từ phim ngang đã dựng: phim ngang nằm giữa, trên là tên truyện + câu hỏi móc,
# dưới là chữ lớn của câu đang đọc (lời bình dài thì tách từng câu, chia thời gian theo số chữ).
# Dùng: python3 doc_916.py <phim ngang.mp4> <lịch chữ .thoi_gian.json> <ra.mp4>
import json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

VAO, LICH, RA = sys.argv[1], sys.argv[2], sys.argv[3]
L = json.load(open(LICH, encoding='utf-8'))
# Một nguồn số liệu (11/12): khung dọc theo vùng an toàn Reels — xem app_day_chuyen/src/du_lieu/so_lieu.json mục ban_doc
BD = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app_day_chuyen', 'src', 'du_lieu', 'so_lieu.json'), encoding='utf-8'))['ban_doc']
W, H, PW, PH, PY = BD['rong'], BD['cao'], 1080, 608, 640           # khung dọc; phim ngang 1080×608 đặt ở y=640 (khi không có cảnh dọc riêng)
CANH = L.get('canh_doc') if L.get('canh_doc') and os.path.exists(L['canh_doc']) else None
if CANH: PH, PY = 2 * round(BD['cat_cao'] * 1080 / 896 / 2), BD['hinh_y']  # cảnh dọc 1080×1084 đặt ở y=250; phụ đề từ chu_y, đáy chữ ≤ chu_day_toi_da
NEN, CHU, PHU, NHAN = (26, 21, 16), (250, 245, 235), (232, 196, 120), (190, 175, 150)
def font(dam, co):
    for f in ([
        '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'] if dam else [
        '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']):
        if os.path.exists(f): return ImageFont.truetype(f, co)
    raise SystemExit('thiếu phông chữ tiếng Việt (cài fonts-noto-core hoặc fonts-dejavu-core)')

def ngat(d, chu, f, rong):  # xuống dòng theo bề rộng thật của chữ
    dong, cur = [], ''
    for tu in chu.split():
        thu = (cur + ' ' + tu).strip()
        if d.textlength(thu, font=f) <= rong or not cur: cur = thu
        else: dong.append(cur); cur = tu
    return dong + ([cur] if cur else [])

def viet(d, chu, f, y, mau, rong=W - 120, gian=1.25, toi_da=None):
    dong = ngat(d, chu, f, rong)
    if toi_da and len(dong) > toi_da: return None
    for x in dong:
        w = d.textlength(x, font=f); d.text(((W - w) / 2, y), x, font=f, fill=mau); y += int(f.size * gian)
    return y

def khung(dong_duoi):
    im = Image.new('RGB', (W, H), NEN); d = ImageDraw.Draw(im)
    if CANH: return khung_day(im, d, dong_duoi)
    y = viet(d, (L.get('kenh') or 'NGỤ NGÔN QUẢN TRỊ').upper(), font(True, 28), 110, NHAN)
    y = viet(d, L['ten'], font(True, 58), y + 14, CHU)
    if L.get('khai_niem'):  # khái niệm quản trị = điều người xem học được: dòng riêng, nổi bật
        kn = L['khai_niem'][0].upper() + L['khai_niem'][1:]
        y = viet(d, kn, font(True, 44), y + 22, PHU, gian=1.2)
    bd = L.get('ban_do')
    if bd:  # ngôi nhà quản trị: phim này là viên gạch nào
        y = viet(d, f"Ngôi nhà quản trị · {bd['nhan']}" + (f" · {bd['he']}" if bd.get('he') else ''), font(True, 28), y + 6, NHAN)
    if L.get('hoi'): viet(d, L['hoi'], font(False, 34), y + 22, NHAN, gian=1.3)
    if L.get('bq'):  # dòng bản quyền, luôn hiện ở đáy khung dọc
        f = font(False, 26); w = d.textlength(L['bq'], font=f); d.text(((W - w) / 2, H - 78), L['bq'], font=f, fill=NHAN)
    if dong_duoi:
        for co in (54, 48, 42, 36):  # chữ to nhất còn vừa 5 dòng
            if viet(ImageDraw.Draw(Image.new('RGB', (W, H))), dong_duoi, font(True, co), 0, CHU, toi_da=5) is not None: break
        viet(d, dong_duoi, font(True, co), PY + PH + 90, CHU, toi_da=None)
    return im

def khung_day(im, d, dong_duoi):  # DU-04 (11/12): chữ nằm trong vùng an toàn Reels — đầu khung gọn, phụ đề ngay dưới hình, không xuống dải đáy bị che
    y = viet(d, (L.get('kenh') or 'NGỤ NGÔN QUẢN TRỊ').upper(), font(True, 24), 52, NHAN)
    y = viet(d, L['ten'], font(True, 46), y + 4, CHU, toi_da=None)
    kn = (L.get('khai_niem') or '')
    if kn:
        bd = L.get('ban_do'); dong = kn[0].upper() + kn[1:] + (f" · {bd['he']}" if bd and bd.get('he') else '')
        viet(d, dong, font(True, 30), y + 4, PHU)
    if dong_duoi:
        cao = BD['chu_day_toi_da'] - BD['chu_y']
        for co in (50, 46, 42, 38, 34):  # chữ to nhất còn nằm gọn trong dải an toàn
            dong = ngat(d, dong_duoi, font(True, co), W - 120)
            if len(dong) * int(co * 1.25) <= cao: break
        viet(d, dong_duoi, font(True, co), BD['chu_y'], CHU)
    if L.get('bq'):
        f = font(False, 22); w = d.textlength(L['bq'], font=f); d.text(((W - w) / 2, BD['chu_day_toi_da'] + 14), L['bq'], font=f, fill=NHAN)
    return im

# Đoạn chữ dưới theo thời gian: câu truyện giữ nguyên; lời bình tách câu, chia theo số chữ
doan = []
for c in L['cau']:
    if c['ai'] == 'loi_binh':
        cs = [x for x in re.split(r'(?<=[.!?…])\s+', c['chu']) if x.strip()]
        tong = sum(len(x) for x in cs) or 1; t = c['bd']
        for x in cs:
            d = (c['kt'] - c['bd']) * len(x) / tong; doan.append((t, t + d, x)); t += d
    else: doan.append((c['bd'], c['kt'], c['chu']))
os.makedirs(RA + '.k', exist_ok=True)
moc, t = [], 0.0
for i, (bd, kt, chu) in enumerate(doan):  # câu hiện từ lúc bắt đầu đọc đến khi câu sau bắt đầu
    if bd > t: moc.append((t, bd, ''))
    moc.append((bd, doan[i + 1][0] if i + 1 < len(doan) else L['tong'], chu)); t = moc[-1][1]
ds = open(RA + '.k/ds.txt', 'w')
for i, (a, b, chu) in enumerate(moc):
    f = f'{RA}.k/{i:03d}.png'; khung(chu).save(f); ds.write(f"file '{f}'\nduration {max(0.04, b - a):.3f}\n")
ds.write(f"file '{f}'\n"); ds.close()
print('doc_916: ghép bản dọc…', flush=True)
subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', RA + '.k/ds.txt', '-i', VAO] + (['-i', CANH] if CANH else []) + [
                '-filter_complex', f'[0:v]fps=24,format=yuv420p[n];[{2 if CANH else 1}:v]scale={PW}:{PH}[p];[n][p]overlay=0:{PY}:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]',
                # bản đăng Reels: nén chất lượng cao (Facebook nén lại lần nữa, bản gửi lên càng ít vỡ thì cảnh tối càng giữ chi tiết), gắn đủ nhãn màu BT.709
                '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', str(BD['crf']), '-maxrate', BD['maxrate'], '-bufsize', BD['bufsize'], '-profile:v', 'high', '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709', '-pix_fmt', 'yuv420p',
                '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '160k',
                '-movflags', '+faststart', RA], check=True, stdin=subprocess.DEVNULL, timeout=600)
print('xong bản dọc', RA, len(moc), 'khung chữ')
