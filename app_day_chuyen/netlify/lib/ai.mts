// Lõi AI của trạm 1–2, dùng chung cho hàm chạy nền. Luật là dữ liệu gửi kèm; không có danh sách từ hay ngoại lệ viết cứng.
export type Luat = { ma: string; noi_dung: string }
export type Phieu = { nhu_cau: string; nguoi_xem?: string; muc_dich?: string; nguon?: string; ghi_chu?: string }
export type Truyen = { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string; ly_do_hop_chu_de?: string }
export type Usage = { prompt_tokens: number; completion_tokens: number }

const HUONG_DAN_VIET = `Bạn là người viết ngụ ngôn của dự án "NMH Ngụ ngôn Quản trị": IP dùng truyện ngụ ngôn loài vật để chuyển tải kiến thức quản trị cho người quản lý trưởng thành.
Nhiệm vụ: từ nhu cầu của người đặt phim, (1) xác định chủ đề quản trị trọng tâm và cơ chế cốt lõi của nó (nhân quả thật, có cơ sở); (2) tìm trong kho ngụ ngôn gốc thuộc phạm vi công cộng của thế giới (Aesop, La Fontaine, Krylov, Panchatantra, Jataka, ngụ ngôn Trung Hoa cổ, ngụ ngôn dân gian Việt Nam…) một truyện thể hiện ĐÚNG cơ chế đó; nếu không có truyện thật sự khớp thì sáng tác mới; (3) viết bản chữ.
Bản chữ là ngụ ngôn thuần: chuyện muôn loài, hình ảnh tự nhiên, lời kể giản dị. Không dùng ngôn ngữ chuyên môn quản lý, quản trị ở bất cứ đâu trong truyện; để chính diễn biến và cấu trúc truyện nói lên ý quản trị. Truyện sưu tầm phải kể lại bằng lời mới, ghi nguồn cụ thể (tác giả/tuyển tập, số hiệu như Perry Index nếu có); đổi nhân vật người thành loài vật thì ghi "phỏng theo".
Vai chọn từ bảng 20 loài; đặc trưng và điểm mù của loài phải phục vụ cơ chế của truyện.
Tuân thủ toàn bộ bộ luật được cung cấp. Đây là luật bắt buộc; một giám khảo độc lập sẽ chấm từng điều.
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
Cuối cùng cho ket_luan: "dat" nếu mọi điều luật đạt, ngược lại "truot", và nhan_xet: 1–3 câu tổng quát.`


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

export async function vietTruyen(phieu: Phieu, luat: Luat[], gopY?: string, banTruoc?: string) {
  const moHinh = Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol'
  const dauVao = [
    'PHIẾU ĐẶT PHIM:',
    `- Nhu cầu: ${phieu.nhu_cau}`,
    `- Người xem: ${phieu.nguoi_xem || 'Quản lý'}`,
    `- Dùng để: ${phieu.muc_dich || 'Đào tạo'}`,
    `- Nguồn truyện mong muốn: ${phieu.nguon || 'Máy chọn'}`,
    phieu.ghi_chu ? `- Ghi chú: ${phieu.ghi_chu}` : '',
    '', `BẢNG 20 LOÀI: ${BANG_20}`, '', 'BỘ LUẬT TRUYỆN:', ...luat.map((l) => `${l.ma}: ${l.noi_dung}`),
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
  const s = { type: 'object', additionalProperties: false, required: ['cham', 'ket_luan', 'nhan_xet'], properties: {
    cham: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['ma', 'dat', 'bang_chung', 'ly_do'], properties: { ma: { type: 'string' }, dat: { type: 'boolean' }, bang_chung: { type: 'string' }, ly_do: { type: 'string' } } } },
    ket_luan: { type: 'string', enum: ['dat', 'truot'] }, nhan_xet: { type: 'string' } } }
  const { ket, usage, mo_hinh } = await goiGpt(moHinh, HUONG_DAN_CHAM, dauVao, 'cham_truyen', s)
  return { ...(ket as { cham: { ma: string; dat: boolean; bang_chung: string; ly_do: string }[]; ket_luan: 'dat' | 'truot'; nhan_xet: string }), so_chu: soChu, usage, mo_hinh }
}
