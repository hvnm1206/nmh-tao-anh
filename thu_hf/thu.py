# Thử tạo video từ ảnh s12 qua các bản chạy thử miễn phí (ZeroGPU) của mô hình mở Wan 2.2 trên Hugging Face.
# Tự đọc API của từng Space, điền ảnh + câu lệnh, giữ mặc định cho tham số khác. Ghi ra thu_hf/<ten>.mp4 + log.
import json, os, shutil, time, traceback
from gradio_client import Client, handle_file
ANH = 'tap_ho/tai_san/s12.png'
PROMPT = ("The tiger king roars in fury: head thrusts forward, jaws open wide, whiskers and fur tremble, eyes blazing, "
          "dust drifting in the air, slow cinematic camera push-in. Realistic natural animal motion.")
SPACES = [('wan14b_fast', 'zerogpu-aoti/wan2-2-fp8da-aoti-faster'), ('wan14b_fast_b', 'r3gm/wan2-2-fp8da-aoti-preview'),
          ('wan5b_fast', 'KingNish/wan2-2-fast'), ('wan5b', 'Smikke/wan2-video-generation')]
tok = os.environ.get('HF_TOKEN') or None
def tim_video(x):
    if isinstance(x, str) and x.lower().endswith(('.mp4', '.webm', '.mov')) and os.path.exists(x): return x
    if isinstance(x, dict):
        for v in x.values():
            r = tim_video(v)
            if r: return r
    if isinstance(x, (list, tuple)):
        for v in x:
            r = tim_video(v)
            if r: return r
for ten, sp in SPACES:
    print('=====', ten, sp, flush=True); t0 = time.time()
    try:
        c = Client(sp, token=tok) if tok else Client(sp)
        api = c.view_api(return_format='dict', print_info=False)
        eps = api['named_endpoints']
        # chọn endpoint có tham số ảnh
        cand = [(n, e) for n, e in eps.items() if any('image' in (p.get('parameter_name') or p.get('label') or '').lower() or
                 'Image' in str(p.get('component')) for p in e['parameters'])]
        cand.sort(key=lambda ne: ('video' not in ne[0] and 'generate' not in ne[0], len(ne[1]['parameters'])))
        if not cand: print('không có endpoint ảnh:', list(eps)); continue
        name, ep = cand[0]; kw = {}
        for p in ep['parameters']:
            pn = p.get('parameter_name'); lab = (pn or p.get('label') or '').lower(); comp = str(p.get('component'))
            if 'last' in lab or 'end' in lab: kw[pn] = p.get('parameter_default') if p.get('parameter_has_default') else None
            elif 'image' in lab or comp == 'Image': kw[pn] = handle_file(ANH)
            elif 'negative' in lab: kw[pn] = p.get('parameter_default', '') or 'static, blurry, deformed, morphing, text'
            elif 'prompt' in lab: kw[pn] = PROMPT
            elif 'duration' in lab or 'second' in lab: kw[pn] = 3.0
            elif p.get('parameter_has_default'): kw[pn] = p.get('parameter_default')
        print('endpoint', name, json.dumps({k: (v if isinstance(v, (int, float, str, bool, type(None))) else 'FILE') for k, v in kw.items()}, ensure_ascii=False), flush=True)
        out = c.predict(api_name=name, **kw)
        v = tim_video(out)
        if not v: print('không thấy video trong kết quả:', str(out)[:300]); continue
        shutil.copy(v, f'thu_hf/{ten}.mp4'); print('XONG', ten, f'{time.time() - t0:.0f}s', flush=True)
    except Exception as e:
        print('LỖI', ten, type(e).__name__, str(e)[:500], flush=True)
