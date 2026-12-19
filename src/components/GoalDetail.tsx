'use client'

import { Button, Offcanvas } from 'react-bootstrap'
import { Archive, CheckCircle2, Pencil, PlusCircle } from 'lucide-react'
import { ActivityItem } from '@/components/activities'
import { PRIORITY_CHIP, PRIORITY_LABEL, STATUS_LABEL, fmtDate } from '@/components/format'
import { TRACKING_LABEL } from '@/components/GoalForm'
import { ProgressBar, ProgressRing } from '@/components/ui'
import {
  PACE_LABEL,
  cycleWindow,
  formatBRL,
  formatPace,
  formatTime,
  goalInsight,
  paceSecPerKm,
  sortActivities,
  type Goal,
  type Window,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

const PACE_CHIP = { adiantada: 'green', no_ritmo: 'primary', atrasada: 'red', sem_prazo: '' } as const

export function GoalDetail({
  goal,
  onClose,
  onEdit,
  onLog,
}: {
  goal: Goal
  onClose: () => void
  onEdit: () => void
  onLog: () => void
}) {
  const { data, cycle, today, save } = useJourney()
  const w: Window = cycle ? cycleWindow(cycle) : { start: '1900-01-01', end: '2999-12-31' }
  const area = data.areas.find((a) => a.id === goal.areaId)
  const insight = goalInsight(goal, data, w, today)
  const habits = data.habits.filter((h) => h.goalId === goal.id)
  const acts = sortActivities(data.logs.filter((l) => l.goalId === goal.id))
    .reverse()
    .slice(0, 6)
  const runs = data.runs
    .filter(
      (r) =>
        r.goalId === goal.id ||
        (goal.tracking === 'performance' &&
          r.goalId === null &&
          Math.abs(r.distanceKm - goal.distanceKm) <= 0.05),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5)
  const contribs = data.contributions
    .filter((c) => c.goalId === goal.id)
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(0, 14)
  const cycles = data.cycles.filter((c) => goal.cycleIds.includes(c.id))
  const canLog = goal.status === 'ativa' && ['quantidade', 'frequencia', 'financeiro'].includes(goal.tracking)

  return (
    <Offcanvas show onHide={onClose} placement="end" className="day-panel goal-panel">
      <Offcanvas.Header closeButton>
        <Offcanvas.Title as="h2" className="h5">
          Detalhes da meta
        </Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body>
        <div className="d-flex align-items-center gap-3 mb-3">
          <ProgressRing
            value={insight.progress}
            size={92}
            stroke={10}
            color="var(--primary)"
            track="var(--surface-2)"
          />
          <div className="min-w-0">
            <h3 className="h5 mb-1" style={{ overflowWrap: 'anywhere' }}>
              {goal.title}
            </h3>
            <div className="d-flex flex-wrap gap-1">
              {area && (
                <span className="chip">
                  <span className="dot" style={{ background: area.color, width: 8, height: 8 }} /> {area.name}
                </span>
              )}
              <span className={`chip ${PRIORITY_CHIP[goal.priority]}`}>{PRIORITY_LABEL[goal.priority]}</span>
              {goal.status !== 'ativa' && (
                <span className={`chip ${goal.status === 'concluida' ? 'green' : ''}`}>
                  {STATUS_LABEL[goal.status]}
                </span>
              )}
              {goal.longTerm && <span className="chip">Longo prazo</span>}
              {goal.status === 'ativa' && (
                <span className={`chip ${PACE_CHIP[insight.pace]}`}>{PACE_LABEL[insight.pace]}</span>
              )}
            </div>
          </div>
        </div>

        {insight.elapsed !== null && (
          <div className="mb-3">
            <div className="d-flex justify-content-between small muted mb-1">
              <span>Tempo do período</span>
              <span>{Math.round(insight.elapsed * 100)}% decorrido</span>
            </div>
            <ProgressBar value={insight.elapsed} small label="Tempo decorrido" />
          </div>
        )}

        <div className="facts mb-3">
          {insight.facts.map((f) => (
            <div key={f.label}>
              <div className="stat-label">{f.label}</div>
              <div className="fw-bold">{f.value}</div>
            </div>
          ))}
        </div>

        <section className="mb-3" aria-label="Descrição">
          <h4 className="section-title">Descrição</h4>
          {goal.description ? (
            <p style={{ whiteSpace: 'pre-wrap' }}>{goal.description}</p>
          ) : (
            <p className="muted">Sem descrição. Use Editar para adicionar.</p>
          )}
          {goal.notes && (
            <>
              <h4 className="section-title">Observações</h4>
              <p style={{ whiteSpace: 'pre-wrap' }}>{goal.notes}</p>
            </>
          )}
        </section>

        <section className="mb-3" aria-label="Informações">
          <h4 className="section-title">Informações</h4>
          <div className="small">
            <div>
              <span className="muted">Acompanhamento:</span> {TRACKING_LABEL[goal.tracking]}
            </div>
            {(goal.start || goal.end) && (
              <div>
                <span className="muted">Período:</span> {goal.start ? fmtDate(goal.start) : '…'} a{' '}
                {goal.end ? fmtDate(goal.end) : '…'}
              </div>
            )}
            {cycles.length > 0 && (
              <div>
                <span className="muted">Ciclos:</span> {cycles.map((c) => c.name).join(', ')}
              </div>
            )}
          </div>
        </section>

        {habits.length > 0 && (
          <section className="mb-3" aria-label="Hábitos vinculados">
            <h4 className="section-title">Hábitos vinculados</h4>
            {habits.map((h) => (
              <div className="row-item" key={h.id}>
                <div className="row-main">
                  <div className="row-title">{h.name}</div>
                  <div className="muted small">
                    {h.perPeriod}x por {h.period === 'semana' ? 'semana' : 'mês'}
                    {h.paused ? ' · pausado' : ''}
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
        {runs.length > 0 && (
          <section className="mb-3" aria-label="Corridas">
            <h4 className="section-title">Corridas relacionadas</h4>
            {runs.map((r) => (
              <div className="row-item" key={r.id}>
                <div className="row-main">
                  <div className="row-title">
                    {r.distanceKm} km em {formatTime(r.timeSec)}{' '}
                    {r.kind === 'prova' && <span className="chip yellow ms-1">Prova</span>}
                  </div>
                  <div className="muted small">
                    {fmtDate(r.date)} · {formatPace(paceSecPerKm(r.distanceKm, r.timeSec))}
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
        {contribs.length > 0 && (
          <section className="mb-3" aria-label="Aportes">
            <h4 className="section-title">Aportes</h4>
            {contribs.map((c) => (
              <div className="row-item" key={c.id}>
                <div className="row-main">
                  <div className="row-title">{formatBRL(c.amountCents)}</div>
                  <div className="muted small">{c.month.split('-').reverse().join('/')}</div>
                </div>
                <span className={`chip ${c.status === 'realizado' ? 'green' : 'yellow'}`}>
                  {c.status === 'realizado' ? 'Realizado' : 'Planejado'}
                </span>
              </div>
            ))}
          </section>
        )}
        {acts.length > 0 && (
          <section className="mb-3" aria-label="Atividades">
            <h4 className="section-title">Atividades recentes</h4>
            {acts.map((l) => (
              <ActivityItem key={l.id} l={l} showDate />
            ))}
          </section>
        )}

        <div className="d-flex flex-wrap gap-2 sticky-actions">
          {canLog && (
            <Button onClick={onLog}>
              <PlusCircle size={16} className="me-1" />
              Registrar
            </Button>
          )}
          <Button variant="outline-secondary" onClick={onEdit}>
            <Pencil size={16} className="me-1" />
            Editar
          </Button>
          {goal.status !== 'concluida' && (
            <Button
              variant="outline-secondary"
              onClick={() => void save('goals', { ...goal, status: 'concluida' }, 'Meta concluída.')}
            >
              <CheckCircle2 size={16} className="me-1" />
              Concluir
            </Button>
          )}
          {goal.status !== 'arquivada' && (
            <Button
              variant="outline-secondary"
              onClick={() =>
                void save('goals', { ...goal, status: 'arquivada' }, 'Meta arquivada.').then(onClose)
              }
            >
              <Archive size={16} className="me-1" />
              Arquivar
            </Button>
          )}
        </div>
      </Offcanvas.Body>
    </Offcanvas>
  )
}
