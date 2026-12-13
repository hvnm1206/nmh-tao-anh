// Trang SÁNG TÁC (NMH Fable Writer) — dây chuyền phụ viết ngụ ngôn mới theo khái niệm, anh Hải duyệt từng truyện vào kho;
// truyện trong kho được dây chuyền phim lấy như truyện sưu tầm (nhãn "Sáng tác"). Lời bình vẫn do trạm 3 của dây chuyền phim viết.
import { useEffect, useState } from 'react'
import { KHAI_NIEM, dangKyKhaiNiemB, timKhaiNiem, type KhaiNiemB } from './du_lieu/khai_niem'
import { KhuHienTuong } from './HienTuong'
import type { MucHT } from './du_lieu/nghien_cuu_kieu'
import { DANH_SACH_VANG, themSangTac, type TruyenVang } from './du_lieu/danh_sach_vang'
import { Nhan, NutChinh, NutPhu, TieuDe, Trong, the } from './chung'

type HatNhan = { kn: string; hat_nhan: string; tranh_nham: string[]; duyet: boolean; nguon: 'bang' | 'anh_sua' | 'may_soan'; luc?: string }
type BanTruyen = { ten: string; loai_vat: string; noi_dung: string; lan: number; so_chu: number; diem: number; dat: boolean; ly_do_truot: string[]; cham: Record<string, unknown>; khop: Record<string, unknown>; trang_thai: 'cho' | 'duyet' | 'gach'; kho_id?: string }
type Ban = { id: string; kn: string; hat_nhan: string; tao_luc: string; chi_phi_usd: number; giay: number; mo_hinh: string; ghi_chu: string[]; truyen: BanTruyen[] }
type MucBan = { id: string; kn: string; tao_luc: string; so_dat: number; so_truyen: number; chi_phi_usd: number }
type DuLieu = { kho: TruyenVang[]; ds_ban: MucBan[]; hat_nhan: Record<string, HatNhan>; khai_niem_b?: KhaiNiemB[]; ds_ht?: MucHT[] }

const usd = (x: number) => `${x.toFixed(3).replace('.', ',')} USD`
const gio = (s: string) => new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
const Hoa = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
async function json<T>(r: Response): Promise<T> {
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((d as { loi?: string }).loi ?? `HTTP ${r.status}`)
  return d as T
}
const gui = (body: object) => fetch('/api/sang-tac-kho', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => json<{ ok: boolean }>(r))

async function chayNen(loai: 'viet' | 'soan_hat_nhan', kn: string, bao: (s: string) => void) {
  const id = crypto.randomUUID()
  const r = await fetch('/api/sang-tac', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, loai, kn }) })
  if (r.status !== 202 && !r.ok) throw new Error(r.status === 429 ? 'Gọi quá dày, đợi một phút' : `Không gửi được việc (HTTP ${r.status})`)
  const bd = Date.now()
  while (Date.now() - bd < 15 * 60_000) {
    await new Promise((ok) => setTimeout(ok, 4000))
    const v = await fetch(`/api/viec/${id}`, { cache: 'no-store' }).then((x) => x.json()).catch(() => null) as null | { trang_thai: string; tien_do?: string; loi?: string; ket_qua?: { ban_id?: string; chi_phi_usd?: number; so_dat?: number } }
    if (!v) continue
    if (v.trang_thai === 'xong') return v.ket_qua ?? {}
    if (v.trang_thai === 'loi') throw new Error(v.loi ?? 'Máy báo lỗi')
    bao(`${v.tien_do ?? 'Đang chờ máy nhận việc…'} (${Math.round((Date.now() - bd) / 1000)} giây)`)
  }
  throw new Error('Quá 15 phút chưa xong')
}

function taiJson(b: Ban, t: BanTruyen, i: number) {
  const kn = timKhaiNiem(b.kn)
  const x = {
    story_id: t.kho_id ?? `${b.id}#${i}`, title: t.ten, topic: kn?.ten ?? b.kn, management_level: null, story_text: t.noi_dung,
    management_commentary: null, characters: t.loai_vat, setting: '', quality_status: t.trang_thai === 'duyet' ? 'anh_duyet' : t.dat ? 'may_dat' : 'may_truot',
    quality_score: t.diem, quality_review: { ...t.cham, khop_hat_nhan: t.khop, ly_do_truot: t.ly_do_truot }, created_at: b.tao_luc, model_used: b.mo_hinh, generation_cost: b.chi_phi_usd / Math.max(1, b.truyen.length),
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(x, null, 2)], { type: 'application/json' }))
  a.download = `${x.story_id.replace(/[^\w-]/g, '_')}.json`
  a.click()
}

export function ManSangTac() {
  const [d, setD] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [kn, setKn] = useState('')
  const [bans, setBans] = useState<Record<string, Ban>>({})
  const [dang, setDang] = useState('')
  const [suaHn, setSuaHn] = useState('')

  const tai = async () => {
    try {
      const x = await json<DuLieu>(await fetch('/api/sang-tac-kho', { cache: 'no-store' }))
      dangKyKhaiNiemB(x.khai_niem_b ?? []); themSangTac(x.kho); setD(x); setLoi('')
      setKn((k) => k || Object.values(x.hat_nhan).find((h) => h.duyet)?.kn || '')
    } catch (e) { setLoi((e as Error).message) }
  }
  useEffect(() => { void tai() }, [])
  const hn = d && kn ? d.hat_nhan[kn] : undefined
  useEffect(() => { setSuaHn(hn?.hat_nhan ?? '') }, [kn, hn?.hat_nhan])
  const dsBan = (d?.ds_ban ?? []).filter((b) => b.kn === kn)
  useEffect(() => {
    for (const m of dsBan.slice(0, 6)) if (!bans[m.id]) void fetch(`/api/sang-tac-kho?ban=${m.id}`, { cache: 'no-store' }).then((r) => json<Ban>(r)).then((b) => setBans((x) => ({ ...x, [b.id]: b }))).catch(() => {})
  }, [kn, d])
  const taiBan = async (id: string) => { const b = await json<Ban>(await fetch(`/api/sang-tac-kho?ban=${id}`, { cache: 'no-store' })); setBans((x) => ({ ...x, [b.id]: b })) }

  const chay = async (loai: 'viet' | 'soan_hat_nhan') => {
    if (dang) return
    const gia = loai === 'viet' ? 'khoảng 0,03–0,10 USD (trần 0,12 USD)' : 'khoảng 0,01 USD'
    if (!confirm(`${loai === 'viet' ? 'Sáng tác 3 truyện' : 'Máy soạn hạt nhân nháp'} cho "${timKhaiNiem(kn)?.ten}" — tốn ${gia} tiền GPT. Chạy?`)) return
    setLoi('')
    try {
      const kq = await chayNen(loai, kn, setDang)
      await tai()
      if (kq.ban_id) await taiBan(kq.ban_id)
    } catch (e) { setLoi((e as Error).message) } finally { setDang('') }
  }
  const duyetHn = async () => {
    if (!confirm('Duyệt hạt nhân này? Người viết sẽ chỉ thấy câu này (không thấy tên khái niệm).')) return
    try { await gui({ hanh_dong: 'duyet_hat_nhan', kn, hat_nhan: suaHn }); await tai() } catch (e) { setLoi((e as Error).message) }
  }

  // Số truyện từng khái niệm (anh Hải 11/12: không chỉ viết cho chủ đề còn thiếu, mà bổ sung cả chủ đề đã có)
  const dem = (id: string) => ({ suu: DANH_SACH_VANG.filter((v) => v.kn === id && v.loai !== 'sang_tac').length, st: (d?.kho ?? []).filter((v) => v.kn === id).length })
  const nhanHn = (id: string) => { const h = d?.hat_nhan[id]; return h?.duyet ? 'hạt nhân ✓' : h ? 'hạt nhân chờ duyệt' : 'chưa có hạt nhân' }
  const nhan = (id: string) => { const c = dem(id); return ` · ${c.suu + c.st} truyện (${c.suu} sưu tầm, ${c.st} sáng tác) · ${nhanHn(id)}` }
  const o = 'mt-1 w-full rounded-lg border border-[var(--vien)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--nau)]'
  const k = timKhaiNiem(kn)
  const suuTam = DANH_SACH_VANG.filter((v) => v.kn === kn && v.loai !== 'sang_tac').length

  return (
    <>
      <TieuDe chinh="Sáng tác ngụ ngôn" phu="NMH Fable Writer. Chọn khái niệm → máy viết 3 truyện ngụ ngôn mộc mạc (người viết chỉ thấy hạt nhân, không thấy tên khái niệm) → giám khảo mù chấm → anh đọc và duyệt từng truyện vào kho. Truyện trong kho hiện ở trang Đặt phim với nhãn Sáng tác." />
      {loi && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{loi}</div>}
      {!d ? <Trong>Đang tải…</Trong> : (
        <div className="max-w-3xl space-y-5">
          <KhuHienTuong ds={d.ds_ht ?? []} taiLai={tai} chonKn={(id) => { setKn(id); setTimeout(() => document.getElementById('chon-kn')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100) }} />
          <BangChuDe dem={dem} nhanHn={nhanHn} chon={(id) => { setKn(id); document.getElementById('chon-kn')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} kn={kn} />
          <div id="chon-kn" className={the('space-y-3 p-4')}>
            <label className="block text-sm font-semibold">Khái niệm quản trị
              <select className={o} value={kn} onChange={(e) => setKn(e.target.value)}>
                <option value="">— Chọn khái niệm —</option>
                {[...new Set(KHAI_NIEM.map((x) => x.nhom))].map((nh) => <optgroup key={nh} label={nh}>{KHAI_NIEM.filter((x) => x.nhom === nh).map((x) => <option key={x.id} value={x.id}>{Hoa(x.ten)}{nhan(x.id)}</option>)}</optgroup>)}
              </select>
            </label>
            {k && <div className="text-sm text-stone-600"><b>{k.goc}.</b> {k.mo_ta} {suuTam > 0 && <span className="text-emerald-800">Kho đã có {suuTam} truyện sưu tầm cho khái niệm này (truyện có nguồn được ưu tiên).</span>}</div>}
            {k && (hn ? (
              <div className="rounded-lg bg-[#f6efe0] p-3 text-sm text-[#4a2e14]">
                <div className="mb-1 flex flex-wrap items-center gap-2"><b>Hạt nhân</b>{hn.duyet ? <Nhan mau="xanh">Đã duyệt</Nhan> : <Nhan mau="vang">{hn.nguon === 'may_soan' ? 'Máy soạn — chờ anh duyệt' : 'Chờ anh duyệt'}</Nhan>}</div>
                {hn.duyet ? <div className="leading-6">{hn.hat_nhan}</div> : (
                  <>
                    <textarea rows={3} className={o} value={suaHn} onChange={(e) => setSuaHn(e.target.value)} />
                    <div className="mt-2 flex flex-wrap gap-2"><NutChinh onClick={duyetHn} disabled={suaHn.trim().split(/\s+/).length < 8}>Duyệt hạt nhân</NutChinh><span className="self-center text-xs text-stone-500">Hạt nhân là cơ chế của khái niệm bằng một câu đời thường, kể được bằng loài vật. Sửa trực tiếp rồi duyệt.</span></div>
                  </>
                )}
                {hn.tranh_nham.length > 0 && <div className="mt-1 text-xs text-stone-600">Giám khảo kiểm tránh nhầm với: {hn.tranh_nham.map((x) => timKhaiNiem(x)?.ten ?? x).join(' · ')}</div>}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-sm"><span>Khái niệm này chưa có hạt nhân.</span><NutPhu disabled={!!dang} onClick={() => chay('soan_hat_nhan')}>Máy soạn hạt nhân nháp (~0,01 USD)</NutPhu></div>
            ))}
            {hn?.duyet && <div className="flex flex-wrap items-center gap-3"><NutChinh disabled={!!dang} onClick={() => chay('viet')}>Sáng tác 3 truyện</NutChinh><span className="text-xs text-stone-500">Khoảng 0,03–0,10 USD mỗi lượt, trần 0,12 USD. Mỗi lượt viết khác các lượt trước.</span></div>}
            {dang && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{dang}</div>}
          </div>

          {kn && dsBan.length > 0 && <h2 className="text-lg font-bold">Các lượt đã viết</h2>}
          {kn && dsBan.map((m) => {
            const b = bans[m.id]
            return (
              <div key={m.id} className={the('p-4')}>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-stone-600"><span>{gio(m.tao_luc)}</span><span>·</span><span>{m.so_dat}/{m.so_truyen} máy chấm đạt</span><span>·</span><span>{usd(m.chi_phi_usd)}</span>{!b && <button className="ml-auto underline" onClick={() => void taiBan(m.id)}>Mở</button>}</div>
                {b?.ghi_chu.map((g, i) => <div key={i} className="mb-2 text-xs text-stone-500">{g}</div>)}
                {b && <div className="space-y-3">{b.truyen.map((t, i) => <TheTruyen key={i} b={b} t={t} i={i} xong={async () => { await taiBan(b.id); await tai() }} />)}</div>}
              </div>
            )
          })}

          <h2 className="text-lg font-bold">Kho truyện sáng tác ({d.kho.length})</h2>
          {d.kho.length === 0 ? <Trong>Chưa có truyện nào được duyệt vào kho.</Trong> : d.kho.map((v) => (
            <div key={v.id} className={the('p-4 text-sm')}>
              <div className="mb-1 flex flex-wrap items-center gap-2"><b>{v.ten}</b><Nhan>Sáng tác</Nhan><span className="text-stone-500">{Hoa(timKhaiNiem(v.kn)?.ten ?? v.kn)} · {v.id}</span></div>
              <div className="leading-6">{v.tom_tat}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <a className="rounded-lg border border-[var(--vien)] bg-white px-3 py-1.5" href="#/dat-phim">Đặt phim với khái niệm này</a>
                <NutPhu onClick={async () => { if (!confirm(`Gỡ "${v.ten}" khỏi kho? Phim đã làm từ truyện này giữ nguyên, nhưng máy sẽ không đưa truyện này ra nữa.`)) return; try { await gui({ hanh_dong: 'go_khoi_kho', id: v.id }); await tai() } catch (e) { setLoi((e as Error).message) } }}>Gỡ khỏi kho</NutPhu>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function TheTruyen({ b, t, i, xong }: { b: Ban; t: BanTruyen; i: number; xong: () => Promise<void> }) {
  const [mo, setMo] = useState(false)
  const [sua, setSua] = useState(false)
  const [ten, setTen] = useState(t.ten)
  const [nd, setNd] = useState(t.noi_dung)
  const [ban, setBan] = useState(false)
  const lam = async (body: object, hoi: string) => {
    if (!confirm(hoi)) return
    setBan(true)
    try { await gui(body); await xong(); setSua(false) } catch (e) { alert((e as Error).message) } finally { setBan(false) }
  }
  const c = t.cham as Record<string, string>, k = t.khop as Record<string, string>
  return (
    <div className={`rounded-lg border p-3 ${t.trang_thai === 'duyet' ? 'border-emerald-300 bg-emerald-50/40' : t.trang_thai === 'gach' ? 'border-stone-200 opacity-50' : 'border-[var(--vien)]'}`}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <b>{t.ten}</b>
        {t.dat ? <Nhan mau="xanh">Máy chấm đạt · {t.diem}/100</Nhan> : <Nhan mau="vang">Máy chấm trượt · {t.diem}/100</Nhan>}
        <span className="text-xs text-stone-500">{t.so_chu} chữ{t.lan > 1 ? ' · viết lại' : ''}</span>
        {t.trang_thai === 'duyet' && <Nhan mau="nau">Đã vào kho</Nhan>}
        {t.trang_thai === 'gach' && <Nhan mau="do">Đã gạch</Nhan>}
      </div>
      {sua ? (
        <div className="space-y-2">
          <input className="w-full rounded border border-[var(--vien)] px-2 py-1 text-sm" value={ten} onChange={(e) => setTen(e.target.value)} />
          <textarea rows={6} className="w-full rounded border border-[var(--vien)] px-2 py-1 text-sm leading-6" value={nd} onChange={(e) => setNd(e.target.value)} />
        </div>
      ) : <div className="text-[15px] leading-7">{t.noi_dung}</div>}
      {!t.dat && <div className="mt-1 text-xs text-amber-800">Lý do trượt: {t.ly_do_truot.join(', ')}</div>}
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        {t.trang_thai === 'cho' && (sua
          ? <NutChinh disabled={ban} onClick={() => lam({ hanh_dong: 'duyet_truyen', ban_id: b.id, so: i, ten, noi_dung: nd }, `Duyệt bản đã sửa "${ten}" vào kho?`)}>Duyệt bản đã sửa vào kho</NutChinh>
          : <NutChinh disabled={ban} onClick={() => lam({ hanh_dong: 'duyet_truyen', ban_id: b.id, so: i }, `Duyệt "${t.ten}" vào kho? Truyện sẽ hiện ở trang Đặt phim với nhãn Sáng tác.`)}>Duyệt vào kho</NutChinh>)}
        {t.trang_thai === 'cho' && <NutPhu onClick={() => setSua(!sua)}>{sua ? 'Thôi sửa' : 'Sửa'}</NutPhu>}
        {t.trang_thai === 'cho' && <NutPhu disabled={ban} onClick={() => lam({ hanh_dong: 'gach_truyen', ban_id: b.id, so: i }, `Gạch "${t.ten}" (chưa đạt)?`)}>Gạch</NutPhu>}
        <NutPhu onClick={() => void navigator.clipboard.writeText(`${t.ten}\n\n${t.noi_dung}`)}>Sao chép</NutPhu>
        <NutPhu onClick={() => taiJson(b, t, i)}>Tải JSON</NutPhu>
        <button className="text-xs text-[var(--nau)] underline" onClick={() => setMo(!mo)}>{mo ? 'Ẩn kiểm định' : 'Xem kiểm định'}</button>
      </div>
      {mo && (
        <div className="mt-2 space-y-1 rounded bg-stone-50 p-2 text-xs leading-5 text-stone-700">
          <div><b>Người đọc mù kể lại:</b> {c.ke_lai}</div>
          <div><b>Bài học đọc ra:</b> {c.bai_hoc}</div>
          <div><b>Khớp hạt nhân:</b> {String(k.khop)}{k.nghieng_ve ? ` (nghiêng về ${k.nghieng_ve})` : ''}, đúng bản chất {k.dung_ban_chat}/30. {k.ly_do}</div>
          <div><b>Điểm:</b> mộc mạc {c.moc_mac}/25 · kết rõ {c.ket_ro}/20 · suy ngẫm {c.suy_ngam}/15 · hình ảnh {c.hinh_anh}/10 · hiểu ngay: {String(c.hieu_ngay)}</div>
          <div><b>Nhận xét:</b> {c.nhan_xet}</div>
        </div>
      )}
    </div>
  )
}

// Bảng mọi chủ đề kèm số truyện đang có — bấm một dòng để chọn khái niệm đó
function BangChuDe({ dem, nhanHn, chon, kn }: { dem: (id: string) => { suu: number; st: number }; nhanHn: (id: string) => string; chon: (id: string) => void; kn: string }) {
  const [loc, setLoc] = useState<'tat_ca' | 'trong' | 'it'>('tat_ca')
  const tong = (id: string) => { const c = dem(id); return c.suu + c.st }
  const qua = (id: string) => loc === 'tat_ca' || (loc === 'trong' ? tong(id) === 0 : tong(id) <= 2)
  const soTrong = KHAI_NIEM.filter((x) => tong(x.id) === 0).length, soIt = KHAI_NIEM.filter((x) => tong(x.id) <= 2).length
  const tatCa = KHAI_NIEM.reduce((a, x) => a + tong(x.id), 0)
  const nut = (ma: typeof loc, chu: string) => <button onClick={() => setLoc(ma)} className={`rounded-full px-3 py-1 text-xs font-semibold ${loc === ma ? 'bg-[var(--nau)] text-white' : 'bg-stone-100 text-stone-700'}`}>{chu}</button>
  return (
    <div className={the('p-4')}>
      <div className="mb-1 text-base font-bold">Các chủ đề và số truyện đang có</div>
      <div className="mb-3 text-xs text-stone-600">{KHAI_NIEM.length} khái niệm · {tatCa} truyện · {soTrong} khái niệm chưa có truyện. Bấm một dòng để sáng tác thêm cho khái niệm đó.</div>
      <div className="mb-3 flex flex-wrap gap-2">{nut('tat_ca', 'Tất cả')}{nut('trong', `Chưa có truyện (${soTrong})`)}{nut('it', `Ít truyện ≤ 2 (${soIt})`)}</div>
      {[...new Set(KHAI_NIEM.map((x) => x.nhom))].map((nh) => {
        const ds = KHAI_NIEM.filter((x) => x.nhom === nh && qua(x.id))
        if (!ds.length) return null
        return (
          <details key={nh} open={loc !== 'tat_ca'} className="border-t border-[var(--vien)] py-2">
            <summary className="cursor-pointer text-sm font-semibold">{nh} <span className="font-normal text-stone-500">· {KHAI_NIEM.filter((x) => x.nhom === nh).reduce((a, x) => a + tong(x.id), 0)} truyện</span></summary>
            <div className="mt-1">
              {ds.map((x) => { const c = dem(x.id), t = c.suu + c.st
                return (
                  <button key={x.id} onClick={() => chon(x.id)} className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm ${kn === x.id ? 'bg-[#f6efe0]' : 'hover:bg-stone-50'}`}>
                    <span className={`w-9 shrink-0 rounded-md py-1 text-center text-sm font-bold ${t === 0 ? 'bg-red-100 text-red-800' : t <= 2 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>{t}</span>
                    <span className="min-w-0 flex-1"><span className="block">{Hoa(x.ten)}</span><span className="block text-xs text-stone-500">{c.suu} sưu tầm · {c.st} sáng tác · {nhanHn(x.id)}</span></span>
                  </button>
                ) })}
            </div>
          </details>
        )
      })}
    </div>
  )
}
