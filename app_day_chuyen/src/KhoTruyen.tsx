// Trang "Kho truyện" (14/12/2026, anh Hải: "không có mục chọn tên truyện hoặc list truyện đánh dấu cái nào đã làm cái nào chưa — mở ra đóng vào mất công").
// Mọi truyện trong danh sách vàng, tìm theo tên, lọc đã làm / chưa làm, bấm một nút để làm phim với đúng truyện đó.
// Bấm "Làm phim truyện này" KHÔNG tốn tiền: chỉ đặt phiếu + trạm 1 (không gọi AI), rồi mở C0 đã chọn sẵn truyện;
// tiền chỉ tốn khi anh bấm "Chọn truyện" ở C0 (nút đó ghi mức tối đa).
import { useMemo, useState } from 'react'
import { DANH_SACH_VANG, type TruyenVang } from './du_lieu/danh_sach_vang'
import { timKhaiNiem } from './du_lieu/khai_niem'
import { demKho, tieuDeKho, trangThaiTruyen } from './du_lieu/trang_thai_truyen'
import { NutChinh, NutPhu, Nhan, TieuDe, the, di } from './chung'
import { datPhim, tapDo, useKho } from './kho'

export const KHOA_CHON_SAN = 'nmh_chon_truyen_san' // C0 đọc khóa này để đánh dấu sẵn truyện anh chọn ở Kho truyện

const bo = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase()

export default function KhoTruyen() {
  const kho = useKho()
  const [mo, setMo] = useState<Record<string, boolean>>({}), [tim, setTim] = useState(''), [loc, setLoc] = useState<'tat_ca' | 'chua' | 'xong'>('chua'), [ban, setBan] = useState(''), [loi, setLoi] = useState(''), [loiO, setLoiO] = useState('')
  const tt = useMemo(() => trangThaiTruyen(kho.tap), [kho.tap])
  const dangDo = tapDo(kho.tap)
  const hien = DANH_SACH_VANG.filter((v) => !v.an) // truyện đang hiện: một nguồn cho cả danh sách lẫn số đếm
  const ds = hien
    .filter((v) => !tim.trim() || bo(`${v.ten} ${v.vai} ${timKhaiNiem(v.kn)?.ten ?? ''}`).includes(bo(tim.trim())))
    .filter((v) => loc === 'tat_ca' || (loc === 'xong' ? !!tt[v.id] : !tt[v.id]))
  const nhom = new Map<string, TruyenVang[]>()
  for (const v of [...ds].sort((a, b) => (a.nhat ? 1 : 0) - (b.nhat ? 1 : 0))) { const k = timKhaiNiem(v.kn)?.ten ?? v.kn; nhom.set(k, [...(nhom.get(k) ?? []), v]) } // 27/12: truyện nhạt xuống cuối mỗi nhóm
  const dem = demKho(hien.map((v) => v.id), kho.tap)

  const lam = async (v: TruyenVang) => {
    setLoi(''); setLoiO(v.id); setBan(v.id)
    try {
      // Tập dở đang ở C0 (chưa chọn truyện) cùng khái niệm: dùng luôn tập đó, khỏi xóa
      const c0 = dangDo.find((t) => t.tram === 1 && t.trang_thai === 'cho_duyet' && t.y_truyen?.ds.some((y) => y.kho_id === v.id))
      if (!c0 && dangDo.length) throw new Error(`Đang có tập chưa xong: ${dangDo.map((t) => `${t.ma} (trạm ${t.tram})`).join(', ')}. Làm tiếp hoặc xóa tập đó trước (phim nào dứt phim đó).`)
      const ma = c0?.ma ?? await datPhim({ nhu_cau: `${v.ten} — ${timKhaiNiem(v.kn)?.ten ?? v.kn}`, nguoi_xem: 'Quản lý', muc_dich: 'Đào tạo', nguon: 'Kho truyện', ghi_chu: '', khai_niem: v.kn })
      try { sessionStorage.setItem(KHOA_CHON_SAN, JSON.stringify({ ma, kho_id: v.id })) } catch { /* không lưu được thì anh tự bấm chọn ở C0 */ }
      di('/duyet')
    } catch (e) { setLoi((e as Error).message) } finally { setBan('') }
  }

  return (
    <div className="space-y-5">
      <TieuDe chinh="Kho truyện" phu={tieuDeKho(dem)} />
      <div className="flex flex-wrap items-center gap-2">
        <input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm tên truyện, nhân vật, khái niệm… (gõ không dấu cũng được)" className="min-w-[260px] flex-1 rounded-lg border border-[var(--vien)] bg-white px-3 py-2 text-sm" />
        {([['chua', 'Chưa làm'], ['xong', 'Đã làm'], ['tat_ca', 'Tất cả']] as const).map(([k, ten]) => <button key={k} type="button" onClick={() => setLoc(k)} className={`rounded-lg px-3 py-2 text-sm ${loc === k ? 'bg-[var(--nau)] text-white' : 'border border-[var(--vien)] bg-white'}`}>{ten}</button>)}
      </div>
      {dangDo.length > 0 && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">Đang có tập chưa xong: {dangDo.map((t) => <a key={t.ma} className="mr-2 underline" href={`#/tap/${t.ma}/${t.tram}`}>{t.ma} {t.ten} (trạm {t.tram})</a>)}. Chỉ chọn truyện mới được khi tập đó đang ở C0 cùng khái niệm, hoặc sau khi làm xong / xóa tập đó.</p>}
      {loi && <p className="text-sm font-semibold text-red-700">{loi}</p>}
      {ds.length === 0 && <p className="text-sm text-stone-600">Không có truyện nào khớp.</p>}
      {[...nhom.entries()].map(([ten, vs]) => (
        <div key={ten} className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--nau)]">{ten} <span className="font-normal normal-case text-stone-500">· {vs.length} truyện</span></h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {vs.map((v) => { const s = tt[v.id]; return (
              <div key={v.id} className={the('space-y-2 p-3 text-sm')}>
                <div className="flex items-start justify-between gap-2">
                  <div><div className="font-bold">{v.ten}{v.nhat && <span title={v.nhat} className="ml-2 rounded bg-stone-200 px-1.5 py-0.5 text-xs font-normal text-stone-600">Nhạt</span>}</div><div className="text-xs text-stone-500">{v.vai}</div>{v.nhat && <div className="text-xs italic text-stone-500">Nhạt: {v.nhat}</div>}</div>
                  {s?.loai === 'xong' ? <Nhan mau="xanh">Đã làm · {s.tap!.ma}</Nhan> : s?.loai === 'dang' ? <Nhan mau="vang">Đang làm · {s.tap!.ma}</Nhan> : <Nhan>Chưa làm</Nhan>}
                </div>
                <p className="font-serif text-[13px] leading-5 text-stone-700">{v.vi_sao}</p>
                {mo[v.id] && <div className="rounded-lg bg-stone-50 p-2 font-serif text-[13px] leading-5 text-stone-800"><div className="mb-1 font-sans text-xs font-semibold text-stone-500">Tóm tắt truyện</div>{v.tom_tat}<div className="mt-1 font-sans text-xs text-stone-500">Nguồn: {v.nguon}</div></div>}
                <div className="flex flex-wrap gap-2">
                  <NutPhu onClick={() => setMo((m) => ({ ...m, [v.id]: !m[v.id] }))}>{mo[v.id] ? 'Ẩn tóm tắt' : 'Đọc tóm tắt'}</NutPhu>
                  <a className="self-center text-sm text-[var(--nau)] underline" href={`/api/nguyen-van?id=${v.id}&doc=1`} target="_blank" rel="noreferrer">Bản gốc ↗</a>
                  {s ? <NutPhu onClick={() => di(`/tap/${s.tap!.ma}/${s.tap!.tram}`)}>Mở {s.tap!.ma}</NutPhu> : null}
                  {s?.loai !== 'dang' && <NutChinh disabled={!!ban} onClick={() => void lam(v)}>{ban === v.id ? 'Đang đặt phiếu…' : s ? 'Làm lại phim truyện này' : 'Làm phim truyện này'}</NutChinh>}
                </div>
                {/* 16/12 (anh Hải bấm mà tưởng nút không chạy: lỗi chỉ hiện ở đầu trang, đã cuộn xuống thì không thấy) — báo ngay dưới nút vừa bấm, kèm đường mở tập đang dở */}
                {loi && loiO === v.id && <p className="text-sm font-semibold text-red-700">{loi} {dangDo.map((t) => <a key={t.ma} className="ml-1 underline" href={`#/tap/${t.ma}/${t.tram}`}>Mở {t.ma}</a>)}</p>}
              </div>) })}
          </div>
        </div>
      ))}
    </div>
  )
}
