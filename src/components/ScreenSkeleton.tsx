'use client'
// Esqueleto de carregamento: a mesma casca da tela (Screen) com blocos no lugar do conteúdo.
// Use enquanto `ready` do store for false, se a tela depender do estado salvo:
//   const { ready } = useDB(); if (!ready) return <ScreenSkeleton nav="inicio" />
import type { CSSProperties } from 'react'
import { Screen } from './Screen'
import type { NavKey } from './BottomNav'

export interface ScreenSkeletonProps {
  nav?: NavKey | false
  padTop?: number
  /** cabeçalho com avatar (aba principal) ou com voltar (tela interna). Padrão "aba" */
  header?: 'aba' | 'interna' | false
  /** alturas dos cartões em px (padrão [210, 170, 150, 120]) */
  cards?: number[]
}

const bar = (w: string | number, h = 10, extra?: CSSProperties): CSSProperties => ({ width: w, height: h, borderRadius: h / 2, ...extra })

export function ScreenSkeleton({ nav = false, padTop = 34, header = 'aba', cards = [210, 170, 150, 120] }: ScreenSkeletonProps) {
  return (
    <Screen nav={nav} padTop={padTop}>
      <div aria-busy="true" aria-live="polite" style={{ display: 'contents' }}>
        <span className="tb3-sr">Carregando…</span>
        {header === 'aba' && (
          <div className="c-row" style={{ gap: 12 }} aria-hidden="true">
            <i className="tb3-sk" style={{ width: 52, height: 52, borderRadius: '50%' }} />
            <div className="c-col c-f1" style={{ gap: 8 }}>
              <i className="tb3-sk" style={bar('46%', 10)} />
              <i className="tb3-sk" style={bar('68%', 22)} />
            </div>
            <i className="tb3-sk" style={{ width: 44, height: 44, borderRadius: '50%' }} />
          </div>
        )}
        {header === 'interna' && (
          <div className="c-row" style={{ gap: 12, minHeight: 44 }} aria-hidden="true">
            <i className="tb3-sk" style={{ width: 22, height: 22, borderRadius: 6 }} />
            <i className="tb3-sk" style={bar('58%', 24)} />
          </div>
        )}
        {cards.map((h, i) => (
          <div key={i} className="c-card" aria-hidden="true" style={{ height: h, justifyContent: 'flex-start' }}>
            <i className="tb3-sk" style={bar('34%', 10)} />
            <i className="tb3-sk" style={bar('72%', 20)} />
            <i className="tb3-sk" style={bar('100%', 10, { marginTop: 'auto' })} />
          </div>
        ))}
      </div>
    </Screen>
  )
}

export default ScreenSkeleton
