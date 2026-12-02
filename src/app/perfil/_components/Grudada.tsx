'use client'
// "No app, a prévia gruda no topo enquanto rola" (CPersonalizar e CVitrine). A prévia grande fica no lugar
// do desenho; quando ela sai da tela, esta faixa compacta aparece presa no topo. Não ocupa espaço na
// coluna (altura 0 e margem que anula o gap), então a tela parada fica igual ao desenho.
import { useEffect, useState, type ReactNode, type RefObject } from 'react'

export function Grudada({ alvo, children, top = 8 }: { alvo: RefObject<HTMLElement | null>; children: ReactNode; top?: number }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = alvo.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setOn(e.intersectionRatio < 0.3 && e.boundingClientRect.top < 0), { threshold: [0, 0.3, 0.6] })
    io.observe(el)
    return () => io.disconnect()
  }, [alvo])
  return (
    <div style={{ position: 'sticky', top: 0, height: 0, zIndex: 20, marginTop: 'calc(var(--c-gap) * -1)' }}>
      <div
        inert={!on}
        aria-hidden={!on}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top,
          borderRadius: 'var(--c-r)',
          background: 'var(--c-bg)',
          opacity: on ? 1 : 0,
          visibility: on ? 'visible' : 'hidden',
          transform: on ? 'none' : 'translateY(-6px)',
          transition: 'opacity .18s ease-out, transform .18s ease-out, visibility .18s',
        }}
      >
        {children}
      </div>
    </div>
  )
}
