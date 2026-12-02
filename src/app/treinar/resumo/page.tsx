'use client'
// CResumoTreino: o resumo do último treino (mapa, números, parciais, quem treinou junto,
// XP e passe no modo Completo, como foi pra você, cartão pra postar e a dica depois do treino).
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Screen, ScreenSkeleton, XPBar, useToast } from '@/components'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { contestWorkout, fmtKm, fmtNum, fmtRitmo, levelProgress, sendBoa } from '@/lib/economy'
import type { Activity, DB } from '@/lib/types'
import { comArtigo, deGrupo, emTreinos, liberouCurto, missoesProntas, nomeDoNivel, nomesE, tempoDo, useTreinoAtual, xpDaSemana, type TreinoResumo } from './_lib/treino'
import { ajustesResumo, type NumeroResumo } from './_lib/ajustes'
import { MapaRota } from './_components/MapaRota'
import { AjustesSheet } from './_components/AjustesSheet'
import { DicaTreino } from './_components/DicaTreino'
import { IconeXP } from './_components/IconeXP'
import { NotaPrevia, SemTreino } from './_components/SemTreino'
import { cartaoDe } from '../cartao/_lib/cartao'
import { gEu, praArt } from '@/lib/pessoa'

type Vars = CSSProperties & Record<`--${string}`, string | number>

const CHEV = (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
const CHAMA = (size: number, fill = 'var(--c-fire)') => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill}>
    <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
  </svg>
)
const ESTRELA = (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="var(--c-acc-t)">
    <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z" />
  </svg>
)
const CADEADO = (size = 13) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)

const ESFORCOS: { id: NonNullable<Activity['esforco']>; nome: string; barras: number }[] = [
  { id: 'leve', nome: 'Leve', barras: 1 },
  { id: 'moderado', nome: 'Moderado', barras: 2 },
  { id: 'puxado', nome: 'Puxado', barras: 3 },
]

function numeroDo(r: TreinoResumo, id: NumeroResumo): { valor: ReactNode; rotulo: string } | null {
  const a = r.act
  switch (id) {
    case 'distancia':
      return r.km ? { valor: <>{fmtKm(r.km)}<span style={{ fontSize: '.5em' }}> km</span></>, rotulo: 'Distância' } : null
    case 'tempo':
      return { valor: tempoDo(r), rotulo: 'Tempo' }
    case 'ritmo':
      return r.ritmo ? { valor: <>{fmtRitmo(r.ritmo)}<span style={{ fontSize: '.42em' }}>/km</span></>, rotulo: 'Ritmo médio' } : null
    case 'duracao':
      if (!r.tempoSeg) return null
      return { valor: <>{a.duracaoMin}<span style={{ fontSize: '.5em' }}> min</span></>, rotulo: 'Duração total' }
    case 'passos':
      return a.passos ? { valor: fmtNum(a.passos), rotulo: 'Passos' } : null
    case 'subida':
      return a.subidaM ? { valor: <>{a.subidaM}<span style={{ fontSize: '.5em' }}> m</span></>, rotulo: 'Subida' } : null
    case 'metros':
      return a.metros ? { valor: <>{fmtNum(a.metros)}<span style={{ fontSize: '.5em' }}> m</span></>, rotulo: 'Metros' } : null
  }
}

export default function ResumoTreinoPage() {
  const { ready, view: db, preview, r, write } = useTreinoAtual()
  const toast = useToast()
  const [ajustesAberto, setAjustesAberto] = useState(false)
  const [nota, setNota] = useState<string | null>(null)
  const notaTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const actId = r?.act.id

  // a anotação salva sozinha (só você vê)
  useEffect(() => setNota(null), [actId])
  useEffect(() => () => {
    if (notaTimer.current) clearTimeout(notaTimer.current)
  }, [])

  if (!ready) return <ScreenSkeleton header="interna" cards={[184, 90, 170, 220]} />
  if (!r) return <SemTreino titulo="Resumo do treino" texto="Quando você terminar um treino, o resumo mostra o mapa, os números, quem foi junto e o que você ganhou." />

  const modo = db.settings.modoJogo
  const completo = modo === 'completo'
  const leve = modo === 'leve'
  const zen = modo === 'zen'
  const aj = ajustesResumo(db.settings)
  const eu = S.me(db)
  const act = r.act
  const lp = levelProgress(eu.xp)
  const mp = missoesProntas(db)
  const prox = S.passe(db).proximoGratis
  const cartao = cartaoDe(db.settings, r)
  const modeloNome = db.cardTemplates.find((t) => t.id === cartao.modelo)?.nome ?? 'Foto do grupo'
  const priv = r.emGrupo ? 'Só o grupo vê' : db.settings.privacidade.quemVeTreinos === 'eu' ? 'Só você vê' : db.settings.privacidade.quemVeTreinos === 'amigos' ? 'Amigos veem' : 'Seus grupos veem'

  // números do topo: os escolhidos que têm dado; completa com os que têm
  const disponiveis = (['distancia', 'tempo', 'ritmo', 'duracao', 'passos', 'subida', 'metros'] as NumeroResumo[]).filter((id) => numeroDo(r, id))
  const escolhidos = aj.numeros.map((id) => (id === 'distancia' && !r.km && act.metros ? 'metros' : id)).filter((id, i, arr) => disponiveis.includes(id) && arr.indexOf(id) === i)
  for (const id of disponiveis) if (escolhidos.length < Math.min(3, aj.numeros.length) && !escolhidos.includes(id)) escolhidos.push(id)
  const numeros = escolhidos.slice(0, 3).map((id) => ({ id, ...numeroDo(r, id)! }))

  // parciais
  const splits = act.splits && act.splits.length >= 2 ? act.splits : null
  const sMax = splits ? Math.max(...splits) : 0
  const sMin = splits ? Math.min(...splits) : 0
  const altura = (s: number) => (sMax === sMin ? 44 : 29 + ((sMax - s) / (sMax - sMin)) * 33)
  const melhor = splits ? splits.indexOf(sMin) : -1
  const media = r.ritmo ?? 0
  const terminouForte = splits ? splits[splits.length - 1] < media : false

  // quem treinou junto
  const membrosGrupo = r.grupo ? S.membros(db, r.grupo.id).length : 0

  const setEsforco = (v: NonNullable<Activity['esforco']>) =>
    write((d: DB) => {
      const a = d.activities.find((x) => x.id === act.id)
      if (a) a.esforco = a.esforco === v ? null : v
    })
  const onNota = (v: string) => {
    setNota(v)
    if (notaTimer.current) clearTimeout(notaTimer.current)
    notaTimer.current = setTimeout(() => {
      write((d: DB) => {
        const a = d.activities.find((x) => x.id === act.id)
        if (a) a.nota = v.trim() ? v : null
      })
    }, 450)
  }
  const mandarBoa = (activityId: string, nome: string) => {
    write((d: DB) => {
      sendBoa(d, activityId)
    })
    toast(<>Boa! mandado {nome}</>)
  }

  const linhas = r.linhas
  const gridLinhas: Vars = { gap: 6, padding: '8px 4px', borderRadius: 14, background: 'var(--c-card2)', gridTemplateColumns: `repeat(${Math.min(4, Math.max(1, linhas.length))}, minmax(0, 1fr))` }

  const linhaPremio = r.premios.length ? (
    <Link className="c-row" href={R.passe} style={{ gap: 12, minHeight: 54, padding: '5px 16px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
      <span className="c-lico a" style={{ width: 42, height: 42 }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="9" r="5" />
          <path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5L15 13.5" />
          <path d="M12 6.5v5M10 9h4" />
        </svg>
      </span>
      <span className="c-col c-f1" style={{ gap: 1 }}>
        <span className="c-sm c-b">Liberou {liberouCurto(r.premios)}</span>
        <span className="c-xs c-mute">{r.premios.some((p) => p.estado === 'pronto') ? 'Pronto pra abrir no Passe' : 'Já está com você'}</span>
      </span>
      {CHEV}
    </Link>
  ) : prox ? (
    <Link className="c-row" href={R.passe} style={{ gap: 12, minHeight: 54, padding: '5px 16px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
      <span className="c-lico a" style={{ width: 42, height: 42 }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="8" width="18" height="13" rx="2" />
          <path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zM12 8c2-4 6-4 6-1.5S15 8 12 8z" />
        </svg>
      </span>
      <span className="c-col c-f1" style={{ gap: 1 }}>
        <span className="c-sm c-b">Próximo prêmio grátis: {nomeDoNivel(prox.nivel)}</span>
        <span className="c-xs c-mute">{completo ? `faltam ${fmtNum(prox.faltam)} XP · nível ${prox.nivel}` : `faltam ${emTreinos(db, prox.faltam)}`}</span>
      </span>
      {CHEV}
    </Link>
  ) : null

  const linhaMissoes = (
    <Link className="c-row" href={R.missoes} style={{ gap: 12, minHeight: 54, padding: '5px 16px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
      <span className="c-fig sm soon flat" aria-hidden="true" style={{ width: 42, height: 42, borderWidth: 2, borderRadius: 12, padding: 2 }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </svg>
        <span className="c-pin" style={{ width: 16, height: 16, right: 1, bottom: 1 }}>
          {CADEADO(9)}
        </span>
      </span>
      {mp.quantas ? (
        <span className="c-col c-f1" style={{ gap: 1 }}>
          <span className="c-sm c-b">
            Missões prontas{completo ? ': ' : ''}
            {completo && <span className="c-ta">+{mp.xp} XP</span>}
          </span>
          <span className="c-xs c-mute">
            {completo && mp.sobe ? `Nível ${mp.nivel}${mp.figurinhas.length ? ' e ' : ''}` : ''}
            {mp.figurinhas.length ? `${completo && mp.sobe ? 'figurinha' : 'Figurinha'} ${mp.figurinhas.join(' e ')}` : completo ? '' : `${mp.quantas} pra resgatar`}
          </span>
        </span>
      ) : (
        <span className="c-col c-f1" style={{ gap: 1 }}>
          <span className="c-sm c-b">Missões da semana</span>
          <span className="c-xs c-mute">{mp.abertas ? `${mp.abertas} abertas · resgatadas as prontas` : 'Tudo resgatado por aqui'}</span>
        </span>
      )}
      {CHEV}
    </Link>
  )

  return (
    <Screen nav={false} label="Resumo do treino">
      {aj.blocos.mapa && (
        <MapaRota
          rota={act.rota}
          km={r.km}
          pessoas={[eu, ...r.com]}
          meId={db.meId}
          voltar={R.inicio}
          privacidade={priv}
          foto={act.modalidade === 'academia' ? '/fotos/academia.jpg' : act.modalidade === 'natacao' ? '/fotos/movimento.jpg' : (act.foto ?? '/fotos/rua.jpg')}
          descricao={`Mapa da rota de ${r.km ? `${fmtKm(r.km)} km` : r.modalidade.toLowerCase()}, da largada às ${r.hora}, com as marcas de cada quilômetro`}
        />
      )}
      {!aj.blocos.mapa && (
        <div className="c-row c-sb" style={{ marginTop: -10 }}>
          <Link className="c-icobtn sm" href={R.inicio} aria-label="Voltar pro Início">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
          <span className="c-tag" style={{ height: 30, padding: '0 12px', gap: 6, background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)' }}>
            {priv}
          </span>
        </div>
      )}

      {/* título e o que fechou hoje */}
      <div className="c-col" style={{ gap: 5, marginTop: aj.blocos.mapa ? -20 : 0, position: 'relative' }}>
        <span className="c-xs c-mute c-b">
          {r.quando} · {r.modalidade} {r.emGrupo ? 'em grupo' : gEu(db, 'sozinho', 'sozinha')}
        </span>
        <h1 className="c-d" style={{ fontSize: 'calc(42px * var(--c-dz) * var(--c-fs))' }}>
          Treino <span className="c-ta">{act.validado ? 'fechado.' : 'registrado.'}</span>
        </h1>
        <div className="c-row c-wrap" style={{ gap: 8, marginTop: 3 }}>
          {!zen && r.sequencia && r.sequencia.semanas > 0 && (
            <span className="c-tag f" style={{ height: 28, padding: '0 11px', gap: 6, color: 'var(--c-text)' }}>
              {CHAMA(15)}
              {r.sequencia.semanas} {r.sequencia.semanas === 1 ? 'semana seguida' : 'semanas seguidas'}
            </span>
          )}
          {r.desafio && (
            <span className="c-tag g" style={{ height: 28, padding: '0 11px', gap: 6 }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12l5 5 9-10" />
              </svg>
              Desafio {r.desafio.feitos} de {r.desafio.meta}
              {r.desafio.fechou ? ' feito' : ''}
            </span>
          )}
          {!r.emGrupo && (
            <span className="c-tag s" style={{ height: 28, padding: '0 11px' }}>
              Sozinho · vale igual
            </span>
          )}
        </div>
      </div>

      {/* os números do treino */}
      <div className="c-row c-sb" style={{ gap: 8, alignItems: 'flex-start' }}>
        {numeros.map((n) => (
          <div key={n.id} className="c-col" style={{ flex: 'none' }}>
            <span className="c-num" style={{ fontSize: 'calc(40px * var(--c-dz) * var(--c-fs))' }}>
              {n.valor}
            </span>
            <span className="c-xs c-mute">{n.rotulo}</span>
          </div>
        ))}
      </div>
      <button type="button" className="c-lk" aria-haspopup="dialog" onClick={() => setAjustesAberto(true)} style={{ alignSelf: 'flex-start', margin: '-13px 0 -12px', gap: 7 }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 7h9M19 7h1M4 17h3M13 17h7" />
          <circle cx="16" cy="7" r="2.5" />
          <circle cx="10" cy="17" r="2.5" />
        </svg>
        Escolher o que aparece no resumo
      </button>

      {/* treino que não validou: sem culpa, com Contestar */}
      {!act.validado && (
        <section className="c-card" aria-label="O treino não contou" style={{ gap: 8 }}>
          <h2 className="c-d c-h3">Esse não deu pra validar</h2>
          <p className="c-sm c-mute">{act.motivo}</p>
          {act.contestado ? (
            <p className="c-sm c-b c-tg">Contestação enviada · resposta em até 5 dias</p>
          ) : (
            <button
              type="button"
              className="c-btn sec sm"
              onClick={() => {
                write((d: DB) => {
                  contestWorkout(d, act.id)
                })
                toast('Contestação enviada. Uma pessoa da equipe responde em até 5 dias.')
              }}
            >
              Contestar
            </button>
          )}
        </section>
      )}

      {/* parciais por km */}
      {aj.blocos.parciais && splits && (
        <section className="c-card" aria-label="Parciais por km" style={{ gap: 10 }}>
          <div className="c-col" style={{ gap: 3 }}>
            <div className="c-row c-sb" style={{ gap: 8 }}>
              <h2 className="c-d c-h3">Parciais por km</h2>
              <span className="c-tag g">
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
                </svg>
                Melhor: km {melhor + 1} em {fmtRitmo(sMin)}
              </span>
            </div>
            <p className="c-sm c-mute">
              Terminou <b style={{ color: 'var(--c-text)' }}>{terminouForte ? 'mais forte' : 'firme'}</b>
              {act.paradas != null ? ` · ${act.paradas} ${act.paradas === 1 ? 'parada' : 'paradas'}` : ''}
              {act.subidaM ? ` · ${act.subidaM} m de subida` : ''}
            </p>
          </div>
          <div role="img" aria-label={`Parciais: ${splits.map((s, i) => `km ${i + 1} em ${fmtRitmo(s)}`).join(', ')}${melhor >= 0 ? `, o mais rápido foi o km ${melhor + 1}` : ''}. Média ${fmtRitmo(media)}`} style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 8, height: 84, marginTop: 2 }}>
            {/* a linha da média usa o ritmo como ele aparece (6:12 = 372 s), arredondada no pixel */}
            <i aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.round(22 + altura(Math.round(media))), borderTop: '2px dashed var(--c-line2)' }} />
            <span className="c-xs c-mute c-b c-tn" aria-hidden="true" style={{ position: 'absolute', left: 0, bottom: Math.round(Math.min(72, 26 + altura(Math.round(media)))) }}>
              média {fmtRitmo(media)}
            </span>
            {splits.map((s, i) =>
              i === melhor ? (
                <div key={i} className="c-col c-ctr" aria-hidden="true" style={{ flex: 1, gap: 6 }}>
                  <div style={{ width: '100%', height: Math.round(altura(s)), borderRadius: 8, position: 'relative', background: 'linear-gradient(180deg, var(--c-grp2), var(--c-grp3))', color: 'var(--c-grp-ink)', display: 'flex', justifyContent: 'center', paddingTop: 5 }}>
                    <span className="c-xs c-bb c-tn">{fmtRitmo(s)}</span>
                  </div>
                  <span className="c-xs c-bb c-tg">km {i + 1}</span>
                </div>
              ) : (
                <div key={i} className="c-col c-ctr" aria-hidden="true" style={{ flex: 1, gap: 6 }}>
                  <div style={{ width: '100%', height: Math.round(altura(s)), borderRadius: 8, position: 'relative', background: 'linear-gradient(var(--c-grp-soft), var(--c-grp-soft)), var(--c-card)', boxShadow: 'inset 0 0 0 1.5px color-mix(in srgb, var(--c-grp) 45%, transparent)', display: 'flex', justifyContent: 'center', paddingTop: 5 }}>
                    <span className="c-xs c-bb c-tn">{fmtRitmo(s)}</span>
                  </div>
                  <span className="c-xs c-mute">km {i + 1}</span>
                </div>
              ),
            )}
          </div>
        </section>
      )}

      {/* quem treinou junto: presença em destaque; o ritmo de cada um é miúdo e só o grupo vê (sem ranking) */}
      {aj.blocos.juntos && r.emGrupo && (
        <>
          <div className="c-sec">
            <h2 className="c-st" style={{ whiteSpace: 'nowrap' }}>Quem treinou junto</h2>
            {r.grupo && (
              <Link className="c-tag g" href={R.grupo(r.grupo.id)} aria-label={`${r.grupo.nome}: ${r.companheiros.length} de ${Math.max(membrosGrupo, r.companheiros.length)} treinaram. Ver o grupo`} style={{ position: 'relative', textDecoration: 'none', maxWidth: '58%', overflow: 'visible', whiteSpace: 'nowrap', display: 'block', lineHeight: '24px' }}>
                <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.grupo.nome} · {r.companheiros.length} de {Math.max(membrosGrupo, r.companheiros.length)}
                </span>
                {/* alvo de toque de 44 px sem mudar o desenho da etiqueta */}
                <i aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: -9, bottom: -9 }} />
              </Link>
            )}
          </div>
          <div className="c-list">
            {r.companheiros.map((c) => (
              <div key={c.person.id} className="c-li" style={{ cursor: 'default', minHeight: 54, padding: '6px 0' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={`c-av ${c.eu ? 'me' : 'g'}`} src={c.person.foto} alt={c.person.nome} />
                <div className="c-col c-f1">
                  <span className="c-b">{c.eu ? 'Você' : c.person.nome}</span>
                  <span className="c-xs c-mute c-tn">
                    {c.ritmo ? `${fmtRitmo(c.ritmo)}/km · ` : ''}
                    {c.nota}
                  </span>
                </div>
                {c.eu ? (
                  <div className="c-col" style={{ alignItems: 'flex-end', gap: 3, flex: 'none' }}>
                    {c.boa.deles.length ? (
                      <>
                        <span className="c-stk">
                          {c.boa.deles.slice(0, 3).map((p) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={p.id} className="c-av xs g" src={p.foto} alt={p.nome} />
                          ))}
                        </span>
                        <span className="c-xs c-mute">{c.boa.deles.length === 1 ? 'mandou boa' : 'mandaram boa'}</span>
                      </>
                    ) : (
                      <span className="c-xs c-mute">sem boa ainda</span>
                    )}
                  </div>
                ) : c.boa.euMandei ? (
                  <span className="c-react sent" role="status" aria-label={`Você já mandou boa ${praArt(c.person)} ${c.person.nome}`}>
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                    Mandou
                  </span>
                ) : (
                  <button type="button" className="c-react" aria-pressed="false" aria-label={`Mandar boa ${praArt(c.person)} ${c.person.nome}`} onClick={() => mandarBoa(c.activityId, comArtigo(c.person, db.meId).replace(/^a /, 'pra ').replace(/^o /, 'pro '))}>
                    {CHAMA(18)}
                    Boa!
                  </button>
                )}
              </div>
            ))}
            <div className="c-row" style={{ gap: 10, alignItems: 'flex-start', padding: '7px 0 9px' }}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
                <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <p className="c-xs c-mute">
                O ritmo de cada um só o grupo vê. <b style={{ color: 'var(--c-text)' }}>Sem ranking:</b> aqui conta quem apareceu.
              </p>
            </div>
          </div>
        </>
      )}

      {/* camada de jogo (modo Completo): o pico da tela */}
      {completo && act.validado && (
        <section className="c-card hi" aria-label="XP deste treino" style={{ gap: 10 }}>
          <div className="c-row c-sb" style={{ minHeight: 44, margin: 'calc(var(--c-pad) * -.75) 0 calc(var(--c-pad) * -.6)' }}>
            <span className="c-lbl">XP deste treino</span>
            <Link className="c-lk" href={R.conquista}>
              Ver a comemoração
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
          <div className="c-row" style={{ alignItems: 'flex-end', gap: 8 }}>
            {r.xp > 0 ? (
              <>
                <span className="c-num c-ta" style={{ fontSize: 'calc(60px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9, textShadow: '0 0 calc(24px * var(--c-glow)) color-mix(in srgb, var(--c-acc) 45%, transparent)' }}>
                  +{fmtNum(r.xp)}
                </span>
                <span className="c-d c-h2 c-ta">XP</span>
              </>
            ) : (
              <span className="c-d c-h2">Treino na conta</span>
            )}
            <span className="c-col c-xs c-mute c-tn" style={{ marginLeft: 'auto', alignItems: 'flex-end', textAlign: 'right', gap: 1 }}>
              <span>
                <b style={{ color: 'var(--c-text)' }}>{fmtNum(eu.xp)} XP</b> na temporada
              </span>
              {xpDaSemana(db) > 0 && (
                <span>
                  <b style={{ color: 'var(--c-text)' }}>+{fmtNum(xpDaSemana(db))}</b> nesta semana
                </span>
              )}
            </span>
          </div>
          {r.xp === 0 && (
            <p className="c-sm c-mute" style={{ marginTop: -4 }}>
              O XP de treino conta <b style={{ color: 'var(--c-text)' }}>uma vez por dia</b> (e o de junto também). Esse treino entrou na sua semana, no desafio e na sequência do grupo.
            </p>
          )}
          {linhas.length > 0 && (
            <div className="c-g4" style={gridLinhas}>
              {linhas.map((l) => (
                <div key={l.tipo} className="c-col c-ctr" style={{ gap: 2 }}>
                  <span className="c-row" style={{ gap: 5 }}>
                    <IconeXP tipo={l.tipo} />
                    <b className="c-num c-h3">+{l.xp}</b>
                  </span>
                  <span className="c-xs c-mute">{l.label}</span>
                </div>
              ))}
            </div>
          )}
          {r.subiu ? (
            <div className="c-row" style={{ gap: 12 }}>
              <div className="c-row" style={{ gap: 4 }} role="img" aria-label={`Passe da temporada: subiu do nível ${r.nivelAntes} pro nível ${r.nivelDepois}`}>
                <div className="c-lvl sm" style={{ '--s': '30px', opacity: 0.55 } as Vars}>
                  <b>{r.nivelAntes}</b>
                </div>
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
                <div className="c-lvl" style={{ '--s': '52px' } as Vars}>
                  <small>Nível</small>
                  <b>{r.nivelDepois}</b>
                </div>
              </div>
              <div className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-xs c-ta c-bb">Subiu no passe · {r.marco ? `marco do nível ${r.nivelDepois}` : `nível ${r.nivelDepois}`}</span>
                <span className="c-row c-d c-h2" style={{ gap: 6 }}>
                  {ESTRELA}
                  {r.nomeNivel}
                </span>
              </div>
            </div>
          ) : (
            <div className="c-row" style={{ gap: 12 }}>
              <div className="c-lvl" role="img" aria-label={`Passe, nível ${lp.nivel}`} style={{ '--s': '52px' } as Vars}>
                <small>Nível</small>
                <b>{lp.nivel}</b>
              </div>
              <div className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-xs c-mute c-bb">No passe · nível {lp.nivel}</span>
                <span className="c-d c-h2">{prox ? `Próximo: ${nomeDoNivel(prox.nivel)}` : lp.naTrilhaExtra ? 'Trilha extra' : 'Passe completo'}</span>
              </div>
            </div>
          )}
          <div className="c-col" style={{ gap: 6 }}>
            <XPBar
              value={lp.feito}
              max={lp.total}
              gain={mp.xp}
              next={lp.proximo ?? undefined}
              label={`${lp.feito} de ${lp.total} XP no nível ${lp.nivel} do passe.${mp.xp ? ` As missões prontas somam ${mp.xp}${mp.sobe ? ` e passam pro nível ${mp.nivel}` : ''}` : ''}`}
            />
            <div className="c-row c-sb c-xs" style={{ gap: 8 }}>
              <span className="c-tn">
                <b>{fmtNum(lp.feito)}</b>
                <span className="c-mute">
                  {' '}
                  / {fmtNum(lp.total)} XP {lp.naTrilhaExtra ? 'na estrela' : `no nível ${lp.nivel}`}
                </span>
              </span>
              <span className="c-mute">
                faltam <b style={{ color: 'var(--c-text)' }}>{lp.proximo ? `${fmtNum(lp.faltam)} pro ${lp.proximo}` : `${fmtNum(lp.faltam)} pra estrela`}</b>
              </span>
            </div>
          </div>
          <div className="c-col" style={{ margin: '2px -16px -16px', gap: 0 }}>
            {linhaPremio}
            {linhaMissoes}
          </div>
        </section>
      )}

      {/* modo Leve: o que ganhou, sem número de XP nem de nível */}
      {leve && act.validado && (
        <section className="c-card hi" aria-label="O que você ganhou" style={{ gap: 10 }}>
          <div className="c-row c-sb" style={{ minHeight: 44, margin: 'calc(var(--c-pad) * -.75) 0 calc(var(--c-pad) * -.6)' }}>
            <span className="c-lbl">O que você ganhou</span>
            <Link className="c-lk" href={R.conquista}>
              Ver a comemoração
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
          <div className="c-row" style={{ gap: 12 }}>
            <span className="c-fig sm a" aria-hidden="true" style={{ width: 52, height: 52, borderRadius: 14 }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" />
                <path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3L12 14.4l-2.6 1.4.5-3-2.2-2.1 3-.4z" />
              </svg>
            </span>
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-xs c-ta c-bb">{r.subiu ? 'Subiu no passe' : 'Treino contou no passe'}</span>
              <span className="c-d c-h2">{r.subiu ? r.nomeNivel : prox ? `Rumo a: ${nomeDoNivel(prox.nivel)}` : 'Passe completo'}</span>
            </div>
          </div>
          <div className="c-col" style={{ margin: '2px -16px -16px', gap: 0 }}>
            {linhaPremio}
            {linhaMissoes}
          </div>
        </section>
      )}

      {/* como foi pra você (só você vê) */}
      {aj.blocos.comoFoi && (
        <section className="c-card" aria-label="Como foi pra você" style={{ gap: 10 }}>
          <div className="c-row c-sb">
            <h2 className="c-d c-h3">Como foi pra você?</h2>
            <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
              {CADEADO()}
              Só você vê
            </span>
          </div>
          <div className="c-g3" role="radiogroup" aria-label="Como foi pra você" style={{ gap: 8 }}>
            {ESFORCOS.map((e) => {
              const on = act.esforco === e.id
              return (
                <button key={e.id} type="button" className={`c-opt col${on ? ' on' : ''}`} role="radio" aria-checked={on} onClick={() => setEsforco(e.id)} style={{ minHeight: 48, padding: '5px 4px', gap: 5 }}>
                  <svg aria-hidden="true" width="18" height="14" viewBox="0 0 22 16">
                    <rect x="1" y="10" width="5" height="6" rx="1.5" fill="currentColor" />
                    <rect x="8.5" y="5" width="5" height="11" rx="1.5" fill="currentColor" opacity={e.barras >= 2 ? 1 : 0.28} />
                    <rect x="16" y="0" width="5" height="16" rx="1.5" fill="currentColor" opacity={e.barras >= 3 ? 1 : 0.28} />
                  </svg>
                  {e.nome}
                </button>
              )
            })}
          </div>
          <div className="c-field" style={{ gap: 5 }}>
            <label className="c-lbl" htmlFor="nota">
              Anotação (opcional)
            </label>
            <input className="c-in" id="nota" type="text" placeholder="Ex.: senti a panturrilha no km 3" value={nota ?? act.nota ?? ''} onChange={(e) => onNota(e.target.value)} maxLength={140} style={{ height: 44 }} />
          </div>
        </section>
      )}

      {/* cartão pra postar: o post é sobre o grupo (sem XP nem nível) */}
      {aj.blocos.cartao && act.validado && (
        <section className="c-card" aria-label="Cartão pra postar" style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <div
            className="c-photo"
            role="img"
            aria-label={`Prévia do cartão: ${r.emGrupo ? 'selfie do grupo' : 'sua foto'}, ${r.principal.valor} ${r.principal.unidade}${!zen && r.sequencia?.semanas ? ` e ${r.sequencia.semanas} semanas seguidas` : ''}`}
            style={{ width: 64, height: 112, margin: '2px 0 2px 2px', borderRadius: 12, border: '2px solid var(--c-line2)', transform: 'rotate(calc(-8deg * var(--c-tilt)))', boxShadow: 'var(--c-hard), 0 10px 22px rgba(0,0,0,.28)', '--c-photo-ov': 'linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.84) 100%)' } as Vars}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cartao.foto} alt="" style={{ objectPosition: '32% 30%' }} />
            <span aria-hidden="true" className="c-num" style={{ position: 'absolute', left: 7, bottom: 30, color: '#FFFFFF', fontSize: 20, whiteSpace: 'nowrap' }}>
              {r.principal.valor}
              <span style={{ fontSize: '.6em' }}> {r.principal.unidade}</span>
            </span>
            <span aria-hidden="true" className="c-row" style={{ position: 'absolute', left: 8, bottom: 16, gap: 3 }}>
              {!zen && CHAMA(10)}
              <i style={{ display: 'block', width: 34, height: 4, borderRadius: 2, background: '#FFFFFF', opacity: 0.85 }} />
            </span>
            <i aria-hidden="true" style={{ position: 'absolute', left: 8, bottom: 8, width: 46, height: 3, borderRadius: 2, background: '#FFFFFF', opacity: 0.55 }} />
          </div>
          <div className="c-col c-f1" style={{ gap: 6 }}>
            <h2 className="c-d c-h2">Bora postar?</h2>
            <p className="c-sm c-mute">
              {r.emGrupo ? `Selfie ${r.grupo ? deGrupo(r.grupo.nome.split(' ')[0].toLowerCase()) : 'da turma'} e ${r.principal.valor} ${r.principal.unidade} juntos.` : `Sua foto e ${r.principal.valor} ${r.principal.unidade}.`}
              {zen ? '' : ' XP e nível ficam só com você.'}
            </p>
            <Link className="c-btn sm" href={R.cartaoEditor} style={{ gap: 8, padding: '0 12px' }}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="3" width="16" height="18" rx="3" />
                <circle cx="9.5" cy="8.5" r="1.8" />
                <path d="M4 16l4.5-4 3.5 3 2.5-2 5.5 4.5" />
              </svg>
              Criar cartão
            </Link>
            <Link className="c-lk" href={R.cartaoEditor} style={{ margin: '-8px 0 -14px', gap: 5 }}>
              Trocar modelo · {modeloNome}
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </section>
      )}

      {/* dica depois do treino */}
      {aj.blocos.dica && <DicaTreino db={db} r={r} />}

      {preview && <NotaPrevia />}
      {!r.emGrupo && aj.blocos.juntos && r.grupo === null && (
        <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
          {`Treinou ${gEu(db, 'sozinho', 'sozinha')} e vale igual. Quer companhia no próximo?`}{' '}
          <Link className="c-tsel c-b" href={R.agenda} style={{ textDecoration: 'none' }}>
            Marcar com {nomesE(S.meusGrupos(db).slice(0, 1).map((g) => `o ${g.nome}`)) || 'a turma'}
          </Link>
        </p>
      )}

      <AjustesSheet open={ajustesAberto} onClose={() => setAjustesAberto(false)} disponiveis={disponiveis} />
    </Screen>
  )
}
