'use client'
// Prévia da tela inicial do celular (c-mini > c-wall) com o ícone do TB3 e o widget do passe.
// Os outros apps são ícones genéricos do sistema (cinza translúcido sobre a foto).
import type { CSSProperties, ReactNode } from 'react'
import { AppIcon, type IconeVariante } from '../../temas/_components/AppIcon'

const app: CSSProperties = { width: 28, height: 28, borderRadius: 7, background: 'rgba(255,255,255,.22)', boxShadow: 'none', color: 'var(--c-on-photo)' }
const traco = (w: number): CSSProperties => ({ width: w, height: 3, borderRadius: 2, background: 'rgba(255,255,255,.75)' })

const G = ({ children }: { children: ReactNode }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

const OUTROS: ReactNode[] = [
  <G key="cam">
    <rect x="4" y="7" width="16" height="12" rx="3" />
    <circle cx="12" cy="13" r="3.2" />
    <path d="M9 7l1.5-2h3L15 7" />
  </G>,
  <G key="rel">
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v4l3 2" />
  </G>,
  <G key="map">
    <path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z" />
    <circle cx="12" cy="11" r="2.2" />
  </G>,
  <G key="aj">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
  </G>,
]
const OUTROS2: ReactNode[] = [
  <G key="mus">
    <path d="M9 18V6l10-2v12" />
    <circle cx="7" cy="18" r="2.2" />
    <circle cx="17" cy="16" r="2.2" />
  </G>,
  <G key="cal">
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </G>,
  <G key="nota">
    <path d="M6 4h9l3 3v13H6z" />
    <path d="M9 11h6M9 15h4" />
  </G>,
]
const DOCK: ReactNode[] = [
  <G key="tel">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </G>,
  <G key="msg">
    <path d="M4 5h16v11H9l-5 4z" />
  </G>,
  <G key="nav">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M15.5 8.5l-2 5-5 2 2-5z" />
  </G>,
  <G key="mail">
    <rect x="3.5" y="6" width="17" height="12" rx="2" />
    <path d="M4 7l8 6 8-6" />
  </G>,
]

export function TelaInicial({ icone, variante, avisos, widget, label }: { icone: string; variante: IconeVariante; avisos: number; widget: ReactNode; label: string }) {
  const escuro = variante === 'escuro' || variante === 'tingido'
  return (
    <div className="c-mini" role="img" aria-label={label} style={{ width: 168, borderRadius: 30 }}>
      <div className="c-wall" style={{ height: 330, borderRadius: 24, padding: '22px 10px 10px', gap: 10 }}>
        <img src="/fotos/hero.jpg" alt="" style={{ opacity: escuro ? 0.55 : 1, objectPosition: '42% 50%' }} />
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.42) 0%, rgba(0,0,0,.12) 45%, rgba(0,0,0,.55) 100%)' }} />
        <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 28px)', justifyContent: 'space-between', rowGap: 9 }}>
          {widget}
          {OUTROS.map((g, i) => (
            <span key={i} className="c-col c-ctr" style={{ gap: 4 }}>
              <span className="c-appic" style={app}>
                {g}
              </span>
              <i style={traco(i % 2 ? 16 : 18)} />
            </span>
          ))}
          <span className="c-col c-ctr" style={{ gap: 4 }}>
            <span style={{ position: 'relative', display: 'flex', borderRadius: 9, boxShadow: '0 0 0 2px var(--c-sel)' }}>
              <AppIcon id={icone} variante={variante} size={28} style={{ borderRadius: variante === 'tematico' ? '50%' : 7 }} />
              {avisos > 0 && (
                <span className="c-ping" style={{ top: -6, right: -7, minWidth: 16, height: 16, padding: '0 4px', borderWidth: 0, fontSize: 11 }}>
                  {avisos}
                </span>
              )}
            </span>
            <span className="c-onph" style={{ font: '700 11px/1 var(--c-font)', letterSpacing: '.3px', color: 'var(--c-on-photo)' }}>
              TB3
            </span>
          </span>
          {OUTROS2.map((g, i) => (
            <span key={i} className="c-col c-ctr" style={{ gap: 4 }}>
              <span className="c-appic" style={app}>
                {g}
              </span>
              <i style={traco(i % 2 ? 16 : 18)} />
            </span>
          ))}
        </div>
        <span aria-hidden="true" className="c-row" style={{ justifyContent: 'center', gap: 5, marginTop: 'auto' }}>
          <i style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--c-on-photo)' }} />
          <i style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(255,255,255,.45)' }} />
        </span>
        <span aria-hidden="true" style={{ display: 'flex', justifyContent: 'space-between', padding: 7, borderRadius: 17, background: 'rgba(255,255,255,.18)' }}>
          {DOCK.map((g, i) => (
            <span key={i} className="c-appic" style={{ ...app, background: 'rgba(255,255,255,.24)' }}>
              {g}
            </span>
          ))}
        </span>
      </div>
    </div>
  )
}
