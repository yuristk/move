'use client'
// Peças comuns das telas de treinar junto (CSala, CEntrar, CAoVivo), portadas dos desenhos.
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import type { DB, Modalidade } from '@/lib/types'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { nomeDoNivel, premioCurto } from '../_lib/sala'

/** Ícones das modalidades, iguais aos do CSala. */
export function ModIcon({ m, size = 22, stroke = 'currentColor', strokeWidth = 2 }: { m: Modalidade; size?: number; stroke?: string; strokeWidth?: number }) {
  const p = { 'aria-hidden': true, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  if (m === 'caminhada')
    return (
      <svg {...p}>
        <circle cx="13" cy="4" r="2" />
        <path d="M12.5 8L11 14l-3 7M11 14l3 3 1 4M12.5 8L9 10.5 8 13M12.5 8l2.5 3 2.5.5" />
      </svg>
    )
  if (m === 'academia')
    return (
      <svg {...p}>
        <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
      </svg>
    )
  if (m === 'natacao')
    return (
      <svg {...p}>
        <circle cx="17" cy="6.5" r="2" />
        <path d="M5 13.5l4.5-4 3 2.5 3.5-2M2 18.5c1.7 0 1.7-1.2 3.3-1.2s1.7 1.2 3.4 1.2 1.6-1.2 3.3-1.2 1.7 1.2 3.3 1.2 1.7-1.2 3.4-1.2 1.6 1.2 3.3 1.2" />
      </svg>
    )
  return (
    <svg {...p}>
      <circle cx="14" cy="5" r="2" />
      <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
    </svg>
  )
}

/** Botão .xl que quebra em duas linhas (em vez de cortar) com a fonte larga do Neon ou o texto grande. */
export const XL_QUEBRA: CSSProperties = { height: 'auto', minHeight: 'var(--c-bxl)', whiteSpace: 'normal', lineHeight: 1, textAlign: 'center', paddingTop: 6, paddingBottom: 6 }

export const Chev = () => (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)

export const Cadeado = ({ style }: { style?: CSSProperties }) => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={style}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

/** Hexágono de nível do passe, como no desenho (".c-lvl" com --s). */
export function Hexa({ n, s, sm, ghost, label, small = true }: { n: number; s?: number | string; sm?: boolean; ghost?: boolean; label?: string; small?: boolean }) {
  const st: CSSProperties & Record<string, string | number> = {}
  if (s !== undefined) st['--s'] = typeof s === 'number' ? `${s}px` : s
  if (ghost) st.opacity = 0.55
  return (
    <div className={sm ? 'c-lvl sm' : 'c-lvl'} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={st}>
      {!sm && small && <small>Nível</small>}
      <b>{n}</b>
    </div>
  )
}

/** Barra de XP do desenho + "›" + próximo nível apagado. O tracejado é o que o treino rende (vai até o fim se passa do nível). */
export function LinhaXP({ feito, total, ganho, proximo, label, height, gap = 6, arrow = 12, arrowW = 3, nextSize = 30 }: { feito: number; total: number; ganho: number; proximo: number | null; label: string; height?: number; gap?: number; arrow?: number; arrowW?: number; nextSize?: number }) {
  const pct = Math.max(0, Math.min(100, (feito / Math.max(1, total)) * 100))
  const passa = feito + ganho >= total
  const fantasma = Math.max(0, Math.min(100 - pct, (ganho / Math.max(1, total)) * 100))
  return (
    <div className="c-row" style={{ gap }}>
      <div className="c-xp c-f1" role="img" aria-label={label} style={height ? { height } : undefined}>
        <i style={{ width: `${pct}%` }} />
        {ganho > 0 && <u style={passa ? undefined : { flex: 'none', width: `calc(${fantasma}% + 7px)` }} />}
      </div>
      {proximo !== null && (
        <>
          <svg aria-hidden="true" width={arrow} height={arrow} viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth={arrowW} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
          <Hexa n={proximo} sm s={nextSize} ghost />
        </>
      )}
    </div>
  )
}

/** Tudo que a camada de jogo precisa saber sobre um treino (previsão da economia + passe). */
export function infoPasse(db: DB, sessionId: string | null, sozinho = false) {
  const prev = S.previsaoXP(db, sessionId, sozinho)
  const xp = S.me(db).xp
  const lp = S.levelProgress(xp)
  const prox = S.nextFreePrize(db)
  const proximoNivel = lp.nivel < 50 ? lp.nivel + 1 : null
  return { prev, lp, prox, proximoNivel, nomeProximo: proximoNivel ? nomeDoNivel(proximoNivel) : '', nomeDepois: nomeDoNivel(prev.nivelDepois) }
}

export function rotuloLinha(tipo: string, label: string) {
  if (tipo === 'treino') return 'treino feito'
  if (tipo === 'junto') return 'bônus junto'
  if (tipo === 'semana') return 'sequência'
  return label
}

/** Rodapé "No 40: Turbo 24 h + medalha · Prêmio grátis do passe · Ver o passe" (só o próximo GRÁTIS). */
export function RodapePremio({ db, marginTop = -2, icon = 'ingresso' }: { db: DB; marginTop?: number; icon?: 'ingresso' | 'estrela' }) {
  const prox = S.nextFreePrize(db)
  if (!prox) return null
  const curto = premioCurto(prox.nome)
  return (
    <Link
      className="c-row"
      href={R.passe}
      aria-label={`Prêmio grátis do nível ${prox.nivel}, ${nomeDoNivel(prox.nivel)}: ${curto}. Ver o passe da temporada`}
      style={{ gap: 12, minHeight: 56, margin: `${marginTop}px calc(var(--c-pad) * -1) calc(var(--c-pad) * -1)`, padding: '6px var(--c-pad)', borderTop: 'var(--c-bw) solid var(--c-div)', textDecoration: 'none', color: 'inherit' }}
    >
      <span className="c-lico a" style={{ width: 36, height: 36 }}>
        {icon === 'estrela' ? (
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.4l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z" />
          </svg>
        ) : (
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
            <path d="M14 7v2M14 12v1M14 16v1" />
          </svg>
        )}
      </span>
      <span className="c-col c-f1" style={{ gap: 1 }}>
        <span className="c-sm c-b">
          No {prox.nivel}: {curto}
        </span>
        <span className="c-xs c-mute">Prêmio grátis do passe · Ver o passe</span>
      </span>
      <Chev />
    </Link>
  )
}

/** Aviso do modo Leve: "No modo Completo, essa corrida valia +270 XP · Ver modos" (DESIGN-C). */
export function DicaModoCompleto({ total, oque }: { total: number; oque: string }) {
  if (total <= 0) return null
  return (
    <p className="c-xs c-mute c-row c-wrap" style={{ gap: '2px 6px', padding: '0 4px' }}>
      <span>
        No modo Completo, {oque} valia <b className="c-ta">+{total} XP</b>
      </span>
      <Link className="c-lk" href={R.jogo} style={{ fontSize: 'inherit' }}>
        Ver modos
      </Link>
    </p>
  )
}

export function Nota({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <p className="c-xs c-mute c-row" style={{ gap: 6, alignItems: 'flex-start', padding: '0 4px' }}>
      {icon ?? <Cadeado style={{ marginTop: 1, flex: 'none' }} />}
      <span>{children}</span>
    </p>
  )
}

/** Banner "Treino ao vivo rolando · Voltar" quando há um treino em andamento neste aparelho. */
export function BannerRolando({ texto, href }: { texto: string; href: string }) {
  return (
    <Link href={href} className="c-row" style={{ gap: 10, padding: '10px 14px', borderRadius: 'var(--c-r2)', background: 'color-mix(in srgb, var(--c-live) 12%, var(--c-card))', border: 'var(--c-bw) solid var(--c-line2)', textDecoration: 'none', color: 'var(--c-text)' }}>
      <i className="c-dot live" aria-hidden="true" />
      <span className="c-sm c-b c-f1">{texto}</span>
      <span className="c-lk" style={{ pointerEvents: 'none' }}>
        Voltar
      </span>
    </Link>
  )
}
