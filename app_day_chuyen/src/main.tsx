import { dangKyKhaiNiemB, type KhaiNiemB } from './du_lieu/khai_niem.ts'
import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './ma' // gắn mã truy cập vào mọi lệnh ghi/tốn tiền — phải nạp trước kho
import App from './App.tsx'
import { taiMayChu } from './kho'
import { themSangTac, type TruyenVang } from './du_lieu/danh_sach_vang'
void taiMayChu()

// Một tập lỗi dữ liệu không được làm trắng cả app: hiện lỗi và nút về trang chủ.
class ChanLoi extends Component<{ children: ReactNode }, { loi: string }> {
  state = { loi: '' }
  static getDerivedStateFromError(e: Error) { return { loi: String(e?.message ?? e) } }
  componentDidMount() { window.addEventListener('hashchange', () => this.setState({ loi: '' })) }
  render() {
    if (!this.state.loi) return this.props.children
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui' }}>
        <b>Trang này gặp lỗi hiển thị:</b> {this.state.loi}
        <div style={{ marginTop: 12 }}><a href="#/" onClick={() => this.setState({ loi: '' })}>← Về trang chủ</a></div>
      </div>
    )
  }
}
// Truyện sáng tác anh đã duyệt vào kho (dây chuyền sáng tác) phải có trong danh sách vàng TRƯỚC khi vẽ trang,
// nếu không màn C0 sẽ tưởng truyện "đã bỏ khỏi kho". Mạng chậm quá 4 giây thì vẽ trước, nạp xong vẽ lại.
const ve = () => createRoot(document.getElementById('root')!).render(<StrictMode><ChanLoi><App /></ChanLoi></StrictMode>)
export async function napKhoSangTac() {
  const r = await fetch('/api/sang-tac-kho?chi=kho', { cache: 'no-store' })
  if (r.ok) { const d = (await r.json()) as { kho: TruyenVang[]; khai_niem_b?: KhaiNiemB[] }; dangKyKhaiNiemB(d.khai_niem_b ?? []); themSangTac(d.kho ?? []) }  // khái niệm Động cơ B đăng ký TRƯỚC khi nạp truyện
}
let daVe = false
const cho = setTimeout(() => { daVe = true; ve() }, 4000)
napKhoSangTac().catch(() => {}).finally(() => { clearTimeout(cho); if (!daVe) ve(); else window.dispatchEvent(new HashChangeEvent('hashchange')) })
