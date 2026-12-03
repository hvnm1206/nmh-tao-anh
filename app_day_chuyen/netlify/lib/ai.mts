// Lõi AI của trạm 1–2, dùng chung cho hàm chạy nền. Luật là dữ liệu gửi kèm; không có danh sách từ hay ngoại lệ viết cứng.
import { KHO_TRUYEN, tomTatKho } from '../../src/du_lieu/kho_truyen.ts'
import { DNA_IP, TRUYEN_MAU, bangLoaiChu } from '../../src/du_lieu/dna.ts'
import { MO_TA_GIONG_NOI, type GiongNoi } from '../../src/du_lieu/giong.ts'
export type Luat = { ma: string; noi_dung: string }
export type Phieu = { nhu_cau: string; nguoi_xem?: string; muc_dich?: string; nguon?: string; ghi_chu?: string }
export type Truyen = { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string; ly_do_hop_chu_de?: string }
export type Usage = { prompt_tokens: number; completion_tokens: number }

const HUONG_DAN_VIET = `Bạn là người viết của IP "NMH Ngụ ngôn Quản trị". Làm đúng Bộ DNA IP dưới đây.
${DNA_IP}

NGUỒN TRUYỆN (anh Hải 03/12): ưu tiên truyện ngụ ngôn NGUYÊN BẢN sẵn có (kho truyện gốc). Kể lại TRUNG THÀNH: giữ cốt truyện, nhân vật, tình tiết chính và cách kết của bản gốc; chỉ đổi lời văn sang tiếng Việt theo hành văn DNA. KHÔNG lái truyện, không lái lời văn về phía quản lý quản trị, không thêm tình tiết để "chứng minh" một bài học. Bản gốc là người thì giữ nguyên là người hoặc chuyển sang loài vật nếu tự nhiên — khi chuyển ghi "phỏng theo". Chỉ SÁNG TÁC khi ý đã chọn là sáng tác (kho không có truyện hợp), và sáng tác phải đúng DNA, nguyên bản, không bắt chước máy móc.
Giá trị quản trị nằm ở chỗ chọn đúng truyện có ý nghĩa vận vào được nhu cầu, và ở lời bình (viết ở bước sau) — không nằm trong lời truyện.

${TRUYEN_MAU}

ban_chu: chỉ chứa truyện (các đoạn cách nhau một dòng trống; lời thoại mở bằng "— "). Không tiêu đề, không lời bình, không giải thích.
co_che: ý nghĩa của truyện vận vào quản lý/quản trị thế nào (cho người duyệt đọc, được dùng thuật ngữ, ghi các hướng áp dụng khác nhau).
ly_do_hop_chu_de: 1–2 câu vì sao truyện này hợp nhu cầu.`

const BANG_20 = bangLoaiChu()

const HUONG_DAN_CHAM = `Bạn là giám khảo độc lập của IP "NMH Ngụ ngôn Quản trị". Bạn KHÔNG viết hay sửa truyện; bạn chỉ chấm theo Bộ DNA IP và bộ luật được cung cấp.
${DNA_IP}

${TRUYEN_MAU}

Chấm bản truyện theo TỪNG điều luật, đọc hiểu cả câu chứ không dò theo từ khóa. Với mỗi điều luật: dat (true/false); bang_chung: trích NGUYÊN VĂN câu trong truyện làm căn cứ; ly_do: 1–2 câu. Nghiêm khắc như một biên tập viên văn học.
Truyện sưu tầm: đối chiếu với bản gốc được cung cấp (nếu có) — đổi cốt truyện, cách kết, hoặc chèn ý quản trị vào truyện là trượt.
diem_hay (1–10): giá trị văn học theo phiếu kiểm định DNA (truyện vẫn hay khi bỏ hoàn toàn lời bình; đúng bản sắc ngụ ngôn; tự nhiên, không gượng ép; hành văn mộc mạc, sinh động, hàm súc; có chiều sâu vượt bề mặt; kết tạo dư âm). Truyện mẫu chuẩn ở trên ≈ 8–9. Đúng luật mà nhạt, khô, hay có câu "có vẻ triết lý" thì dưới 7. nhan_xet_hay: 2–3 câu nói thẳng chỗ hay/chỗ yếu so với truyện mẫu.
ket_luan: "dat" nếu mọi điều luật đạt VÀ diem_hay ≥ 7, ngược lại "truot"; nhan_xet: 1–3 câu.`

async function goiGpt(moHinh: string, heThong: string, nguoiDung: string, ten: string, schema: object) {
  let loi = ''
  for (let thu = 0; thu < 3; thu++) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Netlify.env.get('OPENAI_API_KEY')}` },
      body: JSON.stringify({ model: moHinh, messages: [{ role: 'system', content: heThong }, { role: 'user', content: nguoiDung }], response_format: { type: 'json_schema', json_schema: { name: ten, strict: true, schema } } }),
    })
    const d = await r.json().catch(() => ({}))
    if (r.ok) return { ket: JSON.parse(d.choices[0].message.content), usage: d.usage as Usage, mo_hinh: d.model as string }
    loi = `OpenAI ${r.status}: ${d?.error?.code ?? d?.error?.message ?? 'lỗi'}`
    if (r.status < 500 && r.status !== 429) break // lỗi không thử lại được (ví dụ hết credit)
    await new Promise((ok) => setTimeout(ok, 5000 * (thu + 1)))
  }
  throw new Error(loi)
}

export type YTruyen = { loai: 'suu_tam' | 'sang_tac'; kho_id: string; ten_tam: string; nguon: string; vai: string; co_che: string; cot_truyen: string; cu_dao: string; cau_chot: string; vi_sao_hay: string }
export async function vietTruyen(phieu: Phieu, luat: Luat[], gopY?: string, banTruoc?: string, yChon?: YTruyen, ghiChuY?: string) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [
    'PHIẾU ĐẶT PHIM:',
    `- Nhu cầu: ${phieu.nhu_cau}`,
    `- Người xem: ${phieu.nguoi_xem || 'Quản lý'}`,
    `- Dùng để: ${phieu.muc_dich || 'Đào tạo'}`,
    `- Nguồn truyện mong muốn: ${phieu.nguon || 'Máy chọn'}`,
    phieu.ghi_chu ? `- Ghi chú: ${phieu.ghi_chu}` : '',
    '', `BẢNG 20 LOÀI: ${BANG_20}`, '', 'BỘ LUẬT TRUYỆN:', ...luat.map((l) => `${l.ma}: ${l.noi_dung}`),
    yChon ? `\nÝ TRUYỆN ANH HẢI ĐÃ CHỌN (viết đúng ý này, có thể làm hay hơn nhưng không đổi hướng):\n${JSON.stringify(yChon)}${yChon.kho_id ? `\nTRUYỆN GỐC TRONG KHO: ${JSON.stringify(KHO_TRUYEN.find((k) => k.id === yChon.kho_id) ?? {})}` : ''}${ghiChuY ? `\nGHI CHÚ CỦA ANH HẢI KHI CHỌN Ý: ${ghiChuY}` : ''}` : '',
    banTruoc ? `\nBẢN TRƯỚC (bị trả lại):\n${banTruoc}` : '',
    gopY ? `\nGÓP Ý PHẢI SỬA (viết lại cho đạt, giữ những gì đã tốt):\n${gopY}` : '',
  ].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['ten', 'chu_de', 'co_che', 'nguon', 'vai', 'ban_chu', 'ly_do_hop_chu_de'],
    properties: Object.fromEntries(['ten', 'chu_de', 'co_che', 'nguon', 'vai', 'ban_chu', 'ly_do_hop_chu_de'].map((k) => [k, { type: 'string' }])) }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_VIET, dauVao, 'truyen', s)
  return { truyen: ket as Truyen, usage, mo_hinh }
}

export async function chamTruyen(truyen: Truyen, luat: Luat[], khoId?: string) {
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const soChu = truyen.ban_chu.trim().split(/\s+/).length
  const dauVao = [
    `TÊN TẬP: ${truyen.ten}`, `CHỦ ĐỀ TRỌNG TÂM: ${truyen.chu_de}`, truyen.co_che ? `CƠ CHẾ CỐT LÕI: ${truyen.co_che}` : '',
    `NGUỒN (khai báo): ${truyen.nguon}`, `VAI (khai báo): ${truyen.vai}`,
    khoId && KHO_TRUYEN.find((k) => k.id === khoId) ? `BẢN GỐC (tóm tắt trong kho): ${JSON.stringify(KHO_TRUYEN.find((k) => k.id === khoId))}` : '',
    `DỮ KIỆN ĐO BẰNG MÃ: bản chữ có ${soChu} chữ (tính theo khoảng trắng).`,
    `BẢNG LOÀI (đặc tính nhận diện): ${bangLoaiChu()}`,
    '', 'BỘ LUẬT:', ...luat.map((l) => `${l.ma}: ${l.noi_dung}`), '', 'BẢN TRUYỆN:', truyen.ban_chu,
  ].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['cham', 'diem_hay', 'nhan_xet_hay', 'ket_luan', 'nhan_xet'], properties: {
    diem_hay: { type: 'integer' }, nhan_xet_hay: { type: 'string' },
    cham: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['ma', 'dat', 'bang_chung', 'ly_do'], properties: { ma: { type: 'string' }, dat: { type: 'boolean' }, bang_chung: { type: 'string' }, ly_do: { type: 'string' } } } },
    ket_luan: { type: 'string', enum: ['dat', 'truot'] }, nhan_xet: { type: 'string' } } }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_CHAM, dauVao, 'cham_truyen', s)
  const k = ket as { cham: { ma: string; dat: boolean; bang_chung: string; ly_do: string }[]; diem_hay: number; nhan_xet_hay: string; ket_luan: 'dat' | 'truot'; nhan_xet: string }
  // Kết luận do mã quyết theo đúng quy tắc (không phó mặc mô hình): đạt mọi luật và điểm hay ≥ 7
  k.ket_luan = k.cham.every((c) => c.dat) && k.diem_hay >= 7 ? 'dat' : 'truot'
  return { ...k, so_chu: soChu, usage, mo_hinh }
}

// ---------------- Trạm 3 · Phân cảnh ----------------
// GPT chỉ quyết phần cần đọc hiểu (chia câu, ai nói, cảnh tranh hay hoạt hình, biểu cảm, mô tả ảnh, thẻ quản trị).
// Bố trí vị trí, chiều cao, máy quay do mã tính theo Visual Bible v2; lời phải trùng nguyên văn bản chữ (mã kiểm PC-01).
const HUONG_DAN_PHAN_CANH = `Bạn là người phân cảnh của dự án "NMH Ngụ ngôn Quản trị" (hoạt hình 2D phẳng kiểu truyện tranh chuyển động).
Chuyển bản chữ ĐÃ DUYỆT thành phân cảnh. Quy tắc:
1. Lời (loi): chia bản chữ thành từng câu hoặc cụm câu ngắn để đọc, theo đúng thứ tự, GIỮ NGUYÊN VĂN từng chữ, không thêm, không bớt, không sửa. Lời thoại (mở bằng dấu gạch "–" hoặc "—", ở đầu dòng hay ngay sau dấu hai chấm) bỏ dấu gạch đó và gán ai = mã nhân vật nói; lời kể gán ai = "ke". Câu chốt cuối truyện là lời kể.
2. Cảnh (canh): mỗi cảnh gồm 1–3 lời liền nhau. Cảnh có lời thoại hoặc khoảnh khắc cảm xúc của nhân vật → kieu "nv" (nhân vật đứng trên nền, mấp máy miệng, đổi nét mặt). Các cảnh còn lại → kieu "tranh" (một bức tranh kể chuyện, máy quay trượt chậm). Ưu tiên kể bằng tranh; chỉ dùng "nv" khi cần thần thái.
3. Cảnh "nv": chọn nền trong danh sách bối cảnh, danh sách nhân vật có mặt (tối đa 4) kèm biểu cảm. Cảnh "tranh": viết mo_ta_anh bằng TIẾNG ANH, tả MỘT cảnh duy nhất trọn khung hình (không chia ô, không lưới, không khung viền, không phải trang truyện tranh — đừng dùng các từ panel/comic page/diptych/split), bố cục, hành động, ánh sáng, nhân vật nào có mặt (ghi mã nhân vật vào nv_trong_tranh); không có chữ trong tranh. Nhiều cá thể cùng một loài trong tranh: tất cả giữ đúng thiết kế của ảnh tham chiếu loài đó (cùng giới, cùng dáng, cùng nét mặt), chỉ khác nhau một chi tiết nhỏ như màu áo. Đàn/bầy làm nền vẽ thẳng trong tranh, không cần mã nhân vật.
4. Nhân vật (nhan_vat): chỉ những vai có thoại hoặc cần thần thái. Mã ngắn không dấu (ví dụ "vet", "vet_dau_dan"). Mô tả hình bằng tiếng Anh theo phong cách: con vật đứng hai chân như người, trang phục công sở đơn giản, một món nhận diện; hướng mặt; cỡ (lon/vua/nho); danh sách biểu cảm cần dùng (luôn có "thuong"); giọng nói (giong_noi) theo mô tả: ` + MO_TA_GIONG_NOI + `
5. Bối cảnh (boi_canh): nền cho cảnh "nv", tả bằng tiếng Anh, không có nhân vật, chừa khoảng đất trống giữa dưới.
6. Hiệu ứng nhẹ cho mỗi cảnh, chọn từ: mua_nhe, mua, la, la_vang, bui, gio_bui, ruoi, nang, nong (0–2 cái, hợp cảnh).
7. Phần lời bình cuối phim (the) lấy từ LỜI BÌNH đã có (không viết ý mới, không gạch đầu dòng): nhom = "LỜI BÌNH"; tieu_de = câu mở đầu lời bình (giữ nguyên văn hoặc rút gọn sát nghĩa); doan = bản đọc liền mạch 60–100 chữ rút từ lời bình, GIỮ tình huống công việc cụ thể và cách làm, đọc lên trôi chảy như một người cố vấn nói chuyện; lien_he = dòng "Liên hệ quản trị: …" của lời bình; hoi = một câu hỏi mở để người xem tự liên hệ việc của mình.
8. NGÂN SÁCH ẢNH (mỗi tập tối đa 1 USD; số ảnh mới tối đa được ghi trong đầu vào). Cách máy đếm ảnh mới: nhân vật có sẵn trong thư viện không tốn ảnh; mỗi nhân vật MỚI tốn 1 ảnh gốc, +1 ảnh chớp mắt nếu đứng trong cảnh "nv", +1 ảnh cho mỗi biểu cảm khác "thuong"; nhân vật có thoại tốn thêm 1 ảnh miệng mở cho MỖI biểu cảm; mỗi bối cảnh 1 ảnh; mỗi cảnh tranh 1 ảnh. Để vừa ngân sách: giữ ít biểu cảm (thường 1–2 cho vai chính, chỉ "thuong" cho vai phụ), dùng lại bối cảnh, nhân vật chỉ thoáng qua thì vẽ thẳng trong tranh thay vì làm nhân vật riêng, gộp các lời liền mạch vào cùng một cảnh.`

export type PhanCanh = {
  loi: { ma: string; ai: string; chu: string }[]
  canh: { kieu: 'tranh' | 'nv'; loi: string[]; nen: string; mo_ta_anh: string; nv_trong_tranh: string[]; nv: { id: string; bieu: string }[]; hieu_ung: string[] }[]
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string; huong: 'trai' | 'phai'; co: 'lon' | 'vua' | 'nho'; bieu_cam: string[]; giong_noi: GiongNoi }[]
  boi_canh: { ten: string; mo_ta: string }[]
  the: { nhom: string; tieu_de: string; doan: string; lien_he: string; hoi: string }
}

export async function phanCanh(truyen: Truyen, thuVien: string, gopY?: string, loiBinh?: string, anhToiDa?: number) {
  const moHinh = Netlify.env.get('PHAN_CANH_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [`TÊN TẬP: ${truyen.ten}`, `CHỦ ĐỀ: ${truyen.chu_de}`, truyen.co_che ? `CƠ CHẾ: ${truyen.co_che}` : '', `VAI: ${truyen.vai}`,
    '', `THƯ VIỆN NHÂN VẬT 2D ĐÃ CÓ (dùng lại đúng mã nếu đúng loài và hợp vai): ${thuVien}`, anhToiDa ? `SỐ ẢNH MỚI TỐI ĐA: ${anhToiDa}` : '', '', 'BẢN CHỮ ĐÃ DUYỆT:', truyen.ban_chu, loiBinh ? `\nLỜI BÌNH (để rút thẻ cuối phim):\n${loiBinh}` : '',
    gopY ? `\nLẦN TRƯỚC SAI, PHẢI SỬA:\n${gopY}` : ''].filter((x) => x !== '').join('\n')
  const str = { type: 'string' }, arr = (i: object) => ({ type: 'array', items: i })
  const o = (p: Record<string, object>) => ({ type: 'object', additionalProperties: false, required: Object.keys(p), properties: p })
  const s = o({
    loi: arr(o({ ma: str, ai: str, chu: str })),
    canh: arr(o({ kieu: { type: 'string', enum: ['tranh', 'nv'] }, loi: arr(str), nen: str, mo_ta_anh: str, nv_trong_tranh: arr(str), nv: arr(o({ id: str, bieu: str })), hieu_ung: arr({ type: 'string', enum: ['mua_nhe', 'mua', 'la', 'la_vang', 'bui', 'gio_bui', 'ruoi', 'nang', 'nong'] }) })),
    nhan_vat: arr(o({ id: str, loai: str, mo_ta_hinh: str, huong: { type: 'string', enum: ['trai', 'phai'] }, co: { type: 'string', enum: ['lon', 'vua', 'nho'] }, bieu_cam: arr(str), giong_noi: o({ gioi: { type: 'string', enum: ['nam', 'nu'] }, tuoi: { type: 'string', enum: ['tre_con', 'thanh_nien', 'trung_nien', 'gia'] }, chat: { type: 'string', enum: ['tram_am', 'tuoi_sang', 'manh_me', 'diu_dang', 'soi_noi', 'tu_tin'] } }) })),
    boi_canh: arr(o({ ten: str, mo_ta: str })),
    the: o({ nhom: str, tieu_de: str, doan: str, lien_he: str, hoi: str }),
  })
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_PHAN_CANH, dauVao, 'phan_canh', s)
  return { pc: ket as PhanCanh, usage, mo_hinh }
}

// PC-01: lời ghép lại phải trùng nguyên văn bản chữ (bỏ khác biệt khoảng trắng và dấu gạch thoại).
// Dấu gạch mở lời thoại (– hoặc —, đầu dòng hoặc sau dấu hai chấm/chấm câu) không phải chữ của truyện: bỏ khi so nguyên văn.
const chuan = (x: string) => x.normalize('NFC').replace(/^[\s–—-]+/gm, '').replace(/([:.!?…])\s*[–—]\s*/g, '$1 ').replace(/\s+/g, ' ').trim()
export function kiemNguyenVan(banChu: string, pc: PhanCanh) {
  const a = chuan(banChu), b = chuan(pc.loi.map((l) => l.chu).join(' '))
  if (a === b) return null
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return `PC-01 trượt: lời phân cảnh lệch bản chữ từ đoạn "${a.slice(Math.max(0, i - 30), i + 40)}" (phân cảnh: "${b.slice(Math.max(0, i - 30), i + 40)}")`
}
export function kiemCauTruc(pc: PhanCanh) {
  const loi: string[] = []
  const maLoi = new Set(pc.loi.map((l) => l.ma))
  const daDung = pc.canh.flatMap((c) => c.loi)
  if (daDung.join() !== pc.loi.map((l) => l.ma).join()) loi.push('Cảnh phải dùng hết lời, đúng thứ tự, mỗi lời một lần')
  for (const c of pc.canh) for (const m of c.loi) if (!maLoi.has(m)) loi.push(`Cảnh dùng mã lời không có: ${m}`)
  const maNv = new Set(pc.nhan_vat.map((n) => n.id))
  for (const l of pc.loi) if (l.ai !== 'ke' && !maNv.has(l.ai)) loi.push(`Lời ${l.ma} của "${l.ai}" nhưng không có trong danh sách nhân vật`)
  for (const c of pc.canh) {
    if (c.kieu === 'tranh' && c.loi.some((m) => pc.loi.find((l) => l.ma === m)?.ai !== 'ke')) loi.push(`PC-02: cảnh tranh chứa lời thoại (${c.loi.join(',')}) — lời thoại phải ở cảnh nhân vật`)
    if (c.kieu === 'nv' && c.nv.length === 0) loi.push('Cảnh nhân vật không có nhân vật')
    if (c.kieu === 'nv' && c.nv.length > 4) loi.push('Cảnh nhân vật quá 4 vai')
  }
  { const n = pc.the.doan.trim().split(/\s+/).length; if (n < 45 || n > 130) loi.push(`Đoạn lời bình cuối phim ${n} chữ, cần khoảng 60–100`) }
  return loi
}

// ---------------- Đổi phân cảnh → kich_ban.json (máy dựng may_2d) + spec.json (trạm 4 vẽ ảnh) ----------------
const PHONG_CACH = 'Flat 2D cartoon animation style for an adult workplace-comedy web series: clean bold dark outlines, flat colors with one soft shade, simple shapes, very expressive face, anthropomorphic animal characters behaving like office people. Grown-up proportions, not babyish, not chibi, not 3D, no text, no letters, no logo, no watermark.'
// Nhân vật 2D đã có (tap_2d_ho/tai_san): biểu cảm → [miệng đóng, miệng mở, mắt nhắm]; chiều cao chuẩn (Visual Bible v2 mục 5)
export const THU_VIEN_2D: Record<string, { loai: string; h: number; huong: 'trai' | 'phai'; bieu: Record<string, (string | null)[]> }> = {
  ho: { loai: 'Hổ (vest đen, áo choàng đỏ, vương miện nhỏ)', h: 700, huong: 'phai', bieu: { thuong: ['ho', 'ho_mo', 'ho_nham'], gian: ['ho_gian_dong', 'ho_gian', null], vui: ['ho_vui', 'ho_mo', null] } },
  trau: { loai: 'Trâu (áo gile, cầm sổ)', h: 620, huong: 'trai', bieu: { thuong: ['trau', 'trau_mo', 'trau_nham'], lo: ['trau_lo', 'trau_lo_mo', null] } },
  khi: { loai: 'Khỉ (sơ mi, cà vạt đỏ, gùi mây; chưa có ảnh miệng mở)', h: 470, huong: 'trai', bieu: { thuong: ['khi', null, 'khi_nham'], cui: ['khi_cui', null, null] } },
  cao: { loai: 'Cáo (áo khoác ô liu, khăn xanh; chưa có ảnh miệng mở)', h: 560, huong: 'trai', bieu: { thuong: ['cao', null, 'cao_nham'], cui: ['cao_cui', null, null] } },
  cu: { loai: 'Cú (kính tròn, vest nâu)', h: 500, huong: 'trai', bieu: { thuong: ['cu', 'cu_mo', 'cu_nham'] } },
}
export const moTaThuVien = () => Object.entries(THU_VIEN_2D).map(([id, v]) => `${id} = ${v.loai}, biểu cảm có: ${Object.keys(v.bieu).join('/')}`).join('; ')

const X_THEO_SO = [[], [960], [640, 1280], [560, 1000, 1440], [460, 1000, 1290, 1560]]
const H_THEO_CO = { lon: 700, vua: 600, nho: 480 }
const MAY_MAU = [[1.0, 1.1, -0.4, 0.4, 0, 0], [1.0, 1.12, 0.3, -0.3, 0, 0], [1.12, 1.0, 0, 0, 0.3, -0.2], [1.0, 1.14, -0.3, 0.2, 0, 0], [1.0, 1.15, 0, 0, 0, 0.3]]

const slug = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'x'
function chuanMa(pc: PhanCanh): PhanCanh { // mã dùng làm tên tệp ảnh: chỉ a-z, 0-9, _
  return {
    ...pc,
    loi: pc.loi.map((l) => ({ ...l, ai: l.ai === 'ke' ? 'ke' : slug(l.ai) })),
    canh: pc.canh.map((c) => ({ ...c, nen: c.nen ? slug(c.nen) : c.nen, nv_trong_tranh: c.nv_trong_tranh.map(slug), nv: c.nv.map((n) => ({ id: slug(n.id), bieu: slug(n.bieu || 'thuong') })) })),
    nhan_vat: pc.nhan_vat.map((n) => ({ ...n, id: slug(n.id) })),
    boi_canh: pc.boi_canh.map((b) => ({ ...b, ten: slug(b.ten) })),
  }
}
export function doiSangKichBan(pc: PhanCanh, ten: string) {
  pc = chuanMa(pc)
  const noi = new Set(pc.loi.filter((l) => l.ai !== 'ke').map((l) => l.ai))
  // Chỉ giữ nhân vật thật sự xuất hiện (nói, đứng trong cảnh nhân vật, hoặc có mặt trong tranh) — không vẽ ảnh thừa.
  const coMat = new Set([...noi, ...pc.canh.flatMap((c) => [...c.nv.map((n) => n.id), ...c.nv_trong_tranh])])
  pc = { ...pc, nhan_vat: pc.nhan_vat.filter((n) => coMat.has(n.id)) }
  // Biểu cảm thật sự dùng trong cảnh (luôn giữ "thuong")
  const bieuDung: Record<string, Set<string>> = {}
  for (const c of pc.canh) for (const n of c.nv) (bieuDung[n.id] ??= new Set(['thuong'])).add(n.bieu || 'thuong')
  const nv: Record<string, Record<string, (string | null)[]>> = {}
  const anhNhanVatMoi: { ten: string; size: string; background: string; tu?: string | string[]; prompt: string }[] = []
  const chep: string[] = []
  const hNv: Record<string, number> = {}
  for (const n of pc.nhan_vat) {
    const co = THU_VIEN_2D[n.id]
    const bieuCan = Array.from(bieuDung[n.id] ?? new Set(['thuong']))
    nv[n.id] = {}
    hNv[n.id] = co ? co.h : H_THEO_CO[n.co]
    for (const b of bieuCan) {
      const sanCo = co?.bieu[b]
      if (sanCo) { nv[n.id][b] = sanCo; sanCo.filter(Boolean).forEach((x) => chep.push(x!)); continue }
      const goc = b === 'thuong' ? n.id : `${n.id}_${b}`
      const mo = noi.has(n.id) ? `${goc}_mo` : null
      const nham = b === 'thuong' && bieuDung[n.id] ? `${n.id}_nham` : null // chớp mắt chỉ cần khi nhân vật đứng trong cảnh hoạt hình
      nv[n.id][b] = [goc, mo, nham]
      const huong = n.huong === 'phai' ? 'RIGHT' : 'LEFT'
      if (b === 'thuong') anhNhanVatMoi.push({ ten: goc, size: '1024x1024', background: 'transparent', prompt: `Full body character: ${n.mo_ta_hinh}, standing upright on two legs like a person, three-quarter view facing ${huong}, MOUTH CLOSED, eyes open. Isolated, no ground, no shadow, no background.` })
      else anhNhanVatMoi.push({ ten: goc, size: '1024x1024', background: 'transparent', tu: co ? co.bieu.thuong[0]! : n.id, prompt: `The SAME character from the reference, identical position, size, framing and colors. Change ONLY the facial expression and body language to: ${b}. MOUTH CLOSED. Isolated, no background.` })
      if (mo) anhNhanVatMoi.push({ ten: mo, size: '1024x1024', background: 'transparent', tu: goc, prompt: 'The SAME character from the reference, identical pose, size, framing and colors. Change ONLY the mouth: mouth OPEN mid-sentence as if talking. Everything else exactly the same. Isolated, no background.' })
      if (nham) anhNhanVatMoi.push({ ten: nham, size: '1024x1024', background: 'transparent', tu: goc, prompt: 'The SAME character from the reference, identical pose, size, framing and colors. Change ONLY the eyes: eyes CLOSED (blinking). Mouth closed. Everything else exactly the same. Isolated, no background.' })
    }
  }
  const loi: Record<string, { ai: string; chu: string }> = {}
  const doiMa: Record<string, string> = {}
  pc.loi.forEach((l, i) => { const m = `l${String(i + 1).padStart(2, '0')}`; doiMa[l.ma] = m; loi[m] = { ai: l.ai, chu: l.chu } })
  const anhCanh: typeof anhNhanVatMoi = []
  let soTranh = 0
  const canh = pc.canh.map((c, i) => {
    const maLoi = c.loi.map((m) => doiMa[m])
    if (c.kieu === 'tranh') {
      const tenAnh = `c${String(i + 1).padStart(2, '0')}`
      const tu = c.nv_trong_tranh.filter((id) => nv[id]).slice(0, 4).map((id) => nv[id].thuong[0]!)
      anhCanh.push({ ten: tenAnh, size: '1536x1024', background: 'opaque', ...(tu.length ? { tu } : {}), prompt: `Single full-frame illustration of one continuous scene (no panels, no grid, no borders, no split screen). ${c.mo_ta_anh}${tu.length ? ' Same character design as the reference images; several animals of one species all keep that exact design, differing only in clothing color.' : ''}` })
      return { kieu: 'tranh', anh: tenAnh, loi: maLoi, may: MAY_MAU[soTranh++ % MAY_MAU.length], hieu_ung: c.hieu_ung }
    }
    const xs = X_THEO_SO[Math.min(c.nv.length, 4)]
    return { kieu: 'nv', nen: c.nen, loi: maLoi, nv: c.nv.slice(0, 4).map((n, k) => ({ id: n.id, x: xs[k], h: hNv[n.id] ?? 600, ...(n.bieu && n.bieu !== 'thuong' && nv[n.id]?.[n.bieu] ? { bieu: n.bieu } : {}) })), hieu_ung: c.hieu_ung }
  })
  const kichBan = { ten, toc_do: 1, nv, loi, canh, the: { ...pc.the, loi: [] as string[] } }
  const boiCanh = pc.boi_canh.map((b) => ({ ten: b.ten, size: '1536x1024', background: 'opaque', prompt: `Background scene only, no characters: ${b.mo_ta} Flat cartoon background art with a clear empty ground area in the lower middle for characters to stand.` }))
  const spec = { phong_cach: PHONG_CACH, chep_tu_tap_2d_ho: Array.from(new Set(chep)), anh: [...anhNhanVatMoi, ...boiCanh, ...anhCanh] }
  return { kich_ban: kichBan, spec, nhan_vat: pc.nhan_vat }
}

// ---------------- Trạm 1 · Đề xuất 3 ý truyện (cổng C0) ----------------
const HUONG_DAN_Y = `Bạn là biên tập viên của IP "NMH Ngụ ngôn Quản trị". Từ nhu cầu của người đặt phim, đề xuất ĐÚNG 3 truyện để anh Hải chọn trước khi viết.
${DNA_IP}

CÁCH CHỌN (anh Hải 03/12): ưu tiên truyện ngụ ngôn NGUYÊN BẢN có sẵn trong kho truyện gốc — truyện mà Ý NGHĨA của nó vận được vào nhu cầu quản lý/quản trị của phiếu, chứ không phải truyện bị bẻ cho hợp. Không lái cốt truyện hay lời văn về phía quản trị. Chỉ đề xuất SÁNG TÁC khi kho thật sự không có truyện hợp; truyện sáng tác phải đúng DNA (bắt đầu từ quan sát bản tính con người, cuộc sống; vấn đề quản trị chỉ là cảm hứng).
Ngụ ngôn để người đọc tự suy và áp vào việc của họ — nêu ý nghĩa mở, có thể nhiều hướng.

Mỗi đề xuất: loai ("suu_tam" kèm kho_id đúng mã trong kho, hoặc "sang_tac" với kho_id ""); ten_tam (tên truyện); nguon (chép từ kho, hoặc "Sáng tác"); vai (loài); cot_truyen (3–5 câu kể đúng bản gốc, giọng mộc mạc, không thuật ngữ); cu_dao (khoảnh khắc chuyển của truyện); cau_chot (hình ảnh/hành động/lời thoại khép truyện — KHÔNG phải câu đạo lý); co_che (ý nghĩa vận vào quản lý, quản trị: các hướng áp dụng, được dùng thuật ngữ); vi_sao_hay (1–2 câu vì sao truyện này đáng làm cho nhu cầu này).
Ba đề xuất phải khác nhau thật sự (truyện khác, góc ý nghĩa khác).`

export async function deXuatY(phieu: Phieu, luat: Luat[], gopY?: string) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [
    'PHIẾU ĐẶT PHIM:', `- Nhu cầu: ${phieu.nhu_cau}`, `- Người xem: ${phieu.nguoi_xem || 'Quản lý'}`, `- Nguồn truyện mong muốn: ${phieu.nguon || 'Máy chọn'}`,
    phieu.ghi_chu ? `- Ghi chú: ${phieu.ghi_chu}` : '',
    '', `BẢNG 20 LOÀI: ${BANG_20}`, '', 'BỘ LUẬT TRUYỆN (truyện viết ra sau này phải đạt):', ...luat.map((l) => `${l.ma}: ${l.noi_dung}`),
    '', 'KHO TRUYỆN GỐC (id | tên | nguồn | tóm tắt | cơ chế):', tomTatKho(),
    gopY ? `\nANH HẢI TRẢ LẠI 3 Ý TRƯỚC, GHI CHÚ:\n${gopY}` : '',
  ].filter((x) => x !== '').join('\n')
  const str = { type: 'string' }
  const y = { type: 'object', additionalProperties: false, required: ['loai', 'kho_id', 'ten_tam', 'nguon', 'vai', 'co_che', 'cot_truyen', 'cu_dao', 'cau_chot', 'vi_sao_hay'],
    properties: { loai: { type: 'string', enum: ['suu_tam', 'sang_tac'] }, kho_id: str, ten_tam: str, nguon: str, vai: str, co_che: str, cot_truyen: str, cu_dao: str, cau_chot: str, vi_sao_hay: str } }
  const s = { type: 'object', additionalProperties: false, required: ['y'], properties: { y: { type: 'array', items: y } } }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_Y, dauVao, 'y_truyen', s)
  const ds = ((ket as { y: YTruyen[] }).y ?? []).slice(0, 3).map((x) => {
    const goc = KHO_TRUYEN.find((k) => k.id === x.kho_id)
    // kho_id không có trong kho thì không được gọi là sưu tầm từ kho (chặn bịa nguồn)
    return x.loai === 'suu_tam' && !goc ? { ...x, loai: 'sang_tac' as const, kho_id: '', nguon: `Sáng tác (máy ghi nguồn "${x.nguon}" nhưng không có trong kho — chưa kiểm)` } : goc ? { ...x, nguon: goc.nguon } : x
  })
  return { y: ds, usage, mo_hinh }
}

// ---------------- Lời bình (sau C1) ----------------
const HUONG_DAN_LOI_BINH = `Bạn là người viết LỜI BÌNH của IP "NMH Ngụ ngôn Quản trị". Truyện đã được anh Hải duyệt; KHÔNG sửa truyện.
${DNA_IP}

${TRUYEN_MAU}

Lời bình là chỗ truyện gắn với CÔNG VIỆC. Yêu cầu (anh Hải 04/12: lời bình phải gắn với công việc cụ thể hơn, không được cụt):
- Không kể lại truyện. Mở bằng một câu nhận diện bản chất, sắc và gọn.
- Chiêm nghiệm: vì sao con người hay rơi vào điều đó (động cơ, nhận thức, lợi ích, giới hạn, nghịch lý).
- Liên hệ công việc CỤ THỂ: dựng 1–2 tình huống công việc mà người xem của phiếu nhận ra ngay — ai (vai trò), đang làm việc gì, đứng trước quyết định gì, điều gì xảy ra. Tình huống phải có chi tiết của công việc thật (cuộc họp, kế hoạch, dự án, khách hàng, ngân sách, giao việc, báo cáo…), chọn theo đúng ý nghĩa của truyện và nhu cầu của phiếu, không chung chung kiểu "trong doanh nghiệp, nhiều nhà quản lý…".
- Ứng dụng: chỉ ra cách làm cụ thể — một nguyên lý/phương pháp dùng đúng bản chất, và một việc người đọc có thể làm hoặc tự hỏi ngay trong công việc của mình.
- Mở nhiều hướng: có thể nêu thêm một hướng áp dụng khác (cấp quản lý khác, cá nhân, đội nhóm) để người đọc tự áp vào việc của họ.
- Viết thành văn xuôi liền mạch, các đoạn nối nhau, đọc xong thấy trọn ý; không gạch đầu dòng, không khẩu hiệu, không lên lớp. Khoảng 160–260 chữ.
van_ban: lời bình (các đoạn cách nhau một dòng trống). lien_he: một dòng "Liên hệ quản trị: …" nêu tên khái niệm/học thuyết.`

export async function vietLoiBinh(truyen: Truyen, nhuCau: string, gopY?: string) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [`PHIẾU ĐẶT PHIM: ${nhuCau}`, `Ý NGHĨA ĐÃ NÊU KHI CHỌN TRUYỆN: ${truyen.co_che ?? ''}`, '', `TRUYỆN ĐÃ DUYỆT — ${truyen.ten} (${truyen.nguon}):`, truyen.ban_chu,
    gopY ? `\nLẦN TRƯỚC CHƯA ĐẠT:\n${gopY}` : ''].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['van_ban', 'lien_he'], properties: { van_ban: { type: 'string' }, lien_he: { type: 'string' } } }
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_LOI_BINH, dauVao, 'loi_binh', s)
  return { lb: ket as { van_ban: string; lien_he: string }, usage }
}

const HUONG_DAN_CHAM_LB = `Bạn là giám khảo LỜI BÌNH của IP "NMH Ngụ ngôn Quản trị". Chấm nghiêm như biên tập viên, theo phiếu kiểm định DNA và yêu cầu của anh Hải:
7 Mở rộng nhận thức, không kể lại truyện; 8 Liên hệ quản trị đúng bản chất, có căn cứ (học thuyết dùng đúng, không gán ghép); 9 Người đọc liên hệ được với thực tế của họ (mở nhiều hướng); 10 CỤ THỂ: có ít nhất một tình huống công việc người xem nhận ra ngay (vai trò, việc, quyết định, hệ quả) và một cách làm áp dụng được — câu chung chung kiểu "nhiều nhà quản lý…" không tính; 11 TRỌN Ý: liền mạch, đọc xong không thấy cụt. Kèm: không giáo điều, không khẩu hiệu, không dài dòng.
${TRUYEN_MAU}
Trả dat (true chỉ khi đạt cả 5 tiêu chí), nhan_xet (2–3 câu, chỉ thẳng chỗ cần sửa và sửa thế nào).`

export async function chamLoiBinh(truyen: Truyen, lb: { van_ban: string; lien_he: string }, nhuCau?: string) {
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const s = { type: 'object', additionalProperties: false, required: ['dat', 'nhan_xet'], properties: { dat: { type: 'boolean' }, nhan_xet: { type: 'string' } } }
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_CHAM_LB, `${nhuCau ? `PHIẾU: ${nhuCau}\n\n` : ''}TRUYỆN:\n${truyen.ban_chu}\n\nLỜI BÌNH:\n${lb.van_ban}\n${lb.lien_he}`, 'cham_loi_binh', s)
  return { ...(ket as { dat: boolean; nhan_xet: string }), usage }
}
