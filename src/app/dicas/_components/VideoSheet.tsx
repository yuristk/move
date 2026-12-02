'use client'
// Player simulado do vídeo da dica (não há arquivo de vídeo na demonstração): a capa, play/pausa,
// voltar 10 s, a barra de tempo que anda de verdade, a legenda do que a Ana ou o Roger falam e a
// velocidade. Ao chegar no fim conta como "viu" (a pessoa entra em "quem viu"; 0 XP).
import { useEffect, useRef, useState } from 'react'
import { Sheet } from '@/components'
import type { Tip } from '@/lib/types'
import { duracaoSeg } from '../_lib/dicas'

function mmss(s: number) {
  const v = Math.max(0, Math.floor(s))
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`
}

/** As falas do vídeo: o texto da dica quebrado em frases, os itens e o extra. */
function falas(t: Tip, autor: string): string[] {
  const frases = t.texto.split(/(?<=[.!?])\s+/).filter(Boolean)
  const lista = [...frases]
  if (t.itens.length) lista.push(`${t.itens.slice(0, -1).join(', ')}${t.itens.length > 1 ? ' ou ' : ''}${t.itens[t.itens.length - 1]}.`)
  if (t.extra) lista.push(t.extra)
  lista.push(`${t.aviso} Beijo, ${autor}.`)
  return lista
}

export function VideoSheet({ open, onClose, tip, autor, onFim }: { open: boolean; onClose: () => void; tip: Tip; autor: string; onFim: () => void }) {
  const total = tip.video ? duracaoSeg(tip.video.duracao) : 30
  const [pos, setPos] = useState(0)
  const [tocando, setTocando] = useState(false)
  const [vel, setVel] = useState(1)
  const [legenda, setLegenda] = useState(true)
  const fimRef = useRef(false)
  const onFimRef = useRef(onFim)
  onFimRef.current = onFim

  useEffect(() => {
    if (!open) {
      setTocando(false)
      return
    }
    setPos(0)
    fimRef.current = false
    setTocando(true)
  }, [open])

  useEffect(() => {
    if (!tocando) return
    const id = setInterval(() => {
      setPos((p) => Math.min(total, p + 0.25 * vel))
    }, 250)
    return () => clearInterval(id)
  }, [tocando, vel, total])

  useEffect(() => {
    if (pos >= total) setTocando(false)
    if (pos >= total && !fimRef.current) {
      fimRef.current = true
      onFimRef.current()
    }
  }, [pos, total])

  const linhas = falas(tip, autor)
  const fala = linhas[Math.min(linhas.length - 1, Math.floor((pos / Math.max(1, total)) * linhas.length))]
  const pct = (pos / Math.max(1, total)) * 100
  const acabou = pos >= total

  return (
    <Sheet open={open} onClose={onClose} eyebrow={`Vídeo · ${tip.video?.duracao ?? mmss(total)}`} title={tip.video?.titulo ?? tip.titulo}>
      <div className="c-photo" style={{ height: 210, color: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={tip.video?.foto ?? tip.foto ?? '/fotos/prato4.jpg'} alt="" style={{ objectPosition: '50% 45%', transform: `scale(${1 + (pct / 100) * 0.08})`, transition: 'transform .25s linear' }} />
        <button
          type="button"
          onClick={() => {
            if (acabou) setPos(0)
            setTocando((x) => !x || acabou)
          }}
          aria-label={tocando ? 'Pausar o vídeo' : acabou ? 'Ver de novo' : 'Tocar o vídeo'}
          style={{ position: 'absolute', left: '50%', top: '42%', transform: 'translate(-50%, -50%)', width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(180deg, var(--c-acc2), var(--c-acc3))', color: 'var(--c-acc-ink)', border: '3px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px rgba(0,0,0,.4)', cursor: 'pointer', opacity: tocando ? 0.0001 : 1, transition: 'opacity .2s' }}
        >
          {tocando ? (
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5h3v14H8zM13 5h3v14h-3z" />
            </svg>
          ) : acabou ? (
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          ) : (
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 3 }}>
              <path d="M7 4.5v15l12.5-7.5z" />
            </svg>
          )}
        </button>
        {legenda && (
          <p aria-live="polite" className="c-sm c-b" style={{ position: 'absolute', left: 12, right: 12, bottom: 12, padding: '6px 10px', borderRadius: 10, background: 'rgba(0,0,0,.62)', lineHeight: 1.35, textAlign: 'center' }}>
            {fala}
          </p>
        )}
      </div>
      <div className="c-col" style={{ gap: 6 }}>
        <div role="progressbar" aria-label="Tempo do vídeo" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.floor(pos)} aria-valuetext={`${mmss(pos)} de ${mmss(total)}`} style={{ height: 6, borderRadius: 3, background: 'var(--c-card2)', overflow: 'hidden' }}>
          <i style={{ display: 'block', height: '100%', width: `${pct}%`, background: 'var(--c-acc)', borderRadius: 3 }} />
        </div>
        <div className="c-row c-sb c-xs c-mute c-tn">
          <span>{mmss(pos)}</span>
          <span>{mmss(total)}</span>
        </div>
      </div>
      <div className="c-row" style={{ gap: 8 }}>
        <button type="button" className="c-icobtn sm" aria-label="Voltar 10 segundos" onClick={() => setPos((p) => Math.max(0, p - 10))}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
        <button
          type="button"
          className="c-btn sm c-f1"
          onClick={() => {
            if (acabou) setPos(0)
            setTocando((x) => !x || acabou)
          }}
        >
          {tocando ? 'Pausar' : acabou ? 'Ver de novo' : pos > 0 ? 'Continuar' : 'Tocar'}
        </button>
        <button type="button" className={`c-chip${vel > 1 ? ' on' : ''}`} aria-pressed={vel > 1} aria-label={`Velocidade ${vel}x`} onClick={() => setVel((v) => (v > 1 ? 1 : 2))} style={{ padding: '0 12px' }}>
          {vel}x
        </button>
        <button type="button" className={`c-chip${legenda ? ' on' : ''}`} aria-pressed={legenda} onClick={() => setLegenda((x) => !x)} style={{ padding: '0 12px' }}>
          CC
        </button>
      </div>
      <p className="c-xs c-mute">{tip.aviso}</p>
    </Sheet>
  )
}
