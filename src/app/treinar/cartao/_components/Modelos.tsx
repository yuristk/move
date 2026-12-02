'use client'
// A escolha do modelo do cartão (CCartao: nomes longos; CCartaoEditor: nomes curtos).
import type { CSSProperties, ReactNode } from 'react'
import type { CardTemplate, DB } from '@/lib/types'
import * as S from '@/lib/selectors'
import { levelForXP } from '@/lib/economy'

const CHECK = (
  <span aria-hidden="true" style={{ position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12l5 5 9-10" />
    </svg>
  </span>
)
const CADEADO = (
  <span aria-hidden="true" style={{ position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  </span>
)

function Mini({ id, foto, on, variante, valor }: { id: string; foto: string; on: boolean; variante: 'cartao' | 'editor'; valor: string }) {
  if (id === 'foto-grupo')
    return (
      <span aria-hidden="true" style={{ position: 'relative', width: 28, height: 48, flex: 'none', display: 'block', borderRadius: 6, overflow: 'hidden', background: 'var(--c-card)', border: on ? '1.5px solid var(--c-sel)' : '1px solid var(--c-line2)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto} alt="" style={{ display: 'block', width: '100%', height: 28, objectFit: 'cover', objectPosition: '40% 30%' }} />
        <i style={{ position: 'absolute', left: 3, top: 32, width: 13, height: 4, borderRadius: 2, background: 'var(--c-text)' }} />
        <i style={{ position: 'absolute', left: 3, top: 39, width: 18, height: 3, borderRadius: 2, background: variante === 'editor' ? 'var(--c-fire)' : 'var(--c-card2)' }} />
        <i style={{ position: 'absolute', right: 2, top: variante === 'editor' ? 17 : 19, width: 10, height: 10, borderRadius: 3, background: variante === 'editor' ? 'var(--c-fire)' : 'var(--c-acc)', boxShadow: '0 0 0 1.5px #FFFFFF', transform: 'rotate(-10deg)' }} />
      </span>
    )
  if (id === 'mapa')
    return (
      <span aria-hidden="true" style={{ width: 28, height: 48, flex: 'none', display: 'block', borderRadius: 6, overflow: 'hidden', background: 'var(--c-card)', border: on ? '1.5px solid var(--c-sel)' : '1px solid var(--c-line2)' }}>
        <svg width="28" height="48" viewBox="0 0 28 48" style={{ display: 'block' }}>
          <rect x="4" y="6" width="12" height="4" rx="2" style={{ fill: 'var(--c-text)' }} />
          <rect x="4" y="13" width="8" height="2.5" rx="1.25" style={{ fill: 'var(--c-mute)' }} />
          <path d="M5 41 C 5 33, 10 30, 14 30 C 18 30, 17 35, 21 34 C 25 33, 23 24, 23 20" fill="none" strokeWidth="2.4" strokeLinecap="round" style={{ stroke: 'var(--c-grp)' }} />
          {variante === 'cartao' && <circle cx="23" cy="20" r="2.4" style={{ fill: 'var(--c-text)' }} />}
        </svg>
      </span>
    )
  if (id === 'numeros')
    return variante === 'cartao' ? (
      <span aria-hidden="true" style={{ width: 28, height: 48, flex: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4, padding: '0 3px 0 4px', borderRadius: 6, overflow: 'hidden', background: 'var(--c-inv)', color: 'var(--c-inv-text)' }}>
        <span className="c-num" style={{ fontSize: 'calc(15px * var(--c-dz))' }}>{valor}</span>
        <i style={{ display: 'block', width: 18, height: 3, borderRadius: 2, background: 'var(--c-inv-text)' }} />
        <i style={{ display: 'block', width: 12, height: 3, borderRadius: 2, background: 'var(--c-inv-mute)' }} />
        <i style={{ display: 'block', width: 15, height: 3, borderRadius: 2, background: 'var(--c-inv-mute)' }} />
      </span>
    ) : (
      <span aria-hidden="true" style={{ width: 28, height: 48, flex: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', gap: 3, padding: '0 4px', borderRadius: 6, overflow: 'hidden', background: 'var(--c-card)', border: on ? '1.5px solid var(--c-sel)' : '1px solid var(--c-line2)' }}>
        <span className="c-num" style={{ fontSize: 'calc(15px * var(--c-dz))' }}>{valor}</span>
        <i style={{ display: 'block', width: 16, height: 3, borderRadius: 2, background: 'var(--c-mute)' }} />
        <i style={{ display: 'block', width: 11, height: 3, borderRadius: 2, background: 'var(--c-mute)', opacity: 0.6 }} />
      </span>
    )
  if (id === 'figurinha')
    return (
      <span aria-hidden="true" style={{ width: 28, height: 48, flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 6, overflow: 'hidden', background: 'var(--c-card)', border: on ? '1.5px solid var(--c-sel)' : '1px solid var(--c-line2)' }}>
        <i style={{ display: 'block', width: 17, height: 17, borderRadius: 5, background: 'var(--c-fire)', boxShadow: '0 0 0 2px #FFFFFF', transform: 'rotate(calc(-12deg * var(--c-tilt)))' }} />
        <i style={{ display: 'block', width: 14, height: 3, borderRadius: 2, background: 'var(--c-text)' }} />
      </span>
    )
  // neon
  return (
    <span className="c-scope t-neon a-limao" aria-hidden="true" style={{ width: 28, height: 48, flex: 'none', display: 'block', position: 'relative', borderRadius: 6, overflow: 'hidden', border: '1px solid var(--c-line2)', padding: 0 }}>
      <svg width="28" height="48" viewBox="0 0 28 48" style={{ position: 'absolute', inset: 0, display: 'block' }}>
        <path d="M4 42 C 6 34, 12 32, 15 33 C 19 34, 20 28, 24 26" fill="none" strokeWidth="2.4" strokeLinecap="round" style={{ stroke: 'var(--c-fire)' }} />
        <rect x="4" y="18" width="14" height="3" rx="1.5" style={{ fill: 'var(--c-mute)' }} />
      </svg>
      <span className="c-num" style={{ position: 'absolute', left: 4, top: 6, fontSize: 10, color: 'var(--c-grp)' }}>
        {valor}
      </span>
    </span>
  )
}

export interface ModeloOpcao {
  t: CardTemplate
  liberado: boolean
}

export function Modelos({ opcoes, atual, foto, valor, variante, onEscolher, rotulo }: { opcoes: ModeloOpcao[]; atual: string; foto: string; valor: string; variante: 'cartao' | 'editor'; onEscolher: (o: ModeloOpcao) => void; rotulo?: (o: ModeloOpcao) => ReactNode }) {
  const st: CSSProperties = { padding: '8px 4px', gap: 5, fontSize: 'calc(12px * var(--c-fs))', lineHeight: 1.2 }
  return (
    <div className="c-g4" role="radiogroup" aria-label="Modelo do cartão" style={{ gap: 8 }}>
      {opcoes.map((o) => {
        const on = o.t.id === atual
        const nome = variante === 'cartao' ? o.t.nome : o.t.curto
        return (
          <button
            key={o.t.id}
            type="button"
            className={`c-opt col${on ? ' on' : ''}`}
            role="radio"
            aria-checked={on}
            aria-label={`${nome}${on ? ', o seu modelo. Em uso' : ''}${o.liberado ? '' : `. Sai no nível ${o.t.nivel} do passe`}`}
            onClick={() => onEscolher(o)}
            style={{ position: 'relative', ...(on ? { background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' } : null), ...st, opacity: o.liberado ? 1 : 0.7 }}
          >
            <Mini id={o.t.id} foto={foto} on={on} variante={variante} valor={valor} />
            {rotulo ? rotulo(o) : nome}
            {on ? CHECK : !o.liberado ? CADEADO : null}
          </button>
        )
      })}
    </div>
  )
}

/** Os 4 modelos da tela: os 3 fixos e o 4º (Neon, ou a Figurinha se for a escolhida no editor). */
export function opcoesDeModelo(db: DB, atual: string, quarto: 'neon' | 'figurinha'): ModeloOpcao[] {
  const nivel = levelForXP(S.me(db).xp)
  const ultimo = atual === 'neon' || atual === 'figurinha' ? atual : quarto
  return ['foto-grupo', 'mapa', 'numeros', ultimo]
    .map((id) => db.cardTemplates.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => !!t)
    .map((t) => ({ t, liberado: t.origem !== 'passe' || (t.nivel ?? 0) <= nivel }))
}

