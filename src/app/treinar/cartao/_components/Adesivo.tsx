'use client'
// Os adesivos do cartão (medalha de hoje, pacotes TB3, chama e figurinhas do álbum), desenhados
// com as classes do c.css (.c-fig, .c-ft) como nos desenhos CCartao e CCartaoEditor.
import type { CSSProperties, ReactNode } from 'react'
import type { AdesivoInfo } from '../_lib/cartao'

const ICONES: Record<string, ReactNode> = {
  medalha: (
    <>
      <path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" />
      <path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3L12 14.4l-2.6 1.4.5-3-2.2-2.1 3-.4z" />
    </>
  ),
  fita: (
    <>
      <circle cx="12" cy="15" r="6" />
      <path d="M8.5 10.2L6 3h4l2 4.5L14 3h4l-2.5 7.2" />
      <path d="M12 12.5v5" />
    </>
  ),
  grupo: (
    <>
      <circle cx="7" cy="9" r="2.5" />
      <circle cx="17" cy="9" r="2.5" />
      <circle cx="12" cy="7" r="2.5" />
      <path d="M3 19c.4-3 2-4.5 4-4.5M21 19c-.4-3-2-4.5-4-4.5M7.5 19c.5-3.2 2.3-5 4.5-5s4 1.8 4.5 5" />
    </>
  ),
  maos: (
    <>
      <circle cx="8" cy="7" r="2.6" />
      <circle cx="16" cy="7" r="2.6" />
      <path d="M3 19c.4-3 2.4-5 5-5 1.6 0 3 .8 4 2 1-1.2 2.4-2 4-2 2.6 0 4.6 2 5 5" />
    </>
  ),
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </>
  ),
  montanha: (
    <>
      <path d="M3 18l6-6 4 4 8-8" />
      <path d="M15 8h6v6" />
    </>
  ),
  estrela: <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z" />,
  tenis: <path d="M3 16h18v2H3zM4 16l1-6 5 1 2 3 7 1 1 1" />,
  gota: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />,
  xicara: (
    <>
      <path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v2M11 3v2" />
    </>
  ),
  chuva: (
    <>
      <path d="M7 15a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.3 1.5A3.5 3.5 0 0 1 17 15z" />
      <path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" />
    </>
  ),
  vento: <path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8" />,
  bandeira: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  trofeu: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4" />
    </>
  ),
}

export function IconeFig({ nome, size = 18, sw = 2.4 }: { nome: string; size?: number; sw?: number }) {
  if (nome === 'chama')
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
      </svg>
    )
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {ICONES[nome] ?? ICONES.estrela}
    </svg>
  )
}

const corFig = (cor: string | null) => (cor === 'grp' ? 'g' : cor === 'solo' ? 's' : cor === 'acc' ? 'a' : '')

/** O adesivo como ele sai no cartão. `escala` 1 = cartão de 252 px. */
export function AdesivoNoCartao({ a, semanas, escala = 1, style }: { a: AdesivoInfo; semanas: number | null; escala?: number; style?: CSSProperties }) {
  const k = escala
  if (a.id === 'reta-final' || a.id.startsWith('medalha'))
    return (
      <span className="c-fig a" style={{ width: 70 * k, height: 70 * k, borderWidth: 3, borderRadius: 17 * k, padding: 4, gap: 2, ...style }}>
        <IconeFig nome="medalha" size={24 * k} sw={2} />
        <span className="c-ft" style={{ fontSize: `calc(${11 * k}px * var(--c-fs))` }}>{a.texto}</span>
      </span>
    )
  if (a.id === 'tamo-junto')
    return (
      <span className="c-d" style={{ display: 'block', padding: `${5 * k}px ${10 * k}px ${6 * k}px`, borderRadius: 11 * k, background: 'var(--c-grp)', color: 'var(--c-grp-ink)', border: '3px solid #FFFFFF', fontSize: `calc(${17 * k}px * var(--c-dz))`, lineHeight: 1, whiteSpace: 'nowrap', boxShadow: '2px 3px 0 rgba(0,0,0,.3)', ...style }}>
        {a.texto}
      </span>
    )
  if (a.id === 'bora')
    return (
      <span className="c-d" style={{ display: 'block', padding: `${4 * k}px ${11 * k}px ${5 * k}px`, borderRadius: 999, background: 'var(--c-inv)', color: 'var(--c-inv-text)', border: '3px solid #FFFFFF', fontSize: `calc(${19 * k}px * var(--c-dz))`, lineHeight: 1, whiteSpace: 'nowrap', boxShadow: '2px 3px 0 rgba(0,0,0,.3)', ...style }}>
        {a.texto}
      </span>
    )
  if (a.id === 'chama')
    return (
      <span className="c-fig flat" style={{ width: 54 * k, height: 54 * k, borderWidth: 3, borderRadius: '50%', padding: 0, flexDirection: 'row', gap: 0, ...style }}>
        <IconeFig nome="chama" size={15 * k} />
        <span className="c-num" style={{ fontSize: `calc(${24 * k}px * var(--c-dz))` }}>{semanas ?? 1}</span>
      </span>
    )
  return (
    <span className={['c-fig', corFig(a.cor)].filter(Boolean).join(' ')} style={{ width: 64 * k, height: 64 * k, borderWidth: 3, borderRadius: 16 * k, padding: 4, gap: 2, ...style }}>
      <IconeFig nome={a.icone ?? 'estrela'} size={22 * k} />
      <span className="c-ft" style={{ fontSize: `calc(${9 * k}px * var(--c-fs))`, textAlign: 'center' }}>{a.texto}</span>
    </span>
  )
}

/** A miniatura do adesivo na lista do editor (42 px), como no desenho. */
export function AdesivoMini({ a, semanas }: { a: AdesivoInfo; semanas: number | null }) {
  if (a.id === 'reta-final' || a.id.startsWith('medalha'))
    return (
      <span className="c-fig sm" aria-hidden="true" style={{ width: 42, height: 42, borderWidth: 2.5, borderRadius: 12, padding: 2 }}>
        <IconeFig nome="fita" size={18} />
      </span>
    )
  if (a.id === 'tamo-junto')
    return (
      <span className="c-d" aria-hidden="true" style={{ height: 42, display: 'flex', alignItems: 'center' }}>
        <span style={{ display: 'block', padding: '3px 5px 4px', borderRadius: 8, background: 'var(--c-grp)', color: 'var(--c-grp-ink)', border: '2px solid #FFFFFF', fontSize: 'calc(13px * var(--c-dz))', lineHeight: 1, whiteSpace: 'nowrap', transform: 'rotate(5deg)' }}>{a.texto}</span>
      </span>
    )
  if (a.id === 'bora')
    return (
      <span className="c-d" aria-hidden="true" style={{ height: 42, display: 'flex', alignItems: 'center' }}>
        <span style={{ display: 'block', padding: '4px 9px 5px', borderRadius: 999, background: 'var(--c-inv)', color: 'var(--c-inv-text)', border: '2px solid #FFFFFF', fontSize: 'calc(18px * var(--c-dz))', lineHeight: 1, whiteSpace: 'nowrap', transform: 'rotate(5deg)' }}>{a.texto}</span>
      </span>
    )
  if (a.id === 'chama')
    return (
      <span className="c-fig sm flat" aria-hidden="true" style={{ width: 42, height: 42, borderWidth: 2.5, borderRadius: '50%', padding: 0, flexDirection: 'row', gap: 0 }}>
        <IconeFig nome="chama" size={13} />
        <span className="c-num" style={{ fontSize: 'calc(19px * var(--c-dz))' }}>{semanas ?? 1}</span>
      </span>
    )
  return (
    <span className={['c-fig sm', corFig(a.cor)].filter(Boolean).join(' ')} aria-hidden="true" style={{ width: 42, height: 42, borderWidth: 2.5, borderRadius: 12, padding: 2 }}>
      <IconeFig nome={a.icone ?? 'estrela'} size={18} />
    </span>
  )
}
