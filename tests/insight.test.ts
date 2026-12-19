import { describe, expect, it } from 'vitest'
import { blankActivity, emptyData, goalInsight, paceOf, type Goal } from '@/domain'

const W = { start: '2027-01-01', end: '2027-12-31' }
const goal = (p: Partial<Goal>): Goal =>
  ({
    id: 'g',
    areaId: 'a',
    title: 't',
    description: '',
    tracking: 'quantidade',
    priority: 'media',
    status: 'ativa',
    longTerm: false,
    start: null,
    end: null,
    target: 100,
    unit: 'km',
    perPeriod: 1,
    period: 'semana',
    distanceKm: 0,
    targetTimeSec: 0,
    requiresRace: false,
    notes: '',
    cycleIds: [],
    ...p,
  }) as Goal

describe('pace', () => {
  it('compares progress with elapsed time with a 10 point tolerance', () => {
    expect(paceOf(0.6, 0.4, false)).toBe('adiantada')
    expect(paceOf(0.45, 0.5, false)).toBe('no_ritmo')
    expect(paceOf(0.1, 0.5, false)).toBe('atrasada')
    expect(paceOf(0.1, null, false)).toBe('sem_prazo')
    expect(paceOf(1, 0.2, true)).toBe('no_ritmo')
  })
})

describe('goalInsight', () => {
  it('quantity: done, remaining and elapsed share', () => {
    const d = {
      ...emptyData(),
      logs: [
        blankActivity('1', '2027-02-01', { goalId: 'g', amount: 30 }),
        blankActivity('2', '2027-02-02', { goalId: 'g', amount: 50, status: 'planejada' }),
      ],
    }
    const i = goalInsight(goal({}), d, W, '2027-07-02')
    expect(i.progress).toBeCloseTo(0.3)
    expect(i.elapsed).toBeCloseTo(0.5, 1)
    expect(i.pace).toBe('atrasada')
    expect(i.facts.find((f) => f.label === 'Falta')?.value).toBe('70 km')
  })
  it('performance: best race mark and the gap to the target', () => {
    const g = goal({ tracking: 'performance', distanceKm: 10, targetTimeSec: 3300, requiresRace: true })
    const d = {
      ...emptyData(),
      runs: [
        {
          id: 'a',
          goalId: null,
          date: '2027-03-01',
          distanceKm: 10,
          timeSec: 3000,
          kind: 'treino' as const,
          raceName: '',
        },
        {
          id: 'b',
          goalId: null,
          date: '2027-03-02',
          distanceKm: 10,
          timeSec: 3420,
          kind: 'prova' as const,
          raceName: '',
        },
      ],
    }
    const f = goalInsight(g, d, W, '2027-04-01').facts
    expect(f.find((x) => x.label === 'Melhor marca')?.value).toBe('57:00')
    expect(f.find((x) => x.label === 'Falta baixar')?.value).toBe('2:00')
  })
  it('uses the goal dates when set and handles empty history', () => {
    const i = goalInsight(
      goal({
        start: '2027-01-01',
        end: '2027-01-11',
        tracking: 'performance',
        distanceKm: 5,
        targetTimeSec: 1380,
      }),
      emptyData(),
      W,
      '2027-01-06',
    )
    expect(i.elapsed).toBeCloseTo(0.5)
    expect(i.facts.find((f) => f.label === 'Melhor marca')?.value).toBe('Ainda sem marca')
  })
})
