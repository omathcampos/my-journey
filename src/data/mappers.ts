import type { Collection } from './api'
import type { JourneyData } from '@/domain'

type Row = Record<string, unknown>
interface Mapper {
  table: string
  toRow: (x: never) => Row
  fromRow: (r: Row) => unknown
}

const n = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v))
const s = (v: unknown): string => (v === null || v === undefined ? '' : String(v))
const nn = (v: unknown): string | null => (v === null || v === undefined ? null : String(v))

type Of<K extends Collection> = JourneyData[K][number]
const m = <K extends Collection>(
  table: string,
  toRow: (x: Of<K>) => Row,
  fromRow: (r: Row) => Of<K>,
): Mapper => ({
  table,
  toRow: toRow as (x: never) => Row,
  fromRow,
})

export const mappers: Record<Collection, Mapper> = {
  areas: m<'areas'>(
    'journey_areas',
    (a) => ({
      id: a.id,
      nome: a.name,
      cor: a.color,
      ordem: a.order,
      parent_id: a.parentId,
      arquivada: a.archived,
    }),
    (r) => ({
      id: s(r.id),
      name: s(r.nome),
      color: s(r.cor),
      order: n(r.ordem),
      parentId: nn(r.parent_id),
      archived: Boolean(r.arquivada),
    }),
  ),
  cycles: m<'cycles'>(
    'journey_ciclos',
    (c) => ({
      id: c.id,
      nome: c.name,
      tipo: c.kind === 'anual' ? 'anual' : 'personalizado',
      inicio: c.start,
      fim: c.end,
      arquivado: c.archived,
    }),
    (r) => ({
      id: s(r.id),
      name: s(r.nome),
      kind: r.tipo === 'anual' ? 'anual' : 'personalizado',
      start: s(r.inicio),
      end: s(r.fim),
      archived: Boolean(r.arquivado),
    }),
  ),
  goals: m<'goals'>(
    'journey_metas',
    (g) => ({
      id: g.id,
      area_id: g.areaId,
      titulo: g.title,
      descricao: g.description,
      tipo_acompanhamento: g.tracking,
      prioridade: g.priority,
      status: g.status,
      longo_prazo: g.longTerm,
      data_inicio: g.start,
      data_fim: g.end,
      alvo: g.target,
      unidade: g.unit,
      por_periodo: g.perPeriod,
      periodo: g.period,
      distancia_km: g.distanceKm,
      alvo_tempo_seg: g.targetTimeSec,
      exige_prova: g.requiresRace,
      observacoes: g.notes,
    }),
    (r) => ({
      id: s(r.id),
      areaId: s(r.area_id),
      title: s(r.titulo),
      description: s(r.descricao),
      tracking: r.tipo_acompanhamento as never,
      priority: r.prioridade as never,
      status: r.status as never,
      longTerm: Boolean(r.longo_prazo),
      start: nn(r.data_inicio),
      end: nn(r.data_fim),
      target: n(r.alvo),
      unit: s(r.unidade),
      perPeriod: n(r.por_periodo) || 1,
      period: (r.periodo as never) ?? 'semana',
      distanceKm: n(r.distancia_km),
      targetTimeSec: n(r.alvo_tempo_seg),
      requiresRace: Boolean(r.exige_prova),
      notes: s(r.observacoes),
      cycleIds: [],
    }),
  ),
  logs: m<'logs'>(
    'journey_registros',
    (l) => ({
      id: l.id,
      meta_id: l.goalId,
      area_id: l.areaId,
      data: l.date,
      hora: l.time || null,
      titulo: l.title,
      tipo: l.type,
      status: l.status,
      duracao_min: l.durationMin,
      quantidade: l.amount,
      observacoes: l.note,
      serie_id: l.seriesId,
    }),
    (r) => ({
      id: s(r.id),
      goalId: nn(r.meta_id),
      areaId: nn(r.area_id),
      date: s(r.data),
      time: s(r.hora).slice(0, 5),
      title: s(r.titulo),
      type: (r.tipo as never) ?? 'outro',
      status: (r.status as never) ?? 'realizada',
      durationMin: n(r.duracao_min),
      amount: n(r.quantidade),
      note: s(r.observacoes),
      seriesId: nn(r.serie_id),
    }),
  ),
  runs: m<'runs'>(
    'journey_corridas',
    (x) => ({
      id: x.id,
      meta_id: x.goalId,
      data: x.date,
      distancia_km: x.distanceKm,
      tempo_seg: x.timeSec,
      tipo: x.kind,
      prova_nome: x.raceName,
    }),
    (r) => ({
      id: s(r.id),
      goalId: nn(r.meta_id),
      date: s(r.data),
      distanceKm: n(r.distancia_km),
      timeSec: n(r.tempo_seg),
      kind: r.tipo === 'prova' ? 'prova' : 'treino',
      raceName: s(r.prova_nome),
    }),
  ),
  habits: m<'habits'>(
    'journey_habitos',
    (h) => ({
      id: h.id,
      meta_id: h.goalId,
      area_id: h.areaId,
      nome: h.name,
      periodo: h.period,
      por_periodo: h.perPeriod,
      pausado: h.paused,
    }),
    (r) => ({
      id: s(r.id),
      goalId: nn(r.meta_id),
      areaId: nn(r.area_id),
      name: s(r.nome),
      period: r.periodo === 'mes' ? 'mes' : 'semana',
      perPeriod: n(r.por_periodo) || 1,
      paused: Boolean(r.pausado),
    }),
  ),
  checks: m<'checks'>(
    'journey_habito_execucoes',
    (c) => ({ id: c.id, habito_id: c.habitId, data: c.date }),
    (r) => ({ id: s(r.id), habitId: s(r.habito_id), date: s(r.data) }),
  ),
  contributions: m<'contributions'>(
    'journey_aportes',
    (c) => ({
      id: c.id,
      meta_id: c.goalId,
      mes: c.month,
      valor_centavos: c.amountCents,
      tipo: c.kind,
      situacao: c.status,
      observacoes: c.note,
    }),
    (r) => ({
      id: s(r.id),
      goalId: nn(r.meta_id),
      month: s(r.mes),
      amountCents: n(r.valor_centavos),
      kind: r.tipo as never,
      status: r.situacao === 'realizado' ? 'realizado' : 'planejado',
      note: s(r.observacoes),
    }),
  ),
  achievements: m<'achievements'>(
    'journey_conquistas',
    (a) => ({ id: a.id, meta_id: a.goalId, data: a.date, titulo: a.title, tipo: a.kind }),
    (r) => ({
      id: s(r.id),
      goalId: nn(r.meta_id),
      date: s(r.data),
      title: s(r.titulo),
      kind: r.tipo as never,
    }),
  ),
  reviews: m<'reviews'>(
    'journey_revisoes',
    (v) => ({
      id: v.id,
      mes: v.month,
      conquistas: v.wins,
      dificuldades: v.difficulties,
      aprendizados: v.learnings,
      ajustes: v.adjustments,
      nota: v.rating,
    }),
    (r) => ({
      id: s(r.id),
      month: s(r.mes),
      wins: s(r.conquistas),
      difficulties: s(r.dificuldades),
      learnings: s(r.aprendizados),
      adjustments: s(r.ajustes),
      rating: n(r.nota),
    }),
  ),
}
