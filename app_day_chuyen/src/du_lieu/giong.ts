// Danh mục giọng Google Chirp3-HD tiếng Việt (cách làm của Ngáo) và luật phân giọng cho từng tập.
// Đặc tính giọng theo mô tả của Google cho từng tên giọng. Cao độ chỉnh sau khi đọc (asetrate, như giọng trẻ con của Ngáo);
// tốc độ đọc bù theo cao độ để nhịp nói cuối cùng vẫn tự nhiên.

export type Gioi = 'nam' | 'nu'
export type Tuoi = 'tre_con' | 'thanh_nien' | 'trung_nien' | 'gia'
export type Chat = 'tram_am' | 'tuoi_sang' | 'manh_me' | 'diu_dang' | 'soi_noi' | 'tu_tin'
export type GiongNoi = { gioi: Gioi; tuoi: Tuoi; chat: Chat }
export type CauHinhGiong = { giong: string; toc_do: number; cao_do: number; hz?: number } // hz: cao độ mục tiêu của vai; máy dựng đo giọng thật rồi chỉnh cho trúng

// f0 = cao độ gốc đo thật (Hz, trung vị) trên câu mẫu tiếng Việt — thu_giong/f0.json, đo 04/12/2026.
export const DANH_MUC: { ten: string; f0: number; gioi: Gioi; chat: Chat[] }[] = [
  { ten: 'Alnilam', f0: 133, gioi: 'nam', chat: ['manh_me', 'tu_tin'] },
  { ten: 'Orus', f0: 139, gioi: 'nam', chat: ['manh_me', 'tu_tin'] },
  { ten: 'Puck', f0: 146, gioi: 'nam', chat: ['soi_noi', 'tuoi_sang'] },
  { ten: 'Fenrir', f0: 143, gioi: 'nam', chat: ['soi_noi', 'manh_me'] },
  { ten: 'Sadachbia', f0: 178, gioi: 'nam', chat: ['soi_noi', 'tuoi_sang'] },
  { ten: 'Achird', f0: 171, gioi: 'nam', chat: ['tuoi_sang', 'diu_dang'] },
  { ten: 'Umbriel', f0: 135, gioi: 'nam', chat: ['diu_dang', 'tram_am'] },
  { ten: 'Enceladus', f0: 129, gioi: 'nam', chat: ['diu_dang', 'tram_am'] },
  { ten: 'Iapetus', f0: 129, gioi: 'nam', chat: ['tu_tin', 'tuoi_sang'] },
  { ten: 'Schedar', f0: 133, gioi: 'nam', chat: ['tram_am', 'tu_tin'] },
  { ten: 'Rasalgethi', f0: 156, gioi: 'nam', chat: ['tram_am', 'tu_tin'] },
  { ten: 'Zubenelgenubi', f0: 139, gioi: 'nam', chat: ['soi_noi', 'diu_dang'] },
  { ten: 'Leda', f0: 233, gioi: 'nu', chat: ['tuoi_sang', 'soi_noi'] },
  { ten: 'Zephyr', f0: 261, gioi: 'nu', chat: ['tuoi_sang', 'soi_noi'] },
  { ten: 'Laomedeia', f0: 245, gioi: 'nu', chat: ['soi_noi', 'tuoi_sang'] },
  { ten: 'Kore', f0: 233, gioi: 'nu', chat: ['manh_me', 'tu_tin'] },
  { ten: 'Pulcherrima', f0: 169, gioi: 'nu', chat: ['tu_tin', 'manh_me'] },
  { ten: 'Aoede', f0: 245, gioi: 'nu', chat: ['diu_dang', 'tuoi_sang'] },
  { ten: 'Achernar', f0: 247, gioi: 'nu', chat: ['diu_dang'] },
  { ten: 'Vindemiatrix', f0: 239, gioi: 'nu', chat: ['diu_dang', 'tram_am'] },
  { ten: 'Sulafat', f0: 261, gioi: 'nu', chat: ['tram_am', 'diu_dang'] },
  { ten: 'Gacrux', f0: 198, gioi: 'nu', chat: ['tram_am', 'tu_tin'] },
  { ten: 'Despina', f0: 240, gioi: 'nu', chat: ['diu_dang', 'tu_tin'] },
]

// Giọng cố định: người kể và lời bình (không nhân vật nào được dùng trùng).
export const GIONG_KE: CauHinhGiong = { giong: 'Achird', toc_do: 1, cao_do: 1 } // nam trẻ, thân thiện (~171 Hz) — anh Hải 04/12: phim cần giọng trẻ
export const GIONG_LOI_BINH: CauHinhGiong = { giong: 'Rasalgethi', toc_do: 1, cao_do: 1 } // rõ ràng, trẻ hơn giọng cố vấn già

// Nhân vật đã có trong thư viện 2D: giọng cố định để mọi tập nghe cùng một giọng.
export const GIONG_THU_VIEN: Record<string, CauHinhGiong & { gioi: Gioi }> = {
  // Hổ ~139 Hz rắn rỏi, Cú ~119 Hz ấm, Trâu ~214 Hz, Cáo (nữ) ~245 Hz, Khỉ ~204 Hz — không dùng giọng khàn trầm
  ho: { giong: 'Orus', cao_do: 1, toc_do: 1, gioi: 'nam' },
  cu: { giong: 'Enceladus', cao_do: 0.92, toc_do: 1.08, gioi: 'nam' },
  trau: { giong: 'Sadachbia', cao_do: 1.2, toc_do: 0.85, gioi: 'nam' },
  cao: { giong: 'Laomedeia', cao_do: 1, toc_do: 1, gioi: 'nu' },
  khi: { giong: 'Puck', cao_do: 1.4, toc_do: 0.75, gioi: 'nam' },
}

// Cao độ mục tiêu (Hz) theo giới và tuổi; cỡ người lớn thì trầm hơn, nhỏ thì cao hơn.
const MUC_TIEU: Record<Gioi, Record<Tuoi, number>> = {
  // anh Hải 04/12: truyện ngụ ngôn cần giọng trẻ, không khàn trầm → mục tiêu cao hơn giọng người thật cùng tuổi
  nam: { tre_con: 250, thanh_nien: 165, trung_nien: 145, gia: 125 },
  nu: { tre_con: 300, thanh_nien: 250, trung_nien: 225, gia: 205 },
}
const THEO_CO: Record<string, number> = { lon: 0.92, vua: 1, nho: 1.08 }
const GIOI_HAN: Record<Gioi, [number, number]> = { nam: [115, 300], nu: [190, 340] }
export const CACH_TOI_THIEU = 1.16 // hai vai (kể cả người kể) lệch cao độ ít nhất 16%; cộng với khác giọng gốc thì tai phân biệt rõ
const F0_RIENG: Record<string, number> = { Achird: 171, Rasalgethi: 156 }
const F0 = (ten: string) => DANH_MUC.find((d) => d.ten === ten)?.f0 ?? F0_RIENG[ten] ?? 140
const tron = (x: number) => Math.round(x * 100) / 100
const cauHinh = (giong: string, hz: number): CauHinhGiong => {
  const cao = Math.min(1.4, Math.max(0.9, hz / F0(giong))) // không hạ sâu: hạ nhiều làm giọng khàn, già
  return { giong, cao_do: tron(cao), toc_do: tron(Math.min(1.15, Math.max(0.7, 1 / cao))), hz: Math.round(hz) }
}
export const hzCua = (c: CauHinhGiong) => F0(c.giong) * c.cao_do

// Phân giọng cho các vai có thoại của một tập: mỗi vai một tên giọng riêng (không trùng người kể/lời bình),
// cao độ cuối cùng cách người kể và mọi vai khác ít nhất 18%. Chọn giọng gốc gần cao độ mục tiêu để ít phải chỉnh (nghe tự nhiên).
export function phanGiong(vai: { id: string; co?: string; giong_noi?: Partial<GiongNoi> }[]): Record<string, CauHinhGiong> {
  const daDung = new Set([GIONG_KE.giong, GIONG_LOI_BINH.giong])
  const ra: Record<string, CauHinhGiong> = {}
  const hzDaCo = [hzCua(GIONG_KE)]
  const xa = (hz: number) => hzDaCo.every((h) => Math.max(h, hz) / Math.min(h, hz) >= CACH_TOI_THIEU)
  for (const v of vai) {
    const tv = GIONG_THU_VIEN[v.id]
    if (tv && !daDung.has(tv.giong)) { daDung.add(tv.giong); ra[v.id] = { giong: tv.giong, cao_do: tv.cao_do, toc_do: tv.toc_do, hz: Math.round(F0(tv.giong) * tv.cao_do) }; hzDaCo.push(hzCua(ra[v.id])) }
  }
  let thuTu = 0
  for (const v of vai) {
    if (ra[v.id]) continue
    const g: GiongNoi = { gioi: v.giong_noi?.gioi ?? (thuTu++ % 2 ? 'nu' : 'nam'), tuoi: v.giong_noi?.tuoi ?? 'trung_nien', chat: v.giong_noi?.chat ?? 'tu_tin' }
    const goc = MUC_TIEU[g.gioi][g.tuoi] * (THEO_CO[v.co ?? 'vua'] ?? 1)
    const [min, max] = GIOI_HAN[g.gioi]
    const len = g.tuoi === 'tre_con' || g.tuoi === 'thanh_nien' // trẻ thì ưu tiên nâng, lớn tuổi thì ưu tiên hạ
    const thu = (len ? [1, 1.2, 1 / 1.2, 1.42, 1 / 1.42, 1.7, 1 / 1.7] : [1, 1 / 1.2, 1.2, 1 / 1.42, 1.42, 1 / 1.7, 1.7]).map((k) => Math.min(max, Math.max(min, goc * k)))
    const hz = thu.find(xa) ?? thu.reduce((a, b) => (Math.min(...hzDaCo.map((h) => Math.abs(Math.log(b / h)))) > Math.min(...hzDaCo.map((h) => Math.abs(Math.log(a / h)))) ? b : a))
    const ung = DANH_MUC.filter((d) => d.gioi === g.gioi && !daDung.has(d.ten))
    const diem = (d: (typeof DANH_MUC)[number]) => Math.abs(Math.log(d.f0 / hz)) + (d.chat[0] === g.chat ? 0 : d.chat.includes(g.chat) ? 0.08 : 0.2)
      + (hz / d.f0 > 1.4 || hz / d.f0 < 0.9 ? 1 : 0) // giọng gốc phải chỉnh được tới đúng cao độ (0,9–1,4) mà không méo
    const chon = [...(ung.length ? ung : DANH_MUC.filter((d) => !daDung.has(d.ten)))].sort((a, b) => diem(a) - diem(b))[0]
    daDung.add(chon.ten)
    ra[v.id] = cauHinh(chon.ten, hz); hzDaCo.push(hzCua(ra[v.id]))
  }
  return ra
}

export const MO_TA_GIONG_NOI = `giong_noi của từng nhân vật có thoại: gioi (nam/nu), tuoi (tre_con/thanh_nien/trung_nien/gia), chat (tram_am/tuoi_sang/manh_me/diu_dang/soi_noi/tu_tin) — chọn theo tính cách và vị thế của nhân vật trong truyện. Phim dùng giọng trẻ trung; chỉ chọn gia khi truyện nói rõ nhân vật già. Loài vật, đồ vật, bộ phận cơ thể vốn không có giới: hãy gán sao cho các nhân vật cùng nói trong tập dễ phân biệt bằng tai (nếu có từ 2 vai trở lên thì nên có cả nam và nữ, hoặc khác hẳn tuổi), trừ khi truyện đã nói rõ giới.`
