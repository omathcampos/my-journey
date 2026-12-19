import { describe, expect, it } from 'vitest'
import {
  activitiesOn,
  blankActivity,
  categoryOf,
  describeRecurrence,
  emptyData,
  expandRecurrence,
  filterActivities,
  overdue,
  sortActivities,
  MAX_OCCURRENCES,
} from '@/domain'

describe('expandRecurrence', () => {
  it('weekly on chosen weekdays, starting at the start date', () => {
    // 2027-01-04 is a Monday
    const r = expandRecurrence('2027-01-04', {
      frequency: 'semanal',
      weekdays: [0, 2, 4],
      every: 1,
      until: '2027-01-17',
    })
    expect(r).toEqual(['2027-01-04', '2027-01-06', '2027-01-08', '2027-01-11', '2027-01-13', '2027-01-15'])
  })
  it('weekly drops weekdays earlier than the start date', () => {
    const r = expandRecurrence('2027-01-06', {
      frequency: 'semanal',
      weekdays: [0, 2],
      every: 1,
      until: '2027-01-13',
    })
    expect(r).toEqual(['2027-01-06', '2027-01-11', '2027-01-13'])
  })
  it('weekly without weekdays uses the start weekday; every 2 weeks skips a week', () => {
    const r = expandRecurrence('2027-01-04', {
      frequency: 'semanal',
      weekdays: [],
      every: 2,
      until: '2027-02-01',
    })
    expect(r).toEqual(['2027-01-04', '2027-01-18', '2027-02-01'])
  })
  it('daily', () => {
    expect(
      expandRecurrence('2027-01-01', { frequency: 'diaria', weekdays: [], every: 1, until: '2027-01-03' }),
    ).toEqual(['2027-01-01', '2027-01-02', '2027-01-03'])
  })
  it('monthly keeps the day and clamps to the end of short months', () => {
    const r = expandRecurrence('2027-01-31', {
      frequency: 'mensal',
      weekdays: [],
      every: 1,
      until: '2027-04-30',
    })
    expect(r).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  })
  it('an end before the start gives just the start; output is capped', () => {
    expect(
      expandRecurrence('2027-01-10', { frequency: 'diaria', weekdays: [], every: 1, until: '2027-01-01' }),
    ).toEqual(['2027-01-10'])
    expect(
      expandRecurrence('2027-01-01', { frequency: 'diaria', weekdays: [], every: 1, until: '2040-01-01' }),
    ).toHaveLength(MAX_OCCURRENCES)
  })
  it('describes the rule in Portuguese', () => {
    expect(
      describeRecurrence({ frequency: 'semanal', weekdays: [0, 2], every: 1, until: '2027-12-31' }),
    ).toBe('Toda semana (seg, qua)')
    expect(describeRecurrence({ frequency: 'mensal', weekdays: [], every: 1, until: '2027-12-31' })).toBe(
      'Todo mês',
    )
  })
})

describe('activities', () => {
  const a = (id: string, date: string, p = {}) => blankActivity(id, date, { title: id, ...p })
  it('sorts by date, then time (no time last)', () => {
    const xs = sortActivities([
      a('c', '2027-01-02'),
      a('b', '2027-01-01', { time: '18:00' }),
      a('a', '2027-01-01', { time: '07:00' }),
      a('d', '2027-01-01'),
    ])
    expect(xs.map((x) => x.id)).toEqual(['a', 'b', 'd', 'c'])
  })
  it('filters by category, status, type and text', () => {
    const xs = [
      a('1', '2027-01-01', { areaId: 'x', status: 'planejada' }),
      a('2', '2027-01-01', { areaId: null, type: 'compromisso' }),
      a('3', '2027-01-01', { areaId: 'y', note: 'Pedras' }),
    ]
    expect(filterActivities(xs, { areaId: 'x' }).map((l) => l.id)).toEqual(['1'])
    expect(filterActivities(xs, { areaId: 'none' }).map((l) => l.id)).toEqual(['2'])
    expect(filterActivities(xs, { status: 'planejada' }).map((l) => l.id)).toEqual(['1'])
    expect(filterActivities(xs, { type: 'compromisso' }).map((l) => l.id)).toEqual(['2'])
    expect(filterActivities(xs, { text: 'pedr' }).map((l) => l.id)).toEqual(['3'])
  })
  it('lists a day, finds the category through the goal and reports overdue planned items', () => {
    const d = emptyData()
    d.areas.push({ id: 'ar', name: 'Esporte', color: '#000', order: 0, parentId: null, archived: false })
    d.goals.push({ id: 'g', areaId: 'ar' } as never)
    d.logs.push(
      a('1', '2027-01-05', { goalId: 'g' }),
      a('2', '2027-01-06'),
      a('3', '2027-01-01', { status: 'planejada' }),
    )
    expect(activitiesOn(d, '2027-01-05').map((l) => l.id)).toEqual(['1'])
    expect(categoryOf(d.logs[0]!, d)?.id).toBe('ar')
    expect(categoryOf(d.logs[1]!, d)).toBeNull()
    expect(overdue(d.logs, '2027-01-03').map((l) => l.id)).toEqual(['3'])
  })
})
