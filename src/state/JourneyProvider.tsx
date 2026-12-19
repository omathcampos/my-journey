'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { newId, type Api, type Collection, type Item } from '@/data/api'
import { LOCAL_MODE } from '@/data/supabaseClient'
import { exampleData } from '@/data/example'
import { emptyData, todayISO, type Cycle, type JourneyData } from '@/domain'

export interface ToastMsg {
  id: string
  kind: 'success' | 'danger'
  text: string
}

interface Ctx {
  data: JourneyData
  loading: boolean
  error: string | null
  localMode: boolean
  email: string | null
  cycle: Cycle | null
  setCycleId: (id: string) => void
  today: string
  save: <K extends Collection>(c: K, item: Item<K>, okText?: string) => Promise<boolean>
  saveMany: <K extends Collection>(c: K, items: Item<K>[], okText?: string) => Promise<boolean>
  remove: (c: Collection, id: string, okText?: string) => Promise<boolean>
  removeMany: (c: Collection, ids: string[], okText?: string) => Promise<boolean>
  loadExample: () => Promise<void>
  signOut: () => Promise<void>
  toasts: ToastMsg[]
  dismissToast: (id: string) => void
  notify: (kind: ToastMsg['kind'], text: string) => void
}

const JourneyCtx = createContext<Ctx | null>(null)

export function useJourney(): Ctx {
  const c = useContext(JourneyCtx)
  if (!c) throw new Error('useJourney must be used inside JourneyProvider')
  return c
}

const upsertLocal = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]

export function JourneyProvider({
  api,
  email,
  onSignOut,
  children,
}: {
  api: Api
  email: string | null
  onSignOut: () => Promise<void>
  children: ReactNode
}) {
  const [data, setData] = useState<JourneyData>(emptyData())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cycleId, setCycleIdState] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  const apiRef = useRef(api)

  const notify = useCallback((kind: ToastMsg['kind'], text: string) => {
    const id = newId()
    setToasts((t) => [...t.slice(-2), { id, kind, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000)
  }, [])

  const reload = useCallback(async () => {
    try {
      setData(await apiRef.current.load())
      setError(null)
      try {
        setCycleIdState((cur) => cur ?? localStorage.getItem('journey.cycle'))
      } catch {
        /* storage unavailable */
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    apiRef.current = api
    void reload()
  }, [api, reload])

  const today = todayISO()
  const activeCycles = useMemo(
    () => data.cycles.filter((c) => !c.archived).sort((a, b) => b.start.localeCompare(a.start)),
    [data.cycles],
  )
  const cycle = useMemo(
    () =>
      data.cycles.find((c) => c.id === cycleId) ??
      activeCycles.find((c) => c.start <= today && today <= c.end) ??
      activeCycles[0] ??
      null,
    [data.cycles, cycleId, activeCycles, today],
  )
  const setCycleId = (id: string) => {
    setCycleIdState(id)
    try {
      localStorage.setItem('journey.cycle', id)
    } catch {
      /* ignore */
    }
  }

  const save: Ctx['save'] = useCallback(
    async (c, item, okText = 'Salvo com sucesso.') => {
      try {
        await apiRef.current.upsert(c, item)
        setData(
          (d) =>
            ({ ...d, [c]: upsertLocal(d[c] as { id: string }[], item as { id: string }) }) as JourneyData,
        )
        if (okText) notify('success', okText)
        return true
      } catch (e) {
        notify('danger', `Não foi possível salvar. ${(e as Error).message}`)
        return false
      }
    },
    [notify],
  )

  const saveMany: Ctx['saveMany'] = useCallback(
    async (c, items, okText = 'Salvo com sucesso.') => {
      try {
        await apiRef.current.upsertMany(c, items)
        setData(
          (d) =>
            ({
              ...d,
              [c]: items.reduce(
                (l, i) => upsertLocal(l as { id: string }[], i as { id: string }),
                d[c] as { id: string }[],
              ),
            }) as JourneyData,
        )
        if (okText) notify('success', okText)
        return true
      } catch (e) {
        notify('danger', `Não foi possível salvar. ${(e as Error).message}`)
        return false
      }
    },
    [notify],
  )

  const remove: Ctx['remove'] = useCallback(
    async (c, id, okText = 'Excluído.') => {
      try {
        await apiRef.current.remove(c, id)
        await reload()
        if (okText) notify('success', okText)
        return true
      } catch (e) {
        notify('danger', `Não foi possível excluir. ${(e as Error).message}`)
        return false
      }
    },
    [notify, reload],
  )

  const removeMany: Ctx['removeMany'] = useCallback(
    async (c, ids, okText = 'Excluído.') => {
      try {
        await apiRef.current.removeMany(c, ids)
        await reload()
        if (okText) notify('success', okText)
        return true
      } catch (e) {
        notify('danger', `Não foi possível excluir. ${(e as Error).message}`)
        return false
      }
    },
    [notify, reload],
  )

  const loadExample = useCallback(async () => {
    const ex = exampleData(new Date().getFullYear() + 1)
    try {
      for (const k of Object.keys(ex) as Collection[])
        for (const item of ex[k]) await apiRef.current.upsert(k, item as never)
      await reload()
      notify('success', 'Exemplo carregado. Edite ou apague o que quiser.')
    } catch (e) {
      notify('danger', `Não foi possível carregar o exemplo. ${(e as Error).message}`)
    }
  }, [notify, reload])

  const value: Ctx = {
    data,
    loading,
    error,
    localMode: LOCAL_MODE,
    email,
    cycle,
    setCycleId,
    today,
    save,
    saveMany,
    remove,
    removeMany,
    loadExample,
    signOut: onSignOut,
    toasts,
    dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    notify,
  }
  return <JourneyCtx.Provider value={value}>{children}</JourneyCtx.Provider>
}
