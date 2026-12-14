// Vùng THẤY ĐƯỢC của tranh vuông trên bản dọc khi đăng Facebook — TÍNH CHÍNH XÁC từ hình học khung phim, không ước chừng (14/12, anh Hải:
// "phải có cách xác định chính xác, không áng chừng rồi sửa nhiều lần").
// Chuỗi biến đổi (cùng số với may_2d/trang.html và dung_2d.py, một nguồn so_lieu.ban_doc):
//   tranh S×S điểm sân khấu, S = 900 × phóng (phóng tối đa = tranh_phong × 1,012 khi rung), tâm (960, cat_y + 450), rung đẩy lên tối đa 6 điểm;
//   khung cắt dọc: sân khấu x 512–1408 (cat_rong 896), y cat_y → cat_y + cat_cao; phóng k = 1080 / 896 thành phim, đặt ở y = hinh_y;
//   Facebook: mất phần ngoài lề an toàn an_toan.le mỗi bên (Meta 6% = 65 điểm; đo thật iPhone 1125×2436 của anh Hải: 49 điểm) và phần trên y = 0 của phim.
import SO from './so_lieu.json' with { type: 'json' }

const BD = SO.ban_doc
export const RUNG_PHONG = 1.012, RUNG_DAY = 6 // trang.html: (1 + .012 * reo), lệch lên 6 * reo

export function vungTranhDoc() {
  const k = BD.rong / BD.cat_rong, S = 900 * BD.tranh_phong * RUNG_PHONG
  const traiTranh = 960 - S / 2, tranTranh = BD.cat_y + 450 - S / 2 - RUNG_DAY, dayTranh = BD.cat_y + 450 + S / 2
  const traiThay = (1920 - BD.cat_rong) / 2 + BD.an_toan.le / k           // mép trái thấy được trên Facebook (sân khấu)
  const tranThay = BD.cat_y + Math.max(0, -BD.hinh_y) / k                 // mép trên phim (hinh_y âm: phần trên bị đẩy ra ngoài)
  const dayThay = BD.cat_y + BD.cat_cao                                    // đáy dải hình
  const pt = (x: number) => Math.ceil((x / S) * 100 - 1e-9)                // làm tròn LÊN: lề an toàn, không bao giờ nhỏ hơn thật
  const le = pt(traiThay - traiTranh), tren = pt(tranThay - tranTranh), duoi = pt(Math.max(0, dayTranh - dayThay))
  return { le, tren, duoi, ngang: 100 - 2 * le, doc: 100 - tren - duoi }
}

// Câu đưa vào lệnh vẽ tranh vuông (một nguồn cho lệnh phân cảnh và lệnh vẽ)
export function cauVungTranh() {
  const v = vungTranhDoc()
  return `every character and the main subject sit ENTIRELY inside the central ${v.ngang}% of the width: leave at least ${v.le}% of the width as plain background on the LEFT and ${v.le}% on the RIGHT, at least ${v.tren}% of the height empty at the TOP and ${v.duoi}% at the BOTTOM (these strips are cut off on the phone screen); no head, ear, tail, limb or key object may enter those strips; within the allowed area the characters are as large as possible`
}
