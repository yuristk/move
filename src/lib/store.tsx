'use client'
// Store do app: um estado só (DB), imutável com immer, salvo no aparelho e, se configurado, no Supabase.
// CONTRATO: useDB() -> { db, update, reset, setPersona, ready }  e  useMe() -> Person.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { produce } from 'immer'
import type { DB, Person, PersonaId } from './types'
import { seedDB } from '@/data/seed'
import { loadInitial, persist, clearSaved } from './persist'
import { applyMoment, setPremium, type MomentId } from './demo'

interface Ctx {
  db: DB
  update: (fn: (draft: DB) => void) => void
  reset: () => void
  setPersona: (p: PersonaId) => void
  ready: boolean
}

const DBContext = createContext<Ctx | null>(null)

export function DBProvider({ children }: { children: ReactNode }) {
  // 1º render: seed em código (igual no servidor e no cliente, sem erro de hidratação)
  const [db, setDb] = useState<DB>(() => seedDB('yuri'))
  const [ready, setReady] = useState(false)
  const dbRef = useRef(db)
  dbRef.current = db
  const mexeu = useRef(false) // a pessoa já trocou de persona ou recomeçou antes do estado salvo chegar

  useEffect(() => {
    let vivo = true
    loadInitial().then((inicial) => {
      if (vivo && inicial && !mexeu.current) setDb(inicial)
      if (vivo) setReady(true)
    })
    return () => {
      vivo = false
    }
  }, [])

  // grava no aparelho (e no Supabase) a cada mudança, fora do setDb (o atualizador do React tem de ser puro).
  // Só depois de carregar o estado salvo: antes disso o db ainda é o seed do 1º render.
  useEffect(() => {
    if (ready) persist(db)
  }, [db, ready])

  const update = useCallback((fn: (draft: DB) => void) => {
    setDb((atual) =>
      produce(atual, (d) => {
        fn(d as DB)
      }),
    )
  }, [])

  // Síncrono: o seed em código é o mesmo das tabelas do Supabase (mesma SEED_VERSION, gerado por npm run gen:sql),
  // então um update() logo depois (reset() e em seguida update(), "Apagar tudo" e router.push) já roda no estado novo.
  const setPersona = useCallback((p: PersonaId) => {
    mexeu.current = true
    clearSaved()
    const n = seedDB(p)
    dbRef.current = n
    setDb(n)
    setReady(true)
  }, [])

  const reset = useCallback(() => setPersona(dbRef.current.persona), [setPersona])

  // Atalho de teste (Playwright e console): window.__tb3.update(d => { d.settings.tema = 'neon' }),
  // window.__tb3.moment('depois'), window.__tb3.premium(true), window.__tb3.db
  useEffect(() => {
    const w = window as unknown as { __tb3?: unknown }
    w.__tb3 = {
      get db() {
        return dbRef.current
      },
      update,
      reset,
      setPersona,
      moment: (id: MomentId) => update((d) => applyMoment(d, id)),
      premium: (on: boolean) => update((d) => setPremium(d, on)),
    }
  }, [update, reset, setPersona])

  const value = useMemo(() => ({ db, update, reset, setPersona, ready }), [db, update, reset, setPersona, ready])
  return <DBContext.Provider value={value}>{children}</DBContext.Provider>
}

export function useDB(): Ctx {
  const c = useContext(DBContext)
  if (!c) throw new Error('useDB fora do DBProvider')
  return c
}

export function useMe(): Person {
  const { db } = useDB()
  return db.people.find((p) => p.id === db.meId) as Person
}
