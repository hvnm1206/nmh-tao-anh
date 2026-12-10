// Lưu trạng thái dây chuyền trên máy chủ (Netlify Blobs "du_lieu"): mỗi tập một khóa tap/<ma>, bộ luật ở khóa "luat".
// Thay cho lưu trong trình duyệt: đổi máy, đổi trình duyệt, mở nhiều tab vẫn thấy cùng dữ liệu.
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { coMa, tuChoi } from '../lib/khoa.mts'
import { vangTheoKhaiNiem } from '../../src/du_lieu/danh_sach_vang.ts'
import { napKhoSangTac } from '../lib/sang_tac.mts'

const kho = () => getStore({ name: 'du_lieu', consistency: 'strong' })

export default async (req: Request) => {
  const s = kho()
  if (req.method === 'GET') {
    const { blobs } = await s.list({ prefix: 'tap/' })
    const tap = (await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' })))).filter(Boolean)
    const luat = await s.get('luat', { type: 'json' }), luat_phien = await s.get('luat_phien')
    return Response.json({ tap, luat, luat_phien }, { headers: { 'Cache-Control': 'no-store' } })
  }
  if (!coMa(req)) return tuChoi() // ghi hoặc xóa: phải có mã truy cập
  if (req.method === 'DELETE') { // xóa một tập (dọn tập thử)
    const ma = new URL(req.url).searchParams.get('ma') ?? ''
    if (!/^[A-Za-z0-9-]{1,20}$/.test(ma)) return Response.json({ loi: 'Mã tập không hợp lệ' }, { status: 400 })
    await s.delete(`tap/${ma}`)
    return Response.json({ ok: true })
  }
  if (req.method !== 'POST') return Response.json({ loi: 'GET, POST hoặc DELETE' }, { status: 405 })
  const body = await req.json().catch(() => null) as null | { tap?: { ma: string }[]; luat?: unknown[]; luat_phien?: string }
  if (!body || JSON.stringify(body).length > 1_000_000) return Response.json({ loi: 'Dữ liệu không hợp lệ' }, { status: 400 })
  // Chống ghi đè (04/12, P-007 mất phân cảnh): mỗi tập có số phiên bản "ban". Bản gửi lên phải dựa trên đúng phiên bản đang lưu;
  // trình duyệt/tab đang giữ bản cũ hơn thì bị từ chối, phải tải lại rồi làm tiếp — không xóa mất kết quả mới hơn.
  const ban: Record<string, number> = {}, xung_dot: string[] = []
  for (const t of (body.tap ?? []) as { ma: string; ban?: number }[]) {
    if (!t || !/^[A-Za-z0-9-]{1,20}$/.test(t.ma)) return Response.json({ loi: 'Mã tập không hợp lệ' }, { status: 400 })
    const hien = await s.getWithMetadata(`tap/${t.ma}`, { type: 'json' })
    if (!hien && !(t as { mau?: string }).mau) { // tập mới: phim nào dứt phim đó
      const kn = (t as { phieu?: { khai_niem?: string } }).phieu?.khai_niem
      await napKhoSangTac()
      if (!kn || !vangTheoKhaiNiem(kn).length) return Response.json({ loi: 'Khái niệm này chưa có truyện trong danh sách vàng — chọn khái niệm khác (Chuẩn 1.1).' }, { status: 409 })
      const ds = await s.list({ prefix: 'tap/' })
      const ton = (await Promise.all(ds.blobs.map((b) => s.get(b.key, { type: 'json' }) as Promise<{ ma: string; trang_thai?: string; mau?: string } | null>))).filter((x) => x && !x.mau && x.trang_thai !== 'xong')
      if (ton.length) return Response.json({ loi: `Đang có tập chưa xong (${ton.map((x) => x!.ma).join(', ')}). Làm tiếp hoặc xóa trước khi đặt phim mới.` }, { status: 409 })
    }
    const cu = hien?.data as { ban?: number } | undefined
    if (cu && (t.ban ?? 0) < (cu.ban ?? 0)) { xung_dot.push(t.ma); continue }
    const moi = { ...t, ban: (cu?.ban ?? 0) + 1 }
    // Ghi có điều kiện: chỉ ghi nếu bản trên kho chưa bị ai (máy điều phối, tab khác) đổi kể từ lúc vừa đọc
    const kq = hien?.etag ? await s.setJSON(`tap/${t.ma}`, moi, { onlyIfMatch: hien.etag }) : await s.setJSON(`tap/${t.ma}`, moi, { onlyIfNew: true })
    if (!kq.modified) { xung_dot.push(t.ma); continue }
    ban[t.ma] = moi.ban
  }
  if (Array.isArray(body.luat)) { await s.setJSON('luat', body.luat); if (typeof body.luat_phien === 'string' && body.luat_phien.length < 40) await s.set('luat_phien', body.luat_phien) }
  return Response.json({ ok: true, ban, xung_dot })
}

export const config: Config = { path: '/api/du-lieu', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
