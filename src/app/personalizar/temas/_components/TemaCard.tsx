'use client'
// Amostra de tema (.c-theme) do CTemas: miniatura real (c-scope + classe do tema), nome, fonte e canto,
// paletas e de onde vem (Grátis, Ganho, Pronto pra abrir, Alcançado, Premium, Passe).
import type { CSSProperties, ReactNode } from 'react'
import type { ModoJogo } from '@/lib/types'
import { Icon } from '@/components'
import { MiniAmostra, PaletaDots, type MiniDados } from './Mini'
import { faltamTexto, paletaNoTema, type TemaInfo } from '../_lib/visual'
import type { DB } from '@/lib/types'

const Check = () => (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
export const Cadeado = ({ px = 11, sw = 2.6 }: { px?: number; sw?: number }) => (
  <svg aria-hidden="true" width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)
export const Ingresso = ({ px = 11, sw = 2.6 }: { px?: number; sw?: number }) => (
  <svg aria-hidden="true" width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
  </svg>
)
export const Olho = ({ px = 13 }: { px?: number }) => (
  <svg aria-hidden="true" width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

/** Etiqueta e linha de baixo de cada estado, respeitando o modo de jogo. */
export function rotuloTema(db: DB, t: TemaInfo, modo: ModoJogo): { tag: ReactNode; tagCls: string; sub: string; aria: string } {
  const nivel = t.nivel ?? 0
  switch (t.estado) {
    case 'em-uso':
      return { tag: <><Check />Em uso</>, tagCls: 'sel', sub: '', aria: 'Em uso' }
    case 'seu':
      if (t.origem === 'gratis') return { tag: 'Grátis', tagCls: '', sub: '', aria: 'grátis' }
      return { tag: <><Check />Ganho</>, tagCls: 'sel', sub: '', aria: modo === 'completo' ? `ganho no nível ${nivel} do passe` : 'ganho na trilha do passe' }
    case 'pronto':
      return { tag: 'Pronto pra abrir', tagCls: 'a', sub: 'abre no passe', aria: 'ganho, pronto pra abrir no passe' }
    case 'alcancado':
      return { tag: <><Cadeado />Alcançado</>, tagCls: 'lock', sub: 'disponível no Premium', aria: `exclusivo da faixa Premium${modo === 'completo' ? `, nível ${nivel}` : ''}. Alcançado, disponível no Premium. Toque pra ver como fica` }
    case 'premium':
      return { tag: <><Cadeado />Premium</>, tagCls: 'lock', sub: modo === 'completo' ? `nível ${nivel}` : 'mais pra frente', aria: `exclusivo da faixa Premium${modo === 'completo' ? `, nível ${nivel}` : ''}. Toque pra ver como fica` }
    default: {
      const f = faltamTexto(db, t.faltamXP, modo)
      return { tag: <><Ingresso />{modo === 'completo' ? `Passe ${nivel}` : 'Passe'}</>, tagCls: 'lock', sub: f, aria: `sai ${modo === 'completo' ? `no nível ${nivel} ` : 'na trilha '}do passe${f ? `, ${f}` : ''}. Toque pra ver como fica` }
    }
  }
}

export function TemaCard({ db, t, d, previa, modo, onTap, style }: { db: DB; t: TemaInfo; d: MiniDados; previa: boolean; modo: ModoJogo; onTap: () => void; style?: CSSProperties }) {
  const { paleta, pick } = paletaNoTema(t, db.settings)
  const r = rotuloTema(db, t, modo)
  const travado = !t.liberado && t.estado !== 'em-uso'
  const premiumTravado = travado && (t.estado === 'alcancado' || t.estado === 'premium')
  const desc = `${t.nome}, ${r.aria}. Cantos de ${t.canto} px, títulos em ${t.fonte}, ${t.superficie}.${previa && !t.emUso ? ' Na prévia agora.' : ''}`
  return (
    <button
      type="button"
      className={`c-theme${t.emUso ? ' on' : ''}`}
      aria-pressed={previa}
      aria-label={desc}
      onClick={onTap}
      style={{ gap: 5, padding: '5px 3px 9px', justifyContent: 'flex-start', ...(previa && !t.emUso ? { borderColor: 'var(--c-sel)', borderStyle: 'dashed' } : null), ...style }}
    >
      {previa && !t.emUso && (
        <span aria-hidden="true" style={{ position: 'absolute', zIndex: 3, top: -9, right: -9, width: 26, height: 26, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', border: '2px solid var(--c-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Olho />
        </span>
      )}
      <span style={{ position: 'relative', display: 'block', width: '100%' }}>
        {travado && t.estado !== 'premium' && !(previa && !t.emUso) && (
          <span aria-hidden="true" style={{ position: 'absolute', right: -5, top: -5, zIndex: 2, width: 22, height: 22, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 2px var(--c-card)' }}>
            {t.estado === 'pronto' ? <Icon name="presente" size={12} /> : premiumTravado ? <Cadeado /> : <Ingresso />}
          </span>
        )}
        <MiniAmostra tema={t.id} paleta={paleta} pick={pick} d={d} lua={t.id === 'dourada'} />
      </span>
      <span className="c-b" style={{ marginTop: 3, lineHeight: 1.15 }}>
        {t.nome}
      </span>
      <span className="c-xs c-mute" style={{ fontWeight: 500, marginTop: -3 }}>
        {t.fonteCurta}
      </span>
      <PaletaDots t={t} primeira={t.paletaPadrao} />
      <span className={`c-tag ${r.tagCls}`} style={{ height: 22, marginTop: 1 }}>
        {r.tag}
      </span>
      {r.sub && (
        <span className="c-xs c-mute" style={{ fontWeight: 500, marginTop: -2, lineHeight: 1.25 }}>
          {r.sub}
        </span>
      )}
    </button>
  )
}
