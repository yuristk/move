'use client'
// A prévia ao vivo da tela do treino, em miniatura (mesmo .c-mini do desenho). Muda junto com cada
// escolha do rascunho: dados e ordem, layout, mapa, XP (só no Completo) e a bolinha do que mudou.
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { Campo, ModTela, Rascunho } from '../_lib/campos'
import { numeroCurto, type Amostra } from '../_lib/previa'
import css from '../tela.module.css'

const NUMERICOS: Campo[] = ['distancia', 'tempo', 'ritmoAgora', 'ritmoMedio', 'horario', 'passos', 'calorias', 'batimentos', 'metros', 'voltas', 'ritmo100', 'serie', 'comecou', 'faltam', 'juntos']

export interface MiniProps {
  mod: ModTela
  r: Rascunho
  a: Amostra
  mudou: Campo | null
  completo: boolean
  saude: boolean
  meFoto: string
}

export function Mini(p: MiniProps) {
  return (
    <div className={`c-scope ${css.mini}`} style={{ height: 288, gap: 6 }}>
      {p.mod === 'corrida' ? <MiniCorrida {...p} /> : p.mod === 'natacao' ? <MiniNatacao {...p} /> : <MiniAcademia {...p} />}
    </div>
  )
}

function Mapa({ altura, quem, meFoto }: { altura: number; quem: Amostra['quem']; meFoto: string }) {
  return (
    <div style={{ position: 'relative', margin: '-18px -9px 0', height: altura, flex: 'none', overflow: 'hidden' }}>
      <svg aria-hidden="true" width="138" height={altura} viewBox="0 0 138 106" preserveAspectRatio="xMidYMin slice" style={{ display: 'block', WebkitMaskImage: 'linear-gradient(180deg, black 0%, black 60%, transparent 100%)', maskImage: 'linear-gradient(180deg, black 0%, black 60%, transparent 100%)' }}>
        <rect x="0" y="0" width="138" height="106" style={{ fill: 'color-mix(in srgb, var(--c-text) 4%, var(--c-bg))' }} />
        <path d="M96 66 L132 62 L136 94 L100 98 Z" style={{ fill: 'color-mix(in srgb, var(--c-text) 7%, var(--c-bg))' }} />
        <path d="M-6 32 L144 22 M-6 72 L144 62 M28 -6 L36 112 M92 -6 L99 112" fill="none" style={{ stroke: 'color-mix(in srgb, var(--c-text) 10%, var(--c-bg))' }} strokeWidth="5" />
        <path d="M-6 52 L144 43 M60 -6 L66 112" fill="none" style={{ stroke: 'color-mix(in srgb, var(--c-text) 7%, var(--c-bg))' }} strokeWidth="2.5" />
        <path d="M-4 96 C 12 90, 24 80, 38 74 C 54 67, 66 60, 80 52 C 92 45, 104 42, 116 42" fill="none" style={{ stroke: 'var(--c-grp)' }} strokeWidth="7" strokeLinecap="round" opacity="0.2" />
        <path d="M-4 96 C 12 90, 24 80, 38 74 C 54 67, 66 60, 80 52 C 92 45, 104 42, 116 42" fill="none" style={{ stroke: 'var(--c-grp)' }} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M116 42 C 124 42, 132 46, 142 54" fill="none" style={{ stroke: 'var(--c-mute)' }} strokeWidth="2" strokeLinecap="round" strokeDasharray="1 4" />
      </svg>
      {quem[1] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="c-av g" src={quem[1].foto} alt="" style={{ position: 'absolute', left: 104, top: 30, width: 20, height: 20, borderWidth: 1.5 }} />
      )}
      {quem[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="c-av g" src={quem[0].foto} alt="" style={{ position: 'absolute', left: 72, top: 34, width: 20, height: 20, borderWidth: 1.5 }} />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="c-av me" src={meFoto} alt="" style={{ position: 'absolute', left: 36, top: 58, width: 26, height: 26, borderWidth: 2, boxShadow: '0 0 0 4px color-mix(in srgb, var(--c-grp) 18%, transparent)' }} />
      <Topo />
    </div>
  )
}

function Topo() {
  return (
    <>
      <span aria-hidden="true" style={{ position: 'absolute', left: 9, top: 19, height: 12, padding: '0 5px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 3, border: '1px solid var(--c-live)', background: 'color-mix(in srgb, var(--c-live) 14%, var(--c-bg))' }}>
        <i className="c-sk dot" style={{ width: 5, height: 5, background: 'var(--c-live)' }} />
        <i className="c-sk" style={{ width: 18, height: 3, background: 'var(--c-live)' }} />
      </span>
      <span aria-hidden="true" style={{ position: 'absolute', right: 9, top: 19, height: 12, width: 30, borderRadius: 6, background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }} />
    </>
  )
}

/** Um número da miniatura (o que mudou fica na cor da escolha, com a bolinha). */
function Num({ c, a, saude, mudou, tam, borda }: { c: Campo; a: Amostra; saude: boolean; mudou: boolean; tam: number; borda: boolean }) {
  const st: CSSProperties = { gap: 3, minWidth: 0, ...(borda ? { paddingLeft: 6, borderLeft: '1px solid var(--c-div)' } : {}), ...(mudou ? { position: 'relative' } : {}) }
  const texto = numeroCurto(c, a, saude)
  const base = `calc(${tam}px * var(--c-dz) * var(--tt-k, 1))`
  const ref = useRef<HTMLSpanElement>(null)
  // o número fica no tamanho do desenho; só encolhe se não couber na coluna (fontes largas, como a do Neon)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.fontSize = base
    const sobra = el.scrollWidth - el.clientWidth
    if (sobra > 0) el.style.fontSize = `calc(${base} * ${(el.clientWidth / el.scrollWidth).toFixed(3)})`
  })
  return (
    <span className="c-col" style={st}>
      <span ref={ref} className="c-num" style={{ fontSize: base, whiteSpace: 'nowrap', overflow: 'hidden', ...(mudou ? { color: 'var(--c-sel-t)' } : {}) }}>{texto}</span>
      <i className={mudou ? 'c-sk' : 'c-sk m'} style={{ width: `${50 + ((c.length * 7) % 25)}%`, height: 3, ...(mudou ? { background: 'var(--c-sel)' } : {}) }} />
      {mudou && <i className="c-custom dot" style={{ position: 'absolute', right: 0, top: -2 }} />}
    </span>
  )
}

function MiniCorrida({ r, a, mudou, completo, saude, meFoto }: MiniProps) {
  const t = r.corrida
  const nums = t.dados.filter((d) => NUMERICOS.includes(d))
  const compacto = t.layout === 'compacto'
  const temQuem = t.dados.includes('quem')
  const temXP = t.dados.includes('xp') && completo
  const mapaAlt = compacto ? 132 : 96
  return (
    <>
      {t.mapa ? (
        <Mapa altura={mapaAlt} quem={a.quem} meFoto={meFoto} />
      ) : (
        <div style={{ position: 'relative', margin: '-18px -9px 0', height: 40, flex: 'none' }}>
          <Topo />
        </div>
      )}
      {compacto ? (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, Math.min(4, nums.length))}, minmax(0, 1fr))`, gap: '5px 4px', marginTop: t.mapa ? -16 : 0, position: 'relative', padding: '5px 6px', borderRadius: 6, background: 'var(--c-card2)' }}>
          {nums.map((c, i) => (
            <Num key={c} c={c} a={a} saude={saude} mudou={mudou === c} tam={nums.length >= 4 ? 10.5 : 13} borda={i % 4 !== 0} />
          ))}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '7px 6px', marginTop: t.mapa ? -16 : 0, position: 'relative' }}>
          {nums.map((c, i) => (
            <Num key={c} c={c} a={a} saude={saude} mudou={mudou === c} tam={nums.length > 4 ? 18 : 23} borda={i % 2 === 1} />
          ))}
        </div>
      )}
      {/* meta do treino (aparece pra todos) */}
      <span className="c-col" style={{ gap: 3, marginTop: 1 }}>
        <span className="c-row c-sb" style={{ gap: 4 }}>
          <i className="c-sk m" style={{ width: '48%', height: 3 }} />
          <i className="c-sk g" style={{ width: '24%', height: 3 }} />
        </span>
        <span className="c-bar" style={{ height: 4 }}>
          <i style={{ width: `${a.pct}%` }} />
        </span>
      </span>
      {temQuem && (
        <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 0, padding: '5px 6px', position: 'relative', ...(mudou === 'quem' ? { borderColor: 'var(--c-sel)' } : {}) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av me" src={meFoto} alt="" style={{ width: 18, height: 18, borderWidth: 1.5 }} />
          {a.quem.slice(0, 2).map((p, i) => (
            <span key={p.id} style={{ display: 'contents' }}>
              <i style={{ flex: i ? 1.6 : 1, height: 2, background: i ? 'var(--c-grp)' : 'linear-gradient(90deg, var(--c-text), var(--c-grp))' }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="c-av g" src={p.foto} alt="" style={{ width: 16, height: 16, borderWidth: 1.5 }} />
            </span>
          ))}
          {mudou === 'quem' && <i className="c-custom dot" style={{ position: 'absolute', right: -3, top: -3 }} />}
        </span>
      )}
      {temXP && (
        <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: '4px 6px', position: 'relative', ...(mudou === 'xp' ? { borderColor: 'var(--c-sel)' } : {}) }}>
          <span className="c-lvl" style={{ '--s': '13px' } as CSSProperties} />
          <span className="c-xp c-f1" style={{ height: 5 }}>
            <i style={{ width: '92%', minWidth: 0 }} />
            <u style={{ marginLeft: -3 }} />
          </span>
          <i className="c-sk a" style={{ width: 14, height: 4 }} />
          {mudou === 'xp' && <i className="c-custom dot" style={{ position: 'absolute', right: -3, top: -3 }} />}
        </span>
      )}
      {/* mandar pro grupo + pausar e finalizar */}
      <span className="c-g4" style={{ gap: 3 }}>
        {[0, 1, 2, 3].map((k) => (
          <i key={k} className="c-sk card" style={{ height: 13, padding: 0, borderRadius: 4 }} />
        ))}
      </span>
      <span className="c-row" style={{ gap: 4 }}>
        <i className="c-sk btn" style={{ flex: 1, height: 17, background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }} />
        <i className="c-sk btn" style={{ flex: 1.3, height: 17 }} />
      </span>
    </>
  )
}

function MiniNatacao({ r, a, mudou, saude, meFoto }: MiniProps) {
  return (
    <>
      <div style={{ position: 'relative', margin: '-18px -9px 0', height: 108, flex: 'none', overflow: 'hidden', background: 'linear-gradient(180deg, color-mix(in srgb, var(--c-grp) 22%, var(--c-bg)) 0%, color-mix(in srgb, var(--c-grp) 11%, var(--c-bg)) 100%)' }}>
        <svg aria-hidden="true" width="138" height="108" viewBox="0 0 138 108" fill="none" style={{ position: 'absolute', inset: 0 }}>
          <path d="M0 40H138M0 66H138M0 92H138" style={{ stroke: 'var(--c-grp)', opacity: 0.6 }} strokeWidth="2" strokeDasharray="3 4" />
        </svg>
        <Topo />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="c-av me" src={meFoto} alt="" style={{ position: 'absolute', right: 8, top: 46, width: 16, height: 16, borderWidth: 1.5 }} />
        <span className="c-num" style={{ position: 'absolute', left: 0, right: 0, top: 42, textAlign: 'center', fontSize: 'calc(30px * var(--c-dz))' }}>
          16<span className="c-tg">:</span>36
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${r.natacao.length}, minmax(0, 1fr))`, gap: 4 }}>
        {r.natacao.map((c, i) => (
          <Num key={c} c={c} a={a} saude={saude} mudou={mudou === c} tam={r.natacao.length > 2 ? 15 : 19} borda={i > 0} />
        ))}
      </div>
      <span className="c-sk card hi" style={{ gap: 5 }}>
        <i className="c-sk m" style={{ width: '40%', height: 3 }} />
        <span className="c-steps" style={{ gap: 2 }}>
          {Array.from({ length: 16 }, (_, k) => (
            <i key={k} className={k < a.voltas ? undefined : 'nx'} style={{ height: 4, borderWidth: k < a.voltas ? undefined : 1 }} />
          ))}
        </span>
        <span className="c-row" style={{ gap: 4 }}>
          <i className="c-sk btn" style={{ width: 17, height: 17, borderRadius: '50%', background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }} />
          <i className="c-sk btn" style={{ flex: 1, height: 17 }} />
        </span>
      </span>
      <span className="c-sk card" style={{ height: 34 }} />
      <span className="c-row c-mta" style={{ gap: 4, marginBottom: 9 }}>
        <i className="c-sk btn" style={{ width: 17, height: 17, borderRadius: '50%', background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }} />
        <i className="c-sk btn" style={{ flex: 1, height: 17, background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }} />
      </span>
    </>
  )
}

function MiniAcademia({ r, a, mudou, saude, completo }: MiniProps) {
  const lado = (c: Campo | undefined, alinhar: 'flex-start' | 'flex-end') =>
    c ? (
      <span className="c-col" style={{ gap: 2, alignItems: alinhar, position: 'relative' }}>
        <i className="c-sk" style={{ width: 18, height: 3, background: '#FFFFFF', opacity: 0.8 }} />
        <span className="c-num" style={{ fontSize: 'calc(12px * var(--c-dz))', color: mudou === c ? 'var(--c-sel-t)' : '#FFFFFF' }}>
          {numeroCurto(c, a, saude)}
        </span>
        {mudou === c && <i className="c-custom dot" style={{ position: 'absolute', right: -6, top: -4 }} />}
      </span>
    ) : (
      <span />
    )
  const pct = a.acadSeg / (a.durAcad * 60)
  return (
    <>
      <div style={{ position: 'relative', margin: '-18px -9px 0', height: 132, flex: 'none', overflow: 'hidden', background: 'linear-gradient(180deg, rgba(0,0,0,.6), rgba(0,0,0,.45)), url(/fotos/academia.jpg) center / cover', color: '#FFFFFF' }}>
        <Topo />
        {r.cronometro === 'circular' ? (
          <div style={{ position: 'absolute', left: 8, right: 8, top: 36, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)', alignItems: 'center', gap: 2 }}>
            {lado(r.academia[0], 'flex-start')}
            <span style={{ position: 'relative', width: 64, height: 64 }}>
              <svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64" style={{ position: 'absolute', inset: 0 }}>
                <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="4" />
                <circle cx="32" cy="32" r="28" fill="none" stroke="var(--c-grp)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(pct * 176).toFixed(1)} 176`} transform="rotate(-90 32 32)" />
              </svg>
              <span className="c-num" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'calc(15px * var(--c-dz))' }}>
                42<span style={{ color: 'var(--c-grp)' }}>:</span>18
              </span>
            </span>
            {lado(r.academia[1], 'flex-end')}
          </div>
        ) : (
          <div className="c-col" style={{ position: 'absolute', left: 8, right: 8, top: 38, gap: 4 }}>
            <span className="c-num" style={{ textAlign: 'center', fontSize: 'calc(30px * var(--c-dz))' }}>
              42<span style={{ color: 'var(--c-grp)' }}>:</span>18
            </span>
            <span className="c-bar" style={{ height: 3, background: 'rgba(255,255,255,.2)' }}>
              <i style={{ width: `${Math.round(pct * 100)}%`, background: 'var(--c-grp)' }} />
            </span>
            <span className="c-row c-sb">
              {lado(r.academia[0], 'flex-start')}
              {lado(r.academia[1], 'flex-end')}
            </span>
          </div>
        )}
      </div>
      <span className="c-sk card" style={{ gap: 5 }}>
        <span className="c-row c-sb">
          <i className="c-sk m" style={{ width: '45%', height: 3 }} />
          {completo && <i className="c-sk a" style={{ width: 18, height: 6 }} />}
        </span>
        <span className="c-row" style={{ gap: 0, padding: '4px 4px 0' }}>
          {[0, 1, 2].map((k) => (
            <span key={k} style={{ display: 'contents' }}>
              {k > 0 && <i style={{ flex: 1, height: 2, background: k === 1 ? 'var(--c-grp)' : 'var(--c-line2)' }} />}
              <i className="c-sk av" style={{ width: 14, height: 14 }} />
            </span>
          ))}
        </span>
      </span>
      <span className="c-g3" style={{ gap: 3 }}>
        {[0, 1, 2].map((k) => (
          <i key={k} className="c-sk card" style={{ height: 18, padding: 0, borderRadius: 4 }} />
        ))}
      </span>
      <span className="c-row c-mta" style={{ gap: 4, marginBottom: 9 }}>
        <i className="c-sk btn" style={{ width: 17, height: 17, borderRadius: '50%', background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }} />
        <i className="c-sk btn" style={{ flex: 1, height: 17 }} />
      </span>
    </>
  )
}
