import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './ma' // gắn mã truy cập vào mọi lệnh ghi/tốn tiền — phải nạp trước kho
import App from './App.tsx'
import { taiMayChu } from './kho'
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
createRoot(document.getElementById('root')!).render(<StrictMode><ChanLoi><App /></ChanLoi></StrictMode>)
