'use client'
// CPremiumLiberado · /premium/liberado — o que a compra liberou de verdade (os cadeados abertos da faixa Premium),
// a régua do nível (o XP não muda), "Resgatar tudo" um por um a cada 250 ms, o que chega e quando, e o Vale Profissional.
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Screen, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtNum, levelProgress, ms, openReward, passLevel } from '@/lib/economy'
import type { DB, Reward } from '@/lib/types'
import { ModoGate } from '../_components/Gate'
import { encontroDeRetirada } from '@/app/passe/resgate/_lib/resgate'
import { ArteDourada, IconeLinha, SvgCadeado, SvgCheck, SvgEstrela } from '../_components/arte'
import { abrirItem, aspas, dataCurta, detalhePremio, diaSemanaCurto, diasAte, liberadosDaCompra, nomePremio, simular, temUso, usarPremio } from '../_lib/premio'

const reais = (v: number) => v.toFixed(2).replace('.', ',')
const fechar = (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)
const chev = (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)

/** "Tema Brasa, 8 figurinhas Ouro, molduras Largada dourada e Chama Dourada, título, ícone e paleta dourados, adesivos animados e cartão do treino dourado" */
function fraseDigitais(db: DB, lista: Reward[]) {
  const de = (t: string) => lista.filter((r) => r.tipo === t)
  const partes: string[] = []
  for (const r of de('tema')) partes.push(`Tema ${db.themes.find((t) => r.refs.includes(`theme:${t.id}`))?.nome ?? ''}`)
  if (de('figurinha-ouro').length) partes.push(`${de('figurinha-ouro').length} ${de('figurinha-ouro').length === 1 ? 'figurinha Ouro' : 'figurinhas Ouro'}`)
  const mold = de('moldura').map((r) => db.frames.find((f) => r.refs.includes(`frame:${f.id}`))?.nome ?? '').filter(Boolean)
  if (mold.length) partes.push(`${mold.length > 1 ? 'molduras' : 'moldura'} ${mold.length > 1 ? `${mold.slice(0, -1).join(', ')} e ${mold[mold.length - 1]}` : mold[0]}`)
  if (de('titulo').length) partes.push(de('titulo').length > 1 ? 'títulos' : 'título')
  if (de('icone').length) partes.push('ícone e paleta dourados')
  if (de('adesivos').length) partes.push('adesivos animados')
  if (de('cartao').length) partes.push('cartão do treino dourado')
  if (de('fechamento').length) partes.push('cartão Fechei a T1 dourado')
  return partes.length <= 1 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`
}

const tipoTxt = (r: Reward) => (r.tipo === 'fisico' ? 'Físico' : r.tipo === 'servico' ? 'Serviço' : 'Digital')

export default function PremiumLiberadoPage() {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const toast = useToast()
  const [abrindo, setAbrindo] = useState<{ fila: string[]; feitos: number } | null>(null)
  const [detalhe, setDetalhe] = useState<string | null>(null)
  const [recemAbertos, setRecemAbertos] = useState<string[]>([])
  const timer = useRef<number | null>(null)

  const p = S.passe(db)
  const compra = p.premium
  const T = p.temporada
  const lista = liberadosDaCompra(db, compra)
  const prontos = lista.filter((r) => r.estado === 'pronto')

  // "Resgatar tudo": abre um por um, a cada 250 ms, com vibração leve (para se sair da tela)
  useEffect(() => {
    if (!abrindo) return
    if (abrindo.feitos >= abrindo.fila.length) {
      toast(<>{abrindo.fila.length} prêmios abertos. Tão no seu Perfil e em Personalizar</>)
      setAbrindo(null)
      return
    }
    timer.current = window.setTimeout(() => {
      const id = abrindo.fila[abrindo.feitos]
      update((d) => {
        let guarda = 0
        while (d.rewards.find((x) => x.id === id)?.estado === 'pronto' && guarda++ < 4) openReward(d, id)
      })
      if (db.settings.vibracao && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10)
      setRecemAbertos((a) => [...a, id])
      setAbrindo((x) => (x ? { ...x, feitos: x.feitos + 1 } : x))
    }, 250)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [abrindo, update, toast, db.settings.vibracao])

  if (!modo.completo) {
    return <ModoGate label="Premium" titulo="Premium liberado" voltar={R.passe} voltarLabel="Voltar pro Passe" texto="O Premium aparece só no modo Completo. Os prêmios que ele liberou continuam na sua conta." />
  }

  if (!compra) {
    const ultima = [...db.purchases].sort((a, b) => ms(b.em) - ms(a.em))[0]
    return (
      <Screen nav={false} padTop={24}>
        <div className="c-row c-sb" style={{ minHeight: 44 }}>
          <span className="c-lbl">Premium · Temporada {T.numero}</span>
          <Link className="c-icobtn sm" href={R.passe} aria-label="Fechar e ir pro Passe da temporada">
            {fechar}
          </Link>
        </div>
        <section className="c-card" style={{ gap: 8 }}>
          <h1 className="c-d c-h2">{!ultima ? 'Nada liberado ainda' : ultima.status === 'ativa' ? 'Seu Premium acabou com a temporada' : 'Seu Premium foi cancelado'}</h1>
          <p className="c-sm c-mute">
            {!ultima
              ? 'Aqui aparece o que o Premium libera, depois da compra. Seu XP e seu nível são os mesmos com ou sem Premium.'
              : ultima.status === 'ativa'
                ? `O ${ultima.nome} valeu até ${dataCurta(db, ultima.valeAte)}. O que você abriu fica na conta pra sempre.`
                : `O ${ultima.nome} saiu em simulação de estorno. O que você não retirou voltou pra “Alcançado”. Seu XP e seu nível não mudaram.`}
          </p>
        </section>
        <div className="c-col c-mta" style={{ gap: 10 }}>
          <Link className="c-btn" href={R.premium}>
            Ver o Premium
          </Link>
          <Link className="c-btn sec" href={R.passe}>
            Voltar pro Passe
          </Link>
        </div>
      </Screen>
    )
  }

  const lp = levelProgress(S.me(db).xp)
  const eu = S.me(db)
  const proxPremium = db.rewards.filter((r) => r.faixa === 'premium' && r.estado === 'bloqueado' && r.marco).sort((a, b) => a.nivel - b.nivel)[0]
  const proxMarco = S.nextMilestone(db)
  const fisicos = lista.filter((r) => r.tipo === 'fisico')
  const servicos = lista.filter((r) => r.tipo === 'servico')
  const digitais = lista.filter((r) => r.digital)
  const digProntos = digitais.filter((r) => r.estado === 'pronto').length
  const fisicosEm = compra.fisicosAPartirDe
  const vale = db.coupons.find((c) => c.tipo === 'vale' && !c.usado)
  const ultimoAbrindo = !abrindo && prontos.length ? prontos[prontos.length - 1].id : abrindo ? abrindo.fila[abrindo.feitos] : null
  const linhas: Reward[][] = []
  for (let i = 0; i < lista.length; i += 6) linhas.push(lista.slice(i, i + 6))
  // quem recebe a turma no encontro da retirada (os anfitriões do próximo encontro com tenda)
  const encRet = encontroDeRetirada(db, fisicosEm) ?? db.events.find((e) => e.tipo === 'encontro') ?? null
  const anfitrioesIds = encRet?.anfitrioes ?? []
  const anfitrioes = anfitrioesIds.map((id) => S.pessoa(db, id)).filter(Boolean)
  const nomesAnfitrioes = S.juntarNomes(db, anfitrioesIds, false)
  const det = detalhe ? db.rewards.find((r) => r.id === detalhe) ?? null : null

  const resgatarTudo = () => {
    const fila = prontos.filter((r) => r.digital).map((r) => r.id)
    if (!fila.length) return
    setRecemAbertos([])
    setAbrindo({ fila, feitos: 0 })
  }

  const tituloCompra = compra.plano === 'passe' ? `Passe Premium T${T.numero} · ${T.nome}` : compra.nome
  const validade = compra.renova ? `Renova em ${dataCurta(db, compra.valeAte)} · com aviso antes` : `Vale até ${diaSemanaCurto(compra.valeAte)} · faltam ${Math.max(0, diasAte(db, compra.valeAte))} dias`

  return (
    <Screen nav={false} padTop={24} style={{ gap: 12 }}>
      {/* topo: a compra deu certo (sem barra inferior). O X fecha e vai pro Passe */}
      <div className="c-row c-sb" style={{ minHeight: 44 }}>
        <span className="c-tag" role="status" style={{ height: 30, padding: '0 12px 0 9px', gap: 6 }}>
          <span className="c-tsel" style={{ display: 'flex' }}>
            <SvgCheck size={14} sw={3} />
          </span>
          Compra confirmada · R$ {reais(compra.preco)}
        </span>
        <Link className="c-icobtn sm" href={R.passe} aria-label="Fechar e ir pro Passe da temporada">
          {fechar}
        </Link>
      </div>

      {/* 1. o que você comprou: o ingresso dourado, o título e a validade (data como informação) */}
      <section className="c-row" aria-labelledby="pl-t" style={{ position: 'relative', gap: 16, alignItems: 'center', marginTop: -2 }}>
        <span aria-hidden="true" style={{ position: 'relative', display: 'block', flex: 'none', width: 56, height: 76, transform: 'rotate(calc(-5deg * var(--c-tilt)))' }}>
          <span className="c-scope t-dourada a-ouro" style={{ position: 'absolute', inset: 0, display: 'block', borderRadius: 12, overflow: 'hidden', border: '2px solid var(--c-acc)', boxShadow: '0 8px 18px rgba(0,0,0,.35)' }}>
            <img src="/fotos/hero.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '42% 30%', display: 'block' }} />
            <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.05) 0%, rgba(0,0,0,.35) 45%, rgba(0,0,0,.88) 100%)' }} />
            <i style={{ position: 'absolute', left: 6, right: 6, top: '56%', borderTop: '1.5px dashed rgba(255,255,255,.55)' }} />
            <span className="c-col c-ctr" style={{ position: 'absolute', left: 0, right: 0, bottom: 7, gap: 2, color: '#FFFFFF', textAlign: 'center' }}>
              <b className="c-d" style={{ fontSize: 'calc(26px * var(--c-dz))', lineHeight: 0.9, color: 'var(--c-acc)' }}>
                {compra.plano === 'digital' ? 'D' : `T${T.numero}`}
              </b>
              <span style={{ font: '700 11px/1 var(--c-font)', letterSpacing: 0.2 }}>{compra.plano === 'digital' ? 'Digital' : T.nome}</span>
            </span>
          </span>
          <span className="c-ctr" style={{ position: 'absolute', right: -8, top: -8, display: 'flex', width: 26, height: 26, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', boxShadow: '0 0 0 2px var(--c-bg)' }}>
            <SvgCheck size={14} sw={3.4} />
          </span>
        </span>
        <div className="c-col c-f1" style={{ position: 'relative', gap: 4 }}>
          <span className="c-lbl">{tituloCompra}</span>
          <h1 id="pl-t" className="c-d c-h1">
            Premium liberado
          </h1>
          <span className="c-sm c-mute">{validade}</span>
        </div>
        <svg aria-hidden="true" width="44" height="104" viewBox="0 0 44 104" style={{ position: 'absolute', right: -16, top: -14, pointerEvents: 'none' }}>
          <rect x="14" y="2" width="6" height="13" rx="2" transform="rotate(24 17 8)" style={{ fill: 'var(--c-acc)' }} />
          <circle cx="30" cy="20" r="2.6" style={{ fill: 'var(--c-grp)' }} />
          <path d="M9 26c.5 3.6 2.2 5.3 5.8 5.8-3.6.5-5.3 2.2-5.8 5.8-.5-3.6-2.2-5.3-5.8-5.8 3.6-.5 5.3-2.2 5.8-5.8z" style={{ fill: 'var(--c-text)' }} />
          <rect x="22" y="44" width="5" height="12" rx="2" transform="rotate(-36 24 50)" style={{ fill: 'var(--c-fire)' }} />
          <circle cx="12" cy="66" r="2.2" style={{ fill: 'var(--c-acc)' }} />
          <rect x="20" y="80" width="5" height="10" rx="2" transform="rotate(18 22 85)" style={{ fill: 'var(--c-grp)' }} />
        </svg>
      </section>

      {/* 2. o pico: a faixa Premium liberada, dobrada em linhas de 6, com a régua embaixo de cada prêmio */}
      <section className="c-card hi" aria-labelledby="cascata-t" style={{ gap: 12 }}>
        <div className="c-col" style={{ gap: 3 }}>
          <h2 id="cascata-t" className="c-d c-h2" style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            Liberou{' '}
            <span className="c-num c-ta" style={{ fontSize: 'calc(48px * var(--c-dz) * var(--c-fs))', lineHeight: 0.8 }}>
              {lista.length}
            </span>{' '}
            {lista.length === 1 ? 'prêmio' : 'prêmios'}
          </h2>
          <p className="c-xs c-mute">
            Do 1 ao {p.nivel}, {prontos.length ? (abrindo ? `abrindo ${abrindo.feitos + 1} de ${abrindo.fila.length}…` : 'abertos em sequência. O último tá abrindo.') : fisicos.length + servicos.length ? 'digitais abertos; físicos e serviço esperando por você.' : 'todos abertos.'}
          </p>
        </div>
        <div className="c-col" role="group" aria-label={`Faixa Premium, níveis 1 a ${p.nivel}: ${lista.length} prêmios, todos liberados`} style={{ gap: 6 }}>
          {linhas.map((linha, li) => {
            const unica = linhas.length === 1
            const primeira = li === 0
            const ultima = li === linhas.length - 1
            const n = linha.length
            const regua: CSSProperties = {
              position: 'absolute',
              top: 55,
              height: 4,
              borderRadius: 2,
              background: 'var(--c-acc)',
              left: primeira ? 'calc(100% / 12)' : 'calc(var(--c-pad) * -1)',
              right: ultima ? `calc(100% - (100% / 6) * ${n} + (100% / 12))` : 'calc(var(--c-pad) * -1)',
            }
            if (unica) regua.right = `calc(100% - (100% / 6) * ${n} + (100% / 12))`
            return (
              <div key={li} style={{ position: 'relative' }}>
                <i aria-hidden="true" style={regua} />
                <ol style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6, margin: 0, padding: 0, listStyle: 'none' }}>
                  {linha.map((r) => {
                    const pronto = r.estado === 'pronto'
                    const abrindoEste = r.id === ultimoAbrindo
                    const aberto = !pronto
                    return (
                      <li key={r.id} style={{ display: 'flex', minWidth: 0 }}>
                        <button
                          type="button"
                          onClick={() => setDetalhe(r.id)}
                          aria-haspopup="dialog"
                          aria-label={`Nível ${r.nivel}${r.marco ? ', marco' : ''}. Premium: ${aspas(r.nome)}. ${tipoTxt(r)}, liberado, ${r.tipo === 'fisico' ? (r.estado === 'retirado' ? 'retirado' : `retira a partir de ${diaSemanaCurto(r.retirarAPartirDe ?? fisicosEm ?? db.clock)}`) : r.tipo === 'servico' ? (r.estado === 'ativado' ? 'ativado' : 'cupom pronto') : pronto ? (abrindoEste ? 'abrindo agora' : 'pronto pra abrir') : 'aberto'}.`}
                          style={{ width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: 0, border: 0, background: 'none', cursor: 'pointer', color: 'inherit' }}
                        >
                          <span style={{ position: 'relative', display: 'flex', width: '100%' }}>
                            <span style={{ position: 'relative', flex: 1, minWidth: 0, display: 'flex', borderRadius: 11, boxShadow: recemAbertos.includes(r.id) ? '0 0 0 2px var(--c-sel)' : abrindoEste ? '0 0 0 3px var(--c-acc-soft), 0 0 calc(22px * var(--c-glow)) color-mix(in srgb, var(--c-acc) calc(55% * var(--c-glow)), transparent)' : undefined, transition: 'box-shadow .2s' }}>
                              <ArteDourada db={db} r={r} h={40} destaque={abrindoEste && !recemAbertos.includes(r.id)} />
                            </span>
                            <span aria-hidden="true" style={{ position: 'absolute', right: abrindoEste ? -7 : -5, bottom: abrindoEste ? -8 : -6, zIndex: 2, display: 'flex', borderRadius: '50%', boxShadow: '0 0 0 2px var(--c-card)' }}>
                              {aberto && r.tipo !== 'fisico' && r.tipo !== 'servico' ? (
                                <span className="c-ctr" style={{ display: 'flex', width: 19, height: 19, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)' }}>
                                  <SvgCheck size={11} sw={3.4} />
                                </span>
                              ) : (
                                <span className="c-scope t-brasa a-laranja c-ctr" style={{ position: 'relative', display: 'flex', width: abrindoEste ? 24 : 19, height: abrindoEste ? 24 : 19, borderRadius: '50%', background: 'var(--c-grp)', color: 'var(--c-grp-ink)' }}>
                                  {abrindoEste && (
                                    <svg aria-hidden="true" width="42" height="42" viewBox="0 0 42 42" fill="none" stroke="var(--c-grp)" strokeWidth="2.2" strokeLinecap="round" style={{ position: 'absolute', left: -9, top: -9 }}>
                                      <path d="M21 1.5v4.5M35 7l-3.2 3.2M40.5 21H36" />
                                    </svg>
                                  )}
                                  <SvgCadeado size={abrindoEste ? 15 : 11} aberto abrindo={abrindoEste} sw={abrindoEste ? 2.6 : 3} />
                                </span>
                              )}
                            </span>
                          </span>
                          <span className="c-ctr" style={{ display: 'flex', height: 24, alignItems: 'center' }}>
                            {r.marco ? (
                              <span className="c-lvl sm" style={{ ['--s' as string]: 'calc(23px * var(--c-fs))' } as CSSProperties}>
                                <b style={{ fontSize: 'calc(12px * var(--c-fs))' }}>{r.nivel}</b>
                              </span>
                            ) : (
                              <span className="c-ctr" style={{ display: 'flex', width: 'calc(23px * var(--c-fs))', height: 'calc(23px * var(--c-fs))', borderRadius: '50%', background: 'var(--c-acc)', color: 'var(--c-acc-ink)', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)', fontVariantNumeric: 'tabular-nums', alignItems: 'center', justifyContent: 'center' }}>
                                {r.nivel}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )
          })}
        </div>

        {/* a régua continua: você no nível atual, a barra do nível e o próximo marco (o XP não mudou) */}
        {lp.nivel < 50 && (
          <>
            <div className="c-row" style={{ gap: 12, paddingTop: 12, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <span style={{ position: 'relative', display: 'flex', flex: 'none' }}>
                <img className="c-av a" src={eu.foto} alt={`Você, ${eu.nome}`} style={{ width: 40, height: 40, borderWidth: 3 }} />
                <span className="c-badge" style={{ right: -10, bottom: -6, background: 'var(--c-acc)', color: 'var(--c-acc-ink)', borderColor: 'var(--c-card)' }}>
                  {lp.nivel}
                </span>
              </span>
              <div className="c-col c-f1" style={{ gap: 6, paddingLeft: 4 }}>
                <div className="c-row" style={{ gap: 8 }}>
                  <div className="c-xp c-f1" role="img" aria-label={`Nível ${lp.nivel}: ${lp.feito} de ${lp.total} XP, faltam ${lp.faltam} pro ${lp.nivel + 1}`}>
                    <i style={{ width: `${Math.max(6, lp.pct)}%` }} />
                    <u />
                  </div>
                  <span className="c-ta" style={{ display: 'flex' }}>
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </span>
                  <span className="c-ctr" aria-hidden="true" style={{ position: 'relative', width: 30, height: 33, flex: 'none', display: 'flex' }}>
                    <svg aria-hidden="true" width="30" height="33" viewBox="0 0 32 35" style={{ position: 'absolute', inset: 0 }}>
                      <path d="M16 1.5l14 8v16l-14 8-14-8v-16z" fill="var(--c-card)" stroke="var(--c-acc)" strokeWidth="2" strokeDasharray="4 3" />
                    </svg>
                    <b className="c-num" style={{ position: 'relative', fontSize: 'calc(13px * var(--c-fs))', color: 'var(--c-acc-t)' }}>
                      {lp.nivel + 1}
                    </b>
                  </span>
                </div>
                <span className="c-xs c-tn">
                  <b>{fmtNum(lp.feito)}</b>
                  <span className="c-mute">
                    {' '}
                    / {fmtNum(lp.total)} XP · faltam {fmtNum(lp.faltam)} pro {lp.nivel + 1}
                    {proxMarco && proxMarco.nivel === lp.nivel + 1 ? ` ★ ${(passLevel(proxMarco.nivel).gratis.rotulo ?? '').replace(/(^|\s)\S/g, (c) => c.toUpperCase())}` : ''}
                  </span>
                </span>
              </div>
            </div>
            {proxPremium && (
              <p className="c-row c-xs" style={{ gap: 8, alignItems: 'flex-start', marginTop: -6 }}>
                <span className="c-ta" style={{ display: 'flex', marginTop: 1 }}>
                  <SvgEstrela size={14} />
                </span>
                <span>
                  No {proxPremium.nivel} sai também {proxPremium.tipo === 'tema' ? 'o ' : ''}
                  <b>{proxPremium.tipo === 'tema' ? `tema ${db.themes.find((t) => proxPremium.refs.includes(`theme:${t.id}`))?.nome ?? ''}` : nomePremio(db, proxPremium)}</b>.
                </span>
              </p>
            )}
          </>
        )}
      </section>

      {/* 3. a frase honesta e a ação: abrir os digitais um por um, ou deixar pra depois no Passe */}
      <p className="c-row c-sm" style={{ gap: 10, alignItems: 'center' }}>
        <span className="c-lico a" aria-hidden="true" style={{ width: 34, height: 34 }}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
            <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />
          </svg>
        </span>
        <span className="c-f1">
          <b>Seu XP e seu nível não mudam:</b> o Premium só acrescenta prêmios.
        </span>
      </p>
      <div className="c-col" style={{ gap: 10, marginTop: -2 }}>
        {digProntos > 0 || abrindo ? (
          <button type="button" className="c-btn xl" onClick={resgatarTudo} disabled={!!abrindo} aria-label={`Resgatar tudo: abre os ${digProntos} prêmios digitais, um por um`}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 2.5c.7 5 2.5 6.8 7.5 7.5-5 .7-6.8 2.5-7.5 7.5-.7-5-2.5-6.8-7.5-7.5 5-.7 6.8-2.5 7.5-7.5z" />
              <path d="M18.5 14.5c.3 2.2 1.1 3 3.3 3.3-2.2.3-3 1.1-3.3 3.3-.3-2.2-1.1-3-3.3-3.3 2.2-.3 3-1.1 3.3-3.3z" />
            </svg>
            {abrindo ? `Abrindo ${Math.min(abrindo.feitos + 1, abrindo.fila.length)} de ${abrindo.fila.length}…` : `Resgatar tudo (${digProntos})`}
          </button>
        ) : (
          <Link className="c-btn xl" href={R.personalizar}>
            Usar os prêmios
          </Link>
        )}
        <Link className="c-btn sec sm" href={R.passe} aria-label={digProntos ? 'Depois: os prêmios ficam prontos pra abrir no Passe' : 'Ir pro Passe'}>
          {digProntos ? 'Depois' : 'Ver no Passe'}
        </Link>
      </div>

      {/* 4. o que chega e quando */}
      <section className="c-card" aria-label="O que chega e quando" style={{ gap: 12 }}>
        {digitais.length > 0 && (
          <div className="c-col" style={{ gap: 6 }}>
            <div className="c-row c-sb" style={{ gap: 8 }}>
              <span className="c-row" style={{ gap: 10 }}>
                <span className="c-lico a" aria-hidden="true" style={{ width: 26, height: 26 }}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />
                  </svg>
                </span>
                <b className="c-sm">Digitais, na hora</b>
              </span>
              <span className={digProntos ? 'c-tag a' : 'c-tag sel'}>{digProntos ? `${digProntos} prontos pra abrir` : `${digitais.length} abertos`}</span>
            </div>
            <p className="c-xs c-mute" style={{ lineHeight: 1.4 }}>
              {fraseDigitais(db, digitais)}. No grupo não aparece selo de Premium.
            </p>
          </div>
        )}
        {fisicos.length > 0 && (
          <>
            <hr className="c-hr" />
            <div className="c-col" style={{ gap: 8 }}>
              <span className="c-row" style={{ gap: 10 }}>
                <span className="c-lico" aria-hidden="true" style={{ width: 26, height: 26, color: 'var(--c-text)' }}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                    <path d="M3.5 10h17M8 3v4M16 3v4" />
                  </svg>
                </span>
                <b className="c-sm">Físicos, a partir de {diaSemanaCurto(fisicosEm ?? db.clock)}</b>
              </span>
              {fisicos.map((r) => {
                const tr = S.premio(db, r.id)?.trava
                return (
                  <Link key={r.id} href={R.resgate(r.id)} className="c-row" style={{ gap: 10, alignItems: 'center', textDecoration: 'none', color: 'inherit', minHeight: 44, margin: '-2px 0' }}>
                    <span className="c-scope t-brasa a-laranja c-ctr" aria-hidden="true" style={{ display: 'flex', width: 40, height: 40, flex: 'none', borderRadius: 11, background: 'var(--c-card2)', color: 'var(--c-grp)', border: '1px solid var(--c-line2)' }}>
                      <IconeLinha nome={r.refs.includes('fisico:bone') ? 'bone' : 'pulseira'} size={28} sw={2.4} />
                    </span>
                    <span className="c-col c-f1" style={{ gap: 1 }}>
                      <b className="c-sm" style={{ lineHeight: 1.2 }}>
                        {nomePremio(db, r)}
                      </b>
                      <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
                        {r.estado === 'retirado' ? `retirado em ${dataCurta(db, r.retiradoEm ?? db.clock)}` : detalhePremio(db, r).replace(/^./, (c) => c.toLowerCase())}
                      </span>
                    </span>
                    {tr && (
                      <span className="c-row c-xs c-b" style={{ gap: 4, flex: 'none' }}>
                        {tr.feitos >= tr.precisa && (
                          <span className="c-tsel" style={{ display: 'flex' }}>
                            <SvgCheck size={13} sw={3.2} />
                          </span>
                        )}
                        {tr.feitos}/{tr.precisa} treinos
                      </span>
                    )}
                  </Link>
                )
              })}
              <Link className="c-row c-xs c-mute" href={R.resgate(fisicos[0].id)} aria-label={`Onde retirar: com documento com foto, num encontro TB3${nomesAnfitrioes ? `, com ${nomesAnfitrioes}` : ''}, ou num ponto parceiro. Antes vêm os 7 dias pra desistir pela loja`} style={{ gap: 10, alignItems: 'center', lineHeight: 1.4, textDecoration: 'none' }}>
                <span className="c-stk" aria-hidden="true" style={{ flex: 'none' }}>
                  {anfitrioes.map((x) => (
                    <img key={x!.id} className="c-av xs g" src={x!.foto} alt="" />
                  ))}
                </span>
                <span className="c-f1">
                  Retira com documento com foto num encontro TB3{nomesAnfitrioes ? <>, com <b style={{ color: 'var(--c-text)' }}>{nomesAnfitrioes}</b></> : null}, ou num parceiro. Antes, 7 dias pra desistir.
                </span>
                {chev}
              </Link>
            </div>
          </>
        )}
        {servicos.map((r) => (
          <div key={r.id} className="c-col" style={{ gap: 12 }}>
            <hr className="c-hr" />
            <div className="c-row" style={{ gap: 10, alignItems: 'center' }}>
              <span className="c-photo c-scope t-brasa a-laranja" aria-hidden="true" style={{ width: 40, height: 40, flex: 'none', borderRadius: 11, border: '2px solid var(--c-grp)', background: 'var(--c-card2)', ['--c-photo-ov' as string]: 'linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.8) 100%)' } as CSSProperties}>
                <img src="/fotos/academia.jpg" alt="" style={{ objectPosition: '60% 45%' }} />
                <span style={{ position: 'absolute', left: 0, right: 0, bottom: 4, textAlign: 'center', color: '#FFFFFF', font: '700 12px/1 var(--c-font)' }}>1 mês</span>
              </span>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <b className="c-sm" style={{ lineHeight: 1.2 }}>
                  1 mês na academia parceira
                </b>
                <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
                  {r.estado === 'ativado' && r.ativoAte ? `Ativo até ${diaSemanaCurto(r.ativoAte)}` : 'A semana grátis vira 1 mês · cupom na hora'}
                </span>
              </span>
              <Link className="c-btn sec sm in" href={R.resgate(r.id)} aria-label={r.estado === 'ativado' ? 'Ver o cupom do mês na academia' : 'Ativar o mês grátis na academia parceira'} style={{ padding: '0 14px' }}>
                {r.estado === 'ativado' ? 'Cupom' : 'Ativar'}
              </Link>
            </div>
          </div>
        ))}
      </section>

      {/* 5. o Vale Profissional da 1ª compra */}
      {vale && (
        <section className="c-col" aria-labelledby="vale-t" style={{ gap: 4, padding: '12px 14px 2px', borderRadius: 'var(--c-r)', background: 'var(--c-card-bg)', border: '1.5px dashed var(--c-acc-line)', boxShadow: 'var(--c-card-sh)' }}>
          <div className="c-row" style={{ gap: 12, alignItems: 'center' }}>
            <b className="c-num c-ta" style={{ fontSize: 'calc(34px * var(--c-dz) * var(--c-fs))' }}>
              {vale.valor ?? 'R$ 30'}
            </b>
            <span className="c-col c-f1" style={{ gap: 0, paddingLeft: 12, borderLeft: '1.5px dashed var(--c-acc-line)' }}>
              <span className="c-lbl" style={{ color: 'var(--c-text)' }}>
                Vale Profissional
              </span>
              <b id="vale-t" className="c-sm">
                Já é seu, da 1ª compra
              </b>
            </span>
          </div>
          <p className="c-xs" style={{ lineHeight: 1.4 }}>
            A TB3 paga {vale.valor ?? 'R$ 30'} da sua 1ª aula com professor parceiro de natação, corrida ou personal, com registro verificado. QR e código <b>{vale.codigo}</b>, de uso único, até {dataCurta(db, vale.validoAte)}.
          </p>
          <Link className="c-lk" href={R.profissionais} style={{ alignSelf: 'flex-start' }}>
            Ver professores
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        </section>
      )}

      {/* detalhe de um prêmio da faixa: abrir, usar, retirar ou ativar */}
      <Sheet
        open={!!det}
        onClose={() => setDetalhe(null)}
        eyebrow={det ? `Nível ${det.nivel} · Premium · ${tipoTxt(det)}` : ''}
        title={det ? nomePremio(db, det) : ''}
        footer={
          det ? (
            <>
              {det.estado === 'pronto' && (
                <button
                  type="button"
                  className="c-btn"
                  onClick={() => {
                    const res = simular(db, (d) => abrirItem(d, det.id, temUso(det) ? 'usar' : 'guardar'))
                    update((d) => {
                      abrirItem(d, det.id, temUso(det) ? 'usar' : 'guardar')
                    })
                    setRecemAbertos((a) => [...a, det.id])
                    toast(res.ok ? (res.msg ?? <><b>{nomePremio(db, det)}</b> aberto</>) : res.msg)
                    setDetalhe(null)
                  }}
                >
                  {temUso(det) ? 'Abrir e usar agora' : 'Abrir'}
                </button>
              )}
              {det.estado === 'ganho' && temUso(det) && (
                <button
                  type="button"
                  className="c-btn"
                  onClick={() => {
                    const msg = simular(db, (d) => usarPremio(d, d.rewards.find((x) => x.id === det.id)!))
                    update((d) => {
                      usarPremio(d, d.rewards.find((x) => x.id === det.id)!)
                    })
                    toast(msg ?? 'Pronto')
                    setDetalhe(null)
                  }}
                >
                  Usar agora
                </button>
              )}
              {(det.tipo === 'fisico' || det.tipo === 'servico') && (
                <Link className="c-btn" href={R.resgate(det.id)}>
                  {det.tipo === 'fisico' ? 'Ver onde retirar' : det.estado === 'ativado' ? 'Ver o cupom' : 'Ativar'}
                </Link>
              )}
              <button type="button" className="c-btn sec" onClick={() => setDetalhe(null)}>
                Fechar
              </button>
            </>
          ) : null
        }
      >
        {det && (
          <>
            <div style={{ display: 'flex', height: 88 }}>
              <ArteDourada db={db} r={det} h={88} fig={60} />
            </div>
            <p className="c-sm">{detalhePremio(db, det) || det.nome}</p>
            <p className="c-xs c-mute">
              {det.tipo === 'fisico'
                ? `Retira a partir de ${diaSemanaCurto(det.retirarAPartirDe ?? fisicosEm ?? db.clock)}, com documento com foto.`
                : det.tipo === 'servico'
                  ? 'Os dias começam quando você ativar. Cupom com QR, uso único.'
                  : det.estado === 'pronto'
                    ? 'Pronto pra abrir. Abre aqui ou no Passe, quando quiser.'
                    : `Aberto em ${dataCurta(db, det.abertoEm ?? db.clock)}. ${temUso(det) ? 'Dá pra trocar quando quiser em Personalizar.' : 'Tá no seu Perfil.'}`}
            </p>
          </>
        )}
      </Sheet>
    </Screen>
  )
}
