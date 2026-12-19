import { clamp01, daysBetween, inWindow, monthInWindow } from './dates'
import { habitAdherence, habitStreak } from './habits'
import { ALL_CONTRIBUTIONS_UNIT, goalProgress } from './progress'
import { formatTime, personalRecord } from './running'
import { formatBRL } from './finance'
import { countsForProgress } from './activities'
import type { Goal, ISODate, JourneyData, Window } from './types'

export type Pace = 'adiantada' | 'no_ritmo' | 'atrasada' | 'sem_prazo'

export interface Fact {
  label: string
  value: string
}

export interface GoalInsight {
  progress: number
  /** Share of the goal's period already elapsed (0..1), or null without a usable period. */
  elapsed: number | null
  pace: Pace
  facts: Fact[]
}

/** The goal's own dates when set, else the cycle window. */
export function goalPeriod(goal: Goal, w: Window): Window {
  return { start: goal.start ?? w.start, end: goal.end ?? w.end }
}

export function paceOf(progress: number, elapsed: number | null, done: boolean): Pace {
  if (done) return 'no_ritmo'
  if (elapsed === null) return 'sem_prazo'
  const diff = progress - elapsed
  return diff >= 0.1 ? 'adiantada' : diff <= -0.1 ? 'atrasada' : 'no_ritmo'
}

export const PACE_LABEL: Record<Pace, string> = {
  adiantada: 'Adiantada',
  no_ritmo: 'No ritmo',
  atrasada: 'Atrasada',
  sem_prazo: 'Sem prazo',
}

const fmt = (n: number): string => (Math.round(n * 10) / 10).toString().replace('.', ',')

export function goalInsight(goal: Goal, data: JourneyData, w: Window, today: ISODate): GoalInsight {
  const progress = goalProgress(goal, data, w)
  const p = goalPeriod(goal, w)
  const span = daysBetween(p.start, p.end)
  const elapsed = span > 0 ? clamp01(daysBetween(p.start, today) / span) : null
  const pace = paceOf(progress, goal.tracking === 'conclusao' ? null : elapsed, progress >= 1)
  const facts: Fact[] = []

  switch (goal.tracking) {
    case 'quantidade': {
      const done = data.logs
        .filter((l) => l.goalId === goal.id && countsForProgress(l) && inWindow(l.date, w))
        .reduce((s, l) => s + l.amount, 0)
      facts.push(
        { label: 'Feito', value: `${fmt(done)} ${goal.unit}`.trim() },
        { label: 'Falta', value: `${fmt(Math.max(0, goal.target - done))} ${goal.unit}`.trim() },
        { label: 'Alvo', value: `${fmt(goal.target)} ${goal.unit}`.trim() },
      )
      break
    }
    case 'frequencia': {
      const n = data.logs.filter(
        (l) => l.goalId === goal.id && countsForProgress(l) && inWindow(l.date, w),
      ).length
      facts.push(
        { label: 'Feitas', value: String(n) },
        { label: 'Faltam', value: String(Math.max(0, goal.target - n)) },
        { label: 'Alvo', value: `${fmt(goal.target)} ${goal.unit}`.trim() },
      )
      break
    }
    case 'financeiro': {
      const own = data.contributions.filter(
        (c) => (goal.unit === ALL_CONTRIBUTIONS_UNIT || c.goalId === goal.id) && monthInWindow(c.month, w),
      )
      const saved = own.filter((c) => c.status === 'realizado').reduce((s, c) => s + c.amountCents, 0)
      const planned = own.reduce((s, c) => s + c.amountCents, 0)
      facts.push(
        { label: 'Guardado', value: formatBRL(saved) },
        { label: 'Planejado', value: formatBRL(planned) },
        { label: 'Falta', value: formatBRL(Math.max(0, goal.target - saved)) },
        { label: 'Alvo', value: formatBRL(goal.target) },
      )
      break
    }
    case 'performance': {
      const runs = data.runs.filter((r) => (r.goalId === goal.id || r.goalId === null) && inWindow(r.date, w))
      const valid = goal.requiresRace ? runs.filter((r) => r.kind === 'prova') : runs
      const best = personalRecord(
        valid.map((r) => ({ ...r, kind: 'prova' as const })),
        goal.distanceKm,
      )
      facts.push({ label: 'Alvo', value: `${fmt(goal.distanceKm)} km em ${formatTime(goal.targetTimeSec)}` })
      facts.push({ label: 'Melhor marca', value: best ? formatTime(best.timeSec) : 'Ainda sem marca' })
      if (best) {
        const gap = best.timeSec - goal.targetTimeSec
        facts.push({ label: gap <= 0 ? 'Meta batida por' : 'Falta baixar', value: formatTime(Math.abs(gap)) })
      }
      facts.push({ label: 'Vale', value: goal.requiresRace ? 'Só resultado de prova' : 'Treino ou prova' })
      break
    }
    case 'recorrencia': {
      const habits = data.habits.filter((h) => h.goalId === goal.id)
      facts.push({
        label: 'Meta',
        value: `${goal.perPeriod}x por ${goal.period === 'semana' ? 'semana' : 'mês'}`,
      })
      const active = habits.filter((h) => !h.paused)
      if (active.length) {
        const mean = active.reduce((s, h) => s + habitAdherence(h, data.checks, w), 0) / active.length
        facts.push({ label: 'Adesão', value: `${Math.round(mean * 100)}%` })
        facts.push({
          label: 'Sequência',
          value: `${Math.max(...active.map((h) => habitStreak(h, data.checks, today)))} períodos`,
        })
      } else {
        facts.push({ label: 'Hábito', value: 'Nenhum hábito ativo vinculado' })
      }
      break
    }
    case 'conclusao':
      facts.push({ label: 'Situação', value: goal.status === 'concluida' ? 'Concluída' : 'Pendente' })
      break
  }
  if (goal.end) facts.push({ label: 'Prazo', value: goal.end.split('-').reverse().join('/') })
  return { progress, elapsed, pace, facts }
}
