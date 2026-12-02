// Rotas aproximadas na Baixada, geradas de forma determinística (sem Math.random).
import type { LatLng } from '@/lib/types'

/** Gerador pseudoaleatório com semente (mulberry32). */
export function prng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Semente a partir de um texto. */
export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const KM_LAT = 110.574
const kmLng = (lat: number) => 111.32 * Math.cos((lat * Math.PI) / 180)
const r5 = (n: number) => Math.round(n * 1e5) / 1e5

/** Distância em km entre dois pontos (haversine). */
export function distKm(a: LatLng, b: LatLng) {
  const R = 6371
  const dLat = ((b[0] - a[0]) * Math.PI) / 180
  const dLng = ((b[1] - a[1]) * Math.PI) / 180
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/** Comprimento de uma rota em km. */
export function rotaKm(rota: LatLng[]) {
  let t = 0
  for (let i = 1; i < rota.length; i++) t += distKm(rota[i - 1], rota[i])
  return t
}

/**
 * Volta fechada que sai e chega no ponto `inicio`, com perímetro de `km`,
 * vértices em ruas "quase retas" e um ponto a cada ~100 m.
 */
export function rotaVolta(inicio: LatLng, km: number, seed: number): LatLng[] {
  const rnd = prng(seed)
  const n = 6 + Math.floor(rnd() * 4) // 6 a 9 esquinas
  const giro = rnd() * Math.PI * 2
  // polígono de raio 1 em volta de um centro deslocado; o vértice 0 cai no ponto de início
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const ang = giro + (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.35
    const rad = 0.72 + rnd() * 0.5
    pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad])
  }
  // ruas: entre dois vértices, uma quebra em L (ruas em grade)
  const ruas: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    ruas.push(a)
    if (rnd() < 0.6) ruas.push(rnd() < 0.5 ? [a[0], b[1]] : [b[0], a[1]])
  }
  ruas.push(ruas[0])
  let per = 0
  for (let i = 1; i < ruas.length; i++) per += Math.hypot(ruas[i][0] - ruas[i - 1][0], ruas[i][1] - ruas[i - 1][1])
  const escala = km / per // km por unidade
  const [x0, y0] = ruas[0]
  const toLL = (x: number, y: number): LatLng => [r5(inicio[0] + ((y - y0) * escala) / KM_LAT), r5(inicio[1] + ((x - x0) * escala) / kmLng(inicio[0]))]
  const out: LatLng[] = []
  const passo = 0.1 / escala // ~100 m
  for (let i = 1; i < ruas.length; i++) {
    const [ax, ay] = ruas[i - 1]
    const [bx, by] = ruas[i]
    const seg = Math.hypot(bx - ax, by - ay)
    const k = Math.max(1, Math.round(seg / passo))
    for (let j = 0; j < k; j++) {
      const t = j / k
      out.push(toLL(ax + (bx - ax) * t, ay + (by - ay) * t))
    }
  }
  out.push(toLL(x0, y0))
  return out
}

/** Corta a rota em `km` (pra quem fez menos na mesma sessão). */
export function cortarRota(rota: LatLng[], km: number): LatLng[] {
  const out: LatLng[] = [rota[0]]
  let t = 0
  for (let i = 1; i < rota.length; i++) {
    t += distKm(rota[i - 1], rota[i])
    out.push(rota[i])
    if (t >= km) break
  }
  return out
}

/** Ponto na rota depois de andar `km` (para o mapa ao vivo). */
export function pontoNaRota(rota: LatLng[], km: number): LatLng {
  if (!rota.length) return [0, 0]
  let t = 0
  for (let i = 1; i < rota.length; i++) {
    const d = distKm(rota[i - 1], rota[i])
    if (t + d >= km) {
      const f = d ? (km - t) / d : 0
      return [r5(rota[i - 1][0] + (rota[i][0] - rota[i - 1][0]) * f), r5(rota[i - 1][1] + (rota[i][1] - rota[i - 1][1]) * f)]
    }
    t += d
  }
  return rota[rota.length - 1]
}
