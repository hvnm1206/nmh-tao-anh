# App dây chuyền làm phim · Bước A (03/12/2026)

Live: https://nmh-day-chuyen-phim.netlify.app · Spec: Project "NMH Ngụ ngôn Quản trị" → `claude/A3_App_Day_chuyen_v2.md`.

React 19 + Vite + TypeScript + Tailwind v4. Không CSDL: dữ liệu mẫu đóng gói ở `src/du_lieu/` (kịch bản và lệnh ảnh chép từ `tap_2d_ho/`), ảnh/tiếng lấy từ repo này qua raw.githubusercontent.com (ghim commit 51da059). Trạng thái duyệt/phiếu/luật sửa lưu trong localStorage của trình duyệt.

Phim `public/phim/vua_ho_2d.mp4` = `python3 may_2d/dung_2d.py tap_2d_ho ra.mp4` rồi hạ 720p (`ffmpeg -vf scale=1280:720 -crf 26 -movflags +faststart`).

    npm ci && npm run build   # ra dist/

Deploy: site Netlify `nmh-day-chuyen-phim` (netlify.toml: build `npm run build`, publish `dist`).
