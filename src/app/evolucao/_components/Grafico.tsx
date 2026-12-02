'use client'
// Gráfico dos treinos do período (CEvolucao): barras (um bloco por treino, grupo embaixo, sozinho em cima,
// o treino de hoje tracejado) ou linha (total por coluna, com a meta tracejada). Só cores do tema.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Coluna, Grafico as TipoGrafico, Periodo } from '../_lib/evolucao'

const BLOCO = 18
const GAP_BLOCO = 3
const GAP_COL = 10

const blocoBase: CSSProperties = { display: 'block', width: '100%', maxWidth: 46, height: BLOCO, borderRadius: 6, flex: 'none' }
const GRP: CSSProperties = { ...blocoBase, background: 'var(--c-grp)' }
const SOLO: CSSProperties = { ...blocoBase, background: 'var(--c-solo-pat), var(--c-solo)' }
const HOJE: CSSProperties = { ...blocoBase, border: '1.5px dashed var(--c-text)', background: 'color-mix(in srgb, var(--c-text) 8%, transparent)' }

function Check() {
  return (
    <i style={{ width: 15, height: 15, borderRadius: '50%', background: 'var(--c-text)', color: 'var(--c-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5 9-10" />
      </svg>
    </i>
  )
}

/** largura e posição de uma coluna num grid de N colunas com gap de 10px */
const colLargura = (n: number) => `((100% - ${(n - 1) * GAP_COL}px) / ${n})`
const colLeft = (i: number, n: number) => `calc(${i} * (${colLargura(n)} + ${GAP_COL}px))`

export function GraficoTreinos({ cols, tipo, periodo, meta, aria }: { cols: Coluna[]; tipo: TipoGrafico; periodo: Periodo; meta: number; aria: string }) {
  const n = Math.max(1, cols.length)
  const proporcional = periodo === 'ano'
  const maxTotal = Math.max(...cols.map((c) => c.grupo + c.sozinho + (c.hoje ? 1 : 0)), 0)
  const mostraMeta = periodo === 'mes'
  const blocos = Math.max(4, maxTotal, mostraMeta ? meta + 1 : 0)
  const altura = proporcional ? 81 : blocos * (BLOCO + GAP_BLOCO) - GAP_BLOCO
  const escalaAno = Math.max(1, maxTotal)
  const atual = cols.findIndex((c) => c.atual)
  const metaBottom = meta * (BLOCO + GAP_BLOCO) - 2

  // largura real pra linha (svg sem distorção)
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(318)
  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(Math.max(120, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const colW = (w - (n - 1) * GAP_COL) / n
  const cx = (i: number) => i * (colW + GAP_COL) + colW / 2
  const yDe = (v: number) => (proporcional ? altura - (v / escalaAno) * (altura - 6) - 3 : altura - (v === 0 ? 3 : v * (BLOCO + GAP_BLOCO) - GAP_BLOCO / 2 - BLOCO / 2))

  return (
    <div role="img" aria-label={aria} style={{ position: 'relative', marginTop: 6 }} ref={box}>
      {atual >= 0 && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', top: -8, bottom: -6, left: `calc(${colLeft(atual, n)} - 3px)`, width: `calc(${colLargura(n)} + 6px)`, borderRadius: 12, border: '1.5px dashed var(--c-line2)', background: 'color-mix(in srgb, var(--c-text) 5%, transparent)' }}
        />
      )}

      {tipo === 'barras' ? (
        <div aria-hidden="true" style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: GAP_COL, height: altura, alignItems: 'end' }}>
          {mostraMeta && <i style={{ position: 'absolute', left: -4, right: -4, bottom: metaBottom, borderTop: '2px dashed var(--c-text)', opacity: 0.5 }} />}
          {cols.map((c) =>
            proporcional ? (
              <div key={c.key} className="c-col" style={{ gap: 3, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                {c.futuro && !c.grupo && !c.sozinho ? (
                  <i style={{ ...blocoBase, height: 12, background: 'transparent', border: '1.5px dashed var(--c-line2)' }} />
                ) : (
                  <>
                    {c.hoje && <i style={{ ...HOJE, height: Math.max(8, (1 / escalaAno) * 75) }} />}
                    {c.sozinho > 0 && <i style={{ ...SOLO, height: Math.max(8, (c.sozinho / escalaAno) * 75) }} />}
                    {c.grupo > 0 && <i style={{ ...GRP, height: Math.max(8, (c.grupo / escalaAno) * 75) }} />}
                    {!c.grupo && !c.sozinho && !c.hoje && <i style={{ ...blocoBase, height: 4, background: 'var(--c-line2)' }} />}
                  </>
                )}
              </div>
            ) : (
              <div key={c.key} className="c-col" style={{ gap: GAP_BLOCO, alignItems: 'center' }}>
                {c.hoje && <i style={HOJE} />}
                {Array.from({ length: c.sozinho }, (_, k) => (
                  <i key={`s${k}`} style={SOLO} />
                ))}
                {Array.from({ length: c.grupo }, (_, k) => (
                  <i key={`g${k}`} style={GRP} />
                ))}
                {!c.grupo && !c.sozinho && !c.hoje && <i style={{ ...blocoBase, height: 4, background: c.futuro ? 'transparent' : 'var(--c-line2)', border: c.futuro ? '1.5px dashed var(--c-line2)' : undefined }} />}
              </div>
            ),
          )}
        </div>
      ) : (
        <div aria-hidden="true" style={{ position: 'relative', height: altura }}>
          <svg width={w} height={altura} viewBox={`0 0 ${w} ${altura}`} style={{ position: 'absolute', inset: 0, overflow: 'visible', display: 'block' }}>
            {mostraMeta && <line x1={-4} x2={w + 4} y1={altura - metaBottom} y2={altura - metaBottom} style={{ stroke: 'var(--c-text)', opacity: 0.5 }} strokeWidth={2} strokeDasharray="6 5" />}
            {(() => {
              const pts = cols.map((c, i) => ({ x: cx(i), y: yDe(c.grupo + c.sozinho), c }))
              const passados = pts.filter((p) => !p.c.futuro)
              const area = passados.length > 1 ? `M${passados[0].x},${altura} ${passados.map((p) => `L${p.x},${p.y}`).join(' ')} L${passados[passados.length - 1].x},${altura} Z` : ''
              const hoje = pts.find((p) => p.c.hoje)
              return (
                <>
                  {area && <path d={area} style={{ fill: 'color-mix(in srgb, var(--c-grp) 16%, transparent)' }} />}
                  {passados.length > 1 && <polyline points={passados.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" style={{ stroke: 'var(--c-grp)' }} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
                  {hoje && <line x1={hoje.x} x2={hoje.x} y1={hoje.y} y2={yDe(hoje.c.grupo + hoje.c.sozinho + 1)} style={{ stroke: 'var(--c-text)' }} strokeWidth={2} strokeDasharray="4 4" />}
                  {hoje && <circle cx={hoje.x} cy={yDe(hoje.c.grupo + hoje.c.sozinho + 1)} r={6} style={{ fill: 'color-mix(in srgb, var(--c-text) 10%, var(--c-card))', stroke: 'var(--c-text)' }} strokeWidth={1.5} strokeDasharray="3 2" />}
                  {pts.map((p) =>
                    p.c.futuro ? (
                      <circle key={p.c.key} cx={p.x} cy={altura - 3} r={4} fill="none" style={{ stroke: 'var(--c-line2)' }} strokeWidth={1.5} strokeDasharray="2 2" />
                    ) : (
                      <circle key={p.c.key} cx={p.x} cy={p.y} r={6} style={{ fill: p.c.sozinho > p.c.grupo ? 'var(--c-solo)' : 'var(--c-grp)', stroke: 'var(--c-card)' }} strokeWidth={2.5} />
                    ),
                  )}
                </>
              )
            })()}
          </svg>
        </div>
      )}

      <div aria-hidden="true" style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: GAP_COL, marginTop: 8, textAlign: 'center' }}>
        {cols.map((c) => (
          <span key={c.key} className="c-col" style={{ gap: 1, minWidth: 0 }}>
            <span className={`c-xs ${c.atual ? 'c-bb' : 'c-b'} c-row`} style={{ gap: 4, justifyContent: 'center', whiteSpace: 'nowrap' }}>
              {c.label}
              {c.meta && <Check />}
            </span>
            {c.sub && (
              <span className="c-xs c-mute" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {n > 5 ? c.sub.replace(/ treinos?$/, '') : c.sub}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
