import { addDays, daysBetween, fromISO, toISO } from './dates'
import type { ISODate } from './types'

export type Frequency = 'diaria' | 'semanal' | 'mensal'

export interface Recurrence {
  frequency: Frequency
  /** semanal: weekdays, 0 = Monday … 6 = Sunday. Empty means the weekday of the start date. */
  weekdays: number[]
  /** Repeat every N days/weeks/months. */
  every: number
  until: ISODate
}

export const MAX_OCCURRENCES = 400

const weekday = (d: ISODate): number => (fromISO(d).getUTCDay() + 6) % 7

const daysInMonth = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate()

/** Dates of a recurring activity, always including the start date. Monthly repeats clamp to the last day of short months. */
export function expandRecurrence(start: ISODate, rule: Recurrence): ISODate[] {
  const every = Math.max(1, Math.floor(rule.every) || 1)
  const out: ISODate[] = []
  if (rule.until < start) return [start]

  if (rule.frequency === 'diaria') {
    for (let d = start; d <= rule.until && out.length < MAX_OCCURRENCES; d = addDays(d, every)) out.push(d)
  } else if (rule.frequency === 'semanal') {
    const days = (rule.weekdays.length ? [...rule.weekdays] : [weekday(start)]).sort((a, b) => a - b)
    const monday = addDays(start, -weekday(start))
    for (let w = 0; out.length < MAX_OCCURRENCES; w += every) {
      const base = addDays(monday, 7 * w)
      if (base > rule.until) break
      for (const wd of days) {
        const d = addDays(base, wd)
        if (d >= start && d <= rule.until && out.length < MAX_OCCURRENCES) out.push(d)
      }
    }
  } else {
    const [y0, m0, d0] = start.split('-').map(Number) as [number, number, number]
    for (let i = 0; out.length < MAX_OCCURRENCES; i += every) {
      const total = m0 - 1 + i
      const y = y0 + Math.floor(total / 12)
      const m = (total % 12) + 1
      const d = toISO(new Date(Date.UTC(y, m - 1, Math.min(d0, daysInMonth(y, m)))))
      if (d > rule.until) break
      out.push(d)
    }
  }
  return out.length ? out : [start]
}

export const describeRecurrence = (r: Recurrence): string => {
  const n = r.every > 1 ? `a cada ${r.every} ` : ''
  if (r.frequency === 'diaria') return r.every > 1 ? `${n}dias` : 'Todos os dias'
  if (r.frequency === 'mensal') return r.every > 1 ? `${n}meses` : 'Todo mês'
  const names = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
  const days = r.weekdays.map((d) => names[d]).join(', ')
  return `${r.every > 1 ? `${n}semanas` : 'Toda semana'}${days ? ` (${days})` : ''}`
}

export { daysBetween }
