import { clamp01, inWindow, monthInWindow } from './dates'
import { countsForProgress } from './activities'
import { habitAdherence } from './habits'
import { personalRecord } from './running'
import type { Area, Cycle, Goal, JourneyData, Window } from './types'

export const cycleWindow = (c: Cycle): Window => ({ start: c.start, end: c.end })

/** A financial goal with this unit sums every realized contribution of the window, not only the ones linked to it. */
export const ALL_CONTRIBUTIONS_UNIT = '*'

/** Progress of one goal in 0..1 inside the window. */
export function goalProgress(goal: Goal, data: JourneyData, w: Window): number {
  switch (goal.tracking) {
    case 'quantidade': {
      if (goal.target <= 0) return 0
      const sum = data.logs
        .filter((l) => l.goalId === goal.id && countsForProgress(l) && inWindow(l.date, w))
        .reduce((s, l) => s + l.amount, 0)
      return clamp01(sum / goal.target)
    }
    case 'frequencia': {
      if (goal.target <= 0) return 0
      const n = data.logs.filter(
        (l) => l.goalId === goal.id && countsForProgress(l) && inWindow(l.date, w),
      ).length
      return clamp01(n / goal.target)
    }
    case 'financeiro': {
      if (goal.target <= 0) return 0
      const saved = data.contributions
        .filter(
          (c) =>
            (goal.unit === ALL_CONTRIBUTIONS_UNIT || c.goalId === goal.id) &&
            c.status === 'realizado' &&
            monthInWindow(c.month, w),
        )
        .reduce((s, c) => s + c.amountCents, 0)
      return clamp01(saved / goal.target)
    }
    case 'conclusao':
      return goal.status === 'concluida' ? 1 : 0
    case 'performance': {
      const runs = data.runs
        .filter((r) => r.goalId === goal.id || r.goalId === null)
        .filter((r) => inWindow(r.date, w))
      const valid = goal.requiresRace ? runs.filter((r) => r.kind === 'prova') : runs
      const best = personalRecord(
        valid.map((r) => ({ ...r, kind: 'prova' as const })),
        goal.distanceKm,
      )
      if (!best || goal.targetTimeSec <= 0) return 0
      return clamp01(goal.targetTimeSec / best.timeSec)
    }
    case 'recorrencia': {
      const habits = data.habits.filter((h) => h.goalId === goal.id && !h.paused)
      if (habits.length === 0) return 0
      const mean = habits.reduce((s, h) => s + habitAdherence(h, data.checks, w), 0) / habits.length
      return clamp01(mean)
    }
  }
}

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

/** Goals that count toward the cycle: linked to it, not long-term, not archived. */
export function goalsOfCycle(data: JourneyData, cycle: Cycle): Goal[] {
  return data.goals.filter((g) => g.cycleIds.includes(cycle.id) && !g.longTerm && g.status !== 'arquivada')
}

export interface AreaProgress {
  area: Area
  goals: Goal[]
  progress: number
}

export function areaProgress(data: JourneyData, cycle: Cycle): AreaProgress[] {
  const w = cycleWindow(cycle)
  const goals = goalsOfCycle(data, cycle)
  return data.areas
    .filter((a) => !a.archived && a.parentId === null)
    .sort((a, b) => a.order - b.order)
    .map((area) => {
      const ids = new Set([area.id, ...data.areas.filter((x) => x.parentId === area.id).map((x) => x.id)])
      const gs = goals.filter((g) => ids.has(g.areaId))
      return { area, goals: gs, progress: mean(gs.map((g) => goalProgress(g, data, w))) }
    })
}

/** Overall progress: mean of per-area means; areas without goals are ignored, every area weighs the same. */
export function overallProgress(data: JourneyData, cycle: Cycle): number {
  return mean(
    areaProgress(data, cycle)
      .filter((a) => a.goals.length > 0)
      .map((a) => a.progress),
  )
}

export const percent = (p: number): number => Math.round(clamp01(p) * 100)

export interface CycleSummary {
  cycle: Cycle
  overall: number
  areas: { name: string; progress: number }[]
  goalsDone: number
  goalsTotal: number
}

export function cycleSummary(data: JourneyData, cycle: Cycle): CycleSummary {
  const w = cycleWindow(cycle)
  const goals = goalsOfCycle(data, cycle)
  return {
    cycle,
    overall: overallProgress(data, cycle),
    areas: areaProgress(data, cycle).map((a) => ({ name: a.area.name, progress: a.progress })),
    goalsTotal: goals.length,
    goalsDone: goals.filter((g) => goalProgress(g, data, w) >= 1).length,
  }
}

/** Expected progress by elapsed time, to show whether the user is ahead or behind. */
export function expectedProgress(cycle: Cycle, today: string): number {
  const total = Date.parse(cycle.end) - Date.parse(cycle.start)
  if (total <= 0) return 1
  return clamp01((Date.parse(today) - Date.parse(cycle.start)) / total)
}
