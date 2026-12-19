'use client'

import { useMemo, useState } from 'react'
import { Button, Dropdown, Form } from 'react-bootstrap'
import { Archive, Copy, MoreVertical, Pencil, Plus, Trash2, CheckCircle2, PlusCircle } from 'lucide-react'
import { GoalDetail } from '@/components/GoalDetail'
import { GoalForm, TRACKING_LABEL } from '@/components/GoalForm'
import { ProgressForm } from '@/components/LogForm'
import { ConfirmDialog, Empty, PageHeader, ProgressBar } from '@/components/ui'
import { PRIORITY_CHIP, PRIORITY_LABEL, STATUS_LABEL, fmtDate, goalTargetText } from '@/components/format'
import { newId } from '@/data/api'
import { PACE_LABEL, cycleWindow, goalInsight, goalProgress, percent, type Goal, type Window } from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

export default function GoalsPage() {
  const { data, cycle, today, save, remove } = useJourney()
  const [editing, setEditing] = useState<Goal | 'new' | null>(null)
  const [logging, setLogging] = useState<Goal | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [sort, setSort] = useState<'padrao' | 'prioridade' | 'progresso' | 'prazo'>('padrao')
  const detail = data.goals.find((g) => g.id === detailId) ?? null
  const [deleting, setDeleting] = useState<Goal | null>(null)
  const [q, setQ] = useState('')
  const [area, setArea] = useState('')
  const [status, setStatus] = useState('ativa')
  const [scope, setScope] = useState<'ciclo' | 'longo' | 'todas'>('ciclo')

  const w: Window = cycle ? cycleWindow(cycle) : { start: '1900-01-01', end: '2999-12-31' }
  const goals = useMemo(
    () =>
      data.goals
        .filter((g) => (status ? g.status === status : true))
        .filter((g) => (area ? g.areaId === area : true))
        .filter((g) =>
          scope === 'longo'
            ? g.longTerm
            : scope === 'ciclo'
              ? !!cycle && g.cycleIds.includes(cycle.id) && !g.longTerm
              : true,
        )
        .filter((g) => g.title.toLowerCase().includes(q.toLowerCase())),
    [data.goals, status, area, scope, q, cycle],
  )
  const grouped = data.areas
    .filter((a) => !a.archived)
    .map((a) => ({ area: a, goals: goals.filter((g) => g.areaId === a.id) }))
    .filter((x) => x.goals.length > 0)

  const paceOf = (g: Goal) => goalInsight(g, data, w, today).pace
  const PRIO = { alta: 0, media: 1, baixa: 2 } as const
  const ordered = (gs: Goal[]) =>
    sort === 'padrao'
      ? gs
      : [...gs].sort((a, b) =>
          sort === 'prioridade'
            ? PRIO[a.priority] - PRIO[b.priority]
            : sort === 'progresso'
              ? goalProgress(a, data, w) - goalProgress(b, data, w)
              : (a.end ?? '9999').localeCompare(b.end ?? '9999'),
        )
  const duplicate = (g: Goal) =>
    save('goals', { ...g, id: newId(), title: `${g.title} (cópia)`, status: 'ativa' }, 'Meta duplicada.')
  const setStatusOf = (g: Goal, s: Goal['status']) =>
    save(
      'goals',
      { ...g, status: s },
      s === 'arquivada' ? 'Meta arquivada.' : s === 'concluida' ? 'Meta concluída.' : 'Meta atualizada.',
    )

  return (
    <>
      <PageHeader
        title="Minhas metas"
        subtitle="Crie, edite, arquive e acompanhe tudo por aqui."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus size={16} className="me-1" /> Nova meta
          </Button>
        }
      />

      <div className="surface mb-3">
        <div className="row g-2">
          <div className="col-md-4">
            <Form.Control
              aria-label="Buscar meta"
              placeholder="Buscar meta…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-3">
            <Form.Select aria-label="Filtrar por área" value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">Todas as áreas</option>
              {data.areas
                .filter((a) => !a.archived)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </Form.Select>
          </div>
          <div className="col-6 col-md-2">
            <Form.Select
              aria-label="Filtrar por situação"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">Todas</option>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Form.Select>
          </div>
          <div className="col-12 col-md-3">
            <Form.Select
              aria-label="Escopo"
              value={scope}
              onChange={(e) => setScope(e.target.value as typeof scope)}
            >
              <option value="ciclo">Do ciclo selecionado</option>
              <option value="longo">Longo prazo</option>
              <option value="todas">Todas</option>
            </Form.Select>
          </div>
          <div className="col-12 col-md-3">
            <Form.Select
              aria-label="Ordenar"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
            >
              <option value="padrao">Ordem padrão</option>
              <option value="prioridade">Maior prioridade</option>
              <option value="progresso">Menor progresso primeiro</option>
              <option value="prazo">Prazo mais próximo</option>
            </Form.Select>
          </div>
        </div>
      </div>

      {grouped.length === 0 && (
        <div className="surface">
          <Empty
            title="Nenhuma meta encontrada"
            hint="Ajuste os filtros ou crie sua primeira meta."
            action={<Button onClick={() => setEditing('new')}>Nova meta</Button>}
          />
        </div>
      )}

      {grouped.map(({ area: a, goals: gs }) => (
        <section key={a.id} className="mb-4" aria-label={a.name}>
          <h2 className="section-title d-flex align-items-center gap-2">
            <span className="dot" style={{ background: a.color }} /> {a.name}
          </h2>
          <div className="grid grid-2">
            {ordered(gs).map((g) => {
              const p = goalProgress(g, data, w)
              return (
                <article
                  key={g.id}
                  className="surface goal-card"
                  aria-label={g.title}
                  onClick={() => setDetailId(g.id)}
                >
                  <div className="d-flex align-items-start gap-2">
                    <div className="flex-grow-1 min-w-0">
                      <button
                        type="button"
                        className="row-title btn-reset"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDetailId(g.id)
                        }}
                        aria-label={`Abrir detalhes de ${g.title}`}
                      >
                        {g.title}
                      </button>
                      <div className="d-flex flex-wrap gap-1 mt-1">
                        <span className="chip primary">{goalTargetText(g)}</span>
                        <span className={`chip ${PRIORITY_CHIP[g.priority]}`}>
                          {PRIORITY_LABEL[g.priority]}
                        </span>
                        {g.longTerm && <span className="chip">Longo prazo</span>}
                        {g.status !== 'ativa' && (
                          <span className={`chip ${g.status === 'concluida' ? 'green' : ''}`}>
                            {STATUS_LABEL[g.status]}
                          </span>
                        )}
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Dropdown align="end">
                        <Dropdown.Toggle as="button" className="icon-btn" aria-label={`Ações de ${g.title}`}>
                          <MoreVertical size={18} />
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item onClick={() => setEditing(g)}>
                            <Pencil size={14} className="me-2" />
                            Editar
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => void duplicate(g)}>
                            <Copy size={14} className="me-2" />
                            Duplicar
                          </Dropdown.Item>
                          {g.status !== 'concluida' && (
                            <Dropdown.Item onClick={() => void setStatusOf(g, 'concluida')}>
                              <CheckCircle2 size={14} className="me-2" />
                              Marcar concluída
                            </Dropdown.Item>
                          )}
                          {g.status !== 'arquivada' && (
                            <Dropdown.Item onClick={() => void setStatusOf(g, 'arquivada')}>
                              <Archive size={14} className="me-2" />
                              Arquivar
                            </Dropdown.Item>
                          )}
                          {g.status === 'arquivada' && (
                            <Dropdown.Item onClick={() => void setStatusOf(g, 'ativa')}>
                              Reativar
                            </Dropdown.Item>
                          )}
                          <Dropdown.Divider />
                          <Dropdown.Item className="text-danger" onClick={() => setDeleting(g)}>
                            <Trash2 size={14} className="me-2" />
                            Excluir
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    </div>
                  </div>
                  {g.description && <p className="muted small clamp-2 mt-2 mb-0">{g.description}</p>}
                  <div className="d-flex align-items-center gap-3 mt-3">
                    <div className="flex-grow-1">
                      <ProgressBar value={p} label={g.title} />
                    </div>
                    <strong>{percent(p)}%</strong>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mt-2">
                    <span className="muted small">
                      {g.status === 'ativa' && paceOf(g) !== 'sem_prazo' && (
                        <span
                          className={`chip me-1 ${{ adiantada: 'green', no_ritmo: 'primary', atrasada: 'red', sem_prazo: '' }[paceOf(g)]}`}
                        >
                          {PACE_LABEL[paceOf(g)]}
                        </span>
                      )}
                      {TRACKING_LABEL[g.tracking].split(' (')[0]}
                      {g.end ? ` · até ${fmtDate(g.end)}` : ''}
                    </span>
                    {(g.tracking === 'quantidade' ||
                      g.tracking === 'frequencia' ||
                      g.tracking === 'financeiro') &&
                      g.status === 'ativa' && (
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          onClick={(e) => {
                            e.stopPropagation()
                            setLogging(g)
                          }}
                        >
                          <PlusCircle size={14} className="me-1" />
                          Registrar
                        </Button>
                      )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ))}

      {detail && (
        <GoalDetail
          goal={detail}
          onClose={() => setDetailId(null)}
          onEdit={() => {
            setDetailId(null)
            setEditing(detail)
          }}
          onLog={() => {
            setDetailId(null)
            setLogging(detail)
          }}
        />
      )}
      {editing && <GoalForm goal={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {logging && <ProgressForm goal={logging} onClose={() => setLogging(null)} />}
      <ConfirmDialog
        show={!!deleting}
        title="Excluir meta?"
        body={
          <>
            A meta <strong>{deleting?.title}</strong> será excluída. Os registros dela continuam, mas sem
            vínculo. Para só tirar de vista, prefira arquivar.
          </>
        }
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await remove('goals', deleting.id, 'Meta excluída.')
          setDeleting(null)
        }}
      />
    </>
  )
}
