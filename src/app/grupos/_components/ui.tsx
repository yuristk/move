'use client'
// Peças pequenas do pacote "grupos": emblema na cor do grupo, a caixinha do dia, a chama.
import type { CSSProperties, ReactNode } from 'react'
import type { Group } from '@/lib/types'
import { corHex, doGrupo, emblemaDe } from '../_lib/grupos'

/** Emblema do grupo na cor livre do grupo (a-livre + --pick; o tema corrige o contraste). */
export function Emblema({ g, size = 52, icon, radius, border = true, label, style }: { g: Pick<Group, 'cor' | 'emblema' | 'nome' | 'emblemaLabel'>; size?: number; icon?: number; radius?: number | string; border?: boolean; label?: string | false; style?: CSSProperties }) {
  const e = emblemaDe(g.emblema)
  const ic = icon ?? Math.round(size * 0.54)
  const st = {
    '--pick': corHex(g),
    width: size,
    height: size,
    flex: 'none',
    borderRadius: radius ?? 'var(--c-r2)',
    border: border ? `${size < 30 ? 1.5 : 2}px solid #FFFFFF` : undefined,
    background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))',
    color: 'var(--c-acc-ink)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    ...style,
  } as CSSProperties
  const a11y = label === false ? { 'aria-hidden': true as const } : { role: 'img', 'aria-label': label ?? `Emblema ${doGrupo(g)}: ${g.emblemaLabel}` }
  return (
    <span className="a-livre" {...a11y} style={st}>
      <svg aria-hidden="true" width={ic} height={ic} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={ic <= 12 ? 2.6 : 2.2} strokeLinecap={e.join ? undefined : 'round'} strokeLinejoin="round">
        <path d={ic <= 12 && e.dMini ? e.dMini : e.d} />
      </svg>
    </span>
  )
}

/** A caixinha do dia: "HOJE / 6h15", "DOM / 29". */
export function DiaBox({ top, num, w = 56, h = 50, numSize = 22, label }: { top: string; num: ReactNode; w?: number; h?: number; numSize?: number; label?: string }) {
  return (
    <div
      className="c-col c-ctr"
      aria-label={label}
      role={label ? 'img' : undefined}
      style={{ width: w, height: h, flex: 'none', justifyContent: 'center', gap: 2, borderRadius: 14, background: 'var(--c-grp-soft)', border: 'var(--c-bw) solid color-mix(in srgb, var(--c-grp) 40%, transparent)' }}
    >
      <span className="c-tg" style={{ font: '700 calc(11px * var(--c-fs))/1 var(--c-font)', letterSpacing: 1 }}>
        {top}
      </span>
      <span className="c-num c-tg" style={{ fontSize: `calc(${numSize}px * var(--c-dz) * var(--c-fs))` }}>
        {num}
      </span>
    </div>
  )
}

/** A chama (sequência). */
export function Chama({ size = 24, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="var(--c-fire)" style={style}>
      <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
    </svg>
  )
}

/** O número grande da chama com "semanas" embaixo (capa do grupo). */
export function ChamaGrande({ n, size = 56, label }: { n: number; size?: number; label: string }) {
  return (
    <div className="c-col" role="img" aria-label={label} style={{ flex: 'none', alignItems: 'center', gap: 1, paddingBottom: 2 }}>
      <span className="c-row" style={{ gap: 2, alignItems: 'flex-end' }}>
        <Chama size={24} style={{ marginBottom: 5 }} />
        <span className="c-num" style={{ fontSize: `calc(${size}px * var(--c-dz) * var(--c-fs))`, lineHeight: 0.9, color: 'var(--c-fire)', textShadow: '0 0 calc(22px * var(--c-glow)) color-mix(in srgb, var(--c-fire) 55%, transparent)' }}>
          {n}
        </span>
      </span>
      <span className="c-xs c-b" style={{ color: '#FFFFFF' }}>
        {n === 1 ? 'semana' : 'semanas'}
      </span>
    </div>
  )
}

/** Ícone do pino (fixar no topo). */
export function Pino({ cheio, size = 15 }: { cheio?: boolean; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={cheio ? 2 : 2.1} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3h6l-1 6 3 3H7l3-3z" />
      <path d="M12 12v9" fill="none" />
    </svg>
  )
}

/** Ícones das artes de selo (desafio criado pelo grupo). */
export function SeloIcone({ arte, size = 24 }: { arte: string; size?: number }) {
  const common = { 'aria-hidden': true, width: size, height: size, viewBox: '0 0 24 24' } as const
  switch (arte) {
    case 'chama':
      return (
        <svg {...common} fill="currentColor">
          <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
        </svg>
      )
    case 'tenis':
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="14" cy="5" r="2" />
          <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
        </svg>
      )
    case 'trofeu':
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
          <path d="M8 6H5c0 2.5 1.2 4 3 4.2M16 6h3c0 2.5-1.2 4-3 4.2M12 13v4M8.5 20h7M10 17h4" />
        </svg>
      )
    case 'rota':
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h2M18 9v6a4 4 0 0 1-4 4h-2" />
        </svg>
      )
    default:
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l3 2M10 2h4" />
        </svg>
      )
  }
}

/** Texto escondido pra leitor de tela. */
export function SrOnly({ children }: { children: ReactNode }) {
  return <span className="tb3-sr">{children}</span>
}
