// Máy điều phối: chạy trên máy chủ theo lịch (5 phút/lần), không cần anh Hải mở app.
// 11/12/2026 (một người ghi): dùng ĐÚNG các hàm áp kết quả của lib/chuyen.mts — áp lại bao nhiêu lần cũng không sinh trùng.
// - Việc nền xong/lỗi mà chưa áp (máy nền áp hụt) → áp. Việc mất hoặc treo → gỡ mã việc, ghi cảnh báo, KHÔNG tự gửi lại (tốn tiền GPT).
// - Trạm 4–5 lỗi: không tự chạy lại (tốn tiền). Trạm 6 (dựng, không tốn tiền) lỗi: tự chạy lại một lần.
// - Tổng chi phí vượt trần: cảnh báo.
import { TRAN_USD } from '../../src/du_lieu/gia.ts'
import { chayWorkflow, docTep, ghiTep } from './gh.mts'
import { apKetQuaGh, apKetQuaViec, bayGio, danhDauQuaDai, dongBoDungLai, dsTap, khoTap, khoViec, suaTap } from './chuyen.mts'

/* eslint-disable @typescript-eslint/no-explicit-any */
type BaoCao = { luc: string; canh_bao: { ma: string; noi_dung: string; luc: string }[]; nhat_ky: { ma: string; viec: string; luc: string }[]; thay: Record<string, number>; thu_lai: Record<string, number> }

const TREO_VIEC = 17 * 60_000, TREO_GH = 45 * 60_000, MAT_VIEC = 6 * 60_000
const tuoi = (iso?: string) => (iso ? Date.now() - Date.parse(iso) : 0)

export async function dieuPhoi(): Promise<BaoCao> {
  const s = khoTap(), viecKho = khoViec()
  const cu = (await s.get('giam_sat', { type: 'json' })) as BaoCao | null
  const bc: BaoCao = { luc: bayGio(), canh_bao: [], nhat_ky: cu?.nhat_ky ?? [], thay: {}, thu_lai: cu?.thu_lai ?? {} }
  const nhat = (ma: string, viec: string) => bc.nhat_ky.unshift({ ma, viec, luc: bayGio() })
  const canh = (ma: string, noi_dung: string) => bc.canh_bao.push({ ma, noi_dung, luc: bayGio() })
  const thay = (k: string) => (bc.thay[k] = cu?.thay?.[k] ?? Date.now(), Date.now() - bc.thay[k])
  const goc = Netlify.env.get('URL') ?? ''

  for (const t0 of await dsTap()) {
    if (!t0 || t0.mau) continue
    const ma = t0.ma
    try {
      // 0 (14/12). Phim đã có mà được dựng lại ngoài app → trỏ bản mới nếu đạt cổng tự kiểm
      if (!t0.gh && t0.phim && t0.tram === 6 && t0.thu_muc) { const m = await dongBoDungLai(ma, goc); if (m?.phim?.run !== t0.phim.run) nhat(ma, `App trỏ sang lần dựng lại ${m?.phim?.run}`) }
      // A. Việc nền (trạm 2, 3, viết lại lời bình)
      if (t0.viec) {
        const id = t0.viec
        const v = (await viecKho.get(id, { type: 'json' })) as any
        if (v && (v.trang_thai === 'xong' || v.trang_thai === 'loi')) {
          const moi = await suaTap(ma, (t) => apKetQuaViec(t, { ...v, id }))
          if (moi && moi.viec !== id) nhat(ma, `Áp kết quả ${v.loai} vào tập (máy nền áp hụt)`)
        } else if (!v && thay(`viec:${id}`) > MAT_VIEC) {
          await suaTap(ma, (t) => (t.viec === id ? { ...t, viec: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: 'Việc gửi đi không tới máy (mất kết nối lúc gửi). Bấm chạy lại.' }] } : null))
          canh(ma, `Trạm ${t0.tram}: việc gửi đi bị mất, cần bấm chạy lại.`)
        } else if (v?.trang_thai === 'dang_chay' && tuoi(v.cap_nhat) > TREO_VIEC) {
          await suaTap(ma, (t) => (t.viec === id ? { ...t, viec: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: `Trạm ${t.tram} treo quá 17 phút. Máy không tự chạy lại (tốn tiền); anh bấm chạy lại nếu muốn.` }] } : null))
          canh(ma, `Trạm ${t0.tram} treo quá 17 phút. Chờ anh quyết.`)
        }
      }
      // B. Trạm 4–6 trên GitHub
      if (t0.gh && t0.thu_muc) {
        const buoc = t0.gh, tm = t0.thu_muc
        const raw = await docTep(`phim/${tm}/ket_qua_${buoc}.json`)
        const k = raw ? JSON.parse(raw) : null
        const tenTram = buoc === 'tai_san' ? 'trạm 4–5' : 'trạm 6'
        if (k?.trang_thai === 'loi' && buoc === 'dung' && (bc.thu_lai[`${tm}:dung`] ?? 0) < 1) { // dựng không tốn tiền: tự chạy lại một lần
          bc.thu_lai[`${tm}:dung`] = 1
          await ghiTep({ [`phim/${tm}/ket_qua_dung.json`]: JSON.stringify({ buoc, trang_thai: 'cho_chay_lai' }) }, `điều phối: ${tm} chạy lại dung`)
          await chayWorkflow(tm, 'dung')
          await suaTap(ma, (t) => (t.gh === 'dung' ? { ...t, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: `Máy tự chạy lại trạm 6 (lần trước lỗi: ${String(k.loi ?? '').slice(0, 200)}).` }] } : null))
          nhat(ma, 'Chạy lại trạm 6')
        } else if (k?.trang_thai === 'xong' || k?.trang_thai === 'loi') {
          const moi = await suaTap(ma, (t) => apKetQuaGh(t, buoc, k))
          if (buoc === 'tai_san' && k.qua_dai != null) await danhDauQuaDai(ma, tm)
          if (moi && !moi.gh) nhat(ma, `Ghi kết quả ${tenTram}`)
          if (k.trang_thai === 'loi') canh(ma, `${tenTram} lỗi: ${String(k.loi ?? '').slice(0, 200)}`)
          if (buoc === 'dung' && k.trang_thai === 'xong' && goc) for (const u of [k.phim_bia, k.phim_doc, k.phim]) { const ten = String(u ?? '').match(/\/([\w-]+\.(?:mp4|jpg))$/)?.[1]; if (ten) await fetch(`${goc}/xem-phim/${ten}?v=${k.run}`).then((r) => r.arrayBuffer()).catch(() => {}) }
        } else if (thay(`gh:${tm}:${buoc}:${k?.run ?? '-'}`) > TREO_GH) {
          await suaTap(ma, (t) => (t.gh === buoc ? { ...t, gh: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: `${tenTram} quá 45 phút chưa xong. Anh bấm chạy lại (ảnh/tiếng đã có không tốn tiền lần hai).` }] } : null))
          canh(ma, `${tenTram} quá 45 phút chưa xong.`)
        }
      }
      // C. Trần tiền cả phim
      const tong = Object.values(t0.chi_phi ?? {}).reduce((a: number, x: any) => a + (Number(x) || 0), 0) as number
      if (tong > TRAN_USD) canh(ma, `Tổng chi phí ${tong.toFixed(2)} USD, vượt trần ${TRAN_USD} USD/phim.`)
    } catch (e) {
      canh(ma, `Máy điều phối gặp lỗi khi xử lý tập: ${String((e as Error).message ?? e).slice(0, 200)}`)
    }
  }
  bc.nhat_ky = bc.nhat_ky.slice(0, 30)
  await s.setJSON('giam_sat', bc)
  return bc
}
