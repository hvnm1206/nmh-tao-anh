# Cân độ sáng ảnh cảnh sau khi vẽ (27/12/2026, anh Hải: phim "Vua và con khỉ" tối, xỉn hơn hẳn phim khác; "làm đúng, không mò mẫm").
# Vì sao bằng mã: thử 27/12 (phim/THU-SANG-27) cho thấy máy vẽ làm đúng "ánh sáng theo thời điểm, không bóng râm"
# nhưng KHÔNG giữ được mức sáng từng vùng bằng lời → mức sáng cuối do mã đo và đưa về đích, không phụ thuộc lần vẽ.
# Hai vùng của ảnh khổ dọc (cùng vùng đo với do_tuong_phan.py):
#  - Vùng SAU LƯNG nhân vật (20–52% chiều cao, 15–85% bề ngang): trần độ sáng TÍNH từ luật HI-02 — nhân vật sáng gấp
#    ≥ tuong_phan_toi_thieu lần nền: L_nen ≤ (L_nv + 0,05) / tỷ lệ − 0,05, L_nv = nhân vật tối nhất đứng trên nền đó.
#    Chỉ áp cho nền cảnh nv (nhân vật dán lên sau); cảnh tranh không tách được nền khỏi nhân vật nên không áp.
#  - Vùng ĐẤT phía trước (55–100%): trung vị độ sáng không tối hơn cảnh tối nhất và không sáng hơn cảnh sáng nhất trong 3 phim anh chấp nhận là sáng (so_lieu.hinh.can_sang).
# Cách chỉnh: đường cong mũ (gamma) trên độ sáng theo từng hàng, chuyển mượt giữa hai vùng — giữ điểm đen/trắng, giữ sắc độ, giữ màu phẳng, không thêm nét.
# Ảnh gốc giữ ở tai_san/goc/. Dùng: python3 can_sang.py <thư mục tập> [--chi-do]  → in JSON
import json, os, sys, shutil, hashlib
import numpy as np
from PIL import Image

TAP = sys.argv[1]; CHI_DO = '--chi-do' in sys.argv; TS = os.path.join(TAP, 'tai_san')
SO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app_day_chuyen', 'src', 'du_lieu', 'so_lieu.json'), encoding='utf-8'))
CS = SO['hinh']['can_sang']; TL = SO['hinh']['tuong_phan_toi_thieu']
K = json.load(open(os.path.join(TAP, 'kich_ban.json'), encoding='utf-8'))
R0, R1, C0, C1 = CS['vung_sau_lung']; D0 = CS['dat_tu']; G0, G1 = CS['chuyen']

def lin(v):  # sRGB 0–1 → tuyến tính
    return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
def lum(a):
    return lin(a[..., :3] / 255.0) @ np.array([.2126, .7152, .0722])
def luma(a):  # độ sáng hiển thị 0–255 (cùng thước đo dải đích)
    return a[..., :3] @ np.array([.2126, .7152, .0722])

def sang_nv(ten):
    p = os.path.join(TS, ten + '.png')
    if not os.path.exists(p): return None
    a = np.asarray(Image.open(p).convert('RGBA')).astype(float); m = a[..., 3] > 200
    return float(lum(a[m]).mean()) if m.any() else None

def mu(a, g):  # chỉnh mũ trên ĐỘ SÁNG, nhân đều 3 kênh theo cùng tỷ lệ → giữ sắc độ (chỉnh mũ từng kênh làm màu gắt lên, đo 27/12 trên P-041)
    l = np.maximum(luma(a), 1e-6)[..., None]
    return np.clip(a * ((255.0 * (l / 255.0) ** g) / l), 0, 255)

def giai(f, muc, lo=.25, hi=4.0):  # tìm g để f(g) = muc (f giảm dần theo g)
    for _ in range(40):
        m = (lo * hi) ** .5
        if f(m) > muc: lo = m
        else: hi = m
    return (lo * hi) ** .5

# gom thông tin từng ảnh cảnh: kiểu, ánh sáng, nhân vật đứng trên / có trong
anh = {}
for c in K['canh']:
    ten = c.get('anh') if c['kieu'] == 'tranh' else c.get('nen')
    if not ten: continue
    x = anh.setdefault(ten, {'kieu': c['kieu'], 'anh_sang': c.get('anh_sang') or 'ngay', 'nv': set()})
    ids = c.get('nv_trong_tranh', []) if c['kieu'] == 'tranh' else [n['id'] for n in c.get('nv', [])]
    for i in ids:
        for b, tep in (K.get('nv', {}).get(i) or {}).items():
            if tep and tep[0]: x['nv'].add(tep[0])
SPEC = json.load(open(os.path.join(TAP, 'spec.json'), encoding='utf-8'))
for a in SPEC.get('anh', []):  # nền cảnh nv: ánh sáng ghi trong spec
    if a['ten'] in anh and a.get('anh_sang'): anh[a['ten']]['anh_sang'] = a['anh_sang']

ra = []
for ten, x in anh.items():
    p = os.path.join(TS, ten + '.png'); goc = os.path.join(TS, 'goc', ten + '.png')
    if not os.path.exists(p): continue
    # chạy lại: tính từ ảnh gốc; nếu ảnh hiện tại không phải bản máy đã cân (vẽ lại ở C2) thì nó là gốc mới
    dau = goc[:-4] + '.json'; bam = hashlib.sha1(open(p, 'rb').read()).hexdigest()
    if os.path.exists(goc) and not (os.path.exists(dau) and json.load(open(dau)).get('sau') == bam):
        os.remove(goc)
    src = goc if os.path.exists(goc) else p
    a = np.asarray(Image.open(src).convert('RGB')).astype(float); h, w = a.shape[:2]
    if h <= w: ra.append({'anh': ten, 'bo_qua': 'không phải khổ dọc'}); continue
    sl = a[int(h * R0):int(h * R1), int(w * C0):int(w * C1)]; dat = a[int(h * D0):]
    Lnv = [v for v in (sang_nv(n) for n in x['nv']) if v is not None]
    nv_min = min(Lnv) if Lnv else None
    tran = (nv_min + .05) / TL - .05 if nv_min is not None else None
    # trần vùng sau lưng: nền cảnh nv → nhân vật dán lên giữ nguyên độ sáng; tranh → nhân vật nằm trong ảnh, cùng bị chỉnh mũ
    def tp(g):
        b = float(np.median(lum(mu(sl, g))))
        if x['kieu'] == 'nv': return (nv_min + .05) / (b + .05)
        v = 1.055 * nv_min ** (1 / 2.4) - .055 if nv_min > .0031308 else nv_min * 12.92  # tuyến tính → sRGB
        c = float(lin(np.float64(v) ** g))
        return (c + .05) / (b + .05)
    g_tren = 1.0
    # Cảnh tranh: nhân vật vẽ liền trong tranh, vùng 20–52% chứa chính nhân vật → không tách được nền để đo tương phản thật
    # (đo 27/12: tính kiểu nền cảnh nv thì ép tối cả tranh, P-043 c04 từ 80 xuống 3/255) → tranh chỉ cân vùng đất.
    if x['kieu'] == 'nv' and nv_min is not None and tp(1.0) < TL:
        g_tren = giai(lambda g: -tp(g), -TL, 1.0, 4.0)
    d_truoc = float(np.median(luma(dat)))
    lo_d, hi_d = CS['dat_ngay'] if x['anh_sang'] != 'dem' else (None, CS['dat_ngay'][1])
    g_duoi = 1.0
    if lo_d is not None and d_truoc < lo_d: g_duoi = giai(lambda g: float(np.median(luma(mu(dat, g)))), lo_d)
    elif d_truoc > hi_d: g_duoi = giai(lambda g: float(np.median(luma(mu(dat, g)))), hi_d)
    # hàng: trên G0 dùng g_tren, dưới G1 dùng g_duoi, giữa chuyển mượt (smoothstep)
    y = np.arange(h) / h; t = np.clip((y - G0) / (G1 - G0), 0, 1); t = t * t * (3 - 2 * t)
    g = np.exp(np.log(g_tren) * (1 - t) + np.log(g_duoi) * t)[:, None, None]
    b2 = mu(a, g)
    kq = {'anh': ten, 'kieu': x['kieu'], 'anh_sang': x['anh_sang'],
          'sau_lung_truoc': round(float(np.median(luma(sl))), 1), 'sau_lung_sau': round(float(np.median(luma(b2[int(h * R0):int(h * R1), int(w * C0):int(w * C1)]))), 1),
          'dat_truoc': round(d_truoc, 1), 'dat_sau': round(float(np.median(luma(b2[int(h * D0):]))), 1),
          'tuong_phan_truoc': round(tp(1.0), 2) if x['kieu'] == 'nv' and nv_min is not None else None, 'tuong_phan_sau': round(tp(g_tren), 2) if x['kieu'] == 'nv' and nv_min is not None else None,
          'g_tren': round(g_tren, 3), 'g_duoi': round(g_duoi, 3), 'chinh': bool(abs(g_tren - 1) > 1e-3 or abs(g_duoi - 1) > 1e-3)}
    ra.append(kq)
    if CHI_DO or not kq['chinh']: continue
    os.makedirs(os.path.dirname(goc), exist_ok=True)
    if not os.path.exists(goc): shutil.copy(p, goc)
    Image.fromarray(np.clip(b2 + .5, 0, 255).astype(np.uint8)).save(p)
    json.dump({'sau': hashlib.sha1(open(p, 'rb').read()).hexdigest(), 'g_tren': kq['g_tren'], 'g_duoi': kq['g_duoi']}, open(dau, 'w'))
print(json.dumps(ra, ensure_ascii=False))
