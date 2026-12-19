'use client'

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import { addDays, fromISO, toISO, weekStart } from '@/domain'
import { useJourney } from '@/state/JourneyProvider'
import { fmtDate } from '@/components/format'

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

export default function CalendarPage() {
  const { data, today } = useJourney()
  const [ym, setYm] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState<string | null>(null)
  const [y, m] = ym.split('-').map(Number) as [number, number]
  const first = `${ym}-01`
  const days = useMemo(() => {
    const start = weekStart(first)
    return Array.from({ length: 42 }, (_, i) => addDays(start, i))
  }, [first])
  const shift = (n: number) => {
    const d = fromISO(first)
    d.setUTCMonth(d.getUTCMonth() + n)
    setYm(toISO(d).slice(0, 7))
    setSelected(null)
  }

  const eventsOf = (d: string) => {
    const ev: { text: string; kind: '' | 'y' | 'g' }[] = []
    data.logs.filter((l) => l.date === d).forEach((l) => ev.push({ text: l.kind, kind: '' }))
    data.runs
      .filter((r) => r.date === d)
      .forEach((r) =>
        ev.push({
          text: `${r.kind === 'prova' ? 'Prova' : 'Corrida'} ${r.distanceKm} km`,
          kind: r.kind === 'prova' ? 'y' : '',
        }),
      )
    data.checks
      .filter((c) => c.date === d)
      .forEach((c) =>
        ev.push({ text: data.habits.find((h) => h.id === c.habitId)?.name ?? 'Hábito', kind: 'g' }),
      )
    data.goals
      .filter((g) => g.end === d && g.status !== 'arquivada')
      .forEach((g) => ev.push({ text: `Prazo: ${g.title}`, kind: 'y' }))
    return ev
  }
  const sel = selected ? eventsOf(selected) : []

  return (
    <>
      <PageHeader title="Calendário" subtitle="Treinos, hábitos, provas e prazos das metas." />
      <div className="surface">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <button className="icon-btn" aria-label="Mês anterior" onClick={() => shift(-1)}>
            <ChevronLeft size={20} />
          </button>
          <h2 className="section-title mb-0">
            {MONTHS[m - 1]} {y}
          </h2>
          <button className="icon-btn" aria-label="Próximo mês" onClick={() => shift(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="cal mb-1">
          {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => (
            <div key={d} className="cal-head">
              {d}
            </div>
          ))}
        </div>
        <div className="cal">
          {days.map((d) => {
            const ev = eventsOf(d)
            return (
              <button
                key={d}
                type="button"
                className={`cal-day${d === today ? ' today' : ''}${d.slice(0, 7) !== ym ? ' off' : ''}`}
                onClick={() => setSelected(d)}
                aria-label={`${fmtDate(d)}${ev.length ? `, ${ev.length} eventos` : ''}`}
              >
                {Number(d.slice(8))}
                {ev.slice(0, 2).map((e, i) => (
                  <span key={i} className={`tag ${e.kind}`}>
                    {e.text}
                  </span>
                ))}
                {ev.length > 2 && (
                  <span className="muted" style={{ fontSize: 10 }}>
                    +{ev.length - 2}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
      {selected && (
        <div className="surface mt-3" aria-live="polite">
          <h2 className="section-title">{fmtDate(selected)}</h2>
          {sel.length === 0 ? (
            <p className="muted mb-0">Nada neste dia.</p>
          ) : (
            sel.map((e, i) => (
              <div key={i} className="row-item">
                {e.text}
              </div>
            ))
          )}
        </div>
      )}
    </>
  )
}
