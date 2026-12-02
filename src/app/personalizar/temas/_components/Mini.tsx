'use client'
// Celular em miniatura (.c-mini > .c-scope.t-*.a-*) com o Início da pessoa desenhado em .c-sk,
// e as bolinhas de paleta de cada tema. Usado no CTemas, no CTemaCores e na prévia em tela cheia.
import type { CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import type { ModoJogo, Paleta, Tema, ThemeItem } from '@/lib/types'

export interface MiniDados {
  foto: string
  capa: string
  seq: number
  pct: number
  dias: ('g' | 's' | 'hj' | 'nada')[]
  modo: ModoJogo
}

/** Os números do Início que as miniaturas mostram (foto, capa do grupo, sequência, barra do passe, semana). */
export function useMiniDados(): MiniDados {
  const { db } = useDB()
  const eu = S.me(db)
  const g = S.grupoPrincipal(db)
  const seq = g ? S.sequencia(db, g.id).semanas : 0
  const pct = S.levelProgress(eu.xp).pct
  const dias = S.semanaAtual(db).map((d) => (d.tipo === 'grupo' ? 'g' : d.tipo === 'sozinho' ? 's' : d.tipo === 'hoje' ? 'hj' : 'nada')) as MiniDados['dias']
  return { foto: eu.foto, capa: g?.capa ?? '/fotos/hero.jpg', seq, pct, dias, modo: db.settings.modoJogo }
}

function Dia({ t, px }: { t: MiniDados['dias'][number]; px: number }) {
  const st: CSSProperties = { width: px, height: px }
  if (t === 'g') return <i className="c-sk dot g" style={st} />
  if (t === 's') return <i className="c-sk dot s" style={st} />
  if (t === 'hj') return <i className="c-sk dot" style={{ ...st, background: 'transparent', border: '1px dashed var(--c-text)' }} />
  return <i className="c-sk dot" style={{ ...st, background: 'var(--c-card2)' }} />
}

/** Miniatura pequena da amostra de tema (dentro do .c-theme): 118 px de altura. */
export function MiniAmostra({ tema, paleta, pick, d, lua }: { tema: Tema; paleta: Paleta; pick?: string | null; d: MiniDados; lua?: boolean }) {
  return (
    <span className="c-mini" aria-hidden="true" style={{ display: 'block', width: '100%', padding: 4, borderRadius: 18 }}>
      <span className={`c-scope t-${tema} a-${paleta}`} style={{ display: 'flex', height: 118, borderRadius: 14, padding: '7px 6px 0', gap: 3, ...(pick ? ({ '--pick': pick } as CSSProperties) : null) }}>
        <span className="c-row" style={{ gap: 4 }}>
          <img src={d.foto} alt="" style={{ width: 14, height: 14, borderRadius: '50%', border: '1.5px solid var(--c-text)', objectFit: 'cover', flex: 'none' }} />
          <span className="c-d" style={{ fontSize: 'calc(15px * var(--c-dz))', lineHeight: 1, flex: 1 }}>
            Aa
          </span>
          {lua && (
            <span style={{ color: 'var(--c-grp)', display: 'flex' }}>
              <svg aria-hidden="true" width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z" />
              </svg>
            </span>
          )}
          <i className="c-sk dot" style={{ width: 7, height: 7, background: 'var(--c-sel)' }} />
        </span>
        <span className="c-sk card hi" style={{ padding: 0, overflow: 'hidden', gap: 0, flex: 'none' }}>
          <span className="c-photo" style={{ display: 'block', height: 17, border: 0, borderRadius: 0 }}>
            <img src={d.capa} alt="" style={{ objectPosition: 'center 30%' }} />
            {d.modo !== 'zen' && <i className="c-sk f" style={{ position: 'absolute', left: 5, bottom: 4, width: 6, height: 10, borderRadius: 2 }} />}
            <i className="c-sk" style={{ position: 'absolute', left: 14, bottom: 6, width: 28, height: 4, background: 'var(--c-on-photo)' }} />
          </span>
          <span className="c-row" style={{ gap: 1, padding: '3px 4px', justifyContent: 'space-between' }}>
            {d.dias.map((t, i) => (
              <Dia key={i} t={t} px={6} />
            ))}
          </span>
        </span>
        <i className="c-sk btn" style={{ height: 11 }} />
        {d.modo === 'completo' ? (
          <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: '3px 5px', flex: 'none' }}>
            <span className="c-lvl" style={{ '--s': '13px' } as CSSProperties} />
            <span className="c-xp" style={{ height: 5, flex: 1, borderRadius: 3 }}>
              <i style={{ width: `${d.pct}%`, minWidth: 0, borderRadius: 3 }} />
              <u style={{ marginLeft: -2, borderRadius: '0 3px 3px 0', borderWidth: 1 }} />
            </span>
          </span>
        ) : (
          <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: '3px 5px', flex: 'none' }}>
            <i className="c-sk" style={{ width: '62%', height: 4 }} />
            <i className="c-sk m" style={{ flex: 1, height: 4 }} />
          </span>
        )}
        <span className="c-sk nav" style={{ margin: 'auto -6px 0', height: 17, padding: '0 7px' }}>
          <i className="on" style={{ width: 8, height: 8 }} />
          <i style={{ width: 8, height: 8 }} />
          <i className="go" style={{ width: 13, height: 13 }} />
          <i style={{ width: 8, height: 8 }} />
          <i style={{ width: 8, height: 8 }} />
        </span>
      </span>
    </span>
  )
}

/** Miniatura grande da prévia ao vivo (.c-mini.sm, 224 px). */
export function MiniPrevia({ tema, paleta, pick, d, label }: { tema: Tema; paleta: Paleta; pick?: string | null; d: MiniDados; label: string }) {
  return (
    <div className="c-mini sm" role="img" aria-label={label}>
      <span className={`c-scope t-${tema} a-${paleta}`} style={{ height: 224, ...(pick ? ({ '--pick': pick } as CSSProperties) : null) }}>
        <span className="c-row" style={{ gap: 5 }}>
          <img src={d.foto} alt="" style={{ width: 17, height: 17, borderRadius: '50%', border: '1.5px solid var(--c-text)', objectFit: 'cover', flex: 'none' }} />
          <span className="c-col" style={{ gap: 3, flex: 1 }}>
            <i className="c-sk m" style={{ width: '55%', height: 3 }} />
            <i className="c-sk" style={{ width: '78%', height: 5 }} />
          </span>
          <i className="c-sk dot" style={{ width: 10, height: 10, background: 'var(--c-sel)' }} />
        </span>
        <span className="c-sk card hi" style={{ padding: 0, overflow: 'hidden', gap: 0, flex: 'none' }}>
          <span className="c-photo" style={{ display: 'block', height: 36, border: 0, borderRadius: 0 }}>
            <img src={d.capa} alt="" style={{ objectPosition: 'center 30%' }} />
            {d.modo !== 'zen' && (
              <span className="c-num" style={{ position: 'absolute', left: 6, bottom: 4, fontSize: 'calc(22px * var(--c-dz))', color: 'var(--c-fire)' }}>
                {d.seq}
              </span>
            )}
            <i className="c-sk" style={{ position: 'absolute', left: d.modo !== 'zen' ? 24 : 7, bottom: 7, width: 40, height: 4, background: 'var(--c-on-photo)' }} />
          </span>
          <span className="c-row" style={{ gap: 2, padding: '5px 6px 6px', justifyContent: 'space-between' }}>
            {d.dias.map((t, i) => (
              <Dia key={i} t={t} px={8} />
            ))}
          </span>
        </span>
        <i className="c-sk btn" style={{ height: 17 }} />
        {d.modo === 'completo' && (
          <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: '6px 7px', flex: 'none' }}>
            <span className="c-lvl" style={{ '--s': '20px' } as CSSProperties} />
            <span className="c-col" style={{ gap: 4, flex: 1 }}>
              <i className="c-sk" style={{ width: '62%', height: 4 }} />
              <span className="c-xp" style={{ height: 7, borderRadius: 4 }}>
                <i style={{ width: `${d.pct}%`, minWidth: 0, borderRadius: 4 }} />
                <u style={{ marginLeft: -3, borderRadius: '0 4px 4px 0', borderWidth: 1 }} />
              </span>
            </span>
          </span>
        )}
        <span className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 7, borderRadius: 'var(--c-r)', flex: 'none' }}>
          <span className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz))', lineHeight: 1 }}>
            Aa
          </span>
          <span className="c-col" style={{ gap: 4, flex: 1 }}>
            <i className="c-sk" style={{ width: '80%', height: 4 }} />
            <span className="c-row" style={{ gap: 2 }}>
              <i className="c-sk g" style={{ flex: 1, height: 4 }} />
              <i className="c-sk s" style={{ flex: 1, height: 4 }} />
              <i className="c-sk g" style={{ flex: 1, height: 4 }} />
              <i className="c-sk m" style={{ flex: 1, height: 4, opacity: 0.35 }} />
            </span>
          </span>
        </span>
        <span className="c-sk nav" style={{ height: 26 }}>
          <i className="on" />
          <i />
          <i className="go" />
          <i />
          <i />
        </span>
      </span>
    </div>
  )
}

/** As bolinhas das paletas que o tema oferece (pílula). */
export function PaletaDots({ t, px = 11, primeira }: { t: Pick<ThemeItem, 'id' | 'paletas'>; px?: number; primeira?: Paleta }) {
  const lista = [...t.paletas]
  if (primeira && lista.includes(primeira)) lista.sort((a, b) => (a === primeira ? -1 : b === primeira ? 1 : 0))
  return (
    <span className={`c-scope t-${t.id}`} aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '3px 5px', borderRadius: 999, border: '1px solid var(--c-line2)' }}>
      {lista.map((p) =>
        p === 'livre' ? (
          <i key={p} className="c-pick" style={{ width: px, height: px, cursor: 'default' }} />
        ) : p === 'laranja' ? (
          <i key={p} className="c-dot a-laranja" style={{ width: px, height: px, background: 'linear-gradient(135deg, var(--c-acc) 0 50%, var(--c-sel) 50% 100%)' }} />
        ) : (
          <i key={p} className={`c-dot a ${p === 'ouro' ? 'c-scope ' : ''}a-${p}`} style={{ width: px, height: px }} />
        ),
      )}
    </span>
  )
}
