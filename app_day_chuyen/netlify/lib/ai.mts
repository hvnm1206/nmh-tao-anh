// Lõi AI của trạm 1–2, dùng chung cho hàm chạy nền. Luật là dữ liệu gửi kèm; không có danh sách từ hay ngoại lệ viết cứng.
import { KHO_TRUYEN, tomTatKho } from '../../src/du_lieu/kho_truyen.ts'
import NGUYEN_VAN from './nguyen_van.json' with { type: 'json' }
type NV = { ten_goc: string; van?: string; wikisource?: string }
export const NV_MAP = NGUYEN_VAN as Record<string, NV>
// Nguồn Wikisource (Bách dụ kinh…): lấy nguyên văn lúc chạy, bỏ khung tiêu đề wiki
export async function napNguyenVan(id?: string) {
  const v = id ? NV_MAP[id] : undefined
  if (!v || v.van || !v.wikisource) return
  try {
    const r = await fetch(`https://zh.wikisource.org/w/index.php?title=${encodeURIComponent(v.wikisource)}&action=raw`, { headers: { 'User-Agent': 'NMH-day-chuyen/1.0' } })
    if (r.ok) v.van = (await r.text()).replace(/\{\{header[\s\S]*?\}\}/, '').replace(/\n{2,}/g, '\n').trim()
  } catch { /* không lấy được thì dùng tóm tắt trong kho */ }
}
const nguyenVan = (id?: string) => { const v = id ? NV_MAP[id] : undefined; return v?.van ? `\nNGUYÊN VĂN BẢN GỐC ("${v.ten_goc}"), kể lại bám sát bản này${v.wikisource ? ' (chữ Hán; phần cuối "世間之人亦復如是…/凡夫…" là lời giảng đạo của kinh, KHÔNG kể lại)' : ''}:\n${v.van}` : '' }
import { DNA_IP, GIONG_NGU_NGON, TRUYEN_MAU, bangLoaiChu } from '../../src/du_lieu/dna.ts'
import { moTaKhaiNiem, timKhaiNiem } from '../../src/du_lieu/khai_niem.ts'
import { MO_TA_GIONG_NOI, type GiongNoi } from '../../src/du_lieu/giong.ts'
export type Luat = { ma: string; noi_dung: string }
export type Phieu = { nhu_cau: string; nguoi_xem?: string; muc_dich?: string; nguon?: string; ghi_chu?: string; khai_niem?: string }
export type Truyen = { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string; ly_do_hop_chu_de?: string; khai_niem?: string }
export type Usage = { prompt_tokens: number; completion_tokens: number }

const HUONG_DAN_VIET = `Bạn là người viết của IP "NMH Ngụ ngôn Quản trị". Làm đúng Bộ DNA IP dưới đây.
${DNA_IP}

NGUỒN TRUYỆN (anh Hải 03/12): ưu tiên truyện ngụ ngôn NGUYÊN BẢN sẵn có (kho truyện gốc). Kể lại TRUNG THÀNH: giữ cốt truyện, nhân vật, tình tiết chính và cách kết của bản gốc; chỉ đổi lời văn sang tiếng Việt theo hành văn DNA. KHÔNG lái truyện, không lái lời văn về phía quản lý quản trị, không thêm tình tiết để "chứng minh" một bài học. Bản gốc là người thì giữ nguyên là người hoặc chuyển sang loài vật nếu tự nhiên — khi chuyển ghi "phỏng theo". Chỉ SÁNG TÁC khi ý đã chọn là sáng tác (kho không có truyện hợp), và sáng tác phải đúng DNA, nguyên bản, không bắt chước máy móc.
Giá trị quản trị nằm ở chỗ chọn đúng truyện có ý nghĩa vận vào được nhu cầu, và ở lời bình (viết ở bước sau) — không nằm trong lời truyện.

${GIONG_NGU_NGON}

${TRUYEN_MAU}

ban_chu: chỉ chứa truyện (các đoạn cách nhau một dòng trống; lời thoại mở bằng "— "). Không tiêu đề, không lời bình, không giải thích.
co_che: ý nghĩa của truyện vận vào quản lý/quản trị thế nào (cho người duyệt đọc, được dùng thuật ngữ, ghi các hướng áp dụng khác nhau).
ly_do_hop_chu_de: 1–2 câu vì sao truyện này hợp nhu cầu.`

const BANG_20 = bangLoaiChu()

const HUONG_DAN_CHAM = `Bạn là giám khảo độc lập của IP "NMH Ngụ ngôn Quản trị". Bạn KHÔNG viết hay sửa truyện; bạn chỉ chấm theo Bộ DNA IP và bộ luật được cung cấp.
${DNA_IP}

${GIONG_NGU_NGON}

${TRUYEN_MAU}

Chấm bản truyện theo TỪNG điều luật, đọc hiểu cả câu chứ không dò theo từ khóa. Với mỗi điều luật: dat (true/false); bang_chung: trích NGUYÊN VĂN câu trong truyện làm căn cứ; ly_do: 1–2 câu. Nghiêm khắc như một biên tập viên văn học.
Truyện sưu tầm: đối chiếu với bản gốc được cung cấp (nếu có) — đổi cốt truyện, cách kết, hoặc chèn ý quản trị vào truyện là trượt.
diem_hay (1–10): giá trị văn học theo phiếu kiểm định DNA và GIỌNG NGỤ NGÔN (truyện vẫn hay khi bỏ hoàn toàn lời bình; kể chứ không tả; nhân vật có tính cách và lời đối đáp; nghe một lần hiểu ngay chuyện gì xảy ra và vì sao; kết rõ, trọn vẹn; lời văn mộc mạc, có nhịp kể dân gian). Truyện mẫu chuẩn và các truyện mẫu về giọng kể ≈ 8–9. Tả cảnh tỉ mỉ kiểu văn hiện đại, nhân vật vô danh không lời thoại, hay kết lửng lơ bắt người đọc đoán thì dưới 7; có câu đạo lý hoặc "có vẻ triết lý" cũng dưới 7. nhan_xet_hay: 2–3 câu nói thẳng chỗ hay/chỗ yếu so với truyện mẫu.
ket_luan: "dat" nếu mọi điều luật đạt VÀ diem_hay ≥ 7, ngược lại "truot"; nhan_xet: 1–3 câu.`

// Gọi GPT ở chế độ trả từng phần (stream): phản hồi đầu về ngay nên không bị Node cắt sau 300 giây chờ (lỗi "fetch failed"
// ở các bước nghĩ lâu như phân cảnh); lỗi mạng và lỗi 5xx/429 thì thử lại tối đa 3 lần.
async function goiGpt(moHinh: string, heThong: string, nguoiDung: string, ten: string, schema: object) {
  let loi = ''
  for (let thu = 0; thu < 3; thu++) {
    try {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Netlify.env.get('OPENAI_API_KEY')}` },
        body: JSON.stringify({ model: moHinh, stream: true, stream_options: { include_usage: true }, messages: [{ role: 'system', content: heThong }, { role: 'user', content: nguoiDung }], response_format: { type: 'json_schema', json_schema: { name: ten, strict: true, schema } } }),
      })
      if (!r.ok) {
        const d = await r.json().catch(() => ({}))
        loi = `OpenAI ${r.status}: ${d?.error?.code ?? d?.error?.message ?? 'lỗi'}`
        if (r.status < 500 && r.status !== 429) break // lỗi không thử lại được (ví dụ hết credit)
      } else {
        let noiDung = '', usage: Usage | undefined, model = moHinh, du = ''
        const dec = new TextDecoder(), doc = r.body!.getReader()
        for (;;) {
          const { value, done } = await doc.read(); if (done) break
          du += dec.decode(value, { stream: true })
          const dong = du.split('\n'); du = dong.pop() ?? ''
          for (const x of dong) {
            if (!x.startsWith('data: ') || x === 'data: [DONE]') continue
            const c = JSON.parse(x.slice(6))
            if (c.model) model = c.model
            if (c.usage) usage = c.usage
            noiDung += c.choices?.[0]?.delta?.content ?? ''
          }
        }
        return { ket: JSON.parse(noiDung), usage: usage ?? { prompt_tokens: 0, completion_tokens: 0 }, mo_hinh: model }
      }
    } catch (e) {
      loi = `Gọi OpenAI lỗi mạng: ${(e as Error).message}${(e as { cause?: Error }).cause ? ` (${(e as { cause?: Error }).cause!.message})` : ''}`
    }
    await new Promise((ok) => setTimeout(ok, 5000 * (thu + 1)))
  }
  throw new Error(loi)
}

export type YTruyen = { loai: 'suu_tam' | 'sang_tac'; kho_id: string; ten_tam: string; nguon: string; vai: string; co_che: string; cot_truyen: string; cu_dao: string; cau_chot: string; vi_sao_hay: string }
// Khái niệm quản trị chọn ở phiếu (anh Hải 04/12): điểm xuất phát của cả tập.
const dongKhaiNiem = (id?: string) => { const k = timKhaiNiem(id); return k ? `KHÁI NIỆM QUẢN TRỊ TẬP NÀY MUỐN NÓI (đã chọn ở phiếu): ${moTaKhaiNiem(k)}` : '' }

export async function vietTruyen(phieu: Phieu, luat: Luat[], gopY?: string, banTruoc?: string, yChon?: YTruyen, ghiChuY?: string) {
  await napNguyenVan(yChon?.kho_id)
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [
    'PHIẾU ĐẶT PHIM:',
    `- Nhu cầu: ${phieu.nhu_cau}`,
    `- Người xem: ${phieu.nguoi_xem || 'Quản lý'}`,
    `- Dùng để: ${phieu.muc_dich || 'Đào tạo'}`,
    `- Nguồn truyện mong muốn: ${phieu.nguon || 'Máy chọn'}`,
    phieu.ghi_chu ? `- Ghi chú: ${phieu.ghi_chu}` : '',
    dongKhaiNiem(phieu.khai_niem) ? `${dongKhaiNiem(phieu.khai_niem)}\n(Truyện phải chứa được khái niệm này qua diễn biến tự nhiên để lời bình gọi tên được; KHÔNG đưa thuật ngữ hay tên khái niệm vào truyện.)` : '',
    '', `BẢNG 20 LOÀI: ${BANG_20}`, '', 'BỘ LUẬT TRUYỆN:', ...luat.map((l) => `${l.ma}: ${l.noi_dung}`),
    yChon ? `\nÝ TRUYỆN ANH HẢI ĐÃ CHỌN (viết đúng ý này, có thể làm hay hơn nhưng không đổi hướng):\n${JSON.stringify(yChon)}${yChon.kho_id ? `\nTRUYỆN GỐC TRONG KHO: ${JSON.stringify(KHO_TRUYEN.find((k) => k.id === yChon.kho_id) ?? {})}${nguyenVan(yChon.kho_id)}\nĐÂY LÀ TRUYỆN SƯU TẦM: kể lại trung thành với bản gốc (giữ nhân vật, tình tiết chính, lời đối đáp then chốt và kết cục của bản gốc), bằng lời Việt mộc mạc, giọng kể dân gian. Không thêm tình tiết, không đổi kết, không cài ý quản trị vào truyện.` : ''}${ghiChuY ? `\nGHI CHÚ CỦA ANH HẢI KHI CHỌN Ý: ${ghiChuY}` : ''}` : '',
    banTruoc ? `\nBẢN TRƯỚC (bị trả lại):\n${banTruoc}` : '',
    gopY ? `\nGÓP Ý PHẢI SỬA (viết lại cho đạt, giữ những gì đã tốt):\n${gopY}` : '',
  ].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['ten', 'chu_de', 'co_che', 'nguon', 'vai', 'ban_chu', 'ly_do_hop_chu_de'],
    properties: Object.fromEntries(['ten', 'chu_de', 'co_che', 'nguon', 'vai', 'ban_chu', 'ly_do_hop_chu_de'].map((k) => [k, { type: 'string' }])) }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_VIET, dauVao, 'truyen', s)
  return { truyen: ket as Truyen, usage, mo_hinh }
}

export async function chamTruyen(truyen: Truyen, luat: Luat[], khoId?: string, yLoai?: 'suu_tam' | 'sang_tac') {
  await napNguyenVan(khoId)
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const soChu = truyen.ban_chu.trim().split(/\s+/).length
  const dauVao = [
    `TÊN TẬP: ${truyen.ten}`, `CHỦ ĐỀ TRỌNG TÂM: ${truyen.chu_de}`, truyen.co_che ? `CƠ CHẾ CỐT LÕI: ${truyen.co_che}` : '',
    dongKhaiNiem(truyen.khai_niem) || 'KHÁI NIỆM QUẢN TRỊ: phiếu không chọn (luật về khái niệm coi như đạt).',
    `NGUỒN (khai báo): ${truyen.nguon}`, `VAI (khai báo): ${truyen.vai}`,
    khoId && KHO_TRUYEN.find((k) => k.id === khoId) ? `BẢN GỐC (tóm tắt trong kho): ${JSON.stringify(KHO_TRUYEN.find((k) => k.id === khoId))}${nguyenVan(khoId)}` : '',
    `DỮ KIỆN ĐO BẰNG MÃ: bản chữ có ${soChu} chữ (tính theo khoảng trắng).`,
    yLoai === 'sang_tac' ? 'DỮ KIỆN CỦA DÂY CHUYỀN: ở trạm 1 máy đã đối chiếu toàn bộ kho truyện gốc với khái niệm và nhu cầu của phiếu rồi đề xuất SÁNG TÁC; anh Hải đã duyệt chọn ý sáng tác ở cổng C0. Vế "chỉ sáng tác khi kho không có truyện hợp" của TR-01 coi như đã kiểm; với TR-01 chỉ chấm vế sáng tác có đúng DNA, nguyên bản, không bắt chước máy móc (kể cả không lặp lại nhân vật, bối cảnh, tình tiết của truyện mẫu).' : '',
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
  // Truyện sưu tầm (anh Hải 04/12): trạm 2 chỉ lo KỂ LẠI cho trung thành và hay. Truyện có khớp khái niệm hay không là việc
  // anh Hải đã quyết khi chọn truyện ở C0; nối truyện với khái niệm là việc của lời bình (trạm 3) — "ẩn ý do người đọc áp vào".
  // Nên với truyện sưu tầm, TR-02 / TR-10 (khớp khái niệm) và TR-11 (đối đáp, giữ như bản gốc) chỉ ghi lưu ý, không đánh trượt, không bắt viết lại.
  const suuTam = yLoai === 'suu_tam'
  const chiLuuY = (c: { ma: string }) => suuTam && ['TR-02', 'TR-10', 'TR-11'].includes(c.ma)
  k.ket_luan = k.cham.every((c) => c.dat || chiLuuY(c)) && k.diem_hay >= 7 ? 'dat' : 'truot'
  const luuY = k.cham.filter((c) => !c.dat && chiLuuY(c))
  if (luuY.length) k.nhan_xet = `${k.nhan_xet} Lưu ý cho anh khi duyệt C1 (truyện sưu tầm giữ nguyên bản gốc, không tính trượt): ${luuY.map((c) => `${c.ma} — ${c.ly_do}`).join('; ')}`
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
7. Phần lời bình cuối phim (the): máy tự chép nguyên văn từ LỜI BÌNH đã duyệt; trường the chỉ cần điền tạm (nhom = "LỜI BÌNH", các trường khác để chuỗi ngắn).
8. NGÂN SÁCH ẢNH (mỗi tập tối đa 1 USD; số ảnh mới tối đa được ghi trong đầu vào). Cách máy đếm ảnh mới: nhân vật có sẵn trong thư viện không tốn ảnh; mỗi nhân vật MỚI tốn 1 ảnh gốc, +1 ảnh chớp mắt nếu đứng trong cảnh "nv", +1 ảnh cho mỗi biểu cảm khác "thuong"; nhân vật có thoại tốn thêm 1 ảnh miệng mở cho MỖI biểu cảm; mỗi bối cảnh 1 ảnh; mỗi cảnh tranh 1 ảnh. Để vừa ngân sách: giữ ít biểu cảm (thường 1–2 cho vai chính, chỉ "thuong" cho vai phụ), dùng lại bối cảnh, nhân vật chỉ thoáng qua thì vẽ thẳng trong tranh thay vì làm nhân vật riêng, gộp các lời liền mạch vào cùng một cảnh.`

export type PhanCanh = {
  loi: { ma: string; ai: string; chu: string }[]
  canh: { kieu: 'tranh' | 'nv'; loi: string[]; nen: string; mo_ta_anh: string; nv_trong_tranh: string[]; nv: { id: string; bieu: string }[]; hieu_ung: string[] }[]
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string; huong: 'trai' | 'phai'; co: 'lon' | 'vua' | 'nho'; bieu_cam: string[]; giong_noi: GiongNoi }[]
  boi_canh: { ten: string; mo_ta: string }[]
  the: { nhom: string; tieu_de: string; doan: string; lien_he: string; hoi: string; khai_niem?: string }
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
  { const n = `${pc.the.tieu_de} ${pc.the.doan}`.trim().split(/\s+/).length; if (n < 60 || n > 125) loi.push(`Lời bình cuối phim ${n} chữ, cần khoảng 70–110`) }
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

ĐIỂM XUẤT PHÁT (anh Hải 04/12): nếu phiếu đã chọn khái niệm quản trị, khái niệm đó quyết định truyện; nhu cầu của phiếu cho biết bối cảnh người xem.
CÁCH CHỌN (anh Hải 03/12): ưu tiên truyện ngụ ngôn NGUYÊN BẢN có sẵn trong kho truyện gốc — truyện mà Ý NGHĨA của nó vận được vào nhu cầu quản lý/quản trị của phiếu, chứ không phải truyện bị bẻ cho hợp. Không lái cốt truyện hay lời văn về phía quản trị. Chỉ đề xuất SÁNG TÁC khi kho thật sự không có truyện hợp; truyện sáng tác phải đúng DNA (bắt đầu từ quan sát bản tính con người, cuộc sống; vấn đề quản trị chỉ là cảm hứng).
Ngụ ngôn để người đọc tự suy và áp vào việc của họ — nêu ý nghĩa mở, có thể nhiều hướng.

Mỗi đề xuất: loai ("suu_tam" kèm kho_id đúng mã trong kho, hoặc "sang_tac" với kho_id ""); ten_tam (tên truyện); nguon (chép từ kho, hoặc "Sáng tác"); vai (loài); cot_truyen (3–5 câu kể đúng bản gốc, giọng mộc mạc, không thuật ngữ); cu_dao (khoảnh khắc chuyển của truyện); cau_chot (hình ảnh/hành động/lời thoại khép truyện — KHÔNG phải câu đạo lý); co_che (ý nghĩa vận vào quản lý, quản trị: các hướng áp dụng, được dùng thuật ngữ); vi_sao_hay (1–2 câu vì sao truyện này đáng làm cho nhu cầu này).
Ba đề xuất phải khác nhau thật sự (truyện khác, góc ý nghĩa khác).
Khi phiếu đã chọn khái niệm: ưu tiên truyện trong kho mà diễn biến chính thể hiện được khái niệm ấy (người nghe lời bình thấy khớp ngay); bỏ truyện chỉ chạm thoáng qua hoặc vốn nói về một điều khác. Kho không có truyện như thế thì sáng tác.
Truyện mẫu của IP là "Con nhện và dòng suối" (nhện già cứ giăng lại lưới sát mặt suối dù nước dâng, gạt lời góp ý, cuối cùng lưới trôi). Không đề xuất truyện trùng nhân vật, bối cảnh hay tình tiết chính của truyện mẫu này.`

// Anh Hải 04/12: khai thác truyện gốc của thế giới; không có thì không bịa. Đã chọn khái niệm thì lấy thẳng từ kho, không gọi GPT.
export function yTuKho(khaiNiemId: string, boQua: string[] = []): YTruyen[] {
  // Ưu tiên gần văn hóa Việt (anh Hải 04/12): Việt Nam → Trung Hoa, Ấn Độ → phương Tây
  const hang = (id: string) => /^(vn-|tcnn-|tcnn1-)/.test(id) ? 0 : /^(hanphi|chienquoc|manhtu|lathi|trangtu|hoainam|lietu|jataka|panchatantra|bdk)-/.test(id) ? 1 : 2
  // Truyện hay lên trước (trong đó truyện Việt trước); truyện "nhạt" (Claude chấm hoặc anh Hải bấm bỏ) không đưa ra
  return KHO_TRUYEN.filter((k) => k.khai_niem?.includes(khaiNiemId) && k.chat !== 'nhat' && !boQua.includes(k.id)).sort((a, b) => (a.chat === 'hay' ? 0 : 1) - (b.chat === 'hay' ? 0 : 1) || hang(a.id) - hang(b.id)).map((k) => ({
    loai: 'suu_tam' as const, kho_id: k.id, ten_tam: k.ten, nguon: k.nguon, vai: k.loai_vat, co_che: k.co_che.join(', '),
    cot_truyen: k.tom_tat, cu_dao: '', cau_chot: '', vi_sao_hay: 'Truyện gốc có thật, giữ nguyên cốt truyện và kết.',
  }))
}

export async function deXuatY(phieu: Phieu, luat: Luat[], gopY?: string, boQua: string[] = []) {
  if (phieu.khai_niem) {
    const y = yTuKho(phieu.khai_niem, boQua)
    if (!y.length) throw new Error(`Chưa có truyện gốc nào trong kho cho khái niệm "${timKhaiNiem(phieu.khai_niem)?.ten ?? phieu.khai_niem}". Máy không sáng tác; cần bổ sung truyện gốc vào kho.`)
    return { y, usage: { prompt_tokens: 0, completion_tokens: 0 }, mo_hinh: 'kho' }
  }
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [
    'PHIẾU ĐẶT PHIM:', `- Nhu cầu: ${phieu.nhu_cau}`, `- Người xem: ${phieu.nguoi_xem || 'Quản lý'}`, `- Nguồn truyện mong muốn: ${phieu.nguon || 'Máy chọn'}`,
    phieu.ghi_chu ? `- Ghi chú: ${phieu.ghi_chu}` : '',
    dongKhaiNiem(phieu.khai_niem) ? `\n${dongKhaiNiem(phieu.khai_niem)}\nCả 3 đề xuất phải là truyện mà ý nghĩa của nó MINH HỌA ĐÚNG khái niệm này (người xem nghe lời bình gọi tên khái niệm là thấy khớp ngay với truyện); trong co_che, câu đầu nói rõ truyện thể hiện khái niệm ấy ở chỗ nào. Ưu tiên truyện trong kho; kho không có truyện thật sự khớp thì sáng tác.` : '',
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

Lời bình phải CUỐN: người xem nghe một lần là thấy mình trong đó, rồi nghĩ tiếp. Nguyên tắc (anh Hải 04/12): CỤ THỂ Ở HÀNH VI, RỘNG Ở BỐI CẢNH.
Nếu bó vào một vụ việc của một ngành, người xem khác thấy "không phải chuyện của mình"; nếu nói chung chung, người xem không nhận ra cốt lõi. Vì vậy gọi đúng tên MỘT kiểu hành vi của con người, rồi cho người xem thấy kiểu hành vi ấy ở nhiều chỗ khác nhau.

Người xem phải HIỂU truyện đang vận dụng khái niệm quản trị nào (anh Hải 04/12) — gọi đúng tên khái niệm và nói nó là gì bằng lời thường.

Đi qua 6 nhịp (không ghi tên nhịp, viết liền như một người cố vấn đang nói):
1. LẬT — một câu đảo cách hiểu dễ dãi về truyện, bám vào chính hình ảnh/hành động trong truyện (gọi tên nhân vật hoặc hình ảnh đó). Không tóm tắt truyện.
2. SOI — 1 câu gọi tên cơ chế ở con người: vì sao ai cũng dễ như vậy.
3. GỌI TÊN — 1–2 câu nêu RÕ tên khái niệm/học thuyết/công cụ quản trị mà truyện đang soi (tên quen thuộc trong quản trị, có thể kèm tên gốc tiếng Anh hoặc tác giả khi giúp nhận ra, ví dụ "nguyên tắc SMART", "vòng PDCA", "lý thuyết cửa sổ vỡ", "tháp nhu cầu Maslow", "tối ưu cục bộ", "điểm nghẽn"), và giải thích ngắn bằng lời thường nó ứng vào truyện ra sao. Chọn đúng một khái niệm chính, dùng đúng bản chất (xem nền tảng tri thức trong DNA); nếu là phép liên hệ (như cửa sổ vỡ đến từ tội phạm học) thì đừng nói như quy luật tuyệt đối.
4. GƯƠNG — 2 đến 3 "chớp" rất ngắn (mỗi chớp một câu, tối đa khoảng 12 chữ), mỗi chớp ở một bối cảnh KHÁC NHAU về vai trò, cấp bậc hoặc lĩnh vực (có thể một chớp ngoài công việc), đủ cụ thể để nhận ra ngay. Không kể thành câu chuyện, không chi tiết giờ giấc, con số, quy trình.
5. BỪNG — một câu nhận thức làm người xem nghĩ khác đi; hàm súc, có dư âm; không khẩu hiệu, không "hãy…".
6. (trường hoi) — một câu hỏi ngắn để người xem tự soi việc của mình; câu hỏi mở, không gợi sẵn đáp án.
Độ dài van_ban (nhịp 1–5): 70–110 chữ, câu ngắn, nhịp nói tự nhiên, đọc lên khoảng 30 giây. Không gạch đầu dòng, không lên lớp.
khai_niem: tên khái niệm chính, chép NGUYÊN VĂN cụm tên đã nói trong nhịp 3 (ví dụ nhịp 3 nói "vòng PDCA" thì khai_niem là "vòng PDCA") — để hiện trên phim.
ung_dung: phần cách làm dành cho bài đăng và tài liệu đào tạo đi kèm (KHÔNG đọc trong phim): 60–120 chữ, nêu cách áp khái niệm ấy đúng bản chất và 1–2 việc làm được ngay, áp được cho nhiều kiểu tổ chức; nếu khái niệm có "hệ thống áp dụng trong doanh nghiệp" thì gợi tới hệ thống ấy như bước tiếp theo cho doanh nghiệp muốn làm bài bản.
van_ban: nhịp 1–5 (các câu liền nhau, có thể xuống dòng giữa các nhịp). hoi: câu hỏi nhịp 5. lien_he: một dòng "Liên hệ quản trị: …" nêu tên khái niệm/học thuyết.`

export type LoiBinh = { van_ban: string; hoi: string; khai_niem: string; ung_dung: string; lien_he: string }

// Mã kiểm lời bình (LB-03): phần đọc trong phim 70–110 chữ (cho phép 65–120), câu hỏi ngắn, có tên khái niệm và tên ấy được đọc trong phim.
export function kiemLoiBinh(lb: LoiBinh): string[] {
  const dem = (x: string) => (x ?? '').trim().split(/\s+/).filter(Boolean).length
  const loi: string[] = []; const n = dem(lb.van_ban), h = dem(lb.hoi)
  if (n < 65 || n > 120) loi.push(`Phần đọc trong phim ${n} chữ, cần 70–110 chữ`)
  const kn = (lb.khai_niem ?? '').trim()
  if (!kn) loi.push('Thiếu tên khái niệm quản trị (khai_niem)')
  else if (!lb.van_ban.normalize('NFC').toLowerCase().includes(kn.normalize('NFC').toLowerCase())) loi.push(`Tên khái niệm "${kn}" phải được nói nguyên văn trong phần đọc của phim`)
  if (h === 0 || h > 25) loi.push(`Câu hỏi cuối ${h} chữ, cần một câu ngắn (≤ 25 chữ)`)
  return loi
}

// Thẻ cuối phim = nguyên văn lời bình đã chấm đạt (không để máy phân cảnh viết lại): câu đầu là tiêu đề, phần còn lại là đoạn đọc.
export function theTuLoiBinh(lb: LoiBinh) {
  const vb = lb.van_ban.replace(/\s*\n+\s*/g, ' ').trim()
  const m = vb.match(/^(.+?[.!?…])\s+(.+)$/s)
  return { nhom: 'LỜI BÌNH', tieu_de: m ? m[1] : vb, doan: m ? m[2] : '', lien_he: lb.lien_he, hoi: lb.hoi, khai_niem: lb.khai_niem }
}

export async function vietLoiBinh(truyen: Truyen, nhuCau: string, gopY?: string, khaiNiemId?: string) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const kn = timKhaiNiem(khaiNiemId)
  const dauVao = [`PHIẾU ĐẶT PHIM: ${nhuCau}`, kn ? `KHÁI NIỆM BẮT BUỘC (đã chọn ở phiếu): ${moTaKhaiNiem(kn)}\nNhịp 3 phải nói NGUYÊN VĂN cụm "${kn.ten}" và giải thích bằng lời thường; khai_niem = "${kn.ten}". Tôn trọng phần lưu ý (nếu có).` : '', `Ý NGHĨA ĐÃ NÊU KHI CHỌN TRUYỆN: ${truyen.co_che ?? ''}`, '', `TRUYỆN ĐÃ DUYỆT — ${truyen.ten} (${truyen.nguon}):`, truyen.ban_chu,
    gopY ? `\nLẦN TRƯỚC CHƯA ĐẠT:\n${gopY}` : ''].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['van_ban', 'hoi', 'khai_niem', 'ung_dung', 'lien_he'], properties: { van_ban: { type: 'string' }, hoi: { type: 'string' }, khai_niem: { type: 'string' }, ung_dung: { type: 'string' }, lien_he: { type: 'string' } } }
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_LOI_BINH, dauVao, 'loi_binh', s)
  const lb = ket as LoiBinh
  if (kn) lb.khai_niem = kn.ten // tên khái niệm lấy từ danh mục, không để máy tự đặt
  return { lb, usage }
}

const HUONG_DAN_CHAM_LB = `Bạn là giám khảo LỜI BÌNH của IP "NMH Ngụ ngôn Quản trị". Chấm nghiêm như biên tập viên, theo DNA và yêu cầu của anh Hải (04/12: lời bình phải CUỐN; "cụ thể ở hành vi, rộng ở bối cảnh").
Tiêu chí (phần đọc trong phim = van_ban + hoi):
1 CUỐN: câu đầu đảo được cách hiểu dễ dãi, bám hình ảnh của truyện; người nghe muốn nghe tiếp. Câu mở tóm tắt truyện hoặc nêu đạo lý là trượt.
2 ĐÚNG HÀNH VI + GỌI TÊN: gọi trúng một kiểu hành vi/cơ chế của con người mà truyện chứa, và NÓI RÕ tên khái niệm quản trị tương ứng kèm một lời giải thích thường mà người chưa học quản trị vẫn hiểu; khái niệm phải dùng đúng bản chất, đúng với truyện, không gán ghép; thiếu tên khái niệm hoặc chỉ nêu tên mà không giải thích là trượt.
3 RỘNG BỐI CẢNH: có 2–3 chớp ngắn ở các bối cảnh khác nhau (vai trò, cấp bậc, lĩnh vực), mỗi chớp nhận ra ngay; trượt nếu chỉ một bối cảnh, nếu một chớp bị kể thành câu chuyện có giờ giấc/con số/quy trình, hoặc nếu chỉ nói chung chung kiểu "nhiều nhà quản lý…".
4 BỪNG: có một câu nhận thức mới, có dư âm; không khẩu hiệu, không lên lớp, không "hãy…".
5 CÂU HỎI: mở, ngắn, khiến người xem tự soi việc của mình.
6 ỨNG DỤNG (ung_dung, không đọc trong phim): nguyên lý dùng đúng bản chất, có việc làm được ngay.
${TRUYEN_MAU}
Trả dat (true chỉ khi đạt cả 6 tiêu chí), nhan_xet (2–3 câu, chỉ thẳng chỗ cần sửa và sửa thế nào).`

export async function chamLoiBinh(truyen: Truyen, lb: LoiBinh, nhuCau?: string) {
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const s = { type: 'object', additionalProperties: false, required: ['dat', 'nhan_xet'], properties: { dat: { type: 'boolean' }, nhan_xet: { type: 'string' } } }
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_CHAM_LB, `${nhuCau ? `PHIẾU: ${nhuCau}\n\n` : ''}TRUYỆN:\n${truyen.ban_chu}\n\nLỜI BÌNH (đọc trong phim):\n${lb.van_ban}\nCâu hỏi: ${lb.hoi}\n\nỨNG DỤNG (bài đăng, tài liệu):\n${lb.ung_dung}\n${lb.lien_he}`, 'cham_loi_binh', s)
  return { ...(ket as { dat: boolean; nhan_xet: string }), usage }
}
