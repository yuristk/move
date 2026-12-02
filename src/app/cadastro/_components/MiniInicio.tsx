'use client'
// Prévia do Início em miniatura (.c-mini.sm), igual à do CBoas e do CCadastro.
// `escopo` define o tema da prévia: "t-neon a-limao" mostra outro tema; vazio herda o tema do app
// (a prévia do cadastro muda junto com o que a pessoa escolhe). `modo` tira a camada de jogo no Leve e no Zen.
import type { CSSProperties } from 'react'
import type { ModoJogo } from '@/lib/types'

const dot = (extra: string, st?: CSSProperties) => <i className={`c-sk dot${extra ? ' ' + extra : ''}`} style={{ width: 7, height: 7, ...st }} />

export function MiniInicio({ escopo = '', altura = 180, label, tipo = 'boas', modo = 'completo', estilo }: { escopo?: string; altura?: number; label: string; tipo?: 'boas' | 'cadastro'; modo?: ModoJogo; estilo?: CSSProperties }) {
  const cad = tipo === 'cadastro'
  return (
    <div className="c-mini sm" role="img" aria-label={label}>
      <div className={`c-scope${escopo ? ' ' + escopo : ''}`} style={{ height: altura, ...estilo }}>
        <div className="c-row" style={{ gap: 4 }}>
          <i className="c-sk av" style={cad ? { borderStyle: 'dashed' } : { width: 13, height: 13 }} />
          <span className="c-col" style={{ gap: cad ? 3 : 2, flex: 1 }}>
            <i className="c-sk m" style={{ width: '50%', height: 3 }} />
            <i className="c-sk" style={{ width: cad ? '80%' : '78%', height: 5 }} />
          </span>
          {cad && <i className="c-sk dot" style={{ width: 10, height: 10, background: 'var(--c-sel)' }} />}
        </div>
        <div className="c-sk card hi" style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <div style={{ position: 'relative', height: cad ? 28 : 30 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/fotos/hero.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }} />
            {modo !== 'zen' && <i className="c-sk f" style={{ position: 'absolute', left: 5, bottom: 4, width: 7, height: 12, borderRadius: 2 }} />}
            <i className="c-sk" style={{ position: 'absolute', left: modo !== 'zen' ? 15 : 5, bottom: 6, width: cad ? 32 : 34, height: 4, background: '#FFFFFF' }} />
          </div>
          <div className="c-row" style={{ gap: 2, padding: '4px 5px 5px', justifyContent: 'space-between' }}>
            {dot('g')}
            {dot('', { background: 'var(--c-card2)' })}
            {dot('s')}
            {dot('g')}
            {dot('', { background: 'var(--c-card2)' })}
            {dot('', { background: 'transparent', border: '1px dashed var(--c-text)' })}
            {dot('', { background: 'var(--c-card2)' })}
          </div>
        </div>
        <i className="c-sk btn" style={{ height: 14 }} />
        {cad ? (
          <>
            {modo !== 'zen' && (
              <div className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: '5px 6px' }}>
                {modo === 'completo' ? <span className="c-lvl sm" style={{ ['--s' as string]: '16px' } as CSSProperties} /> : <i className="c-sk f" style={{ width: 12, height: 14, borderRadius: 3 }} />}
                <span className="c-col" style={{ gap: 3, flex: 1 }}>
                  <i className="c-sk" style={{ width: '70%', height: 4 }} />
                  <span style={{ display: 'block', height: 5, borderRadius: 3, background: 'var(--c-card2)', overflow: 'hidden' }}>
                    <i className="c-sk a" style={{ width: '22%', height: 5 }} />
                  </span>
                </span>
              </div>
            )}
            <div className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: '4px 6px', borderRadius: 'var(--c-r)' }}>
              <span className="c-d" style={{ fontSize: 'calc(17px * var(--c-dz))', lineHeight: 1 }}>
                Aa
              </span>
              <span className="c-col" style={{ gap: 3, flex: 1 }}>
                <i className="c-sk" style={{ width: '80%', height: 3 }} />
                <span className="c-row" style={{ gap: 2 }}>
                  <i className="c-sk g" style={{ flex: 1, height: 4 }} />
                  <i className="c-sk s" style={{ flex: 1, height: 4 }} />
                  <i className="c-sk m" style={{ flex: 1, height: 4, opacity: 0.35 }} />
                </span>
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 5, borderRadius: 'calc(var(--c-r) * .7)' }}>
              <span className="c-d" style={{ fontSize: 'calc(18px * var(--c-dz))', lineHeight: 1 }}>
                Aa
              </span>
              <span className="c-col" style={{ gap: 3, flex: 1 }}>
                <i className="c-sk" style={{ width: '80%', height: 3 }} />
                <i className="c-sk a" style={{ width: '60%', height: 4 }} />
              </span>
            </div>
            <div className="c-row" style={{ gap: 4 }}>
              <i className="c-sk card" style={{ flex: 1, height: 16 }} />
              <i className="c-sk card" style={{ flex: 1, height: 16 }} />
            </div>
          </>
        )}
        <div className="c-sk nav" style={{ margin: 'auto -7px 0', height: cad ? undefined : 24 }}>
          <i className="on" />
          <i />
          <i className="go" />
          <i />
          <i />
        </div>
      </div>
    </div>
  )
}
