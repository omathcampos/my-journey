import { emptyData, type JourneyData } from '@/domain'
import type { Api, Collection, Item } from './api'

/** Local mode: everything lives in memory (and a copy in sessionStorage so a reload keeps the demo). */
export class MemoryApi implements Api {
  private data: JourneyData

  constructor(initial: JourneyData = emptyData()) {
    this.data = structuredClone(initial)
  }

  async load(): Promise<JourneyData> {
    return structuredClone(this.data)
  }

  async upsert<K extends Collection>(collection: K, item: Item<K>): Promise<void> {
    const list = this.data[collection] as Item<K>[]
    const i = list.findIndex((x) => x.id === item.id)
    if (i >= 0) list[i] = structuredClone(item)
    else list.push(structuredClone(item))
  }

  async remove(collection: Collection, id: string): Promise<void> {
    const d = this.data
    ;(d[collection] as { id: string }[]) = (d[collection] as { id: string }[]).filter((x) => x.id !== id)
    // cascade, mirroring the database
    if (collection === 'goals') {
      const unlink = <T extends { goalId: string | null }>(xs: T[]): T[] =>
        xs.map((x) => (x.goalId === id ? { ...x, goalId: null } : x))
      d.logs = unlink(d.logs)
      d.runs = unlink(d.runs)
      d.habits = unlink(d.habits)
      d.contributions = unlink(d.contributions)
      d.achievements = unlink(d.achievements)
    }
    if (collection === 'habits') d.checks = d.checks.filter((c) => c.habitId !== id)
    if (collection === 'areas') {
      const gone = new Set(d.goals.filter((g) => g.areaId === id).map((g) => g.id))
      d.goals = d.goals.filter((g) => g.areaId !== id)
      d.areas = d.areas.filter((a) => a.parentId !== id)
      d.logs = d.logs.map((l) => ({
        ...l,
        goalId: l.goalId && gone.has(l.goalId) ? null : l.goalId,
        areaId: l.areaId === id ? null : l.areaId,
      }))
    }
  }

  async upsertMany<K extends Collection>(collection: K, items: Item<K>[]): Promise<void> {
    for (const item of items) await this.upsert(collection, item)
  }

  async removeMany(collection: Collection, ids: string[]): Promise<void> {
    for (const id of ids) await this.remove(collection, id)
  }
}
