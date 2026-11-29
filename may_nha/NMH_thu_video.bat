@echo off
chcp 65001 >nul
title NMH - thu tao video tren may nha
setlocal
set "GOC=%~dp0nmh_video"
mkdir "%GOC%" 2>nul & cd /d "%GOC%"
set "HF_HOME=%GOC%\mo_hinh"
echo === NMH: thu tao 1 doan video ngan tu anh, chay tren card NVIDIA cua may ===
echo Can khoang 30 GB o dia trong o thu muc: %GOC%
nvidia-smi >nul 2>&1 || (echo [LOI] Khong thay card NVIDIA hoac driver. & pause & exit /b 1)

where uv >nul 2>&1 || (
  echo [1/4] Cai uv ^(trinh quan ly Python^)...
  powershell -ExecutionPolicy Bypass -NoProfile -Command "irm https://astral.sh/uv/install.ps1 | iex"
  set "PATH=%USERPROFILE%\.local\bin;%PATH%"
)
if not exist ".venv\Scripts\python.exe" (
  echo [2/4] Tao moi truong Python va cai thu vien ^(khoang 3 GB^)...
  uv venv --python 3.11 .venv || goto loi
  uv pip install --python .venv\Scripts\python.exe torch --index-url https://download.pytorch.org/whl/cu124 || goto loi
  uv pip install --python .venv\Scripts\python.exe "diffusers>=0.35" transformers accelerate sentencepiece ftfy imageio imageio-ffmpeg pillow || goto loi
)
echo [3/4] Tai anh canh va ma thu...
curl -L -s -o s12.png https://raw.githubusercontent.com/hvnm1206/nmh-tao-anh/main/tap_ho/tai_san/s12.png || goto loi
curl -L -s -o thu_canh.py https://raw.githubusercontent.com/hvnm1206/nmh-tao-anh/main/may_nha/thu_canh.py || goto loi
echo [4/4] Tao video ^(co the mat 30-90 phut, cu de may chay^)...
.venv\Scripts\python.exe thu_canh.py s12.png ho_gam.mp4 > nhat_ky.txt 2>&1
type nhat_ky.txt | findstr /C:"XONG" && (explorer "%GOC%" & echo Gui file ho_gam.mp4 cho Claude.) || (echo [LOI] Xem nhat_ky.txt va gui cho Claude. & explorer "%GOC%")
pause
exit /b 0
:loi
echo [LOI] Buoc cai dat bi loi. Chup man hinh cua so nay gui Claude.
pause
exit /b 1
