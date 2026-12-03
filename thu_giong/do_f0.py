# Đo cao độ gốc (F0 trung vị, Hz) của từng tệp giọng mẫu → thu_giong/f0.json
import glob, json, os, subprocess, numpy as np
def f0(p):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ac', '1', '-ar', '24000', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float)
    sr, n, o = 24000, 1024, []
    for i in range(0, len(x) - n, n // 2):
        s = x[i:i + n]
        if np.sqrt(np.mean(s ** 2)) < 800: continue
        s = s - s.mean(); c = np.correlate(s, s, 'full')[n - 1:]; lo, hi = sr // 450, sr // 65; k = lo + np.argmax(c[lo:hi])
        if c[k] > 0.4 * c[0]: o.append(sr / k)
    return round(float(np.median(o)))
r = {os.path.basename(p)[:-4]: f0(p) for p in sorted(glob.glob('thu_giong/ra/*.wav'))}
json.dump(dict(sorted(r.items(), key=lambda x: x[1])), open('thu_giong/f0.json', 'w'), indent=1); print(r)
