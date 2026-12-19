'use client'

import { useState } from 'react'
import { Button } from 'react-bootstrap'
import { Plus, Trash2, Trophy } from 'lucide-react'
import { SelectField, TextField } from '@/components/fields'
import { fmtDate } from '@/components/format'
import { ConfirmDialog, Empty, FormModal, PageHeader } from '@/components/ui'
import { newId } from '@/data/api'
import { timeline, todayISO, type Achievement } from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

export default function AchievementsPage() {
  const { data, today, save, remove } = useJourney()
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const items = timeline(data, today)
  const tone = { meta: 'green', recorde: '', marco: 'blue' } as const

  return (
    <>
      <PageHeader
        title="Conquistas"
        subtitle="Sua linha do tempo: recordes em prova, metas concluídas e marcos que você registrar."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} className="me-1" />
            Nova conquista
          </Button>
        }
      />
      <div className="surface">
        {items.length === 0 && (
          <Empty
            title="Sem conquistas ainda"
            hint="Conclua uma meta, bata um recorde em prova ou registre um marco."
          />
        )}
        <div className="timeline">
          {items.map((i) => (
            <div key={i.id} className={`tl-item ${tone[i.kind]}`}>
              <div className="d-flex align-items-start gap-2">
                <div className="flex-grow-1">
                  <div className="row-title">
                    <Trophy size={15} className="me-1" style={{ color: 'var(--highlight)' }} />
                    {i.title}
                  </div>
                  <div className="muted small">
                    {fmtDate(i.date)}
                    {i.auto ? ' · automática' : ''}
                  </div>
                </div>
                {!i.auto && (
                  <button
                    className="icon-btn danger"
                    aria-label={`Excluir ${i.title}`}
                    onClick={() => setDeleting(i.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      {adding && (
        <AchievementForm
          onClose={() => setAdding(false)}
          save={save}
          goals={data.goals.map((g) => ({ value: g.id, label: g.title }))}
        />
      )}
      <ConfirmDialog
        show={!!deleting}
        title="Excluir conquista?"
        body="Ela sai da linha do tempo."
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await remove('achievements', deleting, 'Conquista excluída.')
          setDeleting(null)
        }}
      />
    </>
  )
}

function AchievementForm({
  onClose,
  save,
  goals,
}: {
  onClose: () => void
  save: ReturnType<typeof useJourney>['save']
  goals: { value: string; label: string }[]
}) {
  const [a, setA] = useState<Achievement>({
    id: newId(),
    date: todayISO(),
    title: '',
    goalId: null,
    kind: 'marco',
  })
  const [error, setError] = useState<string | null>(null)
  return (
    <FormModal
      show
      title="Nova conquista"
      onClose={onClose}
      onSubmit={async () => {
        if (!a.title.trim()) return (setError('Dê um título.'), false)
        return save('achievements', { ...a, title: a.title.trim() }, 'Conquista registrada.')
      }}
    >
      <TextField
        id="a-title"
        label="Título"
        value={a.title}
        onChange={(v) => setA({ ...a, title: v })}
        error={error}
      />
      <TextField
        id="a-date"
        type="date"
        label="Data"
        value={a.date}
        onChange={(v) => setA({ ...a, date: v })}
      />
      <SelectField
        id="a-goal"
        label="Meta (opcional)"
        value={a.goalId ?? ''}
        onChange={(v) => setA({ ...a, goalId: v || null })}
        options={[{ value: '', label: 'Nenhuma' }, ...goals]}
      />
    </FormModal>
  )
}
