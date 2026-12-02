'use client'
// Etiqueta de XP (.c-xptag). Só no modo Completo: nos outros modos não aparece (a menos que always).
// Fica na linha de informação do cartão, à direita, nunca em cima do botão.
// <XPTag xp={50} label="junto" />  →  "+50 XP junto"
import type { CSSProperties, ReactNode } from 'react'
import { useModoJogo } from './hooks'

export interface XPTagProps {
  /** quanto vale (vira "+N XP") */
  xp?: number
  /** texto depois do XP, ex.: "junto" */
  label?: string
  /** texto livre no lugar de "+N XP label" */
  children?: ReactNode
  /** mostra mesmo fora do modo Completo (ex.: prévia do modo no CJogo) */
  always?: boolean
  className?: string
  style?: CSSProperties
}

export function XPTag({ xp, label, children, always, className, style }: XPTagProps) {
  const { completo } = useModoJogo()
  if (!completo && !always) return null
  return (
    <span className={['c-xptag', className].filter(Boolean).join(' ')} style={style}>
      {children ?? `+${(xp ?? 0).toLocaleString('pt-BR')} XP${label ? ` ${label}` : ''}`}
    </span>
  )
}

export default XPTag
