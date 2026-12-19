import { monthInWindow, monthsInWindow } from './dates'
import type { Contribution, Window } from './types'

export const sumCents = (cs: Contribution[]): number => cs.reduce((s, c) => s + c.amountCents, 0)

export interface FinanceSummary {
  planned: number
  saved: number
  remaining: number
  progress: number
}

/** Planned and saved are different things: only realized contributions count as saved. */
export function financeSummary(cs: Contribution[], w: Window, goalId?: string | null): FinanceSummary {
  const inRange = cs.filter((c) => monthInWindow(c.month, w) && (goalId === undefined || c.goalId === goalId))
  const planned = sumCents(inRange)
  const saved = sumCents(inRange.filter((c) => c.status === 'realizado'))
  return {
    planned,
    saved,
    remaining: Math.max(0, planned - saved),
    progress: planned > 0 ? Math.min(1, saved / planned) : 0,
  }
}

export interface MonthlyFinance {
  month: string
  planned: number
  saved: number
  cumulativePlanned: number
  cumulativeSaved: number
}

export function monthlyFinance(cs: Contribution[], w: Window): MonthlyFinance[] {
  let cp = 0
  let cr = 0
  return monthsInWindow(w).map((month) => {
    const ms = cs.filter((c) => c.month === month)
    const planned = sumCents(ms)
    const saved = sumCents(ms.filter((c) => c.status === 'realizado'))
    cp += planned
    cr += saved
    return { month, planned, saved, cumulativePlanned: cp, cumulativeSaved: cr }
  })
}

export const formatBRL = (cents: number): string =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** Parses "1.234,56" or "1234.56" into cents; null when invalid or negative. */
export function parseBRL(text: string): number | null {
  const t = text.trim().replace(/^R\$\s*/, '')
  if (!t) return null
  const normalized = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  return Math.round(Number(normalized) * 100)
}
