'use client'
// Cartão de story do fim da temporada (foto do Trio + figurinha 16/16 + presença), gerado como imagem pra compartilhar.
import { forwardRef } from 'react'
import { SvgBandeira } from '@/app/premium/_components/arte'

export interface CartaoFimProps {
  fechou: boolean
  titulo: string
  linha: string
  numeros: { n: number | string; t: string }[]
  album: string
  foto: string
}

/** Desenhado fora da tela (360×640) e transformado em PNG pelo html-to-image. */
export const CartaoFim = forwardRef<HTMLDivElement, CartaoFimProps>(function CartaoFim({ fechou, titulo, linha, numeros, album, foto }, ref) {
  return (
    <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
      <div ref={ref} className="c-scope" style={{ width: 360, height: 640, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 24, gap: 14, borderRadius: 0 }}>
        <img src={foto} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '62%', objectFit: 'cover', objectPosition: '50% 36%' }} />
        <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 30%, var(--c-bg) 62%)' }} />
        <div className="c-fig g" style={{ position: 'relative', width: 96, height: 96, borderRadius: 24, gap: 4, alignSelf: 'center' }}>
          <SvgBandeira size={34} sw={2.2} />
          <span className="c-ft">{album}</span>
        </div>
        <h2 className="c-d c-xx" style={{ position: 'relative', textAlign: 'center' }}>
          {fechou ? (
            <>
              Fechei a <span className="c-ta">T1</span>
            </>
          ) : (
            titulo
          )}
        </h2>
        <p className="c-sm c-mute" style={{ position: 'relative', textAlign: 'center' }}>
          {linha}
        </p>
        <div className="c-g4" style={{ position: 'relative', gap: 0 }}>
          {numeros.map((x, i) => (
            <div key={x.t} className="c-col c-ctr" style={{ gap: 3, borderLeft: i ? 'var(--c-bw) solid var(--c-div)' : undefined }}>
              <span className="c-num" style={{ fontSize: 28 }}>{x.n}</span>
              <span className="c-xs c-mute">{x.t}</span>
            </div>
          ))}
        </div>
        <p className="c-xs c-b" style={{ position: 'relative', textAlign: 'center', letterSpacing: 1, textTransform: 'uppercase' }}>
          TB3 Move Junto · Temporada 1 · Largada
        </p>
      </div>
    </div>
  )
})
