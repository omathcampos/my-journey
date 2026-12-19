'use client'

import { useMemo, useState } from 'react'
import { Button, Form, Offcanvas } from 'react-bootstrap'
import { CalendarCheck, ChevronLeft, ChevronRight, Flag, Flame, Footprints, Plus } from 'lucide-react'
import { ActivityForm, ActivityItem, QuickAdd } from '@/components/activities'
import { fmtDate } from '@/components/format'
import { RunForm } from '@/components/RunForm'
import { Empty, PageHeader } from '@/components/ui'
import {
  STATUS_LABEL,
  TYPE_LABEL,
  activitiesOn,
  addDays,
  categoryOf,
  filterActivities,
  formatPace,
  formatTime,
  fromISO,
  overdue,
  paceSecPerKm,
  sortActivities,
  toISO,
  weekStart,
  type ActivityFilter,
  type ISODate,
  type JourneyData,
  type LogEntry,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

type View = 'mes' | 'semana' | 'dia'
const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]
const WD = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
const longDate = (d: ISODate) => {
  const wd = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][fromISO(d).getUTCDay()]
  return `${wd}, ${Number(d.slice(8))} de ${MONTHS[Number(d.slice(5, 7)) - 1]!.toLowerCase()}`
}

export default function CalendarPage() {
  const { data, today } = useJourney()
  const [tab, setTab] = useState<'agenda' | 'historico'>('agenda')
  const [view, setView] = useState<View>('mes')
  const [cursor, setCursor] = useState<ISODate>(today)
  const [panel, setPanel] = useState<ISODate | null>(null)
  const [adding, setAdding] = useState<ISODate | null>(null)
  const [filter, setFilter] = useState<ActivityFilter>({})
  const filtered = Boolean(filter.areaId || filter.type || filter.status || filter.text)
  const late = overdue(data.logs, today)

  const shift = (n: number) => {
    if (view === 'dia') return setCursor(addDays(cursor, n))
    if (view === 'semana') return setCursor(addDays(cursor, 7 * n))
    const d = fromISO(cursor.slice(0, 7) + '-01')
    d.setUTCMonth(d.getUTCMonth() + n)
    setCursor(toISO(d))
  }
  const title =
    view === 'mes'
      ? `${MONTHS[Number(cursor.slice(5, 7)) - 1]} ${cursor.slice(0, 4)}`
      : view === 'dia'
        ? longDate(cursor)
        : `${fmtDate(weekStart(cursor)).slice(0, 5)} a ${fmtDate(addDays(weekStart(cursor), 6)).slice(0, 5)}`

  const openDay = (d: ISODate) => {
    setCursor(d)
    if (view !== 'dia') setPanel(d)
  }

  return (
    <>
      <PageHeader
        title="Calendário"
        subtitle="Registre o que fez, planeje o que vem e acompanhe tudo em um só lugar."
        actions={
          <Button onClick={() => setAdding(cursor)}>
            <Plus size={16} className="me-1" />
            Adicionar atividade
          </Button>
        }
      />

      <div className="seg mb-3" role="tablist" aria-label="Seção">
        {(['agenda', 'historico'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? 'on' : ''}
            onClick={() => setTab(t)}
          >
            {t === 'agenda' ? 'Agenda' : 'Histórico'}
          </button>
        ))}
      </div>

      {late.length > 0 && tab === 'agenda' && (
        <div
          className="surface mb-3 d-flex align-items-center gap-3 flex-wrap"
          role="status"
          style={{ borderColor: 'var(--highlight)' }}
        >
          <span className="chip yellow">
            {late.length} atrasada{late.length > 1 ? 's' : ''}
          </span>
          <span className="flex-grow-1">
            Atividades planejadas que já passaram: conclua, reagende ou cancele.
          </span>
          <Button
            size="sm"
            variant="outline-secondary"
            onClick={() => {
              setTab('historico')
              setFilter({ status: 'planejada' })
            }}
          >
            Ver atrasadas
          </Button>
        </div>
      )}

      <Filters filter={filter} setFilter={setFilter} data={data} />

      {tab === 'agenda' ? (
        <>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
            <div className="d-flex align-items-center gap-1">
              <button className="icon-btn" aria-label="Anterior" onClick={() => shift(-1)}>
                <ChevronLeft size={20} />
              </button>
              <h2
                className="section-title mb-0"
                style={{ minWidth: 150, textAlign: 'center' }}
                aria-live="polite"
              >
                {title}
              </h2>
              <button className="icon-btn" aria-label="Próximo" onClick={() => shift(1)}>
                <ChevronRight size={20} />
              </button>
            </div>
            <Button size="sm" variant="outline-secondary" onClick={() => setCursor(today)}>
              Hoje
            </Button>
            <Form.Control
              type="date"
              aria-label="Ir para a data"
              value={cursor}
              onChange={(e) => e.target.value && setCursor(e.target.value)}
              style={{ width: 'auto' }}
              size="sm"
            />
            <div className="seg ms-auto" role="tablist" aria-label="Visualização">
              {(['mes', 'semana', 'dia'] as View[]).map((v) => (
                <button
                  key={v}
                  role="tab"
                  aria-selected={view === v}
                  className={view === v ? 'on' : ''}
                  onClick={() => setView(v)}
                >
                  {v === 'mes' ? 'Mês' : v === 'semana' ? 'Semana' : 'Dia'}
                </button>
              ))}
            </div>
          </div>

          {view === 'mes' && (
            <MonthGrid
              cursor={cursor}
              today={today}
              data={data}
              filter={filter}
              filtered={filtered}
              onPick={openDay}
            />
          )}
          {view === 'semana' && (
            <WeekGrid
              cursor={cursor}
              today={today}
              data={data}
              filter={filter}
              filtered={filtered}
              onPick={openDay}
            />
          )}
          {view === 'dia' && (
            <div className="surface">
              <DayAgenda date={cursor} filter={filter} filtered={filtered} onMore={() => setAdding(cursor)} />
            </div>
          )}
        </>
      ) : (
        <History filter={filter} />
      )}

      <Offcanvas show={panel !== null} onHide={() => setPanel(null)} placement="end" className="day-panel">
        <Offcanvas.Header closeButton>
          <Offcanvas.Title as="h2" className="h5">
            {panel ? longDate(panel) : ''}
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          {panel && (
            <DayAgenda date={panel} filter={filter} filtered={filtered} onMore={() => setAdding(panel)} />
          )}
        </Offcanvas.Body>
      </Offcanvas>
      {adding && <ActivityForm activity={null} date={adding} onClose={() => setAdding(null)} />}
    </>
  )
}

/* ------------------------------------------------------------------ filters */

function Filters({
  filter,
  setFilter,
  data,
}: {
  filter: ActivityFilter
  setFilter: (f: ActivityFilter) => void
  data: JourneyData
}) {
  const set = (p: Partial<ActivityFilter>) => setFilter({ ...filter, ...p })
  const any = Boolean(filter.areaId || filter.type || filter.status || filter.text)
  const [open, setOpen] = useState(false)
  return (
    <div className="surface mb-3">
      <button
        type="button"
        className="btn btn-outline-secondary w-100 d-md-none"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        Filtros{any ? ' (ativos)' : ''}
      </button>
      <div className={`row g-2 ${open ? 'mt-1' : 'd-none d-md-flex'}`}>
        <div className="col-12 col-md-3">
          <Form.Control
            aria-label="Buscar atividade"
            placeholder="Buscar…"
            value={filter.text ?? ''}
            onChange={(e) => set({ text: e.target.value })}
          />
        </div>
        <div className="col-6 col-md-3">
          <Form.Select
            aria-label="Filtrar por categoria"
            value={filter.areaId ?? ''}
            onChange={(e) => set({ areaId: e.target.value })}
          >
            <option value="">Todas as categorias</option>
            <option value="none">Sem categoria</option>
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
            aria-label="Filtrar por tipo"
            value={filter.type ?? ''}
            onChange={(e) => set({ type: e.target.value as ActivityFilter['type'] })}
          >
            <option value="">Todos os tipos</option>
            {Object.entries(TYPE_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-6 col-md-2">
          <Form.Select
            aria-label="Filtrar por situação"
            value={filter.status ?? ''}
            onChange={(e) => set({ status: e.target.value as ActivityFilter['status'] })}
          >
            <option value="">Todas as situações</option>
            {Object.entries(STATUS_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-6 col-md-2">
          {any && (
            <Button variant="outline-secondary" className="w-100" onClick={() => setFilter({})}>
              Limpar filtros
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ grids */

interface Mark {
  key: string
  text: string
  tone: 'plan' | 'done' | 'cancel' | 'run' | 'habit' | 'deadline'
}

function marksOf(data: JourneyData, d: ISODate, filter: ActivityFilter, filtered: boolean): Mark[] {
  const acts = sortActivities(
    filterActivities(
      data.logs.filter((l) => l.date === d),
      filter,
    ),
  ).map<Mark>((l) => ({
    key: l.id,
    text: `${l.time ? l.time + ' ' : ''}${l.title}`,
    tone: l.status === 'realizada' ? 'done' : l.status === 'cancelada' ? 'cancel' : 'plan',
  }))
  if (filtered) return acts
  const runs = data.runs
    .filter((r) => r.date === d)
    .map<Mark>((r) => ({
      key: r.id,
      text: `${r.kind === 'prova' ? 'Prova' : 'Corrida'} ${r.distanceKm} km`,
      tone: 'run',
    }))
  const habits = data.checks
    .filter((c) => c.date === d)
    .map<Mark>((c) => ({
      key: c.id,
      text: data.habits.find((h) => h.id === c.habitId)?.name ?? 'Hábito',
      tone: 'habit',
    }))
  const deadlines = data.goals
    .filter((g) => g.end === d && g.status !== 'arquivada')
    .map<Mark>((g) => ({ key: g.id, text: `Prazo: ${g.title}`, tone: 'deadline' }))
  return [...acts, ...runs, ...habits, ...deadlines]
}

function MonthGrid({
  cursor,
  today,
  data,
  filter,
  filtered,
  onPick,
}: {
  cursor: ISODate
  today: ISODate
  data: JourneyData
  filter: ActivityFilter
  filtered: boolean
  onPick: (d: ISODate) => void
}) {
  const ym = cursor.slice(0, 7)
  const days = useMemo(() => {
    const s = weekStart(`${ym}-01`)
    return Array.from({ length: 42 }, (_, i) => addDays(s, i))
  }, [ym])
  return (
    <div className="surface">
      <div className="cal mb-1">
        {WD.map((d) => (
          <div key={d} className="cal-head">
            {d}
          </div>
        ))}
      </div>
      <div className="cal" role="grid" aria-label="Mês">
        {days.map((d) => {
          const ev = marksOf(data, d, filter, filtered)
          return (
            <button
              key={d}
              type="button"
              role="gridcell"
              className={`cal-day${d === today ? ' today' : ''}${d === cursor ? ' sel' : ''}${d.slice(0, 7) !== ym ? ' off' : ''}`}
              onClick={() => onPick(d)}
              aria-label={`${fmtDate(d)}${ev.length ? `, ${ev.length} item${ev.length > 1 ? 's' : ''}` : ''}`}
            >
              <span className="num">{Number(d.slice(8))}</span>
              <span className="tags">
                {ev.slice(0, 2).map((e) => (
                  <span key={e.key} className={`tag ${e.tone}`}>
                    {e.text}
                  </span>
                ))}
              </span>
              {ev.length > 2 && <span className="more">+{ev.length - 2}</span>}
              <span className="dots">
                {ev.slice(0, 4).map((e) => (
                  <i key={e.key} className={`d ${e.tone}`} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <Legend />
    </div>
  )
}

function WeekGrid({
  cursor,
  today,
  data,
  filter,
  filtered,
  onPick,
}: {
  cursor: ISODate
  today: ISODate
  data: JourneyData
  filter: ActivityFilter
  filtered: boolean
  onPick: (d: ISODate) => void
}) {
  const start = weekStart(cursor)
  return (
    <div className="week">
      {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d, i) => {
        const ev = marksOf(data, d, filter, filtered)
        return (
          <button
            key={d}
            type="button"
            className={`week-day${d === today ? ' today' : ''}${d === cursor ? ' sel' : ''}`}
            onClick={() => onPick(d)}
            aria-label={`${longDate(d)}, ${ev.length} itens`}
          >
            <span className="wd-head">
              <span className="muted small text-uppercase">{WD[i]}</span>{' '}
              <strong>{Number(d.slice(8))}</strong>
            </span>
            <span className="wd-list">
              {ev.length === 0 && <span className="muted small">Livre</span>}
              {ev.map((e) => (
                <span key={e.key} className={`tag ${e.tone}`}>
                  {e.text}
                </span>
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Legend() {
  return (
    <div className="legend muted small mt-3">
      <span>
        <i className="d plan" /> Planejada
      </span>{' '}
      <span>
        <i className="d done" /> Realizada
      </span>{' '}
      <span>
        <i className="d cancel" /> Cancelada
      </span>
      <span>
        <i className="d run" /> Corrida
      </span>{' '}
      <span>
        <i className="d habit" /> Hábito
      </span>{' '}
      <span>
        <i className="d deadline" /> Prazo de meta
      </span>
    </div>
  )
}

/* ------------------------------------------------------------------ day */

function DayAgenda({
  date,
  filter,
  filtered,
  onMore,
}: {
  date: ISODate
  filter: ActivityFilter
  filtered: boolean
  onMore: () => void
}) {
  const { data, today } = useJourney()
  const [run, setRun] = useState(false)
  const acts = filterActivities(activitiesOn(data, date), filter)
  const runs = filtered ? [] : data.runs.filter((r) => r.date === date)
  const checks = filtered ? [] : data.checks.filter((c) => c.date === date)
  const deadlines = filtered ? [] : data.goals.filter((g) => g.end === date && g.status !== 'arquivada')
  const planned = acts.filter((a) => a.status === 'planejada').length
  const done = acts.filter((a) => a.status === 'realizada').length
  const empty = acts.length + runs.length + checks.length + deadlines.length === 0

  return (
    <div>
      <div className="d-flex gap-2 flex-wrap mb-3">
        <span className="chip">{date === today ? 'Hoje' : date > today ? 'Futuro' : 'Passado'}</span>
        {planned > 0 && (
          <span className="chip primary">
            {planned} planejada{planned > 1 ? 's' : ''}
          </span>
        )}
        {done > 0 && (
          <span className="chip green">
            {done} realizada{done > 1 ? 's' : ''}
          </span>
        )}
      </div>
      <QuickAdd date={date} onMore={onMore} />
      <div className="d-flex gap-2 my-3 flex-wrap">
        <Button size="sm" variant="outline-secondary" onClick={onMore}>
          <CalendarCheck size={15} className="me-1" />
          Atividade completa
        </Button>
        <Button size="sm" variant="outline-secondary" onClick={() => setRun(true)}>
          <Footprints size={15} className="me-1" />
          Registrar corrida
        </Button>
      </div>
      {empty && (
        <Empty title="Nada neste dia" hint="Use o cadastro rápido acima para registrar ou planejar." />
      )}
      {acts.map((l: LogEntry) => (
        <ActivityItem key={l.id} l={l} />
      ))}
      {runs.map((r) => (
        <div className="row-item" key={r.id}>
          <span className="chip primary">
            <Footprints size={13} />
          </span>
          <div className="row-main">
            <div className="row-title">
              {r.kind === 'prova' ? `Prova${r.raceName ? ` · ${r.raceName}` : ''}` : 'Corrida'}:{' '}
              {r.distanceKm} km em {formatTime(r.timeSec)}
            </div>
            <div className="muted small">
              Ritmo {formatPace(paceSecPerKm(r.distanceKm, r.timeSec))} · editar em Atividades → Corridas
            </div>
          </div>
        </div>
      ))}
      {checks.map((c) => (
        <div className="row-item" key={c.id}>
          <span className="chip green">
            <Flame size={13} />
          </span>
          <div className="row-main">
            <div className="row-title">{data.habits.find((h) => h.id === c.habitId)?.name ?? 'Hábito'}</div>
            <div className="muted small">Hábito cumprido</div>
          </div>
        </div>
      ))}
      {deadlines.map((g) => (
        <div className="row-item" key={g.id}>
          <span className="chip yellow">
            <Flag size={13} />
          </span>
          <div className="row-main">
            <div className="row-title">Prazo da meta: {g.title}</div>
          </div>
        </div>
      ))}
      {run && <RunForm run={null} date={date} onClose={() => setRun(false)} />}
    </div>
  )
}

/* ------------------------------------------------------------------ history */

function History({ filter }: { filter: ActivityFilter }) {
  const { data, today } = useJourney()
  const list = sortActivities(filterActivities(data.logs, filter))
    .filter((l) => l.date <= today || filter.status === 'planejada')
    .reverse()
  const groups = new Map<string, LogEntry[]>()
  for (const l of list) groups.set(l.date.slice(0, 7), [...(groups.get(l.date.slice(0, 7)) ?? []), l])
  return (
    <div className="surface">
      {list.length === 0 && (
        <Empty
          title="Nenhuma atividade no histórico"
          hint="Atividades passadas aparecem aqui, com os filtros acima."
        />
      )}
      {[...groups.entries()].map(([ym, items]) => (
        <section key={ym} aria-label={ym}>
          <h2 className="section-title mt-2">
            {MONTHS[Number(ym.slice(5)) - 1]} {ym.slice(0, 4)}{' '}
            <span className="muted fw-normal">· {items.length}</span>
          </h2>
          {items.map((l) => (
            <ActivityItem key={l.id} l={l} showDate />
          ))}
        </section>
      ))}
    </div>
  )
}
