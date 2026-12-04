// Danh mục khái niệm quản trị để chọn ở phiếu đặt phim (anh Hải 04/12: điểm xuất phát phải rõ khái niệm/tư duy muốn nói;
// dây chuyền chọn hoặc sáng tác truyện theo khái niệm đó; lời bình phải gọi đúng tên khái niệm để người xem học được một điều mới).
// ten: cụm tên được ĐỌC NGUYÊN VĂN trong lời bình (mã kiểm). goc: tên gốc / tác giả. mo_ta: bản chất, viết bằng lời thường.
// luu_y: giới hạn để dùng đúng (yêu cầu gốc: không tuyệt đối hóa học thuyết). Anh Hải bổ sung/sửa được.

export type KhaiNiem = { id: string; nhom: string; ten: string; goc: string; mo_ta: string; luu_y?: string }

export const KHAI_NIEM: KhaiNiem[] = [
  // Mục tiêu và đo lường
  { id: 'smart', nhom: 'Mục tiêu và đo lường', ten: 'nguyên tắc SMART', goc: 'SMART goals — George T. Doran, 1981', mo_ta: 'Mục tiêu tốt phải cụ thể, đo được, khả thi, gắn với điều cần đạt và có hạn chót; mục tiêu mơ hồ khiến mỗi người tự hiểu một kiểu.' },
  { id: 'goodhart', nhom: 'Mục tiêu và đo lường', ten: 'định luật Goodhart', goc: "Goodhart's law — Charles Goodhart, 1975", mo_ta: 'Khi một con số đo lường bị biến thành mục tiêu để thưởng phạt, người ta sẽ chạy theo con số và nó thôi phản ánh đúng điều mình muốn đo.' },
  { id: 'okr', nhom: 'Mục tiêu và đo lường', ten: 'OKR', goc: 'Objectives and Key Results — Andy Grove (Intel), John Doerr', mo_ta: 'Một mục tiêu định hướng kèm vài kết quả then chốt đo được; kết quả cho biết mục tiêu đã thật sự tiến đến đâu, không phải danh sách việc đã làm.', luu_y: 'OKR không thay cho đánh giá hiệu suất cá nhân.' },
  { id: 'pareto', nhom: 'Mục tiêu và đo lường', ten: 'nguyên lý Pareto', goc: 'Pareto principle (80/20) — Vilfredo Pareto, Joseph Juran', mo_ta: 'Một phần nhỏ nguyên nhân thường tạo ra phần lớn kết quả; dồn sức vào vài điều quan trọng nhất thay vì dàn đều.', luu_y: 'Tỉ lệ 80/20 là quan sát kinh nghiệm, không phải con số cố định.' },
  { id: 'eisenhower', nhom: 'Mục tiêu và đo lường', ten: 'ma trận Eisenhower', goc: 'Eisenhower matrix (khẩn cấp – quan trọng)', mo_ta: 'Phân việc theo hai câu hỏi: có khẩn cấp không, có quan trọng không; việc quan trọng mà chưa khẩn cấp hay bị bỏ quên cho đến khi thành khủng hoảng.' },
  // Cải tiến
  { id: 'pdca', nhom: 'Cải tiến', ten: 'vòng PDCA', goc: 'Plan – Do – Check – Act — Walter Shewhart, W. Edwards Deming', mo_ta: 'Lập kế hoạch, làm thử, kiểm tra kết quả, rồi điều chỉnh và lặp lại; cải tiến là một vòng quay, không phải một lần làm xong.' },
  { id: 'kaizen', nhom: 'Cải tiến', ten: 'Kaizen', goc: 'Kaizen — cải tiến liên tục (Nhật Bản, Masaaki Imai)', mo_ta: 'Cải tiến từng bước nhỏ, đều đặn, do chính người làm việc đề xuất; nhiều bước nhỏ cộng lại thành thay đổi lớn.', luu_y: 'Kaizen không giải quyết được mọi loại vấn đề, nhất là khi cần thay đổi lớn.' },
  { id: '5s', nhom: 'Cải tiến', ten: '5S', goc: '5S — Seiri, Seiton, Seiso, Seiketsu, Shitsuke (Nhật Bản)', mo_ta: 'Sàng lọc, sắp xếp, sạch sẽ, săn sóc, sẵn sàng: giữ nơi làm việc gọn để cái bất thường lộ ra ngay và việc không bị chậm vì tìm kiếm.' },
  { id: '5why', nhom: 'Cải tiến', ten: 'phương pháp 5 Tại sao', goc: '5 Whys — Sakichi Toyoda, Toyota', mo_ta: 'Hỏi "tại sao" liên tiếp cho đến khi chạm nguyên nhân gốc; sửa triệu chứng thì vấn đề quay lại.', luu_y: 'Con số 5 là ước lệ; có vấn đề có nhiều nguyên nhân cùng lúc.' },
  // Hệ thống và dòng chảy
  { id: 'diem_nghen', nhom: 'Hệ thống và dòng chảy', ten: 'lý thuyết điểm nghẽn', goc: 'Theory of Constraints — Eliyahu Goldratt', mo_ta: 'Cả hệ thống chỉ chạy nhanh bằng khâu hẹp nhất; làm nhanh thêm ở chỗ khác không tăng kết quả, chỉ làm ùn thêm trước điểm nghẽn.' },
  { id: 'toi_uu_cuc_bo', nhom: 'Hệ thống và dòng chảy', ten: 'tối ưu cục bộ', goc: 'Local optimization (tư duy hệ thống)', mo_ta: 'Mỗi bộ phận cố làm tốt nhất phần mình theo thước đo riêng, nhưng cộng lại thì kết quả chung kém đi.' },
  { id: 'tu_duy_he_thong', nhom: 'Hệ thống và dòng chảy', ten: 'tư duy hệ thống', goc: 'Systems thinking — Peter Senge, Donella Meadows', mo_ta: 'Nhìn các phần trong mối quan hệ nhân quả, có vòng phản hồi và độ trễ; giải pháp nhanh cho một chỗ có thể sinh vấn đề ở chỗ khác về sau.' },
  { id: 'phu_thuoc', nhom: 'Hệ thống và dòng chảy', ten: 'sự phụ thuộc lẫn nhau trong công việc', goc: 'Task interdependence — James D. Thompson, 1967', mo_ta: 'Việc của người này là điều kiện cho việc của người kia; phụ thuộc càng chặt thì càng cần thống nhất điểm bàn giao và cách báo cho nhau.' },
  // Con người và động lực
  { id: 'maslow', nhom: 'Con người và động lực', ten: 'tháp nhu cầu Maslow', goc: "Maslow's hierarchy of needs — Abraham Maslow, 1943", mo_ta: 'Con người có nhiều tầng nhu cầu: sinh tồn, an toàn, thuộc về, được tôn trọng, được phát triển; nhu cầu chưa được đáp ứng chi phối hành vi mạnh nhất.', luu_y: 'Là mô hình tham chiếu, không phải thứ tự cứng đúng với mọi người.' },
  { id: 'herzberg', nhom: 'Con người và động lực', ten: 'thuyết hai yếu tố Herzberg', goc: 'Two-factor theory — Frederick Herzberg, 1959', mo_ta: 'Lương, điều kiện làm việc thiếu thì gây bất mãn, nhưng đủ rồi cũng chưa tạo động lực; động lực đến từ thành tựu, sự ghi nhận, trách nhiệm và cơ hội phát triển.' },
  { id: 'thuyet_xy', nhom: 'Con người và động lực', ten: 'thuyết X và thuyết Y', goc: 'Theory X / Theory Y — Douglas McGregor, 1960', mo_ta: 'Người quản lý tin nhân viên lười (X) thì kiểm soát chặt, tin nhân viên tự giác (Y) thì trao quyền; niềm tin ấy dần tạo ra đúng kiểu nhân viên mình tin.' },
  { id: 'pygmalion', nhom: 'Con người và động lực', ten: 'hiệu ứng Pygmalion', goc: 'Pygmalion effect — Robert Rosenthal, Lenore Jacobson', mo_ta: 'Kỳ vọng của người dẫn dắt ảnh hưởng tới kết quả của người được kỳ vọng: được tin thì thường cố gắng hơn, bị coi thường thì dễ buông.', luu_y: 'Mức độ ảnh hưởng trong nghiên cứu còn tranh luận; là xu hướng, không phải quy luật.' },
  { id: 'y_lai_nhom', nhom: 'Con người và động lực', ten: 'hiện tượng ỷ lại trong nhóm', goc: 'Social loafing — Max Ringelmann; Latané', mo_ta: 'Khi làm chung mà không ai thấy rõ phần của từng người, mỗi người có xu hướng bỏ ít sức hơn khi làm một mình.' },
  { id: 'nguoi_ngoai_cuoc', nhom: 'Con người và động lực', ten: 'hiệu ứng người ngoài cuộc', goc: 'Bystander effect — John Darley, Bibb Latané', mo_ta: 'Càng nhiều người cùng thấy một vấn đề, mỗi người càng ít ra tay vì nghĩ sẽ có người khác lo.' },
  // Văn hóa và niềm tin
  { id: 'cua_so_vo', nhom: 'Văn hóa và niềm tin', ten: 'lý thuyết cửa sổ vỡ', goc: 'Broken windows theory — James Q. Wilson, George Kelling, 1982', mo_ta: 'Một dấu hiệu bừa bãi nhỏ không ai sửa phát đi tín hiệu "ở đây không ai để ý", và vi phạm lớn hơn kéo theo.', luu_y: 'Xuất phát từ tội phạm học; áp vào doanh nghiệp là phép liên hệ, không phải bằng chứng trực tiếp.' },
  { id: 'an_toan_tam_ly', nhom: 'Văn hóa và niềm tin', ten: 'an toàn tâm lý', goc: 'Psychological safety — Amy Edmondson', mo_ta: 'Nhóm làm tốt khi mọi người dám nói ra lỗi, hỏi điều chưa biết, phản biện mà không sợ bị trừng phạt hay bẽ mặt.' },
  { id: 'tu_duy_nhom', nhom: 'Văn hóa và niềm tin', ten: 'tư duy nhóm', goc: 'Groupthink — Irving Janis, 1972', mo_ta: 'Nhóm quá muốn đồng thuận nên gạt đi ý trái chiều và rủi ro, đi đến quyết định tệ hơn từng người có thể tự nghĩ ra.' },
  // Lãnh đạo và phân quyền
  { id: 'uy_quyen', nhom: 'Lãnh đạo và phân quyền', ten: 'ủy quyền', goc: 'Delegation', mo_ta: 'Giao việc kèm đủ quyền quyết định và trách nhiệm về kết quả; giao việc mà giữ lại quyền quyết thì người nhận chỉ còn là người chạy việc.' },
  { id: 'raci', nhom: 'Lãnh đạo và phân quyền', ten: 'ma trận RACI', goc: 'RACI — Responsible, Accountable, Consulted, Informed', mo_ta: 'Với mỗi việc, rõ ai làm, ai chịu trách nhiệm cuối cùng, ai cần được hỏi ý kiến, ai cần được báo; việc "ai cũng có phần" thường thành việc không ai chịu.' },
  { id: 'vong_anh_huong', nhom: 'Lãnh đạo và phân quyền', ten: 'vòng tròn ảnh hưởng', goc: 'Circle of influence — Stephen Covey', mo_ta: 'Dồn sức vào điều mình tác động được thay vì than phiền điều nằm ngoài tầm tay; vòng tác động sẽ rộng dần.' },
  // Ra quyết định và thiên kiến
  { id: 'thien_kien_hien_trang', nhom: 'Ra quyết định và thiên kiến', ten: 'thiên kiến hiện trạng', goc: 'Status quo bias — Samuelson, Zeckhauser, 1988', mo_ta: 'Con người có xu hướng giữ cách làm quen thuộc ngay cả khi hoàn cảnh đã đổi và cách mới tốt hơn.' },
  { id: 'chi_phi_chim', nhom: 'Ra quyết định và thiên kiến', ten: 'bẫy chi phí chìm', goc: 'Sunk cost fallacy', mo_ta: 'Cứ theo tiếp một việc vì đã lỡ bỏ nhiều công sức, tiền bạc, dù nhìn về phía trước thì dừng lại mới là lựa chọn đúng.' },
  { id: 'quan_tri_rui_ro', nhom: 'Ra quyết định và thiên kiến', ten: 'quản trị rủi ro', goc: 'Risk management (ISO 31000)', mo_ta: 'Nhận ra trước điều có thể đi sai, ước khả năng xảy ra và mức thiệt hại, rồi chuẩn bị cách phòng hoặc cách ứng phó.' },
  { id: 'xac_nhan', nhom: 'Ra quyết định và thiên kiến', ten: 'thiên kiến xác nhận', goc: 'Confirmation bias', mo_ta: 'Người ta dễ tìm và tin những dấu hiệu khớp với điều mình đã nghĩ sẵn, và bỏ qua dấu hiệu trái chiều.' },
]

export const timKhaiNiem = (id?: string) => KHAI_NIEM.find((k) => k.id === id)
export const moTaKhaiNiem = (k: KhaiNiem) => `"${k.ten}" (${k.goc}): ${k.mo_ta}${k.luu_y ? ` Lưu ý: ${k.luu_y}` : ''}`
