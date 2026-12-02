'use client'
// Peças pequenas da academia e da natação: ícones do desenho e a tela de "esse treino já acabou".
import Link from 'next/link'
import { Screen } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { DIAS_CURTOS, diaBR, diaSemana, horaCurta } from '@/lib/economy'
import type { Session } from '@/lib/types'
import { gEu } from '@/lib/pessoa'

export function Check({ size = 12, w = 3.4 }: { size?: number; w?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12l5 5 9-10" />
    </svg>
  )
}

export function IcoGrupo({ size = 17 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="var(--c-grp)" strokeWidth="2.2" strokeLinecap="round" style={{ flex: 'none' }}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
      <circle cx="17" cy="9" r="2.5" />
    </svg>
  )
}

export function IcoMinimizar() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

export function IcoAjustes({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </svg>
  )
}

export function IcoPausa({ pausado }: { pausado: boolean }) {
  return pausado ? (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M7 5v14l12-7z" />
    </svg>
  ) : (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="4" width="4" height="16" rx="1.2" />
      <rect x="14" y="4" width="4" height="16" rx="1.2" />
    </svg>
  )
}

export function IcoChama({ size = 18, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22c4 0 7-2.8 7-7 0-3-1.6-5.4-3.4-7.2-.3 1.8-1.2 3-2.6 3.6.3-3.2-1-6.2-3.5-8.4C9.2 6 5 8.8 5 15c0 4.2 3 7 7 7z" />
    </svg>
  )
}

export function IcoCamera({ size = 22, w = 2 }: { size?: number; w?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  )
}

/** Quando a sessão pedida já tem o treino da pessoa (ou já acabou): leva pro resumo. */
export function Acabou({ mod, sessao }: { mod: 'academia' | 'natacao'; sessao: Session }) {
  const { db } = useDB()
  const g = sessao.grupoId ? S.grupo(db, sessao.grupoId) : null
  const meu = db.activities.find((a) => a.sessionId === sessao.id && a.personId === db.meId)
  return (
    <Screen nav={false} style={{ justifyContent: 'center' }}>
      <section className="c-card" style={{ gap: 12, textAlign: 'center', alignItems: 'center' }}>
        <span className="c-lico g" aria-hidden="true" style={{ width: 52, height: 52 }}>
          <Check size={24} w={3} />
        </span>
        <span className="c-lbl">{g ? g.nome : mod === 'academia' ? 'Academia' : 'Natação'}</span>
        <h1 className="c-d c-h2">{meu ? 'Esse treino já tá registrado' : 'Essa sessão já acabou'}</h1>
        <p className="c-sm c-mute">
          {sessao.titulo} · {horaCurta(sessao.inicio)}
          {meu ? ` · ${meu.duracaoMin} min` : ''}
        </p>
        <div className="c-col" style={{ gap: 8, width: '100%' }}>
          {meu && (
            <Link className="c-btn" href={R.resumo}>
              Ver o resumo
            </Link>
          )}
          <Link className={meu ? 'c-btn sec' : 'c-btn'} href={R.treinar}>
            Treinar de novo
          </Link>
          <Link className="c-lk" href={R.inicio} style={{ alignSelf: 'center' }}>
            Voltar pro Início
          </Link>
        </div>
      </section>
    </Screen>
  )
}

/** Quando a sessão pedida ainda não começou (é mais tarde ou outro dia): mostra quando é e o que dá pra fazer agora. */
export function Cedo({ mod, sessao }: { mod: 'academia' | 'natacao'; sessao: Session }) {
  const { db } = useDB()
  const g = sessao.grupoId ? S.grupo(db, sessao.grupoId) : null
  const mesmoDia = diaBR(sessao.inicio) === diaBR(db.clock)
  const quando = `${mesmoDia ? 'hoje' : DIAS_CURTOS[diaSemana(diaBR(sessao.inicio))]}, ${horaCurta(sessao.inicio)}`
  return (
    <Screen nav={false} style={{ justifyContent: 'center' }}>
      <section className="c-card" style={{ gap: 12, textAlign: 'center', alignItems: 'center' }}>
        <span className="c-lico g" aria-hidden="true" style={{ width: 52, height: 52 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2M9 2h6" />
          </svg>
        </span>
        <span className="c-lbl">{g ? g.nome : mod === 'academia' ? 'Academia' : 'Natação'}</span>
        <h1 className="c-d c-h2">Essa sessão ainda não começou</h1>
        <p className="c-sm c-mute">
          {sessao.titulo} · {quando}
          {sessao.localTexto ? ` · ${sessao.localTexto}` : ''}
        </p>
        <div className="c-col" style={{ gap: 8, width: '100%' }}>
          <Link className="c-btn" href={mod === 'academia' ? R.academia : R.natacao}>
            {`Treinar agora ${gEu(db, 'sozinho', 'sozinha')}`}
          </Link>
          <Link className="c-btn sec" href={R.agenda}>
            Ver na agenda
          </Link>
          <Link className="c-lk" href={R.inicio} style={{ alignSelf: 'center' }}>
            Voltar pro Início
          </Link>
        </div>
      </section>
    </Screen>
  )
}
