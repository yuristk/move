'use client'
// O Início em miniatura de cada modo de jogo (no tema que estiver em uso), como no desenho CJogo.
import type { CSSProperties } from 'react'
import type { ModoJogo } from '@/lib/types'

const navSk = (
  <span className="c-sk nav" style={{ margin: 'auto -5px 0', height: 16, padding: '0 7px' }}>
    <i className="on" style={{ width: 8, height: 8 }} />
    <i style={{ width: 8, height: 8 }} />
    <i className="go" style={{ width: 13, height: 13 }} />
    <i style={{ width: 8, height: 8 }} />
    <i style={{ width: 8, height: 8 }} />
  </span>
)

function Topo({ foto }: { foto: string }) {
  return (
    <span className="c-row" style={{ gap: 4 }}>
      <img src={foto} alt="" style={{ width: 10, height: 10, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--c-text)' }} />
      <span className="c-col" style={{ gap: 2, flex: 1 }}>
        <i className="c-sk m" style={{ width: '50%', height: 2 }} />
        <i className="c-sk" style={{ width: '70%', height: 3 }} />
      </span>
    </span>
  )
}

function Seq({ capa, dias }: { capa: string; dias: string[] }) {
  return (
    <span className="c-sk card hi" style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
      <span style={{ position: 'relative', display: 'block', height: 20 }}>
        <img src={capa} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }} />
        <i className="c-sk f" style={{ position: 'absolute', left: 5, bottom: 3, width: 6, height: 11, borderRadius: 2 }} />
        <i className="c-sk" style={{ position: 'absolute', left: 14, bottom: 5, width: 28, height: 4, background: 'var(--c-on-photo)' }} />
      </span>
      <span className="c-row" style={{ gap: 2, padding: '3px 4px', justifyContent: 'space-between' }}>
        {dias.map((t, i) => (
          <i key={i} className={`c-sk dot${t === 'g' ? ' g' : t === 's' ? ' s' : ''}`} style={{ width: 6, height: 6, ...(t === 'hj' ? { background: 'transparent', border: '1px dashed var(--c-text)' } : t === 'nada' ? { background: 'var(--c-card2)' } : null) }} />
        ))}
      </span>
    </span>
  )
}

export function MiniModo({ modo, foto, capa, dias, fotos }: { modo: ModoJogo; foto: string; capa: string; dias: string[]; fotos: string[] }) {
  return (
    <span className="c-mini sm" aria-hidden="true" style={{ display: 'block', width: 84, padding: 4, borderRadius: 18, boxShadow: '0 0 0 1px var(--c-line2)', flex: 'none' }}>
      <span className="c-scope" style={{ height: 138, borderRadius: 14, padding: '7px 5px 0', gap: modo === 'completo' ? 3 : 4 }}>
        <Topo foto={foto} />
        {modo === 'zen' && (
          <>
            <span className="c-sk card" style={{ gap: 4, padding: '4px 5px 5px' }}>
              <i className="c-sk" style={{ width: '62%', height: 4 }} />
              <i className="c-sk m" style={{ width: '44%', height: 3 }} />
              <i className="c-sk btn" style={{ height: 10 }} />
            </span>
            <span className="c-sk card" style={{ gap: 4, padding: '4px 5px 5px' }}>
              <i className="c-sk m" style={{ width: '40%', height: 3 }} />
              <i className="c-sk" style={{ width: '58%', height: 4 }} />
              <span className="c-row" style={{ gap: 3 }}>
                <i className="c-sk" style={{ flex: 1, height: 6, background: 'transparent', border: '1px solid var(--c-line2)', borderRadius: 4 }} />
                <i className="c-sk" style={{ flex: 1, height: 6, background: 'transparent', border: '1px solid var(--c-line2)', borderRadius: 4 }} />
              </span>
            </span>
            <span className="c-sk card inv" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: '4px 5px' }}>
              <img src={fotos[1] ?? foto} alt="" style={{ width: 10, height: 10, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />
              <span className="c-col" style={{ gap: 3, flex: 1 }}>
                <i className="c-sk" style={{ width: '80%', height: 3, background: 'var(--c-inv-text)' }} />
                <i className="c-sk" style={{ width: '55%', height: 3, background: 'var(--c-inv-mute)' }} />
              </span>
            </span>
          </>
        )}
        {modo === 'leve' && (
          <>
            <Seq capa={capa} dias={dias} />
            <i className="c-sk btn" style={{ height: 10 }} />
            <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: '3px 5px' }}>
              <span style={{ width: 13, height: 13, flex: 'none', borderRadius: 4, border: '1.5px dashed color-mix(in srgb, var(--c-text) 70%, transparent)', background: 'color-mix(in srgb, var(--c-fire) 45%, transparent)', transform: 'rotate(calc(-10deg * var(--c-tilt)))' }} />
              <span className="c-col" style={{ gap: 3, flex: 1 }}>
                <i className="c-sk" style={{ width: '78%', height: 3 }} />
                <i className="c-sk m" style={{ width: '52%', height: 3 }} />
              </span>
            </span>
            <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: '3px 5px' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ flex: 'none', stroke: 'var(--c-grp)' }} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12v8h16v-8M3 8h18v4H3zM12 8v12M12 8c-1.5-3.5-6-4-6-1.2C6 8 9 8 12 8zM12 8c1.5-3.5 6-4 6-1.2C18 8 15 8 12 8z" />
              </svg>
              <span className="c-row" style={{ gap: 2, flex: 1 }}>
                <i className="c-sk g" style={{ flex: 1, height: 4 }} />
                <i className="c-sk g" style={{ flex: 1, height: 4 }} />
                <i className="c-sk m" style={{ flex: 1, height: 4, opacity: 0.35 }} />
                <i className="c-sk m" style={{ flex: 1, height: 4, opacity: 0.35 }} />
              </span>
            </span>
          </>
        )}
        {modo === 'completo' && (
          <>
            <Seq capa={capa} dias={dias} />
            <i className="c-sk btn" style={{ height: 10 }} />
            <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: '2px 5px' }}>
              <span className="c-lvl" style={{ '--s': '12px' } as CSSProperties} />
              <span className="c-col" style={{ gap: 3, flex: 1 }}>
                <i className="c-sk" style={{ width: '55%', height: 3 }} />
                <span className="c-xp" style={{ height: 5, borderRadius: 3 }}>
                  <i style={{ width: '88%', minWidth: 0, borderRadius: 3 }} />
                </span>
              </span>
            </span>
            <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, padding: '3px 5px 0' }}>
              {[
                { f: fotos[1] ?? foto, h: 8 },
                { f: fotos[0] ?? foto, h: 10 },
                { f: foto, h: 5, eu: true },
              ].map((x, i) => (
                <span key={i} className="c-col c-ctr" style={{ gap: 2, flex: 1 }}>
                  <img src={x.f} alt="" style={{ width: 9, height: 9, borderRadius: '50%', objectFit: 'cover' }} />
                  <i style={{ display: 'block', width: '100%', height: x.h, borderRadius: '3px 3px 0 0', background: x.eu ? 'var(--c-acc)' : 'var(--c-card2)' }} />
                </span>
              ))}
            </span>
          </>
        )}
        {navSk}
      </span>
    </span>
  )
}
