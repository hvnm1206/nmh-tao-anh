// Danh mục giọng Google Chirp3-HD tiếng Việt (cách làm của Ngáo) và luật phân giọng cho từng tập.
// Đặc tính giọng theo mô tả của Google cho từng tên giọng. Cao độ chỉnh sau khi đọc (asetrate, như giọng trẻ con của Ngáo);
// tốc độ đọc bù theo cao độ để nhịp nói cuối cùng vẫn tự nhiên.

export type Gioi = 'nam' | 'nu'
export type Tuoi = 'tre_con' | 'thanh_nien' | 'trung_nien' | 'gia'
export type Chat = 'tram_am' | 'tuoi_sang' | 'manh_me' | 'diu_dang' | 'soi_noi' | 'tu_tin' | 'kho_khan'
export type GiongNoi = { gioi: Gioi; tuoi: Tuoi; chat: Chat }
export type CauHinhGiong = { giong: string; toc_do: number; cao_do: number }

export const DANH_MUC: { ten: string; gioi: Gioi; chat: Chat[] }[] = [
  { ten: 'Algenib', gioi: 'nam', chat: ['kho_khan', 'manh_me'] },
  { ten: 'Alnilam', gioi: 'nam', chat: ['manh_me', 'tu_tin'] },
  { ten: 'Orus', gioi: 'nam', chat: ['manh_me', 'tu_tin'] },
  { ten: 'Puck', gioi: 'nam', chat: ['soi_noi', 'tuoi_sang'] },
  { ten: 'Fenrir', gioi: 'nam', chat: ['soi_noi', 'manh_me'] },
  { ten: 'Sadachbia', gioi: 'nam', chat: ['soi_noi', 'tuoi_sang'] },
  { ten: 'Achird', gioi: 'nam', chat: ['tuoi_sang', 'diu_dang'] },
  { ten: 'Umbriel', gioi: 'nam', chat: ['diu_dang', 'tram_am'] },
  { ten: 'Enceladus', gioi: 'nam', chat: ['diu_dang', 'tram_am'] },
  { ten: 'Iapetus', gioi: 'nam', chat: ['tu_tin', 'tuoi_sang'] },
  { ten: 'Schedar', gioi: 'nam', chat: ['tram_am', 'tu_tin'] },
  { ten: 'Rasalgethi', gioi: 'nam', chat: ['tram_am', 'tu_tin'] },
  { ten: 'Zubenelgenubi', gioi: 'nam', chat: ['soi_noi', 'diu_dang'] },
  { ten: 'Leda', gioi: 'nu', chat: ['tuoi_sang', 'soi_noi'] },
  { ten: 'Zephyr', gioi: 'nu', chat: ['tuoi_sang', 'soi_noi'] },
  { ten: 'Laomedeia', gioi: 'nu', chat: ['soi_noi', 'tuoi_sang'] },
  { ten: 'Kore', gioi: 'nu', chat: ['manh_me', 'tu_tin'] },
  { ten: 'Pulcherrima', gioi: 'nu', chat: ['tu_tin', 'manh_me'] },
  { ten: 'Aoede', gioi: 'nu', chat: ['diu_dang', 'tuoi_sang'] },
  { ten: 'Achernar', gioi: 'nu', chat: ['diu_dang'] },
  { ten: 'Vindemiatrix', gioi: 'nu', chat: ['diu_dang', 'tram_am'] },
  { ten: 'Sulafat', gioi: 'nu', chat: ['tram_am', 'diu_dang'] },
  { ten: 'Gacrux', gioi: 'nu', chat: ['tram_am', 'tu_tin'] },
  { ten: 'Despina', gioi: 'nu', chat: ['diu_dang', 'tu_tin'] },
]

// Giọng cố định: người kể và lời bình (không nhân vật nào được dùng trùng).
export const GIONG_KE: CauHinhGiong = { giong: 'Charon', toc_do: 0.95, cao_do: 1 }
export const GIONG_LOI_BINH: CauHinhGiong = { giong: 'Sadaltager', toc_do: 0.95, cao_do: 1 }

// Nhân vật đã có trong thư viện 2D: giọng cố định để mọi tập nghe cùng một giọng.
export const GIONG_THU_VIEN: Record<string, CauHinhGiong & { gioi: Gioi }> = {
  ho: { giong: 'Algenib', cao_do: 0.9, toc_do: 1.05, gioi: 'nam' },
  trau: { giong: 'Umbriel', cao_do: 0.86, toc_do: 1.1, gioi: 'nam' },
  cu: { giong: 'Schedar', cao_do: 0.9, toc_do: 1.05, gioi: 'nam' },
  cao: { giong: 'Fenrir', cao_do: 1.08, toc_do: 0.93, gioi: 'nam' },
  khi: { giong: 'Puck', cao_do: 1.2, toc_do: 0.83, gioi: 'nam' },
}

const CAO_THEO_TUOI: Record<Tuoi, number> = { tre_con: 1.3, thanh_nien: 1.08, trung_nien: 0.97, gia: 0.88 }
const CAO_THEO_CO: Record<string, number> = { lon: 0.95, vua: 1, nho: 1.06 }
const tron = (x: number) => Math.round(x * 100) / 100

// Phân giọng cho các vai có thoại của một tập. Mỗi vai một tên giọng riêng (không trùng nhau, không trùng người kể/lời bình);
// hai vai cùng giới thì cao độ phải cách nhau ít nhất 0,12 để tai phân biệt được.
export function phanGiong(vai: { id: string; co?: string; giong_noi?: Partial<GiongNoi> }[]): Record<string, CauHinhGiong> {
  const daDung = new Set([GIONG_KE.giong, GIONG_LOI_BINH.giong])
  const ra: Record<string, CauHinhGiong> = {}
  const daCo: { gioi: Gioi; cao: number }[] = [{ gioi: 'nam', cao: GIONG_KE.cao_do }] // người kể là giọng nam: vai nam phải nghe khác người kể
  for (const v of vai) {
    const tv = GIONG_THU_VIEN[v.id]
    if (tv && !daDung.has(tv.giong)) { daDung.add(tv.giong); daCo.push({ gioi: tv.gioi, cao: tv.cao_do }); ra[v.id] = { giong: tv.giong, cao_do: tv.cao_do, toc_do: tv.toc_do } }
  }
  let thuTu = 0
  for (const v of vai) {
    if (ra[v.id]) continue
    const g: GiongNoi = { gioi: v.giong_noi?.gioi ?? (thuTu++ % 2 ? 'nu' : 'nam'), tuoi: v.giong_noi?.tuoi ?? 'trung_nien', chat: v.giong_noi?.chat ?? 'tu_tin' }
    const ung = DANH_MUC.filter((d) => d.gioi === g.gioi && !daDung.has(d.ten))
    const chon = ung.find((d) => d.chat[0] === g.chat) ?? ung.find((d) => d.chat.includes(g.chat)) ?? ung[0] ?? DANH_MUC.find((d) => !daDung.has(d.ten))!
    daDung.add(chon.ten)
    const goc = CAO_THEO_TUOI[g.tuoi] * (CAO_THEO_CO[v.co ?? 'vua'] ?? 1)
    // lệch xen kẽ quanh mức gốc (+0,12, −0,12, +0,24, −0,24…) đến khi cách mọi vai cùng giới ≥ 0,12; giữ trong 0,82–1,38
    const thu = [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36].map((d) => Math.min(1.38, Math.max(0.82, goc + d)))
    const cao = thu.find((c) => !daCo.some((d) => d.gioi === g.gioi && Math.abs(d.cao - c) < 0.12)) ?? goc
    daCo.push({ gioi: g.gioi, cao })
    ra[v.id] = { giong: chon.ten, cao_do: tron(cao), toc_do: tron(Math.min(1.1, Math.max(0.7, 1 / cao))) }
  }
  return ra
}

export const MO_TA_GIONG_NOI = `giong_noi của từng nhân vật có thoại: gioi (nam/nu), tuoi (tre_con/thanh_nien/trung_nien/gia), chat (tram_am/tuoi_sang/manh_me/diu_dang/soi_noi/tu_tin/kho_khan) — chọn theo tính cách và vị thế của nhân vật trong truyện. Loài vật, đồ vật, bộ phận cơ thể vốn không có giới: hãy gán sao cho các nhân vật cùng nói trong tập dễ phân biệt bằng tai (nếu có từ 2 vai trở lên thì nên có cả nam và nữ, hoặc khác hẳn tuổi), trừ khi truyện đã nói rõ giới.`
