// Thử khả thi 13/12 (anh duyệt 0,2 USD): OpenAI Responses API + công cụ web_search cho Động cơ B.
// Gọi ĐÚNG 1 lần. Không in khóa. Ghi kết quả + chi phí thật vào thu_tim_web/ket_qua.json.
import fs from 'node:fs'
const MO_HINH = process.env.MO_HINH || 'gpt-6.2-sol', GIA_VAO = 2 / 1e6, GIA_RA = 10 / 1e6, GIA_TIM = 0.01, TOI_DA_TIM = 6
const chuDe = process.env.CHU_DE || 'Hiện tượng dạy làm giàu, khóa học làm giàu ở Việt Nam'
const s = { type: 'string' }, arr = (items) => ({ type: 'array', items }), o = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false })
const schema = o({
  mo_ta: s,
  nguon: arr(o({ tieu_de: s, url: s, ngay_dang: s })),
  co_che: arr(o({ ten: s, muc_tin: { type: 'string', enum: ['xac_minh', 'gia_thuyet'] }, can_cu: s, url_can_cu: s })),
  hat_nhan: arr(o({ cau: s, co_che: s, ten_khai_niem: s, nganh: s })),
})
const huongDan = `Bạn là nhà nghiên cứu cho một xưởng phim ngụ ngôn. Nhiệm vụ: nghiên cứu HIỆN TƯỢNG anh đưa, bằng công cụ tìm web (tối đa ${TOI_DA_TIM} lần tìm), ưu tiên báo chí Việt Nam uy tín và nghiên cứu khoa học.
1. nguon: chỉ ghi nguồn bạn THỰC SỰ đã đọc qua công cụ, kèm URL thật và ngày đăng nếu có (không có thì để chuỗi rỗng). Không bịa nguồn, số liệu, tên người.
2. co_che: bóc các cơ chế tâm lý, kinh tế, xã hội, quyền lực... giải thích vì sao hiện tượng xảy ra và lan rộng. muc_tin = "xac_minh" chỉ khi có nguồn nêu rõ; còn lại "gia_thuyet". Không bịa thêm cơ chế để đủ số lượng.
3. hat_nhan: với 3–5 cơ chế mạnh nhất, viết MỘT câu hạt nhân bằng lời đời thường, phổ quát, đủ quan hệ nhân quả để thành truyện ngụ ngôn. TRONG CÂU HẠT NHÂN không có tên người, tên sự kiện, tên doanh nghiệp, thuật ngữ học thuật. ten_khai_niem và nganh là tên khái niệm học thuật tương ứng (vd "chi phí chìm", "kinh tế học hành vi") để lời bình gọi tên.
Không công kích cá nhân; đối tượng là cơ chế, không phải danh tính.`
const bd = Date.now()
const r = await fetch('https://api.openai.com/v1/responses', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
  body: JSON.stringify({ model: MO_HINH, instructions: huongDan, input: `HIỆN TƯỢNG: ${chuDe}`, tools: [{ type: 'web_search' }], max_tool_calls: TOI_DA_TIM,
    text: { format: { type: 'json_schema', name: 'nghien_cuu', schema, strict: true } } }),
})
const j = await r.json()
const ra = { mo_hinh: MO_HINH, http: r.status, giay: Math.round((Date.now() - bd) / 1000) }
if (!r.ok) { ra.loi = j.error || j; fs.writeFileSync('thu_tim_web/ket_qua.json', JSON.stringify(ra, null, 1)); console.log(JSON.stringify(ra, null, 1)); process.exit(0) }
const tim = (j.output || []).filter((x) => x.type === 'web_search_call')
const u = j.usage || {}
ra.so_lan_tim = tim.length
ra.cau_tim = tim.map((x) => x.action?.query || (x.action?.queries || []).join(' | ') || x.action?.type)
ra.token = { vao: u.input_tokens, ra: u.output_tokens }
ra.usd = +((u.input_tokens || 0) * GIA_VAO + (u.output_tokens || 0) * GIA_RA + tim.length * GIA_TIM).toFixed(4)
const msg = (j.output || []).find((x) => x.type === 'message')
const txt = msg?.content?.find((c) => c.type === 'output_text')
ra.trich_dan_url = [...new Set((txt?.annotations || []).filter((a) => a.type === 'url_citation').map((a) => a.url))]
try { ra.ket_qua = JSON.parse(txt?.text || '') } catch { ra.van_ban = txt?.text }
fs.writeFileSync('thu_tim_web/ket_qua.json', JSON.stringify(ra, null, 1))
console.log(JSON.stringify({ ...ra, ket_qua: undefined }, null, 1))
