import type { SupabaseClient } from '@supabase/supabase-js'
import { emptyData, type JourneyData } from '@/domain'
import type { Api, Collection, Item } from './api'
import { mappers } from './mappers'

const fail = (error: { message: string } | null, what: string) => {
  if (error) throw new Error(`${what}: ${error.message}`)
}

export class SupabaseApi implements Api {
  constructor(private readonly db: SupabaseClient) {}

  async load(): Promise<JourneyData> {
    const data = emptyData()
    const cols = Object.keys(mappers) as Collection[]
    const results = await Promise.all(cols.map((c) => this.db.from(mappers[c].table).select('*')))
    cols.forEach((c, i) => {
      const res = results[i]!
      fail(res.error, `ler ${mappers[c].table}`)
      ;(data[c] as unknown[]) = (res.data ?? []).map((r) => mappers[c].fromRow(r as Record<string, unknown>))
    })
    const links = await this.db.from('journey_meta_ciclos').select('meta_id, ciclo_id')
    fail(links.error, 'ler journey_meta_ciclos')
    for (const l of links.data ?? []) {
      data.goals.find((g) => g.id === l.meta_id)?.cycleIds.push(String(l.ciclo_id))
    }
    return data
  }

  async upsert<K extends Collection>(collection: K, item: Item<K>): Promise<void> {
    const mp = mappers[collection]
    const { error } = await this.db.from(mp.table).upsert(mp.toRow(item as never))
    fail(error, `salvar ${mp.table}`)
    if (collection === 'goals') {
      const g = item as Item<'goals'>
      const del = await this.db.from('journey_meta_ciclos').delete().eq('meta_id', g.id)
      fail(del.error, 'atualizar ciclos da meta')
      if (g.cycleIds.length > 0) {
        const ins = await this.db
          .from('journey_meta_ciclos')
          .insert(g.cycleIds.map((ciclo_id) => ({ meta_id: g.id, ciclo_id })))
        fail(ins.error, 'atualizar ciclos da meta')
      }
    }
  }

  async remove(collection: Collection, id: string): Promise<void> {
    const { error } = await this.db.from(mappers[collection].table).delete().eq('id', id)
    fail(error, `excluir ${mappers[collection].table}`)
  }
}
