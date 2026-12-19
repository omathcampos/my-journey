'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button, Form, Spinner } from 'react-bootstrap'
import { Logo } from '@/components/Logo'
import { LOCAL_MODE, SUPABASE_CONFIGURED, supabase } from '@/data/supabaseClient'
import { MemoryApi } from '@/data/memoryApi'
import { SupabaseApi } from '@/data/supabaseApi'
import { JourneyProvider } from './JourneyProvider'

export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'out' | 'in'>(LOCAL_MODE ? 'in' : 'loading')
  const [email, setEmail] = useState<string | null>(null)
  const memory = useMemo(() => new MemoryApi(), [])
  const remote = useMemo(() => (LOCAL_MODE || !SUPABASE_CONFIGURED ? null : new SupabaseApi(supabase())), [])

  useEffect(() => {
    if (LOCAL_MODE || !SUPABASE_CONFIGURED) return
    const db = supabase()
    void db.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user.email ?? null)
      setState(data.session ? 'in' : 'out')
    })
    const { data: sub } = db.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user.email ?? null)
      setState(session ? 'in' : 'out')
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!LOCAL_MODE && !SUPABASE_CONFIGURED)
    return (
      <div className="center-screen">
        <div className="surface login-card" role="alert">
          <h1 className="h4">Configuração pendente</h1>
          <p className="muted mb-0">
            Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no ambiente (veja o exemplo
            de variáveis no repositório).
          </p>
        </div>
      </div>
    )
  if (state === 'loading')
    return (
      <div className="center-screen">
        <Spinner animation="border" role="status" aria-label="Carregando" />
      </div>
    )
  if (state === 'out') return <LoginForm />
  return (
    <JourneyProvider
      api={LOCAL_MODE ? memory : remote!}
      email={email}
      onSignOut={async () => {
        if (!LOCAL_MODE) await supabase().auth.signOut()
      }}
    >
      {children}
    </JourneyProvider>
  )
}

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase().auth.signInWithPassword({ email: email.trim(), password })
    if (err) setError('E-mail ou senha incorretos.')
    setBusy(false)
  }

  return (
    <div className="center-screen">
      <form className="surface login-card" onSubmit={submit} aria-label="Entrar">
        <div className="d-flex justify-content-center mb-3">
          <Logo size={56} />
        </div>
        <h1 className="h3 mb-1">My Journey</h1>
        <p className="muted mb-4">Entre com a mesma conta do Finanças.</p>
        <Form.Group className="mb-3" controlId="login-email">
          <Form.Label>E-mail</Form.Label>
          <Form.Control
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Form.Group>
        <Form.Group className="mb-3" controlId="login-password">
          <Form.Label>Senha</Form.Label>
          <Form.Control
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Form.Group>
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-100" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </div>
  )
}
