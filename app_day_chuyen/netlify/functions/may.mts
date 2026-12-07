// Hàm chạy nền (tối đa 15 phút): trạm 1–2 trọn vòng viết → chấm → viết lại (tối đa 3 lần), hoặc chấm một truyện có sẵn.
// Tiến độ và kết quả ghi vào kho Blobs "viec" theo mã việc; app hỏi qua /api/viec/:id. Đóng trang thì máy vẫn chạy.
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { coMa } from '../lib/khoa.mts'
import { GIA_ANH, NGAN_SACH_TAP, soAnhToiDa, uocTram45 } from '../../src/du_lieu/gia.ts'
import { chamLoiBinh, kiemLoiBinh, theTuLoiBinh, type LoiBinh, chamTruyen, deXuatY, vietLoiBinh, doiSangKichBan, kiemCauTruc, kiemNguyenVan, moTaThuVien, phanCanh, vietTruyen, type Luat, type Phieu, type Truyen, type Usage, type YTruyen } from '../lib/ai.mts'
import { knHieuLuc } from '../../src/du_lieu/danh_sach_vang.ts'

const GIA = { vao: 2, ra: 10 } // gpt-6.2-sol, USD / 1 triệu token (bảng giá OpenAI công bố)
const tien = (u: Usage) => (u.prompt_tokens * GIA.vao + u.completion_tokens * GIA.ra) / 1e6
const SO_LAN = 3

export default async (req: Request) => {
  if (!coMa(req)) return // thiếu mã truy cập: không chạy GPT, không ghi gì
  const body = await req.json().catch(() => null) as null | { id: string; loai: 'tram2' | 'cham' | 'tram3' | 'y_truyen'; phieu?: Phieu; y_chon?: YTruyen; ghi_chu_y?: string; luat: Luat[]; gop_y?: string; ban_truoc?: string; truyen?: Truyen }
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
    if (body.loai === 'tram3' && body.truyen) {
      // Trạm 3: phân cảnh; mã kiểm nguyên văn (PC-01) và cấu trúc (PC-02); sai thì làm lại kèm lỗi, tối đa 3 lần.
      // Lời bình trước (DNA: thẩm định truyện xong mới viết lời bình), rồi phân cảnh; thẻ cuối phim rút từ lời bình.
      let lb: LoiBinh | null = null, lbNhanXet = '', gopLb: string | undefined, lbDat = false
      for (let lan = 1; lan <= 3; lan++) {
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lời bình lần ${lan}/3: đang viết…` })
        const phieuChu = body.phieu ? `nhu cầu: ${body.phieu.nhu_cau}; người xem: ${body.phieu.nguoi_xem ?? ''}; mục đích: ${body.phieu.muc_dich ?? ''}${body.phieu.ghi_chu ? `; ghi chú: ${body.phieu.ghi_chu}` : ''}` : ''
        const v = await vietLoiBinh(body.truyen, phieuChu, gopLb, body.phieu?.khai_niem ?? body.truyen.khai_niem)
        chiPhi += tien(v.usage)
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lời bình lần ${lan}/3: giám khảo đang chấm…` })
        const c = await chamLoiBinh(body.truyen, v.lb, phieuChu)
        chiPhi += tien(c.usage)
        const loiDai = kiemLoiBinh(v.lb)
        lb = v.lb; lbNhanXet = [c.nhan_xet, ...loiDai].join(' ')
        if (c.dat && loiDai.length === 0) { lbDat = true; break }
        gopLb = lbNhanXet
      }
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
      cuoi = { ...v.truyen, cham: c.cham, diem_hay: c.diem_hay, nhan_xet_hay: c.nhan_xet_hay, ket_luan: c.ket_luan, nhan_xet: c.nhan_xet, so_chu: c.so_chu, lan, chi_phi_usd: chiPhi, mo_hinh: v.mo_hinh }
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
