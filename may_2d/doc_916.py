# Bản dọc 9:16 cho Reels: hình (cảnh dọc riêng) đặt cao (hinh_y) để nhân vật nằm TRÊN dải phụ đề, phụ đề ở đáy vùng an toàn của Meta;
# phần khung dưới hình lót bằng dải đáy của chính cảnh đó kéo dài, làm mờ, tối đi (14/12: bỏ dải đen trống — Feed hiện cả khung, phần dưới vùng an toàn trong Reels
# bị chữ và nút của Facebook che nên chỉ để nền, không đặt chữ hay nhân vật). Lời bình dài thì tách từng câu, chia thời gian theo số chữ.
# Dùng: python3 doc_916.py <phim ngang.mp4> <lịch chữ .thoi_gian.json> <ra.mp4>
import json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

VAO, LICH, RA = sys.argv[1], sys.argv[2], sys.argv[3]
L = json.load(open(LICH, encoding='utf-8'))
# Một nguồn số liệu (11/12): khung dọc theo vùng an toàn Reels — xem app_day_chuyen/src/du_lieu/so_lieu.json mục ban_doc
BD = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app_day_chuyen', 'src', 'du_lieu', 'so_lieu.json'), encoding='utf-8'))['ban_doc']
W, H = BD['rong'], BD['cao']
AT = BD['an_toan']; X0, X1, Y0, Y1 = AT['le'], W - AT['le'], AT['tren'], AT['duoi']  # vùng an toàn Reels (Meta 14/35/6%)
CANH = L.get('canh_doc') if L.get('canh_doc') and os.path.exists(L['canh_doc']) else None
# Hình: cảnh dọc riêng 1080×1084 đặt ở hinh_y (phần mép trên chỉ là nền tranh, chữ không nằm đó); phim cũ không có cảnh dọc thì đặt bản ngang 1080×608 giữa vùng an toàn.
PW, PH, PY = (W, H, 0) if CANH and L.get('doc_goc') else (1080, 2 * round(BD['cat_cao'] * 1080 / 896 / 2), BD['hinh_y']) if CANH else (1080, 608, Y0 + 40)  # 16/12 dọc gốc: cảnh dọc đã kín 1080×1920, không lót nền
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

HOP = []  # mọi khung chữ đã vẽ (để kiểm vùng an toàn)
def viet(d, dong, f, y, mau, ten):
    for x in dong:
        w = d.textlength(x, font=f); x0 = (W - w) / 2; d.text((x0, y), x, font=f, fill=mau)
        b = d.textbbox((x0, y), x, font=f); HOP.append((ten, b)); y += int(f.size * 1.25)
    return y

def lop_chu(chu, la_binh, la_moc=False):
    """Lớp chữ trong suốt đặt TRÊN hình: dải tối + phụ đề, canh đáy sát mép dưới vùng an toàn, lề hai bên theo vùng an toàn."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if not chu: return im
    rong = X1 - X0 - 2 * BD['chu_cach_le']
    for co in ((60, 56, 52) if la_moc else ()) + (50, 46, 42, 38, 34, 30):  # chữ to nhất còn vừa số dòng tối đa (câu móc to hơn phụ đề)
        dong = ngat(d, chu, font(True, co), rong)
        if len(dong) <= BD['chu_dong_toi_da']: break
    f = font(True, co); lh = int(co * 1.25)
    nhan = (L.get('khai_niem') or '') if la_binh else ''
    fn = font(True, 30); cao = len(dong) * lh + (int(30 * 1.25) + 8 if nhan else 0)
    y = Y1 - BD['chu_cach_le'] - cao
    d.rounded_rectangle((X0, y - 18, X1, Y1 - 4), 22, fill=(16, 13, 10, 190))
    if nhan:
        y = viet(d, [nhan[0].upper() + nhan[1:]], fn, y, PHU, 'nhan_khai_niem') + 8
    viet(d, dong, f, y, PHU if la_moc else CHU, 'cau_moc' if la_moc else 'phu_de')
    return im

def nen():  # lớp trong suốt phủ trên nền mờ: chỉ dòng bản quyền
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    day = PY + PH  # mép dưới của hình: dải tối mờ dần để mép hình hòa vào nền, không thành vệt cắt ngang
    for i in (range(-80, 60) if PY + PH < H else ()): d.line([(0, day + i), (W, day + i)], fill=(12, 10, 8, int(150 * (1 - abs(i) / (80 if i < 0 else 60)))))
    if L.get('bq'):  # dòng bản quyền: không phải chữ cần đọc, được phép nằm dưới vùng an toàn
        f = font(False, 22); w = d.textlength(L['bq'], font=f); d.text(((W - w) / 2, H - 70), L['bq'], font=f, fill=NHAN)
    return im

# Đoạn chữ dưới theo thời gian: câu truyện giữ nguyên; lời bình tách câu, chia theo số chữ
doan = []
for c in L['cau']:
    if c['ai'] == 'loi_binh':
        cs = [x for x in re.split(r'(?<=[.!?…])\s+', c['chu']) if x.strip()]
        tong = sum(len(x) for x in cs) or 1; t = c['bd']
        for x in cs:
            d = (c['kt'] - c['bd']) * len(x) / tong; doan.append((t, t + d, x, True)); t += d
    else: doan.append((c['bd'], c['kt'], c['chu'], False))
# Câu móc (13/12): hiện ở dải chữ dưới từ 0 đến moc_kt, không đè lên hình; phụ đề của các câu đọc trong lúc đó bắt đầu khi câu móc tắt.
MOC_KT = float(L.get('moc_kt') or 0) if (L.get('moc') or '').strip() else 0
if MOC_KT:
    gop, moi = '', []  # câu đọc xong trọn trong lúc câu móc hiện thì không bỏ: ghép vào câu kế tiếp để người xem tắt tiếng vẫn đọc đủ
    for bd, kt, chu, lb in doan:
        if kt <= MOC_KT: gop = (gop + ' ' + chu).strip(); continue
        moi.append((max(bd, MOC_KT), kt, (gop + ' ' + chu).strip() if gop else chu, lb)); gop = ''
    if gop: moi.append((MOC_KT, L['tong'], gop, False))  # mọi câu đều đọc xong trước khi câu móc tắt (hiếm): vẫn hiện sau câu móc
    doan = moi
os.makedirs(RA + '.k', exist_ok=True)
moc, t = ([(0.0, MOC_KT, L['moc'].strip(), 'moc')], MOC_KT) if MOC_KT else ([], 0.0)
for i, (bd, kt, chu, lb) in enumerate(doan):  # câu hiện từ lúc bắt đầu đọc đến khi câu sau bắt đầu
    if bd > t: moc.append((t, bd, '', False))
    moc.append((bd, doan[i + 1][0] if i + 1 < len(doan) else L['tong'], chu, lb)); t = moc[-1][1]
nen().save(RA + '.k/nen.png')
ds = open(RA + '.k/ds.txt', 'w')
for i, (a, b, chu, lb) in enumerate(moc):
    f = f'{RA}.k/{i:03d}.png'; lop_chu(chu, lb is True, lb == 'moc').save(f); ds.write(f"file '{f}'\nduration {max(0.04, b - a):.3f}\n")
ds.write(f"file '{f}'\n"); ds.close()
# Kiểm vùng an toàn (13/12): mọi chữ cần đọc phải nằm trong khung an toàn; sai thì KHÔNG xuất bản dọc → máy báo thiếu bản dọc, C3 bị khóa.
sai = [(ten, b) for ten, b in HOP if b[0] < X0 or b[2] > X1 or b[1] < Y0 or b[3] > Y1]
if sai: raise SystemExit(f'VÙNG AN TOÀN: {len(sai)} khung chữ ra ngoài vùng x {X0}–{X1}, y {Y0}–{Y1}: {sai[:3]}')
print(f'vùng an toàn: {len(HOP)} khung chữ đều trong x {X0}–{X1}, y {Y0}–{Y1}', flush=True)
print('doc_916: ghép bản dọc…', flush=True)
vao_hinh = ['-i', CANH] if CANH else []
ih = 2 if CANH else 1
subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', '24', '-i', RA + '.k/nen.png', '-i', VAO] + vao_hinh + ['-f', 'concat', '-safe', '0', '-i', RA + '.k/ds.txt',
                '-filter_complex', f'[{ih}:v]scale={PW}:{PH},split[p][q];'  # nền dưới hình: lấy từ chính cảnh đó, làm mờ ở cỡ nhỏ rồi phóng lại (rẻ), tối đi để chữ và hình nổi
                f'[q]crop=iw:ih/20:0:ih*19/20,scale=270:480,boxblur=20:3,scale={W}:{H},setsar=1,eq=brightness=-0.18:saturation=0.9,fps=24[nm];'  # setsar=1: phép co giãn dải nền làm lệch tỷ lệ điểm ảnh → iPhone hiện phim bẹp thành một vạch (13/12)  # kéo dài dải đáy cảnh (thường là mặt đất) xuống phần dưới khung, không phóng to nhân vật thành vệt mờ
                f'[nm][p]overlay=0:{PY}:shortest=1[bp];[0:v]format=rgba[bq];[bp][bq]overlay=0:0:shortest=1[bb];'
                f'[{ih + 1}:v]fps=24,format=rgba[t];[bb][t]overlay=0:0:shortest=1,scale=out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv420p[v]',
                '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', str(BD['crf']), '-maxrate', BD['maxrate'], '-bufsize', BD['bufsize'], '-profile:v', 'high', '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709', '-pix_fmt', 'yuv420p',
                '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '160k', '-shortest',
                '-movflags', '+faststart', RA], check=True, stdin=subprocess.DEVNULL, timeout=600)
# Tự kiểm khung hình (13/12): đúng 1080×1920, điểm ảnh vuông. Sai thì KHÔNG coi là xong — trình phát (iPhone, Facebook) hiện theo tỷ lệ điểm ảnh, sai là phim méo.
kq = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height,sample_aspect_ratio', '-of', 'csv=p=0', RA], capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=60).stdout.strip()
w, h, sar = (kq.split(',') + ['', '', ''])[:3]
if (w, h) != (str(W), str(H)) or sar not in ('1:1', 'N/A', '0:1'): raise SystemExit(f'KHUNG HÌNH SAI: {kq} (cần {W}x{H}, điểm ảnh 1:1)')
print(f'khung hình: {w}x{h}, điểm ảnh {sar}', flush=True)
print('xong bản dọc', RA, len(moc), 'khung chữ')
