// Foto com a moldura da vitrine (Simples, Largada, Chama, Onda, Medalha, Álbum completo e as douradas
// da trilha Premium, que usam o ouro do escopo Brasa, igual ao CPasse). Só variáveis do tema.
import type { CSSProperties, ReactNode } from 'react'

const ONDA =
  'M46.5 24.0L47.2 25.0L47.6 26.1L47.7 27.1L47.4 28.1L46.7 29.0L45.7 29.8L44.8 30.6L44.0 31.3L43.5 32.1L43.3 33.0L43.3 34.1L43.5 35.3L43.6 36.5L43.4 37.6L43.0 38.5L42.2 39.2L41.1 39.7L39.9 39.9L38.7 40.1L37.7 40.3L36.8 40.7L36.2 41.4L35.7 42.4L35.3 43.5L34.7 44.6L34.0 45.5L33.1 46.1L32.1 46.3L31.0 46.1L29.8 45.7L28.7 45.3L27.7 45.0L26.8 44.9L25.9 45.2L25.0 45.8L24.0 46.5L23.0 47.2L21.9 47.6L20.9 47.7L19.9 47.4L19.0 46.7L18.2 45.7L17.4 44.8L16.7 44.0L15.9 43.5L15.0 43.3L13.9 43.3L12.8 43.5L11.5 43.6L10.4 43.4L9.5 43.0L8.8 42.2L8.3 41.1L8.1 39.9L7.9 38.7L7.7 37.7L7.3 36.8L6.6 36.2L5.6 35.7L4.5 35.3L3.4 34.7L2.5 34.0L1.9 33.1L1.7 32.1L1.9 31.0L2.3 29.8L2.7 28.7L3.0 27.7L3.1 26.8L2.8 25.9L2.2 25.0L1.5 24.0L0.8 23.0L0.4 21.9L0.3 20.9L0.6 19.9L1.3 19.0L2.3 18.2L3.2 17.4L4.0 16.7L4.5 15.9L4.7 15.0L4.7 13.9L4.5 12.7L4.4 11.5L4.6 10.4L5.0 9.5L5.8 8.8L6.9 8.3L8.1 8.1L9.3 7.9L10.3 7.7L11.2 7.3L11.8 6.6L12.3 5.6L12.7 4.5L13.3 3.4L14.0 2.5L14.9 1.9L15.9 1.7L17.0 1.9L18.2 2.3L19.3 2.7L20.3 3.0L21.2 3.1L22.1 2.8L23.0 2.2L24.0 1.5L25.0 0.8L26.1 0.4L27.1 0.3L28.1 0.6L29.0 1.3L29.8 2.3L30.6 3.2L31.3 4.0L32.1 4.5L33.0 4.7L34.1 4.7L35.3 4.5L36.5 4.4L37.6 4.6L38.5 5.0L39.2 5.8L39.7 6.9L39.9 8.1L40.1 9.3L40.3 10.3L40.7 11.2L41.4 11.8L42.4 12.3L43.5 12.7L44.6 13.3L45.5 14.0L46.1 14.9L46.3 15.9L46.1 17.0L45.7 18.2L45.3 19.3L45.0 20.3L44.9 21.2L45.2 22.1L45.8 23.0ZM24 4.5a19.5 19.5 0 1 0 0 39a19.5 19.5 0 1 0 0-39Z'

/** Fundo do anel de cada moldura (no escopo atual). As douradas pedem o escopo Brasa. */
export function anelDa(id: string | null, variante?: 'perfil'): { bg?: string; dourada?: boolean; onda?: boolean } {
  switch (id) {
    case 'largada':
      return { bg: 'repeating-conic-gradient(var(--c-text) 0 15deg, var(--c-card2) 15deg 30deg)' }
    case 'chama':
      // no Perfil (foto grande) o desenho usa a chama inteira, sem o trecho apagado da Vitrine
      if (variante === 'perfil') return { bg: 'conic-gradient(from 200deg, var(--c-fire), var(--c-fire-t), var(--c-fire), var(--c-fire-t), var(--c-fire))' }
      return { bg: 'conic-gradient(from 210deg, var(--c-fire), var(--c-fire-t) 25%, color-mix(in srgb, var(--c-fire) 55%, var(--c-card2)) 50%, var(--c-fire-t) 75%, var(--c-fire))' }
    case 'onda':
      return { onda: true }
    case 'medalha':
      return { bg: 'conic-gradient(from 0deg, var(--c-acc), var(--c-acc-t) 20%, var(--c-acc2, var(--c-acc)) 40%, var(--c-acc) 60%, var(--c-acc-t) 80%, var(--c-acc))' }
    case 'album-completo':
      return { bg: 'conic-gradient(var(--c-grp) 0 25%, var(--c-solo) 0 50%, var(--c-fire) 0 75%, var(--c-acc) 0 100%)' }
    case 'largada-dourada':
      return { dourada: true, bg: 'repeating-conic-gradient(var(--c-grp) 0 15deg, var(--c-inv-grp) 15deg 30deg)' }
    case 'chama-dourada':
      return { dourada: true, bg: 'conic-gradient(from 225deg, var(--c-grp3), var(--c-grp2) 18%, var(--c-text) 28%, var(--c-grp3) 45%, var(--c-grp2) 68%, var(--c-text) 78%, var(--c-grp3))' }
    case 'fundador-dourado':
      return { dourada: true, bg: 'conic-gradient(from 90deg, var(--c-grp2), var(--c-text) 15%, var(--c-grp3) 35%, var(--c-grp2) 50%, var(--c-text) 65%, var(--c-grp3) 85%, var(--c-grp2))' }
    default:
      return { bg: 'var(--c-line2)' }
  }
}

export interface MolduraProps {
  id: string | null
  foto: string
  /** lado total em px (anel incluído) */
  size: number
  /** espessura do anel */
  anel?: number
  /** cor do aro entre o anel e a foto (o fundo onde a foto está) */
  aro?: string
  aroW?: number
  alt?: string
  pos?: string
  style?: CSSProperties
  children?: ReactNode
  /** 'perfil': o anel da foto grande do CPerfil */
  variante?: 'perfil'
}

/** Foto redonda com a moldura escolhida. `children` vai por cima (selo da sequência, cadeado). */
export function Moldura({ id, foto, size, anel, aro = 'var(--c-card)', aroW, alt = '', pos = '40% 30%', style, children, variante }: MolduraProps) {
  const a = anelDa(id, variante)
  const pad = anel ?? Math.max(3, Math.round(size * 0.05))
  const bw = aroW ?? Math.max(2, Math.round(size * 0.035))
  const ins = a.onda ? Math.round(size * 0.09) : pad
  const img = (
    <img
      src={foto}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      style={{ position: 'absolute', left: ins, top: ins, width: size - ins * 2, height: size - ins * 2, maxWidth: 'none', borderRadius: '50%', objectFit: 'cover', objectPosition: pos, border: `${bw}px solid ${aro}`, boxSizing: 'border-box', display: 'block' }}
    />
  )
  return (
    <span style={{ position: 'relative', display: 'block', flex: 'none', width: size, height: size, ...style }}>
      {a.onda ? (
        <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" style={{ position: 'absolute', inset: 0 }}>
          <path fill="var(--c-grp)" fillRule="evenodd" d={ONDA} />
        </svg>
      ) : a.dourada ? (
        <span aria-hidden="true" className="c-scope t-brasa a-laranja" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: a.bg, padding: 0, minHeight: 0 }} />
      ) : (
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: a.bg }} />
      )}
      {img}
      {children}
    </span>
  )
}

/** Selo da sequência embaixo da foto ("4 semanas"). */
export function SeloSequencia({ semanas, label, grande }: { semanas: number; label?: string; grande?: boolean }) {
  return (
    <span
      className="c-row"
      role="img"
      aria-label={label ?? `Sequência: ${semanas} ${semanas === 1 ? 'semana' : 'semanas'}`}
      style={{ position: 'absolute', left: '50%', bottom: grande ? -13 : -12, transform: 'translateX(-50%)', gap: 4, height: grande ? 28 : 26, padding: grande ? '0 11px 0 8px' : '0 10px 0 8px', borderRadius: 14, background: 'var(--c-card)', border: '1.5px solid var(--c-fire)', color: 'var(--c-fire-t)', whiteSpace: 'nowrap', font: `700 calc(${grande ? 13 : 12}px * var(--c-fs))/1 var(--c-font)`, zIndex: 1 }}
    >
      <svg aria-hidden="true" width={grande ? 14 : 13} height={grande ? 14 : 13} viewBox="0 0 24 24" fill="var(--c-fire)">
        <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
      </svg>
      {semanas} {semanas === 1 ? 'semana' : 'semanas'}
    </span>
  )
}
