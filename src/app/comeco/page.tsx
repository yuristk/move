'use client'
// CComeco · /comeco — o Início de quem começa do zero (persona iniciante; qualquer pessoa vê com os
// próprios dados). Plano da semana (caminhadas de 25 min, a chama e a próxima figurinha), treinar junto,
// o convite pra caminhar ("Eu vou" / "Outro dia"), a dica do dia, sua semana em minutos e o passe
// (no Leve, o próximo prêmio de verdade em treinos, sem XP). A ordem e o que aparece seguem o editor do Início.
import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import { useDB, useMe } from '@/lib/store'
import { R } from '@/lib/routes'
import { Screen, ScreenSkeleton, useModoJogo } from '@/components'
import { Widget } from '@/app/(inicio)/_components/Widgets'
import type { HomeSlot, WidgetId } from '@/lib/types'
import { DicaDoDia, PasseLeve, PlanoSemana, ProximoTreino, SuaSemana, TreinarJunto } from './_components/Cartoes'
import { cabecalho, layoutComeco, linhas } from './_lib/comeco'
import { deArt } from '@/lib/pessoa'

export default function Comeco() {
  const { ready } = useDB()
  if (!ready) return <ScreenSkeleton nav="inicio" padTop={34} cards={[330, 220, 330, 240, 170]} />
  return <Tela />
}

function Tela() {
  const { db } = useDB()
  const modo = useModoJogo()
  const padrao = db.homeLayouts.comeco
  // o que vale no modo de jogo (o plano da semana fica no Zen: é a rotina, sem chama nem figurinha)
  const vale = (s: HomeSlot) => s.visivel && (s.id === 'sequencia' || !!db.homeWidgets.find((w) => w.id === s.id)?.modos.includes(modo.modo))
  const vis = layoutComeco(db).filter(vale)
  const tamanhoPadrao = (id: WidgetId) => padrao.find((x) => x.id === id)?.tamanho
  // os cartões do começo no tamanho do desenho; outro tamanho ou outro widget vem do Início comum
  const nativo = (s: HomeSlot): ReactNode => {
    if (s.tamanho !== tamanhoPadrao(s.id)) return null
    switch (s.id) {
      case 'sequencia':
        return <PlanoSemana />
      case 'treinarJunto':
        return <TreinarJunto />
      case 'proximo':
        return <ProximoTreino />
      case 'dica':
        return <DicaDoDia />
      case 'semana':
        return <SuaSemana />
      case 'passe':
        return modo.leve ? <PasseLeve /> : null
      default:
        return null
    }
  }
  const um = (s: HomeSlot) => nativo(s) ?? <Widget id={s.id} size={s.tamanho} />

  return (
    <Screen nav="inicio" padTop={34} label="Início de quem está começando">
      <Cabecalho />
      <h1 className="c-d c-x" style={{ lineHeight: 0.98, marginTop: 2 }}>
        Um passo
        <br />
        <span className="c-ta">de cada vez.</span>
      </h1>

      {vis.length === 0 && (
        <section className="c-card c-w" aria-label="Início vazio">
          <span className="c-b">Seu Início está vazio</span>
          <span className="c-sm c-mute">Todos os cartões estão escondidos ou não valem no modo de jogo atual.</span>
          <Link className="c-btn sm sec" href={R.editarInicio}>
            Editar o Início
          </Link>
        </section>
      )}
      {linhas(vis).map((l) =>
        l.tipo === 'G' ? (
          <Fragment key={l.item.id}>{um(l.item)}</Fragment>
        ) : (
          <div key={l.itens.map((x) => x.id).join('+')} className="c-wgrid">
            {l.itens.map((x) => (
              <Fragment key={x.id}>{um(x)}</Fragment>
            ))}
            {l.itens.length === 1 && (
              <Link
                href={R.editarInicio}
                className="c-col c-ctr"
                style={{ minHeight: 150, borderRadius: 'var(--c-r)', border: 'var(--c-bw) dashed var(--c-line2)', color: 'var(--c-mute)', gap: 6, padding: 12 }}
                aria-label="Espaço livre. Editar o Início pra pôr outro cartão aqui"
              >
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span className="c-xs c-b">Espaço livre</span>
              </Link>
            )}
          </div>
        ),
      )}

      {/* atalho de personalização: o mesmo editor do Início */}
      <div className="c-col c-ctr" style={{ gap: 0, marginTop: -4 }}>
        <Link className="c-lk" href={R.editarInicio} style={{ gap: 8 }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="4" width="7" height="7" rx="1.5" />
            <rect x="13" y="4" width="7" height="4" rx="1.5" />
            <rect x="13" y="10" width="7" height="10" rx="1.5" />
            <rect x="4" y="13" width="7" height="7" rx="1.5" />
          </svg>
          Personalizar meu início
        </Link>
        <span className="c-xs c-mute" style={{ marginTop: -8 }}>
          Muda a ordem e o que aparece. Dá pra desfazer.
        </span>
      </div>
    </Screen>
  )
}

/** Cabeçalho: perfil, a rotina (semana N de 8 → Rotinas), personalizar e avisos. */
function Cabecalho() {
  const { db } = useDB()
  const eu = useMe()
  const c = cabecalho(db)
  const rot = c.rotina
  const modNome = rot ? { caminhada: 'caminhada', corrida: 'corrida', academia: 'academia', natacao: 'natação', funcional: 'funcional', 'em-casa': 'treino em casa' }[rot.modalidade] : ''
  return (
    <div className="c-row" style={{ gap: 10 }}>
      <Link href={R.perfil} aria-label="Seu perfil" style={{ flex: 'none', display: 'flex', borderRadius: '50%' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="c-av me" src={eu.foto} alt={`Foto ${deArt(eu)} ${c.nome}`} style={{ width: 52, height: 52 }} />
      </Link>
      <Link
        className="c-col c-f1"
        href={R.rotinas}
        aria-label={rot ? `Sua rotina de ${modNome}: semana ${rot.semana} de ${rot.total}. Ver a rotina` : 'Escolher uma rotina pra começar'}
        style={{ gap: 3, minHeight: 48, justifyContent: 'center', minWidth: 0 }}
      >
        <span className="c-mute c-xs" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          Fala, {c.nome}
          {c.momento ? ` · ${c.momento}` : ''}
        </span>
        <span className="c-b">{rot ? `Semana ${rot.semana} de ${rot.total}` : 'Escolha uma rotina'}</span>
        {rot && (
          <span className="c-row" aria-hidden="true" style={{ gap: 3, marginTop: 2 }}>
            {Array.from({ length: rot.total }, (_, i) => (
              <i key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: i < rot.semana ? 'var(--c-text)' : 'color-mix(in srgb, var(--c-text) 22%, transparent)' }} />
            ))}
          </span>
        )}
      </Link>
      <Link className="c-icobtn sm" href={R.personalizar} aria-label="Personalizar o app: tema, cores e o que aparece no Início" style={{ background: 'transparent' }}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H16a5 5 0 0 0 5-5c0-3.9-4-6.7-9-6.7z" />
          <circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" />
          <circle cx="10.5" cy="7.5" r="1.1" fill="currentColor" />
          <circle cx="15" cy="7.8" r="1.1" fill="currentColor" />
        </svg>
      </Link>
      <Link className="c-icobtn" href={R.avisos} aria-label={c.avisos ? `Avisos, ${c.avisos} ${c.avisos === 1 ? 'novo' : 'novos'}` : 'Avisos'}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
        </svg>
        {c.avisos > 0 && db.settings.notificacoes.numeroNoIcone !== false && <span className="c-ping">{c.avisos > 9 ? '9+' : c.avisos}</span>}
      </Link>
    </div>
  )
}
