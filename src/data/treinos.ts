// Treinos e sessões do mundo até sábado, 28 nov 2026, 05h50 (antes da corrida das 6h15).
// O Yuri tem 26 treinos validados desde 5 out (18 em grupo, 8 sozinho; 11 em novembro, 41,8 km),
// seguindo a tabela "Como o Yuri chegou a 6.620" do RECOMPENSAS (Anexo A).
import type { Activity, Comment, LatLng, Modalidade, Post, Reaction, Session, SessionParticipant } from '@/lib/types'
import { PLACES } from './conteudo'
import { cortarRota, hash, rotaVolta } from './geo'
import { iso, semanaDaTemporada, addMin } from './tempo'

type P = { id: string; km?: number; seg?: number; dur: number; splits?: number[]; metros?: number }
interface SessSpec {
  id: string
  dia: string // MM-DD de 2026
  hora: string
  mod: Modalidade
  grupo: string | null
  criador: string
  place: string
  titulo: string
  quem: P[]
  meta?: number
  rsvp?: string[] // quem confirmou com "Eu vou"
}

const D = (mmdd: string) => `2026-${mmdd}`
const MOD_TITULO: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Treino em casa' }
const hh = (h: string) => {
  const [a, b] = h.split(':')
  return b === '00' ? `${Number(a)}h` : `${Number(a)}h${b}`
}

// ───────────── sessões em grupo (com o Yuri ou do círculo dele) ─────────────
const TRIO: SessSpec[] = [
  { id: 's-trio-1006', dia: '10-06', hora: '18:30', mod: 'academia', grupo: 'trio', criador: 'roger', place: 'academia-bairro', titulo: 'Academia das 18h30', quem: [{ id: 'yuri', dur: 50 }, { id: 'roger', dur: 55 }, { id: 'ana', dur: 50 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1010', dia: '10-10', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [{ id: 'yuri', km: 5.0, seg: 1980, dur: 40 }, { id: 'roger', km: 5.0, seg: 1780, dur: 35 }, { id: 'ana', km: 4.0, seg: 1560, dur: 35 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1013', dia: '10-13', hora: '18:30', mod: 'academia', grupo: 'trio', criador: 'ana', place: 'academia-bairro', titulo: 'Academia das 18h30', quem: [{ id: 'yuri', dur: 50 }, { id: 'roger', dur: 60 }, { id: 'ana', dur: 50 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1014', dia: '10-14', hora: '19:00', mod: 'caminhada', grupo: 'trio', criador: 'ana', place: 'pacificador', titulo: 'Caminhada das 19h', quem: [{ id: 'yuri', km: 4.0, seg: 2760, dur: 46 }, { id: 'ana', km: 4.0, seg: 2760, dur: 46 }], rsvp: ['yuri', 'ana'] },
  { id: 's-trio-1015', dia: '10-15', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [{ id: 'roger', km: 5.0, seg: 1790, dur: 35 }, { id: 'ana', km: 3.5, seg: 1400, dur: 35 }], rsvp: ['roger', 'ana'] },
  { id: 's-trio-1017', dia: '10-17', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [{ id: 'roger', km: 5.0, seg: 1770, dur: 35 }, { id: 'ana', km: 4.0, seg: 1570, dur: 35 }], rsvp: ['roger', 'ana'] },
  { id: 's-trio-1020', dia: '10-20', hora: '18:30', mod: 'academia', grupo: 'trio', criador: 'ana', place: 'academia-bairro', titulo: 'Academia das 18h30', quem: [{ id: 'yuri', dur: 50 }, { id: 'ana', dur: 50 }], rsvp: ['yuri', 'ana'] },
  { id: 's-trio-1022', dia: '10-22', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'ana', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [{ id: 'yuri', km: 5.0, seg: 1950, dur: 40 }, { id: 'ana', km: 3.5, seg: 1400, dur: 35 }], rsvp: ['yuri', 'ana'] },
  { id: 's-trio-1027', dia: '10-27', hora: '18:30', mod: 'academia', grupo: 'trio', criador: 'roger', place: 'academia-bairro', titulo: 'Academia das 18h30', quem: [{ id: 'yuri', dur: 50 }, { id: 'roger', dur: 60 }, { id: 'ana', dur: 50 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1029', dia: '10-29', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [{ id: 'yuri', km: 5.0, seg: 1940, dur: 40 }, { id: 'roger', km: 5.0, seg: 1760, dur: 35 }, { id: 'ana', km: 3.6, seg: 1420, dur: 35 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1031', dia: '10-31', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 6, quem: [{ id: 'yuri', km: 6.0, seg: 2310, dur: 45 }, { id: 'roger', km: 6.0, seg: 2100, dur: 40 }, { id: 'ana', km: 4.0, seg: 1580, dur: 35 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1104', dia: '11-04', hora: '18:30', mod: 'academia', grupo: 'trio', criador: 'ana', place: 'academia-bairro', titulo: 'Academia das 18h30', quem: [{ id: 'yuri', dur: 60 }, { id: 'roger', dur: 60 }, { id: 'ana', dur: 55 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1107', dia: '11-07', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [], rsvp: ['roger'] },
  { id: 's-trio-1110', dia: '11-10', hora: '18:30', mod: 'academia', grupo: 'trio', criador: 'roger', place: 'academia-bairro', titulo: 'Academia das 18h30', quem: [{ id: 'yuri', dur: 61 }, { id: 'roger', dur: 60 }], rsvp: ['yuri', 'roger'] },
  { id: 's-trio-1112', dia: '11-12', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 6, quem: [{ id: 'yuri', km: 6.0, seg: 2268, dur: 50 }, { id: 'roger', km: 6.0, seg: 2120, dur: 45 }, { id: 'ana', km: 3.5, seg: 1380, dur: 35 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1114', dia: '11-14', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 7, quem: [{ id: 'yuri', km: 7.2, seg: 2707, dur: 60 }, { id: 'roger', km: 7.2, seg: 2600, dur: 50 }, { id: 'ana', km: 4.0, seg: 1560, dur: 35 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1119', dia: '11-19', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'ana', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [{ id: 'yuri', km: 5.4, seg: 2009, dur: 45 }, { id: 'ana', km: 3.6, seg: 1400, dur: 35 }], rsvp: ['yuri', 'ana'] },
  { id: 's-trio-1121', dia: '11-21', hora: '06:15', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h15', meta: 5, quem: [{ id: 'yuri', km: 5.4, seg: 1990, dur: 45, splits: [380, 374, 372, 368, 348] }, { id: 'roger', km: 5.4, seg: 1960, dur: 40 }, { id: 'ana', km: 3.5, seg: 1370, dur: 35 }], rsvp: ['yuri', 'roger', 'ana'] },
  { id: 's-trio-1126', dia: '11-26', hora: '06:20', mod: 'corrida', grupo: 'trio', criador: 'roger', place: 'pacificador', titulo: 'Corrida das 6h20', meta: 5, quem: [{ id: 'yuri', km: 4.0, seg: 1608, dur: 45, splits: [410, 404, 398, 396] }, { id: 'roger', km: 5.0, seg: 1790, dur: 40 }, { id: 'ana', km: 3.5, seg: 1390, dur: 35 }], rsvp: ['yuri', 'roger', 'ana'] },
]

const OUTRAS: SessSpec[] = [
  { id: 's-ju-1106', dia: '11-06', hora: '19:00', mod: 'caminhada', grupo: null, criador: 'ju', place: 'pacificador', titulo: 'Caminhada das 19h', quem: [{ id: 'yuri', km: 4.5, seg: 3240, dur: 54 }, { id: 'ju', km: 4.5, seg: 3240, dur: 54 }] },
  { id: 's-cj-1123', dia: '11-23', hora: '19:00', mod: 'caminhada', grupo: 'caminhada-ju', criador: 'ju', place: 'pacificador', titulo: 'Caminhada das 19h', quem: [{ id: 'yuri', km: 4.1, seg: 2700, dur: 45 }, { id: 'ju', km: 4.1, seg: 2700, dur: 45 }, { id: 'ana', km: 4.1, seg: 2700, dur: 45 }] },
]

// Corrida da Praça (sábados, 6h, Praça do Pacificador)
const PRACA_QUEM: Record<string, string[]> = {
  '10-10': ['marcos', 'duda', 'lucas', 'thais', 'diego'],
  '10-17': ['marcos', 'duda', 'lucas', 'bia', 'thais', 'carol', 'rafa'],
  '10-24': ['marcos', 'duda', 'thais', 'diego', 'priscila', 'wesley'],
  '10-31': ['marcos', 'duda', 'bia', 'lucas', 'thais', 'jessica', 'bruno'],
  '11-07': ['marcos', 'duda', 'lucas', 'thais', 'diego', 'carol', 'rafa', 'priscila'],
  '11-14': ['marcos', 'duda', 'bia', 'lucas', 'thais', 'wesley', 'jessica', 'bruno'],
  '11-21': ['marcos', 'duda', 'bia', 'thais', 'diego', 'leticia', 'caio', 'carol'],
}
const RITMO: Record<string, number> = { marcos: 395, duda: 318, lucas: 372, bia: 420, thais: 335, diego: 350, carol: 400, rafa: 365, priscila: 430, wesley: 345, jessica: 440, bruno: 380, leticia: 410, caio: 360 }
const KM: Record<string, number> = { marcos: 5.0, duda: 8.0, lucas: 5.0, bia: 4.0, thais: 7.0, diego: 6.0, carol: 5.0, rafa: 5.0, priscila: 4.0, wesley: 6.0, jessica: 4.0, bruno: 5.0, leticia: 5.0, caio: 5.0 }
const PRACA: SessSpec[] = Object.entries(PRACA_QUEM).map(([dia, quem]) => ({
  id: `s-praca-${dia.replace('-', '')}`,
  dia,
  hora: '06:00',
  mod: 'corrida' as const,
  grupo: 'corrida-praca',
  criador: 'marcos',
  place: 'pacificador',
  titulo: 'Corrida de sábado',
  meta: 5,
  quem: quem.map((id) => {
    const km = KM[id]
    const seg = Math.round(km * RITMO[id])
    return { id, km, seg, dur: Math.ceil(seg / 60) + 5 }
  }),
  rsvp: quem,
}))

// ───────────── treinos sozinho ─────────────
type Solo = [person: string, dia: string, hora: string, mod: Modalidade, place: string, km: number | null, seg: number | null, dur: number, extra?: Partial<Activity>]
const SOLO: Solo[] = [
  // Yuri (8 sozinho)
  ['yuri', '10-05', '19:00', 'caminhada', 'pacificador', 3.2, 2280, 38],
  ['yuri', '10-08', '06:30', 'corrida', 'pacificador', 4.0, 1560, 32],
  ['yuri', '10-16', '06:30', 'corrida', 'pacificador', 5.0, 1970, 38],
  ['yuri', '10-18', '08:00', 'caminhada', 'pacificador', 4.4, 3120, 52],
  ['yuri', '10-24', '06:30', 'corrida', 'pacificador', 5.4, 2100, 42],
  ['yuri', '10-28', '19:00', 'caminhada', 'pacificador', 4.2, 3000, 50],
  ['yuri', '11-03', '19:00', 'corrida', 'pacificador', 5.2, 1976, 45, { splits: [392, 386, 380, 377, 371], subidaM: 18, paradas: 0 }],
  ['yuri', '11-25', '18:30', 'academia', 'academia-bairro', null, null, 50, { titulo: 'Treino de costas e braço', rotinaId: null }],
  // Roger (firme: 4 por semana; não treinou na semana 3)
  ['roger', '10-05', '06:00', 'academia', 'academia-bairro', null, null, 60],
  ['roger', '10-08', '06:00', 'corrida', 'pacificador', 6.0, 2130, 40],
  ['roger', '10-12', '06:00', 'academia', 'academia-bairro', null, null, 60],
  ['roger', '10-26', '06:00', 'academia', 'academia-bairro', null, null, 60],
  ['roger', '11-02', '06:00', 'academia', 'academia-bairro', null, null, 60],
  ['roger', '11-05', '06:00', 'corrida', 'pacificador', 5.2, 1850, 35],
  ['roger', '11-07', '06:30', 'corrida', 'pacificador', 5.0, 1790, 35],
  ['roger', '11-17', '06:00', 'corrida', 'pacificador', 5.2, 1860, 35],
  ['roger', '11-18', '06:00', 'corrida', 'pacificador', 4.0, 1440, 30],
  ['roger', '11-23', '06:00', 'academia', 'academia-bairro', null, null, 60],
  ['roger', '11-27', '06:20', 'corrida', 'pacificador', 5.0, 1790, 35],
  // Ana (3 por semana)
  ['ana', '10-07', '19:00', 'academia', 'academia-bairro', null, null, 50],
  ['ana', '10-24', '09:00', 'academia', 'academia-bairro', null, null, 50],
  ['ana', '10-30', '19:00', 'academia', 'academia-bairro', null, null, 50],
  ['ana', '11-02', '19:00', 'academia', 'academia-bairro', null, null, 50],
  ['ana', '11-07', '09:00', 'academia', 'academia-bairro', null, null, 50],
  ['ana', '11-11', '19:00', 'academia', 'academia-bairro', null, null, 50],
  ['ana', '11-17', '19:00', 'academia', 'academia-bairro', null, null, 50],
  ['ana', '11-25', '19:00', 'academia', 'academia-bairro', null, null, 50, { titulo: 'Dia de perna', foto: '/fotos/academia.jpg' }],
  // Jú (8 em novembro)
  ['ju', '10-21', '19:00', 'caminhada', 'pacificador', 3.0, 2280, 38],
  ['ju', '10-26', '19:00', 'caminhada', 'pacificador', 3.4, 2520, 42],
  ['ju', '10-30', '19:00', 'caminhada', 'pacificador', 3.5, 2580, 43],
  ['ju', '11-13', '19:00', 'caminhada', 'pacificador', 3.8, 3000, 50],
  ['ju', '11-20', '19:00', 'caminhada', 'pacificador', 4.0, 2880, 48],
  ['ju', '11-24', '19:04', 'natacao', 'raia-mansa', null, null, 40, { metros: 600, voltas: 24 }],
  ['ju', '11-25', '19:04', 'natacao', 'raia-mansa', null, null, 45, { metros: 650, voltas: 26 }],
  ['ju', '11-26', '19:04', 'natacao', 'raia-mansa', null, null, 40, { metros: 600, voltas: 24 }],
  ['ju', '11-27', '18:00', 'academia', 'academia-bairro', null, null, 50],
  // Duda (7 em novembro)
  ['duda', '10-13', '06:00', 'corrida', 'praca-ni', 8.0, 2560, 48],
  ['duda', '10-20', '06:00', 'corrida', 'praca-ni', 8.0, 2540, 48],
  ['duda', '10-27', '06:00', 'corrida', 'praca-ni', 9.0, 2880, 55],
  ['duda', '11-03', '06:00', 'corrida', 'praca-ni', 8.0, 2550, 48],
  ['duda', '11-10', '06:00', 'corrida', 'praca-ni', 8.5, 2700, 50],
  ['duda', '11-17', '06:00', 'corrida', 'praca-ni', 9.0, 2860, 55],
  ['duda', '11-24', '06:00', 'corrida', 'praca-ni', 8.0, 2520, 48],
  // Marcos (5 em novembro)
  ['marcos', '11-11', '19:00', 'caminhada', 'vila-olimpica', 4.8, 3240, 55],
  ['marcos', '11-25', '19:00', 'caminhada', 'vila-olimpica', 5.0, 3360, 56],
  // Lucas (4 em novembro)
  ['lucas', '11-19', '19:00', 'academia', 'academia-ni', null, null, 45],
  ['lucas', '11-26', '19:30', 'corrida', 'praca-meriti', 5.0, 1880, 35],
  // Bia (4 em novembro)
  ['bia', '11-16', '18:30', 'academia', 'academia-ni', null, null, 45],
  ['bia', '11-24', '18:30', 'academia', 'academia-ni', null, null, 45],
  // gente da Baixada
  ['thais', '11-25', '06:00', 'corrida', 'praca-meriti', 8.0, 2680, 50],
  ['kelly', '11-24', '19:00', 'funcional', 'academia-bairro', null, null, 40],
  ['vanessa', '11-26', '18:00', 'caminhada', 'parque-ni', 3.5, 2640, 44],
  ['renan', '11-25', '20:00', 'academia', 'academia-ni', null, null, 55],
  ['aline', '11-27', '08:00', 'natacao', 'piscina-ni', null, null, 35, { metros: 800, voltas: 32 }],
  ['joao', '11-24', '18:30', 'caminhada', 'praca-meriti', 3.2, 2400, 40],
  ['wesley', '11-26', '06:00', 'corrida', 'pacificador', 6.0, 2080, 40],
]

const place = (id: string) => PLACES.find((p) => p.id === id)!

function passosDe(mod: Modalidade, km: number | null) {
  if (!km) return null
  return Math.round(km * (mod === 'corrida' ? 1280 : 1340))
}

function baseAct(personId: string, dia: string, hora: string, mod: Modalidade, placeId: string): Activity {
  const inicio = iso(D(dia), hora)
  return {
    id: `a-${personId}-${dia.replace('-', '')}`,
    personId,
    modalidade: mod,
    inicio,
    duracaoMin: 0,
    km: null,
    tempoSeg: null,
    metros: null,
    voltas: null,
    passos: null,
    splits: null,
    subidaM: null,
    paradas: null,
    rota: null,
    sessionId: null,
    grupoId: null,
    comIds: [],
    emGrupo: false,
    placeId,
    localTexto: place(placeId).nome,
    validado: true,
    motivo: null,
    contestado: false,
    foraDeCasa: mod !== 'em-casa',
    largada: false,
    rotinaId: null,
    titulo: null,
    foto: null,
    nota: null,
    esforco: null,
    xp: 0,
    semana: semanaDaTemporada(inicio),
  }
}

export interface Mundo {
  sessions: Session[]
  sessionParticipants: SessionParticipant[]
  activities: Activity[]
}

/** Monta sessões, participantes e treinos do mundo (até sáb, 28 nov, 05h50). */
export function montarTreinos(): Mundo {
  const sessions: Session[] = []
  const parts: SessionParticipant[] = []
  const acts: Activity[] = []
  for (const s of [...TRIO, ...OUTRAS, ...PRACA]) {
    const inicio = iso(D(s.dia), s.hora)
    const pl = place(s.place)
    const maxKm = Math.max(0, ...s.quem.map((q) => q.km ?? 0))
    const base: LatLng[] | null = maxKm ? rotaVolta(pl.pos, maxKm, hash(s.id)) : null
    const dur = Math.max(30, ...s.quem.map((q) => q.dur))
    sessions.push({
      id: s.id,
      grupoId: s.grupo,
      criadorId: s.criador,
      modalidade: s.mod,
      titulo: s.titulo,
      tipo: 'treino',
      inicio,
      duracaoMin: dur,
      placeId: s.place,
      localTexto: pl.nome,
      metaKm: s.meta ?? null,
      codigo: String(100000 + (hash(s.id) % 900000)),
      status: s.quem.length ? 'encerrada' : 'cancelada',
      abertaEm: addMin(inicio, -10),
      encerradaEm: s.quem.length ? addMin(inicio, dur) : null,
      responsavel: null,
      repetir: s.grupo ? 'semanal' : 'nao',
      quemVe: s.grupo ? 'grupo' : 'amigos',
      vozAviso: 'ana',
      semana: semanaDaTemporada(inicio),
    })
    const ids = new Set([...s.quem.map((q) => q.id), ...(s.rsvp ?? [])])
    for (const pid of ids) {
      const q = s.quem.find((x) => x.id === pid)
      const vai = s.rsvp?.includes(pid) ?? false
      parts.push({ id: `sp-${s.id}-${pid}`, sessionId: s.id, personId: pid, rsvp: vai ? 'vou' : null, rsvpEm: vai ? addMin(inicio, -660) : null, xpEuVou: vai && !!s.grupo, presente: !!q, entrouEm: q ? inicio : null, status: null, statusTipo: null })
    }
    for (const q of s.quem) {
      const a = baseAct(q.id, s.dia, s.hora, s.mod, s.place)
      a.duracaoMin = q.dur
      a.km = q.km ?? null
      a.tempoSeg = q.seg ?? null
      a.splits = q.splits ?? null
      a.metros = q.metros ?? null
      a.passos = passosDe(s.mod, a.km)
      a.rota = base && a.km ? (a.km >= maxKm ? base : cortarRota(base, a.km)) : null
      a.sessionId = s.id
      a.grupoId = s.grupo
      a.comIds = s.quem.filter((x) => x.id !== q.id).map((x) => x.id)
      a.emGrupo = a.comIds.length > 0
      a.xp = a.emGrupo ? 150 : 100
      if (s.id === 's-trio-1126' && q.id === 'yuri') {
        a.subidaM = 22
        a.paradas = 1
        a.rotinaId = 'caminhada-aos-5km'
      }
      if (s.id === 's-trio-1121' && q.id === 'yuri') {
        a.subidaM = 24
        a.paradas = 0
      }
      acts.push(a)
    }
  }
  for (const [pid, dia, hora, mod, pl, km, seg, dur, extra] of SOLO) {
    const a = baseAct(pid, dia, hora, mod, pl)
    a.duracaoMin = dur
    a.km = km
    a.tempoSeg = seg
    a.passos = passosDe(mod, km)
    a.rota = km ? rotaVolta(place(pl).pos, km, hash(a.id)) : null
    a.xp = 100
    Object.assign(a, extra ?? {})
    if (pid === 'yuri' && dia === '11-25') a.rotinaId = 'caminhada-aos-5km'
    acts.push(a)
  }
  acts.sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
  return { sessions, sessionParticipants: parts, activities: acts }
}

/** Sessões futuras e de hoje (o treino das 6h15, a academia de terça, a caminhada do Marcos...). */
export function sessoesFuturas(): { sessions: Session[]; parts: SessionParticipant[] } {
  const S = (x: Partial<Session> & Pick<Session, 'id' | 'grupoId' | 'criadorId' | 'modalidade' | 'titulo' | 'inicio' | 'placeId'>): Session => ({
    tipo: 'treino',
    duracaoMin: 50,
    localTexto: x.placeId ? place(x.placeId).nome : '',
    metaKm: null,
    codigo: String(100000 + (hash(x.id) % 900000)),
    status: 'agendada',
    abertaEm: null,
    encerradaEm: null,
    responsavel: null,
    repetir: 'semanal',
    quemVe: 'grupo',
    vozAviso: 'ana',
    semana: semanaDaTemporada(x.inicio),
    ...x,
  })
  const sp = (sessionId: string, personId: string, o: Partial<SessionParticipant> = {}): SessionParticipant => ({ id: `sp-${sessionId}-${personId}`, sessionId, personId, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null, ...o })
  const sessions: Session[] = [
    S({ id: 's-trio-1128', grupoId: 'trio', criadorId: 'roger', modalidade: 'corrida', titulo: 'Corrida das 6h15', inicio: '2026-11-28T06:15:00-03:00', placeId: 'pacificador', metaKm: 5, codigo: '482615', status: 'aberta', abertaEm: '2026-11-28T05:48:00-03:00', duracaoMin: 35, vozAviso: 'ana' }),
    S({ id: 's-marcos-1128', grupoId: null, criadorId: 'marcos', modalidade: 'caminhada', titulo: 'Caminhada do Marcos', inicio: '2026-11-28T05:42:00-03:00', placeId: 'vila-olimpica', status: 'ao-vivo', abertaEm: '2026-11-28T05:40:00-03:00', duracaoMin: 50, repetir: 'nao', quemVe: 'amigos', codigo: '730914' }),
    S({ id: 's-trio-1201', grupoId: 'trio', criadorId: 'ana', modalidade: 'academia', titulo: 'Academia das 18h30', inicio: '2026-12-01T18:30:00-03:00', placeId: 'academia-bairro', duracaoMin: 50, localTexto: 'Academia do bairro' }),
    S({ id: 's-yuri-1203', grupoId: null, criadorId: 'yuri', modalidade: 'caminhada', titulo: 'Caminhada sozinho', inicio: '2026-12-03T19:00:00-03:00', placeId: 'pacificador', duracaoMin: 45, repetir: 'nao', quemVe: 'amigos' }),
    S({ id: 's-trio-1205', grupoId: 'trio', criadorId: 'roger', modalidade: 'corrida', titulo: 'Corrida semanal', inicio: '2026-12-05T06:15:00-03:00', placeId: 'pacificador', metaKm: 5, duracaoMin: 35 }),
    S({ id: 's-praca-1205', grupoId: 'corrida-praca', criadorId: 'marcos', modalidade: 'corrida', titulo: 'Corrida de sábado', inicio: '2026-12-05T06:00:00-03:00', placeId: 'pacificador', metaKm: 5, duracaoMin: 45 }),
  ]
  const parts: SessionParticipant[] = [
    sp('s-trio-1128', 'roger', { rsvp: 'vou', rsvpEm: '2026-11-26T21:00:00-03:00', xpEuVou: true, presente: true, entrouEm: '2026-11-28T05:46:00-03:00', status: 'cheguei na praça', statusTipo: 'cheguei' }),
    sp('s-trio-1128', 'ana', { rsvp: 'vou', rsvpEm: '2026-11-26T21:40:00-03:00', xpEuVou: true, status: 'tô indo', statusTipo: 'indo' }),
    sp('s-trio-1128', 'yuri', { rsvp: 'vou', rsvpEm: '2026-11-27T20:30:00-03:00', xpEuVou: true }),
    sp('s-marcos-1128', 'marcos', { presente: true, entrouEm: '2026-11-28T05:42:00-03:00', status: 'caminhando', statusTipo: 'treinando' }),
    sp('s-marcos-1128', 'ju', { presente: true, entrouEm: '2026-11-28T05:42:00-03:00', status: 'caminhando', statusTipo: 'treinando' }),
    sp('s-marcos-1128', 'lucas', { presente: true, entrouEm: '2026-11-28T05:44:00-03:00', status: 'caminhando', statusTipo: 'treinando' }),
    sp('s-trio-1201', 'ana', { rsvp: 'vou', rsvpEm: '2026-11-28T05:10:00-03:00', xpEuVou: true }),
    sp('s-trio-1201', 'roger', { rsvp: 'vou', rsvpEm: '2026-11-28T05:20:00-03:00', xpEuVou: true }),
    sp('s-trio-1201', 'yuri'),
    sp('s-yuri-1203', 'yuri', { rsvp: 'vou', rsvpEm: '2026-11-26T20:00:00-03:00' }),
    sp('s-trio-1205', 'roger', { rsvp: 'vou', rsvpEm: '2026-11-27T21:05:00-03:00', xpEuVou: true }),
    sp('s-trio-1205', 'ana'),
    sp('s-trio-1205', 'yuri'),
    ...['marcos', 'duda', 'bia', 'lucas', 'thais'].map((id) => sp('s-praca-1205', id, { rsvp: 'vou', rsvpEm: '2026-11-27T20:00:00-03:00', xpEuVou: true })),
  ]
  return { sessions, parts }
}

// ───────────── feed: posts, reações e comentários ─────────────
export interface Social {
  posts: Post[]
  reactions: Reaction[]
  comments: Comment[]
}

const AMIGOS = ['yuri', 'roger', 'ana', 'ju', 'duda', 'marcos', 'lucas', 'bia']

/** Um post por treino (sessão em grupo = um post só) do círculo do Yuri, desde 9 nov. */
export function montarSocial(acts: Activity[], sessions: Session[]): Social {
  const posts: Post[] = []
  const reactions: Reaction[] = []
  const comments: Comment[] = []
  const feitos = new Set<string>()
  const recentes = acts.filter((a) => a.inicio >= '2026-11-09' && AMIGOS.includes(a.personId) && a.validado)
  for (const a of recentes) {
    if (a.sessionId) {
      if (feitos.has(a.sessionId)) continue
      feitos.add(a.sessionId)
      const s = sessions.find((x) => x.id === a.sessionId)!
      const doAutor = acts.find((x) => x.sessionId === s.id && x.personId === s.criadorId) ?? a
      posts.push({ id: `post-${s.id}`, autorId: doAutor.personId, comIds: doAutor.comIds, em: addMin(a.inicio, a.duracaoMin), tipo: 'treino', activityId: doAutor.id, grupoId: s.grupoId, titulo: null, texto: null, foto: null, xp: doAutor.xp, passe: null, visibilidade: s.grupoId ? 'grupo' : 'amigos', escondido: { mapa: false, foto: false, numeros: false } })
    } else {
      posts.push({ id: `post-${a.id}`, autorId: a.personId, comIds: [], em: addMin(a.inicio, a.duracaoMin), tipo: 'treino', activityId: a.id, grupoId: null, titulo: a.titulo, texto: null, foto: a.foto, xp: a.xp, passe: null, visibilidade: 'amigos', escondido: { mapa: false, foto: false, numeros: false } })
    }
  }
  // reações padrão (determinísticas): 2 ou 3 amigos que não estão no post
  for (const p of posts) {
    const dentro = new Set([p.autorId, ...p.comIds])
    const fora = AMIGOS.filter((x) => !dentro.has(x) && x !== 'yuri')
    const n = 1 + (hash(p.id) % 3)
    for (let i = 0; i < n && i < fora.length; i++) {
      const pid = fora[(hash(p.id) + i * 3) % fora.length]
      if (reactions.some((r) => r.postId === p.id && r.personId === pid)) continue
      reactions.push({ id: `r-${p.id}-${pid}`, postId: p.id, personId: pid, tipo: 'boa', em: addMin(p.em, 20 + i * 15), texto: null })
    }
  }
  const setReacoes = (postId: string, quem: string[], textos: Record<string, string> = {}) => {
    const p = posts.find((x) => x.id === postId)
    if (!p) return
    for (let i = reactions.length - 1; i >= 0; i--) if (reactions[i].postId === postId) reactions.splice(i, 1)
    quem.forEach((pid, i) => reactions.push({ id: `r-${postId}-${pid}`, postId, personId: pid, tipo: 'boa', em: addMin(p.em, 15 + i * 12), texto: textos[pid] ?? null }))
  }
  // os do desenho
  setReacoes('post-a-roger-1127', ['duda', 'ana'])
  setReacoes('post-a-ana-1125', ['yuri', 'roger']) // CPainelClaro: "Você e Roger mandaram boa"
  setReacoes('post-a-yuri-1125', ['roger', 'ana'], { roger: 'Tamo junto, parceiro!' })
  setReacoes('post-s-trio-1126', ['ana', 'ju'])
  setReacoes('post-s-cj-1123', ['roger', 'marcos'])
  setReacoes('post-s-trio-1121', ['ju', 'duda', 'marcos'])
  const anaPost = posts.find((x) => x.id === 'post-a-ana-1125')
  if (anaPost) {
    anaPost.texto = 'Dia de perna. O Roger faltou e vai ouvir.'
    anaPost.titulo = 'Dia de perna'
    anaPost.foto = '/fotos/academia.jpg'
    const c = (pid: string, min: number, texto: string) => comments.push({ id: `c-${anaPost.id}-${comments.length + 1}`, postId: anaPost.id, personId: pid, em: addMin(anaPost.em, min), texto })
    c('roger', 12, 'Tô ouvindo! Terça eu compenso.')
    c('duda', 30, 'Perna amanhã não sobe escada, hein')
    c('yuri', 41, 'Terça a gente cobra ele')
    c('ju', 55, 'Boa, Ana!')
    c('ana', 70, 'Cobrem mesmo, que eu levo a água de coco')
  }
  const yuriAcad = posts.find((x) => x.id === 'post-a-yuri-1125')
  if (yuriAcad) yuriAcad.titulo = 'Treino de costas e braço'
  const cj = posts.find((x) => x.id === 'post-s-cj-1123')
  if (cj) {
    comments.push({ id: 'c-cj-1', postId: cj.id, personId: 'ana', em: addMin(cj.em, 10), texto: 'Caminhada boa demais com vocês!' })
  }
  const trio1126 = posts.find((x) => x.id === 'post-s-trio-1126')
  if (trio1126) comments.push({ id: 'c-trio1126-1', postId: trio1126.id, personId: 'roger', em: addMin(trio1126.em, 8), texto: 'Sábado tem mais. Bora fechar o 4/4.' })
  posts.sort((a, b) => Date.parse(b.em) - Date.parse(a.em))
  return { posts, reactions, comments }
}

/** Recados no mural dos grupos (só o grupo vê). */
export function muralInicial(): Post[] {
  const r = (id: string, autorId: string, grupoId: string, em: string, texto: string): Post => ({ id, autorId, comIds: [], em, tipo: 'recado', activityId: null, grupoId, titulo: null, texto, foto: null, xp: null, passe: null, visibilidade: 'grupo', escondido: { mapa: false, foto: false, numeros: false } })
  return [
    r('mural-trio-1', 'roger', 'trio', '2026-11-27T21:00:00-03:00', 'Terça é dia de perna. Quem vem?'),
    r('mural-trio-2', 'ana', 'trio', '2026-11-27T21:40:00-03:00', 'Levo água de coco pra geral.'),
    r('mural-cj-1', 'ju', 'caminhada-ju', '2026-11-26T19:10:00-03:00', 'Segunda que vem a gente vai até o fim da praça?'),
    r('mural-praca-1', 'marcos', 'corrida-praca', '2026-11-27T20:05:00-03:00', 'Sábado que vem tem corrida, esse a gente vai no encontro TB3 domingo.'),
  ]
}

export { MOD_TITULO, hh }
