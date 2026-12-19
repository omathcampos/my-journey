'use client'

import { useState } from 'react'
import { SelectField, TextField, toNum } from '@/components/fields'
import { FormModal } from '@/components/ui'
import { newId } from '@/data/api'
import { formatPace, formatTime, paceSecPerKm, parseTime, todayISO, type Run } from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

export function RunForm({
  run,
  onClose,
  date: initialDate,
}: {
  run: Run | null
  onClose: () => void
  date?: string
}) {
  const { save } = useJourney()
  const [date, setDate] = useState(run?.date ?? initialDate ?? todayISO())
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
