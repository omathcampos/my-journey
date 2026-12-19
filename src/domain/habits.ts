import { addDays, clamp01, inWindow, monthOf, monthsInWindow, weekStart, weeksInWindow } from './dates'
import type { Habit, HabitCheck, ISODate, Window } from './types'

const bucketOf = (h: Habit, date: ISODate): string =>
  h.period === 'semana' ? weekStart(date) : monthOf(date)

/** Executions per period bucket (week start or yyyy-mm) inside the window. */
export function checksByBucket(habit: Habit, checks: HabitCheck[], w: Window): Map<string, number> {
  const map = new Map<string, number>()
  const seen = new Set<string>()
  for (const c of checks) {
    if (c.habitId !== habit.id || !inWindow(c.date, w) || seen.has(c.date)) continue
    seen.add(c.date) // one execution per day
    const key = bucketOf(habit, c.date)
    map.set(key, (map.get(key) ?? 0) + 1)
  }
  return map
}

export function bucketsInWindow(habit: Habit, w: Window): string[] {
  return habit.period === 'semana' ? weeksInWindow(w) : monthsInWindow(w)
}

/** Share of the expected executions done (capped per period). */
export function habitAdherence(habit: Habit, checks: HabitCheck[], w: Window): number {
  const buckets = bucketsInWindow(habit, w)
  if (buckets.length === 0 || habit.perPeriod <= 0) return 0
  const done = checksByBucket(habit, checks, w)
  const got = buckets.reduce((s, b) => s + Math.min(done.get(b) ?? 0, habit.perPeriod), 0)
  return clamp01(got / (buckets.length * habit.perPeriod))
}

/** Consecutive periods (ending at `today`'s period) that met the target. The current period is only counted if already met. */
export function habitStreak(habit: Habit, checks: HabitCheck[], today: ISODate): number {
  const since =
    habit.period === 'semana' ? addDays(today, -7 * 520) : `${Number(today.slice(0, 4)) - 10}-01-01`
  const done = checksByBucket(habit, checks, { start: since, end: today })
  const buckets = bucketsInWindow(habit, { start: since, end: today }).reverse()
  let streak = 0
  for (let i = 0; i < buckets.length; i++) {
    const met = (done.get(buckets[i]!) ?? 0) >= habit.perPeriod
    if (met) streak += 1
    else if (i === 0)
      continue // current period still open
    else break
  }
  return streak
}

export const isDoneOn = (habitId: string, date: ISODate, checks: HabitCheck[]): boolean =>
  checks.some((c) => c.habitId === habitId && c.date === date)
