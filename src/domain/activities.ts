import type { Area, ISODate, JourneyData, LogEntry } from './types'

/** Only done activities count toward goals and indicators. Planned and cancelled ones never do. */
export const countsForProgress = (l: LogEntry): boolean => l.status === 'realizada'

export const TYPE_LABEL: Record<LogEntry['type'], string> = {
  treino: 'Treino',
  compromisso: 'Compromisso',
  devocional: 'Devocional',
  estudo: 'Estudo',
  encontro: 'Encontro',
  outro: 'Outro',
}
export const STATUS_LABEL: Record<LogEntry['status'], string> = {
  planejada: 'Planejada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
}

export const sortActivities = (xs: LogEntry[]): LogEntry[] =>
  [...xs].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.time || '99:99').localeCompare(b.time || '99:99') ||
      a.title.localeCompare(b.title),
  )

export interface ActivityFilter {
  areaId?: string | null // '' / undefined = any; 'none' = without category
  status?: LogEntry['status'] | ''
  type?: LogEntry['type'] | ''
  text?: string
}

export function filterActivities(xs: LogEntry[], f: ActivityFilter): LogEntry[] {
  const t = (f.text ?? '').trim().toLowerCase()
  return xs.filter(
    (l) =>
      (!f.areaId || (f.areaId === 'none' ? l.areaId === null : l.areaId === f.areaId)) &&
      (!f.status || l.status === f.status) &&
      (!f.type || l.type === f.type) &&
      (!t || l.title.toLowerCase().includes(t) || l.note.toLowerCase().includes(t)),
  )
}

export const activitiesOn = (data: JourneyData, date: ISODate): LogEntry[] =>
  sortActivities(data.logs.filter((l) => l.date === date))

/** Category used for filtering: the activity's own, else the linked goal's area. */
export function categoryOf(l: LogEntry, data: JourneyData): Area | null {
  const id = l.areaId ?? data.goals.find((g) => g.id === l.goalId)?.areaId ?? null
  return data.areas.find((a) => a.id === id) ?? null
}

/** Planned activities whose date has already passed (to nudge the user to complete or reschedule). */
export const overdue = (xs: LogEntry[], today: ISODate): LogEntry[] =>
  sortActivities(xs.filter((l) => l.status === 'planejada' && l.date < today))

export const blankActivity = (id: string, date: ISODate, p: Partial<LogEntry> = {}): LogEntry => ({
  id,
  goalId: null,
  areaId: null,
  date,
  time: '',
  title: '',
  type: 'treino',
  status: 'realizada',
  durationMin: 0,
  amount: 1,
  note: '',
  seriesId: null,
  ...p,
})
