'use client'
// CNotificacoes · Avisos: lista agrupada (agora, te chamaram, esta semana, antes). Abrir um aviso marca como
// lido e leva à tela certa; "Marcar como lidos" lê tudo (com Desfazer); cada tipo tem o seu ajuste (⋯) e o
// atalho do topo leva aos ajustes de avisos.
import Link from 'next/link'
import { useState } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { markNotificationsRead } from '@/lib/economy'
import type { Notification } from '@/lib/types'
import { BackButton, Screen, ScreenSkeleton, useToast } from '@/components'
import { CartaoConviteGrupo, CartaoConviteTreino, CartaoDesafio, CartaoPasse, CartaoSessao, CartaoSurpresa, LinhaAviso } from './_components/Cartoes'
import { agrupar } from './_lib/avisos'

const ANTES_VISIVEIS = 6

export default function Avisos() {
  const { db, update, ready } = useDB()
  const toast = useToast()
  const g = agrupar(db)
  const [aberto, setAberto] = useState<string | null>(null)
  const [todosAntes, setTodosAntes] = useState(false)
  const onAjuste = (id: string) => setAberto((a) => (a === id ? null : id))
  const props = (n: Notification) => ({ n, aberto: aberto === n.id, onAjuste })

  const lerTudo = () => {
    const ids = db.notifications.filter((n) => !n.lido).map((n) => n.id)
    if (!ids.length) return
    update((d) => markNotificationsRead(d))
    toast(`${ids.length === 1 ? '1 aviso marcado' : `${ids.length} avisos marcados`} como lido${ids.length === 1 ? '' : 's'}`, {
      undo: () =>
        update((d) => {
          for (const n of d.notifications) if (ids.includes(n.id)) n.lido = false
        }),
    })
  }

  // cartões ricos: o resto vai pra lista
  const rico = (n: Notification, destaque = false) => {
    switch (n.tipo) {
      case 'surpresa':
        return <CartaoSurpresa key={n.id} {...props(n)} destaque={destaque} />
      case 'sessao':
        return <CartaoSessao key={n.id} {...props(n)} destaque={destaque} />
      case 'convite-treino':
        return <CartaoConviteTreino key={n.id} {...props(n)} />
      case 'convite-grupo':
        return <CartaoConviteGrupo key={n.id} {...props(n)} />
      case 'desafio':
        return <CartaoDesafio key={n.id} {...props(n)} />
      case 'passe':
        return <CartaoPasse key={n.id} {...props(n)} />
      default:
        return null
    }
  }
  const ehRico = (n: Notification, secao: 'agora' | 'semana') =>
    secao === 'agora' ? n.tipo === 'surpresa' || n.tipo === 'sessao' || (n.tipo === 'passe' && n.id === g.passeId) : (n.tipo === 'desafio' && !!n.refs.challengeId && db.challenges.some((c) => c.id === n.refs.challengeId && c.semana !== null)) || (n.tipo === 'passe' && n.id === g.passeId)

  const lista = (ns: Notification[], label: string) =>
    ns.length > 0 && (
      <div className="c-list" aria-label={label}>
        {ns.map((n, i) => (
          <LinhaAviso key={n.id} {...props(n)} ultima={i === ns.length - 1} />
        ))}
      </div>
    )

  const agoraRicos = g.agora.filter((n) => ehRico(n, 'agora'))
  const agoraLista = g.agora.filter((n) => !ehRico(n, 'agora'))
  const semanaRicos = g.semana.filter((n) => ehRico(n, 'semana'))
  const semanaLista = g.semana.filter((n) => !ehRico(n, 'semana'))
  const antes = todosAntes ? g.antes : g.antes.slice(0, ANTES_VISIVEIS)
  const vazio = !g.agora.length && !g.responder.length && !g.semana.length && !g.antes.length

  if (!ready) return <ScreenSkeleton nav={false} padTop={28} header="interna" cards={[230, 200, 200, 180]} />

  return (
    <Screen nav={false} padTop={28}>
      {/* cabeçalho: voltar, título com os novos, marcar como lidos e o atalho pros ajustes de avisos */}
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.inicio} label="Voltar pro Início" />
        <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-lbl" style={{ color: g.naoLidos ? 'var(--c-sel-t)' : undefined }} aria-live="polite">
            {g.naoLidos ? `${g.naoLidos} ${g.naoLidos === 1 ? 'novo' : 'novos'}` : 'Tudo lido'}
          </span>
          <h1 className="c-d c-h1">Avisos</h1>
        </div>
        <button type="button" className="c-lk" style={{ alignSelf: 'center', color: g.naoLidos ? undefined : 'var(--c-mute)', flex: '0 1 auto', whiteSpace: 'normal', textAlign: 'right', lineHeight: 1.15 }} disabled={!g.naoLidos} onClick={lerTudo}>
          Marcar como lidos
        </button>
        <Link className="c-icobtn sm" href={`${R.config}#avisos`} aria-label="Ajustes dos avisos: tipos, horário de silêncio e som" style={{ background: 'transparent', alignSelf: 'center' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
            <circle cx="15" cy="7" r="2.2" />
            <circle cx="9" cy="17" r="2.2" />
          </svg>
        </Link>
      </div>

      {/* AGORA: treino surpresa (destaque), sessão ao vivo e o que acabou de chegar */}
      {agoraRicos.map((n, i) => rico(n, i === 0 && (n.tipo === 'surpresa' || n.tipo === 'sessao')))}
      {lista(agoraLista, 'Avisos de agora')}

      {/* PRA RESPONDER */}
      {g.responder.length > 0 && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Te chamaram</h2>
            <span className="c-tag">{g.responder.length === 1 ? '1 convite' : `${g.responder.length} convites`}</span>
          </div>
          {g.responder.map((n) => rico(n))}
        </>
      )}

      {/* ESTA SEMANA */}
      {g.semana.length > 0 && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Esta semana</h2>
          </div>
          {semanaRicos.map((n) => rico(n))}
          {lista(semanaLista, 'Outros avisos da semana')}
        </>
      )}

      {/* ANTES */}
      {g.antes.length > 0 && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Antes</h2>
            {g.antes.length > ANTES_VISIVEIS && (
              <button type="button" className="c-lk" aria-expanded={todosAntes} onClick={() => setTodosAntes((v) => !v)}>
                {todosAntes ? 'Mostrar menos' : `Ver todos (${g.antes.length})`}
              </button>
            )}
          </div>
          {lista(antes, 'Avisos anteriores')}
        </>
      )}

      {vazio && (
        <section className="c-card" style={{ gap: 6 }}>
          <span className="c-d c-h3">Nenhum aviso por aqui</span>
          <p className="c-sm c-mute">Convites, treinos ao vivo e prêmios do passe aparecem aqui quando chegarem.</p>
        </section>
      )}
    </Screen>
  )
}
