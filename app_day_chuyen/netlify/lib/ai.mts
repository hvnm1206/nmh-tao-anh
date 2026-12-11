// Lõi AI của trạm 1–2, dùng chung cho hàm chạy nền. Luật là dữ liệu gửi kèm; không có danh sách từ hay ngoại lệ viết cứng.
import { KHO_TRUYEN } from '../../src/du_lieu/kho_truyen.ts'
import { knHieuLuc, vangCua, vangTheoKhaiNiem } from '../../src/du_lieu/danh_sach_vang.ts'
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
const nguyenVan = (id?: string) => { const v = id ? NV_MAP[id] : undefined; return v?.van ? `\nNGUYÊN VĂN BẢN GỐC ("${v.ten_goc}"), kể lại bám sát bản này${v.wikisource ? ' (chữ Hán; phần cuối "世間之人亦復如是…/凡夫…" là lời giảng đạo của kinh, KHÔNG kể lại)' : /[\u4e00-\u9fff]/.test(v.van) ? ' (chữ Hán cổ; kể lại bằng tiếng Việt dễ hiểu, giữ đúng tình tiết và cách kết)' : /[\u0400-\u04ff]/.test(v.van) ? ' (thơ ngụ ngôn tiếng Nga; kể lại bằng văn xuôi tiếng Việt, giữ đúng tình tiết và cách kết, BỎ các câu răn dạy của tác giả ở đầu hoặc cuối bài)' : ''}:\n${v.van}` : '' }
import { DNA_IP, GIONG_NGU_NGON, TRUYEN_MAU, bangLoaiChu } from '../../src/du_lieu/dna.ts'
import { NHA, heMe, KHAI_NIEM, moTaKhaiNiem, tangCua, timKhaiNiem } from '../../src/du_lieu/khai_niem.ts'
import { MO_TA_GIONG_NOI, type GiongNoi } from '../../src/du_lieu/giong.ts'
export type Luat = { ma: string; noi_dung: string }
export type Phieu = { nhu_cau: string; nguoi_xem?: string; muc_dich?: string; nguon?: string; ghi_chu?: string; khai_niem?: string }
export type Truyen = { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string; ly_do_hop_chu_de?: string; khai_niem?: string; kho_id?: string }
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
export async function goiGpt(moHinh: string, heThong: string, nguoiDung: string, ten: string, schema: object) {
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
    yChon ? `\nÝ TRUYỆN ANH HẢI ĐÃ CHỌN (viết đúng ý này, có thể làm hay hơn nhưng không đổi hướng):\n${JSON.stringify(yChon)}${yChon.kho_id ? `\nTRUYỆN GỐC TRONG KHO: ${JSON.stringify(KHO_TRUYEN.find((k) => k.id === yChon.kho_id) ?? {})}${nguyenVan(yChon.kho_id)}\nĐÂY LÀ TRUYỆN SƯU TẦM: kể lại trung thành với bản gốc (giữ nhân vật, tình tiết chính, lời đối đáp then chốt và kết cục của bản gốc), bằng lời Việt mộc mạc, giọng kể dân gian. Không thêm tình tiết, không đổi kết, không cài ý quản trị vào truyện. Kể gọn khoảng 60–130 chữ để cả phim (kèm lời bình) không quá 60 giây: truyện gốc dài thì lược câu phụ, giữ đủ tình tiết chính, nhân vật, lời thoại then chốt và cách kết.` : ''}${ghiChuY ? `\nGHI CHÚ CỦA ANH HẢI KHI CHỌN Ý: ${ghiChuY}` : ''}` : '',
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
    yLoai === 'suu_tam' ? 'TRUYỆN SƯU TẦM (Chuẩn 1.1): chấm BẢN KỂ LẠI — có trung thành với bản gốc không, kể có mộc mạc, rõ, kết rõ không. Những gì bản gốc vốn có (nhân vật là người, nhân vật không tên, ít đối đáp, nhân vật một chiều, cách mở truyện) KHÔNG làm trượt luật và KHÔNG trừ điểm diem_hay; điểm diem_hay chấm cách kể lại so với chính bản gốc.' : '',
    yLoai === 'sang_tac' ? 'DỮ KIỆN CỦA DÂY CHUYỀN: ở trạm 1 máy đã đối chiếu toàn bộ kho truyện gốc với khái niệm và nhu cầu của phiếu rồi đề xuất SÁNG TÁC; anh Hải đã duyệt chọn ý sáng tác ở cổng C0. Vế "chỉ sáng tác khi kho không có truyện hợp" của TR-01 coi như đã kiểm; với TR-01 chỉ chấm vế sáng tác có đúng DNA, nguyên bản, không bắt chước máy móc (kể cả không lặp lại nhân vật, bối cảnh, tình tiết của truyện mẫu).' : '',
    khoId && vangCua(khoId) ? `CỔNG TRỌNG TÂM (07/12): truyện được chọn để làm phim về "${timKhaiNiem(knHieuLuc(truyen.khai_niem, khoId))?.ten ?? ''}", trọng tâm anh Hải duyệt: ${vangCua(khoId)!.vi_sao}\nChấm trong_tam_dat: bản kể lại có cho người xem THẤY RÕ đúng trọng tâm này qua diễn biến không (không cần thuật ngữ). trong_tam_ly_do: một câu, chỉ ra tình tiết thể hiện hoặc chỗ thiếu.` : 'CỔNG TRỌNG TÂM: không áp dụng — đặt trong_tam_dat = true, trong_tam_ly_do = "".',
    `BẢNG LOÀI (đặc tính nhận diện): ${bangLoaiChu()}`,
    '', 'BỘ LUẬT:', ...luat.map((l) => `${l.ma}: ${l.noi_dung}`), '', 'BẢN TRUYỆN:', truyen.ban_chu,
  ].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['cham', 'diem_hay', 'nhan_xet_hay', 'ket_luan', 'nhan_xet', 'trong_tam_dat', 'trong_tam_ly_do'], properties: {
    diem_hay: { type: 'integer' }, nhan_xet_hay: { type: 'string' }, trong_tam_dat: { type: 'boolean' }, trong_tam_ly_do: { type: 'string' },
    cham: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['ma', 'dat', 'bang_chung', 'ly_do'], properties: { ma: { type: 'string' }, dat: { type: 'boolean' }, bang_chung: { type: 'string' }, ly_do: { type: 'string' } } } },
    ket_luan: { type: 'string', enum: ['dat', 'truot'] }, nhan_xet: { type: 'string' } } }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_CHAM, dauVao, 'cham_truyen', s)
  const k = ket as { cham: { ma: string; dat: boolean; bang_chung: string; ly_do: string }[]; diem_hay: number; nhan_xet_hay: string; ket_luan: 'dat' | 'truot'; nhan_xet: string; trong_tam_dat: boolean; trong_tam_ly_do: string; dung?: boolean }
  // Kết luận do mã quyết theo đúng quy tắc (không phó mặc mô hình): đạt mọi luật và điểm hay ≥ 7
  // Truyện sưu tầm (anh Hải 04/12): trạm 2 chỉ lo KỂ LẠI cho trung thành và hay. Truyện có khớp khái niệm hay không là việc
  // anh Hải đã quyết khi chọn truyện ở C0; nối truyện với khái niệm là việc của lời bình (trạm 3) — "ẩn ý do người đọc áp vào".
  // Nên với truyện sưu tầm, TR-02 / TR-10 (khớp khái niệm) và TR-11 (đối đáp, giữ như bản gốc) chỉ ghi lưu ý, không đánh trượt, không bắt viết lại.
  const suuTam = yLoai === 'suu_tam'
  // Chuẩn 1.1 mục 1: luật đòi thứ bản gốc không có (muôn loài TR-04, giọng mở TR-06, thiện–ác TR-08, đối đáp TR-11) không áp cho truyện sưu tầm
  const chiLuuY = (c: { ma: string }) => suuTam && ['TR-02', 'TR-04', 'TR-06', 'TR-08', 'TR-10', 'TR-11'].includes(c.ma)
  k.ket_luan = k.cham.every((c) => c.dat || chiLuuY(c)) && k.diem_hay >= 7 ? 'dat' : 'truot'
  // Cổng trọng tâm: truyện không thể hiện đúng trọng tâm thì dừng ngay, trước khi viết lời bình (07/12, sau P-016)
  if (khoId && vangCua(khoId) && !k.trong_tam_dat) { k.ket_luan = 'truot'; k.dung = true; k.nhan_xet = `Máy dừng chờ anh: truyện kể lại không thể hiện rõ trọng tâm "${vangCua(khoId)!.vi_sao}" — ${k.trong_tam_ly_do}. Viết lại truyện sưu tầm không chữa được lỗi này; anh chọn truyện khác hoặc đổi khái niệm. ${k.nhan_xet}` }
  const luuY = k.cham.filter((c) => !c.dat && chiLuuY(c))
  if (luuY.length) k.nhan_xet = `${k.nhan_xet} Lưu ý cho anh khi duyệt C1 (truyện sưu tầm giữ nguyên bản gốc, không tính trượt): ${luuY.map((c) => `${c.ma} — ${c.ly_do}`).join('; ')}`
  return { ...k, so_chu: soChu, usage, mo_hinh }
}

// ---------------- Trạm 3 · Phân cảnh ----------------
// GPT chỉ quyết phần cần đọc hiểu (chia câu, ai nói, cảnh tranh hay hoạt hình, biểu cảm, mô tả ảnh, thẻ quản trị).
// Bố trí vị trí, chiều cao, máy quay do mã tính theo Visual Bible v2; lời phải trùng nguyên văn bản chữ (mã kiểm PC-01).
const HUONG_DAN_PHAN_CANH = `Bạn là người phân cảnh của dự án "NMH Ngụ ngôn Quản trị" (hoạt hình phong cách HÌNH KHỐI màu trầm: mỗi nhân vật thu về một khối chủ đạo cường điệu đặc tính loài, mỗi cảnh một nền màu sẫm, chỉ vẽ thứ truyện cần).
Chuyển bản chữ ĐÃ DUYỆT thành phân cảnh. Quy tắc:
1. Lời (loi): chia bản chữ thành từng câu hoặc cụm câu ngắn để đọc, theo đúng thứ tự, GIỮ NGUYÊN VĂN từng chữ, không thêm, không bớt, không sửa. Lời thoại (mở bằng dấu gạch "–" hoặc "—", ở đầu dòng hay ngay sau dấu hai chấm) bỏ dấu gạch đó và gán ai = mã nhân vật nói; lời kể gán ai = "ke". Câu chốt cuối truyện là lời kể.
2. Cảnh (canh): mỗi cảnh gồm 1–3 lời liền nhau. Cảnh có lời thoại hoặc khoảnh khắc cảm xúc của nhân vật → kieu "nv" (nhân vật đứng trên nền, mấp máy miệng, đổi nét mặt). Các cảnh còn lại → kieu "tranh" (một bức tranh kể chuyện, máy quay trượt chậm). Ưu tiên kể bằng tranh; chỉ dùng "nv" khi cần thần thái.
3. Cảnh "nv": chọn nền trong danh sách bối cảnh, danh sách nhân vật có mặt (tối đa 4) kèm biểu cảm. Cảnh "tranh": viết mo_ta_anh bằng TIẾNG ANH, tả MỘT cảnh duy nhất trọn khung hình, bối cảnh tự nhiên đúng vùng miền của truyện gốc (không văn phòng, không thành phố hiện đại) (không chia ô, không lưới, không khung viền, không phải trang truyện tranh — đừng dùng các từ panel/comic page/diptych/split), bố cục, hành động, ánh sáng, nhân vật nào có mặt (ghi mã nhân vật vào nv_trong_tranh); không có chữ trong tranh. Nhiều cá thể cùng một loài trong tranh: tất cả giữ đúng thiết kế của ảnh tham chiếu loài đó (cùng giới, cùng dáng, cùng nét mặt), chỉ khác nhau một chi tiết tự nhiên nhỏ (cỡ, vết lông). Đàn/bầy làm nền vẽ thẳng trong tranh, không cần mã nhân vật. PHƯƠNG HƯỚNG THEO KHUNG HÌNH: khi chi tiết truyện phụ thuộc phía (mắt/bên nào, quay về đâu, cái gì ở bên nào), tả theo con mắt NGƯỜI XEM, không theo trái/phải của nhân vật: nói rõ cái gì ở TIỀN CẢNH (sát người xem), cái gì ở HẬU CẢNH, bên trái hay phải khung, và mắt/bên thân nào người xem nhìn thấy. Phải khớp hướng mặt của ảnh nhân vật: nhân vật quay mặt sang TRÁI khung thì người xem thấy nửa thân TRÁI của nó (nửa phải bị che, hướng về hậu cảnh); quay sang PHẢI thì thấy nửa thân PHẢI. Vì vậy thứ mà nửa thân nhìn thấy được hướng tới phải đặt ở TIỀN CẢNH, thứ mà nửa bị che hướng tới đặt ở HẬU CẢNH.
4. Nhân vật (nhan_vat): chỉ những vai có thoại hoặc cần thần thái. Mã ngắn không dấu (ví dụ "vet", "vet_dau_dan"). Mô tả hình bằng tiếng Anh theo Chuẩn 1.1: loài vật vẽ TỰ NHIÊN đúng loài (đúng hình dáng, tư thế, không quần áo, không đồ vật của người, không đứng hai chân như người trừ loài vốn thế), nhân vật vẽ theo lối HÌNH KHỐI: mô_ta_hinh ghi rõ MỘT khối chủ đạo cường điệu đặc tính loài (ví dụ trâu: thân là một khối nặng tròn, sừng cong quá khổ; bò: thân dài thấp, hông nhô, chân mảnh), một màu thân SÁNG hơn hẳn nền sẫm (vàng đất nhạt, be đá, kem, xám nhạt; không dùng nâu sẫm, xám đen, đen cho thân vì nền đã sẫm), chân ngắn đơn giản, mắt chấm; nét nhận diện nằm ở khối và dáng (sừng, tai, đuôi, mỏ, bờm, cỡ); nếu trong truyện nhân vật luôn đi cùng một vật (kéo xe, gánh, cõng) thì tả vật đó ngay trong mô_ta_hinh để vẽ chung một ảnh; mô_ta_hinh tả ĐÚNG MỘT con trong MỘT tư thế (không tả hai tư thế, không 'tư thế mẫu… còn khi… thì…' — ảnh sẽ vẽ ra hai con); nếu truyện cần tư thế khác (nằm, ngồi, gục) thì đặt thành một biểu cảm riêng có tên nói rõ tư thế (ví dụ nam_guc); nét nhận diện quan trọng với cốt truyện (mắt chột, chân què) phải nằm trong mô_ta_hinh và giữ ở mọi biểu cảm; người mặc trang phục theo thời và nơi của truyện gốc; hướng mặt; cỡ (lon/vua/nho); danh sách biểu cảm cần dùng (luôn có "thuong"); giọng nói (giong_noi) theo mô tả: ` + MO_TA_GIONG_NOI + `
5. Bối cảnh (boi_canh): nền cho cảnh "nv", tả bằng tiếng Anh, không có nhân vật, chừa khoảng đất trống giữa dưới; nếu truyện phụ thuộc phương hướng thì bố trí tiền cảnh/hậu cảnh theo đúng quy tắc phương hướng ở mục 3.
5b. MÀU NỀN VÀ ĐIỂM NHẤN: mỗi cảnh tranh và mỗi bối cảnh ghi rõ MỘT màu nền đặc, sẫm mà trầm (ví dụ "solid deep dark olive-green background", "deep dark indigo-slate", "deep dark rust-brown", "deep dark slate-teal"); các cảnh liền nhau đổi màu nền theo diễn biến (êm thì xanh ô liu, căng thì chàm, kết thì nâu gỉ). Nhân vật và đồ vật phải sáng hơn nền rõ rệt (tương phản sáng–tối mạnh), không để vật sẫm trên nền sẫm. Chỉ vẽ những thứ truyện cần, mặt đất đơn giản, không đám đông, không chi tiết trang trí. Nhân vật và đồ vật chính đặt trong vùng giữa khung, cách xa cả bốn mép. Chọn MỘT đồ vật mang bài học của truyện (thứ mà kết cục xoay quanh nó) và tả nó bằng một màu ấm sáng nổi nhất cảnh; không vật nào khác sáng bằng.
6. Hiệu ứng nhẹ cho mỗi cảnh, chọn từ: mua_nhe, mua, la, la_vang, bui, gio_bui, ruoi, nang, nong, reo (0–2 cái, hợp cảnh; reo = cả cảnh nảy theo nhịp khi đám đông hò reo, nhảy múa).
6b. ĐỘNG TÁC (phim phải động, máy vẽ động tác bằng mã nên KHÔNG tốn thêm ảnh): cảnh "nv" nên có 2 nhân vật trở lên khi truyện có người nghe (người nghe tự quay mặt về người nói). Với mỗi nhân vật trong cảnh "nv", ghi dong = danh sách động tác đúng với hành động trong lời kể và cảm xúc của câu: dung_len (đứng dậy), buoc_toi (bước lên), vao_trai/vao_phai (đi vào từ mép trái/phải khung), ra_trai/ra_phai (đi ra), gat_dau, lac_dau, giat_minh, nhay (vui, hăng hái), cui (cúi, buồn, khúm núm), run (sợ). Mỗi động tác gắn với một lời (luc = mã lời trong cảnh đó) và tre = số giây so với lúc câu đó bắt đầu (âm: trước câu; ví dụ lời kể "X đứng dậy nói" thì X dung_len ở câu đó, tre khoảng 1–2). Mỗi cảnh "nv" có ít nhất 1 động tác; không nhồi quá 3 động tác cho một nhân vật trong một cảnh. Không bịa hành động trái với truyện.
6c. MỞ ĐẦU (mo_dau): chọn mã của MỘT lời thoại ngắn (dưới khoảng 15 chữ) gây tò mò nhất, thường là câu hỏi hoặc câu then chốt, nằm trong cảnh "nv" có chính nhân vật nói đứng ở đó. Máy phát câu đó ở cận cảnh ngay giây đầu phim để giữ người xem. Không có câu nào hợp thì để chuỗi rỗng.
7. Phần lời bình cuối phim (the): máy tự chép nguyên văn từ LỜI BÌNH đã duyệt; trường the chỉ cần điền tạm (nhom = "LỜI BÌNH", các trường khác để chuỗi ngắn).
8. NGÂN SÁCH ẢNH (mỗi tập tối đa 1 USD; số ảnh mới tối đa được ghi trong đầu vào). Cách máy đếm ảnh mới: nhân vật có sẵn trong thư viện không tốn ảnh; mỗi nhân vật MỚI tốn 1 ảnh gốc, +1 ảnh chớp mắt nếu đứng trong cảnh "nv", +1 ảnh cho mỗi biểu cảm khác "thuong"; nhân vật có thoại tốn thêm 1 ảnh miệng mở cho MỖI biểu cảm; mỗi bối cảnh 1 ảnh; mỗi cảnh tranh 1 ảnh. Để vừa ngân sách: giữ ít biểu cảm (thường 1–2 cho vai chính, chỉ "thuong" cho vai phụ), dùng lại bối cảnh, nhân vật chỉ thoáng qua thì vẽ thẳng trong tranh thay vì làm nhân vật riêng, gộp các lời liền mạch vào cùng một cảnh.`

export type PhanCanh = {
  loi: { ma: string; ai: string; chu: string }[]
  canh: { kieu: 'tranh' | 'nv'; loi: string[]; nen: string; mo_ta_anh: string; nv_trong_tranh: string[]; nv: { id: string; bieu: string; dong: { luc: string; kieu: string; tre: number }[] }[]; hieu_ung: string[] }[]
  mo_dau: string
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string; huong: 'trai' | 'phai'; co: 'lon' | 'vua' | 'nho'; bieu_cam: string[]; giong_noi: GiongNoi }[]
  boi_canh: { ten: string; mo_ta: string }[]
  the: { nhom: string; tieu_de: string; doan: string; lien_he: string; hoi: string; khai_niem?: string; ban_do?: { vi: string; nhan: string; nha: { ma: string; khu: string; ten: string }[]; he?: string } }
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
    canh: arr(o({ kieu: { type: 'string', enum: ['tranh', 'nv'] }, loi: arr(str), nen: str, mo_ta_anh: str, nv_trong_tranh: arr(str), nv: arr(o({ id: str, bieu: str, dong: arr(o({ luc: str, kieu: { type: 'string', enum: ['dung_len','buoc_toi','vao_trai','vao_phai','ra_trai','ra_phai','gat_dau','lac_dau','giat_minh','nhay','cui','run'] }, tre: { type: 'number' } })) })), hieu_ung: arr({ type: 'string', enum: ['mua_nhe', 'mua', 'la', 'la_vang', 'bui', 'gio_bui', 'ruoi', 'nang', 'nong', 'reo'] }) })),
    nhan_vat: arr(o({ id: str, loai: str, mo_ta_hinh: str, huong: { type: 'string', enum: ['trai', 'phai'] }, co: { type: 'string', enum: ['lon', 'vua', 'nho'] }, bieu_cam: arr(str), giong_noi: o({ gioi: { type: 'string', enum: ['nam', 'nu'] }, tuoi: { type: 'string', enum: ['tre_con', 'thanh_nien', 'trung_nien', 'gia'] }, chat: { type: 'string', enum: ['tram_am', 'tuoi_sang', 'manh_me', 'diu_dang', 'soi_noi', 'tu_tin'] } }) })),
    boi_canh: arr(o({ ten: str, mo_ta: str })),
    mo_dau: str,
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
  { const n = `${pc.the.tieu_de} ${pc.the.doan}`.trim().split(/\s+/).length; if (n < 20 || n > 75) loi.push(`Lời bình cuối phim ${n} chữ, cần khoảng 25–60`) }
  return loi
}

// ---------------- Đổi phân cảnh → kich_ban.json (máy dựng may_2d) + spec.json (trạm 4 vẽ ảnh) ----------------
// Chuẩn 1.1 mục 2 — câu phong cách đã chốt theo ảnh mẫu phim/THU-TN-01 (anh Hải 04/12 23:32): loài vật tự nhiên, người theo thời và nơi của truyện gốc
// 11/12/2026 09:51 anh Hải gõ "Deploy": đổi sang phong cách HÌNH KHỐI màu trầm, nền sẫm — đã thử thật ở phim/THU-HK-HXB ("Hai xe bí"). Thay "Đèn kéo quân" (phim/THU-DKQ-01).
const PHONG_CACH = "Bold shape-language character animation style for adult viewers. Each animal is reduced to ONE dominant signature shape that exaggerates its species trait, with simple short legs, small dot eyes and expressive brows; the character reads instantly from its silhouette. Humans, if any, are simplified the same way and wear clothing of the story's time and place. Flat colors with a subtle hand-printed paper texture, no outlines, no gradients, no realism, no fine detail. MUTED, calm earthy palette for characters and props: slate grey, warm ochre, dusty sage, faded terracotta, stone beige, off-white. Each scene has ONE solid background color that is DEEP, dark and rich but muted (never pale or washed out), such as deep olive green, dark slate blue, deep rust brown or charcoal teal; STRONG VALUE CONTRAST is mandatory: characters and key objects are clearly LIGHTER and brighter than the dark background (light ochre, pale stone, warm cream, light grey on a dark ground), never a dark character on a dark background, so the image stays readable on a small phone screen after social-media compression. Only the few props the story needs, on a simple ground plane. Keep every character and key object inside the central area of the frame with a clear margin from all four edges. Meaning comes from body language and action. Animals are their real species in natural posture, no clothes. Harness for draft animals: a simple wooden yoke on the neck behind the head, wooden shafts back to the cart, nothing in the mouth. No text, no letters, no logo, no watermark, not 3D, not a photo."
// Nhân vật 2D đã có (tap_2d_ho/tai_san): biểu cảm → [miệng đóng, miệng mở, mắt nhắm]; chiều cao chuẩn (Visual Bible v2 mục 5)
// Chuẩn 1.1: thư viện nhân vật cũ (Hổ, Trâu, Khỉ, Cáo, Cú mặc đồ công sở — tap_2d_ho) hết hiệu lực; chưa có nhân vật nào theo phong cách mới.
export const THU_VIEN_2D: Record<string, { loai: string; h: number; huong: 'trai' | 'phai'; bieu: Record<string, (string | null)[]> }> = {}
export const moTaThuVien = () => Object.entries(THU_VIEN_2D).map(([id, v]) => `${id} = ${v.loai}, biểu cảm có: ${Object.keys(v.bieu).join('/')}`).join('; ') || 'chưa có (vẽ mới tất cả nhân vật)'

const X_THEO_SO = [[], [960], [640, 1280], [560, 1000, 1440], [460, 1000, 1290, 1560]]
const H_THEO_CO = { lon: 700, vua: 600, nho: 480 }
const DONG_TAC = ['dung_len','buoc_toi','vao_trai','vao_phai','ra_trai','ra_phai','gat_dau','lac_dau','giat_minh','nhay','cui','run']
const MAY_MAU = [[1.0, 1.1, -0.4, 0.4, 0, 0], [1.0, 1.12, 0.3, -0.3, 0, 0], [1.12, 1.0, 0, 0, 0.3, -0.2], [1.0, 1.14, -0.3, 0.2, 0, 0], [1.0, 1.15, 0, 0, 0, 0.3]]

const slug = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'x'
function chuanMa(pc: PhanCanh): PhanCanh { // mã dùng làm tên tệp ảnh: chỉ a-z, 0-9, _
  return {
    ...pc,
    loi: pc.loi.map((l) => ({ ...l, ai: l.ai === 'ke' ? 'ke' : slug(l.ai) })),
    canh: pc.canh.map((c) => ({ ...c, nen: c.nen ? slug(c.nen) : c.nen, nv_trong_tranh: c.nv_trong_tranh.map(slug), nv: c.nv.map((n) => ({ id: slug(n.id), bieu: slug(n.bieu || 'thuong'), dong: n.dong || [] })) })),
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
  const huongNv: Record<string, 'trai' | 'phai'> = {}
  for (const n of pc.nhan_vat) {
    const co = THU_VIEN_2D[n.id]
    const bieuCan = Array.from(bieuDung[n.id] ?? new Set(['thuong']))
    nv[n.id] = {}
    hNv[n.id] = co ? co.h : H_THEO_CO[n.co]
    huongNv[n.id] = co ? co.huong : n.huong
    for (const b of bieuCan) {
      const sanCo = co?.bieu[b]
      if (sanCo) { nv[n.id][b] = sanCo; sanCo.filter(Boolean).forEach((x) => chep.push(x!)); continue }
      const goc = b === 'thuong' ? n.id : `${n.id}_${b}`
      // 07/12 anh Hải duyệt: bỏ ảnh mở miệng và ảnh nhắm mắt (chiếm ~40% tiền ảnh). Khi nói, máy dựng cho nhân vật nhún theo nhịp tiếng nói.
      const mo: string | null = null
      const nham: string | null = null
      nv[n.id][b] = [goc, mo, nham]
      const huong = n.huong === 'phai' ? 'RIGHT' : 'LEFT'
      if (b === 'thuong') anhNhanVatMoi.push({ ten: goc, size: '1024x1024', background: 'transparent', prompt: `Full body character: ${n.mo_ta_hinh}, in the natural posture of its kind (an animal stands as a real animal of its species does; a human stands as a person), drawn as one bold signature shape in the flat shape-language style, side view facing ${huong} so the shape reads clearly, mouth closed. Isolated, no ground, no shadow, no background.` })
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
      anhCanh.push({ ten: tenAnh, size: '1536x1024', background: 'opaque', ...(tu.length ? { tu } : {}), prompt: `Single full-frame illustration of one continuous scene (no panels, no grid, no borders, no split screen). ${c.mo_ta_anh}${tu.length ? ' Same character design as the reference images; several animals of one species all keep that exact design, differing only in size or a small natural marking.' : ''}` })
      return { kieu: 'tranh', anh: tenAnh, loi: maLoi, may: MAY_MAU[soTranh++ % MAY_MAU.length], hieu_ung: c.hieu_ung }
    }
    const xs = X_THEO_SO[Math.min(c.nv.length, 4)]
    return { kieu: 'nv', nen: c.nen, loi: maLoi, nv: c.nv.slice(0, 4).map((n, k) => ({ id: n.id, x: xs[k], h: hNv[n.id] ?? 600, huong: huongNv[n.id] ?? 'trai', dong: (n.dong || []).filter((d) => c.loi.includes(d.luc) && DONG_TAC.includes(d.kieu)).slice(0, 3).map((d) => ({ luc: doiMa[d.luc], kieu: d.kieu, tre: Math.max(-1.5, Math.min(4, Number(d.tre) || 0)) })), ...(n.bieu && n.bieu !== 'thuong' && nv[n.id]?.[n.bieu] ? { bieu: n.bieu } : {}) })), hieu_ung: c.hieu_ung }
  })
  // Mở đầu: chỉ nhận lời thoại ngắn nằm trong cảnh "nv" có chính người nói đứng đó (máy dựng cận cảnh người nói)
  const moDau = pc.loi.find((l) => l.ma === pc.mo_dau && l.ai !== 'ke' && l.chu.split(/\s+/).length <= 18 && pc.canh.some((c) => c.kieu === 'nv' && c.loi.includes(l.ma) && c.nv.some((n) => n.id === l.ai)))
  const kichBan = { ten, toc_do: 1, nv, loi, canh, ...(moDau ? { mo_dau: { loi: doiMa[moDau.ma] } } : {}), the: { ...pc.the, loi: [] as string[] } }
  const boiCanh = pc.boi_canh.map((b) => ({ ten: b.ten, size: '1536x1024', background: 'opaque', prompt: `Background scene only, no characters: ${b.mo_ta} One solid deep dark muted background color, a simple flat ground plane, only the few props the story needs, with a clear empty ground area in the lower middle for characters to stand.` }))
  const spec = { phong_cach: PHONG_CACH, chep_tu_tap_2d_ho: Array.from(new Set(chep)), anh: [...anhNhanVatMoi, ...boiCanh, ...anhCanh] }
  return { kich_ban: kichBan, spec, nhan_vat: pc.nhan_vat }
}

// ---------------- Trạm 1 · Truyện cho cổng C0 (danh sách vàng, không gọi GPT) ----------------
// Chuẩn 1.1 (anh Hải 04/12 23:40): máy CHỈ lấy truyện trong danh sách vàng anh đã duyệt; mỗi truyện một khái niệm, tóm tắt viết từ nguyên văn.
// Từ 10/12: danh sách vàng gồm cả truyện SÁNG TÁC anh đã duyệt từng truyện ở dây chuyền sáng tác (nạp từ Blobs, nhãn "Sáng tác", xếp sau truyện sưu tầm).
export function yTuKho(khaiNiemId: string, boQua: string[] = []): YTruyen[] {
  return vangTheoKhaiNiem(khaiNiemId).filter((v) => !boQua.includes(v.id)).map((v) => ({
    loai: v.loai ?? 'suu_tam', kho_id: v.id, ten_tam: v.ten, nguon: KHO_TRUYEN.find((k) => k.id === v.id)?.nguon ?? v.nguon, vai: v.vai,
    co_che: v.vi_sao, cot_truyen: v.tom_tat, cu_dao: '', cau_chot: '', vi_sao_hay: v.loai === 'sang_tac' ? 'Truyện sáng tác của NMH, anh Hải đã duyệt vào kho (dây chuyền sáng tác).' : v.khop === 'ro' ? 'Khớp rõ với khái niệm (danh sách vàng).' : 'Khớp vừa: lời bình phải giải thích thêm một bước.',
  }))
}

export async function deXuatY(phieu: Phieu, _luat: Luat[], _gopY?: string, boQua: string[] = []) {
  // Chuẩn 1.1: không sáng tác, không gọi GPT ở trạm 1 — chỉ lấy truyện trong danh sách vàng theo khái niệm của phiếu
  if (!phieu.khai_niem) throw new Error('Phiếu phải chọn khái niệm quản trị; máy chỉ lấy truyện trong danh sách vàng, không sáng tác (Chuẩn 1.1).')
  const y = yTuKho(phieu.khai_niem, boQua)
  if (!y.length) throw new Error(`Danh sách vàng chưa có truyện cho khái niệm "${timKhaiNiem(phieu.khai_niem)?.ten ?? phieu.khai_niem}". Cần anh duyệt thêm truyện vào danh sách vàng, hoặc sáng tác ở trang Sáng tác rồi duyệt vào kho.`)
  return { y, usage: { prompt_tokens: 0, completion_tokens: 0 }, mo_hinh: 'danh_sach_vang' }
}

// ---------------- Lời bình (sau C1) ----------------
const HUONG_DAN_LOI_BINH = `Bạn là người viết LỜI BÌNH của IP "NMH Ngụ ngôn Quản trị". Truyện đã được anh Hải duyệt; KHÔNG sửa truyện.
${DNA_IP}

${TRUYEN_MAU}

CHUẨN 1.1 (anh Hải 04/12) — LỜI BÌNH LINH HOẠT: không có công thức bắt buộc. Độ dài, số câu, có câu hỏi hay không là tùy truyện; mẫu tham chiếu là lời bình "Con nhện và dòng suối" ở trên. Mỗi truyện một cách nói riêng, đừng lặp một khuôn.
BẮT BUỘC:
(a) Không kể lại truyện.
(b) Không nói sai điều truyện kể: mọi điều nói về NHÂN VẬT và DIỄN BIẾN của truyện (ai làm gì, nói gì, nghĩ gì, kết cục) phải có thật trong bản truyện đã duyệt; không gán cho nhân vật ý nghĩ hay động cơ truyện không nói. Còn phần giải nghĩa cơ chế của khái niệm (theo định nghĩa trong danh mục) và phần chạm vào doanh nghiệp, đội ngũ là lời của người bình, nói ở dạng quy luật chung, không phải chi tiết truyện.
(c) BẮT BUỘC NÓI TÊN KHÁI NIỆM trong phần đọc (van_ban) — anh Hải 04/12: người xem phải nghe được tên (ví dụ Thuyết cửa sổ vỡ, Kaizen, Reaching Out, tháp nhu cầu Maslow) để thấy giá trị và tự tra cứu thêm. Nói NGUYÊN VĂN tên đã chọn ở phiếu, dùng đúng bản chất, nói bằng lời thường nó ứng vào truyện ra sao.
(d) Không giáo điều, không "hãy…", không khẩu hiệu, không lên lớp.
(e) NGÔI NHÀ QUẢN TRỊ (anh Hải 05/12). Người xem là chủ, quản lý doanh nghiệp Việt. Chẩn đoán của anh Hải: họ thiếu nền tảng quản trị, vận hành theo thói quen và kinh nghiệm; có hiệu quả nhưng có giới hạn, vỡ trận khi tăng trưởng nóng; coi nhẹ nguyên tắc, nguyên lý nên thiếu chiến lược dài hạn bền vững; không thấy lãng phí chìm; khó hình thành văn hóa. Thông điệp xuyên suốt cả bộ phim: từ quản lý bằng kinh nghiệm sang quản trị bằng nguyên lý và hệ thống.
  Cả bộ phim dựng nên một NGÔI NHÀ QUẢN TRỊ: mái là khách hàng và kết quả bền vững; thân là vòng vận hành định hướng → triển khai → thực thi → kiểm soát kết quả → cải tiến; móng là tổ chức và đội ngũ, con người và động lực, lãnh đạo, văn hóa và tư duy. Mỗi phim là một viên gạch. Đầu vào cho biết VỊ TRÍ của khái niệm (và HỆ THỐNG MẸ nếu có). Phần đọc phải:
  - nói tên khái niệm; nếu có hệ thống mẹ thì nói tên hệ thống (ví dụ "TQM, quản lý chất lượng toàn diện"), cho thấy khái niệm chỉ là MỘT PHẦN, để người xem tò mò về cả hệ thống;
  - cho thấy khoảng cách giữa làm theo kinh nghiệm, thói quen và làm theo nguyên lý ở đúng chỗ này: kinh nghiệm được việc lúc nhỏ, đến khi lớn lên, đông người, biến động thì lộ ra chỗ hở. Nói bằng lời đời thường nhưng giữ tầm khái quát theo quy tắc (f). Linh hoạt, không phải phim nào cũng dùng chữ "kinh nghiệm";
  - gợi rằng chỗ hở không vá lẻ được: viên gạch này yếu thì cả nhà lung lay (móng yếu thì vòng vận hành không quay nổi; một bước kẹt thì cả vòng dừng). Chỉ gợi, không giảng hết, không quảng cáo, không mời học.
  Không cần đọc tên vị trí: phim tự hiện hình ngôi nhà với chỗ đang nói.
(f) GIỮ TẦM Ý NGHĨA CỦA TRUYỆN (anh Hải 09/12: "ý nghĩa một câu chuyện là tổng quát"; phim P-020 về tăng trưởng bền vững bị bó vào chuyện một đơn hàng, giảm quá nhiều giá trị). Thứ tự trong phần đọc:
  1. Câu đầu tiên nói QUY LUẬT CHUNG mà truyện cho thấy, ở tầm khái quát đúng như truyện (đúng cho cả doanh nghiệp, đội ngũ, con người), KHÔNG mở bằng một tình huống vụ việc. Câu đầu này hiện thành tiêu đề thẻ cuối phim.
  2. Gọi tên khái niệm và hệ thống mẹ như tên khoa học của quy luật ấy.
  3. Nếu cần chạm vào doanh nghiệp: chỉ điểm qua NHIỀU chỗ quy luật ấy hiện ra (ví dụ doanh số, con người, mở rộng, hệ thống), để người xem tự ứng vào việc của mình. KHÔNG thu cả lời bình vào một tình huống đơn lẻ (một đơn hàng, một ca làm, một khách).
  Dấu hiệu yếu ở đầu vào chỉ là gợi ý để chọn chỗ chạm, không phải đề tài của lời bình. Trọng tâm cho biết khái niệm nhìn truyện từ góc nào, không thu hẹp ý nghĩa của truyện.
Lời bình đọc trên nền hình ở cuối phim, cả phim không quá 60 giây: van_ban khoảng 25–60 chữ, câu ngắn, nhịp nói tự nhiên.
hoi: một câu hỏi ngắn để người xem tự soi việc của mình — chỉ viết khi thật sự đáng hỏi; không cần thì để chuỗi rỗng.
lien_he: để chuỗi rỗng (máy tự ghi tên khái niệm và tên gốc để người xem tra cứu).
khai_niem: tên khái niệm đúng như danh mục.
ung_dung: phần cách làm cho bài đăng và tài liệu đào tạo (KHÔNG đọc trong phim), 60–120 chữ, đúng bản chất khái niệm, có 1–2 việc làm được ngay.`

export type LoiBinh = { van_ban: string; hoi: string; khai_niem: string; ung_dung: string; lien_he: string }

// Mã kiểm lời bình (Chuẩn 1.1): phần đọc trong phim 20–70 chữ (phim ≤ 60 giây); phần đọc BẮT BUỘC nói nguyên văn tên khái niệm; câu hỏi (nếu có) ngắn.
export function kiemLoiBinh(lb: LoiBinh): string[] {
  const dem = (x: string) => (x ?? '').trim().split(/\s+/).filter(Boolean).length
  const nho = (x: string) => (x ?? '').normalize('NFC').toLowerCase()
  const loi: string[] = []; const n = dem(lb.van_ban), h = dem(lb.hoi)
  if (n < 20 || n > 70) loi.push(`Phần đọc trong phim ${n} chữ, cần khoảng 25–60 chữ (phim không quá 60 giây)`)
  const kn = (lb.khai_niem ?? '').trim()
  if (!kn) loi.push('Thiếu tên khái niệm quản trị (khai_niem)')
  else if (!nho(lb.van_ban).includes(nho(kn))) loi.push(`Phần đọc trong phim phải nói nguyên văn tên khái niệm "${kn}" (anh Hải 04/12: người xem phải nghe được tên để tra cứu)`)
  const hm = heMe(KHAI_NIEM.find((k) => nho(k.ten) === nho(kn))?.id)
  if (hm && !nho(lb.van_ban).includes(nho(hm.he))) loi.push(`Phần đọc phải nói tên hệ thống mẹ "${hm.he}" và cho thấy "${kn}" là một phần của hệ thống đó (anh Hải 05/12)`)
  if (h > 25) loi.push(`Câu hỏi cuối ${h} chữ, cần một câu ngắn (≤ 25 chữ) hoặc bỏ`)
  return loi
}

// Thẻ cuối phim = nguyên văn lời bình đã chấm đạt (không để máy phân cảnh viết lại): câu đầu là tiêu đề, phần còn lại là đoạn đọc.
export function theTuLoiBinh(lb: LoiBinh) {
  const vb = lb.van_ban.replace(/\s*\n+\s*/g, ' ').trim()
  const m = vb.match(/^(.+?[.!?…])\s+(.+)$/s)
  const id = KHAI_NIEM.find((k) => k.ten.normalize('NFC').toLowerCase() === (lb.khai_niem ?? '').normalize('NFC').toLowerCase())?.id
  const tg = tangCua(id), hm = heMe(id) // bản đồ quản trị: phim hiện tầng đang nói (anh Hải 05/12)
  return { nhom: 'LỜI BÌNH', tieu_de: m ? m[1] : vb, doan: m ? m[2] : '', lien_he: lb.lien_he, hoi: lb.hoi, khai_niem: lb.khai_niem, ...(tg ? { ban_do: { vi: tg.ma, nhan: tg.nhan, nha: NHA.map((n) => ({ ma: n.ma, khu: n.khu, ten: n.ten })), ...(hm && hm.vai !== 'hệ thống' ? { he: hm.he } : {}) } } : {}) }
}

// 07/12 (P-016 trượt 3 lần): lời bình chỉ giải nghĩa phần của khái niệm mà truyện thật sự thể hiện — lấy từ danh sách vàng anh đã duyệt.
export const trongTamCua = (truyen: Truyen) => vangCua(truyen.kho_id)?.vi_sao
const dongTrongTam = (tt?: string) => tt ? `TRỌNG TÂM — phần của khái niệm mà truyện thể hiện (danh sách vàng anh Hải duyệt): ${tt}\nChỉ giải nghĩa phần này của khái niệm (đây là góc nhìn, không thu hẹp ý nghĩa của truyện: vẫn giữ tầm khái quát theo quy tắc f). Nếu khái niệm gồm nhiều phần (nhiều chữ, nhiều bước, nhiều nguyên tắc, nhiều loại) thì nói rõ truyện ứng với phần nào; KHÔNG liệt kê hay giải nghĩa các phần truyện không có. Không đưa thêm khái niệm thứ hai.` : ''

export async function vietLoiBinh(truyen: Truyen, nhuCau: string, gopY?: string, khaiNiemId?: string) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const kn = timKhaiNiem(knHieuLuc(khaiNiemId, truyen.kho_id)), tt = trongTamCua(truyen)
  const hm = heMe(kn?.id), tg = tangCua(kn?.id)
  const dauVao = [`PHIẾU ĐẶT PHIM: ${nhuCau}`, kn ? `KHÁI NIỆM BẮT BUỘC (đã chọn ở phiếu): ${moTaKhaiNiem(kn)}\nPhần đọc (van_ban) BẮT BUỘC nói nguyên văn cụm "${kn.ten}"; khai_niem = "${kn.ten}". Tôn trọng phần lưu ý (nếu có).` : '',
    tg ? `VỊ TRÍ TRÊN NGÔI NHÀ QUẢN TRỊ: ${tg.nhan} — câu hỏi: ${tg.hoi}; dấu hiệu doanh nghiệp đang yếu ở đây: ${tg.yeu}.` : '',
    hm ? `HỆ THỐNG MẸ: ${hm.he} (${hm.day_du}); vị trí của khái niệm: ${hm.vai}. Phần đọc BẮT BUỘC nói cụm "${hm.he}" theo quy tắc (e).` : '', tt ? dongTrongTam(tt) : '', truyen.co_che ? `Ý NGHĨA ANH HẢI ĐÃ DUYỆT Ở C1: ${truyen.co_che}` : '', '', `TRUYỆN ĐÃ DUYỆT — ${truyen.ten} (${truyen.nguon}):`, truyen.ban_chu,
    gopY ? `\nLẦN TRƯỚC CHƯA ĐẠT:\n${gopY}` : ''].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['van_ban', 'hoi', 'khai_niem', 'ung_dung', 'lien_he'], properties: { van_ban: { type: 'string' }, hoi: { type: 'string' }, khai_niem: { type: 'string' }, ung_dung: { type: 'string' }, lien_he: { type: 'string' } } }
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_LOI_BINH, dauVao, 'loi_binh', s)
  const lb = ket as LoiBinh
  if (kn) { lb.khai_niem = kn.ten; lb.lien_he = `Liên hệ quản trị: ${kn.ten}${hm ? ` · ${hm.vai === 'hệ thống' ? 'hệ thống' : hm.vai + ' của'} ${hm.he} (${hm.day_du})` : ''} — ${kn.goc}` } // tên và nguồn tra cứu lấy từ danh mục, không để máy tự đặt
  return { lb, usage }
}

const HUONG_DAN_CHAM_LB = `Bạn là giám khảo LỜI BÌNH của IP "NMH Ngụ ngôn Quản trị". Chấm nghiêm như biên tập viên, theo DNA và Chuẩn 1.1 (anh Hải 04/12): lời bình LINH HOẠT, không có công thức; đừng trừ điểm vì thiếu câu hỏi, thiếu ví dụ bối cảnh hay vì cấu trúc khác lời bình mẫu.
Tiêu chí (phần đọc trong phim = van_ban + hoi):
1 KHÔNG KỂ LẠI TRUYỆN.
2 KHÔNG NÓI SAI TRUYỆN: đối chiếu từng điều nói về NHÂN VẬT và DIỄN BIẾN của truyện (ai làm gì, nói gì, nghĩ gì, kết cục) với bản truyện; nhắc sự việc truyện không có, hoặc khẳng định nhân vật nghĩ/muốn điều truyện không nói, là trượt. KHÔNG trừ điểm phần giải nghĩa cơ chế của khái niệm đúng như ĐỊNH NGHĨA KHÁI NIỆM ở đầu vào (ví dụ vì sao người ta hành xử như vậy), khi nó được nói ở dạng quy luật chung chứ không gán thành sự việc trong truyện.
3 NÓI TÊN ĐÚNG MỘT KHÁI NIỆM: phần đọc nói rõ tên khái niệm (thiếu tên trong phần đọc là trượt), dùng đúng bản chất, khớp với diễn biến chính của truyện (không gán ghép), giải thích bằng lời thường đủ để người chưa học quản trị hiểu. Nếu đầu vào có TRỌNG TÂM: phần đọc chỉ giải nghĩa đúng phần đó; liệt kê hay giải nghĩa các phần khác của khái niệm mà truyện không có, hoặc kéo thêm khái niệm thứ hai, là trượt.
4 KHÔNG GIÁO ĐIỀU: không "hãy…", không khẩu hiệu, không lên lớp; điềm đạm, sắc, có chiều sâu.
5 ỨNG DỤNG (ung_dung, không đọc trong phim): đúng bản chất, có việc làm được ngay.
6 GIỮ TẦM Ý NGHĨA (anh Hải 09/12): câu đầu của phần đọc phải nói quy luật chung của truyện, đúng tầm khái quát như truyện; lời bình mở bằng hoặc thu gọn vào một tình huống đơn lẻ (một đơn hàng, một ca làm, một khách, một vụ việc) khiến người xem chỉ thấy một trường hợp hẹp là trượt. Ví dụ doanh nghiệp nếu có chỉ được điểm qua, không thay cho quy luật.
${TRUYEN_MAU}
BẮT BUỘC CỦA NGƯỜI VIẾT, KHÔNG PHẢI LỖI (mã đã kiểm riêng): nói tên khái niệm; nói tên HỆ THỐNG MẸ ghi ở đầu vào và cho thấy khái niệm là một phần của nó; chạm vào doanh nghiệp, đội ngũ, lúc đông người hay lớn lên theo Ngôi nhà quản trị; giải nghĩa theo Ý NGHĨA ANH HẢI ĐÃ DUYỆT ở cổng C1. Không được đòi bỏ những phần này; chỉ chấm chúng có đúng bản chất và đúng mức không.
Trả dat (true chỉ khi đạt cả 6 tiêu chí), nhan_xet (2–3 câu, chỉ thẳng chỗ cần sửa và sửa thế nào).`

export async function chamLoiBinh(truyen: Truyen, lb: LoiBinh, nhuCau?: string) {
  const tt = trongTamCua(truyen)
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const s = { type: 'object', additionalProperties: false, required: ['dat', 'nhan_xet'], properties: { dat: { type: 'boolean' }, nhan_xet: { type: 'string' } } }
  // 11/12 (P-025 trượt 3 lần oan): giám khảo trước đây không thấy định nghĩa khái niệm, hệ thống mẹ và ý nghĩa anh duyệt ở C1 — nên đánh trượt đúng những thứ người viết bị bắt buộc phải nói. Nay giám khảo nhận cùng ngữ cảnh với người viết.
  const kn = KHAI_NIEM.find((k) => k.ten.normalize('NFC').toLowerCase() === (lb.khai_niem ?? '').normalize('NFC').toLowerCase()), hm = heMe(kn?.id), tg = tangCua(kn?.id)
  const ngCanh = [kn ? `ĐỊNH NGHĨA KHÁI NIỆM (danh mục): ${moTaKhaiNiem(kn)}` : '', tg ? `VỊ TRÍ TRÊN NGÔI NHÀ QUẢN TRỊ: ${tg.nhan}` : '', hm ? `HỆ THỐNG MẸ (bắt buộc nói tên): ${hm.he} (${hm.day_du}); vị trí của khái niệm: ${hm.vai}` : '',
    truyen.co_che ? `Ý NGHĨA ANH HẢI ĐÃ DUYỆT Ở C1: ${truyen.co_che}` : '', tt ? dongTrongTam(tt) : ''].filter(Boolean).join('\n')
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_CHAM_LB, `${nhuCau ? `PHIẾU: ${nhuCau}\n\n` : ''}KHÁI NIỆM: ${lb.khai_niem}\n${ngCanh}\n\nTRUYỆN:\n${truyen.ban_chu}\n\nLỜI BÌNH (đọc trong phim):\n${lb.van_ban}\nCâu hỏi: ${lb.hoi}\n\nỨNG DỤNG (bài đăng, tài liệu):\n${lb.ung_dung}\n${lb.lien_he}`, 'cham_loi_binh', s)
  return { ...(ket as { dat: boolean; nhan_xet: string }), usage }
}
