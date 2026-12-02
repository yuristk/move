'use client'
// Minifaixa da trilha grátis com a régua embaixo (CPasseAbrir e CPasseFim): só a faixa grátis, nada de Premium.
import type { CSSProperties, ReactNode } from 'react'
import type { DB, Reward } from '@/lib/types'
import { levelForXP, levelProgress, meDe, passLevel, treinosParaXP } from '@/lib/economy'
import { fmtNum } from '@/lib/economy'
import { ArteMini, SvgCheck, SvgEstrela } from './arte'
import { faltamTreinosTxt } from '../_lib/premio'

export interface CelulaProps {
  db: DB
  n: number
  /** largura da coluna (90 nas laterais, 128 no nível atual no desenho) */
  width: number
  /** altura do cartão (86 no CPasseAbrir, 92 no CPasseFim) */
  altura?: number
  /** mostra números de XP (só no modo Completo) */
  xp: boolean
  /** destaca como "onde você está" (fundo, avatar na régua) */
  atual?: boolean
  /** marco já passado vira hexágono pequeno na régua (CPasseFim) */
  hexMarco?: boolean
  style?: CSSProperties
}

/** Texto curto do que o nível dá ("Figurinha", "Turbo + medalha"). */
export function rotuloCelula(db: DB, r: Reward) {
  if (r.tipo === 'turbo' && r.itens.length > 1) return 'Turbo + medalha'
  if (r.tipo === 'fechamento') return 'Fechei a T1'
  if (r.tipo === 'figurinha') return 'Figurinha'
  if (r.tipo === 'icone') return 'Ícone'
  if (r.tipo === 'cartao') return 'Cartão'
  if (r.tipo === 'moldura') return 'Moldura'
  if (r.tipo === 'adesivos') return 'Adesivos'
  if (r.tipo === 'titulo') return 'Título'
  if (r.tipo === 'paleta') return 'Paleta'
  return r.rotulo
}

/** Uma coluna da faixa: o cartão do prêmio grátis e o pedaço da régua com o número do nível. */
export function CelulaFaixa({ db, n, width, altura = 86, xp, atual, hexMarco, style }: CelulaProps) {
  const eu = meDe(db)
  const nivel = levelForXP(eu.xp)
  const r = db.rewards.find((x) => x.nivel === n && x.faixa === 'gratis')
  if (!r) return <span style={{ flex: 'none', width, ...style }} />
  const feito = n <= nivel
  const proximo = n === nivel + 1
  const lp = levelProgress(eu.xp)
  const faltam = Math.max(0, passLevel(n).xpAcumulado - eu.xp)
  const marcoLbl = r.marco ? (r.tipo === 'fechamento' ? 'Fechei' : r.rotulo === 'Reta final' ? 'Reta Final' : r.rotulo) : null
  const status: ReactNode = feito ? (
    <span className="c-tag sel" style={{ height: 22, padding: '0 8px', gap: 4 }}>
      <SvgCheck />
      Ganho
    </span>
  ) : (
    <span className="c-xs c-mute c-tn" style={{ lineHeight: 1.15 }}>
      {xp ? `faltam ${fmtNum(faltam)} XP` : faltamTreinosTxt(treinosParaXP(db, faltam))}
    </span>
  )
  const circulo: CSSProperties = { display: 'flex', width: 24, height: 24, borderRadius: '50%', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)', fontVariantNumeric: 'tabular-nums', zIndex: 1, alignItems: 'center', justifyContent: 'center' }
  return (
    <span style={{ flex: 'none', width, display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 2, textAlign: 'center', ...(atual ? { background: 'var(--c-acc-soft)', borderRadius: 18 } : null), ...style }}>
      {marcoLbl && (atual || r.marco) ? (
        <span className="c-lbl c-ctr" style={{ height: 'calc(22px * var(--c-fs))', display: 'flex', gap: 4, whiteSpace: 'nowrap', color: atual ? 'var(--c-text)' : 'var(--c-acc-t)' }}>
          <span style={{ display: 'flex', color: 'var(--c-acc-t)' }}>
            <SvgEstrela size={12} />
          </span>
          {marcoLbl}
        </span>
      ) : (
        <span style={{ height: 'calc(22px * var(--c-fs))' }} />
      )}
      <span
        className="c-col c-ctr"
        style={{
          gap: 4,
          margin: feito ? '0 3px' : '0 2px',
          padding: feito ? (atual ? '6px 4px' : '6px 2px') : '6px 1px',
          borderRadius: 'var(--c-r2)',
          height: `calc(${altura}px * var(--c-fs))`,
          background: 'var(--c-card-bg)',
          border: feito ? `var(--c-bw) solid ${atual || (r.marco && hexMarco) ? 'var(--c-acc-line)' : 'var(--c-line)'}` : 'var(--c-bw) dashed var(--c-line2)',
          boxShadow: feito ? 'var(--c-card-sh)' : undefined,
        }}
      >
        <ArteMini db={db} r={r} />
        <span className="c-xs c-b" style={{ lineHeight: 1.15 }}>{r.tipo === 'turbo' && r.itens.length > 1 && width < 110 ? 'Kit' : rotuloCelula(db, r)}</span>
        {status}
      </span>
      <span className="c-ctr" style={{ position: 'relative', height: 40, display: 'flex' }}>
        <i style={{ position: 'absolute', left: 0, width: '100%', top: 18, height: 4, background: feito ? 'var(--c-acc)' : 'var(--c-card2)' }} />
        {proximo && <i style={{ position: 'absolute', left: 0, width: `${Math.max(8, Math.round(lp.pct * 0.6))}%`, top: 18, height: 4, background: 'var(--c-acc)' }} />}
        {/* no Leve (xp = false) a régua não mostra número de nível: feito vira um check, o que falta, uma bolinha */}
        {atual ? (
          <span style={{ position: 'relative', display: 'flex', zIndex: 1 }}>
            <img className="c-av a" src={eu.foto} alt="" style={{ width: 36, height: 36, borderWidth: 3 }} />
            {xp && <span className="c-badge" style={{ right: -14, bottom: -6, background: 'var(--c-acc)', color: 'var(--c-acc-ink)', borderColor: 'var(--c-bg)' }}>{n}</span>}
          </span>
        ) : feito && r.marco && hexMarco && xp ? (
          <span className="c-lvl sm" style={{ ['--s' as string]: '32px', zIndex: 1 } as CSSProperties}>
            <b style={{ fontSize: 'calc(14px * var(--c-fs))' }}>{n}</b>
          </span>
        ) : feito ? (
          <span style={{ ...circulo, background: 'var(--c-acc)', color: 'var(--c-acc-ink)' }}>{xp ? n : <SvgCheck size={12} sw={3.4} />}</span>
        ) : (
          <span style={{ ...circulo, ...(xp ? null : { width: 14, height: 14 }), background: 'var(--c-card)', border: '1.5px solid var(--c-line2)', color: 'var(--c-mute)' }}>{xp ? n : null}</span>
        )}
      </span>
    </span>
  )
}
