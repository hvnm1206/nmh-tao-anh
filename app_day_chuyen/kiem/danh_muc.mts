// Kiểm danh mục khái niệm và danh sách vàng (07/12, sau lỗi P-016). Chạy: npx tsx kiem/danh_muc.mts — trượt thì không deploy.
;(globalThis as any).Netlify = { env: { get: () => undefined } }
const { KHAI_NIEM, VI_TRI, timKhaiNiem } = await import('../src/du_lieu/khai_niem.ts')
const { DANH_SACH_VANG, knHieuLuc, vangCua } = await import('../src/du_lieu/danh_sach_vang.ts')
const A = await import('../netlify/lib/ai.mts')
let ok = 0, sai = 0; const kq = (ten: string, dat: boolean, ct = '') => { dat ? ok++ : sai++; console.log(dat ? 'ĐẠT ' : 'TRƯỢT', ten, ct) }
const khongCo = DANH_SACH_VANG.filter((v) => !timKhaiNiem(v.kn)); kq('Mọi truyện vàng trỏ tới khái niệm có trong danh mục', !khongCo.length, khongCo.map((v) => `${v.id}→${v.kn}`).join(', '))
const thieuTT = DANH_SACH_VANG.filter((v) => (v.vi_sao ?? '').trim().length < 10); kq('Mọi truyện vàng có trọng tâm (vi_sao)', !thieuTT.length, thieuTT.map((v) => v.id).join(', '))
const thieuVi = KHAI_NIEM.filter((k) => !VI_TRI[k.id]); kq('Mọi khái niệm có vị trí trên Ngôi nhà quản trị', !thieuVi.length, thieuVi.map((k) => k.id).join(', '))
const ids = DANH_SACH_VANG.map((v) => v.id); kq('Không trùng mã truyện vàng', new Set(ids).size === ids.length)
const gop = KHAI_NIEM.filter((k) => /^[^,]+,[^,]+,/.test(k.ten)); kq('Không còn khái niệm gộp nhiều ý trong tên (dạng "A, B, C")', !gop.length, gop.map((k) => k.ten).join('; '))
kq('Tập cũ đặt "3m" (P-016, Kéo lạc đà) → Muda', knHieuLuc('3m', 'bdk-41') === 'muda')
kq('Trọng tâm lấy theo mã truyện, không theo tên', A.trongTamCua({ ten: 'tên khác', kho_id: 'bdk-41' } as any)?.includes('Muda') === true && A.trongTamCua({ ten: 'Kéo lạc đà lên lầu mài dao' } as any) === undefined)
kq('Nếm từng quả xoài → kiểm tra lấy mẫu (không còn gán bảy công cụ QC)', vangCua('bdk-40')?.kn === 'lay_mau')
kq('SMART: trọng tâm Bầy chó và tấm da là "khả thi"', /khả thi/.test(vangCua('aesop-vj-245')?.vi_sao ?? ''))
const lbMuda = { van_ban: 'Công nhiều mà việc chẳng tiến thêm thì chỉ là bận rộn. Trong Lean, người Nhật gọi phần ấy là Muda, lãng phí.' /* 17/12: lời bình 2 câu */, hoi: '', khai_niem: 'Muda', ung_dung: '', lien_he: '' }
kq('Lời bình nói tự nhiên về Muda trong Lean qua mã kiểm', A.kiemLoiBinh(lbMuda).length === 0, A.kiemLoiBinh(lbMuda).join('; '))
console.log(`\n${ok} đạt, ${sai} trượt`); if (sai) process.exit(1)
{ // 27/12 anh Hải chọn cách 2: truyện nhạt vẫn giữ (không ẩn), xếp cuối, có nhãn
  const { vangTheoKhaiNiem } = await import('../src/du_lieu/danh_sach_vang.ts')
  const nhat = DANH_SACH_VANG.filter((v) => v.nhat)
  const sai = [...new Set(DANH_SACH_VANG.map((v) => v.kn))].filter((kn) => { const ds = vangTheoKhaiNiem(kn).filter((v) => v.loai !== 'sang_tac'); const i = ds.findIndex((v) => v.nhat); return i >= 0 && ds.slice(i).some((v) => !v.nhat) })
  kq('Truyện nhạt (27/12): không ẩn, có lý do, xếp sau truyện không nhạt trong cùng khái niệm', nhat.length > 0 && nhat.every((v) => !v.an && v.nhat!.length > 5) && sai.length === 0, sai.join(','))
}
{ // 27/12 anh Hải: bảng tin Facebook cắt video dọc 9:16 giữa còn 4:5 → mất (1920 − 1080·5/4)/2 = 285 điểm mỗi đầu (đo khớp ảnh chụp P-045: 14,8%/15,0%)
  const fs = await import('node:fs'), SO = (await import('../src/du_lieu/so_lieu.json', { with: { type: 'json' } })).default as any
  const cat = (SO.ban_doc.cao - SO.ban_doc.rong * 5 / 4) / 2, TR = fs.readFileSync(new URL('../../may_2d/trang.html', import.meta.url), 'utf8')
  const { vungTranhDocGoc } = await import('../src/du_lieu/khung_doc.ts')
  kq('Mép trên thấy được trên bảng tin (4:5): chữ, bản đồ nhỏ, nhân vật cảnh nv và vùng vẽ tranh đều nằm dưới 285 điểm phim',
    SO.ban_doc.an_toan.tren >= cat && SO.ban_doc.an_toan.duoi <= SO.ban_doc.cao - cat && SO.nha_phim.nho_doc[1] >= SO.ban_doc.an_toan.tren && SO.nha_phim.lon_doc[1] >= SO.ban_doc.an_toan.tren
    && /const TOP_DOC = /.test(TR) && /sCao/.test(TR) && /y0 = dd \? TOP_DOC : 0/.test(TR) && vungTranhDocGoc().tren >= Math.ceil(cat / 1920 * 100), `cat=${cat} tren=${SO.ban_doc.an_toan.tren} vungTranh.tren=${vungTranhDocGoc().tren}`)
}
