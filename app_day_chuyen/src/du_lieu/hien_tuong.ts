// KHO HIỆN TƯỢNG — Động cơ B (anh Hải 13/12: "Từ cuộc sống, khám phá tri thức, rồi tạo ra câu chuyện").
// Chuỗi truy xuất: hiện tượng → nguồn → cơ chế → hạt nhân (hat_nhan.ts, khóa kn) → truyện (kho sáng tác) → phim (tập P-xxx).
// Quy tắc: tên người, tên sự kiện, tên lý thuyết KHÔNG đi vào hạt nhân; người viết chỉ thấy câu hạt nhân.
// muc_tin: 'xac_minh' (nguồn báo chí/nghiên cứu nêu sự việc) | 'gia_thuyet' (giải thích, chưa có nghiên cứu riêng cho hiện tượng này).
export type CoChe = { ten: string; muc_tin: 'xac_minh' | 'gia_thuyet'; can_cu: string; kn?: string }
export type Nguon = { tieu_de: string; url: string; ngay_dang?: string; thu_thap: string }
export type HienTuong = { ma: string; ten: string; linh_vuc: string; mo_ta: string; nguon: Nguon[]; co_che: CoChe[]; chon: string; ly_do_chon: string }

export const HIEN_TUONG: HienTuong[] = [
  {
    ma: 'HT-001', ten: 'Dạy làm giàu', linh_vuc: 'Kinh tế · Mạng xã hội',
    mo_ta: 'Nhiều người trả tiền cho khóa học, hội thảo hứa làm giàu nhanh, tự do tài chính. Không mặc định mọi khóa học đều xấu; đây là hiện tượng cần nhìn khách quan.',
    nguon: [
      { tieu_de: 'Khoá học làm giàu, lời rao bạc tỷ (Diễn đàn Doanh nghiệp)', url: 'https://diendandoanhnghiep.vn/khoa-hoc-lam-giau-loi-rao-bac-ty-10186604.html', ngay_dang: '2026-10-27', thu_thap: '2026-12-13' },
      { tieu_de: 'Góc khuất sau những khóa học làm giàu (Diễn đàn Doanh nghiệp)', url: 'https://diendandoanhnghiep.vn/goc-khuat-sau-nhung-khoa-hoc-lam-giau-10188125.html', ngay_dang: '2026-11-27', thu_thap: '2026-12-13' },
      { tieu_de: 'Cảnh giác với cạm bẫy làm giàu trên mạng xã hội (LSVN)', url: 'https://lsvn.vn/canh-giac-voi-cam-bay-lam-giau-tren-mang-xa-hoi-a151366.html', thu_thap: '2026-12-13' },
      { tieu_de: 'Góc khuất ngành công nghiệp "bán giấc mơ đổi đời" (Tiền Phong)', url: 'https://tienphong.vn/goc-khuat-nganh-cong-nghiep-ban-giac-mo-doi-doi-post1899401.tpo', ngay_dang: '2026-12-02', thu_thap: '2026-12-13' },
      { tieu_de: 'Vụ Master Anh Đức và bài toán quản lý khóa học làm giàu (CafeF)', url: 'https://cafef.vn/vu-master-anh-duc-va-bai-toan-quan-ly-khoa-hoc-lam-giau-188261128122137662.chn', ngay_dang: '2026-11-28', thu_thap: '2026-12-13' },
      { tieu_de: 'The Problem With Most Financial Advice (Of Dollars and Data)', url: 'https://ofdollarsanddata.com/the-problem-with-most-financial-advice/', thu_thap: '2026-12-13' },
      { tieu_de: 'Exposing the deceptive tactics of fake online gurus', url: 'https://contra.com/p/Nq3oBRWB-exposing-the-deceptive-tactics-of-fake-online-gurus', thu_thap: '2026-12-13' },
    ],
    co_che: [
      { ten: 'Lời hứa không thể sai: thất bại bị quy cho người học và thành lý do bán khóa tiếp', muc_tin: 'xac_minh', can_cu: 'Tiền Phong 02/12/2026: thất bại được quy cho thiếu quyết tâm, tư duy hay đầu tư chưa đủ, nên thành lý do bán khóa khác; luật sư (DĐDN 27/10/2026) nêu việc liên tục gợi ý người học thiếu "bí quyết" để bán gói đắt hơn.', kn: 'khong_the_bac_bo' },
      { ten: 'Phễu bậc thang + hạn "đăng ký ngay"', muc_tin: 'xac_minh', can_cu: 'Hội thảo miễn phí → gói vài triệu → khóa cao cấp/tư vấn riêng hàng trăm triệu; gói giới thiệu 1,488 tỷ bán 300 triệu nếu đăng ký ngay (DĐDN 27/10 và 27/11/2026).' },
      { ten: 'Văn hóa thành công nhanh, so sánh trên mạng xã hội', muc_tin: 'xac_minh', can_cu: 'TS. Nguyễn Mai Hoa (Viện Tâm lý), Tiền Phong 02/12/2026.' },
      { ten: 'Thiên kiến sống sót', muc_tin: 'xac_minh', can_cu: 'Lời khuyên tài chính dựa trên trải nghiệm ngoại lệ của người thành công; người làm theo mà không giàu thì không ai nhắc (Of Dollars and Data).', kn: 'thien_kien_song_sot' },
      { ten: 'Sợ bỏ lỡ (FOMO), tạo cảm giác khẩn cấp', muc_tin: 'xac_minh', can_cu: 'Quảng cáo khóa học dùng "cơ hội hiếm", ép quyết định nhanh (bài phân tích thủ thuật của "guru" mạng).' },
      { ten: 'Người bán bí quyết giàu nhờ bán bí quyết (xung đột lợi ích)', muc_tin: 'xac_minh', can_cu: 'Câu hỏi "ai đang làm giàu cho ai" (Diễn đàn Doanh nghiệp, 27/10/2026); người bán khóa kiếm từ khóa học nhiều hơn từ chính cách làm.' },
      { ten: 'Hiệu ứng hào quang', muc_tin: 'gia_thuyet', can_cu: 'Hình ảnh giàu có của người dạy được coi là bằng chứng năng lực dạy; chưa có nghiên cứu riêng cho thị trường Việt Nam.' },
      { ten: 'Bẫy chi phí chìm', muc_tin: 'gia_thuyet', can_cu: 'Đã đóng tiền thì khó nhận mình sai, tiếp tục mua gói cao hơn; khái niệm đã có trong danh mục (chi_phi_chim), không nhân bản.', kn: 'chi_phi_chim' },
    ],
    chon: 'khong_the_bac_bo',
    ly_do_chon: 'Anh Hải chọn 13/12 00:22 sau khi đọc trọn 4 bài: mắt xích sâu nhất — thất bại cũng thành hàng để bán, nên lời hứa không bao giờ sai. Phương án dự phòng: thiên kiến sống sót (cũng có căn cứ, phổ quát (không cần biết sự kiện gốc vẫn hiểu), chưa có trong danh mục, kể được bằng hình ảnh; không nhắm vào cá nhân nào. Không chọn "xung đột lợi ích" cho phim đầu vì dễ thành ám chỉ vụ việc đang bị khởi tố.',
  },
]
