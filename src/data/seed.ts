// SEED do app (determinístico: sem Math.random nem Date.now).
// seedDB('yuri'): sábado, 28 nov 2026, 05h50, antes da corrida das 6h15 (RECOMPENSAS, Anexo A).
// seedDB('iniciante'): o Léo, conta feita hoje (segunda, 30 nov), 0 XP, convidado pelo Roger, modo Leve.
import type { Challenge, DB, PersonaId } from '@/lib/types'
import { CARD_BACKGROUNDS, CARD_STICKERS, CARD_TEMPLATES, FRAMES, HOME_LAYOUTS, HOME_WIDGETS, ICONS, PALETTES, PATENTES, SEASONS, STICKERS, THEMES, TITLES, XP_RULES } from './catalogo'
import { EVENTS, PLACES, PROFESSIONALS, RECIPES, ROUTINES, TIPS } from './conteudo'
import { PASS_LEVELS } from './passe'
import { GROUPS, GROUP_MEMBERS, INVITES, LEO, PEOPLE } from './pessoas'
import { montarSocial, montarTreinos, muralInicial, sessoesFuturas } from './treinos'
import { settingsLeo, settingsYuri, viewerLeo, viewerYuri } from './viewer'
import { passosDepois, passosDomingo } from './momentos'
import { EXTRAS } from './extra'

export const SEED_VERSION = '3'
export const CLOCK_YURI = '2026-11-28T05:50:00-03:00'
export const CLOCK_INICIANTE = '2026-11-30T07:30:00-03:00'

const semanal = (n: number, estado: Challenge['estado'], concluidoEm: string | null = null): Challenge => {
  const seg = new Date(Date.UTC(2026, 9, 5 + (n - 1) * 7)).toISOString().slice(0, 10)
  const dom = new Date(Date.UTC(2026, 9, 5 + (n - 1) * 7 + 6)).toISOString().slice(0, 10)
  return {
    id: `des-trio-s${n}`,
    grupoId: 'trio',
    titulo: '4 treinos na semana',
    subtitulo: 'cada um faz 4 · vale sozinho',
    tipo: 'treinos-semana',
    meta: 4,
    porPessoa: true,
    modalidades: null,
    participantes: ['roger', 'ana', 'yuri'],
    inicio: `${seg}T00:00:00-03:00`,
    fim: `${dom}T23:59:00-03:00`,
    criadoPor: 'app',
    metaDoApp: 'mediana do Trio + 1',
    premio: { xp: 80, selo: null, figurinha: null },
    estado,
    concluidoEm,
    semana: n,
    base: {},
  }
}

function desafios(): Challenge[] {
  return [
    semanal(1, 'nao-fechou'),
    semanal(2, 'concluido', '2026-10-18T08:55:00-03:00'),
    semanal(3, 'nao-fechou'),
    semanal(4, 'concluido', '2026-10-31T07:00:00-03:00'),
    semanal(5, 'nao-fechou'),
    semanal(6, 'nao-fechou'),
    semanal(7, 'nao-fechou'),
    semanal(8, 'ativo'),
    { id: 'des-trio-largada', grupoId: 'trio', titulo: '10 treinos somados', subtitulo: 'Largada · soma dos 3', tipo: 'treinos-semana', meta: 10, porPessoa: false, modalidades: null, participantes: ['roger', 'ana', 'yuri'], inicio: '2026-10-05T00:00:00-03:00', fim: '2026-10-11T23:59:00-03:00', criadoPor: 'roger', metaDoApp: null, premio: { xp: 0, selo: 'Largada', figurinha: null }, estado: 'concluido', concluidoEm: '2026-10-10T06:55:00-03:00', semana: null, base: {} },
    { id: 'des-trio-min-quinzena', grupoId: 'trio', titulo: '900 min somados', subtitulo: '1ª quinzena · soma dos 3', tipo: 'minutos', meta: 900, porPessoa: false, modalidades: null, participantes: ['roger', 'ana', 'yuri'], inicio: '2026-10-05T00:00:00-03:00', fim: '2026-10-18T23:59:00-03:00', criadoPor: 'ana', metaDoApp: null, premio: { xp: 0, selo: '900 min', figurinha: null }, estado: 'concluido', concluidoEm: '2026-10-17T07:00:00-03:00', semana: null, base: {} },
    { id: 'des-trio-km-out', grupoId: 'trio', titulo: '100 km somando o grupo', subtitulo: 'Criado pelo Trio · outubro', tipo: 'km', meta: 100, porPessoa: false, modalidades: null, participantes: ['roger', 'ana', 'yuri'], inicio: '2026-10-01T00:00:00-03:00', fim: '2026-10-31T23:59:00-03:00', criadoPor: 'roger', metaDoApp: null, premio: { xp: 0, selo: '100 km', figurinha: null }, estado: 'concluido', concluidoEm: '2026-10-29T06:55:00-03:00', semana: null, base: {} },
    { id: 'des-trio-km-nov', grupoId: 'trio', titulo: '120 km somando o grupo', subtitulo: 'Criado pelo Trio · novembro', tipo: 'km', meta: 120, porPessoa: false, modalidades: null, participantes: ['roger', 'ana', 'yuri'], inicio: '2026-11-01T00:00:00-03:00', fim: '2026-11-30T23:59:00-03:00', criadoPor: 'roger', metaDoApp: null, premio: { xp: 0, selo: '120 km', figurinha: null }, estado: 'ativo', concluidoEm: null, semana: null, base: {} },
    { id: 'des-cj-nov', grupoId: 'caminhada-ju', titulo: '600 min em novembro', subtitulo: 'Caminhada com a Jú · soma das duas', tipo: 'minutos', meta: 600, porPessoa: false, modalidades: ['caminhada'], participantes: ['ju', 'yuri'], inicio: '2026-11-01T00:00:00-03:00', fim: '2026-11-30T23:59:00-03:00', criadoPor: 'ju', metaDoApp: null, premio: { xp: 0, selo: '600 min', figurinha: null }, estado: 'ativo', concluidoEm: null, semana: null, base: { ju: 244 } },
  ]
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T

/** O mundo e o Yuri no sábado, 28 nov, 05h50. */
function mundoYuri(): DB {
  const { sessions, sessionParticipants, activities } = montarTreinos()
  const fut = sessoesFuturas()
  const social = montarSocial(activities, sessions)
  const v = viewerYuri()
  // XP de cada treino do Yuri (vem do histórico) e os 6 da Largada
  const contam = new Set(['treino', 'junto', 'largada', 'turbo', 'evento', 'desafio', 'semana'])
  const doYuri = activities.filter((a) => a.personId === 'yuri').sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
  doYuri.forEach((a, i) => {
    a.xp = v.xpEvents.filter((e) => e.ref === a.id && contam.has(e.tipo)).reduce((s, e) => s + e.xp, 0)
    a.largada = i < 6
  })
  for (const p of social.posts) {
    const a = activities.find((x) => x.id === p.activityId)
    if (a) p.xp = a.xp
  }
  // o Yuri confirmou a corrida de 7 nov e depois desmarcou (o +10 fica: XP nunca diminui)
  sessionParticipants.push({ id: 'sp-s-trio-1107-yuri', sessionId: 's-trio-1107', personId: 'yuri', rsvp: 'nao', rsvpEm: '2026-11-06T21:00:00-03:00', xpEuVou: true, presente: false, entrouEm: null, status: null, statusTipo: null })
  const groups = clone(GROUPS)
  groups.find((g) => g.id === 'trio')!.selos = ['Largada', '900 min', '100 km']
  const db: DB = {
    version: SEED_VERSION,
    persona: 'yuri',
    meId: 'yuri',
    clock: CLOCK_YURI,
    settings: settingsYuri(),
    people: clone(PEOPLE),
    groups,
    groupMembers: [...clone(GROUP_MEMBERS), { id: 'gm-corrida-praca-yuri', grupoId: 'corrida-praca', personId: 'yuri', papel: 'membro', desde: '2026-11-27', status: 'convidado', metaPessoal: 3 }],
    invites: clone(INVITES),
    sessions: [...sessions, ...fut.sessions],
    sessionParticipants: [...sessionParticipants, ...fut.parts],
    activities,
    posts: [...social.posts, ...muralInicial()],
    reactions: social.reactions,
    comments: social.comments,
    tips: clone(TIPS),
    recipes: clone(RECIPES),
    routines: clone(ROUTINES),
    events: clone(EVENTS),
    places: clone(PLACES),
    professionals: clone(PROFESSIONALS),
    challenges: desafios(),
    surprises: v.surprises,
    seasons: clone(SEASONS),
    passLevels: clone(PASS_LEVELS),
    stickers: clone(STICKERS),
    themes: clone(THEMES),
    palettes: clone(PALETTES),
    icons: clone(ICONS),
    titles: clone(TITLES),
    frames: clone(FRAMES),
    homeWidgets: clone(HOME_WIDGETS),
    homeLayouts: clone(HOME_LAYOUTS),
    cardTemplates: clone(CARD_TEMPLATES),
    cardBackgrounds: clone(CARD_BACKGROUNDS),
    cardStickers: clone(CARD_STICKERS),
    patentes: clone(PATENTES),
    xpRules: clone(XP_RULES),
    xpEvents: v.xpEvents,
    rewards: v.rewards,
    missions: v.missions,
    userStickers: v.userStickers,
    notifications: v.notifications,
    coupons: v.coupons,
    purchases: [],
    inventory: v.inventory,
    health: v.health,
    meta: { seedVersion: SEED_VERSION, persona: 'yuri', temporadaAtual: 'T1', proximoId: 1000, proximoCupom: 0, momento: 'antes', premiumAvisos: 0, aoVivoHoje: 1284 },
  }
  return db
}

/** O mesmo mundo, dois dias depois (corrida de sábado e encontro de domingo já aconteceram), visto pelo Léo. */
function mundoIniciante(): DB {
  const db = mundoYuri()
  passosDepois(db)
  passosDomingo(db)
  const v = viewerLeo('2026-11-30')
  const leo = clone(LEO)
  // o círculo do Léo: quem chamou (Roger), a Ana e quem já tá no app (Jú, Lucas e Bia)
  const circulo = new Set(['roger', 'ana', 'ju', 'lucas', 'bia'])
  for (const p of db.people) {
    p.amigo = circulo.has(p.id)
    if (p.id === 'yuri') p.papel = 'amigo'
  }
  db.people.push(leo)
  db.persona = 'iniciante'
  db.meId = 'leo'
  db.clock = CLOCK_INICIANTE
  db.settings = settingsLeo()
  db.xpEvents = []
  db.rewards = v.rewards
  db.missions = v.missions
  db.userStickers = v.userStickers
  db.notifications = v.notifications
  db.coupons = []
  db.purchases = []
  db.inventory = v.inventory
  db.health = v.health
  db.meta = { ...db.meta, persona: 'iniciante', momento: 'iniciante', proximoCupom: 0 }
  // conteúdo do ponto de vista de quem chegou agora
  for (const t of db.tips) {
    t.lidaEm = null
    t.salva = false
    t.quizResposta = null
    t.quizEm = null
    t.destaqueDoDia = t.id === 'primeira-troca'
  }
  for (const r of db.recipes) {
    r.salva = false
    r.porcoes = r.porcoesPadrao
    r.trocas = { semLactose: false, vegetariana: false }
    r.feitaEm = []
  }
  for (const r of db.routines) {
    r.progresso = r.id === 'caminhada-do-zero' ? { semanaAtual: 1, feitos: [] } : null
    r.dias = r.id === 'caminhada-do-zero' ? ['seg', 'qui', 'sab'] : []
  }
  for (const e of db.events) e.checkinEm = null
  for (const p of db.professionals) p.salvo = false
  // convites: Roger chamou o Léo pro Trio e pra caminhar na quinta, 19h (25 min, no ritmo dele)
  db.groupMembers.push({ id: 'gm-trio-leo', grupoId: 'trio', personId: 'leo', papel: 'membro', desde: '2026-11-30', status: 'convidado', metaPessoal: 3 })
  db.sessions.push({
    id: 's-roger-leo-1203',
    grupoId: null,
    criadorId: 'roger',
    modalidade: 'caminhada',
    titulo: 'Caminhada com o Roger',
    tipo: 'treino',
    inicio: '2026-12-03T19:00:00-03:00',
    duracaoMin: 25,
    placeId: 'pacificador',
    localTexto: 'Na praça',
    metaKm: null,
    codigo: '615204',
    status: 'agendada',
    abertaEm: null,
    encerradaEm: null,
    responsavel: null,
    repetir: 'nao',
    quemVe: 'amigos',
    vozAviso: 'nenhuma',
    semana: 9,
  })
  db.sessionParticipants.push(
    { id: 'sp-s-roger-leo-1203-roger', sessionId: 's-roger-leo-1203', personId: 'roger', rsvp: 'vou', rsvpEm: '2026-11-30T07:25:00-03:00', xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null },
    { id: 'sp-s-roger-leo-1203-leo', sessionId: 's-roger-leo-1203', personId: 'leo', rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null },
  )
  db.invites = db.invites.filter((i) => i.paraId !== 'yuri')
  db.invites.push(
    { id: 'inv-leo-trio', tipo: 'grupo', grupoId: 'trio', sessionId: null, deId: 'roger', paraId: 'leo', em: '2026-11-30T07:21:00-03:00', status: 'pendente', texto: 'Ana e eu já tamo te esperando no Trio das 6h.' },
    { id: 'inv-leo-caminhada', tipo: 'treino', grupoId: null, sessionId: 's-roger-leo-1203', deId: 'roger', paraId: 'leo', em: '2026-11-30T07:25:00-03:00', status: 'pendente', texto: 'Eu vou no seu ritmo. Conta como uma das 3 caminhadas da semana.' },
  )
  return db
}

export function seedDB(persona: PersonaId = 'yuri'): DB {
  const db = persona === 'iniciante' ? mundoIniciante() : mundoYuri()
  for (const extra of EXTRAS) extra(db, persona)
  return db
}
