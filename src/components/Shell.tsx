'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { Form } from 'react-bootstrap'
import {
  BarChart3,
  CalendarDays,
  Compass,
  LayoutDashboard,
  MoreHorizontal,
  Moon,
  Settings,
  Sun,
  Target,
  Trophy,
  Wallet,
  Activity,
  LogOut,
} from 'lucide-react'
import { useJourney } from '@/state/JourneyProvider'

const NAV = [
  { href: '/', label: 'Dashboard', short: 'Início', icon: LayoutDashboard },
  { href: '/metas', label: 'Minhas metas', short: 'Metas', icon: Target },
  { href: '/atividades', label: 'Atividades', short: 'Atividades', icon: Activity },
  { href: '/financeiro', label: 'Financeiro', short: 'Finanças', icon: Wallet },
  { href: '/calendario', label: 'Calendário', short: 'Agenda', icon: CalendarDays },
  { href: '/relatorios', label: 'Relatórios', short: 'Relatórios', icon: BarChart3 },
  { href: '/conquistas', label: 'Conquistas', short: 'Conquistas', icon: Trophy },
  { href: '/configuracoes', label: 'Configurações', short: 'Ajustes', icon: Settings },
]
// Bottom bar keeps five slots; the rest live under "Mais".
const BOTTOM = ['/', '/metas', '/atividades', '/financeiro']

const isActive = (path: string, href: string) => (href === '/' ? path === '/' : path.startsWith(href))

const themeListeners = new Set<() => void>()
const subscribeTheme = (cb: () => void) => {
  themeListeners.add(cb)
  return () => void themeListeners.delete(cb)
}
const currentTheme = (): 'light' | 'dark' =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => 'light' as const)
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('journey.theme', next)
    } catch {
      /* ignore */
    }
    themeListeners.forEach((l) => l())
  }
  return { theme, toggle }
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const { theme, toggle } = useTheme()
  const [moreAt, setMoreAt] = useState<string | null>(null)
  const more = moreAt === path
  const setMore = (f: (v: boolean) => boolean) => setMoreAt(f(more) ? path : null)
  const { data, cycle, setCycleId, toasts, dismissToast, email, localMode, signOut } = useJourney()
  const cycles = data.cycles.filter((c) => !c.archived)

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegação principal">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <Compass size={20} />
          </span>{' '}
          My Journey
        </Link>
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`nav-item-link${isActive(path, n.href) ? ' active' : ''}`}
            aria-current={isActive(path, n.href) ? 'page' : undefined}
          >
            <n.icon size={19} aria-hidden /> {n.label}
          </Link>
        ))}
        <div className="mt-auto d-flex flex-column gap-2">
          {localMode && <span className="chip yellow">Modo local: dados só nesta aba</span>}
          {email && <span className="muted small text-truncate px-2">{email}</span>}
          {!localMode && (
            <button className="nav-item-link border-0 bg-transparent" onClick={() => void signOut()}>
              <LogOut size={19} aria-hidden /> Sair
            </button>
          )}
        </div>
      </aside>

      <main className="main">
        <div className="main-inner">
          <div className="d-flex justify-content-end align-items-center gap-2 mb-3">
            {cycles.length > 0 && (
              <Form.Select
                aria-label="Ciclo"
                size="sm"
                style={{ width: 'auto', maxWidth: 220 }}
                value={cycle?.id ?? ''}
                onChange={(e) => setCycleId(e.target.value)}
              >
                {cycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Form.Select>
            )}
            <button
              className="icon-btn"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
            >
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>
          {children}
        </div>
      </main>

      <nav className="bottom-nav" aria-label="Navegação">
        {NAV.filter((n) => BOTTOM.includes(n.href)).map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={isActive(path, n.href) ? 'active' : ''}
            aria-current={isActive(path, n.href) ? 'page' : undefined}
          >
            <n.icon size={20} aria-hidden /> {n.short}
          </Link>
        ))}
        <button
          type="button"
          className={`more-btn${more || !BOTTOM.some((h) => isActive(path, h)) ? ' active' : ''}`}
          onClick={() => setMore((v) => !v)}
          aria-expanded={more}
          aria-label="Mais opções"
        >
          <MoreHorizontal size={20} aria-hidden /> Mais
        </button>
      </nav>
      {more && (
        <div className="more-sheet surface" role="menu" aria-label="Mais páginas">
          {NAV.filter((n) => !BOTTOM.includes(n.href)).map((n) => (
            <Link
              key={n.href}
              href={n.href}
              role="menuitem"
              className={`nav-item-link${isActive(path, n.href) ? ' active' : ''}`}
            >
              <n.icon size={19} aria-hidden /> {n.label}
            </Link>
          ))}
          {!localMode && (
            <button className="nav-item-link border-0 bg-transparent w-100" onClick={() => void signOut()}>
              <LogOut size={19} aria-hidden /> Sair
            </button>
          )}
        </div>
      )}

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast-card${t.kind === 'danger' ? ' danger' : ''}`}
            role={t.kind === 'danger' ? 'alert' : 'status'}
            onClick={() => dismissToast(t.id)}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  )
}
