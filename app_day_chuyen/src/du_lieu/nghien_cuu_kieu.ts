// Kiểu dữ liệu Động cơ B (dùng chung máy chủ và trình duyệt).
import type { ViNha } from './khai_niem.ts'
export const LOAI_TIN = ['su_kien_xac_minh', 'y_kien', 'gia_thuyet', 'tin_don', 'du_lieu_chua_du'] as const
export const NHOM_CO_CHE = ['tam_ly', 'hanh_vi', 'kinh_te', 'xa_hoi', 'loi_ich', 'quyen_luc', 'nhan_qua', 'vong_phan_hoi', 'nghich_ly'] as const
export const DIEU_LOAI = ['khong_du_can_cu', 'khong_ro_hat_nhan', 'nguy_co_cong_kich', 'khong_doc_lap', 'trung_lap'] as const

export type Nguon = { id: string; tieu_de: string; don_vi: string; url: string; ngay_dang: string; ngay_su_kien: string; that?: boolean }
export type ThongTin = { noi_dung: string; loai: (typeof LOAI_TIN)[number]; nguon_ids: string[] }
export type CoChe = { ma: string; ten: string; nhom: (typeof NHOM_CO_CHE)[number]; bang_chung: 'co_bang_chung' | 'gia_thuyet_ai'; can_cu: string; nguon_ids: string[]; ha_cap?: boolean }
export type HatNhanB = { cau: string; co_che_ma: string; ten_khai_niem: string; nganh: string; day_du_nganh: string; vai: string; vi: ViNha; cau_cham_quan_tri: string; trung_voi: string; loi?: string[]; kn_tao?: string }
export type KetQuaNC = {
  ten: string; linh_vuc: string; mo_ta: string; muc_quan_tam: string
  nguon: Nguon[]; thong_tin: ThongTin[]; tra_loi: { so: number; tra_loi: string; nguon_ids: string[] }[]
  co_che: CoChe[]; hat_nhan: HatNhanB[]
  diem: { quan_tam: number; chieu_sau: number; pho_quat: number; thanh_phim: number; lau_dai: number; ly_do: string }
  loai_tru: { dieu: (typeof DIEU_LOAI)[number]; co: boolean; ly_do: string }[]
}
export type HienTuongB = KetQuaNC & {
  ma: string; dau_vao: string; tao_luc: string; mo_hinh: string; usd: number; so_lan_tim: number; cau_tim: string[]; giay: number
  tong_diem: number; dat: boolean; ly_do_khong_dat: string[]; trich_dan: string[]; ghi_chu: string[]
}

export type MucHT = { ma: string; ten: string; dau_vao: string; tao_luc: string; tong_diem: number; dat: boolean; usd: number; so_hat_nhan: number }
