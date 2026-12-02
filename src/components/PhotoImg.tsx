// Foto com o degradê escuro do tema por cima (.c-photo + img). O texto em cima vai como children
// (posicione com style absolute, ou use <PhotoCaption>) e é sempre #FFFFFF.
// <PhotoImg src="/fotos/hero.jpg" alt="Três amigos correndo" height={128} position="center 30%" bleed />
import type { CSSProperties, ReactNode } from 'react'

export interface PhotoImgProps {
  src: string
  /** texto alternativo (obrigatório; "" se for só enfeite) */
  alt: string
  /** altura em px (ou CSS) */
  height?: number | string
  /** object-position, ex.: "center 30%" */
  position?: string
  /** sangra até a borda da tela (margin -52px -18px 0, sem borda, sem canto) */
  bleed?: boolean
  /** sem borda e sem canto (dentro de cartão .c-card.ph) */
  flush?: boolean
  /** troca o degradê (variável --c-photo-ov), ex.: 'linear-gradient(180deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,.86) 100%)' */
  overlay?: string
  /** sem degradê nenhum */
  noOverlay?: boolean
  /** carrega já (fotos do topo). Padrão: preguiçoso */
  priority?: boolean
  className?: string
  style?: CSSProperties
  imgStyle?: CSSProperties
  children?: ReactNode
}

export function PhotoImg({ src, alt, height, position, bleed, flush, overlay, noOverlay, priority, className, style, imgStyle, children }: PhotoImgProps) {
  const st: CSSProperties & Record<string, string | number | undefined> = {}
  if (height !== undefined) st.height = height
  if (bleed) Object.assign(st, { margin: '-52px -18px 0', border: 0, borderRadius: 0 })
  else if (flush) Object.assign(st, { border: 0, borderRadius: 0 })
  if (overlay) st['--c-photo-ov'] = overlay
  if (noOverlay) st['--c-photo-ov'] = 'none'
  Object.assign(st, style)
  return (
    <div className={['c-photo', className].filter(Boolean).join(' ')} style={st}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} style={{ objectPosition: position, ...imgStyle }} loading={priority ? 'eager' : 'lazy'} decoding="async" />
      {children}
    </div>
  )
}

/** Legenda na base da foto (.c-cap), texto branco. */
export function PhotoCaption({ children, style }: { children?: ReactNode; style?: CSSProperties }) {
  // position inline: a regra .c-photo>*:not(img) do c.css ganharia do .c-cap
  return (
    <div className="c-cap" style={{ position: 'absolute', ...style }}>
      {children}
    </div>
  )
}

export default PhotoImg
