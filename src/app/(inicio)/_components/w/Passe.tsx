'use client'
// Widget Passe da temporada. Completo: nível, barra com o tracejado do que hoje rende e, no rodapé,
// só o PRÓXIMO PRÊMIO GRÁTIS (nada de Premium no Início). Leve: sem XP nem número de nível, em treinos.
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { Icon, LevelBadge, XPBar, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { XP, diaMesCurto, fmtNum } from '@/lib/economy'
import { premiosGratisGanhos, proximoGratis, proximoPremioReal } from '../../_lib/inicio'
import { wattr, type WProps } from './comum'

const forte: CSSProperties = { color: 'var(--c-text)' }

export function Passe(p: WProps) {
  const { leve } = useModoJogo()
  return leve ? <PasseLeve {...p} /> : <PasseCompleto {...p} />
}

function PasseCompleto(p: WProps) {
  const { db } = useDB()
  const ps = S.passe(db)
  const t = S.temporadaAgora(db)
  const prog = ps.progresso
  const prox = proximoGratis(db)
  const agora = S.treinoDeAgora(db)
  const prev = S.previsaoXP(db, agora?.session.id ?? null)
  const gain = t.terminou ? 0 : prev.total
  const extra = prog.naTrilhaExtra
  const proxN = prog.proximo
  const linhas = prev.linhas.length
    ? prev.linhas.map((l) => ({ xp: l.xp, label: l.tipo === 'semana' ? 'sequência' : l.tipo === 'desafio' ? 'desafio' : l.tipo === 'treino' ? 'treino' : l.label }))
    : [
        { xp: XP.treino, label: 'treino' },
        { xp: XP.junto, label: 'junto' },
        { xp: XP.desafio, label: 'desafio' },
        { xp: XP.semana, label: 'sequência' },
      ]
  const aria = extra
    ? `${fmtNum(prog.feito)} de ${fmtNum(prog.total)} XP pra próxima estrela da trilha extra`
    : `${fmtNum(prog.feito)} de ${fmtNum(prog.total)} XP no nível ${prog.nivel} do passe.${gain ? ` ${agora ? 'O treino de hoje' : 'Um treino hoje'} pode somar ${gain}${prev.sobeNivel ? ` e passar pro nível ${prev.nivelDepois}` : ''}` : ''}`

  if (p.size === 'P') {
    return (
      <Link {...wattr(p)} className="c-card c-w sm" href={t.terminou ? R.passeFim : R.passe} aria-label={`Passe da temporada, nível ${prog.nivel}. ${t.terminou ? 'A temporada fechou.' : extra ? '' : `Faltam ${prog.faltam} XP pro ${proxN}.`} Ver o passe`} style={{ gap: 8 }}>
        <div className="c-row c-sb">
          <span className="c-lbl">Passe</span>
          <span className="c-xs c-ta c-b">{t.terminou ? 'fechou' : extra ? `★${prog.estrelas}` : `faltam ${prog.faltam}`}</span>
        </div>
        <div className="c-row" style={{ gap: 10 }}>
          <LevelBadge n={prog.nivel} sm />
          <span className="c-col" style={{ gap: 2 }}>
            <span className="c-b">Nível {prog.nivel}</span>
            <span className="c-xs c-tn">
              <b>{fmtNum(prog.feito)}</b>
              <span className="c-mute"> / {fmtNum(prog.total)}</span>
            </span>
          </span>
        </div>
        {!t.terminou && <XPBar value={prog.feito} max={prog.total} gain={gain} label={aria} />}
        <span className="c-xs c-mute c-mta">
          {t.terminou ? (
            <>A Largada acabou</>
          ) : prox ? (
            <>
              Próximo grátis: <b style={forte}>{prox.curto}</b>
            </>
          ) : (
            <>Trilha fechada</>
          )}
        </span>
      </Link>
    )
  }

  return (
    <section {...wattr(p)} className="c-card c-w" aria-label={`Passe da temporada, nível ${prog.nivel}`}>
      <div className="c-wh">
        <span className="c-lbl">Passe da temporada</span>
        <Link className="c-lk" href={R.missoes}>
          Como ganhar
        </Link>
      </div>
      <Link className="c-row" href={R.passe} aria-label={`Passe, nível ${prog.nivel} de 50. Ver o passe`} style={{ gap: 14 }}>
        <LevelBadge n={prog.nivel} label={`Passe, nível ${prog.nivel} de 50`} />
        <div className="c-col c-f1" style={{ gap: 3 }}>
          {t.terminou ? (
            // a temporada fechou: o XP não anda mais, então nada de "faltam"
            <span className="c-d c-h2">
              Fechou no nível <span className="c-ta">{prog.nivel}</span>
              {extra && prog.estrelas > 0 ? <> · ★{prog.estrelas}</> : null}
            </span>
          ) : extra ? (
            <span className="c-d c-h2">
              Faltam <span className="c-ta">{fmtNum(prog.faltam)} XP</span> pra ★{prog.estrelas + 1}
            </span>
          ) : (
            <span className="c-d c-h2">
              Faltam <span className="c-ta">{fmtNum(prog.faltam)} XP</span> pro {proxN}
            </span>
          )}
          <span className="c-sm c-mute">
            Temporada {ps.temporada.numero} · {ps.temporada.nome} · {t.terminou ? 'encerrada' : <>até&nbsp;{diaMesCurto(ps.temporada.fim).replace(' ', ' ')}</>}
          </span>
        </div>
      </Link>
      {!t.terminou && (
      <div className="c-col" style={{ gap: 6 }}>
        <XPBar value={prog.feito} max={prog.total} gain={gain} next={extra ? undefined : (proxN ?? undefined)} label={aria} />
        <div className="c-row c-sb c-xs">
          <span className="c-tn">
            <b>{fmtNum(prog.feito)}</b>
            <span className="c-mute"> / {fmtNum(prog.total)} XP</span>
          </span>
          {gain > 0 && (
            <span className="c-ta c-b">
              +{gain} hoje{prev.sobeNivel ? ` passa pro ${prev.nivelDepois}` : ''}
            </span>
          )}
        </div>
      </div>
      )}
      {!t.terminou && (
      <p className="c-xs c-mute" style={{ marginTop: -4 }}>
        {linhas.map((l, i) => (
          <span key={l.label + i}>
            {i > 0 && ' · '}
            <b style={forte}>+{l.xp}</b> {l.label}
          </span>
        ))}
      </p>
      )}
      {prox ? (
        <Link
          className="c-row"
          href={R.passeNivel(prox.nivel)}
          aria-label={`Próximo prêmio grátis: nível ${prox.nivel}, ${prox.curto}, ${prox.desc}. Ver o nível ${prox.nivel}`}
          style={rodape}
        >
          <span className="c-lico a" style={{ width: 36, height: 36 }}>
            <Icon name="ingresso" size={19} strokeWidth={2} />
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-sm c-b">
              Nível {prox.nivel} {prox.marco ? '★' : '·'} {prox.curto}
            </span>
            <span className="c-xs c-mute">Grátis: {prox.desc.replace(/ h\b/, ' h')}</span>
          </span>
          <Icon name="seta-dir" size={18} className="c-chev" />
        </Link>
      ) : (
        <Link className="c-row" href={t.terminou ? R.passeFim : R.passe} aria-label={t.terminou ? 'Ver o fim da temporada' : 'Ver a trilha extra no passe'} style={rodape}>
          <span className="c-lico a" style={{ width: 36, height: 36 }}>
            <Icon name="estrela" size={18} />
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-sm c-b">{t.terminou ? 'A Largada acabou' : 'Trilha extra'}</span>
            <span className="c-xs c-mute">{t.terminou ? 'Veja o que fica pra sempre' : '1 estrela a cada 600 XP'}</span>
          </span>
          <Icon name="seta-dir" size={18} className="c-chev" />
        </Link>
      )}
    </section>
  )
}
const rodape: CSSProperties = { gap: 12, minHeight: 56, margin: '-4px -16px -16px', padding: '6px 16px', borderTop: 'var(--c-bw) solid var(--c-div)' }

/** Leve: o próximo prêmio de verdade, em treinos; sem XP, sem barra de XP, sem número de nível. */
function PasseLeve(p: WProps) {
  const { db } = useDB()
  const ps = S.passe(db)
  const t = S.temporadaAgora(db)
  const real = proximoPremioReal(db)
  const prox = proximoGratis(db)
  const ganhos = premiosGratisGanhos(db)
  const proj = S.projecaoFim(db)
  const nome = real?.curto ?? 'Trilha fechada'
  const aria = real
    ? `Passe da Temporada ${ps.temporada.nome}, trilha grátis: ${ganhos} prêmios já são seus. Próximo prêmio de verdade: ${real.curto}, faltam uns ${real.treinos} treinos. Ver o passe`
    : `Passe da Temporada ${ps.temporada.nome}: ${ganhos} prêmios são seus. Ver o passe`

  if (p.size === 'P') {
    return (
      <Link {...wattr(p)} className="c-card c-w sm" href={t.terminou ? R.passeFim : R.passe} aria-label={aria} style={{ gap: 6 }}>
        <div className="c-wh">
          <span className="c-lbl">Passe · {ps.temporada.nome}</span>
        </div>
        <span className="c-lico a" style={{ width: 40, height: 40 }}>
          <Icon name={real?.level.gratis.tipo === 'servico' ? 'ingresso' : real?.level.gratis.tipo === 'fechamento' ? 'bandeira' : 'medalha'} size={20} />
        </span>
        <span className="c-col" style={{ gap: 1 }}>
          <span className="c-b">{nome}</span>
          {real && <span className="c-xs c-mute">faltam uns {real.treinos} treinos</span>}
        </span>
        <span className="c-xs c-mta">
          <b className="c-ta">{ganhos} prêmios</b> já são seus
        </span>
      </Link>
    )
  }

  return (
    <section {...wattr(p)} className="c-card c-w" aria-label={`Passe da temporada ${ps.temporada.nome}`}>
      <div className="c-wh">
        <span className="c-lbl">Passe · {ps.temporada.nome}</span>
        <Link className="c-lk" href={t.terminou ? R.passeFim : R.passe}>
          Ver o passe
        </Link>
      </div>
      {real ? (
        <Link className="c-row" href={R.passeNivel(real.level.nivel)} aria-label={`Próximo prêmio de verdade: ${real.curto}. Faltam uns ${real.treinos} treinos. Ver o prêmio`} style={{ gap: 14 }}>
          <span className="c-lico a" style={{ width: 52, height: 52 }}>
            <Icon name={real.level.gratis.tipo === 'servico' ? 'ingresso' : real.level.gratis.tipo === 'fechamento' ? 'bandeira' : 'medalha'} size={24} />
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-xs c-mute">Próximo prêmio de verdade</span>
            <span className="c-d c-h2">{real.curto}</span>
            <span className="c-sm c-ta c-b">faltam uns {real.treinos} treinos</span>
          </span>
          <Icon name="seta-dir" size={18} className="c-chev" />
        </Link>
      ) : (
        <span className="c-d c-h2">{t.terminou ? 'A Largada acabou' : 'Trilha fechada'}</span>
      )}
      <p className="c-sm c-mute">
        {real && real.level.nivel === 50 && proj.data && !t.terminou ? (
          <>
            No seu ritmo, você chega lá por volta de <b style={forte}>{diaMesCurto(proj.data)}</b>.{' '}
          </>
        ) : null}
        <b style={forte}>{ganhos} prêmios</b> já são seus{prox && prox.nivel !== real?.level.nivel ? <>; o próximo é {prox.comArtigo}</> : null}.
      </p>
    </section>
  )
}
