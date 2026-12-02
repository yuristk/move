'use client'
// Artes dos prêmios do passe, portadas do CPasse/CPasseLista/CPasseNivel: figurinha, moldura,
// adesivos, turbo, kit, cartão, título, paleta, tema, ícone, escudo, físico, serviço e o fecho da T1.
// Tudo com as variáveis do c.css; o Premium vem dentro de um .c-scope Brasa (o "dourado" do desenho).
import type { CSSProperties, ReactNode } from 'react'
import type { DB } from '@/lib/types'
import { temaRef, type PremioVista } from '../_lib/passe'

// ───────────────────────── ícones de traço do desenho ─────────────────────────
type P = { size?: number; sw?: number; color?: string; style?: CSSProperties }
const svg = (size: number, children: ReactNode, o: { fill?: string; stroke?: string; sw?: number; vb?: string; style?: CSSProperties } = {}) => (
  <svg aria-hidden="true" width={size} height={size} viewBox={o.vb ?? '0 0 24 24'} fill={o.fill ?? 'none'} stroke={o.stroke} strokeWidth={o.sw} strokeLinecap="round" strokeLinejoin="round" style={o.style}>
    {children}
  </svg>
)
export const STAR = 'M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z'
export const Ic = {
  estrela: ({ size = 12, color = 'currentColor', style }: P) => svg(size, <path d={STAR} />, { fill: color, style }),
  cadeado: ({ size = 11, sw = 3, style }: P) => svg(size, <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>, { stroke: 'currentColor', sw, style }),
  check: ({ size = 11, sw = 3, style }: P) => svg(size, <path d="M5 12l5 5 9-10" />, { stroke: 'currentColor', sw, style }),
  dir: ({ size = 14, sw = 2.6, color = 'currentColor', style }: P) => svg(size, <path d="M9 6l6 6-6 6" />, { stroke: color, sw, style }),
  esq: ({ size = 16, sw = 2.6, style }: P) => svg(size, <path d="M15 6l-6 6 6 6" />, { stroke: 'currentColor', sw, style }),
  bandeira: ({ size = 14, sw = 2.4, style }: P) => svg(size, <><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></>, { stroke: 'currentColor', sw, style }),
  raio: ({ size = 24, color = 'currentColor', style }: P) => svg(size, <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />, { fill: color, style }),
  adesivo: ({ size = 22, sw = 2, style }: P) =>
    svg(size, <><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V13l-6 6H7.5A2.5 2.5 0 0 1 5 16.5z" /><path d="M19 13h-3.5a2.5 2.5 0 0 0-2.5 2.5V19" /><path d="M9 12.2c.9.9 2.4 1 3.4.3" /><path d="M9.2 9h.01M14.2 9h.01" /></>, { stroke: 'currentColor', sw, style }),
  titulo: ({ size = 24, sw = 2, style }: P) => svg(size, <><rect x="2.5" y="7" width="19" height="10" rx="3" /><path d="M7 12h10" /></>, { stroke: 'currentColor', sw, style }),
  escudo: ({ size = 22, sw = 2, style }: P) => svg(size, <><path d="M12 3l7 3v5.5c0 4.6-3 7.9-7 9.5-4-1.6-7-4.9-7-9.5V6z" /><path d="M9 12l2 2 4-4" /></>, { stroke: 'currentColor', sw, style }),
  pulseira: ({ size = 30, sw = 2.2, style }: P) => svg(size, <><ellipse cx="12" cy="12" rx="9" ry="5.6" /><ellipse cx="12" cy="11.4" rx="5.6" ry="2.6" /><path d="M9.5 16.6h5" /></>, { stroke: 'currentColor', sw, style }),
  bone: ({ size = 30, sw = 2.2, style }: P) => svg(size, <><path d="M4.5 15.5a7.5 7.5 0 0 1 15 0z" /><path d="M19.5 15.5h2.8" /><path d="M12 8v-1.6" /></>, { stroke: 'currentColor', sw, style }),
  medalha: ({ size = 26, sw = 2, style }: P) => svg(size, <><path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" /><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3L12 14.4l-2.6 1.4.5-3-2.2-2.1 3-.4z" /></>, { stroke: 'currentColor', sw, style }),
  lua: ({ size = 16, style }: P) => svg(size, <path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z" />, { fill: 'currentColor', style }),
  chama: ({ size = 20, color = 'var(--c-fire)', style }: P) => svg(size, <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />, { fill: color, style }),
  coroa: ({ size = 20, sw = 2.2, color = 'currentColor', style }: P) => svg(size, <path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z" />, { stroke: color, sw, style }),
  missoes: ({ size = 20, sw = 2.2, style }: P) => svg(size, <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 12l2 2 4-4" /></>, { stroke: 'currentColor', sw, style }),
  lista: ({ size = 16, sw = 2.4, style }: P) => svg(size, <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></>, { stroke: 'currentColor', sw, style }),
  trilha: ({ size = 18, sw = 2.2, style }: P) => svg(size, <><rect x="2.5" y="5" width="5" height="14" rx="1.5" /><rect x="9.5" y="5" width="5" height="14" rx="1.5" /><path d="M16.5 5h3a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-3" /></>, { stroke: 'currentColor', sw, style }),
  info: ({ size = 15, sw = 2.2, style }: P) => svg(size, <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>, { stroke: 'currentColor', sw, style }),
  relogio: ({ size = 14, sw = 2.2, style }: P) => svg(size, <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>, { stroke: 'currentColor', sw, style }),
  presente: ({ size = 22, sw = 2.2, style }: P) =>
    svg(size, <><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13" /><path d="M12 7c-1.5-3-5.5-3.5-5.5-1S10 7 12 7zM12 7c1.5-3 5.5-3.5 5.5-1S14 7 12 7z" /></>, { stroke: 'currentColor', sw, style }),
  ajustes: ({ size = 20, sw = 2, style }: P) => svg(size, <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>, { stroke: 'currentColor', sw, style }),
  pessoas: ({ size = 19, sw = 2, style }: P) => svg(size, <><circle cx="9" cy="8" r="3" /><path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" /><circle cx="17" cy="9" r="2.5" /></>, { stroke: 'currentColor', sw, style }),
  pessoa: ({ size = 16, sw = 2.2, style }: P) => svg(size, <><circle cx="12" cy="8" r="3.4" /><path d="M5 20c.6-3.8 3.4-5.5 7-5.5s6.4 1.7 7 5.5" /></>, { stroke: 'currentColor', sw, style }),
  nadar: ({ size = 19, sw = 2, style }: P) =>
    svg(size, <><path d="M3 17c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1M3 21c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1" /><circle cx="16" cy="6" r="2" /><path d="M6 13l5-4 3 2" /></>, { stroke: 'currentColor', sw, style }),
  local: ({ size = 19, sw = 2, style }: P) => svg(size, <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></>, { stroke: 'currentColor', sw, style }),
  estrelaLinha: ({ size = 19, sw = 2, style }: P) => svg(size, <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6-4.5-4.1 6-.7z" />, { stroke: 'currentColor', sw, style }),
  chamaLinha: ({ size = 18, sw = 2.2, style }: P) => svg(size, <path d="M12 3c.6 3.4 4.8 5.2 4.8 10a4.8 4.8 0 0 1-9.6 0c0-2 1-3.3 2-4.2.2 1.7 1 2.6 2 2.6 0-3.3-.6-5.6.8-8.4z" />, { stroke: 'currentColor', sw, style }),
  mais: ({ size = 16, sw = 2.6, color = 'var(--c-sel-t)', style }: P) => svg(size, <path d="M12 5v14M5 12h14" />, { stroke: color, sw, style }),
  calendario: ({ size = 19, sw = 2, style }: P) => svg(size, <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>, { stroke: 'currentColor', sw, style }),
  dica: ({ size = 19, sw = 2, style }: P) => svg(size, <path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z" />, { stroke: 'currentColor', sw, style }),
  coracao: ({ size = 19, sw = 2, style }: P) => svg(size, <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />, { stroke: 'currentColor', sw, style }),
  medidor: ({ size = 20, sw = 2, style }: P) => svg(size, <><path d="M4 18a8 8 0 1 1 16 0" /><path d="M12 18l4-6" /></>, { stroke: 'var(--c-mute)', sw, style }),
  escada: ({ size = 20, sw = 2, style }: P) => svg(size, <><path d="M4 20h5v-5h5v-5h6" /><path d="M16 6l4 4-4 0" /></>, { stroke: 'var(--c-mute)', sw, style }),
  escudoLinha: ({ size = 20, sw = 2, color = 'var(--c-mute)', style }: P) => svg(size, <><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>, { stroke: color, sw, style }),
  mural: ({ size = 13, sw = 2.2, style }: P) => svg(size, <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9h10M7 13h6" /></>, { stroke: 'currentColor', sw, style }),
  medalhaRedonda: ({ size = 13, sw = 2.2, style }: P) => svg(size, <><circle cx="12" cy="14" r="6" /><path d="M8.5 9.2L6 3h4l2 4 2-4h4l-2.5 6.2" /></>, { stroke: 'currentColor', sw, style }),
  camisa: ({ size = 13, sw = 2.2, style }: P) => svg(size, <path d="M8 3L3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c0 2-1.8 3-4 3S8 5 8 3z" />, { stroke: 'currentColor', sw, style }),
  ingresso: ({ size = 13, sw = 2.2, style }: P) =>
    svg(size, <><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 6v12" strokeDasharray="2 2.5" /></>, { stroke: 'currentColor', sw, style }),
}

/** O cadeadinho no canto da arte Premium alcançada. */
export function LockBadge({ size = 20 }: { size?: number }) {
  return (
    <span aria-hidden="true" style={{ position: 'absolute', right: -5, bottom: -5, width: size, height: size, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
      <Ic.cadeado size={11} />
    </span>
  )
}

/** A marca (três bolinhas no rastro), usada nos ícones do app. */
export function MarcaSvg({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none">
      <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" stroke="var(--c-text)" strokeWidth="6" strokeLinecap="round" opacity="0.3" />
      <circle cx="12" cy="34" r="6" fill="var(--c-grp2)" />
      <circle cx="24.5" cy="24" r="6" fill="var(--c-acc2)" />
      <circle cx="37" cy="13.5" r="6.5" fill="var(--c-text)" />
    </svg>
  )
}

/** Ícone de cada figurinha do álbum (pelo nome do ícone no catálogo). */
export function StickerIcon({ icone, size = 20 }: { icone: string; size?: number }) {
  const s = { stroke: 'currentColor', sw: 2.2 }
  switch (icone) {
    case 'montanha':
      return svg(size, <><path d="M3 19l6-9 4 5 3-4 5 8z" /><circle cx="17" cy="5.5" r="1.6" /></>, s)
    case 'grupo':
      return svg(size, <><circle cx="9" cy="8" r="3" /><path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" /></>, s)
    case 'maos':
      return svg(size, <><circle cx="7" cy="6" r="2.4" /><circle cx="17" cy="6" r="2.4" /><path d="M4 20v-6l3-3.5 5 2.5 5-2.5 3 3.5v6" /></>, s)
    case 'sol':
      return svg(size, <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>, s)
    case 'gota':
      return svg(size, <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />, s)
    case 'tenis':
      return svg(size, <path d="M3 16l1-6 5 1 3 3 7 1a2 2 0 0 1 2 2v1H3z" />, s)
    case 'xicara':
      return svg(size, <><path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M9 3v3M12 3v3" /></>, s)
    case 'chuva':
      return svg(size, <><path d="M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7a3.5 3.5 0 0 1 0 7z" /><path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2" /></>, s)
    case 'vento':
      return svg(size, <path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3" />, s)
    case 'bandeira':
      return svg(size, <><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></>, s)
    case 'chama':
      return svg(size, <path d="M12 3c.6 3.4 4.8 5.2 4.8 10a4.8 4.8 0 0 1-9.6 0c0-2 1-3.3 2-4.2.2 1.7 1 2.6 2 2.6 0-3.3-.6-5.6.8-8.4z" />, s)
    case 'trofeu':
      return svg(size, <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6" /></>, s)
    case 'estrela':
      return svg(size, <path d={STAR} />, s)
    default:
      return svg(size, <path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-5h6v5" />, s)
  }
}

// ───────────────────────── arte do prêmio ─────────────────────────
export type ArtSize = 'trilha' | 'lista' | 'folha'
const DIM: Record<ArtSize, { box: number; r: number; fig: number; figN: number; app: number; av: number; wideW: number; wideH: number; story: [number, number]; ico: number }> = {
  trilha: { box: 36, r: 10, fig: 34, figN: 15, app: 32, av: 30, wideW: 106, wideH: 44, story: [22, 36], ico: 22 },
  lista: { box: 38, r: 11, fig: 34, figN: 15, app: 36, av: 30, wideW: 56, wideH: 40, story: [24, 38], ico: 22 },
  folha: { box: 60, r: 16, fig: 56, figN: 24, app: 56, av: 46, wideW: 128, wideH: 64, story: [38, 60], ico: 32 },
}

const PHOTO_OV = 'linear-gradient(180deg, transparent 30%, color-mix(in srgb, var(--c-photo-end) 88%, transparent) 100%)'
const BRASA = 'c-scope t-brasa a-laranja'

export interface PrizeArtProps {
  db: DB
  p: PremioVista
  size?: ArtSize
  /** versão larga (marcos da faixa e da lista) */
  wide?: boolean
  /** mostra o cadeadinho (Premium alcançado sem Premium) */
  lock?: boolean
}

export function PrizeArt({ db, p, size = 'trilha', wide = false, lock = false }: PrizeArtProps) {
  const art = artDe(db, p, size, wide)
  if (!lock) return art
  return (
    <span style={{ position: 'relative', display: 'flex' }}>
      {art}
      <LockBadge />
    </span>
  )
}

function artDe(db: DB, p: PremioVista, size: ArtSize, wide: boolean) {
  const d = DIM[size]
  const prem = p.faixa === 'premium'
  const r = p.refs
  const W = wide ? d.wideW : d.box
  const H = wide ? d.wideH : d.box
  const caixa = (bg: string, color: string, children: ReactNode, extra: CSSProperties = {}, cls?: string) => (
    <span className={cls} style={{ width: W, height: H, flex: 'none', borderRadius: d.r, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', ...extra }}>
      {children}
    </span>
  )
  const foto = (src: string, pos: string, label?: ReactNode, borda = false) => (
    <span className={['c-photo', prem ? BRASA : ''].filter(Boolean).join(' ')} style={{ width: wide ? d.wideW : d.box * 1.5, height: wide ? d.wideH : d.box, display: 'block', borderRadius: d.r, border: borda ? '2px solid var(--c-grp)' : 0, background: 'var(--c-card2)', ['--c-photo-ov' as string]: PHOTO_OV } as CSSProperties}>
      <img src={src} alt="" style={{ objectPosition: pos }} />
      {label && (
        <span style={{ position: 'absolute', left: 6, bottom: size === 'folha' ? 8 : size === 'lista' ? 4 : 5, display: 'flex', alignItems: 'center', gap: 4, color: '#FFFFFF', font: `700 calc(${size === 'folha' ? 14 : 12}px * var(--c-fs))/1 var(--c-font)` }}>{label}</span>
      )}
    </span>
  )
  const fig = (num: number, cls: string) => (
    <span className={`c-fig ${cls}`} style={{ width: d.fig, height: d.fig, borderWidth: size === 'folha' ? 3.5 : 2.5, borderRadius: size === 'folha' ? 16 : 10, padding: 0, gap: 0 }}>
      <span className="c-num" style={{ fontSize: d.figN }}>{num}</span>
    </span>
  )
  const avatar = (ring: string, px = d.av) => {
    const eu = db.people.find((x) => x.id === db.meId)
    return (
      <span style={{ display: 'flex', position: 'relative', padding: 4 }}>
        <img src={eu?.foto ?? '/fotos/av4.jpg'} alt="" style={{ width: px, height: px, borderRadius: '50%', objectFit: 'cover', display: 'block', boxShadow: `0 0 0 3px ${ring}, 0 0 0 5px var(--c-card2)` }} />
      </span>
    )
  }

  switch (p.tipo) {
    case 'figurinha':
    case 'figurinha-ouro': {
      const s = db.stickers.find((x) => r.includes(x.id))
      const raro = !!s?.raro
      const f = fig(s?.numero ?? 0, raro ? 'a' : 'g')
      const inner = prem ? (
        <span className={BRASA} style={{ background: 'none', display: 'flex', position: 'relative' }}>
          {f}
        </span>
      ) : (
        <span style={{ display: 'flex', position: 'relative' }}>{f}</span>
      )
      if (wide && size !== 'folha') return caixa('var(--c-card2)', 'var(--c-text)', inner)
      return inner
    }
    case 'moldura': {
      const ring = prem ? 'var(--c-grp)' : r.includes('frame:onda') ? 'var(--c-solo)' : r.includes('frame:medalha') ? 'var(--c-acc)' : r.includes('frame:chama') ? 'var(--c-fire)' : 'var(--c-grp)'
      const chama = r.includes('frame:chama-dourada')
      if (prem && (wide || chama || r.includes('frame:fundador-dourado')) && size !== 'lista') {
        return caixa(
          'var(--c-card2)',
          'var(--c-grp)',
          <>
            {avatar(ring, wide ? d.av - 2 : d.av)}
            {chama && <Ic.chama size={size === 'folha' ? 26 : 18} />}
          </>,
          { gap: 8, width: wide ? W : d.wideW },
          BRASA,
        )
      }
      if (prem)
        return (
          <span className={BRASA} style={{ background: 'none', display: 'flex', position: 'relative', padding: 0 }}>
            {avatar(ring)}
          </span>
        )
      return avatar(ring)
    }
    case 'adesivos':
      return prem ? caixa('var(--c-card2)', 'var(--c-grp)', <Ic.adesivo size={d.ico} />, {}, BRASA) : caixa('var(--c-sel-soft)', 'var(--c-sel-t)', <Ic.adesivo size={d.ico} />)
    case 'turbo': {
      const kit = r.some((x) => x.startsWith('medalha:'))
      if (kit)
        return caixa(
          'var(--c-acc-soft)',
          'var(--c-acc-t)',
          <>
            <Ic.medalha size={size === 'lista' ? 24 : wide ? 26 : 20} />
            <Ic.raio size={size === 'lista' ? 16 : wide ? 18 : 14} />
          </>,
          { gap: size === 'lista' ? 5 : 6, width: wide ? W : Math.max(W, 56) },
        )
      if (!wide) return caixa('var(--c-acc-soft)', 'var(--c-acc-t)', <Ic.raio size={d.ico} />)
      return caixa(
        'var(--c-acc-soft)',
        'var(--c-acc-t)',
        <>
          <Ic.raio size={size === 'lista' ? 18 : 24} />
          {size !== 'lista' && <span className="c-num" style={{ fontSize: size === 'folha' ? 26 : 20 }}>24 h</span>}
        </>,
        { gap: 4 },
      )
    }
    case 'cartao': {
      const bg = db.cardBackgrounds.find((c) => r.includes(`card:${c.id}`))
      if (prem) return foto(bg?.foto ?? '/fotos/hero.jpg', '50% 30%', undefined, true)
      const [w, h] = d.story
      return (
        <span style={{ display: 'flex', position: 'relative' }}>
          <span style={{ width: w, height: h, borderRadius: 5, overflow: 'hidden', display: 'block', boxShadow: '0 0 0 2px var(--c-text)', position: 'relative' }}>
            <img src={bg?.foto ?? '/fotos/hero.jpg'} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 40%', display: 'block' }} />
          </span>
        </span>
      )
    }
    case 'titulo':
      return prem ? caixa('var(--c-card2)', 'var(--c-grp)', <Ic.titulo size={d.ico + 2} />, {}, BRASA) : caixa('var(--c-card2)', 'var(--c-text)', <Ic.titulo size={d.ico + 2} />)
    case 'paleta': {
      const dot = size === 'folha' ? 14 : 9
      return caixa(
        'var(--c-card2)',
        'var(--c-text)',
        <span style={{ display: 'flex', gap: 2 }}>
          <i style={{ width: dot, height: dot, borderRadius: '50%', background: 'var(--c-acc)' }} />
          <i style={{ width: dot, height: dot, borderRadius: '50%', background: 'var(--c-grp)' }} />
          <i style={{ width: dot, height: dot, borderRadius: '50%', background: 'var(--c-fire)' }} />
        </span>,
      )
    }
    case 'tema': {
      const id = temaRef(p)
      const t = db.themes.find((x) => x.id === id)
      const w = wide ? W : Math.max(W, size === 'lista' ? 56 : 60)
      const h = wide ? H : size === 'lista' ? 40 : H
      if (id === 'dourada') {
        // na faixa do CPasse a arte é o "dourado" Brasa do desenho; na lista e na folha, a Noite Dourada
        const ouro = size === 'trilha'
        return (
          <span className={ouro ? BRASA : 'c-scope t-dourada a-ouro'} style={{ width: w, height: h, flex: 'none', borderRadius: d.r, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: ouro ? 6 : 5, position: 'relative', border: `1px solid ${ouro ? 'var(--c-grp)' : 'var(--c-acc-line)'}` }}>
            <img src="/fotos/noite.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: ouro ? 0.55 : 0.5 }} />
            <span className="c-d" style={{ position: 'relative', fontSize: `calc(${size === 'folha' ? 26 : ouro ? 20 : 18}px * var(--c-dz))`, color: ouro ? 'var(--c-grp)' : 'var(--c-acc-t)' }}>Aa</span>
            <span style={{ position: 'relative', color: ouro ? 'var(--c-grp)' : 'var(--c-acc)', display: 'flex' }}>
              <Ic.lua size={size === 'folha' ? 20 : ouro ? 16 : 14} />
            </span>
          </span>
        )
      }
      return (
        <span className={`c-scope t-${id} a-${t?.paletaPadrao ?? 'laranja'}`} style={{ width: w, height: h, flex: 'none', borderRadius: d.r, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, border: '1px solid var(--c-line2)', position: 'relative' }}>
          <span className="c-d" style={{ fontSize: `calc(${size === 'folha' ? 26 : wide ? 20 : 16}px * var(--c-dz))` }}>Aa</span>
          {(wide || size === 'folha') && <i className="c-tbtn" style={{ display: 'block', width: 22, height: 10, borderRadius: 'calc(var(--c-br) * .4)', background: 'linear-gradient(180deg,var(--c-acc2),var(--c-acc3))' }} />}
        </span>
      )
    }
    case 'icone': {
      const dourado = r.includes('icon:dourado')
      const largada = r.includes('icon:largada')
      const ic = (
        <span className={`c-appic ${dourado ? BRASA : 'c-scope t-petroleo a-laranja'}`} style={{ width: dourado && wide ? 30 : d.app, height: dourado && wide ? 30 : d.app, borderRadius: size === 'folha' ? 14 : size === 'lista' ? 10 : 9 }}>
          {dourado || largada ? <MarcaSvg size={size === 'folha' ? 40 : 26} /> : <Ic.chama size={size === 'folha' ? 32 : size === 'lista' ? 22 : 20} />}
        </span>
      )
      if (dourado && wide)
        return caixa(
          'var(--c-card2)',
          'var(--c-grp)',
          <>
            {ic}
            <span style={{ display: 'flex', gap: 3 }}>
              <i style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--c-grp)' }} />
              <i style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--c-grp3)' }} />
              <i style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--c-fire)' }} />
            </span>
          </>,
          { gap: 8 },
          BRASA,
        )
      return ic
    }
    case 'escudo':
      return caixa('var(--c-grp-soft)', 'var(--c-grp-t)', <Ic.escudo size={d.ico} />)
    case 'fisico': {
      const bone = r.includes('fisico:bone')
      const icone = bone ? <Ic.bone size={size === 'folha' ? 40 : 30} /> : <Ic.pulseira size={size === 'folha' ? 40 : 30} sw={prem ? 2.4 : 2.2} />
      const w = wide ? W : Math.max(W, size === 'lista' ? 40 : W)
      return prem ? caixa('var(--c-card2)', 'var(--c-grp)', icone, { width: w }, BRASA) : caixa('var(--c-card2)', 'var(--c-text)', icone, { width: w })
    }
    case 'servico': {
      if (r.includes('servico:aula-aberta')) return foto('/fotos/rua.jpg', '50% 35%')
      const mes = r.includes('servico:academia-mes')
      return foto('/fotos/academia.jpg', mes ? '60% 45%' : '40% 45%', mes ? '1 mês' : '7 dias', prem)
    }
    case 'fechamento':
      return foto(
        '/fotos/grupo.jpg',
        '50% 40%',
        prem ? <Ic.bandeira size={14} /> : (
          <>
            {size !== 'lista' && <Ic.bandeira size={14} />}
            16/16
          </>
        ),
        prem,
      )
    default:
      return caixa('var(--c-card2)', 'var(--c-text)', <Ic.presente size={d.ico} />)
  }
}

/** A etiqueta de estado (.c-tag) pequena do desenho. */
export function TagEstado({ cls, texto, check, h = 22 }: { cls: string; texto: string; check?: boolean; h?: number }) {
  return (
    <span className={['c-tag', cls].filter(Boolean).join(' ')} style={{ height: h, padding: '0 8px', gap: 4 }}>
      {check && <Ic.check />}
      {cls === 'lock' && <Ic.cadeado />}
      {texto}
    </span>
  )
}

/** Hexágono do nível (marco ainda não alcançado): tracejado na cor da ação quando é o próximo. */
export function HexNivel({ n, proximo, size = 32, fill = 'var(--c-card)' }: { n: number; proximo?: boolean; size?: number; fill?: string }) {
  const h = Math.round(size * 1.094)
  return (
    <span className="c-ctr" style={{ position: 'relative', width: size, height: h, display: 'flex', flex: 'none', zIndex: 1 }}>
      <svg aria-hidden="true" width={size} height={h} viewBox="0 0 32 35" style={{ position: 'absolute', inset: 0 }}>
        <path d="M16 1.5l14 8v16l-14 8-14-8v-16z" fill={fill} stroke={proximo ? 'var(--c-acc)' : 'var(--c-line2)'} strokeWidth="2" strokeDasharray={proximo ? '4 3' : undefined} />
      </svg>
      <b className="c-num" style={{ position: 'relative', fontSize: `calc(${size < 30 ? 12 : 14}px * var(--c-fs))`, color: proximo ? 'var(--c-acc-t)' : 'var(--c-text)' }}>
        {n}
      </b>
    </span>
  )
}
