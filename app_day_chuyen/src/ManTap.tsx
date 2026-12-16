import { useEffect, useState } from 'react'
import { ANH_HO, GIONG, KICH_BAN_HO, TEN_AI, THE_TRI_THUC, THONG_SO_PHIM_HO, TRAM, TRUYEN_VO, anh, tieng, type Tap } from './du_lieu/mau'
import { Nhan, NutPhu, Trong, the } from './chung'
import { chamTruyen, useKho, uocTram45, uocCaPhim, GIA_ANH, TRAN_USD, vietLaiLoiBinh, type KetQuaPhanCanh } from './kho'
import { GIAY_TOI_DA, GIAY_UOC_TOI_DA, giayHien, uocTuTruyen, chiVuongDoDai } from './du_lieu/thoi_luong'
import SO from './du_lieu/so_lieu.json' with { type: 'json' }
import { goiYDang, gioVN } from './du_lieu/lich_dang'
const TUONG_PHAN = SO.hinh.tuong_phan_toi_thieu
import type { Tap as TapT } from './du_lieu/mau'

// Phim phát qua /xem-phim/<tên>?v=<lần dựng> của app: CDN của app giữ sẵn phim (máy chủ gọi trước một lần khi phim dựng xong),
// nên tải trên điện thoại lấy thẳng từ CDN, không qua hàm máy chủ (hàm bị giới hạn 10 giây — nghi phạm "kẹt" ngày 11/12).
// iPhone (app mở từ màn hình chính) KHÔNG tải được file qua link (trang trắng, không có nút quay lại). Cách chắc:
// bấm lần 1 tải phim vào app (hiện %), bấm lần 2 mở bảng Chia sẻ → "Lưu video" (navigator.share phải nằm ngay trong cú bấm).
// Không tự tải trước khi mở trang (11/12): trước đây app tự kéo cả hai bản ~24 MB mỗi lần mở trang, làm chậm trên 4G.
function LuuVaoMay({ url, run, ten, nhan }: { url: string; run: string; ten: string; nhan: string }) {
  const [tep, setTep] = useState<File | null>(null)
  const [phan, setPhan] = useState<number | null>(null)
  const [tt, setTt] = useState('')
  useEffect(() => { setTep(null); setPhan(null) }, [url, run])
  const tai = async () => {
    setPhan(0); setTt('')
    try {
      const r = await fetch(phatPhim(url, run))
      if (!r.ok || !r.body) throw new Error('máy chủ trả ' + r.status)
      const tong = Number(r.headers.get('content-length')) || 0, doc = r.body.getReader(), khuc: Uint8Array[] = []
      let co = 0
      for (;;) { const { value, done } = await doc.read(); if (done) break; khuc.push(value); co += value.length; if (tong) setPhan(Math.round((co / tong) * 100)) }
      if (tong && co < tong) throw new Error(`tải thiếu (${co}/${tong} byte)`)
      setTep(new File(khuc as BlobPart[], ten, { type: ten.endsWith('.jpg') ? 'image/jpeg' : 'video/mp4' }))
      setTt(`Đã sẵn sàng (${(co / 1e6).toFixed(1)} MB). Bấm lần nữa để lưu.`)
    } catch (e) { setTt('Không tải được phim: ' + (e as Error).message + '. Bấm lại để thử lần nữa.') }
    finally { setPhan(null) }
  }
  const bam = () => {
    if (phan !== null) return
    if (!tep) { void tai(); return }
    // 14/12 (anh Hải: trên máy tính bấm Lưu chỉ mở bảng Chia sẻ của Windows, không có chỗ lưu): bảng Chia sẻ chỉ dùng trên điện thoại/máy tính bảng
    // (màn cảm ứng — trên iPhone đó là đường lưu duy nhất); máy tính dùng chuột thì tải thẳng về thư mục Tải về.
    const dienThoai = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    if (dienThoai && navigator.canShare?.({ files: [tep] })) {
      navigator.share({ files: [tep] }).then(() => setTt('Đã mở bảng Chia sẻ.')).catch((e) => { if ((e as Error).name !== 'AbortError') setTt('Lỗi: ' + (e as Error).message + ' — bấm lại nút.') })
      return
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(tep); a.download = ten; document.body.appendChild(a); a.click(); a.remove()
    setTt('Đã tải về mục Tải về của máy.')
  }
  const chu = phan !== null ? `Đang tải phim… ${phan}%` : tep ? nhan : nhan.replace('Lưu', 'Chuẩn bị')
  return <div className="mb-2"><button onClick={bam} disabled={phan !== null} className="w-full rounded-lg bg-[var(--nau)] px-4 py-3 text-base font-semibold text-white disabled:opacity-60 md:w-auto">{chu}</button>
    {tt && <div className="mt-1 text-xs text-stone-600">{tt}</div>}</div>
}

const phatPhim = (url: string, run?: string) => { const m = url.match(/github\.com\/hvnm1206\/nmh-tao-anh\/releases\/download\/phim\/([\w-]+\.(?:mp4|jpg))$/); return m ? `/xem-phim/${m[1]}${run ? `?v=${run}` : ''}` : url }

// Bảng tương phản nhân vật/nền (đo trên ảnh thật sau trạm 4, luật HI-02)
function TuongPhan({ ds }: { ds: { anh: string; nen: string; ti_le: number; dat: boolean }[] }) {
  const kem = ds.filter((x) => !x.dat)
  return <div className={`rounded-lg p-3 text-sm ${kem.length ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
    <b>Tương phản nhân vật / nền (cần ≥ {TUONG_PHAN} : 1):</b> {kem.length ? `${kem.length} chỗ kém — nhân vật sẽ chìm trên điện thoại:` : 'đạt hết.'}
    {kem.length > 0 && <ul className="ml-4 list-disc">{kem.map((x) => <li key={x.anh + x.nen}>{x.anh} trên nền {x.nen}: {x.ti_le.toFixed(1)} : 1</li>)}</ul>}
    {kem.length > 0 && <div className="mt-1 text-xs">Anh có thể trả lại C2 kèm ghi chú (vd "nhân vật X màu sáng hơn") để máy phân cảnh và vẽ lại.</div>}
  </div>
}

import { timKhaiNiem } from './du_lieu/khai_niem'
import { knHieuLuc, vangCua } from './du_lieu/danh_sach_vang'
import { soanLoiDang } from './loi_dang'
import type { KetCham, TruyenMay } from './du_lieu/mau'

export const PHIM_HO = '/phim/vua_ho_2d.mp4' // bản 720p, dựng lại từ tap_2d_ho bằng may_2d

const kb = KICH_BAN_HO
const thuTuLoi = Object.keys(kb.loi)
const TRUYEN_HO = { ten: kb.ten, chu_de: 'Giao việc rõ ràng (SMART)', co_che: 'Mục tiêu mơ hồ thì mỗi người tự chọn thước đo dễ đạt nhất với mình', nguon: 'Sáng tác', vai: 'Hổ, Trâu, Khỉ, Cáo, Cú',
  ban_chu: thuTuLoi.map((k) => (kb.loi[k].ai === 'ke' ? kb.loi[k].chu : `– ${TEN_AI[kb.loi[k].ai]}: ${kb.loi[k].chu}`)).join('\n') }
export const TRUYEN_VO_CHAM = { ten: 'Cái vỏ hạt', chu_de: 'Thuyết cửa sổ vỡ', co_che: 'Vi phạm nhỏ dễ thấy để yên thành chuẩn mực, lan cả sang vi phạm loại khác; việc sửa được nhìn thấy cũng lan', nguon: 'Sáng tác', vai: 'Kiến',
  ban_chu: [...TRUYEN_VO.doan, TRUYEN_VO.chot].join('\n\n') }

function TheTriThucNho({ ma }: { ma: string }) {
  const t = THE_TRI_THUC.find((x) => x.ma === ma)!
  return (
    <div className={the('p-5')}>
      <div className="mb-2 flex flex-wrap items-center gap-2"><Nhan mau="nau">{t.ma}</Nhan><span className="font-semibold">{t.ten}</span><Nhan>{t.trang_thai}</Nhan></div>
      <dl className="grid grid-cols-[100px_1fr] gap-x-3 gap-y-2 text-sm md:grid-cols-[140px_1fr] md:gap-x-4">
        <dt className="text-stone-500">Định nghĩa</dt><dd>{t.dinh_nghia}</dd>
        <dt className="text-stone-500">Cơ chế</dt><dd>{t.co_che}</dd>
        <dt className="text-stone-500">Giới hạn</dt><dd>{t.gioi_han}</dd>
        <dt className="text-stone-500">Mức bằng chứng</dt><dd>{t.bang_chung}</dd>
        <dt className="text-stone-500">Nguồn</dt><dd>{t.nguon.join(' · ')}</dd>
      </dl>
      <p className="mt-3 text-xs text-stone-500">Bản đủ 16 mục: thư viện Project, thu_vien/tri_thuc/.</p>
    </div>
  )
}

function TheQuanTriHo() {
  const t = kb.the
  return (
    <div className="rounded-xl border border-[var(--vien)] bg-[#f6efe0] p-5 text-[#4a2e14]">
      <div className="text-xs font-bold tracking-wide">{t.nhom}</div>
      <div className="mt-1 text-lg font-bold">{t.tieu_de}</div>
      {t.doan ? <p className="mt-2 font-serif text-[15px] leading-7">{t.doan}</p> : <ul className="mt-2 flex flex-wrap gap-3 text-sm">{(t.y ?? []).map((y) => <li key={y} className="rounded bg-white/70 px-2 py-1">✓ {y}</li>)}</ul>}
      <div className="mt-3 text-sm italic">Câu hỏi: {t.hoi}</div>
    </div>
  )
}

export function BangCham({ cham, tieu_de, phu }: { cham: KetCham[] | null; tieu_de?: string; phu?: React.ReactNode }) {
  const kho = useKho()
  const theoMa = new Map((cham ?? []).map((c) => [c.ma, c]))
  return (
    <div className={the('overflow-hidden')}>
      <div className="flex items-center justify-between border-b border-[var(--vien)] bg-[var(--nen)] px-4 py-2 text-sm font-semibold"><span>{tieu_de ?? 'Điểm từng luật (giám khảo AI)'}</span>{phu}</div>
      <table className="w-full text-sm">
        <tbody>
          {kho.luat.filter((l) => l.ma.startsWith('TR-') && l.ap.includes('cham')).map((l) => {
            const c = theoMa.get(l.ma)
            return (
              <tr key={l.ma} className="border-b border-[var(--vien)] align-top last:border-0">
                <td className="w-16 px-4 py-2 font-mono text-xs">{l.ma}</td>
                <td className="py-2 pr-3 text-stone-700">
                  {!c && <span>{l.noi_dung.split(':')[0].split('.')[0]}.</span>}
                  {c && <><div className="italic text-stone-800">“{c.bang_chung}”</div><div className="mt-1 text-xs text-stone-600">{c.ly_do}</div></>}
                </td>
                <td className="w-28 px-3 py-2 text-right">{!c ? <Nhan mau="vang">Chưa chấm</Nhan> : c.dat ? <Nhan mau="xanh">Đạt</Nhan> : <Nhan mau="do">Trượt</Nhan>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ChamLuat({ truyen }: { truyen: { ten: string; chu_de: string; co_che?: string; nguon: string; vai: string; ban_chu: string } }) {
  const [kq, setKq] = useState<{ cham: KetCham[]; nhan_xet: string; ket_luan: string; chi_phi_usd: number } | null>(null)
  const [dang, setDang] = useState(false)
  const [loi, setLoi] = useState('')
  return (
    <div className="space-y-3">
      <BangCham cham={kq?.cham ?? null} phu={<NutPhu className="!px-3 !py-1 text-xs" disabled={dang} onClick={async () => { setDang(true); setLoi(''); try { setKq(await chamTruyen(truyen)) } catch (e) { setLoi(String((e as Error).message)) } setDang(false) }}>{dang ? 'Đang chấm… (~20–40 giây)' : kq ? 'Chấm lại' : 'Chấm bằng giám khảo'}</NutPhu>} />
      {loi && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Lỗi: {loi}</div>}
      {kq && <div className={the('p-3 text-sm')}><b>{kq.ket_luan === 'dat' ? 'Kết luận: đạt' : 'Kết luận: trượt'}</b> · {kq.nhan_xet} <span className="text-xs text-stone-500">· chi phí {kq.chi_phi_usd.toFixed(3)} USD</span></div>}
    </div>
  )
}

function TruyenMayXem({ t }: { t: TruyenMay }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.2fr_1fr]">
      <div className={the('p-6')}>
        <div className="mb-1 text-xs text-stone-500">Nguồn: {t.nguon} · Vai: {t.vai}</div>
        <h3 className="mb-3 text-xl font-bold">{t.ten}</h3>
        <div className="space-y-3 whitespace-pre-line font-serif text-[15px] leading-7">{t.ban_chu.split(/\n\s*\n/).map((d, i) => <p key={i}>{d}</p>)}</div>
        <p className="mt-3 text-xs text-stone-500">{t.so_chu} chữ · {t.lan ? `kể lần ${t.lan}` : 'nguyên văn truyện sáng tác đã duyệt'} · {t.mo_hinh} · chi phí trạm 2: {t.chi_phi_usd.toFixed(3)} USD</p>
        {t.uoc_giay != null && (() => { // 14/12: hiện theo cách ước HIỆN HÀNH (tập cũ lưu số theo cách ước cũ) và đúng nút đang có
          const u = uocTuTruyen(t.ban_chu), g = giayHien(u.giay), qua = u.giay > GIAY_UOC_TOI_DA, chiDai = chiVuongDoDai(t)
          return <p className={`mt-1 text-xs ${qua ? 'font-semibold text-red-700' : u.sat_tran ? 'font-semibold text-amber-800' : 'text-stone-600'}`}>Ước phim (truyện + lời bình ngắn nhất): ~{g} giây {qua
            ? (chiDai ? `— quá ${GIAY_UOC_TOI_DA} giây. Truyện đạt chất lượng nhưng không gọn hơn được mà giữ đủ tình tiết; máy không cắt truyện, không kể lại. Bấm "Chọn truyện khác" (không tốn tiền).` : `— quá ${GIAY_UOC_TOI_DA} giây nên C1 không duyệt được. Máy không cắt truyện: chọn truyện khác (không tốn tiền), hoặc "Kể gọn lại (giữ đủ tình tiết)" — tối đa 3 lần, khoảng 0,10 USD, kể gọn không ngắn hơn thì máy dừng ngay.`)
            : chiDai ? `— vừa trần theo cách ước hiện hành (trước đây bị chặn oan vì cộng dự phòng). Bấm "Xét lại độ dài" (không tốn tiền) để lên C1.`
            : u.sat_tran ? `— SÁT TRẦN ${GIAY_TOI_DA} giây (ước sớm lệch ±3 giây). Trạm 3 tính lại theo cảnh thật và co lời bình; trạm 4 đọc giọng, đo thật, quá trần thì KHÔNG vẽ ảnh.` : `(trần ${GIAY_TOI_DA} giây; lời bình sẽ co theo chỗ còn lại).`}</p> })()}
        {t.truot_lap && <p className="mt-1 rounded bg-red-50 p-2 text-xs font-semibold text-red-800">Máy dừng: trượt đúng luật {t.truot_lap} hai lần liền — kể lại không chữa được nên máy không gọi lần 3 (đỡ tốn tiền). Xem lý do từng luật bên dưới.</p>}
        {t.mo_dau_chua_dat && <p className="mt-1 rounded bg-amber-50 p-2 text-xs font-semibold text-amber-900">Mở đầu chưa nêu xung đột (luật TR-08, máy đã kể lại 1 lần): {t.mo_dau_chua_dat}. Anh xem câu đầu rồi quyết: duyệt C1, hoặc "Trả lại" kèm ghi chú để máy kể lại (~0,03–0,04 USD mỗi lần kể, tối đa 3 lần).</p>}
        <div className="mt-4 rounded-lg bg-[#f6efe0] p-3 text-xs text-[#4a2e14]"><b>Chủ đề:</b> {t.chu_de}<br /><b>Cơ chế:</b> {t.co_che}<br /><b>Vì sao hợp chủ đề:</b> {t.ly_do_hop_chu_de}</div>
      </div>
      <div className="space-y-3">
        <BangCham cham={t.cham} />
        {t.diem_hay !== undefined && <div className={the('p-3 text-sm')}><b>Độ hay: {t.diem_hay}/10</b> {t.diem_hay >= 7 ? <Nhan mau="xanh">đủ hay</Nhan> : <Nhan mau="do">còn nhạt</Nhan>}<div className="mt-1 text-stone-700">{t.nhan_xet_hay}</div></div>}
        <div className={the('p-3 text-sm')}><b>{t.ket_luan !== 'dat' ? 'Giám khảo: còn trượt' : t.mo_dau_chua_dat ? 'Giám khảo: đạt các luật khác và đủ hay; riêng mở đầu (TR-08) chưa đạt — xem nhãn trên' : 'Giám khảo: đạt đủ luật và đủ hay'}</b> · {t.nhan_xet}</div>
      </div>
    </div>
  )
}

function taiVe(ten: string, du_lieu: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(du_lieu, null, 1)], { type: 'application/json' }))
  const a = document.createElement('a'); a.href = url; a.download = ten; a.click(); URL.revokeObjectURL(url)
}

export function LoiBinhXem({ lb }: { lb: { van_ban: string; hoi?: string; khai_niem?: string; ung_dung?: string; lien_he: string; nhan_xet?: string; dat?: boolean } | null | undefined }) {
  if (!lb) return null
  return (
    <div className="rounded-xl border border-[var(--vien)] bg-[#f6efe0] p-5 text-[#4a2e14]">
      <div className="text-xs font-bold tracking-wide">LỜI BÌNH{lb.khai_niem && <span className="ml-2 rounded bg-[#4a2e14] px-2 py-0.5 font-semibold normal-case tracking-normal text-white">{lb.khai_niem}</span>}</div>
      <div className="mt-2 space-y-2 whitespace-pre-line font-serif text-[15px] leading-7">{lb.van_ban}</div>
      {lb.hoi && <div className="mt-2 font-serif text-[15px] font-semibold leading-7">{lb.hoi}</div>}
      <div className="mt-2 text-sm italic">{lb.lien_he}</div>
      {lb.ung_dung && <div className="mt-3 border-t border-[#e6d6b8] pt-2 text-sm leading-6"><b>Ứng dụng (cho bài đăng, tài liệu — không đọc trong phim):</b> {lb.ung_dung}</div>}
      {lb.nhan_xet && <div className="mt-3 border-t border-[#e6d6b8] pt-2 text-xs text-stone-600"><b>Giám khảo lời bình{lb.dat === false ? ' (TRƯỢT)' : lb.dat ? ' (đạt)' : ''}:</b> {lb.nhan_xet}</div>}
    </div>
  )
}

export function PhanCanhXem({ pc }: { pc: KetQuaPhanCanh }) {
  const kb = pc.kich_ban
  // Lời bình trượt giám khảo: máy dừng trước khi phân cảnh (audit 04/12) — chỉ có lời bình và lý do trượt
  if (!kb || !pc.spec) return (
    <div className="space-y-4">
      <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800"><b>Máy dừng chờ anh.</b> {pc.kiem.join(' · ')}</div>
      <LoiBinhXem lb={pc.loi_binh} />
    </div>
  )
  const anhSan = new Set(pc.spec.chep_tu_tap_2d_ho)
  const theoTen = new Map(pc.spec.anh.map((a) => [a.ten, a]))
  const tenAi = (ai: string) => (ai === 'ke' ? 'Người kể' : pc.nhan_vat.find((n) => n.id === ai)?.loai ?? ai)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {pc.dat ? <Nhan mau="xanh">PC-01 lời trùng nguyên văn ✓</Nhan> : <Nhan mau="do">Chưa đạt kiểm</Nhan>}
        {pc.dat && <Nhan mau="xanh">PC-02 thoại ở cảnh nhân vật ✓</Nhan>}
        <Nhan mau="nau">{kb.canh.length} cảnh</Nhan><Nhan>{kb.canh.filter((c) => c.kieu === 'tranh').length} tranh</Nhan><Nhan>{kb.canh.filter((c) => c.kieu === 'nv').length} hoạt hình</Nhan>
        {pc.uoc_giay != null && <Nhan mau={pc.uoc_giay > GIAY_UOC_TOI_DA ? 'do' : 'xanh'}>ước phim {pc.uoc_giay} giây</Nhan>}
        {pc.uoc_usd != null && <Nhan mau={pc.uoc_usd > TRAN_USD ? 'do' : 'xanh'}>ước cả phim {pc.uoc_usd.toFixed(2)} USD</Nhan>}
        <span className="text-xs text-stone-500">làm lần {pc.lan} · chi phí trạm 3: {pc.chi_phi_usd.toFixed(3)} USD</span>
        <span className="flex flex-wrap gap-2 md:ml-auto"><NutPhu className="!px-3 !py-1 text-xs" onClick={() => taiVe('kich_ban.json', kb)}>Tải kich_ban.json</NutPhu><NutPhu className="!px-3 !py-1 text-xs" onClick={() => taiVe('spec.json', pc.spec)}>Tải spec.json</NutPhu></span>
      </div>
      {!pc.dat && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{pc.kiem.join(' · ')}</div>}
      <LoiBinhXem lb={pc.loi_binh} />
      <div className={the('overflow-hidden')}>
        <table className="w-full text-sm">
          <thead className="bg-[var(--nen)] text-left text-xs text-stone-500"><tr><th className="px-3 py-2">#</th><th>Kiểu</th><th>Lời</th><th>Nhân vật · biểu cảm / ảnh cần vẽ</th><th className="pr-3">Hiệu ứng</th></tr></thead>
          <tbody>
            {kb.canh.map((c, i) => (
              <tr key={i} className="border-t border-[var(--vien)] align-top">
                <td className="px-3 py-3 font-mono text-xs">{String(i + 1).padStart(2, '0')}</td>
                <td className="py-3 pr-3">{c.kieu === 'tranh' ? <Nhan>tranh</Nhan> : <Nhan mau="xanh">hoạt hình</Nhan>}</td>
                <td className="py-3 pr-3">{c.loi.map((m) => <div key={m} className="mb-1"><span className="mr-1 text-xs font-semibold text-stone-500">{tenAi(kb.loi[m].ai)}:</span>{kb.loi[m].chu}</div>)}</td>
                <td className="max-w-md py-3 pr-3 text-xs">
                  {c.kieu === 'nv' ? <>{c.nv?.map((n) => `${tenAi(n.id)}${n.bieu ? ' · ' + n.bieu : ''}`).join(', ')}<div className="mt-1 text-stone-500">Nền: <span className="font-mono">{c.nen}</span>{anhSan.has(c.nen!) ? ' (đã có)' : ' (vẽ mới)'}</div></>
                    : <><span className="font-mono">{c.anh}</span> <span className="text-stone-500">— {theoTen.get(c.anh!)?.prompt}</span></>}
                </td>
                <td className="py-3 pr-3 text-xs">{c.hieu_ung?.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-xl border border-[var(--vien)] bg-[#f6efe0] p-5 text-[#4a2e14]">
        <div className="text-xs font-bold tracking-wide">{kb.the.nhom}</div>
        <div className="mt-1 text-lg font-bold">{kb.the.tieu_de}</div>
        {kb.the.doan ? <><p className="mt-2 font-serif text-[15px] leading-7">{kb.the.doan}</p><div className="mt-1 text-sm italic">{kb.the.lien_he}</div></>
          : <ul className="mt-2 flex flex-wrap gap-3 text-sm">{(kb.the.y ?? []).map((y) => <li key={y} className="rounded bg-white/70 px-2 py-1">✓ {y}</li>)}</ul>}
        <div className="mt-3 text-sm italic">Câu hỏi: {kb.the.hoi}</div>
      </div>
      <div className={the('p-4 text-sm')}>
        <div className="font-semibold">Đầu vào cho trạm 4: {pc.spec.anh.length} ảnh cần vẽ{pc.spec.chep_tu_tap_2d_ho.length ? `, ${pc.spec.chep_tu_tap_2d_ho.length} ảnh dùng lại từ thư viện` : ''}</div>
        <div className="mt-1 text-xs text-stone-600">Nhân vật mới: {pc.nhan_vat.filter((n) => !anhSan.has(n.id)).map((n) => `${n.loai} (${n.id})`).join(', ') || 'không'} · Ước tiền vẽ + đọc ≈ {uocTram45(pc.spec.anh.length, Object.keys(kb.loi).length + 2).toFixed(2)} USD ({GIA_ANH} USD/ảnh, ước cao hơn giá thật 0,034–0,05).</div>
      </div>
    </div>
  )
}

const RAW = 'https://raw.githubusercontent.com/hvnm1206/nmh-tao-anh/main/phim'

export function BanNhapXem({ tap }: { tap: TapT }) {
  const pc = tap.phan_canh!, kb = pc.kich_ban
  const v = tap.tai_san?.run ?? 'x'
  const anhUrl = (ten: string) => `${RAW}/${tap.thu_muc}/tai_san/${ten}.png?v=${v}`
  const tiengUrl = (ten: string) => `${RAW}/${tap.thu_muc}/tai_san/${ten}.wav?v=${v}`
  const tenAi = (ai: string) => (ai === 'ke' ? 'Người kể' : pc.nhan_vat.find((n) => n.id === ai)?.loai ?? ai)
  if (!tap.tai_san) return <Trong>{tap.gh === 'tai_san' ? 'GitHub đang vẽ ảnh và đọc tiếng. Xong sẽ hiện bản nháp ở đây (ảnh từng cảnh + nghe từng câu).' : 'Chưa có ảnh và tiếng.'}</Trong>
  return (
    <div className="space-y-3">
      <div className="text-sm text-stone-600">Bản nháp: ảnh tĩnh từng cảnh + nghe từng câu (tiếng gốc Google, chưa chỉnh cao độ theo vai). Vẽ mới {tap.tai_san.so_anh} ảnh, đọc {tap.tai_san.so_giong} câu · ước {tap.tai_san.chi_phi_uoc.toFixed(2)} USD · <a className="underline" target="_blank" href={`https://github.com/hvnm1206/nmh-tao-anh/tree/main/phim/${tap.thu_muc}/tai_san`}>xem tệp trên GitHub</a></div>
      {tap.tai_san.tuong_phan && <TuongPhan ds={tap.tai_san.tuong_phan} />}
      {kb.canh.map((c, i) => (
        <div key={i} className={the('grid grid-cols-1 gap-4 p-3 md:grid-cols-[360px_1fr]')}>
          <div className="relative overflow-hidden rounded-lg bg-stone-100">
            <img src={anhUrl(c.kieu === 'tranh' ? c.anh! : c.nen!)} alt="" className="aspect-[3/2] w-full object-cover" loading="lazy" />
            {c.kieu === 'nv' && <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-1">{c.nv?.map((n) => { const b = kb.nv[n.id]?.[n.bieu ?? 'thuong'] ?? kb.nv[n.id]?.thuong; return b?.[0] ? <img key={n.id} src={anhUrl(b[0])} alt="" className="h-28 object-contain" /> : null })}</div>}
            <span className="absolute left-2 top-2 rounded bg-black/60 px-1.5 text-xs text-white">{String(i + 1).padStart(2, '0')} · {c.kieu === 'tranh' ? 'tranh' : 'hoạt hình'}</span>
          </div>
          <div className="space-y-2 text-sm">
            {c.loi.map((m) => <div key={m}><div><span className="mr-1 text-xs font-semibold text-stone-500">{tenAi(kb.loi[m].ai)}:</span>{kb.loi[m].chu}</div><audio controls preload="none" src={tiengUrl(m)} className="mt-1 h-8 w-72" /></div>)}
          </div>
        </div>
      ))}
      <LoiBinhXem lb={pc.loi_binh} />
      <div className={the('p-3 text-sm')}><b>Lời đọc thẻ cuối phim (rút từ lời bình)</b><div className="mt-1 flex flex-wrap gap-2"><audio controls preload="none" src={tiengUrl('t01')} className="h-8 w-full md:w-72" />{kb.the.hoi?.trim() && <audio controls preload="none" src={tiengUrl('t02')} className="h-8 w-full md:w-72" />}</div></div>
    </div>
  )
}

export function PhimXem({ tap }: { tap: TapT }) {
  if (!tap.phim) return <Trong>{tap.gh === 'dung' ? 'GitHub đang dựng phim (thường 5–10 phút). Xong phim hiện ở đây.' : 'Chưa dựng phim.'}</Trong>
  const kb = tap.phan_canh!.kich_ban
  const lb = tap.phan_canh!.loi_binh
  return (
    <div className="space-y-4">
      {/* Cổng tự kiểm sau dựng: đặt TRÊN video để trên điện thoại thấy ngay (11/12) */}
      <div className="text-sm">
        {tap.phim.kiem ? (tap.phim.kiem.length ? <div className="rounded-lg bg-red-50 p-2 text-red-800"><b>Cổng tự kiểm chưa đạt (không duyệt C3 được):</b><ul className="ml-4 list-disc">{tap.phim.kiem.map((x) => <li key={x}>{x}</li>)}</ul></div> : <div className="rounded-lg bg-green-50 p-2 text-green-800">Cổng tự kiểm đạt: ≤ {GIAY_TOI_DA} giây, có bản dọc, nhân vật không chạm mép.</div>) : <div className="text-xs text-stone-500">Phim dựng trước 11/12: chưa qua cổng tự kiểm.</div>}
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {tap.phim.doc && (
            <div>
              <div className="mb-1 text-sm font-semibold">Bản dọc 9:16 (reels)</div>
              <video controls playsInline preload="metadata" src={phatPhim(tap.phim.doc, tap.phim.run)} className="mx-auto aspect-[9/16] max-h-[78vh] w-full max-w-[380px] rounded-xl bg-black object-contain" />
            </div>
          )}
          <div>
            {tap.phim.doc && <div className="mb-1 text-sm font-semibold">Bản ngang 16:9</div>}
            <video controls playsInline preload="metadata" src={phatPhim(tap.phim.url, tap.phim.run)} className="w-full rounded-xl bg-black" />
          </div>
        </div>
        <div className={the('h-fit space-y-2 p-4 text-sm')}>
          <div><b>Độ dài:</b> {Math.floor(tap.phim.thoi_luong / 60)}:{String(Math.round(tap.phim.thoi_luong % 60)).padStart(2, '0')} · 720p</div>
          <div><b>Thẻ quản trị:</b> {kb.the.tieu_de}</div>
          {tap.phim.doc && <LuuVaoMay url={tap.phim.doc} run={tap.phim.run} ten={`${tap.ma}-doc.mp4`} nhan="Lưu bản dọc vào điện thoại (đăng Reels)" />}
          {tap.phim.bia && <LuuVaoMay url={tap.phim.bia} run={tap.phim.run} ten={`${tap.ma}-bia.jpg`} nhan="Lưu ảnh bìa Reels (chọn làm ảnh bìa khi đăng)" />}
          {!tap.phim.doc && <LuuVaoMay url={tap.phim.url} run={tap.phim.run} ten={`${tap.ma}.mp4`} nhan="Lưu bản ngang vào điện thoại" />}{/* 16/12 anh Hải: chưa bao giờ dùng bản ngang — chỉ hiện khi tập không có bản dọc */}
          <div className="text-xs text-stone-600">Bấm lần 1: app tải phim (hiện %). Bấm lần 2: bảng Chia sẻ mở, chọn "Lưu video" → phim vào mục Ảnh. Trên máy tính: phim tải về mục Tải về.</div>
          <div><a className="underline" target="_blank" rel="noopener" href={`https://github.com/hvnm1206/nmh-tao-anh/actions/runs/${tap.phim.run}`}>nhật ký dựng</a></div>
          <VietLaiLoiBinh ma={tap.ma} />
          {lb?.ung_dung && <div className="border-t border-[var(--vien)] pt-2"><b>Gợi ý chú thích bài đăng:</b> {lb.ung_dung}</div>}
          <LoiDang tap={tap} />
        </div>
      </div>
    </div>
  )
}

// 09/12 anh Hải: phim đã xong vẫn nâng được lời bình theo luật mới, không vẽ lại ảnh.
function VietLaiLoiBinh({ ma }: { ma: string }) {
  const [tienDo, setTienDo] = useState(''), [kq, setKq] = useState('')
  const chay = async () => {
    if (!confirm('Viết lại lời bình theo luật hiện hành, đọc lại câu lời bình và dựng lại phim? Ảnh giữ nguyên. Chi phí khoảng 0,05 USD.')) return
    setKq('')
    try { const r = await vietLaiLoiBinh(ma, setTienDo); setKq(r.dat ? `${r.ghi_chu ?? 'Lời bình mới đã đạt.'} Phim đang dựng lại, trang tự cập nhật khi xong.` : (r.ghi_chu ?? 'Lời bình mới chưa đạt, phim giữ nguyên.')) }
    catch (e) { setKq(`Lỗi: ${(e as Error).message}`) } finally { setTienDo('') }
  }
  return (
    <div className="border-t border-[var(--vien)] pt-2">
      <NutPhu disabled={!!tienDo} onClick={chay}>{tienDo ? 'Đang viết lại lời bình…' : 'Viết lại lời bình (≈ 0,05 USD)'}</NutPhu>
      {tienDo && <div className="mt-1 text-xs text-stone-500">{tienDo}</div>}
      {kq && <div className="mt-1 text-xs">{kq}</div>}
    </div>
  )
}

function LoiDang({ tap }: { tap: TapT }) {
  const [da, setDa] = useState(false)
  const chu = soanLoiDang(tap)
  const [fb, setFb] = useState<{ luc?: string; ds: { luc: string }[] } | null>(null)
  useEffect(() => { void fetch('/api/fb', { cache: 'no-store' }).then((r) => r.json()).then((d) => setFb(d?.so_lieu ?? null)).catch(() => setFb(null)) }, [])
  const gy = fb ? goiYDang(fb.ds, Date.now()) : null
  return (
    <div className="border-t border-[var(--vien)] pt-2">
      <div className="mb-1 flex items-center justify-between"><b>Lời đăng Facebook (soạn sẵn)</b>
        <button type="button" className="rounded bg-[var(--nau)] px-2 py-1 text-xs text-white" onClick={() => { void navigator.clipboard.writeText(chu).then(() => { setDa(true); setTimeout(() => setDa(false), 2000) }) }}>{da ? 'Đã chép' : 'Chép'}</button>
      </div>
      <textarea readOnly value={chu} rows={9} className="w-full rounded border border-[var(--vien)] bg-white/70 p-2 text-[13px] leading-5" />
      <div className="text-xs text-stone-500">Đăng <b>bản dọc</b> làm Reels, dán lời này vào phần mô tả.</div>
      {gy && <div className={`mt-1 rounded-lg p-2 text-xs ${gy.du ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-900'}`}>
        Bài Reels gần nhất của trang: <b>{gioVN(gy.ganNhat)}</b>. {gy.du ? 'Đã cách đủ' : <>Nên đăng từ <b>{gioVN(gy.nenSau)}</b> (còn khoảng {Math.ceil(gy.conGio)} giờ) — mỗi bài cách bài trước</>} {SO.dang_fb.cach_toi_thieu_gio} giờ để các bài không tranh lượt phân phối (đang thử, xem trang Số liệu FB).
        {fb?.luc && <span className="text-stone-500"> Theo số liệu kéo lúc {gioVN(Date.parse(fb.luc))}; bài vừa đăng sau đó chưa tính.</span>}
      </div>}
    </div>
  )
}

function Tram4Xem({ tap }: { tap: TapT }) {
  const pc = tap.phan_canh
  if (!pc) return <Trong>Chưa có phân cảnh.</Trong>
  const uoc = uocCaPhim(tap.chi_phi, pc.spec.anh.length, Object.keys(pc.kich_ban.loi).length + 2)
  return (
    <div className="space-y-3">
      <div className={the('p-4 text-sm')}>
        <div className="font-semibold">{pc.spec.anh.length} ảnh cần vẽ · {Object.keys(pc.kich_ban.loi).length + 2} câu cần đọc · ước CẢ PHIM {uoc.toFixed(2)} USD (trần {TRAN_USD} USD/phim, gồm GPT đã tiêu)</div>
        <div className="mt-1 text-xs text-stone-600">{uoc <= TRAN_USD ? 'Trong trần. Vẽ ảnh tốn tiền nên máy chờ anh bấm ở góc trên.' : 'Vượt trần: máy chủ chặn, không gửi vẽ. Anh trả lại hoặc chọn truyện khác.'}</div>
      </div>
      {tap.tai_san ? <BanNhapXem tap={tap} /> : (
        <div className={the('overflow-hidden')}>
          <table className="w-full text-xs"><tbody>{pc.spec.anh.map((a) => <tr key={a.ten} className="border-t border-[var(--vien)] align-top"><td className="w-40 px-3 py-2 font-mono">{a.ten}</td><td className="w-20">{a.size}</td><td className="py-2 pr-3 text-stone-600">{a.prompt}</td></tr>)}</tbody></table>
        </div>
      )}
    </div>
  )
}

export function ChonYTruyen({ tap, chon, datChon }: { tap: TapT; chon?: number; datChon?: (i: number) => void }) {
  const ds = tap.y_truyen?.ds ?? []
  if (!ds.length) return <Trong>Chưa có truyện vàng cho khái niệm này. Bấm "Lấy truyện vàng cho khái niệm" ở góc trên.</Trong>
  const daChon = tap.y_truyen?.chon
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {ds.map((y, i) => {
        const dangChon = datChon ? chon === i : daChon === i
        const daBo = !!y.kho_id && !vangCua(y.kho_id) // truyện đã bỏ khỏi danh sách vàng (09/12): không cho chọn
        const an = y.kho_id ? vangCua(y.kho_id)?.an : undefined // 14/12: truyện tạm ẩn (rà soát) — danh sách C0 lập trước đó vẫn có, không cho chọn
        return (
          <button key={i} type="button" disabled={!datChon || daBo || !!an} onClick={() => datChon?.(i)} className={`rounded-xl border-2 bg-white p-4 text-left text-sm ${daBo || an ? 'opacity-50' : ''} ${dangChon ? 'border-[var(--nau)] shadow-md' : 'border-[var(--vien)]'} ${datChon ? 'hover:border-[var(--nau)]' : ''}`}>
            <div className="mb-1 flex items-center gap-2"><span className="rounded bg-[var(--nau)] px-1.5 text-xs font-bold text-white">Ý {i + 1}</span>{y.loai === 'suu_tam' ? <Nhan mau="xanh">Sưu tầm</Nhan> : <Nhan>Sáng tác</Nhan>}{dangChon && <Nhan mau="nau">Đã chọn</Nhan>}{daBo && <Nhan mau="do">Đã bỏ khỏi kho</Nhan>}</div>
            {an && <div className="mb-1 rounded bg-amber-50 p-1 text-xs font-semibold text-amber-900">Tạm ẩn — không chọn được: {an}</div>}
            <div className="text-base font-bold">{y.ten_tam}</div>
            <div className="mt-0.5 text-xs text-stone-500">{y.vai} · {y.nguon}</div>
            <p className="mt-2 font-serif leading-6">{y.cot_truyen}</p>
            {y.cu_dao && <div className="mt-2 text-xs"><b>Cú đảo:</b> {y.cu_dao}</div>}
            {y.cau_chot && <div className="mt-1 font-serif text-xs italic">Khép truyện: {y.cau_chot}</div>}
            {y.kho_id && <button type="button" className="mr-3 mt-2 text-xs text-[var(--do)] underline" onClick={(e) => { e.stopPropagation(); if (!confirm(`Bỏ truyện "${y.ten_tam}" khỏi kho (nhạt)? Lần sau máy không đưa ra nữa.`)) return; void fetch('/api/bo-truyen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: y.kho_id }) }).then(() => { (e.target as HTMLButtonElement).textContent = 'Đã bỏ' }) }}>Truyện này nhạt — bỏ</button>}
            {y.kho_id && <a className="mt-2 inline-block text-xs text-[var(--nau)] underline" href={`/api/nguyen-van?id=${y.kho_id}&doc=1`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{y.loai === 'sang_tac' ? 'Đọc bản anh đã duyệt ↗' : 'Đọc nguyên văn bản gốc ↗'}</a>}
            <div className="mt-2 rounded bg-[#f6efe0] p-2 text-xs text-[#4a2e14]"><b>Ý nghĩa vận vào quản trị:</b> {y.co_che}<br /><b>Vì sao đáng làm:</b> {y.vi_sao_hay}</div>
          </button>
        )
      })}
    </div>
  )
}

function DauRaHo({ tram }: { tram: number }) {
  const [anhMo, setAnhMo] = useState<string | null>(null)
  if (tram === 1) return (
    <div className="space-y-4">
      <div className={the('p-5 text-sm')}>
        <div className="font-semibold">Đơn chuẩn hóa</div>
        <dl className="mt-2 grid grid-cols-[110px_1fr] gap-x-2 gap-y-1 md:grid-cols-[160px_1fr]">
          <dt className="text-stone-500">Chủ đề trọng tâm</dt><dd>Giao việc: mệnh lệnh không có thước đo (SMART)</dd>
          <dt className="text-stone-500">Cơ chế cốt lõi</dt><dd>Mục tiêu mơ hồ → mỗi người tự chọn thước đo dễ đạt nhất với mình → ai cũng "đạt" mà hệ thống thất bại</dd>
          <dt className="text-stone-500">Nguồn ý tưởng</dt><dd>Kho ý tưởng ban đầu, yêu cầu gốc mục IX</dd>
        </dl>
      </div>
      <Trong>Thẻ tri thức SMART chưa có trong thư viện (hiện có TT-05-01 Cửa sổ vỡ, TT-07-01 Điểm nghẽn). Tập này làm trước khi có trạm 1 — Bước B trạm 1 sẽ soạn thẻ.</Trong>
    </div>
  )
  if (tram === 2) return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.3fr_1fr]">
      <div className={the('p-6')}>
        <div className="mb-1 text-xs text-stone-500">Bản chữ (ghép nguyên văn 16 câu trong kich_ban.json) · Sáng tác</div>
        <h3 className="mb-3 text-xl font-bold">{kb.ten}</h3>
        <div className="space-y-2 font-serif text-[15px] leading-7">
          {thuTuLoi.map((k) => { const l = kb.loi[k]; return l.ai === 'ke' ? <p key={k}>{l.chu}</p> : <p key={k} className="pl-4">– <b className="font-sans text-xs text-stone-500">{TEN_AI[l.ai]}:</b> {l.chu}</p> })}
        </div>
        <p className="mt-3 text-xs text-stone-500">{thuTuLoi.map((k) => kb.loi[k].chu).join(' ').split(/\s+/).length} chữ</p>
      </div>
      <ChamLuat truyen={TRUYEN_HO} />
    </div>
  )
  if (tram === 3) return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm"><Nhan mau="nau">{kb.canh.length} cảnh</Nhan><Nhan>{kb.canh.filter((c) => c.kieu === 'tranh').length} cảnh tranh</Nhan><Nhan>{kb.canh.filter((c) => c.kieu === 'nv').length} cảnh nhân vật (hoạt hình)</Nhan><Nhan>tốc độ {kb.toc_do}</Nhan></div>
      <div className={the('overflow-hidden')}>
        <table className="w-full text-sm">
          <thead className="bg-[var(--nen)] text-left text-xs text-stone-500"><tr><th className="px-3 py-2">#</th><th>Hình</th><th>Kiểu</th><th>Lời</th><th>Nhân vật · biểu cảm</th><th className="pr-3">Hiệu ứng</th></tr></thead>
          <tbody>
            {kb.canh.map((c, i) => (
              <tr key={i} className="border-t border-[var(--vien)] align-top">
                <td className="px-3 py-3 font-mono text-xs">{String(i + 1).padStart(2, '0')}</td>
                <td className="py-3 pr-3"><img src={anh('tap_2d_ho', c.anh ?? c.nen!)} className="h-16 w-24 rounded object-cover" loading="lazy" alt="" /></td>
                <td className="py-3 pr-3">{c.kieu === 'tranh' ? <Nhan>tranh</Nhan> : <Nhan mau="xanh">hoạt hình</Nhan>}</td>
                <td className="py-3 pr-3">{c.loi.map((k) => <div key={k} className="mb-1"><span className="mr-1 text-xs font-semibold text-stone-500">{TEN_AI[kb.loi[k].ai]}:</span>{kb.loi[k].chu}</div>)}</td>
                <td className="py-3 pr-3 text-xs">{c.nv?.map((n) => `${TEN_AI[n.id]}${n.bieu ? ' · ' + n.bieu : ''}`).join(', ') ?? '—'}</td>
                <td className="py-3 pr-3 text-xs">{c.hieu_ung?.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TheQuanTriHo />
    </div>
  )
  if (tram === 4) {
    const nhom = [
      ['Nhân vật (nền trong suốt)', ANH_HO.filter((a) => a.size === '1024x1024')],
      ['Bối cảnh và ảnh cảnh', ANH_HO.filter((a) => a.size !== '1024x1024')],
    ] as const
    const mo = ANH_HO.find((a) => a.ten === anhMo)
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {nhom.map(([ten, ds]) => (
            <div key={ten}>
              <div className="mb-2 text-sm font-semibold">{ten} · {ds.length} ảnh</div>
              <div className={`grid gap-2 ${ds[0].size === '1024x1024' ? 'grid-cols-4 md:grid-cols-7' : 'grid-cols-2 md:grid-cols-4'}`}>
                {ds.map((a) => (
                  <button key={a.ten} onClick={() => setAnhMo(a.ten)} className={`overflow-hidden rounded-lg border bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)_0_0/16px_16px] text-left ${anhMo === a.ten ? 'border-[var(--nau)] ring-2 ring-[var(--nau)]' : 'border-[var(--vien)]'}`}>
                    <img src={anh('tap_2d_ho', a.ten)} alt={a.ten} loading="lazy" className={`w-full ${a.size === '1024x1024' ? 'aspect-square object-contain' : 'aspect-[3/2] object-cover'}`} />
                    <div className="bg-white px-2 py-1 font-mono text-[11px]">{a.ten}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className={the('sticky top-4 h-fit p-4 text-sm')}>
          {mo ? (<>
            <img src={anh('tap_2d_ho', mo.ten)} alt="" className="mb-3 w-full rounded" />
            <div className="font-mono text-xs">{mo.ten} · {mo.size}{mo.tu ? ` · tu = ${mo.tu}` : ''}</div>
            <p className="mt-2 text-xs leading-5 text-stone-600">{mo.prompt}</p>
          </>) : <p className="text-stone-500">Bấm một ảnh để xem lệnh vẽ (prompt) và ảnh tham chiếu.</p>}
          <hr className="my-3 border-[var(--vien)]" />
          <p className="text-xs text-stone-500">Chi phí: tập lần đầu (5 nhân vật) ≈ 1,5 USD, ước theo đo 02–03/12 (≈ 0,05 USD/ảnh). Chưa ghi chi phí thật từng lượt.</p>
        </div>
      </div>
    )
  }
  if (tram === 5) return (
    <div className={the('overflow-hidden')}>
      <table className="w-full text-sm">
        <thead className="bg-[var(--nen)] text-left text-xs text-stone-500"><tr><th className="px-3 py-2">Câu</th><th>Ai</th><th>Giọng</th><th>Lời</th><th className="pr-3">Nghe</th></tr></thead>
        <tbody>
          {[...thuTuLoi, ...kb.the.loi].map((k) => {
            const l = kb.loi[k]
            return (
              <tr key={k} className="border-t border-[var(--vien)]">
                <td className="px-3 py-2 font-mono text-xs">{k}</td>
                <td className="text-xs">{l ? TEN_AI[l.ai] : 'Thẻ'}</td>
                <td className="text-xs text-stone-500">{l ? GIONG[l.ai] : 'sage'}</td>
                <td className="py-2 pr-3">{l ? l.chu : <span className="text-stone-500">Lời đọc thẻ quản trị</span>}</td>
                <td className="pr-3"><audio controls preload="none" src={tieng('tap_2d_ho', k)} className="h-8 w-56" /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="border-t border-[var(--vien)] bg-[var(--nen)] px-4 py-2 text-xs text-stone-600">Tệp gốc chưa tăng tốc; máy dựng áp atempo {kb.toc_do}, mỗi câu −16 LUFS. Chi phí giọng &lt; 0,02 USD/tập (ước).</div>
    </div>
  )
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <video controls playsInline preload="metadata" poster={anh('tap_2d_ho', 'rung_mua')} src={phatPhim(PHIM_HO)} className="w-full rounded-xl bg-black" />
        <TheQuanTriHo />
      </div>
      <div className={the('h-fit p-4 text-sm')}>
        <div className="mb-2 font-semibold">Thông số phim</div>
        <dl className="grid grid-cols-[100px_1fr] gap-y-1">
          <dt className="text-stone-500">Độ dài</dt><dd>{THONG_SO_PHIM_HO.do_dai}</dd>
          <dt className="text-stone-500">Cảnh / câu</dt><dd>{THONG_SO_PHIM_HO.canh} / {THONG_SO_PHIM_HO.cau}</dd>
          <dt className="text-stone-500">Độ to</dt><dd>{THONG_SO_PHIM_HO.lufs}</dd>
          <dt className="text-stone-500">Khung</dt><dd>{THONG_SO_PHIM_HO.khung}</dd>
        </dl>
        <div className="mt-3 rounded bg-stone-900 p-2 font-mono text-[11px] text-stone-100">python3 may_2d/dung_2d.py tap_2d_ho ra.mp4</div>
        <p className="mt-3 text-xs text-stone-500">Tài liệu thảo luận 1 trang và phụ đề .srt: chưa có (Bước B).</p>
      </div>
    </div>
  )
}

function DauRaVo({ tram, tramHienTai, phanCanh }: { tram: number; tramHienTai: number; phanCanh?: KetQuaPhanCanh }) {
  if (tram === 1) return <TheTriThucNho ma="TT-05-01" />
  if (tram === 2) return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.3fr_1fr]">
      <div className={the('p-6')}>
        <div className="mb-1 text-xs text-stone-500">Bản chữ v3 · {TRUYEN_VO.nguon}</div>
        <h3 className="mb-3 text-xl font-bold">Cái vỏ hạt</h3>
        <div className="space-y-3 whitespace-pre-line font-serif text-[15px] leading-7">{TRUYEN_VO.doan.map((d, i) => <p key={i}>{d}</p>)}</div>
        <p className="mt-4 font-serif italic">{TRUYEN_VO.chot}</p>
        <p className="mt-3 text-xs text-stone-500">Vai: {TRUYEN_VO.vai} · {[...TRUYEN_VO.doan, TRUYEN_VO.chot].join(' ').split(/\s+/).length} chữ</p>
        <div className="mt-4 rounded-lg bg-[#f6efe0] p-3 text-xs text-[#4a2e14]"><b>Thẻ quản trị (nháp):</b> {TRUYEN_VO.the}<div className="mt-1 italic">Câu hỏi: {TRUYEN_VO.hoi}</div></div>
      </div>
      <ChamLuat truyen={TRUYEN_VO_CHAM} />
    </div>
  )
  if (tram === 3 && phanCanh) return <PhanCanhXem pc={phanCanh} />
  if (tram === tramHienTai) return <Trong>Tập đang ở trạm này. Chưa có phân cảnh 2D. Bấm "Chạy trạm 3: phân cảnh" ở góc trên. (Bản video AI cũ 1:17 ở tap_vo/ chỉ để tham khảo, không dùng.)</Trong>
  return <Trong>Chưa tới trạm này.</Trong>
}

export function DauRa({ tap, tram }: { tap: Tap; tram: number }) {
  if (tap.mau === 'ho') return <DauRaHo tram={tram} />
  if (tram >= 4 && tap.tram >= 4 && !tap.phan_canh) return <Trong>Tập này thiếu bản phân cảnh (trạm 3) trên máy chủ nên chưa hiện được ảnh, tiếng, phim. Mở trang tập để chạy lại trạm 3.</Trong>
  if (tram >= 4 && tap.tram >= 4) return tram === 4 ? <Tram4Xem tap={tap} /> : tram === 5 ? <BanNhapXem tap={tap} /> : <PhimXem tap={tap} />
  if (tap.mau === 'vo') return <DauRaVo tram={tram} tramHienTai={tap.tram} phanCanh={tap.phan_canh} />
  if (tram === 1) return (
    <div className={the('p-5 text-sm')}>
      <div className="mb-2 font-semibold">Phiếu đặt phim</div>
      <dl className="grid grid-cols-[110px_1fr] gap-x-2 gap-y-1 md:grid-cols-[140px_1fr]">
        {(() => { const k = timKhaiNiem(knHieuLuc(tap.phieu.khai_niem, tap.y_truyen?.chon != null ? tap.y_truyen.ds[tap.y_truyen.chon]?.kho_id : undefined)); return k && <><dt className="text-stone-500">Khái niệm</dt><dd className="font-semibold">{k.ten}</dd></> })()}
        <dt className="text-stone-500">Nhu cầu</dt><dd>{tap.phieu.nhu_cau}</dd>
        <dt className="text-stone-500">Người xem</dt><dd>{tap.phieu.nguoi_xem}</dd>
        <dt className="text-stone-500">Mục đích</dt><dd>{tap.phieu.muc_dich}</dd>
        <dt className="text-stone-500">Nguồn truyện</dt><dd>{tap.phieu.nguon}</dd>
        <dt className="text-stone-500">Ghi chú</dt><dd>{tap.phieu.ghi_chu || '—'}</dd>
        {tap.truyen && <><dt className="text-stone-500">Chủ đề (máy chuẩn hóa)</dt><dd>{tap.truyen.chu_de}</dd><dt className="text-stone-500">Cơ chế cốt lõi</dt><dd>{tap.truyen.co_che}</dd></>}
      </dl>
      <p className="mt-3 text-xs text-stone-500">Thẻ tri thức 16 mục cho chủ đề mới: chưa nối (trạm 1 phần tri thức).</p>
    </div>
  )
  if (tram === 1 && tap.y_truyen) return <div className="space-y-3"><ChonYTruyen tap={tap} />{tap.y_truyen.ghi_chu && <div className={the('p-3 text-sm')}><b>Ghi chú của anh khi chọn:</b> {tap.y_truyen.ghi_chu}</div>}</div>
  if (tram === 2 && tap.truyen) return <TruyenMayXem t={tap.truyen} />
  if (tram === 3 && tap.phan_canh) return <PhanCanhXem pc={tap.phan_canh} />
  if (tram === 3 && tap.tram === 3) return <Trong>Bản chữ đã duyệt. Bấm "Chạy trạm 3: phân cảnh" ở góc trên: máy chia cảnh, gán lời, chọn cảnh tranh/hoạt hình, nhân vật cần vẽ và thẻ quản trị; mã kiểm lời trùng nguyên văn bản đã duyệt.</Trong>
  if (tram === 2) return <Trong>Chưa có truyện. Anh chọn truyện ở C0: truyện sưu tầm thì máy kể lại và giám khảo chấm từng luật TR; truyện sáng tác đã duyệt thì dùng nguyên văn.</Trong>
  return <Trong>{tram <= tap.tram ? `Trạm ${tram} chưa nối máy thật (Bước B) nên chưa có sản phẩm.` : 'Chưa tới trạm này.'}</Trong>
}

export const tenTram = (so: number) => TRAM[so - 1].ten
