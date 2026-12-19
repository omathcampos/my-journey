'use client'

import { useState } from 'react'
import { Button, Dropdown, Form, Modal } from 'react-bootstrap'
import {
  Ban,
  CalendarClock,
  Check,
  Clock,
  MoreVertical,
  Pencil,
  Repeat,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { CheckField, SelectField, TextField, toNum } from '@/components/fields'
import { FormModal } from '@/components/ui'
import { newId } from '@/data/api'
import {
  STATUS_LABEL,
  TYPE_LABEL,
  blankActivity,
  categoryOf,
  describeRecurrence,
  expandRecurrence,
  todayISO,
  type ActivityStatus,
  type ActivityType,
  type Frequency,
  type ISODate,
  type LogEntry,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'
import { fmtDate } from './format'

const TYPES = Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))
const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

/** Default status for a new activity: future = planned, today or past = done. */
export const defaultStatus = (date: ISODate): ActivityStatus =>
  date > todayISO() ? 'planejada' : 'realizada'

/* ------------------------------------------------------------------ form */

export function ActivityForm({
  activity,
  date,
  onClose,
}: {
  activity: LogEntry | null
  date?: ISODate
  onClose: () => void
}) {
  const { data, today, save, saveMany } = useJourney()
  const startDate = activity?.date ?? date ?? today
  const [a, setA] = useState<LogEntry>(
    activity ?? blankActivity(newId(), startDate, { status: defaultStatus(startDate) }),
  )
  const [amount, setAmount] = useState(String(a.amount))
  const [dur, setDur] = useState(a.durationMin ? String(a.durationMin) : '')
  const [repeat, setRepeat] = useState(false)
  const [freq, setFreq] = useState<Frequency>('semanal')
  const [days, setDays] = useState<number[]>([])
  const [every, setEvery] = useState('1')
  const [until, setUntil] = useState(`${startDate.slice(0, 4)}-12-31`)
  const [scope, setScope] = useState<'one' | 'future'>('one')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof LogEntry>(k: K, v: LogEntry[K]) => setA((x) => ({ ...x, [k]: v }))

  const linkable = data.goals.filter(
    (g) => g.status !== 'arquivada' && (g.tracking === 'quantidade' || g.tracking === 'frequencia'),
  )
  const goal = data.goals.find((g) => g.id === a.goalId)
  const inSeries = !!activity?.seriesId
  const areas = data.areas.filter((x) => !x.archived)
  const rule = { frequency: freq, weekdays: days, every: Math.max(1, Math.floor(toNum(every)) || 1), until }

  const submit = async (): Promise<boolean> => {
    const e: Record<string, string> = {}
    if (!a.title.trim()) e.title = 'Diga o que é a atividade.'
    if (!a.date) e.date = 'Informe a data.'
    const amt = goal?.tracking === 'quantidade' ? toNum(amount) : 1
    if (Number.isNaN(amt)) e.amount = 'Número inválido.'
    const d = dur ? toNum(dur) : 0
    if (Number.isNaN(d)) e.dur = 'Número inválido.'
    if (a.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)) e.time = 'Horário inválido.'
    if (repeat && !activity && until < a.date) e.until = 'O fim da repetição não pode ser antes do início.'
    setErrors(e)
    if (Object.keys(e).length) return false
    const base: LogEntry = { ...a, title: a.title.trim(), amount: amt, durationMin: Math.round(d) }

    if (!activity && repeat) {
      const seriesId = newId()
      const items = expandRecurrence(base.date, rule).map((dt) => ({
        ...base,
        id: dt === base.date ? base.id : newId(),
        date: dt,
        seriesId,
        status: dt > today ? ('planejada' as const) : base.status,
      }))
      return saveMany('logs', items, `${items.length} atividades criadas.`)
    }
    if (activity && inSeries && scope === 'future') {
      const following = data.logs.filter((l) => l.seriesId === activity.seriesId && l.date > activity.date)
      const patch = (l: LogEntry): LogEntry => ({
        ...l,
        title: base.title,
        type: base.type,
        time: base.time,
        durationMin: base.durationMin,
        areaId: base.areaId,
        goalId: base.goalId,
        amount: base.amount,
        note: base.note,
      })
      return saveMany(
        'logs',
        [base, ...following.map(patch)],
        `${1 + following.length} atividades atualizadas.`,
      )
    }
    return save(
      'logs',
      base,
      activity
        ? 'Atividade atualizada.'
        : a.status === 'planejada'
          ? 'Atividade planejada.'
          : 'Atividade registrada.',
    )
  }

  return (
    <FormModal
      show
      title={activity ? 'Editar atividade' : 'Nova atividade'}
      onClose={onClose}
      onSubmit={submit}
      size="lg"
      submitLabel={repeat && !activity ? 'Criar série' : 'Salvar'}
    >
      <TextField
        id="a-title"
        label="O que é"
        value={a.title}
        onChange={(v) => set('title', v)}
        error={errors.title}
        placeholder="Musculação, devocional, jantar com amigos…"
      />
      <div className="row">
        <div className="col-md-4">
          <SelectField
            id="a-type"
            label="Tipo"
            value={a.type}
            onChange={(v) => set('type', v as ActivityType)}
            options={TYPES}
          />
        </div>
        <div className="col-6 col-md-4">
          <TextField
            id="a-date"
            type="date"
            label="Data"
            value={a.date}
            onChange={(v) =>
              setA((x) => ({ ...x, date: v, status: activity ? x.status : v ? defaultStatus(v) : x.status }))
            }
            error={errors.date}
          />
        </div>
        <div className="col-6 col-md-4">
          <TextField
            id="a-time"
            type="time"
            label="Horário (opcional)"
            value={a.time}
            onChange={(v) => set('time', v)}
            error={errors.time}
          />
        </div>
      </div>
      <div className="row">
        <div className="col-md-4">
          <SelectField
            id="a-status"
            label="Situação"
            value={a.status}
            onChange={(v) => set('status', v as ActivityStatus)}
            options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))}
          />
        </div>
        <div className="col-6 col-md-4">
          <TextField
            id="a-dur"
            label="Duração (min)"
            value={dur}
            onChange={setDur}
            error={errors.dur}
            inputMode="numeric"
          />
        </div>
        <div className="col-6 col-md-4">
          <SelectField
            id="a-area"
            label="Categoria"
            value={a.areaId ?? ''}
            onChange={(v) => set('areaId', v || null)}
            options={[
              { value: '', label: goal ? 'Da meta' : 'Sem categoria' },
              ...areas.map((x) => ({ value: x.id, label: x.parentId ? `— ${x.name}` : x.name })),
            ]}
          />
        </div>
      </div>
      <SelectField
        id="a-goal"
        label="Meta vinculada (opcional)"
        value={a.goalId ?? ''}
        onChange={(v) => set('goalId', v || null)}
        options={[
          { value: '', label: 'Nenhuma: registrar sem meta' },
          ...linkable.map((g) => ({ value: g.id, label: g.title })),
        ]}
      />
      {goal?.tracking === 'quantidade' && (
        <TextField
          id="a-amount"
          label={`Quantidade${goal.unit ? ` (${goal.unit})` : ''}`}
          value={amount}
          onChange={setAmount}
          error={errors.amount}
          inputMode="decimal"
          hint="Conta para a meta quando a situação for Realizada."
        />
      )}
      {goal && goal.tracking !== 'quantidade' && (
        <p className="muted small">Conta como 1 ocorrência da meta quando estiver Realizada.</p>
      )}
      <TextField id="a-note" label="Observação" value={a.note} onChange={(v) => set('note', v)} />

      {!activity && (
        <div className="surface-2 p-3 rounded-3" style={{ background: 'var(--surface-2)' }}>
          <CheckField
            id="a-repeat"
            label={
              <span className="fw-semibold">
                <Repeat size={15} className="me-1" />
                Repetir
              </span>
            }
            checked={repeat}
            onChange={setRepeat}
          />
          {repeat && (
            <>
              <div className="row">
                <div className="col-6">
                  <SelectField
                    id="a-freq"
                    label="Frequência"
                    value={freq}
                    onChange={(v) => setFreq(v as Frequency)}
                    options={[
                      { value: 'diaria', label: 'Diária' },
                      { value: 'semanal', label: 'Semanal' },
                      { value: 'mensal', label: 'Mensal' },
                    ]}
                  />
                </div>
                <div className="col-6">
                  <TextField
                    id="a-every"
                    label="A cada"
                    value={every}
                    onChange={setEvery}
                    inputMode="numeric"
                    hint={freq === 'diaria' ? 'dias' : freq === 'semanal' ? 'semanas' : 'meses'}
                  />
                </div>
              </div>
              {freq === 'semanal' && (
                <div className="mb-3" role="group" aria-label="Dias da semana">
                  <div className="form-label">Dias da semana</div>
                  <div className="d-flex gap-1 flex-wrap">
                    {WEEKDAYS.map((n, i) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={days.includes(i)}
                        className={`btn btn-sm ${days.includes(i) ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setDays((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <TextField
                id="a-until"
                type="date"
                label="Repetir até"
                value={until}
                onChange={setUntil}
                error={errors.until}
              />
              <p className="muted small mb-0">
                {describeRecurrence(rule)} · {expandRecurrence(a.date, rule).length} ocorrências. Datas
                futuras ficam como planejadas.
              </p>
            </>
          )}
        </div>
      )}

      {activity && inSeries && (
        <Form.Group className="mt-3">
          <Form.Label>Esta atividade faz parte de uma série</Form.Label>
          <Form.Check
            type="radio"
            id="scope-one"
            name="scope"
            label="Alterar só esta"
            checked={scope === 'one'}
            onChange={() => setScope('one')}
          />
          <Form.Check
            type="radio"
            id="scope-future"
            name="scope"
            label="Alterar esta e as próximas (título, horário, categoria, meta, observação)"
            checked={scope === 'future'}
            onChange={() => setScope('future')}
          />
        </Form.Group>
      )}
    </FormModal>
  )
}

/* ------------------------------------------------------------------ item */

const STATUS_CHIP: Record<ActivityStatus, string> = {
  planejada: 'primary',
  realizada: 'green',
  cancelada: '',
}

export function ActivityItem({ l, showDate }: { l: LogEntry; showDate?: boolean }) {
  const { data, today, save, remove, removeMany } = useJourney()
  const [dialog, setDialog] = useState<'edit' | 'move' | 'delete' | null>(null)
  const cat = categoryOf(l, data)
  const goal = data.goals.find((g) => g.id === l.goalId)
  const late = l.status === 'planejada' && l.date < today
  const setStatus = (s: ActivityStatus, msg: string) => save('logs', { ...l, status: s }, msg)

  return (
    <div className="row-item" data-testid="activity" data-status={l.status}>
      <button
        className={`check-btn${l.status === 'realizada' ? ' on' : ''}`}
        disabled={l.status === 'cancelada'}
        aria-pressed={l.status === 'realizada'}
        aria-label={l.status === 'realizada' ? `Voltar ${l.title} para planejada` : `Concluir ${l.title}`}
        onClick={() =>
          void (l.status === 'realizada'
            ? setStatus('planejada', 'Voltou para planejada.')
            : setStatus('realizada', 'Atividade concluída.'))
        }
      >
        <Check size={18} />
      </button>
      <div className="row-main">
        <div
          className="row-title"
          style={l.status === 'cancelada' ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}
        >
          {l.title}
        </div>
        <div className="d-flex flex-wrap gap-1 mt-1 align-items-center">
          <span className={`chip ${STATUS_CHIP[l.status]}`}>{STATUS_LABEL[l.status]}</span>
          {late && <span className="chip red">Atrasada</span>}
          <span className="chip">{TYPE_LABEL[l.type]}</span>
          {l.time && (
            <span className="chip">
              <Clock size={12} /> {l.time}
            </span>
          )}
          {l.durationMin > 0 && <span className="chip">{l.durationMin} min</span>}
          {l.seriesId && (
            <span className="chip">
              <Repeat size={12} /> Série
            </span>
          )}
          {cat && (
            <span className="chip">
              <span className="dot" style={{ background: cat.color, width: 8, height: 8 }} /> {cat.name}
            </span>
          )}
          {goal && <span className="chip primary">{goal.title}</span>}
        </div>
        {(showDate || l.note) && (
          <div className="muted small mt-1">
            {showDate ? fmtDate(l.date) : ''}
            {showDate && l.note ? ' · ' : ''}
            {l.note}
          </div>
        )}
      </div>
      <Dropdown align="end">
        <Dropdown.Toggle as="button" className="icon-btn" aria-label={`Ações de ${l.title}`}>
          <MoreVertical size={18} />
        </Dropdown.Toggle>
        <Dropdown.Menu>
          <Dropdown.Item onClick={() => setDialog('edit')}>
            <Pencil size={14} className="me-2" />
            Editar
          </Dropdown.Item>
          <Dropdown.Item onClick={() => setDialog('move')}>
            <CalendarClock size={14} className="me-2" />
            Reagendar
          </Dropdown.Item>
          {l.status !== 'realizada' && l.status !== 'cancelada' && (
            <Dropdown.Item onClick={() => void setStatus('realizada', 'Atividade concluída.')}>
              <Check size={14} className="me-2" />
              Concluir
            </Dropdown.Item>
          )}
          {l.status !== 'cancelada' ? (
            <Dropdown.Item onClick={() => void setStatus('cancelada', 'Atividade cancelada.')}>
              <Ban size={14} className="me-2" />
              Cancelar
            </Dropdown.Item>
          ) : (
            <Dropdown.Item onClick={() => void setStatus('planejada', 'Atividade reaberta.')}>
              <RotateCcw size={14} className="me-2" />
              Reabrir
            </Dropdown.Item>
          )}
          <Dropdown.Divider />
          <Dropdown.Item className="text-danger" onClick={() => setDialog('delete')}>
            <Trash2 size={14} className="me-2" />
            Excluir
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
      {dialog === 'edit' && <ActivityForm activity={l} onClose={() => setDialog(null)} />}
      {dialog === 'move' && <RescheduleForm l={l} onClose={() => setDialog(null)} />}
      {dialog === 'delete' && (
        <DeleteActivity
          l={l}
          all={data.logs}
          onClose={() => setDialog(null)}
          onDelete={async (ids) => {
            await (ids.length === 1
              ? remove('logs', ids[0]!, 'Atividade excluída.')
              : removeMany('logs', ids, `${ids.length} atividades excluídas.`))
            setDialog(null)
          }}
        />
      )}
    </div>
  )
}

function RescheduleForm({ l, onClose }: { l: LogEntry; onClose: () => void }) {
  const { save } = useJourney()
  const [date, setDate] = useState(l.date)
  const [time, setTime] = useState(l.time)
  return (
    <FormModal
      show
      title={`Reagendar: ${l.title}`}
      onClose={onClose}
      submitLabel="Reagendar"
      onSubmit={async () => {
        if (!date) return false
        const status: ActivityStatus =
          l.status === 'cancelada'
            ? 'planejada'
            : l.status === 'realizada'
              ? l.status
              : date >= todayISO()
                ? 'planejada'
                : l.status
        return save('logs', { ...l, date, time, status }, 'Atividade reagendada.')
      }}
    >
      <TextField id="rs-date" type="date" label="Nova data" value={date} onChange={setDate} />
      <TextField id="rs-time" type="time" label="Horário (opcional)" value={time} onChange={setTime} />
    </FormModal>
  )
}

function DeleteActivity({
  l,
  all,
  onClose,
  onDelete,
}: {
  l: LogEntry
  all: LogEntry[]
  onClose: () => void
  onDelete: (ids: string[]) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const following = l.seriesId
    ? all.filter((x) => x.seriesId === l.seriesId && x.date > l.date).map((x) => x.id)
    : []
  const run = async (ids: string[]) => {
    setBusy(true)
    try {
      await onDelete(ids)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h2" className="h5">
          Excluir atividade?
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>
          <strong>{l.title}</strong> em {fmtDate(l.date)} será excluída e o progresso das metas é recalculado.
          Para manter o histórico, prefira cancelar.
        </p>
        {following.length > 0 && (
          <p className="muted mb-0">
            Ela faz parte de uma série com mais {following.length} ocorrências depois desta.
          </p>
        )}
      </Modal.Body>
      <Modal.Footer className="flex-wrap">
        <Button variant="outline-secondary" onClick={onClose}>
          Voltar
        </Button>
        {following.length > 0 && (
          <Button variant="outline-danger" disabled={busy} onClick={() => void run([l.id, ...following])}>
            Esta e as próximas
          </Button>
        )}
        <Button variant="danger" disabled={busy} onClick={() => void run([l.id])}>
          {following.length > 0 ? 'Só esta' : 'Excluir'}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

/* ------------------------------------------------------------------ quick add */

/** One-line quick add: title + type, Enter to save. Past/today = done, future = planned. */
export function QuickAdd({ date, onMore }: { date: ISODate; onMore: () => void }) {
  const { save } = useJourney()
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ActivityType>('treino')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    const ok = await save(
      'logs',
      blankActivity(newId(), date, { title: title.trim(), type, status: defaultStatus(date) }),
      date > todayISO() ? 'Atividade planejada.' : 'Atividade registrada.',
    )
    setBusy(false)
    if (ok) setTitle('')
  }
  return (
    <form onSubmit={submit} className="quick-add" aria-label="Cadastro rápido">
      <div className="d-flex gap-2">
        <Form.Control
          aria-label="Título da atividade"
          placeholder="Adicionar rápido… (Enter)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Button type="submit" disabled={busy || !title.trim()}>
          Adicionar
        </Button>
      </div>
      <div className="d-flex gap-1 flex-wrap mt-2 align-items-center">
        {(['treino', 'compromisso', 'devocional', 'estudo', 'encontro', 'outro'] as ActivityType[]).map(
          (t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              className={`chip btn-chip${type === t ? ' primary' : ''}`}
              onClick={() => setType(t)}
            >
              {TYPE_LABEL[t]}
            </button>
          ),
        )}
        <button type="button" className="btn btn-link btn-sm ms-auto" onClick={onMore}>
          Mais detalhes
        </button>
      </div>
    </form>
  )
}
