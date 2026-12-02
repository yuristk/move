// Contas de teste da demonstração (Yuri, Roger e Ana) e a sessão do aparelho.
// - Com o Supabase ligado e as funções no banco: entrar(usuario, senha) devolve um token (tabela sessoes);
//   o estado da conta fica na tabela estados e acompanha a pessoa em qualquer aparelho.
// - Sem Supabase (ou sem as funções no banco): a senha é conferida aqui, com o hash PBKDF2 de src/data/contas.ts.
// - Banco fora do ar (ou sem responder em 8 s) na hora de entrar: confere aqui e entra "sem banco" (offline);
//   o que a pessoa fizer fica pendente no aparelho e sobe quando a sessão ganhar um token (o store tenta de novo
//   enquanto a página estiver aberta; depois de recarregar, ao sair e entrar de novo).
// - "Só olhar (visitante)": o mundo do Yuri, salvo só neste aparelho (como o app sempre foi).
// A sessão fica no aparelho (localStorage 'tb3-sessao') até "Sair".
import { CONTAS_HASH } from '@/data/contas'
import { ehConta, type ContaId } from '@/data/mundo'
import { comTempo, supabase, supabaseAtivo } from './supabase'
import { pbkdf2Sha256 } from './pbkdf2'

export type { ContaId }
export type QuemEntra = ContaId | 'visitante'

export interface Sessao {
  conta: QuemEntra
  /** token da tabela sessoes (null: conferida no aparelho, sem banco) */
  token: string | null
  nome: string
  em: string
  /** o banco está configurado mas não respondeu na hora de entrar: o que mudar fica pendente no aparelho */
  offline?: boolean
}

const CHAVE = 'tb3-sessao'

export const CONTAS = CONTAS_HASH.map(({ id, usuario, nome }) => ({ id, usuario, nome }))

/** A conta de uma sessão (null no visitante). */
export const contaDe = (s: Sessao | null | undefined): ContaId | null => (s && ehConta(s.conta) ? s.conta : null)

export function lerSessao(): Sessao | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(CHAVE)
    if (raw) {
      const s = JSON.parse(raw) as Sessao
      if (s && (ehConta(s.conta) || s.conta === 'visitante')) return s
    }
    // ferramentas de medição (Playwright: scripts/varredura, botoes, comparar, fidelidade) entram como
    // visitante, como o app sempre foi. Pra testar o /acesso no Playwright, grave antes 'tb3-testar-acesso'.
    if (navigator.webdriver && !window.localStorage.getItem('tb3-testar-acesso')) return { conta: 'visitante', token: null, nome: 'Visitante', em: new Date().toISOString() }
  } catch {}
  return null
}

export function gravarSessao(s: Sessao | null) {
  try {
    if (s) window.localStorage.setItem(CHAVE, JSON.stringify(s))
    else window.localStorage.removeItem(CHAVE)
  } catch {}
}

// ───────────────────────────── senha no aparelho ─────────────────────────────
function deBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64)
  const out = new Uint8Array(new ArrayBuffer(bin.length))
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function derivar(senha: string, sal: Uint8Array<ArrayBuffer>, iteracoes: number): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(senha)
  // fora de contexto seguro (http pelo IP da rede) não existe crypto.subtle: a conta é feita em JavaScript
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const chave = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits'])
      return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes }, chave, 256))
    } catch {}
  }
  // deixa a tela mostrar "Entrando…" antes da conta (que segura a página por um instante)
  await new Promise((ok) => setTimeout(ok, 30))
  return pbkdf2Sha256(bytes, sal, iteracoes)
}

/** Confere usuário e senha com o hash PBKDF2-SHA256 de cada conta. */
export async function conferirNoAparelho(usuario: string, senha: string): Promise<ContaId | null> {
  const c = CONTAS_HASH.find((x) => x.usuario === usuario.trim().toLowerCase())
  if (!c || !senha) return null
  try {
    const bits = await derivar(senha, deBase64(c.sal), c.iteracoes)
    const esperado = deBase64(c.hash)
    if (bits.length !== esperado.length) return null
    let dif = 0
    for (let i = 0; i < bits.length; i++) dif |= bits[i] ^ esperado[i]
    return dif === 0 ? c.id : null
  } catch {
    return null
  }
}

// ───────────────────────────── entrar e sair ─────────────────────────────
export type ResultadoEntrar = { ok: true; sessao: Sessao } | { ok: false; erro: string }

export const ERRO_SENHA = 'Usuário ou senha não conferem'
const ERRO_TENTATIVAS = 'Muitas tentativas erradas. Espere uns minutos e tente de novo.'

type RespostaBanco = { tipo: 'ok'; sessao: Sessao } | { tipo: 'senha' } | { tipo: 'tentativas' } | { tipo: 'sem-funcoes' } | { tipo: 'fora' }

/** Pergunta ao banco (função entrar). Não espera mais que ~8 s. */
export async function entrarNoBanco(usuario: string, senha: string): Promise<RespostaBanco> {
  const sb = supabase()
  if (!sb) return { tipo: 'sem-funcoes' }
  try {
    const { data, error, status } = await comTempo(sb.rpc('entrar', { usuario, senha }), 9000)
    if (!error) {
      const r = data as { token?: string; conta?: string; nome?: string } | null
      if (r && r.token && ehConta(r.conta)) return { tipo: 'ok', sessao: { conta: r.conta, token: r.token, nome: r.nome || CONTAS.find((c) => c.id === r.conta)?.nome || r.conta, em: new Date().toISOString() } }
      return { tipo: 'senha' }
    }
    if (/muitas tentativas/i.test(error.message ?? '')) return { tipo: 'tentativas' }
    // o banco não tem as funções (setup antigo) ou a chave não vale: a conta fica só neste aparelho
    if (status === 404 || status === 401 || status === 403 || error.code === 'PGRST202' || error.code === '42883' || error.code === 'PGRST301') return { tipo: 'sem-funcoes' }
    // sem rede, tempo esgotado, 5xx...
    return { tipo: 'fora' }
  } catch {
    return { tipo: 'fora' }
  }
}

export async function entrar(usuario: string, senha: string): Promise<ResultadoEntrar> {
  const u = usuario.trim().toLowerCase()
  if (!u || !senha) return { ok: false, erro: ERRO_SENHA }
  let offline = false
  if (supabaseAtivo) {
    const r = await entrarNoBanco(u, senha)
    if (r.tipo === 'ok') return { ok: true, sessao: r.sessao }
    if (r.tipo === 'senha') return { ok: false, erro: ERRO_SENHA }
    if (r.tipo === 'tentativas') return { ok: false, erro: ERRO_TENTATIVAS }
    offline = r.tipo === 'fora'
  }
  const conta = await conferirNoAparelho(u, senha)
  if (!conta) return { ok: false, erro: ERRO_SENHA }
  return { ok: true, sessao: { conta, token: null, nome: CONTAS.find((c) => c.id === conta)?.nome ?? conta, em: new Date().toISOString(), ...(offline ? { offline: true } : {}) } }
}

export const sessaoVisitante = (): Sessao => ({ conta: 'visitante', token: null, nome: 'Visitante', em: new Date().toISOString() })

/** Encerra a sessão no banco (se houver). Não espera mais que 3 s. */
export async function sairNoBanco(s: Sessao | null) {
  const sb = supabase()
  if (!sb || !s?.token) return
  try {
    await comTempo(sb.rpc('sair', { token: s.token }), 3000)
  } catch {}
}

export { supabaseAtivo }
