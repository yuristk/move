// Persistência do estado. Assinaturas do contrato: loadInitial, persist, clearSaved (+ o que as contas pedem).
//
// Quem está usando (src/lib/contas.ts):
// - VISITANTE ("Só olhar"): o mundo do Yuri, como o app sempre foi. Aparelho: localStorage 'tb3-demo'.
//   Com Supabase: o estado do aparelho na tabela viewer_state (viewer_id em cookie e localStorage) e, sem estado
//   salvo, o seed lido das tabelas (uma por coleção, colunas em snake_case).
// - CONTA (yuri, roger, ana): um estado por conta e persona. Aparelho: 'tb3-estado:<conta>:<persona>' e
//   'tb3-sync:<conta>:<persona>' ({ remotoEm, pendente }). Com Supabase: tabela estados, só pelas funções
//   carregar_estado/salvar_estado (token da sessão). O aparelho manda primeiro (a tela nunca espera o banco);
//   o banco chega em segundo plano e vale quando mudou em outro aparelho. Gravação no banco com ~1,5 s de
//   atraso, na hora ao esconder a página, e de novo se falhar (a cópia do aparelho fica marcada "pendente").
//   salvar_estado manda junto a versão do banco em que a cópia se baseia (`base`): se outro aparelho gravou
//   depois, o banco recusa (conflito) e o app abre o estado do banco em vez de passar por cima dele.
// - PERFIS: a identidade pública de cada conta (nome, foto, capa, bio, bairro...). Aparelho: 'tb3-perfis';
//   Supabase: tabela perfis (leitura pública) e função salvar_perfil. O app põe o perfil real dos colegas no
//   mundo de quem está usando (src/data/mundo.ts, aplicarPerfis).
//
// Espaço no aparelho: cada estado tem uns 700 mil caracteres e o navegador dá uns 5 milhões pro site inteiro.
// Por isso os estados ficam comprimidos (gzip + base64, uns 90 mil caracteres: 'gz1|<versão do seed>|...').
// Se mesmo assim faltar espaço, só sai o que dá pra recuperar: estados de seed antigo, estados que já estão no
// banco (voltam de lá) e, por último, o do visitante. O estado de uma conta que só existe neste aparelho nunca
// é apagado pra caber outro.
import type { DB, PersonaId } from './types'
import { LIST_COLLECTIONS } from './types'
import { seedDB, SEED_VERSION } from '@/data/seed'
import { aplicarPerfil, ehConta, generoDaPessoa, mundoDe, nomeDoSeed, perfilDe, PERFIL_CAMPOS, renomearNosTextos, type ContaId, type Perfil } from '@/data/mundo'
import { PEOPLE } from '@/data/pessoas'
import { camel, COLUNAS_CONTROLE, comTempo, supabase, supabaseAtivo, tabela } from './supabase'
import type { Sessao } from './contas'

const KEY = 'tb3-demo'
const VIEWER_KEY = 'tb3-viewer'
const PERFIS_KEY = 'tb3-perfis'
const OBJETOS = ['settings', 'inventory', 'health', 'homeLayouts'] as const
const GZ = 'gz1|'

const chaveEstado = (conta: string, persona: string) => `tb3-estado:${conta}:${persona}`
const chaveSync = (conta: string, persona: string) => `tb3-sync:${conta}:${persona}`
const chaveConta = (conta: string) => `tb3-conta:${conta}`
/** o último perfil publicado por esta conta neste aparelho: { h: hash do perfil, pendente } (o perfil fica em tb3-perfis) */
const chavePerfilPub = (conta: string) => `tb3-perfil-pub:${conta}`
interface Pub {
  h: string
  pendente: boolean
}
const marcarPub = (conta: string, json: string, pendente: boolean) => gravarPequeno(chavePerfilPub(conta), JSON.stringify({ h: hashTexto(json), pendente } satisfies Pub))
/** chave de um envio pendente ao banco: 'roger:yuri' ou 'visitante' */
const chaveEnvio = (conta: ContaId | null, persona: string) => (conta ? `${conta}:${persona}` : 'visitante')

const contaDaSessao = (s: Sessao | null | undefined): ContaId | null => (s && ehConta(s.conta) ? s.conta : null)
const contaDoEstado = (db: DB): ContaId | null => (ehConta(db.meta?.conta) ? (db.meta.conta as ContaId) : null)

/** A sessão do banco acabou (token inválido): o app pede pra entrar de novo. */
export class SessaoInvalida extends Error {
  constructor() {
    super('sessao invalida')
  }
}

// ───────────── quem está usando ─────────────
let alvo: { conta: ContaId | null; token: string | null } = { conta: null, token: null }

/** Passa a ler e gravar nas chaves de quem entrou (null = ninguém; visitante = mundo do Yuri no aparelho). */
export function usarSessao(s: Sessao | null) {
  const novo = { conta: contaDaSessao(s), token: s?.token ?? null }
  // outra sessão: o que está no ar com o token anterior (pendurado, talvez) não segura a fila da nova; a gravação
  // cortada continua pendente no aparelho e sobe depois. Da mesma conta que entrou com token: corta tudo (sobe já de
  // novo, com o token novo); das outras: só o que está no ar há mais de 3 s (o que acabou de sair, no Sair, segue).
  if (novo.conta !== alvo.conta || novo.token !== alvo.token) cortarEnvios(3000, novo.token ? novo.conta : null)
  alvo = novo
}

// ───────────── pedidos ao banco que dá pra cortar ─────────────
const emVoo = new Map<AbortController, { desde: number; conta: ContaId | null }>()

/** Um pedido ao banco com tempo limite que corta a conexão (e que cortarEnvios() corta antes). */
function cortavel<T>(fazer: (sinal: AbortSignal) => PromiseLike<T>, ms: number, conta: ContaId | null = null): Promise<T> {
  const ctrl = new AbortController()
  emVoo.set(ctrl, { desde: Date.now(), conta })
  const t = setTimeout(() => ctrl.abort(), ms)
  return comTempo(fazer(ctrl.signal), ms + 1000).finally(() => {
    clearTimeout(t)
    emVoo.delete(ctrl)
  })
}

/** Corta as gravações no ar há mais de `idadeMin` ms, e todas as da conta `daConta` (a rede voltou: todas). */
export function cortarEnvios(idadeMin = 0, daConta: ContaId | null = null) {
  const agora = Date.now()
  for (const [c, { desde, conta }] of [...emVoo]) {
    if (agora - desde < idadeMin && !(daConta && conta === daConta)) continue
    c.abort()
    emVoo.delete(c)
  }
}

/** A conta atual (null no visitante). */
export const contaAtual = () => alvo.conta

/**
 * Chave do aparelho de uma coisa que é de quem está usando (treino ao vivo em andamento, player da rotina,
 * rascunho da surpresa...): 'tb3:ao-vivo:v1@roger'. Sem isso, o treino de uma conta aparecia pro visitante.
 */
export const chaveDaSessao = (base: string) => `${base}@${alvo.conta ?? 'visitante'}`

// ───────────── aparelho: o básico ─────────────
function lerJSON<T>(k: string): T | null {
  try {
    const raw = window.localStorage.getItem(k)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

/** Grava uma coisa pequena (sessão, sync, perfis): sem abrir espaço apagando estados. */
function gravarPequeno(k: string, valor: string) {
  try {
    window.localStorage.setItem(k, valor)
    return true
  } catch {
    return false
  }
}

/** Tira uma chave do aparelho. `esquecer`: tira também da memória desta página. */
function removerChave(k: string, esquecer = true) {
  try {
    window.localStorage.removeItem(k)
  } catch {}
  if (esquecer) memo.delete(k)
  noAparelho.delete(k)
}

// Formato dos estados no aparelho:
//   'gz2|<versão do seed>|<imagens>|<json em gzip + base64>'   (o normal)
//   'js2|<versão do seed>|<imagens>|<json>'                     (sem CompressionStream, ou gravado na hora)
//   'gz1|<versão>|<gzip>' e o JSON puro: de antes (ainda abrem).
// As fotos em data URL (foto e capa das contas, que aparecem em todos os mundos) ficam uma vez só, em
// 'tb3-img:<hash>', e o estado guarda só a referência ('tb3img:<hash>'); <imagens> lista as que ele usa.
const IMG = 'tb3-img:'
const IMG_REF = 'tb3img:'

interface Guardado {
  tipo: 'gz' | 'js'
  versao: string | null
  imagens: string[]
  corpo: string
}

/** Separa o que está guardado numa chave (sem abrir o gzip). */
function partes(raw: string): Guardado {
  if (raw.startsWith('gz2|') || raw.startsWith('js2|')) {
    const a = raw.indexOf('|', 4)
    const b = raw.indexOf('|', a + 1)
    return { tipo: raw.startsWith('gz') ? 'gz' : 'js', versao: raw.slice(4, a), imagens: raw.slice(a + 1, b).split(',').filter(Boolean), corpo: raw.slice(b + 1) }
  }
  if (raw.startsWith(GZ)) {
    const a = raw.indexOf('|', GZ.length)
    return { tipo: 'gz', versao: raw.slice(GZ.length, a), imagens: [], corpo: raw.slice(a + 1) }
  }
  return { tipo: 'js', versao: raw.slice(0, 400).match(/"version":"([^"]*)"/)?.[1] ?? null, imagens: [], corpo: raw }
}

/** A versão do seed de um estado guardado, sem abrir tudo (null se não dá pra saber). */
const versaoGuardada = (raw: string) => partes(raw).versao

/** Hash curto de um texto (cyrb53, base 36). */
function hashTexto(s: string) {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + s.length.toString(36)
}

/** JSON com as fotos grandes trocadas por referência (e as fotos, pra gravar à parte). */
function semImagens(v: unknown): { json: string; imagens: Map<string, string> } {
  const imagens = new Map<string, string>()
  const json = JSON.stringify(v, (_k, x) => {
    if (typeof x === 'string' && x.length > 2048 && x.startsWith('data:image/')) {
      const h = hashTexto(x)
      imagens.set(h, x)
      return IMG_REF + h
    }
    return x
  })
  return { json, imagens }
}

/** Abre um JSON guardado, devolvendo as fotos no lugar das referências. */
function comImagens<T>(json: string): T {
  if (!json.includes(IMG_REF)) return JSON.parse(json) as T
  return JSON.parse(json, (_k, x) => {
    if (typeof x === 'string' && x.startsWith(IMG_REF)) {
      try {
        return window.localStorage.getItem(IMG + x.slice(IMG_REF.length)) ?? ''
      } catch {
        return ''
      }
    }
    return x
  }) as T
}

/** Grava as fotos que ainda não estão no aparelho. false se alguma não coube. */
function gravarImagens(imagens: Map<string, string>) {
  for (const [h, url] of imagens) {
    try {
      if (window.localStorage.getItem(IMG + h) !== null) continue
    } catch {}
    if (!gravar(IMG + h, url, new Set(imagens.keys()))) return false
  }
  return true
}

/** Tira as fotos que nenhum estado (nem os perfis) usa mais. */
function limparImagens(manter: Set<string> = new Set()): boolean {
  let tirou = false
  try {
    const usadas = new Set(manter)
    const chaves = Object.keys(window.localStorage)
    for (const k of chaves) if (ehChaveDeEstado(k) || k === PERFIS_KEY) for (const h of partes(window.localStorage.getItem(k) ?? '').imagens) usadas.add(h)
    for (const k of chaves) {
      if (k.startsWith(IMG) && !usadas.has(k.slice(IMG.length))) {
        window.localStorage.removeItem(k)
        tirou = true
      }
    }
  } catch {}
  return tirou
}

const ehChaveDeEstado = (k: string) => k === KEY || k.startsWith('tb3-estado:')

/** Tira os estados de seeds antigos (não abrem mais). Devolve true se tirou algum. */
function limparVelhos(): boolean {
  let tirou = false
  try {
    for (const k of Object.keys(window.localStorage)) {
      if (!ehChaveDeEstado(k)) continue
      const v = versaoGuardada(window.localStorage.getItem(k) ?? '')
      if (v !== null && v !== SEED_VERSION) {
        removerChave(k)
        tirou = true
      }
    }
  } catch {}
  return tirou
}

/** Tira estados de outras contas/personas que já estão no banco (voltam de lá ao abrir). */
function liberarSalvosNoBanco(manter: string): boolean {
  if (!supabaseAtivo) return false
  let tirou = false
  try {
    for (const k of Object.keys(window.localStorage)) {
      if (!k.startsWith('tb3-estado:') || k === manter) continue
      const [, conta, persona] = k.split(':')
      if (!ehConta(conta) || !persona) continue
      const s = lerSync(conta, persona)
      if (s.pendente || !s.remotoEm || pendentes.has(chaveEnvio(conta, persona))) continue
      removerChave(k, false)
      // sem a cópia do aparelho, a próxima abertura pega a do banco
      gravarSync(conta, persona, { remotoEm: null, pendente: false })
      tirou = true
    }
  } catch {}
  return tirou
}

/**
 * Grava no aparelho. Se faltar espaço, abre espaço só com o que dá pra recuperar (fotos sem uso, seed antigo,
 * estados que estão no banco e, por último, o do visitante) e tenta de novo. Nunca apaga o estado de uma
 * conta que só existe aqui. `imagensNovas`: fotos que acabaram de ser gravadas pra este valor (não saem).
 */
function gravar(k: string, valor: string, imagensNovas: Set<string> = new Set()) {
  if (gravarPequeno(k, valor)) return true
  const passos = [
    () => limparImagens(imagensNovas),
    limparVelhos,
    () => liberarSalvosNoBanco(k),
    () => (k !== KEY && window.localStorage.getItem(KEY) !== null ? (removerChave(KEY, false), true) : false),
    () => limparImagens(imagensNovas),
  ]
  for (const p of passos) {
    if (p() && gravarPequeno(k, valor)) return true
  }
  console.warn(`[tb3] sem espaço neste aparelho pra guardar ${k}: o estado segue na memória (e no banco, se ligado)`)
  return false
}

// ───────────── aparelho: os estados (comprimidos) ─────────────
const temGzip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined' && typeof Response !== 'undefined' && typeof Blob !== 'undefined'

async function gzipB64(texto: string): Promise<string> {
  const stream = new Blob([texto]).stream().pipeThrough(new CompressionStream('gzip'))
  const buf = new Uint8Array(await new Response(stream).arrayBuffer())
  let bin = ''
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(bin)
}

async function gunzipB64(b64: string): Promise<string> {
  const bin = atob(b64)
  const buf = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}

/** O estado mais novo de cada chave nesta página (o aparelho recebe comprimido, em segundo plano). */
const memo = new Map<string, DB>()
/** O que já está gravado no aparelho em cada chave. */
const noAparelho = new Map<string, DB>()
const timersLocal = new Map<string, ReturnType<typeof setTimeout>>()
const seqGrava = new Map<string, number>()

function validar(db: DB | null, k: string): DB | null {
  if (!db || db.version !== SEED_VERSION) return null
  if (k.startsWith('tb3-estado:')) {
    const [, conta, persona] = k.split(':')
    if (db.persona !== persona || contaDoEstado(db) !== conta) return null
  }
  return db
}

function guardarLido(k: string, db: DB | null) {
  if (db) {
    memo.set(k, db)
    noAparelho.set(k, db)
  }
  return db
}

/** Lê um estado sem esperar: o DB, null (não tem) ou undefined (está comprimido; use lerEstado). */
function lerEstadoJa(k: string): DB | null | undefined {
  const m = memo.get(k)
  if (m) return m
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(k)
  } catch {}
  if (!raw) return null
  const g = partes(raw)
  if (g.versao !== null && g.versao !== SEED_VERSION) return null
  if (g.tipo === 'gz') return temGzip() ? undefined : null
  try {
    return guardarLido(k, validar(comImagens<DB>(g.corpo), k))
  } catch {
    return null
  }
}

/** Lê um estado do aparelho (abre o comprimido). */
async function lerEstado(k: string): Promise<DB | null> {
  const ja = lerEstadoJa(k)
  if (ja !== undefined) return ja
  try {
    const json = await gunzipB64(partes(window.localStorage.getItem(k) ?? '').corpo)
    // enquanto abria, a página pode ter gravado um mais novo
    const m = memo.get(k)
    if (m) return m
    return guardarLido(k, validar(comImagens<DB>(json), k))
  } catch {
    return null
  }
}

/** Grava (comprimido) um estado no aparelho, com atraso curto; a memória já fica com ele. */
function gravarEstado(k: string, db: DB, atraso = 150) {
  memo.set(k, db)
  clearTimeout(timersLocal.get(k))
  timersLocal.set(
    k,
    setTimeout(() => void escrever(k), atraso),
  )
}

/** Grava `db` em `k` (o corpo já pronto). Fotos à parte; se elas não couberem, vai tudo junto, sem referência. */
function gravarCorpo(k: string, db: DB, tipo: 'gz' | 'js', corpo: string, imagens: Map<string, string>) {
  if (gravarImagens(imagens) && gravar(k, `${tipo}2|${SEED_VERSION}|${[...imagens.keys()].join(',')}|${corpo}`, new Set(imagens.keys()))) return true
  return gravar(k, JSON.stringify(db))
}

/**
 * O visitante ('tb3-demo') fica em JSON puro, como sempre foi: as ferramentas de medição (scripts/varredura,
 * botoes, comparar, fidelidade) semeiam e leem essa chave direto. É um estado só; os das contas é que comprimem.
 */
const emJsonPuro = (k: string) => k === KEY

async function escrever(k: string) {
  timersLocal.delete(k)
  const db = memo.get(k)
  if (!db || noAparelho.get(k) === db) return
  const n = (seqGrava.get(k) ?? 0) + 1
  seqGrava.set(k, n)
  if (emJsonPuro(k)) {
    if (gravar(k, JSON.stringify(db))) noAparelho.set(k, db)
    return
  }
  const { json, imagens } = semImagens(db)
  let tipo: 'gz' | 'js' = 'js'
  let corpo = json
  if (temGzip()) {
    try {
      corpo = await gzipB64(json)
      tipo = 'gz'
    } catch {}
  }
  // veio outro estado (ou uma gravação na hora) enquanto comprimia: esse fica pra quem veio depois
  if (seqGrava.get(k) !== n || memo.get(k) !== db) return
  if (gravarCorpo(k, db, tipo, corpo, imagens)) noAparelho.set(k, db)
}

/** Grava já, sem esperar a compressão (ao esconder a página, que pode não voltar). */
function escreverJa(k: string) {
  clearTimeout(timersLocal.get(k))
  timersLocal.delete(k)
  const db = memo.get(k)
  if (!db || noAparelho.get(k) === db) return
  seqGrava.set(k, (seqGrava.get(k) ?? 0) + 1)
  if (emJsonPuro(k)) {
    if (gravar(k, JSON.stringify(db))) noAparelho.set(k, db)
    return
  }
  const { json, imagens } = semImagens(db)
  if (gravarCorpo(k, db, 'js', json, imagens)) {
    noAparelho.set(k, db)
    // se a página continuar aberta (ou voltar), grava comprimido de novo pra não ocupar espaço à toa
    setTimeout(() => {
      if (noAparelho.get(k) === db && memo.get(k) === db) {
        noAparelho.delete(k)
        void escrever(k)
      }
    }, 2000)
  }
}

// ───────────── sincronia com o banco (por conta e persona) ─────────────
interface Sync {
  /** o `atualizado` do banco em que a cópia do aparelho se baseia */
  remotoEm: string | null
  /** a cópia do aparelho tem coisa que o banco ainda não recebeu */
  pendente: boolean
}
const lerSync = (conta: string, persona: string): Sync => lerJSON<Sync>(chaveSync(conta, persona)) ?? { remotoEm: null, pendente: false }
const gravarSync = (conta: string, persona: string, s: Sync) => gravarPequeno(chaveSync(conta, persona), JSON.stringify(s))

/** O mesmo instante (o banco devolve o mesmo texto; por via das dúvidas compara também como data). */
function mesmoInstante(a: string | null | undefined, b: string | null | undefined) {
  if (!a || !b) return false
  if (a === b) return true
  const x = Date.parse(a)
  return Number.isFinite(x) && x === Date.parse(b)
}

/** A persona em que a conta estava da última vez neste aparelho. */
export function ultimaPersona(conta: string | null = alvo.conta): PersonaId {
  if (!conta) return 'yuri'
  const p = lerJSON<{ persona?: string }>(chaveConta(conta))?.persona
  return p === 'iniciante' ? 'iniciante' : 'yuri'
}

/**
 * O estado salvo neste aparelho de uma persona da conta atual: o DB, null (não tem) ou 'abrindo' (está
 * comprimido: use carregarEstadoSalvo).
 */
export function estadoSalvo(persona: PersonaId): DB | null | 'abrindo' {
  if (!alvo.conta) return null
  const r = lerEstadoJa(chaveEstado(alvo.conta, persona))
  return r === undefined ? 'abrindo' : r
}

/** O estado salvo neste aparelho de uma persona da conta atual (abre o comprimido). */
export function carregarEstadoSalvo(persona: PersonaId): Promise<DB | null> {
  if (!alvo.conta) return Promise.resolve(null)
  return lerEstado(chaveEstado(alvo.conta, persona))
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

// ───────────── perfis ─────────────
/** Perfis guardados neste aparelho (o último que cada conta publicou ou que veio do banco). */
export function lerPerfisLocais(): Partial<Record<ContaId, Perfil>> {
  try {
    const raw = window.localStorage.getItem(PERFIS_KEY)
    return raw ? comImagens<Partial<Record<ContaId, Perfil>>>(partes(raw).corpo) : {}
  } catch {
    return {}
  }
}

/** Grava os perfis (as fotos ficam à parte, em 'tb3-img:', como nos estados). */
function gravarPerfisLocais(todos: Partial<Record<ContaId, Perfil>>) {
  const { json, imagens } = semImagens(todos)
  if (!gravarImagens(imagens) || !gravar(PERFIS_KEY, `js2|-|${[...imagens.keys()].join(',')}|${json}`, new Set(imagens.keys()))) gravar(PERFIS_KEY, JSON.stringify(todos))
}

function gravarPerfilLocal(conta: ContaId, p: Perfil) {
  const todos = lerPerfisLocais()
  todos[conta] = p
  gravarPerfisLocais(todos)
}

function limparPerfil(x: Record<string, unknown>): Partial<Perfil> {
  const o: Record<string, unknown> = {}
  for (const k of PERFIL_CAMPOS) if (x[k] !== undefined && x[k] !== null) o[k] = x[k]
  return o as Partial<Perfil>
}

const perfilPendente = new Set<ContaId>()
const timersPerfil = new Map<ContaId, ReturnType<typeof setTimeout>>()
const tentativasPerfil = new Map<ContaId, number>()

/** Lê os perfis do banco (leitura pública) e guarda no aparelho. Sem banco, devolve os do aparelho. */
export async function buscarPerfis(): Promise<Partial<Record<ContaId, Perfil>>> {
  const locais = lerPerfisLocais()
  const sb = supabase()
  if (!sb) return locais
  try {
    const { data, error } = await comTempo(sb.from('perfis').select('conta,nome,sobrenome,apelido,foto,capa,bio,bairro,cidade,genero'), 20000)
    if (error || !data) return locais
    for (const linha of data as Record<string, unknown>[]) {
      const conta = linha.conta
      if (!ehConta(conta)) continue
      // o meu perfil com gravação pendente fica como está no aparelho
      if (conta === alvo.conta && perfilPendente.has(conta)) continue
      locais[conta] = { ...(locais[conta] ?? {}), ...limparPerfil(linha) } as Perfil
    }
    gravarPerfisLocais(locais)
  } catch {}
  return locais
}

/** O erro é de dado recusado pelo banco (foto inválida, grande demais...): tentar de novo não adianta. */
const ehRecusa = (e: { code?: string } | null | undefined) => !!e && (e.code === '22023' || e.code === '54000' || e.code === '22001')

async function enviarPerfil(conta: ContaId, token: string, perfil: Perfil) {
  const sb = supabase()
  if (!sb) return
  const json = JSON.stringify(perfil)
  let erro: { code?: string; message?: string } | null = null
  try {
    const { error } = await cortavel((sinal) => sb.rpc('salvar_perfil', { token, perfil }).abortSignal(sinal), 15000, conta)
    erro = error
  } catch (e) {
    erro = { message: String(e) }
  }
  if (!erro || ehRecusa(erro) || ehSessaoInvalida(erro)) {
    if (erro && ehRecusa(erro)) console.warn('[tb3] o banco recusou o perfil:', erro)
    perfilPendente.delete(conta)
    tentativasPerfil.delete(conta)
    // sessão inválida: fica pendente pra próxima entrada
    marcarPub(conta, json, !!erro && ehSessaoInvalida(erro))
    return
  }
  perfilPendente.add(conta)
  marcarPub(conta, json, true)
  const n = tentativasPerfil.get(conta) ?? 0
  tentativasPerfil.set(conta, n + 1)
  clearTimeout(timersPerfil.get(conta))
  timersPerfil.set(
    conta,
    setTimeout(() => {
      const t = alvo.conta === conta ? alvo.token : null
      if (t) void enviarPerfil(conta, t, perfil)
    }, Math.min(60000, 5000 * 2 ** n)),
  )
}

/** Se a identidade de quem está usando mudou, guarda no aparelho e manda pro banco (com atraso curto). */
function publicarPerfil(db: DB, conta: ContaId | null, token: string | null) {
  if (!conta || db.persona !== 'yuri' || db.meId !== conta) return
  const eu = db.people.find((p) => p.id === conta)
  if (!eu) return
  const perfil = perfilDe(eu)
  const json = JSON.stringify(perfil)
  const pub = lerJSON<Pub>(chavePerfilPub(conta))
  if (pub && pub.h === hashTexto(json) && !pub.pendente) return
  // aparelho novo (ou estado recém-montado do seed): o perfil do seed não passa por cima do que a pessoa publicou
  if (!pub) {
    const seed = PEOPLE.find((p) => p.id === conta)
    if (seed && JSON.stringify(perfilDe(seed)) === json) return
  }
  gravarPerfilLocal(conta, perfil)
  if (!supabaseAtivo || !token) {
    marcarPub(conta, json, supabaseAtivo)
    return
  }
  perfilPendente.add(conta)
  marcarPub(conta, json, true)
  clearTimeout(timersPerfil.get(conta))
  timersPerfil.set(
    conta,
    setTimeout(() => void enviarPerfil(conta, token, perfil), 1200),
  )
}

/** Manda o perfil que ficou pendente (sessão sem banco que ganhou token, ou de outra vez). */
function republicarPendente(conta: ContaId, token: string) {
  const pub = lerJSON<Pub>(chavePerfilPub(conta))
  const perfil = lerPerfisLocais()[conta]
  if (pub?.pendente && perfil) void enviarPerfil(conta, token, perfil)
}

// ───────────── Supabase: seed e estado do visitante ─────────────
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

async function estadoRemotoVisitante(persona?: PersonaId): Promise<DB | null> {
  const sb = supabase()
  if (!sb) return null
  try {
    const { data, error } = await comTempo(sb.from('viewer_state').select('persona,seed_version,data').eq('viewer_id', viewerId()).maybeSingle(), 30000)
    if (error || !data) return null
    const s = data.data as DB
    if (data.seed_version !== SEED_VERSION || s?.version !== SEED_VERSION || contaDoEstado(s)) return null
    if (persona && data.persona !== persona) return null
    return s
  } catch {
    return null
  }
}

// ───────────── Supabase: estado da conta ─────────────
/** Token que não vale mais (sessão apagada ou vencida) ou que nem é um token (22P02: texto que não é uuid). */
function ehSessaoInvalida(e: { code?: string; message?: string } | null | undefined) {
  return !!e && (e.code === '28000' || e.code === '22P02' || /sessao invalida/i.test(e.message ?? ''))
}

let aoConflito: ((conta: ContaId, persona: PersonaId) => void) | null = null
let aoSessaoInvalida: ((conta: ContaId, token: string) => void) | null = null
/** O store escuta: outro aparelho gravou antes (abre o do banco) e a sessão acabou (pede pra entrar de novo). */
export function escutarBanco(o: { conflito?: typeof aoConflito; sessaoInvalida?: typeof aoSessaoInvalida }) {
  aoConflito = o.conflito ?? null
  aoSessaoInvalida = o.sessaoInvalida ?? null
}

/**
 * Em segundo plano, depois de abrir (e ao voltar pro app): o estado do banco, se ele é mais novo que a cópia do
 * aparelho (mudou em outro aparelho). Sem nada novo, null. Lança SessaoInvalida quando o token não vale mais.
 * `forcar`: devolve o do banco mesmo com mudança pendente no aparelho (conflito: outro aparelho gravou depois).
 * No visitante: a viewer_state deste aparelho ou, sem estado salvo, o seed das tabelas.
 */
export async function buscarRemoto(persona: PersonaId, forcar = false): Promise<DB | null> {
  if (!supabaseAtivo) return null
  const conta = alvo.conta
  if (!conta) {
    // o visitante é deste aparelho só: a cópia daqui (ou o que está indo pro banco) é sempre a mais nova
    if (pendentes.has(chaveEnvio(null, persona)) || lerEstadoJa(KEY) !== null) return null
    const remoto = await estadoRemotoVisitante(persona)
    if (remoto) return remoto
    return seedRemoto(persona)
  }
  const token = alvo.token
  const sb = supabase()
  if (!token || !sb) return null
  let res: { data: unknown; error: { code?: string; message?: string } | null }
  try {
    res = await comTempo(sb.rpc('carregar_estado', { token, persona }), 30000)
  } catch {
    return null
  }
  if (res.error) {
    if (ehSessaoInvalida(res.error)) throw new SessaoInvalida()
    return null
  }
  if (alvo.conta !== conta || alvo.token !== token) return null
  const r = res.data as { seed_version?: string; data?: DB; atualizado?: string } | null
  const k = chaveEstado(conta, persona)
  const ke = chaveEnvio(conta, persona)
  // lido depois da resposta: o que a pessoa mexeu enquanto o banco respondia conta
  const sync = lerSync(conta, persona)
  const temLocal = lerEstadoJa(k) !== null
  if (!forcar && (sync.pendente || pendentes.has(ke))) {
    // o aparelho tem coisa que o banco ainda não viu: ele manda (o banco confere se ninguém gravou antes)
    reenviar(conta, persona)
    return null
  }
  if (!r || !r.data || r.seed_version !== SEED_VERSION || r.data.version !== SEED_VERSION || r.data.persona !== persona || (contaDoEstado(r.data) ?? conta) !== conta) {
    // nada (válido) no banco: manda a cópia do aparelho, se houver
    if (temLocal) reenviar(conta, persona)
    return null
  }
  if (!forcar && temLocal && mesmoInstante(r.atualizado, sync.remotoEm)) return null
  // só vale (sync e cópia do aparelho) quando a tela aceitar: chegouDoBanco
  aguardando = { k, conta, persona, atualizado: r.atualizado ?? null, db: r.data }
  return r.data
}
let aguardando: { k: string; conta: ContaId; persona: PersonaId; atualizado: string | null; db: DB } | null = null

// ───────────── contrato ─────────────
let jaLimpou = false
let abriuNovo = false

/** O último loadInitial abriu um mundo novo (nada salvo neste aparelho): o banco e o perfil publicado valem. */
export const abriuMundoNovo = () => abriuNovo

/**
 * Estado inicial, sem esperar a rede: o salvo neste aparelho (mesma versão do seed) ou o mundo da conta
 * (no visitante, o seed do Yuri). `fresh` ignora o salvo.
 */
export async function loadInitial(persona?: PersonaId, fresh = false): Promise<DB | null> {
  if (typeof window === 'undefined') return null
  if (!jaLimpou) {
    jaLimpou = true
    limparVelhos()
    limparImagens()
  }
  abriuNovo = false
  const conta = alvo.conta
  if (!conta) {
    if (!fresh) {
      const local = await lerEstado(KEY)
      if (local && !contaDoEstado(local) && (!persona || local.persona === persona)) return local
    }
    return seedDB(persona ?? 'yuri')
  }
  const p = persona ?? ultimaPersona(conta)
  if (!fresh) {
    const local = await lerEstado(chaveEstado(conta, p))
    if (local) return local
  }
  return mundoNovo(conta, p)
}

/**
 * O mundo da conta numa persona, quando não há nada salvo neste aparelho: o do seed, com o perfil que a conta
 * publicou (guardado no aparelho). O banco, se tiver estado, chega depois e vale (a sincronia recomeça do zero).
 */
export function mundoNovo(conta: ContaId, persona: PersonaId): DB {
  abriuNovo = true
  if (!pendentes.has(chaveEnvio(conta, persona))) gravarSync(conta, persona, { remotoEm: null, pendente: false })
  const db = mundoDe(conta, persona)
  const meu = lerPerfisLocais()[conta]
  const eu = db.people.find((x) => x.id === conta)
  if (meu && eu) {
    const antes = { nome: eu.nome, genero: generoDaPessoa(eu) }
    aplicarPerfil(eu, meu)
    if (eu.nome !== antes.nome || generoDaPessoa(eu) !== antes.genero) renomearNosTextos(db, [antes.nome, nomeDoSeed(conta)], eu.nome, { de: antes.genero, para: generoDaPessoa(eu) })
  }
  return db
}

// ───────────── envios ao banco ─────────────
interface Envio {
  db: DB
  conta: ContaId | null
  persona: PersonaId
  token: string | null
}
/** O estado mais novo a mandar de cada conta e persona (e do visitante). */
const pendentes = new Map<string, Envio>()
const timersRemoto = new Map<string, ReturnType<typeof setTimeout>>()
const tentativas = new Map<string, number>()
let fila: Promise<void> = Promise.resolve()

/** O token pra mandar: o da sessão atual, se é a mesma conta (a sessão sem banco pode ter ganhado um). */
const tokenPara = (x: Envio) => (x.conta && x.conta === alvo.conta && alvo.token ? alvo.token : x.token)

async function enviar(ke: string): Promise<void> {
  const sb = supabase()
  const x = pendentes.get(ke)
  if (!sb || !x) return
  if (!x.conta) {
    try {
      const { error } = await cortavel((sinal) => sb.from('viewer_state').upsert({ viewer_id: viewerId(), persona: x.db.persona, seed_version: SEED_VERSION, data: x.db, updated_at: new Date().toISOString() }, { onConflict: 'viewer_id' }).abortSignal(sinal), 20000)
      if (error) throw error
      if (pendentes.get(ke) === x) pendentes.delete(ke)
    } catch {
      tentarDeNovo(ke)
    }
    return
  }
  const token = tokenPara(x)
  if (!token) return // sessão sem banco: fica pendente no aparelho e sobe quando houver token
  const { conta, db, persona } = x
  const sync = lerSync(conta, persona)
  let res: { data: unknown; error: { code?: string; message?: string } | null }
  try {
    res = await cortavel((sinal) => sb.rpc('salvar_estado', { token, persona, seed_version: SEED_VERSION, data: db, base: sync.remotoEm }).abortSignal(sinal), 20000, conta)
    // banco com a função antiga (sem `base`, antes da migração nova): grava sem a conferência
    if (res.error && (res.error.code === 'PGRST202' || res.error.code === '42883')) res = await cortavel((sinal) => sb.rpc('salvar_estado', { token, persona, seed_version: SEED_VERSION, data: db }).abortSignal(sinal), 20000, conta)
  } catch (e) {
    res = { data: null, error: { message: String(e) } }
  }
  if (res.error) {
    if (ehSessaoInvalida(res.error)) {
      // fica pendente no aparelho (sobe na próxima entrada); se é a sessão de agora, o app pede pra entrar de novo
      if (alvo.conta === conta && alvo.token === token) aoSessaoInvalida?.(conta, token)
      return
    }
    tentarDeNovo(ke)
    return
  }
  tentativas.delete(ke)
  const r = (res.data ?? {}) as { atualizado?: string; conflito?: boolean }
  if (r.conflito) {
    // outro aparelho gravou depois da versão em que esta cópia se baseia: vale o do banco (o que estava na fila
    // desta conta e persona se baseava na mesma cópia velha e sai junto)
    pendentes.delete(ke)
    gravarSync(conta, persona, { remotoEm: sync.remotoEm, pendente: false })
    if (alvo.conta === conta) aoConflito?.(conta, persona)
    return
  }
  const em = typeof res.data === 'string' ? res.data : (r.atualizado ?? null)
  // só deixa de ser pendente se ninguém mexeu depois (essa conta e persona; as outras não contam)
  const mexeuDepois = pendentes.get(ke) !== x
  if (!mexeuDepois) pendentes.delete(ke)
  gravarSync(conta, persona, { remotoEm: em ?? sync.remotoEm, pendente: mexeuDepois })
}

function tentarDeNovo(ke: string) {
  // fica pendente no aparelho e tenta de novo (5 s, 10 s, 20 s... até 1 min)
  const n = tentativas.get(ke) ?? 0
  tentativas.set(ke, n + 1)
  clearTimeout(timersRemoto.get(ke))
  timersRemoto.set(
    ke,
    setTimeout(
      () => {
        timersRemoto.delete(ke)
        if (pendentes.has(ke)) void dispararEnvio(ke)
      },
      Math.min(60000, 5000 * 2 ** n),
    ),
  )
}

/** Um envio de cada vez (cada um com tempo limite: um pedido pendurado não prende a fila). */
function dispararEnvio(ke: string): Promise<void> {
  clearTimeout(timersRemoto.get(ke))
  timersRemoto.delete(ke)
  const p = fila.then(() => enviar(ke)).catch(() => {})
  fila = p
  return p
}

function agendarRemoto(db: DB, conta: ContaId | null, token: string | null, atraso = 1500) {
  if (!supabaseAtivo) return
  const ke = chaveEnvio(conta, db.persona)
  pendentes.set(ke, { db, conta, persona: db.persona, token })
  if (conta) {
    const s = lerSync(conta, db.persona)
    if (!s.pendente) gravarSync(conta, db.persona, { ...s, pendente: true })
  }
  clearTimeout(timersRemoto.get(ke))
  timersRemoto.set(
    ke,
    setTimeout(() => void dispararEnvio(ke), atraso),
  )
}

/** Manda de novo pro banco o estado mais novo desta conta e persona (o da memória ou o do aparelho). */
function reenviar(conta: ContaId, persona: PersonaId) {
  const ke = chaveEnvio(conta, persona)
  const ja = pendentes.get(ke)
  if (ja) {
    void dispararEnvio(ke)
    return
  }
  const k = chaveEstado(conta, persona)
  const token = alvo.conta === conta ? alvo.token : null
  void lerEstado(k).then((db) => {
    if (db && !pendentes.has(ke)) agendarRemoto(db, conta, token, 0)
  })
}

/** A sessão ganhou token (entrou sem banco e o banco voltou): sobe o que ficou pendente nas duas personas. */
export function subirPendentes(conta: ContaId) {
  if (!supabaseAtivo || alvo.conta !== conta || !alvo.token) return
  for (const persona of ['yuri', 'iniciante'] as PersonaId[]) {
    if (lerSync(conta, persona).pendente || pendentes.has(chaveEnvio(conta, persona))) reenviar(conta, persona)
  }
  republicarPendente(conta, alvo.token)
}

/**
 * O estado que acabou de abrir (do aparelho ou do mundo da conta): guarda no aparelho, mas não manda de novo
 * pro banco, a não ser que esteja pendente de outra vez.
 */
export function abrirEstado(db: DB, s: Sessao | null = null) {
  const conta = s ? contaDaSessao(s) : alvo.conta
  const token = s ? s.token : alvo.token
  const k = conta ? chaveEstado(conta, db.persona) : KEY
  if (memo.get(k) !== db) gravarEstado(k, db)
  if (conta) gravarPequeno(chaveConta(conta), JSON.stringify({ persona: db.persona }))
  if (conta && token && supabaseAtivo && lerSync(conta, db.persona).pendente && !pendentes.has(chaveEnvio(conta, db.persona))) agendarRemoto(db, conta, token, 0)
  if (conta && token && supabaseAtivo) republicarPendente(conta, token)
}

/** Estado que veio do banco e já entrou na tela: vira a cópia do aparelho (sem pendência) e não volta pro banco. */
export function chegouDoBanco(db: DB) {
  const conta = contaDoEstado(db)
  const k = conta ? chaveEstado(conta, db.persona) : KEY
  if (conta && aguardando && aguardando.db === db) {
    pendentes.delete(chaveEnvio(conta, db.persona))
    gravarSync(conta, db.persona, { remotoEm: aguardando.atualizado, pendente: false })
  }
  if (aguardando?.db === db) aguardando = null
  if (memo.get(k) !== db) gravarEstado(k, db)
  ultimoRemoto = db
  // o perfil publicado acompanha o estado que valeu (ex.: depois de um conflito, o deste aparelho não fica lá)
  if (conta && conta === alvo.conta) publicarPerfil(db, conta, alvo.token)
}
let ultimoRemoto: DB | null = null

/**
 * Salva o estado da sessão `s` (com atraso curto no aparelho e ~1,5 s no Supabase, pra não travar a interface).
 * A chave sai da sessão e do próprio estado (meta.conta): um mundo nunca é gravado na chave de outra sessão.
 */
export function persist(db: DB, s?: Sessao | null) {
  if (typeof window === 'undefined') return
  const sessao = s === undefined ? null : s
  const conta = s === undefined ? alvo.conta : contaDaSessao(sessao)
  const token = s === undefined ? alvo.token : (sessao?.token ?? null)
  if (s !== undefined && !sessao) return
  if (contaDoEstado(db) !== conta) return
  const k = conta ? chaveEstado(conta, db.persona) : KEY
  if (memo.get(k) === db) return
  gravarEstado(k, db)
  if (conta && ultimaPersona(conta) !== db.persona) gravarPequeno(chaveConta(conta), JSON.stringify({ persona: db.persona }))
  // o que acabou de chegar do banco não volta pra ele
  if (db === ultimoRemoto) return
  publicarPerfil(db, conta, token)
  if (supabaseAtivo) agendarRemoto(db, conta, token)
}

/**
 * Grava já o que ainda não está no aparelho e manda pro banco o que estiver pendente.
 * `urgente` (a página está sumindo: pagehide, aba escondida): grava na hora, sem esperar a compressão.
 * Sem urgência (sair, trocar de conta ou de persona): comprime já, sem o atraso.
 */
export function flush(urgente = false): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  const gravando: Promise<void>[] = []
  for (const [k, db] of [...memo.entries()]) {
    if (noAparelho.get(k) === db) continue
    if (urgente) escreverJa(k)
    else {
      clearTimeout(timersLocal.get(k))
      gravando.push(escrever(k))
    }
  }
  const envios = supabaseAtivo ? [...pendentes.keys()].map((ke) => dispararEnvio(ke)) : []
  return Promise.all([...gravando, ...envios]).then(() => undefined)
}

/** Esquece o estado salvo neste aparelho (visitante) ou de uma persona da conta atual (o próximo persist grava o novo). */
export function clearSaved(persona?: PersonaId) {
  if (!alvo.conta) removerChave(KEY)
  else if (persona) {
    const k = chaveEstado(alvo.conta, persona)
    clearTimeout(timersLocal.get(k))
    timersLocal.delete(k)
    removerChave(k)
  }
}
