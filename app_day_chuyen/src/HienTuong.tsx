// ĐỘNG CƠ B trên trang Sáng tác (13/12): nhập một hiện tượng bất kỳ → máy nghiên cứu có nguồn → anh duyệt một hạt nhân
// → thành khái niệm mới (nhóm "Hiện tượng đời sống") → sáng tác, giám khảo mù, làm phim như mọi khái niệm khác.
import { useEffect, useState } from 'react'
import SO from './du_lieu/so_lieu.json'
import { Nhan, NutChinh, NutPhu, the } from './chung'
import type { HienTuongB, MucHT } from './du_lieu/nghien_cuu_kieu'

const NC = SO.nghien_cuu
const usd = (x: number) => `${x.toFixed(3).replace('.', ',')} USD`
const TEN_LOAI: Record<string, string> = { su_kien_xac_minh: 'Sự kiện đã xác minh', y_kien: 'Ý kiến', gia_thuyet: 'Giả thuyết', tin_don: 'Tin đồn', du_lieu_chua_du: 'Dữ liệu chưa đủ' }
const CAU_HOI = ['Vì sao xuất hiện', 'Vì sao nhiều người cùng làm', 'Họ tìm kiếm gì', 'Điều gì làm nó lan rộng', 'Ai được lợi', 'Lợi trước mắt, hậu quả dài hạn', 'Vòng tự củng cố', 'Cá nhân và tập thể', 'Nguyên nhân hệ thống', 'Cách giải thích đối lập']
const TEN_DIEU: Record<string, string> = { khong_du_can_cu: 'Thông tin nền không đủ căn cứ', khong_ro_hat_nhan: 'Không rõ hạt nhân', nguy_co_cong_kich: 'Nguy cơ công kích, quy kết sai', khong_doc_lap: 'Không thành truyện độc lập', trung_lap: 'Trùng nội dung đã làm' }

async function chayNghienCuu(dauVao: string, bao: (s: string) => void) {
  const id = crypto.randomUUID()
  const r = await fetch('/api/nghien-cuu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, dau_vao: dauVao }) })
  if (r.status !== 202 && !r.ok) throw new Error(r.status === 429 ? 'Gọi quá dày, đợi một phút' : `Không gửi được việc (HTTP ${r.status})`)
  const bd = Date.now()
  while (Date.now() - bd < 15 * 60_000) {
    await new Promise((ok) => setTimeout(ok, 5000))
    const v = await fetch(`/api/viec/${id}`, { cache: 'no-store' }).then((x) => x.json()).catch(() => null) as null | { trang_thai: string; tien_do?: string; loi?: string; ket_qua?: { ma: string } }
    if (!v) continue
    if (v.trang_thai === 'xong') return v.ket_qua!.ma
    if (v.trang_thai === 'loi') throw new Error(v.loi ?? 'Máy báo lỗi')
    bao(`${v.tien_do ?? 'Đang chờ máy nhận việc…'} (${Math.round((Date.now() - bd) / 1000)} giây)`)
  }
  throw new Error('Quá 15 phút chưa xong')
}

export function KhuHienTuong({ ds, taiLai, chonKn }: { ds: MucHT[]; taiLai: () => Promise<void>; chonKn: (id: string) => void }) {
  const [dauVao, setDauVao] = useState('')
  const [dang, setDang] = useState('')
  const [loi, setLoi] = useState('')
  const [mo, setMo] = useState<HienTuongB | null>(null)
  const [sua, setSua] = useState<Record<number, string>>({})
  const moHt = async (ma: string) => {
    setLoi('')
    try { const r = await fetch(`/api/sang-tac-kho?ht=${ma}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); setMo(await r.json()); setSua({}) } catch (e) { setLoi((e as Error).message) }
  }
  useEffect(() => { if (!mo && ds[0]) void moHt(ds[0].ma) }, [ds.length])
  const chay = async () => {
    if (dang || dauVao.trim().length < 3) return
    if (!confirm(`Nghiên cứu hiện tượng "${dauVao.trim()}": máy tìm web (tối đa ${NC.toi_da_tim} lần), kiểm chứng, bóc cơ chế, đề xuất hạt nhân. Ước ${usd(NC.usd_uoc)}. Chạy?`)) return
    setLoi('')
    try { const ma = await chayNghienCuu(dauVao.trim(), setDang); setDauVao(''); await taiLai(); await moHt(ma) } catch (e) { setLoi((e as Error).message) } finally { setDang('') }
  }
  const duyet = async (so: number) => {
    if (!mo) return
    const h = mo.hat_nhan[so]
    if (!confirm(`Duyệt hạt nhân này thành khái niệm mới "${h.ten_khai_niem}" (${h.nganh})? Người viết sẽ chỉ thấy câu hạt nhân.`)) return
    try {
      const r = await fetch('/api/sang-tac-kho', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hanh_dong: 'duyet_hat_nhan_b', ma: mo.ma, so, hat_nhan: sua[so] ?? h.cau }) })
      const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.loi ?? `HTTP ${r.status}`)
      await taiLai(); await moHt(mo.ma); chonKn(d.khai_niem.id)
    } catch (e) { setLoi((e as Error).message) }
  }
  const o = 'mt-1 w-full rounded-lg border border-[var(--vien)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--nau)]'
  const nguonTen = (ids: string[]) => ids.map((i) => mo?.nguon.find((x) => x.id === i)).filter(Boolean).map((x) => <a key={x!.id} href={x!.url} target="_blank" rel="noreferrer" className={`mr-1 underline ${x!.that ? '' : 'line-through text-stone-400'}`}>{x!.id}</a>)

  return (
    <div className={the('space-y-3 p-4')}>
      <div className="text-base font-bold">Từ hiện tượng đời sống (Động cơ B)</div>
      <div className="text-xs text-stone-500">Gõ một hiện tượng bất kỳ (kinh tế, giáo dục, công nghệ, đời sống…). Máy tìm nguồn, kiểm chứng, trả lời 10 câu hỏi nghiên cứu, bóc cơ chế, đề xuất hạt nhân và chấm đề tài /100 (ngưỡng {NC.diem_dat}). Anh duyệt hạt nhân nào thì nó thành khái niệm mới để sáng tác.</div>
      <textarea rows={2} className={o} placeholder="Ví dụ: một hiện tượng anh đang thấy trên mạng hoặc trong doanh nghiệp" value={dauVao} onChange={(e) => setDauVao(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3"><NutChinh disabled={!!dang || dauVao.trim().length < 3} onClick={chay}>Nghiên cứu hiện tượng</NutChinh><span className="text-xs text-stone-500">Ước {usd(NC.usd_uoc)} mỗi hiện tượng</span></div>
      {dang && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{dang}</div>}
      {loi && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{loi}</div>}
      {ds.length > 0 && <div className="flex flex-wrap gap-2 text-sm">{ds.map((m) => <NutPhu key={m.ma} onClick={() => moHt(m.ma)}>{m.ma} · {m.ten} · {m.tong_diem}/100 {m.dat ? '✓' : '✗'}</NutPhu>)}</div>}
      {mo && (
        <div className="space-y-3 rounded-lg bg-[#f6efe0] p-3 text-sm text-[#3a2a18]">
          <div className="flex flex-wrap items-center gap-2"><b>{mo.ma} · {mo.ten}</b><span>({mo.linh_vuc})</span>{mo.dat ? <Nhan mau="xanh">Qua bộ lọc {mo.tong_diem}/100</Nhan> : <Nhan mau="do">Chưa qua {mo.tong_diem}/100</Nhan>}<span className="text-xs text-stone-500">{usd(mo.usd)} · {mo.so_lan_tim} lần tìm · {mo.giay} giây</span></div>
          <div>{mo.mo_ta}</div>
          <div className="text-xs"><b>Mức quan tâm:</b> {mo.muc_quan_tam}</div>
          {mo.ly_do_khong_dat.length > 0 && <ul className="list-disc pl-5 text-xs text-red-800">{mo.ly_do_khong_dat.map((x, i) => <li key={i}>{x}</li>)}</ul>}
          <details><summary className="cursor-pointer font-semibold">Nguồn ({mo.nguon.filter((x) => x.that).length} thật / {mo.nguon.length})</summary>
            <ul className="mt-1 space-y-1 text-xs">{mo.nguon.map((x) => <li key={x.id} className={x.that ? '' : 'text-stone-400 line-through'}>{x.id} · <a className="underline" href={x.url} target="_blank" rel="noreferrer">{x.tieu_de}</a> · {x.don_vi}{x.ngay_dang && ` · đăng ${x.ngay_dang}`}{x.ngay_su_kien && ` · sự việc ${x.ngay_su_kien}`}</li>)}</ul></details>
          <details><summary className="cursor-pointer font-semibold">Thông tin đã kiểm chứng ({mo.thong_tin.length})</summary>
            <ul className="mt-1 space-y-1 text-xs">{mo.thong_tin.map((t, i) => <li key={i}><Nhan mau={t.loai === 'su_kien_xac_minh' ? 'xanh' : t.loai === 'tin_don' ? 'do' : 'xam'}>{TEN_LOAI[t.loai]}</Nhan> {t.noi_dung} {nguonTen(t.nguon_ids)}</li>)}</ul></details>
          <details><summary className="cursor-pointer font-semibold">10 câu hỏi nghiên cứu</summary>
            <ol className="mt-1 space-y-1 text-xs">{[...mo.tra_loi].sort((a, b) => a.so - b.so).map((t) => <li key={t.so}><b>{t.so}. {CAU_HOI[t.so - 1] ?? ''}:</b> {t.tra_loi} {nguonTen(t.nguon_ids)}</li>)}</ol></details>
          <details open><summary className="cursor-pointer font-semibold">Cơ chế ({mo.co_che.length})</summary>
            <ul className="mt-1 space-y-1 text-xs">{mo.co_che.map((c) => <li key={c.ma}><b>{c.ma} {c.ten}</b> <Nhan mau={c.bang_chung === 'co_bang_chung' ? 'xanh' : 'vang'}>{c.bang_chung === 'co_bang_chung' ? 'Có bằng chứng' : c.ha_cap ? 'Giả thuyết (mất nguồn)' : 'Giả thuyết'}</Nhan> {c.can_cu} {nguonTen(c.nguon_ids)}</li>)}</ul></details>
          <div className="text-xs"><b>Chấm đề tài:</b> quan tâm {mo.diem.quan_tam}/{NC.diem_toi_da.quan_tam} · chiều sâu {mo.diem.chieu_sau}/{NC.diem_toi_da.chieu_sau} · phổ quát {mo.diem.pho_quat}/{NC.diem_toi_da.pho_quat} · thành phim {mo.diem.thanh_phim}/{NC.diem_toi_da.thanh_phim} · lâu dài {mo.diem.lau_dai}/{NC.diem_toi_da.lau_dai}. {mo.diem.ly_do}
            <div className="mt-1">{mo.loai_tru.map((l) => <span key={l.dieu} className={`mr-2 ${l.co ? 'text-red-700 font-semibold' : 'text-stone-500'}`}>{l.co ? '✗' : '✓'} {TEN_DIEU[l.dieu]}{l.co ? `: ${l.ly_do}` : ''}</span>)}</div></div>
          <div className="font-semibold">Hạt nhân đề xuất</div>
          {mo.hat_nhan.map((h, i) => (
            <div key={i} className="rounded-lg bg-white p-3">
              <div className="mb-1 text-xs text-stone-500">{h.co_che_ma} · khái niệm: <b>{h.ten_khai_niem}</b> ({h.nganh}) · Ngôi nhà: {h.vi}{h.trung_voi && <span className="text-amber-800"> · trùng khái niệm đã có: {h.trung_voi}</span>}</div>
              {h.kn_tao ? <div className="leading-6">{h.cau} <Nhan mau="xanh">Đã duyệt</Nhan> <button className="text-xs underline" onClick={() => chonKn(h.kn_tao!)}>Sang sáng tác</button></div> : (
                <>
                  <textarea rows={2} className={o} value={sua[i] ?? h.cau} onChange={(e) => setSua((x) => ({ ...x, [i]: e.target.value }))} />
                  <div className="mt-1 text-xs text-stone-500">Chạm quản trị: {h.cau_cham_quan_tri}</div>
                  {(h.loi ?? []).length > 0 && <ul className="list-disc pl-5 text-xs text-red-800">{h.loi!.map((x, j) => <li key={j}>{x}</li>)}</ul>}
                  <div className="mt-2"><NutChinh disabled={!mo.dat || !!h.trung_voi} onClick={() => duyet(i)}>Duyệt hạt nhân này</NutChinh></div>
                </>
              )}
            </div>
          ))}
          {mo.ghi_chu.length > 0 && <details><summary className="cursor-pointer text-xs">Ghi chú kiểm của máy ({mo.ghi_chu.length})</summary><ul className="mt-1 list-disc pl-5 text-xs">{mo.ghi_chu.map((g, i) => <li key={i}>{g}</li>)}</ul></details>}
        </div>
      )}
    </div>
  )
}
