# Đo tương phản nhân vật / nền trên ảnh thật sau trạm 4 (luật HI-02, 11/12/2026 — P-024 bị chê tối trên Facebook).
# Cách đo: độ sáng tương đối (sRGB → tuyến tính, hệ số BT.709) như WCAG; tỷ lệ = (L sáng + 0,05) / (L tối + 0,05).
#  - Cảnh nhân vật: ảnh nhân vật (phần không trong suốt) so với vùng giữa–dưới của nền nơi nhân vật đứng.
#  - Cảnh tranh: nhân vật vẽ chung trong tranh nên không tách được; so ảnh tham chiếu của nhân vật với độ sáng giữa của tranh (ước).
# Dùng: python3 do_tuong_phan.py <thư mục tập>  → in JSON danh sách {anh, nen, ti_le, dat, uoc}
import json, os, sys
import numpy as np
from PIL import Image

TAP = sys.argv[1]; TS = os.path.join(TAP, 'tai_san')
SO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app_day_chuyen', 'src', 'du_lieu', 'so_lieu.json'), encoding='utf-8'))
NGUONG = SO['hinh']['tuong_phan_toi_thieu']
K = json.load(open(os.path.join(TAP, 'kich_ban.json'), encoding='utf-8'))

def lum(a):
    a = a[..., :3].astype(float) / 255.0
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    return a @ np.array([0.2126, 0.7152, 0.0722])

def sang_nv(ten):
    p = os.path.join(TS, ten + '.png')
    if not os.path.exists(p): return None
    a = np.array(Image.open(p).convert('RGBA')); m = a[..., 3] > 200
    return float(lum(a[m]).mean()) if m.any() else None

def sang_nen(ten, vung=True):
    p = os.path.join(TS, ten + '.png')
    if not os.path.exists(p): return None
    l = lum(np.array(Image.open(p).convert('RGB')))
    h, w = l.shape
    # 16/12 nền khổ dọc (dọc gốc): nhân vật đứng trên mặt đất ở khoảng 50% chiều cao (khung_doc.ts vungNenDocGoc) → đo dải 20–52%, không đo phần đất trơn bên dưới
    r0, r1 = (.20, .52) if h > w else (.35, .95)
    return float(np.median(l[int(h * r0):int(h * r1), int(w * .15):int(w * .85)] if vung else l))

def ti(a, b):
    hi, lo = max(a, b), min(a, b); return (hi + .05) / (lo + .05)

ra, da = [], set()
for c in K['canh']:
    if c['kieu'] == 'nv':
        ln = sang_nen(c['nen'])
        for n in c.get('nv', []):
            b = n.get('bieu') or 'thuong'; anh = (K['nv'].get(n['id'], {}).get(b) or K['nv'].get(n['id'], {}).get('thuong') or [None])[0]
            if not anh or (anh, c['nen']) in da: continue
            da.add((anh, c['nen'])); lv = sang_nv(anh)
            if lv is None or ln is None: continue
            r = ti(lv, ln); ra.append({'anh': anh, 'nen': c['nen'], 'ti_le': round(r, 2), 'dat': r >= NGUONG and lv > ln, 'uoc': False})
    else:
        ln = sang_nen(c['anh'], vung=False)
        ids = [n for n in c.get('nv_trong_tranh', []) if n in K['nv']]
        for nid in ids:
            anh = K['nv'][nid].get('thuong', [None])[0]
            if not anh or (anh, c['anh']) in da: continue
            da.add((anh, c['anh'])); lv = sang_nv(anh)
            if lv is None or ln is None: continue
            r = ti(lv, ln); ra.append({'anh': anh, 'nen': c['anh'], 'ti_le': round(r, 2), 'dat': r >= NGUONG and lv > ln, 'uoc': True})
print(json.dumps(ra, ensure_ascii=False))
