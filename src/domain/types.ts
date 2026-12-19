export type ISODate = string // yyyy-mm-dd

export type Tracking =
  'quantidade' | 'financeiro' | 'frequencia' | 'conclusao' | 'performance' | 'recorrencia'
export type Priority = 'alta' | 'media' | 'baixa'
export type GoalStatus = 'ativa' | 'pausada' | 'concluida' | 'arquivada'
export type Period = 'semana' | 'mes'

export interface Area {
  id: string
  name: string
  color: string
  order: number
  parentId: string | null
  archived: boolean
}

export interface Cycle {
  id: string
  name: string
  kind: 'anual' | 'personalizado'
  start: ISODate
  end: ISODate
  archived: boolean
}

export interface Goal {
  id: string
  areaId: string
  title: string
  description: string
  tracking: Tracking
  priority: Priority
  status: GoalStatus
  longTerm: boolean
  start: ISODate | null
  end: ISODate | null
  /** Target amount: units for quantidade/frequencia, cents for financeiro. */
  target: number
  unit: string
  /** recorrencia: expected executions per period. */
  perPeriod: number
  period: Period
  /** performance: distance and time to beat. Only race results count when requiresRace. */
  distanceKm: number
  targetTimeSec: number
  requiresRace: boolean
  notes: string
  cycleIds: string[]
}

export type ActivityType = 'treino' | 'compromisso' | 'devocional' | 'estudo' | 'encontro' | 'outro'
export type ActivityStatus = 'planejada' | 'realizada' | 'cancelada'

/**
 * Single source of truth for everything the user does or plans (workouts, appointments, devotionals…).
 * The calendar, the activities page, goal progress and the dashboard all read this same record.
 */
export interface LogEntry {
  id: string
  goalId: string | null
  /** Category = an area; null when the activity has no category. */
  areaId: string | null
  date: ISODate
  /** Optional start time, "HH:MM". */
  time: string
  title: string
  type: ActivityType
  status: ActivityStatus
  durationMin: number
  amount: number
  note: string
  /** Shared by every occurrence of a recurring activity. */
  seriesId: string | null
}

export interface Run {
  id: string
  goalId: string | null
  date: ISODate
  distanceKm: number
  timeSec: number
  kind: 'treino' | 'prova'
  raceName: string
}

export interface Habit {
  id: string
  goalId: string | null
  areaId: string | null
  name: string
  period: Period
  perPeriod: number
  paused: boolean
}

export interface HabitCheck {
  id: string
  habitId: string
  date: ISODate
}

export interface Contribution {
  id: string
  goalId: string | null
  month: string // yyyy-mm
  amountCents: number
  kind: 'regular' | 'decimo_terceiro' | 'outro'
  status: 'planejado' | 'realizado'
  note: string
}

export interface Achievement {
  id: string
  date: ISODate
  title: string
  goalId: string | null
  kind: 'meta' | 'recorde' | 'marco'
}

export interface Review {
  id: string
  month: string
  wins: string
  difficulties: string
  learnings: string
  adjustments: string
  rating: number
}

export interface JourneyData {
  areas: Area[]
  cycles: Cycle[]
  goals: Goal[]
  logs: LogEntry[]
  runs: Run[]
  habits: Habit[]
  checks: HabitCheck[]
  contributions: Contribution[]
  achievements: Achievement[]
  reviews: Review[]
}

export const emptyData = (): JourneyData => ({
  areas: [],
  cycles: [],
  goals: [],
  logs: [],
  runs: [],
  habits: [],
  checks: [],
  contributions: [],
  achievements: [],
  reviews: [],
})

export interface Window {
  start: ISODate
  end: ISODate
}
