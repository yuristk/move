'use client'
// Cartões e linhas da tela Avisos (CNotificacoes). Cada aviso leva à tela certa e fica lido ao abrir;
// o ⋯ abre o ajuste daquele tipo (silenciar e horário de silêncio), como no desenho.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CSSProperties, ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { addDias, answerInvite, diaBR, diaSemana, fmtNum, horaCurta, markNotificationsRead, ms, progressoDesafio, treinosParaXP } from '@/lib/economy'
import type { Notification, Reward } from '@/lib/types'
import { Avatar, Icon, XPTag, useModoJogo, useToast, type IconName } from '@/components'
import { aspas, conviteDoAviso, destino, fizTreinoDaSessao, horarioSilencio, nomeCurtoPremio, partesNome, quando, quandoDia, QuandoDia, resumoPremio, sessaoAoVivo, sessaoDoAviso, silenciado, silenciarTipo, surpresaDoAviso, TIPO_AJUSTE } from '../_lib/avisos'

const DIAS_CAP = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const NUM = (px: number): CSSProperties => ({ fontSize: `calc(${px}px * var(--c-dz) * var(--c-fs))` })
const CHAMA = <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
const TICKET = (
  <>
    <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
    <path d="M14 7v2M14 12v1M14 16v1" />
  </>
)
const CHEV = (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)

export interface AvisoProps {
  n: Notification
  aberto: boolean
  onAjuste: (id: string) => void
  destaque?: boolean
}

/** Marca o aviso como lido (ao abrir). */
function useLer() {
  const { update } = useDB()
  return (n: Notification) => {
    if (!n.lido) update((d) => markNotificationsRead(d, [n.id]))
  }
}

function Novo({ n }: { n: Notification }) {
  if (n.lido) return null
  return <i className="c-dot" role="img" aria-label="Novo" style={{ background: 'var(--c-sel)' }} />
}

/** O botão ⋯ do ajuste por tipo. */
export function BotaoAjuste({ n, aberto, onAjuste, style, destacado }: { n: Notification; aberto: boolean; onAjuste: (id: string) => void; style?: CSSProperties; destacado?: boolean }) {
  const t = TIPO_AJUSTE[n.tipo]
  const on = aberto && destacado !== false
  return (
    <button
      type="button"
      aria-label={`Ajustar avisos de ${t.nome}`}
      aria-haspopup="true"
      aria-expanded={aberto}
      onClick={() => onAjuste(n.id)}
      style={{ width: 44, height: 44, border: 0, background: on ? 'var(--c-sel-soft)' : 'none', color: on ? 'var(--c-sel-t)' : 'var(--c-mute)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: 'pointer', flex: 'none', ...style }}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="5" cy="12" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="19" cy="12" r="1.8" />
      </svg>
    </button>
  )
}

/** O ajuste aberto de um tipo: silenciar e horário de silêncio. */
export function PainelAjuste({ n, style }: { n: Notification; style?: CSSProperties }) {
  const { db, update } = useDB()
  const toast = useToast()
  const t = TIPO_AJUSTE[n.tipo]
  const sil = silenciado(db, n.tipo)
  return (
    <div role="group" aria-label={`Ajustes dos avisos de ${t.nome}`} style={{ flexBasis: '100%', marginTop: 4, padding: '6px 12px 0', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', display: 'flex', flexDirection: 'column', ...style }}>
      {t.chave ? (
        <div className="c-row" style={{ gap: 10, minHeight: 50, borderBottom: 'var(--c-bw) solid var(--c-div)' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
            <path d="M6 16V11a6 6 0 0 1 9.4-4.9M18 11v5l2 2H8M10 21h4M3 3l18 18" />
          </svg>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-sm c-b">{t.silenciar}</span>
            <span className="c-xs c-mute">{sil ? 'Ficam só aqui na lista, sem tocar' : 'Hoje eles tocam e aparecem no celular'}</span>
          </span>
          <button
            type="button"
            className={`c-sw${sil ? ' on' : ''}`}
            aria-pressed={sil}
            aria-label={`Silenciar avisos de ${t.nome}`}
            onClick={() => {
              update((d) => silenciarTipo(d, n.tipo, !sil))
              toast(sil ? <>Avisos de <b>{t.nome}</b> voltam a tocar</> : <>Avisos de <b>{t.nome}</b> silenciados</>, { undo: () => update((d) => silenciarTipo(d, n.tipo, sil)) })
            }}
          />
        </div>
      ) : (
        <div className="c-row" style={{ gap: 10, minHeight: 50, borderBottom: 'var(--c-bw) solid var(--c-div)' }}>
          <span className="c-xs c-mute">Avisos do app (contestação, conta) sempre chegam.</span>
        </div>
      )}
      <div className="c-row" style={{ gap: 10, minHeight: 46 }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
        <span className="c-sm c-f1">
          <b>Horário de silêncio</b> <span className="c-mute">{horarioSilencio(db)}</span>
        </span>
        <Link className="c-lk" href={`${R.config}#avisos`}>
          Mudar
        </Link>
      </div>
    </div>
  )
}

// ─────────────────────────── AGORA: treino surpresa ───────────────────────────
export function CartaoSurpresa({ n, aberto, onAjuste, destaque }: AvisoProps) {
  const { db } = useDB()
  const ler = useLer()
  const sur = surpresaDoAviso(db, n)
  if (!sur) return <LinhaSolta n={n} aberto={aberto} onAjuste={onAjuste} />
  const regs = sur.registros.filter((r) => r.personId !== db.meId)
  const eu = sur.registros.find((r) => r.personId === db.meId)
  const ate = horaCurta(sur.surprise.ate)
  const nomes = regs.map((r) => r.person.nome)
  const juntos = nomes.length <= 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
  const grupoNome = sur.grupo.nome.replace(/ das? .*/, '')
  return (
    <section className={`c-card${destaque ? ' hi' : ''}`} aria-label={`Treino surpresa do ${sur.grupo.nome}, aviso das ${horaCurta(n.em)}. Dá pra registrar com foto até ${ate}`} style={{ gap: 10 }}>
      <div className="c-row" style={{ gap: 8 }}>
        <span className="c-tag g">
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
          </svg>
          Treino surpresa
        </span>
        <span className="c-row c-xs c-mute c-f1" style={{ gap: 6 }}>
          <Novo n={n} />
          {horaCurta(n.em)}
        </span>
        {n.xp ? <XPTag xp={n.xp} /> : null}
        <BotaoAjuste n={n} aberto={aberto} onAjuste={onAjuste} style={{ margin: '-10px -12px -10px -4px' }} />
      </div>
      <div className="c-col" style={{ gap: 3 }}>
        <h2 className="c-d c-h3">{n.titulo.includes(':') ? n.titulo : `Surpresa do ${grupoNome}: uma foto do treino de hoje`}</h2>
        <p className="c-sm c-mute">Sem cronômetro: dá pra registrar até {ate}.</p>
      </div>
      <div className="c-row" role="group" aria-label={`${regs.map((r) => `${r.person.nome} registrou às ${horaCurta(r.em)}`).join(' e ')}${regs.length ? '. ' : ''}${eu ? `Você registrou às ${horaCurta(eu.em)}` : `Falta você, até ${ate}`}`} style={{ gap: 12 }}>
        <span className="c-row" style={{ gap: 6 }}>
          {[...regs, ...(eu ? [{ ...eu, person: S.me(db) }] : [])].slice(0, 4).map((r) => (
            <span key={r.personId} style={{ position: 'relative', display: 'flex' }}>
              <Avatar person={r.person} size="m" ring={r.personId === db.meId ? 'eu' : 'grupo'} alt={`${r.personId === db.meId ? 'Você' : r.person.nome}, registrou às ${horaCurta(r.em)}`} />
              <span aria-hidden="true" style={{ position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-grp)', color: 'var(--c-grp-ink)', border: '2px solid var(--c-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
              </span>
            </span>
          ))}
          {!eu && (
            <span aria-hidden="true" style={{ width: 46, height: 46, borderRadius: '50%', border: '2px dashed var(--c-line2)', color: 'var(--c-mute)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </span>
          )}
        </span>
        <span className="c-sm c-f1">
          {eu ? (
            <>
              <b>Você registrou às {horaCurta(eu.em)}.</b> <span className="c-mute">{regs.length ? `${juntos} também.` : 'Agora é esperar o grupo.'}</span>
            </>
          ) : regs.length ? (
            <>
              <b>{juntos} já {regs.length === 1 ? 'registrou' : 'registraram'}.</b> <span className="c-mute">Falta você.</span>
            </>
          ) : (
            <>
              <b>Ninguém registrou ainda.</b> <span className="c-mute">Abre a roda!</span>
            </>
          )}
        </span>
      </div>
      {eu ? (
        <Link className="c-btn sec" href={R.atividades} onClick={() => ler(n)}>
          Ver no feed
        </Link>
      ) : (
        <Link className="c-btn" href={R.surpresa} onClick={() => ler(n)}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
          Registrar
        </Link>
      )}
      {aberto && <PainelAjuste n={n} style={{ marginTop: 0 }} />}
    </section>
  )
}

// ─────────────────────────── AGORA: sessão aberta ───────────────────────────
export function CartaoSessao({ n, aberto, onAjuste, destaque }: AvisoProps) {
  const { db } = useDB()
  const { completo } = useModoJogo()
  const ler = useLer()
  const s = sessaoDoAviso(db, n)
  if (!s) return <LinhaSolta n={n} aberto={aberto} onAjuste={onAjuste} />
  const vivo = sessaoAoVivo(db, n)
  const fiz = fizTreinoDaSessao(db, s.session.id)
  const prev = vivo && !fiz ? S.previsaoXP(db, s.session.id) : null
  const criador = S.pessoa(db, s.session.criadorId)
  const todos = [...s.participantes.map((p) => ({ person: p.person, presente: p.presente, status: p.status, statusTipo: p.statusTipo })), ...(s.eu ? [{ person: S.me(db), presente: s.eu.presente, status: null as string | null, statusTipo: null as string | null }] : [])]
  const presentes = todos.filter((p) => p.presente).length
  const indo = todos.find((p) => p.statusTipo === 'indo' && !p.presente)
  const art = (nome: string) => (['Ana', 'Jú', 'Duda', 'Bia'].includes(nome) ? 'a' : 'o')
  const tag = vivo ? 'Ao vivo' : s.session.status === 'encerrada' || fiz ? 'Encerrada' : 'Marcada'
  return (
    <section className={`c-card ph${destaque ? ' hi' : ''}`} aria-label={`${vivo ? 'Ao vivo agora' : tag}: ${n.titulo}${s.grupo ? ` do ${s.grupo.nome}` : ''}, ${s.session.titulo.toLowerCase()}`} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <div className="c-photo" style={{ width: 100, border: 0, borderRadius: 0, '--c-photo-ov': 'linear-gradient(180deg, rgba(5,13,18,.5) 0%, rgba(5,13,18,0) 38%)' } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.session.modalidade === 'caminhada' ? '/fotos/caminhada.jpg' : '/fotos/casal.jpg'} alt={s.session.modalidade === 'caminhada' ? 'Amigas caminhando juntas' : 'Dupla correndo junto sob o viaduto'} style={{ objectPosition: '46% center' }} />
        <span className="c-tag ov" style={{ position: 'absolute', top: 10, left: 8, height: 24, padding: '0 8px', gap: 6 }}>
          {vivo && <i className="c-dot live" />}
          {tag}
        </span>
      </div>
      <div className="c-col c-f1" style={{ padding: '12px 14px 14px', gap: 5, minWidth: 0 }}>
        <div className="c-row" style={{ gap: 6 }}>
          <span className="c-row c-xs c-mute c-f1" style={{ gap: 6 }}>
            <Novo n={n} />
            Sessão · {quando(db, n.em)}
          </span>
          <BotaoAjuste n={n} aberto={aberto} onAjuste={onAjuste} style={{ margin: '-12px -12px -12px 0' }} />
        </div>
        <span className="c-d c-h2">{criador ? `${criador.nome} abriu a sessão` : n.titulo}</span>
        <span className="c-xs c-mute">
          {s.session.titulo}
          {completo && prev && prev.total > 0 ? (
            <>
              {' · '}
              <b className="c-ta">até +{prev.total} XP</b>
            </>
          ) : fiz ? (
            ' · você foi'
          ) : null}
        </span>
        <div className="c-row" style={{ gap: 8, marginTop: 2 }}>
          <span className="c-stk">
            {todos.slice(0, 4).map((p) => (
              <Avatar
                key={p.person.id}
                person={p.person}
                size="xs"
                ring="nenhum"
                alt={p.person.id === db.meId ? (p.presente ? 'Você, na sessão' : 'Você, ainda fora') : `${p.person.nome}, ${p.presente ? 'na sessão' : p.status ?? 'ainda fora'}`}
                style={p.presente ? { borderColor: 'var(--c-live)' } : { borderStyle: 'dashed', opacity: 0.6 }}
              />
            ))}
          </span>
          <span className="c-xs">
            <b className="c-tl">
              {presentes} de {todos.length}
            </b>
            {indo && vivo && <span className="c-mute"> · {indo.person.nome} tá indo</span>}
          </span>
        </div>
        {vivo ? (
          <Link className="c-btn sec sm in" href={R.entrar} onClick={() => ler(n)} style={{ marginTop: 3, padding: '0 12px' }}>
            Entrar na sessão
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        ) : (
          <Link className="c-btn sec sm in" href={fiz ? R.resumo : R.agenda} onClick={() => ler(n)} style={{ marginTop: 3, padding: '0 12px' }}>
            {fiz ? 'Ver o resumo' : 'Ver a agenda'}
          </Link>
        )}
        {vivo && (
          <span className="c-row c-xs c-mute" style={{ gap: 6 }}>
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Localização só na sessão
          </span>
        )}
        {!vivo && criador && <span className="c-xs c-mute">Aberta por {art(criador.nome)} {criador.nome}</span>}
      </div>
      {aberto && <PainelAjuste n={n} style={{ margin: '0 12px 12px' }} />}
    </section>
  )
}

// ─────────────────────────── PRA RESPONDER: convite pra treino ───────────────────────────
export function CartaoConviteTreino({ n, aberto, onAjuste }: AvisoProps) {
  const { db, update } = useDB()
  const { completo } = useModoJogo()
  const toast = useToast()
  const router = useRouter()
  const inv = conviteDoAviso(db, n)
  const s = inv?.sessionId ? S.sessao(db, inv.sessionId) : n.refs.sessionId ? S.sessao(db, n.refs.sessionId) : null
  const de = inv ? S.pessoa(db, inv.deId) : null
  if (!inv || !s || !de) return <LinhaSolta n={n} aberto={aberto} onAjuste={onAjuste} />
  const vao = s.participantes.filter((p) => p.rsvp === 'vou' && p.person.id !== de.id).map((p) => p.person)
  const nomesVao = vao.length <= 1 ? vao[0]?.nome : `${vao.slice(0, -1).map((p) => p.nome).join(', ')} e ${vao[vao.length - 1].nome}`
  const valeXP = completo && !!s.session.grupoId && !s.eu?.xpEuVou
  const mod = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Em casa' }[s.session.modalidade]
  const responder = (sim: boolean) => {
    update((d) => void answerInvite(d, inv.id, sim))
    toast(sim ? <>Presença confirmada: <b>{mod}, {s.quando.replace(/^em /, 'daqui ')}</b></> : <>Avisamos {['Ana', 'Jú', 'Duda', 'Bia'].includes(de.nome) ? 'a' : 'o'} {de.nome} que não dá</>, { action: { label: 'Ver agenda', onClick: () => router.push(R.agenda) } })
  }
  return (
    <section className="c-card" aria-label={`Convite ${['Ana', 'Jú', 'Duda', 'Bia'].includes(de.nome) ? 'da' : 'do'} ${de.nome} pra ${mod.toLowerCase()}, ${s.quando.toLowerCase()}`}>
      <BotaoAjuste n={n} aberto={aberto} onAjuste={onAjuste} style={{ position: 'absolute', top: 6, right: 4 }} />
      <div className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <Avatar person={de} size="m" ring="grupo" />
        <div className="c-col c-f1" style={{ gap: 3, minWidth: 0 }}>
          <span className="c-row c-xs c-mute" style={{ gap: 6, paddingRight: 30 }}>
            <Novo n={n} />
            Convite · {quando(db, inv.em)}
          </span>
          <span className="c-b c-lg" style={{ paddingRight: 30 }}>{de.nome} te chamou pra treinar</span>
          <span className="c-row c-wrap" style={{ gap: 8 }}>
            <span className="c-tag">{mod}</span>
            <span className="c-sm c-b">{s.quando}</span>
          </span>
          {(vao.length > 0 || valeXP) && (
            <span className="c-row c-xs" style={{ gap: 6, marginTop: 3 }}>
              {vao[0] && <Avatar person={vao[0]} size="xs" ring="grupo" />}
              <span>
                {nomesVao && (
                  <>
                    <b>{nomesVao}</b> <span className="c-mute">já {vao.length === 1 ? 'vai' : 'vão'}</span>
                  </>
                )}
                {valeXP && (
                  <>
                    <span className="c-mute">{nomesVao ? ' · ' : ''}confirmar vale</span> <b className="c-ta">+10 XP</b>
                  </>
                )}
              </span>
            </span>
          )}
        </div>
      </div>
      <div className="c-g2" style={{ gap: 8 }}>
        <button type="button" className="c-btn sec sm in" aria-pressed="false" onClick={() => responder(true)}>
          Eu vou
        </button>
        <button type="button" className="c-btn sec sm in" aria-pressed="false" onClick={() => responder(false)}>
          Não dá
        </button>
      </div>
      {aberto && <PainelAjuste n={n} style={{ marginTop: 0 }} />}
    </section>
  )
}

// ─────────────────────────── PRA RESPONDER: convite pra grupo ───────────────────────────
export function CartaoConviteGrupo({ n, aberto, onAjuste }: AvisoProps) {
  const { db, update } = useDB()
  const toast = useToast()
  const router = useRouter()
  const ler = useLer()
  const inv = conviteDoAviso(db, n)
  const g = inv?.grupoId ? S.grupo(db, inv.grupoId) : n.refs.grupoId ? S.grupo(db, n.refs.grupoId) : null
  const de = inv ? S.pessoa(db, inv.deId) : null
  if (!inv || !g || !de) return <LinhaSolta n={n} aberto={aberto} onAjuste={onAjuste} />
  const membros = (n.refs.personIds?.length ? S.pessoas(db, n.refs.personIds) : S.membros(db, g.id)).filter((p) => p.id !== db.meId).slice(0, 3)
  const entrar = () => {
    update((d) => void answerInvite(d, inv.id, true))
    toast(<>Você entrou no <b>{g.nome}</b></>, { action: { label: 'Ver grupo', onClick: () => router.push(R.grupo(g.id)) } })
  }
  return (
    <section className="c-card ph" aria-label={`${n.lido ? '' : 'Novo. '}${de.nome} te convidou pro grupo ${g.nome}`} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <div className="c-photo" style={{ width: 100, border: 0, borderRadius: 0, '--c-photo-ov': 'linear-gradient(90deg, rgba(5,13,18,0) 60%, rgba(5,13,18,.3) 100%)' } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={g.capa || '/fotos/grupo.jpg'} alt={`Capa do grupo ${g.nome}`} style={{ objectPosition: '36% center' }} />
      </div>
      <div className="c-col c-f1" style={{ padding: '12px 14px 14px', gap: 5, minWidth: 0 }}>
        <div className="c-row" style={{ gap: 6 }}>
          <span className="c-row c-xs c-mute c-f1" style={{ gap: 6, minWidth: 0 }}>
            <Avatar person={de} size="xs" ring="grupo" />
            <span>
              <b style={{ color: 'var(--c-text)' }}>{de.nome}</b> te chamou · {quando(db, inv.em)}
            </span>
          </span>
          <BotaoAjuste n={n} aberto={aberto} onAjuste={onAjuste} style={{ margin: '-12px -12px -12px 0' }} />
        </div>
        <span className="c-d c-h2">{g.nome}</span>
        <span className="c-row c-xs" style={{ gap: 6 }}>
          <span className="c-stk">
            {membros.map((p) => (
              <Avatar key={p.id} person={p} size="xs" ring="nenhum" />
            ))}
          </span>
          <span className="c-mute">
            {g.totalPessoas} pessoas · {g.agenda}
          </span>
        </span>
        <div className="c-row c-wrap" style={{ gap: '0 10px', marginTop: 4 }}>
          <button type="button" className="c-btn sec sm in" style={{ padding: '0 12px' }} onClick={entrar}>
            Entrar no grupo
          </button>
          <Link className="c-lk" href={R.grupos} onClick={() => ler(n)}>
            Ver grupo
          </Link>
        </div>
      </div>
      {aberto && <PainelAjuste n={n} style={{ margin: '0 12px 12px' }} />}
    </section>
  )
}

// ─────────────────────────── ESTA SEMANA: lembrete do desafio ───────────────────────────
export function CartaoDesafio({ n, aberto, onAjuste }: AvisoProps) {
  const { db } = useDB()
  const { completo, leve, zen } = useModoJogo()
  const ler = useLer()
  const ch = n.refs.challengeId ? db.challenges.find((c) => c.id === n.refs.challengeId) : null
  if (!ch || !ch.porPessoa) return <LinhaSolta n={n} aberto={aberto} onAjuste={onAjuste} />
  const g = S.grupo(db, ch.grupoId)
  const prog = progressoDesafio(db, ch)
  const meus = prog.porPessoa[db.meId] ?? 0
  const dd = S.desafioDaSemana(db, ch.grupoId)
  const dias = dd && dd.challenge.id === ch.id ? dd.dias : []
  const fechou = ch.estado === 'concluido'
  const faltam = Math.max(0, ch.meta - meus)
  const seq = g ? S.sequencia(db, g.id) : null
  const fimDia = DIAS_CAP[diaSemana(ch.fim)].toLowerCase()
  const titulo = fechou ? `Desafio fechado: ${ch.meta}/${ch.meta} cada` : faltam === 0 ? `Você fez ${ch.meta}/${ch.meta}` : `Falta ${faltam} ${faltam === 1 ? 'treino' : 'treinos'} pro ${ch.meta}/${ch.meta}`
  const sub = fechou ? `${g?.nome ?? 'Grupo'} · todo mundo fechou` : faltam === 0 ? `Desafio do ${g?.nome ?? 'grupo'} · falta o grupo` : `Desafio do ${g?.nome ?? 'grupo'} · até ${fimDia}`
  const stepsAria = dias.length ? `${dias.map((d) => `${d.sigla === 'seg' ? 'segunda' : d.sigla === 'ter' ? 'terça' : d.sigla === 'qua' ? 'quarta' : d.sigla === 'qui' ? 'quinta' : d.sigla === 'sex' ? 'sexta' : d.sigla === 'sáb' ? 'sábado' : 'domingo'} ${d.emGrupo ? 'em grupo' : 'sozinho'}`).join(', ')}${faltam ? `, falta ${faltam}` : ''}` : `${meus} de ${ch.meta} treinos`
  return (
    <section className="c-card" aria-label={`Lembrete do desafio do ${g?.nome ?? 'grupo'}: ${meus} de ${ch.meta} treinos${fechou ? ', fechado' : `, até ${fimDia}`}`} style={{ gap: 10 }}>
      <BotaoAjuste n={n} aberto={aberto} onAjuste={onAjuste} style={{ position: 'absolute', top: 6, right: 4 }} />
      <Link className="c-row" href={R.desafios} onClick={() => ler(n)} style={{ gap: 12, alignItems: 'flex-start', paddingRight: 30 }}>
        <span className="c-lico g">
          <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8" />
          </svg>
        </span>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-row c-xs c-mute" style={{ gap: 6 }}>
            <Novo n={n} />
            Lembrete · {quando(db, n.em, true)}
          </span>
          <span className="c-b c-lg">{titulo}</span>
          <span className="c-xs c-mute">{sub}</span>
        </div>
      </Link>
      <div className="c-row" style={{ gap: 12 }}>
        <div className="c-steps c-f1" role="img" aria-label={stepsAria}>
          {Array.from({ length: ch.meta }, (_, k) => {
            const d = dias[k]
            const feito = k < meus
            return <i key={k} className={!feito ? 'nx' : d && !d.emGrupo ? 's' : undefined} />
          })}
        </div>
        <span className="c-num c-tg" style={NUM(32)}>
          {Math.min(meus, ch.meta)}
          <span style={{ fontSize: '.6em', color: 'var(--c-mute)' }}>/{ch.meta}</span>
        </span>
      </div>
      {!zen && (
        <div className="c-row" style={{ gap: 8 }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--c-fire)', flex: 'none' }}>
            {CHAMA}
          </svg>
          <span className="c-sm c-f1">
            {seq?.fechaHoje ? (
              <>
                Fecha hoje e vira <b className="c-tf">{seq.vira} semanas</b>
              </>
            ) : fechou ? (
              <>
                Sequência em <b className="c-tf">{seq?.semanas ?? 0} semanas</b>
              </>
            ) : (
              <>
                Fechando, vira <b className="c-tf">{(seq?.semanas ?? 0) + 1} semanas</b>
              </>
            )}
          </span>
          {completo && ch.premio.xp > 0 && <span className="c-tag a">+{ch.premio.xp} XP</span>}
          {leve && <span className="c-tag a">figurinha</span>}
        </div>
      )}
      {aberto && <PainelAjuste n={n} style={{ marginTop: 0 }} />}
    </section>
  )
}

// ─────────────────────────── ESTA SEMANA: prêmio do passe ───────────────────────────
const ICONE_PREMIO: Partial<Record<Reward['tipo'], IconName>> = { figurinha: 'figurinha', turbo: 'raio', escudo: 'escudo', tema: 'paleta', paleta: 'paleta', titulo: 'medalha', moldura: 'perfil', cartao: 'compartilhar', icone: 'celular', fisico: 'presente', servico: 'ingresso' }

function FigPremio({ r, label }: { r: Reward | null; label: string }) {
  const nome = r ? ICONE_PREMIO[r.tipo] : undefined
  return (
    <div className="c-fig a sm" role="img" aria-label={label} style={{ margin: '6px 0 0 2px' }}>
      {r?.tipo === 'adesivos' || !nome ? (
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V13l-6 6H7.5A2.5 2.5 0 0 1 5 16.5z" />
          <path d="M19 13h-3.5a2.5 2.5 0 0 0-2.5 2.5V19" />
          <path d="M9 12.2c.9.9 2.4 1 3.4.3" />
          <path d="M9.2 9h.01M14.2 9h.01" />
        </svg>
      ) : (
        <Icon name={nome} size={26} />
      )}
    </div>
  )
}

export function CartaoPasse({ n, aberto, onAjuste }: AvisoProps) {
  const { db } = useDB()
  const { completo } = useModoJogo()
  const ler = useLer()
  const r = n.refs.rewardId ? db.rewards.find((x) => x.id === n.refs.rewardId) ?? null : null
  if (!r) return <LinhaSolta n={n} aberto={aberto} onAjuste={onAjuste} />
  const pas = S.passe(db)
  const prox = pas.proximoGratis
  const prog = pas.progresso
  const pn = partesNome(r.nome)
  return (
    <section className="c-card" aria-label={`Passe da temporada: prêmio${completo ? ` do nível ${r.nivel}` : ''} liberado ${quando(db, n.em) === 'agora' || quando(db, n.em).startsWith('há') ? 'agora' : `na ${quando(db, n.em)}`}`} style={{ gap: 10 }}>
      <Link className="c-row" href={R.passeNivel(r.nivel)} onClick={() => ler(n)} style={{ gap: 14, alignItems: 'flex-start', color: 'inherit', textDecoration: 'none' }}>
        <FigPremio r={r} label={`${pn.forte}${pn.resto ? `, ${pn.resto.replace(/[()]/g, '')}` : ''}${completo ? `, do nível ${r.nivel} do passe` : ''}`} />
        <div className="c-col c-f1" style={{ gap: 3, minWidth: 0 }}>
          <div className="c-row" style={{ gap: 6, paddingRight: 30, minHeight: 20 }}>
            <span className="c-row c-xs c-mute c-f1" style={{ gap: 6 }}>
              <Novo n={n} />
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                {TICKET}
              </svg>
              Passe · {quando(db, n.em)}
            </span>
          </div>
          <span className="c-d c-h2">{completo ? `Nível ${r.nivel}: prêmio liberado` : 'Prêmio do passe liberado'}</span>
          <span className="c-sm c-mute">
            <b style={{ color: 'var(--c-text)' }}>{pn.forte}</b>
            {pn.resto ? ` ${pn.resto}` : ''}. {completo ? `Todo mundo no ${r.nivel} ganha.` : 'Todo mundo que chega lá ganha.'}
          </span>
        </div>
      </Link>
      <BotaoAjuste n={n} aberto={aberto} onAjuste={onAjuste} style={{ position: 'absolute', top: 'calc(var(--c-pad) - 12px)', right: 'calc(var(--c-pad) - 12px)' }} />
      <Link
        className="c-row"
        href={R.passe}
        onClick={() => ler(n)}
        aria-label={prox ? `Próximo prêmio grátis: ${completo ? `nível ${prox.nivel}, ` : ''}${nomeCurtoPremio(prox.nome)}.${completo ? ` ${prog.feito} de ${prog.total} XP, faltam ${prog.faltam}.` : ''} Ver o passe` : 'Trilha grátis fechada. Ver o passe'}
        style={{ gap: 12, minHeight: 56, margin: '-4px calc(var(--c-pad) * -1) calc(var(--c-pad) * -1)', padding: '8px var(--c-pad) 10px', borderTop: 'var(--c-bw) solid var(--c-div)' }}
      >
        <span className="c-col c-f1" style={{ gap: 6 }}>
          {prox ? (
            <span className="c-xs">
              <span className="c-mute">
                Grátis {completo ? `no ${prox.nivel}` : 'a seguir'}
                {prox.marco ? ' ★' : ''} {nomeCurtoPremio(prox.nome).includes(':') ? `${nomeCurtoPremio(prox.nome).split(':')[0]}:` : ''}
              </span>{' '}
              <b>{nomeCurtoPremio(prox.nome).includes(':') ? nomeCurtoPremio(prox.nome).split(':').slice(1).join(':').trim() : nomeCurtoPremio(prox.nome)}</b>
            </span>
          ) : (
            <span className="c-xs">
              <b>Trilha grátis fechada.</b> <span className="c-mute">Agora é a trilha extra.</span>
            </span>
          )}
          {prox &&
            (completo ? (
              <span className="c-row" style={{ gap: 8 }}>
                <span className="c-xp c-f1" aria-hidden="true">
                  <i style={{ width: `${prog.pct}%` }} />
                </span>
                <span className="c-xs c-tn">
                  <b>{fmtNum(prog.feito)}</b>
                  <span className="c-mute">
                    /{fmtNum(prog.total)} · faltam {fmtNum(prog.faltam)}
                  </span>
                </span>
              </span>
            ) : (
              <span className="c-xs c-mute">{(() => { const t = treinosParaXP(db, prox.faltam); return t <= 1 ? 'Falta 1 treino' : `Faltam uns ${t} treinos` })()}</span>
            ))}
        </span>
        {CHEV}
      </Link>
      {aberto && <PainelAjuste n={n} style={{ marginTop: 6 }} />}
    </section>
  )
}

// ─────────────────────────── linhas da lista ───────────────────────────
function Ico({ cls = '', children }: { cls?: string; children: ReactNode }) {
  return <span className={`c-lico ${cls}`}>{children}</span>
}
function svg(children: ReactNode, fill = false) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? undefined : 'currentColor'} strokeWidth={fill ? undefined : 2} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

/** Fora do modo Completo, texto de aviso não mostra número de XP. */
const semXP = (t: string) => t.replace(/\s*·?\s*(até )?\+\d+ XP/g, '').trim()

/** Conteúdo (ícone, título, linha de baixo, etiqueta) de um aviso na lista. */
function conteudoLinha(db: ReturnType<typeof useDB>['db'], n0: Notification, completo: boolean) {
  // aspas tipográficas no texto do aviso ("Ninguém Fica pra Trás" → “Ninguém Fica pra Trás”)
  const curvas = (t: string) => t.replace(/"([^"]*)"/g, '“$1”')
  const n = { ...n0, titulo: curvas(n0.titulo), texto: curvas(completo ? n0.texto : semXP(n0.texto)) }
  const ICO_PADRAO = <Ico>{svg(<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />)}</Ico>
  switch (n.tipo) {
    case 'encontro': {
      const ev = n.refs.eventId ? db.events.find((e) => e.id === n.refs.eventId) : null
      const r = n.refs.rewardId ? db.rewards.find((x) => x.id === n.refs.rewardId) : null
      let titulo = n.titulo
      if (ev) {
        const hj = S.hoje(db)
        const d = diaBR(ev.inicio)
        const nome = ev.titulo.replace('Encontro TB3', 'encontro TB3')
        const passou = ms(ev.fim) < ms(db.clock)
        const rel = d === hj ? 'Hoje' : d === addDias(hj, 1) ? 'Amanhã' : DIAS_CAP[diaSemana(d)]
        titulo = passou ? (ev.checkinEm ? `${ev.titulo}: você foi` : `${ev.titulo}: já passou`) : `${rel}, ${horaCurta(ev.inicio)}: ${nome}`
      }
      // a pulseira é prêmio do passe: no Zen o aviso fala só do encontro
      const zen = db.settings.modoJogo === 'zen'
      const sub = zen ? (ev ? `${ev.localTexto ?? 'Encontro TB3'} · treino com profissional com CREF` : 'Treino com profissional com CREF') : r?.estado === 'retirado' ? 'Pulseira retirada. Boa!' : r?.estado === 'retirar' ? 'Pulseira: leve documento com foto' : n.texto
      return { ico: <Ico cls="g">{svg(<><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>)}</Ico>, titulo, sub: <span className="c-xs c-mute">{sub}</span>, tag: null as ReactNode, aria: `${titulo}. ${sub}` }
    }
    case 'conquista':
      return {
        ico: <Ico cls="f">{svg(CHAMA, true)}</Ico>,
        titulo: n.titulo,
        sub: (
          <span className="c-xs">
            <span className="c-mute">{QuandoDia(db, n.em)} ·</span> <span className="c-tsel c-b">Compartilhar</span>
          </span>
        ),
        tag: completo && n.xp ? <span className="c-tag a">+{n.xp} XP</span> : null,
        aria: `Conquista do grupo, ${quandoDia(db, n.em)}: ${n.titulo}${completo && n.xp ? `, mais ${n.xp} XP` : ''}. Compartilhar`,
      }
    case 'dica': {
      const tip = n.refs.tipId ? db.tips.find((t) => t.id === n.refs.tipId) : null
      const autor = tip ? (tip.autorId === 'ambos' ? null : S.pessoa(db, tip.autorId)) : null
      const quem = tip ? (tip.autorId === 'ambos' ? 'Roger e Ana' : autor?.nome ?? '') : ''
      return {
        ico: (
          <span style={{ position: 'relative', flex: 'none', width: 44, height: 44 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={(tip?.foto as string | undefined) ?? '/fotos/acai.jpg'} alt="" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover', objectPosition: 'center 70%', display: 'block' }} />
            {autor && <Avatar person={autor} size="xs" ring="grupo" decorative style={{ position: 'absolute', right: -5, bottom: -5, borderColor: 'var(--c-card)' }} />}
          </span>
        ),
        titulo: n.titulo,
        sub: <span className="c-xs c-mute">{quem ? `${quem} · ` : ''}{quandoDia(db, n.em)} · orientação geral, não substitui consulta.</span>,
        tag: null,
        aria: `Dica nova ${quem ? `${quem === 'Ana' ? 'da' : 'do'} ${quem}` : ''}, ${quandoDia(db, n.em)}: ${n.titulo.replace('Dica nova: ', '')}. Ler a dica`,
      }
    }
    case 'reacao': {
      const ps = S.pessoas(db, n.refs.personIds ?? [])
      const rs = n.refs.postId ? S.reacoes(db, n.refs.postId) : null
      const texto = rs?.textos[0]?.texto
      const post = n.refs.postId ? db.posts.find((p) => p.id === n.refs.postId) : null
      return {
        ico: (
          <span style={{ position: 'relative', flex: 'none', width: 44, height: 40 }}>
            {ps.slice(0, 2).map((p, i) => (
              <Avatar key={p.id} person={p} size="s" ring="grupo" decorative style={{ position: 'absolute', left: i * 16, top: i * 12 }} />
            ))}
          </span>
        ),
        titulo: n.titulo,
        sub: <span className="c-xs c-mute">{texto ? `“${texto}” · ` : ''}{quandoDia(db, post?.em ?? n.em)}</span>,
        tag: null,
        aria: `${n.titulo} no seu treino${post?.titulo ? ` (${post.titulo})` : ''} de ${quandoDia(db, post?.em ?? n.em)}${texto ? `: ${texto}` : ''}`,
      }
    }
    case 'passe': {
      // o texto vem do prêmio, resumido quando é longo (nada de preço ou compra num aviso)
      const r = n.refs.rewardId ? db.rewards.find((x) => x.id === n.refs.rewardId) : null
      const texto = r ? `${aspas(resumoPremio(r.nome).replace(/ para /g, ' pra '))}.${completo ? ` Todo mundo no ${r.nivel} ganha.` : ''}` : completo ? n.texto : n.texto.replace(/ Todo mundo no \d+ ganha\./, '')
      return { ico: <Ico cls="a">{svg(TICKET)}</Ico>, titulo: completo ? n.titulo : n.titulo.replace(/^Nível \d+: /, 'Passe: '), sub: <span className="c-xs c-mute">{texto}</span>, tag: null, aria: `${n.titulo}. ${texto}` }
    }
    case 'patente':
      return { ico: <Ico cls="a">{svg(<><circle cx="12" cy="9" r="5" /><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5" /></>)}</Ico>, titulo: n.titulo, sub: <span className="c-xs c-mute">{n.texto}</span>, tag: null, aria: `${n.titulo}. ${n.texto}` }
    case 'surpresa': {
      // surpresa que já fechou: diz se você registrou
      const sur = db.surprises.find((x) => (!n.refs.grupoId || x.grupoId === n.refs.grupoId) && Math.abs(ms(x.avisoEm) - ms(n.em)) <= 60_000)
      const aberta = sur && ms(db.clock) <= ms(sur.ate)
      const eu = sur?.registros.find((r) => r.personId === db.meId && ms(r.em) <= ms(db.clock))
      const titulo = aberta ? n.titulo : n.titulo.split(':')[0]
      const sub = sur ? (eu ? `você registrou às ${horaCurta(eu.em)}` : aberta ? `dá pra registrar até ${horaCurta(sur.ate)}` : 'essa passou') : n.texto
      return { ico: <Ico cls="g">{svg(<path d="M13 2L4 14h7l-1 8 9-12h-7z" />)}</Ico>, titulo, sub: <span className="c-xs c-mute">{QuandoDia(db, n.em)} · {sub}</span>, tag: null, aria: `${titulo}, ${quandoDia(db, n.em)}: ${sub}` }
    }
    case 'sessao': {
      const s = sessaoDoAviso(db, n)
      const fiz = s ? fizTreinoDaSessao(db, s.session.id) : false
      const sub = s ? `${s.session.titulo}${fiz ? ' · você foi' : sessaoAoVivo(db, n) ? ' · ao vivo' : ' · encerrada'}` : n.texto
      return { ico: <Ico>{svg(<><circle cx="12" cy="12" r="3" /><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" /></>)}</Ico>, titulo: n.titulo, sub: <span className="c-xs c-mute">{QuandoDia(db, n.em)} · {sub}</span>, tag: null, aria: `${n.titulo}, ${quandoDia(db, n.em)}: ${sub}` }
    }
    case 'convite-treino':
    case 'convite-grupo': {
      const inv = conviteDoAviso(db, n)
      const st = inv?.status === 'aceito' ? (n.tipo === 'convite-grupo' ? 'Você entrou' : 'Você vai') : inv?.status === 'recusado' ? 'Você disse que não dá' : 'Já passou'
      return { ico: <Ico cls="g">{svg(<><circle cx="9" cy="8" r="3" /><path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" /><path d="M19 8v6M16 11h6" /></>)}</Ico>, titulo: n.titulo, sub: <span className="c-xs c-mute">{st} · {n.texto.split(' · ').slice(0, 2).join(' · ')}</span>, tag: null, aria: `${n.titulo}. ${st}` }
    }
    case 'desafio':
      return { ico: <Ico cls="g">{svg(<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8" />)}</Ico>, titulo: n.titulo, sub: <span className="c-xs c-mute">{QuandoDia(db, n.em)} · {n.texto}</span>, tag: null, aria: `${n.titulo}. ${n.texto}` }
    default:
      return { ico: ICO_PADRAO, titulo: n.titulo, sub: <span className="c-xs c-mute">{n.texto}</span>, tag: null, aria: `${n.titulo}. ${n.texto}` }
  }
}

/** Um aviso como linha de lista (.c-li) com o ⋯ do tipo e, se aberto, o ajuste. */
export function LinhaAviso({ n, aberto, onAjuste, ultima }: AvisoProps & { ultima?: boolean }) {
  const { db } = useDB()
  const { completo } = useModoJogo()
  const ler = useLer()
  const c = conteudoLinha(db, n, completo)
  if (!completo && typeof c.titulo === 'string') c.titulo = semXP(c.titulo)
  return (
    <div className="c-li" style={{ cursor: 'default', flexWrap: aberto ? 'wrap' : undefined, ...(aberto && ultima ? { borderBottom: 0, paddingBottom: 12 } : null) }}>
      <Link className="c-row c-f1" href={destino(db, n)} onClick={() => ler(n)} aria-label={`${n.lido ? '' : 'Novo. '}${c.aria}`} style={{ gap: 12, minHeight: 44, minWidth: 0 }}>
        {c.ico}
        <span className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-row" style={{ gap: 6 }}>
            {!n.lido && <i className="c-dot" aria-hidden="true" style={{ background: 'var(--c-sel)', width: 8, height: 8 }} />}
            <span className="c-b">{c.titulo}</span>
          </span>
          {c.sub}
        </span>
        {c.tag}
      </Link>
      <BotaoAjuste n={n} aberto={aberto} onAjuste={onAjuste} style={{ marginRight: aberto ? -8 : -12 }} />
      {aberto && <PainelAjuste n={n} />}
    </div>
  )
}

/** Um aviso sozinho (quando o cartão rico não se aplica): a linha dentro de uma lista própria. */
export function LinhaSolta(p: AvisoProps) {
  return (
    <div className="c-list">
      <LinhaAviso {...p} ultima />
    </div>
  )
}
