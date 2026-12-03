// Giá dùng chung cho app và máy chủ (đo 02–03/12; ảnh là ước, chưa có bảng giá chính thức của mô hình ảnh)
export const NGAN_SACH_TAP = 1.0 // USD/tập cho vẽ ảnh + giọng (anh Hải: 0,5–1 USD/truyện)
export const GIA_ANH = 0.05 // USD/ảnh
export const uocTram45 = (soAnh: number, soCau: number) => soAnh * GIA_ANH + Math.max(0.01, soCau * 0.001)
export const soAnhToiDa = (soCau: number) => Math.floor((NGAN_SACH_TAP - Math.max(0.01, soCau * 0.001)) / GIA_ANH)
