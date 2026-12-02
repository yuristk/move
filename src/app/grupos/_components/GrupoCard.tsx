'use client'
// Cartão de um grupo em "Meus grupos" (CGrupos): capa, fixar, emblema, chama, desafio ou meta
// da semana e o que vem agora (o treino de hoje com o trio agora, ou o próximo da agenda).
import Link from 'next/link'
import { Avatar, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { diaSemana, diaBR, horaCurta, previsaoXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Group } from '@/lib/types'
import {
  apelidoTurma,
  artigoGrupo,
  doGrupo,
  capaAlt,
  capaPos,
  deArtigo,
  duracaoEvento,
  encontroDaSemana,
  lugarCurto,
  meuRsvp,
  nomeModalidade,
  quandoCurto,
  quemNoGrupo,
  sessoesDoGrupo,
  siglaDia,
  treinoDeHojeDoGrupo,
  emQuanto,
  fraseQuemVai,
} from '../_lib/grupos'
import { Chama, ChamaGrande, DiaBox, Emblema, Pino } from './ui'
import { gEu } from '@/lib/pessoa'

const NOME_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

export function GrupoCard({ g, destaque }: { g: Group; destaque: boolean }) {
  const { db, update } = useDB()
  const toast = useToast()
  const { completo, zen } = useModoJogo()
  const fixado = db.settings.gruposFixados.includes(g.id)
  const seq = S.sequencia(db, g.id)
  const membros = S.membros(db, g.id)
  const outros = membros.filter((p) => p.id !== db.meId)
  const dono = S.pessoa(db, g.criadorId)
  const souDono = g.criadorId === db.meId
  const desafio = S.desafioDaSemana(db, g.id)
  const meta = S.metaSemanaGrupo(db, g.id)
  const hoje = treinoDeHojeDoGrupo(db, g.id)
  const href = R.grupo(g.id)

  function fixar() {
    const antes = [...db.settings.gruposFixados]
    update((d) => {
      d.settings.gruposFixados = fixado ? d.settings.gruposFixados.filter((x) => x !== g.id) : [g.id, ...d.settings.gruposFixados.filter((x) => x !== g.id)]
    })
    toast(
      <>
        <b>{g.nome}</b> {fixado ? 'solto do topo' : 'fixado no topo'}
      </>,
      { undo: () => update((d) => void (d.settings.gruposFixados = antes)) },
    )
  }

  // ── o que vem depois (quando não tem treino hoje)
  const proxSessao = sessoesDoGrupo(db, g.id, 8).find((s) => s.id !== hoje?.session.id && !db.activities.some((a) => a.sessionId === s.id && a.personId === db.meId))
  const enc = encontroDaSemana(db)
  const usarEncontro = !!enc && (!proxSessao || enc.inicio < proxSessao.inicio) && (!!g.metaSemanaMin || !proxSessao)
  const faltaMin = meta ? Math.max(0, meta.meta - meta.feito) : 0
  const fechaMeta = usarEncontro && !!meta && faltaMin > 0 && faltaMin <= duracaoEvento(enc!)

  const fotoStyle = destaque
    ? { minHeight: 170, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column' as const, justifyContent: 'space-between', gap: 12, padding: '8px 10px 12px 14px' }
    : { minHeight: 122, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column' as const, justifyContent: 'space-between', gap: 12, padding: '8px 10px 10px 14px' }

  const idTitulo = `g-${g.id}`
  const diasTxt = desafio
    ? desafio.dias
        .slice(0, desafio.meta)
        .map((x) => `${NOME_DIA[diaSemana(x.dia)]} ${x.emGrupo ? 'em grupo' : gEu(db, 'sozinho', 'sozinha')}`)
        .join(', ')
    : ''

  return (
    <section className={`c-card ph${destaque ? ' hi' : ''}`} aria-labelledby={idTitulo}>
      <div className="c-photo" style={fotoStyle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={g.capa} alt={capaAlt(g)} style={{ objectPosition: capaPos(g.capa) }} />
        <div className="c-row c-sb" style={{ marginLeft: -4 }}>
          {fixado ? (
            <button type="button" className="c-chip on" aria-pressed="true" aria-label={`${g.nome} fixado no topo. Toque pra soltar`} onClick={fixar} style={{ padding: '0 14px 0 11px', gap: 6 }}>
              <Pino cheio />
              Fixado
            </button>
          ) : (
            <button type="button" className="c-icobtn sm" aria-pressed="false" aria-label={`Fixar ${artigoGrupo(g)} ${g.nome} no topo`} onClick={fixar}>
              <Pino size={18} />
            </button>
          )}
          <span className="c-tag ov" style={{ letterSpacing: 0.4 }}>
            {souDono ? 'Capa e emblema seus' : `Capa e emblema ${deArtigo(dono)}`}
          </span>
        </div>
        <div className="c-row" style={{ gap: 12, alignItems: 'flex-end', paddingRight: 4 }}>
          <Emblema g={g} size={destaque ? 52 : 46} />
          <Link className="c-col c-f1" href={href} style={{ gap: 4, minHeight: destaque ? 52 : 46, justifyContent: 'flex-end', color: '#FFFFFF', textDecoration: 'none', minWidth: 0 }}>
            <span id={idTitulo} className={destaque ? 'c-d c-h1' : 'c-d c-h2'} style={destaque ? { fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' } : undefined}>
              {ultimaPalavraComSeta(g.nome, destaque)}
            </span>
            {destaque ? (
              <span className="c-row c-xs" style={{ gap: 6 }}>
                <span className="c-stk" aria-hidden="true">
                  {outros.slice(0, 3).map((p) => (
                    <Avatar key={p.id} person={p} size="xs" ring="grupo" decorative />
                  ))}
                  {membros.some((p) => p.id === db.meId) && <Avatar person={db.meId} size="xs" ring="nenhum" decorative style={{ borderColor: '#FFFFFF' }} />}
                </span>
                <span className="c-b">{quemNoGrupo(db, g.id)}</span>
              </span>
            ) : (
              <span className="c-row c-wrap c-xs" style={{ gap: '4px 8px' }}>
                <span className="c-row" role="img" aria-label={`Chama ${doGrupo(g)}: ${seq.semanas} ${seq.semanas === 1 ? 'semana seguida' : 'semanas seguidas'}`} style={{ gap: 3 }}>
                  <Chama size={15} />
                  <b aria-hidden="true">
                    {seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}
                  </b>
                </span>
                <span>· {quemNoGrupo(db, g.id)}</span>
              </span>
            )}
          </Link>
          {destaque && <ChamaGrande n={seq.semanas} label={`Chama ${doGrupo(g)}: ${seq.semanas} ${seq.semanas === 1 ? 'semana seguida' : 'semanas seguidas'}`} />}
        </div>
      </div>

      <div className="c-col" style={destaque ? { padding: '14px 16px 16px', gap: 14 } : { padding: '14px 16px 6px', gap: 12 }}>
        {/* desafio da semana, com o prêmio em texto */}
        {desafio && desafio.challenge.participantes.includes(db.meId) ? (
          <div className="c-col" style={{ gap: 8 }}>
            <div className="c-row c-sb">
              <span className="c-lbl">Desafio da semana</span>
              <span className="c-sm c-tn">
                <b className="c-tg">
                  {Math.min(desafio.meus, desafio.meta)} de {desafio.meta}
                </b>
                <span className="c-mute"> · {desafio.fechou ? 'fechou' : desafio.faltam ? `falta ${desafio.faltam}` : 'você fez os seus'}</span>
              </span>
            </div>
            <div className="c-steps" role="img" aria-label={`${Math.min(desafio.meus, desafio.meta)} de ${desafio.meta} treinos${diasTxt ? `: ${diasTxt}` : ''}.${desafio.faltam ? ` ${desafio.faltam === 1 ? (hoje ? 'Falta o de hoje' : 'Falta 1') : `Faltam ${desafio.faltam}`}` : ''}`}>
              {Array.from({ length: desafio.meta }, (_, i) => {
                const d = desafio.dias[i]
                return <i key={i} className={d ? (d.emGrupo ? undefined : 's') : 'nx'} />
              })}
            </div>
            <p className="c-xs c-mute">{textoDesafio()}</p>
          </div>
        ) : meta ? (
          <div className="c-col" style={{ gap: 7 }}>
            <div className="c-row c-sb c-sm">
              <span className="c-mute">Meta da semana</span>
              <span className="c-tn">
                <b>{meta.feito}</b>
                <span className="c-mute"> de {meta.meta} min</span>
              </span>
            </div>
            <div className="c-bar" role="img" aria-label={`${meta.feito} de ${meta.meta} minutos somados nesta semana`}>
              <i style={{ width: `${meta.pct}%` }} />
            </div>
          </div>
        ) : null}

        {hoje ? (
          <div className="c-col" style={{ gap: 12, paddingTop: desafio || meta ? 14 : 0, borderTop: desafio || meta ? 'var(--c-bw) solid var(--c-div)' : undefined }}>
            <div className="c-row" style={{ gap: 12 }}>
              <DiaBox top="HOJE" num={horaCurta(hoje.session.inicio)} />
              <div className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-b c-lg">
                  {nomeModalidade(hoje.session.modalidade)}
                  {hoje.session.metaKm ? ` · ${hoje.session.metaKm} km` : ''}
                </span>
                <span className="c-xs c-mute">
                  {lugarCurto(db, hoje.session)}, {emQuanto(db, hoje.session.inicio)}
                </span>
              </div>
              {completo && <span className="c-xptag">+{previsaoXP(db, hoje.session.id).total} XP</span>}
            </div>
            <TrioAgora sessionId={hoje.session.id} n={membros.length} />
          </div>
        ) : usarEncontro && enc ? (
          <Link className="c-row" href={R.agenda + '/mes?dia=' + diaBR(enc.inicio)} style={{ gap: 12, minHeight: 62, paddingTop: 10, borderTop: desafio || meta ? 'var(--c-bw) solid var(--c-div)' : undefined, color: 'var(--c-text)', textDecoration: 'none', paddingBottom: 0 }}>
            <DiaBox top={siglaDia(diaBR(enc.inicio))} num={Number(diaBR(enc.inicio).slice(8))} numSize={24} />
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-xs c-mute">{quandoCurto(db, enc.inicio)}</span>
              <span className="c-b c-lg">{enc.titulo}</span>
            </div>
            {fechaMeta && <span className="c-tag a">fecha a meta</span>}
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        ) : proxSessao ? (
          <Link className="c-row" href={href} style={{ gap: 12, minHeight: 62, paddingTop: 10, borderTop: desafio || meta ? 'var(--c-bw) solid var(--c-div)' : undefined, color: 'var(--c-text)', textDecoration: 'none', paddingBottom: 0 }}>
            <DiaBox top={siglaDia(diaBR(proxSessao.inicio))} num={Number(diaBR(proxSessao.inicio).slice(8))} numSize={24} />
            <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
              <span className="c-xs c-mute">{quandoCurto(db, proxSessao.inicio)}</span>
              <span className="c-b c-lg">{nomeModalidade(proxSessao.modalidade)}</span>
              <span className="c-xs c-mute">{fraseQuemVai(db, proxSessao.id)}</span>
            </div>
            {meuRsvp(db, proxSessao.id) === 'vou' ? <span className="c-tag sel">Confirmado</span> : meuRsvp(db, proxSessao.id) === 'nao' ? <span className="c-tag">Não vai</span> : <span className="c-tag a">responder</span>}
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        ) : (
          <Link className="c-row" href={`${R.agenda}?grupo=${g.id}`} style={{ gap: 12, minHeight: 56, paddingTop: 10, borderTop: desafio || meta ? 'var(--c-bw) solid var(--c-div)' : undefined, color: 'var(--c-text)', textDecoration: 'none', paddingBottom: 10 }}>
            <span className="c-lico g" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Marcar o próximo treino</span>
              <span className="c-xs c-mute">Nada marcado nos próximos dias</span>
            </span>
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        )}
      </div>
    </section>
  )

  function textoDesafio() {
    if (!desafio) return ''
    const prev = hoje ? previsaoXP(db, hoje.session.id) : null
    const n = membros.length
    const todos = n === 3 ? 'Os três' : n === 2 ? 'Os dois' : 'Todo mundo'
    const premio = (vira: number) =>
      zen ? (
        <>
          a chama vira <b className="c-tf">{vira} semanas</b>
        </>
      ) : (
        <>
          <b className="c-ta">{completo ? `+${desafio.challenge.premio.xp} XP` : 'a figurinha da semana'}</b> pra cada um e a chama vira <b className="c-tf">{vira} semanas</b>
        </>
      )
    if (desafio.fechou)
      return (
        <>
          Fechou! {zen ? '' : completo ? `+${desafio.challenge.premio.xp} XP pra cada um. ` : 'A figurinha da semana é de cada um. '}A chama tá em <b className="c-tf">{seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}</b>.
        </>
      )
    if (prev?.fechaDesafio)
      return (
        <>
          Cada um faz {desafio.meta}, vale sozinho. {todos} {hoje ? `${verbo(hoje.session.modalidade)} hoje` : 'treinando'}, fecha: {premio(seq.vira)}.
        </>
      )
    return (
      <>
        Cada um faz {desafio.meta}, vale sozinho. {desafio.todosEm >= desafio.meta ? 'Todo mundo chegou lá.' : `Fecha quando todo mundo chegar a ${desafio.meta}: `}
        {desafio.todosEm >= desafio.meta ? null : premio(seq.vira)}
        {desafio.todosEm >= desafio.meta ? null : '.'}
      </>
    )
  }
}

function verbo(m: string) {
  return m === 'corrida' ? 'correndo' : m === 'caminhada' ? 'caminhando' : m === 'natacao' ? 'nadando' : 'treinando'
}

/** "Trio das 6h ›" com a última palavra e a seta juntas (não quebram). */
function ultimaPalavraComSeta(nome: string, grande: boolean) {
  const i = nome.lastIndexOf(' ')
  const ini = i > 0 ? nome.slice(0, i + 1) : ''
  const fim = i > 0 ? nome.slice(i + 1) : nome
  return (
    <>
      {ini}
      <span style={{ whiteSpace: 'nowrap' }}>
        {fim}{' '}
        <svg aria-hidden="true" width={grande ? 18 : 16} height={grande ? 18 : 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: grande ? 1 : -1 }}>
          <path d="M9 6l6 6-6 6" />
        </svg>
      </span>
    </>
  )
}

/** "Seu trio agora": status que cada um marcou (nunca GPS) + Entrar. */
export function TrioAgora({ sessionId, n }: { sessionId: string; n: number }) {
  const { db } = useDB()
  const t = S.trioAgora(db, sessionId)
  const vao = S.sessao(db, sessionId)?.participantes.filter((p) => p.rsvp === 'vou' || p.presente) ?? []
  const lista = t.itens.length ? t.itens : vao.map((p) => ({ person: p.person, status: '', tipo: null as string | null }))
  const frase = t.itens.length
    ? t.itens.map((i, k) => (
        <span key={i.person.id}>
          {k > 0 ? ' · ' : ''}
          {i.person.nome}: {i.tipo === 'cheguei' ? <b className="c-tl">“{i.status}”</b> : `“${i.status}”`}
        </span>
      ))
    : vao.length
      ? `${S.juntarNomes(db, vao.map((p) => p.person.id))} ${vao.length === 1 ? 'confirmou' : 'confirmaram'}`
      : 'Ninguém marcou presença ainda'
  return (
    <div className="c-row" style={{ gap: 10 }}>
      {lista.length > 0 && (
        <div className="c-row" style={{ gap: 4 }} role="group" aria-label={`${apelidoTurma(n)} agora: ${t.itens.map((i) => `${i.person.nome} ${i.tipo === 'cheguei' ? 'já chegou' : i.tipo === 'indo' ? 'está saindo de casa' : i.status}`).join(', ') || 'ninguém marcou ainda'}`}>
          {lista.slice(0, 3).map((i) => (
            <Avatar key={i.person.id} person={i.person} size="s" ring="grupo" status={i.tipo === 'cheguei' ? 'cheguei' : i.tipo === 'indo' ? 'indo' : undefined} />
          ))}
        </div>
      )}
      <div className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
        <span className="c-xs c-b">{apelidoTurma(n)} agora</span>
        <span className="c-xs c-mute">{frase}</span>
      </div>
      <Link className="c-btn sm" href={R.treinar} style={{ padding: '0 18px' }}>
        Entrar
      </Link>
    </div>
  )
}
