// Persistência do estado. Assinaturas do contrato: loadInitial, persist, clearSaved.
// Sem Supabase: seed em código + localStorage do aparelho.
// Com Supabase (NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY): o seed vem das tabelas
// (uma por coleção, colunas em snake_case) e o estado do aparelho fica na tabela viewer_state
// (viewer_id guardado em cookie e localStorage). Se qualquer busca falhar, cai no seed em código.
import type { DB, PersonaId } from './types'
import { LIST_COLLECTIONS } from './types'
import { seedDB, SEED_VERSION } from '@/data/seed'
import { camel, COLUNAS_CONTROLE, supabase, supabaseAtivo, tabela } from './supabase'

const KEY = 'tb3-demo'
const VIEWER_KEY = 'tb3-viewer'
const OBJETOS = ['settings', 'inventory', 'health', 'homeLayouts'] as const

// ───────────── aparelho ─────────────
function lerLocal(): DB | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as DB
    return s.version === SEED_VERSION ? s : null
  } catch {
    return null
  }
}

function gravarLocal(db: DB) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db))
  } catch {}
}

/** Id deste aparelho (cookie de 1 ano + localStorage). */
export function viewerId(): string {
  if (typeof window === 'undefined') return 'servidor'
  try {
    const salvo = window.localStorage.getItem(VIEWER_KEY) ?? document.cookie.match(/(?:^|; )tb3_viewer=([^;]+)/)?.[1]
    if (salvo) {
      window.localStorage.setItem(VIEWER_KEY, salvo)
      return salvo
    }
  } catch {}
  const novo = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  try {
    window.localStorage.setItem(VIEWER_KEY, novo)
    document.cookie = `tb3_viewer=${novo}; path=/; max-age=31536000; samesite=lax`
  } catch {}
  return novo
}

// ───────────── Supabase ─────────────
function linhaParaObjeto(linha: Record<string, unknown>) {
  const o: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(linha)) {
    if (COLUNAS_CONTROLE.includes(k)) continue
    o[camel(k)] = v
  }
  return o
}

async function buscarTudo(nome: string, persona: PersonaId): Promise<Record<string, unknown>[]> {
  const sb = supabase()!
  const out: Record<string, unknown>[] = []
  for (let de = 0; ; de += 1000) {
    const { data, error } = await sb.from(tabela(nome)).select('*').eq('persona', persona).order('_ordem', { ascending: true }).range(de, de + 999)
    if (error) throw error
    out.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  return out
}

/** Monta o DB da persona a partir das tabelas do Supabase (null se a versão não bate ou algo falha). */
async function seedRemoto(persona: PersonaId): Promise<DB | null> {
  const sb = supabase()
  if (!sb) return null
  try {
    const { data: meta, error } = await sb.from('meta').select('*').eq('persona', persona).maybeSingle()
    if (error || !meta || meta.seed_version !== SEED_VERSION) return null
    const listas = await Promise.all(LIST_COLLECTIONS.map(async (c) => [c, (await buscarTudo(c, persona)).map(linhaParaObjeto)] as const))
    const { data: objs, error: e2 } = await sb.from('objetos').select('nome,data').eq('persona', persona)
    if (e2 || !objs) return null
    const db: Record<string, unknown> = { version: meta.version, persona, meId: meta.me_id, clock: meta.clock, meta: meta.data }
    for (const [c, linhas] of listas) db[c] = linhas
    for (const o of objs as { nome: string; data: unknown }[]) db[o.nome] = o.data
    if (OBJETOS.some((n) => !(n in db)) || !Array.isArray(db.people) || !(db.people as unknown[]).length) return null
    return db as unknown as DB
  } catch {
    return null
  }
}

async function estadoRemoto(persona?: PersonaId): Promise<DB | null> {
  const sb = supabase()
  if (!sb) return null
  try {
    const { data, error } = await sb.from('viewer_state').select('persona,seed_version,data').eq('viewer_id', viewerId()).maybeSingle()
    if (error || !data) return null
    const s = data.data as DB
    if (data.seed_version !== SEED_VERSION || s?.version !== SEED_VERSION) return null
    if (persona && data.persona !== persona) return null
    return s
  } catch {
    return null
  }
}

// ───────────── contrato ─────────────
/** Estado inicial: o salvo do aparelho (mesma versão do seed) ou o seed da persona. */
export async function loadInitial(persona?: PersonaId, fresh = false): Promise<DB | null> {
  if (typeof window === 'undefined') return null
  if (!supabaseAtivo) {
    if (!fresh) {
      const local = lerLocal()
      if (local && (!persona || local.persona === persona)) return local
    }
    return seedDB(persona ?? 'yuri')
  }
  if (!fresh) {
    const remoto = await estadoRemoto(persona)
    if (remoto) {
      gravarLocal(remoto)
      return remoto
    }
    const local = lerLocal()
    if (local && (!persona || local.persona === persona)) return local
  }
  const p = persona ?? 'yuri'
  return (await seedRemoto(p)) ?? seedDB(p)
}

let timerLocal: ReturnType<typeof setTimeout> | undefined
let timerRemoto: ReturnType<typeof setTimeout> | undefined
let ultimo: DB | null = null

async function enviar() {
  const sb = supabase()
  const db = ultimo
  if (!sb || !db) return
  try {
    await sb.from('viewer_state').upsert({ viewer_id: viewerId(), persona: db.persona, seed_version: SEED_VERSION, data: db, updated_at: new Date().toISOString() }, { onConflict: 'viewer_id' })
  } catch {}
}

/** Salva (com atraso curto no aparelho e um pouco maior no Supabase, para não travar a interface). */
export function persist(db: DB) {
  if (typeof window === 'undefined') return
  ultimo = db
  clearTimeout(timerLocal)
  timerLocal = setTimeout(() => gravarLocal(db), 150)
  if (supabaseAtivo) {
    clearTimeout(timerRemoto)
    timerRemoto = setTimeout(enviar, 1500)
  }
}

/** Esquece o estado salvo deste aparelho (o próximo persist grava o novo). */
export function clearSaved() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {}
  ultimo = null
  clearTimeout(timerRemoto)
}
