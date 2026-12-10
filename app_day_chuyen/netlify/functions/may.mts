// Hàm chạy nền (tối đa 15 phút): trạm 1–2 trọn vòng viết → chấm → viết lại (tối đa 3 lần), hoặc chấm một truyện có sẵn.
// Tiến độ và kết quả ghi vào kho Blobs "viec" theo mã việc; app hỏi qua /api/viec/:id. Đóng trang thì máy vẫn chạy.
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { coMa } from '../lib/khoa.mts'
import { GIA_ANH, NGAN_SACH_TAP, soAnhToiDa, uocTram45 } from '../../src/du_lieu/gia.ts'
import { chamLoiBinh, kiemLoiBinh, theTuLoiBinh, type LoiBinh, chamTruyen, deXuatY, vietLoiBinh, doiSangKichBan, kiemCauTruc, kiemNguyenVan, moTaThuVien, phanCanh, vietTruyen, type Luat, type Phieu, type Truyen, type Usage, type YTruyen } from '../lib/ai.mts'
import { knHieuLuc, vangCua } from '../../src/du_lieu/danh_sach_vang.ts'
import { chayWorkflow, docTep, ghiTep } from '../lib/gh.mts'
import { napKhoSangTac } from '../lib/sang_tac.mts'

const GIA = { vao: 2, ra: 10 } // gpt-6.2-sol, USD / 1 triệu token (bảng giá OpenAI công bố)
const tien = (u: Usage) => (u.prompt_tokens * GIA.vao + u.completion_tokens * GIA.ra) / 1e6
const SO_LAN = 3

export default async (req: Request) => {
  if (!coMa(req)) return // thiếu mã truy cập: không chạy GPT, không ghi gì
  await napKhoSangTac() // truyện sáng tác anh đã duyệt (dây chuyền sáng tác) vào danh sách vàng
  const body = await req.json().catch(() => null) as null | { id: string; loai: 'tram2' | 'cham' | 'tram3' | 'y_truyen' | 'loi_binh_lai'; thu_muc?: string; phieu?: Phieu; y_chon?: YTruyen; ghi_chu_y?: string; luat: Luat[]; gop_y?: string; ban_truoc?: string; truyen?: Truyen }
  if (!body || !/^[\w-]{8,64}$/.test(body.id ?? '') || !Array.isArray(body.luat) || JSON.stringify(body).length > 30000) return
  const kho = getStore({ name: 'viec', consistency: 'strong' })
  if ((await kho.get(body.id)) !== null) return // mỗi mã việc chỉ chạy một lần (Netlify có thể tự gọi lại khi lỗi)
  const { id: _id, ...yeuCau } = body // giữ yêu cầu để máy điều phối gửi lại khi việc lỗi hoặc treo
  const ghi = (x: object) => kho.setJSON(body.id, { ...x, loai: body.loai, yeu_cau: yeuCau, cap_nhat: new Date().toISOString() })
  let chiPhi = 0
  try {
    if (body.loai === 'cham' && body.truyen) {
      await ghi({ trang_thai: 'dang_chay', tien_do: 'Giám khảo đang chấm…' })
      const c = await chamTruyen(body.truyen, body.luat)
      await ghi({ trang_thai: 'xong', ket_qua: { ...c, chi_phi_usd: tien(c.usage) } })
      return
    }
    if (body.loai === 'y_truyen' && body.phieu?.nhu_cau) {
      await ghi({ trang_thai: 'dang_chay', tien_do: 'Đang đề xuất 3 ý truyện (đối chiếu kho truyện gốc)…' })
      const boQua = ((await getStore({ name: 'du_lieu', consistency: 'strong' }).get('bo_truyen', { type: 'json' })) as string[] | null) ?? []
      const { y, usage, mo_hinh } = await deXuatY(body.phieu, body.luat, body.gop_y, boQua)
      await ghi({ trang_thai: 'xong', ket_qua: { y, chi_phi_usd: tien(usage), mo_hinh } })
      return
    }
    // Vòng lời bình dùng chung cho trạm 3 và "Viết lại lời bình": viết → giám khảo chấm + mã kiểm → viết lại, tối đa 3 lần.
    const vongLoiBinh = async (truyen: Truyen) => {
      let lb: LoiBinh | null = null, lbNhanXet = '', gopLb: string | undefined, lbDat = false
      for (let lan = 1; lan <= 3; lan++) {
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lời bình lần ${lan}/3: đang viết…` })
        const phieuChu = body.phieu ? `nhu cầu: ${body.phieu.nhu_cau}; người xem: ${body.phieu.nguoi_xem ?? ''}; mục đích: ${body.phieu.muc_dich ?? ''}${body.phieu.ghi_chu ? `; ghi chú: ${body.phieu.ghi_chu}` : ''}` : ''
        const v = await vietLoiBinh(truyen, phieuChu, gopLb, body.phieu?.khai_niem ?? truyen.khai_niem)
        chiPhi += tien(v.usage)
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lời bình lần ${lan}/3: giám khảo đang chấm…` })
        const c = await chamLoiBinh(truyen, v.lb, phieuChu)
        chiPhi += tien(c.usage)
        const loiDai = kiemLoiBinh(v.lb)
        lb = v.lb; lbNhanXet = [c.nhan_xet, ...loiDai].join(' ')
        if (c.dat && loiDai.length === 0) { lbDat = true; break }
        gopLb = lbNhanXet
      }
      return { lb, lbNhanXet, lbDat }
    }
    // 09/12 anh Hải: phim đã xong muốn nâng lời bình — viết lại lời bình, thay thẻ cuối, đọc lại riêng câu lời bình, dựng lại. Không vẽ lại ảnh nào.
    if (body.loai === 'loi_binh_lai' && body.truyen) {
      const tm = String(body.thu_muc ?? '')
      if (!/^[\w-]{3,40}$/.test(tm)) throw new Error('Thiếu thư mục phim')
      const [kbRaw, specRaw] = await Promise.all([docTep(`phim/${tm}/kich_ban.json`), docTep(`phim/${tm}/spec.json`)])
      if (!kbRaw || !specRaw) throw new Error(`Không đọc được kịch bản của phim/${tm}`)
      const { lb, lbNhanXet, lbDat } = await vongLoiBinh(body.truyen)
      if (!lbDat || !lb) { await ghi({ trang_thai: 'xong', ket_qua: { dat: false, loi_binh: lb ? { ...lb, dat: false, nhan_xet: lbNhanXet } : null, chi_phi_usd: chiPhi, ghi_chu: `Lời bình mới chưa đạt sau 3 lần, phim giữ nguyên lời bình cũ: ${lbNhanXet}` } }); return }
      const kb = JSON.parse(kbRaw), spec = JSON.parse(specRaw)
      const cu = (spec.giong as { ten: string; ai: string; google?: object }[]).find((g) => g.ai === 'loi_binh')
      const dau = `b${Date.now().toString(36)}` // tên câu đọc mới: không đụng file tiếng cũ, workflow chỉ đọc câu còn thiếu
      const the = theTuLoiBinh(lb), coHoi = !!lb.hoi?.trim()
      const cau = [{ ten: `${dau}_1`, ai: 'loi_binh', text: the.doan ? `${the.tieu_de} ${the.doan}` : the.tieu_de, google: cu?.google }, ...(coHoi ? [{ ten: `${dau}_2`, ai: 'loi_binh', text: lb.hoi, google: cu?.google }] : [])]
      kb.the = { ...the, loi: cau.map((x) => x.ten) }
      spec.giong = [...(spec.giong as { ai: string }[]).filter((g) => g.ai !== 'loi_binh'), ...cau]
      await ghi({ trang_thai: 'dang_chay', tien_do: 'Lời bình đạt. Đang ghi kịch bản và đọc câu lời bình mới…' })
      await ghiTep({ [`phim/${tm}/kich_ban.json`]: JSON.stringify(kb, null, 1), [`phim/${tm}/spec.json`]: JSON.stringify(spec, null, 1), [`phim/${tm}/ket_qua_tai_san.json`]: JSON.stringify({ buoc: 'tai_san', trang_thai: 'cho_chay_lai' }) }, `app: ${tm} viết lại lời bình`)
      await chayWorkflow(tm, 'tai_san')
      let xongTieng = false
      for (let i = 0; i < 30 && !xongTieng; i++) { // tối đa ~10 phút
        await new Promise((ok) => setTimeout(ok, 20_000))
        const k = JSON.parse((await docTep(`phim/${tm}/ket_qua_tai_san.json`)) ?? '{}')
        if (k.trang_thai === 'loi' || (k.thieu && k.thieu.length)) throw new Error(`Đọc lời bình mới bị lỗi: ${JSON.stringify(k.thieu ?? k.loi ?? '')}`)
        xongTieng = k.trang_thai === 'xong'
      }
      if (!xongTieng) throw new Error('Đọc câu lời bình mới quá 10 phút chưa xong')
      await ghi({ trang_thai: 'dang_chay', tien_do: 'Đã đọc xong. Đang dựng lại phim (khoảng 5 phút)…' })
      await chayWorkflow(tm, 'dung')
      await ghi({ trang_thai: 'xong', ket_qua: { dat: true, loi_binh: { ...lb, dat: true, nhan_xet: lbNhanXet }, the: kb.the, chi_phi_usd: chiPhi } })
      return
    }
    if (body.loai === 'tram3' && body.truyen) {
      // Trạm 3: phân cảnh; mã kiểm nguyên văn (PC-01) và cấu trúc (PC-02); sai thì làm lại kèm lỗi, tối đa 3 lần.
      // Lời bình trước (DNA: thẩm định truyện xong mới viết lời bình), rồi phân cảnh; thẻ cuối phim rút từ lời bình.
      const { lb, lbNhanXet, lbDat } = await vongLoiBinh(body.truyen)
      // Audit 04/12: lời bình chưa đạt sau 3 lần thì DỪNG chờ anh Hải, không phân cảnh, không dựng tiếp (trước đây giữ bản trượt và đi tiếp).
      if (!lbDat) {
        await ghi({ trang_thai: 'xong', ket_qua: { kich_ban: null, spec: null, nhan_vat: [], loi_binh: lb ? { ...lb, dat: false, nhan_xet: lbNhanXet } : null,
          kiem: [`Lời bình chưa đạt sau 3 lần, máy dừng chờ anh: ${lbNhanXet}`], dat: false, lan: 3, chi_phi_usd: chiPhi } })
        return
      }
      let gopY = body.gop_y
      for (let lan = 1; lan <= SO_LAN; lan++) {
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lần ${lan}/${SO_LAN}: đang chia cảnh…` })
        const soCauUoc = body.truyen.ban_chu.split(/[.!?…]+\s/).length + 2
        const { pc, usage, mo_hinh } = await phanCanh(body.truyen, moTaThuVien(), gopY, lb ? `${lb.van_ban}\n${lb.hoi}\n${lb.lien_he}` : undefined, soAnhToiDa(soCauUoc))
        if (lb) pc.the = theTuLoiBinh(lb)
        chiPhi += tien(usage)
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lần ${lan}/${SO_LAN}: mã đang kiểm nguyên văn và cấu trúc…` })
        const loi = [kiemNguyenVan(body.truyen.ban_chu, pc), ...kiemCauTruc(pc)].filter(Boolean) as string[]
        const { kich_ban, spec, nhan_vat } = doiSangKichBan(pc, body.truyen.ten)
        const soCau = Object.keys(kich_ban.loi).length + 2, uoc = uocTram45(spec.anh.length, soCau)
        if (uoc > NGAN_SACH_TAP) {
          const nvAnh = pc.nhan_vat.map((n) => `${n.id}: ${spec.anh.filter((a: { ten: string }) => a.ten === n.id || a.ten.startsWith(`${n.id}_`)).length}`).join(', ')
          loi.push(`Vượt ngân sách: ${spec.anh.length} ảnh mới ≈ ${uoc.toFixed(2)} USD > ${NGAN_SACH_TAP} USD (tối đa ${soAnhToiDa(soCau)} ảnh, mỗi ảnh ≈ ${GIA_ANH} USD). Ảnh theo nhân vật — ${nvAnh}. Giảm biểu cảm, bớt nhân vật riêng, dùng lại bối cảnh hoặc gộp cảnh.`)
        }
        if (loi.length === 0 || lan === SO_LAN) {
          await ghi({ trang_thai: 'xong', ket_qua: { kich_ban, spec, nhan_vat, loi_binh: lb ? { ...lb, dat: true, nhan_xet: lbNhanXet } : null, kiem: loi, dat: loi.length === 0, lan, chi_phi_usd: chiPhi, mo_hinh } })
          return
        }
        gopY = loi.join('\n')
      }
    }
    if (body.loai !== 'tram2' || !body.phieu?.nhu_cau) throw new Error('Thiếu phiếu')
    // 09/12: truyện sưu tầm phải còn trong danh sách vàng (truyện đã bỏ như Gà gỗ thì không viết, không tốn tiền)
    if (body.y_chon?.kho_id && !vangCua(body.y_chon.kho_id)) throw new Error('Truyện này đã bị bỏ khỏi danh sách vàng. Bấm "Chọn truyện khác".')
    let gopY = body.gop_y, banTruoc = body.ban_truoc
    let cuoi: object | null = null
    for (let lan = 1; lan <= SO_LAN; lan++) {
      await ghi({ trang_thai: 'dang_chay', tien_do: `Lần ${lan}/${SO_LAN}: đang viết truyện…` })
      const v = await vietTruyen(body.phieu, body.luat, gopY, banTruoc, body.y_chon, body.ghi_chu_y)
      chiPhi += tien(v.usage)
      await ghi({ trang_thai: 'dang_chay', tien_do: `Lần ${lan}/${SO_LAN}: giám khảo đang chấm "${v.truyen.ten}"…` })
      if (body.phieu.khai_niem) v.truyen.khai_niem = body.phieu.khai_niem
      if (body.y_chon?.kho_id) v.truyen.kho_id = body.y_chon.kho_id // lưu mã truyện vàng vào tập (07/12)
      const c = await chamTruyen(v.truyen, body.luat, body.y_chon?.kho_id, body.y_chon?.loai)
      chiPhi += tien(c.usage)
      cuoi = { ...v.truyen, dung: !!(c as { dung?: boolean }).dung, cham: c.cham, diem_hay: c.diem_hay, nhan_xet_hay: c.nhan_xet_hay, ket_luan: c.ket_luan, nhan_xet: c.nhan_xet, so_chu: c.so_chu, lan, chi_phi_usd: chiPhi, mo_hinh: v.mo_hinh }
      if (c.ket_luan === 'dat' || (c as { dung?: boolean }).dung) break // cổng trọng tâm: không viết lại truyện sưu tầm vô ích
      gopY = [...c.cham.filter((x) => !x.dat).map((x) => `${x.ma} trượt — trích: "${x.bang_chung}" — ${x.ly_do}`), c.diem_hay < 7 ? `Độ hay ${c.diem_hay}/10 (cần ≥ 7): ${c.nhan_xet_hay}` : ''].filter(Boolean).join('\n')
      banTruoc = v.truyen.ban_chu
    }
    await ghi({ trang_thai: 'xong', ket_qua: cuoi })
  } catch (e) {
    // Không trả nửa sản phẩm: chỉ ghi lỗi và chi phí đã tốn.
    await ghi({ trang_thai: 'loi', loi: String((e as Error).message ?? e), chi_phi_usd: chiPhi })
  }
}

export const config: Config = { path: '/api/may', background: true, rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
