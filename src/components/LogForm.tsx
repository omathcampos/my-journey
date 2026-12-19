'use client'

import { useState } from 'react'
import { newId } from '@/data/api'
import { blankActivity, formatBRL, parseBRL, todayISO, type Goal } from '@/domain'
import { useJourney } from '@/state/JourneyProvider'
import { TextField, toNum } from './fields'
import { FormModal } from './ui'

/** Quick "register progress" for quantity/frequency/financial goals. */
export function ProgressForm({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const { save } = useJourney()
  const [date, setDate] = useState(todayISO())
  const [amount, setAmount] = useState(goal.tracking === 'frequencia' ? '1' : '')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const money = goal.tracking === 'financeiro'

  const submit = async () => {
    if (!date) return (setError('Informe a data.'), false)
    if (money) {
      const c = parseBRL(amount)
      if (c === null || c <= 0) return (setError('Informe um valor válido.'), false)
      return save(
        'contributions',
        {
          id: newId(),
          goalId: goal.id,
          month: date.slice(0, 7),
          amountCents: c,
          kind: 'regular',
          status: 'realizado',
          note,
        },
        'Aporte registrado.',
      )
    }
    const n = toNum(amount)
    if (!(n > 0)) return (setError('Informe uma quantidade maior que zero.'), false)
    return save(
      'logs',
      blankActivity(newId(), date, {
        goalId: goal.id,
        areaId: goal.areaId,
        title: goal.title,
        type: 'outro',
        status: 'realizada',
        amount: goal.tracking === 'frequencia' ? 1 : n,
        note,
      }),
      'Progresso registrado.',
    )
  }

  return (
    <FormModal
      show
      title={`Registrar: ${goal.title}`}
      onClose={onClose}
      onSubmit={submit}
      submitLabel="Registrar"
    >
      <TextField id="p-date" type="date" label="Data" value={date} onChange={setDate} />
      {goal.tracking !== 'frequencia' && (
        <TextField
          id="p-amount"
          label={money ? 'Valor (R$)' : `Quantidade${goal.unit ? ` (${goal.unit})` : ''}`}
          value={amount}
          onChange={setAmount}
          error={error}
          inputMode="decimal"
          hint={money ? `Meta: ${formatBRL(goal.target)}` : undefined}
        />
      )}
      {goal.tracking === 'frequencia' && error && <p className="text-danger">{error}</p>}
      <TextField id="p-note" label="Observação (opcional)" value={note} onChange={setNote} />
    </FormModal>
  )
}
