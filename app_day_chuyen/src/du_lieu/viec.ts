// Luật áp kết quả việc chạy nền (trạm 1–3), dùng chung cho trình duyệt và máy điều phối.
// 09/12 (P-020): kết quả trạm 3 đến muộn áp đè lên tập đã giao trạm 4–5, xóa mất thư mục đã vẽ.
// Kết quả chỉ được áp khi tập còn đứng ở đúng trạm của việc, chưa giao việc GitHub, và không có việc mới hơn thay chỗ.
export const TRAM_CUA_VIEC: Record<string, number> = { y_truyen: 1, tram2: 2, tram3: 3 }

export function viecConHieuLuc(t: { tram: number; gh?: string; viec?: string }, loai: string, id?: string): boolean {
  const tram = TRAM_CUA_VIEC[loai]
  if (tram === undefined) return false
  if (id && t.viec && t.viec !== id) return false
  return t.tram <= tram && !t.gh
}
