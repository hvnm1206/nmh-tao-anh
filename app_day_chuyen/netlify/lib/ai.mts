// Lõi AI của trạm 1–2, dùng chung cho hàm chạy nền. Luật là dữ liệu gửi kèm; không có danh sách từ hay ngoại lệ viết cứng.
import { KHO_TRUYEN } from '../../src/du_lieu/kho_truyen.ts'
import { knHieuLuc, vangCua } from '../../src/du_lieu/danh_sach_vang.ts'
import NGUYEN_VAN from './nguyen_van.json' with { type: 'json' }
type NV = { ten_goc: string; van?: string; wikisource?: string; tom_thuat?: boolean }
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
const nguyenVan = (id?: string) => { const v = id ? NV_MAP[id] : undefined; return v?.van ? `\nNGUYÊN VĂN BẢN GỐC ("${v.ten_goc}"), kể lại bám sát bản này${v.tom_thuat ? ' (đây là TÓM THUẬT cốt truyện vì truyện không có văn bản cố định hoặc dài cả quyển: giữ đúng cốt truyện, nhân vật, các sự việc và cách kết như tóm thuật; câu chữ kể tự do, không thêm sự việc)' : ''}${v.wikisource ? ' (chữ Hán; phần cuối "世間之人亦復如是…/凡夫…" là lời giảng đạo của kinh, KHÔNG kể lại)' : /[\u4e00-\u9fff]/.test(v.van) ? ' (chữ Hán cổ; kể lại bằng tiếng Việt dễ hiểu, giữ đúng tình tiết và cách kết)' : /[\u0400-\u04ff]/.test(v.van) ? ' (thơ ngụ ngôn tiếng Nga; kể lại bằng văn xuôi tiếng Việt, giữ đúng tình tiết và cách kết, BỎ các câu răn dạy của tác giả ở đầu hoặc cuối bài)' : ''}:\n${v.van}` : '' }
import { GIONG_NGU_NGON, TRUYEN_MAU_CHUYEN, LOI_BINH_MAU, bangLoaiChu } from '../../src/du_lieu/dna.ts'
import { dongLuat, luatLB, luatTR, LUAT as LUAT_DK, type Luat as LuatDK } from '../../src/du_lieu/luat.ts'
import SO from '../../src/du_lieu/so_lieu.json' with { type: 'json' }
import { vungTranhDocGoc, cauVungTranhGoc, vungNenDocGoc, cauVungNenGoc } from '../../src/du_lieu/khung_doc.ts' // 16/12: phim mới làm DỌC GỐC (khổ dọc, kín 9:16)
import { NHA, heMe, KHAI_NIEM, moTaKhaiNiem, tangCua, timKhaiNiem } from '../../src/du_lieu/khai_niem.ts'
import { MO_TA_GIONG_NOI, type GiongNoi } from '../../src/du_lieu/giong.ts'
export type Luat = { ma: string; noi_dung: string }
export type Phieu = { nhu_cau: string; nguoi_xem?: string; muc_dich?: string; nguon?: string; ghi_chu?: string; khai_niem?: string }
export type Truyen = { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string; ly_do_hop_chu_de?: string; khai_niem?: string; kho_id?: string }
export type Usage = { prompt_tokens: number; completion_tokens: number }

// 11/12: lệnh người viết và lệnh giám khảo SINH RA từ cùng bộ luật (src/du_lieu/luat.ts) và cùng ngữ cảnh — không bên nào có luật bên kia không biết.
const CHAM_TR = luatTR('cham')
export const HUONG_DAN_VIET = `Bạn là người KỂ LẠI truyện của IP "NMH Ngụ ngôn Quản trị". Truyện là truyện sưu tầm có bản gốc, anh Hải đã chọn từ danh sách vàng. Bạn kể lại bằng tiếng Việt theo ĐÚNG các luật dưới đây. Một giám khảo độc lập sẽ chấm từng luật ${CHAM_TR.map((l) => l.ma).join(', ')} với cùng đầu vào bạn có.

${GIONG_NGU_NGON}

${TRUYEN_MAU_CHUYEN}

LUẬT:
${dongLuat(luatTR('viet'))}

ban_chu: chỉ chứa truyện (các đoạn cách nhau một dòng trống; lời thoại mở bằng "— "). Không tiêu đề, không lời bình, không giải thích.
co_che: ý nghĩa của truyện vận vào quản lý, quản trị thế nào (cho người duyệt đọc, được dùng thuật ngữ).
ly_do_hop_chu_de: 1–2 câu vì sao truyện này hợp khái niệm của phiếu.`

export const HUONG_DAN_CHAM = `Bạn là giám khảo độc lập của IP "NMH Ngụ ngôn Quản trị". Bạn KHÔNG viết hay sửa truyện; bạn chấm bản KỂ LẠI một truyện sưu tầm, đối chiếu với bản gốc được cung cấp.

${GIONG_NGU_NGON}

${TRUYEN_MAU_CHUYEN}

LUẬT PHẢI CHẤM (đúng các luật người viết đã được dặn, không hơn không kém):
${dongLuat(CHAM_TR)}

Chấm TỪNG luật trên, đọc hiểu cả câu chứ không dò từ khóa: dat (true/false); bang_chung: trích NGUYÊN VĂN câu trong bản kể làm căn cứ; ly_do: 1–2 câu. Nghiêm như một biên tập viên văn học, nhưng chỉ theo đúng các luật trên.
diem_hay (1–10) là thang của TR-07; nhan_xet_hay: 2–3 câu nói thẳng chỗ hay, chỗ yếu so với bản gốc. nhan_xet: 1–3 câu.`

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
const dongKhaiNiem = (id?: string) => { const k = timKhaiNiem(id); return k ? `KHÁI NIỆM QUẢN TRỊ TẬP NÀY MUỐN NÓI (đã chọn ở phiếu; lời bình sẽ gọi tên, KHÔNG đưa vào truyện): ${moTaKhaiNiem(k)}` : '' }

// Ngữ cảnh truyện DÙNG CHUNG cho người viết và giám khảo (11/12): bản gốc, khái niệm, trọng tâm anh duyệt.
async function ngCanhTruyen(khoId?: string, khaiNiem?: string) {
  await napNguyenVan(khoId)
  const goc = khoId ? KHO_TRUYEN.find((k) => k.id === khoId) : undefined
  const vang = khoId ? vangCua(khoId) : undefined
  return [
    dongKhaiNiem(knHieuLuc(khaiNiem, khoId)),
    vang ? `TRỌNG TÂM ANH HẢI ĐÃ DUYỆT CHO TRUYỆN NÀY (luật TR-02): ${vang.vi_sao}` : 'TRỌNG TÂM: không có (TR-02 coi như đạt).',
    goc ? `BẢN GỐC (tóm tắt trong kho): ${JSON.stringify(goc)}` : '',
    nguyenVan(khoId),
    `BẢNG LOÀI (đặc tính nhận diện, chỉ để tham khảo): ${bangLoaiChu()}`,
  ].filter(Boolean).join('\n')
}

export async function vietTruyen(phieu: Phieu, _luat: Luat[] | undefined, gopY?: string, banTruoc?: string, yChon?: YTruyen, ghiChuY?: string) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [
    `PHIẾU ĐẶT PHIM: ${phieu.nhu_cau}${phieu.ghi_chu ? ` (ghi chú: ${phieu.ghi_chu})` : ''}`,
    await ngCanhTruyen(yChon?.kho_id, phieu.khai_niem),
    yChon ? `TRUYỆN ANH HẢI ĐÃ CHỌN: "${yChon.ten_tam}" — ${yChon.nguon}` : '',
    ghiChuY ? `GHI CHÚ CỦA ANH HẢI KHI CHỌN: ${ghiChuY}` : '',
    banTruoc ? `\nBẢN TRƯỚC (bị trả lại):\n${banTruoc}` : '',
    gopY ? `\nGÓP Ý PHẢI SỬA (viết lại cho đạt, giữ những gì đã tốt):\n${gopY}` : '',
  ].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['ten', 'chu_de', 'co_che', 'nguon', 'vai', 'ban_chu', 'ly_do_hop_chu_de'],
    properties: Object.fromEntries(['ten', 'chu_de', 'co_che', 'nguon', 'vai', 'ban_chu', 'ly_do_hop_chu_de'].map((k) => [k, { type: 'string' }])) }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_VIET, dauVao, 'truyen', s)
  return { truyen: ket as Truyen, usage, mo_hinh }
}

// Phiếu chấm có ĐÚNG một mục cho mỗi luật chấm (schema bắt buộc đủ mã) — giám khảo không thể bỏ sót hay thêm luật.
const phieuCham = (ds: LuatDK[]) => ({ type: 'object', additionalProperties: false, required: ds.map((l) => l.ma),
  properties: Object.fromEntries(ds.map((l) => [l.ma, { type: 'object', additionalProperties: false, required: ['dat', 'bang_chung', 'ly_do'], properties: { dat: { type: 'boolean' }, bang_chung: { type: 'string' }, ly_do: { type: 'string' } } }])) })
type MucCham = { ma: string; dat: boolean; bang_chung: string; ly_do: string }

export async function chamTruyen(truyen: Truyen, _luat?: Luat[], khoId?: string, _yLoai?: 'suu_tam' | 'sang_tac') {
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const soChu = truyen.ban_chu.trim().split(/\s+/).length
  const dauVao = [
    `TÊN TẬP: ${truyen.ten}`, `NGUỒN (khai báo): ${truyen.nguon}`, `VAI (khai báo): ${truyen.vai}`,
    await ngCanhTruyen(khoId, truyen.khai_niem),
    `DỮ KIỆN ĐO BẰNG MÃ: bản kể có ${soChu} chữ.`,
    '', 'BẢN KỂ LẠI CẦN CHẤM:', truyen.ban_chu,
  ].filter((x) => x !== '').join('\n')
  const s = { type: 'object', additionalProperties: false, required: ['cham', 'diem_hay', 'nhan_xet_hay', 'nhan_xet'], properties: {
    cham: phieuCham(CHAM_TR), diem_hay: { type: 'integer' }, nhan_xet_hay: { type: 'string' }, nhan_xet: { type: 'string' } } }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_CHAM, dauVao, 'cham_truyen', s)
  const r = ket as { cham: Record<string, Omit<MucCham, 'ma'>>; diem_hay: number; nhan_xet_hay: string; nhan_xet: string }
  const cham: MucCham[] = CHAM_TR.map((l) => ({ ma: l.ma, ...(r.cham[l.ma] ?? { dat: false, bang_chung: '', ly_do: 'Giám khảo không trả mục này' }) }))
  // TR-07 là thang điểm: mã quyết theo đúng ngưỡng, không phó mặc mô hình
  const tr07 = cham.find((c) => c.ma === 'TR-07'); if (tr07) { tr07.dat = r.diem_hay >= SO.truyen.diem_hay_toi_thieu; if (!tr07.dat) tr07.ly_do = `Độ hay ${r.diem_hay}/10 (cần ≥ ${SO.truyen.diem_hay_toi_thieu}): ${r.nhan_xet_hay}` }
  const ket_luan: 'dat' | 'truot' = cham.every((c) => c.dat) ? 'dat' : 'truot'
  // TR-02 trượt: truyện không mang trọng tâm — viết lại truyện sưu tầm không chữa được, dừng chờ anh (07/12, sau P-016)
  const tr02 = cham.find((c) => c.ma === 'TR-02'), dung = !!(khoId && vangCua(khoId) && tr02 && !tr02.dat)
  const nhan_xet = dung ? `Máy dừng chờ anh: truyện kể lại không thể hiện rõ trọng tâm "${vangCua(khoId!)!.vi_sao}" — ${tr02!.ly_do}. Viết lại truyện sưu tầm không chữa được lỗi này; anh chọn truyện khác hoặc đổi khái niệm. ${r.nhan_xet}` : r.nhan_xet
  return { cham, diem_hay: r.diem_hay, nhan_xet_hay: r.nhan_xet_hay, ket_luan, nhan_xet, dung, trong_tam_dat: !dung, trong_tam_ly_do: tr02?.ly_do ?? '', so_chu: soChu, usage, mo_hinh }
}

// ---------------- Trạm 3 · Phân cảnh ----------------
// GPT chỉ quyết phần cần đọc hiểu (chia câu, ai nói, cảnh tranh hay hoạt hình, biểu cảm, mô tả ảnh, thẻ quản trị).
// Bố trí vị trí, chiều cao, máy quay do mã tính theo Visual Bible v2; lời phải trùng nguyên văn bản chữ (mã kiểm PC-01).
const LUAT_PC = LUAT_DK.filter((l) => l.ma === 'PC-05' || l.ma === 'PC-06' || l.ma === 'PC-07' || l.ma === 'PC-08')
export const HUONG_DAN_PHAN_CANH = `Bạn là người phân cảnh của dự án "NMH Ngụ ngôn Quản trị" (hoạt hình phong cách HÌNH KHỐI màu trầm: mỗi nhân vật thu về một khối chủ đạo cường điệu đặc tính loài, mỗi cảnh một nền màu trầm, ánh sáng theo thời điểm của truyện, chỉ vẽ thứ truyện cần).
Chuyển bản chữ ĐÃ DUYỆT thành phân cảnh. Quy tắc:
1. Lời (loi): chia bản chữ thành từng câu hoặc cụm câu ngắn để đọc, theo đúng thứ tự, GIỮ NGUYÊN VĂN từng chữ, không thêm, không bớt, không sửa. Lời thoại (mở bằng dấu gạch "–" hoặc "—", ở đầu dòng hay ngay sau dấu hai chấm) bỏ dấu gạch đó và gán ai = mã nhân vật nói; lời kể gán ai = "ke". Câu chốt cuối truyện là lời kể.
2. Cảnh (canh): mỗi cảnh gồm 1–3 lời liền nhau. Cảnh có lời thoại hoặc khoảnh khắc cảm xúc của nhân vật → kieu "nv" (nhân vật đứng trên nền, mấp máy miệng, đổi nét mặt). Các cảnh còn lại → kieu "tranh" (một bức tranh kể chuyện, máy quay trượt chậm). Ngoài cảnh đầu (luật PC-07: luôn là "nv" có nhân vật mà lời đầu tiên nói đến), ưu tiên kể bằng tranh; chỉ dùng "nv" khi cần thần thái.
3. Cảnh "nv": chọn nền trong danh sách bối cảnh, danh sách nhân vật có mặt (tối đa 4) kèm biểu cảm. Cảnh "tranh": viết mo_ta_anh bằng TIẾNG ANH, tả MỘT cảnh duy nhất trọn khung hình KHỔ DỌC 2:3 (luật PC-06: mọi nhân vật và chủ thể nằm TRỌN trong vùng thấy được trên điện thoại — chừa trống ${vungTranhDocGoc().le}% bề ngang mỗi bên, ${vungTranhDocGoc().tren}% phía trên; dưới ${vungTranhDocGoc().dat}% chiều cao không đặt nhân vật hay vật quan trọng vì phụ đề và nút Facebook nằm đó, nhưng cảnh vẫn kéo dài tự nhiên xuống mép dưới bằng cùng lối khối màu phẳng đơn giản, không thành dải một màu trống; số tính chính xác từ khung phim), bối cảnh tự nhiên đúng vùng miền của truyện gốc (không văn phòng, không thành phố hiện đại) (không chia ô, không lưới, không khung viền, không phải trang truyện tranh — đừng dùng các từ panel/comic page/diptych/split), bố cục, hành động, nhân vật nào có mặt (ghi mã nhân vật vào nv_trong_tranh); KHÔNG tả ánh sáng, giờ, nắng, bóng râm, bóng lá hay màu nền trong mo_ta_anh — máy tự thêm câu ánh sáng chuẩn theo trường anh_sang (luật 5b); không có chữ trong tranh. Nhiều cá thể cùng một loài trong tranh: tất cả giữ đúng thiết kế của ảnh tham chiếu loài đó (cùng giới, cùng dáng, cùng nét mặt), chỉ khác nhau một chi tiết tự nhiên nhỏ (cỡ, vết lông). Đàn/bầy làm nền vẽ thẳng trong tranh, không cần mã nhân vật. PHƯƠNG HƯỚNG THEO KHUNG HÌNH: khi chi tiết truyện phụ thuộc phía (mắt/bên nào, quay về đâu, cái gì ở bên nào), tả theo con mắt NGƯỜI XEM, không theo trái/phải của nhân vật: nói rõ cái gì ở TIỀN CẢNH (sát người xem), cái gì ở HẬU CẢNH, bên trái hay phải khung, và mắt/bên thân nào người xem nhìn thấy. Phải khớp hướng mặt của ảnh nhân vật: nhân vật quay mặt sang TRÁI khung thì người xem thấy nửa thân TRÁI của nó (nửa phải bị che, hướng về hậu cảnh); quay sang PHẢI thì thấy nửa thân PHẢI. Vì vậy thứ mà nửa thân nhìn thấy được hướng tới phải đặt ở TIỀN CẢNH, thứ mà nửa bị che hướng tới đặt ở HẬU CẢNH.
4. Nhân vật (nhan_vat): chỉ những vai có thoại hoặc cần thần thái. Mã ngắn không dấu (ví dụ "vet", "vet_dau_dan"). Mô tả hình bằng tiếng Anh theo Chuẩn 1.1: loài vật vẽ TỰ NHIÊN đúng loài (đúng hình dáng, tư thế, không quần áo, không đồ vật của người, không đứng hai chân như người trừ loài vốn thế), nhân vật vẽ theo lối HÌNH KHỐI: mô_ta_hinh ghi rõ MỘT khối chủ đạo cường điệu đặc tính loài (ví dụ trâu: thân là một khối nặng tròn, sừng cong quá khổ; bò: thân dài thấp, hông nhô, chân mảnh), một màu thân SÁNG hơn hẳn nền (kem, trắng ngà, be đá nhạt, xám nhạt, vàng đất rất nhạt; không dùng vàng đất đậm, nâu, xám đen, đen cho thân — nhân vật phải sáng gấp ít nhất 3 lần phần nền sau lưng, luật HI-02; màu đậm chỉ cho chi tiết nhỏ, áo quần), chân ngắn đơn giản, mắt chấm; nét nhận diện nằm ở khối và dáng (sừng, tai, đuôi, mỏ, bờm, cỡ); nếu trong truyện nhân vật luôn đi cùng một vật (kéo xe, gánh, cõng) thì tả vật đó ngay trong mô_ta_hinh để vẽ chung một ảnh; mô_ta_hinh tả ĐÚNG MỘT con trong MỘT tư thế (không tả hai tư thế, không 'tư thế mẫu… còn khi… thì…' — ảnh sẽ vẽ ra hai con); nếu truyện cần tư thế khác (nằm, ngồi, gục) thì đặt thành một biểu cảm riêng có tên nói rõ tư thế (ví dụ nam_guc); nét nhận diện quan trọng với cốt truyện (mắt chột, chân què) phải nằm trong mô_ta_hinh và giữ ở mọi biểu cảm; người mặc trang phục theo thời và nơi của truyện gốc; hướng mặt; cỡ (lon/vua/nho); danh sách biểu cảm cần dùng (luôn có "thuong"); giọng nói (giong_noi) theo mô tả: ` + MO_TA_GIONG_NOI + `
5. Bối cảnh (boi_canh): nền cho cảnh "nv", tả bằng tiếng Anh, không có nhân vật, chừa chỗ đứng trống ở giữa; đồ vật và cảnh vật truyện cần (cây, cột, chuồng, nhà…) đặt TRONG ${vungNenDocGoc().ngang}% bề ngang ở giữa và trên mặt đất (nền vẽ khổ dọc; mặt đất nhân vật đứng ở khoảng ${vungNenDocGoc().dat}% chiều cao, phía dưới cảnh kéo dài tự nhiên bằng cùng lối khối màu phẳng đơn giản, không đặt đồ vật vì phụ đề nằm đó — số tính chính xác từ khung phim); nếu truyện phụ thuộc phương hướng thì bố trí tiền cảnh/hậu cảnh theo đúng quy tắc phương hướng ở mục 3.
5b. ÁNH SÁNG, MÀU NỀN VÀ ĐIỂM NHẤN (27/12, anh Hải: độ sáng phải ổn định giữa các phim): mỗi cảnh tranh và mỗi bối cảnh ghi anh_sang = thời điểm truyện diễn ra ở cảnh đó: "ngay" (ban ngày), "chieu" (chiều muộn, hoàng hôn) hoặc "dem" (ban đêm). Chọn theo truyện (truyện nói đêm, tối, trăng, đèn thì "dem"; nói chiều, hoàng hôn thì "chieu"; còn lại "ngay"), KHÔNG chọn theo cảm xúc: cảnh căng thẳng hay buồn vẫn giữ ánh sáng của thời điểm đó. Các cảnh liền nhau cùng thời điểm thì cùng anh_sang. Máy tự thêm câu ánh sáng chuẩn; mo_ta_anh và mô tả bối cảnh không tả ánh sáng, bóng râm hay màu nền. Nhân vật sáng hơn nền rõ rệt, không để vật sẫm trên nền sẫm. Chỉ vẽ những thứ truyện cần, ít đồ vật, không đám đông, không chi tiết trang trí. Nhân vật và đồ vật chính đặt trong vùng giữa khung, cách xa cả bốn mép. Chọn MỘT đồ vật mang bài học của truyện (thứ mà kết cục xoay quanh nó) và làm nó nổi bằng MÀU ẤM ĐẬM nhất cảnh và vị trí dễ thấy; KHÔNG làm tối hay làm mờ phần còn lại của cảnh để nó nổi.
6. Hiệu ứng nhẹ cho mỗi cảnh, chọn từ: mua_nhe, mua, la, la_vang, bui, gio_bui, ruoi, nang, nong, reo (0–2 cái, hợp cảnh; reo = cả cảnh nảy theo nhịp khi đám đông hò reo, nhảy múa).
6b. ĐỘNG TÁC (phim phải động, máy vẽ động tác bằng mã nên KHÔNG tốn thêm ảnh): cảnh "nv" nên có 2 nhân vật trở lên khi truyện có người nghe (người nghe tự quay mặt về người nói). Với mỗi nhân vật trong cảnh "nv", ghi dong = danh sách động tác đúng với hành động trong lời kể và cảm xúc của câu: dung_len (đứng dậy), buoc_toi (bước lên), vao_trai/vao_phai (đi vào từ mép trái/phải khung), ra_trai/ra_phai (đi ra), gat_dau, lac_dau, giat_minh, nhay (vui, hăng hái), cui (cúi, buồn, khúm núm), run (sợ). Mỗi động tác gắn với một lời (luc = mã lời trong cảnh đó) và tre = số giây so với lúc câu đó bắt đầu (âm: trước câu; ví dụ lời kể "X đứng dậy nói" thì X dung_len ở câu đó, tre khoảng 1–2). Mỗi cảnh "nv" có ít nhất 1 động tác; không nhồi quá 3 động tác cho một nhân vật trong một cảnh. Không bịa hành động trái với truyện.
7. Phần lời bình cuối phim (the): máy tự chép nguyên văn từ LỜI BÌNH đã duyệt; trường the chỉ cần điền tạm (nhom = "LỜI BÌNH", các trường khác để chuỗi ngắn).
8. NGÂN SÁCH ẢNH (mỗi tập tối đa 1 USD; số ảnh mới tối đa được ghi trong đầu vào). Cách máy đếm ảnh mới: nhân vật có sẵn trong thư viện không tốn ảnh; mỗi nhân vật MỚI tốn 1 ảnh gốc, +1 ảnh chớp mắt nếu đứng trong cảnh "nv", +1 ảnh cho mỗi biểu cảm khác "thuong"; nhân vật có thoại tốn thêm 1 ảnh miệng mở cho MỖI biểu cảm; mỗi bối cảnh 1 ảnh; mỗi cảnh tranh 1 ảnh. Để vừa ngân sách: giữ ít biểu cảm (thường 1–2 cho vai chính, chỉ "thuong" cho vai phụ), dùng lại bối cảnh, nhân vật chỉ thoáng qua thì vẽ thẳng trong tranh thay vì làm nhân vật riêng, gộp các lời liền mạch vào cùng một cảnh.
9. LUẬT PHÂN CẢNH (một nguồn, src/du_lieu/luat.ts):
${dongLuat(LUAT_PC)}`

export type PhanCanh = {
  loi: { ma: string; ai: string; chu: string }[]
  canh: { kieu: 'tranh' | 'nv'; loi: string[]; nen: string; mo_ta_anh: string; anh_sang?: AnhSang; nv_trong_tranh: string[]; nv: { id: string; bieu: string; dong: { luc: string; kieu: string; tre: number }[] }[]; hieu_ung: string[] }[]
  nhan_vat: { id: string; loai: string; mo_ta_hinh: string; huong: 'trai' | 'phai'; co: 'lon' | 'vua' | 'nho'; bieu_cam: string[]; giong_noi: GiongNoi }[]
  boi_canh: { ten: string; mo_ta: string; anh_sang?: AnhSang }[]
  moc: string
  the: { nhom: string; tieu_de: string; doan: string; lien_he: string; hoi: string; khai_niem?: string; ban_do?: { vi: string; nhan: string; nha: { ma: string; khu: string; ten: string }[]; he?: string; kho?: Record<string, { id: string; co: boolean; hien: boolean }[]> } }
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
    canh: arr(o({ kieu: { type: 'string', enum: ['tranh', 'nv'] }, loi: arr(str), nen: str, mo_ta_anh: str, anh_sang: { type: 'string', enum: ['ngay', 'chieu', 'dem'] }, nv_trong_tranh: arr(str), nv: arr(o({ id: str, bieu: str, dong: arr(o({ luc: str, kieu: { type: 'string', enum: ['dung_len','buoc_toi','vao_trai','vao_phai','ra_trai','ra_phai','gat_dau','lac_dau','giat_minh','nhay','cui','run'] }, tre: { type: 'number' } })) })), hieu_ung: arr({ type: 'string', enum: ['mua_nhe', 'mua', 'la', 'la_vang', 'bui', 'gio_bui', 'ruoi', 'nang', 'nong', 'reo'] }) })),
    nhan_vat: arr(o({ id: str, loai: str, mo_ta_hinh: str, huong: { type: 'string', enum: ['trai', 'phai'] }, co: { type: 'string', enum: ['lon', 'vua', 'nho'] }, bieu_cam: arr(str), giong_noi: o({ gioi: { type: 'string', enum: ['nam', 'nu'] }, tuoi: { type: 'string', enum: ['tre_con', 'thanh_nien', 'trung_nien', 'gia'] }, chat: { type: 'string', enum: ['tram_am', 'tuoi_sang', 'manh_me', 'diu_dang', 'soi_noi', 'tu_tin'] } }) })),
    boi_canh: arr(o({ ten: str, mo_ta: str, anh_sang: { type: 'string', enum: ['ngay', 'chieu', 'dem'] } })),
    moc: str,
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
export function kiemCauTruc(pc: PhanCanh, ten = '') {
  const loi: string[] = []
  const nMoc = (pc.moc ?? '').trim().split(/\s+/).filter(Boolean).length
  if (nMoc === 0 || nMoc > SO.phim.moc_chu_toi_da) loi.push(`PC-05: câu móc ${nMoc} chữ, cần 1–${SO.phim.moc_chu_toi_da} chữ`)
  const bo = (x: string) => x.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  if (nMoc && ten && bo(pc.moc) === bo(ten)) loi.push('PC-05: câu móc trùng nguyên văn tên truyện')
  const maLoi = new Set(pc.loi.map((l) => l.ma))
  const daDung = pc.canh.flatMap((c) => c.loi)
  if (daDung.join() !== pc.loi.map((l) => l.ma).join()) loi.push('Cảnh phải dùng hết lời, đúng thứ tự, mỗi lời một lần')
  for (const c of pc.canh) for (const m of c.loi) if (!maLoi.has(m)) loi.push(`Cảnh dùng mã lời không có: ${m}`)
  const maNv = new Set(pc.nhan_vat.map((n) => n.id))
  for (const l of pc.loi) if (l.ai !== 'ke' && !maNv.has(l.ai)) loi.push(`Lời ${l.ma} của "${l.ai}" nhưng không có trong danh sách nhân vật`)
  if (pc.canh[0] && pc.canh[0].kieu !== 'nv') loi.push('PC-07: cảnh đầu phải là cảnh nhân vật ("nv") có nhân vật mà lời đầu tiên nói đến, không mở phim bằng tranh')
  { // PC-08 (14/12): nhân vật đầu tiên của cảnh đầu động ngay ở lời đầu tiên — hình có chuyển động khi câu móc hiện
    const c0 = pc.canh[0], l0 = c0?.loi[0], n0 = c0?.kieu === 'nv' ? c0.nv[0] : undefined
    // lời đầu là lời thoại thì người nói chính là nhân vật lời đầu nói đến → mã so được; lời kể thì người phân cảnh xác định
    const ai0 = pc.loi.find((l) => l.ma === l0)?.ai
    if (c0?.kieu === 'nv' && n0 && ai0 && ai0 !== 'ke' && n0.id !== ai0) loi.push(`PC-07/PC-08: lời đầu tiên ${l0} là lời của "${ai0}" nên "${ai0}" phải ghi đầu tiên trong cảnh đầu (đang là "${n0.id}")`)
    if (c0?.kieu === 'nv' && !(n0 && l0 && (n0.dong ?? []).some((d) => d.luc === l0 && d.tre >= 0 && d.tre <= SO.phim.dong_dau_tre_toi_da && SO.phim.dong_dau_cho_phep.includes(d.kieu))))
      loi.push(`PC-08: nhân vật mà lời đầu tiên nói đến (ghi đầu tiên trong cảnh đầu) phải có một động tác mốc ở lời đầu tiên ${l0 ?? ''}, trễ từ 0 đến ${SO.phim.dong_dau_tre_toi_da} giây, động tác tại chỗ (${SO.phim.dong_dau_cho_phep.join(', ')})`)
  }
  for (const c of pc.canh) {
    if (c.kieu === 'tranh' && c.loi.some((m) => pc.loi.find((l) => l.ma === m)?.ai !== 'ke')) loi.push(`PC-02: cảnh tranh chứa lời thoại (${c.loi.join(',')}) — lời thoại phải ở cảnh nhân vật`)
    if (c.kieu === 'nv' && c.nv.length === 0) loi.push('Cảnh nhân vật không có nhân vật')
    if (c.kieu === 'nv' && c.nv.length > 4) loi.push('Cảnh nhân vật quá 4 vai')
  }
  return loi
}

// ---------------- Đổi phân cảnh → kich_ban.json (máy dựng may_2d) + spec.json (trạm 4 vẽ ảnh) ----------------
// Chuẩn 1.1 mục 2 — câu phong cách đã chốt theo ảnh mẫu phim/THU-TN-01 (anh Hải 04/12 23:32): loài vật tự nhiên, người theo thời và nơi của truyện gốc
// 11/12/2026 09:51 anh Hải gõ "Deploy": đổi sang phong cách HÌNH KHỐI màu trầm, nền sẫm — đã thử thật ở phim/THU-HK-HXB ("Hai xe bí"). Thay "Đèn kéo quân" (phim/THU-DKQ-01).
const PHONG_CACH = "Bold shape-language character animation style for adult viewers. Each animal is reduced to ONE dominant signature shape that exaggerates its species trait, with simple short legs, small dot eyes and expressive brows; the character reads instantly from its silhouette. Humans, if any, are simplified the same way and wear clothing of the story's time and place. Flat colors with a subtle hand-printed paper texture, no outlines, no gradients, no realism, no fine detail. Characters' bodies in LIGHT muted tones (off-white, pale cream, light stone beige, pale grey, very light ochre); darker muted tones (slate, terracotta, sage) only for small details and clothing accents. Each scene has ONE calm, muted, solid background color at a MEDIUM-DARK value (never black, never deep murky purple or wine, never pale or washed out), lit by the scene's stated light; THREE FIXED VALUE ZONES: the background directly behind the characters is medium-dark; the ground in front, from the standing line down to the bottom edge, is medium-light and fills the lower part of the picture; characters are LIGHT, clearly lighter than the background behind them, never a dark character on a dark ground, so the image stays clear and readable on a small phone screen after social-media compression. Even light over the whole picture: no shade patterns, no dappled leaf shadows, no dark vignette, no murky haze. Only the few props the story needs, on a simple ground plane. Keep every character and key object inside the central area of the frame with a clear margin from all four edges. Meaning comes from body language and action. Animals are their real species in natural posture, no clothes. No text, no letters, no logo, no watermark, not 3D, not a photo."
// 27/12 anh Hải (phim "Vua và con khỉ" tối, xỉn hơn hẳn phim khác): ánh sáng theo THỜI ĐIỂM truyện (anh_sang trong phân cảnh), câu cố định — GPT không tự tả ánh sáng.
// Gốc lỗi cũ: nền "deep dark" + "chỉ một vật sáng nhất" + đổi màu nền theo cảm xúc + ánh sáng tự do → độ sáng phim phụ thuộc cỡ vật và ánh sáng GPT tự chọn.
export type AnhSang = 'ngay' | 'chieu' | 'dem'
export const ANH_SANG: Record<AnhSang, string> = {
  ngay: 'LIGHT: clear even daylight over the whole scene; the background behind the characters a calm muted medium-dark color; the ground in front, from the standing line down to the bottom edge, in soft medium-light daylight tones; characters light and clearly readable; no shade patterns, no dappled leaf shadows, no dark corners.',
  chieu: 'LIGHT: warm late-afternoon light over the whole scene; the background behind the characters a calm muted medium-dark warm color; the ground in front, from the standing line down to the bottom edge, in warm medium-light tones; characters light and clearly readable; no long dark shadows, no dappled leaf shadows, no dark corners.',
  dem: 'LIGHT: readable night; the background behind the characters a calm medium-dark night blue (not black); soft moonlight or lamplight falls evenly on the characters and on the ground in front, which stays in medium moonlit tones down to the bottom edge, so shapes, faces and colors stay clearly visible; characters light; no pitch-dark areas, no murky haze.',
}
const cauAnhSang = (a?: string) => ANH_SANG[(a as AnhSang) in ANH_SANG ? (a as AnhSang) : 'ngay']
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
      anhCanh.push({ ten: tenAnh, size: SO.hinh.kho_tranh_doc, background: 'opaque', ...(tu.length ? { tu } : {}), prompt: `Single full-frame illustration of one continuous scene (no panels, no grid, no borders, no split screen); ${cauVungTranhGoc()}. ${c.mo_ta_anh} ${cauAnhSang(c.anh_sang)}${tu.length ? ' Same character design as the reference images; several animals of one species all keep that exact design, differing only in size or a small natural marking.' : ''}` })
      return { kieu: 'tranh', anh: tenAnh, anh_sang: c.anh_sang ?? 'ngay', loi: maLoi, may: MAY_MAU[soTranh++ % MAY_MAU.length], hieu_ung: c.hieu_ung, nv_trong_tranh: c.nv_trong_tranh.filter((id) => nv[id]) }
    }
    const xs = X_THEO_SO[Math.min(c.nv.length, 4)]
    return { kieu: 'nv', nen: c.nen, loi: maLoi, nv: c.nv.slice(0, 4).map((n, k) => ({ id: n.id, x: xs[k], h: hNv[n.id] ?? 600, huong: huongNv[n.id] ?? 'trai', dong: (n.dong || []).filter((d) => c.loi.includes(d.luc) && DONG_TAC.includes(d.kieu)).slice(0, 3).map((d) => ({ luc: doiMa[d.luc], kieu: d.kieu, tre: Math.max(-1.5, Math.min(4, Number(d.tre) || 0)) })), ...(n.bieu && n.bieu !== 'thuong' && nv[n.id]?.[n.bieu] ? { bieu: n.bieu } : {}) })), hieu_ung: c.hieu_ung }
  })
  const kichBan = { ten, kho_doc: true, toc_do: 1, moc: (pc.moc ?? '').trim(), nv, loi, canh, the: { ...pc.the, loi: [] as string[] } }
  const boiCanh = pc.boi_canh.map((b) => ({ ten: b.ten, size: SO.hinh.kho_nen_doc, background: 'opaque', anh_sang: b.anh_sang ?? 'ngay', prompt: `Background scene only, no characters: ${b.mo_ta} ${cauAnhSang(b.anh_sang)} One calm solid background color, a simple flat standing surface, only the few props the story needs; ${cauVungNenGoc()}.` }))
  const spec = { phong_cach: PHONG_CACH, chep_tu_tap_2d_ho: Array.from(new Set(chep)), anh: [...anhNhanVatMoi, ...boiCanh, ...anhCanh] }
  // PC-06 (mã): mọi cảnh tranh trong spec phải đúng khổ tranh của so_lieu
  const saiKho = spec.anh.filter((a: any) => kichBan.canh.some((c: any) => c.kieu === 'tranh' && c.anh === a.ten) && a.size !== SO.hinh.kho_tranh_doc).map((a: any) => a.ten)
  if (saiKho.length) throw new Error(`PC-06: tranh sai khổ ${saiKho.join(', ')}`)
  return { kich_ban: kichBan, spec, nhan_vat: pc.nhan_vat }
}

// ---------------- Lời bình (sau C1) ----------------
// 11/12 (anh Hải duyệt Q1): phần đọc làm 3 việc; 17/12: còn 2 câu — quy luật chung → tên khái niệm + hệ thống mẹ; câu chạm việc thật chuyển sang bài đăng (LB-05, LB-08).
// "Kinh nghiệm → nguyên lý" và vị trí Ngôi nhà quản trị chuyển sang phần bài đăng (ung_dung) và hình Ngôi nhà trong phim.
// Người viết và giám khảo nhận CÙNG bộ luật LB và CÙNG ngữ cảnh (ngCanhLoiBinh).
const CHAM_LB = luatLB('cham')
export const HUONG_DAN_LOI_BINH = `Bạn là người viết LỜI BÌNH của IP "NMH Ngụ ngôn Quản trị". Người xem là chủ, quản lý doanh nghiệp Việt, xem để suy ngẫm. Truyện đã được anh Hải duyệt; KHÔNG sửa truyện.
Viết theo ĐÚNG các luật dưới đây. Một giám khảo độc lập sẽ chấm từng luật ${CHAM_LB.map((l) => l.ma).join(', ')} với cùng đầu vào bạn có.

${LOI_BINH_MAU}

LUẬT:
${dongLuat(luatLB('viet'))}

Trường: van_ban = phần đọc trong phim; hoi = câu hỏi cuối (chuỗi rỗng nếu không cần); khai_niem = tên khái niệm đúng như danh mục; ung_dung = phần bài đăng (LB-08); lien_he = chuỗi rỗng (máy tự ghi).`

export const HUONG_DAN_CHAM_LB = `Bạn là giám khảo LỜI BÌNH của IP "NMH Ngụ ngôn Quản trị". Chấm nghiêm như biên tập viên, nhưng chỉ theo đúng các luật dưới đây (đúng các luật người viết đã được dặn). Lời bình linh hoạt: không trừ điểm vì cách nói khác lời bình mẫu.

${LOI_BINH_MAU}

LUẬT PHẢI CHẤM:
${dongLuat(CHAM_LB)}

Phần đọc trong phim = van_ban + hoi. Phần ung_dung chỉ chấm theo LB-08. Với từng luật: dat, bang_chung (trích nguyên văn câu của lời bình), ly_do (1–2 câu; nếu trượt thì nói sửa thế nào). nhan_xet: 2–3 câu chỉ thẳng chỗ cần sửa.`

export type LoiBinh = { van_ban: string; hoi: string; khai_niem: string; ung_dung: string; lien_he: string }
const demChu = (x: string) => (x ?? '').trim().split(/\s+/).filter(Boolean).length

// Mã kiểm lời bình (LB-04, LB-07): con số lấy từ so_lieu.json
export function kiemLoiBinh(lb: LoiBinh, nganSach?: number): string[] {
  const nho = (x: string) => (x ?? '').normalize('NFC').toLowerCase()
  const L = SO.loi_binh, loi: string[] = []; const n = demChu(lb.van_ban), h = demChu(lb.hoi)
  if (n < L.chu_toi_thieu || n > L.chu_toi_da) loi.push(`LB-07: phần đọc trong phim ${n} chữ, cần ${L.chu_toi_thieu}–${L.chu_toi_da} chữ`)
  const kn = (lb.khai_niem ?? '').trim()
  if (!kn) loi.push('LB-04: thiếu tên khái niệm quản trị (khai_niem)')
  else if (!nho(lb.van_ban).includes(nho(kn))) loi.push(`LB-04: phần đọc phải nói nguyên văn tên khái niệm "${kn}"`)
  const hm = heMe(KHAI_NIEM.find((k) => nho(k.ten) === nho(kn))?.id)
  if (hm && !nho(lb.van_ban).includes(nho(hm.he))) loi.push(`LB-04: phần đọc phải nói tên hệ thống mẹ "${hm.he}" và cho thấy "${kn}" là một phần của hệ thống đó`)
  if (h > L.hoi_chu_toi_da) loi.push(`LB-07: câu hỏi cuối ${h} chữ, cần ≤ ${L.hoi_chu_toi_da} chữ hoặc bỏ`)
  if (nganSach != null && n + h > nganSach) loi.push(`LB-07: phần đọc + câu hỏi ${n + h} chữ, vượt ngân sách ${nganSach} chữ của phim này (để cả phim ≤ ${SO.phim.giay_uoc_toi_da} giây) — rút gọn hoặc bỏ câu hỏi`)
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

// 07/12 (P-016): lời bình chỉ giải nghĩa phần của khái niệm mà truyện thật sự thể hiện — lấy từ danh sách vàng anh đã duyệt.
export const trongTamCua = (truyen: Truyen) => vangCua(truyen.kho_id)?.vi_sao

// Ngữ cảnh lời bình DÙNG CHUNG cho người viết và giám khảo (11/12; trước đó giám khảo thiếu ngữ cảnh → P-025 trượt oan 3 lần)
export function ngCanhLoiBinh(truyen: Truyen, nhuCau: string, khaiNiemId?: string) {
  const kn = timKhaiNiem(knHieuLuc(khaiNiemId, truyen.kho_id)), tt = trongTamCua(truyen), hm = heMe(kn?.id), tg = tangCua(kn?.id)
  const dong = [
    nhuCau ? `PHIẾU ĐẶT PHIM: ${nhuCau}` : '',
    kn ? `KHÁI NIỆM (gọi nguyên văn "${kn.ten}" — LB-04): ${moTaKhaiNiem(kn)}` : 'KHÁI NIỆM: phiếu không chọn.',
    hm ? `HỆ THỐNG MẸ (gọi tên "${hm.he}" — LB-04): ${hm.he} (${hm.day_du}); vị trí của khái niệm: ${hm.vai}.` : 'HỆ THỐNG MẸ: không có.',
    tt ? `TRỌNG TÂM (phần khái niệm mà truyện thể hiện, anh Hải duyệt — LB-04 chỉ giải nghĩa phần này): ${tt}` : '',
    tg ? `VỊ TRÍ TRÊN NGÔI NHÀ QUẢN TRỊ (dùng cho ung_dung — LB-08): ${tg.nhan}; câu hỏi: ${tg.hoi}; dấu hiệu doanh nghiệp yếu ở đây: ${tg.yeu}.` : '',
    truyen.co_che ? `Ý NGHĨA ANH HẢI ĐÃ DUYỆT Ở C1: ${truyen.co_che}` : '',
    '', `TRUYỆN ĐÃ DUYỆT — ${truyen.ten} (${truyen.nguon}):`, truyen.ban_chu,
  ].filter((x) => x !== '').join('\n')
  return { dong, kn, hm }
}

export async function vietLoiBinh(truyen: Truyen, nhuCau: string, gopY?: string, khaiNiemId?: string, nganSach?: number) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const { dong, kn, hm } = ngCanhLoiBinh(truyen, nhuCau, khaiNiemId)
  const dauVao = dong + (nganSach != null ? `\n\nNGÂN SÁCH CHỮ (LB-07, mã tính từ độ dài truyện): phần đọc + câu hỏi tổng tối đa ${nganSach} chữ.` : '') + (gopY ? `\n\nLẦN TRƯỚC CHƯA ĐẠT, PHẢI SỬA:\n${gopY}` : '')
  const s = { type: 'object', additionalProperties: false, required: ['van_ban', 'hoi', 'khai_niem', 'ung_dung', 'lien_he'], properties: { van_ban: { type: 'string' }, hoi: { type: 'string' }, khai_niem: { type: 'string' }, ung_dung: { type: 'string' }, lien_he: { type: 'string' } } }
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_LOI_BINH, dauVao, 'loi_binh', s)
  const lb = ket as LoiBinh
  if (kn) { lb.khai_niem = kn.ten; lb.lien_he = `Liên hệ quản trị: ${kn.ten}${hm ? ` · ${hm.vai === 'hệ thống' ? 'hệ thống' : hm.vai + ' của'} ${hm.he} (${hm.day_du})` : ''} — ${kn.goc}` } // tên và nguồn tra cứu lấy từ danh mục, không để máy tự đặt
  return { lb, usage }
}

export async function chamLoiBinh(truyen: Truyen, lb: LoiBinh, nhuCau?: string, khaiNiemId?: string) {
  const moHinh = Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol'
  const { dong } = ngCanhLoiBinh(truyen, nhuCau ?? '', khaiNiemId)
  const s = { type: 'object', additionalProperties: false, required: ['cham', 'nhan_xet'], properties: { cham: phieuCham(CHAM_LB), nhan_xet: { type: 'string' } } }
  const { ket, usage } = await goiGpt(moHinh, HUONG_DAN_CHAM_LB, `${dong}\n\nLỜI BÌNH CẦN CHẤM:\nvan_ban (đọc trong phim): ${lb.van_ban}\nhoi: ${lb.hoi}\nung_dung (bài đăng): ${lb.ung_dung}`, 'cham_loi_binh', s)
  const r = ket as { cham: Record<string, Omit<MucCham, 'ma'>>; nhan_xet: string }
  const cham: MucCham[] = CHAM_LB.map((l) => ({ ma: l.ma, ...(r.cham[l.ma] ?? { dat: false, bang_chung: '', ly_do: 'Giám khảo không trả mục này' }) }))
  const truot = cham.filter((c) => !c.dat)
  return { dat: truot.length === 0, cham, nhan_xet: [r.nhan_xet, ...truot.map((c) => `${c.ma}: ${c.ly_do}`)].join(' '), usage }
}
