'use client'

import type { ReactNode } from 'react'
import { Form } from 'react-bootstrap'
import { FieldError } from './ui'

interface Base {
  label: string
  id: string
  error?: string | null
  hint?: string
}

export function TextField({
  label,
  id,
  error,
  hint,
  value,
  onChange,
  ...rest
}: Base & {
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  as?: 'textarea'
  rows?: number
  inputMode?: 'decimal' | 'numeric' | 'text'
  required?: boolean
}) {
  return (
    <Form.Group className="mb-3" controlId={id}>
      <Form.Label>{label}</Form.Label>
      <Form.Control value={value} onChange={(e) => onChange(e.target.value)} isInvalid={!!error} {...rest} />
      {hint && !error && <div className="muted small mt-1">{hint}</div>}
      <FieldError message={error} />
    </Form.Group>
  )
}

export function SelectField({
  label,
  id,
  error,
  value,
  onChange,
  options,
}: Base & { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <Form.Group className="mb-3" controlId={id}>
      <Form.Label>{label}</Form.Label>
      <Form.Select value={value} onChange={(e) => onChange(e.target.value)} isInvalid={!!error}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Form.Select>
      <FieldError message={error} />
    </Form.Group>
  )
}

export function CheckField({
  label,
  id,
  checked,
  onChange,
}: {
  label: ReactNode
  id: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <Form.Check
      className="mb-3"
      type="switch"
      id={id}
      label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
  )
}

/** Converts a text field into a non-negative number, empty string as 0. */
export const toNum = (s: string): number => {
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : NaN
}
