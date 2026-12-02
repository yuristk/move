import type { DB } from './types'

/** Hora da simulação (nunca use new Date() para a data do app). */
export function now(db: Pick<DB, 'clock'>): Date {
  return new Date(db.clock)
}

/** Avança o relógio da simulação (use dentro de update). */
export function advance(draft: Pick<DB, 'clock'>, minutos: number) {
  draft.clock = toISO(new Date(new Date(draft.clock).getTime() + minutos * 60_000))
}

/** Põe o relógio num horário exato, ex.: setClock(d, '2026-11-28T06:50:00-03:00'). */
export function setClock(draft: Pick<DB, 'clock'>, iso: string) {
  draft.clock = iso
}

/** ISO com fuso -03:00 (Brasília, sem horário de verão). */
export function toISO(d: Date): string {
  const t = new Date(d.getTime() - 3 * 3600_000)
  return t.toISOString().replace(/\.\d{3}Z$/, '-03:00')
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const DIAS_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const MESES_C = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function br(d: Date) {
  const t = new Date(d.getTime() - 3 * 3600_000)
  return { dia: t.getUTCDate(), mes: t.getUTCMonth(), ano: t.getUTCFullYear(), sem: t.getUTCDay(), h: t.getUTCHours(), m: t.getUTCMinutes() }
}

/** "Sábado, 28 de novembro" */
export function fmtDiaLongo(d: Date) {
  const x = br(d)
  const s = DIAS[x.sem]
  return `${s[0].toUpperCase()}${s.slice(1)}, ${x.dia} de ${MESES[x.mes]}`
}
/** "sáb, 28 nov" */
export function fmtDiaCurto(d: Date) {
  const x = br(d)
  return `${DIAS_C[x.sem]}, ${x.dia} ${MESES_C[x.mes]}`
}
/** "6h15" ou "18h30" */
export function fmtHora(d: Date) {
  const x = br(d)
  return x.m ? `${x.h}h${String(x.m).padStart(2, '0')}` : `${x.h}h`
}
/** Diferença em minutos (b - a). */
export function minutos(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 60_000)
}
export const nomeDia = (d: Date) => DIAS[br(d).sem]
export const nomeMes = (d: Date) => MESES[br(d).mes]
