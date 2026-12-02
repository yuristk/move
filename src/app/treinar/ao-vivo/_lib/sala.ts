// Ajudantes do pacote "treinar ao vivo": qual é a sala de agora, quem está nela, textos do passe.
// Só LEEM o estado, menos `convidar` e `chegarNaSala`, que rodam dentro de update(d => ...).
import type { DB, Modalidade, Person, Session, SessionParticipant } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addMin, diaBR, horaCurta, joinSession, ms, novoId, passLevel, startSession } from '@/lib/economy'

export const NOME_MOD: Record<Modalidade, string> = {
  corrida: 'Corrida',
  caminhada: 'Caminhada',
  academia: 'Academia',
  natacao: 'Natação',
  funcional: 'Funcional',
  'em-casa': 'Treino em casa',
}

/** Modalidades com mapa e km (as outras têm tela própria). */
export const COM_MAPA: Modalidade[] = ['corrida', 'caminhada']

/** Sessão terminada, cancelada ou velha demais pra ainda estar "aberta agora". */
export function sessaoVencida(db: DB, s: Session) {
  if (s.status === 'encerrada' || s.status === 'cancelada') return true
  const agora = ms(db.clock)
  const fim = ms(s.inicio) + (s.duracaoMin + 10) * 60_000
  return agora > fim
}

export function participante(db: DB, sessionId: string, personId: string): SessionParticipant | undefined {
  return db.sessionParticipants.find((p) => p.sessionId === sessionId && p.personId === personId)
}

/** Já treinei nessa sessão (o treino foi gravado)? */
export function jaTreinei(db: DB, sessionId: string) {
  return db.activities.some((a) => a.sessionId === sessionId && a.personId === db.meId)
}

/**
 * A sala de agora: a pedida na URL, a que eu já estou (aberta ou ao vivo, de hoje) ou o treino de
 * agora do grupo (se começa em até 90 min ou já está aberto).
 */
export function salaAtual(db: DB, pedida?: string | null): Session | null {
  if (pedida) {
    const s = db.sessions.find((x) => x.id === pedida)
    if (s && !sessaoVencida(db, s) && !jaTreinei(db, s.id)) return s
  }
  const hoje = S.hoje(db)
  const minha = db.sessions
    .filter((s) => (s.status === 'aberta' || s.status === 'ao-vivo') && diaBR(s.inicio) === hoje && !sessaoVencida(db, s) && !jaTreinei(db, s.id))
    .filter((s) => participante(db, s.id, db.meId)?.presente)
    .sort((a, b) => ms(b.abertaEm ?? b.inicio) - ms(a.abertaEm ?? a.inicio))[0]
  if (minha) return minha
  const agora = S.treinoDeAgora(db)
  if (agora && !sessaoVencida(db, agora.session) && (agora.session.status === 'aberta' || agora.session.status === 'ao-vivo' || agora.minutos <= 90)) return agora.session
  return null
}

/** Treino marcado pra mais tarde hoje (pra sugerir abrir a sala). */
export function maisTardeHoje(db: DB): Session | null {
  const agora = S.treinoDeAgora(db)
  if (agora && !sessaoVencida(db, agora.session) && agora.minutos > 90) return agora.session
  return null
}

export interface NaSala {
  person: Person
  eu: boolean
  presente: boolean
  rsvp: string | null
  status: string | null
  statusTipo: string | null
  entrouEm: string | null
  convidado: boolean
}

/** Quem está ligado à sala: eu primeiro, depois quem entrou, quem confirmou e quem foi convidado. */
export function quemNaSala(db: DB, s: Session): NaSala[] {
  const parts = db.sessionParticipants.filter((p) => p.sessionId === s.id)
  const convites = new Set(db.invites.filter((i) => i.sessionId === s.id && i.status === 'pendente').map((i) => i.paraId))
  const lista: NaSala[] = []
  for (const p of parts) {
    const person = S.pessoa(db, p.personId)
    if (!person) continue
    if (p.personId !== db.meId && !p.presente && p.rsvp !== 'vou' && !convites.has(p.personId)) continue
    if (p.rsvp === 'nao' && !p.presente) continue
    lista.push({ person, eu: p.personId === db.meId, presente: p.presente, rsvp: p.rsvp, status: p.status, statusTipo: p.statusTipo, entrouEm: p.entrouEm, convidado: convites.has(p.personId) && !p.presente && p.rsvp !== 'vou' })
  }
  const ordem = (x: NaSala) => (x.eu ? 0 : x.presente ? 1 : x.rsvp === 'vou' ? 2 : 3)
  return lista.sort((a, b) => ordem(a) - ordem(b) || ms(a.entrouEm ?? '2100-01-01T00:00:00-03:00') - ms(b.entrouEm ?? '2100-01-01T00:00:00-03:00'))
}

/** Quem corre junto na simulação: quem entrou ou confirmou "Eu vou" (sem mim). */
export function corredores(db: DB, s: Session): Person[] {
  return db.sessionParticipants
    .filter((p) => p.sessionId === s.id && p.personId !== db.meId && (p.presente || p.rsvp === 'vou'))
    .map((p) => S.pessoa(db, p.personId))
    .filter(Boolean) as Person[]
}

/** "Trio das 6h" → "trio"; outro grupo → "grupo"; sem grupo → "pessoal". */
export function apelidoDoGrupo(db: DB, s: Session | null) {
  if (!s) return 'pessoal'
  const g = s.grupoId ? S.grupo(db, s.grupoId) : null
  if (!g) return 'pessoal'
  return /^trio/i.test(g.nome) ? 'trio' : 'grupo'
}

/** Artigo do nome do grupo: "o Trio das 6h", "a Caminhada com a Jú". */
export const artigo = (nome: string) => (/^\S*a\b/i.test(nome.trim()) ? 'a' : 'o')
/** "do Trio das 6h", "da Corrida da Praça". */
export const doNome = (nome: string) => `d${artigo(nome)} ${nome}`

/** "482615" → "482 615" */
export const codigoBonito = (c: string) => (c.length === 6 ? `${c.slice(0, 3)} ${c.slice(3)}` : c)

/** Nome do marco do nível ("Reta final" → "Reta Final"). */
export function nomeDoNivel(n: number) {
  const r = passLevel(n)?.gratis?.rotulo ?? ''
  return r.replace(/(^|\s)(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase())
}

/** Nome curto do prêmio grátis ('Kit Reta Final: Turbo 24 h + medalha "Reta Final"' → 'Turbo 24 h + medalha'). */
export function premioCurto(nome: string) {
  const depois = nome.includes(':') ? nome.slice(nome.indexOf(':') + 1) : nome
  return depois.replace(/["“][^"”]*["”]/g, '').replace(/\s+/g, ' ').trim()
}

/** "em 25 min", "rolando há 8 min", "Hoje, 19h". */
export function quandoSessao(db: DB, s: Session) {
  const min = Math.round((ms(s.inicio) - ms(db.clock)) / 60000)
  if (s.status === 'ao-vivo' || min <= 0) return { texto: `Rolando há ${Math.max(1, -min)} min`, rolando: true }
  if (min <= 90) return { texto: `em ${min} min`, rolando: false }
  return { texto: `às ${horaCurta(s.inicio)}`, rolando: false }
}

/** Convida alguém pra sala (sem XP: carinho não é moeda). Use dentro de update. */
export function convidar(d: DB, sessionId: string, personId: string) {
  if (d.invites.some((i) => i.sessionId === sessionId && i.paraId === personId && i.status === 'pendente')) return
  const s = d.sessions.find((x) => x.id === sessionId)
  if (!s) return
  if (!d.sessionParticipants.some((p) => p.sessionId === sessionId && p.personId === personId)) {
    d.sessionParticipants.push({ id: `sp-${sessionId}-${personId}`, sessionId, personId, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null })
  }
  d.invites.push({ id: novoId(d, 'inv'), tipo: 'treino', grupoId: s.grupoId, sessionId, deId: d.meId, paraId: personId, em: d.clock, status: 'pendente', texto: null })
}

/** Simula a chegada de quem disse "tô indo" (o app da pessoa marca "cheguei na praça"). Use dentro de update. */
export function chegarNaSala(d: DB, sessionId: string, personId: string, lugar: string) {
  const p = d.sessionParticipants.find((x) => x.sessionId === sessionId && x.personId === personId)
  if (!p || p.presente) return
  p.presente = true
  p.entrouEm = d.clock
  p.status = lugar ? `cheguei ${lugar}` : 'cheguei'
  p.statusTipo = 'cheguei'
  const person = d.people.find((x) => x.id === personId)
  if (person) person.status = { texto: p.status, tipo: 'cheguei', em: d.clock }
}

/** Simula a resposta de quem foi convidado agora: aceita e avisa "tô indo". Use dentro de update. */
export function aceitarConvite(d: DB, sessionId: string, personId: string) {
  const inv = d.invites.find((i) => i.sessionId === sessionId && i.paraId === personId && i.status === 'pendente')
  if (inv) inv.status = 'aceito'
  const p = d.sessionParticipants.find((x) => x.sessionId === sessionId && x.personId === personId)
  if (!p || p.presente) return
  p.rsvp = 'vou'
  p.rsvpEm = d.clock
  p.status = 'tô indo'
  p.statusTipo = 'indo'
}

/**
 * Começa a sessão pra todo mundo da sala. Se o horário marcado está a até 45 min, a sala começa
 * no horário marcado (o relógio da simulação vai até lá); quem confirmou "Eu vou" entra junto.
 * Use dentro de update.
 */
export function comecarSessao(d: DB, sessionId: string) {
  const s = d.sessions.find((x) => x.id === sessionId)
  if (!s) return null
  if (s.status !== 'ao-vivo') {
    const falta = ms(s.inicio) - ms(d.clock)
    if (falta > 0 && falta <= 45 * 60_000) d.clock = s.inicio
    const lugar = noLugar(d, s.placeId)
    for (const p of d.sessionParticipants.filter((x) => x.sessionId === s.id && x.personId !== d.meId && x.rsvp === 'vou' && !x.presente)) chegarNaSala(d, s.id, p.personId, lugar)
    startSession(d, s.id)
  }
  const eu = d.sessionParticipants.find((x) => x.sessionId === s.id && x.personId === d.meId)
  if (!eu?.presente) joinSession(d, s.id)
  return s
}

/** "na praça", "na pista", "na academia"… pelo tipo do lugar. */
export function noLugar(db: DB, placeId: string | null) {
  const pl = placeId ? db.places.find((p) => p.id === placeId) : null
  if (!pl) return ''
  return { praca: 'na praça', parque: 'no parque', pista: 'na pista', academia: 'na academia', piscina: 'na piscina', retirada: 'no ponto' }[pl.tipo] ?? ''
}

/** Lugares da lista TB3 que servem pra modalidade. */
export function lugaresPara(db: DB, m: Modalidade) {
  const tipos = m === 'academia' ? ['academia'] : m === 'natacao' ? ['piscina'] : ['praca', 'parque', 'pista']
  return db.places.filter((p) => p.listaTB3 && tipos.includes(p.tipo))
}

/** O que aparece pra todo mundo da sala. */
export function apareceParaTodos(s: Session) {
  if (s.modalidade === 'academia') return 'Tempo, quem tá junto e as séries'
  if (s.modalidade === 'natacao') return 'Metros, tempo e quem nada junto'
  const partes = ['Km juntos', 'tempo']
  if (s.metaKm) partes.push(`meta de ${String(s.metaKm).replace('.', ',')} km`)
  if (s.mapaSala !== false) partes.push('mapa')
  return partes.length > 2 ? `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}` : partes.join(' e ')
}

/** Data/hora ISO somando segundos. */
export const somarSeg = (iso: string, seg: number) => addMin(iso, seg / 60)

/** Ritmo de cada papel na simulação (s/km). A chave é o papel do seed: 'yuri' é quem está com o celular. */
const RITMO_CORRIDA: Record<string, number> = { yuri: 372, roger: 364, ana: 371, ju: 395, duda: 378, marcos: 384, lucas: 366, leo: 420 }
const RITMO_CAMINHADA: Record<string, number> = { yuri: 670, roger: 650, ana: 662, ju: 690, marcos: 700, lucas: 680, leo: 760, duda: 668 }

/** Ritmo de cada um na simulação (s/km). O ritmo é atividade e segue o papel (src/data/mundo.ts): na conta
 *  do Roger ou da Ana, quem está com o celular corre no ritmo do papel do usuário e o Yuri, colega, no da conta. */
export function ritmoDe(db: Pick<DB, 'meId' | 'meta'>, personId: string, m: Modalidade) {
  const conta = db.meta?.conta
  const papel = conta && conta !== 'yuri' && db.meId === conta ? (personId === conta ? 'yuri' : personId === 'yuri' ? conta : personId) : personId
  return (m === 'caminhada' ? RITMO_CAMINHADA[papel] ?? 700 : RITMO_CORRIDA[papel] ?? 385) as number
}
