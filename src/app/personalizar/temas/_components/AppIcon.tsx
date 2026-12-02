'use client'
// Arte do ícone do app (.c-appic dentro de um .c-scope com o tema do ícone), como nos desenhos
// CIcones e CWidgets: três bolinhas subindo num rastro, a Chama e a Largada.
// variante = como o celular mostra (claro, escuro e tingido no iPhone; temático no Android).
import type { CSSProperties } from 'react'

export type IconeVariante = 'claro' | 'escuro' | 'tingido' | 'tematico'

const ESCOPO: Record<string, string> = {
  petroleo: 't-petroleo a-laranja',
  grafite: 't-simply a-grafite',
  energia: 't-simply a-energia',
  pb: 't-pb a-puro',
  escuro: 't-petroleo a-laranja',
  tingido: 't-petroleo a-laranja',
  tematico: 't-petroleo a-laranja',
  neon: 't-neon a-rosa',
  chama: 't-petroleo a-laranja',
  largada: 't-petroleo a-laranja',
  brasa: 't-brasa a-rosa',
  dourado: 't-brasa a-laranja',
}

/** Os ícones do sistema são o Petróleo mostrado do jeito do celular. */
const SISTEMA: Record<string, IconeVariante> = { escuro: 'escuro', tingido: 'tingido', tematico: 'tematico' }

type Pinta = { c: string; o?: number }
interface Rastro {
  trilha: Pinta
  b1: Pinta
  b2: Pinta
  b3: Pinta
  contorno?: boolean
}

const LUZ = 'var(--c-on-photo)'

function rastroDe(arte: string, v: IconeVariante): Rastro {
  if (v === 'escuro') {
    if (arte === 'grafite' || arte === 'pb') return { trilha: { c: LUZ, o: 0.3 }, b1: { c: LUZ, o: 0.4 }, b2: { c: LUZ, o: 0.7 }, b3: { c: LUZ } }
    if (arte === 'dourado') return { trilha: { c: 'var(--c-grp)', o: 0.3 }, b1: { c: 'var(--c-grp3)' }, b2: { c: 'var(--c-grp)' }, b3: { c: 'var(--c-grp2)' } }
    return { trilha: { c: LUZ, o: 0.3 }, b1: { c: 'var(--c-grp2)' }, b2: { c: 'var(--c-acc2)' }, b3: { c: LUZ } }
  }
  if (v === 'tingido') return { trilha: { c: 'var(--c-grp)', o: 0.25 }, b1: { c: 'var(--c-grp)', o: 0.55 }, b2: { c: 'var(--c-grp)', o: 0.8 }, b3: { c: 'var(--c-grp)' } }
  if (v === 'tematico') {
    const t = 'color-mix(in srgb, var(--c-grp) 55%, var(--c-frame))'
    return { trilha: { c: t, o: 0.22 }, b1: { c: t, o: 0.5 }, b2: { c: t, o: 0.75 }, b3: { c: t } }
  }
  switch (arte) {
    case 'grafite':
      return { trilha: { c: 'var(--c-text)', o: 0.12 }, b1: { c: 'var(--c-text)', o: 0.28 }, b2: { c: 'var(--c-text)', o: 0.58 }, b3: { c: 'var(--c-text)' } }
    case 'energia':
      return { trilha: { c: 'var(--c-card)', o: 0.3 }, b1: { c: 'var(--c-card)', o: 0.6 }, b2: { c: 'var(--c-card)', o: 0.82 }, b3: { c: 'var(--c-card)' } }
    case 'pb':
      return { trilha: { c: 'var(--c-text)', o: 0.35 }, b1: { c: 'var(--c-text)' }, b2: { c: 'var(--c-text)' }, b3: { c: 'var(--c-text)' }, contorno: true }
    case 'dourado':
      return { trilha: { c: 'var(--c-grp)', o: 0.32 }, b1: { c: 'var(--c-grp3)' }, b2: { c: 'var(--c-grp)' }, b3: { c: 'var(--c-grp2)' } }
    default:
      return { trilha: { c: 'var(--c-text)', o: 0.3 }, b1: { c: 'var(--c-grp)' }, b2: { c: 'var(--c-acc)' }, b3: { c: 'var(--c-text)' } }
  }
}

function fundoDe(arte: string, v: IconeVariante): CSSProperties {
  if (v === 'escuro') return { background: 'linear-gradient(180deg, color-mix(in srgb, var(--c-text) 12%, var(--c-frame)), var(--c-frame))' }
  if (v === 'tingido') return { background: 'radial-gradient(80% 80% at 30% 20%, color-mix(in srgb, var(--c-grp) 16%, var(--c-frame)), var(--c-frame))' }
  if (v === 'tematico') return { background: `color-mix(in srgb, var(--c-grp) 24%, ${LUZ})`, boxShadow: 'none' }
  switch (arte) {
    case 'grafite':
      return { background: 'var(--c-card)' }
    case 'energia':
      return { background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))' }
    case 'pb':
      return { boxShadow: 'inset 0 0 0 2px var(--c-text)' }
    case 'chama':
      return { background: 'radial-gradient(75% 60% at 50% 92%, color-mix(in srgb, var(--c-fire) 50%, transparent), transparent 72%), linear-gradient(180deg, var(--c-card2), var(--c-frame))' }
    case 'largada':
      return { background: 'linear-gradient(160deg, var(--c-grp2), var(--c-grp3))' }
    case 'dourado':
      return { background: 'radial-gradient(90% 80% at 25% 10%, color-mix(in srgb, var(--c-grp) 30%, transparent), transparent 65%), var(--c-frame)' }
    default:
      return {}
  }
}

function Marca({ arte, v, px }: { arte: string; v: IconeVariante; px: number }) {
  if (arte === 'chama') {
    const fora = v === 'claro' || v === 'escuro' ? 'var(--c-fire)' : v === 'tingido' ? 'var(--c-grp)' : 'color-mix(in srgb, var(--c-grp) 55%, var(--c-frame))'
    const dentro = v === 'claro' ? 'color-mix(in srgb, var(--c-fire) 30%, var(--c-inv))' : v === 'escuro' ? 'var(--c-frame)' : v === 'tingido' ? 'var(--c-grp2)' : `color-mix(in srgb, var(--c-grp) 24%, ${LUZ})`
    return (
      <svg width={px} height={px} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M24 4c2 8.5 11 12.5 11 24a11 11 0 0 1-22 0c0-5 2.5-8 5-10 0 4.5 2 7 4.5 7.5 0-8.5-3-13 1.5-21.5z" style={{ fill: fora }} opacity={v === 'tingido' ? 0.85 : 1} />
        <path d="M24.5 24c1.2 4 5.5 5.6 5.5 10a5.8 5.8 0 0 1-11.6 0c0-2.4 1.2-4 2.6-5.2.3 2 1.4 3.2 2.6 3.3-.1-3.3-.9-5.4.9-8.1z" style={{ fill: dentro }} opacity={v === 'escuro' ? 0.55 : 1} />
        {v === 'claro' && (
          <>
            <circle cx="36" cy="11" r="1.8" style={{ fill: 'var(--c-fire-t)' }} />
            <circle cx="40" cy="5.5" r="1.3" style={{ fill: 'var(--c-fire-t)' }} opacity="0.7" />
          </>
        )}
      </svg>
    )
  }
  if (arte === 'largada') {
    const tinta = v === 'claro' ? 'var(--c-grp-ink)' : v === 'escuro' ? 'var(--c-grp2)' : v === 'tingido' ? 'var(--c-grp)' : 'color-mix(in srgb, var(--c-grp) 55%, var(--c-frame))'
    const q1 = [2, 10, 18, 26, 34, 42]
    const q2 = [6, 14, 22, 30, 38]
    return (
      <svg width={px} height={px} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <g style={{ fill: tinta }}>
          {q1.map((x) => (
            <rect key={`a${x}`} x={x} y="38" width="4" height="4" />
          ))}
          {q2.map((x) => (
            <rect key={`b${x}`} x={x} y="42" width="4" height="4" />
          ))}
        </g>
        <path d="M9 31C16 28.5 19 23 24 18.5S33 9.5 40 6" style={{ stroke: tinta }} strokeWidth="5" strokeLinecap="round" opacity="0.2" />
        <circle cx="11.5" cy="29.5" r="5" style={{ fill: tinta }} opacity="0.5" />
        <circle cx="24" cy="18.5" r="5" style={{ fill: tinta }} opacity="0.78" />
        <circle cx="36" cy="9" r="5.5" style={{ fill: tinta }} />
      </svg>
    )
  }
  const r = rastroDe(arte, v)
  return (
    <svg width={px} height={px} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" style={{ stroke: r.trilha.c }} strokeWidth="6" strokeLinecap="round" opacity={r.trilha.o ?? 1} />
      {r.contorno && v === 'claro' ? (
        <>
          <circle cx="12" cy="34" r="5.2" style={{ stroke: r.b1.c, fill: 'var(--c-bg)' }} strokeWidth="2.6" />
          <circle cx="24.5" cy="24" r="5.2" style={{ stroke: r.b2.c, fill: 'var(--c-bg)' }} strokeWidth="2.6" />
          <circle cx="37" cy="13.5" r="6.2" style={{ fill: r.b3.c }} />
        </>
      ) : (
        <>
          <circle cx="12" cy="34" r="6" style={{ fill: r.b1.c }} opacity={r.b1.o ?? 1} />
          <circle cx="24.5" cy="24" r="6" style={{ fill: r.b2.c }} opacity={r.b2.o ?? 1} />
          <circle cx="37" cy="13.5" r="6.5" style={{ fill: r.b3.c }} opacity={r.b3.o ?? 1} />
        </>
      )}
    </svg>
  )
}

export interface AppIconProps {
  id: string
  /** lado em px (padrão 60, o do .c-appic) */
  size?: number
  /** como o celular mostra (padrão: claro; os ícones do sistema já vêm com o jeito deles) */
  variante?: IconeVariante
  /** quase ganho: meio apagado com contorno tracejado */
  apagado?: boolean
  className?: string
  style?: CSSProperties
}

export function AppIcon({ id, size = 60, variante, apagado, className, style }: AppIconProps) {
  const sistema = SISTEMA[id]
  const arte = sistema ? 'petroleo' : ESCOPO[id] ? id : 'petroleo'
  const v: IconeVariante = sistema ?? variante ?? 'claro'
  const escopo = ESCOPO[id] ?? ESCOPO.petroleo
  const redondo = v === 'tematico'
  const raio = redondo ? '50%' : Math.round(size * 0.233)
  const borda = arte === 'dourado' && v === 'claro'
  return (
    <span
      className={['c-appic c-scope', escopo, redondo ? 'round' : '', className].filter(Boolean).join(' ')}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: raio,
        ...fundoDe(arte, v),
        ...(apagado ? { opacity: 0.6, outline: '2px dashed var(--c-line2)', outlineOffset: 3 } : null),
        ...style,
      }}
    >
      {borda && <i style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', border: '1.5px solid var(--c-grp3)' }} />}
      <Marca arte={arte} v={v} px={Math.round(size * (arte === 'chama' ? 0.77 : 0.77))} />
    </span>
  )
}

export default AppIcon
