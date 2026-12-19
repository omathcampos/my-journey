'use client'

import { useState } from 'react'
import { Button } from 'react-bootstrap'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SelectField, TextField } from '@/components/fields'
import { ConfirmDialog, Empty, FormModal, PageHeader, ProgressBar } from '@/components/ui'
import { newId } from '@/data/api'
import {
  cycleWindow,
  financeSummary,
  formatBRL,
  monthLabel,
  monthlyFinance,
  parseBRL,
  todayISO,
  type Contribution,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

const KIND = { regular: 'Regular', decimo_terceiro: '13º salário', outro: 'Outro' } as const

export default function FinancePage() {
  const { data, cycle, save, remove } = useJourney()
  const [editing, setEditing] = useState<Contribution | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Contribution | null>(null)
  const w = cycle
    ? cycleWindow(cycle)
    : { start: `${new Date().getFullYear()}-01-01`, end: `${new Date().getFullYear()}-12-31` }
  const s = financeSummary(data.contributions, w)
  const series = monthlyFinance(data.contributions, w).map((m) => ({
    ...m,
    label: monthLabel(m.month),
    planned: m.cumulativePlanned / 100,
    saved: m.cumulativeSaved / 100,
  }))
  const list = data.contributions
    .filter((c) => c.month >= w.start.slice(0, 7) && c.month <= w.end.slice(0, 7))
    .sort((a, b) => a.month.localeCompare(b.month))

  return (
    <>
      <PageHeader
        title="Financeiro"
        subtitle="Planejado e guardado são coisas diferentes: só conta como guardado o que você marcar como realizado."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus size={16} className="me-1" />
            Novo aporte
          </Button>
        }
      />
      <div className="grid grid-3 mb-3">
        <div className="surface">
          <div className="stat-label">Planejado</div>
          <div className="stat-value">{formatBRL(s.planned)}</div>
        </div>
        <div className="surface">
          <div className="stat-label">Guardado</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {formatBRL(s.saved)}
          </div>
        </div>
        <div className="surface">
          <div className="stat-label">Falta guardar</div>
          <div className="stat-value" style={{ color: 'var(--highlight)' }}>
            {formatBRL(s.remaining)}
          </div>
          <div className="mt-2">
            <ProgressBar value={s.progress} label="Guardado sobre planejado" small />
          </div>
        </div>
      </div>
      <section className="surface mb-3" aria-label="Evolução acumulada">
        <h2 className="section-title">Evolução acumulada</h2>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <AreaChart data={series} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={56}
                tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
              />
              <Tooltip
                formatter={(v) => formatBRL(Number(v) * 100)}
                contentStyle={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="planned"
                name="Planejado"
                stroke="var(--highlight)"
                fill="var(--highlight-soft)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="saved"
                name="Guardado"
                stroke="var(--success)"
                fill="var(--success-soft)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="surface" aria-label="Aportes">
        <h2 className="section-title">Aportes</h2>
        {list.length === 0 && (
          <Empty
            title="Nenhum aporte no ciclo"
            hint="Cadastre os aportes planejados (inclusive o 13º) e marque como realizado quando guardar."
          />
        )}
        {list.map((c) => (
          <div className="row-item" key={c.id}>
            <button
              className={`check-btn${c.status === 'realizado' ? ' on' : ''}`}
              aria-pressed={c.status === 'realizado'}
              aria-label={c.status === 'realizado' ? 'Marcar como planejado' : 'Marcar como realizado'}
              onClick={() =>
                void save(
                  'contributions',
                  { ...c, status: c.status === 'realizado' ? 'planejado' : 'realizado' },
                  c.status === 'realizado' ? 'Voltou para planejado.' : 'Aporte realizado.',
                )
              }
            >
              <Check size={18} />
            </button>
            <div className="row-main">
              <div className="row-title">
                {formatBRL(c.amountCents)} <span className="chip ms-1">{KIND[c.kind]}</span>{' '}
                <span className={`chip ms-1 ${c.status === 'realizado' ? 'green' : 'yellow'}`}>
                  {c.status === 'realizado' ? 'Realizado' : 'Planejado'}
                </span>
              </div>
              <div className="muted small">
                {monthLabel(c.month)}
                {c.note ? ` · ${c.note}` : ''}
              </div>
            </div>
            <button className="icon-btn" aria-label="Editar aporte" onClick={() => setEditing(c)}>
              <Pencil size={17} />
            </button>
            <button className="icon-btn danger" aria-label="Excluir aporte" onClick={() => setDeleting(c)}>
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </section>
      {editing && (
        <ContributionForm c={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
      <ConfirmDialog
        show={!!deleting}
        title="Excluir aporte?"
        body={
          deleting ? `${formatBRL(deleting.amountCents)} de ${monthLabel(deleting.month)} será removido.` : ''
        }
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await remove('contributions', deleting.id, 'Aporte excluído.')
          setDeleting(null)
        }}
      />
    </>
  )
}

function ContributionForm({ c, onClose }: { c: Contribution | null; onClose: () => void }) {
  const { data, save } = useJourney()
  const [month, setMonth] = useState(c?.month ?? todayISO().slice(0, 7))
  const [value, setValue] = useState(c ? formatBRL(c.amountCents) : '')
  const [kind, setKind] = useState<Contribution['kind']>(c?.kind ?? 'regular')
  const [status, setStatus] = useState<Contribution['status']>(c?.status ?? 'planejado')
  const [goalId, setGoalId] = useState(c?.goalId ?? '')
  const [note, setNote] = useState(c?.note ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submit = async () => {
    const e: Record<string, string> = {}
    const cents = parseBRL(value)
    if (cents === null || cents <= 0) e.value = 'Informe um valor válido, ex.: 1.500,00.'
    if (!/^\d{4}-\d{2}$/.test(month)) e.month = 'Informe o mês.'
    setErrors(e)
    if (Object.keys(e).length) return false
    return save(
      'contributions',
      { id: c?.id ?? newId(), goalId: goalId || null, month, amountCents: cents!, kind, status, note },
      c ? 'Aporte atualizado.' : 'Aporte criado.',
    )
  }
  return (
    <FormModal show title={c ? 'Editar aporte' : 'Novo aporte'} onClose={onClose} onSubmit={submit}>
      <div className="row">
        <div className="col-6">
          <TextField
            id="c-month"
            type="month"
            label="Mês"
            value={month}
            onChange={setMonth}
            error={errors.month}
          />
        </div>
        <div className="col-6">
          <TextField
            id="c-value"
            label="Valor (R$)"
            value={value}
            onChange={setValue}
            error={errors.value}
            inputMode="decimal"
          />
        </div>
      </div>
      <div className="row">
        <div className="col-6">
          <SelectField
            id="c-kind"
            label="Tipo"
            value={kind}
            onChange={(v) => setKind(v as Contribution['kind'])}
            options={Object.entries(KIND).map(([value, label]) => ({ value, label }))}
          />
        </div>
        <div className="col-6">
          <SelectField
            id="c-status"
            label="Situação"
            value={status}
            onChange={(v) => setStatus(v as Contribution['status'])}
            options={[
              { value: 'planejado', label: 'Planejado' },
              { value: 'realizado', label: 'Realizado' },
            ]}
          />
        </div>
      </div>
      <SelectField
        id="c-goal"
        label="Meta financeira (opcional)"
        value={goalId}
        onChange={setGoalId}
        options={[
          { value: '', label: 'Nenhuma' },
          ...data.goals
            .filter((g) => g.tracking === 'financeiro')
            .map((g) => ({ value: g.id, label: g.title })),
        ]}
      />
      <TextField id="c-note" label="Observação" value={note} onChange={setNote} />
    </FormModal>
  )
}
