'use client'

import { useState, type ReactNode } from 'react'
import { Button, Modal } from 'react-bootstrap'
import { Inbox } from 'lucide-react'
import { percent } from '@/domain'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="topbar">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex gap-2 flex-wrap">{actions}</div>}
    </div>
  )
}

export function ProgressBar({ value, small, label }: { value: number; small?: boolean; label?: string }) {
  const p = percent(value)
  return (
    <div
      className={`pbar${small ? ' sm' : ''}${p >= 100 ? ' done' : ''}`}
      role="progressbar"
      aria-valuenow={p}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progresso'}
    >
      <span style={{ width: `${p}%` }} />
    </div>
  )
}

export function ProgressRing({
  value,
  size = 120,
  stroke = 12,
  color = '#fff',
  track = 'rgb(255 255 255 / 25%)',
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  track?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(1, value))
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${percent(value)}% concluído`}
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - p)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset .5s ease' }}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        fill={color}
        fontWeight={800}
        fontSize={size / 4}
      >
        {percent(value)}%
      </text>
    </svg>
  )
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={36} aria-hidden />
      <div className="fw-semibold" style={{ color: 'var(--text)' }}>
        {title}
      </div>
      {hint && <div className="mb-3">{hint}</div>}
      {action}
    </div>
  )
}

export function Skeleton({ height = 90 }: { height?: number }) {
  return (
    <div className="surface" style={{ height, background: 'var(--surface-2)', opacity: 0.6 }} aria-hidden />
  )
}

/** Destructive actions always ask first. */
export function ConfirmDialog({
  show,
  title,
  body,
  confirmLabel = 'Excluir',
  onConfirm,
  onCancel,
}: {
  show: boolean
  title: string
  body: ReactNode
  confirmLabel?: string
  onConfirm: () => Promise<void> | void
  onCancel: () => void
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h2" className="h5">
          {title}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>{body}</Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await onConfirm()
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy ? 'Aguarde…' : confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

/** Modal form with submit/cancel and busy state. onSubmit returns true when saved (closes the modal). */
export function FormModal({
  show,
  title,
  onClose,
  onSubmit,
  children,
  submitLabel = 'Salvar',
  size,
}: {
  show: boolean
  title: string
  onClose: () => void
  onSubmit: () => Promise<boolean> | boolean
  children: ReactNode
  submitLabel?: string
  size?: 'lg'
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal show={show} onHide={onClose} centered size={size} backdrop="static">
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            if (await onSubmit()) onClose()
          } finally {
            setBusy(false)
          }
        }}
      >
        <Modal.Header closeButton>
          <Modal.Title as="h2" className="h5">
            {title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>{children}</Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Salvando…' : submitLabel}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  )
}

export function FieldError({ message }: { message?: string | null }) {
  return message ? (
    <div className="text-danger small mt-1" role="alert">
      {message}
    </div>
  ) : null
}
