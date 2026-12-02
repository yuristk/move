// Leitura da agenda (CAgenda e o calendário do mês): treinos dos meus grupos e os meus, encontros
// TB3 de domingo, aulas abertas e a roda de conversa. Só lê o DB.
import type { DB, Group, Session, TB3Event } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addDias, addMin, diaBR, horaCurta, ms } from '@/lib/economy'
import { distKm } from '@/data/geo'
import { gEu } from '@/lib/pessoa'

export interface ItemAgenda {
  id: string
  tipo: 'sessao' | 'evento'
  inicio: string
  fim: string
  titulo: string
  local: string
  grupo: Group | null
  session: Session | null
  event: TB3Event | null
  /** minha resposta: sessão (rsvp) ou evento (inscrito) */
  meu: 'vou' | 'nao' | 'talvez' | null
  sozinho: boolean
  feito: boolean
}

const recusados = (db: DB) => (db.settings.eventosNaoVou as string[] | undefined) ?? []

/** A sessão é "sozinho" quando não tem grupo nem mais ninguém. */
export function sessaoSozinho(db: DB, s: Session) {
  return !s.grupoId && !db.sessionParticipants.some((p) => p.sessionId === s.id && p.personId !== db.meId)
}

export function meuNoEvento(db: DB, e: TB3Event): ItemAgenda['meu'] {
  if (e.inscritosIds.includes(db.meId)) return 'vou'
  if (recusados(db).includes(e.id)) return 'nao'
  return null
}

/** Tudo da agenda num dia (sessões dos meus grupos ou comigo + eventos TB3), em ordem de hora. */
export function itensDoDia(db: DB, dia: string): ItemAgenda[] {
  const meus = new Set(S.meusGrupos(db).map((g) => g.id))
  const sess = db.sessions.filter(
    (s) => diaBR(s.inicio) === dia && s.status !== 'cancelada' && ((s.grupoId && meus.has(s.grupoId)) || db.sessionParticipants.some((p) => p.sessionId === s.id && p.personId === db.meId)),
  )
  const itens: ItemAgenda[] = sess.map((s) => ({
    id: s.id,
    tipo: 'sessao',
    inicio: s.inicio,
    fim: addMin(s.inicio, s.duracaoMin),
    titulo: s.titulo,
    local: s.localTexto,
    grupo: s.grupoId ? S.grupo(db, s.grupoId) ?? null : null,
    session: s,
    event: null,
    meu: (db.sessionParticipants.find((p) => p.sessionId === s.id && p.personId === db.meId)?.rsvp ?? (s.criadorId === db.meId ? 'vou' : null)) as ItemAgenda['meu'],
    sozinho: sessaoSozinho(db, s),
    feito: db.activities.some((a) => a.sessionId === s.id && a.personId === db.meId),
  }))
  for (const e of db.events.filter((x) => diaBR(x.inicio) === dia && x.tipo !== 'xp-dobro')) {
    itens.push({ id: e.id, tipo: 'evento', inicio: e.inicio, fim: e.fim, titulo: e.titulo, local: e.localTexto, grupo: null, session: null, event: e, meu: meuNoEvento(db, e), sozinho: false, feito: !!e.checkinEm })
  }
  return itens.sort((a, b) => ms(a.inicio) - ms(b.inicio))
}

/** Evento "em dobro" que cobre o dia (faixa no calendário). */
export const dobroNoDia = (db: DB, dia: string) => db.events.find((e) => e.tipo === 'xp-dobro' && diaBR(e.inicio) <= dia && dia <= diaBR(e.fim)) ?? null

/** O que já tem no dia, pra o pontinho do "Que dia" (o que você confirmou, encontros e eventos em que está). */
export function jaTemNoDia(db: DB, dia: string) {
  const itens = itensDoDia(db, dia).filter((i) => (i.tipo === 'sessao' ? i.meu === 'vou' : i.event?.tipo === 'encontro' ? i.meu !== 'nao' : i.meu === 'vou'))
  const grupo = itens.some((i) => i.tipo === 'evento' || !i.sozinho)
  return { itens, tipo: itens.length ? (grupo ? ('grupo' as const) : ('sozinho' as const)) : null }
}

/** Marcas do calendário do mês: grupo, sozinho, evento. */
export function marcasDoDia(db: DB, dia: string) {
  const itens = itensDoDia(db, dia).filter((i) => i.meu !== 'nao')
  return {
    grupo: itens.some((i) => i.tipo === 'sessao' && !i.sozinho),
    sozinho: itens.some((i) => i.tipo === 'sessao' && i.sozinho),
    evento: itens.some((i) => i.tipo === 'evento'),
    dobro: !!dobroNoDia(db, dia),
    n: itens.length,
  }
}

/** Frase curta do item: "corrida das 6h15", "encontro TB3 às 7h", "você sozinho" / "você sozinha". */
export function fraseCurta(i: ItemAgenda, db: DB) {
  if (i.tipo === 'evento') return `${i.titulo.charAt(0).toLowerCase()}${i.titulo.slice(1)} às ${horaCurta(i.inicio)}`
  if (i.sozinho) return `você ${gEu(db, 'sozinho', 'sozinha')}`
  return i.titulo.charAt(0).toLowerCase() + i.titulo.slice(1)
}

/** Os próximos itens da agenda (a partir de agora), pra lista de baixo. */
export function proximosItens(db: DB, dias = 21, max = 8) {
  const hj = S.hoje(db)
  const out: ItemAgenda[] = []
  for (let i = 0; i < dias && out.length < max; i++) {
    for (const it of itensDoDia(db, addDias(hj, i))) {
      if (ms(it.fim) < ms(db.clock) || it.feito) continue
      out.push(it)
    }
  }
  return out.slice(0, max)
}

// ───────────────────────── quem chamar a mais ─────────────────────────
/** O centro aproximado das cidades da Baixada (só pra ordenar quem mora mais perto; nunca GPS de ninguém). */
const CENTRO_CIDADE: Record<string, [number, number]> = {
  'Duque de Caxias': [-22.7856, -43.3117],
  'São João de Meriti': [-22.8039, -43.3722],
  'Belford Roxo': [-22.764, -43.3992],
  Nilópolis: [-22.8077, -43.4136],
  Mesquita: [-22.7828, -43.4322],
  'Nova Iguaçu': [-22.7592, -43.4511],
  Queimados: [-22.7161, -43.5553],
  Japeri: [-22.6432, -43.6533],
  Magé: [-22.6556, -43.0406],
  'Rio de Janeiro': [-22.9068, -43.1729],
}
function kmEntreCidades(a: string, b: string) {
  if (a === b) return 0
  const pa = CENTRO_CIDADE[a]
  const pb = CENTRO_CIDADE[b]
  if (!pa || !pb) return 99
  return distKm(pa, pb)
}
/**
 * Amigos de fora do grupo pra "Chamar mais alguém": primeiro quem mais treina com você,
 * depois quem mora mais perto (Jú, Marcos e Lucas no desenho).
 */
export function amigosParaChamar(db: DB, foraIds: string[]) {
  const eu = S.me(db)
  const juntos = (id: string) =>
    db.activities.filter((a) => a.personId === db.meId && a.comIds.includes(id)).length +
    db.sessionParticipants.filter((x) => x.personId === id && db.sessionParticipants.some((y) => y.sessionId === x.sessionId && y.personId === db.meId)).length
  return db.people
    .filter((p) => p.amigo && p.id !== db.meId && !foraIds.includes(p.id))
    .map((p) => ({ p, j: juntos(p.id), km: kmEntreCidades(eu?.cidade ?? '', p.cidade) }))
    .sort((a, b) => b.j - a.j || a.km - b.km)
    .map((x) => x.p)
}
