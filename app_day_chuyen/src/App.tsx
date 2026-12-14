import KhoTruyen, { KHOA_CHON_SAN } from './KhoTruyen'
import SoLieu from './SoLieu'
import { GIAY_UOC_TOI_DA, chiVuongDoDai, uocTuTruyen } from './du_lieu/thoi_luong'
import { useEffect, useState } from 'react'
import { BOI_CANH, LOAI_CO_2D, NHAN_VAT, PHONG_CACH, THE_TRI_THUC, TRAM, TRUYEN_VO, KICH_BAN_HO, anh, type Tap } from './du_lieu/mau'
import { chayTram1, chonY, chayTram2, chayTram3, theoDoiViec, guiTram45, guiTram6, theoDoiGh, uocCaPhim, TRAN_USD, TOI_DA_TRAM2, TOI_DA_TRAM3, dongBo, datPhim, duyet, traLai, useKho, congCuaTram, docGiamSat, tapDo, xoaTap, veC0, veC1, xetLaiDoDai, type BaoCaoGiamSat } from './kho'
import { DNA_IP, TRUYEN_MAU, BANG_LOAI } from './du_lieu/dna'
import { ChonYTruyen, DauRa, TRUYEN_VO_CHAM } from './ManTap'
import { KHAI_NIEM, NGUOI_XEM, capCuaNguoiXem, timKhaiNiem } from './du_lieu/khai_niem'
import { vangTheoKhaiNiem } from './du_lieu/danh_sach_vang'
// Chuẩn 1.1: chỉ truyện trong danh sách vàng anh Hải đã duyệt
const truyenCua = (id: string) => vangTheoKhaiNiem(id).filter((t) => !BO_TRUYEN.has(t.id))
// Truyện anh bấm "nhạt" (máy chủ giữ) — tải một lần khi mở app
export const BO_TRUYEN = new Set<string>()
void fetch('/api/bo-truyen').then((r) => r.json()).then((ds: string[]) => ds.forEach((x) => BO_TRUYEN.add(x))).catch(() => {})
import { Nhan, NutChinh, NutPhu, TieuDe, Trong, di, the } from './chung'
import { ManSangTac } from './SangTac'

function useDuong() {
  const [d, setD] = useState(() => window.location.hash.slice(1) || '/')
  useEffect(() => {
    const f = () => { setD(window.location.hash.slice(1) || '/'); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return d
}

const MENU = [
  ['/', 'Tổng quan dây chuyền'],
  ['/kho-truyen', 'Kho truyện'],
  ['/dat-phim', 'Đặt phim'],
  ['/sang-tac', 'Sáng tác'],
  ['/duyet', 'Duyệt'],
  ['/thu-vien', 'Thư viện'],
  ['/luat', 'Bộ luật'],
  ['/so-lieu', 'Số liệu FB'],
] as const

export default function App() {
  const duong = useDuong()
  const kho = useKho()
  const choDuyet = kho.tap.filter((t) => t.trang_thai === 'cho_duyet' && congCuaTram(t.tram)).length
  let man
  if (duong.startsWith('/tap/')) {
    const [, , ma, so] = duong.split('/')
    const tap = kho.tap.find((t) => t.ma === decodeURIComponent(ma))
    man = tap ? <ManTapChiTiet tap={tap} chon={Number(so) || tap.tram} /> : <Trong>Không tìm thấy tập.</Trong>
  } else if (duong === '/dat-phim') man = <ManDatPhim />
  else if (duong === '/duyet') man = <ManDuyet />
  else if (duong === '/sang-tac') man = <ManSangTac />
  else if (duong === '/thu-vien') man = <ManThuVien />
  else if (duong === '/luat') man = <ManLuat />
  else if (duong === '/so-lieu') man = <SoLieu />
  else if (duong === '/kho-truyen') man = <KhoTruyen />
  else man = <ManTongQuan />

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Điện thoại: thanh menu ngang trên cùng; máy tính: cột menu bên trái */}
      <nav className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-[var(--vien)] bg-[var(--nen)] px-2 py-2 md:hidden">
        {MENU.map(([d, ten]) => {
          const dang = d === '/' ? duong === '/' || duong.startsWith('/tap/') : duong === d
          return <a key={d} href={`#${d}`} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm ${dang ? 'bg-white font-semibold text-[var(--nau)] shadow-sm' : 'text-stone-700'}`}>{ten}{d === '/duyet' && choDuyet > 0 ? ` (${choDuyet})` : ''}</a>
        })}
      </nav>
      <div className="hidden w-52 shrink-0 border-r border-[var(--vien)] bg-[var(--nen)] md:block"><aside className="sticky top-0 flex h-screen flex-col px-4 py-5">
        <div className="mb-6 px-2">
          <div className="text-xs font-semibold tracking-widest text-[var(--nau)]">NMH · NGỤ NGÔN QUẢN TRỊ</div>
          <div className="mt-1 text-lg font-bold leading-tight">Dây chuyền làm phim</div>
        </div>
        <nav className="space-y-1">
          {MENU.map(([d, ten]) => {
            const dang = d === '/' ? duong === '/' || duong.startsWith('/tap/') : duong === d
            return (
              <a key={d} href={`#${d}`} className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${dang ? 'bg-white font-semibold text-[var(--nau)] shadow-sm' : 'text-stone-700 hover:bg-white/60'}`}>
                {ten}
                {d === '/duyet' && choDuyet > 0 && <span className="rounded-full bg-[var(--do)] px-2 text-xs font-bold text-white">{choDuyet}</span>}
              </a>
            )
          })}
        </nav>
        <div className="mt-auto space-y-2 px-2 text-xs text-stone-500">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-800">Cả 6 trạm chạy thật. Dữ liệu lưu trên máy chủ.{dongBo.loi && <div className="mt-1 font-semibold text-red-700">{dongBo.loi}</div>}</div>
        </div>
      </aside></div>
      <main className="min-w-0 flex-1 px-3 py-4 md:px-8 md:py-7">{man}</main>
    </div>
  )
}

// ---------------- Tổng quan ----------------
function TheTap({ tap }: { tap: Tap }) {
  const cong = congCuaTram(tap.tram)
  return (
    <a href={`#/tap/${tap.ma}/${tap.tram}`} className="block rounded-lg border border-[var(--vien)] bg-white p-3 shadow-sm hover:border-[var(--nau)]">
      <div className="flex flex-wrap items-center justify-between gap-1"><span className="font-mono text-[11px] text-stone-500">{tap.ma}</span>
        {tap.trang_thai === 'xong' ? <Nhan mau="xanh">Xong</Nhan> : tap.trang_thai === 'cho_duyet' ? <Nhan mau="do">Chờ {cong?.ma}</Nhan> : tap.viec || tap.gh ? <Nhan mau="vang">Máy đang chạy…</Nhan> : <Nhan mau="vang">Đang làm</Nhan>}
      </div>
      <div className="mt-1 text-sm font-semibold leading-snug">{tap.ten}</div>
      <div className="mt-0.5 text-xs text-stone-500">{tap.chu_de}</div>
      {tap.mau === 'ho' && <img src={anh('tap_2d_ho', 'c16')} alt="" className="mt-2 aspect-[3/2] w-full rounded object-cover" />}
      {tap.mau === 'vo' && <img src={anh('tap_vo', 's01')} alt="" className="mt-2 aspect-[3/2] w-full rounded object-cover opacity-60 grayscale" title="Ảnh bản video AI cũ, chỉ tham khảo" />}
    </a>
  )
}

function GiamSat() {
  const [bc, setBc] = useState<BaoCaoGiamSat | null>(null)
  useEffect(() => { const f = () => docGiamSat().then(setBc).catch(() => {}); f(); const h = setInterval(f, 30_000); return () => clearInterval(h) }, [])
  if (!bc) return null
  return (
    <div className={`mb-4 rounded-xl border p-3 text-sm ${bc.canh_bao.length ? 'border-red-300 bg-red-50' : 'border-[var(--vien)] bg-[var(--nen)]'}`}>
      <div className="font-semibold">Máy điều phối {bc.luc ? `· lần chạy gần nhất ${bc.luc.replace('T', ' ')} (5 phút một lần)` : '· chưa chạy'}{bc.canh_bao.length ? '' : ' · không có gì cần anh xử lý'}</div>
      {bc.canh_bao.map((c, i) => <div key={i} className="mt-1 text-red-800"><a className="font-semibold underline" href={`#/tap/${c.ma}`}>{c.ma}</a>: {c.noi_dung}</div>)}
      {bc.nhat_ky.length > 0 && <div className="mt-1 text-xs text-stone-600">Máy đã tự làm: {bc.nhat_ky.slice(0, 4).map((n) => `${n.luc.slice(11)} ${n.ma} ${n.viec}`).join(' · ')}</div>}
    </div>
  )
}

function ManTongQuan() {
  const kho = useKho()
  return (
    <>
      <TieuDe chinh="Tổng quan dây chuyền" phu="Phiếu đặt phim → 6 trạm → 4 cổng anh duyệt → MP4. Mỗi tập là một thẻ đứng ở trạm hiện tại; bấm thẻ để xem sản phẩm từng trạm."
        phai={<NutChinh onClick={() => di('/dat-phim')}>+ Đặt phim</NutChinh>} />
      <GiamSat />
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
        <span className="rounded border-2 border-dashed border-[var(--nau)] px-2 py-1 text-[var(--nau)]">Đầu vào: Phiếu đặt phim</span>
        <span className="h-px flex-1 bg-[var(--vien)]" />
        <span>6 trạm · 4 cổng anh duyệt (đỏ)</span>
        <span className="h-px flex-1 bg-[var(--vien)]" />
        <span className="rounded bg-[var(--chu)] px-2 py-1 text-white">Đầu ra: MP4 + thẻ quản trị + tài liệu thảo luận</span>
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-stretch md:gap-0">
        {TRAM.map((t) => {
          const taps = kho.tap.filter((x) => x.tram === t.so)
          return (
            <div key={t.so} className="flex min-w-0 flex-1">
              <div className="flex min-w-0 flex-1 flex-col rounded-xl border border-[var(--vien)] bg-[var(--nen)]">
                <div className="border-b border-[var(--vien)] p-3">
                  <div className="text-[11px] font-bold text-[var(--nau)]">TRẠM {t.so}</div>
                  <div className="text-sm font-bold leading-tight">{t.ten}</div>
                  <div className="mt-2 space-y-0.5 text-[11px] leading-4 text-stone-600">
                    <div><b>Ra:</b> {t.ra}</div>
                    <div><b>Công cụ:</b> {t.cong_cu}</div>
                    <div><b>Chi phí:</b> {t.chi_phi}</div>
                    <a href="#/luat" className="text-[var(--nau)] underline">{t.luat.length} luật</a>
                  </div>
                </div>
                <div className="flex-1 space-y-2 p-2 md:min-h-[300px]">
                  {taps.map((x) => <TheTap key={x.ma} tap={x} />)}
                </div>
              </div>
              {t.cong ? (
                <div className="flex w-7 shrink-0 flex-col items-center pt-6">
                  <div className="flex h-28 w-6 items-center justify-center rounded-md bg-[var(--do)] text-[11px] font-bold text-white [writing-mode:vertical-rl]">{t.cong.ma} · {t.cong.ten}</div>
                </div>
              ) : <div className="flex w-5 shrink-0 justify-center pt-10 text-stone-400">›</div>}
            </div>
          )
        })}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
        <div className={the('p-4')}><div className="text-xs text-stone-500">Phong cách hình đã chốt (03/12)</div><div className="mt-1 font-semibold">Hoạt hình 2D phẳng, kiểu truyện tranh chuyển động</div><div className="mt-1 text-xs text-stone-600">Hoạt hình chỉ ở cảnh thoại/cảm xúc; còn lại kể bằng tranh. Không video AI.</div></div>
        <div className={the('p-4')}><div className="text-xs text-stone-500">Chi phí mục tiêu</div><div className="mt-1 font-semibold">≈ 0,5–1 USD / truyện</div><div className="mt-1 text-xs text-stone-600">Ước theo đo 02–03/12. Bước B ghi chi phí thật từng lượt gọi.</div></div>
        <div className={the('p-4')}><div className="text-xs text-stone-500">Đang có</div><div className="mt-1 font-semibold">{kho.tap.length} tập · {kho.tap.filter((t) => t.trang_thai === 'xong').length} xong · {kho.tap.filter((t) => t.trang_thai === 'cho_duyet').length} chờ duyệt</div><div className="mt-1 text-xs text-stone-600">Thư viện: {NHAN_VAT.length} nhân vật 2D, {THE_TRI_THUC.length} thẻ tri thức.</div></div>
      </div>
    </>
  )
}

// ---------------- Trang một tập ----------------
function ManTapChiTiet({ tap, chon }: { tap: Tap; chon: number }) {
  const cong = congCuaTram(tap.tram)
  const [tienDo, setTienDo] = useState('')
  const [loi, setLoi] = useState('')
  const truyenDuyet = tap.truyen ?? (tap.mau === 'vo' ? TRUYEN_VO_CHAM : undefined)
  useEffect(() => { // mở lại trang khi máy đang chạy dở: hỏi tiếp tiến độ
    if (!tap.viec || tienDo) return
    setTienDo('Đang hỏi tiến độ máy…')
    theoDoiViec(tap.ma, setTienDo).then(() => di(`/tap/${tap.ma}/${tap.tram}`)).catch((e) => setLoi(String((e as Error).message))).finally(() => setTienDo(''))
  }, [tap.ma]) // eslint-disable-line
  useEffect(() => { // trạm 4–6 chạy trên GitHub: hỏi tiến độ (cả khi mở lại trang)
    if (!tap.gh) return
    setLoi('')
    theoDoiGh(tap.ma, setTienDo).catch((e) => setLoi(String((e as Error).message))).finally(() => setTienDo(''))
  }, [tap.ma, tap.gh]) // eslint-disable-line
  const chay = (f: () => Promise<unknown>, den?: number) => async () => { setLoi(''); setTienDo('Đang gửi việc…'); try { await f(); if (den) di(`/tap/${tap.ma}/${den}`) } catch (e) { setLoi(String((e as Error).message)) } setTienDo('') }
  const uoc = tap.phan_canh?.spec && tap.phan_canh.kich_ban ? uocCaPhim(tap.chi_phi, tap.phan_canh.spec.anh.length, Object.keys(tap.phan_canh.kich_ban.loi).length + 2) : 0
  const tongChiPhi = Object.values(tap.chi_phi ?? {}).reduce((x, y) => x + y, 0)
  // 14/12 (P-031): truyện đạt chất lượng, chỉ vướng độ dài → KHÔNG mời kể lại (tốn tiền vô ích). Ước lại được ≤ trần thì cho xét lại miễn phí.
  const chiDoDai = chiVuongDoDai(tap.truyen), coTheXetLai = chiDoDai && uocTuTruyen(tap.truyen?.ban_chu ?? '').giay <= GIAY_UOC_TOI_DA
  return (
    <>
      {tienDo && <div className="mb-4 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><span className="h-3 w-3 animate-pulse rounded-full bg-amber-500" />{tienDo} <span className="text-xs text-amber-700">(đóng trang máy vẫn chạy; mở lại trang tập là thấy tiến độ)</span></div>}
      {loi && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Máy lỗi, chưa lưu gì: {loi}. Bấm chạy lại.</div>}
      <div className="mb-2 text-sm"><a href="#/" className="text-[var(--nau)] underline">← Tổng quan</a></div>
      <TieuDe chinh={tap.ten} phu={<>{tap.ma} · {tap.chu_de}{tongChiPhi > 0 ? ` · chi phí ${tongChiPhi.toFixed(2)} USD` : ''} · {tap.trang_thai === 'xong' ? 'Đã xong' : tap.trang_thai === 'cho_duyet' ? `Chờ anh duyệt ${cong?.ma}` : tap.tram >= 4 && !tap.gh && !tap.viec ? `Chờ anh bấm chạy trạm ${tap.tram === 6 ? 6 : '4–5'}` : `Đang ở trạm ${tap.tram}`}</>}
        phai={<div className="flex gap-2">
          {tap.trang_thai === 'dang_lam' && !tap.mau && tap.tram === 1 && <NutChinh disabled={!!tienDo} onClick={async () => { setLoi(''); try { await chayTram1(tap.ma, setTienDo); di(`/tap/${tap.ma}/1`) } catch (e) { setLoi(String((e as Error).message)) } setTienDo('') }}>{tienDo ? 'Đang chạy…' : 'Lấy truyện vàng cho khái niệm (không tốn tiền)'}</NutChinh>}
          {tap.trang_thai === 'dang_lam' && !tap.mau && tap.tram === 2 && chiDoDai && coTheXetLai && <NutChinh disabled={!!tienDo} onClick={() => { setLoi(''); void xetLaiDoDai(tap.ma).then(() => di(`/tap/${tap.ma}/2`)).catch((e) => setLoi(String((e as Error).message))) }}>Xét lại độ dài theo cách ước mới (không tốn tiền)</NutChinh>}
          {tap.trang_thai === 'dang_lam' && !tap.mau && tap.tram === 2 && !tap.truyen?.dung && !tap.truyen?.truot_lap && !chiDoDai && <NutChinh disabled={!!tienDo} onClick={async () => { setLoi(''); try { await chayTram2(tap.ma, setTienDo); di(`/tap/${tap.ma}/2`) } catch (e) { setLoi(String((e as Error).message)) } setTienDo('') }}>{tienDo ? 'Đang chạy…' : tap.truyen ? `Kể lại trạm 2 (tối đa 3 lần kể + chấm, ~${TOI_DA_TRAM2.toFixed(2)} USD)` : 'Chạy trạm 2: kể lại + chấm'}</NutChinh>}
          {tap.trang_thai === 'dang_lam' && !tap.mau && tap.tram === 2 && tap.truyen && tap.truyen.ket_luan !== 'dat' && (tap.y_truyen || chiDoDai) && ((tap.truyen.dung || tap.truyen.truot_lap || (chiDoDai && !coTheXetLai)) ? <NutChinh disabled={!!tienDo} onClick={() => { void veC0(tap.ma).then(() => di('/duyet')).catch((e) => setLoi(String((e as Error).message))) }}>Chọn truyện khác (C0, không tốn tiền)</NutChinh> : <NutPhu disabled={!!tienDo} onClick={() => { void veC0(tap.ma).then(() => di('/duyet')).catch((e) => setLoi(String((e as Error).message))) }}>Chọn truyện khác (C0, không tốn tiền)</NutPhu>)}
          {tap.trang_thai === 'dang_lam' && tap.tram === 3 && tap.phan_canh?.can_anh && !tap.viec && <><NutChinh disabled={!!tienDo} onClick={() => { void veC1(tap.ma).then(() => di('/duyet')).catch((e) => setLoi(String((e as Error).message))) }}>Về C1 xem lại truyện (phim dài quá)</NutChinh><NutPhu disabled={!!tienDo} onClick={() => { void veC0(tap.ma).then(() => di('/duyet')).catch((e) => setLoi(String((e as Error).message))) }}>Chọn truyện khác (C0)</NutPhu></>}
          {tap.trang_thai === 'dang_lam' && tap.tram === 3 && truyenDuyet && !tap.phan_canh?.can_anh && <NutChinh disabled={!!tienDo} onClick={async () => { setLoi(''); try { await chayTram3(tap.ma, truyenDuyet, setTienDo); di(`/tap/${tap.ma}/3`) } catch (e) { setLoi(String((e as Error).message)) } setTienDo('') }}>{tienDo ? 'Đang chạy…' : tap.phan_canh ? 'Làm lại trạm 3' : 'Chạy trạm 3: phân cảnh'}</NutChinh>}
          {tap.trang_thai === 'dang_lam' && tap.tram === 4 && tap.phan_canh && !tap.gh && <NutChinh disabled={!!tienDo} onClick={chay(() => guiTram45(tap.ma), 4)}>{tap.thu_muc ? 'Chạy lại trạm 4–5' : uoc > TRAN_USD ? `Vượt trần ${TRAN_USD} USD (ước ${uoc.toFixed(2)}) — máy sẽ chặn` : `Chạy trạm 4–5: vẽ ảnh + đọc tiếng (ước cả phim ${uoc.toFixed(2)} USD)`}</NutChinh>}
          {tap.trang_thai === 'dang_lam' && tap.tram === 6 && tap.thu_muc && !tap.gh && !tap.phim && <NutChinh disabled={!!tienDo} onClick={chay(() => guiTram6(tap.ma), 6)}>Chạy trạm 6: dựng phim</NutChinh>}
          {tap.trang_thai === 'cho_duyet' && <NutChinh onClick={() => di('/duyet')}>Đi tới duyệt {cong?.ma}</NutChinh>}
          {tap.trang_thai !== 'xong' && !tap.mau && <NutPhu disabled={!!tienDo} onClick={async () => { if (!confirm(`Xóa hẳn tập ${tap.ma} "${tap.ten}"? Không khôi phục được.${tap.gh ? ' Việc đang chạy trên GitHub vẫn chạy nốt.' : ''}`)) return; try { await xoaTap(tap.ma); di('/') } catch (e) { setLoi(String((e as Error).message)) } }}>Xóa tập</NutPhu>}
        </div>} />
      <div className="-mx-3 mb-6 flex items-center overflow-x-auto px-3 pb-1 md:mx-0 md:overflow-visible md:px-0">
        {TRAM.map((t) => {
          const xong = tap.trang_thai === 'xong' || t.so < tap.tram
          const dang = t.so === tap.tram && tap.trang_thai !== 'xong'
          const dangChon = t.so === chon
          return (
            <div key={t.so} className="flex min-w-[170px] flex-1 items-center md:min-w-0">
              <a href={`#/tap/${tap.ma}/${t.so}`} className={`flex-1 rounded-lg border px-3 py-2 text-left ${dangChon ? 'border-[var(--nau)] bg-white shadow' : 'border-[var(--vien)] bg-[var(--nen)] hover:bg-white'}`}>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white ${xong ? 'bg-emerald-600' : dang ? 'bg-amber-500' : 'bg-stone-300'}`}>{xong ? '✓' : t.so}</span>
                  <span className={dangChon ? 'text-[var(--nau)]' : 'text-stone-500'}>TRẠM {t.so}</span>
                </div>
                <div className="mt-0.5 truncate text-sm font-semibold">{t.ten}</div>
                <div className="text-[11px] text-stone-500">Chi phí: {tap.mau === 'ho' ? (t.so === 4 ? '≈ 1,5 USD (ước)' : t.so === 5 ? '< 0,02 USD (ước)' : t.so === 6 ? '0' : 'chưa đo') : '—'}</div>
              </a>
              {t.cong && <div className={`mx-1 rounded px-1.5 py-1 text-[10px] font-bold ${(xong && !(dang)) ? 'bg-emerald-100 text-emerald-800' : tap.trang_thai === 'cho_duyet' && dang ? 'bg-[var(--do)] text-white' : 'bg-stone-100 text-stone-500'}`}>{t.cong.ma}</div>}
              {!t.cong && t.so < 6 && <div className="mx-1 text-stone-300">→</div>}
            </div>
          )
        })}
      </div>
      <div className="mb-3 flex items-baseline gap-3">
        <h2 className="text-lg font-bold">Trạm {chon} · {TRAM[chon - 1].ten}</h2>
        <span className="text-sm text-stone-500">{TRAM[chon - 1].viec}</span>
      </div>
      <DauRa tap={tap} tram={chon} />
      <div className="mt-8">
        <h3 className="mb-2 text-sm font-bold">Lịch sử</h3>
        <div className={the('divide-y divide-[var(--vien)] text-sm')}>
          {[...tap.lich_su].reverse().map((l, i) => (
            <div key={i} className="flex flex-wrap gap-x-4 gap-y-0.5 px-4 py-2">
              <span className="w-36 shrink-0 font-mono text-xs text-stone-500">{l.luc.replace('T', ' ')}</span>
              <span className="w-28 shrink-0">{l.hanh_dong === 'duyet' ? <Nhan mau="xanh">Duyệt {l.cong}</Nhan> : l.hanh_dong === 'tra_lai' ? <Nhan mau="do">Trả lại {l.cong}</Nhan> : l.hanh_dong === 'tao' ? <Nhan mau="nau">Đặt phim</Nhan> : <Nhan>Trạm xong</Nhan>}</span>
              <span className="text-stone-700">{l.ghi_chu}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

// ---------------- Đặt phim ----------------
function ManDatPhim() {
  const [p, setP] = useState({ khai_niem: '', nhu_cau: '', nguoi_xem: 'Quản lý trực tiếp', muc_dich: 'Đăng kênh', nguon: 'Sưu tầm', ghi_chu: '' })
  const kn = timKhaiNiem(p.khai_niem)
  const cap = capCuaNguoiXem(p.nguoi_xem)
  const hop = KHAI_NIEM.filter((k) => !cap || k.cap.includes(cap)), khac = KHAI_NIEM.filter((k) => cap && !k.cap.includes(cap))
  const nhomOpt = (ds: typeof KHAI_NIEM, them = '') => [...new Set(ds.map((k) => k.nhom))].map((nh) => <optgroup key={them + nh} label={them + nh}>{ds.filter((k) => k.nhom === nh).map((k) => <option key={k.id} value={k.id} disabled={!truyenCua(k.id).length}>{k.ten.charAt(0).toUpperCase() + k.ten.slice(1)}{truyenCua(k.id).length ? ` (${truyenCua(k.id).length} truyện)` : ' (chưa có truyện — có thể sáng tác)'}</option>)}</optgroup>)
  const o = 'mt-1 w-full rounded-lg border border-[var(--vien)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--nau)]'
  const dang = tapDo(useKho().tap)
  if (dang.length) return (
    <>
      <TieuDe chinh="Đặt phim" phu="Phim nào dứt phim đó: làm xong (hoặc xóa) tập đang dở rồi mới đặt phim mới." />
      <div className={the('max-w-3xl space-y-3 p-5')}>
        <div className="font-semibold">Đang có {dang.length} tập chưa xong — chưa nhận phim mới.</div>
        {dang.map((t) => <div key={t.ma} className="flex items-center gap-3 text-sm"><span className="font-mono text-stone-500">{t.ma}</span><span className="flex-1">{t.ten}</span><a className="rounded-lg bg-[var(--nau)] px-3 py-1.5 text-white" href={`#/tap/${t.ma}/${t.tram}`}>Mở: làm tiếp hoặc xóa</a></div>)}
      </div>
    </>
  )
  return (
    <>
      <TieuDe chinh="Đặt phim" phu="Bắt đầu bằng khái niệm quản trị muốn nói: máy chọn hoặc sáng tác truyện theo khái niệm đó, lời bình gọi đúng tên khái niệm để người xem học được một điều mới." />
      <form className={the('max-w-3xl space-y-4 p-4 md:p-6')} onSubmit={(e) => { e.preventDefault(); if (!kn) return; datPhim({ ...p, nhu_cau: p.nhu_cau.trim() || `Giúp người xem hiểu và áp dụng ${kn.ten}` }).then((ma) => di(`/tap/${ma}/1`)).catch((er) => alert(String((er as Error).message))) }}>
        <label className="block text-sm font-semibold">Người xem (cấp) <select className={o} value={p.nguoi_xem} onChange={(e) => setP({ ...p, nguoi_xem: e.target.value, khai_niem: '' })}>{NGUOI_XEM.map((x) => <option key={x.nhan}>{x.nhan}</option>)}</select></label>
        <label className="block text-sm font-semibold">Khái niệm quản trị muốn nói <span className="text-[var(--do)]">*</span> <span className="font-normal text-stone-500">(theo lộ trình đào tạo VTCC: nền tảng → quản lý trực tiếp → cấp trung → cấp cao → TQM, 5S, Kaizen)</span>
          <select required className={o} value={p.khai_niem} onChange={(e) => setP({ ...p, khai_niem: e.target.value })}>
            <option value="">— Chọn khái niệm —</option>
            {nhomOpt(hop)}
            {khac.length > 0 && nhomOpt(khac, 'Cấp khác · ')}
          </select>
        </label>
        {kn && <div className="rounded-lg bg-[#f6efe0] p-3 text-sm leading-6 text-[#4a2e14]"><b>{kn.goc}.</b> {kn.mo_ta}{kn.luu_y && <span className="italic"> Lưu ý: {kn.luu_y}</span>}{kn.he_thong && <div className="mt-1"><b>Hệ thống áp dụng:</b> {kn.he_thong}</div>}<div className="mt-2"><b>Truyện máy sẽ đưa anh chọn:</b> {truyenCua(kn.id).map((t) => t.loai === 'sang_tac' ? `${t.ten} (sáng tác)` : t.ten).join(' · ')}</div></div>}
        <label className="block text-sm font-semibold">Bối cảnh / vấn đề cụ thể (không bắt buộc)
          <textarea rows={3} className={o} value={p.nhu_cau} onChange={(e) => setP({ ...p, nhu_cau: e.target.value })} placeholder="Ví dụ: Tổ trưởng giao việc không nói mục đích, công nhân làm đúng lệnh mà sai việc." />
        </label>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block text-sm font-semibold">Dùng để<select className={o} value={p.muc_dich} onChange={(e) => setP({ ...p, muc_dich: e.target.value })}>{['Đào tạo', 'Thảo luận nội bộ', 'Microlearning', 'Đăng kênh'].map((x) => <option key={x}>{x}</option>)}</select></label>
          <div className="text-sm text-stone-600"><b>Nguồn truyện:</b> truyện ngụ ngôn gốc có thật (Aesop, La Fontaine, Krylov, cổ Trung Hoa, Ấn Độ, dân gian Việt Nam) và truyện sáng tác anh đã duyệt từng truyện ở trang <a className="underline" href="#/sang-tac">Sáng tác</a> (nhãn Sáng tác, xếp sau truyện sưu tầm).</div>
        </div>
        <label className="block text-sm font-semibold">Ghi chú (loài muốn dùng, điều cần tránh)
          <input className={o} value={p.ghi_chu} onChange={(e) => setP({ ...p, ghi_chu: e.target.value })} />
        </label>
        <div className="flex items-center gap-3"><NutChinh type="submit" disabled={!kn}>Gửi phiếu</NutChinh><span className="text-xs text-stone-500">Phiếu tạo thẻ tập ở trạm 1; máy đề xuất 3 truyện theo khái niệm đã chọn.</span></div>
      </form>
    </>
  )
}

// ---------------- Duyệt ----------------
function ManDuyet() {
  const kho = useKho()
  const ds = kho.tap.filter((t) => t.trang_thai === 'cho_duyet' && congCuaTram(t.tram)) // trạm không có cổng thì không có gì để duyệt
  const [ghi, setGhi] = useState<Record<string, string>>({})
  const [chonYs, setChonYs] = useState<Record<string, number>>({})
  useEffect(() => { // 14/12: chọn sẵn truyện anh bấm ở Kho truyện (chưa gửi gì, chưa tốn tiền — anh vẫn phải bấm "Chọn truyện")
    try {
      const x = JSON.parse(sessionStorage.getItem(KHOA_CHON_SAN) ?? 'null') as { ma: string; kho_id: string } | null
      const t = x && ds.find((t) => t.ma === x.ma)
      const i = t?.y_truyen?.ds.findIndex((y) => y.kho_id === x!.kho_id) ?? -1
      if (t && i >= 0) { setChonYs((c) => ({ ...c, [t.ma]: i })); sessionStorage.removeItem(KHOA_CHON_SAN) }
    } catch { /* bỏ qua */ }
  }, [ds.map((t) => t.ma).join()])
  const daDuyet = kho.tap.flatMap((t) => t.lich_su.filter((l) => l.cong).map((l) => ({ ...l, tap: t }))).sort((a, b) => b.luc.localeCompare(a.luc))
  return (
    <>
      <TieuDe chinh="Duyệt" phu="4 cổng: C0 chọn truyện · C1 bản chữ · C2 bản nháp (ảnh tĩnh ghép tiếng) · C3 phim. Chưa duyệt cổng thì trạm sau bị khóa. Trả lại thì tập về trạm trước, giữ ghi chú." />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {TRAM.filter((t) => t.cong).map((t) => (
          <div key={t.so} className={the('p-4')}>
            <div className="flex items-center gap-2"><span className="rounded bg-[var(--do)] px-2 py-0.5 text-xs font-bold text-white">{t.cong!.ma}</span><span className="font-semibold">{t.cong!.ten}</span></div>
            <div className="mt-1 text-xs text-stone-600">Sau trạm {t.so} · {t.cong!.duyet}</div>
            <div className="mt-2 text-2xl font-bold">{ds.filter((x) => x.tram === t.so).length}<span className="ml-1 text-sm font-normal text-stone-500">đang chờ</span></div>
          </div>
        ))}
      </div>
      {ds.length === 0 ? <Trong>Không có tập nào chờ duyệt. Đặt phim → máy lấy truyện vàng ngay → anh chọn truyện ở C0 → truyện kể lại đạt luật hiện ở đây chờ C1.</Trong> : (
        <div className="space-y-6">
          {ds.map((t) => {
            const cong = congCuaTram(t.tram)!
            return (
              <div key={t.ma} className={the('p-5')}>
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1"><span className="rounded bg-[var(--do)] px-2 py-0.5 text-xs font-bold text-white">{cong.ma}</span><span className="text-lg font-bold">{t.ten}</span><span className="font-mono text-xs text-stone-500">{t.ma}</span><a className="ml-auto text-sm text-[var(--nau)] underline" href={`#/tap/${t.ma}/${t.tram}`}>Mở trang tập</a></div>
                {cong.ma === 'C0' ? <ChonYTruyen tap={t} chon={chonYs[t.ma] ?? -1} datChon={(i) => setChonYs({ ...chonYs, [t.ma]: i })} /> : <DauRa tap={t} tram={t.tram} />}
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <label className="flex-1 text-sm font-semibold">Ghi chú (bắt buộc khi trả lại; ở C0 là ghi chú gửi kèm ý đã chọn)
                    <input className="mt-1 w-full rounded-lg border border-[var(--vien)] px-3 py-2 text-sm" value={ghi[t.ma] ?? ''} onChange={(e) => setGhi({ ...ghi, [t.ma]: e.target.value })} />
                  </label>
                  <NutPhu disabled={!(ghi[t.ma] ?? '').trim() || !!t.mau} onClick={() => { void traLai(t.ma, ghi[t.ma]).then((d) => di(`/tap/${t.ma}/${d.tap?.tram ?? t.tram}`)).catch((e) => alert(String((e as Error).message))) }}>Trả lại{cong.ma === 'C1' ? ` (máy kể lại, tối đa ~${TOI_DA_TRAM2.toFixed(2)} USD)` : cong.ma === 'C2' || cong.ma === 'C3' ? ` (máy làm lại trạm 3, tối đa ~${TOI_DA_TRAM3.toFixed(2)} USD, rồi phải vẽ lại ảnh + giọng ở trạm 4)` : ''}</NutPhu>
                  {cong.ma === 'C0' ? <NutChinh disabled={(chonYs[t.ma] ?? -1) < 0} onClick={() => { void chonY(t.ma, chonYs[t.ma], ghi[t.ma] ?? '').then(() => di(`/tap/${t.ma}/2`)).catch((e) => alert(String((e as Error).message))) }}>Chọn truyện {(chonYs[t.ma] ?? -1) + 1 || ''} → máy làm luôn{t.y_truyen?.ds[chonYs[t.ma] ?? -1]?.loai === 'sang_tac' ? ' · truyện sáng tác: 0 USD' : ` · trạm 2 tối đa ~${TOI_DA_TRAM2.toFixed(2)} USD`}</NutChinh> :
                  <>{(cong.ma === 'C1' && (t.truyen?.uoc_giay ?? 0) > GIAY_UOC_TOI_DA) && t.truyen?.mo_hinh === 'nguyen_van' && <NutPhu disabled={!!t.mau} onClick={() => { void veC0(t.ma).then(() => di('/duyet')).catch((e) => alert(String((e as Error).message))) }}>Truyện nguyên văn quá {GIAY_UOC_TOI_DA} giây — chọn truyện khác (C0)</NutPhu>}
                  {(cong.ma === 'C1' && (t.truyen?.uoc_giay ?? 0) > GIAY_UOC_TOI_DA) && t.truyen?.mo_hinh !== 'nguyen_van' && <NutChinh disabled={!!t.mau} onClick={() => { void traLai(t.ma, `Kể gọn lại để cả phim ≤ ${GIAY_UOC_TOI_DA} giây (đang ước ${t.truyen?.uoc_giay} giây): bỏ từ thừa, gộp câu, thoại ngắn lại; GIỮ ĐỦ mọi tình tiết, nhân vật, lời thoại then chốt và cách kết.`).then((d) => di(`/tap/${t.ma}/${d.tap?.tram ?? t.tram}`)).catch((e) => alert(String((e as Error).message))) }}>Kể gọn lại (giữ đủ tình tiết) → máy làm luôn</NutChinh>}
                  {!(cong.ma === 'C1' && (t.truyen?.uoc_giay ?? 0) > GIAY_UOC_TOI_DA) && <NutChinh disabled={!!t.mau || (cong.ma === 'C3' && !!t.phim?.kiem?.length)} onClick={() => { void duyet(t.ma, ghi[t.ma] ?? '').then((d) => di(`/tap/${t.ma}/${d.tap?.tram ?? t.tram}`)).catch((e) => alert(String((e as Error).message))) }}>{cong.ma === 'C3' && t.phim?.kiem?.length ? 'Cổng tự kiểm chưa đạt — không duyệt được' : `Duyệt ${cong.ma}${cong.ma === 'C1' ? ` → máy làm lời bình + phân cảnh luôn · trạm 3 tối đa ~${TOI_DA_TRAM3.toFixed(2)} USD` : cong.ma === 'C2' ? ' → máy dựng phim luôn' : ''}`}</NutChinh>}</>}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <h3 className="mb-2 mt-8 text-sm font-bold">Đã xử lý ở cổng</h3>
      <div className={the('divide-y divide-[var(--vien)] text-sm')}>
        {daDuyet.map((l, i) => (
          <div key={i} className="flex flex-wrap gap-x-4 gap-y-0.5 px-4 py-2">
            <span className="w-36 shrink-0 font-mono text-xs text-stone-500">{l.luc.replace('T', ' ')}</span>
            <span className="w-28 shrink-0">{l.hanh_dong === 'duyet' ? <Nhan mau="xanh">Duyệt {l.cong}</Nhan> : <Nhan mau="do">Trả lại {l.cong}</Nhan>}</span>
            <a href={`#/tap/${l.tap.ma}/${l.den}`} className="w-48 shrink-0 font-semibold hover:underline">{l.tap.ten}</a>
            <span className="text-stone-700">{l.ghi_chu}</span>
          </div>
        ))}
      </div>
    </>
  )
}

// ---------------- Thư viện ----------------
function ManThuVien() {
  const [tab, setTab] = useState<'dna' | 'nv' | 'bc' | 'tt' | 'tr' | 'loai'>('dna')
  const TAB = [['dna', 'Bộ DNA IP'], ['nv', `Nhân vật 2D (${NHAN_VAT.length})`], ['bc', `Bối cảnh (${BOI_CANH.length})`], ['tt', `Thẻ tri thức (${THE_TRI_THUC.length})`], ['tr', 'Truyện (2)'], ['loai', 'Bảng 20 loài']] as const
  return (
    <>
      <TieuDe chinh="Thư viện" phu="Tài sản dùng lại cho mọi tập. Nhân vật 2D theo Visual Bible v2 (chốt 03/12); loài mới chỉ vẽ khi truyện đã duyệt cần loài đó." />
      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-[var(--vien)]">
        {TAB.map(([k, ten]) => <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === k ? 'border-[var(--nau)] font-semibold text-[var(--nau)]' : 'border-transparent text-stone-600'}`}>{ten}</button>)}
      </div>
      {tab === 'dna' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className={the('whitespace-pre-line p-5 text-sm leading-6')}>{DNA_IP}</div>
          <div className={the('whitespace-pre-line p-5 font-serif text-[15px] leading-7')}>{TRUYEN_MAU}</div>
        </div>
      )}
      {tab === 'nv' && (
        <div className="space-y-4">
          {NHAN_VAT.map((n) => (
            <div key={n.id} className={the('grid grid-cols-1 gap-5 p-4 md:grid-cols-[260px_1fr]')}>
              <div className="text-sm">
                <div className="text-lg font-bold">{n.ten} <span className="text-sm font-normal text-stone-500">· {n.vai}</span></div>
                <dl className="mt-2 space-y-1 text-xs"><div><b>Hình:</b> {n.hinh}</div><div><b>Hướng mặt:</b> {n.huong}</div><div><b>DISC tham chiếu:</b> {n.disc}</div><div><b>Điểm mù:</b> {n.diem_mu}</div><div><b>Giọng:</b> {n.giong}</div></dl>
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {n.anh.map((a) => <figure key={a} className="w-32 shrink-0 rounded-lg border border-[var(--vien)] bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)_0_0/16px_16px]"><img src={anh('tap_2d_ho', a)} alt={a} loading="lazy" className="aspect-square w-full object-contain" /><figcaption className="bg-white px-2 py-0.5 font-mono text-[11px]">{a}</figcaption></figure>)}
              </div>
            </div>
          ))}
          <div className={the('p-4 text-xs text-stone-600')}><b>Câu phong cách (dán nguyên văn vào mọi spec.json):</b><div className="mt-1 font-mono">{PHONG_CACH}</div></div>
        </div>
      )}
      {tab === 'bc' && <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{BOI_CANH.map((b) => <figure key={b.ten} className={the('overflow-hidden')}><img src={anh('tap_2d_ho', b.ten)} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" /><figcaption className="px-3 py-2 text-sm"><span className="font-mono text-xs">{b.ten}</span> · {b.mo_ta}</figcaption></figure>)}</div>}
      {tab === 'tt' && <div className="space-y-4">{THE_TRI_THUC.map((t) => (
        <div key={t.ma} className={the('p-5 text-sm')}>
          <div className="mb-2 flex flex-wrap items-center gap-2"><Nhan mau="nau">{t.ma}</Nhan><span className="font-semibold">{t.ten}</span><Nhan>{t.nhom}</Nhan><Nhan mau="vang">{t.trang_thai}</Nhan></div>
          <p><b>Định nghĩa:</b> {t.dinh_nghia}</p><p className="mt-1"><b>Mức bằng chứng:</b> {t.bang_chung}</p>
        </div>))}
        <Trong>Còn thiếu thẻ cho các chủ đề khác (ví dụ SMART của tập vua Hổ). Bước B: trạm 1 soạn thẻ khi có phiếu mới.</Trong>
      </div>}
      {tab === 'tr' && (
        <div className={the('overflow-hidden')}>
          <table className="w-full text-sm"><thead className="bg-[var(--nen)] text-left text-xs text-stone-500"><tr><th className="px-4 py-2">Truyện</th><th>Chủ đề</th><th>Nguồn</th><th>Chữ</th><th>Trạng thái</th></tr></thead>
            <tbody>
              <tr className="border-t border-[var(--vien)]"><td className="px-4 py-2"><a href="#/tap/T-HO-2D/2" className="font-semibold underline">{KICH_BAN_HO.ten}</a></td><td>SMART, giao việc</td><td>Sáng tác</td><td>{Object.values(KICH_BAN_HO.loi).map((l) => l.chu).join(' ').split(/\s+/).length}</td><td><Nhan mau="xanh">Đã thành phim 2D</Nhan></td></tr>
              <tr className="border-t border-[var(--vien)]"><td className="px-4 py-2"><a href="#/tap/T003/2" className="font-semibold underline">Cái vỏ hạt (v3)</a></td><td>Cửa sổ vỡ</td><td>Sáng tác</td><td>{[...TRUYEN_VO.doan, TRUYEN_VO.chot].join(' ').split(/\s+/).length}</td><td><Nhan mau="vang">Chờ phân cảnh 2D</Nhan></td></tr>
            </tbody></table>
        </div>
      )}
      {tab === 'loai' && (
        <div className={the('overflow-hidden')}>
          <table className="w-full text-sm"><thead className="bg-[var(--nen)] text-left text-xs text-stone-500"><tr><th className="px-4 py-2">Loài</th><th>Đặc trưng</th><th>Điểm mù / rủi ro</th><th className="pr-4">Ảnh 2D</th></tr></thead>
            <tbody>{BANG_LOAI.map(([l, d, m]) => <tr key={l} className="border-t border-[var(--vien)]"><td className="px-4 py-1.5 font-semibold">{l}</td><td>{d}</td><td>{m}</td><td className="pr-4">{LOAI_CO_2D.includes(l) ? <Nhan mau="xanh">Có</Nhan> : <Nhan>Vẽ khi truyện cần</Nhan>}</td></tr>)}</tbody></table>
          <div className="border-t border-[var(--vien)] px-4 py-2 text-xs text-stone-500">Nguồn: 12 loài đầu theo Bộ DNA IP 1.0 (03/12), 8 loài sau theo yêu cầu gốc mục V. Nhân vật có đặc tính nhận diện nhưng không đóng khung đạo đức.</div>
        </div>
      )}
    </>
  )
}

// ---------------- Bộ luật ----------------
function ManLuat() {
  const kho = useKho()
  const ap = (x: string) => ({ viet: 'người viết', cham: 'giám khảo', ma: 'mã đo' } as Record<string, string>)[x] ?? x
  return (
    <>
      <TieuDe chinh="Bộ luật" phu="Một nguồn duy nhất (11/12): luật nằm trong mã (src/du_lieu/luat.ts), con số ở so_lieu.json. Lệnh cho người viết và giám khảo đều sinh ra từ danh sách này, nên không bên nào có luật bên kia không biết. Trang này chỉ để xem; sửa luật là việc trong phiên Claude, có bộ kiểm chạy trước khi deploy." />
      <div className="space-y-6">
        {TRAM.map((t) => (
          <div key={t.so}>
            <h2 className="mb-2 text-sm font-bold">Trạm {t.so} · {t.ten}</h2>
            <div className={the('divide-y divide-[var(--vien)]')}>
              {kho.luat.filter((l) => l.tram === t.so).length === 0 && <div className="px-4 py-3 text-sm text-stone-500">Không có luật riêng.</div>}
              {kho.luat.filter((l) => l.tram === t.so).map((l) => (
                <div key={l.ma} className="grid grid-cols-1 items-start gap-2 px-4 py-3 text-sm md:grid-cols-[80px_1fr_220px] md:gap-4">
                  <span className="font-mono text-xs font-bold text-[var(--nau)]">{l.ma}</span>
                  <div><div>{l.noi_dung}</div><div className="mt-1 text-xs text-stone-500">Nguồn: {l.nguon}</div></div>
                  <span className="text-xs text-stone-600">Áp cho: {l.ap.map(ap).join(', ')}<br />{l.kiem}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
