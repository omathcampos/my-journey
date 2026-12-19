import type { Goal } from '@/domain'
import { formatBRL, formatTime } from '@/domain'

export const fmtDate = (iso: string): string => {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export const goalTargetText = (g: Goal): string => {
  switch (g.tracking) {
    case 'quantidade':
    case 'frequencia':
      return `${g.target} ${g.unit}`.trim()
    case 'financeiro':
      return formatBRL(g.target)
    case 'conclusao':
      return 'Concluir'
    case 'performance':
      return `${g.distanceKm} km em ${formatTime(g.targetTimeSec)}`
    case 'recorrencia':
      return `${g.perPeriod}x por ${g.period === 'semana' ? 'semana' : 'mês'}`
  }
}

export const PRIORITY_CHIP = { alta: 'red', media: 'yellow', baixa: '' } as const
export const PRIORITY_LABEL = { alta: 'Alta', media: 'Média', baixa: 'Baixa' } as const
export const STATUS_LABEL = {
  ativa: 'Ativa',
  pausada: 'Pausada',
  concluida: 'Concluída',
  arquivada: 'Arquivada',
} as const
