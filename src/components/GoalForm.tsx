'use client'

import { useState } from 'react'
import { Form } from 'react-bootstrap'
import { blankGoal } from '@/data/example'
import {
  ALL_CONTRIBUTIONS_UNIT,
  formatBRL,
  formatTime,
  parseBRL,
  parseTime,
  type Goal,
  type Tracking,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'
import { CheckField, SelectField, TextField, toNum } from './fields'
import { FormModal } from './ui'

export const TRACKING_LABEL: Record<Tracking, string> = {
  quantidade: 'Quantidade (somar até um alvo)',
  financeiro: 'Financeiro (valor guardado)',
  frequencia: 'Frequência (nº de vezes)',
  conclusao: 'Conclusão (feito ou não)',
  performance: 'Performance (melhor marca)',
  recorrencia: 'Recorrência (hábito semanal/mensal)',
}

export function GoalForm({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const { data, cycle, save } = useJourney()
  const areas = data.areas.filter((a) => !a.archived)
  const initial = goal ?? blankGoal(areas[0]?.id ?? '', cycle ? [cycle.id] : [])
  const [g, setG] = useState<Goal>(initial)
  const [targetText, setTargetText] = useState(
    initial.tracking === 'financeiro'
      ? initial.target
        ? formatBRL(initial.target)
        : ''
      : String(initial.target || ''),
  )
  const [timeText, setTimeText] = useState(initial.targetTimeSec ? formatTime(initial.targetTimeSec) : '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof Goal>(k: K, v: Goal[K]) => setG((x) => ({ ...x, [k]: v }))

  const submit = async (): Promise<boolean> => {
    const e: Record<string, string> = {}
    if (!g.title.trim()) e.title = 'Dê um nome para a meta.'
    if (!g.areaId) e.areaId = 'Escolha uma área (crie uma em Configurações).'
    const next: Goal = { ...g, title: g.title.trim() }
    if (g.tracking === 'quantidade' || g.tracking === 'frequencia') {
      const n = toNum(targetText)
      if (!(n > 0)) e.target = 'Informe um alvo maior que zero.'
      next.target = n
    }
    if (g.tracking === 'financeiro') {
      const c = parseBRL(targetText)
      if (c === null || c <= 0) e.target = 'Informe um valor válido, ex.: 10.000,00.'
      next.target = c ?? 0
    }
    if (g.tracking === 'performance') {
      const t = parseTime(timeText)
      if (t === null || t <= 0) e.time = 'Use o formato mm:ss ou h:mm:ss.'
      next.targetTimeSec = t ?? 0
      if (!(g.distanceKm > 0)) e.distance = 'Informe a distância em km.'
    }
    if (g.tracking === 'recorrencia' && !(g.perPeriod >= 1)) e.perPeriod = 'Mínimo de 1 vez.'
    if (g.start && g.end && g.end < g.start) e.end = 'O fim não pode ser antes do início.'
    setErrors(e)
    if (Object.keys(e).length) return false
    return save('goals', next, goal ? 'Meta atualizada.' : 'Meta criada.')
  }

  return (
    <FormModal show title={goal ? 'Editar meta' : 'Nova meta'} onClose={onClose} onSubmit={submit} size="lg">
      <TextField
        id="g-title"
        label="Nome da meta"
        value={g.title}
        onChange={(v) => set('title', v)}
        error={errors.title}
      />
      <div className="row">
        <div className="col-md-6">
          <SelectField
            id="g-area"
            label="Área"
            value={g.areaId}
            onChange={(v) => set('areaId', v)}
            error={errors.areaId}
            options={areas.map((a) => ({ value: a.id, label: a.parentId ? `— ${a.name}` : a.name }))}
          />
        </div>
        <div className="col-md-6">
          <SelectField
            id="g-track"
            label="Tipo de acompanhamento"
            value={g.tracking}
            onChange={(v) => {
              set('tracking', v as Tracking)
              setTargetText('')
            }}
            options={(Object.keys(TRACKING_LABEL) as Tracking[]).map((t) => ({
              value: t,
              label: TRACKING_LABEL[t],
            }))}
          />
        </div>
      </div>

      {g.tracking === 'financeiro' && (
        <CheckField
          id="g-all"
          label="Somar todos os aportes realizados do período (meta total do ano)"
          checked={g.unit === ALL_CONTRIBUTIONS_UNIT}
          onChange={(v) => set('unit', v ? ALL_CONTRIBUTIONS_UNIT : '')}
        />
      )}
      {(g.tracking === 'quantidade' || g.tracking === 'frequencia' || g.tracking === 'financeiro') && (
        <div className="row">
          <div className={g.tracking === 'financeiro' ? 'col-12' : 'col-md-6'}>
            <TextField
              id="g-target"
              label={g.tracking === 'financeiro' ? 'Valor alvo (R$)' : 'Alvo'}
              value={targetText}
              onChange={setTargetText}
              error={errors.target}
              inputMode="decimal"
            />
          </div>
          {g.tracking !== 'financeiro' && (
            <div className="col-md-6">
              <TextField
                id="g-unit"
                label="Unidade"
                value={g.unit}
                onChange={(v) => set('unit', v)}
                placeholder="km, livros, vezes…"
              />
            </div>
          )}
        </div>
      )}
      {g.tracking === 'performance' && (
        <div className="row">
          <div className="col-md-6">
            <TextField
              id="g-dist"
              label="Distância (km)"
              value={g.distanceKm ? String(g.distanceKm) : ''}
              onChange={(v) => set('distanceKm', toNum(v) || 0)}
              error={errors.distance}
              inputMode="decimal"
            />
          </div>
          <div className="col-md-6">
            <TextField
              id="g-time"
              label="Tempo alvo"
              value={timeText}
              onChange={setTimeText}
              placeholder="50:00"
              error={errors.time}
            />
          </div>
          <CheckField
            id="g-race"
            label="Só vale o resultado de prova (treino não conta)"
            checked={g.requiresRace}
            onChange={(v) => set('requiresRace', v)}
          />
        </div>
      )}
      {g.tracking === 'recorrencia' && (
        <div className="row">
          <div className="col-6">
            <TextField
              id="g-per"
              label="Vezes por período"
              value={String(g.perPeriod)}
              onChange={(v) => set('perPeriod', Math.floor(toNum(v)) || 0)}
              error={errors.perPeriod}
              inputMode="numeric"
            />
          </div>
          <div className="col-6">
            <SelectField
              id="g-period"
              label="Período"
              value={g.period}
              onChange={(v) => set('period', v as Goal['period'])}
              options={[
                { value: 'semana', label: 'Por semana' },
                { value: 'mes', label: 'Por mês' },
              ]}
            />
          </div>
          <p className="muted small">
            Crie o hábito vinculado em Atividades → Hábitos para registrar as execuções.
          </p>
        </div>
      )}

      <div className="row">
        <div className="col-md-4">
          <SelectField
            id="g-prio"
            label="Prioridade"
            value={g.priority}
            onChange={(v) => set('priority', v as Goal['priority'])}
            options={[
              { value: 'alta', label: 'Alta' },
              { value: 'media', label: 'Média' },
              { value: 'baixa', label: 'Baixa' },
            ]}
          />
        </div>
        <div className="col-md-4">
          <TextField
            id="g-start"
            type="date"
            label="Início (opcional)"
            value={g.start ?? ''}
            onChange={(v) => set('start', v || null)}
          />
        </div>
        <div className="col-md-4">
          <TextField
            id="g-end"
            type="date"
            label="Fim (opcional)"
            value={g.end ?? ''}
            onChange={(v) => set('end', v || null)}
            error={errors.end}
          />
        </div>
      </div>
      <SelectField
        id="g-status"
        label="Situação"
        value={g.status}
        onChange={(v) => set('status', v as Goal['status'])}
        options={[
          { value: 'ativa', label: 'Ativa' },
          { value: 'pausada', label: 'Pausada' },
          { value: 'concluida', label: 'Concluída' },
          { value: 'arquivada', label: 'Arquivada' },
        ]}
      />
      <CheckField
        id="g-long"
        label="Meta de longo prazo (não entra no progresso do ciclo anual)"
        checked={g.longTerm}
        onChange={(v) => set('longTerm', v)}
      />

      <Form.Group className="mb-3">
        <Form.Label>Ciclos</Form.Label>
        <div className="d-flex flex-wrap gap-3">
          {data.cycles
            .filter((c) => !c.archived)
            .map((c) => (
              <Form.Check
                key={c.id}
                id={`g-cycle-${c.id}`}
                type="checkbox"
                label={c.name}
                checked={g.cycleIds.includes(c.id)}
                onChange={(e) =>
                  set(
                    'cycleIds',
                    e.target.checked ? [...g.cycleIds, c.id] : g.cycleIds.filter((x) => x !== c.id),
                  )
                }
              />
            ))}
          {data.cycles.length === 0 && <span className="muted small">Crie um ciclo em Configurações.</span>}
        </div>
      </Form.Group>
      <TextField
        id="g-desc"
        as="textarea"
        rows={2}
        label="Descrição"
        value={g.description}
        onChange={(v) => set('description', v)}
      />
      <TextField
        id="g-notes"
        as="textarea"
        rows={2}
        label="Observações"
        value={g.notes}
        onChange={(v) => set('notes', v)}
      />
    </FormModal>
  )
}
