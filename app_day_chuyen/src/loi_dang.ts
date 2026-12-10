// Lời đăng Facebook/Reels soạn sẵn cho mỗi phim, lấy từ dữ liệu đã có (danh sách vàng, khái niệm, lời bình).
// Không gọi GPT, không tốn tiền. Khung: tên truyện · câu móc · khái niệm · câu hỏi mời bình luận · nguồn · hashtag.
import { DANH_SACH_VANG, knHieuLuc } from './du_lieu/danh_sach_vang'
import { heMe, tangCua, timKhaiNiem } from './du_lieu/khai_niem'
import type { Tap } from './du_lieu/mau'

const SACH: Record<string, string> = { 韓非子: 'Hàn Phi Tử', 呂氏春秋: 'Lã thị Xuân Thu', 戰國策: 'Chiến quốc sách', 列子: 'Liệt Tử', 莊子: 'Trang Tử', 漢書: 'Hán thư', 史記: 'Sử ký', 柳宗元: 'Liễu Tông Nguyên' }
const nguonNgan = (id: string, nguon: string) =>
  id.startsWith('aesop') ? 'Aesop'
    : id.startsWith('kry') ? 'Krylov'
      : id.startsWith('bdk') ? 'Bách dụ kinh'
        : id.startsWith('zh') ? (SACH[nguon.split(/[·(]/)[0].trim()] ?? nguon.split(/[·(]/)[0].trim())
          : id.startsWith('tcnn') ? 'Truyện cổ nước Nam (Nguyễn Văn Ngọc)'
            : nguon

const hashtag = (s: string) => '#' + s.split(/[\s\-–,()]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('')

const cauDau = (s: string) => (s.match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim()

export function soanLoiDang(tap: Tap): string {
  const pc = tap.phan_canh
  const kb = pc?.kich_ban
  const yt = tap.y_truyen?.chon != null ? tap.y_truyen.ds[tap.y_truyen.chon] : undefined
  const vang = yt?.kho_id ? DANH_SACH_VANG.find((v) => v.id === yt.kho_id) : undefined
  const kn = timKhaiNiem(knHieuLuc(tap.phieu?.khai_niem ?? vang?.kn, vang?.id) ?? '')
  const ten = vang?.ten ?? kb?.ten ?? yt?.ten_tam ?? tap.ten
  const hoi = pc?.loi_binh?.hoi || kb?.the?.hoi || ''
  const dong: string[] = [ten]
  if (vang) dong.push(cauDau(vang.tom_tat))
  if (kn) dong.push('', `Khái niệm: ${kn.ten[0].toUpperCase() + kn.ten.slice(1)}.${vang ? ' ' + vang.vi_sao : ''}`)
  const tg = tangCua(kn?.id), hm = heMe(kn?.id) // ngôi nhà quản trị: người đọc thấy phim này là viên gạch nào
  if (kn && tg) dong.push(`Ngôi nhà quản trị: ${tg.nhan}${hm && hm.vai !== 'hệ thống' ? ` › ${hm.he}` : ''} › ${kn.ten}.`)
  if (hoi) dong.push('', hoi)
  if (vang) dong.push('', vang.loai === 'sang_tac' ? 'Truyện: sáng tác của NMH' : `Truyện gốc: ${nguonNgan(vang.id, vang.nguon)}`)
  dong.push(['#NgụNgônQuảnTrị', kn ? hashtag(kn.ten) : '', hm && hm.vai !== 'hệ thống' ? hashtag(hm.he) : '', '#QuảnTrị'].filter(Boolean).join(' '))
  return dong.join('\n')
}
