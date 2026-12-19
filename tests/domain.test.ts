import { describe, expect, it } from 'vitest'
import {
  blankActivity,
  emptyData,
  formatPace,
  formatTime,
  goalProgress,
  habitAdherence,
  habitStreak,
  overallProgress,
  parseBRL,
  parseTime,
  paceSecPerKm,
  personalRecord,
  recordHistory,
  financeSummary,
  monthsInWindow,
  weekStart,
  type Area,
  type Cycle,
  type Goal,
  type Habit,
  type JourneyData,
} from '@/domain'

const cycle: Cycle = {
  id: 'c1',
  name: '2027',
  kind: 'anual',
  start: '2027-01-01',
  end: '2027-12-31',
  archived: false,
}
const W = { start: cycle.start, end: cycle.end }
const area = (id: string, order = 0): Area => ({
  id,
  name: id,
  color: '#000',
  order,
  parentId: null,
  archived: false,
})
const goal = (p: Partial<Goal>): Goal => ({
  id: 'g',
  areaId: 'a1',
  title: 't',
  description: '',
  tracking: 'quantidade',
  priority: 'media',
  status: 'ativa',
  longTerm: false,
  start: null,
  end: null,
  target: 10,
  unit: 'un',
  perPeriod: 1,
  period: 'semana',
  distanceKm: 0,
  targetTimeSec: 0,
  requiresRace: false,
  notes: '',
  cycleIds: ['c1'],
  ...p,
})
const log = (
  goalId: string,
  date: string,
  amount = 1,
  status: 'planejada' | 'realizada' | 'cancelada' = 'realizada',
) => blankActivity(`${goalId}${date}${status}`, date, { goalId, amount, title: 'x', status })
const run = (
  id: string,
  kind: 'treino' | 'prova',
  distanceKm: number,
  timeSec: number,
  date = '2027-03-01',
) => ({
  id,
  goalId: null,
  date,
  distanceKm,
  timeSec,
  kind,
  raceName: '',
})
const habit = (p: Partial<Habit> = {}): Habit => ({
  id: 'h',
  goalId: 'g',
  areaId: null,
  name: 'h',
  period: 'semana',
  perPeriod: 3,
  paused: false,
  ...p,
})

describe('goalProgress', () => {
  it('quantidade: sums logs inside the window and caps at 100%', () => {
    const d: JourneyData = {
      ...emptyData(),
      logs: [log('g', '2027-02-01', 4), log('g', '2026-12-31', 99), log('g', '2027-05-01', 8)],
    }
    expect(goalProgress(goal({ target: 20 }), d, W)).toBe(0.6)
    expect(goalProgress(goal({ target: 10 }), d, W)).toBe(1)
  })
  it('planned and cancelled activities do not count toward goals', () => {
    const d: JourneyData = {
      ...emptyData(),
      logs: [
        log('g', '2027-02-01', 5),
        log('g', '2027-02-02', 5, 'planejada'),
        log('g', '2027-02-03', 5, 'cancelada'),
      ],
    }
    expect(goalProgress(goal({ target: 10 }), d, W)).toBe(0.5)
    expect(goalProgress(goal({ tracking: 'frequencia', target: 3 }), d, W)).toBeCloseTo(1 / 3)
  })
  it('frequencia: counts entries', () => {
    const d = { ...emptyData(), logs: [log('g', '2027-02-01'), log('g', '2027-02-02')] }
    expect(goalProgress(goal({ tracking: 'frequencia', target: 4 }), d, W)).toBe(0.5)
  })
  it('financeiro: only realized contributions count, planned does not', () => {
    const d: JourneyData = {
      ...emptyData(),
      contributions: [
        {
          id: '1',
          goalId: 'g',
          month: '2027-01',
          amountCents: 100_00,
          kind: 'regular',
          status: 'realizado',
          note: '',
        },
        {
          id: '2',
          goalId: 'g',
          month: '2027-02',
          amountCents: 100_00,
          kind: 'regular',
          status: 'planejado',
          note: '',
        },
      ],
    }
    expect(goalProgress(goal({ tracking: 'financeiro', target: 400_00 }), d, W)).toBe(0.25)
  })
  it('financeiro with the all-contributions unit sums every realized contribution', () => {
    const c = (id: string, goalId: string | null, status: 'planejado' | 'realizado') => ({
      id,
      goalId,
      month: '2027-01',
      amountCents: 100_00,
      kind: 'regular' as const,
      status,
      note: '',
    })
    const d: JourneyData = {
      ...emptyData(),
      contributions: [c('1', 'g', 'realizado'), c('2', 'other', 'realizado'), c('3', null, 'planejado')],
    }
    expect(goalProgress(goal({ tracking: 'financeiro', target: 400_00, unit: '*' }), d, W)).toBe(0.5)
    expect(goalProgress(goal({ tracking: 'financeiro', target: 400_00 }), d, W)).toBe(0.25)
  })
  it('conclusao: 0 or 1', () => {
    expect(goalProgress(goal({ tracking: 'conclusao' }), emptyData(), W)).toBe(0)
    expect(goalProgress(goal({ tracking: 'conclusao', status: 'concluida' }), emptyData(), W)).toBe(1)
  })
  it('performance: training runs do not count when a race is required', () => {
    const g = goal({ tracking: 'performance', distanceKm: 10, targetTimeSec: 3000, requiresRace: true })
    const onlyTraining = { ...emptyData(), runs: [run('1', 'treino', 10, 2900)] }
    expect(goalProgress(g, onlyTraining, W)).toBe(0)
    const withRace = { ...emptyData(), runs: [run('1', 'treino', 10, 2900), run('2', 'prova', 10, 3300)] }
    expect(goalProgress(g, withRace, W)).toBeCloseTo(3000 / 3300)
    const beaten = { ...emptyData(), runs: [run('2', 'prova', 10, 2990)] }
    expect(goalProgress(g, beaten, W)).toBe(1)
  })
  it('recorrencia: follows habit adherence, ignoring paused habits', () => {
    const d: JourneyData = {
      ...emptyData(),
      habits: [habit({ perPeriod: 1 }), habit({ id: 'p', paused: true })],
      checks: [{ id: 'c', habitId: 'h', date: '2027-01-04' }],
    }
    const weeks = monthsInWindow({ start: '2027-01-04', end: '2027-01-17' }).length
    expect(weeks).toBe(1)
    expect(
      goalProgress(goal({ tracking: 'recorrencia' }), d, { start: '2027-01-04', end: '2027-01-17' }),
    ).toBe(0.5)
  })
})

describe('overallProgress', () => {
  it('is the mean of area means, each area weighing the same; long-term goals are excluded', () => {
    const d: JourneyData = {
      ...emptyData(),
      areas: [area('a1'), area('a2', 1), area('a3', 2)],
      goals: [
        goal({ id: 'x1', areaId: 'a1', tracking: 'conclusao', status: 'concluida' }),
        goal({ id: 'x2', areaId: 'a1', tracking: 'conclusao' }),
        goal({ id: 'y1', areaId: 'a2', tracking: 'conclusao', status: 'concluida' }),
        goal({ id: 'z1', areaId: 'a2', tracking: 'conclusao', longTerm: true }),
      ],
    }
    // a1 = 0.5, a2 = 1 (long-term ignored), a3 has no goals and is ignored
    expect(overallProgress(d, cycle)).toBeCloseTo(0.75)
  })
  it('is 0 without goals', () => {
    expect(overallProgress({ ...emptyData(), areas: [area('a1')] }, cycle)).toBe(0)
  })
  it('ignores archived goals and goals from other cycles', () => {
    const d: JourneyData = {
      ...emptyData(),
      areas: [area('a1')],
      goals: [
        goal({ id: '1', tracking: 'conclusao', status: 'concluida' }),
        goal({ id: '2', tracking: 'conclusao', status: 'arquivada' }),
        goal({ id: '3', tracking: 'conclusao', cycleIds: ['other'] }),
      ],
    }
    expect(overallProgress(d, cycle)).toBe(1)
  })
})

describe('running', () => {
  it('computes and formats pace', () => {
    expect(paceSecPerKm(10, 3000)).toBe(300)
    expect(formatPace(300)).toBe('5:00 /km')
    expect(formatTime(3725)).toBe('1:02:05')
    expect(paceSecPerKm(0, 100)).toBe(0)
  })
  it('parses times', () => {
    expect(parseTime('50:30')).toBe(3030)
    expect(parseTime('1:02:05')).toBe(3725)
    expect(parseTime('abc')).toBeNull()
    expect(parseTime('10:75')).toBeNull()
  })
  it('personal record only comes from races', () => {
    const runs = [
      run('1', 'treino', 10, 2800),
      run('2', 'prova', 10, 3100),
      run('3', 'prova', 10, 3050),
      run('4', 'prova', 5, 1300),
    ]
    expect(personalRecord(runs, 10)?.id).toBe('3')
    expect(personalRecord([run('1', 'treino', 10, 2800)], 10)).toBeNull()
  })
  it('record history lists races that beat all earlier ones of the same distance', () => {
    const runs = [
      run('1', 'prova', 10, 3100, '2027-01-10'),
      run('2', 'prova', 10, 3200, '2027-02-10'),
      run('3', 'prova', 10, 3000, '2027-03-10'),
      run('4', 'treino', 10, 2000, '2027-04-10'),
    ]
    expect(recordHistory(runs).map((r) => r.id)).toEqual(['1', '3'])
  })
})

describe('habits', () => {
  const checks = (dates: string[]) => dates.map((date, i) => ({ id: String(i), habitId: 'h', date }))
  it('weekly adherence caps each week at the target', () => {
    const w = { start: '2027-01-04', end: '2027-01-17' } // two weeks Mon-Sun
    const c = checks(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-11'])
    // week1 capped at 3, week2 = 1 -> 4 of 6
    expect(habitAdherence(habit(), c, w)).toBeCloseTo(4 / 6)
  })
  it('counts one execution per day', () => {
    const w = { start: '2027-01-04', end: '2027-01-10' }
    expect(habitAdherence(habit({ perPeriod: 2 }), checks(['2027-01-04', '2027-01-04']), w)).toBe(0.5)
  })
  it('monthly habit uses month buckets', () => {
    const w = { start: '2027-01-01', end: '2027-02-28' }
    const h = habit({ period: 'mes', perPeriod: 2 })
    expect(habitAdherence(h, checks(['2027-01-03', '2027-01-20', '2027-02-02']), w)).toBe(0.75)
  })
  it('streak counts consecutive met weeks, ignoring an open current week', () => {
    const h = habit({ perPeriod: 1 })
    const c = checks(['2027-01-04', '2027-01-11', '2027-01-18'])
    expect(habitStreak(h, c, '2027-01-24')).toBe(3)
    expect(habitStreak(h, c, '2027-01-27')).toBe(3) // current week open, previous counted
    expect(habitStreak(h, c, '2027-02-03')).toBe(0)
  })
  it('weekStart is Monday', () => {
    expect(weekStart('2027-01-10')).toBe('2027-01-04') // Sunday
    expect(weekStart('2027-01-04')).toBe('2027-01-04')
  })
})

describe('finance', () => {
  it('separates planned from saved', () => {
    const cs = [
      {
        id: '1',
        goalId: null,
        month: '2027-01',
        amountCents: 15000_00,
        kind: 'regular' as const,
        status: 'realizado' as const,
        note: '',
      },
      {
        id: '2',
        goalId: null,
        month: '2027-02',
        amountCents: 15000_00,
        kind: 'regular' as const,
        status: 'planejado' as const,
        note: '',
      },
      {
        id: '3',
        goalId: null,
        month: '2027-12',
        amountCents: 6500_00,
        kind: 'decimo_terceiro' as const,
        status: 'planejado' as const,
        note: '',
      },
    ]
    const s = financeSummary(cs, W)
    expect(s.planned).toBe(36500_00)
    expect(s.saved).toBe(15000_00)
    expect(s.remaining).toBe(21500_00)
  })
  it('parses BRL input', () => {
    expect(parseBRL('1.234,56')).toBe(123456)
    expect(parseBRL('R$ 15000')).toBe(1500000)
    expect(parseBRL('12,5')).toBe(1250)
    expect(parseBRL('-5')).toBeNull()
    expect(parseBRL('abc')).toBeNull()
    expect(parseBRL('')).toBeNull()
  })
})
