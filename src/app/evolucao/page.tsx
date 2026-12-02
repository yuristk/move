'use client'
// CEvolucao · Sua evolução (só você vê): período, treinos com gráfico de barras ou linha (escolha salva),
// seus números (você escolhe quais), XP e passe (Completo), calendário, modalidades, com quem e recordes.
import Link from 'next/link'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { useDB, useMe } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtNum, MESES, treinosParaXP } from '@/lib/economy'
import { Avatar, BackButton, LevelBadge, Screen, ScreenSkeleton, XPBar, XPTag, useModoJogo, useToast } from '@/components'
import { GraficoTreinos } from './_components/Grafico'
import { EditarNumeros } from './_components/EditarNumeros'
import {
  ajustesEvolucao,
  anterior,
  calendario,
  colunas,
  faltamTreinos,
  fmt,
  FOTO_MODALIDADE,
  fraseProjecao,
  intervalo,
  linhaMeta,
  linhasModalidade,
  noPeriodo,
  nomeAnterior,
  nomeCurtoPremio,
  resumoPeriodo,
  rotuloPeriodo,
  salvarAjustes,
  treinoMarcadoHoje,
  xpDaSemana,
  type NumeroId,
  type Periodo,
} from './_lib/evolucao'
import { deArt, gEu } from '@/lib/pessoa'

const NUM = (px: number): CSSProperties => ({ fontSize: `calc(${px}px * var(--c-dz) * var(--c-fs))` })
const PERIODOS: { id: Periodo; nome: string }[] = [
  { id: 'semana', nome: 'Semana' },
  { id: 'mes', nome: 'Mês' },
  { id: 'ano', nome: 'Ano' },
]

function Svg({ children, size = 18, sw = 2.2, fill }: { children: ReactNode; size?: number; sw?: number; fill?: boolean }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? undefined : 'currentColor'} strokeWidth={fill ? undefined : sw} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}
const CHAMA = <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
const ESTRELA = <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />

export default function Evolucao() {
  const { db, update, ready } = useDB()
  const me = useMe()
  const toast = useToast()
  const { completo, leve, zen } = useModoJogo()
  const [editar, setEditar] = useState(false)

  const aj = ajustesEvolucao(db)
  const iv = intervalo(db, aj.periodo)
  const res = resumoPeriodo(db, iv)
  const antes = resumoPeriodo(db, anterior(iv))
  const cols = colunas(db, iv)
  const meta = db.settings.metaSemana
  const lm = linhaMeta(db, iv, cols)
  const temporada = S.resumoTemporada(db)
  const desde = temporada.desde
  const desdeTxt = `${Number(desde.slice(8))} de ${MESES[Number(desde.slice(5, 7)) - 1]}`
  const marcado = treinoMarcadoHoje(db)
  const cal = calendario(db, iv.periodo === 'semana' || iv.periodo === 'ano' ? db.clock : iv.de)
  const grupoP = S.grupoPrincipal(db)
  const seq = grupoP ? S.sequencia(db, grupoP.id) : null
  const recs = S.recordes(db)
  const pas = S.passe(db)
  const prog = pas.progresso
  const prox = pas.proximoGratis
  const prev = marcado ? S.previsaoXP(db, marcado.session.id) : null
  const ganhoHoje = prev?.total ?? 0
  const proj = fraseProjecao(db)
  const pod = grupoP ? S.podio(db, grupoP.id) : null
  // no Zen a sequência some; outro número entra no lugar pra grade continuar cheia
  const numeros = zen && aj.numeros.includes('sequencia') ? aj.numeros.map((n) => (n === 'sequencia' ? (['treinos', 'dias', 'horario', 'ritmo', 'meta'] as NumeroId[]).find((x) => !aj.numeros.includes(x)) ?? n : n)).filter((n) => n !== 'sequencia') : aj.numeros
  const mods = linhasModalidade(res, antes, nomeAnterior(iv)).slice(0, 2)
  const top = res.comQuem.slice(0, 2)
  const mp = S.metaPessoal(db)

  const setPeriodo = (p: Periodo) => update((d) => salvarAjustes(d, { periodo: p }))
  const setGrafico = (g: 'barras' | 'linha') => update((d) => salvarAjustes(d, { grafico: g }))

  const tituloQtd = iv.periodo === 'semana' ? 'treinos na semana' : iv.periodo === 'mes' ? 'treinos no mês' : 'treinos no ano'
  const ariaGrafico = `Treinos ${iv.periodo === 'semana' ? 'por dia nesta semana' : iv.periodo === 'mes' ? `por semana em ${cal.mes.toLowerCase()}` : `por mês em ${iv.de.slice(0, 4)}`}: ${cols.map((c) => c.aria).join('; ')}. ${lm.forte}`

  function numeroCard(id: NumeroId) {
    const base: CSSProperties = { flexDirection: 'row', alignItems: 'center', gap: 10, padding: '11px 12px' }
    const linha = (ico: ReactNode, valor: ReactNode, rotulo: string, cls = '', extra?: CSSProperties) => (
      <div key={id} className="c-stat" style={{ ...base, ...extra }}>
        <div className={`c-lico ${cls}`} style={{ width: 36, height: 36 }}>
          {ico}
        </div>
        <div className="c-col" style={{ gap: 3, minWidth: 0 }}>
          <span className="c-num" style={NUM(30)}>
            {valor}
          </span>
          <span className="c-xs c-mute">{rotulo}</span>
        </div>
      </div>
    )
    switch (id) {
      case 'km':
        return linha(
          <Svg>
            <circle cx="5" cy="18" r="2" />
            <circle cx="19" cy="6" r="2" />
            <path d="M7 18h7a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h7" />
          </Svg>,
          <>
            {fmt.km(res.km)}
            <span style={{ fontSize: '.55em' }}> km</span>
          </>,
          noPeriodo(iv.periodo),
        )
      case 'tempo':
        return linha(
          <Svg>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </Svg>,
          res.minutos ? (
            fmt.horas(res.minutos)
          ) : (
            <>
              0<span style={{ fontSize: '.55em' }}> min</span>
            </>
          ),
          'em movimento',
        )
      case 'grupo': {
        const pct = res.total ? Math.round((res.emGrupo / res.total) * 100) : 0
        return (
          <div key={id} className="c-stat" style={{ gap: 9, padding: '11px 12px' }}>
            <div className="c-row" style={{ gap: 10 }}>
              <div className="c-lico g" style={{ width: 36, height: 36 }}>
                <Svg>
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
                  <circle cx="17" cy="9" r="2.5" />
                </Svg>
              </div>
              <div className="c-col" style={{ gap: 3 }}>
                <span className="c-num c-tg" style={NUM(30)}>
                  {res.emGrupo}
                  {res.total > 0 && <span style={{ fontSize: '.55em' }}> de {res.total}</span>}
                </span>
                <span className="c-xs c-mute">em grupo</span>
              </div>
            </div>
            <div className="c-bar" role="img" aria-label={`${res.emGrupo} de ${res.total} treinos em grupo`}>
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>
        )
      }
      case 'sequencia': {
        const n = seq?.semanas ?? 0
        const cheios = Math.min(n, 4)
        const label = seq ? `Sequência do ${grupoP?.nome}: ${n} ${n === 1 ? 'semana seguida' : 'semanas seguidas'}${n >= (seq.recorde ?? 0) && n > 0 ? ', o recorde' : ''}.${seq.fechaHoje ? ` Fechando o desafio hoje vira ${seq.vira}${seq.bateRecorde ? ', recorde novo' : ''}` : ''}` : 'Sem grupo ainda'
        return (
          <div key={id} className="c-stat" style={{ gap: 9, padding: '11px 12px', borderColor: 'color-mix(in srgb, var(--c-fire) 50%, transparent)' }}>
            <div className="c-row" style={{ gap: 10 }}>
              <div className="c-lico f" style={{ width: 36, height: 36 }}>
                <Svg fill>{CHAMA}</Svg>
              </div>
              <div className="c-col" style={{ gap: 3 }}>
                <span className="c-num c-tf" style={NUM(30)}>
                  {n}
                  <span style={{ fontSize: '.55em' }}> {n === 1 ? 'semana' : 'semanas'}</span>
                </span>
                <span className="c-xs c-mute">sequência</span>
              </div>
            </div>
            <div className="c-row" style={{ gap: 8 }}>
              <div className="c-steps c-f1" role="img" aria-label={label} style={{ gap: 3 }}>
                {Array.from({ length: cheios }, (_, k) => (
                  <i key={k} style={{ height: 8, background: 'var(--c-fire)' }} />
                ))}
                {seq?.aberta && <i className="nx" style={{ height: 8 }} />}
                {!cheios && !seq?.aberta && <i className="nx" style={{ height: 8 }} />}
              </div>
              {seq?.fechaHoje ? (
                <span className="c-xs c-b c-tf" style={{ flex: 'none' }}>
                  hoje vira {seq.vira}
                </span>
              ) : seq && seq.recorde ? (
                <span className="c-xs c-mute" style={{ flex: 'none' }}>
                  recorde {seq.recorde}
                </span>
              ) : !grupoP ? (
                <span className="c-xs c-mute" style={{ flex: 'none' }}>
                  sem grupo ainda
                </span>
              ) : null}
            </div>
          </div>
        )
      }
      case 'treinos':
        return linha(
          <Svg>
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </Svg>,
          res.total,
          `treinos ${noPeriodo(iv.periodo)}`,
        )
      case 'ritmo':
        return linha(
          <Svg>
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2 2M10 2h4" />
          </Svg>,
          res.ritmoCorrida ? (
            <>
              {fmt.ritmo(res.ritmoCorrida)}
              <span style={{ fontSize: '.55em' }}>/km</span>
            </>
          ) : (
            '—'
          ),
          res.ritmoCorrida ? 'ritmo na corrida' : 'sem corrida no período',
        )
      case 'dias':
        return linha(
          <Svg>
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M3 10h18M8 3v4M16 3v4M9 15.5l2 2 4-4" />
          </Svg>,
          <>
            {res.dias}
            <span style={{ fontSize: '.55em' }}> {res.dias === 1 ? 'dia' : 'dias'}</span>
          </>,
          'com treino',
          'g',
        )
      case 'horario':
        return linha(
          <Svg>
            <path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" />
            <circle cx="12" cy="12" r="4" />
          </Svg>,
          res.horarioFavorito ?? '—',
          'horário favorito',
        )
      case 'meta':
        return linha(
          <Svg sw={2}>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          </Svg>,
          <>
            {mp.batidas}
            <span style={{ fontSize: '.55em' }}> de {mp.total}</span>
          </>,
          `semanas com a meta (${meta}/sem)`,
          'g',
        )
    }
  }

  const presenca = pod ? [...pod.top.map((l) => l.person), ...(pod.top.some((l) => l.person.id === db.meId) ? [] : [me])] : []
  const presencaTxt = pod
    ? presenca
        .map((p) => {
          const linha = S.presencaMes(db, grupoP ? S.membros(db, grupoP.id).map((x) => x.id) : undefined).linhas.find((l) => l.person.id === p.id)
          return `${p.id === db.meId ? 'você' : p.nome} ${linha?.treinos ?? 0}`
        })
        .join(' · ')
    : ''

  if (!ready) return <ScreenSkeleton nav="evolucao" padTop={26} header="interna" cards={[300, 170, 180, 260]} />

  return (
    <Screen nav="evolucao" padTop={26} style={{ gap: 'calc(var(--c-gap) - 3px)' }}>
      {/* foto de clima no topo: só nos temas com brilho (some no Simply, no Sóbrio e no Preto e branco) */}
      <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 210, overflow: 'hidden', opacity: 'calc(.5 * var(--c-glow))', WebkitMaskImage: 'linear-gradient(180deg, black 30%, transparent 100%)', maskImage: 'linear-gradient(180deg, black 30%, transparent 100%)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fotos/movimento.jpg" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 55%', display: 'block' }} />
      </div>

      {/* cabeçalho de tela interna do Início */}
      <div className="c-hd" style={{ position: 'relative', alignItems: 'flex-end' }}>
        <BackButton href={R.inicio} label="Voltar pro Início" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl c-row" style={{ gap: 5 }}>
            <Svg size={12} sw={2.6}>
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </Svg>
            Só você vê
          </span>
          <h1 className="c-d c-h1">Sua evolução</h1>
        </div>
        <Link href={R.perfil} aria-label="Seu perfil" style={{ width: 48, height: 48, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', marginRight: -4 }}>
          <Avatar person={me} size={44} ring="eu" alt={`Foto ${deArt(me)} ${me.nome}`} />
        </Link>
      </div>

      {/* período */}
      <div className="c-seg" role="tablist" aria-label="Período" style={{ position: 'relative' }}>
        {PERIODOS.map((p) => (
          <button key={p.id} type="button" role="tab" className={aj.periodo === p.id ? 'on' : undefined} aria-selected={aj.periodo === p.id} onClick={() => setPeriodo(p.id)}>
            {p.nome}
          </button>
        ))}
      </div>

      {/* treinos do período: o cartão em destaque. Tipo de gráfico (barras ou linha) muda na hora e fica salvo */}
      <section className="c-card hi" aria-label={`Treinos ${iv.periodo === 'mes' ? `de ${cal.mes.toLowerCase()}` : iv.periodo === 'semana' ? 'da semana' : `de ${iv.de.slice(0, 4)}`}`} style={{ gap: 10 }}>
        <div className="c-row c-sb" style={{ alignItems: 'flex-start', gap: 10 }}>
          <div className="c-col c-f1" style={{ gap: 4, minWidth: 0 }}>
            <span className="c-lbl">{rotuloPeriodo(iv)}</span>
            <div className="c-row" style={{ gap: 10 }}>
              <span className="c-num" style={{ ...NUM(64), lineHeight: 0.86 }}>
                {res.total}
              </span>
              <span className="c-col" style={{ gap: 3 }}>
                <span className="c-d c-h3">{tituloQtd}</span>
                <span className="c-xs c-mute">
                  <b style={{ color: 'var(--c-text)' }}>{temporada.treinos}</b> desde {desdeTxt}
                </span>
              </span>
            </div>
          </div>
          <div className="c-seg" role="radiogroup" aria-label="Tipo de gráfico" style={{ flex: 'none', width: 100 }}>
            <button type="button" className={aj.grafico === 'barras' ? 'on' : undefined} role="radio" aria-checked={aj.grafico === 'barras'} aria-label="Gráfico de barras" style={{ padding: 0 }} onClick={() => setGrafico('barras')}>
              <Svg size={20} sw={2.4}>
                <path d="M5 20v-7M12 20V5M19 20v-10" />
              </Svg>
            </button>
            <button type="button" className={aj.grafico === 'linha' ? 'on' : undefined} role="radio" aria-checked={aj.grafico === 'linha'} aria-label="Gráfico de linha" style={{ padding: 0 }} onClick={() => setGrafico('linha')}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 17l5-6 4 3 9-9" />
                <circle cx="8" cy="11" r="1.2" fill="currentColor" />
                <circle cx="12" cy="14" r="1.2" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>

        <div className="c-legend" style={{ flexWrap: 'wrap', rowGap: 4 }}>
          <span>
            <i className="c-dot" />
            em grupo
          </span>
          <span>
            <i className="c-dot s" />
            {gEu(db, 'sozinho', 'sozinha')}
          </span>
          {cols.some((c) => c.hoje) && (
            <span>
              <i style={{ width: 14, height: 9, borderRadius: 3, border: '1.5px dashed var(--c-text)', background: 'color-mix(in srgb, var(--c-text) 8%, transparent)' }} />
              hoje
            </span>
          )}
          {iv.periodo === 'mes' && (
            <span style={{ marginLeft: 'auto' }}>
              <i style={{ width: 16, borderTop: '2px dashed var(--c-text)', opacity: 0.6 }} />
              meta {meta}/sem
            </span>
          )}
        </div>

        <GraficoTreinos cols={cols} tipo={aj.grafico} periodo={iv.periodo} meta={meta} aria={ariaGrafico} />

        <div className="c-row" style={{ gap: 10, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          <Svg size={22} sw={2}>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          </Svg>
          <span className="c-f1">
            <span className="c-b">{lm.forte}</span> <span className="c-mute">{lm.leve}</span>
          </span>
        </div>
      </section>

      {/* seus números: o usuário escolhe quais aparecem */}
      <div className="c-sec">
        <h2 className="c-st">Seus números</h2>
        <button type="button" className="c-lk" aria-haspopup="dialog" aria-label="Editar: escolher quais números aparecem" onClick={() => setEditar(true)}>
          <Svg size={15}>
            <path d="M4 20l4.5-1.5L19 8a2.1 2.1 0 0 0-3-3L5.5 15.5z" />
          </Svg>
          Editar
        </button>
      </div>
      <div className="c-g2">{numeros.map((n) => numeroCard(n))}</div>

      {/* modo Completo: XP da temporada e o passe ("Nível" só existe no passe). Só o próximo prêmio GRÁTIS */}
      {completo && (
        <section className="c-card" aria-label="XP da temporada e passe" style={{ gap: 10 }}>
          <div className="c-row" style={{ gap: 14 }}>
            <LevelBadge n={prog.nivel} size={50} label={`Passe da temporada, nível ${prog.nivel} de 50`} />
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <div className="c-row c-sb c-wrap" style={{ gap: '4px 8px' }}>
                <span className="c-d c-h3 c-tn">{fmtNum(pas.xp)} XP</span>
                {xpDaSemana(db) > 0 && <XPTag>+{fmtNum(xpDaSemana(db))} XP na semana</XPTag>}
              </div>
              <span className="c-xs c-mute">
                {proj.pre} <b style={{ color: 'var(--c-text)' }}>{proj.forte}</b>
              </span>
            </div>
          </div>
          <div className="c-col" style={{ gap: 6 }}>
            {(() => {
              const label = `${prog.feito} de ${prog.total} XP no ${prog.naTrilhaExtra ? 'caminho da próxima estrela' : `nível ${prog.nivel}`}.${ganhoHoje ? ` ${marcado ? `A ${marcado.session.titulo.replace(/ das? .*/, '').toLowerCase()} de hoje` : 'O treino de hoje'} pode somar ${ganhoHoje}${prev?.sobeNivel ? ` e passar pro nível ${prev.nivelDepois}` : ''}` : ''}`
              const barra = <XPBar value={prog.feito} max={prog.total} gain={ganhoHoje} label={label} className={prog.proximo ? 'c-f1' : undefined} />
              if (!prog.proximo) return barra
              const marcoProx = prox && prox.nivel === prog.proximo && prox.marco ? nomeCurtoPremio(prox.nome).split(':')[0] : null
              return (
                <div className="c-row" style={{ gap: 8 }}>
                  {barra}
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                  <div className="c-lvl sm" role="img" aria-label={`Nível ${prog.proximo}${marcoProx ? `, marco ${marcoProx}` : ''}`} style={{ '--s': '28px', opacity: 0.55 } as CSSProperties}>
                    <b>{prog.proximo}</b>
                  </div>
                </div>
              )
            })()}
            <div className="c-row c-sb c-wrap c-xs" style={{ gap: '2px 8px' }}>
              <span className="c-tn">
                <b>{fmtNum(prog.feito)}</b>
                <span className="c-mute">
                  {' '}
                  / {fmtNum(prog.total)} XP · faltam {fmtNum(prog.faltam)}
                </span>
              </span>
              {ganhoHoje > 0 && <span className="c-ta c-b">{prev?.sobeNivel ? `+${ganhoHoje} hoje passa pro ${prev.nivelDepois}` : `+${ganhoHoje} hoje`}</span>}
            </div>
          </div>
          <Link className="c-row" href={R.passe} style={{ gap: 12, minHeight: 56, margin: '0 -16px -16px', padding: '6px 16px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <span className="c-lico a" style={{ width: 36, height: 36 }}>
              <Svg size={19} sw={2}>
                <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
                <path d="M14 7v2M14 12v1M14 16v1" />
              </Svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-sm c-b">Passe · Nível {prog.nivel}</span>
              {prox ? (
                <span className="c-xs c-mute">
                  No {prox.nivel}{' '}
                  {prox.marco && (
                    <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" style={{ verticalAlign: -1 }}>
                      {ESTRELA}
                    </svg>
                  )}{' '}
                  {nomeCurtoPremio(prox.nome)}
                </span>
              ) : (
                <span className="c-xs c-mute">Trilha fechada · estrelas na trilha extra</span>
              )}
            </span>
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        </section>
      )}

      {/* modo Leve: o passe sem números de XP (só o próximo prêmio grátis, em treinos) */}
      {leve && (
        <Link className="c-card c-row" href={R.passe} aria-label={`Passe da temporada${prox ? `: próximo prêmio grátis, ${nomeCurtoPremio(prox.nome)}` : ''}. Ver o passe`} style={{ gap: 12, flexDirection: 'row', alignItems: 'center' }}>
          <span className="c-lico a" style={{ width: 40, height: 40 }}>
            <Svg size={20} sw={2}>
              <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
              <path d="M14 7v2M14 12v1M14 16v1" />
            </Svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-sm c-b">Passe da temporada</span>
            <span className="c-xs c-mute">
              {prox ? (
                <>
                  Próximo grátis: <b style={{ color: 'var(--c-text)' }}>{nomeCurtoPremio(prox.nome)}</b> · {faltamTreinos(treinosParaXP(db, prox.faltam))}
                </>
              ) : (
                'Trilha fechada. Boa!'
              )}
            </span>
          </span>
          <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      )}

      {/* calendário do mês: grupo e sozinho em cores diferentes */}
      <section className="c-card" aria-label={`Calendário de ${cal.mes.toLowerCase()}`} style={{ gap: 8 }}>
        <div className="c-row c-sb">
          <h2 className="c-d c-h2">{cal.mes}</h2>
          <div className="c-legend" style={{ gap: 12 }}>
            <span>
              <i className="c-dot" />
              Grupo <b style={{ color: 'var(--c-text)' }}>{cal.grupo}</b>
            </span>
            <span>
              <i className="c-dot s" />
              {`${gEu(db, 'Sozinho', 'Sozinha')} `}<b style={{ color: 'var(--c-text)' }}>{cal.sozinho}</b>
            </span>
          </div>
        </div>
        <div className="c-g7 c-xs c-mute c-b" aria-hidden="true" style={{ gap: 5 }}>
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((l, i) => (
            <span key={i} style={{ textAlign: 'center' }}>
              {l}
            </span>
          ))}
        </div>
        <div className="c-g7" role="img" aria-label={cal.aria} style={{ gap: '4px 5px', gridAutoRows: 24 }}>
          {Array.from({ length: cal.vazios }, (_, i) => (
            <span key={`v${i}`} aria-hidden="true" />
          ))}
          {cal.dias.map((c) => (
            <span key={c.dia} className={`c-day${c.tipo === 'grupo' ? ' g' : c.tipo === 'sozinho' ? ' s' : c.tipo === 'hoje' ? ' hj' : c.tipo === 'futuro' ? ' fut' : ''}`} style={{ aspectRatio: 'auto' }}>
              {c.n}
            </span>
          ))}
        </div>
        {cal.frase && (
          <div className="c-row" style={{ gap: 10, paddingTop: 8, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--c-grp-t)', flex: 'none' }}>
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M3 10h18M8 3v4M16 3v4M9 15.5l2 2 4-4" />
            </svg>
            <span className="c-f1">
              <span className="c-b">{cal.frase.forte}</span> <span className="c-mute">{cal.frase.leve}</span>
            </span>
          </div>
        )}
      </section>

      {/* por modalidade: foto real, texto branco sobre o degradê escuro. A comparação fica na legenda */}
      <div className="c-sec">
        <h2 className="c-st">Por modalidade</h2>
      </div>
      {mods.length ? (
        <div className="c-g2">
          {mods.map((m, i) => {
            const f = FOTO_MODALIDADE[m.modalidade]
            return (
              <div key={m.modalidade} className="c-photo" style={{ height: 'calc(124px * var(--c-fs))', gridColumn: mods.length === 1 && i === 0 ? '1 / -1' : undefined }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.src} alt={f.alt} style={{ objectPosition: f.pos }} />
                <div className="c-cap c-col" style={{ position: 'absolute', gap: 1, padding: '10px 12px 11px' }}>
                  <span className="c-d c-h2" style={{ color: '#FFFFFF' }}>
                    {m.titulo}
                  </span>
                  <span className="c-xs c-b" style={{ color: '#FFFFFF' }}>
                    {m.linha}
                  </span>
                  {m.comparacao && (
                    <span className="c-xs c-row" style={{ gap: 4, color: '#FFFFFF' }}>
                      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        {m.comparacao.dir === 'up' ? <path d="M12 19V5M6 11l6-6 6 6" /> : m.comparacao.dir === 'down' ? <path d="M12 5v14M6 13l6 6 6-6" /> : m.comparacao.dir === 'new' ? <path d="M12 5v14M5 12h14" /> : <path d="M5 12h14" />}
                      </svg>
                      {m.comparacao.texto}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="c-card c-row" style={{ gap: 12, flexDirection: 'row', alignItems: 'center' }}>
          <span className="c-lico g">
            <Svg size={20}>
              <circle cx="14" cy="5" r="2" />
              <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
            </Svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-sm c-b">Nenhum treino {noPeriodo(iv.periodo)}</span>
            <span className="c-xs c-mute">Caminhada, corrida, academia: tudo conta.</span>
          </span>
          <Link className="c-lk" href={R.treinar}>
            Treinar
          </Link>
        </div>
      )}

      {/* com quem você mais treina; no Completo, a presença do mês fecha o cartão */}
      <div className="c-sec">
        <h2 className="c-st">Com quem você mais treina</h2>
        <Link className="c-lk" href={top[0]?.grupoId ? R.grupo(top[0].grupoId) : grupoP ? R.grupo(grupoP.id) : R.grupos}>
          {top.length || grupoP ? 'Ver grupo' : 'Ver grupos'}
        </Link>
      </div>
      <div className="c-list">
        {top.map((c) => (
          <div key={c.person.id} className="c-li" style={{ minHeight: 52, padding: '5px 0' }}>
            <Avatar person={c.person} size={42} ring="grupo" />
            <div className="c-col c-f1" style={{ gap: 6, minWidth: 0 }}>
              <div className="c-row c-sb" style={{ gap: 8 }}>
                <span className="c-b">{c.person.nome}</span>
                {c.grupoNome && <span className="c-xs c-mute">{c.grupoNome}</span>}
              </div>
              <div className="c-bar" aria-hidden="true">
                <i style={{ width: `${Math.round((c.juntos / Math.max(1, res.emGrupo)) * 100)}%` }} />
              </div>
            </div>
            <div className="c-col c-ctr" style={{ gap: 1, width: 48 }}>
              <span className="c-num" style={NUM(30)}>
                {c.juntos}
              </span>
              <span className="c-xs c-mute">juntos</span>
            </div>
          </div>
        ))}
        {!top.length && (
          <div className="c-li" style={{ gap: 12, minHeight: 52, padding: '5px 0' }}>
            <span className="c-lico g" style={{ width: 42, height: 42 }}>
              <Svg size={20}>
                <circle cx="9" cy="8" r="3" />
                <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
                <circle cx="17" cy="9" r="2.5" />
              </Svg>
            </span>
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-sm c-b">Treine com alguém e aparece aqui</span>
              <span className="c-xs c-mute">Junto vale mais e é mais gostoso.</span>
            </div>
          </div>
        )}
        {completo && pod && pod.frase && (
          <div className="c-li" style={{ gap: 12, minHeight: 52, padding: '5px 0' }}>
            <span className="c-lico a" style={{ width: 42, height: 42 }}>
              <Svg size={20} sw={2}>
                <path d="M3 20h18M5 20v-6h4v6M10 20V8h4v12M15 20v-9h4v9" />
              </Svg>
            </span>
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-sm c-b">{pod.frase.replace(/\.$/, '')}</span>
              <span className="c-xs c-mute">Presença no mês: {presencaTxt}</span>
            </div>
          </div>
        )}
      </div>

      {/* recordes pessoais (só seus, nunca comparados) */}
      <div className="c-sec">
        <h2 className="c-st">Seus recordes</h2>
        <span className="c-xs c-mute">só seus</span>
      </div>
      <div className="c-g3">
        <div className="c-stat c-ctr" style={{ padding: '10px 6px', gap: 5 }}>
          <span className="c-num" style={{ ...NUM(28), color: 'var(--c-text)' }}>
            {recs.maiorCorrida ? (
              <>
                {fmt.km(recs.maiorCorrida)}
                <span style={{ fontSize: '.6em' }}> km</span>
              </>
            ) : (
              '—'
            )}
          </span>
          <span>maior corrida</span>
        </div>
        <div className="c-stat c-ctr" style={{ padding: '10px 6px', gap: 5 }}>
          <span className="c-num" style={{ ...NUM(28), color: 'var(--c-text)' }}>
            {recs.melhorKm ? (
              <>
                {fmt.ritmo(recs.melhorKm)}
                <span style={{ fontSize: '.6em' }}>/km</span>
              </>
            ) : (
              '—'
            )}
          </span>
          <span>melhor km</span>
        </div>
        {zen ? (
          <div className="c-stat c-ctr" style={{ padding: '10px 6px', gap: 5 }}>
            <span className="c-num" style={{ ...NUM(28), color: 'var(--c-text)' }}>
              {temporada.treinos}
            </span>
            <span>treinos na temporada</span>
          </div>
        ) : (
          <div className="c-stat c-ctr" style={{ padding: '10px 6px', gap: 5, borderColor: 'color-mix(in srgb, var(--c-fire) 50%, transparent)' }}>
            <span className="c-num" style={{ ...NUM(28), color: 'var(--c-fire-t)' }}>
              {recs.maiorSequencia}
              <span style={{ fontSize: '.6em' }}> {recs.maiorSequencia === 1 ? 'semana' : 'semanas'}</span>
            </span>
            <span>maior sequência</span>
          </div>
        )}
      </div>

      <EditarNumeros
        open={editar}
        onClose={() => setEditar(false)}
        atuais={zen ? aj.numeros.filter((n) => n !== 'sequencia') : aj.numeros}
        zen={zen}
        onSalvar={(ids) => {
          const antes = aj.numeros
          // no Zen a sequência não aparece no editar; se estava escolhida, continua guardada pro Leve/Completo
          const i = antes.indexOf('sequencia')
          const novos = zen && i >= 0 && !ids.includes('sequencia') && ids.length < 6 ? [...ids.slice(0, i), 'sequencia' as NumeroId, ...ids.slice(i)] : ids
          update((d) => salvarAjustes(d, { numeros: novos }))
          toast('Seus números foram atualizados', { undo: () => update((d) => salvarAjustes(d, { numeros: antes })) })
        }}
      />
    </Screen>
  )
}
