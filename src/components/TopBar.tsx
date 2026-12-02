'use client'
// Cabeçalho de tela interna (.c-hd + .c-bk), como no CPersonalizar, CPasseLista, CPremium, CRotinas.
// <TopBar title="Premium" label="Temporada 1 · Largada" back={R.passe} backLabel="Voltar pro passe da temporada" />
import type { CSSProperties, ReactNode } from 'react'
import { BackButton } from './BackButton'

export interface TopBarProps {
  /** título grande (h1 .c-d .c-h1) */
  title: ReactNode
  /** rótulo pequeno em cima do título (.c-lbl), ex.: "Temporada 1 · Largada" */
  label?: ReactNode
  /** destino do voltar (R.xxx); true = voltar no histórico; false = sem botão. Padrão true */
  back?: string | boolean
  /** aria-label do voltar, ex.: "Voltar pro Início" */
  backLabel?: string
  /** o que fica à direita (botões de ícone, link) */
  right?: ReactNode
  /** estilo do h1 (ex.: { fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }) */
  titleStyle?: CSSProperties
  /** estilo do rótulo (ex.: { color: 'var(--c-sel-t)' }) */
  labelStyle?: CSSProperties
  className?: string
  style?: CSSProperties
}

export function TopBar({ title, label, back = true, backLabel, right, titleStyle, labelStyle, className, style }: TopBarProps) {
  return (
    <div className={['c-hd', className].filter(Boolean).join(' ')} style={{ ...(label ? { alignItems: 'flex-end' } : null), ...style }}>
      {back !== false && <BackButton href={typeof back === 'string' ? back : undefined} label={backLabel} />}
      {label ? (
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl" style={labelStyle}>
            {label}
          </span>
          <h1 className="c-d c-h1" style={titleStyle}>
            {title}
          </h1>
        </div>
      ) : (
        <h1 className="c-d c-h1" style={titleStyle}>
          {title}
        </h1>
      )}
      {right}
    </div>
  )
}

export default TopBar
