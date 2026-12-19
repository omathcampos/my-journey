import type { ISODate, Window } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date): ISODate =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
export const fromISO = (s: ISODate): Date => {
  const [y, m, d] = s.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d))
}
export const todayISO = (): ISODate => {
  const n = new Date()
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`
}
export const addDays = (s: ISODate, n: number): ISODate => {
  const d = fromISO(s)
  d.setUTCDate(d.getUTCDate() + n)
  return toISO(d)
}
export const daysBetween = (a: ISODate, b: ISODate): number =>
  Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000)
export const monthOf = (s: ISODate): string => s.slice(0, 7)
export const inWindow = (s: ISODate, w: Window): boolean => s >= w.start && s <= w.end
export const monthInWindow = (month: string, w: Window): boolean =>
  month >= monthOf(w.start) && month <= monthOf(w.end)

/** Monday of the week containing the date. */
export const weekStart = (s: ISODate): ISODate => {
  const wd = (fromISO(s).getUTCDay() + 6) % 7
  return addDays(s, -wd)
}

export const monthsInWindow = (w: Window): string[] => {
  const out: string[] = []
  let [y, m] = w.start.split('-').map(Number) as [number, number]
  const last = monthOf(w.end)
  for (;;) {
    const key = `${y}-${pad(m)}`
    if (key > last) break
    out.push(key)
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }
  return out
}

/** Number of week buckets (Monday-start) touched by the window. */
export const weeksInWindow = (w: Window): ISODate[] => {
  const out: ISODate[] = []
  for (let s = weekStart(w.start); s <= w.end; s = addDays(s, 7)) out.push(s)
  return out
}

export const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0)
export const monthLabel = (month: string): string => {
  const [y, m] = month.split('-').map(Number) as [number, number]
  const names = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return `${names[m - 1]}/${String(y).slice(2)}`
}
