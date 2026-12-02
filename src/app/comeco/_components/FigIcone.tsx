// Ícone de cada figurinha do álbum, pelo nome do ícone do catálogo (db.stickers[].icone).
// O tênis é o do desenho do CComeco ("Pé na Praça").
import type { ReactNode } from 'react'

const STAR = 'M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z'

export function FigIcone({ icone, size = 22 }: { icone: string; size?: number }) {
  const sv = (c: ReactNode, fill = false) => (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? undefined : 'currentColor'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {c}
    </svg>
  )
  switch (icone) {
    case 'tenis':
      return sv(
        <>
          <path d="M2 17h20v-1.5c0-1.4-1-2.3-3-2.8l-4.5-1.2L11.5 7 8.5 8.6 7.6 11H4a2 2 0 0 0-2 2z" />
          <path d="M10 10.2l2 .9M9.2 12.2l2 .9M2 20h20" />
        </>,
      )
    case 'estrela':
      return sv(<path d={STAR} />, true)
    case 'maos':
      return sv(
        <>
          <circle cx="7" cy="6" r="2.4" />
          <circle cx="17" cy="6" r="2.4" />
          <path d="M4 20v-6l3-3.5 5 2.5 5-2.5 3 3.5v6" />
        </>,
      )
    case 'sol':
      return sv(
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>,
      )
    case 'gota':
      return sv(<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />)
    case 'xicara':
      return sv(
        <>
          <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
          <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M9 3v3M12 3v3" />
        </>,
      )
    case 'chuva':
      return sv(
        <>
          <path d="M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7a3.5 3.5 0 0 1 0 7z" />
          <path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2" />
        </>,
      )
    case 'vento':
      return sv(<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3" />)
    case 'montanha':
      return sv(
        <>
          <path d="M3 19l6-9 4 5 3-4 5 8z" />
          <circle cx="17" cy="5.5" r="1.6" />
        </>,
      )
    case 'grupo':
      return sv(
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
        </>,
      )
    case 'bandeira':
      return sv(
        <>
          <path d="M6 21V4" />
          <path d="M6 4h11l-2.5 4L17 12H6" />
        </>,
      )
    case 'chama':
      return sv(<path d="M12 2.5c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />)
    case 'trofeu':
      return sv(
        <>
          <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
          <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6" />
        </>,
      )
    default:
      return sv(<path d={STAR} />, true)
  }
}

/** O cadeado pequeno da figurinha ainda não ganha (.c-pin). */
export function PinCadeado() {
  return (
    <span className="c-pin">
      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    </span>
  )
}
