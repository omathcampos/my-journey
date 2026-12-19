import { blankActivity, emptyData, type Goal, type JourneyData } from '@/domain'
import { newId } from './api'

/**
 * Generic example content (no personal data) so a new account is not empty.
 * Everything here is a normal record: the user can edit, duplicate or delete it.
 */
export const AREA_PALETTE = ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0ea5e9', '#dc2626', '#64748b']

export function blankGoal(areaId: string, cycleIds: string[]): Goal {
  return {
    id: newId(),
    areaId,
    title: '',
    description: '',
    tracking: 'quantidade',
    priority: 'media',
    status: 'ativa',
    longTerm: false,
    start: null,
    end: null,
    target: 1,
    unit: '',
    perPeriod: 1,
    period: 'semana',
    distanceKm: 0,
    targetTimeSec: 0,
    requiresRace: false,
    notes: '',
    cycleIds,
  }
}

export function exampleData(year: number): JourneyData {
  const d = emptyData()
  const cycle = {
    id: newId(),
    name: String(year),
    kind: 'anual' as const,
    start: `${year}-01-01`,
    end: `${year}-12-31`,
    archived: false,
  }
  d.cycles.push(cycle)
  const names = ['Família e relacionamento', 'Esporte e saúde', 'Financeiro', 'Profissional', 'Espiritual']
  names.forEach((name, i) =>
    d.areas.push({
      id: newId(),
      name,
      color: AREA_PALETTE[i % AREA_PALETTE.length]!,
      order: i,
      parentId: null,
      archived: false,
    }),
  )
  const area = (name: string) => d.areas.find((a) => a.name === name)!.id
  const g = (areaName: string, p: Partial<Goal>) =>
    d.goals.push({ ...blankGoal(area(areaName), [cycle.id]), ...p })
  g('Família e relacionamento', {
    title: 'Encontros em família',
    tracking: 'frequencia',
    target: 24,
    unit: 'encontros',
  })
  g('Esporte e saúde', { title: 'Correr 500 km no ano', tracking: 'quantidade', target: 500, unit: 'km' })
  g('Esporte e saúde', {
    title: 'Treinar 3x por semana',
    tracking: 'recorrencia',
    perPeriod: 3,
    period: 'semana',
  })
  g('Esporte e saúde', {
    title: 'Baixar o tempo dos 10 km',
    tracking: 'performance',
    distanceKm: 10,
    targetTimeSec: 3000,
    requiresRace: true,
  })
  g('Financeiro', { title: 'Reserva do ano', tracking: 'financeiro', target: 10_000_00, unit: 'R$' })
  g('Profissional', { title: 'Concluir um curso', tracking: 'conclusao' })
  g('Espiritual', { title: 'Ler um livro por mês', tracking: 'quantidade', target: 12, unit: 'livros' })
  const t = new Date()
  const today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
  d.logs.push(
    blankActivity(newId(), today, {
      title: 'Devocional',
      type: 'devocional',
      status: 'planejada',
      time: '06:30',
      areaId: area('Espiritual'),
    }),
    blankActivity(newId(), today, {
      title: 'Musculação',
      type: 'treino',
      status: 'planejada',
      time: '18:00',
      areaId: area('Esporte e saúde'),
    }),
  )
  return d
}
