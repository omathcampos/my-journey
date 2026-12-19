import { describe, expect, it } from 'vitest'
import { MemoryApi } from '@/data/memoryApi'
import { exampleData } from '@/data/example'
import { mappers } from '@/data/mappers'
import type { Collection } from '@/data/api'
import { blankActivity, emptyData, overallProgress } from '@/domain'

describe('MemoryApi', () => {
  it('upserts, replaces and removes items', async () => {
    const api = new MemoryApi()
    const a = { id: 'a', name: 'Esporte', color: '#000000', order: 0, parentId: null, archived: false }
    await api.upsert('areas', a)
    await api.upsert('areas', { ...a, name: 'Saúde' })
    expect((await api.load()).areas).toHaveLength(1)
    expect((await api.load()).areas[0]?.name).toBe('Saúde')
    await api.remove('areas', 'a')
    expect((await api.load()).areas).toHaveLength(0)
  })

  it('deleting a goal unlinks its records instead of deleting them', async () => {
    const d = emptyData()
    d.logs.push(blankActivity('l', '2027-01-01', { goalId: 'g', title: 'x' }))
    d.contributions.push({
      id: 'c',
      goalId: 'g',
      month: '2027-01',
      amountCents: 1,
      kind: 'regular',
      status: 'realizado',
      note: '',
    })
    d.goals.push(exampleData(2027).goals[0]!)
    d.goals[0]!.id = 'g'
    const api = new MemoryApi(d)
    await api.remove('goals', 'g')
    const after = await api.load()
    expect(after.goals).toHaveLength(0)
    expect(after.logs[0]?.goalId).toBeNull()
    expect(after.contributions[0]?.goalId).toBeNull()
  })

  it('deleting a habit removes its executions', async () => {
    const d = emptyData()
    d.checks.push(
      { id: 'k', habitId: 'h', date: '2027-01-01' },
      { id: 'k2', habitId: 'other', date: '2027-01-01' },
    )
    const api = new MemoryApi(d)
    await api.remove('habits', 'h')
    expect((await api.load()).checks.map((c) => c.id)).toEqual(['k2'])
  })

  it('deleting an area removes subcategories and goals', async () => {
    const ex = exampleData(2027)
    const api = new MemoryApi(ex)
    const area = ex.areas[1]!
    await api.remove('areas', area.id)
    const after = await api.load()
    expect(after.goals.some((g) => g.areaId === area.id)).toBe(false)
  })
})

describe('example data', () => {
  it('has no personal data and starts at 0%', () => {
    const ex = exampleData(2027)
    expect(ex.areas.map((a) => a.name)).toEqual([
      'Família e relacionamento',
      'Esporte e saúde',
      'Financeiro',
      'Profissional',
      'Espiritual',
    ])
    expect(overallProgress(ex, ex.cycles[0]!)).toBe(0)
    expect(ex.goals.every((g) => g.cycleIds.includes(ex.cycles[0]!.id))).toBe(true)
  })
})

describe('row mappers', () => {
  it('round-trips every collection of the example data', () => {
    const ex = exampleData(2027)
    ex.runs.push({
      id: 'r',
      goalId: null,
      date: '2027-03-01',
      distanceKm: 10,
      timeSec: 3000,
      kind: 'prova',
      raceName: 'X',
    })
    ex.contributions.push({
      id: 'c',
      goalId: null,
      month: '2027-01',
      amountCents: 150000,
      kind: 'decimo_terceiro',
      status: 'realizado',
      note: 'n',
    })
    ex.reviews.push({
      id: 'v',
      month: '2027-01',
      wins: 'a',
      difficulties: 'b',
      learnings: 'c',
      adjustments: 'd',
      rating: 7,
    })
    ex.achievements.push({ id: 'ac', date: '2027-01-01', title: 't', goalId: null, kind: 'marco' })
    ex.logs.push(
      blankActivity('lg', '2027-01-02', {
        title: 'Força',
        durationMin: 40,
        time: '07:30',
        areaId: ex.areas[1]!.id,
        seriesId: 'aaaaaaaa-0000-0000-0000-000000000000',
        status: 'planejada',
        type: 'treino',
      }),
    )
    for (const c of Object.keys(ex) as Collection[]) {
      for (const item of ex[c]) {
        const row = mappers[c].toRow(item as never)
        const back = mappers[c].fromRow(row) as { cycleIds?: string[] }
        const expected = { ...(item as object) } as { cycleIds?: string[] }
        if (c === 'goals') delete expected.cycleIds // links live in journey_meta_ciclos
        if (c === 'goals') delete back.cycleIds
        expect(back, c).toEqual(expected)
      }
    }
  })
})
