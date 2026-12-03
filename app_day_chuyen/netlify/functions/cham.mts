// Trạm 2 · Giám khảo AI: chấm một bản truyện theo bộ luật Truyện (TR-01…TR-08).
// Luật là dữ liệu gửi kèm (lấy từ màn Bộ luật), không viết cứng trong lời nhắc.
// Phần đo được (số chữ) do mã tính rồi đưa cho giám khảo làm dữ kiện; phần đọc hiểu do GPT chấm, bắt buộc trích câu làm bằng chứng.
import type { Config } from '@netlify/functions'

type Luat = { ma: string; noi_dung: string }
type Truyen = { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string }

const GIOI_HAN_CHU = 6000

const HUONG_DAN = `Bạn là giám khảo độc lập của dự án "NMH Ngụ ngôn Quản trị". Bạn KHÔNG viết hay sửa truyện; bạn chỉ chấm.
Chấm bản truyện theo TỪNG điều luật được cung cấp, đọc hiểu cả câu chứ không dò theo từ khóa.
Với mỗi điều luật trả về:
- dat: true nếu truyện đạt, false nếu vi phạm.
- bang_chung: trích NGUYÊN VĂN câu (hoặc đoạn ngắn) trong truyện làm căn cứ. Nếu đạt mà không có câu cụ thể để trích thì ghi câu tiêu biểu nhất chứng minh là đạt.
- ly_do: 1–2 câu tiếng Việt giải thích vì sao đạt/trượt.
Nghiêm khắc như một biên tập viên ngụ ngôn: một điều luật bị vi phạm dù chỉ ở một câu thì là trượt.
Cuối cùng cho ket_luan: "dat" nếu mọi điều luật đạt, ngược lại "truot", và nhan_xet: 1–3 câu tổng quát.`

export default async (req: Request) => {
  if (req.method !== 'POST') return Response.json({ loi: 'Chỉ nhận POST' }, { status: 405 })
  let body: { truyen: Truyen; luat: Luat[]; mo_hinh?: string }
  try { body = await req.json() } catch { return Response.json({ loi: 'JSON không hợp lệ' }, { status: 400 }) }
  const { truyen, luat } = body
  if (!truyen?.ban_chu || !Array.isArray(luat) || luat.length === 0) return Response.json({ loi: 'Thiếu truyen.ban_chu hoặc luat' }, { status: 400 })
  if (truyen.ban_chu.length > GIOI_HAN_CHU || JSON.stringify(luat).length > 8000) return Response.json({ loi: 'Nội dung quá dài' }, { status: 413 })
  const moHinh = /^gpt-[\w.-]+$/.test(body.mo_hinh ?? '') ? body.mo_hinh! : (Netlify.env.get('GIAM_KHAO_MO_HINH') || 'gpt-6.2-sol')

  // Dữ kiện đo bằng mã
  const soChu = truyen.ban_chu.trim().split(/\s+/).length
  const dauVao = [
    `TÊN TẬP: ${truyen.ten}`,
    `CHỦ ĐỀ TRỌNG TÂM: ${truyen.chu_de}`,
    truyen.co_che ? `CƠ CHẾ CỐT LÕI: ${truyen.co_che}` : '',
    `NGUỒN (khai báo): ${truyen.nguon}`,
    `VAI (khai báo): ${truyen.vai}`,
    `DỮ KIỆN ĐO BẰNG MÃ: bản chữ có ${soChu} chữ (tính theo khoảng trắng).`,
    `BẢNG 20 LOÀI HỢP LỆ: Hổ, Sư tử, Báo, Voi, Kiến, Ong, Trâu, Bò, Cáo, Cú, Khỉ, Sói, Rùa, Thỏ, Hải ly, Đại bàng, Công, Vẹt, Nhện, Tắc kè.`,
    '',
    'BỘ LUẬT:',
    ...luat.map((l) => `${l.ma}: ${l.noi_dung}`),
    '',
    'BẢN TRUYỆN:',
    truyen.ban_chu,
  ].filter((x) => x !== '').join('\n')

  const schema = {
    type: 'object', additionalProperties: false, required: ['cham', 'ket_luan', 'nhan_xet'],
    properties: {
      cham: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['ma', 'dat', 'bang_chung', 'ly_do'], properties: { ma: { type: 'string' }, dat: { type: 'boolean' }, bang_chung: { type: 'string' }, ly_do: { type: 'string' } } } },
      ket_luan: { type: 'string', enum: ['dat', 'truot'] },
      nhan_xet: { type: 'string' },
    },
  }

  const batDau = Date.now()
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Netlify.env.get('OPENAI_API_KEY')}` },
    body: JSON.stringify({
      model: moHinh,
      messages: [{ role: 'system', content: HUONG_DAN }, { role: 'user', content: dauVao }],
      response_format: { type: 'json_schema', json_schema: { name: 'cham_truyen', strict: true, schema } },
    }),
  })
  const d = await r.json()
  if (!r.ok) return Response.json({ loi: `OpenAI ${r.status}: ${d?.error?.code ?? d?.error?.message ?? 'lỗi'}` }, { status: 502 })
  let ket: unknown
  try { ket = JSON.parse(d.choices[0].message.content) } catch { return Response.json({ loi: 'Giám khảo trả về không đúng khuôn' }, { status: 502 }) }
  return Response.json({ ...(ket as object), so_chu: soChu, mo_hinh: d.model, usage: d.usage, giay: (Date.now() - batDau) / 1000 })
}

export const config: Config = { path: '/api/cham', method: 'POST', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
