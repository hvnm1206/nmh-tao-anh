// Sinh thu_sang_tac/hat_nhan.json từ bảng hạt nhân (Project: claude/HAT_NHAN_v1.md).
// Chạy: npx tsx thu_sang_tac/tao_hat_nhan.mts
// - "duyet" chỉ được đổi thành true khi anh Hải đã duyệt dòng đó trong chat (ghi ngày giờ vào HAT_NHAN_v1.md).
// - "tranh_nham": id khái niệm (lấy mô tả từ khai_niem.ts, dữ liệu anh đã duyệt) hoặc một dòng chữ thường.
//   Chỉ giám khảo 2 thấy phần này; người viết chỉ thấy câu hạt nhân.
import { writeFileSync } from 'node:fs'
import { KHAI_NIEM } from '../app_day_chuyen/src/du_lieu/khai_niem.ts'

type Dong = { kn: string; hat_nhan: string; hop: 'de' | 'vua' | 'kho'; tranh_nham: string[]; duyet: boolean }
const NGAY_DUYET = '10/12/2026 10:26 — anh Hải: "Đồng ý" (3 dòng thử: cua_so_vo, pygmalion, chi_phi_chim). 22 dòng còn lại CHƯA duyệt.'

const BANG: Dong[] = [
  { kn: 'noi_quy_y_thuc', hop: 'de', tranh_nham: ['thuyet_xy'], duyet: false, hat_nhan: 'Lệnh cấm chỉ giữ được khi có kẻ canh; chỉ khi mỗi con tự hiểu vì sao phải giữ thì lúc vắng kẻ canh mới không ai phạm.' },
  { kn: 'pdca', hop: 'vua', tranh_nham: ['bon_buoc_cai_tien'], duyet: false, hat_nhan: 'Làm một lần rồi thôi, không xem lại kết quả để sửa cách làm, thì lần sau hỏng đúng chỗ cũ; kẻ biết làm – xem – sửa – làm lại thì mỗi lần một khá hơn.' },
  { kn: 'bon_buoc_cai_tien', hop: 'vua', tranh_nham: ['pdca', 'thien_kien_hien_trang', 'kaizen'], duyet: false, hat_nhan: 'Kẻ chịu ngồi nhìn kỹ từng việc mình vẫn làm hằng ngày thì thấy ra chỗ thừa, chỗ vụng rồi đổi cách, và vượt lên; kẻ cứ làm theo lối cũ thì tụt lại dù vẫn chăm như xưa.' },
  { kn: 'mura', hop: 'de', tranh_nham: ['muri', 'kaizen', 'Lo xa, để dành cho lúc khó (kiểu Kiến và Ve)'], duyet: false, hat_nhan: 'Lúc cuống cuồng dồn sức, lúc ngồi không, rốt cuộc vừa phí sức vừa kiệt sức; kẻ làm đều đều theo nhịp lại đi xa hơn.' },
  { kn: 'muri', hop: 'de', tranh_nham: ['mura', 'tang_truong_ben_vung'], duyet: false, hat_nhan: 'Bắt sức mình hay sức kẻ khác gánh quá mức chịu đựng để được nhanh, được nhiều thì làm gãy chính cái đang tạo ra kết quả.' },
  { kn: 'brainstorm', hop: 'de', tranh_nham: ['lang_nghe'], duyet: false, hat_nhan: 'Ý vừa nói ra đã bị chê cười thì về sau không ai dám nói; đến lúc cần, ý cứu nguy lại nằm trong đầu kẻ đã im lặng.' },
  { kn: 'maslow', hop: 'vua', tranh_nham: ['herzberg', 'Động lực làm việc nói chung'], duyet: false, hat_nhan: 'Kẻ đang đói, đang sợ thì không màng tới lời khen hay danh dự; muốn ai làm vì điều cao hơn thì trước hết phải lo cho cái bụng và chỗ an thân của họ.' },
  { kn: 'y_thuc_hoan_thanh', hop: 'vua', tranh_nham: ['uy_quyen'], duyet: false, hat_nhan: 'Làm thay, hay chỉ giao cho kẻ khác nửa việc, thì kẻ ấy không bao giờ được nếm niềm vui tự làm trọn, và dần thôi muốn làm.' },
  { kn: 'qcdmse', hop: 'vua', tranh_nham: ['toi_uu_cuc_bo'], duyet: false, hat_nhan: 'Kẻ chỉ chăm chút một mặt mình giỏi mà bỏ mặc các mặt khác thì chính mặt bị bỏ quên làm hỏng cả việc.' },
  { kn: 'katz', hop: 'vua', tranh_nham: ['Chọn người tài nói chung'], duyet: false, hat_nhan: 'Kẻ giỏi tay nghề nhất chưa chắc dẫn được bầy; kẻ dẫn đầu còn phải hiểu lòng kẻ khác và nhìn được cả quãng đường xa.' },
  { kn: '7qc', hop: 'kho', tranh_nham: ['5why'], duyet: false, hat_nhan: 'Đoán theo cảm giác thì đổ tội nhầm chỗ; chịu đếm và ghi lại xem hỏng ở đâu, bao nhiêu lần thì mới lộ ra thủ phạm thật.' },
  { kn: 'lay_mau', hop: 'vua', tranh_nham: ['kiem_soat_doc_lap'], duyet: false, hat_nhan: 'Muốn biết cả đống thế nào thì thử một ít lấy đều từ khắp nơi là đủ; thử hết thì chẳng còn gì, mà chỉ thử chỗ dễ với tới thì đoán sai cả đống.' },
  { kn: 'quan_ly_bang_mat', hop: 'vua', tranh_nham: ['Truyền đạt, báo tin cho nhau nói chung'], duyet: false, hat_nhan: 'Điều cần giữ được bày ra chỗ ai cũng thấy thì cả bầy cùng canh; chỉ một kẻ biết thì mọi việc đổ lên đầu kẻ ấy.' },
  { kn: 'dst_pdca', hop: 'vua', tranh_nham: ['pdca'], duyet: false, hat_nhan: 'Không hình dung rõ mình muốn tới đâu, không nhìn thẳng mình đang ở đâu, thì càng chăm chỉ càng đi lại đúng lối cũ.' },
  { kn: 'qc_story', hop: 'kho', tranh_nham: ['5why'], duyet: false, hat_nhan: 'Vội chữa ngay chỗ đau mà không lần ra gốc, chữa xong lại không giữ cách làm đúng, thì cái hỏng quay lại.' },
  { kn: 'chinh_sach', hop: 'vua', tranh_nham: ['teamwork'], duyet: false, hat_nhan: 'Cả bầy chung một hướng thì mỗi con tự tìm cách đi vẫn tới cùng chỗ; không chung hướng thì con nào cũng chăm mà bầy vẫn đứng yên hay tản mát.' },
  { kn: '5s', hop: 'de', tranh_nham: ['cua_so_vo'], duyet: false, hat_nhan: 'Chỗ ở bề bộn thì cái bất thường lẫn vào đống bình thường, đến lúc thấy thì đã muộn; gọn gàng thì cái lạ lộ ra ngay.' },
  { kn: 'dai_duong_xanh', hop: 'de', tranh_nham: ['Cạnh tranh, ganh đua nói chung'], duyet: false, hat_nhan: 'Hai kẻ tranh nhau mãi một miếng mồi thì cùng kiệt sức; kẻ tìm ra chỗ kiếm ăn chưa ai để ý thì no đủ mà không phải đánh nhau.' },
  { kn: 'okr', hop: 'kho', tranh_nham: ['smart', 'goodhart'], duyet: false, hat_nhan: 'Đếm việc mình đã làm thì tưởng sắp tới đích; chỉ khi đo xem đích nhích lại gần bao nhiêu mới biết mình chăm chỉ mà vẫn dậm chân tại chỗ.' },
  { kn: 'diem_nghen', hop: 'de', tranh_nham: ['toi_uu_cuc_bo'], duyet: false, hat_nhan: 'Cả đoàn chỉ đi nhanh bằng chỗ chậm nhất; giục những kẻ nhanh đi nhanh thêm chỉ làm dồn ứ thêm phía sau chỗ tắc.' },
  { kn: 'thuyet_xy', hop: 'vua', tranh_nham: ['pygmalion'], duyet: false, hat_nhan: 'Kẻ cầm đầu tin bầy mình lười thì trói buộc chặt, bầy thôi tự giác thật; tin bầy tự lo được thì nới tay, bầy tự lo thật.' },
  { kn: 'pygmalion', hop: 'vua', tranh_nham: ['thuyet_xy'], duyet: true, hat_nhan: 'Được kẻ dẫn dắt tin rằng mình sẽ làm được, kẻ yếu cố hết sức và làm được thật; bị coi là vô dụng, kẻ có tài cũng buông tay.' },
  { kn: 'nguoi_ngoai_cuoc', hop: 'de', tranh_nham: ['y_lai_nhom'], duyet: false, hat_nhan: 'Càng đông kẻ cùng thấy chuyện chẳng lành, mỗi kẻ càng chắc sẽ có kẻ khác ra tay, rốt cuộc không ai làm gì.' },
  { kn: 'cua_so_vo', hop: 'de', tranh_nham: ['5s'], duyet: true, hat_nhan: 'Một chỗ hỏng nhỏ để đó không ai sửa là lời báo cho mọi kẻ rằng "ở đây chẳng ai để ý", thế là kẻ khác bắt đầu phá thêm.' },
  { kn: 'chi_phi_chim', hop: 'de', tranh_nham: ['Kiên trì theo một việc đúng (kiên trì đúng thì không phải bẫy)'], duyet: true, hat_nhan: 'Vì đã lỡ bỏ ra nhiều công sức vào một việc, kẻ ấy không chịu dừng dù đã thấy rõ là sai, càng cố càng mất thêm.' },
]

const tim = (id: string) => KHAI_NIEM.find((k) => k.id === id)
const ra = BANG.map((d) => {
  const k = tim(d.kn)
  if (!k) throw new Error(`Không có khái niệm ${d.kn} trong khai_niem.ts`)
  const tranh = d.tranh_nham.map((t) => {
    const n = tim(t)
    return n ? `${n.ten}: ${n.mo_ta}` : t
  })
  return { kn: d.kn, ten_kn: k.ten, hat_nhan: d.hat_nhan, hop: d.hop, tranh_nham: tranh, duyet: d.duyet }
})
if (ra.length !== 25 || new Set(ra.map((r) => r.kn)).size !== 25) throw new Error('Bảng phải đủ 25 khái niệm, không trùng')
writeFileSync(new URL('./hat_nhan.json', import.meta.url), JSON.stringify({ nguon: 'Project: claude/HAT_NHAN_v1.md', ngay_duyet: NGAY_DUYET, bang: ra }, null, 1) + '\n')
console.log(`Ghi ${ra.length} hạt nhân, đã duyệt: ${ra.filter((r) => r.duyet).length}`)
