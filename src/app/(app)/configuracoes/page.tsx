'use client'

import { useState } from 'react'
import { Button } from 'react-bootstrap'
import { Archive, Pencil, Plus, Sparkles, Trash2, Undo2 } from 'lucide-react'
import { SelectField, TextField } from '@/components/fields'
import { fmtDate } from '@/components/format'
import { ConfirmDialog, Empty, FormModal, PageHeader } from '@/components/ui'
import { newId } from '@/data/api'
import { AREA_PALETTE } from '@/data/example'
import type { Area, Cycle } from '@/domain'
import { useJourney } from '@/state/JourneyProvider'

export default function SettingsPage() {
  const { data, save, remove, loadExample, localMode } = useJourney()
  const [cycleEdit, setCycleEdit] = useState<Cycle | 'new' | null>(null)
  const [areaEdit, setAreaEdit] = useState<Area | 'new' | null>(null)
  const [delCycle, setDelCycle] = useState<Cycle | null>(null)
  const [delArea, setDelArea] = useState<Area | null>(null)
  const roots = data.areas.filter((a) => a.parentId === null).sort((a, b) => a.order - b.order)

  return (
    <>
      <PageHeader
        title="Configurações"
        subtitle="Ciclos, áreas e subcategorias. Nada aqui é fixo no código."
      />

      <section className="surface mb-3" aria-label="Ciclos">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="section-title mb-0">Ciclos</h2>
          <Button size="sm" onClick={() => setCycleEdit('new')}>
            <Plus size={15} className="me-1" />
            Novo ciclo
          </Button>
        </div>
        {data.cycles.length === 0 && (
          <Empty title="Nenhum ciclo" hint="Crie um ciclo anual ou um período personalizado." />
        )}
        {data.cycles.map((c) => (
          <div className="row-item" key={c.id}>
            <div className="row-main">
              <div className="row-title">
                {c.name} {c.archived && <span className="chip ms-1">Arquivado</span>}
              </div>
              <div className="muted small">
                {c.kind === 'anual' ? 'Anual' : 'Personalizado'} · {fmtDate(c.start)} a {fmtDate(c.end)}
              </div>
            </div>
            <button
              className="icon-btn"
              aria-label={c.archived ? `Reativar ${c.name}` : `Arquivar ${c.name}`}
              onClick={() =>
                void save(
                  'cycles',
                  { ...c, archived: !c.archived },
                  c.archived ? 'Ciclo reativado.' : 'Ciclo arquivado.',
                )
              }
            >
              {c.archived ? <Undo2 size={17} /> : <Archive size={17} />}
            </button>
            <button className="icon-btn" aria-label={`Editar ${c.name}`} onClick={() => setCycleEdit(c)}>
              <Pencil size={17} />
            </button>
            <button
              className="icon-btn danger"
              aria-label={`Excluir ${c.name}`}
              onClick={() => setDelCycle(c)}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </section>

      <section className="surface mb-3" aria-label="Áreas">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="section-title mb-0">Áreas e subcategorias</h2>
          <Button size="sm" onClick={() => setAreaEdit('new')}>
            <Plus size={15} className="me-1" />
            Nova área
          </Button>
        </div>
        {roots.length === 0 && <Empty title="Nenhuma área" />}
        {roots.map((a) => (
          <div key={a.id}>
            <AreaRow
              area={a}
              onEdit={() => setAreaEdit(a)}
              onDelete={() => setDelArea(a)}
              onArchive={() =>
                void save(
                  'areas',
                  { ...a, archived: !a.archived },
                  a.archived ? 'Área reativada.' : 'Área arquivada.',
                )
              }
            />
            {data.areas
              .filter((s) => s.parentId === a.id)
              .map((s) => (
                <div key={s.id} style={{ paddingLeft: 28 }}>
                  <AreaRow
                    area={s}
                    sub
                    onEdit={() => setAreaEdit(s)}
                    onDelete={() => setDelArea(s)}
                    onArchive={() =>
                      void save(
                        'areas',
                        { ...s, archived: !s.archived },
                        s.archived ? 'Subcategoria reativada.' : 'Subcategoria arquivada.',
                      )
                    }
                  />
                </div>
              ))}
          </div>
        ))}
      </section>

      {localMode && data.areas.length === 0 && data.goals.length === 0 && data.cycles.length === 0 && (
        <section className="surface" aria-label="Dados de exemplo">
          <h2 className="section-title">Começar com um exemplo</h2>
          <p className="muted">
            Adiciona um ciclo, as cinco áreas e algumas metas genéricas. Tudo é editável e pode ser apagado.
          </p>
          <Button variant="outline-secondary" onClick={() => void loadExample()}>
            <Sparkles size={16} className="me-1" />
            Carregar exemplo
          </Button>
        </section>
      )}

      {cycleEdit && (
        <CycleForm cycle={cycleEdit === 'new' ? null : cycleEdit} onClose={() => setCycleEdit(null)} />
      )}
      {areaEdit && <AreaForm area={areaEdit === 'new' ? null : areaEdit} onClose={() => setAreaEdit(null)} />}
      <ConfirmDialog
        show={!!delCycle}
        title="Excluir ciclo?"
        body={
          <>
            O ciclo <strong>{delCycle?.name}</strong> será excluído. As metas continuam existindo, só deixam
            de pertencer a ele. Para guardar o histórico, prefira arquivar.
          </>
        }
        onCancel={() => setDelCycle(null)}
        onConfirm={async () => {
          if (delCycle) await remove('cycles', delCycle.id, 'Ciclo excluído.')
          setDelCycle(null)
        }}
      />
      <ConfirmDialog
        show={!!delArea}
        title="Excluir área?"
        body={
          <>
            Ao excluir <strong>{delArea?.name}</strong>, as subcategorias e as metas dela também serão
            excluídas. Prefira arquivar se quiser manter o histórico.
          </>
        }
        onCancel={() => setDelArea(null)}
        onConfirm={async () => {
          if (delArea) await remove('areas', delArea.id, 'Área excluída.')
          setDelArea(null)
        }}
      />
    </>
  )
}

function AreaRow({
  area,
  sub,
  onEdit,
  onDelete,
  onArchive,
}: {
  area: Area
  sub?: boolean
  onEdit: () => void
  onDelete: () => void
  onArchive: () => void
}) {
  return (
    <div className="row-item">
      <span className="dot" style={{ background: area.color }} />
      <div className="row-main">
        <div className="row-title">
          {sub ? '↳ ' : ''}
          {area.name} {area.archived && <span className="chip ms-1">Arquivada</span>}
        </div>
      </div>
      <button
        className="icon-btn"
        aria-label={area.archived ? `Reativar ${area.name}` : `Arquivar ${area.name}`}
        onClick={onArchive}
      >
        {area.archived ? <Undo2 size={17} /> : <Archive size={17} />}
      </button>
      <button className="icon-btn" aria-label={`Editar ${area.name}`} onClick={onEdit}>
        <Pencil size={17} />
      </button>
      <button className="icon-btn danger" aria-label={`Excluir ${area.name}`} onClick={onDelete}>
        <Trash2 size={17} />
      </button>
    </div>
  )
}

function CycleForm({ cycle, onClose }: { cycle: Cycle | null; onClose: () => void }) {
  const { save } = useJourney()
  const y = new Date().getFullYear()
  const [c, setC] = useState<Cycle>(
    cycle ?? {
      id: newId(),
      name: String(y + 1),
      kind: 'anual',
      start: `${y + 1}-01-01`,
      end: `${y + 1}-12-31`,
      archived: false,
    },
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submit = async () => {
    const e: Record<string, string> = {}
    if (!c.name.trim()) e.name = 'Dê um nome ao ciclo.'
    if (!c.start) e.start = 'Informe o início.'
    if (!c.end) e.end = 'Informe o fim.'
    if (c.start && c.end && c.end < c.start) e.end = 'O fim não pode ser antes do início.'
    setErrors(e)
    if (Object.keys(e).length) return false
    return save('cycles', { ...c, name: c.name.trim() }, cycle ? 'Ciclo atualizado.' : 'Ciclo criado.')
  }
  return (
    <FormModal show title={cycle ? 'Editar ciclo' : 'Novo ciclo'} onClose={onClose} onSubmit={submit}>
      <TextField
        id="cy-name"
        label="Nome"
        value={c.name}
        onChange={(v) => setC({ ...c, name: v })}
        error={errors.name}
      />
      <SelectField
        id="cy-kind"
        label="Tipo"
        value={c.kind}
        onChange={(v) => setC({ ...c, kind: v as Cycle['kind'] })}
        options={[
          { value: 'anual', label: 'Anual' },
          { value: 'personalizado', label: 'Personalizado' },
        ]}
      />
      <div className="row">
        <div className="col-6">
          <TextField
            id="cy-start"
            type="date"
            label="Início"
            value={c.start}
            onChange={(v) => setC({ ...c, start: v })}
            error={errors.start}
          />
        </div>
        <div className="col-6">
          <TextField
            id="cy-end"
            type="date"
            label="Fim"
            value={c.end}
            onChange={(v) => setC({ ...c, end: v })}
            error={errors.end}
          />
        </div>
      </div>
    </FormModal>
  )
}

function AreaForm({ area, onClose }: { area: Area | null; onClose: () => void }) {
  const { data, save } = useJourney()
  const [a, setA] = useState<Area>(
    area ?? {
      id: newId(),
      name: '',
      color: AREA_PALETTE[data.areas.length % AREA_PALETTE.length]!,
      order: data.areas.length,
      parentId: null,
      archived: false,
    },
  )
  const [error, setError] = useState<string | null>(null)
  const parents = data.areas.filter((x) => x.parentId === null && x.id !== a.id)
  const hasChildren = data.areas.some((x) => x.parentId === a.id)
  return (
    <FormModal
      show
      title={area ? 'Editar área' : 'Nova área'}
      onClose={onClose}
      onSubmit={async () => {
        if (!a.name.trim()) return (setError('Dê um nome à área.'), false)
        return save('areas', { ...a, name: a.name.trim() }, area ? 'Área atualizada.' : 'Área criada.')
      }}
    >
      <TextField
        id="ar-name"
        label="Nome"
        value={a.name}
        onChange={(v) => setA({ ...a, name: v })}
        error={error}
      />
      <SelectField
        id="ar-parent"
        label="Pertence a (subcategoria)"
        value={a.parentId ?? ''}
        onChange={(v) => setA({ ...a, parentId: v || null })}
        options={[
          { value: '', label: hasChildren ? 'Nenhuma (tem subcategorias)' : 'Nenhuma (área principal)' },
          ...(hasChildren ? [] : parents.map((p) => ({ value: p.id, label: p.name }))),
        ]}
      />
      <div className="mb-3">
        <label className="form-label" htmlFor="ar-color">
          Cor
        </label>
        <div className="d-flex gap-2 flex-wrap align-items-center">
          {AREA_PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Cor ${c}`}
              aria-pressed={a.color === c}
              onClick={() => setA({ ...a, color: c })}
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: c,
                border: a.color === c ? '3px solid var(--text)' : '2px solid var(--border)',
              }}
            />
          ))}
          <input
            id="ar-color"
            type="color"
            value={a.color}
            onChange={(e) => setA({ ...a, color: e.target.value })}
            aria-label="Cor personalizada"
          />
        </div>
      </div>
      <TextField
        id="ar-order"
        label="Ordem"
        inputMode="numeric"
        value={String(a.order)}
        onChange={(v) => setA({ ...a, order: Number(v) || 0 })}
      />
    </FormModal>
  )
}
