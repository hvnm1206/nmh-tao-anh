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
const lbMuda = { van_ban: 'Treo cả con lạc đà lên lầu cho đỡ đi lại: công nhiều mà việc chẳng tiến thêm. Trong Lean, người Nhật gọi phần ấy là Muda, lãng phí. Bận rộn chưa chắc đã tạo ra giá trị cho khách hàng.', hoi: '', khai_niem: 'Muda', ung_dung: '', lien_he: '' }
kq('Lời bình nói tự nhiên về Muda trong Lean qua mã kiểm', A.kiemLoiBinh(lbMuda).length === 0, A.kiemLoiBinh(lbMuda).join('; '))
console.log(`\n${ok} đạt, ${sai} trượt`); if (sai) process.exit(1)
