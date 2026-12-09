// Dữ liệu thật đóng gói cho Bước A. Nguồn: repo hvnm1206/nmh-tao-anh (commit 51da059, 03/12/2026)
// và tài liệu trong Project "NMH Ngụ ngôn Quản trị". Không có số liệu tự bịa: chỗ nào chưa có thì ghi "chưa có".
import kichBanHo from './ho_kich_ban.json'
import anhHo from './ho_anh.json'

export const KHO = 'https://raw.githubusercontent.com/hvnm1206/nmh-tao-anh/51da05914543f3554b01d783b4c89986579d94ed'
export const anh = (tap: string, ten: string) => `${KHO}/${tap}/tai_san/${ten}.png`
export const tieng = (tap: string, ten: string) => `${KHO}/${tap}/tai_san/${ten}.wav`

export type Loi = { ai: string; chu: string; rung?: boolean }
export type KichBan = {
  ten: string
  toc_do: number
  nv: Record<string, Record<string, (string | null)[]>>
  loi: Record<string, Loi>
  canh: {
    kieu: 'tranh' | 'nv'
    anh?: string
    nen?: string
    loi: string[]
    may?: number[]
    tam?: number
    hieu_ung?: string[]
    nv?: { id: string; x: number; h: number; bieu?: string; doi?: Record<string, string> }[]
  }[]
  the: { nhom: string; tieu_de: string; y?: string[]; doan?: string; lien_he?: string; hoi: string; loi: string[] }
}
export const KICH_BAN_HO = kichBanHo as unknown as KichBan
export const ANH_HO = anhHo as { ten: string; size: string; prompt: string; tu?: string | null }[]

export const PHONG_CACH =
  "Flat 2D cartoon illustration style for adult viewers (a storybook fable, not a kids' cartoon): clean bold dark outlines, flat colors with one soft shade, simple shapes, expressive eyes and body posture. Animals are drawn as REAL animals of their species: natural anatomy, natural posture and movement, natural habitat. NO clothes, no accessories, no standing on hind legs like a human, no human objects, no office, no city. Grown-up proportions, not babyish, not chibi, not 3D. No text, no letters, no logo, no watermark."

// ---------- Trạm và cổng ----------
export type Tram = {
  so: number
  ten: string
  viec: string
  ra: string
  cong_cu: string
  chi_phi: string
  luat: string[]
  cong?: { ma: string; ten: string; duyet: string }
}
export const TRAM: Tram[] = [
  {
    so: 1, ten: 'Tiếp nhận + ý truyện', viec: 'Đọc phiếu, đối chiếu kho truyện gốc, đề xuất 3 ý truyện (cốt truyện, cú đảo, câu chốt, nguồn) để anh chọn.',
    ra: '3 ý truyện', cong_cu: 'GPT + kho truyện gốc', chi_phi: '≈ 0,02 USD', luat: ['TT-01', 'TR-09'],
    cong: { ma: 'C0', ten: 'Duyệt ý truyện', duyet: 'Chọn 1 trong 3 ý trước khi máy viết' },
  },
  {
    so: 2, ten: 'Truyện + giám khảo AI', viec: 'Sưu tầm hoặc sáng tác ngụ ngôn hợp chủ đề; giám khảo AI chấm riêng từng luật.',
    ra: 'Bản chữ + điểm từng luật', cong_cu: 'GPT viết + GPT chấm riêng', chi_phi: 'chưa đo',
    luat: ['TR-01', 'TR-02', 'TR-03', 'TR-04', 'TR-05', 'TR-06', 'TR-07', 'TR-08'],
    cong: { ma: 'C1', ten: 'Duyệt bản chữ', duyet: 'Truyện đọc bằng chữ thuần đã đủ hay (DNA)' },
  },
  {
    so: 3, ten: 'Lời bình + phân cảnh', viec: 'Viết lời bình 4 tầng (giám khảo chấm), rồi chia cảnh, lời từng câu, ai nói, biểu cảm; thẻ cuối phim rút từ lời bình.',
    ra: 'Lời bình + kich_ban.json', cong_cu: 'GPT', chi_phi: '≈ 0,04 USD', luat: ['LB-01', 'LB-02', 'PC-01', 'PC-02'],
  },
  {
    so: 4, ten: 'Hình 2D', viec: 'Vẽ nhân vật loài còn thiếu, bối cảnh, ảnh cảnh kể chuyện theo Visual Bible v2.',
    ra: 'spec.json + ảnh PNG', cong_cu: 'OpenAI ảnh (workflow tao.yml)', chi_phi: '≈ 0,05 USD/ảnh', luat: ['HI-01', 'HI-02', 'HI-03', 'HI-04'],
  },
  {
    so: 5, ten: 'Tiếng', viec: 'Đọc từng câu theo giọng hồ sơ nhân vật, chỉnh tốc độ và độ to.',
    ra: 'Tệp tiếng từng câu', cong_cu: 'OpenAI TTS + ffmpeg', chi_phi: '< 0,02 USD/tập', luat: ['TI-01', 'TI-02'],
    cong: { ma: 'C2', ten: 'Duyệt bản nháp', duyet: 'Ảnh tĩnh ghép tiếng đúng ý trước khi dựng' },
  },
  {
    so: 6, ten: 'Dựng hoạt hình 2D', viec: 'Ghép cảnh, mấp máy miệng, bong bóng thoại, máy quay, lớp chuyển động nhẹ, nhạc, thẻ quản trị.',
    ra: 'MP4 + thẻ quản trị + tài liệu thảo luận', cong_cu: 'may_2d/dung_2d.py (GiveMotion + Chrome)', chi_phi: '0', luat: ['DU-01', 'DU-02', 'DU-03'],
    cong: { ma: 'C3', ten: 'Duyệt phim', duyet: 'Phim xem được, đúng nguyên văn bản chữ' },
  },
]

// ---------- Bộ luật (trích từ tài liệu đã chốt) ----------
export type Luat = { ma: string; tram: number; noi_dung: string; kiem: string; nguon: string }
// Phiên bản bộ luật: tăng mỗi khi luật trong mã đổi, để app thay bản cũ đang lưu trên máy chủ (tránh luật chạy thật lệch luật trong mã — audit 04/12)
export const PHIEN_LUAT = '1.1b-04-12'
export const LUAT: Luat[] = [
  { ma: 'TT-01', tram: 1, noi_dung: 'Thẻ tri thức đủ 16 mục (tên, nguồn gốc, định nghĩa, bản chất, mục đích, cơ chế, điều kiện, phương pháp, sai lầm, giới hạn, tranh luận, mức bằng chứng, học thuyết liên quan, ví dụ, tình huống thành truyện, nguồn). Không tuyệt đối hóa học thuyết; phân biệt dữ liệu xác minh và nhận định.', kiem: 'Mã kiểm đủ mục + giám khảo', nguon: 'Yêu cầu gốc mục IV' },
  { ma: 'TR-01', tram: 2, noi_dung: 'Nguồn: ưu tiên truyện ngụ ngôn nguyên bản sẵn có (kho truyện gốc). Chỉ sáng tác khi kho không có truyện hợp, và sáng tác phải đúng DNA IP, nguyên bản, không bắt chước máy móc.', kiem: 'Giám khảo + mã kiểm mã kho', nguon: 'Anh Hải 03/12 22:30; DNA IP' },
  { ma: 'TR-02', tram: 2, noi_dung: 'Ý nghĩa của truyện vận được vào nhu cầu quản lý, quản trị của phiếu — nhưng không lái truyện: không đổi cốt truyện, cách kết hay lời văn để chiều theo quản trị.', kiem: 'Giám khảo', nguon: 'Anh Hải 03/12 22:30' },
  { ma: 'TR-03', tram: 2, noi_dung: 'Truyện sưu tầm: kể lại trung thành bản gốc (cốt truyện, nhân vật, tình tiết chính, cách kết), bằng lời mới theo hành văn DNA; ghi nguồn; chuyển người thành loài vật thì ghi "phỏng theo".', kiem: 'Giám khảo đối chiếu bản gốc trong kho', nguon: 'Anh Hải 03/12; yêu cầu gốc' },
  { ma: 'TR-04', tram: 2, noi_dung: 'Bản sắc ngụ ngôn: chất liệu thiên nhiên, muôn loài, đời sống; nhân vật là loài vật hoặc người (Chuẩn 1.1); mâu thuẫn từ bản năng, tính cách, lợi ích, nhận thức; diễn biến tự nhiên theo nhân quả. Truyện sưu tầm: giữ đúng nhân vật bản gốc (không đổi người thành vật hay ngược lại); luật này chỉ là lưu ý.', kiem: 'Giám khảo', nguon: 'DNA IP III.1' },
  { ma: 'TR-05', tram: 2, noi_dung: 'Không đưa mô hình, thuật ngữ, tình huống quản trị doanh nghiệp vào truyện; không bài giảng quản trị dưới hình thức động vật đối thoại. Kiểm bằng đọc hiểu cả câu.', kiem: 'Giám khảo đọc hiểu', nguon: 'DNA IP III.1, VII' },
  { ma: 'TR-06', tram: 2, noi_dung: 'Giọng ngụ ngôn: KỂ chứ không tả — kể ai làm gì, nói gì, rồi ra sao; lời văn mộc mạc, dân dã, có nhịp kể; không tả cảnh tỉ mỉ, không từ ngữ kỹ thuật; không câu đạo lý. Truyện sưu tầm: cách mở truyện theo bản gốc; luật này chỉ là lưu ý.', kiem: 'Giám khảo', nguon: 'DNA IP III.2; anh Hải 04/12' },
  { ma: 'TR-07', tram: 2, noi_dung: 'Truyện hoàn chỉnh, rõ ràng: mở – diễn biến – kết theo nhân quả; nghe một lần hiểu ngay chuyện gì xảy ra và vì sao; kết rõ, không lửng lơ. Ngắn gọn khoảng 60–130 chữ để cả phim không quá 60 giây (Chuẩn 1.1); truyện gốc dài thì kể gọn nhưng giữ đủ tình tiết chính và cách kết.', kiem: 'Giám khảo', nguon: 'DNA IP III.3; anh Hải 04/12' },
  { ma: 'TR-08', tram: 2, noi_dung: 'Nhân vật có đặc tính nhận diện nhưng không đóng khung đạo đức. Truyện sưu tầm: giữ nhân vật như bản gốc dù bản gốc có nhân vật một chiều; luật này chỉ là lưu ý.', kiem: 'Giám khảo', nguon: 'DNA IP III.4' },
  { ma: 'TR-09', tram: 2, noi_dung: 'Giá trị văn học: truyện vẫn hay khi bỏ hoàn toàn lời bình; có chiều sâu vượt bề mặt; mở cho người đọc tự suy và áp vào việc của họ. Giám khảo chấm 1–10, dưới 7 thì viết lại.', kiem: 'Giám khảo chấm điểm', nguon: 'DNA IP VI; anh Hải 03/12' },
  { ma: 'TR-11', tram: 2, noi_dung: 'Nhân vật có tên loài (hoặc vai người) và tính cách rõ; xung đột hiện qua lời nói và việc làm. Truyện sưu tầm: giữ nhân vật và lời thoại như bản gốc; luật này chỉ là lưu ý.', kiem: 'Giám khảo', nguon: 'DNA IP III.4; anh Hải 04/12' },
  { ma: 'TR-10', tram: 2, noi_dung: 'Truyện chứa được khái niệm quản trị đã chọn ở phiếu: diễn biến và cách kết cho thấy đúng bản chất khái niệm ấy, để lời bình gọi tên là người xem thấy khớp ngay; nhưng trong truyện không có thuật ngữ hay tên khái niệm. Phiếu không chọn khái niệm thì đạt.', kiem: 'Giám khảo', nguon: 'Anh Hải 04/12' },
  { ma: 'LB-01', tram: 3, noi_dung: 'Lời bình linh hoạt (Chuẩn 1.1): không có công thức bắt buộc; mẫu tham chiếu là lời bình "Con nhện và dòng suối". Không kể lại truyện; không nói sai điều truyện kể; không giáo điều, không khẩu hiệu, không "hãy…".', kiem: 'Giám khảo lời bình', nguon: 'DNA IP IV; anh Hải 04/12' },
  { ma: 'LB-02', tram: 3, noi_dung: 'BẮT BUỘC nói tên MỘT khái niệm quản trị đã chọn ở phiếu trong phần đọc của phim (vd. Thuyết cửa sổ vỡ, Kaizen, Reaching Out, Maslow) để người xem thấy giá trị và tra cứu thêm; dùng đúng bản chất, khớp diễn biến chính. Dòng "Liên hệ quản trị" máy tự ghi tên và tên gốc.', kiem: 'Giám khảo lời bình + mã kiểm tên khái niệm', nguon: 'DNA IP IV, VI; anh Hải 04/12' },
  { ma: 'LB-03', tram: 3, noi_dung: 'Lời bình đọc trên nền hình ở cuối phim, khoảng 25–60 chữ; câu hỏi cuối không bắt buộc. Cả phim không quá 60 giây; chữ hiện từng câu theo lúc đọc, không có màn chữ đứng yên.', kiem: 'Giám khảo lời bình + mã đếm chữ', nguon: 'Anh Hải 04/12' },
  { ma: 'PC-01', tram: 3, noi_dung: 'Lời kể trong phân cảnh trùng nguyên văn bản chữ đã duyệt ở C1.', kiem: 'Mã so chuỗi', nguon: 'A3 dây chuyền mục 4 (T3)' },
  { ma: 'PC-02', tram: 3, noi_dung: 'Hoạt hình chỉ ở cảnh thoại/cảm xúc (kiểu "nv"); còn lại kể bằng tranh (kiểu "tranh") + máy quay chậm + lớp chuyển động nhẹ.', kiem: 'Mã kiểm kiểu cảnh', nguon: 'Visual Bible v2 mục 1' },
  { ma: 'HI-01', tram: 4, noi_dung: 'Mọi ảnh dùng nguyên văn câu phong cách đã chốt ở Chuẩn 1.1 (ảnh mẫu phim/THU-TN-01): loài vật tự nhiên, không quần áo; người theo thời và nơi của truyện gốc; không chữ trong ảnh.', kiem: 'Mã kiểm', nguon: 'Visual Bible v2 mục 2' },
  { ma: 'HI-02', tram: 4, noi_dung: 'Thư viện nhân vật cũ (thú mặc đồ công sở) không dùng. Nhân vật mới chỉ vẽ khi truyện đã duyệt cần.', kiem: 'Mã kiểm thư viện', nguon: '00_DOC_TRUOC luật 9' },
  { ma: 'HI-03', tram: 4, noi_dung: 'Biến thể miệng/mắt/biểu cảm làm bằng edit có "tu" = ảnh gốc, "The SAME … Change ONLY …" để khớp từng điểm ảnh.', kiem: 'Mã kiểm trường tu', nguon: 'Visual Bible v2 mục 4' },
  { ma: 'HI-04', tram: 4, noi_dung: 'Bối cảnh 1536×1024, "no characters", chừa đất trống giữa dưới. Ảnh cảnh có vai vô danh: không đưa ảnh nhân vật chính vào "tu".', kiem: 'Mã kiểm + giám khảo', nguon: 'Visual Bible v2 mục 4' },
  { ma: 'TI-01', tram: 5, noi_dung: 'Giọng theo hồ sơ nhân vật (Hổ onyx, người kể/Cú sage…).', kiem: 'Mã kiểm', nguon: 'Visual Bible v2 mục 6' },
  { ma: 'TI-02', tram: 5, noi_dung: 'Tốc độ 1,3 (atempo, giữ cao độ); mỗi câu −16 LUFS; nhạc nền −32 LUFS tự hạ khi có lời; tổng −14 LUFS.', kiem: 'Mã đo LUFS', nguon: 'Visual Bible v2 mục 6' },
  { ma: 'DU-01', tram: 6, noi_dung: 'Khớp thời lượng theo khung hình; phụ đề đúng nguyên văn; thẻ quản trị ở cuối phim; MP4 mở và phát được.', kiem: 'Mã kiểm', nguon: 'A3 dây chuyền mục 6' },
  { ma: 'DU-02', tram: 6, noi_dung: 'Sau mỗi lần dựng xem khung hình rải đều cả phim: không cắt mép nhân vật, không hở nền đen, không cắt đầu nhân vật.', kiem: 'Mã trích khung + giám khảo', nguon: 'Bàn giao 29/11 lỗi 15' },
  { ma: 'DU-03', tram: 6, noi_dung: 'Không dùng video AI cho phim thường. Chi phí mục tiêu ≈ 0,5–1 USD/truyện; máy ghi chi phí thật từng tập.', kiem: 'Mã chặn ngân sách', nguon: 'Visual Bible v2 mục 1, 7' },
]

// ---------- Nhân vật 2D (Visual Bible v2 + hồ sơ v1) ----------
export const NHAN_VAT = [
  { id: 'ho', ten: 'Hổ', vai: 'vua/sếp', hinh: 'vest đen, áo choàng đỏ thẫm, vương miện vàng nhỏ, khoanh tay', huong: 'phải', giong: 'Google Orus, rắn rỏi ~139 Hz', disc: 'D cao, C trung bình, S thấp', diem_mu: 'Độc đoán, giao việc không nói mục đích, không nghe phản hồi', anh: ['ho', 'ho_mo', 'ho_nham', 'ho_gian_dong', 'ho_gian', 'ho_vui'] },
  { id: 'trau', ten: 'Trâu', vai: 'nhân viên chăm', hinh: 'áo gile, sơ mi, cầm sổ', huong: 'trái', giong: 'Google Sadachbia ~214 Hz', disc: 'S cao, C trung bình, D thấp', diem_mu: 'Chịu đựng quá mức, ít phản biện, làm đúng lệnh dù lệnh sai', anh: ['trau', 'trau_mo', 'trau_nham', 'trau_lo', 'trau_lo_mo'] },
  { id: 'khi', ten: 'Khỉ', vai: 'nhanh nhảu', hinh: 'sơ mi, cà vạt đỏ, gùi mây sau lưng', huong: 'trái', giong: 'Google Puck ~204 Hz', disc: 'I (tham chiếu)', diem_mu: 'Thiếu tập trung', anh: ['khi', 'khi_nham', 'khi_cui'] },
  { id: 'cao', ten: 'Cáo', vai: 'khôn lỏi', hinh: 'áo khoác ô liu, khăn quàng xanh đậm', huong: 'trái', giong: 'Google Laomedeia (nữ) ~245 Hz', disc: 'I cao, D trung bình, C thấp–trung bình', diem_mu: 'Làm đẹp số liệu, thiếu minh bạch; lưu ý: thiết kế cần vẽ lại cho có nét riêng', anh: ['cao', 'cao_nham', 'cao_cui'] },
  { id: 'cu', ten: 'Cú', vai: 'người kể / cố vấn', hinh: 'lông nâu xám, kính tròn, vest nâu', huong: 'trái', giong: 'Google Enceladus, ấm ~119 Hz', disc: 'C cao, S cao, D thấp', diem_mu: 'Phân tích lâu, can thiệp muộn', anh: ['cu', 'cu_mo', 'cu_nham'] },
]
export const BOI_CANH = [
  { ten: 'nen', mo_ta: 'Bãi đất trước kho lương, nắng chiều' },
  { ten: 'nen_kho', mo_ta: 'Kho lương mùa khô' },
  { ten: 'rung_mua', mo_ta: 'Rừng cuối mùa mưa' },
  { ten: 'rung_kho', mo_ta: 'Rừng mùa khô' },
]

// Bảng 20 loài (yêu cầu gốc mục V)
export const BANG_20_LOAI = [
  ['Hổ', 'Quyền lực, quyết đoán', 'Độc đoán, áp đặt'], ['Sư tử', 'Vị thế, uy quyền', 'Xa rời hiện trường'],
  ['Báo', 'Tốc độ, sắc bén', 'Nóng vội, thiếu bền vững'], ['Voi', 'Tầm vóc, trí nhớ', 'Bảo thủ, chậm thay đổi'],
  ['Kiến', 'Chăm chỉ, kỷ luật', 'Máy móc, tối ưu cục bộ'], ['Ong', 'Tổ chức, đồng đội', 'Cứng nhắc, khó phá khuôn'],
  ['Trâu', 'Bền bỉ, điềm đạm', 'Chịu đựng quá mức, ít phản biện'], ['Bò', 'Thật thà, ổn định', 'Dễ bị dẫn dắt'],
  ['Cáo', 'Khôn khéo, linh hoạt', 'Cơ hội, thiếu minh bạch'], ['Cú', 'Quan sát, phân tích', 'Phân tích quá mức'],
  ['Khỉ', 'Lanh lợi, sáng tạo', 'Thiếu tập trung'], ['Sói', 'Phối hợp, chiến đấu', 'Cạnh tranh cực đoan'],
  ['Rùa', 'Thận trọng, kiên trì', 'Chậm, quá an toàn'], ['Thỏ', 'Nhanh nhẹn', 'Hấp tấp'],
  ['Hải ly', 'Xây dựng, kỹ thuật', 'Quá tập trung chuyên môn'], ['Đại bàng', 'Tầm nhìn, quan sát rộng', 'Thiếu sát sao chi tiết'],
  ['Công', 'Thể hiện, gây chú ý', 'Phô trương'], ['Vẹt', 'Giao tiếp, truyền đạt', 'Lặp lại máy móc'],
  ['Nhện', 'Chính xác, cấu trúc', 'Quá phụ thuộc cấu trúc'], ['Tắc kè', 'Thích nghi', 'Thiếu nhất quán'],
] as const
export const LOAI_CO_2D = ['Hổ', 'Trâu', 'Khỉ', 'Cáo', 'Cú']

// ---------- Thẻ tri thức (trích từ thư viện Project) ----------
export type TheTriThuc = { ma: string; ten: string; nhom: string; trang_thai: string; dinh_nghia: string; co_che: string; gioi_han: string; bang_chung: string; nguon: string[] }
export const THE_TRI_THUC: TheTriThuc[] = [
  {
    ma: 'TT-05-01', ten: 'Thuyết cửa sổ vỡ (Broken Windows Theory)', nhom: '5. Văn hóa và chuẩn mực', trang_thai: 'v1 · chờ anh duyệt',
    dinh_nghia: 'Dấu hiệu mất trật tự nhỏ, dễ thấy và không được sửa báo cho mọi người rằng ở đây không ai giữ quy tắc; tín hiệu đó làm tăng vi phạm tiếp theo, kể cả vi phạm loại khác.',
    co_che: 'Vòng tự củng cố: vi phạm nhỏ để yên → người sau suy ra quy tắc hết hiệu lực → vi phạm theo → tín hiệu dày thêm. Chiều ngược lại: trật tự cũng lan khi việc sửa được nhìn thấy.',
    gioi_han: 'Bằng chứng mạnh ở vi phạm nhỏ, ngắn hạn; mối nối tới vi phạm nghiêm trọng yếu, còn tranh cãi. Không biến thành trừng phạt không khoan nhượng.',
    bang_chung: 'Trung bình ở lõi tâm lý (Keizer và cộng sự, Science 2008: 13% → 27%), yếu ở tầm chính sách.',
    nguon: ['Wilson & Kelling (1982), The Atlantic Monthly', 'Keizer, Lindenberg & Steg (2008), Science 322(5908)', 'Harcourt & Ludwig (2006), U. Chicago Law Review 73(1)'],
  },
  {
    ma: 'TT-07-01', ten: 'Lý thuyết điểm nghẽn (Theory of Constraints)', nhom: '7. Hệ thống và năng suất', trang_thai: 'v1 · chờ anh duyệt',
    dinh_nghia: 'Mọi hệ thống có mục tiêu đều có ít nhất một ràng buộc giới hạn kết quả cả hệ thống; năng lực cả chuỗi bằng khâu yếu nhất.',
    co_che: 'Năm bước tập trung: xác định → khai thác → lệ thuộc mọi thứ vào điểm nghẽn → nâng cấp → quay lại bước 1.',
    gioi_han: 'Khó khi điểm nghẽn di chuyển liên tục; TOC chỉ nói dồn chú ý vào đâu, không nói cách cải tiến chi tiết.',
    bang_chung: 'Trung bình: cơ chế lõi chắc (lý thuyết hàng đợi); hiệu quả triển khai chủ yếu là nghiên cứu tình huống.',
    nguon: ['Goldratt & Cox (1984), The Goal', 'Mabin & Balderstone (2003), IJOPM 23(6)'],
  },
]

// ---------- Tập ----------
export type TrangThai = 'dang_lam' | 'cho_duyet' | 'xong'
export type GhiChu = { luc: string; cong?: string; hanh_dong: 'duyet' | 'tra_lai' | 'tao' | 'tram_xong'; ghi_chu: string; tu: number; den: number }
export type Phieu = { nhu_cau: string; nguoi_xem: string; muc_dich: string; nguon: string; ghi_chu: string; khai_niem?: string }
export type YTruyen = { loai: 'suu_tam' | 'sang_tac'; kho_id: string; ten_tam: string; nguon: string; vai: string; co_che: string; cot_truyen: string; cu_dao: string; cau_chot: string; vi_sao_hay: string }
export type KetCham = { ma: string; dat: boolean; bang_chung: string; ly_do: string }
export type TruyenMay = {
  ten: string; chu_de: string; co_che: string; nguon: string; vai: string; ban_chu: string; ly_do_hop_chu_de: string
  cham: KetCham[]; diem_hay?: number; nhan_xet_hay?: string; ket_luan: 'dat' | 'truot'; nhan_xet: string; so_chu: number
  lan: number; chi_phi_usd: number; luc: string; mo_hinh: string
  kho_id?: string; dung?: boolean // dung: cổng trọng tâm kết luận viết lại không chữa được (09/12)
}
export type Tap = {
  ban?: number // số phiên bản trên máy chủ (chống ghi đè bản mới bằng bản cũ)
  truyen?: TruyenMay
  viec?: string // mã việc đang chạy nền
  y_truyen?: { ds: YTruyen[]; chon?: number; ghi_chu?: string; chi_phi_usd?: number }
  phan_canh?: import('../kho').KetQuaPhanCanh
  thu_muc?: string // phim/<thu_muc> trong repo nmh-tao-anh (trạm 4–6)
  gh?: 'tai_san' | 'dung' // việc đang chạy trên GitHub
  tai_san?: { so_anh: number; so_giong: number; run: string; chi_phi_uoc: number }
  phim?: { url: string; thoi_luong: number; run: string; doc?: string }
  chi_phi?: Record<string, number> // USD theo trạm: t12, t3 (đo thật), t45 (ước)
  ma: string
  ten: string
  chu_de: string
  tram: number
  trang_thai: TrangThai
  mau?: 'ho' | 'vo'
  phieu: Phieu
  lich_su: GhiChu[]
}

export const TAP_MAU: Tap[] = [
  {
    ma: 'T-HO-2D', ten: 'Mệnh lệnh của vua Hổ', chu_de: 'Giao việc rõ ràng (SMART)', tram: 6, trang_thai: 'xong', mau: 'ho',
    phieu: { nhu_cau: 'Mệnh lệnh của vua Hổ — SMART, giao việc (kho ý tưởng ban đầu, yêu cầu gốc mục IX)', nguoi_xem: 'Quản lý', muc_dich: 'Đào tạo', nguon: 'Sáng tác', ghi_chu: 'Tập mẫu phong cách 2D, anh chốt 03/12 12:27' },
    lich_su: [{ luc: '2026-12-03T12:27', cong: 'C3', hanh_dong: 'duyet', ghi_chu: 'Anh Hải: "được, chốt phương án này" (bản 2D v2)', tu: 6, den: 6 }],
  },
  {
    ma: 'T003', ten: 'Cái vỏ hạt', chu_de: 'Thuyết cửa sổ vỡ', tram: 3, trang_thai: 'dang_lam', mau: 'vo',
    phieu: { nhu_cau: 'Thuyết cửa sổ vỡ — anh chọn làm chủ đề tập mới', nguoi_xem: 'Quản lý', muc_dich: 'Đào tạo', nguon: 'Sáng tác', ghi_chu: 'Bản chữ v3 (v2 quá dài)' },
    lich_su: [{ luc: '2026-11-29T00:00', cong: 'C1', hanh_dong: 'duyet', ghi_chu: 'Bản chữ v3 được anh cho làm thử (đã có bản video AI 1:17); chờ phân cảnh 2D', tu: 2, den: 3 }],
  },
]

export const TRUYEN_VO = {
  nguon: 'Sáng tác (truyện gốc đã tìm — Hàn Phi Tử, Aesop, Krylov — chỉ chạm một phần cơ chế)',
  vai: 'Kiến (kỷ luật, thực thi; điểm mù: máy móc, làm theo đàn)',
  doan: [
    'Lối mòn về tổ kiến xưa nay sạch bóng.',
    'Một trưa, con kiến khỏe nhất đàn ăn vội hạt của mình rồi hất cái vỏ ra giữa lối.\n– Một cái vỏ thôi mà.',
    'Con đi sau thấy một cái vỏ, cũng hất vỏ của mình. Con sau nữa thấy hai. Đến chiều, lối mòn ngập vỏ, cả đàn vấp nhau mà đi. Đến tối, có con lén lấy hạt trong kho chung.',
    'Sáng hôm sau, con kiến nhỏ nhất đàn dừng lại, ghé vai đẩy cái vỏ đầu tiên ra khỏi lối. Con đi sau thấy, cũng đẩy một cái. Con sau nữa thấy hai con đang đẩy.',
    'Đến chiều, lối mòn sạch bóng như xưa.',
  ],
  chot: 'Cái vỏ nằm trên lối dạy cả đàn cách vứt. Cái vỏ được nhặt lên dạy cả đàn cách giữ.',
  the: 'Thuyết cửa sổ vỡ (Wilson & Kelling, 1982): dấu hiệu sai phạm nhỏ, dễ thấy, để yên sẽ báo cho mọi người rằng quy tắc không còn hiệu lực; sai phạm lan cả sang loại khác (Keizer và cộng sự, Science, 2008). Trật tự cũng lan: việc sửa được nhìn thấy kéo người khác làm theo. Giới hạn: đừng biến thành phạt nặng lỗi nhỏ.',
  hoi: 'Ở đơn vị anh chị, "cái vỏ đầu tiên" đang nằm trên lối nào, và đã nằm đó bao lâu?',
}

export const GIONG: Record<string, string> = { ke: 'sage (người kể)', ho: 'onyx', cu: 'sage', trau: 'echo', cao: 'verse' }
export const TEN_AI: Record<string, string> = { ke: 'Người kể', ho: 'Hổ', cu: 'Cú', trau: 'Trâu', khi: 'Khỉ', cao: 'Cáo' }
export const THONG_SO_PHIM_HO = { do_dai: '1:55', canh: 13, cau: 16, lufs: '−14,4 LUFS', khung: '1920×1080 (bản gửi anh: 720p)' }
