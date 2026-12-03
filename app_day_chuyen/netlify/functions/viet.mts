// Trạm 1–2 · Người viết: từ phiếu đặt phim → chuẩn hóa chủ đề/cơ chế → sưu tầm hoặc sáng tác một ngụ ngôn.
// Luật Truyện gửi kèm dưới dạng dữ liệu (màn Bộ luật). Lần viết lại nhận nhận xét của giám khảo hoặc ghi chú trả lại của anh Hải.
import type { Config } from '@netlify/functions'

type Luat = { ma: string; noi_dung: string }
type Phieu = { nhu_cau: string; nguoi_xem?: string; muc_dich?: string; nguon?: string; ghi_chu?: string }

const HUONG_DAN = `Bạn là người viết ngụ ngôn của dự án "NMH Ngụ ngôn Quản trị": IP dùng truyện ngụ ngôn loài vật để chuyển tải kiến thức quản trị cho người quản lý trưởng thành.
Nhiệm vụ: từ nhu cầu của người đặt phim, (1) xác định chủ đề quản trị trọng tâm và cơ chế cốt lõi của nó (nhân quả thật, có cơ sở); (2) tìm trong kho ngụ ngôn gốc thuộc phạm vi công cộng của thế giới (Aesop, La Fontaine, Krylov, Panchatantra, Jataka, ngụ ngôn Trung Hoa cổ, ngụ ngôn dân gian Việt Nam…) một truyện thể hiện ĐÚNG cơ chế đó; nếu không có truyện thật sự khớp thì sáng tác mới; (3) viết bản chữ.
Bản chữ là ngụ ngôn thuần: chuyện muôn loài, hình ảnh tự nhiên, lời kể giản dị. Không dùng ngôn ngữ chuyên môn quản lý, quản trị ở bất cứ đâu trong truyện; để chính diễn biến và cấu trúc truyện nói lên ý quản trị. Truyện sưu tầm phải kể lại bằng lời mới, ghi nguồn cụ thể (tác giả/tuyển tập, số hiệu như Perry Index nếu có); đổi nhân vật người thành loài vật thì ghi "phỏng theo".
Vai chọn từ bảng 20 loài; đặc trưng và điểm mù của loài phải phục vụ cơ chế của truyện.
Tuân thủ toàn bộ bộ luật được cung cấp. Đây là luật bắt buộc; một giám khảo độc lập sẽ chấm từng điều.
ban_chu: chỉ chứa truyện (các đoạn cách nhau một dòng trống; lời thoại mở bằng "– "), câu chốt nếu có đặt ở đoạn cuối. Không kèm tiêu đề, không kèm giải thích.
ly_do_hop_chu_de: 1–2 câu giải thích (được dùng thuật ngữ) vì sao truyện thể hiện đúng cơ chế — phần này cho người duyệt đọc, không thuộc truyện.`

const BANG_20 = 'Hổ (quyền lực, quyết đoán; điểm mù độc đoán) · Sư tử (vị thế; xa rời hiện trường) · Báo (tốc độ; nóng vội) · Voi (kinh nghiệm; bảo thủ) · Kiến (kỷ luật, thực thi; máy móc, tối ưu cục bộ) · Ong (tổ chức, đồng đội; cứng nhắc) · Trâu (bền bỉ; chịu đựng quá mức, ít phản biện) · Bò (thật thà; dễ bị dẫn dắt) · Cáo (khôn khéo; cơ hội, thiếu minh bạch) · Cú (quan sát, phân tích; phân tích quá mức) · Khỉ (lanh lợi, sáng tạo; thiếu tập trung) · Sói (phối hợp, bám mục tiêu; cạnh tranh cực đoan) · Rùa (thận trọng, kiên trì; chậm, quá an toàn) · Thỏ (nhanh nhẹn; hấp tấp) · Hải ly (xây dựng, kỹ thuật; quá tập trung chuyên môn) · Đại bàng (tầm nhìn; thiếu sát sao chi tiết) · Công (gây chú ý; phô trương) · Vẹt (truyền đạt; lặp lại máy móc) · Nhện (chính xác, cấu trúc; quá phụ thuộc cấu trúc) · Tắc kè (thích nghi; thiếu nhất quán)'

export default async (req: Request) => {
  if (req.method !== 'POST') return Response.json({ loi: 'Chỉ nhận POST' }, { status: 405 })
  let body: { phieu: Phieu; luat: Luat[]; gop_y?: string; ban_truoc?: string; mo_hinh?: string }
  try { body = await req.json() } catch { return Response.json({ loi: 'JSON không hợp lệ' }, { status: 400 }) }
  const { phieu, luat } = body
  if (!phieu?.nhu_cau || !Array.isArray(luat)) return Response.json({ loi: 'Thiếu phiếu hoặc luật' }, { status: 400 })
  if (JSON.stringify(body).length > 20000) return Response.json({ loi: 'Nội dung quá dài' }, { status: 413 })
  const moHinh = /^gpt-[\w.-]+$/.test(body.mo_hinh ?? '') ? body.mo_hinh! : (Netlify.env.get('NGUOI_VIET_MO_HINH') || 'gpt-6.2-sol')

  const dauVao = [
    'PHIẾU ĐẶT PHIM:',
    `- Nhu cầu: ${phieu.nhu_cau}`,
    `- Người xem: ${phieu.nguoi_xem || 'Quản lý'}`,
    `- Dùng để: ${phieu.muc_dich || 'Đào tạo'}`,
    `- Nguồn truyện mong muốn: ${phieu.nguon || 'Máy chọn'}`,
    phieu.ghi_chu ? `- Ghi chú: ${phieu.ghi_chu}` : '',
    '',
    `BẢNG 20 LOÀI: ${BANG_20}`,
    '',
    'BỘ LUẬT TRUYỆN:',
    ...luat.map((l) => `${l.ma}: ${l.noi_dung}`),
    body.ban_truoc ? `\nBẢN TRƯỚC (bị trả lại):\n${body.ban_truoc}` : '',
    body.gop_y ? `\nGÓP Ý PHẢI SỬA (viết lại cho đạt, giữ những gì đã tốt):\n${body.gop_y}` : '',
  ].filter((x) => x !== '').join('\n')

  const schema = {
    type: 'object', additionalProperties: false,
    required: ['ten', 'chu_de', 'co_che', 'nguon', 'vai', 'ban_chu', 'ly_do_hop_chu_de'],
    properties: {
      ten: { type: 'string' }, chu_de: { type: 'string' }, co_che: { type: 'string' },
      nguon: { type: 'string' }, vai: { type: 'string' }, ban_chu: { type: 'string' }, ly_do_hop_chu_de: { type: 'string' },
    },
  }
  const batDau = Date.now()
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Netlify.env.get('OPENAI_API_KEY')}` },
    body: JSON.stringify({ model: moHinh, messages: [{ role: 'system', content: HUONG_DAN }, { role: 'user', content: dauVao }], response_format: { type: 'json_schema', json_schema: { name: 'truyen', strict: true, schema } } }),
  })
  const d = await r.json()
  if (!r.ok) return Response.json({ loi: `OpenAI ${r.status}: ${d?.error?.code ?? d?.error?.message ?? 'lỗi'}` }, { status: 502 })
  let truyen: unknown
  try { truyen = JSON.parse(d.choices[0].message.content) } catch { return Response.json({ loi: 'Người viết trả về không đúng khuôn' }, { status: 502 }) }
  return Response.json({ truyen, mo_hinh: d.model, usage: d.usage, giay: (Date.now() - batDau) / 1000 })
}

export const config: Config = { path: '/api/viet', method: 'POST', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
