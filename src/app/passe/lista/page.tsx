'use client'
// /passe/lista (CPasseLista): a mesma trilha em blocos de 10, com a régua em pé à esquerda.
// Grátis em cima; Premium embaixo, quando tem. Cada nível abre a folha do nível (ou o resgate).
import Link from 'next/link'
import { useEffect, useState, type CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { fmtNum, levelForXP, levelProgress, passLevel, treinosParaXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import { Screen, ScreenSkeleton, TopBar, XPBar } from '@/components'
import { blocos, detalheCurto, estadoVista, linhaTemporada, MARCOS, nomeLongo, nomeMarco, premioDe, premiumAtivo, premiumRecolhido, semQuebra, unsTreinos } from '../nivel/_lib/passe'
import { HexNivel, Ic, PrizeArt, TagEstado } from '../nivel/_components/art'
import { SessaoAgora, ZenAviso } from '../nivel/_components/pecas'
import { marcarOrigemDoNivel } from '../nivel/_components/Trilha'
import { ExtraSheet } from '../nivel/_components/ExtraSheet'

const CHAVE_BLOCO = 'tb3-lista-bloco'

export default function ListaPage() {
  const { db, ready } = useDB()
  const eu = S.me(db)
  const nivel = levelForXP(eu.xp)
  const blocoDoNivel = Math.min(4, Math.floor((nivel - 1) / 10))
  const [bloco, setBloco] = useState<number | null>(null)

  // abre no bloco do seu nível (ou no que você deixou aberto, ou no ?bloco= da rota)
  useEffect(() => {
    let b: number | null = null
    try {
      const q = new URLSearchParams(window.location.search).get('bloco')
      if (q !== null && /^[0-5]$/.test(q)) b = Number(q)
      else {
        const s = window.sessionStorage.getItem(CHAVE_BLOCO)
        if (s !== null && /^[0-5]$/.test(s)) b = Number(s)
      }
    } catch {
      /* sem armazenamento */
    }
    setBloco(b)
  }, [])
  const atual = bloco ?? blocoDoNivel
  const escolher = (i: number) => {
    setBloco(i)
    try {
      window.sessionStorage.setItem(CHAVE_BLOCO, String(i))
    } catch {
      /* sem armazenamento */
    }
    const el = document.getElementById('bloco-t')
    el?.scrollIntoView({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  if (!ready) return <ScreenSkeleton nav="inicio" padTop={28} header="interna" />
  if (db.settings.modoJogo === 'zen') return <ZenAviso titulo="Passe em lista" back={R.passe} backLabel="Voltar pro Passe" />

  const leve = db.settings.modoJogo === 'leve'
  const prem = premiumAtivo(db)
  const semPremium = leve || (!!premiumRecolhido(db) && !prem)
  const tl = linhaTemporada(db)
  const p = S.passe(db)
  const lp = levelProgress(eu.xp)
  const bls = blocos(db)
  const b = bls[atual]
  const agora = S.treinoDeAgora(db)
  const ganho = agora ? S.previsaoXP(db, agora.session.id).total : 0
  const temEspera = bls.some((x) => x.esperando.length)

  const ant = atual > 0 ? bls[atual - 1] : null
  const prox = atual < 5 ? bls[atual + 1] : null
  const resumoBloco = (x: (typeof bls)[number]) => {
    if (x.extra) return leve ? `1 estrela a cada ${unsTreinos(treinosParaXP(db, 600))}` : '1 estrela a cada 600 XP'
    if (x.alcancados === 10) return '10 de 10 ganhos'
    if (x.alcancados > 0) return `${x.alcancados} de 10 alcançados`
    const f = Math.max(0, passLevel(x.de).xpAcumulado - eu.xp)
    return leve ? `${unsTreinos(treinosParaXP(db, f))} pro ${x.de}` : `faltam ${fmtNum(f)} pro ${x.de}`
  }

  return (
    <Screen nav="inicio" padTop={28}>
      <TopBar label={tl.label} title="Passe em lista" back={R.passe} backLabel="Voltar pro Passe" titleStyle={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }} />
      <div className="c-row" style={{ gap: 12, marginTop: -6 }}>
        <p className="c-sm c-mute c-f1">
          {!leve && (
            <>
              Nível <b style={{ color: 'var(--c-text)' }}>{nivel}</b> de 50 ·{' '}
            </>
          )}
          <b style={{ color: 'var(--c-text)' }}>{p.gratisGanhos}</b> {p.gratisGanhos === 1 ? 'prêmio grátis ganho' : 'prêmios grátis ganhos'}
        </p>
        <Link className="c-btn sec sm in" href={R.passe} style={{ padding: '0 14px', gap: 7 }}>
          <Ic.trilha />
          Ver na trilha
        </Link>
      </div>

      {/* blocos de 10 (controle segmentado): o mesmo desenho do mapa da temporada */}
      <div className="c-col" style={{ gap: 8 }}>
        <div className="c-row" role="tablist" aria-label="Blocos de 10 níveis da trilha" style={{ gap: 5, alignItems: 'stretch' }}>
          {bls.map((x) => {
            const on = x.idx === atual
            return (
              <button
                key={x.idx}
                type="button"
                role="tab"
                id={`tab-${x.idx}`}
                aria-controls="bloco-painel"
                className={['c-opt', on ? 'on' : ''].filter(Boolean).join(' ')}
                aria-selected={on}
                aria-label={on ? x.aria.replace(/^(Níveis \d+ a \d+)\./, '$1, aberto.') : x.aria}
                onClick={() => escolher(x.idx)}
                style={{ flex: 1, minWidth: 0, minHeight: 52, padding: '7px 3px 6px', flexDirection: 'column', gap: 5, borderRadius: 12, position: 'relative', ...(x.extra ? { borderStyle: 'dashed' } : null) }}
              >
                {x.extra ? (
                  <span className="c-tf" aria-hidden="true" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 1, height: 18 }}>
                    <Ic.estrela size={11} />
                    <Ic.estrela size={14} />
                    <Ic.estrela size={11} />
                  </span>
                ) : (
                  <span aria-hidden="true" style={{ display: 'flex', alignItems: 'flex-end', gap: 1.5, width: '100%', height: 18 }}>
                    {Array.from({ length: 10 }, (_, k) => {
                      const n = x.de + k
                      return <i key={n} style={{ flex: 1, height: n === nivel ? 18 : n % 5 === 0 ? 16 : 10, borderRadius: 2, background: n === nivel ? 'var(--c-text)' : n <= nivel ? 'var(--c-acc)' : 'var(--c-line2)' }} />
                    })}
                  </span>
                )}
                <span className="c-xs c-b c-tn" style={{ whiteSpace: 'nowrap', ...(on ? { color: 'var(--c-text)' } : null) }}>
                  {x.rotulo}
                </span>
                {x.esperando.length > 0 && <i aria-hidden="true" style={{ position: 'absolute', top: -4, right: -4, width: 12, height: 12, borderRadius: '50%', background: 'var(--c-sel)', boxShadow: '0 0 0 2px var(--c-bg)' }} />}
              </button>
            )
          })}
        </div>
        {temEspera && (
          <p className="c-row c-xs c-mute" style={{ gap: 7 }}>
            <i aria-hidden="true" style={{ width: 10, height: 10, flex: 'none', borderRadius: '50%', background: 'var(--c-sel)' }} />
            <span>Tem prêmio esperando por você ({verbosDaEspera(bls.flatMap((x) => x.esperando.map((r) => r.estado)))})</span>
          </p>
        )}
      </div>

      {/* o bloco aberto */}
      <section id="bloco-painel" className="c-col" role="tabpanel" aria-labelledby="bloco-t" style={{ gap: 10, scrollMarginTop: 12 }}>
        <div className="c-sec" style={{ marginBottom: 0 }}>
          <h2 id="bloco-t" className="c-st">
            {b.extra ? 'Trilha extra' : `Níveis ${b.de} a ${b.ate}`}
          </h2>
          <span className="c-xs c-mute">{b.extra ? `${eu.xp >= 9000 ? lp.estrelas : 0} de 5 estrelas` : b.alcancados ? `${b.alcancados} de 10 alcançados` : 'ainda não alcançados'}</span>
        </div>
        <p className="c-xs c-mute" style={{ marginTop: -6 }}>
          {b.extra ? `${leve ? `Depois do fim da trilha: 1 estrela a cada ${unsTreinos(treinosParaXP(db, 600))}` : 'Depois do 50: 1 estrela a cada 600 XP'}, igual pra todos. Cada estrela vira 1 Turbo de presente pra alguém do grupo.` : semPremium ? (leve ? 'Os prêmios grátis do bloco. Os Premium ficam no modo Completo.' : 'Os prêmios grátis do bloco. A faixa Premium está recolhida.') : 'Grátis em cima; Premium embaixo, quando tem. O XP é o total da temporada pra chegar no nível.'}
        </p>
        {b.extra ? <ListaExtra /> : <ListaBloco de={b.de} ate={b.ate} leve={leve} semPremium={semPremium} ganho={ganho} />}
      </section>

      {/* navegar entre blocos */}
      <div className="c-g2" style={{ marginTop: 2 }}>
        {ant ? (
          <button type="button" className="c-opt" aria-label={`Bloco anterior: ${ant.extra ? 'trilha extra' : `níveis ${ant.de} a ${ant.ate}`}, ${resumoBloco(ant)}${ant.esperando.length ? '. Tem prêmio esperando por você' : ''}`} onClick={() => escolher(ant.idx)} style={{ justifyContent: 'flex-start', textAlign: 'left', minHeight: 56, padding: '0 12px', gap: 8 }}>
            <Ic.esq />
            <span className="c-col" style={{ gap: 1 }}>
              <span className="c-sm c-b">{ant.extra ? 'Trilha extra' : `Níveis ${ant.rotulo}`}</span>
              <span className="c-xs c-mute">{resumoBloco(ant)}</span>
            </span>
          </button>
        ) : (
          <span />
        )}
        {prox ? (
          <button type="button" className="c-opt" aria-label={`Próximo bloco: ${prox.extra ? 'trilha extra' : `níveis ${prox.de} a ${prox.ate}`}, ${resumoBloco(prox)}`} onClick={() => escolher(prox.idx)} style={{ justifyContent: 'flex-end', textAlign: 'right', minHeight: 56, padding: '0 12px', gap: 8 }}>
            <span className="c-col" style={{ gap: 1, alignItems: 'flex-end' }}>
              <span className="c-sm c-b">{prox.extra ? 'Trilha extra' : `Níveis ${prox.rotulo}`}</span>
              <span className="c-xs c-mute">{resumoBloco(prox)}</span>
            </span>
            <Ic.dir size={16} />
          </button>
        ) : (
          <span />
        )}
      </div>
      <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', marginTop: -4 }}>
        <span className="c-tf" style={{ display: 'flex' }}>
          <Ic.estrela size={16} />
        </span>
        <span>{leve ? `Depois do fim da trilha: 1 estrela a cada ${unsTreinos(treinosParaXP(db, 600))}` : 'Depois do 50: 1 estrela a cada 600 XP'}, igual pra todos. Sem sorte: todo prêmio está na lista desde o 1º dia.</span>
      </p>
    </Screen>
  )
}

/** Os 10 níveis de um bloco, com o trilho em pé. */
function ListaBloco({ de, ate, leve, semPremium, ganho }: { de: number; ate: number; leve: boolean; semPremium: boolean; ganho: number }) {
  const { db } = useDB()
  const eu = S.me(db)
  const nivel = levelForXP(eu.xp)
  const lp = levelProgress(eu.xp)
  const niveis = Array.from({ length: ate - de + 1 }, (_, i) => de + i)

  return (
    <ol role="list" aria-label={`Níveis ${de} a ${ate}.${nivel >= de && nivel <= ate ? ` Você está no ${nivel}` : ''}`} style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: 0, padding: 0, listStyle: 'none' }}>
      {niveis.map((n) => {
        const marco = (MARCOS as readonly number[]).includes(n)
        const atual = n === nivel
        const proximo = n === nivel + 1 && nivel < 50
        const alcancado = n <= nivel
        const g = premioDe(db, n, 'gratis')!
        const pr = semPremium ? null : premioDe(db, n, 'premium')
        const evG = estadoVista(db, g, leve)
        const evP = pr ? estadoVista(db, pr, leve) : null
        const xpN = passLevel(n).xpAcumulado
        const det = detalheCurto(db, g)
        // trilho: em cima, embaixo e o nó (desenho: 13/31/45 px até o nó)
        const topo = atual ? 45 : marco ? 31 : 13
        const corCima = alcancado ? 'var(--c-acc)' : proximo ? 'repeating-linear-gradient(180deg, var(--c-acc) 0 6px, transparent 6px 11px)' : 'var(--c-card2)'
        const corBaixo = n < nivel ? 'var(--c-acc)' : atual && nivel < 50 ? 'repeating-linear-gradient(180deg, var(--c-acc) 0 6px, transparent 6px 11px)' : 'var(--c-card2)'
        const acaoHref = evG.acao && evG.href ? evG.href : null
        const linkHref = acaoHref ?? R.passeNivel(n)
        const meta = leve ? [det, evG.acao && g.reward?.estado ? textoFalta(g.reward.estado) : ''].filter(Boolean).join(' · ') : [`${fmtNum(xpN)} XP`, det, evG.acao && g.reward?.estado ? textoFalta(g.reward.estado) : ''].filter(Boolean).join(' · ')
        const aria = `Nível ${n}${marco ? `, marco ${nomeMarco(n)}` : ''}${atual ? ', você está aqui' : ''}${leve ? '' : `, com ${fmtNum(xpN)} XP na temporada`}.${proximo ? ' Próximo prêmio grátis.' : ''} Grátis: ${nomeLongo(g).replace(/[“”]/g, '')}, ${evG.tipo === 'faltam' ? evG.texto : evG.texto.toLowerCase()}${acaoHref ? '. Abre o resgate' : ''}. ${pr && evP ? `Premium: ${nomeLongo(pr).replace(/[“”]/g, '')}, ${evP.tipo === 'alcancado' ? 'alcançado, disponível no Premium' : evP.texto.toLowerCase()}.` : semPremium ? '' : 'Sem prêmio Premium neste nível.'}`

        const linhaGratis = (
          <span className="c-row" style={{ padding: marco ? '6px 12px 9px' : atual ? '6px 12px 8px' : '8px 12px', gap: 10, alignItems: 'center' }}>
            <span aria-hidden="true" style={{ width: marco ? 56 : 40, height: 40, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              <PrizeArt db={db} p={g} size="lista" wide={marco} />
            </span>
            <span className="c-col c-f1" style={{ gap: atual ? 3 : 2 }}>
              <span className="c-b" style={{ lineHeight: 1.25 }}>
                {semQuebra(nomeLongo(g))}
              </span>
              <span className="c-row c-sb" style={{ gap: 8, minHeight: 22 }}>
                <span className="c-xs c-mute c-tn">{meta}</span>
                {evG.tipo === 'faltam' ? (
                  <span className={proximo ? 'c-xs c-ta c-b' : 'c-xs c-mute'} style={{ whiteSpace: 'nowrap' }}>
                    {evG.texto}
                  </span>
                ) : evG.acao ? (
                  <span className={['c-tag', evG.cls].join(' ')} style={{ height: 22, padding: '0 10px', fontWeight: 700 }}>
                    {evG.texto}
                  </span>
                ) : (
                  <TagEstado cls={evG.cls} texto={evG.texto} check={evG.check} />
                )}
              </span>
            </span>
          </span>
        )
        const linhaPremium = pr && evP && (
          <span className="c-row" style={{ padding: '8px 12px 9px', gap: 10, alignItems: 'center', background: 'color-mix(in srgb, var(--c-card2) 55%, transparent)', borderTop: 'var(--c-bw) dashed var(--c-line2)' }}>
            <span aria-hidden="true" style={{ width: marco ? 56 : 40, height: 40, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              <PrizeArt db={db} p={pr} size="lista" wide={marco} lock={evP.tipo === 'alcancado'} />
            </span>
            <span className="c-col c-f1" style={{ gap: 4 }}>
              <span className="c-row" style={{ gap: 6, alignItems: 'flex-start' }}>
                <span className="c-b c-f1" style={{ lineHeight: 1.25 }}>
                  {semQuebra(nomeLongo(pr))}
                  {pr.tipo === 'figurinha-ouro' && (
                    <>
                      {' '}
                      <span className="c-mute" style={{ fontWeight: 500 }}>
                        {detalheCurto(db, pr)}
                      </span>
                    </>
                  )}
                </span>
              </span>
              {evP.tipo === 'alcancado' ? (
                <span className="c-row c-xs c-wrap" style={{ gap: '2px 6px', lineHeight: 1.25 }}>
                  <span className="c-tag" style={{ height: 22, padding: '0 8px', fontWeight: 700 }}>
                    Alcançado
                  </span>
                  <span className="c-mute">disponível no Premium</span>
                </span>
              ) : evP.tipo === 'faltam' ? (
                <span className="c-xs c-mute">{evP.texto}</span>
              ) : (
                <span style={{ alignSelf: 'flex-start' }}>
                  <TagEstado cls={evP.cls} texto={evP.texto} check={evP.check} />
                </span>
              )}
            </span>
          </span>
        )

        const cardStyle: CSSProperties = { flex: 1, minWidth: 0, padding: 0, gap: 0, overflow: 'hidden', ...(proximo ? { border: '1.5px dashed var(--c-acc)', boxShadow: '0 0 0 3px var(--c-acc-soft)' } : evG.acao ? { borderColor: 'var(--c-acc-line)' } : null) }

        return (
          <li key={n} style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
            <span aria-hidden="true" style={{ position: 'relative', width: 36, flex: 'none', display: 'flex', justifyContent: 'center', paddingTop: topo }}>
              {n > 1 && <i style={{ position: 'absolute', left: 16, top: -5, height: topo + 21, width: 4, background: corCima }} />}
              {n < 50 && <i style={{ position: 'absolute', left: 16, top: topo + 16, bottom: -5, width: 4, background: corBaixo }} />}
              {atual ? (
                <span style={{ position: 'relative', display: 'flex', height: 36 }}>
                  <img className="c-av a" src={eu.foto} alt="" style={{ width: 36, height: 36, borderWidth: 3 }} />
                  {!leve && (
                    <span className="c-badge" style={{ right: -10, bottom: -6, background: 'var(--c-acc)', color: 'var(--c-acc-ink)', borderColor: 'var(--c-bg)' }}>
                      {n}
                    </span>
                  )}
                </span>
              ) : leve ? (
                <span className="c-ctr" style={{ position: 'relative', display: 'flex', width: 28, height: 28, marginTop: 2, borderRadius: '50%', boxShadow: '0 0 0 3px var(--c-bg)', ...(alcancado ? { background: 'var(--c-acc)', color: 'var(--c-acc-ink)' } : { background: 'var(--c-card)', border: `${marco ? 2 : 1.5}px ${marco ? 'dashed' : 'solid'} ${proximo ? 'var(--c-acc)' : 'var(--c-line2)'}`, color: 'var(--c-mute)' }) }}>
                  {alcancado ? <Ic.check size={13} sw={3.2} /> : marco ? <Ic.bandeira size={13} sw={2.6} /> : null}
                </span>
              ) : marco && alcancado ? (
                <span className="c-lvl sm" style={{ '--s': '32px', position: 'relative' } as CSSProperties}>
                  <b style={{ fontSize: 'calc(14px * var(--c-fs))' }}>{n}</b>
                </span>
              ) : marco ? (
                <HexNivel n={n} proximo={proximo} />
              ) : (
                <span className="c-ctr" style={{ position: 'relative', display: 'flex', width: 28, height: 28, marginTop: 2, borderRadius: '50%', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)', fontVariantNumeric: 'tabular-nums', boxShadow: '0 0 0 3px var(--c-bg)', ...(alcancado ? { background: 'var(--c-acc)', color: 'var(--c-acc-ink)' } : { background: 'var(--c-card)', border: '1.5px solid var(--c-line2)', color: 'var(--c-mute)' }) }}>
                  {n}
                </span>
              )}
            </span>

            {atual ? (
              <section className="c-card hi" aria-label={aria} style={{ flex: 1, minWidth: 0, padding: 0, gap: 0, overflow: 'hidden' }}>
                <span className="c-row c-sb" style={{ padding: '12px 12px 0', gap: 8 }}>
                  <span className="c-tag A" style={{ height: 24, padding: '0 10px' }}>
                    Você está aqui
                  </span>
                  {!leve && (
                    <span className="c-xs c-mute c-tn">
                      você tem <b style={{ color: 'var(--c-text)' }}>{fmtNum(eu.xp)} XP</b>
                    </span>
                  )}
                </span>
                <Link href={linkHref} scroll={false} onClick={() => !acaoHref && marcarOrigemDoNivel(R.passeLista)} aria-label={`Nível ${n}. Grátis: ${nomeLongo(g).replace(/[“”]/g, '')}, ${evG.texto.toLowerCase()}`} style={{ display: 'block' }}>
                  {linhaGratis}
                </Link>
                {linhaPremium && (
                  <Link href={R.passeNivel(n)} scroll={false} onClick={() => marcarOrigemDoNivel(R.passeLista)} style={{ display: 'block' }}>
                    {linhaPremium}
                  </Link>
                )}
                {!leve && nivel < 50 && (
                  <span className="c-col" style={{ gap: 6, padding: '0 12px 10px' }}>
                    <XPBar value={lp.feito} max={lp.total} gain={ganho} next={nivel + 1} label={`${fmtNum(lp.feito)} de ${fmtNum(lp.total)} XP no nível ${nivel}.${ganho ? ` O treino de hoje pode somar ${ganho}${eu.xp + ganho >= lp.fim ? ` e passar pro nível ${nivel + 1}` : ''}` : ''}`} />
                    <span className="c-row c-sb c-xs c-wrap" style={{ gap: '2px 8px' }}>
                      <span className="c-tn">
                        <b>{fmtNum(lp.feito)}</b>
                        <span className="c-mute">
                          {' '}
                          / {fmtNum(lp.total)} XP no nível {nivel}
                        </span>
                      </span>
                      <span className="c-ta c-b">
                        faltam {fmtNum(lp.faltam)} pro {nivel + 1}
                      </span>
                    </span>
                  </span>
                )}
                <SessaoAgora db={db} variante="lista" completo={!leve} style={{ gap: 10, minHeight: 56, padding: '6px 10px 8px 12px', borderTop: 'var(--c-bw) solid var(--c-div)' }} />
              </section>
            ) : (
              <Link className="c-card" href={linkHref} scroll={false} onClick={() => !acaoHref && marcarOrigemDoNivel(R.passeLista)} aria-label={aria} style={cardStyle}>
                {marco && (
                  <span className="c-lbl c-row" style={{ gap: 5, padding: '9px 12px 0', display: 'flex', ...(proximo ? { color: 'var(--c-acc-t)' } : null) }}>
                    <Ic.estrela />
                    Marco · {nomeMarco(n)}
                  </span>
                )}
                {linhaGratis}
                {linhaPremium}
              </Link>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function textoFalta(e: string) {
  return e === 'retirar' ? 'pronta pra retirar' : e === 'escolher' ? 'falta escolher a turma' : e === 'ativar' ? 'falta ativar' : e === 'pronto' ? 'pronto pra abrir' : e === 'cupom' ? 'turma escolhida' : ''
}

/** A trilha extra em lista: as 5 estrelas. */
function ListaExtra() {
  const { db } = useDB()
  const [aberta, setAberta] = useState(false)
  const eu = S.me(db)
  const leve = db.settings.modoJogo === 'leve'
  const nivel = levelForXP(eu.xp)
  const extras = S.trilhaExtra(db)
  return (
    <ol role="list" aria-label="Trilha extra" style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: 0, padding: 0, listStyle: 'none' }}>
      {extras.map((e, i) => {
        const faltam = Math.max(0, e.xp - eu.xp)
        return (
          <li key={e.estrela} style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
            <span aria-hidden="true" style={{ position: 'relative', width: 36, flex: 'none', display: 'flex', justifyContent: 'center', paddingTop: 13 }}>
              {i > 0 && <i style={{ position: 'absolute', left: 16, top: -5, height: 34, width: 4, background: e.ganha ? 'var(--c-fire)' : 'var(--c-card2)' }} />}
              {i < extras.length - 1 && <i style={{ position: 'absolute', left: 16, top: 29, bottom: -5, width: 4, background: extras[i + 1].ganha ? 'var(--c-fire)' : 'var(--c-card2)' }} />}
              <span className="c-ctr c-tf" style={{ position: 'relative', display: 'flex', width: 28, height: 28, marginTop: 2, borderRadius: '50%', background: e.ganha ? 'var(--c-fire-soft)' : 'var(--c-card)', border: `1.5px solid ${e.ganha ? 'var(--c-fire)' : 'var(--c-line2)'}`, boxShadow: '0 0 0 3px var(--c-bg)' }}>
                <Ic.estrela size={14} />
              </span>
            </span>
            <button type="button" className="c-card" onClick={() => setAberta(true)} aria-label={`Estrela ${e.estrela}${e.titulo ? `, título ${e.titulo}` : ''}${leve ? '' : `, com ${fmtNum(e.xp)} XP na temporada`}. ${e.titulo ? 'Título e 1' : '1'} Turbo de presente pra dar a alguém do grupo.${e.ganha ? ' Ganha.' : ''} Ver a trilha extra e dar o Turbo`} style={{ flex: 1, minWidth: 0, padding: '10px 12px', gap: 2, textAlign: 'left', color: 'inherit', font: 'inherit', cursor: 'pointer', background: e.ganha ? undefined : 'var(--c-card-bg)', borderStyle: e.ganha ? 'solid' : 'dashed' }}>
              <span className="c-b">{e.titulo ? `${e.titulo} · estrela ${e.estrela}` : `Estrela ${e.estrela}`}</span>
              <span className="c-row c-sb" style={{ gap: 8, minHeight: 22 }}>
                <span className="c-xs c-mute c-tn">{leve ? (e.titulo ? 'título e Turbo de presente' : 'Turbo de presente') : `${fmtNum(e.xp)} XP · ${e.titulo ? 'título e Turbo de presente' : 'Turbo de presente'}`}</span>
                {e.ganha ? <TagEstado cls="sel" texto="Ganha" check /> : nivel < 50 ? <span className="c-xs c-mute">{leve ? 'depois da trilha' : 'depois do 50'}</span> : <span className="c-xs c-ta c-b">{leve ? unsTreinos(treinosParaXP(db, faltam)) : `faltam ${fmtNum(faltam)} XP`}</span>}
              </span>
            </button>
          </li>
        )
      })}
      <ExtraSheet open={aberta} onClose={() => setAberta(false)} />
    </ol>
  )
}

/** O que dá pra fazer com os prêmios que esperam: "retirar ou ativar", "retirar, ativar ou abrir". */
function verbosDaEspera(estados: string[]) {
  const vs: string[] = []
  const add = (v: string) => !vs.includes(v) && vs.push(v)
  for (const e of ['retirar', 'escolher', 'ativar', 'cupom', 'pronto']) {
    if (!estados.includes(e)) continue
    add(e === 'retirar' ? 'retirar' : e === 'pronto' ? 'abrir' : e === 'cupom' ? 'usar o cupom' : 'ativar')
  }
  return vs.length <= 1 ? (vs[0] ?? 'abrir') : `${vs.slice(0, -1).join(', ')} ou ${vs[vs.length - 1]}`
}
