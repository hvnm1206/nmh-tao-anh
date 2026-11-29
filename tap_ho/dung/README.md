# Dựng một tập (chạy trên máy có Node 22, Python 3, ffmpeg, Chromium)

GiveMotion (khung dựng thẻ quản trị) nằm ở repo nmh-vps-deploy: `du-an/ngu_ngon_studio/may/cong_cu/givemotion/src/cli.js`.

```bash
# 1. Chỉnh tốc độ đọc (đã chốt 1.3)
./toc_do_giong.sh ../tai_san /tmp/ts_nhanh 1.3
mkdir -p /tmp/tap && cp ../spec.json /tmp/tap/ && ln -sfn /tmp/ts_nhanh /tmp/tap/tai_san
# 2. Lịch cảnh + trang thẻ quản trị (in ra số khung bắt đầu/kết thúc của thẻ)
node dung.mjs /tmp/tap/tai_san /tmp/dung && python3 -c "import re,json;D=json.loads(re.search(r'const D = (\{.*?\});\n',open('/tmp/dung/index.html').read()).group(1));print(round(D['the']['bd']*24),round(D['tong']*24))"
# 3. Render riêng phần thẻ quản trị (A-B lấy từ bước 2)
(cd /tmp/dung && node <GIVEMOTION>/cli.js render index.html --frames A-B --no-cache -o /tmp/the.mp4)
# 4. Ghép: video Seedance từng cảnh + phụ đề + tiếng chuẩn hóa + thẻ
THE_RIENG=1 python3 ghep_video.py /tmp/dung/index.html /tmp/the.mp4 ../video ra.mp4
```
