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

// Nền cảnh nv (khổ so_lieu.hinh.kho_nen) ở bản dọc: trang.html phủ nền kín khung nen_doc() = khung cắt nới nen_le mỗi phía.
// Phần bề ngang nền thấy được trên Facebook = dải giữa (cat_rong − 2·lề an toàn) / bề ngang nền đã phủ, chia cho phóng tối đa của máy (1,035).
export const Z_DOC = 1.035 // trang.html Z_DOC
export function nenDoc() {
  const L = BD.nen_le
  return { x: (1920 - BD.cat_rong) / 2 - L, y: BD.cat_y - L, w: BD.cat_rong + 2 * L, h: 1080 - BD.cat_y + 2 * L }
}
export function vungNenDoc() {
  const [nw, nh] = SO.hinh.kho_nen.split('x').map(Number), r = nenDoc(), k = Math.max(r.w / nw, r.h / nh)
  const thay = (BD.cat_rong - 2 * BD.an_toan.le * BD.cat_rong / BD.rong) / Z_DOC
  return { ngang: Math.floor((thay / (nw * k)) * 100 + 1e-9) } // làm tròn XUỐNG: dải giữa không bao giờ rộng hơn thật
}
export function cauVungNen() {
  return `every prop and landmark the story needs sits inside the CENTRAL ${vungNenDoc().ngang}% of the width (the left and right parts are cut off in the vertical phone version); outside that band only sky, ground and plain scenery`
}

// ===== 16/12: DỌC GỐC (phim mới, kich_ban.kho_doc = true) =====
// Tranh và nền vẽ khổ dọc (so_lieu.hinh.kho_tranh_doc / kho_nen_doc). Trang dọc cao, khung cắt 896 × goc.cat_cao từ y = goc.cat_y,
// phóng thẳng 1080×1920 (hinh_y = 0): KÍN khung, không viền. Nhân vật vẫn đứng ở mặt đất CY = 1035 sân khấu như cũ (trang.html CY).
// Vùng cho phép của chủ thể: bỏ lề an_toan.le hai bên (Facebook cắt), bỏ phần trên bị cắt khi phóng/rung; dưới mặt đất nhân vật đứng
// (CY) là dải phụ đề + nút của Facebook → không đặt nhân vật/vật quan trọng, nhưng CẢNH VẪN KÉO DÀI TỰ NHIÊN, có vân (16/12 anh Hải: không phải cảnh nào cũng có đất; P-034 ra mảng màu phẳng trông như viền). Giống luật bản cũ (chữ mới phải vào vùng an toàn, hình thì không).
export const CY = 1035
const G = BD.goc, KG = BD.rong / BD.cat_rong
const yPhim = (ySan: number) => (ySan - G.cat_y) * KG                     // sân khấu → phim (hinh_y = 0)
export function vungTranhDocGoc() {
  const [tw, th] = SO.hinh.kho_tranh_doc.split('x').map(Number)
  const zMax = BD.tranh_phong * RUNG_PHONG
  const k0 = Math.max(BD.cat_rong / tw, G.cat_cao / th)                     // phủ kín khung cắt ở phóng 1
  const tam = G.cat_y + G.cat_cao / 2
  // tỷ lệ trong tranh (0–1) của một điểm sân khấu ở độ phóng z, rung đẩy lên tối đa RUNG_DAY
  const fx = (x: number, z: number) => .5 + (x - 960) / (tw * k0 * z)
  const fy = (y: number, z: number, day: number) => .5 + (y - tam + day) / (th * k0 * z)
  const traiThay = (1920 - BD.cat_rong) / 2 + BD.an_toan.le / KG
  const tranThay = G.cat_y + BD.an_toan.tren / KG                          // 27/12: mép trên THẤY ĐƯỢC trên bảng tin Facebook (cắt 4:5 mất 285 điểm phim đầu trên) — trước đây lấy mép phim y = 0 nên đầu nhân vật trong tranh bị mất
  // mép cho phép phải đúng ở MỌI độ phóng 1 → zMax và mọi mức rung: lấy trường hợp xấu nhất
  const le = Math.ceil(Math.max(fx(traiThay, 1), fx(traiThay, zMax)) * 100 - 1e-9)
  const tren = Math.ceil(Math.max(...[1, zMax].flatMap((z) => [0, RUNG_DAY].map((d) => fy(tranThay, z, d)))) * 100 - 1e-9)
  const dat = Math.floor(Math.min(...[1, zMax].flatMap((z) => [0, RUNG_DAY].map((d) => fy(CY, z, d)))) * 100 + 1e-9)
  return { le, tren, dat, ngang: 100 - 2 * le, doc: dat - tren, y_dat_phim: Math.round(yPhim(CY)) }
}
export function cauVungTranhGoc() {
  const v = vungTranhDocGoc()
  return `VERTICAL 2:3 portrait composition filling the whole frame; every character and the main subject sit ENTIRELY inside the central ${v.ngang}% of the width (leave ${v.le}% plain background on the LEFT and ${v.le}% on the RIGHT) and between ${v.tren}% and ${v.dat}% of the height from the top: the top ${v.tren}% may be cut off on the phone, so nothing important there; below ${v.dat}% the same scene simply continues naturally down to the bottom edge (whatever lies in front in this setting: floor, ground, water, grass, branches, sky…) drawn in the same simple flat-color shapes as the rest of the picture (simple masses of ground, grass, water, roots or stones in medium-light tones, no fine texture, no shadow patterns), never an empty flat band of a single color; keep characters and key objects out of it (subtitles and the phone's buttons cover it); within the allowed area the characters are as large as possible`
}
export function nenDocGoc() {
  const L = BD.nen_le
  return { x: (1920 - BD.cat_rong) / 2 - L, y: G.cat_y - L, w: BD.cat_rong + 2 * L, h: G.cat_cao + 2 * L }
}
export function vungNenDocGoc() {
  const [nw, nh] = SO.hinh.kho_nen_doc.split('x').map(Number), r = nenDocGoc(), k = Math.max(r.w / nw, r.h / nh)
  const thay = (BD.cat_rong - 2 * BD.an_toan.le * BD.cat_rong / BD.rong) / Z_DOC
  const dinh = r.y + (r.h - nh * k) / 2
  return { ngang: Math.floor((thay / (nw * k)) * 100 + 1e-9), dat: Math.round(((CY - dinh) / (nh * k)) * 100) }
}
export function cauVungNenGoc() {
  const v = vungNenDocGoc()
  return `VERTICAL 2:3 portrait background filling the whole frame; the surface the characters will stand on (ground, floor, deck, riverbank, branch… whatever fits the setting) is at about ${v.dat}% of the image height from the top, with a clear empty standing area there in the middle; below it the same scene simply continues naturally down to the bottom edge (whatever lies in front in this setting: floor, ground, water, grass, branches, sky…) drawn in the same simple flat-color shapes as the rest of the picture (simple masses of ground, grass, water, roots or stones in medium-light tones, no fine texture, no shadow patterns), never an empty flat band of a single color; no props there (subtitles cover it); every prop and landmark the story needs sits inside the CENTRAL ${v.ngang}% of the width and above the standing surface; outside that only the natural continuation of the setting`
}
