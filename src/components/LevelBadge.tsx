// Selo de nível do passe: hexágono na cor da ação (.c-lvl). "Nível" só existe no passe.
// <LevelBadge n={39} />  ·  <LevelBadge n={40} sm ghost />  ·  <LevelBadge n={39} size={46} />
import type { CSSProperties } from 'react'

export interface LevelBadgeProps {
  /** número do nível */
  n: number
  /** tamanho em px (padrão 60; sm = 44 sem a palavra) */
  size?: number
  /** versão pequena, sem a palavra "Nível" */
  sm?: boolean
  /** apagado (próximo nível, ainda não alcançado) */
  ghost?: boolean
  /** aria-label (padrão "Passe, nível N") */
  label?: string
  className?: string
  style?: CSSProperties
}

export function LevelBadge({ n, size, sm, ghost, label, className, style }: LevelBadgeProps) {
  const st: CSSProperties & Record<string, string | number | undefined> = { ...style }
  if (size) st['--s'] = `${size}px`
  if (ghost) st.opacity = 0.55
  const small = sm || (size !== undefined && size < 44)
  return (
    <div className={['c-lvl', small ? 'sm' : '', className].filter(Boolean).join(' ')} role="img" aria-label={label ?? `Passe, nível ${n}`} style={st}>
      {!small && <small>Nível</small>}
      <b>{n}</b>
    </div>
  )
}

export default LevelBadge
