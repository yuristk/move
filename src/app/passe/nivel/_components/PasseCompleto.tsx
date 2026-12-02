'use client'
// CPasse (modo Completo): nível e barra, o treino de hoje, "Esperando por você", a trilha que
// rola de verdade, o contador do Premium (só aqui), missões e os prêmios de verdade.
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { diaMesCurto, fmtNum, levelProgress } from '@/lib/economy'
import { R } from '@/lib/routes'
import { LevelBadge, Screen, TopBar, XPBar } from '@/components'
import { linhaTemporada, nomeLongo, nomeMarco, premiumAtivo, premiumRecolhido } from '../_lib/passe'
import { Ic } from './art'
import { Trilha } from './Trilha'
import { EsperandoGrid, PremiosDeVerdade, ProntosAbrir, SessaoAgora } from './pecas'

/** `fundo`: o Passe atrás da folha do nível, um pouco rolado como no desenho do CPasseNivel. */
export function PasseCompleto({ foco, lembrar, fundo }: { foco?: number; lembrar?: boolean; fundo?: boolean }) {
  const { db } = useDB()
  const eu = S.me(db)
  const lp = levelProgress(eu.xp)
  const p = S.passe(db)
  const tl = linhaTemporada(db)
  const agora = S.treinoDeAgora(db)
  const prev = agora ? S.previsaoXP(db, agora.session.id) : null
  const ganho = prev?.total ?? 0
  const ms = S.missoes(db)
  const prem = premiumAtivo(db)
  const recolhido = premiumRecolhido(db)
  const jt = S.jaTeria(db)
  // sem físico nem serviço alcançado, o seletor só diz "e mais N": aí a frase nomeia os prêmios
  const fraseJt = (() => {
    const f = jt.frase.trim()
    if (f && !f.startsWith('e mais')) return f
    const nomes = jt.lista.slice(0, 2).map((r) => {
      const n = nomeLongo({ nivel: r.nivel, faixa: r.faixa, tipo: r.tipo, refs: r.refs, nome: r.nome, reward: r })
      return n.charAt(0).toLowerCase() + n.slice(1)
    })
    const resto = jt.total - nomes.length
    return `${nomes.join(' e ')}${resto ? ` e mais ${resto}` : ''}`
  })()
  const temas = db.themes.filter((t) => t.origem === 'passe' && db.inventory.temas.includes(t.id))
  const proxTemas = db.themes.filter((t) => t.origem === 'passe' && !db.inventory.temas.includes(t.id))

  // o pico: próximo nível (ou a próxima estrela, depois do 50)
  const prox = lp.proximo
  const alvo = lp.naTrilhaExtra ? `Estrela ${lp.estrelas + 1}` : prox && [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].includes(prox) ? nomeMarco(prox) : `Nível ${prox}`
  const proj = p.projecao
  const sobe = ganho > 0 && eu.xp + ganho >= lp.fim
  const ariaBarra = lp.naTrilhaExtra
    ? `${lp.feito} de ${lp.total} XP pra estrela ${lp.estrelas + 1} da trilha extra`
    : `${fmtNum(lp.feito)} de ${fmtNum(lp.total)} XP no nível ${lp.nivel}.${ganho ? ` ${agora ? `O treino de hoje (${agora.session.titulo})` : 'Hoje'} pode somar ${ganho}${sobe ? ` e passar pro nível ${prox}` : ''}` : ''}`

  return (
    <Screen nav="inicio" padTop={fundo ? 16 : 28}>
      <TopBar label={tl.label} title="Passe da temporada" back={R.inicio} backLabel="Voltar pro Início" titleStyle={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }} />
      <p className="c-sm c-mute" style={{ marginTop: fundo ? -8 : -6 }}>
        {tl.texto}
        {tl.acabou && (
          <>
            {' · '}
            <Link className="c-b c-tsel" href={R.passeFim}>
              Ver o fim da temporada
            </Link>
          </>
        )}
      </p>

      {/* 1. o pico: nível, barra e o caminho de hoje */}
      <section className="c-card hi" aria-label="Seu nível no passe">
        <div className="c-row" style={{ gap: 14 }}>
          <LevelBadge n={lp.nivel} size={54} label={`Nível ${lp.nivel} de 50 no passe`} />
          <div className="c-col c-f1" style={{ gap: 3 }}>
            <span className="c-d c-h2">
              {alvo} a <span className="c-ta">{fmtNum(lp.faltam)} XP</span>
            </span>
            <span className="c-sm c-mute">
              {lp.naTrilhaExtra ? (
                <>
                  Trilha fechada. Cada 600 XP vira <b style={{ color: 'var(--c-text)' }}>1 Turbo de presente</b> pra alguém do grupo
                </>
              ) : proj.fecha && proj.data ? (
                <>
                  No seu ritmo, você fecha a trilha por volta de <b style={{ color: 'var(--c-text)' }}>{diaMesCurto(proj.data)}</b>
                </>
              ) : proj.mediaSemana > 0 ? (
                <>
                  No seu ritmo, você chega no <b style={{ color: 'var(--c-text)' }}>nível {proj.nivelNoFim}</b> até {diaMesCurto(p.temporada.fim)}
                </>
              ) : (
                <>Cada treino validado soma XP. Os 6 primeiros valem em dobro.</>
              )}
            </span>
          </div>
        </div>
        <div className="c-col" style={{ gap: 6 }}>
          <XPBar value={lp.feito} max={lp.total} gain={ganho} next={lp.naTrilhaExtra ? undefined : (prox ?? undefined)} label={ariaBarra} />
          <div className="c-row c-sb c-xs" style={{ gap: 8 }}>
            <span className="c-tn">
              <b>{fmtNum(lp.feito)}</b>
              <span className="c-mute">
                {' '}
                / {fmtNum(lp.total)} XP · {lp.naTrilhaExtra ? `estrela ${lp.estrelas + 1}` : `nível ${lp.nivel} de 50`}
              </span>
            </span>
            {ganho > 0 ? (
              <span className="c-ta c-b">
                +{ganho} hoje{sobe && prox ? ` passa pro ${prox}` : ''}
              </span>
            ) : ms.xpProntas > 0 ? (
              <span className="c-ta c-b">+{ms.xpProntas} nas missões</span>
            ) : null}
          </div>
        </div>
        <SessaoAgora db={db} variante="passe" style={{ gap: 12, minHeight: 60, margin: '-2px -16px -16px', padding: '8px 16px 10px', borderTop: 'var(--c-bw) solid var(--c-div)' }} />
      </section>

      <ProntosAbrir db={db} />

      {/* 2. esperando por você */}
      <EsperandoGrid db={db} />

      {/* 3. a trilha */}
      <section className="c-col" aria-labelledby="trilha-t" style={{ gap: 8 }}>
        <Trilha foco={foco} lembrar={lembrar} />
        <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', marginTop: -3 }}>
          <span className="c-tf" style={{ display: 'flex' }}>
            <Ic.estrela size={16} />
          </span>
          <span>Depois do 50: 1 estrela a cada 600 XP, igual pra todos</span>
        </p>
        <div className="c-row" style={{ gap: 12, marginTop: -5 }}>
          <span className="c-row" aria-hidden="true" style={{ gap: 0, flex: 'none' }}>
            {(temas.length ? temas : proxTemas).slice(0, 2).map((t, i) => (
              <span key={t.id} style={i ? { marginLeft: -6, display: 'flex', borderRadius: 11, boxShadow: '0 0 0 2px var(--c-bg)' } : { display: 'flex' }}>
                <span className={`c-scope t-${t.id} a-${t.paletaPadrao}`} style={{ width: 34, height: 34, flex: 'none', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, border: '1px solid var(--c-line2)', position: 'relative', opacity: temas.length ? 1 : 0.6 }}>
                  <span className="c-d" style={{ fontSize: `calc(${i ? 15 : 16}px * var(--c-dz))` }}>
                    Aa
                  </span>
                </span>
              </span>
            ))}
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-sm c-b">
              {p.gratisGanhos} {p.gratisGanhos === 1 ? 'prêmio grátis ganho' : 'prêmios grátis ganhos'}
            </span>
            <span className="c-xs c-mute">{temas.length ? `Com ${temas.length === 1 ? 'o tema' : 'os temas'} ${nomesTemas(temas.map((t) => t.nome))}` : `Os temas ${nomesTemas(proxTemas.map((t) => t.nome))} saem nos níveis ${proxTemas.map((t) => t.nivel).join(' e ')}`}</span>
          </span>
          <Link className="c-lk" href={temas.length ? R.personalizar : R.temas} aria-label={temas.length ? `Usar ${temas.length === 1 ? 'o tema' : 'os temas'} ${nomesTemas(temas.map((t) => t.nome))} no app` : 'Ver os temas'} style={{ paddingLeft: 6 }}>
            {temas.length ? 'Usar no app' : 'Ver temas'}
            <Ic.dir size={14} />
          </Link>
        </div>
      </section>

      {/* contador do Premium (só aqui no Passe): começa pelo que tem valor, condicional, sem cobrar */}
      {prem ? (
        <div className="c-row" style={{ gap: 10 }}>
          <span aria-hidden="true" style={{ position: 'relative', display: 'flex', flex: 'none' }}>
            <span className="c-scope t-brasa a-laranja c-ctr" style={{ width: 36, height: 36, borderRadius: 11, background: 'var(--c-card2)', color: 'var(--c-grp)', display: 'flex', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }}>
              <Ic.coroa size={20} />
            </span>
          </span>
          <p className="c-col c-f1" style={{ gap: 2 }}>
            <b className="c-sm">Premium ativo</b>
            <span className="c-xs c-mute">Os prêmios da faixa de baixo já são seus. O XP é igual pra todos.</span>
          </p>
        </div>
      ) : recolhido !== 'ocultar' && jt.total > 0 ? (
        <div className="c-row" style={{ gap: 10 }}>
          <span aria-hidden="true" style={{ position: 'relative', display: 'flex', flex: 'none' }}>
            <span className="c-scope t-brasa a-laranja c-ctr" style={{ width: 36, height: 36, borderRadius: 11, background: 'var(--c-card2)', color: 'var(--c-grp)', display: 'flex', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }}>
              <Ic.coroa size={20} />
            </span>
            <span style={{ position: 'absolute', right: -4, bottom: -4, width: 18, height: 18, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 2px var(--c-bg)' }}>
              <Ic.cadeado size={10} />
            </span>
          </span>
          <p className="c-col c-f1" style={{ gap: 2 }}>
            <b className="c-sm">
              No Premium você já teria {jt.total} {jt.total === 1 ? 'prêmio' : 'prêmios'}
            </b>
            <span className="c-xs c-mute">{fraseJt ? fraseJt[0].toUpperCase() + fraseJt.slice(1) : ''}</span>
          </p>
        </div>
      ) : null}
      <div className={recolhido === 'ocultar' && !prem ? 'c-col' : 'c-g2'} style={{ marginTop: -6 }}>
        <Link className="c-btn sm" href={R.missoes} aria-label={ms.prontas.length ? `Missões: ${ms.prontas.length} ${ms.prontas.length === 1 ? 'pronta' : 'prontas'}, ${ms.xpProntas} XP pra resgatar` : 'Missões'} style={{ padding: '0 12px', gap: 8 }}>
          <Ic.missoes size={20} />
          Missões{ms.xpProntas ? ` +${ms.xpProntas}` : ''}
        </Link>
        {(prem || recolhido !== 'ocultar') && (
          <Link className="c-btn sec sm" href={R.premium} aria-label={prem ? 'Ver o seu Premium' : `Ver o Premium e quais são os ${jt.total} prêmios`} style={{ padding: '0 12px', gap: 8 } as CSSProperties}>
            <Ic.coroa size={20} color="var(--c-acc-t)" />
            {prem ? 'Seu Premium' : 'Ver o Premium'}
          </Link>
        )}
      </div>

      {/* marcos físicos e de serviço */}
      <PremiosDeVerdade db={db} />
    </Screen>
  )
}

function nomesTemas(ns: string[]) {
  return ns.length <= 1 ? (ns[0] ?? '') : `${ns.slice(0, -1).join(', ')} e ${ns[ns.length - 1]}`
}

export default PasseCompleto
