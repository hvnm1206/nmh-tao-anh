// Kiểm ĐỒNG BỘ LUẬT (11/12/2026, sau audit: luật một phía là gốc của lời bình trượt oan P-016, P-025).
// Không tốn tiền. Chạy: npx tsx kiem/luat.mts — trượt thì không deploy.
import { readFileSync } from 'node:fs'
;(globalThis as any).Netlify = { env: { get: () => undefined } }
const { LUAT, luatLB, luatTR } = await import('../src/du_lieu/luat.ts')
const SO = (await import('../src/du_lieu/so_lieu.json', { with: { type: 'json' } })).default
const A = await import('../netlify/lib/ai.mts')
const vb = (n: number) => Array.from({ length: n }, () => 'chữ').join(' ')
const TL = await import('../src/du_lieu/thoi_luong.ts')
let ok = 0, sai = 0; const kq = (ten: string, dat: boolean, ct = '') => { dat ? ok++ : sai++; console.log(dat ? 'ĐẠT ' : 'TRƯỢT', ten, ct) }

// 1. Luật nào giám khảo chấm thì người viết phải được dặn
const motPhia = LUAT.filter((l) => l.ap.includes('cham') && !l.ap.includes('viet'))
kq('Mọi luật giám khảo chấm đều có ở người viết', !motPhia.length, motPhia.map((l) => l.ma).join(', '))
// 2. Lệnh sinh ra từ đúng bộ luật: người viết chứa mọi luật 'viet', giám khảo chứa mọi luật 'cham', không chứa luật ngoài danh sách
const chua = (lenh: string, ds: { ma: string; noi_dung: string }[]) => ds.filter((l) => !lenh.includes(`${l.ma}: ${l.noi_dung}`)).map((l) => l.ma)
kq('Lệnh người KỂ LẠI chứa nguyên văn mọi luật TR (viet)', !chua(A.HUONG_DAN_VIET, luatTR('viet')).length, chua(A.HUONG_DAN_VIET, luatTR('viet')).join(','))
kq('Lệnh GIÁM KHẢO truyện chứa nguyên văn mọi luật TR (cham)', !chua(A.HUONG_DAN_CHAM, luatTR('cham')).length, chua(A.HUONG_DAN_CHAM, luatTR('cham')).join(','))
kq('Lệnh người viết LỜI BÌNH chứa nguyên văn mọi luật LB (viet)', !chua(A.HUONG_DAN_LOI_BINH, luatLB('viet')).length, chua(A.HUONG_DAN_LOI_BINH, luatLB('viet')).join(','))
kq('Lệnh GIÁM KHẢO lời bình chứa nguyên văn mọi luật LB (cham)', !chua(A.HUONG_DAN_CHAM_LB, luatLB('cham')).length, chua(A.HUONG_DAN_CHAM_LB, luatLB('cham')).join(','))
const maLa = (lenh: string, ds: { ma: string }[], tien: string) => [...new Set(lenh.match(new RegExp(`${tien}-\\d\\d`, 'g')) ?? [])].filter((m) => !ds.some((l) => l.ma === m))
kq('Giám khảo truyện không nhắc luật ngoài danh sách chấm', !maLa(A.HUONG_DAN_CHAM, luatTR('cham'), 'TR').length, maLa(A.HUONG_DAN_CHAM, luatTR('cham'), 'TR').join(','))
kq('Giám khảo lời bình không nhắc luật ngoài danh sách chấm', !maLa(A.HUONG_DAN_CHAM_LB, luatLB('cham'), 'LB').length, maLa(A.HUONG_DAN_CHAM_LB, luatLB('cham'), 'LB').join(','))
const pcThieu = LUAT.filter((l) => l.ma.startsWith('PC-') && l.ap.includes('viet') && ['PC-05', 'PC-06'].includes(l.ma)).filter((l) => !A.HUONG_DAN_PHAN_CANH.includes(`${l.ma}: ${l.noi_dung}`)).map((l) => l.ma)
kq('Lệnh PHÂN CẢNH chứa nguyên văn luật câu móc (PC-05) và tranh vuông (PC-06)', !pcThieu.length, pcThieu.join(','))
const pcMoc = (moc: string, ten = '') => A.kiemCauTruc({ loi: [], canh: [], nhan_vat: [], boi_canh: [], moc, the: { nhom: '', tieu_de: '', doan: '', lien_he: '', hoi: '' } } as any, ten).filter((x: string) => x.startsWith('PC-05'))
kq('Mã kiểm câu móc trùng nguyên văn tên truyện thì trượt, khác thì đạt', pcMoc('Khoai dưới đất!', 'Khoai dưới đất').length === 1 && pcMoc('Củ khoai to nhất là công của ai?', 'Khoai dưới đất').length === 0)
{ const pc = { loi: [{ ma: 'L1', ai: 'ke', chu: 'Đàn lợn đào khoai.' }], canh: [{ kieu: 'tranh', loi: ['L1'], nen: '', mo_ta_anh: 'pigs digging', nv_trong_tranh: [], nv: [], hieu_ung: [] }], nhan_vat: [], boi_canh: [], moc: 'Ai đào được củ to?', the: { nhom: '', tieu_de: '', doan: '', lien_he: '', hoi: '' } }
  const kb = A.doiSangKichBan(pc as any, 'Thử'), tranh = kb.spec.anh.filter((a: any) => kb.kich_ban.canh.some((c: any) => c.kieu === 'tranh' && c.anh === a.ten))
  kq(`PC-06 mã: phim mới DỌC GỐC — cảnh tranh trong spec đúng khổ ${SO.hinh.kho_tranh_doc}, kịch bản có kho_doc; câu móc vào kịch bản`, tranh.length === 1 && tranh.every((a: any) => a.size === SO.hinh.kho_tranh_doc) && (kb.kich_ban as any).kho_doc === true && kb.kich_ban.moc === 'Ai đào được củ to?')
  kq(`…nền cảnh nhân vật của phim mới cũng khổ dọc ${SO.hinh.kho_nen_doc}`, (() => { const k2 = A.doiSangKichBan({ ...pc, canh: [{ kieu: 'nv', loi: ['L1'], nen: 'n1', mo_ta_anh: '', nv_trong_tranh: [], nv: [], hieu_ung: [] }], boi_canh: [{ ten: 'n1', mo_ta: 'a field' }] } as any, 'Thử'); const n = k2.spec.anh.find((a: any) => a.ten === 'n1'); return !!n && n.size === SO.hinh.kho_nen_doc })()) }
{ const vo = (kieu: 'tranh' | 'nv') => A.kiemCauTruc({ loi: [{ ma: 'L1', ai: 'ke', chu: 'Lợn đào khoai.' }], canh: [{ kieu, loi: ['L1'], nen: 'b1', mo_ta_anh: 'x', nv_trong_tranh: [], nv: kieu === 'nv' ? [{ id: 'lon', bieu: 'vui', dong: [] }] : [], hieu_ung: [] }], nhan_vat: [{ id: 'lon' }], boi_canh: [{ ten: 'b1', mo_ta: 'f' }], moc: 'Ai đào được củ to?', the: { nhom: '', tieu_de: '', doan: '', lien_he: '', hoi: '' } } as any, 'Thử').filter((x: string) => x.startsWith('PC-07'))
  kq('PC-07 mã: mở phim bằng tranh thì trượt, mở bằng cảnh nhân vật thì đạt; luật có trong lệnh phân cảnh', vo('tranh').length === 1 && vo('nv').length === 0 && A.HUONG_DAN_PHAN_CANH.includes('PC-07')) }
const pcMa = (moc: string) => A.kiemCauTruc({ loi: [], canh: [], nhan_vat: [], boi_canh: [], moc, the: { nhom: '', tieu_de: '', doan: '', lien_he: '', hoi: '' } } as any).some((x: string) => x.startsWith('PC-05'))
kq(`Mã kiểm câu móc: ${SO.phim.moc_chu_toi_da} chữ đạt, ${SO.phim.moc_chu_toi_da + 1} chữ trượt, rỗng trượt`, !pcMa(vb(SO.phim.moc_chu_toi_da)) && pcMa(vb(SO.phim.moc_chu_toi_da + 1)) && pcMa(''))
// 3. Lời bình: 2 câu trong phim (17/12; câu việc thật ở bài đăng) có đủ luật; không còn nghĩa vụ "đông người / lớn lên" trong phần đọc
kq('TR-09 (nhịp kể) chỉ là hướng dẫn viết — không vào giám khảo, không thêm vòng chấm tốn tiền', luatTR('viet').some((l) => l.ma === 'TR-09') && !luatTR('cham').some((l) => l.ma === 'TR-09'))
kq('Lời bình có đủ luật 2 câu + việc thật ở bài đăng (LB-03, LB-04, LB-05)', ['LB-03', 'LB-04', 'LB-05'].every((m) => luatLB('viet').some((l) => l.ma === m) && luatLB('cham').some((l) => l.ma === m)))
kq('Phần đọc lời bình không còn bắt buộc nói "kinh nghiệm/lớn lên/đông người"', !/đông người, biến động|vỡ trận khi|kinh nghiệm được việc lúc nhỏ/.test(A.HUONG_DAN_LOI_BINH))
// 4. Không còn luật cũ mâu thuẫn Chuẩn 1.1: đổi người thành vật
kq('Không còn lệnh "chuyển người sang loài vật"', !/chuyển sang loài vật|chuyển người thành loài vật|ghi "phỏng theo"/.test(A.HUONG_DAN_VIET + LUAT.map((l) => l.noi_dung).join(' ')))
// 5. Con số chỉ nằm ở so_lieu.json: các tệp mã không còn ngưỡng viết cứng cũ
const TEP = ['netlify/lib/ai.mts', 'netlify/functions/may.mts', 'netlify/lib/sang_tac.mts', 'netlify/lib/chuyen.mts', 'netlify/lib/dieu_phoi.mts', 'src/du_lieu/gia.ts', 'src/du_lieu/luat.ts', '../may_2d/dung_2d.py', '../may_2d/doc_916.py']
const CU = [/25[–-]60 chữ/, /60[–-]130/, /20[–-]70/, /20[–-]75/, /n < 20 \|\| n > 7/, /h > 25/, /CHU_TOI_DA = 1\d\d/, /< 80\)/, /vao: 2, ra: 10/, /= 1\.0 \/\/ USD/, /t \+= d \+ 0\.35/, /'-crf', '22'/, /scale=1080:1300/, /sin\(2\*PI\*55/]
const sot = TEP.flatMap((f) => { const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); return CU.filter((r) => r.test(s)).map((r) => `${f} ${r}`) })
kq('Không còn ngưỡng/giá/khoảng nghỉ viết cứng ngoài so_lieu.json (và không còn nhạc tổng hợp)', !sot.length, sot.join(' | '))
{ // 15/12 (giám sát G-20261215-02): số của nhạc nền (DU-03) chỉ ở so_lieu.json mục nhac; danh_sach.json chỉ là danh mục bản nhạc
  const DS = JSON.parse(readFileSync(new URL('../../may_2d/nhac/danh_sach.json', import.meta.url), 'utf8')), PY = readFileSync(new URL('../../may_2d/dung_2d.py', import.meta.url), 'utf8')
  const KHOA_GOC = ['_ghi_chu', 'ban'], KHOA_BAN = ['ma', 'ten', 'nguon', 'giay', 'lufs', 'lra_60s']
  const laKhoa = [...Object.keys(DS).filter((k) => !KHOA_GOC.includes(k)), ...DS.ban.flatMap((b: any) => Object.keys(b).filter((k) => !KHOA_BAN.includes(k)).map((k) => `${b.ma}.${k}`))]
  kq('Nhạc nền: danh_sach.json chỉ là danh mục (chỉ các khóa được phép, không giữ số chỉnh nhạc)', !laKhoa.length, laKhoa.join(', '))
  const KIEU: Record<string, string> = { muc_nen_lufs: 'number', san_bang: 'string', vao_giay: 'number', ra_giay: 'number' }
  const saiKieu = Object.entries(KIEU).filter(([k, ki]) => typeof SO.nhac?.[k] !== ki || (ki === 'string' && !SO.nhac[k]) || (ki === 'number' && !Number.isFinite(SO.nhac[k])))
  kq('Nhạc nền: so_lieu.nhac có đủ 4 khóa đúng kiểu (máy dựng không thể chết vì thiếu khóa)', !saiKieu.length, saiKieu.map(([k]) => k).join(', '))
  const DONG = PY.split('\n').find((d) => d.includes('[nh]')) ?? ''
  const thieu = ['muc_nen_lufs', 'san_bang', 'vao_giay', 'ra_giay'].filter((k) => !DONG.includes(`NH['${k}']`))
  const cung = [/dynaudnorm=/.test(PY) && 'dynaudnorm viết cứng trong dung_2d.py', /volume=\{?\s*-?\d/.test(DONG) && 'volume số cứng', /afade=t=(in|out)[^,\[]*d=\d/.test(DONG) && 'afade số cứng', /tong\s*-\s*\d/.test(DONG) && 'tong − số cứng'].filter(Boolean)
  kq('Nhạc nền: mức nền, san bằng, vào/ra chỉ ở so_lieu.nhac; danh_sach.json không giữ số mức; dòng lọc nhạc của máy dựng lấy đủ 4 số từ SO[\'nhac\'], không số cứng', typeof SO.nhac?.muc_nen_lufs === 'number' && !!SO.nhac?.san_bang && !('muc_nen_lufs' in DS) && !('san_bang' in DS) && /NH = SO\['nhac'\]/.test(PY) && !!DONG && !thieu.length && !cung.length && !/NS\['(muc_nen_lufs|san_bang)'\]/.test(PY), [...thieu.map((k) => `thiếu NH['${k}']`), ...cung].join(' | '))
}
// 6. Mã kiểm lời bình dùng đúng ngưỡng so_lieu
const lb = (n: number) => ({ van_ban: `Muda ${vb(n - 1)}`, hoi: '', khai_niem: 'Muda', ung_dung: '', lien_he: '' })
const doDai = (n: number) => A.kiemLoiBinh(lb(n)).some((x: string) => x.startsWith('LB-07'))
kq(`Mã kiểm lời bình: ${SO.loi_binh.chu_toi_da} chữ đạt, ${SO.loi_binh.chu_toi_da + 1} chữ trượt, ${SO.loi_binh.chu_toi_thieu - 1} chữ trượt`, !doDai(SO.loi_binh.chu_toi_da) && doDai(SO.loi_binh.chu_toi_da + 1) && doDai(SO.loi_binh.chu_toi_thieu - 1))
// 7. Dây chuyền sáng tác: mỗi tiêu chí giám khảo mù có câu tương ứng trong lệnh người viết
const ST = readFileSync(new URL('../netlify/lib/sang_tac.mts', import.meta.url), 'utf8')
const viet = ST.slice(ST.indexOf('const VIET = `'), ST.indexOf('const NEO = `'))
const BAN_DO: Record<string, RegExp> = { hieu_ngay: /HIỂU NGAY/, bai_giang: /KHÔNG giảng đạo lý/, thuat_ngu: /Không thuật ngữ/, lac_boi_canh: /KHÔNG mặc quần áo/, sao_chep: /Không chép truyện/, phi_logic: /kết cục rõ ràng/, ep_buoc: /Một tình huống, một lựa chọn/, moc_mac: /mộc mạc/, ket_ro: /kết cục rõ ràng/, hinh_anh: /việc đời thường/, suy_ngam: /suy ngẫm/ }
const thieuST = Object.entries(BAN_DO).filter(([, r]) => !r.test(viet)).map(([k]) => k)
kq('Sáng tác: mọi tiêu chí giám khảo mù có ở lệnh người viết', !thieuST.length, thieuST.join(','))
kq('Sáng tác: số chữ lấy từ so_lieu.json', /\$\{SO\.sang_tac\.chu_viet\[0\]\}/.test(viet) && /CHU_TOI_DA = SO\.sang_tac\.chu_toi_da_ma/.test(ST))


// 13/12 (P-029 lần 2): truyện là phần chính, lời bình co theo ngân sách thời lượng
{
  const gon = 'Xưa có con sáo mỏ vàng hót hay mà ít hót. Cò nghe tiếng, hỏi cưới về làm vợ. Mới về, sáo thẹn, chỉ kêu «chiu chiu». Cò tưởng sáo xưng tên, bảo:\n\n— Sao không nói «sáo sáo» mà cứ «chiu chiu»?\n\nSáo vẫn kêu. Cò ngỡ vợ ngọng, đâm ghét. Bạn đến mừng, cò thẹn, bảo vợ im. Sáo càng kêu, bạn bật cười. Bạn về, cò mắng:\n\n— Chiu cho cha mày, mẹ mày, cả nhà cả họ mày!\n\nSáo vẫn kêu. Cò kéo sáo về trả cha mẹ, bảo vợ ngọng khiến bạn cười. Thấy cha mẹ đang tắm, sáo mừng rỡ hót như rót vào tai. Cò biết lầm, nằn nì xin đón về. Sáo chẳng chịu, cha mẹ cũng giữ lại. Cò mất người vợ hót hay.'
  const u = TL.uocTuTruyen(gon)
  kq(`Truyện kể gọn đủ tình tiết (133 chữ) qua cổng thời lượng, lời bình còn ${u.ngan_sach_lb} chữ`, u.giay <= SO.phim.giay_uoc_toi_da && u.ngan_sach_lb >= SO.loi_binh.chu_toi_thieu, `${u.giay}`)
  const dai = vb(215) // 17/12: lời bình tối thiểu 25 → 16 chữ nên trần truyện lên ~205 chữ; 215 chữ phải trượt
  kq('Truyện 215 chữ một đoạn: trượt cổng thời lượng', TL.uocTuTruyen(dai).giay > SO.phim.giay_uoc_toi_da)
  // quét dày: tổng chữ × số câu × số đoạn, gồm cả các ca nằm ĐÚNG tại trần (ngân sách thô = đúng số chữ tối thiểu) — chỗ dễ lệch do sai số số thực
  const mau = (w: number[], soDoan: number) => { const c = w.map((n) => vb(n) + '.'); const per = Math.ceil(c.length / soDoan); return Array.from({ length: soDoan }, (_, i) => c.slice(i * per, i * per + per).join(' ')).filter(Boolean).join('\n\n') }
  let lech = '', tranDung = 0
  for (let tong = 40; tong <= 260; tong++) for (let soCau = 1; soCau <= 30; soCau++) for (let soDoan = 1; soDoan <= Math.min(6, soCau); soDoan++) {
    const base = Math.floor(tong / soCau); if (base < 1) continue
    const x = mau(Array.from({ length: soCau }, (_, i) => base + (i < tong - base * soCau ? 1 : 0)), soDoan), g = TL.uocChiTruyen(x).giay
    // 14/12 (P-031): cổng chặn theo ước KHÔNG dự phòng → qua cổng ⇔ ngân sách thô (không dự phòng) ≥ lời bình ngắn nhất;
    // ngân sách giao người viết = đúng chỗ còn lại (không trừ dự phòng lần hai — P-031 lần 2 bị ép 25 chữ, trượt 3 lần); ≥ tối thiểu vì đã qua cổng
    const tho = (SO.phim.giay_uoc_toi_da - g - SO.doc.nghi.truoc_binh - 2 * SO.doc.nghi.giua_binh) / SO.doc.giay_moi_chu
    if (Math.abs(tho - SO.loi_binh.chu_toi_thieu) < 1e-6) tranDung++
    const qua = TL.uocTuTruyen(x).giay <= SO.phim.giay_uoc_toi_da, ns = TL.nganSachLoiBinh(x)
    if (!lech && qua !== (Math.floor(tho + 1e-9) >= SO.loi_binh.chu_toi_thieu)) lech = `${tong} chữ, ${soCau} câu, ${soDoan} đoạn (cổng)`
    if (!lech && qua && ns !== Math.min(SO.loi_binh.chu_toi_da + SO.loi_binh.hoi_chu_toi_da, Math.floor(tho + 1e-9))) lech = `${tong} chữ, ${soCau} câu, ${soDoan} đoạn (ngân sách ${ns}, thô ${tho.toFixed(2)})`
  }
  // mẫu cố định giám sát bắt được 13/12: 175 chữ, 4 câu (44-44-44-43), đoạn 2-1-1 — ước đúng 60 giây
  const caTran = [vb(44) + '. ' + vb(44) + '.', vb(44) + '.', vb(43) + '.'].join('\n\n')
  if (!lech && (TL.uocTuTruyen(caTran).giay <= SO.phim.giay_uoc_toi_da) !== (TL.nganSachLoiBinh(caTran) >= SO.loi_binh.chu_toi_thieu)) lech = 'mẫu cố định 175 chữ/4 câu/đoạn 2-1-1'
  // sát trần = qua cổng nhưng cộng dự phòng thì vượt; ngoài vùng đó không gắn
  if (!lech) for (let n = 40; n <= 260 && !lech; n++) { const u = TL.uocTuTruyen(vb(n)); if (u.sat_tran !== (u.giay <= SO.phim.giay_uoc_toi_da && u.giay + SO.phim.du_phong_giay > SO.phim.giay_uoc_toi_da) || u.giay_du_phong !== u.giay + SO.phim.du_phong_giay) lech = `sát trần sai ở ${n} chữ` }
  const nhat = !lech && tranDung > 0
  kq('Cổng trạm 2 nhất quán với ngân sách lời bình trạm 3 (qua cổng ⇔ còn đủ chỗ cho lời bình ngắn nhất khi chưa cộng dự phòng; ngân sách giao người viết = đúng chỗ thật còn lại (không trừ dự phòng lần hai); nhãn sát trần đúng), quét ~19.000 cấu hình, có ca đúng tại trần', nhat, `${lech} (ca tại trần: ${tranDung})`)
  const lbN = (n: number, h: number) => ({ van_ban: vb(n), hoi: vb(h), khai_niem: '', ung_dung: '', lien_he: '' })
  kq('LB-07 mã: vượt ngân sách chữ của phim thì trượt, trong ngân sách thì không báo ngân sách', A.kiemLoiBinh(lbN(40, 10) as any, 45).some((x: string) => x.includes('ngân sách')) && !A.kiemLoiBinh(lbN(30, 10) as any, 45).some((x: string) => x.includes('ngân sách')))
}
// 14/12 (P-031 trên Facebook: nhân vật bị cắt mép): bản dọc dùng CHUNG lề an toàn với chữ cho nhân vật; tranh vẽ giữ chủ thể trong vùng giữa (một nguồn số)
{
  const fs = await import('node:fs')
  const tr = fs.readFileSync(new URL('../../may_2d/trang.html', import.meta.url), 'utf8'), ai = fs.readFileSync(new URL('../netlify/lib/ai.mts', import.meta.url), 'utf8')
  kq('Bản dọc: dải nhân vật lấy lề từ so_lieu.ban_doc.an_toan.le (không số cứng), kiểm mép đo theo dải an toàn tính độc lập (tính cả góc xoay, rung), máy quay theo độ phóng', /KD_LE = D\.at_doc \? D\.at_doc\.le \* 896 \/ 1080/.test(tr) && /const x0 = dd \? AT_L : 0, x1 = dd \? AT_R : 1920/.test(tr) && /AT_L = D\.at_doc \? 512 \+ D\.at_doc\.le \* 896 \/ 1080/.test(tr) && /Math\.sin\(rr\)/.test(tr) && /L0 = dd \? M\.cx \+ \(KD\.l - 960\) \/ M\.z/.test(tr))
  const KDc = await import('../src/du_lieu/khung_doc.ts'), v = KDc.vungTranhDoc(), py = fs.readFileSync(new URL('../../may_2d/dung_2d.py', import.meta.url), 'utf8')
  kq('Tranh dọc gốc: lệnh vẽ + lệnh phân cảnh lấy vùng thấy được TÍNH từ khung phim (khung_doc.ts), không số ước chừng', /\$\{cauVungTranhGoc\(\)\}/.test(ai) && /vungTranhDocGoc\(\)\.le/.test(ai) && /vungTranhDocGoc\(\)\.dat/.test(ai) && !/tranh_giua_phan_tram|fill most of the frame/.test(ai), JSON.stringify(v))
  kq('…trang.html và dung_2d.py dùng ĐÚNG các số mà phép tính giả định (không lia, phóng = tranh_phong, khung cắt cat_rong)', /zd = \(1 \+ \(D\.at_doc\.tranh_phong - 1\) \* e\) \* \(1 \+ \.012 \* reo\)/.test(tr) && /ctx\.drawImage\(img, cx - S \/ 2, cy - S \/ 2 - 6 \* reo, S, S\)/.test(tr) && /CW = 896/.test(py) && SO.ban_doc.cat_rong === 896 && /tranh_phong=BD\['tranh_phong'\]/.test(py) && KDc.RUNG_PHONG === 1.012 && KDc.RUNG_DAY === 6)
  { // tự tính lại độc lập bằng mô phỏng điểm ảnh: mọi điểm tranh trong vùng cho phép, ở mọi độ phóng/rung, đều rơi vào phần Facebook giữ lại
    let sai = ''
    for (let zi = 0; zi <= 20 && !sai; zi++) for (const reo of [0, 1]) {
      const zd = (1 + (SO.ban_doc.tranh_phong - 1) * zi / 20) * (1 + .012 * reo), S = 900 * zd, k = SO.ban_doc.rong / SO.ban_doc.cat_rong
      for (const [u, w] of [[v.le / 100, .5], [1 - v.le / 100, .5], [.5, v.tren / 100], [.5, 1 - v.duoi / 100]]) {
        const xs = 960 - S / 2 + u * S, ys = SO.ban_doc.cat_y + 450 - S / 2 - 6 * reo + w * S
        const xf = (xs - 512) * k, yf = SO.ban_doc.hinh_y + (ys - SO.ban_doc.cat_y) * k
        if (xf < SO.ban_doc.an_toan.le - 1e-6 || xf > SO.ban_doc.rong - SO.ban_doc.an_toan.le + 1e-6 || yf < -1e-6 || ys > SO.ban_doc.cat_y + SO.ban_doc.cat_cao + 1e-6) sai = `z=${zd.toFixed(3)} reo=${reo} u=${u} w=${w} → phim (${xf.toFixed(1)}, ${yf.toFixed(1)})`
      }
    }
    kq('…mô phỏng: mép vùng cho phép của tranh luôn nằm trong phần Facebook giữ lại, ở mọi độ phóng và rung', !sai, sai)
  }
  { // 16/12 DỌC GỐC: mô phỏng độc lập — (1) tranh và nền khổ dọc phủ KÍN khung cắt ở mọi độ phóng/rung (không viền), (2) mép vùng cho phép của tranh rơi vào phần Facebook giữ lại,
    //   (3) trang dọc cao chẵn, khung cắt phóng đúng 1080×1920, (4) nhân vật đứng đúng chỗ như bản cũ trên màn (lệch < 1 điểm)
    const G = SO.ban_doc.goc, BDd = SO.ban_doc, kG = BDd.rong / BDd.cat_rong, vg = KDc.vungTranhDocGoc(), [tw, th] = SO.hinh.kho_tranh_doc.split('x').map(Number)
    let sai = ''
    const RH = G.cat_y + G.cat_cao - G.cat_y, k0 = Math.max(896 / tw, RH / th)
    for (let zi = 0; zi <= 20 && !sai; zi++) for (const reo of [0, 1]) {
      const zd = (1 + (BDd.tranh_phong - 1) * zi / 20) * (1 + .012 * reo), w = tw * k0 * zd, h = th * k0 * zd, x0 = 960 - w / 2, y0 = G.cat_y + RH / 2 - h / 2 - 6 * reo
      if (x0 > 512 + 1e-6 || x0 + w < 1408 - 1e-6 || y0 > G.cat_y + 1e-6 || y0 + h < G.cat_y + G.cat_cao - 1e-6) sai = `tranh không phủ kín ở z=${zd.toFixed(3)} reo=${reo}`
      for (const [u, v] of [[vg.le / 100, .3], [1 - vg.le / 100, .3], [.5, vg.tren / 100], [.5, vg.dat / 100]]) {
        const xf = (x0 + u * w - 512) * kG, yf = (y0 + v * h - G.cat_y) * kG
        if (xf < BDd.an_toan.le - 1e-6 || xf > BDd.rong - BDd.an_toan.le + 1e-6 || yf < -1e-6 || yf > 1920 / 2 + 60) sai = `mép vùng tranh u=${u} v=${v} z=${zd.toFixed(3)} → phim (${xf.toFixed(1)}, ${yf.toFixed(1)})`
      }
    }
    const rg = KDc.nenDocGoc(), [nw, nh] = SO.hinh.kho_nen_doc.split('x').map(Number), kn = Math.max(rg.w / nw, rg.h / nh)
    for (const z of [1, KDc.Z_DOC]) for (const dx of [-8, 8]) for (const dy of [-8, 8]) { // máy quay bản dọc: tâm (960, 560) → (960, 540), phóng z, rung ±8
      const wx0 = 960 + (512 - 960) / z + dx, wx1 = 960 + (1408 - 960) / z + dx, wy0 = 560 + (G.cat_y - 540) / z + dy, wy1 = 560 + (G.cat_y + G.cat_cao - 540) / z + dy
      const nx0 = rg.x + (rg.w - nw * kn) / 2, ny0 = rg.y + (rg.h - nh * kn) / 2
      if (wx0 < nx0 || wx1 > nx0 + nw * kn || wy0 < ny0 || wy1 > ny0 + nh * kn) sai = `nền lộ mép ở z=${z} dx=${dx} dy=${dy}`
    }
    const cao = G.cat_y + G.cat_cao, lech = Math.abs((BDd.hinh_y + (1035 - BDd.cat_y) * kG) - (1035 - G.cat_y) * kG)
    if (cao % 2 || Math.abs(G.cat_cao * kG - 1920) > 2 || lech >= 1) sai = `trang cao ${cao}, phóng ra ${G.cat_cao * kG}, nhân vật lệch ${lech.toFixed(2)} điểm`
    kq('Dọc gốc: tranh/nền khổ dọc phủ kín khung 9:16 ở mọi độ phóng/rung (không viền); mép vùng cho phép nằm trong phần Facebook giữ lại; nhân vật đứng đúng chỗ như cũ', !sai, sai || JSON.stringify(vg))
    const d916 = fs.readFileSync(new URL('../../may_2d/doc_916.py', import.meta.url), 'utf8')
    kq('…máy dựng: dung_2d theo kich_ban.kho_doc dùng ban_doc.goc (trang dọc cao, khung cắt phóng thẳng 1080×1920), trang vẽ tranh phủ kín HC, doc_916 không lót nền cho phim dọc gốc; phim cũ giữ số cũ',
      /DG = bool\(K\.get\('kho_doc'\)\)/.test(py) && /cat_y=BD\['goc'\]\['cat_y'\], cat_cao=BD\['goc'\]\['cat_cao'\], hinh_y=0/.test(py) && /data-height="\{CAO_DOC\}"/.test(py) && /scale=1080:\{BD\['cao'\] if DG else/.test(py)
      && /const HC = cv\.height/.test(tr) && /if \(D\.doc_goc\)/.test(tr) && /ctx\.rect\(512, CAT_Y, RW, RH\)/.test(tr) && /\(W, H, 0\) if CANH and L\.get\('doc_goc'\)/.test(d916)) }
  { // 16/12 (anh Hải: không phải cảnh nào cũng có đất; P-034 nửa dưới là mảng màu phẳng trông như viền): lệnh vẽ dọc gốc không được đòi đất trơn/ít chi tiết
    const lenh = KDc.cauVungTranhGoc() + ' ' + KDc.cauVungNenGoc(), aiTxt = fs.readFileSync(new URL('../netlify/lib/ai.mts', import.meta.url), 'utf8')
    kq('Dọc gốc: phần dưới khung là cảnh kéo dài tự nhiên có vân — lệnh vẽ không đòi "plain/low detail/flat ground", có câu cấm mảng màu phẳng; lệnh nền không còn "flat ground plane"',
      !/plain foreground|low detail|plain and low|flat ground/i.test(lenh) && (lenh.match(/never an empty flat band/g) ?? []).length === 2 && !/flat ground plane/.test(aiTxt) && !/mặt đất (trơn|đơn giản)/.test(aiTxt) && !/plain scenery/.test(lenh)) }
  { // 14/12 (anh Hải: bản dọc cắt hết cảnh quan): nền cảnh nv ở bản dọc phủ theo khung cắt, lệnh vẽ nền giữ đồ vật trong dải giữa TÍNH được
    const r = KDc.nenDoc(), nd = KDc.vungNenDoc()
    // mô phỏng: máy quay bản dọc (tâm 960, cy 560, phóng 1 → Z_DOC, rung ±8) không bao giờ để lộ mép nền trong khung cắt 512–1408 × cat_y–1080
    let ho = ''
    for (const z of [1, KDc.Z_DOC]) for (const dx of [-8, 8]) for (const dy of [-8, 8]) {
      const wx0 = 960 + (512 - 960) / z + dx, wx1 = 960 + (1408 - 960) / z + dx, wy0 = 560 + (SO.ban_doc.cat_y - 540) / z + dy, wy1 = 560 + (1080 - 540) / z + dy
      if (wx0 < r.x || wx1 > r.x + r.w || wy0 < r.y || wy1 > r.y + r.h) ho = JSON.stringify({ z, dx, dy })
    }
    kq('Bản dọc: nền cảnh nv phủ khung cắt nới nen_le (trang.html + dung_2d.py một nguồn so_lieu), máy đẩy/rung không lộ mép nền', /D\.doc && D\.nen_doc/.test(tr) && /'nen_doc':.*BD\['nen_le'\]/.test(py) && tr.includes(`const Z_DOC = ${KDc.Z_DOC};`) && tr.includes(': 560, 540 - H + 540 / z') && !ho, ho) // Z_DOC và cy=560 của mô phỏng phải khớp trang.html
    kq(`…lệnh vẽ nền + luật phân cảnh mục 5 giữ đồ vật truyện cần trong ${nd.ngang}% giữa (tính từ khung, không áng chừng)`, /\$\{cauVungNenGoc\(\)\}/.test(ai) && /\$\{vungNenDocGoc\(\)\.ngang\}% bề ngang ở giữa/.test(ai) && nd.ngang > 40 && nd.ngang < 60)
  }
}

{ // 14/12: lịch đăng (cách ≥ 24 giờ) và đọc giữ chân theo % phim — số thật P-029/P-030
  const LD = await import('../src/du_lieu/lich_dang.ts')
  const ds = [{ luc: '2026-12-13T14:35:38+0000' }, { luc: '2026-12-13T15:25:00+0000' }]
  const g1 = LD.goiYDang(ds, Date.parse('2026-12-14T10:00:00Z'), 24), g2 = LD.goiYDang(ds, Date.parse('2026-12-14T16:00:00Z'), 24)
  kq('Lịch đăng: tính từ bài GẦN NHẤT (P-030 22:25), chưa đủ 24 giờ thì báo giờ nên đăng; đủ thì báo đã cách đủ; không có bài thì không báo', g1?.du === false && g1.nenSau === Date.parse('2026-12-14T15:25:00Z') && Math.ceil(g1.conGio) === 6 && g2?.du === true && LD.goiYDang([], 0) === null)
  const rg29: Record<string, number> = { '20': 0.3817, '36': 0.3105, '37': 0.2737 }
  kq('Giữ chân theo % phim: 50% = điểm 20, 90% = điểm 36, nội suy giữa hai điểm, thiếu đường → không có số', Math.round(LD.giuPhan(rg29, 50)!) === 38 && Math.round(LD.giuPhan(rg29, 90)!) === 31 && Math.abs(LD.giuPhan(rg29, 91.25)! - 29.21) < 0.01 && LD.giuPhan(null, 50) === null)
}
{ // 14/12 TR-08 + PC-08 (thiết kế claude/THIET_KE_3_giay_dau.md): luật có đủ hai phía; cổng cấu trúc chặn đúng
  const L = (await import('../src/du_lieu/luat.ts')).LUAT, tr8 = L.find((l) => l.ma === 'TR-08'), pc8 = L.find((l) => l.ma === 'PC-08'), pc5 = L.find((l) => l.ma === 'PC-05')
  const AI = await import('../netlify/lib/ai.mts')
  kq('TR-08 áp cho cả người viết lẫn giám khảo; PC-08 cho người phân cảnh + mã; câu móc (PC-05) hỏi đúng xung đột của lời đầu', !!tr8 && tr8.ap.includes('viet') && tr8.ap.includes('cham') && !!pc8 && pc8.ap.includes('viet') && pc8.ap.includes('ma') && /ĐÚNG xung đột/.test(pc5!.noi_dung) && AI.HUONG_DAN_PHAN_CANH.includes('PC-08'))
  const loi = [{ ma: 'l1', ai: 'ke', chu: 'a' }, { ma: 'l2', ai: 'soi', chu: 'b' }]
  const pc = (dong: any[]) => ({ moc: 'Sói đói sao chưa vồ?', loi, canh: [{ kieu: 'nv', loi: ['l1', 'l2'], nen: 'b', mo_ta_anh: '', nv_trong_tranh: [], nv: [{ id: 'soi', bieu: 'thuong', dong }, { id: 'cho', bieu: 'thuong', dong: [] }], hieu_ung: [] }], nhan_vat: [{ id: 'soi' }, { id: 'cho' }], boi_canh: [], the: {} } as any)
  const co = (dong: any[]) => AI.kiemCauTruc(pc(dong), 'Sói và chó').some((x: string) => x.startsWith('PC-08'))
  kq('PC-08 chặn: không động tác / ở lời sau / trễ quá ngưỡng / động tác DỜI CHỖ (bước, vào, ra — có thể chạm mép sau khi đã vẽ ảnh); cho qua: động tác tại chỗ ở lời đầu', co([]) && co([{ luc: 'l2', kieu: 'gat_dau', tre: 0 }]) && co([{ luc: 'l1', kieu: 'gat_dau', tre: SO.phim.dong_dau_tre_toi_da + 0.1 }]) && co([{ luc: 'l1', kieu: 'buoc_toi', tre: 0.2 }]) && !co([{ luc: 'l1', kieu: 'gat_dau', tre: 0.2 }]))
}
{ // 14/12 rà soát toàn bộ (claude/RA_SOAT_TOAN_BO_14-12.md): luật không chặn nhau; dữ liệu vàng đủ nguyên văn
  const L = (await import('../src/du_lieu/luat.ts')).LUAT, g = (m: string) => L.find((l) => l.ma === m)!.noi_dung
  kq('TR-01 × TR-08 (rà soát 1.1): TR-01 không còn bắt "giữ cách mở truyện như bản gốc" trái TR-08; nói rõ gộp phần mở vào câu nêu sức căng không phạm TR-01; TR-08 cho ĐẠT khi bản gốc mở đầu không có sức căng (không bịa)',
    !/\(cách mở truyện/.test(g('TR-01')) && /TR-08/.test(g('TR-01')) && /KHÔNG phạm TR-01/.test(g('TR-01')) && /vẫn ĐẠT/.test(g('TR-08')) && /không được bịa/.test(g('TR-08')))
  const fs = await import('node:fs'), NV = JSON.parse(fs.readFileSync(new URL('../netlify/lib/nguyen_van.json', import.meta.url), 'utf8'))
  const { DANH_SACH_VANG } = await import('../src/du_lieu/danh_sach_vang.ts')
  const thieu = DANH_SACH_VANG.filter((v: any) => v.loai !== 'sang_tac' && !v.an).filter((v: any) => { const n = NV[v.id]; const t = n == null ? '' : typeof n === 'string' ? n : JSON.stringify(n); return !t.trim() || /\[…\]|\[Tóm tắt|…\s*\[[^\]]*\]|\[(?:story|truyện)[^\]]*\]|không đọc được|bị mờ/i.test(t) }).map((v: any) => v.id)
  kq('Danh sách vàng (rà soát 3): mọi truyện sưu tầm còn hiện ở C0 đều có nguyên văn đầy đủ (không rỗng, không bị cắt "[…]", không phải tóm tắt) — giám khảo TR-01/TR-02 có bản gốc thật để chấm', thieu.length === 0, thieu.join(','))
  const vb = await import('../src/du_lieu/danh_sach_vang.ts')
  kq('…không truyện nào bị ẩn (anh Hải 14/12: không bỏ — sửa cho chạy được); truyện ẩn (nếu có) không hiện ở C0', DANH_SACH_VANG.every((v: any) => !v.an || !vb.vangTheoKhaiNiem(v.kn).some((x: any) => x.id === v.id)) && DANH_SACH_VANG.filter((v: any) => v.an).length === 0)
  kq('Nút tốn tiền (rà soát 2.1–2.2): mức tối đa trạm 2/trạm 3 lấy từ số đo thật trong so_lieu, hiện trên nút C0/C1', SO.tien.luot_tram2_toi_da > 0 && SO.tien.tram3_toi_da > 0 && /TOI_DA_TRAM2/.test(fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')) && /TOI_DA_TRAM3/.test(fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')))
}
{ // 14/12 giám sát lần 2: các cặp luật còn chặn nhau đã có lối ra ghi trong chính luật (một nguồn, hai phía)
  const L = (await import('../src/du_lieu/luat.ts')).LUAT, g = (m: string) => L.find((l) => l.ma === m)!.noi_dung
  kq('TR-01 × TR-06: TR-01 định nghĩa "tình tiết chính" chung (bỏ đi thì nhân quả/kết đổi) và cho lược lời dẫn, liệt kê, thơ xen, bàn tán khi kể gọn', /TÌNH TIẾT CHÍNH = /.test(g('TR-01')) && /KHÔNG phạm TR-01/.test(g('TR-01')) && /kể gọn cho vừa thời lượng/.test(g('TR-01')))
  kq('TR-05 × TR-01: kết mỉa/kết mở của bản gốc giữ nguyên là đạt; PC-05 × TR-08: lời đầu chưa có xung đột thì câu móc hỏi sức căng đầu tiên, không bịa; PC-07: nhân vật của lời đầu, không đưa nhân vật chưa nhắc tới',
    /kết mỉa/.test(g('TR-05')) && /lời đầu chưa có xung đột/.test(g('PC-05')) && /LỜI ĐẦU TIÊN nói đến/.test(g('PC-07')) && /lời đầu tiên nói đến ghi ĐẦU TIÊN/.test(g('PC-08')))
}
{ // 14/12 giám sát lần 3
  const L = (await import('../src/du_lieu/luat.ts')).LUAT, g = (m: string) => L.find((l) => l.ma === m)!.noi_dung
  const AI = await import('../netlify/lib/ai.mts')
  kq('TR-01 × TR-02: lược được lời dẫn/liệt kê… TRỪ chi tiết trọng tâm dựa vào; TR-07 không trừ điểm phần lược hợp lệ', /TRỪ chi tiết mà trọng tâm/.test(g('TR-01')) && /không bị trừ điểm/.test(g('TR-07')))
  kq('PC-07: lệnh phân cảnh và lời báo lỗi cùng nói "nhân vật mà lời đầu tiên nói đến" (không còn "nhân vật chính")', !/có nhân vật chính/.test(AI.HUONG_DAN_PHAN_CANH) && /nhân vật mà lời đầu tiên nói đến/.test(AI.HUONG_DAN_PHAN_CANH))
  const loi = [{ ma: 'l1', ai: 'soi', chu: 'a' }, { ma: 'l2', ai: 'cho', chu: 'b' }]
  const pc = (dau: string) => ({ moc: 'Sói đói sao chưa vồ?', loi, canh: [{ kieu: 'nv', loi: ['l1', 'l2'], nen: 'b', mo_ta_anh: '', nv_trong_tranh: [], nv: [{ id: dau, bieu: 'thuong', dong: [{ luc: 'l1', kieu: 'gat_dau', tre: 0 }] }, { id: dau === 'soi' ? 'cho' : 'soi', bieu: 'thuong', dong: [] }], hieu_ung: [] }], nhan_vat: [{ id: 'soi' }, { id: 'cho' }], boi_canh: [], the: {} } as any)
  const sai = (dau: string) => AI.kiemCauTruc(pc(dau), 'Sói và chó').some((x: string) => x.startsWith('PC-07/PC-08'))
  kq('…mã: lời đầu là lời thoại của "soi" thì "soi" phải ghi đầu cảnh đầu (đặt "cho" lên đầu → chặn)', sai('cho') && !sai('soi'))
}
kq('C0: truyện tạm ẩn trong danh sách lập trước đó bị làm mờ, ghi "Tạm ẩn", không bấm chọn được', /disabled=\{!datChon \|\| daBo \|\| !!an\}/.test((await import('node:fs')).readFileSync(new URL('../src/ManTap.tsx', import.meta.url), 'utf8')))
{ const AI = await import('../netlify/lib/ai.mts'); const fs = await import('node:fs'), NV = JSON.parse(fs.readFileSync(new URL('../netlify/lib/nguyen_van.json', import.meta.url), 'utf8'))
  kq('Bản gốc dạng TÓM THUẬT (giai thoại không có văn bản cố định / truyện khung cả quyển) được báo rõ cho người viết và giám khảo', NV['vn-can-voi']?.tom_thuat && NV['pan-su-tu-bo']?.tom_thuat && /TÓM THUẬT/.test(fs.readFileSync(new URL('../netlify/lib/ai.mts', import.meta.url), 'utf8')) && !!AI) }
{ // 14/12 trang Kho truyện: đánh dấu đã làm / đang làm theo đúng truyện của từng tập
  const { trangThaiTruyen } = await import('../src/du_lieu/trang_thai_truyen.ts')
  const T = (ma: string, tt: string, kho?: string, chon?: string) => ({ ma, trang_thai: tt, truyen: kho ? { kho_id: kho } : undefined, y_truyen: chon ? { chon: 0, ds: [{ kho_id: chon }] } : undefined } as any)
  const r = trangThaiTruyen([T('P-029', 'xong', 'tcnn-46'), T('P-032', 'dang_lam', undefined, 'pan-cho-rung-xanh'), T('P-040', 'dang_lam', 'tcnn-46'), { ...T('M', 'xong', 'aesop-vj-2'), mau: true }])
  kq('Kho truyện: truyện đã có phim "xong" ghi Đã làm (kể cả có tập khác đang làm lại), truyện đang ở tập dở ghi Đang làm, tập mẫu không tính', r['tcnn-46']?.loai === 'xong' && r['tcnn-46'].tap?.ma === 'P-029' && r['pan-cho-rung-xanh']?.loai === 'dang' && !r['aesop-vj-2'])
  const { demKho, tieuDeKho } = await import('../src/du_lieu/trang_thai_truyen.ts')
  // mẫu: 4 truyện hiện; 5 tập thật (2 tập cũ cùng dùng MỘT truyện đã rời danh sách) + 1 tập mẫu — số khóa trạng thái ≠ số truyện hiện
  const DS = [T('P-029', 'xong', 'tcnn-46'), T('P-032', 'dang_lam', undefined, 'pan-cho-rung-xanh'), T('P-040', 'dang_lam', 'tcnn-46'), T('P-004', 'xong', 'id-da-bo'), T('P-009', 'xong', 'id-da-bo'), { ...T('M', 'xong', 'aesop-vj-2'), mau: true }]
  const d = demKho(['tcnn-46', 'pan-cho-rung-xanh', 'aesop-vj-9', 'aesop-vj-10'], DS)
  kq('Kho truyện: số "đã làm/đang làm" chỉ đếm truyện đang hiện; tập cũ dùng truyện đã rời danh sách đếm riêng theo từng tập; tập mẫu không tính', d.tong === 4 && d.xong === 1 && d.dang === 1 && d.ngoai.map((x: any) => x.ma).sort().join() === 'P-004,P-009', JSON.stringify({ ...d, ngoai: d.ngoai.map((x: any) => x.ma) }))
  const td = tieuDeKho(d)
  kq('Kho truyện: tiêu đề luôn nêu số tập cũ và mã từng tập (không ẩn)', /4 truyện · 1 đã làm xong · 1 đang làm · 2 tập cũ .*P-004, P-009/.test(td), td)
  const KT = (await import('node:fs')).readFileSync(new URL('../src/KhoTruyen.tsx', import.meta.url), 'utf8')
  kq('Kho truyện: trang dùng demKho + tieuDeKho với ĐÚNG danh sách truyện đang hiện (cùng biến với danh sách), không tự đếm lại', /const hien = DANH_SACH_VANG\.filter\(\(v\) => !v\.an\)/.test(KT) && /const ds = hien\b/.test(KT) && /const dem = demKho\(hien\.map\(\(v\) => v\.id\), kho\.tap\)/.test(KT) && /phu=\{tieuDeKho\(dem\)\}/.test(KT) && !/Object\.(values|entries|keys)\(tt\)/.test(KT))
}
{ // 15/12 Ngôi nhà quản trị trong phim (bản đồ nhỏ suốt phim + nhà lớn đầu lời bình): dữ liệu kho, số vị trí, máy dựng
  const fs = await import('node:fs'), { khoNha } = await import('../src/du_lieu/ban_do_kho.ts'), { VI_TRI, NHA } = await import('../src/du_lieu/khai_niem.ts')
  const T = (ma: string, tt: string, kn?: string, mau = false) => ({ ma, trang_thai: tt, phieu: kn ? { khai_niem: kn } : undefined, mau } as any)
  const idA = Object.keys(VI_TRI)[0], idB = Object.keys(VI_TRI)[5], idC = Object.keys(VI_TRI)[9]
  const k = khoNha([T('X-1', 'xong', idA), T('X-2', 'dang_lam', idB), T('X-3', 'xong', idC, true), T('X-4', 'xong', 'khong_co_id')], idB)
  const tat = Object.values(k).flat()
  kq('Bản đồ kho: mỗi khái niệm có vị trí là đúng một viên, nằm đúng ô (VI_TRI); ô nào cũng có mặt', tat.length === Object.keys(VI_TRI).length && Object.entries(k).every(([ma, ds]) => ds.every((v) => VI_TRI[v.id].vi === ma)) && NHA.every((n) => n.ma in k))
  const v = (id: string) => tat.find((x) => x.id === id)!
  kq('Bản đồ kho: tập xong → sáng; tập dở, tập mẫu, khái niệm lạ → không tính; phim đang làm → sáng + đánh dấu, chỉ một viên', v(idA).co && !v(idA).hien && v(idB).co && v(idB).hien && !v(idC).co && tat.filter((x) => x.hien).length === 1 && tat.filter((x) => x.co).length === 2)
  const CH = fs.readFileSync(new URL('../netlify/lib/chuyen.mts', import.meta.url), 'utf8')
  { const iDoc = CH.indexOf('const dsKho = await dsTap()'), iKhoa = CH.indexOf('const khoa = await s.setJSON(`ve/${ma}/${bamAnh}`'), iGan = CH.indexOf('kb.the.ban_do.kho = khoNha(dsKho, t.phieu?.khai_niem)')
    kq('App ghi trạng thái kho vào kịch bản lúc gửi trạm 4–5; đọc kho TRƯỚC khi khóa bộ ảnh (đọc lỗi không làm kẹt tập)', iDoc > 0 && iKhoa > iDoc && iGan > iKhoa && CH.slice(iDoc, iKhoa).split('await').length === 2) }
  const NP = SO.nha_phim, AT = SO.ban_doc.an_toan, W = SO.ban_doc.rong
  const trongVung = (r: number[]) => r[0] >= AT.le && r[0] + r[2] <= W - AT.le && r[1] >= AT.tren && r[1] + r[3] <= AT.duoi
  kq('Ngôi nhà bản dọc: bản đồ nhỏ và nhà lớn nằm trong vùng an toàn Reels', trongVung(NP.nho_doc) && trongVung(NP.lon_doc), JSON.stringify([NP.nho_doc, NP.lon_doc]))
  // dải phụ đề dài nhất của doc_916: chữ 50 (cỡ lớn nhất) × chu_dong_toi_da dòng + nhãn khái niệm 30 + khoảng cách, canh đáy vùng an toàn
  const dai = SO.ban_doc.chu_dong_toi_da * Math.floor(50 * 1.25) + Math.floor(30 * 1.25) + 8, dinh = AT.duoi - SO.ban_doc.chu_cach_le - dai - 18
  const DOC = fs.readFileSync(new URL('../../may_2d/doc_916.py', import.meta.url), 'utf8')
  kq(`Ngôi nhà lớn bản dọc nằm trên dải phụ đề dài nhất (đáy ${NP.lon_doc[1] + NP.lon_doc[3]} ≤ đỉnh dải ${dinh}); doc_916 vẫn dùng đúng các cỡ chữ này`, NP.lon_doc[1] + NP.lon_doc[3] <= dinh && /\(50, 46, 42, 38, 34, 30\)/.test(DOC) && /fn = font\(True, 30\)/.test(DOC) && /y - 18, X1, Y1 - 4/.test(DOC))
  const TR = fs.readFileSync(new URL('../../may_2d/trang.html', import.meta.url), 'utf8'), m = TR.match(/NW = (\d+), NH = (\d+), MW = (\d+), MH = (\d+)/)
  const tl = (r: number[], w: number, h: number) => Math.abs(r[2] / r[3] - w / h) / (w / h) < .01
  kq('Ngôi nhà: tỷ lệ các khung trong so_lieu khớp cỡ vẽ gốc của trang.html (không méo)', !!m && tl(NP.lon_doc, +m[1], +m[2]) && tl(NP.lon_ngang, +m[1], +m[2]) && tl(NP.nho_doc, +m[3], +m[4]) && tl(NP.nho_ngang, +m[3], +m[4]), m ? m[0] : 'không thấy cỡ vẽ')
  kq('Ngôi nhà lớn chỉ hiện vài giây đầu lời bình rồi thu về góc (không thành màn đứng yên)', NP.giu_giay <= 6 && NP.mo_giay > 0 && NP.khoanh_giay > NP.mo_giay && NP.khoanh_giay < NP.giu_giay)
  const PY = fs.readFileSync(new URL('../../may_2d/dung_2d.py', import.meta.url), 'utf8')
  kq('Máy dựng chép may_2d/ve (rough.js, phông) vào thư mục dựng, dừng nếu thiếu; truyền nha_phim từ so_lieu', /shutil\.copytree\(os\.path\.join\(DAY, 've'\)/.test(PY) && /'nha_phim': SO\['nha_phim'\]/.test(PY) && ['rough.js', 'pangolin-vi.woff2', 'pangolin-latin.woff2'].every((f) => fs.existsSync(new URL('../../may_2d/ve/' + f, import.meta.url))))
  kq('Bản đồ nhỏ tránh nhân vật theo bảng chạm tính trước (không nhớ khung trước — số máy dựng song song không làm đổi phim); lượt trước không ghi MEP', /NHA_DE\[Math\.round\(t \* 10\)\] = de/.test(TR) && /ra && !NHA_TRUOC && !MEP\.has\(khoa\)/.test(TR) && !/let nhoA|nhoT/.test(TR))
  kq('Bản đồ nhỏ không đè cảnh tranh (nhân vật vẽ liền trong tranh): cảnh tranh tính là vật cản phủ cả khung', /if \(c\.kieu === 'tranh'\) NVHOP\.push\(\[0, 0, 1920, HC, a\]\)/.test(TR))
  kq('Bản đồ nhỏ không che hình rõ nét của cảnh (con vật vẽ trong ảnh nền): đọc điểm ảnh khung vừa vẽ, ngưỡng nen_ro từ so_lieu', /NHA_DE\[Math\.round\(t \* 10\)\] = de \|\| nhaNenRo\(\)/.test(TR) && /ro \/ n > NP\.nen_ro/.test(TR) && NP.nen_ro > 0 && NP.nen_ro < .2)
  kq('Ngôi nhà vẽ một lần với hạt giống cố định (nét không rung theo khung)', /seed: \+\+sd/.test(TR) && /NHA_VE_XONG/.test(TR))
}
// 15/12 (giám sát G-20261215-09): kiểm HÀNH VI Ngôi nhà trên trang phim thật — dựng trang P-029, chạy từng 0,1 giây trong Chromium, đối chiếu cái trang hiện với luật (0 USD, không gọi mạng)
{ const { spawnSync } = await import('node:child_process')
  // P-029: có cảnh tranh + cò sát góc; P-032: con hổ vẽ trong nền (không phải nhân vật) — chỉ phép đo nền rõ mới né được
  for (const tap of ['P-029-d11a21', 'P-032-09a044']) {
    const r = spawnSync('python3', [new URL('./trang_nha.py', import.meta.url).pathname, new URL(`../../phim/${tap}`, import.meta.url).pathname], { encoding: 'utf-8', timeout: 900000 })
    let j: any = null; try { j = JSON.parse((r.stdout || '').trim().split('\n').pop() || '') } catch {}
    kq(`Ngôi nhà trên trang phim ${tap.slice(0, 5)} (hành vi, dọc+ngang): bản đồ nhỏ né nhân vật/bong bóng/nền rõ, vẫn có lúc hiện; nhà lớn phóng–mờ–khoanh–thu đúng giây; đúng vị trí so_lieu; có nhãn`, !!j && j.loi.length === 0, j ? j.loi.join(' | ') : (r.stderr || r.stdout || '').slice(-300)) } }
console.log(`\n${ok} đạt, ${sai} trượt`); if (sai) process.exit(1)
