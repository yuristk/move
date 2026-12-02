'use client'
// /passe/missoes (CMissoes): as prontas e "Resgatar tudo" (economia: claimMissions), as abertas
// (dia, semana e mega), os desafios do grupo e quanto vale cada coisa.
import Link from 'next/link'
import { produce } from 'immer'
import { useState, type CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import { gEu } from '@/lib/pessoa'
import * as S from '@/lib/selectors'
import { claimMissions, fmtKm, fmtNum, levelForXP, levelProgress, passLevel, progressoDesafio, rsvp, TETO_DIARIO } from '@/lib/economy'
import type { DB, Mission } from '@/lib/types'
import { R } from '@/lib/routes'
import { LevelBadge, Screen, ScreenSkeleton, TopBar, XPBar, useToast } from '@/components'
import { diaLongo, grupoDasProntas, linhaMissao, linhaTemporada, nomeLongo, nomeMarco, premioDe, proximoDobro, rotaDaMissao, rotuloCurto } from '../nivel/_lib/passe'
import { Ic } from '../nivel/_components/art'
import { ZenAviso } from '../nivel/_components/pecas'
import { MetaSheet } from './_components/MetaSheet'
import { ResgateSheet, type Resgate } from './_components/ResgateSheet'

function iconeDaMissao(m: Mission) {
  switch (m.regra) {
    case 'treino-junto-hoje':
    case 'junto-semana':
    case 'pessoas-diferentes':
      return <Ic.pessoas />
    case 'outra-modalidade':
      return <Ic.nadar />
    case 'encontro':
      return <Ic.local />
    case 'modalidade-nova':
      return <Ic.estrelaLinha />
    case 'quiz':
    case 'quizzes-semana':
      return <Ic.dica />
    case 'boa':
      return <Ic.coracao />
    case 'marcar-treino':
      return <Ic.calendario />
    case 'sequencia':
      return <Ic.chamaLinha size={19} sw={2} />
    case 'alongamento':
      return <Ic.ajustes size={19} />
    default:
      return <Ic.raio size={19} />
  }
}

const XP_ROTULO: Record<string, [string, string?]> = {
  junto: ['treinar junto'],
  'eu-vou': ['"Eu vou"'],
  semana: ['semana fechada'],
  desafio: ['desafio semanal'],
  encontro: ['encontro TB3'],
  convite: ['convite que treina'],
  surpresa: ['treino surpresa', 'foto até 23h59'],
  'em-casa': ['treino em casa', '1 por semana'],
  receita: ['receita feita'],
  quiz: ['quiz da dica'],
}

export default function MissoesPage() {
  const { db, update, ready } = useDB()
  const toast = useToast()
  const [resgate, setResgate] = useState<Resgate | null>(null)
  const [metaAberta, setMetaAberta] = useState(false)

  if (!ready) return <ScreenSkeleton nav="inicio" padTop={26} header="interna" />
  if (db.settings.modoJogo === 'zen') return <ZenAviso titulo="Missões" label={linhaTemporada(db).label} />

  const leve = db.settings.modoJogo === 'leve'
  const eu = S.me(db)
  const lp = levelProgress(eu.xp)
  const nivel = lp.nivel
  const tl = linhaTemporada(db)
  const ms = S.missoes(db)
  const grupos = grupoDasProntas(ms.prontas)
  const prox = lp.proximo
  const sobe = ms.xpProntas > 0 && eu.xp + ms.xpProntas >= lp.fim
  const nivelDepois = levelForXP(eu.xp + ms.xpProntas)
  const pg = S.passe(db).proximoGratis
  // no Leve não aparece número de nível nem XP
  const marcoTxt = pg ? (pg.marco ? `Marco ${nomeMarco(pg.nivel)}: ${premioDe(db, pg.nivel, 'gratis') ? descrMarco(db, pg.nivel) : pg.nome}` : `Próximo prêmio: ${nomeLongo(premioDe(db, pg.nivel, 'gratis')!)}${leve ? '' : ` no ${pg.nivel}`}`) : leve ? 'Trilha fechada: cada estrela vira 1 Turbo de presente' : 'Trilha fechada: cada 600 XP vira 1 estrela'
  const metaAtual = db.settings.metaSemana
  const metaNova = db.settings.metaSemanaProxima

  const resgatar = () => {
    // calcula o resultado no estado de agora (é o mesmo que o update vai aplicar)
    const box: { v: Resgate | null } = { v: null }
    produce(db, (d) => {
      const r = claimMissions(d as DB)
      box.v = {
        ok: r.ok,
        missoes: r.missoes,
        xp: r.xp,
        de: r.award.de,
        para: r.award.para,
        niveis: [...r.award.niveis],
        premios: r.award.premios.filter((x) => x.faixa === 'gratis').map((x) => ({ id: x.id, nivel: x.nivel, tipo: x.tipo, refs: [...x.refs], nome: x.nome })),
        estrelas: [...r.award.estrelas],
      }
    })
    if (!box.v?.ok) {
      toast('Nenhuma missão pronta pra resgatar agora.')
      return
    }
    update((d) => {
      claimMissions(d)
    })
    setResgate(box.v)
  }

  // desafios do grupo
  const grupo = S.grupoPrincipal(db)
  const ativos = grupo ? S.desafiosAtivos(db, grupo.id) : []
  const concluidos = grupo ? S.desafiosConcluidos(db, grupo.id) : []
  const semana = grupo ? S.desafioDaSemana(db, grupo.id) : null
  const seq = grupo ? S.sequencia(db, grupo.id) : null
  const agora = S.treinoDeAgora(db)
  const sessaoGrupo = agora && agora.session.grupoId === grupo?.id ? agora : (S.proximasSessoes(db).find((s) => s.session.grupoId === grupo?.id) ?? null)
  const somaCh =
    ativos.find((c) => c.tipo !== 'treinos-semana') ??
    db.challenges
      .filter((c) => c.grupoId === grupo?.id && (c.tipo === 'km' || c.tipo === 'minutos') && c.estado !== 'futuro' && Date.parse(c.fim) >= Date.parse(db.clock) - 3 * 86400_000)
      .sort((a, b) => Date.parse(b.fim) - Date.parse(a.fim))[0] ??
    null
  const somaProg = somaCh ? progressoDesafio(db, somaCh) : null
  // você primeiro, como no desenho
  const somaQuem = somaCh ? [...somaCh.participantes].sort((a, b) => Number(b === db.meId) - Number(a === db.meId)) : []
  const nomeGrupoCurto = grupo ? grupo.nome.replace(/ das? .*$/, '') : ''

  const meuRsvp = sessaoGrupo?.eu?.rsvp ?? null
  const euVou = () => {
    if (!sessaoGrupo) return
    const id = sessaoGrupo.session.id
    update((d) => {
      rsvp(d, id, 'vou')
    })
    toast(<>Presença confirmada: <b>{sessaoGrupo.session.titulo}</b></>, { undo: () => update((d) => void rsvp(d, id, 'nao')) })
  }

  const regra = (id: string) => db.xpRules.find((r) => r.id === id)
  const treino = regra('treino')
  const dobro = proximoDobro(db)
  const d11 = passLevel(12).xpAcumulado - passLevel(11).xpAcumulado
  const d41 = passLevel(42).xpAcumulado - passLevel(41).xpAcumulado

  return (
    <Screen nav="inicio" padTop={26}>
      <TopBar
        label={`${tl.label.replace(/^Temporada \d+ · /, '')} · semana ${tl.semana} de 12`}
        title={leve ? 'Missões' : 'Missões e XP'}
        back={R.inicio}
        backLabel="Voltar pro Início"
        right={
          <Link className="c-lk" href={R.passe}>
            Ver passe
            <Ic.dir size={14} sw={2.4} />
          </Link>
        }
      />

      {/* 1. o pico: as prontas, o nível e Resgatar tudo */}
      <section className="c-card hi" aria-label={leve ? 'Missões prontas' : 'Missões prontas e seu nível no passe'}>
        <div className="c-row" style={{ gap: 14 }}>
          {!leve && <LevelBadge n={nivel} size={54} label={`Nível ${nivel} de 50 no passe`} />}
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-lbl">{ms.prontas.length ? `${ms.prontas.length} ${ms.prontas.length === 1 ? 'missão pronta' : 'missões prontas'}` : tl.acabou ? 'Temporada encerrada' : 'Nenhuma missão pronta'}</span>
            <span className="c-d c-h2">
              {tl.acabou && !ms.prontas.length
                ? 'As missões voltam na T2'
                : ms.prontas.length
                  ? sobe && prox
                    ? leve
                      ? 'Resgata e libera um prêmio'
                      : `Resgata e chega no ${nivelDepois}`
                    : leve
                      ? 'Resgata e conta pro passe'
                      : `Resgata e soma +${ms.xpProntas} XP`
                  : leve
                    ? 'Faça as abertas aqui embaixo'
                    : prox
                      ? `Faltam ${fmtNum(lp.faltam)} XP pro ${prox}`
                      : `Faltam ${fmtNum(lp.faltam)} XP pra estrela`}
            </span>
            <span className="c-xs c-mute">{marcoTxt}</span>
          </div>
        </div>
        {!leve && (
          <div className="c-col" style={{ gap: 6 }}>
            <XPBar value={lp.feito} max={lp.total} gain={ms.xpProntas} next={prox ?? undefined} label={`${fmtNum(lp.feito)} de ${fmtNum(lp.total)} XP no nível ${nivel}.${ms.xpProntas ? ` As missões prontas somam ${ms.xpProntas}${sobe && prox ? ` e passam pro nível ${prox}` : ''}` : ''}`} />
            <div className="c-row c-sb c-xs">
              <span className="c-tn">
                <b>{fmtNum(lp.feito)}</b>
                <span className="c-mute">
                  {' '}
                  / {fmtNum(lp.total)} XP · faltam {fmtNum(lp.faltam)}
                </span>
              </span>
              {ms.xpProntas > 0 && (
                <span className="c-ta c-b">
                  +{ms.xpProntas}
                  {sobe && prox ? ` passa pro ${prox}` : ''}
                </span>
              )}
            </div>
          </div>
        )}
        {grupos.length > 0 && (
          <ul className="c-g3" aria-label="Prontas pra resgatar" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 8 }}>
            {grupos.map((g) => (
              <li key={g.id} className="c-col" style={{ gap: 3, padding: '8px 10px', borderRadius: 14, background: 'var(--c-card2)' }}>
                <span className="c-row" style={{ gap: 6 }}>
                  <i style={{ width: 20, height: 20, flex: 'none', borderRadius: '50%', background: 'var(--c-acc)', color: 'var(--c-acc-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Ic.check size={12} sw={3.6} />
                  </i>
                  {!leve && (
                    <b className="c-num c-ta" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>
                      +{g.xp}
                    </b>
                  )}
                </span>
                <span className="c-xs c-b">{g.texto}</span>
              </li>
            ))}
          </ul>
        )}
        {ms.prontas.length > 0 ? (
          <>
            <button type="button" className="c-btn" onClick={resgatar}>
              <Ic.presente />
              Resgatar tudo{leve ? '' : ` +${ms.xpProntas}`}
            </button>
            <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -4 }}>
              Esqueceu? Domingo, 23h59, o app resgata sozinho.
            </p>
          </>
        ) : (
          !tl.acabou && <p className="c-xs c-mute">Quando uma missão aberta fica pronta, ela cai aqui. Domingo, 23h59, o app resgata sozinho.</p>
        )}
        {tl.acabou && (
          <Link className="c-btn sec" href={R.passeFim}>
            Ver o fim da temporada
          </Link>
        )}
      </section>

      {/* 2. missões abertas + a meta da semana */}
      <div className="c-sec">
        <h2 className="c-st">Missões abertas</h2>
        <button type="button" className="c-lk" onClick={() => setMetaAberta(true)} aria-label={`Sua meta é treinar ${metaAtual} dias por semana${metaNova ? `; a partir de segunda, ${metaNova}` : ''}. Mudar a meta (vale a partir da próxima segunda)`} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer' }}>
          Meta: {metaAtual} dias{metaNova ? ` (${metaNova} na segunda)` : ''} · Mudar
        </button>
      </div>
      {ms.abertas.length ? (
        <section className="c-card tight" aria-label="Missões abertas">
          {ms.abertas.map((m, i) => {
            const rota = rotaDaMissao(m)
            const conteudo = (
              <>
                <span className="c-lico" style={{ width: 36, height: 36, color: 'var(--c-text)' }} aria-hidden="true">
                  {iconeDaMissao(m)}
                </span>
                <span className="c-col c-f1" style={{ gap: 2 }}>
                  <span className="c-row" style={{ gap: 8, alignItems: 'baseline' }}>
                    <span className="c-sm c-b c-f1">{m.titulo}</span>
                    {!leve && (
                      <b className="c-num c-ta" style={{ fontSize: 'calc(18px * var(--c-dz) * var(--c-fs))' }}>
                        +{m.xp}
                      </b>
                    )}
                  </span>
                  <span className="c-xs c-mute">{linhaMissao(m)}</span>
                </span>
              </>
            )
            const st: CSSProperties = { minHeight: 48, gap: 12, borderBottom: i < ms.abertas.length - 1 ? 'var(--c-bw) solid var(--c-div)' : 0 }
            return rota ? (
              <Link key={m.id} className="c-row" href={rota} style={st} aria-label={`${m.titulo}${leve ? '' : `, +${m.xp} XP`}. ${linhaMissao(m)}. Ir fazer`}>
                {conteudo}
              </Link>
            ) : (
              <div key={m.id} className="c-row" style={st}>
                {conteudo}
              </div>
            )
          })}
        </section>
      ) : (
        <p className="c-sm c-mute">Nenhuma missão aberta agora.</p>
      )}
      {/* 3. desafios do grupo */}
      <div className="c-sec">
        <h2 className="c-st">
          Desafios <span className="c-mute">· {ativos.length} {ativos.length === 1 ? 'ativo' : 'ativos'}</span>
        </h2>
        <Link className="c-lk" href={`${R.desafios}#aba-concluidos`} aria-label={`Ver os ${concluidos.length} desafios concluídos`}>
          {concluidos.length} {concluidos.length === 1 ? 'concluído' : 'concluídos'}
          <Ic.dir size={14} sw={2.4} />
        </Link>
      </div>

      {grupo && semana && (
        <section className="c-card ph" aria-label={`Desafio da semana do ${grupo.nome}`}>
          <div className="c-photo" style={{ minHeight: 112, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 6, padding: '10px 16px 10px' }}>
            <img src={grupo.capa} alt={`${grupo.nome} treinando junto`} style={{ objectPosition: 'center 12%' }} />
            <span className="c-tag ov" style={{ position: 'absolute', top: 10, right: 12, gap: 5, letterSpacing: 0.5 }}>
              <Ic.relogio size={12} sw={2.6} />
              {semana.fechou ? 'Fechado' : `Até ${diaLongo(semana.challenge.fim)}`}
            </span>
            <div className="c-row" style={{ alignItems: 'flex-end', gap: 12 }}>
              <div className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-tag ov" style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
                  Desafio da semana
                </span>
                <h3 className="c-d c-h2" style={{ color: '#FFFFFF' }}>
                  {semana.challenge.titulo}
                </h3>
                <span className="c-xs" style={{ color: '#FFFFFF' }}>
                  {grupo.nome} · {semana.challenge.subtitulo}
                </span>
              </div>
              <span className="c-num" style={{ fontSize: 'calc(46px * var(--c-dz) * var(--c-fs))', color: 'var(--c-grp)' }}>
                {semana.meus}
                <span style={{ fontSize: '.55em', color: '#FFFFFF' }}>/{semana.meta}</span>
              </span>
            </div>
          </div>
          <div className="c-col" style={{ padding: '12px 16px 12px', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(semana.meta, semana.dias.length)}, minmax(0, 1fr))`, gap: 6 }}>
              {semana.dias.map((dd) => (
                <div key={dd.activityId} className={['c-day', dd.emGrupo ? 'g' : 's'].join(' ')} role="img" aria-label={`${diaLongo(dd.dia + 'T12:00:00-03:00').replace(/^./, (c) => c.toUpperCase())}: treino ${dd.emGrupo ? 'em grupo' : gEu(db, 'sozinho', 'sozinha')}`} style={{ aspectRatio: 'auto', height: 36, gap: 6, fontSize: 'calc(13px * var(--c-fs))' }}>
                  {dd.emGrupo ? <Ic.pessoas size={17} sw={2.2} /> : <Ic.pessoa />}
                  {dd.sigla}
                </div>
              ))}
              {Array.from({ length: Math.max(0, semana.meta - semana.dias.length) }, (_, k) =>
                k === 0 && agora ? (
                  <div key={`f${k}`} className="c-day hj" role="img" aria-label={`Hoje: o ${semana.dias.length + 1}º treino pode ser a ${agora.session.titulo.toLowerCase()}`} style={{ aspectRatio: 'auto', height: 36, borderStyle: 'dashed', fontSize: 'calc(13px * var(--c-fs))' }}>
                    hoje?
                  </div>
                ) : (
                  <div key={`f${k}`} className="c-day fut" role="img" aria-label="Treino que ainda falta" style={{ aspectRatio: 'auto', height: 36 }} />
                ),
              )}
            </div>
            <p className="c-row c-sm" style={{ gap: 10, alignItems: 'flex-start' }}>
              <span className="c-lico f" style={{ width: 34, height: 34 }}>
                <Ic.chamaLinha />
              </span>
              <span className="c-f1">
                {semana.fechou ? (
                  <>
                    Fechado!{leve ? '' : <> <b className="c-ta">+{semana.challenge.premio.xp} XP</b> pra cada um</>} e a chama do {nomeGrupoCurto} tá em <b className="c-tf">{seq?.semanas} semanas</b>.
                  </>
                ) : (
                  <>
                    Fechou o {semana.meta}º?{leve ? ' A' : <> <b className="c-ta">+{semana.challenge.premio.xp} XP</b> pra cada um e a</>} chama do {nomeGrupoCurto} vira <b className="c-tf">{seq?.vira} semanas</b>
                    {seq?.bateRecorde ? ', recorde' : ''}.
                  </>
                )}
              </span>
            </p>
            {sessaoGrupo && (
              <div className="c-row" style={{ gap: 8, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
                <span className="c-col c-f1" style={{ gap: 2 }}>
                  <span className="c-b">{sessaoGrupo.session.titulo}</span>
                  <span className="c-row c-xs c-mute" style={{ gap: 6 }}>
                    <span className="c-stk">
                      {sessaoGrupo.participantes
                        .filter((p) => p.rsvp === 'vou' || p.presente)
                        .slice(0, 3)
                        .map((p) => (
                          <img key={p.person.id} className="c-av xs g" src={p.person.foto} alt={p.person.nome} />
                        ))}
                    </span>
                    {sessaoGrupo.participantes.some((p) => p.rsvp === 'vou' || p.presente) ? 'vão também' : sessaoGrupo.quando}
                  </span>
                </span>
                {meuRsvp === 'vou' ? (
                  <span className="c-row" style={{ gap: 2, flex: 'none' }}>
                    <span className="c-conf" role="status" aria-label={`Você confirmou: ${sessaoGrupo.session.titulo}, ${sessaoGrupo.quando}`}>
                      <i>
                        <Ic.check size={14} sw={3.2} />
                      </i>
                      Confirmado
                    </span>
                    <Link className="c-lk" href={R.agenda} aria-label={`Mudar presença: ${sessaoGrupo.session.titulo}`} style={{ minWidth: 44, justifyContent: 'center' }}>
                      Mudar
                    </Link>
                  </span>
                ) : (
                  <button type="button" className="c-btn sm" onClick={euVou} style={{ flex: 'none' }}>
                    Eu vou
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {grupo && somaCh && somaProg && (
        <section className="c-card" aria-label={`Desafio de ${somaCh.tipo === 'km' ? 'quilômetros' : 'minutos'} somados do ${grupo.nome}`} style={{ gap: 8 }}>
          <div className="c-row c-sb">
            <span className="c-lbl">
              {somaCh.tipo === 'km' ? 'Km' : 'Minutos'} de {mesDe(somaCh.fim)} · {nomeGrupoCurto}
            </span>
            <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
              <Ic.relogio size={13} sw={2.4} />
              {somaCh.estado === 'concluido' ? 'fechado' : `até ${diaLongo(somaCh.fim)}`}
            </span>
          </div>
          <div className="c-row" style={{ gap: 8, alignItems: 'flex-end' }}>
            <span className="c-num c-tg" style={{ fontSize: 'calc(40px * var(--c-dz) * var(--c-fs))' }}>
              {somaCh.tipo === 'km' ? fmtKmCurto(somaProg.total) : fmtNum(somaProg.total)}
            </span>
            <span className="c-d c-h3 c-mute c-f1" style={{ paddingBottom: 3 }}>
              / {fmtNum(somaCh.meta)} {somaCh.tipo === 'km' ? 'km' : 'min'}
            </span>
            <span className="c-xs c-mute" style={{ textAlign: 'right', maxWidth: 150 }}>
              {somaProg.faltam > 0 ? (
                <>
                  Faltam <b className="c-tg">{somaCh.tipo === 'km' ? `${fmtKmCurto(somaProg.faltam)} km` : `${fmtNum(somaProg.faltam)} min`}</b>
                  {agora && agora.session.grupoId === somaCh.grupoId && somaCh.tipo === 'km' && (agora.session.metaKm ?? 0) * Math.max(1, agora.participantes.filter((p) => p.rsvp === 'vou' || p.presente).length + 1) >= somaProg.faltam ? ': a corrida de hoje fecha' : ''}
                </>
              ) : (
                'Fechou! Selo no mural do grupo'
              )}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 3, height: 12 }} role="img" aria-label={`Quem somou: ${somaQuem.map((id) => `${id === db.meId ? 'você' : (S.pessoa(db, id)?.nome ?? id)} ${somaCh.tipo === 'km' ? `${fmtKmCurto(somaProg.porPessoa[id] ?? 0)} km` : `${fmtNum(somaProg.porPessoa[id] ?? 0)} min`}`).join(', ')}.${somaProg.faltam > 0 ? ` Faltam ${somaCh.tipo === 'km' ? `${fmtKmCurto(somaProg.faltam)} km` : `${somaProg.faltam} min`}` : ''}`}>
            {somaQuem.map((id, i) => {
              const v = somaProg.porPessoa[id] ?? 0
              const pct = Math.max(0, Math.min(100, (v / somaCh.meta) * 100))
              const cor = i === 0 ? 'var(--c-grp)' : `color-mix(in srgb, var(--c-grp) ${i === 1 ? 66 : 40}%, var(--c-card2))`
              return <i key={id} style={{ display: 'block', width: `${pct}%`, borderRadius: i === 0 ? '6px 2px 2px 6px' : 2, background: cor }} />
            })}
            {somaProg.faltam > 0 && <i style={{ display: 'block', flex: 1, borderRadius: '2px 6px 6px 2px', border: '1.5px dashed var(--c-line2)' }} />}
          </div>
          <div className="c-row c-sb" style={{ gap: 8, marginTop: -2 }} aria-hidden="true">
            {somaQuem.map((id) => {
              const p = S.pessoa(db, id)
              const v = somaProg.porPessoa[id] ?? 0
              return (
                <span key={id} className="c-row" style={{ gap: 5 }}>
                  <img className={['c-av xs', id === db.meId ? 'me' : 'g'].join(' ')} src={p?.foto} alt="" />
                  <span className="c-xs c-tn">
                    <b>{somaCh.tipo === 'km' ? fmtKmCurto(v) : fmtNum(v)}</b> {id === db.meId ? 'você' : p?.nome}
                  </span>
                </span>
              )
            })}
          </div>
        </section>
      )}

      {grupo && !semana && !somaCh && <p className="c-sm c-mute">Nenhum desafio ativo no {grupo.nome} agora. Que tal criar um?</p>}

      <div className="c-row" id="criar" style={{ gap: 10, marginTop: -2 }}>
        <span className="c-lbl" style={{ flex: 'none' }}>
          Criar
        </span>
        <div data-bleed="" style={{ flex: 1, minWidth: 0, marginRight: -18, paddingRight: 18, overflowX: 'auto', scrollbarWidth: 'none' }}>
          <div className="c-row" role="group" aria-label="Criar um desafio pro grupo" style={{ gap: 6, width: 'max-content' }}>
            {[
              ['treinos-semana', 'Treinos na semana'],
              ['minutos', 'Minutos somados'],
              ['km', 'Km somados'],
              ['dias-sem-faltar', '30 dias sem faltar'],
            ].map(([tipo, txt]) => (
              <Link key={tipo} className="c-chip" href={`${R.desafios}?criar=${tipo}#criar`} style={{ padding: '0 13px 0 10px' }}>
                <Ic.mais />
                {txt}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* 4. quanto vale cada coisa */}
      <div className="c-sec">
        <h2 className="c-st">{leve ? 'Como conta' : 'Quanto vale cada coisa'}</h2>
        <Link className="c-lk" href={R.jogo}>
          Modo de jogo
        </Link>
      </div>
      {leve ? (
        <section className="c-card" aria-label="Como as missões contam no modo Leve" style={{ gap: 8 }}>
          <p className="c-sm">
            <b>No modo Leve o app não mostra XP.</b> <span className="c-mute">As missões e os treinos continuam contando pro passe, e os prêmios aparecem quando você chega neles.</span>
          </p>
          <p className="c-sm c-mute">Treino validado conta 1 por dia. Treinar junto, fechar a semana e o desafio do grupo contam mais.</p>
          <Link className="c-lk" href={R.jogo} style={{ alignSelf: 'flex-start' }}>
            Ver os números no modo Completo
            <Ic.dir size={14} />
          </Link>
        </section>
      ) : (
        <section className="c-card" aria-label="Quanto vale cada coisa em XP e as regras" style={{ gap: 8 }}>
          <div className="c-row" style={{ gap: 8, alignItems: 'flex-start' }}>
            <b className="c-num c-ta" style={{ flex: 'none', minWidth: 'calc(44px * var(--c-fs))', fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>
              +{treino?.xp ?? 100}
            </b>
            <span className="c-col" style={{ gap: 2 }}>
              <span className="c-sm">
                treino validado <span className="c-mute">· {treino?.limite ?? '1 por dia, 6 por semana'}</span>
              </span>
              <span className="c-xs c-mute">Caminhada 25 min e corrida 15 min, com 2 km · academia 30 e natação 20 min na lista TB3</span>
            </span>
          </div>
          <ul className="c-g2" style={{ listStyle: 'none', margin: 0, padding: 0, rowGap: 4, columnGap: 8 }}>
            {Object.entries(XP_ROTULO).map(([id, [rot, sub]], i) => {
              const r = regra(id)
              if (!r) return null
              return (
                <li key={id} className="c-row" style={{ gap: 8, ...(sub ? { alignItems: 'flex-start' } : null) }}>
                  <b className="c-num c-ta" style={{ flex: 'none', minWidth: `calc(${i % 2 ? 34 : 44}px * var(--c-fs))`, fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>
                    +{r.xp}
                  </b>
                  {sub ? (
                    <span className="c-col" style={{ gap: 0 }}>
                      <span className="c-sm">{rot}</span>
                      <span className="c-xs c-mute">{sub}</span>
                    </span>
                  ) : (
                    <span className="c-sm">{rot}</span>
                  )}
                </li>
              )
            })}
          </ul>
          {dobro && (
            <p className="c-row c-sm" style={{ gap: 8 }}>
              <Ic.raio size={18} color="var(--c-acc-t)" />
              <span>
                <b className="c-ta">XP em dobro: {dobro}</b>
                <span className="c-mute"> · treino e junto</span>
              </span>
            </p>
          )}
          <hr className="c-hr" />
          <ul className="c-col" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 8 }}>
            <li className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <Ic.medidor style={{ marginTop: 1 }} />
              <span className="c-sm">
                <b>Teto de {TETO_DIARIO} XP por dia.</b> <span className="c-mute">Encontro, desafio, semana fechada e missões ficam fora.</span>
              </span>
            </li>
            <li className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <Ic.escada style={{ marginTop: 1 }} />
              <span className="c-sm">
                <b>Uns 200 XP por nível do passe.</b>{' '}
                <span className="c-mute">
                  {d11} do 11 ao 40, {d41} do 41 ao 50; 1 e 2 vêm de presente.
                </span>
              </span>
            </li>
            <li className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <Ic.escudoLinha style={{ marginTop: 1 }} />
              <span className="c-sm">
                <b>XP igual pra todos.</b> <span className="c-mute">O Premium não ganha XP, turbo, escudo nem missão a mais.</span>
              </span>
            </li>
          </ul>
        </section>
      )}

      <MetaSheet open={metaAberta} onClose={() => setMetaAberta(false)} />
      <ResgateSheet resgate={resgate} onClose={() => setResgate(null)} />
    </Screen>
  )
}

function descrMarco(db: DB, n: number) {
  const g = premioDe(db, n, 'gratis')
  if (!g) return ''
  if (g.tipo === 'turbo' && g.refs.some((x) => x.startsWith('medalha:'))) return 'Turbo 24 h e medalha'
  return rotuloCurto(db, g)
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
function mesDe(iso: string) {
  return MESES[Number(iso.slice(5, 7)) - 1]
}
function fmtKmCurto(km: number) {
  return Number.isInteger(Math.round(km * 10) / 10) ? String(Math.round(km)) : fmtKm(km)
}
