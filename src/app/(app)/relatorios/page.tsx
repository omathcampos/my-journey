'use client'

import { useMemo, useState } from 'react'
import { Form, Nav } from 'react-bootstrap'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SelectField, TextField } from '@/components/fields'
import { Empty, PageHeader, ProgressBar } from '@/components/ui'
import { newId } from '@/data/api'
import { Button } from 'react-bootstrap'
import {
  cycleSummary,
  monthLabel,
  monthsInWindow,
  percent,
  cycleWindow,
  todayISO,
  type Review,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }
const axis = { fill: 'var(--muted)', fontSize: 12 }

export default function ReportsPage() {
  const [tab, setTab] = useState<'ciclos' | 'mensal' | 'revisao'>('ciclos')
  return (
    <>
      <PageHeader title="Relatórios" subtitle="Compare ciclos, veja o ritmo mês a mês e faça sua revisão." />
      <Nav variant="tabs" activeKey={tab} onSelect={(k) => setTab(k as typeof tab)} className="mb-3">
        <Nav.Item>
          <Nav.Link eventKey="ciclos">Comparar ciclos</Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link eventKey="mensal">Mês a mês</Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link eventKey="revisao">Revisão mensal</Nav.Link>
        </Nav.Item>
      </Nav>
      {tab === 'ciclos' && <CycleComparison />}
      {tab === 'mensal' && <Monthly />}
      {tab === 'revisao' && <MonthlyReview />}
    </>
  )
}

function CycleComparison() {
  const { data, cycle } = useJourney()
  const all = data.cycles
  const [aId, setA] = useState(cycle?.id ?? '')
  const [bId, setB] = useState(all.find((c) => c.id !== cycle?.id)?.id ?? '')
  const A = all.find((c) => c.id === aId)
  const B = all.find((c) => c.id === bId)
  if (all.length === 0)
    return (
      <div className="surface">
        <Empty title="Sem ciclos" hint="Crie um ciclo em Configurações." />
      </div>
    )
  const sa = A ? cycleSummary(data, A) : null
  const sb = B ? cycleSummary(data, B) : null
  const names = [...new Set([...(sa?.areas ?? []), ...(sb?.areas ?? [])].map((a) => a.name))]
  const chart = names.map((n) => ({
    area: n,
    [A?.name ?? 'A']: percent(sa?.areas.find((a) => a.name === n)?.progress ?? 0),
    ...(B ? { [B.name]: percent(sb?.areas.find((a) => a.name === n)?.progress ?? 0) } : {}),
  }))
  const opts = all.map((c) => ({ value: c.id, label: c.name }))

  return (
    <>
      <div className="row">
        <div className="col-6">
          <SelectField id="cmp-a" label="Ciclo" value={aId} onChange={setA} options={opts} />
        </div>
        <div className="col-6">
          <SelectField
            id="cmp-b"
            label="Comparar com"
            value={bId}
            onChange={setB}
            options={[{ value: '', label: 'Nenhum' }, ...opts]}
          />
        </div>
      </div>
      <div className="grid grid-2 mb-3">
        {[sa, sb].map(
          (s, i) =>
            s && (
              <div className="surface" key={i}>
                <div className="stat-label">{s.cycle.name}</div>
                <div className="stat-value">{percent(s.overall)}%</div>
                <div className="muted small mb-2">
                  {s.goalsDone} de {s.goalsTotal} metas concluídas
                </div>
                <ProgressBar value={s.overall} label={`Progresso de ${s.cycle.name}`} />
              </div>
            ),
        )}
      </div>
      <section className="surface" aria-label="Comparação por área">
        <h2 className="section-title">Por área (%)</h2>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={chart} margin={{ left: 0, right: 8 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="area" tick={axis} axisLine={false} tickLine={false} interval={0} height={50} />
              <YAxis domain={[0, 100]} tick={axis} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={tip} />
              <Legend />
              {A && <Bar dataKey={A.name} fill="var(--primary)" radius={[6, 6, 0, 0]} />}
              {B && <Bar dataKey={B.name} fill="var(--highlight)" radius={[6, 6, 0, 0]} />}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  )
}

function Monthly() {
  const { data, cycle } = useJourney()
  const rows = useMemo(() => {
    if (!cycle) return []
    const w = cycleWindow(cycle)
    return monthsInWindow(w).map((m) => ({
      label: monthLabel(m),
      km:
        Math.round(data.runs.filter((r) => r.date.startsWith(m)).reduce((s, r) => s + r.distanceKm, 0) * 10) /
        10,
      habitos: data.checks.filter((c) => c.date.startsWith(m)).length,
      registros: data.logs.filter((l) => l.status === 'realizada' && l.date.startsWith(m)).length,
    }))
  }, [data, cycle])
  if (!cycle)
    return (
      <div className="surface">
        <Empty title="Sem ciclo selecionado" />
      </div>
    )
  return (
    <section className="surface" aria-label="Atividade mensal">
      <h2 className="section-title">Atividade por mês</h2>
      <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer>
          <BarChart data={rows}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
            <YAxis tick={axis} axisLine={false} tickLine={false} width={32} />
            <Tooltip contentStyle={tip} />
            <Legend />
            <Bar dataKey="km" name="Corrida (km)" fill="var(--primary)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="habitos" name="Hábitos" fill="var(--success)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="registros" name="Registros" fill="var(--highlight)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

function MonthlyReview() {
  const { data, save, remove } = useJourney()
  const [month, setMonth] = useState(todayISO().slice(0, 7))
  const existing = data.reviews.find((r) => r.month === month)
  return (
    <ReviewEditor
      key={month + (existing?.id ?? '')}
      month={month}
      setMonth={setMonth}
      existing={existing ?? null}
      save={save}
      remove={remove}
    />
  )
}

function ReviewEditor({
  month,
  setMonth,
  existing,
  save,
  remove,
}: {
  month: string
  setMonth: (m: string) => void
  existing: Review | null
  save: ReturnType<typeof useJourney>['save']
  remove: ReturnType<typeof useJourney>['remove']
}) {
  const [r, setR] = useState<Review>(
    existing ?? { id: newId(), month, wins: '', difficulties: '', learnings: '', adjustments: '', rating: 0 },
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const past = [...useJourney().data.reviews].sort((a, b) => b.month.localeCompare(a.month))
  return (
    <div className="grid grid-2">
      <form
        className="surface"
        onSubmit={async (e) => {
          e.preventDefault()
          if (r.rating < 0 || r.rating > 10) return setError('A nota vai de 0 a 10.')
          setError(null)
          setBusy(true)
          await save('reviews', { ...r, month }, 'Revisão salva.')
          setBusy(false)
        }}
        aria-label="Revisão do mês"
      >
        <TextField id="rv-month" type="month" label="Mês" value={month} onChange={(v) => v && setMonth(v)} />
        <TextField
          id="rv-wins"
          as="textarea"
          rows={2}
          label="O que deu certo"
          value={r.wins}
          onChange={(v) => setR({ ...r, wins: v })}
        />
        <TextField
          id="rv-diff"
          as="textarea"
          rows={2}
          label="O que foi difícil"
          value={r.difficulties}
          onChange={(v) => setR({ ...r, difficulties: v })}
        />
        <TextField
          id="rv-learn"
          as="textarea"
          rows={2}
          label="O que aprendi"
          value={r.learnings}
          onChange={(v) => setR({ ...r, learnings: v })}
        />
        <TextField
          id="rv-adj"
          as="textarea"
          rows={2}
          label="O que vou ajustar"
          value={r.adjustments}
          onChange={(v) => setR({ ...r, adjustments: v })}
        />
        <Form.Group className="mb-3" controlId="rv-rating">
          <Form.Label>Nota do mês: {r.rating}/10</Form.Label>
          <Form.Range
            min={0}
            max={10}
            value={r.rating}
            onChange={(e) => setR({ ...r, rating: Number(e.target.value) })}
          />
        </Form.Group>
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar revisão'}
        </Button>
      </form>
      <section className="surface" aria-label="Revisões anteriores">
        <h2 className="section-title">Revisões anteriores</h2>
        {past.length === 0 && <Empty title="Nenhuma revisão ainda" />}
        {past.map((p) => (
          <div className="row-item" key={p.id}>
            <div className="row-main">
              <button className="btn btn-link p-0 fw-semibold" onClick={() => setMonth(p.month)}>
                {monthLabel(p.month)}
              </button>
              <div className="muted small">
                Nota {p.rating}/10{p.wins ? ` · ${p.wins.slice(0, 60)}` : ''}
              </div>
            </div>
            <button
              className="btn btn-sm btn-outline-danger"
              onClick={() => {
                if (window.confirm('Excluir esta revisão?')) void remove('reviews', p.id, 'Revisão excluída.')
              }}
            >
              Excluir
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}
