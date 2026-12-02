// Cliente do Supabase (opcional). Só existe quando NEXT_PUBLIC_SUPABASE_URL e a chave pública
// (NEXT_PUBLIC_SUPABASE_ANON_KEY ou NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) estão definidas; sem elas, o app usa o
// seed em código e o localStorage.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// As variáveis precisam aparecer escritas assim para o Next embutir no código do navegador.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

/** true quando o Supabase está configurado. */
export const supabaseAtivo = !!(URL && KEY)

/**
 * Tempo limite de cada pedido ao banco (rede do celular que cai no meio, servidor que aceita e não responde):
 * sem ele, um pedido pendurado prende a fila de gravações até recarregar a página.
 */
function tempoDe(url: string) {
  if (/\/rpc\/(entrar|sair)\b/.test(url)) return 8000
  if (/\/rpc\/salvar_estado\b|\/viewer_state\b/.test(url)) return 25000
  return 15000
}

const fetchComTempo: typeof fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input)
  const ctrl = new AbortController()
  const externo = init?.signal
  if (externo) {
    if (externo.aborted) ctrl.abort()
    else externo.addEventListener('abort', () => ctrl.abort(), { once: true })
  }
  const t = setTimeout(() => ctrl.abort(), tempoDe(url))
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(t))
}

let cliente: SupabaseClient | null = null

/** O cliente (ou null sem as variáveis). Sem o Auth do Supabase: as contas da demonstração usam as funções
 *  entrar/sair/carregar_estado/salvar_estado/salvar_perfil (security definer) com um token próprio. */
export function supabase(): SupabaseClient | null {
  if (!supabaseAtivo) return null
  if (!cliente) cliente = createClient(URL as string, KEY as string, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetchComTempo } })
  return cliente
}

/** Uma promessa com tempo limite (rejeita com Error('tempo')). Segunda proteção, além do fetch acima. */
export function comTempo<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((ok, erro) => {
    const t = setTimeout(() => erro(new Error('tempo')), ms)
    Promise.resolve(p).then(
      (v) => {
        clearTimeout(t)
        ok(v)
      },
      (e) => {
        clearTimeout(t)
        erro(e)
      },
    )
  })
}

/** 'groupMembers' → 'group_members' */
export const snake = (s: string) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
/** 'group_members' → 'groupMembers' */
export const camel = (s: string) => s.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())

/** Nome da tabela de uma coleção (uma tabela por coleção, em snake_case). */
export const tabela = (colecao: string) => snake(colecao)

/** Coleções sem campo `id`: a chave da linha é outro campo. */
export const CHAVE: Record<string, string> = { passLevels: 'nivel', patentes: 'n' }

/** Colunas de controle que toda tabela de seed tem (não voltam pro objeto). */
export const COLUNAS_CONTROLE = ['persona', '_ordem']
