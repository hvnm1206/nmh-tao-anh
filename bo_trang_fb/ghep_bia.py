# Ghép chữ tiếng Việt lên tấm bảng trống (máy vẽ hay sai dấu nên chữ đặt bằng phông thật),
# rồi cắt đúng khổ ảnh bìa Facebook 2,7:1 (1640x608). Bảng nằm trong vùng giữa 16:9 để điện thoại không cắt mất.
from PIL import Image, ImageDraw, ImageFont
import os
D = os.path.dirname(os.path.abspath(__file__))
nen = Image.open(os.path.join(D, 'tai_san/bia2.png')).convert('RGB')
LORA = '/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf'; LORA_I = '/usr/share/fonts/truetype/google-fonts/Lora-Italic-Variable.ttf'
def f(p, co, w):
    x = ImageFont.truetype(p, co)
    try: x.set_variation_by_axes([w])
    except Exception: pass
    return x
X0, X1, Y0, Y1 = 405, 1088, 420, 645          # lòng bảng trống (đo trên ảnh)
d = ImageDraw.Draw(nen); W = X1 - X0
def giua(y, chu, ft, mau, gian=0):
    rong = sum(d.textlength(c, font=ft) for c in chu) + gian * (len(chu) - 1); x = X0 + (W - rong) / 2
    for c in chu: d.text((x, y), c, font=ft, fill=mau); x += d.textlength(c, font=ft) + gian
giua(Y0 + 16, 'NGỤ NGÔN QUẢN TRỊ', f(LORA, 36, 700), (110, 68, 30), gian=3)
cx = X0 + W / 2; d.line([(cx - 110, Y0 + 66), (cx + 110, Y0 + 66)], fill=(176, 132, 72), width=2)
giua(Y0 + 80, 'Chuyện kể về muôn loài.', f(LORA, 54, 600), (40, 30, 22))
giua(Y0 + 150, 'Lời bình nói về con người.', f(LORA_I, 50, 600), (128, 60, 18))
cao = round(nen.width / 2.7); tam = (Y0 + Y1) / 2 - 10; y = int(min(max(tam - cao / 2, 0), nen.height - cao))
nen.crop((0, y, nen.width, y + cao)).resize((1640, 608), Image.LANCZOS).save(os.path.join(D, 'bia_facebook.png'))
print('xong', y, cao)
