#!/bin/bash
# Chỉnh tốc độ đọc cho cả tập, giữ nguyên cao độ giọng. Dùng: toc_do_giong.sh <thư mục tài sản gốc> <thư mục ra> <hệ số, vd 1.3>
# Sau đó chạy lại dung.mjs (tính lại lịch cảnh) và ghep_video.py.
set -e; mkdir -p "$2"; cp "$1"/*.png "$2"/
for f in "$1"/*.wav; do ffmpeg -loglevel error -y -i "$f" -af "atempo=$3" "$2/$(basename "$f")"; done
