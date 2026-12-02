// Datas no fuso de Brasília (-03:00, sem horário de verão). Funções puras, sem new Date() "agora".
import type { DateStr, ISO } from '@/lib/types'

const H3 = 3 * 3600_000
export const DIA_MS = 86400_000

/** Milissegundos de um ISO. */
export const ms = (iso: ISO) => Date.parse(iso)

/** ISO com -03:00 a partir de milissegundos. */
export function isoDe(t: number): ISO {
  return new Date(t - H3).toISOString().replace(/\.\d{3}Z$/, '-03:00')
}

/** '2026-11-28' + '06:15' → '2026-11-28T06:15:00-03:00' */
export function iso(dia: DateStr, hora = '00:00'): ISO {
  const [h, m] = hora.split(':')
  return `${dia}T${h.padStart(2, '0')}:${(m ?? '00').padStart(2, '0')}:00-03:00`
}

/** Data (YYYY-MM-DD) no fuso de Brasília. */
export function diaBR(x: ISO): DateStr {
  return new Date(ms(x) - H3).toISOString().slice(0, 10)
}

/** Hora 'HH:MM' no fuso de Brasília. */
export function horaBR(x: ISO): string {
  return new Date(ms(x) - H3).toISOString().slice(11, 16)
}

/** Dia da semana (0 = domingo) no fuso de Brasília. */
export function diaSemana(x: ISO | DateStr): number {
  const d = x.length === 10 ? Date.parse(x + 'T12:00:00Z') : ms(x) - H3
  return new Date(d).getUTCDay()
}

export function addDias(dia: DateStr, n: number): DateStr {
  return new Date(Date.parse(dia + 'T12:00:00Z') + n * DIA_MS).toISOString().slice(0, 10)
}

export function addMin(x: ISO, min: number): ISO {
  return isoDe(ms(x) + min * 60_000)
}

/** Segunda-feira da semana (seg a dom) do dia. */
export function segundaDe(x: ISO | DateStr): DateStr {
  const dia = x.length === 10 ? x : diaBR(x)
  const ds = diaSemana(dia)
  return addDias(dia, ds === 0 ? -6 : 1 - ds)
}

/** Diferença em dias inteiros entre duas datas (b - a). */
export function difDias(a: DateStr, b: DateStr) {
  return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / DIA_MS)
}

export const T1_INICIO: DateStr = '2026-10-05'
export const T1_FIM: DateStr = '2026-12-27'

/** Semana da temporada (1 a 12; 13 = encerramento). Antes do início, 0. */
export function semanaDaTemporada(x: ISO | DateStr, inicio: DateStr = T1_INICIO): number {
  const dia = x.length === 10 ? x : diaBR(x)
  const d = difDias(inicio, dia)
  return d < 0 ? 0 : Math.floor(d / 7) + 1
}

/** Dia da temporada (1 a 84). */
export function diaDaTemporada(x: ISO | DateStr, inicio: DateStr = T1_INICIO): number {
  const dia = x.length === 10 ? x : diaBR(x)
  return difDias(inicio, dia) + 1
}

/** Segunda-feira da semana N da temporada. */
export function inicioDaSemana(n: number, inicio: DateStr = T1_INICIO): DateStr {
  return addDias(inicio, (n - 1) * 7)
}

/** Primeiro e último dia (YYYY-MM-DD) do mês do ISO. */
export function mesDe(x: ISO | DateStr): { de: DateStr; ate: DateStr; ano: number; mes: number } {
  const dia = x.length === 10 ? x : diaBR(x)
  const [a, m] = dia.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate()
  return { de: `${a}-${String(m).padStart(2, '0')}-01`, ate: `${a}-${String(m).padStart(2, '0')}-${String(ultimo).padStart(2, '0')}`, ano: a, mes: m }
}

export const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const DIAS_LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** '28 nov' */
export function diaMesCurto(x: ISO | DateStr) {
  const dia = x.length === 10 ? x : diaBR(x)
  const [, m, d] = dia.split('-').map(Number)
  return `${d} ${MESES_CURTOS[m - 1]}`
}

/** '6h15' */
export function horaCurta(x: ISO) {
  const [h, m] = horaBR(x).split(':').map(Number)
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

/** 1984 → '33:04'; 3725 → '1:02:05' */
export function fmtTempo(seg: number) {
  const s = Math.round(seg)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`
}

/** 372 → '6:12' (min/km) */
export function fmtRitmo(segPorKm: number) {
  const s = Math.round(segPorKm)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** 41.8 → '41,8'; 5 → '5,0' */
export function fmtKm(km: number, casas = 1) {
  return km.toFixed(casas).replace('.', ',')
}

/** 6620 → '6.620' */
export function fmtNum(n: number) {
  const r = Math.round(n)
  return (r < 0 ? '-' : '') + String(Math.abs(r)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** 560 → '9h20' */
export function fmtHoras(min: number) {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`
}

/** 49.9 → 'R$ 49,90' */
export function fmtReais(v: number) {
  return 'R$ ' + v.toFixed(2).replace('.', ',')
}
