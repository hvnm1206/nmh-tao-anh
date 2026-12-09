"""Thử Veo (image-to-video) cho NHÀ MÍT. Đọc key từ biến môi trường GEMINI_API_KEY (GitHub secret), không in key.
Thử lần lượt đường gọi Vertex AI (key dạng AQ.) và Gemini API; dừng ngay khi tạo được 1 video (chỉ tốn tiền 1 lần)."""
import base64, json, os, sys, time, urllib.request, urllib.error

K = os.environ["GEMINI_API_KEY"]
ANH, PROMPT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
img = base64.b64encode(open(ANH, "rb").read()).decode()
PARAM = {"aspectRatio": "9:16", "durationSeconds": 8, "sampleCount": 1, "generateAudio": False, "resolution": "720p"}
MODELS = ["veo-3.1-lite-generate-preview", "veo-3.1-lite-generate-001", "veo-3.1-fast-generate-001",
          "veo-3.1-fast-generate-preview", "veo-3.0-fast-generate-001"]
log = []


def req(url, body=None, method=None):
    r = urllib.request.Request(url, json.dumps(body).encode() if body is not None else None,
                               {"Content-Type": "application/json", "x-goog-api-key": K}, method=method)
    try:
        with urllib.request.urlopen(r, timeout=120) as f:
            return f.status, json.loads(f.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {"loi": e.read().decode(errors="ignore")[:300]}


def vertex(m):
    base = f"https://aiplatform.googleapis.com/v1/publishers/google/models/{m}"
    st, d = req(base + ":predictLongRunning", {"instances": [{"prompt": PROMPT, "image": {"bytesBase64Encoded": img, "mimeType": "image/png"}}], "parameters": PARAM})
    log.append({"duong": "vertex", "model": m, "http": st, "tra_loi": d if st != 200 else "ok"})
    if st != 200:
        return None
    for _ in range(60):
        time.sleep(10)
        st, o = req(base + ":fetchPredictOperation", {"operationName": d["name"]})
        if o.get("done"):
            v = (o.get("response") or {}).get("videos") or []
            if v and v[0].get("bytesBase64Encoded"):
                return base64.b64decode(v[0]["bytesBase64Encoded"])
            log.append({"duong": "vertex", "model": m, "ket_thuc": json.dumps(o)[:400]}); return None
    return None


def gemini(m):
    base = "https://generativelanguage.googleapis.com/v1beta"
    st, d = req(f"{base}/models/{m}:predictLongRunning", {"instances": [{"prompt": PROMPT, "image": {"bytesBase64Encoded": img, "mimeType": "image/png"}}], "parameters": {k: v for k, v in PARAM.items() if k != "generateAudio"}})
    log.append({"duong": "gemini", "model": m, "http": st, "tra_loi": d if st != 200 else "ok"})
    if st != 200:
        return None
    for _ in range(60):
        time.sleep(10)
        st, o = req(f"{base}/{d['name']}")
        if o.get("done"):
            s = (((o.get("response") or {}).get("generateVideoResponse") or {}).get("generatedSamples") or [])
            if s:
                r = urllib.request.Request(s[0]["video"]["uri"], headers={"x-goog-api-key": K})
                with urllib.request.urlopen(r, timeout=120) as f:
                    return f.read()
            log.append({"duong": "gemini", "model": m, "ket_thuc": json.dumps(o)[:400]}); return None
    return None


video = None
for duong in (vertex, gemini):
    for m in MODELS:
        video = duong(m)
        if video:
            open(OUT, "wb").write(video); log.append({"thanh_cong": True, "duong": duong.__name__, "model": m, "byte": len(video)}); break
    if video:
        break
json.dump(log, open(OUT + ".log.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps(log, ensure_ascii=False)[:3000])
sys.exit(0 if video else 1)
