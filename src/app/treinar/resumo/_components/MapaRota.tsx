'use client'
// O mapa da rota no topo do CResumoTreino: desenhado com as cores do tema e sumindo no fundo
// em cima e embaixo. A rota é a de verdade (lat/lng do treino), com a marca de cada km.
import Link from 'next/link'
import { useId, type ReactNode } from 'react'
import type { LatLng, Person } from '@/lib/types'
import { caminho, indicesKm, projetar, simplificar } from '../_lib/rota'

export interface MapaRotaProps {
  rota: LatLng[] | null
  km: number | null
  pessoas: Person[]
  meId: string
  voltar: string
  privacidade: string
  descricao: string
  /** quando não há rota (academia, natação): a foto do lugar no lugar do mapa */
  foto?: string
}

export function MapaRota({ rota, km, pessoas, meId, voltar, privacidade, descricao, foto }: MapaRotaProps) {
  const uid = useId().replace(/:/g, '')
  const temRota = !!rota && rota.length > 2
  const todos = temRota ? projetar(rota!, { x: 52, y: 80, w: 296, h: 48 }, 3.2) : []
  const pts = simplificar(todos, 90)
  const marcas = temRota && km ? indicesKm(rota!, km).map((i) => todos[i]) : []
  const ini = pts[0]
  const fim = pts[pts.length - 1]
  // "Largada" do lado de fora da volta (a rota sai e chega no mesmo ponto)
  const cx = pts.length ? pts.reduce((s, p) => s + p[0], 0) / pts.length : 195
  const labelX = ini ? (ini[0] >= cx ? ini[0] + 14 : ini[0] - 14) : 0
  const labelAnchor = ini && ini[0] >= cx ? 'start' : 'end'

  const sobre: ReactNode = (
    <>
      <Link className="c-icobtn sm" href={voltar} aria-label="Voltar pro Início" style={{ position: 'absolute', top: 36, left: 10, zIndex: 2 }}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </Link>
      <span className="c-tag" style={{ position: 'absolute', top: 43, right: 18, height: 30, padding: '0 12px', gap: 6, background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)', zIndex: 2 }}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        {privacidade}
      </span>
      {pessoas.length > 1 && (
        <div className="c-row" style={{ position: 'absolute', left: 92, top: 138, height: 38, gap: 8, padding: '0 12px 0 5px', borderRadius: 19, background: 'var(--c-ctl)', border: 'var(--c-bw) solid var(--c-line2)', zIndex: 2 }}>
          <span className="c-stk">
            {pessoas.slice(0, 4).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} className={`c-av s ${p.id === meId ? 'me' : 'g'}`} src={p.foto} alt={p.nome} />
            ))}
          </span>
          <span className="c-xs c-b">Chegada</span>
        </div>
      )}
    </>
  )

  if (!temRota) {
    return (
      <div className="c-hero" style={{ height: 184, WebkitMaskImage: 'linear-gradient(180deg, #000 60%, transparent 100%)', maskImage: 'linear-gradient(180deg, #000 60%, transparent 100%)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto ?? '/fotos/academia.jpg'} alt={descricao} style={{ objectPosition: '50% 40%' }} />
        {sobre}
      </div>
    )
  }

  return (
    <div style={{ position: 'relative', margin: '-52px -18px 0', height: 184, flex: 'none', overflow: 'hidden' }}>
      <svg role="img" aria-label={descricao} width="100%" height="184" viewBox="0 8 390 184" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`f${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000000" />
            <stop offset="0.26" stopColor="#FFFFFF" />
            <stop offset="0.7" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#000000" />
          </linearGradient>
          <mask id={`m${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width="390" height="210">
            <rect x="0" y="8" width="390" height="184" fill={`url(#f${uid})`} />
          </mask>
        </defs>
        <g mask={`url(#m${uid})`}>
          <path d="M212 32 L300 22 L306 94 L218 106 Z" style={{ fill: 'var(--c-grp-soft)' }} />
          <path d="M-10 58 L400 30 M-10 160 L400 136 M-10 250 L400 228 M58 -10 L84 260 M184 -10 L204 260 M306 -10 L326 260" style={{ stroke: 'var(--c-line)', opacity: 0.9 }} strokeWidth="12" fill="none" />
          <path d="M-10 110 L400 84 M-10 206 L400 184 M122 -10 L142 260 M246 -10 L264 260 M366 -10 L384 260" style={{ stroke: 'var(--c-line)', opacity: 0.55 }} strokeWidth="5" fill="none" />
        </g>
        <path d={caminho(pts)} fill="none" style={{ stroke: 'var(--c-grp)', opacity: 0.22 }} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <path d={caminho(pts)} fill="none" style={{ stroke: 'var(--c-grp)' }} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={ini[0]} cy={ini[1]} r="7" style={{ fill: 'var(--c-text)', stroke: 'var(--c-grp)' }} strokeWidth="3" />
        <text x={labelX} y={ini[1] + 4} textAnchor={labelAnchor} fontFamily="Inter, sans-serif" fontSize="12" fontWeight="600" style={{ fill: 'var(--c-mute)' }}>
          Largada
        </text>
        <g fontFamily="Inter, sans-serif" fontSize="12" fontWeight="700" textAnchor="middle">
          {marcas.map((p, i) =>
            p ? (
              <g key={i}>
                <circle cx={p[0]} cy={p[1]} r="11" style={{ fill: 'var(--c-bg)', stroke: 'var(--c-grp)' }} strokeWidth="2" />
                <text x={p[0]} y={p[1] + 4.5} style={{ fill: 'var(--c-text)' }}>
                  {i + 1}
                </text>
              </g>
            ) : null,
          )}
        </g>
        <circle cx={fim[0]} cy={fim[1]} r="15" style={{ fill: 'var(--c-grp)', opacity: 0.25 }} />
        <circle cx={fim[0]} cy={fim[1]} r="8" style={{ fill: 'var(--c-grp)', stroke: 'var(--c-text)' }} strokeWidth="2.5" />
      </svg>
      {sobre}
    </div>
  )
}
