import type { JourneyData } from '@/domain'

export type Collection = keyof JourneyData
export type Item<K extends Collection> = JourneyData[K][number]

/** Persistence boundary. Implemented by MemoryApi (local mode) and SupabaseApi. */
export interface Api {
  load(): Promise<JourneyData>
  upsert<K extends Collection>(collection: K, item: Item<K>): Promise<void>
  remove(collection: Collection, id: string): Promise<void>
  upsertMany<K extends Collection>(collection: K, items: Item<K>[]): Promise<void>
  removeMany(collection: Collection, ids: string[]): Promise<void>
}

export const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
