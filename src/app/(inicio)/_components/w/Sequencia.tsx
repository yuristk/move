'use client'
// Widget Sequência (CPainel: grande, cartão em destaque; CPainelClaro: pequeno).
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { Avatar, Icon, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { diaMesCurto, treinosParaXP } from '@/lib/economy'
import { deArt } from '@/lib/pessoa'
import { ARTIGO_MODALIDADE, diaNome, estadoSequencia, juntar, nomeDe } from '../../_lib/inicio'
import { DiasSemana, Fig, quebra, wattr, type WProps } from './comum'
import { gEu } from '@/lib/pessoa'

export function Sequencia(p: WProps) {
  const { db } = useDB()
  const { completo } = useModoJogo()
  const st = estadoSequencia(db)
  if (!st) return <SemGrupo {...p} />
  const { grupo: g, seq, caso, des, agora, prev, dias, membros, prox } = st
  const n = seq.semanas
  const semanasTxt = n === 1 ? 'semana seguida' : 'semanas seguidas'
  const nomes = [db.meId, ...membros.map((m) => m.id).filter((id) => id !== db.meId)]
  const pessoasLabel = juntar(nomes.map((id) => nomeDe(S.pessoa(db, id))))
  const resumo = S.resumoSemana(db)
  const nestaSemana = des ? `${des.meus} de ${des.meta}` : `${resumo.treinos} ${resumo.treinos === 1 ? 'treino' : 'treinos'}`
  const t2 = db.seasons.find((s) => s.id === 'T2')
  const fecha = des ? diaNome(des.challenge.fim) : 'domingo'

  // linha de baixo: o que a semana de hoje fecha ou libera
  let fig: ReactNode
  let titulo: ReactNode
  let sub: ReactNode = null
  let href: string = R.grupo(g.id)
  let hrefLabel = `Ver o ${g.nome}`
  const premioNome = prox?.curto ?? ''
  const premioPre = prox ? prox.comArtigo.replace(premioNome, '').trim() : ''
  if (caso === 'fecha-hoje') {
    fig = <Fig soon={!!prox && prev.sobeNivel} label={prox && prev.sobeNivel ? `${cap(prox.comArtigo)}, ainda não ganha: sai no nível ${prox.nivel} do passe, com ${agora ? ARTIGO_MODALIDADE[agora.session.modalidade] : 'o treino'} de hoje` : `A semana ${n + 1} da sequência, ainda aberta`} />
    titulo = (
      <>
        Fecha hoje e vira <span className="c-tf">{n + 1} semanas</span>
      </>
    )
    if (prox && prev.sobeNivel) {
      sub = (
        <>
          E {agora ? ARTIGO_MODALIDADE[agora.session.modalidade] : 'o treino'} libera {premioPre}
          {premioNome && premioPre !== prox.comArtigo ? (
            <>
              {' '}
              <b style={{ color: 'var(--c-text)' }}>{nbsp(premioNome)}</b>
            </>
          ) : null}
          &nbsp;no&nbsp;passe
        </>
      )
      href = R.passeNivel(prox.nivel)
      hrefLabel = `Ver o nível ${prox.nivel} do passe`
    } else if (des) sub = <>E o desafio fecha em {des.meta}/{des.meta}</>
  } else if (caso === 'fechada') {
    fig = <Fig label={`Semana fechada: ${n} semanas seguidas`}><Icon name="chama" size={26} /></Fig>
    titulo = (
      <>
        Semana fechada · <span className="c-tf">{n} semanas</span>
      </>
    )
    sub = n >= g.recorde ? <>Recorde {doDo(g.nome)}. A próxima começa segunda.</> : <>A próxima começa segunda.</>
  } else if (caso === 'terminou') {
    fig = <Fig label={`A temporada fechou com ${n} semanas seguidas`}><Icon name="chama" size={26} /></Fig>
    titulo = (
      <>
        A Largada fechou com <span className="c-tf">{n} semanas</span>
      </>
    )
    sub = t2 ? <>A T2 · {t2.nome} começa em {diaMesCurto(t2.inicio)}.</> : null
    href = R.passeFim
    hrefLabel = 'Ver o fim da temporada'
  } else if (caso === 'quebrou') {
    fig = <Fig soon label="A sequência recomeça nesta semana"><Icon name="chama-linha" size={24} /></Fig>
    titulo = <>A sequência recomeça</>
    sub = <>Um treino junto nesta semana já conta pra nova.</>
  } else {
    fig = <Fig soon={!!prox} label={prox ? `${cap(prox.comArtigo)}, ainda não ganha: sai no nível ${prox.nivel} do passe` : 'Semana aberta'} />
    titulo = (
      <>
        Fecha {fecha} e vira <span className="c-tf">{n + 1} semanas</span>
      </>
    )
    if (prox) {
      sub = completo ? (
        <>
          No passe, {prox.comArtigo} sai em <b style={{ color: 'var(--c-text)' }}>{prox.faltam} XP</b>
        </>
      ) : (
        <>
          No passe, {prox.comArtigo} vem em uns {treinosParaXP(db, prox.faltam)} treinos
        </>
      )
      href = R.passeNivel(prox.nivel)
      hrefLabel = `Ver o nível ${prox.nivel} do passe`
    }
  }

  if (p.size === 'P') {
    const curto =
      caso === 'fecha-hoje' ? (
        <>
          Fecha hoje e vira <b className="c-tf">{n + 1} semanas</b>
        </>
      ) : caso === 'fechada' ? (
        <>
          Semana fechada · <b className="c-tf">recorde</b>
        </>
      ) : caso === 'terminou' ? (
        <>A Largada fechou</>
      ) : caso === 'quebrou' ? (
        <>Recomeça nesta semana</>
      ) : (
        <>
          Fecha {fecha} e vira <b className="c-tf">{n + 1}</b>
        </>
      )
    return (
      <Link {...wattr(p)} className={`c-card c-w sm${p.hi ? ' hi' : ''}`} href={R.grupo(g.id)} aria-label={`Sequência ${doDo(g.nome)}: ${n} ${n === 1 ? 'semana' : 'semanas'}. Ver o grupo`} style={{ gap: 8 }}>
        <div className="c-wh">
          <span className="c-lbl">Sequência</span>
        </div>
        <div className="c-row" style={{ gap: 6, alignItems: 'flex-end' }}>
          <Icon name="chama" size={24} color="var(--c-fire)" style={{ marginBottom: 6 }} />
          <span className="c-num c-tf" style={{ fontSize: 'calc(46px * var(--c-dz) * var(--c-fs))' }}>
            {n}
          </span>
          <span className="c-sm c-b" style={{ paddingBottom: 4 }}>
            {n === 1 ? 'semana' : 'semanas'}
          </span>
        </div>
        <DiasSemana dias={dias} xs />
        <span className="c-xs c-mute c-mta">{curto}</span>
      </Link>
    )
  }

  return (
    <section {...wattr(p)} className={`c-card ph c-w${p.hi ? ' hi' : ''}`} aria-label={`Sequência ${doDo(g.nome)}`}>
      <div className="c-photo" style={{ height: 128, border: 0, borderRadius: 0 }}>
        <img src={g.capa || '/fotos/hero.jpg'} alt={g.capa === '/fotos/hero.jpg' ? 'Três amigos correndo juntos ao amanhecer' : `Capa do ${g.nome}`} style={{ objectPosition: 'center 30%' }} />
        <div className="c-row c-sb" style={{ position: 'absolute', top: 4, left: 14, right: 6 }}>
          <span className="c-tag ov">Sequência do grupo</span>
          <Link className="c-row" href={R.grupo(g.id)} aria-label={`Ver o ${g.nome}: ${pessoasLabel}`} style={{ gap: 2, minHeight: 44, padding: '0 4px 0 8px', color: '#FFFFFF' }}>
            <span className="c-stk">
              {nomes.slice(0, 4).map((id) => (
                <Avatar key={id} person={id} size="s" ring={id === db.meId ? 'eu' : 'grupo'} decorative />
              ))}
            </span>
            <Icon name="seta-dir" size={16} />
          </Link>
        </div>
        <div className="c-col" style={{ position: 'absolute', left: 16, right: 16, bottom: 10, gap: 2 }}>
          <div className="c-row" style={{ gap: 8, alignItems: 'flex-end' }}>
            <Icon name="chama" size={30} color="var(--c-fire)" style={{ marginBottom: 6 }} />
            <span className="c-num" style={{ fontSize: 'calc(66px * var(--c-dz))', lineHeight: 0.9, color: 'var(--c-fire)', textShadow: '0 0 calc(26px * var(--c-glow)) color-mix(in srgb, var(--c-fire) 55%, transparent)' }}>
              {n}
            </span>
            <span className="c-d c-h2" style={{ color: '#FFFFFF', paddingBottom: 4 }}>
              {semanasTxt}
            </span>
          </div>
          <span className="c-xs" style={{ color: '#FFFFFF' }}>
            treinando juntos · <b>{nestaSemana}</b> nesta semana
          </span>
        </div>
      </div>
      <div className="c-col" style={{ padding: '12px 16px 14px', gap: 10 }}>
        <DiasSemana dias={dias} />
        <div className="c-legend" style={{ justifyContent: 'center', marginTop: -2 }}>
          <span>
            <i className="c-dot" />
            em grupo
          </span>
          <span>
            <i className="c-dot s" />
            {gEu(db, 'sozinho', 'sozinha')}
          </span>
          <span>
            <i className="c-dayck hj" style={{ width: 12, height: 12, margin: 0, borderWidth: 1.5 }} />
            hoje
          </span>
        </div>
        <Link className="c-row" href={href} aria-label={hrefLabel} style={rowStyle}>
          {fig}
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{titulo}</span>
            {sub && <span className="c-xs c-mute">{sub}</span>}
          </div>
        </Link>
      </div>
    </section>
  )
}

const rowStyle: CSSProperties = { gap: 14, padding: '10px 12px', borderRadius: 14, background: 'var(--c-card2)' }
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const nbsp = (s: string) => s.replace(/ /g, ' ')
const doDo = (nome: string) => (/^(Caminhada|Corrida|Turma|Galera)/i.test(nome) ? `da ${nome}` : `do ${nome}`)

/** Sem grupo ainda (quem acabou de chegar): a chama acende com um grupo. */
function SemGrupo(p: WProps) {
  const { db } = useDB()
  const conv = S.convitesPendentes(db).find((i) => i.tipo === 'grupo')
  const de = conv ? S.pessoa(db, conv.deId) : null
  const g = conv?.grupoId ? S.grupo(db, conv.grupoId) : null
  if (p.size === 'P') {
    return (
      <Link {...wattr(p)} className="c-card c-w sm" href={R.grupos} aria-label="Sequência: entre num grupo pra acender a chama. Ver grupos" style={{ gap: 8 }}>
        <div className="c-wh">
          <span className="c-lbl">Sequência</span>
        </div>
        <div className="c-row" style={{ gap: 6, alignItems: 'flex-end' }}>
          <Icon name="chama-linha" size={24} color="var(--c-mute)" style={{ marginBottom: 6 }} />
          <span className="c-num c-mute" style={{ fontSize: 'calc(46px * var(--c-dz) * var(--c-fs))' }}>
            0
          </span>
        </div>
        <span className="c-xs c-mute c-mta">{g ? `Convite pro ${g.nome}` : 'Acende com um grupo'}</span>
      </Link>
    )
  }
  return (
    <section {...wattr(p)} className={`c-card c-w${p.hi ? ' hi' : ''}`} aria-label="Sequência do grupo">
      <div className="c-wh">
        <span className="c-lbl">Sequência do grupo</span>
        <Link className="c-lk" href={R.grupos}>
          Grupos
        </Link>
      </div>
      <div className="c-row" style={{ gap: 14 }}>
        <Fig soon label="A chama ainda apagada">
          <Icon name="chama-linha" size={24} />
        </Fig>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-b">A chama acende quando você treina com um grupo</span>
          <span className="c-xs c-mute">Cada semana com todo mundo treinando vira uma semana na sequência.</span>
        </div>
      </div>
      <Link className="c-btn sec sm in" href={R.grupos} style={{ ...quebra, gap: 8 }}>
        <Icon name="grupos" size={20} color="var(--c-grp-t)" />
        {g && de ? `Ver o convite ${deArt(de)} ${de.nome} pro ${g.nome}` : 'Achar um grupo'}
      </Link>
    </section>
  )
}
