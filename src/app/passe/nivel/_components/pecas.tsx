'use client'
// Peças que se repetem nas telas do passe: o treino de agora, "Esperando por você",
// os prêmios prontos pra abrir, "Prêmios de verdade" e o aviso do modo Zen.
import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { DB } from '@/lib/types'
import * as S from '@/lib/selectors'
import { useDB } from '@/lib/store'
import { levelForXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import { AvatarStack, Screen, TopBar } from '@/components'
import { esperaVista, estadoVista, linhaTemporada, MARCOS_REAIS, premioDe, premiumAtivo, rotuloCurto } from '../_lib/passe'
import { HexNivel, Ic } from './art'
import { deArt, doNutri, nutri } from '@/lib/pessoa'

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const ROTULO_LINHA: Record<string, string> = { treino: 'treino', junto: 'junto', desafio: 'desafio', semana: 'sequência' }
const ARIA_LINHA: Record<string, string> = { treino: 'do treino', junto: 'por treinar junto', desafio: 'do desafio', semana: 'da sequência' }

function nomesE(ns: string[]) {
  return ns.length <= 1 ? (ns[0] ?? '') : `${ns.slice(0, -1).join(', ')} e ${ns[ns.length - 1]}`
}

/** Dados do treino de agora (ou do próximo) pra linha "Corrida das 6h15". */
export function sessaoVista(db: DB) {
  const agora = S.treinoDeAgora(db)
  const info = agora ?? S.proximoTreino(db)
  if (!info) return null
  const hoje = !!agora
  const prev = hoje ? S.previsaoXP(db, info.session.id) : null
  const quem = info.participantes.filter((p) => p.rsvp === 'vou' || p.presente || p.status)
  const pessoas = (quem.length ? quem : info.participantes).slice(0, 3)
  const nomes = pessoas.map((p) => p.person.nome)
  const statusTxt = pessoas
    .filter((p) => p.status)
    .map((p) => (p.statusTipo === 'cheguei' ? `${p.person.nome} já chegou${p.status?.includes('praça') ? ' na praça' : ''}` : p.statusTipo === 'indo' ? `${p.person.nome} está indo` : `${p.person.nome}: ${p.status}`))
  const g = info.session.grupoId
  const seq = g ? S.sequencia(db, g) : null
  return { info, hoje, prev, pessoas, nomes, statusTxt, seq, grupo: info.grupo }
}

export type SessaoVariante = 'passe' | 'lista' | 'nivel' | 'leve'

/** A linha do treino de agora, com os avatares e o status marcado (nunca GPS). */
export function SessaoAgora({ db, variante, style, completo = true }: { db: DB; variante: SessaoVariante; style?: CSSProperties; completo?: boolean }) {
  const v = sessaoVista(db)
  if (!v) {
    return (
      <Link className="c-row" href={R.treinar} style={{ gap: 12, minHeight: 56, ...style }}>
        <span className="c-lico a" aria-hidden="true" style={{ width: 36, height: 36 }}>
          <Ic.raio size={18} />
        </span>
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-sm c-b">Bora treinar?</span>
          <span className="c-xs c-mute">{completo ? 'Treino validado soma +100 XP. Junto, +50.' : 'Sozinho ou com o grupo, cada treino conta.'}</span>
        </span>
        <Ic.dir size={18} sw={2.4} style={{ color: 'var(--c-mute)', flex: 'none' }} />
      </Link>
    )
  }
  const { info, hoje, prev, pessoas, nomes, statusTxt, seq } = v
  const quando = cap(info.quando)
  let sub = ''
  if (variante === 'passe') sub = hoje && prev?.linhas.length ? `${quando} · ${prev.linhas.map((l) => `+${l.xp} ${ROTULO_LINHA[l.tipo] ?? l.label}`).join(', ')}` : `${quando} · com ${nomesE(nomes)}`
  else if (variante === 'nivel') sub = hoje && prev?.fechaDesafio ? `${quando} · fecha desafio${prev.fechaSemana ? ' e sequência' : ''}` : `${quando} · com ${nomesE(nomes)}`
  else if (variante === 'lista') sub = `${quando} · com ${nomesE(nomes)}`
  const xpTag = completo && hoje && prev && prev.total > 0
  const vira = variante === 'leve' && hoje && seq && prev?.fechaSemana
  const aria = [
    `${info.session.titulo}${nomes.length ? ` com ${nomesE(nomes)}` : ''}, ${info.quando}.`,
    statusTxt.length ? `${nomesE(statusTxt)}.` : '',
    completo && hoje && prev?.total ? `Vale ${prev.total} XP: ${nomesE(prev.linhas.map((l) => `${l.xp} ${ARIA_LINHA[l.tipo] ?? l.label}`))}.` : '',
    vira ? `Fecha o desafio${v.grupo ? ` do ${v.grupo.nome}` : ''} e a sequência vira ${seq?.vira} semanas.` : '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <Link className="c-row" href={hoje ? R.treinar : R.agenda} aria-label={aria} style={style}>
      <span className="c-row" style={{ gap: variante === 'passe' ? 4 : 0 }} aria-hidden="true">
        {pessoas.slice(0, 2).map((p, i) => (
          <span key={p.person.id} style={{ position: 'relative', display: 'flex', marginLeft: variante !== 'passe' && i > 0 ? -8 : 0 }}>
            <img className="c-av s g" src={p.person.foto} alt="" />
            {(p.statusTipo === 'cheguei' || p.statusTipo === 'indo') && <i className={['c-st-dot', p.statusTipo === 'indo' ? 'go' : ''].filter(Boolean).join(' ')} style={i === 0 ? { zIndex: 2 } : undefined} />}
          </span>
        ))}
      </span>
      <span className="c-col c-f1" style={{ gap: 3 }}>
        <span className="c-row c-sb" style={{ gap: variante === 'leve' ? 6 : 8 }}>
          <span className="c-sm c-b">{info.session.titulo}</span>
          {xpTag && <span className="c-xptag">+{prev!.total} XP</span>}
          {vira && (
            <span className="c-tag f" style={{ gap: 4 }}>
              <Ic.chama size={13} color="currentColor" />
              Vira {seq!.vira} semanas
            </span>
          )}
        </span>
        <span className="c-xs c-mute">
          {variante === 'leve' ? (
            <>
              {quando}
              {pessoas.map((p) =>
                p.statusTipo === 'cheguei' ? (
                  <span key={p.person.id}>
                    {' · '}
                    <b className="c-tl">{p.person.nome} chegou</b>
                  </span>
                ) : p.statusTipo === 'indo' ? (
                  <span key={p.person.id}> · {p.person.nome} tá indo</span>
                ) : null,
              )}
              {!pessoas.some((p) => p.statusTipo) && nomes.length ? ` · com ${nomesE(nomes)}` : ''}
            </>
          ) : (
            sub
          )}
        </span>
      </span>
      <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  )
}

/** "Esperando por você": prêmios de verdade pra retirar, escolher ou ativar (levam ao resgate). */
export function EsperandoGrid({ db, leve = false }: { db: DB; leve?: boolean }) {
  const lista = S.esperandoPorVoce(db)
  if (!lista.length) return null
  const gratis = lista.filter((r) => r.faixa === 'gratis').length
  const prem = lista.length - gratis
  const conta = prem ? `${gratis} grátis e ${prem} Premium` : `${gratis} ${gratis === 1 ? 'prêmio grátis' : 'prêmios grátis'}`
  return (
    <>
      <div className="c-sec">
        <h2 className="c-st">Esperando por você</h2>
        <span className="c-xs c-mute">{conta}</span>
      </div>
      <div className="c-g3" style={{ gap: 8 }}>
        {lista.map((r) => {
          const v = esperaVista(db, r)
          return (
            <Link key={r.id} className="c-card ph" href={R.resgate(r.id)} aria-label={v.aria}>
              <span className="c-photo" style={{ display: 'block', height: leve ? 50 : 60, border: 0, borderRadius: 0, ...(leve ? ({ '--c-photo-ov': 'linear-gradient(180deg, transparent 30%, color-mix(in srgb, var(--c-photo-end) 88%, transparent) 100%)' } as CSSProperties) : null) }}>
                <img src={v.foto} alt="" style={{ objectPosition: v.pos }} />
                {leve ? (
                  <span style={{ position: 'absolute', left: 8, bottom: 6, color: '#FFFFFF', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>{v.leve}</span>
                ) : (
                  <span className="c-tag ov" style={{ position: 'absolute', left: 6, top: 6, height: 22, padding: '0 7px' }}>
                    {r.faixa === 'premium' ? `Premium ${r.nivel}` : `Nível ${r.nivel}`}
                  </span>
                )}
              </span>
              <span className="c-col" style={{ padding: '8px 10px 2px', gap: 0, flex: 1 }}>
                <span className="c-sm c-b" style={{ lineHeight: 1.2 }}>
                  {v.titulo}
                </span>
                <span className="c-xs c-b c-tsel c-mta" style={{ display: 'block', padding: '7px 0 5px', lineHeight: 1.25 }}>
                  <AcaoComSeta texto={leve ? v.acao.replace(/^Ativar .*/, 'Ativar') : v.acao} />
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )
}

/** O texto da ação com a seta presa na última palavra (no texto grande a seta não cai sozinha na linha de baixo). */
function AcaoComSeta({ texto }: { texto: string }) {
  const i = texto.lastIndexOf(' ')
  return (
    <>
      {i > 0 ? texto.slice(0, i + 1) : ''}
      <span style={{ whiteSpace: 'nowrap' }}>
        {i > 0 ? texto.slice(i + 1) : texto}
        <Ic.dir size={14} style={{ verticalAlign: -3, marginLeft: 2 }} />
      </span>
    </>
  )
}

/** Prêmios "pronto pra abrir" (ex.: o Kit Reta Final depois da corrida): leva ao ritual de abrir. */
export function ProntosAbrir({ db, leve = false }: { db: DB; leve?: boolean }) {
  const prontos = S.prontosPraAbrir(db).filter((r) => !leve || r.faixa === 'gratis')
  if (!prontos.length) return null
  const nomes = prontos.slice(0, 2).map((r) => rotuloCurto(db, { nivel: r.nivel, faixa: r.faixa, tipo: r.tipo, refs: r.refs, nome: r.nome, reward: r }))
  const resto = prontos.length - nomes.length
  return (
    <Link className="c-card hi c-row" href={R.passeAbrir} aria-label={`${prontos.length} ${prontos.length === 1 ? 'prêmio pronto' : 'prêmios prontos'} pra abrir: ${nomes.join(', ')}${resto ? ` e mais ${resto}` : ''}. Abrir`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <span className="c-lico a" aria-hidden="true">
        <Ic.presente size={20} />
      </span>
      <span className="c-col c-f1" style={{ gap: 2 }}>
        <span className="c-b">
          {prontos.length} {prontos.length === 1 ? 'prêmio pronto' : 'prêmios prontos'} pra abrir
        </span>
        <span className="c-xs c-mute">
          {nomes.join(', ')}
          {resto ? ` e mais ${resto}` : ''}
        </span>
      </span>
      <span className="c-tag A" style={{ height: 30, padding: '0 12px' }}>
        Abrir
      </span>
    </Link>
  )
}

/** "Prêmios de verdade": os marcos físicos e de serviço com as duas faixas lado a lado. */
export function PremiosDeVerdade({ db }: { db: DB }) {
  const nivel = levelForXP(S.me(db).xp)
  const prem = premiumAtivo(db)
  const anfitrioes = db.people.filter((p) => p.papel === 'nutricionista').slice(0, 2)
  const rotuloG = (n: number, r: string) => (n === 35 ? 'Academia 7 dias' : n === 50 ? 'Comprar a camisa' : r)
  const rotuloP = (n: number, r: string) => (n === 35 ? 'Academia 1 mês' : n === 50 ? 'Camisa no Anual' : r)
  return (
    <>
      <div className="c-sec">
        <h2 className="c-st">Prêmios de verdade</h2>
        <span className="c-xs c-mute">físicos e serviços</span>
      </div>
      <section className="c-card" aria-label="Marcos com prêmio físico ou serviço" style={{ gap: 0, padding: '2px 14px 12px' }}>
        <div className="c-row" aria-hidden="true" style={{ gap: 10, minHeight: 26 }}>
          <span style={{ width: 28, flex: 'none' }} />
          <span className="c-lbl c-f1">Grátis</span>
          <span className="c-lbl c-f1">Premium</span>
        </div>
        {MARCOS_REAIS.map((n) => {
          const g = premioDe(db, n, 'gratis')!
          const p = premioDe(db, n, 'premium')
          const alcancou = nivel >= n
          const evP = p ? estadoVista(db, p) : null
          const premOk = prem && alcancou && evP && evP.tipo === 'tag' && evP.cls !== 'lock'
          const trava = g.reward?.travaTreinos ?? p?.reward?.travaTreinos ?? null
          const tg = rotuloG(n, rotuloCurto(db, g))
          const tp = p ? rotuloP(n, rotuloCurto(db, p)) : ''
          const aria = `Nível ${n}${alcancou ? '' : `, ainda não alcançado`}. Grátis: ${tg}${alcancou ? ', ganho' : ''}${trava && n === 15 ? `, ${trava} treinos fora de casa` : ''}. Premium: ${tp}${premOk ? ', liberado' : prem ? '' : ', disponível no Premium'}`
          return (
            <div key={n} className="c-row" role="group" aria-label={aria} style={{ gap: 10, minHeight: 38, padding: '3px 0', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <span aria-hidden="true" style={{ display: 'contents' }}>
                {alcancou ? (
                  <span className="c-lvl sm" style={{ '--s': '28px' } as CSSProperties}>
                    <b style={{ fontSize: 'calc(12px * var(--c-fs))' }}>{n}</b>
                  </span>
                ) : (
                  <HexNivel n={n} size={28} fill="var(--c-card2)" />
                )}
                <span className="c-row c-f1 c-sm c-b" style={{ gap: 6 }}>
                  <span className={alcancou ? 'c-tsel' : 'c-mute'} style={{ display: 'flex' }}>
                    {alcancou ? <Ic.check size={14} sw={3.2} /> : <Ic.bandeira size={14} />}
                  </span>
                  {tg}
                </span>
                <span className="c-row c-f1 c-sm" style={{ gap: 6 }}>
                  <span className={premOk ? 'c-tsel' : 'c-mute'} style={{ display: 'flex' }}>
                    {premOk ? <Ic.check size={14} sw={3.2} /> : prem ? <Ic.bandeira size={13} /> : <Ic.cadeado size={13} sw={2.6} />}
                  </span>
                  {tp}
                </span>
              </span>
            </div>
          )
        })}
        <div className="c-row" style={{ gap: 10, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)', alignItems: 'flex-start' }}>
          <AvatarStack people={anfitrioes} size="xs" ring="grupo" style={{ paddingTop: 1 }} />
          <span className="c-xs c-mute c-f1">
            {`Retira com documento com foto no encontro ${deArt(nutri(db, 'roger'))} `}<b style={{ color: 'var(--c-text)' }}>{`${nutri(db, 'roger').nome} e ${doNutri(db, 'ana')}`}</b> ou num parceiro. Sem correio.
          </span>
        </div>
      </section>
    </>
  )
}

/** Modo Zen: o passe some. Uma mensagem curta e o atalho pra mudar o modo. */
export function ZenAviso({ titulo, label, back = R.inicio, backLabel = 'Voltar pro Início' }: { titulo: string; label?: string; back?: string; backLabel?: string }) {
  const { db } = useDB()
  return (
    <Screen nav="inicio" padTop={28}>
      <TopBar label={label ?? linhaTemporada(db).label} title={titulo} back={back} backLabel={backLabel} titleStyle={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }} />
      <section className="c-card hi" aria-labelledby="zen-t" style={{ gap: 10 }}>
        <span className="c-lico" aria-hidden="true">
          <Ic.ajustes size={20} />
        </span>
        <h2 id="zen-t" className="c-d c-h2">
          Você está no modo Zen
        </h2>
        <p className="c-sm c-mute">No Zen o app não mostra jogo: sem XP, nível, missões nem prêmios na tela. Seus treinos continuam contando, e nada se perde se você trocar de modo.</p>
        <Link className="c-btn" href={R.jogo} style={{ marginTop: 4 }}>
          Mudar o modo de jogo
        </Link>
        <Link className="c-lk" href={R.inicio} style={{ alignSelf: 'center' }}>
          Voltar pro Início
        </Link>
      </section>
    </Screen>
  )
}
