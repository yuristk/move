// Desenho da rota (lat/lng) num retângulo de SVG, mantendo a proporção. Sem mapa de terceiros:
// o traçado usa as cores do tema, como no desenho do CResumoTreino.
import type { LatLng } from '@/lib/types'
import { distKm } from '@/data/geo'

export interface Caixa {
  x: number
  y: number
  w: number
  h: number
}
export type Pt = [number, number]

/** Projeta a rota na caixa (norte pra cima), centralizada. `esticar` > 1 deixa o desenho
 *  ocupar mais a caixa (mapa estilizado, como no desenho), até esse fator entre os eixos. */
export function projetar(rota: LatLng[], c: Caixa, esticar = 1): Pt[] {
  if (!rota.length) return []
  const lat0 = rota.reduce((s, p) => s + p[0], 0) / rota.length
  const kx = Math.cos((lat0 * Math.PI) / 180)
  const xs = rota.map((p) => p[1] * kx)
  const ys = rota.map((p) => -p[0])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const w = Math.max(1e-9, maxX - minX)
  const h = Math.max(1e-9, maxY - minY)
  let sx = c.w / w
  let sy = c.h / h
  if (sx > sy * esticar) sx = sy * esticar
  if (sy > sx * esticar) sy = sx * esticar
  const ox = c.x + (c.w - w * sx) / 2
  const oy = c.y + (c.h - h * sy) / 2
  return rota.map((_, i) => [Math.round((ox + (xs[i] - minX) * sx) * 10) / 10, Math.round((oy + (ys[i] - minY) * sy) * 10) / 10])
}

/** Caminho suave (curvas entre os pontos médios) para o atributo d. */
export function caminho(pts: Pt[]): string {
  if (pts.length < 2) return ''
  if (pts.length === 2) return `M${pts[0][0]} ${pts[0][1]} L${pts[1][0]} ${pts[1][1]}`
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2
    const my = (pts[i][1] + pts[i + 1][1]) / 2
    d += ` Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`
  }
  const u = pts[pts.length - 1]
  d += ` L${u[0]} ${u[1]}`
  return d
}

/** Simplifica (um ponto a cada `passo`) para o traçado ficar leve. */
export function simplificar<T>(pts: T[], max = 80): T[] {
  if (pts.length <= max) return pts
  const passo = pts.length / max
  const out: T[] = []
  for (let i = 0; i < max; i++) out.push(pts[Math.floor(i * passo)])
  out.push(pts[pts.length - 1])
  return out
}

/** Índices da rota onde cada km inteiro termina (1, 2, 3...), sem o último se cair na chegada. */
export function indicesKm(rota: LatLng[], km: number): number[] {
  const out: number[] = []
  let t = 0
  let alvo = 1
  for (let i = 1; i < rota.length && alvo < km - 0.05; i++) {
    t += distKm(rota[i - 1], rota[i])
    if (t >= alvo) {
      out.push(i)
      alvo++
    }
  }
  return out
}
