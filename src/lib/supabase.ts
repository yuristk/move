// Cliente do Supabase (opcional). Só existe quando NEXT_PUBLIC_SUPABASE_URL e
// NEXT_PUBLIC_SUPABASE_ANON_KEY estão definidas; sem elas, o app usa o seed em código e o localStorage.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// As variáveis precisam aparecer escritas assim para o Next embutir no código do navegador.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** true quando o Supabase está configurado. */
export const supabaseAtivo = !!(URL && KEY)

let cliente: SupabaseClient | null = null

/** O cliente (ou null sem as variáveis). Sem sessão de usuário: a demo não tem login. */
export function supabase(): SupabaseClient | null {
  if (!supabaseAtivo) return null
  if (!cliente) cliente = createClient(URL as string, KEY as string, { auth: { persistSession: false, autoRefreshToken: false } })
  return cliente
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
