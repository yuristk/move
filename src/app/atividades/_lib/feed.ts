// Lógica do feed (CFeed): leitura com filtros, silenciados por pessoa e por tipo, seções por semana,
// frases de "Boa!" e as ações locais da tela (Boa! que alterna, silenciar, filtros salvos, mostrar no card).
// XP nunca é calculado aqui: o "Boa!" vale 0 XP e usa sendBoa da economia.
import type { Activity, DB, FeedAjustes, Modalidade, Person, Post } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addDias, diaBR, diaSemana, horaCurta, ms, segundaDe, sendBoa, MESES_CURTOS } from '@/lib/economy'

export const FILTROS_FIXOS = [
  { id: 'todos', nome: 'Todos' },
  { id: 'grupos', nome: 'Meus grupos' },
  { id: 'eu', nome: 'Só eu' },
] as const

export const NOME_MOD: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Em casa' }
const PLURAL_MOD: Record<Modalidade, string> = { corrida: 'corridas', caminhada: 'caminhadas', academia: 'treinos de academia', natacao: 'treinos de natação', funcional: 'treinos funcionais', 'em-casa': 'treinos em casa' }
const DIAS_NOME = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export const MOSTRAR_PADRAO: FeedAjustes['mostrar'] = { mapa: true, foto: true, numeros: true }

/** Ajustes do feed com padrão seguro. */
export function ajustesFeed(db: DB): FeedAjustes {
  const f = (db.settings.feed ?? {}) as Partial<FeedAjustes>
  return {
    filtro: f.filtro ?? 'todos',
    filtrosSalvos: f.filtrosSalvos ?? [],
    mostrar: { ...MOSTRAR_PADRAO, ...(f.mostrar ?? {}) },
    silenciados: f.silenciados ?? [],
  }
}

// ─────────────────────────── silenciar por tipo ───────────────────────────
/** Chave de tipo de um treino: 'mod:corrida:sozinho' (corridas sozinho) ou 'mod:academia' (treinos de academia). */
export function chaveTipo(a: Activity | null): string | null {
  if (!a) return null
  return a.emGrupo || a.modalidade === 'academia' || a.modalidade === 'natacao' ? `mod:${a.modalidade}` : `mod:${a.modalidade}:sozinho`
}
export function nomeTipo(chave: string): string {
  if (chave === 'avisos-nivel') return 'os avisos de nível do passe'
  const [, m, s] = chave.split(':')
  const base = PLURAL_MOD[m as Modalidade] ?? 'esse tipo de treino'
  return s ? `${base} sozinho` : base
}

export interface Silencio {
  id: string
  pessoa: Person | null
  nome: string
}
export function silencios(db: DB): Silencio[] {
  return ajustesFeed(db).silenciados.map((id) => {
    if (id === 'avisos-nivel' || id.startsWith('mod:')) return { id, pessoa: null, nome: nomeTipo(id) }
    const p = S.pessoa(db, id) ?? null
    return { id, pessoa: p, nome: p?.nome ?? id }
  })
}
export function fraseSilenciados(db: DB) {
  const l = silencios(db)
  if (!l.length) return 'Ninguém silenciado. Quem você silenciar some só do seu feed.'
  const nomes = l.map((x) => x.nome)
  const frase = nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
  return `${frase[0].toUpperCase()}${frase.slice(1)}. Ninguém é avisado.`
}

// ─────────────────────────── itens do feed ───────────────────────────
export interface ItemFeed {
  post: Post
  autor: Person
  com: Person[]
  activity: Activity | null
  grupo: ReturnType<typeof S.grupo> | null
  reacoes: ReturnType<typeof S.reacoes>
  comentarios: number
  /** estou no post (autor ou junto) */
  meu: boolean
  /** sou o autor */
  autorEu: boolean
}

/** O post de desafio sai 1 min depois do treino que fechou o desafio: conta como já publicado. */
const publicado = (db: DB, p: Post) => ms(p.em) <= ms(db.clock) || (p.tipo === 'desafio' && ms(p.em) - 60_000 <= ms(db.clock))

/** Ordem no feed: o desafio fechado vem logo depois do treino que o fechou. */
const ordem = (p: Post) => ms(p.em) - (p.tipo === 'desafio' ? 120_000 : 0)

export function itensFeed(db: DB, filtro: string): ItemFeed[] {
  const aj = ajustesFeed(db)
  const grupos = S.meusGrupos(db).map((g) => g.id)
  // "Meus grupos": o que o pessoal dos seus grupos fez (em grupo ou sozinho, como a corrida do Roger na sexta)
  const doGrupo = new Set(grupos.flatMap((g) => S.membros(db, g).map((p) => p.id)))
  const visiveis = new Set([db.meId, ...db.people.filter((p) => p.amigo).map((p) => p.id), ...doGrupo])
  const salvo = aj.filtrosSalvos.find((f) => f.id === filtro)
  const sil = new Set(aj.silenciados)
  return db.posts
    .filter((p) => p.tipo !== 'recado' && publicado(db, p))
    .filter((p) => [p.autorId, ...p.comIds].some((id) => visiveis.has(id)))
    .map((p) => ({ p, a: p.activityId ? db.activities.find((x) => x.id === p.activityId) ?? null : null }))
    .filter(({ p, a }) => {
      const dentro = [p.autorId, ...p.comIds]
      if (dentro.includes(db.meId)) return true
      if (sil.has(p.autorId)) return false
      const k = chaveTipo(a)
      return !(k && sil.has(k))
    })
    .filter(({ p, a }) => {
      const dentro = [p.autorId, ...p.comIds]
      if (filtro === 'eu') return dentro.includes(db.meId)
      if (filtro === 'grupos') return (!!p.grupoId && grupos.includes(p.grupoId)) || dentro.some((id) => doGrupo.has(id))
      if (salvo?.grupoId) return p.grupoId === salvo.grupoId
      if (salvo?.modalidade) return a?.modalidade === salvo.modalidade
      return true
    })
    .sort((x, y) => ordem(y.p) - ordem(x.p))
    .map(({ p, a }) => ({
      post: p,
      autor: S.pessoa(db, p.autorId) as Person,
      com: S.pessoas(db, p.comIds),
      activity: a,
      grupo: p.grupoId ? S.grupo(db, p.grupoId) ?? null : null,
      reacoes: S.reacoes(db, p.id),
      comentarios: S.comentarios(db, p.id).length,
      meu: p.autorId === db.meId || p.comIds.includes(db.meId),
      autorEu: p.autorId === db.meId,
    }))
    .filter((x) => x.autor)
}

export interface Secao {
  id: string
  titulo: string
  itens: ItemFeed[]
}
/** Hoje, Essa semana e as semanas anteriores (uma seção por semana). */
export function secoes(db: DB, itens: ItemFeed[]): { atuais: Secao[]; anteriores: Secao[] } {
  const hj = S.hoje(db)
  const seg = segundaDe(db.clock)
  const hoje = itens.filter((i) => diaBR(i.post.em) === hj)
  const semana = itens.filter((i) => diaBR(i.post.em) !== hj && diaBR(i.post.em) >= seg)
  const resto = itens.filter((i) => diaBR(i.post.em) < seg)
  const atuais: Secao[] = []
  if (hoje.length) atuais.push({ id: 'hoje', titulo: 'Hoje', itens: hoje })
  if (semana.length) atuais.push({ id: 'semana', titulo: 'Essa semana', itens: semana })
  const anteriores: Secao[] = []
  for (const i of resto) {
    const s = segundaDe(diaBR(i.post.em))
    let sec = anteriores.find((x) => x.id === s)
    if (!sec) {
      const fim = addDias(s, 6)
      const [, m1, d1] = s.split('-').map(Number)
      const [, m2, d2] = fim.split('-').map(Number)
      const titulo = s === addDias(seg, -7) ? 'Semana passada' : m1 === m2 ? `${d1} a ${d2} ${MESES_CURTOS[m2 - 1]}` : `${d1} ${MESES_CURTOS[m1 - 1]} a ${d2} ${MESES_CURTOS[m2 - 1]}`
      sec = { id: s, titulo, itens: [] }
      anteriores.push(sec)
    }
    sec.itens.push(i)
  }
  return { atuais, anteriores }
}

// ─────────────────────────── textos ───────────────────────────
/** "Roger, Ana e você" (você sempre por último). */
export function nomesDoPost(db: DB, it: ItemFeed) {
  const ids = [it.post.autorId, ...it.post.comIds]
  const ordem = [...ids.filter((id) => id !== db.meId), ...ids.filter((id) => id === db.meId)]
  return S.juntarNomes(db, ordem)
}
/** Pessoas do post na ordem do desenho: os outros e você no fim. */
export function pessoasDoPost(db: DB, it: ItemFeed): Person[] {
  const ps = [it.autor, ...it.com]
  return [...ps.filter((p) => p.id !== db.meId), ...ps.filter((p) => p.id === db.meId)]
}

/** "6h15", "Sexta, 6h20", "28 nov, 6h15". */
export function quandoPost(db: DB, it: ItemFeed) {
  const ref = it.activity?.inicio ?? it.post.em
  const dia = diaBR(ref)
  const hj = S.hoje(db)
  const h = horaCurta(ref)
  if (dia === hj) return h
  if (dia >= addDias(hj, -6)) return `${DIAS_NOME[diaSemana(dia)]}, ${h}`
  const [, m, d] = dia.split('-').map(Number)
  return `${d} ${MESES_CURTOS[m - 1]}, ${h}`
}

const juntar = (ns: string[]) => (ns.length <= 1 ? ns[0] ?? '' : `${ns.slice(0, -1).join(', ')} e ${ns[ns.length - 1]}`)
/** Frase do "Boa!": "Jú, Duda e Marcos mandaram boa" / "Roger e Duda também" (quando eu mandei). */
export function fraseBoa(db: DB, it: ItemFeed) {
  const outros = it.reacoes.pessoas.filter((p) => p.id !== db.meId)
  const nomes = outros.map((p) => p.nome)
  const curta = nomes.length > 3 ? `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}` : juntar(nomes)
  if (it.reacoes.euMandei) return { pessoas: outros, frase: nomes.length ? `${curta} também` : 'Você mandou a primeira', quebra: nomes.length > 1 }
  if (!nomes.length) return { pessoas: outros, frase: it.autorEu && it.post.tipo !== 'desafio' ? 'Ninguém mandou boa ainda' : 'Manda a primeira boa', quebra: false }
  return { pessoas: outros, frase: `${curta} ${nomes.length === 1 ? 'mandou' : 'mandaram'} boa`, quebra: nomes.length > 1 }
}

/** O post precisa do "Boa!"? Nos posts que eu publiquei, não; no desafio do grupo e no treino de alguém em
 *  que eu fui junto, sim (como no desenho: "Ana e você", o Yuri já mandou boa pra Ana). */
export const temBoa = (it: ItemFeed) => it.post.tipo === 'desafio' || !it.autorEu

/** Pra quem vai o "Boa!": "pro Roger e pra Ana". */
export function praQuem(db: DB, it: ItemFeed) {
  const art = (p: Person) => (['Ana', 'Jú', 'Duda', 'Bia', 'Carla', 'Thaís', 'Thais'].includes(p.nome) ? 'pra' : 'pro')
  const ps = pessoasDoPost(db, it).filter((p) => p.id !== db.meId)
  return ps.map((p) => `${art(p)} ${p.nome}`).join(' e ')
}

// ─────────────────────────── ações (use dentro de update) ───────────────────────────
/** "Boa!" que alterna: manda (0 XP, via sendBoa) ou desfaz a sua. */
export function alternarBoa(d: DB, postId: string) {
  const i = d.reactions.findIndex((r) => r.postId === postId && r.personId === d.meId)
  if (i >= 0) {
    d.reactions.splice(i, 1)
    return false
  }
  sendBoa(d, postId)
  return true
}

export function setFiltro(d: DB, filtro: string) {
  d.settings.feed = { ...ajustesFeed(d), filtro }
}
export function setMostrar(d: DB, k: keyof FeedAjustes['mostrar'], v: boolean) {
  const f = ajustesFeed(d)
  d.settings.feed = { ...f, mostrar: { ...f.mostrar, [k]: v } }
}
export function silenciar(d: DB, id: string, on: boolean) {
  const f = ajustesFeed(d)
  const set = new Set(f.silenciados)
  if (on) set.add(id)
  else set.delete(id)
  d.settings.feed = { ...f, silenciados: Array.from(set) }
}
export function salvarFiltro(d: DB, o: { nome: string; grupoId?: string; modalidade?: Modalidade }) {
  const f = ajustesFeed(d)
  const base = o.grupoId ? `f-${o.grupoId}` : `f-${o.modalidade}`
  let id = base
  for (let n = 2; f.filtrosSalvos.some((x) => x.id === id); n++) id = `${base}-${n}`
  const novo = { id, nome: o.nome.trim() || 'Meu filtro', ...(o.grupoId ? { grupoId: o.grupoId } : {}), ...(o.modalidade ? { modalidade: o.modalidade } : {}) }
  d.settings.feed = { ...f, filtrosSalvos: [...f.filtrosSalvos, novo], filtro: id }
  return id
}
export function apagarFiltro(d: DB, id: string) {
  const f = ajustesFeed(d)
  d.settings.feed = { ...f, filtrosSalvos: f.filtrosSalvos.filter((x) => x.id !== id), filtro: f.filtro === id ? 'todos' : f.filtro }
}
/** Esconde (ou mostra) o mapa, a foto ou os números de um post meu (vale pra quem vê). */
export function esconderNoPost(d: DB, postId: string, k: 'mapa' | 'foto' | 'numeros', esconder: boolean) {
  const p = d.posts.find((x) => x.id === postId)
  if (!p || p.autorId !== d.meId) return false
  p.escondido = { ...p.escondido, [k]: esconder }
  return true
}
