'use client'
// Os botões do fim da tela ficam presos embaixo enquanto a tela rola (nota do desenho do CBoas).
// Quando chegam no lugar deles (fim da tela), o fundo some e tudo fica igual ao desenho.
// Só o fundo muda (numa camada por trás): o tamanho do bloco não muda, então nada pula.
import { useEffect, useRef, useState, type ReactNode } from 'react'

export function AcoesPresas({ children, depois }: { children: ReactNode; depois?: ReactNode }) {
  const fim = useRef<HTMLDivElement>(null)
  const [preso, setPreso] = useState(false)
  useEffect(() => {
    const el = fim.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    // o texto logo depois dos botões: enquanto não aparece inteiro embaixo, os botões estão presos
    const io = new IntersectionObserver(([e]) => setPreso(e.intersectionRatio < 0.98 && e.boundingClientRect.top > 0), { threshold: [0, 0.5, 0.98, 1] })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <>
      <div className="c-col c-mta" style={{ gap: 10, position: 'sticky', bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))', zIndex: 5 }}>
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            zIndex: -1,
            left: -18,
            right: -18,
            top: -24,
            bottom: 'calc(-10px - env(safe-area-inset-bottom, 0px))',
            background: 'linear-gradient(180deg, color-mix(in srgb, var(--c-bg) 0%, transparent), color-mix(in srgb, var(--c-bg) 94%, transparent) 24px)',
            opacity: preso ? 1 : 0,
            transition: 'opacity .15s',
            pointerEvents: 'none',
          }}
        />
        {children}
      </div>
      <div ref={fim} className="c-col" style={{ gap: 2, marginTop: -2 }}>
        {depois}
      </div>
    </>
  )
}
