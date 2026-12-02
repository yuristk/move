// Rotas do treino ao vivo. A da Praça do Pacificador é uma volta REAL pelas ruas em volta da praça
// (Duque de Caxias), tirada do OpenStreetMap: Av. Nilo Peçanha, Av. Gov. Leonel de Moura Brizola,
// Av. Dr. Manoel Teles, Rua Genaro Lomba, Rua André Rebouças e Rua Tenente José Dias (~1,14 km).
// Os outros lugares usam a volta determinística de src/data/geo.ts.
import type { DB, LatLng } from '@/lib/types'
import { distKm, hash, rotaVolta } from '@/data/geo'

/** Volta de ~1,14 km pelas ruas em volta da Praça do Pacificador. Sai e chega na esquina da Nilo Peçanha com a Brizola. */
export const VOLTA_PACIFICADOR: LatLng[] = [
  [-22.787025, -43.310912], [-22.787094, -43.310902], [-22.787836, -43.310806], [-22.788435, -43.310723], [-22.788752, -43.310667],
  [-22.788927, -43.310638], [-22.789067, -43.310756], [-22.789153, -43.310853], [-22.789749, -43.311526], [-22.790166, -43.312024],
  [-22.790324, -43.312215], [-22.790488, -43.312412], [-22.790327, -43.312518], [-22.790233, -43.312582], [-22.790152, -43.31261],
  [-22.790036, -43.312616], [-22.789831, -43.312609], [-22.789725, -43.312605], [-22.789169, -43.312524], [-22.788147, -43.312387],
  [-22.7881, -43.312382], [-22.788066, -43.312383], [-22.788037, -43.312392], [-22.788016, -43.312403], [-22.788004, -43.312417],
  [-22.787988, -43.312445], [-22.787976, -43.312484], [-22.787972, -43.312529], [-22.787966, -43.312705], [-22.787869, -43.312853],
  [-22.787818, -43.312917], [-22.787265, -43.313002], [-22.786963, -43.313053], [-22.786825, -43.313077], [-22.786794, -43.312857],
  [-22.786782, -43.312727], [-22.786776, -43.3126], [-22.786783, -43.31248], [-22.786803, -43.312284], [-22.78686, -43.311927],
  [-22.787025, -43.310912],
]

/** Nome curto das ruas da volta, pro mapa e pro cartão. */
export const RUAS_PACIFICADOR = 'Nilo Peçanha, Brizola, Manoel Teles e Genaro Lomba'

export interface Volta {
  pontos: LatLng[]
  /** distância acumulada até cada ponto (km) */
  acum: number[]
  /** comprimento da volta (km) */
  km: number
  real: boolean
}

function montar(pontos: LatLng[], real: boolean): Volta {
  const acum = [0]
  for (let i = 1; i < pontos.length; i++) acum.push(acum[i - 1] + distKm(pontos[i - 1], pontos[i]))
  return { pontos, acum, km: acum[acum.length - 1] || 1, real }
}

const CACHE = new Map<string, Volta>()

/** A volta do lugar da sessão (Praça do Pacificador = ruas de verdade). */
export function voltaDoLugar(db: Pick<DB, 'places'>, placeId: string | null, semente: string, metaKm: number | null): Volta {
  const id = placeId ?? 'pacificador'
  const chave = `${id}|${semente}|${metaKm ?? ''}`
  const cache = CACHE.get(chave)
  if (cache) return cache
  let v: Volta
  if (id === 'pacificador') v = montar(VOLTA_PACIFICADOR, true)
  else {
    const place = db.places.find((p) => p.id === id)
    const pos: LatLng = place?.pos ?? VOLTA_PACIFICADOR[0]
    v = montar(rotaVolta(pos, Math.max(1.2, Math.min(metaKm ?? 3, 5)), hash(semente)), false)
  }
  CACHE.set(chave, v)
  return v
}

/** Ponto depois de andar `km` dando voltas. */
export function pontoNoPercurso(v: Volta, km: number): LatLng {
  const r = ((km % v.km) + v.km) % v.km
  const p = v.pontos
  for (let i = 1; i < p.length; i++) {
    if (v.acum[i] >= r) {
      const d = v.acum[i] - v.acum[i - 1]
      const f = d ? (r - v.acum[i - 1]) / d : 0
      return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]
    }
  }
  return p[p.length - 1]
}

/** O caminho feito até `km` (as voltas completas e o pedaço da volta atual). */
export function caminhoFeito(v: Volta, km: number, repetirVoltas = true): LatLng[] {
  if (km <= 0) return [v.pontos[0]]
  const voltas = Math.floor(km / v.km)
  const resto = km - voltas * v.km
  const out: LatLng[] = []
  const n = repetirVoltas ? voltas : Math.min(voltas, 1)
  for (let k = 0; k < n; k++) out.push(...(k === 0 ? v.pontos : v.pontos.slice(1)))
  if (!repetirVoltas && voltas >= 1) return out
  const p = v.pontos
  if (!out.length) out.push(p[0])
  for (let i = 1; i < p.length; i++) {
    if (v.acum[i] <= resto) out.push(p[i])
    else {
      out.push(pontoNoPercurso(v, resto))
      break
    }
  }
  return out.map(([a, b]) => [Math.round(a * 1e5) / 1e5, Math.round(b * 1e5) / 1e5] as LatLng)
}

/**
 * O pedaço do percurso entre `de` e `ate` km (dando voltas). No mapa ao vivo, é a rota que o grupo
 * já fez (cor do grupo) até quem vai mais à frente; o resto da volta fica pontilhado, como no desenho.
 */
export function trecho(v: Volta, de: number, ate: number): LatLng[] {
  if (ate <= de) return [pontoNoPercurso(v, ate)]
  const out: LatLng[] = [pontoNoPercurso(v, de)]
  for (let k = Math.floor(de / v.km); k * v.km < ate; k++) {
    for (let i = 1; i < v.pontos.length; i++) {
      const d = k * v.km + v.acum[i]
      if (d > de && d < ate) out.push(v.pontos[i])
    }
  }
  out.push(pontoNoPercurso(v, ate))
  return out
}
