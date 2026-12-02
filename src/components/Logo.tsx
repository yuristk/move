// Marca do TB3 Move Junto: três bolinhas subindo num rastro (DESIGN-C, ícone do app).
// variant "laranja" = o quadrado laranja do ícone (PWA); "tema" = fundo do tema com grupo/ação/texto.
// Toque longo na marca abre o painel /demo (atalho escondido pro time).
import type { CSSProperties } from 'react'

export interface LogoProps {
  /** lado em px (padrão 46) */
  size?: number
  variant?: 'laranja' | 'tema'
  /** escreve "TB3 Move Junto" ao lado */
  withName?: boolean
  className?: string
  style?: CSSProperties
}

export function LogoMark({ size = 46, variant = 'laranja', style }: { size?: number; variant?: 'laranja' | 'tema'; style?: CSSProperties }) {
  const laranja = variant === 'laranja'
  const ink = laranja ? '#FFFFFF' : 'var(--c-text)'
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: laranja ? 'linear-gradient(160deg, #FF8A3C, #F2641B)' : 'var(--c-bg-img), var(--c-bg)',
        boxShadow: laranja ? '0 6px 16px rgba(242,100,27,.35), inset 0 0 0 1px rgba(255,255,255,.12)' : '0 4px 10px rgba(0,0,0,.25), inset 0 0 0 1px color-mix(in srgb, var(--c-text) 10%, transparent)',
        ...style,
      }}
    >
      <svg width={size * 0.77} height={size * 0.77} viewBox="0 0 48 48" fill="none">
        <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" stroke={ink} strokeWidth="6" strokeLinecap="round" opacity="0.3" />
        <circle cx="12" cy="34" r="6" fill={laranja ? ink : 'var(--c-grp2)'} opacity={laranja ? 0.6 : 1} />
        <circle cx="24.5" cy="24" r="6" fill={laranja ? ink : 'var(--c-acc2)'} opacity={laranja ? 0.82 : 1} />
        <circle cx="37" cy="13.5" r="6.5" fill={ink} />
      </svg>
    </span>
  )
}

export function Logo({ size = 46, variant = 'laranja', withName, className, style }: LogoProps) {
  return (
    <span data-tb3-logo="" role="img" aria-label="TB3 Move Junto" className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, ...style }}>
      <LogoMark size={size} variant={variant} />
      {withName && (
        <span aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: 1, lineHeight: 0.92 }}>
          <span style={{ fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif", fontWeight: 700, fontSize: size * 0.62 }}>TB3</span>
          <span style={{ fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif", fontWeight: 700, fontSize: size * 0.34, letterSpacing: '.02em' }}>Move Junto</span>
        </span>
      )}
    </span>
  )
}

export default Logo
