'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from 'react-bootstrap'
import { Check, Flame, Sparkles, Target } from 'lucide-react'
import { ActivityItem, QuickAdd } from '@/components/activities'
import { Empty, PageHeader, ProgressBar, ProgressRing, Skeleton } from '@/components/ui'
import { newId } from '@/data/api'
import {
  areaProgress,
  cycleWindow,
  expectedProgress,
  financeSummary,
  formatBRL,
  goalProgress,
  goalsOfCycle,
  habitStreak,
  isDoneOn,
  overallProgress,
  sortActivities,
  percent,
  formatPace,
  paceSecPerKm,
  totalDistance,
  inWindow,
} from '@/domain'
import { useJourney } from '@/state/JourneyProvider'
import { fmtDate, goalTargetText } from '@/components/format'

export default function DashboardPage() {
  const router = useRouter()
  const { data, cycle, loading, error, today, save, remove, loadExample, localMode } = useJourney()

  if (loading)
    return (
      <div className="grid">
        <Skeleton height={180} />
        <Skeleton />
      </div>
    )
  if (error)
    return (
      <div className="surface" role="alert">
        <h2 className="h5">Não foi possível carregar seus dados</h2>
        <p className="muted mb-0">{error}</p>
      </div>
    )
  if (!cycle)
    return (
      <>
        <PageHeader
          title="Bem-vindo ao My Journey"
          subtitle="Comece criando um ciclo e suas áreas, ou carregue um exemplo editável."
        />
        <div className="surface">
          <Empty
            title="Nenhum ciclo ainda"
            hint="Um ciclo é o período que você quer acompanhar, como o ano de 2027."
            action={
              <div className="d-flex gap-2 justify-content-center flex-wrap">
                <Link href="/configuracoes" className="btn btn-primary">
                  Criar ciclo
                </Link>
                {localMode && (
                  <Button variant="outline-secondary" onClick={() => void loadExample()}>
                    <Sparkles size={16} className="me-1" /> Carregar exemplo
                  </Button>
                )}
              </div>
            }
          />
        </div>
      </>
    )

  const w = cycleWindow(cycle)
  const overall = overallProgress(data, cycle)
  const expected = expectedProgress(cycle, today)
  const areas = areaProgress(data, cycle)
  const goals = goalsOfCycle(data, cycle).filter((g) => g.status === 'ativa')
  const behind = goals
    .map((g) => ({ g, p: goalProgress(g, data, w) }))
    .filter((x) => x.p < 1)
    .sort((a, b) => a.p - b.p)
    .slice(0, 4)
  const habits = data.habits.filter((h) => !h.paused)
  const runs = data.runs.filter((r) => inWindow(r.date, w))
  const fin = financeSummary(data.contributions, w)
  const agenda = sortActivities(data.logs.filter((l) => l.status === 'planejada' && l.date <= today)).filter(
    (l) => l.date === today || l.date < today,
  )
  const todayDone = data.logs.filter((l) => l.status === 'realizada' && l.date === today)
  const diff = percent(overall) - percent(expected)

  const toggle = async (habitId: string) => {
    const existing = data.checks.find((c) => c.habitId === habitId && c.date === today)
    if (existing) await remove('checks', existing.id, '')
    else await save('checks', { id: newId(), habitId, date: today }, 'Hábito registrado.')
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${cycle.name} · ${fmtDate(cycle.start)} a ${fmtDate(cycle.end)}`}
      />

      <section className="hero mb-4" aria-label="Progresso geral">
        <ProgressRing value={overall} size={132} />
        <div className="flex-grow-1">
          <div className="stat-label" style={{ color: 'rgb(255 255 255 / 75%)' }}>
            Progresso geral do ciclo
          </div>
          <div className="stat-value">{percent(overall)}% concluído</div>
          <p className="muted mb-2">
            {diff >= 0
              ? `Você está ${diff} pontos à frente do ritmo esperado.`
              : `Você está ${Math.abs(diff)} pontos atrás do ritmo esperado.`}{' '}
            Esperado hoje: {percent(expected)}%.
          </p>
          <span className="chip" style={{ background: 'rgb(255 255 255 / 20%)', color: '#fff' }}>
            {goals.length} metas ativas
          </span>
        </div>
      </section>

      <section className="surface mb-4" aria-label="Agenda de hoje">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="section-title mb-0">Agenda de hoje</h2>
          <Link href="/calendario" className="small fw-semibold">
            Abrir calendário
          </Link>
        </div>
        {agenda.length === 0 && todayDone.length === 0 && (
          <p className="muted">Nada planejado para hoje. Registre ou planeje abaixo.</p>
        )}
        {agenda.map((l) => (
          <ActivityItem key={l.id} l={l} showDate={l.date < today} />
        ))}
        {todayDone.map((l) => (
          <ActivityItem key={l.id} l={l} />
        ))}
        <div className="mt-3">
          <QuickAdd date={today} onMore={() => router.push('/calendario')} />
        </div>
      </section>

      <div className="grid grid-2 mb-4">
        <section className="surface" aria-label="Progresso por área">
          <h2 className="section-title">Por área</h2>
          {areas.length === 0 && <Empty title="Sem áreas" hint="Crie áreas em Configurações." />}
          {areas.map((a) => (
            <div key={a.area.id} className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="d-flex align-items-center gap-2 fw-semibold">
                  <span className="dot" style={{ background: a.area.color }} /> {a.area.name}
                </span>
                <span className="muted small">
                  {a.goals.length === 0 ? 'sem metas' : `${percent(a.progress)}%`}
                </span>
              </div>
              <ProgressBar value={a.progress} label={a.area.name} />
            </div>
          ))}
        </section>

        <section className="surface" aria-label="Hábitos de hoje">
          <h2 className="section-title">Hábitos de hoje</h2>
          {habits.length === 0 && <Empty title="Nenhum hábito" hint="Crie hábitos em Atividades." />}
          {habits.map((h) => {
            const done = isDoneOn(h.id, today, data.checks)
            const streak = habitStreak(h, data.checks, today)
            return (
              <div className="row-item" key={h.id}>
                <button
                  className={`check-btn${done ? ' on' : ''}`}
                  onClick={() => void toggle(h.id)}
                  aria-pressed={done}
                  aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${h.name}`}
                >
                  <Check size={18} />
                </button>
                <div className="row-main">
                  <div className="row-title">{h.name}</div>
                  <div className="muted small">
                    {h.perPeriod}x por {h.period === 'semana' ? 'semana' : 'mês'}
                  </div>
                </div>
                {streak > 0 && (
                  <span className="chip yellow">
                    <Flame size={13} /> {streak}
                  </span>
                )}
              </div>
            )
          })}
        </section>
      </div>

      <div className="grid grid-3">
        <section className="surface" aria-label="Metas que precisam de atenção">
          <h2 className="section-title">Precisam de atenção</h2>
          {behind.length === 0 && <Empty title="Tudo em dia" hint="Nenhuma meta ativa pendente." />}
          {behind.map(({ g, p }) => (
            <div className="row-item" key={g.id}>
              <div className="row-main">
                <div className="row-title">{g.title}</div>
                <div className="muted small mb-1">{goalTargetText(g)}</div>
                <ProgressBar value={p} small label={g.title} />
              </div>
              <span className="chip primary">{percent(p)}%</span>
            </div>
          ))}
          <Link href="/metas" className="small fw-semibold d-inline-flex gap-1 mt-2">
            <Target size={14} /> Ver todas as metas
          </Link>
        </section>

        <section className="surface" aria-label="Corrida">
          <h2 className="section-title">Corrida no ciclo</h2>
          <div className="stat-value">{totalDistance(runs).toFixed(1).replace('.', ',')} km</div>
          <p className="muted">{runs.length} corridas</p>
          {runs.length > 0 && (
            <p className="mb-0 small">
              Último ritmo:{' '}
              <strong>{formatPace(paceSecPerKm(runs.at(-1)!.distanceKm, runs.at(-1)!.timeSec))}</strong>
            </p>
          )}
        </section>

        <section className="surface" aria-label="Financeiro">
          <h2 className="section-title">Financeiro</h2>
          <div className="stat-label">Guardado</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {formatBRL(fin.saved)}
          </div>
          <div className="muted small mb-2">
            Planejado {formatBRL(fin.planned)} · faltam {formatBRL(fin.remaining)}
          </div>
          <ProgressBar value={fin.progress} small label="Financeiro" />
        </section>
      </div>
    </>
  )
}
