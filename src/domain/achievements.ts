import { recordHistory } from './running'
import { goalProgress } from './progress'
import type { Achievement, JourneyData, Window } from './types'

/** Timeline: manual achievements plus automatic race records and completed goals. */
export interface TimelineItem {
  id: string
  date: string
  title: string
  kind: 'meta' | 'recorde' | 'marco'
  auto: boolean
}

export function timeline(data: JourneyData, today: string): TimelineItem[] {
  const manual: TimelineItem[] = data.achievements.map((a: Achievement) => ({ ...a, auto: false }))
  const records: TimelineItem[] = recordHistory(data.runs).map((r) => ({
    id: `rp-${r.id}`,
    date: r.date,
    title: `Novo RP em prova: ${r.distanceKm} km${r.raceName ? ` (${r.raceName})` : ''}`,
    kind: 'recorde',
    auto: true,
  }))
  const done: TimelineItem[] = data.goals
    .filter((g) => g.status === 'concluida')
    .map((g) => ({
      id: `goal-${g.id}`,
      date: g.end ?? today,
      title: `Meta concluída: ${g.title}`,
      kind: 'meta',
      auto: true,
    }))
  const manualGoalIds = new Set(data.achievements.map((a) => a.goalId).filter(Boolean))
  return [...manual, ...records, ...done.filter((d) => !manualGoalIds.has(d.id.slice(5)))].sort((a, b) =>
    b.date.localeCompare(a.date),
  )
}

export const goalsCompletedInWindow = (data: JourneyData, w: Window): number =>
  data.goals.filter((g) => goalProgress(g, data, w) >= 1 && g.status !== 'arquivada').length
