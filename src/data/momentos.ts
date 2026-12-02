// Os momentos da demonstração, feitos SÓ com as funções da economia (nada de número solto).
// antes (seed) → depois da corrida (sáb 06h50) → domingo depois do encontro (08h) → fim da temporada (seg 28 dez).
import type { DB, Modalidade } from '@/lib/types'
import {
  checkInEncontro,
  claimMissions,
  closeWeek,
  finishWorkout,
  giftTurbo,
  joinSession,
  markPickedUp,
  openAllRewards,
  openReward,
  redeemReward,
  rsvp,
  sendBoa,
  startSession,
  syncTempo,
  useShield as gastarEscudo, // não é hook do React: só gasta um escudo da sequência
  awardXP,
  answerQuiz,
  recipeDone,
  readTip,
} from '@/lib/economy'
import { PLACES } from './conteudo'
import { hash, rotaVolta } from './geo'
import { addMin, iso, semanaDaTemporada } from './tempo'

const pos = (id: string) => PLACES.find((p) => p.id === id)!.pos

/** Treino de outra pessoa (o app dela registra; aqui só entra no mundo e soma o XP no perfil). */
function treinoDe(d: DB, personId: string, dia: string, hora: string, mod: Modalidade, placeId: string, km: number | null, seg: number | null, dur: number) {
  const inicio = iso(dia, hora)
  const id = `a-${personId}-${dia.slice(5).replace('-', '')}${d.activities.some((a) => a.id === `a-${personId}-${dia.slice(5).replace('-', '')}`) ? 'b' : ''}`
  d.activities.push({
    id,
    personId,
    modalidade: mod,
    inicio,
    duracaoMin: dur,
    km,
    tempoSeg: seg,
    metros: mod === 'natacao' ? 600 : null,
    voltas: null,
    passos: km ? Math.round(km * 1300) : null,
    splits: null,
    subidaM: null,
    paradas: null,
    rota: km ? rotaVolta(pos(placeId), km, hash(id)) : null,
    sessionId: null,
    grupoId: null,
    comIds: [],
    emGrupo: false,
    placeId,
    localTexto: PLACES.find((p) => p.id === placeId)!.nome,
    validado: true,
    motivo: null,
    contestado: false,
    foraDeCasa: true,
    largada: false,
    rotinaId: null,
    titulo: null,
    foto: null,
    nota: null,
    esforco: null,
    xp: 100,
    semana: semanaDaTemporada(inicio),
  })
  awardXP(d, { tipo: 'treino', xp: 100, label: 'treino', personId })
}

/** Sessão marcada do Trio (criada pelo Roger ou pela Ana), com os três como participantes. */
function sessaoTrio(d: DB, id: string, dia: string, hora: string, mod: Modalidade, titulo: string, placeId: string, criador = 'roger') {
  if (!d.sessions.some((s) => s.id === id)) {
    const inicio = iso(dia, hora)
    d.sessions.push({ id, grupoId: 'trio', criadorId: criador, modalidade: mod, titulo, tipo: 'treino', inicio, duracaoMin: mod === 'academia' ? 50 : 35, placeId, localTexto: PLACES.find((p) => p.id === placeId)!.nome, metaKm: mod === 'corrida' ? 5 : null, codigo: String(100000 + (hash(id) % 900000)), status: 'agendada', abertaEm: null, encerradaEm: null, responsavel: null, repetir: 'semanal', quemVe: 'grupo', vozAviso: 'ana', semana: semanaDaTemporada(inicio) })
    for (const p of ['roger', 'ana', 'yuri']) d.sessionParticipants.push({ id: `sp-${id}-${p}`, sessionId: id, personId: p, rsvp: p === 'yuri' ? null : 'vou', rsvpEm: p === 'yuri' ? null : addMin(inicio, -720), xpEuVou: p !== 'yuri', presente: false, entrouEm: null, status: null, statusTipo: null })
  }
  return id
}

/** O Yuri treina numa sessão do grupo, com quem estiver junto. */
function emGrupo(d: DB, sessionId: string, mod: Modalidade, dur: number, km: number | null, seg: number | null, outros: { personId: string; km?: number | null; tempoSeg?: number | null }[], extra: Partial<Parameters<typeof finishWorkout>[1]> = {}) {
  const s = d.sessions.find((x) => x.id === sessionId)!
  d.clock = addMin(s.inicio, -5)
  joinSession(d, sessionId)
  for (const o of outros) {
    const p = d.sessionParticipants.find((x) => x.sessionId === sessionId && x.personId === o.personId)
    if (p) p.presente = true
    else d.sessionParticipants.push({ id: `sp-${sessionId}-${o.personId}`, sessionId, personId: o.personId, rsvp: 'vou', rsvpEm: null, xpEuVou: true, presente: true, entrouEm: s.inicio, status: null, statusTipo: null })
  }
  d.clock = s.inicio
  startSession(d, sessionId)
  const rota = km ? rotaVolta(pos(s.placeId ?? 'pacificador'), km, hash(sessionId)) : null
  return finishWorkout(d, { modalidade: mod, sessionId, inicio: s.inicio, duracaoMin: dur, km, tempoSeg: seg, rota, comIds: outros.map((o) => o.personId), outros: outros.map((o) => ({ personId: o.personId, km: o.km ?? km, tempoSeg: o.tempoSeg ?? seg, duracaoMin: dur })), ...extra })
}

/** O Yuri treina sozinho (as corridas contam na rotina "Da caminhada aos 5 km" quando rotinaId vem). */
function sozinho(d: DB, dia: string, hora: string, mod: Modalidade, placeId: string, dur: number, km: number | null, seg: number | null, rotinaId: string | null = null) {
  const inicio = iso(dia, hora)
  d.clock = inicio
  return finishWorkout(d, { modalidade: mod, inicio, duracaoMin: dur, km, tempoSeg: seg, placeId, rota: km ? rotaVolta(pos(placeId), km, hash(`yuri-${dia}`)) : null, comIds: [], rotinaId })
}

/** A rotina guiada que o Yuri segue (as corridas da história avançam as semanas dela). */
const ROTINA = 'caminhada-aos-5km'

// ─────────────────────────────── sábado, 06h50 ───────────────────────────────
/** A corrida das 6h15 com Roger e Ana: +270 (100 treino, 50 junto, 80 desafio, 40 sequência) → nível 40. */
export function passosDepois(d: DB) {
  syncTempo(d)
  d.clock = '2026-11-28T06:10:00-03:00'
  const ana = d.sessionParticipants.find((p) => p.sessionId === 's-trio-1128' && p.personId === 'ana')
  if (ana) {
    ana.presente = true
    ana.entrouEm = d.clock
    ana.status = 'cheguei na praça'
    ana.statusTipo = 'cheguei'
  }
  joinSession(d, 's-trio-1128')
  d.clock = '2026-11-28T06:15:00-03:00'
  startSession(d, 's-trio-1128')
  const r = finishWorkout(d, {
    modalidade: 'corrida',
    sessionId: 's-trio-1128',
    inicio: '2026-11-28T06:15:00-03:00',
    fim: '2026-11-28T06:50:00-03:00',
    duracaoMin: 35,
    km: 5.0,
    tempoSeg: 1862, // 31:02, ritmo 6:12
    splits: [391, 378, 384, 361, 348], // 6:31, 6:18, 6:24, 6:01, 5:48
    subidaM: 24,
    paradas: 1,
    passos: 6420,
    rota: rotaVolta(pos('pacificador'), 5.0, hash('s-trio-1128')),
    foto: '/fotos/selfie.jpg',
    rotinaId: 'caminhada-aos-5km',
    comIds: ['roger', 'ana'],
    outros: [
      { personId: 'roger', km: 5.0, tempoSeg: 1820, duracaoMin: 35 }, // 6:04/km, esperou o trio
      { personId: 'ana', km: 5.0, tempoSeg: 1855, duracaoMin: 35 }, // 6:11/km, chegou com o Yuri
    ],
  })
  // o grupo reage (carinho não é moeda: 0 XP)
  const post = d.posts.find((p) => p.activityId === r.activity.id)
  if (post) {
    for (const [pid, min] of [['ju', 0], ['duda', 0], ['marcos', 0]] as const) d.reactions.push({ id: `r-${post.id}-${pid}`, postId: post.id, personId: pid, tipo: 'boa', em: addMin(post.em, min), texto: null })
    d.comments.push({ id: `c-${post.id}-1`, postId: post.id, personId: 'roger', em: post.em, texto: 'Brabo, trio! 5 semanas!' }, { id: `c-${post.id}-2`, postId: post.id, personId: 'ju', em: post.em, texto: 'Que orgulho de vocês!' })
  }
  // "Boa!" de pessoa pra pessoa no resumo do treino (postId = id do treino)
  for (const pid of ['ana', 'roger']) d.reactions.push({ id: `r-${r.activity.id}-${pid}`, postId: r.activity.id, personId: pid, tipo: 'boa', em: d.clock, texto: null })
  const doRoger = d.activities.find((a) => a.sessionId === 's-trio-1128' && a.personId === 'roger')
  if (doRoger) sendBoa(d, doRoger.id)
  for (const id of ['yuri', 'roger', 'ana']) {
    const p = d.people.find((x) => x.id === id)
    if (p) p.status = null
  }
  d.health.passosHoje += 6420
  d.health.minutosHoje += 35
  // a carta 07 da Ana abre às 06h50, junto com o resumo ("Ver a dica deste treino"): o Yuri lê na hora,
  // então o hábito de leitura segue no domingo e a carta vira a dica do dia (selectors.dicaDoDia)
  d.clock = '2026-11-28T06:50:00-03:00'
  readTip(d, 'proteina-no-prato')
  d.meta.momento = 'depois'
  return r
}

// ─────────────────────────────── domingo, 08h ───────────────────────────────
/** "Resgatar tudo" (+150 → 7.040, nível 41), abre o Kit Reta Final e o Sol de Dezembro; domingo, encontro TB3 (+100), retira a pulseira e resgata a mega 2 (+150 → 7.290, nível 42, Brilho do Calçadão). */
export function passosDomingo(d: DB) {
  d.clock = '2026-11-28T07:00:00-03:00'
  const resg = claimMissions(d)
  d.clock = '2026-11-28T07:02:00-03:00'
  openReward(d, 'g40')
  openReward(d, 'g40')
  openReward(d, 'g41')
  d.clock = '2026-11-29T06:40:00-03:00'
  syncTempo(d)
  redeemReward(d, 'g15', { placeId: 'praca-ni' })
  d.clock = '2026-11-29T07:05:00-03:00'
  const enc = checkInEncontro(d, 'encontro-29nov')
  for (const pid of ['roger', 'ana', 'ju', 'duda', 'marcos', 'bia', 'lucas']) awardXP(d, { tipo: 'encontro', xp: 100, label: 'Encontro TB3', personId: pid })
  d.clock = '2026-11-29T07:40:00-03:00'
  markPickedUp(d, 'g15')
  d.clock = '2026-11-29T08:00:00-03:00'
  const mega = claimMissions(d)
  d.meta.momento = 'domingo'
  return { resg, enc, mega }
}

// ─────────────────────────────── seg, 28 dez ───────────────────────────────
/**
 * As 4 últimas semanas, no ritmo do Yuri: semana 9 forte (aula aberta de natação com a Carla),
 * as 6 corridas contam na rotina "Da caminhada aos 5 km" (semana 4 → semana 6, fase "Correr mais"),
 * semana 10 gripado (usa um escudo: a sequência do Trio segue), Turbo do nível 40 na semana 11,
 * nível 50 na segunda, 21 dez, e a 1ª estrela da trilha extra no sábado, 26 dez (vira Turbo de presente pra Jú).
 * Fecha com 41 treinos, 29 em grupo, 3 encontros, sequência de 9 semanas e 9.780 XP.
 */
export function passosFim(d: DB) {
  // fecha a semana 8 (domingo, 29 nov, 23h59)
  closeWeek(d, 8)

  // ── semana 9 (30 nov a 6 dez): forte, com a aula aberta de natação da Carla
  d.clock = '2026-11-30T08:00:00-03:00'
  syncTempo(d)
  redeemReward(d, 'g25', { eventId: 'aula-carla-5dez' }) // cupom TB3-7K2Q
  const cj30 = sessaoGrupo(d, 's-cj-1130', 'caminhada-ju', 'ju', '2026-11-30', '19:00', 'caminhada', 'Caminhada das 19h', 'pacificador')
  emGrupo(d, cj30, 'caminhada', 45, 4.0, 2700, [{ personId: 'ju' }])
  sozinho(d, '2026-12-01', '06:30', 'corrida', 'pacificador', 35, 4.5, 1690, ROTINA)
  emGrupo(d, 's-trio-1201', 'academia', 50, null, null, [{ personId: 'roger' }, { personId: 'ana' }])
  d.clock = '2026-12-02T20:00:00-03:00'
  rsvp(d, 's-trio-1205', 'vou')
  treinoDe(d, 'roger', '2026-12-03', '06:15', 'corrida', 'pacificador', 5.0, 1800, 35)
  treinoDe(d, 'ana', '2026-12-03', '19:00', 'academia', 'academia-bairro', null, null, 50)
  treinoDe(d, 'roger', '2026-12-04', '06:00', 'academia', 'academia-bairro', null, null, 60)
  emGrupo(d, 's-trio-1205', 'corrida', 40, 5.0, 1840, [{ personId: 'roger', tempoSeg: 1800 }, { personId: 'ana', tempoSeg: 1850 }], { rotinaId: ROTINA })
  // aula aberta de natação: 2º treino do dia (conta como treino; o XP do dia já foi)
  sessaoAula(d)
  emGrupo(d, 's-aula-carla-1205', 'natacao', 50, null, null, [{ personId: 'ju' }], { metros: 400, voltas: 16, placeId: 'raia-mansa' })
  const aula = d.rewards.find((r) => r.id === 'g25')
  const cupom = d.coupons.find((c) => c.id === aula?.couponId)
  if (aula && cupom) {
    aula.estado = 'usado'
    aula.usadoEm = d.clock
    cupom.usado = true
    cupom.usadoEm = d.clock
  }
  d.clock = '2026-12-06T07:05:00-03:00'
  checkInEncontro(d, 'encontro-6dez')
  closeWeek(d, 9)

  // ── semana 10 (7 a 13 dez): gripado, usa um escudo (a sequência do Trio segue)
  d.clock = '2026-12-07T09:00:00-03:00'
  syncTempo(d)
  redeemReward(d, 'g35') // 1 semana na academia parceira
  gastarEscudo(d, 'trio')
  treinoDe(d, 'roger', '2026-12-08', '18:30', 'academia', 'academia-bairro', null, null, 60)
  treinoDe(d, 'ana', '2026-12-08', '18:30', 'academia', 'academia-bairro', null, null, 50)
  treinoDe(d, 'roger', '2026-12-10', '06:15', 'corrida', 'pacificador', 5.0, 1790, 35)
  treinoDe(d, 'ana', '2026-12-10', '06:15', 'corrida', 'pacificador', 3.5, 1380, 35)
  d.clock = '2026-12-13T07:05:00-03:00'
  checkInEncontro(d, 'encontro-13dez')
  closeWeek(d, 10)

  // ── semana 11 (14 a 20 dez)
  d.clock = '2026-12-14T20:00:00-03:00'
  syncTempo(d)
  const s15 = sessaoTrio(d, 's-trio-1215', '2026-12-15', '18:30', 'academia', 'Academia das 18h30', 'academia-bairro', 'ana')
  const s17 = sessaoTrio(d, 's-trio-1217', '2026-12-17', '06:15', 'corrida', 'Corrida das 6h15', 'pacificador')
  emGrupo(d, s15, 'academia', 50, null, null, [{ personId: 'roger' }, { personId: 'ana' }])
  emGrupo(d, s17, 'corrida', 40, 5.2, 1900, [{ personId: 'roger', tempoSeg: 1850 }, { personId: 'ana', km: 3.8, tempoSeg: 1500 }], { rotinaId: ROTINA })
  const cj17 = sessaoGrupo(d, 's-cj-1217', 'caminhada-ju', 'ju', '2026-12-17', '19:00', 'caminhada', 'Caminhada das 19h', 'pacificador')
  emGrupo(d, cj17, 'caminhada', 45, 4.0, 2700, [{ personId: 'ju' }])
  treinoDe(d, 'roger', '2026-12-19', '06:15', 'corrida', 'pacificador', 6.0, 2150, 40)
  treinoDe(d, 'ana', '2026-12-19', '09:00', 'academia', 'academia-bairro', null, null, 50)
  closeWeek(d, 11)

  // ── semana 12 (21 a 27 dez): a Reta Final. Nível 50 na segunda; 1ª estrela no sábado
  sozinho(d, '2026-12-21', '06:30', 'corrida', 'pacificador', 35, 5.0, 1850, ROTINA)
  const s21 = sessaoTrio(d, 's-trio-1221', '2026-12-21', '19:00', 'caminhada', 'Caminhada das 19h', 'pacificador', 'ana')
  emGrupo(d, s21, 'caminhada', 45, 4.2, 2700, [{ personId: 'ana' }])
  d.clock = '2026-12-22T12:00:00-03:00'
  recipeDone(d, 'omelete-de-forno')
  answerQuiz(d, 'antes-de-correr-cedo', 0)
  sozinho(d, '2026-12-23', '06:30', 'corrida', 'pacificador', 38, 5.0, 1850, ROTINA)
  sozinho(d, '2026-12-23', '19:00', 'academia', 'academia-bairro', 50, null, null)
  d.clock = '2026-12-23T21:00:00-03:00'
  answerQuiz(d, 'proteina-no-prato', 0)
  treinoDe(d, 'roger', '2026-12-23', '06:00', 'academia', 'academia-bairro', null, null, 60)
  treinoDe(d, 'roger', '2026-12-24', '06:15', 'corrida', 'pacificador', 5.0, 1790, 35)
  treinoDe(d, 'ana', '2026-12-24', '08:00', 'caminhada', 'pacificador', 4.0, 2700, 45)
  d.clock = '2026-12-24T10:00:00-03:00'
  answerQuiz(d, 'calor-agua', 0)
  const s26 = sessaoTrio(d, 's-trio-1226', '2026-12-26', '06:15', 'corrida', 'Corrida das 6h15', 'pacificador')
  d.clock = '2026-12-25T12:00:00-03:00'
  recipeDone(d, 'bowl-ovos')
  emGrupo(d, s26, 'corrida', 40, 5.0, 1830, [{ personId: 'roger', tempoSeg: 1790 }, { personId: 'ana', tempoSeg: 1850 }], { rotinaId: ROTINA })
  const nat26 = sessaoGrupo(d, 's-cj-1226', 'caminhada-ju', 'ju', '2026-12-26', '08:00', 'natacao', 'Natação com a Jú', 'raia-mansa')
  emGrupo(d, nat26, 'natacao', 40, null, null, [{ personId: 'ju' }], { metros: 500, voltas: 20, placeId: 'raia-mansa' })
  d.clock = '2026-12-26T09:00:00-03:00'
  claimMissions(d)
  giftTurbo(d, 'ju')
  closeWeek(d, 12)

  // ── seg, 28 dez: a Largada acabou ontem
  d.clock = '2026-12-28T09:00:00-03:00'
  openAllRewards(d, 'gratis')
  const t1 = d.seasons.find((s) => s.id === 'T1')
  if (t1) t1.status = 'encerrada'
  d.meta.momento = 'fim'
}

/** Sessão marcada de outro grupo. */
function sessaoGrupo(d: DB, id: string, grupoId: string, criador: string, dia: string, hora: string, mod: Modalidade, titulo: string, placeId: string) {
  if (!d.sessions.some((s) => s.id === id)) {
    const inicio = iso(dia, hora)
    d.sessions.push({ id, grupoId, criadorId: criador, modalidade: mod, titulo, tipo: 'treino', inicio, duracaoMin: 45, placeId, localTexto: PLACES.find((p) => p.id === placeId)!.nome, metaKm: null, codigo: String(100000 + (hash(id) % 900000)), status: 'agendada', abertaEm: null, encerradaEm: null, responsavel: null, repetir: 'nao', quemVe: 'grupo', vozAviso: 'nenhuma', semana: semanaDaTemporada(inicio) })
  }
  return id
}

function sessaoAula(d: DB) {
  const id = 's-aula-carla-1205'
  if (d.sessions.some((s) => s.id === id)) return
  const inicio = '2026-12-05T08:00:00-03:00'
  d.sessions.push({ id, grupoId: null, criadorId: 'ju', modalidade: 'natacao', titulo: 'Aula aberta de natação', tipo: 'aula-aberta', inicio, duracaoMin: 50, placeId: 'raia-mansa', localTexto: 'Clube Raia Mansa', metaKm: null, codigo: String(100000 + (hash(id) % 900000)), status: 'agendada', abertaEm: null, encerradaEm: null, responsavel: { nome: 'Carla Duarte', cref: 'CREF1 012345-G', profissionalId: 'carla' }, repetir: 'nao', quemVe: 'amigos', vozAviso: 'nenhuma', semana: semanaDaTemporada(inicio) })
}

