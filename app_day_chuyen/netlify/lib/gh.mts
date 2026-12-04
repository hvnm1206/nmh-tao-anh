// Gọi GitHub (repo nmh-tao-anh) bằng khóa GITHUB_TOKEN (biến secret của site, anh Hải tự dán). Không trả khóa ra ngoài.
export const REPO = 'hvnm1206/nmh-tao-anh'
async function gh(duong: string, init: RequestInit = {}) {
  const k = Netlify.env.get('GITHUB_TOKEN')
  if (!k) throw new Error('Chưa có GITHUB_TOKEN trong Netlify (anh Hải cần dán khóa GitHub)')
  return fetch(`https://api.github.com/repos/${REPO}${duong}`, {
    ...init,
    headers: { Authorization: `Bearer ${k}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'nmh-day-chuyen-phim', ...(init.headers ?? {}) },
  })
}

export async function docTep(duong: string): Promise<string | null> {
  const r = await gh(`/contents/${duong}?ref=main`)
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`GitHub đọc ${duong}: ${r.status}`)
  const d = await r.json()
  return Buffer.from(d.content, 'base64').toString('utf8')
}

// Ghi nhiều tệp trong MỘT lần ghi (Git Data API) để workflow không thấy nửa vời.
export async function ghiTep(tep: Record<string, string>, thongDiep: string) {
  const j = async (r: Response, viec: string) => { if (!r.ok) throw new Error(`GitHub ${viec}: ${r.status} ${(await r.text()).slice(0, 200)}`); return r.json() }
  for (let thu = 0; thu < 3; thu++) {
    const ref = await j(await gh('/git/ref/heads/main'), 'đọc nhánh')
    const commit = await j(await gh(`/git/commits/${ref.object.sha}`), 'đọc commit')
    const tree = await j(await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: commit.tree.sha, tree: Object.entries(tep).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content })) }) }), 'tạo cây')
    const moi = await j(await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message: thongDiep, tree: tree.sha, parents: [ref.object.sha] }) }), 'tạo commit')
    const r = await gh('/git/refs/heads/main', { method: 'PATCH', body: JSON.stringify({ sha: moi.sha }) })
    if (r.ok) return moi.sha as string
    if (r.status !== 422) await j(r, 'đẩy nhánh') // 422 = nhánh vừa đổi (workflow vừa ghi) → thử lại
  }
  throw new Error('GitHub: không ghi được sau 3 lần (nhánh đổi liên tục)')
}

export async function chayWorkflow(thuMuc: string, buoc: 'tai_san' | 'dung') {
  const r = await gh('/actions/workflows/day_chuyen.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { thu_muc: thuMuc, buoc } }) })
  if (r.status !== 204) throw new Error(`GitHub chạy workflow: ${r.status} ${(await r.text()).slice(0, 200)}`)
}

// Danh sách thư mục trong phim/ (để biết một tập đã từng gửi vẽ hay chưa)
export async function dsThuMucPhim(): Promise<string[]> {
  const r = await gh('/contents/phim?ref=main')
  if (!r.ok) throw new Error(`GitHub đọc phim/: ${r.status}`)
  return ((await r.json()) as { name: string; type: string }[]).filter((x) => x.type === 'dir').map((x) => x.name)
}
