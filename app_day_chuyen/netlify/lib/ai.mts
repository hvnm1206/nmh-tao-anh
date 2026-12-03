// Lõi AI của trạm 1–2, dùng chung cho hàm chạy nền. Luật là dữ liệu gửi kèm; không có danh sách từ hay ngoại lệ viết cứng.
import { KHO_TRUYEN, tomTatKho } from '../../src/du_lieu/kho_truyen.ts'
export type Luat = { ma: string; noi_dung: string }
export type Phieu = { nhu_cau: string; nguoi_xem?: string; muc_dich?: string; nguon?: string; ghi_chu?: string }
export type Truyen = { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string; ly_do_hop_chu_de?: string }
export type Usage = { prompt_tokens: number; completion_tokens: number }

const HUONG_DAN_VIET = `Bạn là người viết ngụ ngôn của dự án "NMH Ngụ ngôn Quản trị": IP dùng truyện ngụ ngôn loài vật để chuyển tải kiến thức quản trị cho người quản lý trưởng thành.
Nhiệm vụ: từ nhu cầu của người đặt phim, (1) xác định chủ đề quản trị trọng tâm và cơ chế cốt lõi của nó (nhân quả thật, có cơ sở); (2) tìm trong kho ngụ ngôn gốc thuộc phạm vi công cộng của thế giới (Aesop, La Fontaine, Krylov, Panchatantra, Jataka, ngụ ngôn Trung Hoa cổ, ngụ ngôn dân gian Việt Nam…) một truyện thể hiện ĐÚNG cơ chế đó; nếu không có truyện thật sự khớp thì sáng tác mới; (3) viết bản chữ.
Bản chữ là ngụ ngôn thuần: chuyện muôn loài, hình ảnh tự nhiên, lời kể giản dị. Không dùng ngôn ngữ chuyên môn quản lý, quản trị ở bất cứ đâu trong truyện; để chính diễn biến và cấu trúc truyện nói lên ý quản trị. Truyện sưu tầm phải kể lại bằng lời mới, ghi nguồn cụ thể (tác giả/tuyển tập, số hiệu như Perry Index nếu có); đổi nhân vật người thành loài vật thì ghi "phỏng theo".
Vai chọn từ bảng 20 loài; đặc trưng và điểm mù của loài phải phục vụ cơ chế của truyện.
Trước hết truyện phải là MỘT câu chuyện liền mạch, đọc thấy hay: có hình ảnh trung tâm đáng nhớ, có nút thắt hoặc cú đảo ngược, nhân vật hành động theo đúng bản tính loài, kết sắc (câu chốt cuối được phép và nên có nếu làm truyện sắc hơn). Đừng tả chi tiết cơ học rối rắm; người đọc phải hình dung ngay. Tuân thủ toàn bộ bộ luật được cung cấp. Đây là luật bắt buộc; một giám khảo độc lập sẽ chấm từng điều.
ban_chu: chỉ chứa truyện (các đoạn cách nhau một dòng trống; lời thoại mở bằng "– "), câu chốt nếu có đặt ở đoạn cuối. Không kèm tiêu đề, không kèm giải thích.
ly_do_hop_chu_de: 1–2 câu giải thích (được dùng thuật ngữ) vì sao truyện thể hiện đúng cơ chế — phần này cho người duyệt đọc, không thuộc truyện.`

const BANG_20 = 'Hổ (quyền lực, quyết đoán; điểm mù độc đoán) · Sư tử (vị thế; xa rời hiện trường) · Báo (tốc độ; nóng vội) · Voi (kinh nghiệm; bảo thủ) · Kiến (kỷ luật, thực thi; máy móc, tối ưu cục bộ) · Ong (tổ chức, đồng đội; cứng nhắc) · Trâu (bền bỉ; chịu đựng quá mức, ít phản biện) · Bò (thật thà; dễ bị dẫn dắt) · Cáo (khôn khéo; cơ hội, thiếu minh bạch) · Cú (quan sát, phân tích; phân tích quá mức) · Khỉ (lanh lợi, sáng tạo; thiếu tập trung) · Sói (phối hợp, bám mục tiêu; cạnh tranh cực đoan) · Rùa (thận trọng, kiên trì; chậm, quá an toàn) · Thỏ (nhanh nhẹn; hấp tấp) · Hải ly (xây dựng, kỹ thuật; quá tập trung chuyên môn) · Đại bàng (tầm nhìn; thiếu sát sao chi tiết) · Công (gây chú ý; phô trương) · Vẹt (truyền đạt; lặp lại máy móc) · Nhện (chính xác, cấu trúc; quá phụ thuộc cấu trúc) · Tắc kè (thích nghi; thiếu nhất quán)'

const HUONG_DAN_CHAM = `Bạn là giám khảo độc lập của dự án "NMH Ngụ ngôn Quản trị". Bạn KHÔNG viết hay sửa truyện; bạn chỉ chấm.
Chấm bản truyện theo TỪNG điều luật được cung cấp, đọc hiểu cả câu chứ không dò theo từ khóa.
Với mỗi điều luật trả về:
- dat: true nếu truyện đạt, false nếu vi phạm.
- bang_chung: trích NGUYÊN VĂN câu (hoặc đoạn ngắn) trong truyện làm căn cứ. Nếu đạt mà không có câu cụ thể để trích thì ghi câu tiêu biểu nhất chứng minh là đạt.
- ly_do: 1–2 câu tiếng Việt giải thích vì sao đạt/trượt.
Nghiêm khắc như một biên tập viên ngụ ngôn: một điều luật bị vi phạm dù chỉ ở một câu thì là trượt.
Ngoài luật, chấm diem_hay (1–10) như một biên tập viên ngụ ngôn khó tính đọc bản chữ thuần: câu chuyện có liền mạch không, có hay không, có hình ảnh trung tâm đáng nhớ, nút thắt/cú đảo, kết sắc không, người đọc có hình dung ngay không, có muốn kể lại không. 7 = đủ hay để đưa người duyệt; truyện đúng luật mà nhạt thì dưới 7. Ghi nhan_xet_hay: 2–3 câu nói thẳng chỗ hay/chỗ nhạt và cách làm hay hơn.
Cuối cùng cho ket_luan: "dat" nếu mọi điều luật đạt VÀ diem_hay ≥ 7, ngược lại "truot", và nhan_xet: 1–3 câu tổng quát.`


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

export async function chamTruyen(truyen: Truyen, luat: Luat[]) {
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const soChu = truyen.ban_chu.trim().split(/\s+/).length
  const dauVao = [
    `TÊN TẬP: ${truyen.ten}`, `CHỦ ĐỀ TRỌNG TÂM: ${truyen.chu_de}`, truyen.co_che ? `CƠ CHẾ CỐT LÕI: ${truyen.co_che}` : '',
    `NGUỒN (khai báo): ${truyen.nguon}`, `VAI (khai báo): ${truyen.vai}`,
    `DỮ KIỆN ĐO BẰNG MÃ: bản chữ có ${soChu} chữ (tính theo khoảng trắng).`,
    'BẢNG 20 LOÀI HỢP LỆ: Hổ, Sư tử, Báo, Voi, Kiến, Ong, Trâu, Bò, Cáo, Cú, Khỉ, Sói, Rùa, Thỏ, Hải ly, Đại bàng, Công, Vẹt, Nhện, Tắc kè.',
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
1. Lời (loi): chia bản chữ thành từng câu hoặc cụm câu ngắn để đọc, theo đúng thứ tự, GIỮ NGUYÊN VĂN từng chữ, không thêm, không bớt, không sửa. Lời thoại (dòng mở bằng "– ") bỏ dấu "– " và gán ai = mã nhân vật nói; lời kể gán ai = "ke". Câu chốt cuối truyện là lời kể.
2. Cảnh (canh): mỗi cảnh gồm 1–3 lời liền nhau. Cảnh có lời thoại hoặc khoảnh khắc cảm xúc của nhân vật → kieu "nv" (nhân vật đứng trên nền, mấp máy miệng, đổi nét mặt). Các cảnh còn lại → kieu "tranh" (một bức tranh kể chuyện, máy quay trượt chậm). Ưu tiên kể bằng tranh; chỉ dùng "nv" khi cần thần thái.
3. Cảnh "nv": chọn nền trong danh sách bối cảnh, danh sách nhân vật có mặt (tối đa 4) kèm biểu cảm. Cảnh "tranh": viết mo_ta_anh bằng TIẾNG ANH, tả MỘT cảnh duy nhất trọn khung hình (không chia ô, không lưới, không khung viền, không phải trang truyện tranh — đừng dùng các từ panel/comic page/diptych/split), bố cục, hành động, ánh sáng, nhân vật nào có mặt (ghi mã nhân vật vào nv_trong_tranh); không có chữ trong tranh. Nhiều cá thể cùng một loài trong tranh: tất cả giữ đúng thiết kế của ảnh tham chiếu loài đó (cùng giới, cùng dáng, cùng nét mặt), chỉ khác nhau một chi tiết nhỏ như màu áo. Đàn/bầy làm nền vẽ thẳng trong tranh, không cần mã nhân vật.
4. Nhân vật (nhan_vat): chỉ những vai có thoại hoặc cần thần thái. Mã ngắn không dấu (ví dụ "vet", "vet_dau_dan"). Mô tả hình bằng tiếng Anh theo phong cách: con vật đứng hai chân như người, trang phục công sở đơn giản, một món nhận diện; hướng mặt; cỡ (lon/vua/nho); danh sách biểu cảm cần dùng (luôn có "thuong").
5. Bối cảnh (boi_canh): nền cho cảnh "nv", tả bằng tiếng Anh, không có nhân vật, chừa khoảng đất trống giữa dưới.
6. Hiệu ứng nhẹ cho mỗi cảnh, chọn từ: mua_nhe, mua, la, la_vang, bui, gio_bui, ruoi, nang, nong (0–2 cái, hợp cảnh).
7. Thẻ quản trị (the): lớp sau phim, ĐƯỢC dùng thuật ngữ quản trị: nhom (ví dụ "THẺ QUẢN TRỊ · …"), tieu_de (một câu nêu nguyên lý), y (đúng 3 ý ngắn), hoi (một câu hỏi thảo luận cho người quản lý).`

export type PhanCanh = {
  loi: { ma: string; ai: string; chu: string }[]
  canh: { kieu: 'tranh' | 'nv'; loi: string[]; nen: string; mo_ta_anh: string; nv_trong_tranh: string[]; nv: { id: string; bieu: string }[]; hieu_ung: string[] }[]
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string; huong: 'trai' | 'phai'; co: 'lon' | 'vua' | 'nho'; bieu_cam: string[] }[]
  boi_canh: { ten: string; mo_ta: string }[]
  the: { nhom: string; tieu_de: string; y: string[]; hoi: string }
}

export async function phanCanh(truyen: Truyen, thuVien: string, gopY?: string) {
  const moHinh = Netlify.env.get('PHAN_CANH_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [`TÊN TẬP: ${truyen.ten}`, `CHỦ ĐỀ: ${truyen.chu_de}`, truyen.co_che ? `CƠ CHẾ: ${truyen.co_che}` : '', `VAI: ${truyen.vai}`,
    '', `THƯ VIỆN NHÂN VẬT 2D ĐÃ CÓ (dùng lại đúng mã nếu đúng loài và hợp vai): ${thuVien}`, '', 'BẢN CHỮ ĐÃ DUYỆT:', truyen.ban_chu,
    gopY ? `\nLẦN TRƯỚC SAI, PHẢI SỬA:\n${gopY}` : ''].filter((x) => x !== '').join('\n')
  const str = { type: 'string' }, arr = (i: object) => ({ type: 'array', items: i })
  const o = (p: Record<string, object>) => ({ type: 'object', additionalProperties: false, required: Object.keys(p), properties: p })
  const s = o({
    loi: arr(o({ ma: str, ai: str, chu: str })),
    canh: arr(o({ kieu: { type: 'string', enum: ['tranh', 'nv'] }, loi: arr(str), nen: str, mo_ta_anh: str, nv_trong_tranh: arr(str), nv: arr(o({ id: str, bieu: str })), hieu_ung: arr({ type: 'string', enum: ['mua_nhe', 'mua', 'la', 'la_vang', 'bui', 'gio_bui', 'ruoi', 'nang', 'nong'] }) })),
    nhan_vat: arr(o({ id: str, loai: str, mo_ta_hinh: str, huong: { type: 'string', enum: ['trai', 'phai'] }, co: { type: 'string', enum: ['lon', 'vua', 'nho'] }, bieu_cam: arr(str) })),
    boi_canh: arr(o({ ten: str, mo_ta: str })),
    the: o({ nhom: str, tieu_de: str, y: arr(str), hoi: str }),
  })
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_PHAN_CANH, dauVao, 'phan_canh', s)
  return { pc: ket as PhanCanh, usage, mo_hinh }
}

// PC-01: lời ghép lại phải trùng nguyên văn bản chữ (bỏ khác biệt khoảng trắng và dấu gạch thoại).
const chuan = (x: string) => x.normalize('NFC').replace(/^[\s–-]+/gm, '').replace(/\s+/g, ' ').trim()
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
  if (pc.the.y.length !== 3) loi.push('Thẻ quản trị phải có đúng 3 ý')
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
  const kichBan = { ten, toc_do: 1.3, nv, loi, canh, the: { ...pc.the, loi: [] as string[] } }
  const boiCanh = pc.boi_canh.map((b) => ({ ten: b.ten, size: '1536x1024', background: 'opaque', prompt: `Background scene only, no characters: ${b.mo_ta} Flat cartoon background art with a clear empty ground area in the lower middle for characters to stand.` }))
  const spec = { phong_cach: PHONG_CACH, chep_tu_tap_2d_ho: Array.from(new Set(chep)), anh: [...anhNhanVatMoi, ...boiCanh, ...anhCanh] }
  return { kich_ban: kichBan, spec, nhan_vat: pc.nhan_vat }
}

// ---------------- Trạm 1 · Đề xuất 3 ý truyện (cổng C0) ----------------
const HUONG_DAN_Y = `Bạn là biên tập viên ngụ ngôn của dự án "NMH Ngụ ngôn Quản trị". Từ nhu cầu của người đặt phim, đề xuất ĐÚNG 3 ý truyện khác nhau để anh Hải chọn trước khi viết.
Mỗi ý phải là hạt giống của MỘT câu chuyện ngụ ngôn liền mạch, đọc thấy hay: có hình ảnh trung tâm đáng nhớ, nút thắt hoặc cú đảo ngược, nhân vật hành động theo bản tính loài, kết sắc. Ý quản trị nằm trong cấu trúc truyện, không nói ra bằng thuật ngữ.
Nguồn: nếu kho truyện gốc có truyện thể hiện ĐÚNG cơ chế thì dùng (loai "suu_tam", ghi kho_id đúng mã trong kho, nguon chép từ kho); không có thì sáng tác (loai "sang_tac", kho_id ""). Nên có ít nhất 1 ý sưu tầm nếu kho có truyện hợp; không gượng ép. Nếu phiếu yêu cầu rõ nguồn (sưu tầm/sáng tác) thì theo phiếu.
Mỗi ý: ten_tam; vai (loài trong bảng 20 loài, 1–3 vai); co_che (cơ chế quản trị cụ thể, được dùng thuật ngữ — phần này cho người duyệt); cot_truyen (3–5 câu kể liền mạch đúng giọng ngụ ngôn, không thuật ngữ); cu_dao (khoảnh khắc bất ngờ/đảo ngược); cau_chot (câu chốt dự kiến, lời ngụ ngôn); vi_sao_hay (1–2 câu: vì sao ý này đáng làm, khác hai ý kia ở đâu).
Ba ý phải khác nhau thật sự về cơ chế hoặc hình ảnh, không phải ba biến thể của một ý.`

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
