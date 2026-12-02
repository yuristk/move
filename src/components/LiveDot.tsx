// Sinal de "ao vivo": a bolinha verde (.c-dot.live) ou o chip (.c-live) com texto.
// <LiveDot />  ·  <LiveDot chip>Ao vivo · 3 juntos</LiveDot>
import type { CSSProperties, ReactNode } from 'react'

export interface LiveDotProps {
  /** mostra o chip .c-live com o texto (children) */
  chip?: boolean
  /** tamanho da bolinha em px (padrão 8) */
  size?: number
  /** pulsa devagar (só opacidade; some com "reduzir movimento"). Padrão true */
  pulse?: boolean
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function LiveDot({ chip, size = 8, pulse = true, children, className, style }: LiveDotProps) {
  if (chip) {
    return (
      <span className={['c-live', className].filter(Boolean).join(' ')} style={style}>
        <i className={pulse ? 'tb3-pulse' : undefined} style={{ boxShadow: '0 0 0 4px color-mix(in srgb, var(--c-live) 25%, transparent)' }} />
        {children}
      </span>
    )
  }
  return (
    <i
      className={['c-dot live', pulse ? 'tb3-pulse' : '', className].filter(Boolean).join(' ')}
      aria-hidden="true"
      style={{ width: size, height: size, boxShadow: '0 0 0 3px color-mix(in srgb, var(--c-live) 22%, transparent)', ...style }}
    />
  )
}

export default LiveDot
