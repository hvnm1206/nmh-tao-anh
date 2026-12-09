// Máy điều phối: chạy trên máy chủ theo lịch (5 phút/lần), không cần anh Hải mở app.
// - Việc xong mà chưa ai mở trang tập → tự ghi kết quả vào tập và đẩy tập sang cổng/trạm kế (đúng như app làm khi đang mở).
// - Việc trạm 1–3 lỗi hoặc treo → KHÔNG tự gửi lại (gửi lại là tốn tiền GPT khi chưa hỏi — audit 04/12); ghi cảnh báo, chờ anh bấm.
// - Trạm 4–5 (vẽ ảnh, tốn tiền) lỗi → không tự chạy lại; trạm 6 (dựng, không tốn tiền) lỗi → tự chạy lại một lần.
// - Tập vượt ngân sách → cảnh báo.
// Chỉ nhận kết quả đã xong quá 90 giây: nếu app đang mở, app đã tự nhận trước (tránh hai bên cùng ghi).
import { getStore } from '@netlify/blobs'
import { NGAN_SACH_TAP, uocTram45 } from '../../src/du_lieu/gia.ts'
import { chayWorkflow, docTep, ghiTep } from './gh.mts'
import { viecConHieuLuc } from '../../src/du_lieu/viec.ts'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Tap = any
type BaoCao = { luc: string; canh_bao: { ma: string; noi_dung: string; luc: string }[]; nhat_ky: { ma: string; viec: string; luc: string }[]; thay: Record<string, number>; thu_lai: Record<string, number> }

const CHO_APP = 90_000, TREO_VIEC = 17 * 60_000, TREO_GH = 45 * 60_000, MAT_VIEC = 6 * 60_000
const bayGio = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 16) // giờ Việt Nam, cùng dạng với app
const tuoi = (iso?: string) => (iso ? Date.now() - Date.parse(iso) : 0)

function apKetQuaViec(t: Tap, v: any): { tap: Tap } {
  const kq = v.ket_qua, luc = bayGio(), ls = (x: object) => [...t.lich_su, { luc, hanh_dong: 'tram_xong', ...x }]
  if (!viecConHieuLuc(t, v.loai)) return { tap: { ...t, viec: undefined, lich_su: ls({ tu: t.tram, den: t.tram, ghi_chu: `Bỏ kết quả ${v.loai} đến muộn: tập đã ở trạm ${t.tram}, giữ nguyên.` }) } }
  if (v.loai === 'y_truyen') return { tap: { ...t, viec: undefined, y_truyen: { ds: kq.y, chi_phi_usd: kq.chi_phi_usd }, tram: 1, trang_thai: 'cho_duyet',
    chi_phi: { ...t.chi_phi, t1: (t.chi_phi?.t1 ?? 0) + kq.chi_phi_usd },
    lich_su: ls({ tu: 1, den: 1, ghi_chu: `Trạm 1 xong (máy tự ghi): 3 ý truyện (${kq.y.map((x: any) => x.ten_tam).join(' · ')}). Chờ C0.` }) } }
  if (v.loai === 'tram2') { const dat = kq.ket_luan === 'dat'; return { tap: { ...t, ten: kq.ten, chu_de: kq.chu_de, truyen: { ...kq, luc }, tram: 2, viec: undefined,
    chi_phi: { ...t.chi_phi, t12: (t.chi_phi?.t12 ?? 0) + kq.chi_phi_usd }, trang_thai: dat ? 'cho_duyet' : 'dang_lam',
    lich_su: ls({ tu: t.tram, den: 2, ghi_chu: dat ? `Trạm 1–2 xong (máy tự ghi): "${kq.ten}" đạt ở lần ${kq.lan}, chờ C1.` : `Trượt luật sau ${kq.lan} lần viết, không đưa lên C1.` }) } } }
  if (v.loai === 'tram3') {
    return { tap: { ...t, viec: undefined, phan_canh: { ...kq, luc }, tram: kq.dat ? 4 : 3, trang_thai: 'dang_lam', thu_muc: undefined, gh: undefined, tai_san: undefined, phim: undefined,
      chi_phi: { ...t.chi_phi, t3: (t.chi_phi?.t3 ?? 0) + kq.chi_phi_usd },
      lich_su: ls({ tu: 3, den: kq.dat ? 4 : 3, ghi_chu: kq.dat ? `Trạm 3 xong (máy tự ghi): ${kq.kich_ban.canh.length} cảnh, cần vẽ ${kq.spec.anh.length} ảnh.` : `Trạm 3 chưa đạt sau ${kq.lan} lần: ${kq.kiem.join('; ')}` }) } }
  }
  return { tap: { ...t, viec: undefined } }
}

export async function dieuPhoi(): Promise<BaoCao> {
  const s = getStore({ name: 'du_lieu', consistency: 'strong' }), viecKho = getStore({ name: 'viec', consistency: 'strong' })
  const cu = (await s.get('giam_sat', { type: 'json' })) as BaoCao | null
  const bc: BaoCao = { luc: bayGio(), canh_bao: [], nhat_ky: cu?.nhat_ky ?? [], thay: {}, thu_lai: cu?.thu_lai ?? {} }
  const nhat = (ma: string, viec: string) => bc.nhat_ky.unshift({ ma, viec, luc: bayGio() })
  const canh = (ma: string, noi_dung: string) => bc.canh_bao.push({ ma, noi_dung, luc: bayGio() })
  const thay = (k: string) => (bc.thay[k] = cu?.thay?.[k] ?? Date.now(), Date.now() - bc.thay[k])
  const { blobs } = await s.list({ prefix: 'tap/' })

  for (const b of blobs) {
    const doc = await s.getWithMetadata(b.key, { type: 'json' })
    let t = doc?.data as Tap
    if (!t || t.mau) continue
    const goc0 = JSON.stringify(t)
    try {
      // A. Việc trạm 1–3 chạy nền
      if (t.viec) {
        const v = (await viecKho.get(t.viec, { type: 'json' })) as any
        const khoa = `viec:${t.viec}`
        const loiHoacTreo = v && (v.trang_thai === 'loi' || (v.trang_thai === 'dang_chay' && tuoi(v.cap_nhat) > TREO_VIEC))
        if (v?.trang_thai === 'xong' && tuoi(v.cap_nhat) > CHO_APP) {
          t = apKetQuaViec(t, v).tap; nhat(t.ma, `Ghi kết quả ${v.loai} vào tập`)
        } else if (!v && thay(khoa) > MAT_VIEC) {
          t = { ...t, viec: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: 'Việc gửi đi không tới máy (mất kết nối lúc gửi). Bấm chạy lại.' }] }
          canh(t.ma, `Trạm ${t.tram}: việc gửi đi bị mất, cần bấm chạy lại.`)
        } else if (loiHoacTreo) {
          const lyDo = v.trang_thai === 'loi' ? `lỗi: ${v.loi}` : 'treo quá 17 phút'
          t = { ...t, viec: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: `Trạm ${t.tram} ${lyDo}. Máy không tự chạy lại (tốn tiền); anh bấm chạy lại nếu muốn.` }] }
          canh(t.ma, `Trạm ${t.tram} ${lyDo}. Chờ anh quyết, máy không tự chạy lại.`)
        }
      }
      // B. Trạm 4–6 trên GitHub
      if (t.gh && t.thu_muc) {
        const buoc = t.gh as 'tai_san' | 'dung'
        const raw = await docTep(`phim/${t.thu_muc}/ket_qua_${buoc}.json`)
        const k = raw ? JSON.parse(raw) : null
        const khoa = `gh:${t.thu_muc}:${buoc}:${k?.run ?? '-'}`
        const tenTram = buoc === 'tai_san' ? 'trạm 4–5' : 'trạm 6'
        const thuLai = async (lyDo: string) => {
          const kk = `${t.thu_muc}:${buoc}`
          if (buoc === 'dung' && (bc.thu_lai[kk] ?? 0) < 1) { // chỉ tự chạy lại bước dựng (không tốn tiền)
            bc.thu_lai[kk] = (bc.thu_lai[kk] ?? 0) + 1
            await ghiTep({ [`phim/${t.thu_muc}/ket_qua_${buoc}.json`]: JSON.stringify({ buoc, trang_thai: 'cho_chay_lai' }) }, `điều phối: ${t.thu_muc} chạy lại ${buoc}`)
            await chayWorkflow(t.thu_muc, buoc)
            t = { ...t, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: `Máy tự chạy lại ${tenTram} (lần trước ${lyDo}); ảnh/tiếng đã có giữ nguyên.` }] }
            nhat(t.ma, `Chạy lại ${tenTram} (${lyDo})`)
          } else {
            const ghiChu = buoc === 'dung' ? `${tenTram} ${lyDo} (đã tự chạy lại một lần). Cần xem.` : `${tenTram} ${lyDo}. Máy không tự vẽ lại (tốn tiền); anh bấm "Chạy lại trạm 4–5" nếu muốn.`
            t = { ...t, gh: undefined, lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: t.tram, den: t.tram, ghi_chu: ghiChu }] }
            canh(t.ma, ghiChu)
          }
        }
        if (k?.trang_thai === 'xong' && tuoi(k.luc) > CHO_APP) {
          if (buoc === 'tai_san') {
            const uoc = uocTram45(k.so_anh ?? 0, k.so_giong ?? 0)
            t = { ...t, gh: undefined, tram: 5, trang_thai: 'cho_duyet', tai_san: { so_anh: k.so_anh ?? 0, so_giong: k.so_giong ?? 0, run: k.run, chi_phi_uoc: uoc }, chi_phi: { ...t.chi_phi, t45: k.usd ?? uoc }, // usd = chi phí thật cả tập (cộng mọi lần vẽ) do máy tính từ token; gán, không cộng dồn (trước đây cộng hai lần)
              lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 4, den: 5, ghi_chu: `Trạm 4–5 xong (máy tự ghi): vẽ mới ${k.so_anh} ảnh, đọc ${k.so_giong} câu (${k.usd != null ? 'thật ' + k.usd.toFixed(2) : 'ước ' + uoc.toFixed(2)} USD cả tập). Chờ C2.` }] }
          } else {
            t = { ...t, gh: undefined, tram: 6, trang_thai: 'cho_duyet', phim: { url: k.phim, thoi_luong: k.thoi_luong ?? 0, run: k.run, doc: k.phim_doc },
              lich_su: [...t.lich_su, { luc: bayGio(), hanh_dong: 'tram_xong', tu: 6, den: 6, ghi_chu: `Trạm 6 xong (máy tự ghi): phim ${Math.round(k.thoi_luong ?? 0)} giây. Chờ C3.` }] }
          }
          nhat(t.ma, `Ghi kết quả ${tenTram}`)
        } else if (k?.trang_thai === 'loi') await thuLai(`lỗi: ${k.loi ?? 'xem workflow'}`)
        else if (k?.trang_thai !== 'xong' && thay(khoa) > TREO_GH) await thuLai('quá 45 phút chưa xong')
      }
      // C. Ngân sách: tổng chi đã tính vượt mức thì báo
      const tong = Object.values(t.chi_phi ?? {}).reduce((a: number, x: any) => a + (Number(x) || 0), 0) as number
      if (tong > NGAN_SACH_TAP * 1.25) canh(t.ma, `Tổng chi phí ${tong.toFixed(2)} USD, vượt ngân sách ${NGAN_SACH_TAP} USD/tập.`)
    } catch (e) {
      canh(t.ma, `Máy điều phối gặp lỗi khi xử lý tập: ${String((e as Error).message ?? e).slice(0, 200)}`)
    }
    // Ghi có điều kiện (04/12): trong lúc máy điều phối đang xử lý, trình duyệt có thể vừa ghi bản mới hơn → không ghi đè, lần chạy sau làm lại
    if (JSON.stringify(t) !== goc0 && doc?.etag) {
      const kq = await s.setJSON(b.key, { ...t, ban: ((t as Tap & { ban?: number }).ban ?? 0) + 1 }, { onlyIfMatch: doc.etag })
      if (!kq.modified) canh(t.ma, 'Tập vừa được cập nhật từ trình duyệt trong lúc máy điều phối xử lý — bỏ lần ghi này, lần chạy sau làm lại.')
    }
  }
  bc.nhat_ky = bc.nhat_ky.slice(0, 30)
  await s.setJSON('giam_sat', bc)
  return bc
}
