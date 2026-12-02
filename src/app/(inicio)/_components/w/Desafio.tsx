'use client'
// Widget Desafio do grupo. Prêmio pelo modo: Completo +80 XP; Leve a figurinha/medalha; Zen sem prêmio.
import Link from 'next/link'
import { Icon, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { diaNome, doGrupo, proximoGratis } from '../../_lib/inicio'
import { Fig, LinhaChip, wattr, type WProps } from './comum'

export function Desafio(p: WProps) {
  const { db } = useDB()
  const { completo, leve } = useModoJogo()
  const g = S.grupoPrincipal(db)
  const des = g ? S.desafioDaSemana(db, g.id) : null
  const t = S.temporadaAgora(db)

  if (!g || !des) {
    const msg = t.terminou ? 'A temporada acabou. Os desafios voltam na T2.' : g ? 'Sem desafio nesta semana.' : 'Entre num grupo pra ter desafio.'
    return (
      <Link {...wattr(p)} className={`c-card c-w${p.size === 'P' ? ' sm' : ''}`} href={g ? R.desafios : R.grupos} aria-label={`Desafio do grupo: ${msg} Ver desafios`} style={{ gap: 6 }}>
        <div className="c-wh">
          <span className="c-lbl">Desafio</span>
        </div>
        <span className="c-lico g" style={{ width: 40, height: 40 }}>
          <Icon name="trofeu" size={20} />
        </span>
        <span className="c-sm c-b">{msg}</span>
        <span className="c-xs c-mute c-mta">{g ? 'Ver os concluídos' : 'Ver grupos'}</span>
      </Link>
    )
  }

  const ch = des.challenge
  const fim = diaNome(ch.fim)
  const agora = S.treinoDeAgora(db)
  const prev = S.previsaoXP(db, agora?.session.id ?? null)
  const prox = proximoGratis(db)
  const fechaHoje = !des.fechou && prev.fechaDesafio
  const passos = Array.from({ length: des.meta }, (_, i) => des.dias[i] ?? null)
  const steps = (gap: number) => (
    <div className="c-steps" style={{ gap }}>
      {passos.map((d, i) => (
        <i key={i} className={d ? (d.emGrupo ? '' : 's') : 'nx'} />
      ))}
    </div>
  )
  const premioLeve = fechaHoje && prev.sobeNivel && prox ? prox : null
  const aria = `Desafio do grupo: ${des.meus} de ${des.meta} treinos na semana${completo ? `, vale ${ch.premio.xp} XP` : ''}${des.fechou ? '. Fechou' : ''}${leve && premioLeve ? `. Fechando hoje, você libera ${premioLeve.comArtigo}` : ''}. Ver desafios`

  if (p.size === 'P') {
    if (completo) {
      return (
        <Link {...wattr(p)} className="c-card c-w sm" href={R.desafios} aria-label={aria} style={{ gap: 6 }}>
          <LinhaChip
            chip={
              <span className="c-tag a" style={{ height: 24 }}>
                {des.fechou && <Icon name="check" size={12} />}+{ch.premio.xp} XP
              </span>
            }
          >
            <span className="c-lbl">Desafio</span>
          </LinhaChip>
          <span className="c-num c-tg" style={{ fontSize: 'calc(44px * var(--c-dz) * var(--c-fs))', marginTop: 2 }}>
            {des.meus}
            <span style={{ fontSize: '.55em', color: 'var(--c-mute)' }}>/{des.meta}</span>
          </span>
          <span className="c-sm c-b">treinos na semana</span>
          <span className="c-xs c-mute">{des.fechou ? 'Fechou! Todo mundo junto' : `até ${fim}`}</span>
          <div className="c-steps c-mta" style={{ gap: 4, marginTop: 6 }}>
            {passos.map((d, i) => (
              <i key={i} className={d ? (d.emGrupo ? '' : 's') : 'nx'} />
            ))}
          </div>
        </Link>
      )
    }
    return (
      <Link {...wattr(p)} className="c-card c-w sm" href={R.desafios} aria-label={aria} style={{ gap: 6 }}>
        <div className="c-wh">
          <span className="c-lbl">Desafio</span>
        </div>
        <span className="c-num c-tg" style={{ fontSize: 'calc(46px * var(--c-dz) * var(--c-fs))' }}>
          {des.meus}
          <span style={{ fontSize: '.55em', color: 'var(--c-mute)' }}>/{des.meta}</span>
        </span>
        {steps(4)}
        {leve && premioLeve ? (
          <div className="c-row c-mta" style={{ gap: 10, marginTop: 4 }}>
            <Fig soon size={40} label={`${premioLeve.comArtigo}, ainda não ganha`} />
            <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
              Fecha hoje: {premioLeve.comArtigo.replace(premioLeve.curto, '').replace(/^(a|o|um|uma) /, '').trim()} <b style={{ color: 'var(--c-text)' }}>{premioLeve.curto.replace(/ /g, ' ')}</b>
            </span>
          </div>
        ) : (
          <span className="c-xs c-mute c-mta" style={{ marginTop: 4 }}>
            {des.fechou ? 'Fechou! Todo mundo junto' : `treinos na semana · até ${fim}`}
          </span>
        )}
      </Link>
    )
  }

  // grande: ícone, meta, segmentos com os dias, prêmio do modo
  return (
    <Link {...wattr(p)} className="c-card c-w" href={R.desafios} aria-label={aria}>
      <div className="c-wh">
        <span className="c-lbl">Desafio {doGrupo(g)}</span>
        {completo && <span className="c-tag a">+{ch.premio.xp} XP</span>}
      </div>
      <div className="c-row" style={{ gap: 14 }}>
        <span className="c-lico g" style={{ width: 48, height: 48 }}>
          <Icon name="trofeu" size={24} />
        </span>
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-d c-h3">{ch.titulo}</span>
          <span className="c-xs c-mute">{des.fechou ? 'Fechou! Todo mundo junto' : `${ch.subtitulo} · até ${fim}`}</span>
        </span>
        <span className="c-num c-tg" style={{ fontSize: 'calc(40px * var(--c-dz) * var(--c-fs))' }}>
          {des.meus}
          <span style={{ fontSize: '.55em', color: 'var(--c-mute)' }}>/{des.meta}</span>
        </span>
      </div>
      <div className="c-col" style={{ gap: 6 }}>
        {steps(6)}
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${des.meta}, minmax(0, 1fr))`, gap: 6 }}>
          {passos.map((d, i) => (
            <span key={i} className="c-xs c-mute" style={{ textAlign: 'center' }}>
              {d ? `${d.sigla}${d.emGrupo ? '' : ' · só'}` : i === des.meus && fechaHoje ? 'hoje' : 'falta'}
            </span>
          ))}
        </div>
      </div>
      {completo && (
        <p className="c-xs c-mute">
          Fechando, <b style={{ color: 'var(--c-text)' }}>+{ch.premio.xp} XP</b> pra cada um e a semana conta na sequência.
        </p>
      )}
      {leve && premioLeve && (
        <div className="c-row" style={{ gap: 10 }}>
          <Fig soon size={40} label={`${premioLeve.comArtigo}, ainda não ganha`} />
          <span className="c-xs c-mute">
            Fecha hoje e libera {premioLeve.comArtigo}.
          </span>
        </div>
      )}
    </Link>
  )
}
