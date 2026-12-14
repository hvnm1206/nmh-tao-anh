// Giá và trần tiền dùng chung cho app và máy chủ — số lấy từ so_lieu.json (một nguồn).
import SO from './so_lieu.json' with { type: 'json' }
export const TRAN_USD = SO.tien.tran_usd_ca_phim // anh Hải 11/12 (Q3): trần cho CẢ phim
export const GIA_ANH = SO.tien.anh_uoc
export const tienGpt = (u: { prompt_tokens: number; completion_tokens: number }) => (u.prompt_tokens * SO.tien.gpt_vao_moi_trieu + u.completion_tokens * SO.tien.gpt_ra_moi_trieu) / 1e6
export const uocTram45 = (soAnh: number, soCau: number) => soAnh * GIA_ANH + Math.max(SO.tien.giong_toi_thieu, soCau * SO.tien.giong_moi_cau)
// Tiền GPT đã tiêu của một tập (trạm 1–3, kể cả các lần viết lại)
export const daTieuGpt = (chi_phi?: Record<string, number>) => (['t1', 't12', 't3'] as const).reduce((a, k) => a + (Number(chi_phi?.[k]) || 0), 0)
// Ước cả phim trước khi vẽ = GPT đã tiêu + ảnh + giọng (anh Hải 11/12: trần cho cả phim)
export const uocCaPhim = (chi_phi: Record<string, number> | undefined, soAnh: number, soCau: number) => daTieuGpt(chi_phi) + uocTram45(soAnh, soCau)
// Số ảnh mới tối đa còn vẽ được trong trần, sau khi trừ GPT đã tiêu và tiền giọng
export const soAnhToiDa = (soCau: number, daTieu = 0) => Math.max(0, Math.floor((TRAN_USD - daTieu - Math.max(SO.tien.giong_toi_thieu, soCau * SO.tien.giong_moi_cau)) / GIA_ANH))
// Giữ tên cũ cho phần giao diện đang đọc
export const NGAN_SACH_TAP = TRAN_USD

// 14/12 (rà soát 2.1–2.2): mức tối đa MỘT lần bấm, hiện trên nút trước khi anh bấm (số đo thật, so_lieu.tien._bam)
export const TOI_DA_TRAM2 = SO.tien.luot_tram2_toi_da * 3 // trạm 2: tối đa 3 lượt kể + chấm
export const TOI_DA_TRAM3 = SO.tien.tram3_toi_da
