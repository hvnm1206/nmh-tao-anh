// Danh mục khái niệm quản trị để chọn ở phiếu đặt phim.
// Xương sống: khung đào tạo – tư vấn anh Hải xây dựng và đã áp dụng ở VTCC (BC1, BC2, MC1, MC2, MC3, TQM, 5S, KAIZEN),
// cộng một nhóm "Mở rộng" gồm các học thuyết quản trị phổ biến khác.
// ten: cụm tên được ĐỌC NGUYÊN VĂN trong lời bình (mã kiểm). goc: tên gốc / tác giả / bài VTCC. mo_ta: bản chất, lời thường.
// luu_y: giới hạn để dùng đúng (yêu cầu gốc: không tuyệt đối hóa học thuyết). cap: người xem hợp nhất.
// he_thong: hệ thống áp dụng trong doanh nghiệp (từ phần "Áp dụng thực tế doanh nghiệp" của khung VTCC) — gợi ý cho mục Ứng dụng.
// Id cũ giữ nguyên để các tập đã đặt không lệch. Anh Hải sửa/bổ sung được.

export type Cap = 'nhan_vien' | 'ql_truc_tiep' | 'ql_trung_gian' | 'ql_cao_cap'
export const TEN_CAP: Record<Cap, string> = { nhan_vien: 'Nhân viên', ql_truc_tiep: 'Quản lý trực tiếp', ql_trung_gian: 'Quản lý cấp trung', ql_cao_cap: 'Quản lý cấp cao' }
export type KhaiNiem = { id: string; nhom: string; ten: string; goc: string; mo_ta: string; luu_y?: string; cap: Cap[]; he_thong?: string }

const NV: Cap[] = ['nhan_vien']
const QL: Cap[] = ['ql_truc_tiep', 'ql_trung_gian', 'ql_cao_cap'], TAT_CA: Cap[] = ['nhan_vien', ...QL]

export const KHAI_NIEM: KhaiNiem[] = [
  // ---------- 0. Nền tảng làm việc (BC1 – nhân viên) ----------
  { id: 'teamwork', nhom: 'Nền tảng làm việc (nhân viên)', ten: 'ba nguyên tắc làm việc nhóm', goc: 'VTCC BC1 – Thành lập Đội', cap: TAT_CA, mo_ta: 'Một đội làm được việc khi có mục tiêu chung, mỗi người đảm nhận một vai trò khác nhau, và các vai hợp lực, giúp đỡ nhau; thiếu một trong ba thì đông người vẫn không thành đội.', he_thong: 'Thành lập các ủy ban chức năng (an toàn, cải tiến…) có mục tiêu và vai trò rõ.' },
  { id: 'noi_quy_y_thuc', nhom: 'Nền tảng làm việc (nhân viên)', ten: 'nội quy và ý thức', goc: 'VTCC BC1 – Nội quy và Ý thức', cap: TAT_CA, mo_ta: 'Nội quy chỉ giữ được khi nó thành ý thức của từng người; ý thức lộ ra ở tác phong và cách cư xử hằng ngày, không phải ở tờ giấy dán trên tường.', he_thong: 'Ủy ban Đạo đức giám sát thực hiện nội quy.' },
  { id: 'pdca', nhom: 'Nền tảng làm việc (nhân viên)', ten: 'vòng PDCA', goc: 'Plan – Do – Check – Act (Shewhart, Deming); VTCC BC1 – Cách xúc tiến công việc', cap: TAT_CA, mo_ta: 'Lập kế hoạch, làm, kiểm tra kết quả, rồi điều chỉnh và lặp lại; mỗi vòng quay đưa chất lượng công việc lên một nấc, không phải làm một lần là xong.', he_thong: 'Lập kế hoạch công việc và báo cáo kết quả định kỳ theo PDCA.' },
  { id: 'bon_buoc_cai_tien', nhom: 'Nền tảng làm việc (nhân viên)', ten: 'bốn bước cải tiến', goc: 'VTCC BC1 – Cải tiến công việc', cap: TAT_CA, mo_ta: 'Ghi chép hiện trạng, phân tích, tìm phương pháp mới, rồi báo cáo và áp dụng; theo thời gian, không cải tiến tức là đang tụt hậu chứ không đứng yên.', he_thong: 'Hệ thống "Đề xuất cải tiến" và Ủy ban cải tiến trong doanh nghiệp.' },
  { id: '5w2h', nhom: 'Nền tảng làm việc (nhân viên)', ten: 'phương pháp 5W2H', goc: 'What, Why, Where, When, Who, How, How much; VTCC BC1, MC1', cap: TAT_CA, mo_ta: 'Một kế hoạch hay một việc giao chỉ rõ khi trả lời đủ: làm gì, vì sao, ở đâu, khi nào, ai làm, làm thế nào, tốn bao nhiêu; thiếu câu nào là chỗ đó dễ hiểu lệch.' },
  { id: '5why', nhom: 'Nền tảng làm việc (nhân viên)', ten: 'phương pháp 5 Tại sao', goc: '5 Whys (Sakichi Toyoda, Toyota); VTCC BC1', cap: TAT_CA, mo_ta: 'Hỏi "tại sao" liên tiếp cho đến khi chạm nguyên nhân gốc; sửa triệu chứng thì vấn đề quay lại.', luu_y: 'Con số 5 là ước lệ; có vấn đề có nhiều nguyên nhân cùng lúc.' },
  { id: 'dong_co', nhom: 'Nền tảng làm việc (nhân viên)', ten: 'động cơ làm việc', goc: 'VTCC BC1 – Công việc và bản thân', cap: NV, mo_ta: 'Người hiểu mình làm việc để tích lũy năng lực và đi tới điều mình mong muốn sẽ tự giác hơn người chỉ làm vì được giao; câu hỏi "mình làm việc cho ai" quyết định cách làm việc.' },
  // ---------- 0. Trách nhiệm và phát triển (BC2 – nhân viên) ----------
  { id: 'reaching_out', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'tinh thần Reaching Out', goc: 'VTCC BC2 – Công việc và trách nhiệm', cap: TAT_CA, mo_ta: 'Mỗi người với ra thêm một chút ngoài phần việc được giao để không còn khoảng trống giữa các phần việc; dù ai cũng cố gắng, vẫn có việc bị bỏ trống nếu ai cũng chỉ làm đúng phần mình.' },
  { id: 'quan_he_cv_tc', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'quan hệ công việc và quan hệ tình cảm', goc: 'VTCC BC2 – Những mối quan hệ tại nơi làm việc', cap: TAT_CA, mo_ta: 'Nơi làm việc có hai loại quan hệ: quan hệ do vai trò, trách nhiệm tạo ra và quan hệ do tình cảm cá nhân; để tình cảm lấn vào quan hệ công việc (hay ngược lại) thì cả chất lượng việc lẫn giao tiếp đều hỏng.' },
  // 07/12: tách '3m' thành ba khái niệm — mỗi phim đúng một khái niệm (Chuẩn 1.1); giám khảo đã chặn P-016 vì lời bình phải giải nghĩa cả ba.
  { id: 'muda', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'Muda', goc: 'Muda – một trong 3M của Toyota (Muda, Mura, Muri); VTCC BC2', cap: TAT_CA, mo_ta: 'Muda là lãng phí: phần công sức, đi lại, chờ đợi, làm thừa bỏ ra mà không làm công việc tiến thêm, khách không trả tiền cho nó. Bận rộn chưa chắc là tạo ra giá trị.' },
  { id: 'mura', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'Mura', goc: 'Mura – một trong 3M của Toyota (Muda, Mura, Muri); VTCC BC2', cap: TAT_CA, mo_ta: 'Mura là sự không đều: việc lúc dồn lúc thả, lúc làm gấp lúc bỏ không. Không đều sinh ra cả lãng phí lẫn quá sức; cách chữa là san đều, làm đều đặn theo nhịp.' },
  { id: 'muri', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'Muri', goc: 'Muri – một trong 3M của Toyota (Muda, Mura, Muri); VTCC BC2', cap: TAT_CA, mo_ta: 'Muri là quá sức: bắt người, máy hay nguồn lực gánh quá khả năng; ép nhanh hơn sức thì hỏng chính nguồn tạo ra kết quả.' },
  { id: 'phat_hien_van_de', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'kỹ năng cảm nhận hiện trường', goc: 'VTCC BC2 – Cách phát kiến và trình bày', cap: TAT_CA, mo_ta: 'Nhìn công việc bằng những câu hỏi: chất lượng có tốt hơn được không, rẻ hơn, nhanh hơn, an toàn hơn, dùng người hợp lý hơn, môi trường gọn hơn, vận hành trơn hơn; vấn đề chỉ lộ ra với người biết đặt câu hỏi.' },
  { id: 'kyt', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'huấn luyện dự đoán nguy hiểm', goc: 'KYT – Kiken Yochi Training (Nhật Bản); VTCC BC2', cap: TAT_CA, mo_ta: 'Trước khi làm, cả nhóm nhìn hiện trường, cùng chỉ ra chỗ có thể gây tai nạn hay sai hỏng và thống nhất điểm phải chú ý; nguy cơ được nói ra trước thì ít khi thành sự cố.' },
  { id: 'brainstorm', nhom: 'Trách nhiệm và phát triển (nhân viên)', ten: 'phương pháp động não', goc: 'Brainstorming (Alex Osborn); VTCC BC2', cap: TAT_CA, mo_ta: 'Cả nhóm đưa ra thật nhiều ý, chưa phán xét ngay, rồi mới chọn lọc; chê sớm thì ý hay không kịp nói ra.' },
  // ---------- 1. Quản lý trực tiếp (MC1) ----------
  { id: 'smart', nhom: 'Quản lý trực tiếp', ten: 'nguyên tắc SMART', goc: 'SMART (George T. Doran, 1981); VTCC MC1 – Mục tiêu và kế hoạch', cap: QL, mo_ta: 'Mục tiêu tốt phải cụ thể, đo được, khả thi, gắn với điều cần đạt và có hạn chót; mục tiêu mơ hồ khiến mỗi người tự hiểu một kiểu.', he_thong: 'Mục tiêu nhỏ cho từng hạng mục quản lý, báo cáo định kỳ.' },
  { id: 'breakdown', nhom: 'Quản lý trực tiếp', ten: 'chia nhỏ mục tiêu', goc: 'Breakdown; VTCC MC1, MC2', cap: QL, mo_ta: 'Mục tiêu lớn của tổ chức được chia thành mục tiêu nhỏ cho từng bộ phận, từng người, từng giai đoạn; ai cũng biết phần mình góp vào đâu thì sức của nhiều người mới cộng lại được.', he_thong: 'Mục tiêu lớn từng lĩnh vực → mục tiêu nhỏ từng hạng mục → kế hoạch định kỳ.' },
  { id: 'vai_tro_xa_hoi', nhom: 'Quản lý trực tiếp', ten: 'các mối quan hệ ràng buộc của doanh nghiệp', goc: 'VTCC MC1 – Vai trò của chúng ta (các bên liên quan)', cap: QL, mo_ta: 'Doanh nghiệp gắn với khách hàng, nhân viên, nhà cung cấp, đại lý, cổ đông, chính quyền, dân cư địa phương; mỗi việc làm bên trong đều để lại ảnh hưởng tốt hay xấu ra bên ngoài.' },
  { id: 'lang_nghe', nhom: 'Quản lý trực tiếp', ten: 'nghe và lắng nghe', goc: 'VTCC MC1 – Giao tiếp', cap: TAT_CA, mo_ta: 'Nghe là tiếp nhận lời; lắng nghe là cố hiểu ý và cảm xúc của người nói; người quản lý chỉ nghe mà không lắng nghe thì thông tin thật của cấp dưới không lên tới mình.' },
  { id: 'maslow', nhom: 'Quản lý trực tiếp', ten: 'tháp nhu cầu Maslow', goc: "Maslow's hierarchy of needs (1943); VTCC MC1 – Sự thỏa mãn trong công việc", cap: QL, mo_ta: 'Con người có nhiều tầng nhu cầu: sinh tồn, an toàn, thuộc về, được tôn trọng, được phát triển; nhu cầu chưa được đáp ứng chi phối hành vi mạnh nhất.', luu_y: 'Là mô hình tham chiếu, không phải thứ tự cứng đúng với mọi người.' },
  { id: 'y_thuc_hoan_thanh', nhom: 'Quản lý trực tiếp', ten: 'ý thức hoàn thành công việc', goc: 'VTCC MC1 – Sự thỏa mãn trong công việc', cap: QL, mo_ta: 'Cảm giác thỏa mãn khi tự mình làm trọn một việc có ý nghĩa là nguồn động lực bền; người quản lý giao việc nửa vời hay làm thay sẽ lấy mất cảm giác ấy của nhân viên.' },
  { id: 'diem_manh', nhom: 'Quản lý trực tiếp', ten: 'phát huy điểm mạnh', goc: 'VTCC MC1 – Kiểm soát điểm mạnh và phẩm chất đặc biệt', cap: QL, mo_ta: 'Mỗi người có những phẩm chất đặc biệt; người quản lý nhận ra điểm mạnh của từng người để sắp xếp, phân công và hỗ trợ thì được việc hơn là chỉ chăm chăm sửa điểm yếu.' },
  // ---------- 2. Quản lý cấp trung (MC2) ----------
  { id: 'qcdmse', nhom: 'Quản lý cấp trung', ten: 'quản lý tổng thể QCDMSE', goc: 'Quality – Cost – Delivery – Manpower – Safety – Environment; VTCC MC2', cap: ['ql_trung_gian', 'ql_cao_cap'], mo_ta: 'Người quản lý phải trông cả sáu mặt: chất lượng, giá thành, giao hàng, nhân lực, an toàn, môi trường; giỏi chuyên môn một mặt mà bỏ các mặt khác thì chưa phải là quản lý.', he_thong: 'Phân loại lĩnh vực QCDMSE → hạng mục quản lý → mục tiêu SMART → kế hoạch 5W2H/PDCA → báo cáo định kỳ.' },
  { id: 'katz', nhom: 'Quản lý cấp trung', ten: 'ba kỹ năng của người quản lý', goc: 'Robert Katz (1955): kỹ năng kỹ thuật, con người, khái niệm; VTCC – Kỹ năng của người quản lý', cap: QL, mo_ta: 'Người quản lý cần kỹ năng kỹ thuật, kỹ năng con người và kỹ năng định hướng, khái niệm; càng lên cao, kỹ năng kỹ thuật càng ít quyết định, còn khả năng nhìn tổng thể và định hướng càng quan trọng.' },
  { id: 'chi_dan_cong_viec', nhom: 'Quản lý cấp trung', ten: 'chỉ dẫn công việc bốn bước', goc: 'TWI Job Instruction; VTCC MC2 – Chỉ dẫn công việc', cap: QL, mo_ta: 'Chuẩn bị người học, trình bày cách làm, cho làm thử và sửa, rồi theo dõi; nếu nhân viên chưa học được thì đó là lỗi của người dạy chưa chỉ dẫn đúng.' },
  { id: 'xung_dot', nhom: 'Quản lý cấp trung', ten: 'giải quyết xung đột', goc: 'VTCC MC2 – Giao tiếp tốt và giải quyết xung đột', cap: QL, mo_ta: 'Xung đột ở nơi làm việc có nguyên nhân (lợi ích, thông tin, cách hiểu, quan hệ); dẹp bề mặt cho yên thì nó quay lại, tìm đúng nguyên nhân và đi theo từng bước thì mới gỡ được.' },
  { id: 'phong_cach_lanh_dao', nhom: 'Quản lý cấp trung', ten: 'phong cách lãnh đạo theo tình huống', goc: 'Situational leadership (Hersey, Blanchard); VTCC MC2 – Bổn phận và trách nhiệm', cap: QL, mo_ta: 'Không có một phong cách lãnh đạo đúng cho mọi người: tùy năng lực và mức cam kết của nhân viên mà người quản lý chỉ đạo, kèm cặp, hỗ trợ hay ủy thác.' },
  { id: '7qc', nhom: 'Quản lý cấp trung', ten: 'bảy công cụ QC', goc: '7 QC tools (Kaoru Ishikawa); VTCC MC2 – Chỉ dẫn QC', cap: QL, mo_ta: 'Phiếu kiểm tra, biểu đồ Pareto, biểu đồ xương cá, biểu đồ phân bố, biểu đồ phân tán, biểu đồ kiểm soát, phân tầng: bảy cách để nói về chất lượng bằng số liệu thay vì cảm tính.', he_thong: 'Nhóm chất lượng (QC circle) dùng công cụ QC để cải tiến.' },
  { id: 'lay_mau', nhom: 'Quản lý cấp trung', ten: 'kiểm tra lấy mẫu', goc: 'Acceptance sampling – kiểm soát chất lượng bằng thống kê (SQC)', cap: QL, mo_ta: 'Lấy một phần đại diện, đúng cách, để kết luận cho cả lô; khi việc kiểm làm hỏng sản phẩm hay quá tốn thì kiểm từng cái mất nhiều hơn được.' },
  // 08/12 anh Hải duyệt thêm 3 khái niệm (đợt sưu tầm 2)
  { id: 'kiem_soat_doc_lap', nhom: 'Quản lý cấp trung', ten: 'kiểm soát độc lập', goc: 'Kiểm soát nội bộ: tách người làm, người duyệt, người kiểm (COSO)', cap: QL, mo_ta: 'Người làm việc không đồng thời là người tự báo cáo và tự kiểm kết quả của mình; luôn có một nguồn kiểm tra độc lập, tận nơi.' },
  { id: 'benchmarking', nhom: 'Hệ thống 5S và KAIZEN', ten: 'benchmarking', goc: 'Benchmarking – học hỏi điển hình (Robert Camp, Xerox 1989)', cap: TAT_CA, mo_ta: 'Benchmarking là học từ người làm giỏi hơn một cách có hệ thống: hiểu vì sao họ giỏi và điều kiện của mình khác họ ở đâu, rồi mới áp dụng; không chép hình thức.' },
  { id: 'thu_hut_nhan_tai', nhom: 'Mở rộng', ten: 'thu hút nhân tài', goc: 'Quản trị nguồn nhân lực – thương hiệu nhà tuyển dụng (employer branding)', cap: QL, mo_ta: 'Người giỏi chọn nơi làm việc qua cách tổ chức đối xử với những người đến trước; cách trọng dụng người hiện tại là lời mời gửi cho người tài bên ngoài.' },
  // ---------- 3. Quản lý cấp cao (MC3) ----------
  { id: 'lanh_dao_quan_ly', nhom: 'Quản lý cấp cao', ten: 'lãnh đạo và quản lý', goc: 'Leadership và Management; VTCC MC3', cap: ['ql_trung_gian', 'ql_cao_cap'], mo_ta: 'Quản lý giữ cho hệ thống chạy đúng: kế hoạch, phân công, kiểm soát; lãnh đạo tạo ra hướng đi và khiến người khác muốn đi theo; doanh nghiệp lớn lên cần người làm được cả hai.' },
  { id: 'quan_ly_tieu_chuan', nhom: 'Quản lý cấp cao', ten: 'quản lý theo tiêu chuẩn', goc: 'VTCC MC3 – Thực hành quản lý hàng ngày', cap: QL, mo_ta: 'Việc hằng ngày làm theo tiêu chuẩn viết ra; cải tiến xong thì sửa tiêu chuẩn; không có tiêu chuẩn thì không ai biết đâu là bình thường, đâu là bất thường.', he_thong: 'Sổ tay hướng dẫn công việc, phân chia việc theo tiêu chuẩn.' },
  { id: 'quan_ly_bang_mat', nhom: 'Quản lý cấp cao', ten: 'quản lý bằng mắt', goc: 'Visual management; VTCC MC3', cap: TAT_CA, mo_ta: 'Bày mục tiêu, tiến độ và điểm bất thường ra chỗ ai cũng nhìn thấy; khi ai cũng thấy, mọi người cùng tham gia giữ mục tiêu chứ không chỉ người quản lý.' },
  // ---------- Hệ thống: TQM ----------
  { id: 'khach_hang', nhom: 'Hệ thống TQM', ten: 'quan điểm khách hàng', goc: 'Customer orientation; "khâu sau là khách hàng" (Kaoru Ishikawa); VTCC TQM', cap: TAT_CA, mo_ta: 'Mọi việc được đo bằng mức thỏa mãn của người dùng kết quả, kể cả người ở khâu sau trong nội bộ; làm xong theo ý mình mà khâu sau không dùng được thì chưa phải là xong.' },
  { id: 'dst_pdca', nhom: 'Hệ thống TQM', ten: 'vòng DST–PDCA', goc: 'Draw – See – Think rồi Plan – Do – Check – Act; VTCC TQM', cap: QL, mo_ta: 'Trước khi lập kế hoạch: vẽ ra điều mình mong muốn, nhìn thẳng vào hiện trạng, nghĩ xem cần làm gì để lấp khoảng cách; bỏ qua ba bước ấy thì kế hoạch chỉ là làm tiếp việc cũ.', he_thong: 'Quản lý hằng ngày theo PDCA/CAPDo; kế hoạch kinh doanh dựa trên TQM.' },
  { id: 'qc_story', nhom: 'Hệ thống TQM', ten: 'câu chuyện QC', goc: 'QC story – 10 bước giải quyết vấn đề; VTCC TQM', cap: TAT_CA, mo_ta: 'Giải quyết vấn đề theo trình tự: chọn vấn đề, nắm hiện trạng, đặt mục tiêu, lập kế hoạch, phân tích nguyên nhân, thực hiện đối sách, xác nhận hiệu quả, tiêu chuẩn hóa, rồi tính bước tiếp; nhảy cóc thẳng tới đối sách thì hay sửa nhầm chỗ.' },
  { id: 'horenso', nhom: 'Hệ thống TQM', ten: 'Ho-Ren-So', goc: 'Hōkoku – Renraku – Sōdan (báo cáo, liên lạc, thảo luận); VTCC TQM thực hành', cap: TAT_CA, mo_ta: 'Thói quen báo cáo, liên lạc và trao đổi đúng lúc để cấp trên và đồng nghiệp không bị bất ngờ; im lặng đến khi xong (hoặc hỏng) là cách làm việc một mình trong tổ chức.' },
  { id: 'tam_hien', nhom: 'Hệ thống TQM', ten: 'nguyên tắc ba hiện', goc: 'Sangen shugi – hiện trường, hiện vật, hiện thực (3 Reals); VTCC TQM thực hành', cap: TAT_CA, mo_ta: 'Muốn hiểu vấn đề thì đến tận hiện trường, xem tận mắt hiện vật, nắm đúng hiện thực; kết luận từ bàn giấy hay từ lời kể thường lệch.' },
  { id: 'chinh_sach', nhom: 'Hệ thống TQM', ten: 'quản lý theo chính sách', goc: 'Hoshin kanri (policy deployment); VTCC TQM', cap: ['ql_trung_gian', 'ql_cao_cap'], mo_ta: 'Phương hướng chung của công ty được triển khai thành mục tiêu và biện pháp của từng cấp, có kiểm tra định kỳ; mỗi cấp tự chủ chọn cách làm nhưng cùng kéo về một hướng.' },
  // ---------- Hệ thống: 5S và KAIZEN ----------
  { id: '5s', nhom: 'Hệ thống 5S và KAIZEN', ten: '5S', goc: 'Seiri, Seiton, Seiso, Seiketsu, Shitsuke (Nhật Bản); VTCC 5S', cap: TAT_CA, mo_ta: 'Sàng lọc, sắp xếp, sạch sẽ, săn sóc, sẵn sàng: 5S là một phương pháp quản lý chứ không chỉ là dọn vệ sinh; nơi làm việc gọn thì cái bất thường lộ ra ngay.', he_thong: 'Dự án 5S toàn doanh nghiệp: xác định vấn đề → cải tiến → tiêu chuẩn hóa và duy trì.' },
  { id: 'kaizen', nhom: 'Hệ thống 5S và KAIZEN', ten: 'Kaizen', goc: 'Kaizen – cải tiến liên tục (Masaaki Imai); VTCC KAIZEN', cap: TAT_CA, mo_ta: 'Cải tiến là việc hằng ngày của mọi người chứ không phải dự án lớn của kỹ sư hay quản lý; nhiều bước nhỏ, đều đặn, có kỹ thuật và hệ thống quản lý thì cộng lại thành thay đổi lớn.', luu_y: 'Kaizen không giải quyết được mọi loại vấn đề, nhất là khi cần thay đổi lớn.', he_thong: 'Đội Kaizen theo teamwork: hiện trạng → nguyên nhân → mục tiêu → đối sách → xác nhận → tiêu chuẩn hóa.' },
  // ---------- Mở rộng (học thuyết phổ biến khác) ----------
  // Bổ sung 05/12 (anh Hải duyệt sưu tầm cho ô Định hướng, Kiểm soát kết quả, Mái của Ngôi nhà quản trị)
  { id: 'dinh_huong', nhom: 'Định hướng chiến lược', ten: 'định hướng chiến lược', goc: 'Làm đúng việc trước khi làm việc cho đúng (Peter Drucker: effectiveness và efficiency)', cap: QL, mo_ta: 'Chọn đúng hướng đi là việc đầu tiên của người đứng đầu. Đi sai hướng thì nguồn lực càng mạnh càng xa đích.' },
  { id: 'tam_nhin', nhom: 'Định hướng chiến lược', ten: 'tầm nhìn dài hạn', goc: 'Vision, tư duy dài hạn (James Collins, Jerry Porras, "Built to Last", 1994)', cap: QL, mo_ta: 'Một đích đến xa, rõ, đủ lớn để nhiều người qua nhiều năm cùng dồn sức. Việc hôm nay được đo bằng việc nó có đưa tới đích đó không, chứ không bằng kết quả trước mắt.' },
  { id: 'swot', nhom: 'Định hướng chiến lược', ten: 'phân tích SWOT', goc: 'SWOT: Strengths, Weaknesses, Opportunities, Threats', cap: QL, mo_ta: 'Nhìn cả bên trong (điểm mạnh, điểm yếu) lẫn bên ngoài (cơ hội, đe dọa) trước khi chọn hướng. Chỉ nhìn trong phạm vi quen thuộc của mình thì tưởng thế là đủ.' },
  { id: 'nang_luc_cot_loi', nhom: 'Định hướng chiến lược', ten: 'năng lực cốt lõi', goc: 'Core competence (C. K. Prahalad, Gary Hamel, 1990)', cap: QL, mo_ta: 'Thứ tổ chức làm giỏi hơn người khác và khó bắt chước. Chiến lược tốt dựa vào đó; đâm sang việc ngoài sở trường chỉ vì thấy người khác làm được thì dễ thua.' },
  { id: 'dai_duong_xanh', nhom: 'Định hướng chiến lược', ten: 'chiến lược đại dương xanh', goc: 'Blue Ocean Strategy (W. Chan Kim, Renée Mauborgne, 2005)', cap: QL, mo_ta: 'Lao vào đối đầu tiêu hao trên cùng một thị trường (đại dương đỏ) thì hai bên cùng kiệt sức, kẻ thứ ba hưởng lợi. Chiến lược là tìm khoảng giá trị mới không ai tranh.' },
  { id: 'chi_phi_chat_luong', nhom: 'Kiểm soát kết quả', ten: 'chi phí chất lượng', goc: 'Cost of quality (Joseph Juran, Philip Crosby); quy tắc 1-10-100', cap: TAT_CA, mo_ta: 'Một đồng phòng ngừa đỡ mười đồng sửa sai trong nhà và trăm đồng khi lỗi đến tay khách. Chi phí do làm sai thường chìm, không ai thấy; người phòng ngừa thì ít được ghi công hơn người chữa cháy.' },
  { id: 'tang_truong_ben_vung', nhom: 'Khách hàng và kết quả', ten: 'tăng trưởng bền vững', goc: 'Sustainable growth: quy mô lớn lên cùng năng lực tổ chức', cap: QL, mo_ta: 'Tăng trưởng nhanh hơn sức chịu của nền tảng, quy trình và con người thì vỡ. Muốn lớn nhanh mà bỏ qua nhịp lớn tự nhiên thì cái đang có cũng hỏng.' },
  { id: 'gia_tri_vong_doi', nhom: 'Khách hàng và kết quả', ten: 'giá trị vòng đời khách hàng', goc: 'Customer lifetime value', cap: QL, mo_ta: 'Một khách hàng đáng giá bằng tổng những gì họ mang lại suốt thời gian gắn bó, không phải món lời của một lần bán. Vắt kiệt khách hôm nay là giết nguồn lợi ngày mai.' },
  { id: 'goodhart', nhom: 'Mở rộng', ten: 'định luật Goodhart', goc: "Goodhart's law (Charles Goodhart, 1975)", cap: QL, mo_ta: 'Khi một con số đo lường bị biến thành mục tiêu để thưởng phạt, người ta sẽ chạy theo con số và nó thôi phản ánh đúng điều mình muốn đo.' },
  { id: 'okr', nhom: 'Mở rộng', ten: 'OKR', goc: 'Objectives and Key Results (Andy Grove, John Doerr)', cap: QL, mo_ta: 'Một mục tiêu định hướng kèm vài kết quả then chốt đo được; kết quả cho biết mục tiêu đã thật sự tiến đến đâu, không phải danh sách việc đã làm.', luu_y: 'OKR không thay cho đánh giá hiệu suất cá nhân.' },
  { id: 'pareto', nhom: 'Mở rộng', ten: 'nguyên lý Pareto', goc: 'Pareto principle 80/20 (Vilfredo Pareto, Joseph Juran)', cap: TAT_CA, mo_ta: 'Một phần nhỏ nguyên nhân thường tạo ra phần lớn kết quả; dồn sức vào vài điều quan trọng nhất thay vì dàn đều.', luu_y: 'Tỉ lệ 80/20 là quan sát kinh nghiệm, không phải con số cố định.' },
  { id: 'eisenhower', nhom: 'Mở rộng', ten: 'ma trận Eisenhower', goc: 'Eisenhower matrix (khẩn cấp – quan trọng)', cap: TAT_CA, mo_ta: 'Việc quan trọng mà chưa khẩn cấp hay bị bỏ quên cho đến khi thành khủng hoảng.' },
  { id: 'diem_nghen', nhom: 'Mở rộng', ten: 'lý thuyết điểm nghẽn', goc: 'Theory of Constraints (Eliyahu Goldratt)', cap: QL, mo_ta: 'Cả hệ thống chỉ chạy nhanh bằng khâu hẹp nhất; làm nhanh thêm ở chỗ khác không tăng kết quả, chỉ làm ùn thêm trước điểm nghẽn.' },
  { id: 'toi_uu_cuc_bo', nhom: 'Mở rộng', ten: 'tối ưu cục bộ', goc: 'Local optimization (tư duy hệ thống)', cap: TAT_CA, mo_ta: 'Mỗi bộ phận cố làm tốt nhất phần mình theo thước đo riêng, nhưng cộng lại thì kết quả chung kém đi.' },
  { id: 'tu_duy_he_thong', nhom: 'Mở rộng', ten: 'tư duy hệ thống', goc: 'Systems thinking (Peter Senge, Donella Meadows)', cap: QL, mo_ta: 'Nhìn các phần trong mối quan hệ nhân quả, có vòng phản hồi và độ trễ; giải pháp nhanh cho một chỗ có thể sinh vấn đề ở chỗ khác về sau.' },
  { id: 'phu_thuoc', nhom: 'Mở rộng', ten: 'sự phụ thuộc lẫn nhau trong công việc', goc: 'Task interdependence (James D. Thompson, 1967)', cap: TAT_CA, mo_ta: 'Việc của người này là điều kiện cho việc của người kia; phụ thuộc càng chặt thì càng cần thống nhất điểm bàn giao và cách báo cho nhau.' },
  { id: 'herzberg', nhom: 'Mở rộng', ten: 'thuyết hai yếu tố Herzberg', goc: 'Two-factor theory (Frederick Herzberg, 1959)', cap: QL, mo_ta: 'Lương, điều kiện làm việc thiếu thì gây bất mãn, nhưng đủ rồi cũng chưa tạo động lực; động lực đến từ thành tựu, sự ghi nhận, trách nhiệm và cơ hội phát triển.' },
  { id: 'thuyet_xy', nhom: 'Mở rộng', ten: 'thuyết X và thuyết Y', goc: 'Theory X / Theory Y (Douglas McGregor, 1960)', cap: QL, mo_ta: 'Người quản lý tin nhân viên lười (X) thì kiểm soát chặt, tin nhân viên tự giác (Y) thì trao quyền; niềm tin ấy dần tạo ra đúng kiểu nhân viên mình tin.' },
  { id: 'pygmalion', nhom: 'Mở rộng', ten: 'hiệu ứng Pygmalion', goc: 'Pygmalion effect (Robert Rosenthal, Lenore Jacobson)', cap: QL, mo_ta: 'Kỳ vọng của người dẫn dắt ảnh hưởng tới kết quả của người được kỳ vọng: được tin thì thường cố gắng hơn, bị coi thường thì dễ buông.', luu_y: 'Mức độ ảnh hưởng trong nghiên cứu còn tranh luận; là xu hướng, không phải quy luật.' },
  { id: 'y_lai_nhom', nhom: 'Mở rộng', ten: 'hiện tượng ỷ lại trong nhóm', goc: 'Social loafing (Max Ringelmann; Latané)', cap: TAT_CA, mo_ta: 'Khi làm chung mà không ai thấy rõ phần của từng người, mỗi người có xu hướng bỏ ít sức hơn khi làm một mình.' },
  { id: 'nguoi_ngoai_cuoc', nhom: 'Mở rộng', ten: 'hiệu ứng người ngoài cuộc', goc: 'Bystander effect (John Darley, Bibb Latané)', cap: TAT_CA, mo_ta: 'Càng nhiều người cùng thấy một vấn đề, mỗi người càng ít ra tay vì nghĩ sẽ có người khác lo.' },
  { id: 'cua_so_vo', nhom: 'Mở rộng', ten: 'lý thuyết cửa sổ vỡ', goc: 'Broken windows theory (James Q. Wilson, George Kelling, 1982)', cap: TAT_CA, mo_ta: 'Một dấu hiệu bừa bãi nhỏ không ai sửa phát đi tín hiệu "ở đây không ai để ý", và vi phạm lớn hơn kéo theo.', luu_y: 'Xuất phát từ tội phạm học; áp vào doanh nghiệp là phép liên hệ, không phải bằng chứng trực tiếp.' },
  { id: 'an_toan_tam_ly', nhom: 'Mở rộng', ten: 'an toàn tâm lý', goc: 'Psychological safety (Amy Edmondson)', cap: QL, mo_ta: 'Nhóm làm tốt khi mọi người dám nói ra lỗi, hỏi điều chưa biết, phản biện mà không sợ bị trừng phạt hay bẽ mặt.' },
  { id: 'tu_duy_nhom', nhom: 'Mở rộng', ten: 'tư duy nhóm', goc: 'Groupthink (Irving Janis, 1972)', cap: QL, mo_ta: 'Nhóm quá muốn đồng thuận nên gạt đi ý trái chiều và rủi ro, đi đến quyết định tệ hơn từng người có thể tự nghĩ ra.' },
  { id: 'uy_quyen', nhom: 'Mở rộng', ten: 'ủy quyền', goc: 'Delegation', cap: QL, mo_ta: 'Giao việc kèm đủ quyền quyết định và trách nhiệm về kết quả; giao việc mà giữ lại quyền quyết thì người nhận chỉ còn là người chạy việc.' },
  { id: 'raci', nhom: 'Mở rộng', ten: 'ma trận RACI', goc: 'RACI – Responsible, Accountable, Consulted, Informed', cap: QL, mo_ta: 'Với mỗi việc, rõ ai làm, ai chịu trách nhiệm cuối cùng, ai cần được hỏi ý kiến, ai cần được báo; việc "ai cũng có phần" thường thành việc không ai chịu.' },
  { id: 'vong_anh_huong', nhom: 'Mở rộng', ten: 'vòng tròn ảnh hưởng', goc: 'Circle of influence (Stephen Covey)', cap: TAT_CA, mo_ta: 'Dồn sức vào điều mình tác động được thay vì than phiền điều nằm ngoài tầm tay; vòng tác động sẽ rộng dần.' },
  { id: 'thien_kien_hien_trang', nhom: 'Mở rộng', ten: 'thiên kiến hiện trạng', goc: 'Status quo bias (Samuelson, Zeckhauser, 1988)', cap: TAT_CA, mo_ta: 'Con người có xu hướng giữ cách làm quen thuộc ngay cả khi hoàn cảnh đã đổi và cách mới tốt hơn.' },
  { id: 'chi_phi_chim', nhom: 'Mở rộng', ten: 'bẫy chi phí chìm', goc: 'Sunk cost fallacy', cap: TAT_CA, mo_ta: 'Cứ theo tiếp một việc vì đã lỡ bỏ nhiều công sức, tiền bạc, dù nhìn về phía trước thì dừng lại mới là lựa chọn đúng.' },
  { id: 'quan_tri_rui_ro', nhom: 'Mở rộng', ten: 'quản trị rủi ro', goc: 'Risk management (ISO 31000)', cap: QL, mo_ta: 'Nhận ra trước điều có thể đi sai, ước khả năng xảy ra và mức thiệt hại, rồi chuẩn bị cách phòng hoặc cách ứng phó.' },
  { id: 'xac_nhan', nhom: 'Mở rộng', ten: 'thiên kiến xác nhận', goc: 'Confirmation bias', cap: TAT_CA, mo_ta: 'Người ta dễ tìm và tin những dấu hiệu khớp với điều mình đã nghĩ sẵn, và bỏ qua dấu hiệu trái chiều.' },
  // ---------- Động cơ B (13/12): khái niệm bóc ra từ hiện tượng đời sống (src/du_lieu/hien_tuong.ts). Lời bình theo cách a (anh duyệt 13/12 00:15):
  // gọi tên khái niệm gốc và ngành của nó, rồi một câu chạm vào việc quản trị. ----------
  { id: 'khong_the_bac_bo', nhom: 'Hiện tượng đời sống', ten: 'tính không thể bác bỏ', goc: 'Falsifiability (Karl Popper, 1934) — triết học khoa học; nguồn: hiện tượng HT-001 "Dạy làm giàu"', cap: TAT_CA, mo_ta: 'Một lời hứa hay lời giải thích mà kết quả nào cũng khớp (thành công là nhờ nó, thất bại là lỗi người làm) thì không bao giờ sai, nên cũng không bao giờ được kiểm chứng và không ai học được gì từ kết quả.', luu_y: 'Không có nghĩa mọi lời khuyên đều vô giá trị; lời khuyên tốt nói trước được khi nào nó sai.' },
  { id: 'thien_kien_song_sot', nhom: 'Hiện tượng đời sống', ten: 'thiên kiến sống sót', goc: 'Survivorship bias (Abraham Wald, 1943) — tâm lý học hành vi; nguồn: hiện tượng HT-001 "Dạy làm giàu"', cap: TAT_CA, mo_ta: 'Người ta chỉ thấy những kẻ thành công được đem ra trưng, không thấy những kẻ làm y hệt mà thất bại đã lặng lẽ biến mất, nên tưởng cách làm kia chắc chắn dẫn tới thành công.', luu_y: 'Không có nghĩa người thành công không có tài; chỉ là chỉ nhìn họ thì không biết cách làm ấy đúng hay chỉ gặp may.' },
]

// ===== NGÔI NHÀ QUẢN TRỊ (anh Hải duyệt hướng 05/12 12:38) =====
// Chẩn đoán của anh Hải về doanh nghiệp Việt: thiếu nền tảng quản trị, vận hành theo thói quen và kinh nghiệm; có hiệu quả nhưng giới hạn,
// vỡ trận khi tăng trưởng nóng; coi nhẹ nguyên tắc, nguyên lý nên thiếu chiến lược dài hạn bền vững; không thấy lãng phí chìm; khó hình thành văn hóa.
// Thông điệp xuyên suốt: từ quản lý bằng kinh nghiệm sang quản trị bằng nguyên lý và hệ thống. Mỗi phim là một viên gạch của ngôi nhà:
//   MÁI  M: khách hàng và kết quả bền vững (đích đến)
//   VÒNG V1–V5: định hướng → triển khai → thực thi → kiểm soát kết quả → cải tiến (PDCA cấp doanh nghiệp, quay mãi)
//   MÓNG A–C: tổ chức và đội ngũ · con người và động lực · lãnh đạo, văn hóa và tư duy (chạy suốt mọi bước; móng yếu là cả vòng sụp)
export type ViTriNha = { ma: string; khu: 'mai' | 'vong' | 'mong'; ten: string; nhan: string; hoi: string; yeu: string }
export const NHA: ViTriNha[] = [
  { ma: 'M', khu: 'mai', ten: 'Khách hàng và kết quả bền vững', nhan: 'Mái · Khách hàng và kết quả bền vững', hoi: 'Làm ra giá trị cho ai, và giữ được lâu không?', yeu: 'chạy doanh số mà khách không quay lại; lãi trước mắt, hụt hơi đường dài' },
  { ma: 'V1', khu: 'vong', ten: 'Định hướng', nhan: 'Vòng vận hành 1/5 · Định hướng', hoi: 'Đi đâu, vì ai, thắng bằng gì trong 3–5 năm?', yeu: 'chạy theo cơ hội trước mắt; chiến lược nằm trong đầu ông chủ; mỗi bộ phận hiểu hướng đi một kiểu' },
  { ma: 'V2', khu: 'vong', ten: 'Triển khai', nhan: 'Vòng vận hành 2/5 · Triển khai mục tiêu, kế hoạch', hoi: 'Hướng đi thành con số và việc của từng người ra sao?', yeu: 'mục tiêu chung chung; giao việc bằng miệng, mỗi người hiểu một kiểu; cuối kỳ mới biết trượt' },
  { ma: 'V3', khu: 'vong', ten: 'Thực thi', nhan: 'Vòng vận hành 3/5 · Thực thi theo chuẩn', hoi: 'Việc chạy theo chuẩn, hay theo thói quen của từng người?', yeu: 'cùng một việc mỗi người làm một kiểu; người giỏi nghỉ là việc khựng; sếp phải nhắc từng việc' },
  { ma: 'V4', khu: 'vong', ten: 'Kiểm soát kết quả', nhan: 'Vòng vận hành 4/5 · Kiểm soát kết quả', hoi: 'Đo đúng cái cần đo chưa, và thấy được lãng phí chìm không?', yeu: 'báo cáo đẹp mà hỏng việc; chỉ nhìn doanh thu, không thấy lãng phí chìm; rủi ro ập đến mới biết' },
  { ma: 'V5', khu: 'vong', ten: 'Cải tiến', nhan: 'Vòng vận hành 5/5 · Cải tiến', hoi: 'Lỗi hôm nay có thành bài học thành chuẩn mới không?', yeu: 'lỗi cũ lặp lại; chữa phần ngọn; cải tiến theo phong trào rồi thôi' },
  { ma: 'A', khu: 'mong', ten: 'Tổ chức và đội ngũ', nhan: 'Móng A · Tổ chức và đội ngũ', hoi: 'Lớn thêm gấp đôi người, tổ chức có còn chạy không?', yeu: 'đông người mà không thành đội; việc chung không ai nhận; tăng trưởng nóng là vỡ trận' },
  { ma: 'B', khu: 'mong', ten: 'Con người và động lực', nhan: 'Móng B · Con người và động lực', hoi: 'Người ta làm vì muốn, hay vì bị nhắc?', yeu: 'tăng lương vẫn uể oải; làm đủ phần mình rồi thôi; người giỏi lặng lẽ ra đi' },
  { ma: 'C', khu: 'mong', ten: 'Lãnh đạo, văn hóa và tư duy', nhan: 'Móng C · Lãnh đạo, văn hóa và tư duy', hoi: 'Quyết định dựa trên nguyên lý hay cảm tính, và cái đúng có thành nếp không?', yeu: 'quyết theo cảm tính và kinh nghiệm cũ; nội quy để đó; văn hóa nói nhiều mà không thành nếp' },
]
export type HeMe = { he: string; day_du: string; vai: string }
const TQM = { he: 'TQM', day_du: 'quản lý chất lượng toàn diện' }, KZ = { he: 'Kaizen', day_du: 'cải tiến liên tục' }
const MT = { he: 'quản lý theo mục tiêu', day_du: 'từ mục tiêu công ty xuống mục tiêu, kế hoạch, báo cáo của từng người' }
const HN = { he: 'quản lý hằng ngày', day_du: 'tiêu chuẩn, quản lý bằng mắt, 5S và vòng PDCA mỗi ngày' }
const DOI = { he: 'làm việc nhóm', day_du: 'mục tiêu chung, vai trò riêng, hợp lực' }
const LEAN = { he: 'Lean', day_du: 'sản xuất tinh gọn theo cách của Toyota' }
const CL = { he: 'quản trị chiến lược', day_du: 'chọn hướng đi dài hạn và cách thắng' }
const NL = { he: 'quản trị nguồn nhân lực', day_du: 'tuyển, dùng, phát triển và giữ người' }
const v = (h: { he: string; day_du: string }, vai: string): HeMe => ({ ...h, vai })
export const VI_TRI: Record<string, { vi: string; he?: HeMe }> = {
  // MÁI
  khach_hang: { vi: 'M', he: v(TQM, 'nguyên tắc nền tảng') }, vai_tro_xa_hoi: { vi: 'M' },
  tang_truong_ben_vung: { vi: 'M' }, gia_tri_vong_doi: { vi: 'M' },
  // V1 Định hướng
  dinh_huong: { vi: 'V1', he: v(CL, 'việc đầu tiên') }, tam_nhin: { vi: 'V1', he: v(CL, 'điểm xuất phát') }, swot: { vi: 'V1', he: v(CL, 'công cụ phân tích') },
  nang_luc_cot_loi: { vi: 'V1', he: v(CL, 'nền tảng') }, dai_duong_xanh: { vi: 'V1', he: v(CL, 'một trường phái') },
  // V2 Triển khai
  chinh_sach: { vi: 'V2', he: v(TQM, 'cách triển khai chiến lược') }, smart: { vi: 'V2', he: v(MT, 'chuẩn đặt mục tiêu') }, breakdown: { vi: 'V2', he: v(MT, 'bước chia mục tiêu') },
  okr: { vi: 'V2', he: v(MT, 'một cách làm') }, qcdmse: { vi: 'V2', he: v(MT, 'khung hạng mục quản lý') }, '5w2h': { vi: 'V2', he: v(MT, 'công cụ lập kế hoạch') }, eisenhower: { vi: 'V2' },
  // V3 Thực thi theo chuẩn
  quan_ly_tieu_chuan: { vi: 'V3', he: v(HN, 'trụ cột') }, quan_ly_bang_mat: { vi: 'V3', he: v(HN, 'trụ cột') }, pdca: { vi: 'V3', he: v(HN, 'vòng quay') },
  '5s': { vi: 'V3', he: { he: '5S', day_du: 'phương pháp quản lý nơi làm việc, không chỉ là dọn dẹp', vai: 'hệ thống' } },
  tam_hien: { vi: 'V3', he: v(TQM, 'nguyên tắc') }, horenso: { vi: 'V3', he: v(TQM, 'nếp phối hợp') },
  chi_dan_cong_viec: { vi: 'V3', he: { he: 'TWI', day_du: 'huấn luyện trong công việc cho quản lý tuyến đầu', vai: 'phần' } }, kyt: { vi: 'V3', he: { he: 'quản lý an toàn', day_du: 'an toàn tại hiện trường', vai: 'công cụ' } },
  // V4 Kiểm soát kết quả
  dst_pdca: { vi: 'V4', he: v(TQM, 'vòng kiểm soát hằng ngày') }, chi_phi_chat_luong: { vi: 'V4', he: v(TQM, 'thước đo lãng phí chìm') }, goodhart: { vi: 'V4', he: v(MT, 'bẫy') }, quan_tri_rui_ro: { vi: 'V4' },
  // V5 Cải tiến
  kaizen: { vi: 'V5', he: { he: 'Kaizen', day_du: 'cải tiến liên tục, việc hằng ngày của mọi người', vai: 'hệ thống' } }, bon_buoc_cai_tien: { vi: 'V5', he: v(KZ, 'quy trình') },
  '5why': { vi: 'V5', he: v(KZ, 'công cụ tìm nguyên nhân gốc') }, brainstorm: { vi: 'V5', he: v(KZ, 'công cụ tìm ý tưởng') }, phat_hien_van_de: { vi: 'V5', he: v(KZ, 'kỹ năng nền') },
  qc_story: { vi: 'V5', he: v(TQM, 'cách giải quyết vấn đề') }, lay_mau: { vi: 'V4', he: v(TQM, 'công cụ kiểm soát') }, kiem_soat_doc_lap: { vi: 'V4', he: v({ he: 'kiểm soát nội bộ', day_du: 'tách người làm, người duyệt, người kiểm; số liệu có nguồn đối chiếu độc lập' }, 'nguyên tắc nền tảng') }, benchmarking: { vi: 'V5', he: v(KZ, 'học từ người giỏi hơn') }, thu_hut_nhan_tai: { vi: 'B', he: v(NL, 'khâu tuyển và giữ người') }, '7qc': { vi: 'V5', he: v(TQM, 'bộ công cụ') }, pareto: { vi: 'V5', he: v(TQM, 'một trong bảy công cụ QC') },
  muda: { vi: 'V5', he: v(LEAN, 'một trong ba thứ cần loại bỏ (3M)') }, mura: { vi: 'V5', he: v(LEAN, 'một trong ba thứ cần loại bỏ (3M)') }, muri: { vi: 'V5', he: v(LEAN, 'một trong ba thứ cần loại bỏ (3M)') }, diem_nghen: { vi: 'V5' },
  // MÓNG A Tổ chức và đội ngũ
  teamwork: { vi: 'A', he: v(DOI, 'hệ thống') }, y_lai_nhom: { vi: 'A', he: v(DOI, 'vấn đề') }, nguoi_ngoai_cuoc: { vi: 'A', he: v(DOI, 'vấn đề') }, raci: { vi: 'A', he: v(DOI, 'công cụ phân vai') },
  uy_quyen: { vi: 'A' }, phu_thuoc: { vi: 'A' }, katz: { vi: 'A' }, phong_cach_lanh_dao: { vi: 'A' }, xung_dot: { vi: 'A' }, lang_nghe: { vi: 'A' }, quan_he_cv_tc: { vi: 'A' },
  // MÓNG B Con người và động lực
  dong_co: { vi: 'B' }, maslow: { vi: 'B', he: v(NL, 'nền tảng') }, herzberg: { vi: 'B', he: v(NL, 'nền tảng') }, diem_manh: { vi: 'B', he: v(NL, 'cách dùng người') },
  thuyet_xy: { vi: 'B' }, pygmalion: { vi: 'B' }, reaching_out: { vi: 'B' }, y_thuc_hoan_thanh: { vi: 'B' }, vong_anh_huong: { vi: 'B' },
  // MÓNG C Lãnh đạo, văn hóa và tư duy
  lanh_dao_quan_ly: { vi: 'C' }, tu_duy_he_thong: { vi: 'C' }, toi_uu_cuc_bo: { vi: 'C' }, tu_duy_nhom: { vi: 'C' }, thien_kien_hien_trang: { vi: 'C' }, chi_phi_chim: { vi: 'C' }, xac_nhan: { vi: 'C' },
  khong_the_bac_bo: { vi: 'C', he: { he: 'triết học khoa học', day_du: 'cách phân biệt điều kiểm chứng được với điều không thể kiểm chứng', vai: 'một tiêu chí nền tảng' } },
  thien_kien_song_sot: { vi: 'C', he: { he: 'tâm lý học hành vi', day_du: 'ngành nghiên cứu vì sao con người phán đoán lệch khỏi lý trí', vai: 'một thiên kiến kinh điển' } },
  cua_so_vo: { vi: 'C', he: v(HN, 'lý do phải có') }, an_toan_tam_ly: { vi: 'C' }, noi_quy_y_thuc: { vi: 'C' },
}
// ---------- Khái niệm Động cơ B tạo trong app (anh duyệt hạt nhân ở trang Sáng tác → lưu Blobs "sang_tac/khai_niem_b").
// Máy chủ và trình duyệt nạp danh sách này rồi ĐĂNG KÝ vào cùng danh mục, nên phiếu, sáng tác, lời bình, Ngôi nhà dùng chung một đường.
export type ViNha = 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'A' | 'B' | 'C'
export type KhaiNiemB = { id: string; ten: string; goc: string; mo_ta: string; luu_y?: string; nganh: string; day_du: string; vai: string; vi: ViNha; ht: string; cham?: string }
export const NHOM_B = 'Hiện tượng đời sống'
export function dangKyKhaiNiemB(ds: KhaiNiemB[]) {
  for (const k of ds ?? []) {
    if (!k?.id || KHAI_NIEM.some((x) => x.id === k.id)) continue
    KHAI_NIEM.push({ id: k.id, nhom: NHOM_B, ten: k.ten, goc: k.goc, mo_ta: k.mo_ta, luu_y: k.luu_y, cap: TAT_CA, he_thong: k.cham })
    VI_TRI[k.id] = { vi: k.vi, he: { he: k.nganh, day_du: k.day_du, vai: k.vai } }
  }
}
export const viTri = (id?: string) => (id ? VI_TRI[id] : undefined)
export const heMe = (id?: string) => viTri(id)?.he
export const tangCua = (id?: string) => { const t = viTri(id); return t ? NHA.find((n) => n.ma === t.vi) : undefined }
export const timKhaiNiem = (id?: string) => KHAI_NIEM.find((k) => k.id === id)
export const moTaKhaiNiem = (k: KhaiNiem) => `"${k.ten}" (${k.goc}): ${k.mo_ta}${k.luu_y ? ` Lưu ý: ${k.luu_y}` : ''}${k.he_thong ? ` Hệ thống áp dụng trong doanh nghiệp: ${k.he_thong}` : ''}`
// Người xem ở phiếu → cấp (chủ doanh nghiệp xem như cấp cao; người học quản trị: mọi cấp).
export const NGUOI_XEM: { nhan: string; cap?: Cap }[] = [
  { nhan: 'Nhân viên', cap: 'nhan_vien' }, { nhan: 'Quản lý trực tiếp', cap: 'ql_truc_tiep' }, { nhan: 'Quản lý cấp trung', cap: 'ql_trung_gian' },
  { nhan: 'Quản lý cấp cao', cap: 'ql_cao_cap' }, { nhan: 'Chủ doanh nghiệp', cap: 'ql_cao_cap' }, { nhan: 'Người học quản trị' },
]
export const capCuaNguoiXem = (x?: string) => NGUOI_XEM.find((n) => n.nhan === x)?.cap
