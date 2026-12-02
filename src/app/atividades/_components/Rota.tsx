'use client'
// Rota do treino desenhada em SVG a partir dos pontos [lat, lng] (sem GPS ao vivo, sem mapa externo).
// Respeita "esconder as pontas da rota" (corta ~300 m do começo e do fim). Só cores do tema.
import type { CSSProperties, ReactNode } from 'react'
import type { LatLng } from '@/lib/types'

const R_TERRA = 6371000
function dist(a: LatLng, b: LatLng) {
  const dLat = ((b[0] - a[0]) * Math.PI) / 180
  const dLng = ((b[1] - a[1]) * Math.PI) / 180
  const m = Math.cos(((a[0] + b[0]) / 2) * (Math.PI / 180))
  return Math.sqrt(dLat * dLat + dLng * m * (dLng * m)) * R_TERRA
}

/** Corta ~300 m de cada ponta (privacidade), se a rota for longa o bastante. */
export function cortarPontas(rota: LatLng[], metros = 300): LatLng[] {
  if (rota.length < 6) return rota
  let total = 0
  for (let i = 1; i < rota.length; i++) total += dist(rota[i - 1], rota[i])
  if (total < metros * 4) return rota
  let ini = 0
  for (let acc = 0; ini < rota.length - 2 && acc < metros; ini++) acc += dist(rota[ini], rota[ini + 1])
  let fim = rota.length - 1
  for (let acc = 0; fim > ini + 2 && acc < metros; fim--) acc += dist(rota[fim], rota[fim - 1])
  return rota.slice(ini, fim + 1)
}

/** Projeta a rota num retângulo, mantendo a proporção. */
export function projetar(rota: LatLng[], box: { x: number; y: number; w: number; h: number }) {
  const lat0 = rota.reduce((s, p) => s + p[0], 0) / rota.length
  const k = Math.cos((lat0 * Math.PI) / 180)
  const xs = rota.map((p) => p[1] * k)
  const ys = rota.map((p) => -p[0])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const dx = Math.max(1e-9, maxX - minX)
  const dy = Math.max(1e-9, maxY - minY)
  const s = Math.min(box.w / dx, box.h / dy)
  const ox = box.x + (box.w - dx * s) / 2
  const oy = box.y + (box.h - dy * s) / 2
  return rota.map((_, i) => [Math.round((ox + (xs[i] - minX) * s) * 10) / 10, Math.round((oy + (ys[i] - minY) * s) * 10) / 10] as [number, number])
}

/** Mapa grande do card em grupo (o do desenho): ruas desenhadas, rota na cor do grupo e o ponto de chegada. */
export function MapaRota({ rota, cor = 'var(--c-grp)', label, children }: { rota: LatLng[]; cor?: string; label: string; children?: (fim: { left: string; top: number }) => ReactNode }) {
  const pts = projetar(rota, { x: 150, y: 34, w: 182, h: 76 })
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')
  const fim = pts[pts.length - 1]
  const ini = pts[0]
  return (
    <>
      <svg role="img" aria-label={label} width="100%" height="132" viewBox="0 9 350 132" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
        <rect x="0" y="0" width="350" height="150" style={{ fill: 'var(--c-card2)' }} />
        <path d="M222 48 L258 45 L261 70 L225 73 Z" style={{ fill: 'color-mix(in srgb, var(--c-grp) 18%, var(--c-card2))' }} />
        <path d="M282 82 L316 79 L318 102 L285 105 Z" style={{ fill: 'color-mix(in srgb, var(--c-grp) 14%, var(--c-card2))' }} />
        <path d="M-10 22 L362 11 M-10 84 L362 74 M-10 142 L362 134 M40 -10 L56 160 M148 -10 L162 160 M264 -10 L278 160" style={{ stroke: 'var(--c-card)', fill: 'none' }} strokeWidth="10" />
        <path d="M-10 53 L362 43 M-10 114 L362 105 M96 -10 L108 160 M206 -10 L220 160 M320 -10 L332 160" style={{ stroke: 'var(--c-card)', fill: 'none', opacity: 0.7 }} strokeWidth="4" />
        <path d="M110 160 L362 22" style={{ stroke: 'var(--c-card)', fill: 'none' }} strokeWidth="7" />
        <path d={d} style={{ stroke: cor, fill: 'none', opacity: 0.22 }} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} style={{ stroke: cor, fill: 'none' }} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        {Math.hypot(fim[0] - ini[0], fim[1] - ini[1]) > 14 && <circle cx={ini[0]} cy={ini[1]} r="4" style={{ fill: cor, stroke: 'var(--c-card)' }} strokeWidth="2" />}
        <circle cx={fim[0]} cy={fim[1]} r="6" style={{ fill: 'var(--c-text)', stroke: cor }} strokeWidth="3" />
      </svg>
      {children?.({ left: `calc(${(Math.min(fim[0], 300) / 350) * 100}% - 20px)`, top: Math.max(42, Math.min(62, fim[1] - 9 - 38)) })}
    </>
  )
}

/** Rota pequena do card compacto (corrida sozinho). */
export function RotaMini({ rota, cor, label, style }: { rota: LatLng[]; cor: string; label: string; style?: CSSProperties }) {
  const pts = projetar(rota, { x: 7, y: 7, w: 116, h: 48 })
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')
  const ini = pts[0]
  const fim = pts[pts.length - 1]
  return (
    <svg role="img" aria-label={label} width="130" height="62" viewBox="0 0 130 62" style={{ flex: 'none', ...style }}>
      <path d={d} fill="none" style={{ stroke: cor }} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" opacity="0.2" />
      <path d={d} fill="none" style={{ stroke: cor }} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={ini[0]} cy={ini[1]} r="5" style={{ fill: 'var(--c-text)' }} />
      <circle cx={fim[0]} cy={fim[1]} r="5" style={{ fill: cor, stroke: 'var(--c-text)' }} strokeWidth="2" />
    </svg>
  )
}
