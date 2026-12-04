// Khóa an toàn (audit 04/12): mọi lệnh ghi/xóa/tốn tiền gửi tới /api/ phải kèm mã truy cập NMH (header x-ma-nmh).
// Gắn một lần ở đây cho mọi fetch của app, thay vì sửa từng chỗ gọi. Mã lưu trong trình duyệt của anh Hải.
const KHOA_MA = 'nmh_ma_truy_cap'
const doc = () => { try { return localStorage.getItem(KHOA_MA) ?? '' } catch { return '' } }
const luu = (m: string) => { try { if (m) localStorage.setItem(KHOA_MA, m); else localStorage.removeItem(KHOA_MA) } catch { /* bỏ qua */ } }

const goc = window.fetch.bind(window)
let daKiem = false
let dangHoi: Promise<boolean> | null = null

// Hỏi mã (tối đa 3 lần) và kiểm với máy chủ; trả true khi mã đúng
function hoiMa(): Promise<boolean> {
  dangHoi ??= (async () => {
    for (let lan = 0; lan < 3; lan++) {
      const m = doc() || (window.prompt(lan ? 'Mã truy cập chưa đúng. Nhập lại mã truy cập NMH:' : 'Nhập mã truy cập NMH (một lần trên máy này):') ?? '').trim()
      if (!m) return false
      const r = await goc('/api/kiem-ma', { method: 'POST', headers: { 'x-ma-nmh': m } }).catch(() => null)
      if (r?.ok) { luu(m); daKiem = true; return true }
      luu('')
      if (r && r.status !== 401) return false // lỗi mạng/máy chủ: không hỏi tiếp
    }
    return false
  })().finally(() => { dangHoi = null })
  return dangHoi
}

window.fetch = async (input: RequestInfo | URL, init: RequestInit = {}) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const can = method !== 'GET' && method !== 'HEAD' && /^(\/|https?:\/\/[^/]*nmh-day-chuyen-phim[^/]*\/)api\//.test(url) && !url.includes('/api/kiem-ma')
  if (!can) return goc(input, init)
  await kiemBanMoi()
  if (!daKiem && !(await hoiMa())) throw new Error('Chưa có mã truy cập NMH — chưa gửi lệnh')
  const gui = () => { const h = new Headers(init.headers); h.set('x-ma-nmh', doc()); return goc(input, { ...init, headers: h }) }
  let r = await gui()
  if (r.status === 401) { daKiem = false; luu(''); if (await hoiMa()) r = await gui() }
  return r
}

// Tự nhận bản mới (sự cố 04/12 23:53: tab mở từ trước khi deploy vẫn chạy giao diện cũ, lệch với máy chủ mới).
// So tệp mã đang chạy với tệp mã trên trang chủ; khác thì tải lại trang. Kiểm khi mở app, khi quay lại tab, và trước mỗi lệnh ghi.
const banDangChay = [...document.scripts].map((s) => s.src).find((x) => /\/assets\/index-[^/]+\.js$/.test(x)) ?? ''
export async function kiemBanMoi() {
  if (!banDangChay) return
  try {
    const html = await (await goc('/', { cache: 'no-store' })).text()
    const moi = html.match(/\/assets\/index-[^"']+\.js/)?.[0]
    if (moi && !banDangChay.endsWith(moi)) { location.reload(); await new Promise(() => {}) } // dừng lệnh cũ, chờ trang tải lại
  } catch { /* mất mạng thì bỏ qua */ }
}
void kiemBanMoi()
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void kiemBanMoi() })
