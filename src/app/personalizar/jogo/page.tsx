'use client'
// CJogo · /personalizar/jogo — Zen, Leve ou Completo (grava em settings.modoJogo e o app inteiro muda),
// aparecer no pódio de presença, ocultar prévias Premium, som e vibração de conquista.
import Link from 'next/link'
import { useRef, type CSSProperties, type ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtNum } from '@/lib/economy'
import type { ModoJogo } from '@/lib/types'
import { BackButton, Screen, useModoJogo, useToast } from '@/components'
import { MiniModo } from './_components/MiniModo'
import { TrechoPasse } from './_components/TrechoPasse'

const OK = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const Olho = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-mute)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
    <path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
)
const Gelo = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-mute)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
    <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" />
  </svg>
)
const Sino = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-mute)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
    <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
  </svg>
)
const Linha = ({ i, children }: { i: ReactNode; children: ReactNode }) => (
  <span className="c-row c-xs" style={{ gap: 7, alignItems: 'flex-start', lineHeight: 1.3 }}>
    {i}
    <span>{children}</span>
  </span>
)
const Seta = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)

const MOD: Record<string, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Treino em casa' }
const NOME_MODO: Record<ModoJogo, string> = { zen: 'Zen', leve: 'Leve', completo: 'Completo' }

/** Som de conquista: três notas curtas, geradas na hora (sem baixar nada). */
function tocarConquista(ctx: { current: AudioContext | null }) {
  try {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
    const AC = W.AudioContext ?? W.webkitAudioContext
    if (!AC) return false
    const c = ctx.current ?? new AC()
    ctx.current = c
    void c.resume?.()
    const t0 = c.currentTime + 0.02
    ;[659.25, 830.61, 987.77].forEach((f, i) => {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = 'triangle'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t0 + i * 0.11)
      g.gain.exponentialRampToValueAtTime(0.22, t0 + i * 0.11 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.11 + 0.32)
      o.connect(g).connect(c.destination)
      o.start(t0 + i * 0.11)
      o.stop(t0 + i * 0.11 + 0.34)
    })
    return true
  } catch {
    return false
  }
}

export default function Jogo() {
  const { db, update } = useDB()
  const toast = useToast()
  const { modo, completo, leve, zen } = useModoJogo()
  const audio = useRef<AudioContext | null>(null)
  const s = db.settings
  const eu = S.me(db)
  const g = S.grupoPrincipal(db)
  const seq = g ? S.sequencia(db, g.id) : null
  const lp = S.levelProgress(eu.xp)
  const alb = S.album(db, 'T1')
  const prox = S.nextFreePrize(db)
  const agora = S.treinoDeAgora(db)
  const prev = agora ? S.previsaoXP(db, agora.session.id) : S.previsaoXP(db, null, true)
  const dias = S.semanaAtual(db).map((d) => (d.tipo === 'grupo' ? 'g' : d.tipo === 'sozinho' ? 's' : d.tipo === 'hoje' ? 'hj' : 'nada'))
  const membros = g ? S.membros(db, g.id).filter((p) => p.id !== eu.id) : []
  const fotosOutros = membros.map((p) => p.foto)
  const premium = !!S.temPremium(db)
  const pod = S.podio(db, g?.id)
  const nome = eu.apelido || eu.nome

  const escolher = (m: ModoJogo) => {
    if (m === modo) return
    const antes = modo
    update((d) => {
      d.settings.modoJogo = m
    })
    toast(
      <>
        Modo <b>{NOME_MODO[m]}</b> ligado: o app todo já mudou
      </>,
      { undo: () => update((d) => void (d.settings.modoJogo = antes)) },
    )
  }

  const chave = (k: 'mostrarNoPodio' | 'ocultarPreviasPremium' | 'sons' | 'vibracao', msgs: [string, string]) => {
    const novo = !s[k]
    update((d) => {
      ;(d.settings as Record<string, unknown>)[k] = novo
    })
    if (k === 'vibracao' && novo) {
      try {
        navigator.vibrate?.([30, 40, 30])
      } catch {}
    }
    if (k === 'sons' && novo) tocarConquista(audio)
    toast(novo ? msgs[0] : msgs[1], { undo: () => update((d) => void ((d.settings as Record<string, unknown>)[k] = !novo)) })
  }

  const ouvir = () => {
    const ok = tocarConquista(audio)
    if (!ok) toast('Esse navegador não deixa tocar som aqui')
    else if (!s.sons) toast('Esse é o som. Pra ouvir nas conquistas, ligue a chave.')
  }

  const padrao = () => {
    const antes = { modoJogo: s.modoJogo, sons: s.sons, vibracao: s.vibracao, mostrarNoPodio: s.mostrarNoPodio, ocultarPreviasPremium: s.ocultarPreviasPremium }
    if (s.modoJogo === 'completo' && s.sons && s.vibracao && s.mostrarNoPodio && !s.ocultarPreviasPremium) {
      toast('Já está no padrão: Completo, com som e vibração')
      return
    }
    update((d) => {
      d.settings.modoJogo = 'completo'
      d.settings.sons = true
      d.settings.vibracao = true
      d.settings.mostrarNoPodio = true
      d.settings.ocultarPreviasPremium = false
    })
    toast(
      <>
        De volta ao padrão: <b>Completo</b>, com som e vibração
      </>,
      { undo: () => update((d) => Object.assign(d.settings, antes)) },
    )
  }

  const ligados = (s.sons ? 1 : 0) + (s.vibracao ? 1 : 0)
  const foto = typeof s.cartao?.foto === 'string' && s.cartao.foto ? s.cartao.foto : '/fotos/selfie.jpg'

  // pódio: Roger, Ana e você (sem você, se tirou seu nome)
  const linhasPod = (s.mostrarNoPodio ? pod.top : S.presencaMes(db, g ? S.membros(db, g.id).map((p) => p.id) : undefined).linhas.filter((l) => l.person.id !== eu.id).slice(0, 3)).filter((l) => l.treinos > 0)
  const ordem = linhasPod.length === 3 ? [linhasPod[1], linhasPod[0], linhasPod[2]] : linhasPod
  const lugar = (l: (typeof linhasPod)[number]) => linhasPod.indexOf(l) + 1
  const meuTotal = S.presencaMes(db, [eu.id]).linhas[0]?.treinos ?? 0

  const corridaVale = agora ? `${MOD[agora.session.modalidade] ?? 'Treino'} de hoje vale` : prev.total > 0 ? 'Treino sozinho hoje vale' : ''
  const opcao = (m: ModoJogo, titulo: string, sub: string, icone: ReactNode, linhas: ReactNode, aria: string) => {
    const on = modo === m
    return (
      <button
        type="button"
        className={`c-opt${on ? ' on' : ''}`}
        role="radio"
        aria-checked={on}
        aria-label={`${aria}${on ? '. Em uso' : ''}`}
        aria-describedby={`m-${m}`}
        onClick={() => escolher(m)}
        style={{ justifyContent: 'flex-start', alignItems: 'stretch', textAlign: 'left', gap: 12, padding: '8px 12px 8px 8px', borderRadius: 'var(--c-r)' }}
      >
        <MiniModo modo={m} foto={eu.foto} capa={g?.capa ?? '/fotos/hero.jpg'} dias={dias} fotos={fotosOutros} />
        <span className="c-col c-f1" style={{ gap: 8, paddingTop: 2 }}>
          <span className="c-row" style={{ gap: 8, alignItems: 'flex-start' }}>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-row c-wrap" style={{ gap: 6, color: 'var(--c-text)' }}>
                {icone}
                <span className="c-d c-h3">{titulo}</span>
                {m === 'completo' && (
                  <span className="c-tag" style={{ height: 22 }}>
                    Padrão
                  </span>
                )}
              </span>
              {on ? (
                <span className="c-xs" style={{ color: 'var(--c-text)', fontWeight: 600 }}>
                  Em uso
                </span>
              ) : (
                <span className="c-xs c-mute">{sub}</span>
              )}
            </span>
            <span className={`c-ck${on ? ' on' : ''}`} aria-hidden="true">
              {on && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
              )}
            </span>
          </span>
          <span className="c-col" id={`m-${m}`} style={{ gap: 5, color: 'var(--c-text)', fontWeight: 400 }}>
            {linhas}
          </span>
        </span>
      </button>
    )
  }

  return (
    <Screen nav={false} style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}>
      {/* topo com foto: texto branco sobre a foto escurecida; a foto some no fundo do tema */}
      <div style={{ position: 'relative', flex: 'none', margin: '-52px -18px -30px', padding: '22px 18px 38px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(180deg, black 0%, black calc(100% - 48px), transparent 100%)', maskImage: 'linear-gradient(180deg, black 0%, black calc(100% - 48px), transparent 100%)' }}>
          <img src={foto} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 24%' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.6) 0%, rgba(0,0,0,.5) 50%, rgba(0,0,0,.66) 100%)' }} />
        </div>
        <div className="c-hd" style={{ position: 'relative' }}>
          <BackButton href={R.personalizar} label="Voltar pro Personalizar" style={{ color: 'var(--c-on-photo)' }} />
          <span className="c-lbl c-f1" style={{ color: 'var(--c-on-photo)' }}>
            Modo de jogo
          </span>
          <Link href={R.perfil} aria-label={`Seu perfil, ${nome}`}>
            <img className="c-av m" src={eu.foto} alt="" style={{ borderColor: 'var(--c-on-photo)' }} />
          </Link>
        </div>
        <div className="c-col" style={{ position: 'relative', gap: 6, marginTop: 2 }}>
          <h1 className="c-d c-h1" style={{ color: 'var(--c-on-photo)' }}>
            Quanto de jogo, {nome}?
          </h1>
          <p className="c-sm" style={{ color: 'var(--c-on-photo)', maxWidth: 320 }}>
            Você escolhe o que aparece. Vale na hora.
          </p>
        </div>
      </div>

      {/* os três modos: cada um com a prévia do Início (no tema em uso) e a lista do que aparece */}
      <div className="c-col" role="radiogroup" aria-label="Modo de jogo" style={{ gap: 10, position: 'relative' }}>
        {opcao(
          'zen',
          'Zen',
          'Só treino e grupo',
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
          </svg>,
          <>
            <Linha i={<OK />}>Treinos, grupo, desafio e dicas</Linha>
            <Linha i={<Olho />}>XP conta por trás, sem aparecer</Linha>
            <Linha i={<Gelo />}>Prazo dos prêmios físicos congelado</Linha>
            <Linha i={<Sino />}>Prêmio guardado? Um aviso só</Linha>
          </>,
          'Zen: só treino e grupo',
        )}
        {opcao(
          'leve',
          'Leve',
          'Sequência e figurinhas',
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.5c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
          </svg>,
          <>
            <Linha i={<OK />}>Sequência do grupo e figurinhas</Linha>
            <Linha i={<OK />}>Do passe, só os prêmios de verdade</Linha>
            {prox && (
              <span className="c-xs" style={{ alignSelf: 'flex-start', marginLeft: 21, padding: '4px 9px', borderRadius: 10, background: 'var(--c-card2)', lineHeight: 1.3, fontWeight: 500 }}>
                <span className="c-mute">Fala em treinos:</span> “{S.treinosParaXP(db, prox.faltam) === 1 ? 'falta só 1 treino' : `faltam uns ${S.treinosParaXP(db, prox.faltam)} treinos`} pra {(prox.rotulo || prox.nome).replace(/^Kit /, '')}”
              </span>
            )}
            <Linha i={<Olho />}>Sem número de XP, nível ou pódio</Linha>
          </>,
          'Leve: sequência e figurinhas',
        )}
        {opcao(
          'completo',
          'Completo',
          'XP, passe e pódio',
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z" />
            <path d="M8.5 13.5L12 10l3.5 3.5" />
          </svg>,
          <>
            <Linha i={<OK />}>XP e passe: nível {lp.nivel} de 50</Linha>
            <Linha i={<OK />}>Missões e a trilha inteira</Linha>
            <Linha i={<OK />}>Pódio de presença do mês</Linha>
            {corridaVale && prev.total > 0 && (
              <span className="c-row c-xs c-wrap" style={{ gap: '4px 8px', marginTop: 1 }}>
                <span>{corridaVale}</span>
                <span className="c-xptag">+{prev.total} XP</span>
              </span>
            )}
          </>,
          'Completo, o padrão: XP, passe e pódio de presença',
        )}
      </div>

      {/* trocar não apaga nada */}
      <section className="c-card flat" aria-label="Trocar de modo não apaga nada" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '10px 14px' }}>
        {completo ? (
          <span className="c-lvl" role="img" aria-label={`Passe nível ${lp.nivel}`} style={{ '--s': '36px' } as CSSProperties}>
            <b>{lp.nivel}</b>
          </span>
        ) : (
          <span className="c-lico g" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
        )}
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-sm c-b">Trocar não apaga nada</span>
          <span className="c-xs c-mute">
            {completo ? (
              <>
                <b className="c-ta c-tn">{fmtNum(eu.xp)} XP</b> · passe no <b style={{ color: 'var(--c-text)' }}>{lp.nivel}</b> · álbum{' '}
                <b className="c-tn" style={{ color: 'var(--c-text)' }}>
                  {alb.ganhas}/{alb.total}
                </b>
                {seq ? (
                  <>
                    {' '}
                    · sequência de <b className="c-tf">{seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}</b>
                  </>
                ) : null}
                : tudo guardado
              </>
            ) : leve ? (
              <>
                Álbum <b className="c-tn" style={{ color: 'var(--c-text)' }}>{alb.ganhas}/{alb.total}</b>
                {seq ? (
                  <>
                    {' '}
                    · sequência de <b className="c-tf">{seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}</b>
                  </>
                ) : null}{' '}
                · os prêmios do passe: tudo guardado
              </>
            ) : (
              'O XP, as figurinhas e a sequência continuam contando por trás: tudo guardado pra quando você quiser ver.'
            )}
          </span>
        </span>
      </section>

      {/* pódio de presença: aparecer ou não (só no Completo) */}
      <div className="c-sec">
        <h2 className="c-st">Pódio de presença</h2>
        <span className="c-tag" style={{ height: 24 }}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z" />
          </svg>
          Só no Completo
        </span>
      </div>
      <section className="c-card" aria-label="Pódio de presença" style={{ gap: 6, padding: '14px 14px 4px' }}>
        {completo ? (
          <div className="c-row" style={{ gap: 14, alignItems: 'flex-end' }}>
            {ordem.length > 0 ? (
              <div className="c-pod c-f1" role="img" aria-label={`Quem mais apareceu em ${pod.mes}: ${linhasPod.map((l) => `${l.person.id === eu.id ? 'você' : l.person.nome} ${l.treinos} treinos`).join(', ')}`} style={{ gap: 6 }}>
                {ordem.map((l) => {
                  const n = lugar(l)
                  const souEu = l.person.id === eu.id
                  return (
                    <div key={l.person.id} style={{ gap: 4 }}>
                      <div style={{ position: 'relative' }}>
                        <img className={`c-av s ${souEu ? 'me' : 'g'}`} src={l.person.foto} alt="" />
                        <span className="c-badge" style={{ minWidth: 20, height: 20, right: -8, bottom: -4 }}>
                          {n}º
                        </span>
                      </div>
                      <div className={`c-step p${n}${souEu ? ' me' : ''}`} style={{ minHeight: 0, padding: n === 1 ? '12px 4px 6px' : n === 2 ? '7px 4px 6px' : '4px 4px 6px' }}>
                        <b style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>{l.treinos}</b>
                        {souEu ? (
                          <span className="c-ta" style={{ fontWeight: 700 }}>
                            Você
                          </span>
                        ) : (
                          <span>{l.person.nome}</span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="c-sm c-mute c-f1">Ninguém treinou ainda esse mês. O primeiro treino já abre o pódio.</p>
            )}
            <div className="c-col" style={{ width: 112, gap: 4, paddingBottom: 4 }}>
              <span className="c-sm c-b" style={{ lineHeight: 1.25 }}>
                Só presença conta
              </span>
              <span className="c-xs c-mute" style={{ lineHeight: 1.35 }}>
                Treinos de {pod.mes}. Nunca ritmo, km ou peso.
              </span>
            </div>
          </div>
        ) : (
          <p className="c-sm c-mute" style={{ padding: '2px 0 6px' }}>
            No {NOME_MODO[modo]} o pódio não aparece pra você. A chave abaixo diz se o grupo te vê nele quando estiver no Completo.
          </p>
        )}
        {completo && !s.mostrarNoPodio && (
          <p className="c-xs c-mute" style={{ marginTop: 4 }}>
            O grupo não te vê no pódio. Pra você, seus {meuTotal} treinos de {pod.mes} continuam contando.
          </p>
        )}
        <hr className="c-hr" style={{ marginTop: 8 }} />
        <div className="c-row" style={{ gap: 12, minHeight: 52 }}>
          <span className="c-lico g" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 20v-6h6v6M9 20V8h6v12M15 20v-9h6v9M2 20h20" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Aparecer no pódio</span>
            <span className="c-xs c-mute">Fora dele, tudo conta igual</span>
          </span>
          <button type="button" className={`c-sw${s.mostrarNoPodio ? ' on' : ''}`} aria-pressed={s.mostrarNoPodio} aria-label="Aparecer no pódio de presença do grupo" onClick={() => chave('mostrarNoPodio', ['Você aparece no pódio de presença', 'Você saiu do pódio: pro grupo, seu nome não aparece'])} />
        </div>
      </section>

      {/* passe: grátis em cima, régua no meio, Premium embaixo; e a opção de esconder as prévias Premium */}
      <div className="c-sec">
        <h2 className="c-st">Passe da temporada</h2>
        {!zen && (
          <Link className="c-lk" href={R.passe}>
            Ver passe
            <Seta />
          </Link>
        )}
      </div>
      <section className="c-card" aria-label="Passe da temporada e prévias Premium" style={{ gap: 10, padding: '14px 14px 10px' }}>
        {zen ? (
          <p className="c-sm c-mute">No Zen o passe fica escondido e o XP conta por trás. Os prêmios que você ganhar ficam guardados e chega um aviso só.</p>
        ) : (
          <>
            <div className="c-row c-sb c-xs" style={{ gap: 8, marginBottom: -2 }}>
              <span>
                {completo ? <b className="c-tn">Nível {lp.nivel}</b> : <b>Seu lugar na trilha</b>}
                <span className="c-mute"> {completo ? 'de 50 · ' : '· '}Temporada {S.temporadaAgora(db).temporada.numero}</span>
              </span>
              {prox && (
                <span className="c-ta c-b c-tn">
                  {completo ? `faltam ${fmtNum(prox.faltam)} XP pro ${prox.nivel}` : S.treinosParaXP(db, prox.faltam) === 1 ? 'falta só 1 treino' : `faltam uns ${S.treinosParaXP(db, prox.faltam)} treinos`}
                </span>
              )}
            </div>
            <TrechoPasse db={db} nivel={lp.nivel} numeros={completo} premium={premium} comPremium={!s.ocultarPreviasPremium || premium} />
            <p className="c-row c-xs c-mute" style={{ gap: 7, marginTop: -2, alignItems: 'flex-start', lineHeight: 1.35 }}>
              <span aria-hidden="true" style={{ width: 16, height: 16, flex: 'none', borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <span>
                {(() => {
                  if (premium) return 'Você tem o Premium. O XP é igual pra todo mundo.'
                  if (s.ocultarPreviasPremium) return 'Prévias Premium ocultas: a faixa de baixo do Passe some. O XP é igual pra todo mundo.'
                  const ini = Math.max(1, Math.min(46, lp.nivel - 2))
                  const alc = db.rewards.filter((r) => r.faixa === 'premium' && r.estado === 'alcancado' && r.nivel >= ini && r.nivel < ini + 5).map((r) => r.nivel)
                  if (!alc.length) return 'A faixa de baixo é do Premium. O XP é igual pra todo mundo.'
                  return `${completo ? `No ${alc.join(' e no ')}` : 'Na faixa de baixo'}: alcançado · disponível no Premium. O XP é igual pra todo mundo.`
                })()}
              </span>
            </p>
          </>
        )}
        <hr className="c-hr" style={{ marginTop: 4 }} />
        <div className="c-row" style={{ gap: 12, minHeight: 56, marginBottom: -4 }}>
          <span className="c-lico" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Ocultar prévias Premium</span>
            <span className="c-xs c-mute">A faixa de baixo do Passe some</span>
          </span>
          <button
            type="button"
            className={`c-sw${s.ocultarPreviasPremium ? ' on' : ''}`}
            aria-pressed={!!s.ocultarPreviasPremium}
            aria-label="Ocultar prévias Premium no passe"
            onClick={() => chave('ocultarPreviasPremium', ['Prévias Premium ocultas no passe e na personalização', 'Prévias Premium aparecem de novo'])}
          />
        </div>
      </section>

      {/* sons e vibração das conquistas */}
      <div className="c-sec">
        <h2 className="c-st">Sons e vibração</h2>
        <span className="c-xs c-mute">{ligados} de 2 {ligados === 1 ? 'ligado' : 'ligados'}</span>
      </div>
      <section className="c-list" aria-label="Sons e vibração das conquistas">
        <div className="c-li" style={{ minHeight: 60, cursor: 'default' }}>
          <span className="c-lico" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {s.sons ? (
                <>
                  <path d="M4 9h4l5-4v14l-5-4H4z" />
                  <path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11" />
                </>
              ) : (
                <>
                  <path d="M4 9h4l5-4v14l-5-4H4z" />
                  <path d="M17 9.5l4.5 5M21.5 9.5l-4.5 5" />
                </>
              )}
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: s.sons ? 2 : 4, alignItems: 'flex-start' }}>
            <span className="c-b">Som de conquista</span>
            {!s.sons ? (
              <span className="c-custom" style={{ height: 20 }}>
                Personalizado
              </span>
            ) : (
              <span className="c-xs c-mute">Curtinho, quando sobe de nível ou ganha figurinha</span>
            )}
          </span>
          <button type="button" className="c-lk" aria-label="Ouvir o som de conquista" onClick={ouvir} style={{ padding: '0 6px' }}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5l11 7-11 7z" />
            </svg>
            Ouvir
          </button>
          <button type="button" className={`c-sw${s.sons ? ' on' : ''}`} aria-pressed={s.sons} aria-label="Som de conquista" onClick={() => chave('sons', ['Som de conquista ligado', 'Som de conquista desligado'])} />
        </div>
        <div className="c-li" style={{ minHeight: 60, cursor: 'default' }}>
          <span className="c-lico" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="8" y="4" width="8" height="16" rx="2" />
              <path d="M4.5 8v8M19.5 8v8M2 10.5v3M22 10.5v3" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: s.vibracao ? 2 : 4, alignItems: 'flex-start' }}>
            <span className="c-b">Vibração de conquista</span>
            {!s.vibracao ? (
              <span className="c-custom" style={{ height: 20 }}>
                Personalizado
              </span>
            ) : (
              <span className="c-xs c-mute">Leve, e nunca durante o treino</span>
            )}
          </span>
          <button type="button" className={`c-sw${s.vibracao ? ' on' : ''}`} aria-pressed={s.vibracao} aria-label="Vibração de conquista" onClick={() => chave('vibracao', ['Vibração de conquista ligada', 'Vibração de conquista desligada'])} />
        </div>
      </section>
      {/* mais sobre o jogo; o resto dos ajustes mora em Configurações */}
      <div className="c-row c-sb c-wrap" style={{ marginTop: -6, columnGap: 12 }}>
        <Link className="c-lk" href={R.missoes}>
          Como o XP é contado
          <Seta />
        </Link>
        <Link className="c-lk" href={R.config}>
          Privacidade e avisos
          <Seta />
        </Link>
      </div>

      {/* voltar ao padrão */}
      <button type="button" className="c-btn ln in sm" style={{ gap: 8 }} onClick={padrao}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        Voltar ao padrão
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6 }}>
        Completo, com som e vibração. Treinos e XP não mudam.
      </p>
    </Screen>
  )
}
