import type { ReactNode } from 'react'

export function the(cls = '') {
  return `rounded-xl border border-[var(--vien)] bg-white ${cls}`
}

export function Nhan({ mau = 'xam', children }: { mau?: 'xam' | 'xanh' | 'vang' | 'do' | 'nau'; children: ReactNode }) {
  const m = {
    xam: 'bg-stone-100 text-stone-700',
    xanh: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    vang: 'bg-amber-50 text-amber-800 border-amber-200',
    do: 'bg-red-50 text-red-800 border-red-200',
    nau: 'bg-[var(--nau-nhat)] text-[var(--nau)] border-[var(--vien)]',
  }[mau]
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-transparent px-2 py-0.5 text-xs font-medium ${m}`}>{children}</span>
}

export function TieuDe({ chinh, phu, phai }: { chinh: string; phu?: ReactNode; phai?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 md:gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--chu)]">{chinh}</h1>
        {phu && <p className="mt-1 max-w-3xl text-sm text-stone-600">{phu}</p>}
      </div>
      {phai}
    </div>
  )
}

export function NutChinh(p: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className={`rounded-lg bg-[var(--nau)] px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-40 ${p.className ?? ''}`} />
}
export function NutPhu(p: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className={`rounded-lg border border-[var(--vien)] bg-white px-4 py-2 text-sm font-medium text-[var(--chu)] hover:bg-[var(--nau-nhat)] disabled:opacity-40 ${p.className ?? ''}`} />
}

export function Trong({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-[var(--vien)] bg-[var(--nen)] p-6 text-sm text-stone-600">{children}</div>
}

export const di = (duong: string) => { window.location.hash = duong }
