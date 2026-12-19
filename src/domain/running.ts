import type { Run } from './types'

/** Pace in seconds per km. */
export const paceSecPerKm = (distanceKm: number, timeSec: number): number =>
  distanceKm > 0 ? timeSec / distanceKm : 0

export const formatTime = (sec: number): string => {
  const s = Math.round(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0')
  return h > 0 ? `${h}:${mm}:${String(r).padStart(2, '0')}` : `${mm}:${String(r).padStart(2, '0')}`
}

export const formatPace = (sec: number): string => (sec > 0 ? `${formatTime(sec)} /km` : '—')

/** Accepts "mm:ss" or "h:mm:ss"; returns seconds or null when invalid. */
export const parseTime = (text: string): number | null => {
  const parts = text.trim().split(':')
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null
  const nums = parts.map(Number)
  const [h, m, s] = nums.length === 3 ? (nums as [number, number, number]) : [0, nums[0]!, nums[1]!]
  if (m > 59 || s > 59) return null
  return h * 3600 + m * 60 + s
}

/** Distances (km) tolerated as the "same distance" for a personal record. */
const SAME_DISTANCE_TOLERANCE_KM = 0.05

export const sameDistance = (a: number, b: number): boolean => Math.abs(a - b) <= SAME_DISTANCE_TOLERANCE_KM

/** A personal record only counts in races (prova), never in training. */
export const personalRecord = (runs: Run[], distanceKm: number): Run | null => {
  const races = runs.filter(
    (r) => r.kind === 'prova' && r.timeSec > 0 && sameDistance(r.distanceKm, distanceKm),
  )
  return races.reduce<Run | null>((best, r) => (best === null || r.timeSec < best.timeSec ? r : best), null)
}

/** Races that improved on every previous race of the same distance. */
export const recordHistory = (runs: Run[]): Run[] => {
  const races = runs
    .filter((r) => r.kind === 'prova' && r.timeSec > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
  const out: Run[] = []
  for (const r of races) {
    const prior = races.filter((p) => p.date < r.date && sameDistance(p.distanceKm, r.distanceKm))
    if (prior.every((p) => r.timeSec < p.timeSec)) out.push(r)
  }
  return out
}

export const totalDistance = (runs: Run[]): number => runs.reduce((s, r) => s + r.distanceKm, 0)
