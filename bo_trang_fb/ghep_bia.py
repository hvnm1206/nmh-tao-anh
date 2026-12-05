# Ghép chữ tiếng Việt lên tấm bảng trống của ảnh bìa (máy vẽ hay sai dấu nên chữ đặt bằng phông thật).
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
D = os.path.dirname(os.path.abspath(__file__))
nen = Image.open(os.path.join(D, 'tai_san/bia.png')).convert('RGBA')
LORA = '/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf'; LORA_I = '/usr/share/fonts/truetype/google-fonts/Lora-Italic-Variable.ttf'
def f(p, co, w):
    x = ImageFont.truetype(p, co)
    try: x.set_variation_by_axes([w])
    except Exception: pass
    return x
W, H = 920, 300
lop = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lop)
def giua(y, chu, ft, mau, gian=0):
    if gian:
        rong = sum(d.textlength(c, font=ft) for c in chu) + gian * (len(chu) - 1); x = (W - rong) / 2
        for c in chu: d.text((x, y), c, font=ft, fill=mau); x += d.textlength(c, font=ft) + gian
    else:
        w = d.textlength(chu, font=ft); d.text(((W - w) / 2, y), chu, font=ft, fill=mau)
giua(8, 'NGỤ NGÔN QUẢN TRỊ', f(LORA, 50, 700), (110, 68, 30), gian=4)
d.line([(W / 2 - 150, 78), (W / 2 + 150, 78)], fill=(176, 132, 72), width=3)
giua(98, 'Chuyện kể về muôn loài.', f(LORA, 74, 600), (40, 30, 22))
giua(196, 'Lời bình nói về con người.', f(LORA_I, 70, 600), (128, 60, 18))
lop = lop.rotate(3.6, resample=Image.BICUBIC, expand=True)
cx, cy = 727, 400
nen.alpha_composite(lop, (int(cx - lop.width / 2), int(cy - lop.height / 2)))
nen = nen.convert('RGB'); nen.save(os.path.join(D, 'bia_chu.png'))
dd = Image.open(os.path.join(D, 'tai_san/dai_dien.png')).convert('RGB'); dd.save(os.path.join(D, 'dai_dien_facebook.png'))
print('xong')
