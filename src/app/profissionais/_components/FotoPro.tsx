'use client'
// Retrato do profissional numa caixa quadrada (recorta as fotos de grupo, como no desenho).
import type { CSSProperties } from 'react'
import type { Professional } from '@/lib/types'
import { recorte } from '../_lib/profissionais'

export function FotoPro({ p, lado, alt, raio = 'var(--c-r2)', style }: { p: Professional; lado: number; alt?: string; raio?: string; style?: CSSProperties }) {
  const r = recorte(p, lado)
  if (r) {
    return (
      <span data-bleed="" role={alt ? 'img' : undefined} aria-label={alt} style={{ width: lado, height: lado, flex: 'none', position: 'relative', overflow: 'hidden', borderRadius: raio, background: 'var(--c-card2)', display: 'block', ...style }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.foto} alt="" style={{ position: 'absolute', maxWidth: 'none', width: r.width, height: 'auto', left: r.left, top: r.top }} />
      </span>
    )
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={p.foto} alt={alt ?? ''} style={{ width: lado, height: lado, flex: 'none', borderRadius: raio, objectFit: 'cover', objectPosition: '50% 30%', background: 'var(--c-card2)', display: 'block', ...style }} />
}
