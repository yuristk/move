'use client'
// Cartões do CDesafios: o desafio da semana (destaque), o de soma do grupo (km, minutos),
// o por pessoa criado pelo grupo e o concluído (com o que cada um ganhou).
import Link from 'next/link'
import { Avatar, Icon, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { diaSemana, diaBR, previsaoXP, progressoDesafio } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Challenge, Group } from '@/lib/types'
import { ateQuando, capaPos, comecaQuando, doGrupo, doGrupoCurto, emQuanto, fmtValor, meuRsvp, nomeModalidade, nomesComVoce, periodo, quandoCurto, seloArte, sessoesDoGrupo, treinoDeHojeDoGrupo, treinosNoPeriodo, unidadeDesafio } from '@/app/grupos/_lib/grupos'
import { Chama, SeloIcone } from '@/app/grupos/_components/ui'
import { useRsvp } from '@/app/grupos/_components/useRsvp'
import { gEu } from '@/lib/pessoa'

const NOME_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const IcoGrupo = () => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
  </svg>
)
const IcoSozinho = () => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
    <circle cx="12" cy="7.5" r="3.5" />
    <path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6" />
  </svg>
)
const Check = ({ s = 14, w = 3.4 }: { s?: number; w?: number }) => (
  <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)

const todosDe = (n: number) => (n === 3 ? 'Os três' : n === 2 ? 'Os dois' : 'Todo mundo')

// ─────────────────────────── desafio da semana ───────────────────────────
export function SemanalCard({ g }: { g: Group }) {
  const { db } = useDB()
  const { completo, leve, zen } = useModoJogo()
  const responder = useRsvp()
  const d = S.desafioDaSemana(db, g.id)
  if (!d) return null
  const ch = d.challenge
  const seq = S.sequencia(db, g.id)
  const hoje = treinoDeHojeDoGrupo(db, g.id)
  const prev = hoje ? previsaoXP(db, hoje.session.id) : null
  const hj = S.hoje(db)
  const treinouHoje = d.dias.some((x) => x.dia === hj)
  const n = ch.participantes.length
  const valores = ch.participantes.map((id) => Math.min(d.porPessoa[id] ?? 0, ch.meta))
  const iguais = valores.every((v) => v === valores[0])
  const souParte = ch.participantes.includes(db.meId)
  // as metas pessoais de cada um (a meta do app é a mediana + 1, entre 3 e 5)
  const metas = ch.participantes.map((id) => {
    const m = db.groupMembers.find((x) => x.grupoId === g.id && x.personId === id)?.metaPessoal
    return m ? `${id === db.meId ? 'você' : S.pessoa(db, id)?.nome} ${m}` : null
  }).filter(Boolean) as string[]
  const slots = Array.from({ length: ch.meta }, (_, i) => d.dias[i] ?? null)
  const vazio = slots.findIndex((x) => !x)
  const proxima = hoje ? null : sessoesDoGrupo(db, g.id, 8).find((s) => !db.activities.some((a) => a.sessionId === s.id && a.personId === db.meId))
  const sessaoLinha = hoje?.session ?? proxima ?? null
  const rsvpMeu = sessaoLinha ? meuRsvp(db, sessaoLinha.id) : null
  const recorde = seq.bateRecorde ? `, recorde ${doGrupoCurto(g)}` : ''
  const estado = iguais ? `${todosDe(n)} ${n === 1 ? 'está' : 'estão'} em ${valores[0]} de ${ch.meta}.` : `${ch.participantes.map((id, i) => `${id === db.meId ? 'você' : S.pessoa(db, id)?.nome} ${valores[i]}`).join(', ')}.`.replace(/^./, (c) => c.toUpperCase())

  return (
    <section className="c-card hi ph" aria-label={`Desafio da semana ${doGrupo(g)}`}>
      <div className="c-photo" style={{ height: 104, border: 0, borderRadius: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={g.capa} alt="" style={{ objectPosition: capaPos(g.capa) === 'center 28%' ? 'center 30%' : capaPos(g.capa) }} />
        <div className="c-row c-sb" style={{ position: 'absolute', top: 12, left: 14, right: 14 }}>
          <span className="c-tag ov">Desafio da semana</span>
          <span className="c-tag ov" style={{ gap: 5, letterSpacing: 0.5 }}>
            {d.fechou ? <Check s={12} w={3} /> : <Icon name="relogio" size={12} strokeWidth={2.6} />}
            {d.fechou ? 'Fechou' : ateQuando(db, ch.fim)}
          </span>
        </div>
        <div className="c-col" style={{ position: 'absolute', left: 16, right: 16, bottom: 10, gap: 2 }}>
          <h2 className="c-d c-h2" style={{ color: '#FFFFFF' }}>
            {ch.titulo}
          </h2>
          <span className="c-xs" style={{ color: '#FFFFFF' }}>
            {g.nome} · cada um faz {ch.meta} · <b>vale sozinho</b>
          </span>
        </div>
      </div>
      <div className="c-col" style={{ padding: '14px 16px 16px', gap: 12 }}>
        {/* seu progresso: número e os dias (grupo x sozinho com ícone, não só cor) */}
        {souParte && (
          <div className="c-row" style={{ gap: 14, alignItems: 'flex-end' }}>
            <div className="c-col" style={{ gap: 4, flex: 'none' }}>
              <span className="c-num c-tg" style={{ fontSize: 'calc(54px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9 }}>
                {Math.min(d.meus, ch.meta)}
                <span style={{ fontSize: '.5em', color: 'var(--c-mute)' }}>/{ch.meta}</span>
              </span>
              <span className="c-xs c-mute">seus treinos</span>
            </div>
            <div className="c-g4 c-f1" style={{ gap: 6, gridTemplateColumns: `repeat(${ch.meta}, minmax(0, 1fr))` }}>
              {slots.map((x, i) => {
                if (x) {
                  const nomeDia = NOME_DIA[diaSemana(x.dia)]
                  return (
                    <div key={i} className="c-col c-ctr" style={{ gap: 4 }}>
                      <span
                        role="img"
                        aria-label={`${nomeDia}: ${nomeModalidade(x.modalidade).toLowerCase()} ${x.emGrupo ? 'em grupo' : gEu(db, 'sozinho', 'sozinha')}`}
                        style={{ width: '100%', height: 40, borderRadius: 12, background: x.emGrupo ? 'var(--c-grp)' : 'var(--c-solo-pat), var(--c-solo)', color: x.emGrupo ? 'var(--c-grp-ink)' : 'var(--c-solo-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        {x.emGrupo ? <IcoGrupo /> : <IcoSozinho />}
                      </span>
                      <span className="c-xs c-mute">{x.sigla}</span>
                    </div>
                  )
                }
                const ehHoje = i === vazio && !treinouHoje && !d.fechou
                return (
                  <div key={i} className="c-col c-ctr" style={{ gap: 4 }}>
                    <span
                      className="c-d"
                      role="img"
                      aria-label={ehHoje ? `Hoje, ${NOME_DIA[diaSemana(hj)].toLowerCase()}: falta o ${i + 1}º` : `Falta o ${i + 1}º`}
                      style={{ width: '100%', height: 40, borderRadius: 12, border: `2px dashed ${ehHoje ? 'var(--c-text)' : 'var(--c-line2)'}`, background: ehHoje ? 'color-mix(in srgb, var(--c-text) 8%, transparent)' : 'transparent', fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: ehHoje ? 'var(--c-text)' : 'var(--c-mute)' }}
                    >
                      {i + 1}º
                    </span>
                    <span className={ehHoje ? 'c-xs c-bb' : 'c-xs c-mute'}>{ehHoje ? 'hoje' : '—'}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* a missão: prêmio pra cada um (XP só no Completo; figurinha no Leve; nada no Zen) */}
        {!zen && (
          <div className="c-row" style={{ gap: 14, padding: '10px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
            {completo ? (
              <div className="c-col c-ctr" role="img" aria-label={`Prêmio de ${ch.premio.xp} XP`} style={{ width: 56, height: 56, flex: 'none', gap: 1, borderRadius: 16, background: 'var(--c-acc-soft)', boxShadow: 'inset 0 0 0 1.5px var(--c-acc-line)', color: 'var(--c-acc-t)' }}>
                <span className="c-num" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>
                  +{ch.premio.xp}
                </span>
                <span style={{ font: '700 calc(11px * var(--c-fs))/1 var(--c-font)', letterSpacing: 0.6 }}>XP</span>
              </div>
            ) : (
              <div className={`c-fig sm${d.fechou ? '' : ' soon'}`} role="img" aria-label={d.fechou ? 'Figurinha da semana, ganha' : 'Figurinha da semana, ainda não ganha'} style={{ transform: 'rotate(calc(-6deg * var(--c-tilt)))' }}>
                <Chama size={24} style={{ fill: 'currentColor' }} />
              </div>
            )}
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-lbl">Prêmio pra cada um</span>
              <span className="c-b">
                {leve ? (d.fechou ? 'A figurinha da semana é sua' : 'A figurinha da semana') : d.fechou ? 'Ganho! Já entrou no seu XP' : prev?.fechaDesafio ? `Já conta nos +${prev.total} ${hoje ? `da ${nomeModalidade(hoje.session.modalidade).toLowerCase()}` : 'de hoje'}` : `Entra quando todo mundo chegar a ${ch.meta}`}
              </span>
              {ch.metaDoApp && (
                <span className="c-xs c-mute">
                  Meta do app: {ch.metaDoApp}
                  {metas.length > 1 && <span className="tb3-sr">. Metas de cada um: {metas.join(', ')}</span>}
                </span>
              )}
            </div>
          </div>
        )}
        <div className="c-row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <Chama size={20} style={{ marginTop: 1 }} />
          <p className="c-sm c-f1">
            {d.fechou ? (
              <>
                Fechou! A sequência tá em <b className="c-tf">{seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}</b>
                {seq.semanas >= g.recorde ? `, recorde ${doGrupoCurto(g)}` : ''}.
              </>
            ) : (
              <>
                {estado} Fechou, a sequência vira <b className="c-tf">{seq.vira} semanas</b>
                {recorde}.
              </>
            )}
          </p>
        </div>

        {/* o treino que fecha: presença + entrar */}
        {!d.fechou && sessaoLinha && (
          <>
            <hr className="c-hr" />
            <div className="c-col" style={{ gap: 8 }}>
              <div className="c-row c-sb" style={{ gap: 8 }}>
                <div className="c-row" style={{ gap: 8, minWidth: 0 }}>
                  <span className="c-b">{sessaoLinha.titulo}</span>
                  <span className="c-tag g">{hoje ? emQuanto(db, sessaoLinha.inicio) : quandoCurto(db, sessaoLinha.inicio).split(',')[0]}</span>
                </div>
                {completo && <span className="c-xptag">+{previsaoXP(db, sessaoLinha.id).total} XP</span>}
              </div>
              <div className="c-row" style={{ gap: 6, flexWrap: 'wrap', rowGap: 8 }}>
                {rsvpMeu === 'vou' ? (
                  <>
                    <span className="c-conf" role="status">
                      <i>
                        <Check />
                      </i>
                      Confirmado
                    </span>
                    <Link className="c-lk" href={`${R.agenda}?sessao=${sessaoLinha.id}`} style={{ padding: '0 4px' }} aria-label={`Mudar presença na ${sessaoLinha.titulo.toLowerCase()}`}>
                      Mudar
                    </Link>
                  </>
                ) : (
                  <button type="button" className="c-btn sec sm in" onClick={() => responder(sessaoLinha.id, 'vou')} style={{ gap: 8 }} aria-label={`Eu vou na ${sessaoLinha.titulo.toLowerCase()}`}>
                    <Check s={18} w={2.6} />
                    Eu vou
                  </button>
                )}
                {hoje ? (
                  <Link className="c-btn sm c-mta" href={R.treinar} style={{ margin: '0 0 0 auto', gap: 8 }}>
                    <Icon name="treinar" size={20} />
                    Entrar
                  </Link>
                ) : (
                  <Link className="c-btn sm sec in" href={R.grupo(g.id)} style={{ margin: '0 0 0 auto' }}>
                    Ver grupo
                  </Link>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

// ─────────────────────────── soma do grupo (km, minutos) e por pessoa ───────────────────────────
const CORES = ['var(--c-grp)', 'var(--c-grp3)', 'var(--c-grp2)']
export function SomaCard({ g, ch }: { g: Group; ch: Challenge }) {
  const { db } = useDB()
  const { zen } = useModoJogo()
  const prog = progressoDesafio(db, ch)
  const un = unidadeDesafio(ch)
  const pct = ch.porPessoa ? prog.pct : Math.min(100, Math.round((prog.total / ch.meta) * 100))
  const C = 2 * Math.PI * 30
  const parts = ch.participantes
  const grid = parts.length <= 2 ? 'c-g2' : parts.length === 3 ? 'c-g3' : 'c-g4'
  const ganho = ch.estado === 'concluido' || prog.total >= ch.meta
  const faltam = Math.max(0, Math.round((ch.meta - prog.total) * 10) / 10)
  const arte = seloArte(db, ch)
  const rotulo = ch.criadoPor === db.meId ? `Criado por você · ${periodo(ch)}` : ch.subtitulo
  const contrib = parts.map((id) => `${id === db.meId ? 'você' : S.pessoa(db, id)?.nome} ${fmtValor(prog.porPessoa[id] ?? 0)} ${un}`).join(', ')
  return (
    <section className="c-card" aria-label={`Desafio ${ch.titulo} ${doGrupo(g)}`}>
      <div className="c-row" style={{ gap: 14 }}>
        <div className="c-col c-f1" style={{ gap: 6, minWidth: 0 }}>
          <span className="c-lbl">{rotulo}</span>
          <h2 className="c-d c-h3">{ch.titulo}</h2>
          <span className="c-num c-tg" style={{ fontSize: 'calc(46px * var(--c-dz) * var(--c-fs))' }}>
            {fmtValor(ch.porPessoa ? (prog.porPessoa[db.meId] ?? 0) : Math.round(prog.total * 10) / 10)}
            <span style={{ fontSize: '.5em', color: 'var(--c-mute)' }}>
              {' '}
              / {ch.meta} {un}
            </span>
          </span>
        </div>
        <div style={{ position: 'relative', width: 74, height: 74, flex: 'none' }} role="img" aria-label={`${pct}% da meta`}>
          <svg aria-hidden="true" width="74" height="74" viewBox="0 0 74 74" style={{ display: 'block', transform: 'rotate(-90deg)' }}>
            <circle cx="37" cy="37" r="30" fill="none" strokeWidth="8" style={{ stroke: 'var(--c-card2)' }} />
            <circle cx="37" cy="37" r="30" fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(C * pct) / 100} ${C}`} style={{ stroke: 'var(--c-grp)' }} />
          </svg>
          <span className="c-num" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>
            {pct}%
          </span>
        </div>
      </div>
      {/* a parte de cada um (todos na cor do grupo: é um total só) */}
      {!ch.porPessoa ? (
        <div role="img" aria-label={`Contribuição: ${contrib}.${faltam ? ` Faltam ${fmtValor(faltam)} ${un}` : ''}`} style={{ display: 'flex', gap: 3, height: 12, borderRadius: 6, overflow: 'hidden' }}>
          {parts.map((id, i) => {
            const v = prog.porPessoa[id] ?? 0
            return v > 0 ? <i key={id} style={{ display: 'block', width: `${(Math.min(v, ch.meta) / Math.max(ch.meta, prog.total)) * 100}%`, background: CORES[i % 3] }} /> : null
          })}
          {faltam > 0 && <i style={{ display: 'block', flex: 1, background: 'var(--c-card2)', boxShadow: 'inset 0 0 0 1.5px var(--c-line2)' }} />}
        </div>
      ) : null}
      <div className={grid} style={{ gap: 8 }}>
        {parts.map((id) => {
          const p = S.pessoa(db, id)
          const eu = id === db.meId
          const v = prog.porPessoa[id] ?? 0
          return (
            <div key={id} className="c-col" style={{ gap: 3, minWidth: 0 }}>
              <span className="c-row" style={{ gap: 6 }}>
                <Avatar person={id} size="xs" ring={eu ? 'eu' : 'grupo'} decorative />
                <span className="c-xs c-b">{eu ? 'Você' : p?.nome}</span>
              </span>
              <span className="c-num" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>
                {fmtValor(v)}{' '}
                <span className="c-xs c-mute" style={{ fontFamily: 'var(--c-font)', fontWeight: 500 }}>
                  {un}
                </span>
              </span>
              {ch.porPessoa ? (
                <span className="c-bar" style={{ display: 'block', height: 6 }}>
                  <i style={{ width: `${Math.min(100, (v / ch.meta) * 100)}%` }} />
                </span>
              ) : (
                <span className="c-xs c-mute">{treinosNoPeriodo(db, id, ch)} treinos</span>
              )}
            </div>
          )
        })}
      </div>
      {!zen ? (
        <div className="c-row" style={{ gap: 14, padding: '10px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
          <div className={`c-fig sm${ganho ? ' g' : ' soon'}`} role="img" aria-label={`Selo ${ch.premio.selo ?? ch.titulo} do mural ${doGrupo(g)}${ganho ? ', ganho' : ', ainda não ganho'}`} style={{ transform: 'rotate(calc(8deg * var(--c-tilt)))' }}>
            <SeloIcone arte={arte} />
            {!ganho && (
              <span className="c-pin">
                <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
            )}
          </div>
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-lbl">Prêmio pro grupo</span>
            <span className="c-b">
              Selo “{ch.premio.selo ?? ch.titulo}” no mural {doGrupoCurto(g)}
            </span>
            <span className="c-xs c-mute">
              {ganho ? (
                'Ganho! Já está no mural.'
              ) : (
                <>
                  Faltam <b className="c-tg">{ch.porPessoa ? `${fmtValor(prog.faltam)} ${un} seus` : `${fmtValor(faltam)} ${un}`}</b> · {comecaQuando(db, ch) ?? ateQuando(db, ch.fim)}
                </>
              )}
            </span>
          </div>
        </div>
      ) : (
        <p className="c-xs c-mute">{ganho ? 'Meta batida.' : `Faltam ${fmtValor(faltam)} ${un} · ${comecaQuando(db, ch) ?? ateQuando(db, ch.fim)}`}</p>
      )}
    </section>
  )
}

// ─────────────────────────── concluído ───────────────────────────
export function ConcluidoCard({ g, ch }: { g: Group; ch: Challenge }) {
  const { db } = useDB()
  const { completo, leve, zen } = useModoJogo()
  const semanal = ch.semana !== null && ch.porPessoa
  const n = ch.participantes.length
  const quem = nomesComVoce(db, ch.participantes)
  // no Zen não tem prêmio: a semana só fechou
  const ganharam = zen ? (n === 3 ? 'os três fecharam' : n === 2 ? 'os dois fecharam' : 'todo mundo fechou') : n === 3 ? 'os três ganharam' : n === 2 ? 'os dois ganharam' : 'todo mundo ganhou'
  const arte = seloArte(db, ch)
  const premioTxt = semanal ? (completo ? `${quem} ganharam ${ch.premio.xp} XP cada` : leve ? `${quem} ganharam a figurinha da semana` : `${quem} fecharam a semana`) : `selo ${ch.premio.selo} no mural`
  return (
    <section className="c-card" aria-label={`Desafio concluído: ${semanal ? `desafio da semana ${doGrupo(g)}` : ch.titulo}, de ${periodo(ch)}. ${premioTxt}`} style={{ padding: '14px var(--c-pad)' }}>
      <div className="c-row" style={{ gap: 12 }}>
        <div className="c-col c-ctr" aria-hidden="true" style={{ width: 56, height: 56, flex: 'none', gap: 2, borderRadius: 16, background: 'var(--c-grp)', color: 'var(--c-grp-ink)' }}>
          {semanal ? (
            <>
              <Check s={18} w={3} />
              <span className="c-num" style={{ fontSize: 'calc(18px * var(--c-dz) * var(--c-fs))' }}>
                {ch.meta}/{ch.meta}
              </span>
            </>
          ) : (
            <SeloIcone arte={arte} size={26} />
          )}
        </div>
        <div className="c-col c-f1" style={{ gap: 3, minWidth: 0 }}>
          <span className="c-xs c-mute">
            {g.nome} · {periodo(ch)}
          </span>
          <span className="c-d c-h3">{semanal ? `${ch.meta} treinos cada um` : ch.titulo}</span>
          <span className="c-row" style={{ gap: 6 }}>
            <span className="c-stk" aria-hidden="true">
              {ch.participantes.map((id) => (
                <Avatar key={id} person={id} size="xs" ring={id === db.meId ? 'eu' : 'grupo'} decorative />
              ))}
            </span>
            <span className="c-xs c-mute">{semanal ? ganharam : zen ? 'meta batida' : `selo “${ch.premio.selo}” no mural`}</span>
          </span>
        </div>
        {semanal && completo && (
          <span className="c-tag A" style={{ gap: 5, alignSelf: 'flex-start' }}>
            <Check s={12} w={3} />+{ch.premio.xp} XP
          </span>
        )}
        {semanal && leve && (
          <span className="c-tag A" style={{ gap: 5, alignSelf: 'flex-start' }}>
            <Check s={12} w={3} />
            figurinha
          </span>
        )}
        {!semanal && !zen && (
          <span className="c-tag g" style={{ gap: 5, alignSelf: 'flex-start' }}>
            <Check s={12} w={3} />
            selo
          </span>
        )}
      </div>
      {ch.concluidoEm && <span className="tb3-sr">Fechou em {diaBR(ch.concluidoEm)}</span>}
    </section>
  )
}
