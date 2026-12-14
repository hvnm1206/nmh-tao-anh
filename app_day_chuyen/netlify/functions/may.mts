// Hàm chạy nền (tối đa 15 phút): trạm 2 (kể lại → chấm → viết lại, tối đa 3 lần), trạm 3 (lời bình → phân cảnh), viết lại lời bình.
// 11/12 (một người ghi): việc do MÁY CHỦ gửi (/api/lenh), kèm mã tập; xong việc thì chính hàm này áp kết quả vào tập
// (chỉ áp khi tập còn chờ đúng việc này — xem lib/chuyen.mts). Luật lấy từ mã (src/du_lieu/luat.ts), không nhận luật từ trình duyệt.
import type { Config } from '@netlify/functions'
import { coMa } from '../lib/khoa.mts'
import { GIA_ANH, TRAN_USD, daTieuGpt, soAnhToiDa, tienGpt, uocCaPhim } from '../../src/du_lieu/gia.ts'
import { uocTuKichBan, uocTuTruyen, nganSachLoiBinh, nganSachLoiBinhTuKichBan, giayHien, chiVuongDoDai, chiVuongMoDau, GIAY_UOC_TOI_DA } from '../../src/du_lieu/thoi_luong.ts'
import SO_TL from '../../src/du_lieu/so_lieu.json' with { type: 'json' }
import { chamLoiBinh, kiemLoiBinh, theTuLoiBinh, type LoiBinh, chamTruyen, vietLoiBinh, doiSangKichBan, kiemCauTruc, kiemNguyenVan, moTaThuVien, phanCanh, vietTruyen, type Phieu, type Truyen, type YTruyen } from '../lib/ai.mts'
import { vangCua } from '../../src/du_lieu/danh_sach_vang.ts'
import { chayWorkflow, docTep, ghiTep } from '../lib/gh.mts'
import { napKhoSangTac } from '../lib/sang_tac.mts'
import { apKetQuaViec, khoViec, suaTap, type LoaiViec } from '../lib/chuyen.mts'
import { napKhaiNiemB } from '../lib/khai_niem_b.mts'

const SO_LAN = 3
type Body = { id: string; ma?: string; loai: LoaiViec | 'cham'; thu_muc?: string; phieu?: Phieu; y_chon?: YTruyen; ghi_chu_y?: string; gop_y?: string; ban_truoc?: string; truyen?: Truyen; chi_phi?: Record<string, number> }

export default async (req: Request) => {
  await napKhaiNiemB().catch(() => []) // khái niệm Động cơ B tạo trong app
  if (!coMa(req)) return // thiếu mã truy cập: không chạy GPT, không ghi gì
  await napKhoSangTac() // truyện sáng tác anh đã duyệt vào danh sách vàng
  const body = await req.json().catch(() => null) as Body | null
  if (!body || !/^[\w-]{8,64}$/.test(body.id ?? '') || JSON.stringify(body).length > 60000) return
  const kho = khoViec()
  if ((await kho.get(body.id)) !== null) return // mỗi mã việc chỉ chạy một lần (Netlify có thể tự gọi lại khi lỗi)
  const ghi = (x: object) => kho.setJSON(body.id, { ...x, loai: body.loai, ma: body.ma, cap_nhat: new Date().toISOString() })
  let chiPhi = 0
  // Xong (hoặc lỗi) thì tự áp vào tập — không chờ trình duyệt hay máy điều phối
  const ketThuc = async (v: { trang_thai: 'xong' | 'loi'; ket_qua?: unknown; loi?: string }) => {
    await ghi({ ...v, chi_phi_usd: chiPhi })
    if (body.ma && body.loai !== 'cham') await suaTap(body.ma, (t) => apKetQuaViec(t, { id: body.id, loai: body.loai as LoaiViec, ...v, chi_phi_usd: chiPhi })).catch(() => { /* máy điều phối áp lại sau */ })
  }
  try {
    if (body.loai === 'cham' && body.truyen) { // chấm một truyện có sẵn (không ghi vào tập)
      await ghi({ trang_thai: 'dang_chay', tien_do: 'Giám khảo đang chấm…' })
      const c = await chamTruyen(body.truyen, undefined, body.truyen.kho_id)
      chiPhi += tienGpt(c.usage)
      await ghi({ trang_thai: 'xong', ket_qua: { ...c, chi_phi_usd: chiPhi } })
      return
    }
    // Vòng lời bình dùng chung cho trạm 3 và "Viết lại lời bình": viết → giám khảo chấm từng luật + mã kiểm → viết lại, tối đa 3 lần.
    const vongLoiBinh = async (truyen: Truyen, nganSachEp?: number) => {
      let lb: LoiBinh | null = null, lbNhanXet = '', gopLb: string | undefined, lbDat = false
      const ns = nganSachEp ?? nganSachLoiBinh(truyen.ban_chu ?? '') // 13/12: lời bình co theo chỗ truyện để lại (trạm 3 có thể ép theo cảnh thật)
      const phieuChu = body.phieu ? `${body.phieu.nhu_cau}${body.phieu.ghi_chu ? `; ghi chú: ${body.phieu.ghi_chu}` : ''}` : ''
      for (let lan = 1; lan <= SO_LAN; lan++) {
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lời bình lần ${lan}/${SO_LAN}: đang viết…` })
        const v = await vietLoiBinh(truyen, phieuChu, gopLb, body.phieu?.khai_niem ?? truyen.khai_niem, ns)
        chiPhi += tienGpt(v.usage)
        await ghi({ trang_thai: 'dang_chay', tien_do: `Lời bình lần ${lan}/${SO_LAN}: giám khảo đang chấm…` })
        const c = await chamLoiBinh(truyen, v.lb, phieuChu, body.phieu?.khai_niem ?? truyen.khai_niem)
        chiPhi += tienGpt(c.usage)
        const loiMa = kiemLoiBinh(v.lb, ns)
        lb = v.lb; lbNhanXet = [c.nhan_xet, ...loiMa].join(' ')
        if (c.dat && loiMa.length === 0) { lbDat = true; break }
        gopLb = lbNhanXet
      }
      return { lb, lbNhanXet, lbDat }
    }

    if (body.loai === 'loi_binh_lai' && body.truyen) {
      const tm = String(body.thu_muc ?? '')
      if (!/^[\w-]{3,40}$/.test(tm)) throw new Error('Thiếu thư mục phim')
      const [kbRaw, specRaw] = await Promise.all([docTep(`phim/${tm}/kich_ban.json`), docTep(`phim/${tm}/spec.json`)])
      if (!kbRaw || !specRaw) throw new Error(`Không đọc được kịch bản của phim/${tm}`)
      const { lb, lbNhanXet, lbDat } = await vongLoiBinh(body.truyen)
      if (!lbDat || !lb) { await ketThuc({ trang_thai: 'xong', ket_qua: { dat: false, loi_binh: lb ? { ...lb, dat: false, nhan_xet: lbNhanXet } : null, chi_phi_usd: chiPhi, ghi_chu: `Lời bình mới chưa đạt sau ${SO_LAN} lần, phim giữ nguyên lời bình cũ: ${lbNhanXet}` } }); return }
      const kb = JSON.parse(kbRaw), spec = JSON.parse(specRaw)
      const the = theTuLoiBinh(lb), uoc = uocTuKichBan(kb, the)
      if (uoc.giay > GIAY_UOC_TOI_DA) { await ketThuc({ trang_thai: 'xong', ket_qua: { dat: false, chi_phi_usd: chiPhi, ghi_chu: `Lời bình mới đạt nhưng ước phim ${giayHien(uoc.giay)} giây > ${GIAY_UOC_TOI_DA}; phim giữ nguyên lời bình cũ.` } }); return }
      const cu = (spec.giong as { ten: string; ai: string; google?: object }[]).find((g) => g.ai === 'loi_binh')
      const dau = `b${Date.now().toString(36)}` // tên câu đọc mới: không đụng file tiếng cũ, workflow chỉ đọc câu còn thiếu
      const coHoi = !!lb.hoi?.trim()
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
      await ghiTep({ [`phim/${tm}/ket_qua_dung.json`]: JSON.stringify({ buoc: 'dung', trang_thai: 'cho_chay_lai' }) }, `app: ${tm} dựng lại sau lời bình mới`)
      await chayWorkflow(tm, 'dung')
      await ketThuc({ trang_thai: 'xong', ket_qua: { dat: true, loi_binh: { ...lb, dat: true, nhan_xet: lbNhanXet }, the: kb.the, chi_phi_usd: chiPhi } })
      return
    }

    if (body.loai === 'tram3' && body.truyen) {
      // Lời bình trước (thẩm định truyện xong mới viết lời bình), rồi phân cảnh; thẻ cuối phim rút từ lời bình.
      let { lb, lbNhanXet, lbDat } = await vongLoiBinh(body.truyen)
      if (!lbDat || !lb) { // lời bình chưa đạt sau 3 lần: DỪNG chờ anh, không phân cảnh
        await ketThuc({ trang_thai: 'xong', ket_qua: { kich_ban: null, spec: null, nhan_vat: [], loi_binh: lb ? { ...lb, dat: false, nhan_xet: lbNhanXet } : null, kiem: [`Lời bình chưa đạt sau ${SO_LAN} lần, máy dừng chờ anh: ${lbNhanXet}`], dat: false, lan: SO_LAN, chi_phi_usd: chiPhi } })
        return
      }
      let gopY = body.gop_y
      for (let lan = 1; lan <= SO_LAN; lan++) {
        await ghi({ trang_thai: 'dang_chay', tien_do: `Phân cảnh lần ${lan}/${SO_LAN}: đang chia cảnh…` })
        const soCauUoc = body.truyen.ban_chu.split(/[.!?…]+\s/).length + 2
        const daTieu = daTieuGpt(body.chi_phi) + chiPhi
        const { pc, usage, mo_hinh } = await phanCanh(body.truyen, moTaThuVien(), gopY, `${lb.van_ban}\n${lb.hoi}\n${lb.lien_he}`, soAnhToiDa(soCauUoc, daTieu + 0.03))
        pc.the = theTuLoiBinh(lb)
        chiPhi += tienGpt(usage)
        await ghi({ trang_thai: 'dang_chay', tien_do: `Phân cảnh lần ${lan}/${SO_LAN}: mã đang kiểm nguyên văn, cấu trúc, thời lượng, tiền…` })
        const loi = [kiemNguyenVan(body.truyen.ban_chu, pc), ...kiemCauTruc(pc, body.truyen.ten)].filter(Boolean) as string[]
        let { kich_ban, spec, nhan_vat } = doiSangKichBan(pc, body.truyen.ten)
        const soCau = Object.keys(kich_ban.loi).length + 2
        const uocUsd = uocCaPhim({ ...body.chi_phi, t3: (body.chi_phi?.t3 ?? 0) + chiPhi }, spec.anh.length, soCau)
        let uoc = uocTuKichBan(kich_ban, pc.the)
        // 13/12: quá trần sau khi chia cảnh thật → tính lại ngân sách lời bình theo CẢNH THẬT và viết lại lời bình gọn hơn (truyện giữ nguyên)
        if (loi.length === 0 && uoc.giay > GIAY_UOC_TOI_DA) {
          const nsThat = nganSachLoiBinhTuKichBan(kich_ban)
          if (nsThat >= SO_TL.loi_binh.chu_toi_thieu) {
            await ghi({ trang_thai: 'dang_chay', tien_do: `Phim ước ${giayHien(uoc.giay)} giây sau chia cảnh: viết lại lời bình gọn trong ${nsThat} chữ…` })
            const r2 = await vongLoiBinh(body.truyen, nsThat)
            if (r2.lbDat && r2.lb) { lb = r2.lb; lbNhanXet = r2.lbNhanXet; pc.the = theTuLoiBinh(lb); ({ kich_ban, spec, nhan_vat } = doiSangKichBan(pc, body.truyen.ten)); uoc = uocTuKichBan(kich_ban, pc.the) } // dựng lại kịch bản + giọng từ lời bình mới, truyện và cảnh giữ nguyên
          }
        }
        // PC-03: vẫn quá dài (truyện chiếm hết chỗ, lời bình ngắn nhất cũng không vừa) → dừng chờ anh, không tự cắt truyện
        if (loi.length === 0 && uoc.giay > GIAY_UOC_TOI_DA) {
          await ketThuc({ trang_thai: 'xong', ket_qua: { kich_ban, spec, nhan_vat, loi_binh: { ...lb, dat: true, nhan_xet: lbNhanXet }, dat: false, can_anh: true, lan, chi_phi_usd: chiPhi, mo_hinh, uoc_giay: giayHien(uoc.giay), uoc_usd: uocUsd,
            kiem: [`PC-03: ước phim ${giayHien(uoc.giay)} giây (${uoc.chu} chữ đọc + ${uoc.nghi.toFixed(1)} giây nghỉ) > ${GIAY_UOC_TOI_DA} giây. Máy không tự cắt truyện. Anh chọn: về C1 xem lại truyện (trả lại kèm ghi chú để kể gọn mà giữ đủ tình tiết), hoặc chọn truyện khác.`] } })
          return
        }
        if (uocUsd > TRAN_USD) loi.push(`PC-04: ước cả phim ${uocUsd.toFixed(2)} USD > trần ${TRAN_USD} USD (${spec.anh.length} ảnh mới × ${GIA_ANH} USD; tối đa ${soAnhToiDa(soCau, daTieuGpt(body.chi_phi) + chiPhi)} ảnh). Giảm biểu cảm, bớt nhân vật riêng, dùng lại bối cảnh hoặc gộp cảnh.`)
        if (loi.length === 0 || lan === SO_LAN) {
          await ketThuc({ trang_thai: 'xong', ket_qua: { kich_ban, spec, nhan_vat, loi_binh: { ...lb, dat: true, nhan_xet: lbNhanXet }, kiem: loi, dat: loi.length === 0, lan, chi_phi_usd: chiPhi, mo_hinh, uoc_giay: giayHien(uoc.giay), uoc_usd: uocUsd } })
          return
        }
        gopY = loi.join('\n')
      }
      return
    }

    if (body.loai !== 'tram2' || !body.phieu?.nhu_cau || !body.y_chon) throw new Error('Thiếu phiếu hoặc truyện đã chọn')
    if (!vangCua(body.y_chon.kho_id)) throw new Error('Truyện này đã bị bỏ khỏi danh sách vàng. Bấm "Chọn truyện khác".')
    if (vangCua(body.y_chon.kho_id)?.an) throw new Error(`Truyện này đang tạm ẩn (${vangCua(body.y_chon.kho_id)!.an}). Bấm "Chọn truyện khác".`)
    if (body.y_chon.loai === 'sang_tac') throw new Error('Truyện sáng tác đã duyệt dùng nguyên văn, không kể lại bằng GPT.')
    let gopY = body.gop_y, banTruoc = body.ban_truoc
    let cuoi: Record<string, unknown> | null = null
    // 14/12 (P-031: 6 lần kể, 0,30 USD phí): bản ĐẠT chất lượng mà chỉ quá dài thì giữ bản NGẮN NHẤT; kể gọn mà không ngắn hơn
    // thì DỪNG ngay — truyện đã giữ đủ tình tiết thì GPT không gọn thêm được, gọi tiếp chỉ tốn tiền.
    let gonNhat: { ban: Record<string, unknown>; giay: number } | null = null
    // 14/12 (TR-08): bản chỉ trượt "mở đầu bằng xung đột" được kể lại TỐI ĐA 1 lần; lần đó không đạt trọn thì trả bản ấy lên C1 kèm nhãn
    let moDau: Record<string, unknown> | null = null
    let truocTruot = '' // 14/12 (rà soát 2.4): trượt đúng các luật như lần trước → kể lại không chữa được, dừng, không gọi lần 3
    for (let lan = 1; lan <= SO_LAN; lan++) {
      await ghi({ trang_thai: 'dang_chay', tien_do: `Lần ${lan}/${SO_LAN}: đang kể lại truyện…` })
      const v = await vietTruyen(body.phieu, undefined, gopY, banTruoc, body.y_chon, body.ghi_chu_y)
      chiPhi += tienGpt(v.usage)
      await ghi({ trang_thai: 'dang_chay', tien_do: `Lần ${lan}/${SO_LAN}: giám khảo đang chấm "${v.truyen.ten}"…` })
      if (body.phieu.khai_niem) v.truyen.khai_niem = body.phieu.khai_niem
      v.truyen.kho_id = body.y_chon.kho_id // lưu mã truyện vàng vào tập (07/12)
      const c = await chamTruyen(v.truyen, undefined, body.y_chon.kho_id)
      chiPhi += tienGpt(c.usage)
      // TR-06 (13/12): mã ước cả phim ngay ở trạm 2 — quá trần thì không được lên C1 (trước đây lọt qua, trạm 3 mới chặn, anh lặp vòng)
      const uoc = uocTuTruyen(v.truyen.ban_chu ?? ''), quaDai = uoc.giay > GIAY_UOC_TOI_DA
      const ketLuan = quaDai && c.ket_luan === 'dat' ? 'truot' : c.ket_luan
      cuoi = { ...v.truyen, dung: c.dung, cham: c.cham, diem_hay: c.diem_hay, nhan_xet_hay: c.nhan_xet_hay, ket_luan: ketLuan, nhan_xet: c.nhan_xet, so_chu: c.so_chu, lan, chi_phi_usd: chiPhi, mo_hinh: v.mo_hinh,
        qua_dai: quaDai ? giayHien(uoc.giay) : undefined, sat_tran: uoc.sat_tran || undefined }
      if (ketLuan === 'dat') break
      if (moDau) { cuoi = { ...moDau, ket_luan: 'dat', lan, chi_phi_usd: chiPhi }; break } // đã kể lại 1 lần vì TR-08 mà chưa đạt trọn → lên C1 bản chỉ vướng mở đầu
      if (chiVuongMoDau(cuoi as never)) { const m = c.cham.find((x) => x.ma === 'TR-08'); moDau = { ...cuoi, mo_dau_chua_dat: m ? `${m.ly_do} (trích: "${m.bang_chung}")` : 'Câu đầu chưa nêu xung đột' } }
      if (c.dung) { if (gonNhat) cuoi = { ...gonNhat.ban, lan, chi_phi_usd: chiPhi }; break } // trọng tâm trượt: viết lại không chữa được; đã có bản đạt chất lượng (chỉ vướng độ dài) thì trả bản đó, không bỏ
      if (chiVuongDoDai(cuoi as never)) {
        if (gonNhat && uoc.giay >= gonNhat.giay) { cuoi = { ...gonNhat.ban, lan, chi_phi_usd: chiPhi, khong_gon_duoc: true }; break } // không gọn hơn → dừng, giữ bản ngắn nhất
        gonNhat = { ban: cuoi, giay: uoc.giay }
      } else if (gonNhat) { cuoi = { ...gonNhat.ban, lan, chi_phi_usd: chiPhi } } // lần này trượt chất lượng → vẫn trả bản đạt chất lượng ngắn nhất đã có
      const nayTruot = c.cham.filter((x) => !x.dat).map((x) => x.ma).sort().join(',')
      if (nayTruot && nayTruot === truocTruot) { cuoi = { ...(moDau ? { ...moDau, ket_luan: 'dat' } : cuoi), lan, chi_phi_usd: chiPhi, ...(moDau || gonNhat ? {} : { truot_lap: quaDai ? `${nayTruot} + quá dài` : nayTruot }) }; break } // có bản chỉ vướng độ dài (gonNhat) thì trả bản đó, lý do là độ dài
      truocTruot = nayTruot
      if (lan === SO_LAN) { if (moDau) cuoi = { ...moDau, ket_luan: 'dat', lan, chi_phi_usd: chiPhi }; break } // hết lượt: bản chỉ vướng mở đầu vẫn lên C1 kèm nhãn
      gopY = [...c.cham.filter((x) => !x.dat).map((x) => `${x.ma} trượt — trích: "${x.bang_chung}" — ${x.ly_do}`),
        ...(quaDai ? [`TR-06 trượt (mã đo): truyện này ${uoc.chu_truyen} chữ, ước cả phim (kèm lời bình ngắn nhất) ${giayHien(uoc.giay)} giây > ${GIAY_UOC_TOI_DA} giây. Kể gọn lại còn khoảng ${uoc.ngan_sach_chu} chữ (tối đa ${uoc.ngan_sach_chu_toi_da} chữ) bằng câu chữ (bỏ từ thừa, gộp câu, thoại ngắn lại), GIỮ ĐỦ mọi tình tiết, nhân vật, lời thoại then chốt và cách kết.`] : [])].join('\n')
      banTruoc = v.truyen.ban_chu
    }
    await ketThuc({ trang_thai: 'xong', ket_qua: cuoi })
  } catch (e) {
    // Không trả nửa sản phẩm: chỉ ghi lỗi và chi phí đã tốn (chi phí vẫn được cộng vào tập)
    await ketThuc({ trang_thai: 'loi', loi: String((e as Error).message ?? e) })
  }
}

export const config: Config = { path: '/api/may', background: true, rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
