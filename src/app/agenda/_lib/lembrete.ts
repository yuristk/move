// Lembrete de treino e de evento (CAgenda): quando (véspera, 2 h, 1 h, 30 min) e como (aviso,
// alarme, vibrar). Guardado nos ajustes (settings.lembretes, por id de sessão ou de evento) e
// virando avisos de verdade na hora certa (aparecem em Avisos quando o relógio chega lá).
import type { DB, ISO, Notification } from '@/lib/types'
import { addDias, addMin, diaBR, horaCurta, iso, ms } from '@/lib/economy'

export type Quando = 'vespera' | '2h' | '1h' | '30min'
export type Como = 'aviso' | 'alarme' | 'vibrar'
export interface Lembrete {
  ligado: boolean
  quando: Quando[]
  como: Como
}

export const LEMBRETE_PADRAO: Lembrete = { ligado: true, quando: ['1h'], como: 'aviso' }
export const QUANDOS: { id: Quando; titulo: string; sub: string; min: number }[] = [
  { id: 'vespera', titulo: 'Véspera', sub: 'às 20h', min: 0 },
  { id: '2h', titulo: '2 horas', sub: 'antes', min: 120 },
  { id: '1h', titulo: '1 hora', sub: 'antes', min: 60 },
  { id: '30min', titulo: '30 min', sub: 'antes', min: 30 },
]
export const COMOS: { id: Como; nome: string }[] = [
  { id: 'aviso', nome: 'Aviso' },
  { id: 'alarme', nome: 'Alarme' },
  { id: 'vibrar', nome: 'Vibrar' },
]

export const ehPadrao = (l: Lembrete) => l.ligado === LEMBRETE_PADRAO.ligado && l.como === LEMBRETE_PADRAO.como && l.quando.length === 1 && l.quando[0] === '1h'

const todos = (db: DB) => (db.settings.lembretes as Record<string, Lembrete> | undefined) ?? {}
/** O lembrete salvo pra uma sessão ou evento (ou null, se nunca mexeu). */
export const lembreteSalvo = (db: DB, refId: string): Lembrete | null => todos(db)[refId] ?? null
/** O último lembrete que a pessoa escolheu (vira o ponto de partida do próximo). */
export const ultimoLembrete = (db: DB): Lembrete => (db.settings.lembreteUltimo as Lembrete | undefined) ?? LEMBRETE_PADRAO

/** Hora em que o lembrete chega. */
export function horaDoLembrete(inicio: ISO, q: Quando): ISO {
  if (q === 'vespera') return iso(addDias(diaBR(inicio), -1), '20:00')
  return addMin(inicio, -(QUANDOS.find((x) => x.id === q)?.min ?? 60))
}
/** O mais perto do treino (é o que a prévia mostra). */
export function lembreteMaisPerto(inicio: ISO, l: Lembrete): { q: Quando; em: ISO } | null {
  if (!l.ligado || !l.quando.length) return null
  const lista = l.quando.map((q) => ({ q, em: horaDoLembrete(inicio, q) })).sort((a, b) => ms(b.em) - ms(a.em))
  return lista[0]
}
/** "em 1 hora" · "em 30 min" · "amanhã" */
export function emQuantoTexto(q: Quando, inicio: ISO) {
  if (q === 'vespera') return `amanhã, ${horaCurta(inicio)}`
  if (q === '2h') return `em 2 horas, às ${horaCurta(inicio)}`
  if (q === '1h') return `em 1 hora, às ${horaCurta(inicio)}`
  return `em 30 min, às ${horaCurta(inicio)}`
}

/** Salva o lembrete (dentro de update) e põe os avisos na fila, na hora certa. */
export function salvarLembrete(d: DB, refId: string, l: Lembrete, info: { titulo: string; inicio: ISO; href: string; texto: string; sessionId?: string; eventId?: string; tipo?: Notification['tipo'] }) {
  d.settings.lembretes = { ...todos(d), [refId]: { ligado: l.ligado, quando: [...l.quando], como: l.como } }
  d.settings.lembreteUltimo = { ligado: l.ligado, quando: [...l.quando], como: l.como }
  const prefixo = `lemb-${refId}-`
  d.notifications = d.notifications.filter((n) => !n.id.startsWith(prefixo))
  if (!l.ligado) return
  for (const q of l.quando) {
    const em = horaDoLembrete(info.inicio, q)
    if (ms(em) <= ms(d.clock)) continue
    d.notifications.unshift({
      id: `${prefixo}${q}`,
      tipo: info.tipo ?? 'sessao',
      em,
      titulo: `${info.titulo} ${emQuantoTexto(q, info.inicio)}`,
      texto: `${info.texto}${l.como === 'alarme' ? ' (alarme)' : l.como === 'vibrar' ? ' (vibrar)' : ''}`,
      lido: false,
      respondido: false,
      href: info.href,
      xp: null,
      refs: { ...(info.sessionId ? { sessionId: info.sessionId } : {}), ...(info.eventId ? { eventId: info.eventId } : {}) },
    })
  }
}

/** Tira o lembrete de uma sessão ou evento. */
export function tirarLembrete(d: DB, refId: string) {
  const t = { ...todos(d) }
  t[refId] = { ...(t[refId] ?? LEMBRETE_PADRAO), ligado: false }
  d.settings.lembretes = t
  d.notifications = d.notifications.filter((n) => !n.id.startsWith(`lemb-${refId}-`))
}
