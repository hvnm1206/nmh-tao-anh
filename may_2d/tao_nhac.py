"""Soạn nhạc nền cho phim bằng mã (không tốn tiền, không vướng bản quyền): ngũ cung Việt, sáo trúc + đàn tranh + mõ.
Chạy: python3 may_2d/tao_nhac.py  → ghi may_2d/nhac/<ten>.ogg (mỗi bài ~64 giây, máy dựng tự lặp/cắt theo độ dài phim).
Ba bài: nhe (thong thả), vui (tinh nghịch), tram (trầm, suy ngẫm). Đổi hạt giống (SEED) để ra giai điệu khác."""
import os, subprocess, numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), 'nhac')
os.makedirs(OUT, exist_ok=True)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def sao(f, dur, vel=0.5, rng=None):
    """Sáo trúc: sóng gần sin + hơi thở + rung (vibrato vào chậm)."""
    t = np.arange(int(dur * SR)) / SR
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    hoi = (rng or np.random).standard_normal(len(t))
    hoi = np.convolve(hoi, np.ones(24) / 24, mode='same') * 0.015
    env = np.minimum(1, t / 0.09) * np.minimum(1, (dur - t) / 0.18)
    env = np.clip(env, 0, 1) * (0.85 + 0.15 * np.sin(np.pi * np.clip(t / dur, 0, 1)))
    return vel * env * (x + hoi)


def tranh(f, dur, vel=0.5, nhan=False):
    """Đàn tranh: dây gảy Karplus-Strong; nhan=True thì nhấn nhá (luyến cao độ lên rồi về)."""
    n = int(dur * SR)
    per = SR / f
    buf = np.random.uniform(-1, 1, int(per) + 2)
    y = np.zeros(n)
    pos = 0.0
    for i in range(n):
        p = per / (1 + (0.03 * np.sin(np.pi * min(1, i / (0.35 * SR))) if nhan and i > 0.12 * SR else 0))
        j = int(pos) % len(buf)
        k = (j + 1) % len(buf)
        y[i] = buf[j]
        buf[j] = 0.996 * 0.5 * (buf[j] + buf[k])
        pos += per / p
    env = np.exp(-np.arange(n) / SR * 2.2)
    return vel * y * env


def mo(dur=0.12, vel=0.25):
    t = np.arange(int(dur * SR)) / SR
    return vel * np.sin(2 * np.pi * 820 * t) * np.exp(-t * 55) + vel * 0.4 * np.sin(2 * np.pi * 1240 * t) * np.exp(-t * 70)


def trong(dur=0.5, vel=0.35):
    t = np.arange(int(dur * SR)) / SR
    return vel * 0.6 * np.sin(2 * np.pi * (80 + 40 * np.exp(-t * 30)) * t) * np.exp(-t * 9)


def vang(x, giay=1.6, tron=0.15):
    """Tiếng vang phòng đơn giản (nhân chập với đuôi nhiễu tắt dần)."""
    n = int(giay * SR)
    ir = np.convolve(np.random.standard_normal(n), np.ones(40) / 40, mode='same') * np.exp(-np.arange(n) / SR * 3.5)  # đuôi vang đã lọc bớt âm cao (khỏi xì)
    ir[0] = 0
    from scipy.signal import fftconvolve
    w = fftconvolve(x, ir)[: len(x)]
    return (1 - tron) * x + tron * w / (np.max(np.abs(w)) + 1e-9) * np.max(np.abs(x))


def bai(ten, seed, bpm, thang, goc, sao_quang, dai=64.0):
    rng = np.random.default_rng(seed)
    np.random.seed(seed)
    beat = 60 / bpm
    y = np.zeros(int((dai + 3) * SR))

    def dat(sig, t):
        i = int(t * SR)
        j = min(len(y), i + len(sig))
        y[i:j] += sig[: j - i]

    # nền: dây trầm chủ âm + quãng năm, rất nhỏ
    t = np.arange(len(y)) / SR
    y += 0.018 * (np.sin(2 * np.pi * hz(goc - 24) * t) + 0.6 * np.sin(2 * np.pi * hz(goc - 17) * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * t / 9))
    o = [goc + d for d in thang] + [goc + 12 + d for d in thang]  # hai quãng tám
    tg, cau = 2 * beat, 0
    while tg < dai - 4 * beat:
        # đàn tranh: rải hợp âm ngũ cung mỗi nhịp
        for b in range(8):
            if tg + b * beat >= dai - 2 * beat:
                break
            goc_n = o[[0, 2, 1, 3][(cau + b // 2) % 4]] - 12
            for k, d in enumerate([0, 7, 12]):
                if rng.random() < 0.85:
                    dat(tranh(hz(goc_n + d), 1.6, 0.16, nhan=rng.random() < 0.12), tg + b * beat + k * beat / 3)
            if b % 2 == 0:
                dat(mo(), tg + b * beat)
            if b % 4 == 0:
                dat(trong(), tg + b * beat)
        # sáo: một câu nhạc 8 phách đi bước liền trên thang ngũ cung, kết về chủ âm
        if cau % 2 == 1 or sao_quang:
            i, tt = rng.integers(2, 6), tg
            while tt < tg + 7 * beat:
                d = rng.choice([beat, beat, 2 * beat, 0.5 * beat])
                i = int(np.clip(i + rng.choice([-1, 1, 1, -2, 2, 0]), 0, len(o) - 1))
                dat(sao(hz(o[i] + 12), min(d * 1.05, 2.4), 0.13, rng), tt)
                tt += d
            dat(sao(hz(o[0] + 12), 2 * beat, 0.12, rng), tt)
        tg += 8 * beat
        cau += 1
    y = vang(y)
    y = y[: int(dai * SR)]
    nf = int(2 * SR)
    y[-nf:] *= np.linspace(1, 0, nf)
    y[: int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))
    y = 0.8 * y / (np.max(np.abs(y)) + 1e-9)
    wav = f'/tmp/{ten}.wav'
    import wave
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'libvorbis', '-q:a', '4', f'{OUT}/{ten}.ogg'], check=True)
    print('nhạc', ten, f'{OUT}/{ten}.ogg')


BAC = [0, 2, 5, 7, 9]      # ngũ cung điệu Bắc: C D F G A
OAN = [0, 3, 5, 7, 10]     # ngũ cung buồn (oán): C Eb F G Bb
bai('nhe', 11, 76, BAC, 62, False)   # thong thả, sáo xen kẽ
bai('vui', 23, 100, BAC, 64, True)   # tinh nghịch, nhịp nhanh hơn
bai('tram', 37, 62, OAN, 60, False)  # trầm, suy ngẫm
