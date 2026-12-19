'use client'

import { useState } from 'react'
import { Button, Nav } from 'react-bootstrap'
import { Check, Flame, Pause, Pencil, Play, Plus, Trash2, Trophy } from 'lucide-react'
import { CheckField, SelectField, TextField, toNum } from '@/components/fields'
import { fmtDate } from '@/components/format'
import { ConfirmDialog, Empty, FormModal, PageHeader, ProgressBar } from '@/components/ui'
import { newId } from '@/data/api'
import {
  cycleWindow,
  formatPace,
  formatTime,
  habitAdherence,
  habitStreak,
  isDoneOn,
  paceSecPerKm,
  parseTime,
  personalRecord,
  percent,
  todayISO,
  weekStart,
  addDays,
  type Habit,
  type LogEntry,
  type Run,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

type Tab = 'registros' | 'habitos' | 'corridas'

export default function ActivitiesPage() {
  const [tab, setTab] = useState<Tab>('habitos')
  return (
    <>
      <PageHeader
        title="Atividades"
        subtitle="Registros, hábitos e corridas. Tudo pode ser corrigido depois."
      />
      <Nav variant="tabs" activeKey={tab} onSelect={(k) => setTab(k as Tab)} className="mb-3">
        <Nav.Item>
          <Nav.Link eventKey="habitos">Hábitos</Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link eventKey="corridas">Corridas</Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link eventKey="registros">Registros</Nav.Link>
        </Nav.Item>
      </Nav>
      {tab === 'habitos' && <Habits />}
      {tab === 'corridas' && <Runs />}
      {tab === 'registros' && <Logs />}
    </>
  )
}

/* ------------------------------------------------------------------ hábitos */

function Habits() {
  const { data, today, save, remove, cycle } = useJourney()
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Habit | null>(null)
  const w = cycle ? cycleWindow(cycle) : { start: addDays(today, -30), end: today }
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i))
  const DOW = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

  const toggle = async (h: Habit, date: string) => {
    const existing = data.checks.find((c) => c.habitId === h.id && c.date === date)
    if (existing) await remove('checks', existing.id, '')
    else await save('checks', { id: newId(), habitId: h.id, date }, 'Registrado.')
  }

  return (
    <>
      <div className="mb-3">
        <Button onClick={() => setEditing('new')}>
          <Plus size={16} className="me-1" />
          Novo hábito
        </Button>
      </div>
      <div className="surface">
        {data.habits.length === 0 && (
          <Empty
            title="Nenhum hábito"
            hint="Hábitos têm frequência semanal ou mensal e podem ser pausados."
          />
        )}
        {data.habits.map((h) => (
          <div className="row-item flex-wrap" key={h.id}>
            <div className="row-main" style={{ minWidth: 180 }}>
              <div className="row-title">
                {h.name} {h.paused && <span className="chip ms-1">Pausado</span>}
              </div>
              <div className="muted small">
                {h.perPeriod}x por {h.period === 'semana' ? 'semana' : 'mês'} · adesão no ciclo{' '}
                {percent(habitAdherence(h, data.checks, w))}%
              </div>
              <div className="mt-1">
                <ProgressBar small value={habitAdherence(h, data.checks, w)} label={`Adesão de ${h.name}`} />
              </div>
            </div>
            {habitStreak(h, data.checks, today) > 0 && (
              <span className="chip yellow">
                <Flame size={13} /> {habitStreak(h, data.checks, today)}
              </span>
            )}
            <div className="d-flex gap-1" role="group" aria-label={`Semana de ${h.name}`}>
              {weekDays.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  disabled={h.paused}
                  className={`check-btn${isDoneOn(h.id, d, data.checks) ? ' on' : ''}`}
                  style={{
                    width: 30,
                    height: 30,
                    fontSize: 11,
                    color: isDoneOn(h.id, d, data.checks) ? '#fff' : 'var(--muted)',
                    outline: d === today ? '2px solid var(--primary)' : undefined,
                  }}
                  aria-pressed={isDoneOn(h.id, d, data.checks)}
                  aria-label={`${h.name} em ${fmtDate(d)}`}
                  onClick={() => void toggle(h, d)}
                >
                  {isDoneOn(h.id, d, data.checks) ? <Check size={14} /> : DOW[i]}
                </button>
              ))}
            </div>
            <button
              className="icon-btn"
              aria-label={h.paused ? `Retomar ${h.name}` : `Pausar ${h.name}`}
              onClick={() =>
                void save(
                  'habits',
                  { ...h, paused: !h.paused },
                  h.paused ? 'Hábito retomado.' : 'Hábito pausado.',
                )
              }
            >
              {h.paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
            <button className="icon-btn" aria-label={`Editar ${h.name}`} onClick={() => setEditing(h)}>
              <Pencil size={17} />
            </button>
            <button
              className="icon-btn danger"
              aria-label={`Excluir ${h.name}`}
              onClick={() => setDeleting(h)}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
      {editing && <HabitForm habit={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        show={!!deleting}
        title="Excluir hábito?"
        body={
          <>
            O hábito <strong>{deleting?.name}</strong> e todas as execuções dele serão excluídos. Para só
            parar por um tempo, use pausar.
          </>
        }
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await remove('habits', deleting.id, 'Hábito excluído.')
          setDeleting(null)
        }}
      />
    </>
  )
}

function HabitForm({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const { data, save } = useJourney()
  const [h, setH] = useState<Habit>(
    habit ?? {
      id: newId(),
      goalId: null,
      areaId: null,
      name: '',
      period: 'semana',
      perPeriod: 3,
      paused: false,
    },
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const max = h.period === 'semana' ? 7 : 31
  const submit = async () => {
    const e: Record<string, string> = {}
    if (!h.name.trim()) e.name = 'Dê um nome ao hábito.'
    if (!(h.perPeriod >= 1 && h.perPeriod <= max)) e.per = `Entre 1 e ${max}.`
    setErrors(e)
    if (Object.keys(e).length) return false
    return save('habits', { ...h, name: h.name.trim() }, habit ? 'Hábito atualizado.' : 'Hábito criado.')
  }
  return (
    <FormModal show title={habit ? 'Editar hábito' : 'Novo hábito'} onClose={onClose} onSubmit={submit}>
      <TextField
        id="h-name"
        label="Nome"
        value={h.name}
        onChange={(v) => setH({ ...h, name: v })}
        error={errors.name}
      />
      <div className="row">
        <div className="col-6">
          <TextField
            id="h-per"
            label="Vezes"
            value={String(h.perPeriod)}
            onChange={(v) => setH({ ...h, perPeriod: Math.floor(toNum(v)) || 0 })}
            error={errors.per}
            inputMode="numeric"
          />
        </div>
        <div className="col-6">
          <SelectField
            id="h-period"
            label="Por"
            value={h.period}
            onChange={(v) => setH({ ...h, period: v as Habit['period'] })}
            options={[
              { value: 'semana', label: 'Semana' },
              { value: 'mes', label: 'Mês' },
            ]}
          />
        </div>
      </div>
      <SelectField
        id="h-goal"
        label="Meta vinculada (opcional)"
        value={h.goalId ?? ''}
        onChange={(v) => setH({ ...h, goalId: v || null })}
        options={[
          { value: '', label: 'Nenhuma' },
          ...data.goals
            .filter((g) => g.tracking === 'recorrencia' && g.status !== 'arquivada')
            .map((g) => ({ value: g.id, label: g.title })),
        ]}
      />
      <CheckField
        id="h-paused"
        label="Pausado"
        checked={h.paused}
        onChange={(v) => setH({ ...h, paused: v })}
      />
    </FormModal>
  )
}

/* ------------------------------------------------------------------ corridas */

function Runs() {
  const { data, save, remove } = useJourney()
  const [editing, setEditing] = useState<Run | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Run | null>(null)
  const runs = [...data.runs].sort((a, b) => b.date.localeCompare(a.date))
  const distances = [...new Set(data.runs.filter((r) => r.kind === 'prova').map((r) => r.distanceKm))].sort(
    (a, b) => a - b,
  )

  return (
    <>
      <div className="mb-3">
        <Button onClick={() => setEditing('new')}>
          <Plus size={16} className="me-1" />
          Nova corrida
        </Button>
      </div>
      {distances.length > 0 && (
        <div className="grid grid-4 mb-3">
          {distances.map((d) => {
            const pr = personalRecord(data.runs, d)!
            return (
              <div className="surface" key={d}>
                <div className="stat-label">
                  <Trophy size={13} className="me-1" />
                  RP {d} km
                </div>
                <div className="stat-value">{formatTime(pr.timeSec)}</div>
                <div className="muted small">
                  {formatPace(paceSecPerKm(pr.distanceKm, pr.timeSec))} · {pr.raceName || fmtDate(pr.date)}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <p className="muted small">
        Recorde pessoal (RP) só vale em prova. Treinos entram no volume e no ritmo, mas nunca no RP.
      </p>
      <div className="surface">
        {runs.length === 0 && <Empty title="Nenhuma corrida registrada" />}
        {runs.map((r) => (
          <div className="row-item" key={r.id}>
            <div className="row-main">
              <div className="row-title">
                {r.distanceKm.toString().replace('.', ',')} km em {formatTime(r.timeSec)}{' '}
                {r.kind === 'prova' ? (
                  <span className="chip yellow ms-1">Prova{r.raceName ? ` · ${r.raceName}` : ''}</span>
                ) : (
                  <span className="chip ms-1">Treino</span>
                )}
              </div>
              <div className="muted small">
                {fmtDate(r.date)} · ritmo {formatPace(paceSecPerKm(r.distanceKm, r.timeSec))}
              </div>
            </div>
            <button className="icon-btn" aria-label="Editar corrida" onClick={() => setEditing(r)}>
              <Pencil size={17} />
            </button>
            <button className="icon-btn danger" aria-label="Excluir corrida" onClick={() => setDeleting(r)}>
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
      {editing && <RunForm run={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        show={!!deleting}
        title="Excluir corrida?"
        body="Essa corrida sai do volume, do ritmo e dos recordes."
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await remove('runs', deleting.id, 'Corrida excluída.')
          setDeleting(null)
        }}
      />
    </>
  )
}

function RunForm({ run, onClose }: { run: Run | null; onClose: () => void }) {
  const { save } = useJourney()
  const [date, setDate] = useState(run?.date ?? todayISO())
  const [dist, setDist] = useState(run ? String(run.distanceKm) : '')
  const [time, setTime] = useState(run ? formatTime(run.timeSec) : '')
  const [kind, setKind] = useState<Run['kind']>(run?.kind ?? 'treino')
  const [race, setRace] = useState(run?.raceName ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submit = async () => {
    const e: Record<string, string> = {}
    const d = toNum(dist)
    const t = parseTime(time)
    if (!(d > 0)) e.dist = 'Informe a distância em km.'
    if (t === null || t <= 0) e.time = 'Use mm:ss ou h:mm:ss.'
    if (!date) e.date = 'Informe a data.'
    setErrors(e)
    if (Object.keys(e).length) return false
    return save(
      'runs',
      {
        id: run?.id ?? newId(),
        goalId: run?.goalId ?? null,
        date,
        distanceKm: d,
        timeSec: t!,
        kind,
        raceName: kind === 'prova' ? race.trim() : '',
      },
      run ? 'Corrida atualizada.' : 'Corrida registrada.',
    )
  }
  const pace = (() => {
    const d = toNum(dist)
    const t = parseTime(time)
    return d > 0 && t ? formatPace(paceSecPerKm(d, t)) : null
  })()
  return (
    <FormModal show title={run ? 'Editar corrida' : 'Nova corrida'} onClose={onClose} onSubmit={submit}>
      <TextField id="r-date" type="date" label="Data" value={date} onChange={setDate} error={errors.date} />
      <div className="row">
        <div className="col-6">
          <TextField
            id="r-dist"
            label="Distância (km)"
            value={dist}
            onChange={setDist}
            error={errors.dist}
            inputMode="decimal"
          />
        </div>
        <div className="col-6">
          <TextField
            id="r-time"
            label="Tempo"
            placeholder="50:00"
            value={time}
            onChange={setTime}
            error={errors.time}
          />
        </div>
      </div>
      {pace && (
        <p className="muted">
          Ritmo: <strong>{pace}</strong>
        </p>
      )}
      <SelectField
        id="r-kind"
        label="Tipo"
        value={kind}
        onChange={(v) => setKind(v as Run['kind'])}
        options={[
          { value: 'treino', label: 'Treino' },
          { value: 'prova', label: 'Prova (vale para RP)' },
        ]}
      />
      {kind === 'prova' && <TextField id="r-race" label="Nome da prova" value={race} onChange={setRace} />}
    </FormModal>
  )
}

/* ------------------------------------------------------------------ registros */

function Logs() {
  const { data, save, remove } = useJourney()
  const [editing, setEditing] = useState<LogEntry | 'new' | null>(null)
  const [deleting, setDeleting] = useState<LogEntry | null>(null)
  const logs = [...data.logs].sort((a, b) => b.date.localeCompare(a.date))
  const goalName = (id: string | null) => data.goals.find((g) => g.id === id)?.title
  return (
    <>
      <div className="mb-3">
        <Button onClick={() => setEditing('new')}>
          <Plus size={16} className="me-1" />
          Novo registro
        </Button>
      </div>
      <div className="surface">
        {logs.length === 0 && (
          <Empty
            title="Nenhum registro"
            hint="Registre treinos de força, estudos, leituras e qualquer progresso."
          />
        )}
        {logs.map((l) => (
          <div className="row-item" key={l.id}>
            <div className="row-main">
              <div className="row-title">
                {l.kind}
                {l.amount ? ` · ${l.amount}` : ''}
                {l.durationMin ? ` · ${l.durationMin} min` : ''}
              </div>
              <div className="muted small">
                {fmtDate(l.date)}
                {goalName(l.goalId) ? ` · ${goalName(l.goalId)}` : ''}
                {l.note ? ` · ${l.note}` : ''}
              </div>
            </div>
            <button className="icon-btn" aria-label="Editar registro" onClick={() => setEditing(l)}>
              <Pencil size={17} />
            </button>
            <button className="icon-btn danger" aria-label="Excluir registro" onClick={() => setDeleting(l)}>
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
      {editing && <LogEntryForm log={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        show={!!deleting}
        title="Excluir registro?"
        body="O progresso das metas vinculadas será recalculado."
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await remove('logs', deleting.id, 'Registro excluído.')
          setDeleting(null)
        }}
      />
    </>
  )
}

function LogEntryForm({ log, onClose }: { log: LogEntry | null; onClose: () => void }) {
  const { data, save } = useJourney()
  const [l, setL] = useState<LogEntry>(
    log ?? { id: newId(), goalId: null, date: todayISO(), kind: '', durationMin: 0, amount: 1, note: '' },
  )
  const [amount, setAmount] = useState(String(l.amount))
  const [dur, setDur] = useState(l.durationMin ? String(l.durationMin) : '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submit = async () => {
    const e: Record<string, string> = {}
    if (!l.kind.trim()) e.kind = 'Diga o que foi feito.'
    if (!l.date) e.date = 'Informe a data.'
    const a = toNum(amount)
    if (Number.isNaN(a)) e.amount = 'Número inválido.'
    const d = dur ? toNum(dur) : 0
    if (Number.isNaN(d)) e.dur = 'Número inválido.'
    setErrors(e)
    if (Object.keys(e).length) return false
    return save(
      'logs',
      { ...l, kind: l.kind.trim(), amount: a, durationMin: Math.round(d) },
      log ? 'Registro atualizado.' : 'Registro criado.',
    )
  }
  return (
    <FormModal show title={log ? 'Editar registro' : 'Novo registro'} onClose={onClose} onSubmit={submit}>
      <TextField
        id="l-kind"
        label="O que foi feito"
        value={l.kind}
        onChange={(v) => setL({ ...l, kind: v })}
        error={errors.kind}
        placeholder="Treino de força, leitura, estudo…"
      />
      <TextField
        id="l-date"
        type="date"
        label="Data"
        value={l.date}
        onChange={(v) => setL({ ...l, date: v })}
        error={errors.date}
      />
      <div className="row">
        <div className="col-6">
          <TextField
            id="l-amount"
            label="Quantidade"
            value={amount}
            onChange={setAmount}
            error={errors.amount}
            inputMode="decimal"
          />
        </div>
        <div className="col-6">
          <TextField
            id="l-dur"
            label="Duração (min)"
            value={dur}
            onChange={setDur}
            error={errors.dur}
            inputMode="numeric"
          />
        </div>
      </div>
      <SelectField
        id="l-goal"
        label="Meta (opcional)"
        value={l.goalId ?? ''}
        onChange={(v) => setL({ ...l, goalId: v || null })}
        options={[
          { value: '', label: 'Nenhuma' },
          ...data.goals
            .filter(
              (g) => g.status !== 'arquivada' && (g.tracking === 'quantidade' || g.tracking === 'frequencia'),
            )
            .map((g) => ({ value: g.id, label: g.title })),
        ]}
      />
      <TextField id="l-note" label="Observação" value={l.note} onChange={(v) => setL({ ...l, note: v })} />
    </FormModal>
  )
}
