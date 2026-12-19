// Trang "Số liệu Facebook" (14/12/2026): kết nối trang một lần, sau đó máy tự kéo số liệu mỗi 6 giờ.
// So từng phim: còn xem ở giây 3 và giây 6 (đường giữ chân), câu móc, kiểu cảnh mở đầu — để học cái gì làm phim được Facebook đẩy.
import { useEffect, useState } from 'react'
import { NutChinh, NutPhu, TieuDe, the } from './chung'
import { giuPhan, docGio, gioVN } from './du_lieu/lich_dang'

type Dong = { giu_chan?: Record<string, number> | null; phat_lai?: number | null; id: string; mo_ta: string; luc: string; dai: number; link?: string; luot_phat: number | null; nguoi_xem: number | null; xem_tb_giay: number | null; giu_3: number | null; giu_6: number | null; giu_10?: number | null; dung_luot?: number | null; thich: number | null; binh_luan: number | null; theo_doi_moi: number | null; loi_chi_so: Record<string, string>; tap: { ma: string; ten?: string; moc: string | null; canh_dau: string | null } | null }
type Du = { ket_noi: { trang: string; luc: string } | null; so_lieu: { luc: string; trang: string; ds: Dong[] } | null }
const so = (x: number | null, d = 0) => (x == null ? '—' : x.toLocaleString('vi-VN', { maximumFractionDigits: d }))

export default function SoLieu() {
  const [du, setDu] = useState<Du | null>(null), [ma, setMa] = useState(''), [loi, setLoi] = useState(''), [ban, setBan] = useState(false)
  const [chon, setChon] = useState<{ id: string; ten: string }[] | null>(null), [doi, setDoi] = useState(false)  // 19/12: đổi mã khi cần thêm quyền (A/B test)
  const tai = () => fetch('/api/fb', { cache: 'no-store' }).then((r) => r.json()).then(setDu).catch(() => setLoi('Không tải được số liệu'))
  useEffect(() => { void tai() }, [])
  const gui = async (b: object) => {
    setBan(true); setLoi('')
    try {
      const r = await fetch('/api/fb', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
      const d = await r.json(); if (!r.ok) throw new Error(d.loi ?? `HTTP ${r.status}`)
      if (d.can_chon) setChon(d.can_chon); else { setChon(null); setMa(''); setDoi(false); await tai() }
    } catch (e) { setLoi((e as Error).message) } finally { setBan(false) }
  }
  const ds = [...(du?.so_lieu?.ds ?? [])].sort((a, b) => b.luc.localeCompare(a.luc))
  return (
    <div className="space-y-5">
      <TieuDe chinh="Số liệu Facebook" phu={du?.ket_noi ? `Trang "${du.ket_noi.trang}" · kéo lần cuối ${du.so_lieu ? new Date(du.so_lieu.luc).toLocaleString('vi-VN') : '—'} · máy tự kéo mỗi 6 giờ` : 'Chưa kết nối trang'}
        phai={du?.ket_noi && <div className="flex gap-2"><NutPhu disabled={ban} onClick={() => setDoi((x) => !x)}>{doi ? 'Đóng' : 'Đổi mã kết nối'}</NutPhu><NutPhu disabled={ban} onClick={() => void gui({ lenh: 'keo' })}>{ban ? 'Đang kéo…' : 'Kéo ngay'}</NutPhu></div>} />
      {loi && <p className="text-sm font-semibold text-red-700">{loi}</p>}
      {(!du?.ket_noi || chon || doi) && (
        <div className={the('space-y-3 p-4')}>
          <p className="text-sm">Dán mã lấy từ Graph API Explorer (bước 3 trong hướng dẫn). Máy đổi sang mã trang không hết hạn và thay mã cũ. Mã mang đúng các quyền anh đã tích khi tạo.</p>
          <textarea value={ma} onChange={(e) => setMa(e.target.value)} rows={3} className="w-full rounded-lg border border-[var(--vien)] p-2 text-xs" placeholder="EAAG…" />
          {chon ? chon.map((t) => <NutChinh key={t.id} disabled={ban} onClick={() => void gui({ lenh: 'ket_noi', ma_ngan: ma, trang_id: t.id })}>Chọn trang: {t.ten}</NutChinh>)
            : <NutChinh disabled={ban || ma.length < 20} onClick={() => void gui({ lenh: 'ket_noi', ma_ngan: ma })}>{ban ? 'Đang kết nối…' : 'Kết nối trang'}</NutChinh>}
        </div>
      )}
      {ds.length > 0 && <p className="text-xs text-stone-600">Số lấy từ API của Meta. "Giữ chân giây 6" tính trên <b>lượt phát</b> (Meta đếm từ 1 phần nghìn giây), nên KHÁC số "tỷ lệ xem 3 giây" trên màn hình Facebook — dùng để so các phim với nhau. "Dừng lướt" = lượt xem ≥3 giây / lượt phát (phim bùng ~51–53%, phim không lên 33–39%); ô trống nghĩa là Meta không trả số này cho Reels, khi đó xem trên Meta Business Suite. "Còn xem giây 10": người xem bỏ đi chủ yếu ở giây 3–10, phim bùng còn ~51% (phân tích 16/12).</p>}
      {ds.length > 0 && (
        <div className={the('overflow-x-auto p-0')}>
          <table className="w-full text-xs">
            <thead className="bg-stone-100 text-left"><tr>{['Phim', 'Đăng', 'Lượt phát', 'Phát lại', 'Dừng lướt (xem ≥3 giây / lượt phát)', 'Giữ chân giây 6 (theo lượt phát)', 'Còn xem giây 10', 'Còn xem ở 50% phim', 'Còn xem ở 90% phim', 'Xem TB', 'Thích', 'Bình luận', 'Theo dõi mới', 'Câu móc', 'Cảnh đầu'].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
            <tbody>{ds.map((d) => (
              <tr key={d.id} className="border-t border-[var(--vien)] align-top">
                <td className="px-2 py-2">{d.tap ? <a className="text-[var(--nau)] underline" href={`#/tap/${d.tap.ma}/6`}>{d.tap.ma} {d.tap.ten}</a> : <span className="text-stone-500">{d.mo_ta.slice(0, 40) || '(không khớp phim)'}</span>}{d.link && <> · <a className="underline" href={d.link} target="_blank" rel="noreferrer">FB</a></>}</td>
                <td className="px-2 py-2">{gioVN(docGio(d.luc), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                <td className="px-2 py-2">{so(d.luot_phat)}</td><td className="px-2 py-2">{so(d.phat_lai ?? null)}</td>
                <td className="px-2 py-2 font-semibold">{d.dung_luot == null ? '—' : so(d.dung_luot, 0) + '%'}</td><td className="px-2 py-2 font-semibold">{d.giu_6 == null ? '—' : so(d.giu_6, 1) + '%'}</td><td className="px-2 py-2 font-semibold">{d.giu_10 == null ? '—' : so(d.giu_10, 0) + '%'}</td>{[50, 90].map((p) => { const v = giuPhan(d.giu_chan, p); return <td key={p} className="px-2 py-2">{v == null ? '—' : so(v, 0) + '%'}</td> })}
                <td className="px-2 py-2">{d.xem_tb_giay == null ? '—' : so(d.xem_tb_giay, 1) + ' giây'}</td>
                <td className="px-2 py-2">{so(d.thich)}</td><td className="px-2 py-2">{so(d.binh_luan)}</td><td className="px-2 py-2">{so(d.theo_doi_moi)}</td>
                <td className="px-2 py-2">{d.tap?.moc ?? '—'}</td><td className="px-2 py-2">{d.tap?.canh_dau === 'nv' ? 'nhân vật' : d.tap?.canh_dau === 'tranh' ? 'tranh' : '—'}</td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}
