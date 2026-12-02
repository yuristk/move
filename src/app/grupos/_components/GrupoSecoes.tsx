'use client'
// As seções da página do grupo (CGrupo): desafio da semana, meta de minutos, pódio de presença
// (só no Completo), quem faz parte (Leve e Zen), próximos treinos e mural.
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { Avatar, Icon, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { diaSemana, diaBR, horaCurta, postToWall, previsaoXP, progressoDesafio } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Group, Person } from '@/lib/types'
import {
  alternarBoa,
  ateQuando,
  comArtigo,
  fmtValor,
  fraseQuemVai,
  haQuanto,
  jaChameiNoGrupo,
  meuRsvp,
  nomeModalidade,
  nomesComVoce,
  sessoesDoGrupo,
  siglaDia,
  treinoDeHojeDoGrupo,
  diaMes,
  totalDoGrupo,
} from '../_lib/grupos'
import { Chama, DiaBox } from './ui'
import { useRsvp } from './useRsvp'
import { g as conc, gEu } from '@/lib/pessoa'

const NOME_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const SinoIcone = ({ cor = 'var(--c-grp-t)' }: { cor?: string }) => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
  </svg>
)

// ─────────────────────────── desafio da semana ───────────────────────────
export function DesafioSemanaCard({ g }: { g: Group }) {
  const { db } = useDB()
  const { completo, leve, zen } = useModoJogo()
  const d = S.desafioDaSemana(db, g.id)
  if (!d || !d.challenge.participantes.includes(db.meId)) return null
  const membros = S.membros(db, g.id)
  const ids = new Set(membros.map((p) => p.id))
  const hoje = treinoDeHojeDoGrupo(db, g.id)
  const prev = hoje ? previsaoXP(db, hoje.session.id) : null
  const hj = S.hoje(db)
  const treinouHoje = d.dias.some((x) => x.dia === hj)
  const participantes = d.challenge.participantes
  const n = participantes.length
  const todos = n === 3 ? 'os três' : n === 2 ? 'os dois' : 'todo mundo'
  const valores = participantes.map((id) => d.porPessoa[id] ?? 0)
  const iguais = valores.every((v) => v === valores[0])
  const estado = iguais
    ? `${nomesComVoce(db, participantes).replace(/^./, (c) => c.toUpperCase())} ${n === 1 ? 'está' : 'estão'} em ${Math.min(valores[0], d.meta)}.`
    : participantes
        .map((id) => `${id === db.meId ? 'você' : S.pessoa(db, id)?.nome} ${Math.min(d.porPessoa[id] ?? 0, d.meta)}`)
        .join(', ')
        .replace(/^./, (c) => c.toUpperCase()) + '.'
  const fecha = d.fechou ? ' Fechou a semana!' : d.todosEm >= d.meta ? '' : ` Fecha quando ${todos} chegarem a ${d.meta}.`
  const slots = Array.from({ length: d.meta }, (_, i) => d.dias[i] ?? null)
  const primeiroVazio = slots.findIndex((x) => !x)
  const aria = `Seus ${Math.min(d.meus, d.meta)} de ${d.meta}: ${d.dias
    .slice(0, d.meta)
    .map((x) => {
      const com = x.comIds.filter((c) => ids.has(c))
      return `${NOME_DIA[diaSemana(x.dia)]} ${x.emGrupo ? (com.length ? `com ${S.juntarNomes(db, com)}` : 'em grupo') : gEu(db, 'sozinho', 'sozinha')}`
    })
    .join(', ')}.${d.faltam ? (treinouHoje ? ` Faltam ${d.faltam}.` : d.faltam === 1 ? ' Falta o de hoje.' : ` Faltam ${d.faltam}.`) : ''}`

  return (
    <section className="c-card" aria-labelledby="des-t">
      <div className="c-wh">
        <span className="c-lbl" id="des-t">
          Desafio da semana
        </span>
        <Link className="c-lk" href={`${R.desafios}?grupo=${g.id}`}>
          Ver desafios
        </Link>
      </div>
      <div className="c-row" style={{ gap: 12 }}>
        <span className="c-lico g" aria-hidden="true" style={{ width: 44, height: 44 }}>
          <Icon name="desafios" size={24} strokeWidth={2} />
        </span>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-b c-lg">{d.challenge.titulo}</span>
          <span className="c-xs c-mute">cada um, {ateQuando(db, d.challenge.fim)} · vale sozinho</span>
        </div>
        <span className="c-num c-tg" style={{ fontSize: 'calc(34px * var(--c-dz) * var(--c-fs))' }}>
          {Math.min(d.meus, d.meta)}
          <span style={{ fontSize: '.6em', color: 'var(--c-mute)' }}>/{d.meta}</span>
        </span>
      </div>
      <div className="c-g4" role="img" aria-label={aria} style={{ gap: 6, gridTemplateColumns: `repeat(${d.meta}, minmax(0, 1fr))` }}>
        {slots.map((x, i) => {
          if (x) {
            const com = x.comIds.filter((c) => ids.has(c))
            return (
              <div key={i} className="c-col c-ctr" style={{ gap: 5 }}>
                <div className="c-steps" style={{ width: '100%' }}>
                  <i className={x.emGrupo ? undefined : 's'} />
                </div>
                <span className="c-row" style={{ gap: 4, minHeight: 22 }}>
                  <span className="c-xs c-mute">{x.sigla}</span>
                  {x.emGrupo ? (
                    <span className="c-stk">
                      {(com.length ? com : x.comIds).slice(0, 2).map((c) => (
                        <Avatar key={c} person={c} size="xs" ring="grupo" decorative />
                      ))}
                    </span>
                  ) : (
                    <span className="c-xs c-ts c-b">{gEu(db, 'sozinho', 'sozinha')}</span>
                  )}
                </span>
              </div>
            )
          }
          const ehHoje = i === primeiroVazio && !treinouHoje && !d.fechou
          return (
            <div key={i} className="c-col c-ctr" style={{ gap: 5 }}>
              <div className="c-steps" style={{ width: '100%' }}>
                <i className="nx" />
              </div>
              <span className="c-row" style={{ gap: 4, minHeight: 22 }}>
                {ehHoje ? (
                  <>
                    <span className="c-xs c-b">hoje</span>
                    <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: '50%', border: '1.5px dashed var(--c-line2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--c-mute)' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                        <path d="M12 6v12M6 12h12" />
                      </svg>
                    </span>
                  </>
                ) : (
                  <span className="c-xs c-mute">{i + 1}º</span>
                )}
              </span>
            </div>
          )
        })}
      </div>
      {zen ? (
        <p className="c-xs c-mute">
          {estado}
          {fecha}
        </p>
      ) : (
        <div className="c-row" style={{ gap: 14, padding: '10px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
          {completo ? (
            <div className="c-col c-ctr" role="img" aria-label={`Prêmio de ${d.challenge.premio.xp} XP pra cada um`} style={{ width: 56, height: 56, flex: 'none', gap: 1, borderRadius: 16, background: 'var(--c-acc-soft)', boxShadow: 'inset 0 0 0 1.5px var(--c-acc-line)', color: 'var(--c-acc-t)' }}>
              <span className="c-num" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>
                +{d.challenge.premio.xp}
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
              {leve
                ? d.fechou
                  ? 'A figurinha da semana é sua'
                  : 'A figurinha da semana'
                : d.fechou
                  ? 'Ganho! Já entrou no seu XP'
                  : prev?.fechaDesafio
                    ? `Já conta nos +${prev.total} de hoje`
                    : `Entra quando ${todos} chegarem a ${d.meta}`}
            </span>
            <span className="c-xs c-mute">
              {estado}
              {fecha}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}

// ─────────────────────────── meta de minutos e outros desafios ───────────────────────────
export function MetaEDesafiosCard({ g }: { g: Group }) {
  const { db } = useDB()
  const meta = S.metaSemanaGrupo(db, g.id)
  const semanal = S.desafioDaSemana(db, g.id)
  const outros = S.desafiosAtivos(db, g.id).filter((c) => c.semana === null && c.participantes.includes(db.meId))
  if (!meta && (semanal || !outros.length)) return null
  const membros = S.membros(db, g.id)
  const seg = S.resumoSemana(db).de
  return (
    <section className="c-card" aria-labelledby="meta-t">
      <div className="c-wh">
        <span className="c-lbl" id="meta-t">
          {meta ? 'Meta da semana' : 'Desafio do grupo'}
        </span>
        <Link className="c-lk" href={`${R.desafios}?grupo=${g.id}`}>
          Ver desafios
        </Link>
      </div>
      {meta && (
        <div className="c-col" style={{ gap: 8 }}>
          <div className="c-row c-sb">
            <span className="c-b c-lg">{meta.meta} min de caminhada somados</span>
            <span className="c-num c-tg" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
              {meta.feito}
              <span style={{ fontSize: '.55em', color: 'var(--c-mute)' }}>/{meta.meta}</span>
            </span>
          </div>
          <div className="c-bar" role="img" aria-label={`${meta.feito} de ${meta.meta} minutos somados nesta semana`}>
            <i style={{ width: `${meta.pct}%` }} />
          </div>
          <div className="c-row c-wrap" style={{ gap: '6px 14px' }}>
            {membros.map((p) => {
              const min = S.treinosDe(db, p.id, seg).filter((a) => a.modalidade === 'caminhada').reduce((s, a) => s + a.duracaoMin, 0)
              return (
                <span key={p.id} className="c-row c-xs" style={{ gap: 6 }}>
                  <Avatar person={p} size="xs" ring={p.id === db.meId ? 'eu' : 'grupo'} decorative />
                  <b>{p.id === db.meId ? 'Você' : p.nome}</b>
                  <span className="c-mute">{min} min</span>
                </span>
              )
            })}
          </div>
          <p className="c-xs c-mute">Soma de todo mundo, vale sozinho. {meta.feito >= meta.meta ? 'Meta batida: a semana tá garantida.' : `Faltam ${meta.meta - meta.feito} min até domingo.`}</p>
        </div>
      )}
      {outros.map((ch) => {
        const prog = progressoDesafio(db, ch)
        return (
          <Link key={ch.id} href={`${R.desafios}?grupo=${g.id}`} className="c-row" style={{ gap: 12, paddingTop: meta ? 10 : 0, borderTop: meta ? 'var(--c-bw) solid var(--c-div)' : undefined, color: 'var(--c-text)', textDecoration: 'none', minHeight: 52 }}>
            <span className="c-col c-f1" style={{ gap: 4 }}>
              <span className="c-b">{ch.titulo}</span>
              <span className="c-xs c-mute">{ateQuando(db, ch.fim)}</span>
              <span className="c-bar" style={{ display: 'block', height: 6 }}>
                <i style={{ width: `${prog.pct}%` }} />
              </span>
            </span>
            <span className="c-num c-tg" style={{ fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
              {fmtValor(Math.round(prog.total))}
              <span style={{ fontSize: '.55em', color: 'var(--c-mute)' }}>/{ch.meta}</span>
            </span>
          </Link>
        )
      })}
    </section>
  )
}

// ─────────────────────────── pódio de presença (Completo) ───────────────────────────
export function PodioCard({ g, onChamar, onConvidar }: { g: Group; onChamar: (p: Person) => void; onConvidar: () => void }) {
  const { db } = useDB()
  // "Aparecer no pódio" desligado (Jogo): você sai do pódio, os outros continuam
  const escondido = db.settings.mostrarNoPodio === false
  const pod = escondido
    ? (() => {
        const p = S.presencaMes(db, S.membros(db, g.id).map((x) => x.id).filter((id) => id !== db.meId))
        return { mes: p.mes, top: p.linhas.slice(0, 3), resto: p.linhas.slice(3).filter((l) => l.treinos > 0), total: p.linhas.reduce((s, l) => s + l.treinos, 0), frase: '' }
      })()
    : S.podio(db, g.id)
  const top = pod.top
  // colunas: 2º, 1º, 3º
  const cols = [top[1] ?? null, top[0] ?? null, top[2] ?? null]
  const juntos = pod.total
  return (
    <section className="c-card" aria-labelledby="pod-t">
      <div className="c-wh">
        <span className="c-lbl" id="pod-t">
          Quem faz parte · {pod.mes}
        </span>
        <span className="c-xs c-mute">juntos, {juntos} treinos</span>
      </div>
      <div className="c-pod" style={{ marginTop: 2 }}>
        {cols.map((l, i) => {
          if (!l)
            return (
              <div key={`v${i}`}>
                <span aria-hidden="true" style={{ width: 46, height: 46, borderRadius: '50%', border: '2px dashed var(--c-line2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--c-mute)' }}>
                  <Icon name="mais" size={18} />
                </span>
                <span className="c-sm c-mute">Vaga</span>
                <div className="c-step p3" style={{ minHeight: 'calc(80px * var(--c-fs))', opacity: 0.5 }} aria-hidden="true" />
              </div>
            )
          const pos = i === 1 ? 1 : i === 0 ? 2 : 3
          const eu = l.person.id === db.meId
          const nome = eu ? 'Você' : l.person.nome
          return (
            <div key={l.person.id}>
              <div style={{ position: 'relative' }}>
                <Avatar person={l.person} size={pos === 1 ? 54 : 'm'} ring={eu ? 'eu' : 'grupo'} alt={eu ? `Você, ${l.person.nome}` : l.person.nome} className="m" />
                <span className="c-badge">{pos}º</span>
              </div>
              <span className={`c-sm c-b${eu ? ' c-ta' : ''}`}>{nome}</span>
              <div
                className={`c-step p${pos}${eu ? ' me' : ''}`}
                role="img"
                style={pos === 2 ? { minHeight: 'calc(94px * var(--c-fs))' } : pos === 3 ? { minHeight: 'calc(80px * var(--c-fs))' } : undefined}
                aria-label={`${nome}: ${l.treinos} treinos em ${pod.mes}. Por semana: ${l.porSemana.join(', ').replace(/, (\d+)$/, ' e $1')} nesta`}
              >
                <div className="c-row c-wrap" style={{ gap: '0 4px', justifyContent: 'center', alignItems: 'baseline' }}>
                  <b className="c-num" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
                    {l.treinos}
                  </b>
                  <span className={eu ? 'c-xs' : 'c-xs c-mute'}>treinos</span>
                </div>
                <div className="c-row" style={{ gap: 3, marginTop: 8 }}>
                  {l.porSemana.slice(-4).map((n, k) => (
                    <span key={k} className={`c-day${n >= 3 ? ' g' : ''}`} style={{ width: 20, borderRadius: 6 }}>
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <div className="c-g3" style={{ gap: 8, marginTop: -2 }}>
        {cols.map((l, i) => {
          // com vaga no pódio, o "Convidar" fica só na coluna da vaga (nunca dois iguais lado a lado)
          if (l && l.person.id === db.meId && cols.some((c) => !c)) return <span key={`c${i}`} aria-hidden="true" />
          if (!l || l.person.id === db.meId)
            return (
              <button key={`c${i}`} type="button" className="c-btn sec sm in" aria-label="Chamar mais alguém pro grupo: convite pelo WhatsApp ou QR code" onClick={onConvidar} style={{ padding: '0 6px', gap: 6, fontSize: 'calc(13px * var(--c-fs))', borderStyle: 'dashed' }}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Convidar
              </button>
            )
          const ja = jaChameiNoGrupo(db, l.person.id, g.id)
          return (
            <button key={`c${i}`} type="button" className="c-btn sec sm in" aria-label={ja ? `Você já chamou ${comArtigo(l.person)}. Toque pra chamar de novo` : `Chamar ${comArtigo(l.person).split(' ').slice(1).join(' ')} pro treino`} onClick={() => onChamar(l.person)} style={{ padding: '0 6px', gap: 6, fontSize: 'calc(13px * var(--c-fs))' }}>
              {ja ? <Icon name="check" size={16} color="var(--c-grp-t)" /> : <SinoIcone />}
              {ja ? 'Chamado' : 'Chamar'}
            </button>
          )
        })}
      </div>
      <div className="c-col" style={{ gap: 2 }}>
        {pod.frase && <p className="c-b">{pod.frase}</p>}
        {escondido && (
          <p className="c-xs c-mute">
            Você escolheu não aparecer no pódio.{' '}
            <Link className="c-lk" href={R.jogo} style={{ minHeight: 0, display: 'inline' }}>
              Mudar
            </Link>
          </p>
        )}
        {pod.resto.length > 0 && <p className="c-xs c-mute">Depois vêm {pod.resto.map((l) => `${l.person.nome} (${l.treinos})`).join(', ')}.</p>}
        <div className="c-legend">
          <span>
            <i className="c-day g" style={{ width: 12, borderRadius: 3 }} />
            semana com 3 ou mais
          </span>
          <span>
            <i className="c-day" style={{ width: 12, borderRadius: 3 }} />
            menos de 3
          </span>
        </div>
      </div>
    </section>
  )
}

/** Quem faz parte sem pódio (modos Leve e Zen; e pra quem ainda não entrou). */
export function MembrosCard({ g, onChamar, onConvidar, podeChamar }: { g: Group; onChamar: (p: Person) => void; onConvidar: () => void; podeChamar: boolean }) {
  const { db } = useDB()
  const membros = S.membros(db, g.id)
  const ordem = [...membros.filter((p) => p.id !== db.meId), ...membros.filter((p) => p.id === db.meId)]
  const convidados = db.groupMembers.filter((m) => m.grupoId === g.id && m.status === 'convidado' && m.personId !== db.meId).map((m) => S.pessoa(db, m.personId)).filter(Boolean) as Person[]
  const total = totalDoGrupo(db, g)
  const fora = Math.max(0, total - membros.length)
  return (
    <section className="c-card" aria-labelledby="membros-t">
      <div className="c-wh">
        <span className="c-lbl" id="membros-t">
          Quem faz parte
        </span>
        <span className="c-xs c-mute">
          {total} {total === 1 ? 'pessoa' : 'pessoas'}
        </span>
      </div>
      <div className="c-col" style={{ gap: 0 }}>
        {ordem.map((p) => {
          const eu = p.id === db.meId
          const ja = jaChameiNoGrupo(db, p.id, g.id)
          return (
            <div key={p.id} className="c-row" style={{ gap: 12, minHeight: 56, borderBottom: 'var(--c-bw) solid var(--c-div)' }}>
              <Avatar person={p} size="m" ring={eu ? 'eu' : 'grupo'} decorative />
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{eu ? 'Você' : p.nome}</span>
                <span className="c-xs c-mute">{p.id === g.criadorId ? 'criou o grupo' : `${p.bairro}, ${p.cidade}`}</span>
              </span>
              {!eu && podeChamar && (
                <button type="button" className="c-btn sec sm in" onClick={() => onChamar(p)} aria-label={`Chamar ${p.nome} pro treino`} style={{ gap: 6, padding: '0 12px' }}>
                  {ja ? <Icon name="check" size={16} color="var(--c-grp-t)" /> : <SinoIcone />}
                  {ja ? 'Chamado' : 'Chamar'}
                </button>
              )}
            </div>
          )
        })}
        {convidados.map((p) => (
          <div key={p.id} className="c-row" style={{ gap: 12, minHeight: 56, borderBottom: 'var(--c-bw) solid var(--c-div)' }}>
            <Avatar person={p} size="m" ring="nenhum" decorative style={{ opacity: 0.7 }} />
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">{p.nome}</span>
              <span className="c-xs c-mute">{`${conc(p, 'convidado', 'convidada')}, ainda não entrou`}</span>
            </span>
          </div>
        ))}
        {fora > 0 && <p className="c-xs c-mute" style={{ paddingTop: 8 }}>e mais {fora} {fora === 1 ? 'pessoa' : 'pessoas'} que você ainda não conhece</p>}
      </div>
      {podeChamar && (
        <button type="button" className="c-btn sec sm in" onClick={onConvidar} style={{ gap: 6, borderStyle: 'dashed' }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.4" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Convidar mais gente
        </button>
      )}
    </section>
  )
}

// ─────────────────────────── próximos treinos ───────────────────────────
export function ProximosCard({ g, membro }: { g: Group; membro: boolean }) {
  const { db } = useDB()
  const responder = useRsvp()
  const hoje = treinoDeHojeDoGrupo(db, g.id)
  const lista = sessoesDoGrupo(db, g.id, 14)
    .filter((s) => s.id !== hoje?.session.id && !db.activities.some((a) => a.sessionId === s.id && a.personId === db.meId))
    .slice(0, 4)
  return (
    <section className="c-card" aria-labelledby="prox-t" style={{ gap: 0, paddingBottom: 4 }}>
      <div className="c-wh" style={{ marginBottom: 0 }}>
        <span className="c-lbl" id="prox-t">
          Próximos treinos
        </span>
        {membro && (
          <Link className="c-lk" href={`${R.agenda}?grupo=${g.id}`}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Marcar treino
          </Link>
        )}
      </div>
      {lista.length === 0 && (
        <p className="c-sm c-mute" style={{ padding: '8px 0 12px' }}>
          Nada marcado nos próximos dias. {membro ? 'Marca um e chama a turma.' : ''}
        </p>
      )}
      {lista.map((s) => {
        const r = meuRsvp(db, s.id)
        const dia = diaBR(s.inicio)
        const quando = `${['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][diaSemana(dia)]}, ${diaMes(dia)}, ${horaCurta(s.inicio)}`
        const nomeCurto = `${nomeModalidade(s.modalidade).toLowerCase()} de ${quando.split(',')[0]}`
        return (
          <div key={s.id} className="c-li" style={{ cursor: 'default', alignItems: 'flex-start', padding: '8px 0 4px' }}>
            <DiaBox top={siglaDia(dia)} num={Number(dia.slice(8))} w={50} h={48} />
            <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
              <div className="c-row c-sb c-wrap" style={{ gap: '2px 8px', minHeight: 24 }}>
                <span className="c-b">
                  {s.titulo.startsWith('Corrida semanal') ? 'Corrida semanal' : nomeModalidade(s.modalidade)} · {horaCurta(s.inicio)}
                </span>
                <span className="c-xs c-mute">{fraseQuemVai(db, s.id).replace(/^./, (c) => c.toUpperCase())}</span>
              </div>
              {!membro ? (
                <span className="c-xs c-mute" style={{ paddingBottom: 8 }}>
                  {s.localTexto}
                </span>
              ) : r === 'vou' || r === 'nao' ? (
                <div className="c-row" style={{ gap: 2 }}>
                  {r === 'vou' ? (
                    <span className="c-conf" role="status" aria-label={`Você confirmou ${nomeModalidade(s.modalidade).toLowerCase()} de ${quando}`}>
                      <i>
                        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12l5 5 9-10" />
                        </svg>
                      </i>
                      Confirmado
                    </span>
                  ) : (
                    <span className="c-tag" role="status" style={{ height: 44, borderRadius: 22, padding: '0 14px' }}>
                      Dessa vez não dá
                    </span>
                  )}
                  <Link className="c-lk" href={`${R.agenda}?sessao=${s.id}`} aria-label={`Mudar presença na ${nomeCurto}, ${horaCurta(s.inicio)}`} style={{ minWidth: 44, justifyContent: 'center' }}>
                    Mudar
                  </Link>
                </div>
              ) : (
                <div className="c-row" style={{ gap: 8 }}>
                  <button type="button" className="c-btn sec sm in" aria-pressed="false" aria-label={`Eu vou na ${nomeCurto}, ${quando}`} onClick={() => responder(s.id, 'vou')} style={{ gap: 8 }}>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                    Eu vou
                  </button>
                  <button type="button" className="c-btn sec sm in" aria-pressed="false" aria-label={`Não dá pra ir na ${nomeCurto}, ${quando}`} onClick={() => responder(s.id, 'nao')} style={{ gap: 8 }}>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                    Não dá
                  </button>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}

// ─────────────────────────── mural ───────────────────────────
export function MuralCard({ g, onVerTodos }: { g: Group; onVerTodos: () => void }) {
  const { db } = useDB()
  const recados = S.mural(db, g.id)
  const ultimos = recados.slice(-3)
  const membros = S.membros(db, g.id)
  return (
    <section className="c-card" aria-labelledby="mural-t" style={{ gap: 8 }}>
      <div className="c-wh">
        <span className="c-lbl" id="mural-t">
          Mural
        </span>
        {recados.length > 3 ? (
          <button type="button" className="c-lk" onClick={onVerTodos} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
            Ver os {recados.length}
          </button>
        ) : (
          <span className="c-xs c-mute">só o grupo vê</span>
        )}
      </div>
      {ultimos.length === 0 && <p className="c-sm c-mute">Ninguém escreveu ainda. Manda o primeiro recado.</p>}
      {ultimos.map((p) => (
        <Recado key={p.id} postId={p.id} />
      ))}
      <FormRecado grupoId={g.id} placeholder={`Manda um recado pro ${membros.length === 3 ? 'trio' : membros.length === 2 ? 'grupo' : 'grupo'}`} />
    </section>
  )
}

export function Recado({ postId }: { postId: string }) {
  const { db, update } = useDB()
  const p = S.mural(db, db.posts.find((x) => x.id === postId)?.grupoId ?? '').find((x) => x.id === postId)
  if (!p) return null
  const rs = S.reacoes(db, p.id)
  const ids = rs.pessoas.map((x) => x.id)
  const quem = ids.length ? nomesComVoce(db, ids) : ''
  const eu = p.autorId === db.meId
  return (
    <div className="c-row" style={{ alignItems: 'flex-start', gap: 10 }}>
      <Avatar person={p.autor} size="s" ring={eu ? 'eu' : 'grupo'} />
      <div className="c-col c-f1" style={{ gap: 4, minWidth: 0 }}>
        <span className="c-row c-sb c-xs" style={{ gap: 8 }}>
          <span>
            <b>{eu ? 'Você' : p.autor.nome}</b>
            <span className="c-mute"> · {haQuanto(db, p.em)}</span>
          </span>
          <button
            type="button"
            className="c-row c-mute"
            aria-pressed={rs.euMandei}
            aria-label={rs.euMandei ? `Você mandou boa pro recado${quem ? `. ${quem} mandaram` : ''}. Toque pra tirar` : `Mandar boa pro recado ${eu ? 'seu' : `de ${p.autor.nome}`}${quem ? `. ${quem} já ${ids.length === 1 ? 'mandou' : 'mandaram'}` : ''}`}
            onClick={() => update((d) => alternarBoa(d, p.id))}
            // alvo de toque de 28 px sem empurrar a linha (a margem negativa devolve a altura do texto)
            style={{ gap: 4, minHeight: 28, minWidth: 28, margin: '-6px 0', justifyContent: 'flex-end', padding: 0, border: 0, background: 'none', cursor: 'pointer', font: 'inherit', color: 'var(--c-mute)' }}
          >
            {ids.length ? <Chama size={12} /> : <Icon name="chama-linha" size={14} strokeWidth={2} />}
            {quem}
          </button>
        </span>
        <p style={{ alignSelf: 'flex-start', background: 'var(--c-card2)', borderRadius: '4px 16px 16px 16px', padding: '8px 12px', overflowWrap: 'anywhere' }}>{p.texto}</p>
      </div>
    </div>
  )
}

export function FormRecado({ grupoId, placeholder }: { grupoId: string; placeholder: string }) {
  const { update } = useDB()
  const toast = useToast()
  const [texto, setTexto] = useState('')
  function enviar(e: FormEvent) {
    e.preventDefault()
    const t = texto.trim()
    if (!t) {
      toast('Escreve alguma coisa antes de mandar.')
      return
    }
    update((d) => {
      postToWall(d, grupoId, t)
    })
    setTexto('')
  }
  return (
    <form className="c-row" style={{ gap: 8 }} onSubmit={enviar}>
      <label className="c-f1" style={{ position: 'relative', display: 'block' }}>
        <span className="tb3-sr">Recado para o grupo</span>
        <input className="c-in" type="text" value={texto} maxLength={280} onChange={(e) => setTexto(e.target.value)} placeholder={placeholder} enterKeyHint="send" style={{ height: 46, borderRadius: 'var(--c-br)', fontSize: 'calc(14px * var(--c-fs))' }} />
      </label>
      <button type="submit" className="c-add" aria-label="Enviar recado" style={{ width: 46, height: 46, border: 0, cursor: 'pointer' }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
      </button>
    </form>
  )
}

