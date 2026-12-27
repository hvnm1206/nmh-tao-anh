// BỘ LUẬT MỘT NGUỒN (11/12/2026, sau audit: luật từng nằm ở 6 nơi, sửa một nơi là lệch nơi khác).
// - Mọi luật của trạm 2 (kể lại truyện) và lời bình nằm ở đây. Lệnh cho người viết và lệnh cho giám khảo đều SINH RA từ danh sách này
//   (netlify/lib/ai.mts), nên một luật không thể chỉ có ở một phía.
// - ap: 'viet' = người viết được dặn; 'cham' = giám khảo chấm từng luật; 'ma' = mã đo. Luật nào giám khảo chấm thì người viết phải được dặn.
// - Con số lấy từ so_lieu.json, không viết số ở đây.
// - Máy chủ dùng bản trong mã; trình duyệt không gửi luật lên nữa. Trang "Bộ luật" chỉ để xem.
import SO from './so_lieu.json' with { type: 'json' }

export type ApLuat = 'viet' | 'cham' | 'ma' | 'nghien'
export type Luat = { ma: string; tram: number; noi_dung: string; ap: ApLuat[]; kiem: string; nguon: string }

export const PHIEN_LUAT = '2.0-11-12'
const T = SO.truyen, LB = SO.loi_binh, P = SO.phim, NC = SO.nghien_cuu

export const LUAT: Luat[] = [
  // ---------- Trạm 2 · kể lại truyện sưu tầm trong danh sách vàng ----------
  { ma: 'TR-01', tram: 2, ap: ['viet', 'cham'], kiem: 'Giám khảo đối chiếu bản gốc', nguon: 'Chuẩn 1.1 mục 1',
    noi_dung: 'KỂ LẠI TRUNG THÀNH bản gốc: giữ đúng nhân vật như bản gốc (người là người, vật là vật, không đổi), giữ cốt truyện, mọi tình tiết chính, lời thoại then chốt và cách kết. TÌNH TIẾT CHÍNH = sự việc mà bỏ đi thì nhân quả hoặc cách kết của truyện đổi đi; lược lời dẫn, đoạn liệt kê, thơ xen, lời bàn tán, chi tiết trang trí để kể gọn cho vừa thời lượng phim KHÔNG phạm TR-01 — TRỪ chi tiết mà trọng tâm đã duyệt (TR-02) dựa vào: chi tiết ấy là tình tiết chính, phải giữ. Không thêm tình tiết, không đổi kết, không cài ý quản trị. Những gì bản gốc vốn có (nhân vật không tên, ít đối đáp, nhân vật một chiều) thì giữ như bản gốc, không sửa cho "đúng giọng". Câu mở: giữ thông tin của phần mở bản gốc, được gộp nó vào câu nêu sức căng đầu tiên của chính bản gốc theo TR-08 — làm vậy KHÔNG phạm TR-01. Nhắc một sự việc NỀN xảy ra trước xung đột chính (ai từng chê ai, ai từng hứa gì) bằng một mệnh đề hồi tưởng gọn vào lúc nó cần cho câu chuyện cũng KHÔNG phạm TR-01, miễn giữ đúng sự việc, nhân quả và cách kết.' },
  { ma: 'TR-02', tram: 2, ap: ['viet', 'cham'], kiem: 'Giám khảo; trượt thì máy dừng chờ anh (viết lại truyện sưu tầm không chữa được)', nguon: 'Anh Hải 07/12 (sau P-016)',
    noi_dung: 'TRỌNG TÂM: bản kể phải để người xem THẤY RÕ trọng tâm anh Hải đã duyệt cho truyện này (ghi ở đầu vào), bằng chính tình tiết của bản gốc, không cần thuật ngữ. Không thêm tình tiết để "chứng minh" trọng tâm.' },
  { ma: 'TR-03', tram: 2, ap: ['viet', 'cham'], kiem: 'Giám khảo đọc hiểu cả câu', nguon: 'DNA IP III.1, VII; Chuẩn 1.1',
    noi_dung: 'Trong truyện không có thuật ngữ, mô hình hay tình huống quản trị doanh nghiệp; không câu đạo lý, không giảng giải.' },
  { ma: 'TR-04', tram: 2, ap: ['viet', 'cham'], kiem: 'Giám khảo', nguon: 'DNA IP III.2; giọng ngụ ngôn 04/12',
    noi_dung: 'GIỌNG KỂ: lời Việt mộc mạc, dân dã, có nhịp kể; KỂ chứ không tả (ai làm gì, nói gì, rồi ra sao); không tả cảnh tỉ mỉ, không từ hiện đại, kỹ thuật. Lời thoại mở bằng "— ".' },
  { ma: 'TR-05', tram: 2, ap: ['viet', 'cham'], kiem: 'Giám khảo', nguon: 'DNA IP III.3; anh Hải 04/12, 10/12',
    noi_dung: 'HOÀN CHỈNH, HIỂU NGAY: mở – diễn biến – kết theo nhân quả; người nghe một lần hiểu ngay chuyện gì xảy ra và vì sao, trong phạm vi câu chuyện; kết rõ, không lửng lơ. Bản gốc kết mỉa hoặc kết để người nghe tự hiểu thì giữ nguyên cách kết ấy là ĐẠT, không thêm câu giải thích.' },
  { ma: 'TR-06', tram: 2, ap: ['viet', 'ma'], kiem: `Mã ước thời lượng ngay ở trạm 2 (truyện + lời bình ngắn nhất, không cộng dự phòng): cả phim > ${P.giay_uoc_toi_da} giây thì máy bắt kể gọn lại, giữ đủ tình tiết; kể gọn mà không ngắn hơn thì dừng ngay (không gọi thêm), KHÔNG lên C1, anh chọn truyện khác; truyện đạt chất lượng chỉ vướng độ dài thì không kể lại được. Ước + dự phòng ${P.du_phong_giay} giây vượt trần thì vẫn lên C1, gắn "sát trần": trạm 3 tính lại theo cảnh thật, trạm 4 đo giọng thật trước khi vẽ ảnh. C1 không duyệt được truyện ước quá ${P.giay_uoc_toi_da} giây.`, nguon: 'Anh Hải 11/12: gọn hơn nhưng không giảm chất lượng truyện; 13/12 (P-029 "Sáo và cò" 195 chữ lọt qua C1, trạm 3 mới chặn, lặp vòng); 14/12 (P-031 "Sói gầy và chó béo" đạt đủ luật mà bị chặn 6 lần vì dự phòng, tốn 0,30 USD)',
    noi_dung: `ĐỘ GỌN: nhắm khoảng ${T.chu_toi_thieu}–${T.chu_muc_tieu} chữ. Cả phim (truyện + lời bình) phải đọc xong trong ${P.giay_uoc_toi_da} giây — máy đo. Làm gọn bằng CÂU CHỮ: bỏ từ thừa, gộp câu, rút lời dẫn, thoại ngắn lại nhưng giữ ý. KHÔNG được bỏ tình tiết chính, nhân vật, lời thoại then chốt hay cách kết; truyện không thể kể gọn mà giữ đủ những thứ đó thì để máy dừng báo anh chọn truyện khác.` },
  { ma: 'TR-07', tram: 2, ap: ['viet', 'cham'], kiem: `Giám khảo chấm diem_hay 1–10, cần ≥ ${T.diem_hay_toi_thieu}`, nguon: 'DNA IP VI; anh Hải 03/12',
    noi_dung: `ĐỘ HAY của bản kể (so với chính bản gốc): rõ, có nhịp, lời thoại sống, kết đọng lại; truyện vẫn hay khi bỏ hoàn toàn lời bình. Điểm ${T.diem_hay_toi_thieu}/10 trở lên mới đạt. Những gì bản gốc vốn có không bị trừ điểm. Phần lược hợp lệ theo TR-01 (lời dẫn, liệt kê, thơ xen, bàn tán) không bị trừ điểm.` },
  { ma: 'TR-08', tram: 2, ap: ['viet', 'cham'], kiem: 'Giám khảo chấm riêng câu đầu tiên; trượt CHỈ vì luật này thì máy kể lại tối đa 1 lần, sau đó lên C1 kèm nhãn "mở đầu chưa nêu xung đột" để anh quyết (không vòng tốn tiền)', nguon: 'Anh Hải 14/12 (số liệu Meta: người xem rời mạnh nhất ở giây 3–5; P-031 mở bằng câu giới thiệu "Chó canh kỹ, Sói đói trơ xương." trong khi chữ câu móc hỏi chuyện khác). Thiết kế: claude/THIET_KE_3_giay_dau.md',
    noi_dung: 'MỞ ĐẦU BẰNG XUNG ĐỘT: câu đầu tiên của bản kể đặt ngay nhân vật chính vào tình thế có sức căng — nó muốn gì và vướng gì, hoặc một điều trái ngược khiến người nghe phải hỏi "rồi sao?" — bằng chính tình tiết của bản gốc (không thêm tình tiết, không đổi thứ tự các sự việc, không lộ kết). Cách làm: gộp phần giới thiệu của bản gốc với sức căng đầu tiên của bản gốc thành câu đầu (vd "Xưa có con sáo hót hay mà ít chịu hót"), không viết câu đầu chỉ có thời gian, nơi chốn, tên nhân vật, không dồn phần giới thiệu thành câu dựng bối cảnh trước xung đột. Bản gốc mà mở đầu hoàn toàn không có sức căng nào trước sự việc đầu tiên thì câu đầu kể ngay sự việc đầu tiên đó — vẫn ĐẠT; không được bịa sức căng.' },
  { ma: 'TR-09', tram: 2, ap: ['viet'], kiem: 'Hướng dẫn viết (không chặn, không gọi viết lại để khỏi tốn tiền); anh Hải đọc ở C1', nguon: 'Anh Hải 17/12 duyệt cách kể mới sau khi đọc so sánh bản cũ/mới P-033, P-034 (số liệu Meta: người xem rời nhiều nhất giây 3–10, đoạn dựng bối cảnh; nghiên cứu claude/NGHIEN_CUU_noi_dung_17-12.md)',
    noi_dung: `NHỊP KỂ CHO PHIM NGẮN: mỗi câu kể ngắn (khoảng ≤ ${T.chu_cau_ke_toi_da} chữ) và mang MỘT sự việc hay hành động mới, để vài giây lại có điều mới xảy ra; không câu chỉ tả khung cảnh; thông tin nền (ai là ai, chuyện cũ giữa các nhân vật) nhắc gọn trong một mệnh đề ngay lúc nó cần, không dồn thành đoạn giới thiệu ở đầu. Giữ ÚP MỞ: không nói trước kết, không đánh giá trước ("thật dại dột", "đáng đời"); chỗ ngay trước cú lật của bản gốc được ngắt nhịp bằng câu rất ngắn hoặc dấu "…"; câu cuối là chính sự việc cuối, ngắn, không thêm lời bàn.` },

  // ---------- Lời bình (trạm 3, trước phân cảnh) — anh Hải 11/12 (Q1); 17/12: phần đọc chỉ 2 câu, việc thật sang bài đăng ----------
  { ma: 'LB-01', tram: 3, ap: ['viet', 'cham'], kiem: 'Giám khảo', nguon: 'DNA IP; Chuẩn 1.1 mục 3a',
    noi_dung: 'Không kể lại truyện.' },
  { ma: 'LB-02', tram: 3, ap: ['viet', 'cham'], kiem: 'Giám khảo đối chiếu từng câu với truyện', nguon: 'Chuẩn 1.1 mục 3b',
    noi_dung: 'Không nói sai truyện: mọi điều nói về NHÂN VẬT và DIỄN BIẾN (ai làm gì, nói gì, nghĩ gì, kết cục) phải có thật trong truyện; không gán cho nhân vật ý nghĩ, động cơ, hoàn cảnh truyện không nói (ví dụ "đông người", "ai cũng nghĩ người khác lo" khi truyện không kể thế). Phần giải nghĩa khái niệm và câu chạm việc thật nói ở dạng quy luật chung, không trình bày như chi tiết của truyện.' },
  { ma: 'LB-03', tram: 3, ap: ['viet', 'cham'], kiem: 'Giám khảo', nguon: 'Anh Hải 09/12 (P-020), 11/12 (Q1)',
    noi_dung: 'PHẦN ĐỌC TRONG PHIM CHỈ 2 CÂU (anh Hải 17/12). VIỆC 1 — câu đầu tiên nói QUY LUẬT CHUNG mà truyện cho thấy, đúng tầm khái quát như truyện (đúng cho cả người, đội ngũ, doanh nghiệp), không mở bằng một vụ việc đơn lẻ. Câu này hiện làm tiêu đề cuối phim.' },
  { ma: 'LB-04', tram: 3, ap: ['viet', 'cham', 'ma'], kiem: 'Mã kiểm có tên; giám khảo chấm đúng bản chất', nguon: 'Chuẩn 1.1 mục 3c; YC 21, 26',
    noi_dung: 'VIỆC 2 — câu thứ hai, câu cuối của phần đọc: gọi NGUYÊN VĂN tên khái niệm đã chọn, và tên HỆ THỐNG MẸ nếu đầu vào có, cho thấy khái niệm là một phần của hệ thống ấy; giải nghĩa bằng lời thường, đúng bản chất, chỉ phần TRỌNG TÂM mà truyện thể hiện. Không liệt kê các phần khác của khái niệm, không kéo thêm khái niệm thứ hai.' },
  { ma: 'LB-05', tram: 3, ap: ['viet', 'cham'], kiem: 'Giám khảo', nguon: 'Anh Hải 11/12 (Q1)',
    noi_dung: 'VIỆC THẬT KHÔNG ĐỌC TRONG PHIM (anh Hải 17/12): câu chạm vào việc thật của doanh nghiệp, đội ngũ, người quản lý nằm ở phần bài đăng (ung_dung, LB-08), nói ở dạng chung, không thu vào một vụ việc. Phần đọc trong phim không có câu này.' },
  { ma: 'LB-06', tram: 3, ap: ['viet', 'cham'], kiem: 'Giám khảo', nguon: 'Chuẩn 1.1 mục 3d; YC 22',
    noi_dung: 'Không giáo điều: không "hãy…", không khẩu hiệu, không lên lớp, không quảng cáo hay mời học. Điềm đạm, sắc, câu ngắn, nói tự nhiên như người kể chuyện.' },
  { ma: 'LB-07', tram: 3, ap: ['viet', 'ma'], kiem: 'Mã đếm chữ; mã tính ngân sách chữ cho từng phim từ độ dài truyện (13/12)', nguon: 'Anh Hải 11/12 (Q1, Q2): phim ≤ 60 giây',
    noi_dung: `ĐỘ DÀI: phần đọc trong phim (van_ban) ${LB.chu_toi_thieu}–${LB.chu_toi_da} chữ. Câu hỏi cuối (hoi) không bắt buộc; nếu có thì một câu ≤ ${LB.hoi_chu_toi_da} chữ. Phần đọc cộng câu hỏi không vượt NGÂN SÁCH CHỮ máy tính cho phim này (đưa kèm), để cả phim ≤ ${P.giay_uoc_toi_da} giây; ngân sách ít thì bỏ câu hỏi, giữ đủ 2 câu (LB-03, LB-04).` },
  { ma: 'LB-08', tram: 3, ap: ['viet', 'cham'], kiem: 'Giám khảo', nguon: 'Anh Hải 05/12 (YC 21), 11/12 (Q1)',
    noi_dung: `PHẦN BÀI ĐĂNG (ung_dung, KHÔNG đọc trong phim, ${LB.ung_dung_chu[0]}–${LB.ung_dung_chu[1]} chữ): đúng bản chất khái niệm; nói khoảng cách giữa làm theo kinh nghiệm, thói quen và làm theo nguyên lý ở đúng chỗ này; vị trí của khái niệm trong Ngôi nhà quản trị (và hệ thống mẹ) để thấy không vá lẻ được; 1–2 việc làm được ngay.` },

  // ---------- Trạm 3 · phân cảnh (mã kiểm) ----------
  { ma: 'PC-01', tram: 3, ap: ['viet', 'ma'], kiem: 'Mã so chuỗi', nguon: 'A3 dây chuyền',
    noi_dung: 'Lời trong phân cảnh trùng nguyên văn bản chữ anh đã duyệt ở C1.' },
  { ma: 'PC-02', tram: 3, ap: ['viet', 'ma'], kiem: 'Mã kiểm cấu trúc', nguon: 'Visual Bible v2',
    noi_dung: 'Lời thoại nằm ở cảnh nhân vật; cảnh dùng hết lời, đúng thứ tự; tối đa 4 nhân vật một cảnh.' },
  { ma: 'PC-03', tram: 3, ap: ['ma'], kiem: 'Mã ước ở trạm 3; máy dựng đo thật ở trạm 4 trước khi vẽ ảnh', nguon: 'Chuẩn 1.1 mục 4e; audit 11/12',
    noi_dung: `THỜI LƯỢNG: (1) trạm 3 ước cả phim từ số chữ, vượt ${P.giay_uoc_toi_da} giây thì dừng hỏi anh; (2) trạm 4 đọc giọng trước, máy dựng ĐO thời lượng thật, vượt ${P.giay_toi_da} giây thì KHÔNG vẽ ảnh. Cả hai trường hợp máy dừng chờ anh quyết, không tự cắt truyện.` },
  { ma: 'PC-04', tram: 3, ap: ['ma'], kiem: 'Mã cộng tiền đã tiêu + ước tiền ảnh, giọng', nguon: 'Anh Hải 11/12 (Q3)',
    noi_dung: `TIỀN: trần ${SO.tien.tran_usd_ca_phim} USD cho cả phim (GPT + ảnh + giọng). Ước vượt thì máy chặn cứng, không gửi vẽ.` },

  { ma: 'PC-05', tram: 3, ap: ['viet', 'ma'], kiem: 'Mã đếm chữ câu móc', nguon: 'Anh Hải 11/12 23:24 (số liệu Facebook: 72% người xem bỏ đi trong 3 giây đầu)',
    noi_dung: `CÂU MÓC (moc): một câu ≤ ${P.moc_chu_toi_da} chữ hiện chữ to trên hình ngay khung đầu phim (Reels tự phát không tiếng), đọc CÙNG LÚC với lời đầu tiên nên phải hỏi ĐÚNG xung đột mà lời đầu tiên nêu (chữ và giọng nói cùng một việc, không giành nhau sự chú ý); lời đầu chưa có xung đột (bản gốc mở đầu không có sức căng) thì câu móc hỏi sức căng đầu tiên của chính truyện, không bịa, không lộ kết: nêu tình huống gây tò mò của chính truyện bằng lời mộc mạc; không lộ kết, không thuật ngữ quản trị, không câu đạo lý; không trùng nguyên văn tên truyện (tên truyện đã có ở đầu khung).` },
  { ma: 'PC-06', tram: 3, ap: ['viet', 'ma'], kiem: 'Mã kiểm khổ ảnh trong spec', nguon: 'Anh Hải 11/12 23:24 (dọc là chính, Reels); 16/12 (Facebook chấm trừ phim có viền; bản ngang chưa bao giờ dùng): phim làm dọc gốc',
    noi_dung: 'TRANH KHỔ DỌC: cảnh "tranh" và nền cảnh nhân vật vẽ khổ dọc 2:3, phim xuất kín khung 9:16 không viền; chủ thể và nhân vật nằm gọn ở dải giữa, phía trên chỗ nhân vật đứng; phần dưới khung là cảnh kéo dài tự nhiên có vân (cảnh gì thì kéo dài cảnh đó, không ép có đất), không bao giờ là mảng màu phẳng, chỉ không đặt nhân vật/vật quan trọng (phụ đề và nút Facebook nằm đó).' },
  { ma: 'PC-07', tram: 3, ap: ['viet', 'ma'], kiem: 'Mã kiểm kiểu cảnh đầu', nguon: 'Anh Hải 14/12 (số liệu Facebook 24 phim: "Sáo và cò" là phim DUY NHẤT mở bằng cảnh nhân vật và là phim duy nhất được Facebook đẩy, 18 nghìn lượt phát; mọi phim mở bằng tranh dừng ở vài trăm). Đang thử 3 phim, chấm bằng trang Số liệu FB',
    noi_dung: 'CẢNH ĐẦU LÀ NHÂN VẬT: cảnh thứ nhất của phim luôn là cảnh "nv" có nhân vật mà LỜI ĐẦU TIÊN nói đến đứng lớn giữa khung (chứa các lời mở đầu, kể cả lời kể) — không đưa lên hình nhân vật truyện chưa nhắc tới; lời đầu nói đến cả đàn, bầy thì đưa một con đại diện; lời đầu là lời thoại thì người nói là nhân vật ấy; không mở phim bằng cảnh "tranh". Các cảnh sau chọn kiểu như thường.' },

  { ma: 'PC-08', tram: 3, ap: ['viet', 'ma'], kiem: 'Mã kiểm cảnh đầu: nhân vật đầu tiên trong cảnh có động tác mốc ở lời đầu tiên, trễ ≤ so_lieu.phim.dong_dau_tre_toi_da giây', nguon: 'Anh Hải 14/12 (số liệu Meta: người xem rời mạnh nhất ở giây 3–5; Emplifi: chuyển động/nhân vật trong 3 giây đầu giữ người xem). Động tác vẽ bằng mã, 0 đồng. Thiết kế: claude/THIET_KE_3_giay_dau.md',
    noi_dung: `ĐỘNG NGAY GIÂY ĐẦU: trong cảnh đầu, nhân vật mà lời đầu tiên nói đến ghi ĐẦU TIÊN trong danh sách nv và có một động tác TẠI CHỖ (dong, một trong: ${SO.phim.dong_dau_cho_phep.join(', ')}) hợp tình thế, mốc ở lời đầu tiên của phim, trễ từ 0 đến ${P.dong_dau_tre_toi_da} giây (không trễ âm) — để hình có chuyển động ngay khi câu móc hiện. Không thêm lời, không thêm cảnh.` },

  // ---------- Trạm 4–6 · hình, tiếng, dựng (mã kiểm trên GitHub) ----------
  { ma: 'HI-01', tram: 4, ap: ['viet', 'ma'], kiem: 'Câu phong cách gửi kèm mọi ảnh', nguon: 'Chuẩn 1.1 mục 2 (11/12)',
    noi_dung: 'Phong cách HÌNH KHỐI màu trầm: mỗi nhân vật một khối chủ đạo cường điệu đặc tính loài, màu phẳng, nền một màu trầm, thân nhân vật màu sáng, chỉ vẽ thứ truyện cần, không chữ trong ảnh, không video AI. Loài vật tự nhiên, không quần áo.' },
  { ma: 'HI-03', tram: 4, ap: ['viet', 'ma'], kiem: 'Phân cảnh ghi anh_sang; câu ánh sáng cố định trong mã; may_2d/can_sang.py chỉnh sau khi vẽ', nguon: 'Anh Hải 27/12 (phim Vua và con khỉ tối, xỉn)',
    noi_dung: `ÁNH SÁNG ỔN ĐỊNH: ánh sáng theo thời điểm truyện (ngày / chiều / đêm nhìn rõ), không theo cảm xúc; không bóng râm loang, không nền tím, đỏ rượu u ám; vật mang bài học nổi bằng màu ấm, không làm tối cảnh. Sau khi vẽ, máy đưa vùng đất về dải ${SO.hinh.can_sang.dat_ngay.join('–')}/255 (dải các phim sáng đã duyệt) và giữ nền cảnh nhân vật đủ tương phản HI-02.` },
  { ma: 'HI-02', tram: 4, ap: ['ma'], kiem: 'Mã đo độ sáng sau khi vẽ, báo ở C2', nguon: 'Anh Hải 11/12 (P-024 tối trên Facebook)',
    noi_dung: `TƯƠNG PHẢN: nhân vật sáng hơn nền ít nhất ${SO.hinh.tuong_phan_toi_thieu} : 1 (đo trên ảnh thật). Ảnh không đạt được nêu tên ở C2.` },
  { ma: 'DU-01', tram: 6, ap: ['ma'], kiem: 'Mã đo sau dựng, báo ở C3', nguon: 'Chuẩn 1.1 mục 4e, 4g',
    noi_dung: `Phim ≤ ${P.giay_toi_da} giây; bắt buộc có bản dọc 9:16 (thiếu là lỗi, không giao).` },
  { ma: 'DU-02', tram: 6, ap: ['ma'], kiem: 'Máy dựng tự ghi mọi lần nhân vật chạm mép khung, báo ở C3', nguon: 'YC 25',
    noi_dung: 'Nhân vật không bị cắt mép khung ở bản ngang và bản dọc (trừ lúc cố ý đi vào/ra cảnh).' },
  { ma: 'DU-03', tram: 6, ap: ['ma'], kiem: 'Máy dựng', nguon: 'Anh Hải 11/12 (Q4); 14/12 anh chọn 5 bản Meta Sound Collection',
    noi_dung: 'Nhạc nền CHỈ lấy từ các bản anh đã chọn có giấy phép (may_2d/nhac/danh_sach.json — Meta Sound Collection: chỉ đăng Facebook/Instagram); không soạn nhạc bằng mã. Nhạc ở một mức nền CỐ ĐỊNH suốt phim, nhỏ hơn giọng rõ rệt; không tự hạ/nâng theo giọng (phập phồng, anh Hải chê 14/12). Không còn màn chữ đứng yên: suốt lời bình, hình các cảnh của truyện chạy lại nhẹ phía sau.' },
  { ma: 'DU-04', tram: 6, ap: ['ma'], kiem: 'Máy dựng bản dọc', nguon: 'Audit 11/12 (vùng an toàn Reels)',
    noi_dung: 'Bản dọc là bản chính (Reels): chữ nằm trong vùng an toàn Reels (không sát mép trên, không trong dải đáy bị giao diện che); không có bong bóng thoại lặp phụ đề; khung đầu là câu móc chữ to trên hình; máy xuất kèm ảnh bìa dọc.' },
  // ---------- Động cơ B · nghiên cứu hiện tượng (13/12, theo bản yêu cầu nâng cấp V2 của anh Hải). ap 'nghien' = lệnh cho máy nghiên cứu.
  // Lệnh KHÔNG được chứa ví dụ chủ đề nào (bộ kiểm chặn), để máy dùng chung cho mọi hiện tượng và không lặp công thức.
  { ma: 'NC-01', tram: 0, ap: ['nghien'], kiem: 'Giám sát đọc nguồn', nguon: 'Yêu cầu V2 mục VI.1',
    noi_dung: 'PHÁT HIỆN: xác định hiện tượng đang được xã hội quan tâm ở mức nào, có đang tăng không, có nghịch lý hay mâu thuẫn nào. Một tin xuất hiện nhiều lần không phải là xu hướng; nói rõ căn cứ.' },
  { ma: 'NC-02', tram: 0, ap: ['nghien', 'ma'], kiem: 'Mã: mọi URL phải nằm trong trích dẫn thật của công cụ tìm; nguồn không trích được bị gạch', nguon: 'Yêu cầu V2 mục VI.2, XVI',
    noi_dung: 'KIỂM CHỨNG: tìm nhiều nguồn độc lập khi có thể (khác cơ quan, khác loại: báo chí, cơ quan nhà nước, nghiên cứu). Chỉ ghi nguồn đã thực sự đọc bằng công cụ, kèm URL thật, ngày đăng và ngày xảy ra sự việc nếu biết. Mỗi thông tin xếp một loại: sự kiện đã xác minh, ý kiến cá nhân, giả thuyết, tin đồn, dữ liệu chưa đủ căn cứ. Không bịa số liệu, nguồn, tên, kết luận khoa học.' },
  { ma: 'NC-03', tram: 0, ap: ['nghien'], kiem: 'Mã: đủ mọi câu hỏi', nguon: 'Yêu cầu V2 mục VI.3',
    noi_dung: 'CÂU HỎI NGHIÊN CỨU — trả lời từng câu, có dẫn nguồn khi có: (1) vì sao hiện tượng xuất hiện; (2) vì sao nhiều người cùng hành động như vậy; (3) họ đang tìm kiếm điều gì; (4) điều gì khiến hành vi tiếp tục lan rộng; (5) ai được hưởng lợi; (6) lợi ích trước mắt và hậu quả dài hạn khác nhau thế nào; (7) có vòng tự củng cố nào không — kể cả vì sao người đã tham gia vẫn tiếp tục; (8) lợi ích cá nhân và lợi ích tập thể có mâu thuẫn không; (9) có nguyên nhân nằm trong hệ thống thay vì từng cá nhân không; (10) có cách giải thích đối lập nào hợp lý không.' },
  { ma: 'NC-04', tram: 0, ap: ['nghien', 'ma'], kiem: 'Mã: cơ chế "có bằng chứng" mà nguồn bị gạch thì hạ thành giả thuyết', nguon: 'Yêu cầu V2 mục VI.4',
    noi_dung: 'BÓC CƠ CHẾ: một hiện tượng có thể chứa nhiều cơ chế độc lập; xét đủ các loại tâm lý, hành vi, kinh tế, xã hội, lợi ích, quyền lực, quan hệ nhân quả, vòng phản hồi, mâu thuẫn và nghịch lý. Không bắt buộc quy về quản trị. Ghi rõ cơ chế có bằng chứng hỗ trợ (dẫn nguồn) hay chỉ là giả thuyết giải thích của AI. Không bịa thêm cơ chế để đủ số lượng.' },
  { ma: 'NC-05', tram: 0, ap: ['nghien', 'ma'], kiem: 'Mã: số chữ, không tên riêng (chữ hoa giữa câu), không chứa tên khái niệm', nguon: 'Yêu cầu V2 mục VI.5–6',
    noi_dung: `HẠT NHÂN: với tối đa ${NC.hat_nhan_toi_da} cơ chế mạnh nhất, viết MỘT câu ${NC.hat_nhan_chu[0]}–${NC.hat_nhan_chu[1]} chữ nêu bản chất cơ chế bằng lời đời thường: ai (nói chung) làm gì, vì sao, dẫn tới đâu — đủ quan hệ nhân quả hoặc mâu thuẫn để phát triển thành truyện. Hạt nhân là câu nêu cơ chế, KHÔNG phải truyện: không dựng nhân vật, cảnh, vật thể ẩn dụ. Không tên người, tên sự kiện, tên doanh nghiệp, địa danh, thuật ngữ học thuật. Mỗi hạt nhân một cơ chế chính, không nhồi nhiều bài học. Ghi kèm tên khái niệm học thuật tương ứng và ngành của nó để lời bình gọi tên.` },
  { ma: 'NC-06', tram: 0, ap: ['nghien'], kiem: 'Mã so với danh mục khái niệm đã có', nguon: 'Yêu cầu V2 mục XII',
    noi_dung: 'TRÙNG LẶP: đối chiếu với danh mục khái niệm đã có (đưa kèm); nếu hạt nhân thực chất là một khái niệm đã có thì ghi mã khái niệm đó, không tạo bản trùng.' },
  { ma: 'NC-07', tram: 0, ap: ['nghien', 'ma'], kiem: 'Mã cộng điểm, áp ngưỡng và điều kiện loại; điểm cao không gỡ được điều kiện loại', nguon: 'Yêu cầu V2 mục X',
    noi_dung: `CHẤM ĐỀ TÀI: mức quan tâm của xã hội (tối đa ${NC.diem_toi_da.quan_tam}), chiều sâu cơ chế (${NC.diem_toi_da.chieu_sau}), tính phổ quát (${NC.diem_toi_da.pho_quat}), khả năng thành phim (${NC.diem_toi_da.thanh_phim}), giá trị lâu dài (${NC.diem_toi_da.lau_dai}), có lý do. Đánh dấu trung thực từng điều kiện loại, xét ở CẤP HIỆN TƯỢNG: thông tin nền không đủ căn cứ; không xác định được hạt nhân rõ; có nguy cơ công kích hoặc quy kết sai đối tượng — xét trên chính các hạt nhân và câu chuyện sẽ làm ra (đã diễn đạt trung tính), không xét cách gõ của người điều hành; nếu cách gõ thiên lệch thì diễn đạt lại trung tính ở mô tả; không thể thành câu chuyện độc lập; trùng đáng kể với nội dung đã làm — nghĩa là chính hiện tượng này và các hạt nhân chính của nó đã được làm; một hạt nhân trùng khái niệm đã có chỉ ghi ở trung_voi của hạt nhân đó, không tính là loại cả hiện tượng.` },
  { ma: 'NC-08', tram: 0, ap: ['nghien'], kiem: 'Anh Hải duyệt hạt nhân', nguon: 'Yêu cầu V2 mục IX.5',
    noi_dung: 'KHÔNG CÔNG KÍCH: đối tượng là cơ chế, hành vi, nghịch lý — không phải danh tính. Không quy kết khi chưa có căn cứ, không chế giễu nạn nhân, không tạo định kiến với một nghề hay nhóm người.' },
]

export const luatCua = (tram: number, ap: ApLuat) => LUAT.filter((l) => l.tram === tram && l.ap.includes(ap))
export const dongLuat = (ds: Luat[]) => ds.map((l) => `${l.ma}: ${l.noi_dung}`).join('\n')
// Lời bình dùng luật LB-*, truyện dùng TR-*: tách theo tiền tố, cùng trạm 3 với phân cảnh
export const luatLB = (ap: ApLuat) => LUAT.filter((l) => l.ma.startsWith('LB-') && l.ap.includes(ap))
export const luatNC = (ap: ApLuat) => LUAT.filter((l) => l.ma.startsWith('NC-') && l.ap.includes(ap))
export const luatTR = (ap: ApLuat) => LUAT.filter((l) => l.ma.startsWith('TR-') && l.ap.includes(ap))
