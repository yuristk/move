// Treino ao vivo sem mapa (academia e natação): qual sessão, o cronômetro guardado no aparelho,
// quem está junto, o toque pra chamar alguém (com a resposta simulada da pessoa) e o fechamento.
// Só LÊ o estado, menos as funções marcadas "use dentro de update".
import type { DB, Modalidade, Person, Session } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addMin, codigoSessao, diaBR, horaBR, iso, ms, novoId, previsaoXP, semanaDaTemporada, startSession } from '@/lib/economy'
import { chaveDaSessao } from '@/lib/persist'

export type ModSemMapa = 'academia' | 'natacao'

export interface Recado {
  id: string
  deId: string // id da pessoa, ou 'sistema'
  texto: string
  em: number // segundo do treino (tempo total, com pausas)
  tipo: 'boa' | 'falta' | 'msg' | 'foto' | 'sistema' | 'resposta'
}

export interface Chamado {
  id: string // pessoa
  em: number // segundo em que chamou
  resposta: 'indo' | 'nao'
  respondeu: boolean
  chegaEm: number | null // segundo em que chega (null = não vem)
  chegou: boolean
}

export interface TreinoLocal {
  v: 1
  meId: string
  persona: string
  modalidade: ModSemMapa
  sessionId: string | null
  grupoId: string | null // grupo pra chamar quando está sozinho
  placeId: string | null
  inicioSim: string // hora da simulação em que começou
  inicioReal: number // Date.now() no começo
  pausadoEm: number | null
  pausadoMs: number
  pausas: number
  extraSeg: number // demonstração: pular tempo
  foco: string // academia: 'Pernas'
  voltas: number // natação
  descansoAte: number | null // natação: segundo do treino em que o descanso acaba
  checkin: { em: string; placeId: string } | null // natação: QR da piscina
  chamados: Chamado[]
  recados: Recado[]
  feitos: string[]
  foto: string | null
  n: number
}

// por sessão (conta ou visitante): o treino em andamento de uma conta não aparece pra outra no mesmo aparelho
const chave = (m: ModSemMapa) => chaveDaSessao(`tb3:treino-${m}:v1`)

export function lerTreino(m: ModSemMapa): TreinoLocal | null {
  try {
    const raw = localStorage.getItem(chave(m))
    if (!raw) return null
    const t = JSON.parse(raw) as TreinoLocal
    return t && t.v === 1 && t.modalidade === m ? t : null
  } catch {
    return null
  }
}

export function salvarTreino(m: ModSemMapa, t: TreinoLocal | null) {
  try {
    if (!t) localStorage.removeItem(chave(m))
    else localStorage.setItem(chave(m), JSON.stringify(t))
  } catch {
    // sem espaço: tira a foto e tenta de novo; se não der, segue só na memória
    try {
      if (t?.foto) localStorage.setItem(chave(m), JSON.stringify({ ...t, foto: null }))
    } catch {
      // nada
    }
  }
}

// ───────────────────────────── tempo ─────────────────────────────
/** Segundos de treino (sem as pausas). */
export function segDe(t: TreinoLocal, agora: number) {
  const pausa = t.pausadoEm ? agora - t.pausadoEm : 0
  return Math.max(0, (agora - t.inicioReal - t.pausadoMs - pausa) / 1000 + t.extraSeg)
}
/** Segundos desde o começo (com as pausas): o grupo segue enquanto você pausa. */
export function segTotalDe(t: TreinoLocal, agora: number) {
  return Math.max(0, (agora - t.inicioReal) / 1000 + t.extraSeg)
}
/** A hora da simulação agora, pelo cronômetro. */
export const agoraSim = (t: TreinoLocal, agora: number) => addMin(t.inicioSim, segTotalDe(t, agora) / 60)

/** 2538 → { m: '42', s: '18' } (passa de 60 min: '1:02', '05') */
export function partesTempo(seg: number) {
  const s = Math.floor(seg)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  return { m: h ? `${h}:${String(m).padStart(2, '0')}` : String(m).padStart(2, '0'), s: String(r).padStart(2, '0') }
}

/** "42 minutos e 18 segundos" */
export function falaTempo(seg: number) {
  const s = Math.floor(seg)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const p: string[] = []
  if (h) p.push(`${h} ${h === 1 ? 'hora' : 'horas'}`)
  if (m) p.push(`${m} ${m === 1 ? 'minuto' : 'minutos'}`)
  if (r || !p.length) p.push(`${r} ${r === 1 ? 'segundo' : 'segundos'}`)
  return p.length > 1 ? `${p.slice(0, -1).join(', ')} e ${p[p.length - 1]}` : p[0]
}

// ───────────────────────────── qual sessão ─────────────────────────────
export function jaTreinei(db: DB, sessionId: string) {
  return db.activities.some((a) => a.sessionId === sessionId && a.personId === db.meId)
}
export function sessaoVencida(db: DB, s: Session) {
  if (s.status === 'encerrada' || s.status === 'cancelada') return true
  return ms(db.clock) > ms(s.inicio) + (s.duracaoMin + 10) * 60_000 && s.status !== 'ao-vivo'
}
const participante = (db: DB, sid: string, pid: string) => db.sessionParticipants.find((p) => p.sessionId === sid && p.personId === pid)

/** O treino salvo ainda vale (mesma pessoa, mesma sessão viva, relógio não voltou)? */
export function salvoValido(db: DB, t: TreinoLocal | null): t is TreinoLocal {
  if (!t || t.meId !== db.meId || t.persona !== db.persona) return false
  if (ms(t.inicioSim) > ms(db.clock) + 60_000) return false
  if (!t.sessionId) return true
  const s = db.sessions.find((x) => x.id === t.sessionId)
  return !!s && s.modalidade === t.modalidade && s.status !== 'encerrada' && s.status !== 'cancelada' && !jaTreinei(db, s.id)
}

export type Resolucao = { tipo: 'sessao'; sessao: Session } | { tipo: 'sozinho' } | { tipo: 'acabou'; sessao: Session } | { tipo: 'outra'; sessao: Session } | { tipo: 'cedo'; sessao: Session }

/**
 * Qual treino a tela mostra: a sessão pedida na URL, o treino que já está rolando neste aparelho,
 * uma sessão dessa modalidade em que eu já entrei hoje, ou um treino sozinho.
 */
export function resolver(db: DB, m: ModSemMapa, pedida: string | null, salvo: TreinoLocal | null): Resolucao {
  if (pedida) {
    const s = db.sessions.find((x) => x.id === pedida)
    if (s) {
      if (jaTreinei(db, s.id)) return { tipo: 'acabou', sessao: s }
      if (s.modalidade !== m) return { tipo: 'outra', sessao: s }
      // sessão marcada pra mais tarde (outro dia ou daqui a mais de 45 min): ainda não dá pra começar
      if (s.status !== 'ao-vivo' && s.status !== 'cancelada' && s.status !== 'encerrada' && ms(s.inicio) - ms(db.clock) > 45 * 60_000 && !(salvo && salvo.sessionId === s.id && salvoValido(db, salvo))) return { tipo: 'cedo', sessao: s }
      if (s.status !== 'cancelada' && s.status !== 'encerrada') return { tipo: 'sessao', sessao: s }
    }
  }
  if (salvoValido(db, salvo)) {
    const s = salvo.sessionId ? db.sessions.find((x) => x.id === salvo.sessionId) : null
    return s ? { tipo: 'sessao', sessao: s } : { tipo: 'sozinho' }
  }
  const hoje = S.hoje(db)
  const minha = db.sessions
    .filter((s) => s.modalidade === m && (s.status === 'aberta' || s.status === 'ao-vivo') && diaBR(s.inicio) === hoje && !jaTreinei(db, s.id) && !sessaoVencida(db, s))
    .find((s) => participante(db, s.id, db.meId)?.presente)
  if (minha) return { tipo: 'sessao', sessao: minha }
  return { tipo: 'sozinho' }
}

/** O lugar da lista TB3 pra essa modalidade (o da sessão, o último usado ou o primeiro da lista). */
export function lugarPadrao(db: DB, m: ModSemMapa, s: Session | null) {
  const tipo = m === 'academia' ? 'academia' : 'piscina'
  const ok = (id: string | null | undefined) => {
    const p = id ? db.places.find((x) => x.id === id) : undefined
    return p && p.tipo === tipo && p.listaTB3 && (m === 'academia' || p.guardaVidas) ? p : undefined
  }
  const ultimo = [...db.activities].filter((a) => a.personId === db.meId && a.modalidade === m).sort((a, b) => ms(b.inicio) - ms(a.inicio))[0]
  return ok(s?.placeId) ?? ok(ultimo?.placeId) ?? ok(m === 'academia' ? 'academia-bairro' : 'raia-mansa') ?? db.places.find((p) => p.tipo === tipo && p.listaTB3 && (m === 'academia' || p.guardaVidas)) ?? null
}

/** O grupo pra chamar quando treina sozinho: o da sessão, um grupo com quem faz essa modalidade, ou o principal. */
export function grupoPraChamar(db: DB, m: ModSemMapa, s: Session | null) {
  if (s?.grupoId) return S.grupo(db, s.grupoId) ?? null
  const grupos = S.meusGrupos(db)
  const comQuemFaz = grupos.find((g) => S.membros(db, g.id).some((p) => p.id !== db.meId && p.modalidades.includes(m)))
  return comQuemFaz ?? grupos[0] ?? null
}

/** Foco do treino de academia pelo dia (a pessoa troca na tela). */
export function focoDoDia(db: DB, s: Session | null) {
  const convite = s ? db.invites.find((i) => i.sessionId === s.id && i.texto)?.texto ?? '' : ''
  if (/perna/i.test(convite)) return 'Pernas'
  const dia = new Date(ms(s?.inicio ?? db.clock) - 3 * 3600_000).getUTCDay()
  return ['Corpo todo', 'Peito e ombro', 'Pernas', 'Costas e braço', 'Pernas', 'Corpo todo', 'Corpo todo'][dia]
}
export const FOCOS = ['Pernas', 'Costas e braço', 'Peito e ombro', 'Corpo todo', 'Core e alongamento'] as const

export function novoTreino(db: DB, o: { modalidade: ModSemMapa; sessao: Session | null; agora: number }): TreinoLocal {
  const s = o.sessao
  let inicioSim = db.clock
  if (s && s.status !== 'ao-vivo') {
    const falta = ms(s.inicio) - ms(db.clock)
    if (falta > 0 && falta <= 45 * 60_000) inicioSim = s.inicio
  }
  const lugar = lugarPadrao(db, o.modalidade, s)
  return {
    v: 1,
    meId: db.meId,
    persona: db.persona,
    modalidade: o.modalidade,
    sessionId: s?.id ?? null,
    grupoId: grupoPraChamar(db, o.modalidade, s)?.id ?? null,
    placeId: lugar?.id ?? null,
    inicioSim,
    inicioReal: o.agora,
    pausadoEm: null,
    pausadoMs: 0,
    pausas: 0,
    extraSeg: 0,
    foco: focoDoDia(db, s),
    voltas: 0,
    descansoAte: null,
    checkin: null,
    chamados: [],
    recados: [],
    feitos: [],
    foto: null,
    n: 0,
  }
}

export function addRecado(t: TreinoLocal, r: Omit<Recado, 'id'>) {
  t.n += 1
  t.recados.push({ ...r, id: `r${t.n}` })
  if (t.recados.length > 40) t.recados.splice(0, t.recados.length - 40)
}
export function uma(t: TreinoLocal, k: string) {
  if (t.feitos.includes(k)) return false
  t.feitos.push(k)
  return true
}
/** O recado que aparece agora (o último que já chegou, por até 8 s). */
export function recadoAgora(t: TreinoLocal, segTotal: number, deOutro = true) {
  for (let i = t.recados.length - 1; i >= 0; i--) {
    const r = t.recados[i]
    if (r.em > segTotal) continue
    if (deOutro && (r.deId === t.meId || r.deId === 'sistema')) continue
    return segTotal - r.em <= 8 ? r : null
  }
  return null
}

// ───────────────────────────── quem está junto ─────────────────────────────
export interface Junto {
  person: Person
  eu: boolean
  aqui: boolean
  desdeSeg: number // segundo do treino em que chegou (0 = desde o começo)
  status: string | null
  chamado: Chamado | null
}

/** Quem é do grupo (ou da sala) e quem está aqui agora, eu primeiro. */
export function quemJunto(db: DB, t: TreinoLocal, s: Session | null): Junto[] {
  const me = S.me(db)
  const lista: Junto[] = [{ person: me, eu: true, aqui: true, desdeSeg: 0, status: null, chamado: null }]
  const ids = new Set<string>()
  const membrosGrupo = (s?.grupoId ?? t.grupoId) ? S.membros(db, (s?.grupoId ?? t.grupoId)!).map((p) => p.id) : []
  const daSala = s ? db.sessionParticipants.filter((p) => p.sessionId === s.id && (p.presente || p.rsvp === 'vou')).map((p) => p.personId) : []
  for (const id of [...daSala, ...membrosGrupo]) if (id !== db.meId) ids.add(id)
  for (const id of ids) {
    const person = S.pessoa(db, id)
    if (!person) continue
    const p = s ? participante(db, s.id, id) : undefined
    const ch = t.chamados.find((c) => c.id === id) ?? null
    const aqui = !!p?.presente
    const desdeSeg = aqui && p?.entrouEm ? Math.max(0, (ms(p.entrouEm) - ms(t.inicioSim)) / 1000) : 0
    lista.push({ person, eu: false, aqui, desdeSeg, status: p?.status ?? null, chamado: ch })
  }
  const ordem = (j: Junto) => (j.eu ? 0 : j.aqui ? 1 : j.chamado ? 2 : 3)
  return lista.sort((a, b) => ordem(a) - ordem(b))
}

/** Frase "2 de 3 do Trio aqui" e o apelido do grupo ("Trio", "grupo"). */
export function apelido(nomeGrupo: string | null | undefined) {
  if (!nomeGrupo) return 'grupo'
  return /^trio/i.test(nomeGrupo) ? 'Trio' : nomeGrupo
}

// ───────────────────────────── chamar alguém (simulado) ─────────────────────────────
/** A pessoa responde ao toque: quem disse que ia, ou quem faz essa modalidade, vem; quem está de molho, não. */
export function respostaDe(db: DB, s: Session | null, pessoaId: string, m: ModSemMapa): Chamado['resposta'] {
  const p = S.pessoa(db, pessoaId)
  const part = s ? participante(db, s.id, pessoaId) : undefined
  if (!p || p.deMolho || part?.rsvp === 'nao') return 'nao'
  if (part?.rsvp === 'vou' || p.modalidades.includes(m) || p.amigo) return 'indo'
  return 'nao'
}

/** Cria a sala na hora, com id conhecido (pra quem treinava sozinho chamar o grupo). Use dentro de update. */
export function abrirSalaAgora(d: DB, o: { id: string; modalidade: ModSemMapa; grupoId: string; placeId: string | null; inicio: string; duracaoMin: number }) {
  if (d.sessions.some((s) => s.id === o.id)) return
  const place = o.placeId ? d.places.find((p) => p.id === o.placeId) : undefined
  const hora = horaBR(o.inicio)
  const titulo = `${o.modalidade === 'academia' ? 'Academia' : 'Natação'} das ${hora.endsWith(':00') ? `${Number(hora.slice(0, 2))}h` : `${Number(hora.slice(0, 2))}h${hora.slice(3)}`}`
  d.sessions.push({
    id: o.id,
    grupoId: o.grupoId,
    criadorId: d.meId,
    modalidade: o.modalidade as Modalidade,
    titulo,
    tipo: 'treino',
    inicio: o.inicio,
    duracaoMin: o.duracaoMin,
    placeId: o.placeId,
    localTexto: place?.nome ?? '',
    metaKm: null,
    codigo: codigoSessao(o.id + o.inicio),
    status: 'ao-vivo',
    abertaEm: o.inicio,
    encerradaEm: null,
    responsavel: null,
    repetir: 'nao',
    quemVe: 'grupo',
    vozAviso: d.settings.telaTreino.voz,
    semana: semanaDaTemporada(o.inicio),
  })
  d.sessionParticipants.push({ id: `sp-${o.id}-${d.meId}`, sessionId: o.id, personId: d.meId, rsvp: 'vou', rsvpEm: d.clock, xpEuVou: false, presente: true, entrouEm: o.inicio, status: null, statusTipo: null })
}

/** Manda o toque (convite pra sala, sem XP). Use dentro de update. */
export function chamar(d: DB, sessionId: string, personId: string) {
  const s = d.sessions.find((x) => x.id === sessionId)
  if (!s) return
  if (!d.sessionParticipants.some((p) => p.sessionId === sessionId && p.personId === personId)) {
    d.sessionParticipants.push({ id: `sp-${sessionId}-${personId}`, sessionId, personId, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null })
  }
  if (!d.invites.some((i) => i.sessionId === sessionId && i.paraId === personId && i.status === 'pendente')) {
    d.invites.push({ id: novoId(d, 'inv'), tipo: 'treino', grupoId: s.grupoId, sessionId, deId: d.meId, paraId: personId, em: d.clock, status: 'pendente', texto: `Tô ${s.modalidade === 'academia' ? 'na academia' : 'na piscina'}, bora?` })
  }
}

/** A pessoa respondeu "tô indo" (o app dela marca o status). Use dentro de update. */
export function responder(d: DB, sessionId: string, personId: string, vem: boolean) {
  const inv = d.invites.find((i) => i.sessionId === sessionId && i.paraId === personId && i.status === 'pendente')
  if (inv) inv.status = vem ? 'aceito' : 'recusado'
  const p = d.sessionParticipants.find((x) => x.sessionId === sessionId && x.personId === personId)
  if (!p || p.presente) return
  p.rsvp = vem ? 'vou' : 'nao'
  p.rsvpEm = d.clock
  p.status = vem ? 'tô indo' : 'hoje não dá'
  p.statusTipo = vem ? 'indo' : null
}

/** A pessoa chegou (status marcado por ela, nunca GPS). Use dentro de update. */
export function chegar(d: DB, sessionId: string, personId: string, quando: string) {
  const p = d.sessionParticipants.find((x) => x.sessionId === sessionId && x.personId === personId)
  if (!p || p.presente) return
  const s = d.sessions.find((x) => x.id === sessionId)
  const lugar = s?.modalidade === 'natacao' ? 'na piscina' : 'na academia'
  p.presente = true
  p.entrouEm = quando
  p.status = `cheguei ${lugar}`
  p.statusTipo = 'cheguei'
  const person = d.people.find((x) => x.id === personId)
  if (person) person.status = { texto: p.status, tipo: 'cheguei', em: quando }
}

/**
 * Começa a sessão pra todo mundo da sala (vira "ao vivo"). Se o horário marcado está a até 45 min,
 * a sala começa no horário (o relógio vai até lá); quem confirmou "Eu vou" chega junto. Use dentro de update.
 */
export function comecar(d: DB, sessionId: string) {
  const s = d.sessions.find((x) => x.id === sessionId)
  if (!s) return
  if (s.status !== 'ao-vivo') {
    const falta = ms(s.inicio) - ms(d.clock)
    if (falta > 0 && falta <= 45 * 60_000) d.clock = s.inicio
    // quem abriu a sala (e disse que ia) já está lá; os outros chegam quando recebem o toque
    for (const p of d.sessionParticipants.filter((x) => x.sessionId === s.id && x.personId !== d.meId && x.personId === s.criadorId && x.rsvp === 'vou' && !x.presente)) chegar(d, s.id, p.personId, d.clock)
    startSession(d, s.id)
    if (!s.abertaEm) s.abertaEm = d.clock
  }
  let eu = d.sessionParticipants.find((x) => x.sessionId === s.id && x.personId === d.meId)
  if (!eu) {
    eu = { id: `sp-${s.id}-${d.meId}`, sessionId: s.id, personId: d.meId, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null }
    d.sessionParticipants.push(eu)
  }
  if (!eu.presente) {
    eu.presente = true
    eu.entrouEm = d.clock
  }
}

// ───────────────────────────── XP e validação ─────────────────────────────
/** O que o treino rende (só pra mostrar no modo Completo): garantido (treino + junto) e o resto no fim. */
export function xpDoTreino(db: DB, s: Session | null, juntos: number) {
  const prev = previsaoXP(db, s?.id ?? null, !s || juntos <= 1)
  const treino = prev.linhas.find((l) => l.tipo === 'treino')?.xp ?? 0
  const junto = prev.linhas.find((l) => l.tipo === 'junto')?.xp ?? 0
  return { prev, treino, junto, garantido: treino + (juntos > 1 ? junto : 0) }
}

/** Hora da simulação pra gravar o treino (do começo + a duração). */
export function inicioEFim(t: TreinoLocal, seg: number) {
  const dur = Math.max(1, Math.round(seg / 60))
  return { inicio: t.inicioSim, duracaoMin: dur }
}

export const isoAgora = (db: DB) => iso(diaBR(db.clock), horaBR(db.clock))
