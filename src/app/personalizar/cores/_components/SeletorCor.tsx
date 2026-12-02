'use client'
// "Sua cor": quadro de intensidade e claridade (arrasta ou setas), faixa de tom (input range de verdade),
// código hexadecimal e o "Da foto". Tudo em cima da cor da pessoa (--pick); nada de cor fixa.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { hexToHsv, hsvToHex, nomeDaCor, normHex } from '../../temas/_lib/cor'

export interface SeletorCorProps {
  cor: string
  /** chamado a cada mudança; `fim` = soltou o dedo / terminou de digitar */
  onCor: (hex: string, fim: boolean) => void
  /** antes de começar a arrastar ou digitar (pra guardar o desfazer) */
  onInicio: () => void
  onFoto: () => void
  fotoMiniatura: string
}

export function SeletorCor({ cor, onCor, onInicio, onFoto, fotoMiniatura }: SeletorCorProps) {
  const [hsv, setHsv] = useState(() => hexToHsv(cor))
  const [texto, setTexto] = useState(cor)
  const pad = useRef<HTMLDivElement>(null)
  const arrastando = useRef(false)
  const digitando = useRef(false)
  const ultimo = useRef(cor)

  // a cor mudou de fora (desfazer, da foto, voltar ao padrão): acompanha
  useEffect(() => {
    if (cor !== ultimo.current) {
      ultimo.current = cor
      setHsv(hexToHsv(cor))
      if (!digitando.current) setTexto(cor)
    }
  }, [cor])

  const emitir = (h: number, s: number, v: number, fim: boolean) => {
    const hex = hsvToHex(h, s, v)
    ultimo.current = hex
    setHsv({ h, s, v })
    setTexto(hex)
    onCor(hex, fim)
  }

  const doPonto = (e: PointerEvent<HTMLDivElement>, fim: boolean) => {
    const r = pad.current?.getBoundingClientRect()
    if (!r) return
    const s = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 100)
    const v = Math.round((1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))) * 100)
    emitir(hsv.h, s, v, fim)
  }

  const teclaPad = (e: KeyboardEvent<HTMLDivElement>) => {
    const passo = e.shiftKey ? 10 : 2
    let { s, v } = hsv
    if (e.key === 'ArrowRight') s += passo
    else if (e.key === 'ArrowLeft') s -= passo
    else if (e.key === 'ArrowUp') v += passo
    else if (e.key === 'ArrowDown') v -= passo
    else return
    e.preventDefault()
    onInicio()
    emitir(hsv.h, Math.max(0, Math.min(100, s)), Math.max(0, Math.min(100, v)), true)
  }

  const hueCor = `hsl(${hsv.h} 100% 50%)`

  return (
    <>
      <div
        ref={pad}
        role="slider"
        tabIndex={0}
        aria-label="Intensidade e claridade da cor. Use as setas: pros lados muda a intensidade, pra cima e pra baixo a claridade"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hsv.s}
        aria-valuetext={`${nomeDaCor(cor)}: ${hsv.s}% de intensidade, ${hsv.v}% de claridade`}
        onKeyDown={teclaPad}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          arrastando.current = true
          onInicio()
          doPonto(e, false)
        }}
        onPointerMove={(e) => {
          if (arrastando.current) doPonto(e, false)
        }}
        onPointerUp={(e) => {
          if (!arrastando.current) return
          arrastando.current = false
          doPonto(e, true)
        }}
        onPointerCancel={() => {
          arrastando.current = false
        }}
        style={{
          position: 'relative',
          height: 78,
          marginTop: -4,
          borderRadius: 'var(--c-r2)',
          cursor: 'crosshair',
          touchAction: 'none',
          background: `linear-gradient(to top, hsl(${hsv.h} 0% 0%), hsl(${hsv.h} 0% 0% / 0)), linear-gradient(to right, hsl(${hsv.h} 0% 100%), ${hueCor})`,
          boxShadow: 'inset 0 0 0 1px var(--c-line)',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            width: 28,
            height: 28,
            margin: '-14px 0 0 -14px',
            borderRadius: '50%',
            background: 'var(--pick)',
            border: '3px solid var(--c-on-photo)',
            boxShadow: '0 2px 8px color-mix(in srgb, var(--c-frame) 70%, transparent)',
            pointerEvents: 'none',
          }}
        />
      </div>
      <div style={{ position: 'relative', height: 44, margin: '-6px 0' }}>
        <span
          aria-hidden="true"
          style={{ position: 'absolute', left: 0, right: 0, top: 14, height: 16, borderRadius: 8, background: 'linear-gradient(to right in hsl longer hue, hsl(0 100% 50%), hsl(0 100% 50%))', boxShadow: 'inset 0 0 0 1px var(--c-line)' }}
        />
        <span
          aria-hidden="true"
          style={{ position: 'absolute', left: `${(hsv.h / 360) * 100}%`, top: 8, width: 28, height: 28, marginLeft: -14, borderRadius: '50%', background: hueCor, border: '3px solid var(--c-on-photo)', boxShadow: '0 2px 8px color-mix(in srgb, var(--c-frame) 70%, transparent)', pointerEvents: 'none' }}
        />
        <input
          type="range"
          min={0}
          max={359}
          value={hsv.h}
          aria-label="Tom da cor"
          aria-valuetext={nomeDaCor(hsvToHex(hsv.h, 100, 100))}
          onPointerDown={() => onInicio()}
          onKeyDown={() => onInicio()}
          onChange={(e) => emitir(Number(e.target.value), hsv.s || 80, hsv.v || 80, false)}
          onPointerUp={() => onCor(ultimo.current, true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: 44, margin: 0, opacity: 0, cursor: 'pointer' }}
        />
      </div>
      <div className="c-row" style={{ gap: 10 }}>
        <div className="c-f1" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <span aria-hidden="true" style={{ position: 'absolute', left: 12, width: 28, height: 28, borderRadius: 8, background: 'var(--pick)', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--c-text) 30%, transparent)' }} />
          <input
            className="c-in c-tn"
            type="text"
            inputMode="text"
            value={texto}
            aria-label="Código da cor (hexadecimal, ex.: #1E2A78)"
            autoComplete="off"
            spellCheck={false}
            maxLength={7}
            onFocus={() => {
              digitando.current = true
              onInicio()
            }}
            onBlur={() => {
              digitando.current = false
              const h = normHex(texto)
              if (h) onCor(h, true)
              setTexto(ultimo.current)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
            }}
            onChange={(e) => {
              const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`
              setTexto(v.toUpperCase())
              const h = normHex(v)
              if (h && v.replace('#', '').length === 6) {
                ultimo.current = h
                setHsv(hexToHsv(h))
                onCor(h, false)
              }
            }}
            style={{ paddingLeft: 50, fontWeight: 600, letterSpacing: '.04em' }}
          />
        </div>
        <button type="button" className="c-btn sec in" aria-label="Da foto: pegar a cor de uma foto" onClick={onFoto} style={{ height: 52, padding: '0 14px 0 6px', gap: 8, fontSize: 'calc(14px * var(--c-fs))' }}>
          <span aria-hidden="true" style={{ position: 'relative', width: 40, height: 40, flex: 'none', borderRadius: 10, overflow: 'hidden' }}>
            <img src={fotoMiniatura} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            <span style={{ position: 'absolute', right: 2, bottom: 2, width: 18, height: 18, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 4l5 5-2 2-5-5zM13 6l-8 8v5h5l8-8" />
              </svg>
            </span>
          </span>
          Da foto
        </button>
      </div>
    </>
  )
}
