// Arte das figurinhas do Álbum da Temporada (16) e do Álbum Ouro, com as classes .c-fig do c.css.
import type { CSSProperties, ReactNode } from 'react'
import type { Sticker } from '@/lib/types'

const P = (d: string) => <path d={d} />

/** Desenho de cada figurinha (viewBox 24, traço). Os do desenho do Perfil e da Vitrine vêm literais. */
const ARTE: Record<string, ReactNode> = {
  f01: P('M6 21V4M6 4h11l-2.5 4 2.5 4H6'),
  f02: P('M5 6l6 6-6 6M13 6l6 6-6 6'),
  f03: P('M8.5 3c1.6 0 2.5 1.8 2.5 4s-.9 3.8-2.5 3.8S6 9.2 6 7s.9-4 2.5-4zM6.5 13.5h4l-.4 2.6a1.6 1.6 0 0 1-3.2 0zM15.5 7c1.6 0 2.5 1.8 2.5 4s-.9 3.8-2.5 3.8S13 13.2 13 11s.9-4 2.5-4zM13.5 17.5h4l-.4 2.1a1.6 1.6 0 0 1-3.2 0z'),
  f04: P('M3 18h18M6 18a6 6 0 0 1 12 0M12 6V3M5.6 9.6L3.5 7.5M18.4 9.6l2.1-2.1'),
  f05: P('M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'),
  f06: (
    <>
      <path d="M3 16.5h5l2.5-6 3.5 2.5h3.5a3.5 3.5 0 0 1 3.5 3.5v.5H3z" />
      <path d="M3 19.5h18M8 13l1.5 1M10 11l1.5 1" />
    </>
  ),
  f07: (
    <>
      <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c-.6.8-.6 1.7 0 2.5M11 3.5c-.6.8-.6 1.7 0 2.5" />
    </>
  ),
  f08: (
    <>
      <path d="M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 14z" />
      <path d="M8 17.5l-1 2.5M12 17.5l-1 2.5M16 17.5l-1 2.5" />
    </>
  ),
  f09: P('M3 8h10a3 3 0 1 0-3-3M3 12h14a3 3 0 1 1-3 3M3 16h6'),
  f10: (
    <>
      <path d="M3 20l6-10 4 6 3-4 5 8z" />
      <path d="M14 6V3l3 1.5-3 1.5" />
    </>
  ),
  f11: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
    </>
  ),
  f12: (
    <>
      <circle cx="8" cy="7" r="2.6" />
      <circle cx="16" cy="7" r="2.6" />
      <path d="M3 19c.4-3 2.4-5 5-5 1.6 0 3 .8 4 2 1-1.2 2.4-2 4-2 2.6 0 4.6 2 5 5" />
    </>
  ),
  f13: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  f14: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
    </>
  ),
  f15: P('M12 2.5c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z'),
  f16: P('M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5'),
}
const CIDADE = P('M4 21V9l5-3v15M9 21V4l6 3v14M15 21v-9l5 2v7M3 21h18')

/** Classe de cor da figurinha (fogo é o padrão do .c-fig). */
export function corDaFigurinha(s: Pick<Sticker, 'cor'>) {
  return s.cor === 'grp' ? 'g' : s.cor === 'solo' ? 's' : s.cor === 'acc' || s.cor === 'ouro' ? 'a' : ''
}

export function ArteFigurinha({ s, size = 24 }: { s: Pick<Sticker, 'id' | 'album'>; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {s.album === 'ouro' ? CIDADE : (ARTE[s.id] ?? P('M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z'))}
    </svg>
  )
}

const Cadeado = () => (
  <span className="c-pin">
    <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  </span>
)

export interface FigurinhaProps {
  s: Sticker
  /** 'ganha' (cor cheia), 'logo' (a próxima, com cadeado) ou 'trava' (tracejada) */
  estado?: 'ganha' | 'logo' | 'trava'
  /** lado em px (o .c-fig.sm tem 56) */
  lado?: number
  sm?: boolean
  flat?: boolean
  /** giro em graus (multiplicado por --c-tilt, como no desenho) */
  giro?: number
  /** rótulo da etiqueta de baixo ("#01" ou "12"); null tira */
  etiqueta?: string | null
  label?: string
  style?: CSSProperties
  iconSize?: number
}

export function Figurinha({ s, estado = 'ganha', lado, sm, flat, giro, etiqueta, label, style, iconSize }: FigurinhaProps) {
  const cls = ['c-fig', estado === 'ganha' ? corDaFigurinha(s) : estado === 'logo' ? 'soon' : 'lock', sm ? 'sm' : '', flat ? 'flat' : ''].filter(Boolean).join(' ')
  const st: CSSProperties = {
    ...(lado ? { width: lado, height: lado, borderRadius: Math.round(lado * 0.29) } : null),
    ...(lado && estado !== 'trava' ? { borderWidth: 3 } : null),
    ...(giro && !flat ? { transform: `rotate(calc(${giro}deg * var(--c-tilt)))` } : null),
    ...style,
  }
  const tag = etiqueta === undefined ? `#${String(s.numero).padStart(2, '0')}` : etiqueta
  return (
    <span className={cls} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={st}>
      <ArteFigurinha s={s} size={iconSize ?? (sm ? 22 : 24)} />
      {estado === 'ganha' && tag ? <span className="c-ft">{tag}</span> : null}
      {estado === 'logo' ? <Cadeado /> : null}
    </span>
  )
}
