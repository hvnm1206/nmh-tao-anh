# Thử tạo video từ 1 ảnh trên máy nhà (RTX 3050 6GB) bằng mô hình mở Wan 2.2 TI2V-5B. Không cần khóa, không tốn tiền.
import sys, time
sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')  # nhật ký Windows mặc định cp1252, không ghi được tiếng Việt
import torch
from diffusers import WanImageToVideoPipeline, AutoencoderKLWan
from diffusers.utils import export_to_video, load_image

anh, ra = sys.argv[1], sys.argv[2]
W, H, KHUNG, BUOC = 960, 544, 49, 30          # ~2 giây ở 24 khung/giây
t0 = time.time()
mid = "Wan-AI/Wan2.2-TI2V-5B-Diffusers"
print("Đang nạp mô hình (lần đầu tải khoảng 30 GB)...", flush=True)
vae = AutoencoderKLWan.from_pretrained(mid, subfolder="vae", torch_dtype=torch.float32)
pipe = WanImageToVideoPipeline.from_pretrained(mid, vae=vae, torch_dtype=torch.bfloat16)
pipe.enable_sequential_cpu_offload()           # card 6 GB: đưa từng lớp lên GPU, phần còn lại nằm ở RAM
pipe.vae.enable_tiling()

img = load_image(anh).convert("RGB")
r = max(W / img.width, H / img.height); img = img.resize((round(img.width * r), round(img.height * r)))
x, y = (img.width - W) // 2, (img.height - H) // 2; img = img.crop((x, y, x + W, y + H))

prompt = ("The tiger king roars in fury: head thrusts forward, jaws open wider, whiskers and fur tremble, "
          "eyes blazing, dust drifting in the air, slow cinematic camera push-in. Realistic natural animal motion.")
neg = "static, frozen, blurry, distorted face, extra limbs, deformed, morphing, text, watermark, low quality"
print("Bắt đầu tạo video...", flush=True)
out = pipe(image=img, prompt=prompt, negative_prompt=neg, height=H, width=W, num_frames=KHUNG,
           num_inference_steps=BUOC, guidance_scale=5.0).frames[0]
export_to_video(out, ra, fps=24)
print(f"XONG: {ra} · tổng thời gian {(time.time() - t0) / 60:.1f} phút", flush=True)
