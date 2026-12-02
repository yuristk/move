'use client'
// CSala · /treinar — a sala do treino: QR + código pra quem vai junto, quem já entrou (com o status
// que cada um marcou), ajustes da sessão, quanto o treino vale (modo Completo) e "Começar pra todos".
// Sem sala aberta agora: abrir uma sala nova (modalidade, grupo, lugar e meta).
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { BackButton, Screen, ScreenSkeleton, useModoJogo, useToast } from '@/components'
import { useDB, useMe } from '@/lib/store'
import type { Modalidade, Session } from '@/lib/types'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { XP, fmtTempo, horaCurta, openSession } from '@/lib/economy'
import { Chev, XL_QUEBRA, DicaModoCompleto, Hexa, LinhaXP, ModIcon, Nota, RodapePremio, infoPasse, rotuloLinha, BannerRolando } from './ao-vivo/_components/comum'
import { QRSala } from './ao-vivo/_components/QRSala'
import { SheetAparece, SheetConvidar, SheetQuemVe, SheetStatus, SheetVoz, abrirWhatsApp, textoConvite } from './ao-vivo/_components/SalaSheets'
import { NOME_MOD, aceitarConvite, artigo, doNome, apareceParaTodos, apelidoDoGrupo, chegarNaSala, codigoBonito, comecarSessao, lugaresPara, maisTardeHoje, noLugar, participante, quemNaSala, salaAtual } from './ao-vivo/_lib/sala'
import { lerCorrida } from './ao-vivo/_lib/corrida'
import { g, gEu } from '@/lib/pessoa'

const MODS: Modalidade[] = ['caminhada', 'corrida', 'academia', 'natacao']

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton header="interna" padTop={40} cards={[100, 420, 300, 200]} />}>
      <Sala />
    </Suspense>
  )
}

function useOrigin() {
  const [o, setO] = useState('https://tb3.app')
  useEffect(() => setO(window.location.origin), [])
  return o
}

/** Treino ao vivo rolando neste aparelho (pra mostrar "Voltar pro treino"). */
function useRolando() {
  const { db, ready } = useDB()
  const [c, setC] = useState<ReturnType<typeof lerCorrida>>(null)
  useEffect(() => {
    if (!ready) return
    const x = lerCorrida()
    const valida = x && x.meId === db.meId && (x.sozinho || db.sessions.some((s) => s.id === x.sessionId && s.status === 'ao-vivo'))
    setC(valida ? x : null)
  }, [ready, db])
  return c
}

function Sala() {
  const { db, update, ready } = useDB()
  const params = useSearchParams()
  const pedida = params.get('sala')
  const s = ready ? salaAtual(db, pedida) : null
  const sid = s?.id ?? null

  // abrir a tela da sala = entrar na sala (fica "presente"; se estava só marcada, a sala abre)
  useEffect(() => {
    if (!ready || !sid) return
    const p = participante(db, sid, db.meId)
    if (!p?.presente) update((d) => void openSession(d, { sessionId: sid }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, sid])

  if (!ready) return <ScreenSkeleton header="interna" padTop={40} cards={[100, 420, 300, 200]} />
  if (!s) return <SalaNova />
  return <SalaAberta s={s} />
}

// ───────────────────────────── cabeçalho ─────────────────────────────
function Cabecalho({ label, titulo }: { label: string; titulo: string }) {
  return (
    <div className="c-hd" style={{ alignItems: 'flex-end' }}>
      <BackButton href={R.inicio} label="Voltar pro Início" />
      <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
        <span className="c-lbl">{label}</span>
        <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
          {titulo}
        </h1>
      </div>
      <Link className="c-icobtn" href={R.entrar} aria-label="Entrar na sala de outra pessoa: ler QR ou digitar o código">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />
        </svg>
      </Link>
    </div>
  )
}

function Modalidades({ valor, onChange }: { valor: Modalidade; onChange: (m: Modalidade) => void }) {
  return (
    <div className="c-col" style={{ gap: 8 }}>
      <div className="c-g4" role="radiogroup" aria-label="Modalidade do treino">
        {MODS.map((m) => {
          const on = m === valor
          return (
            <button
              key={m}
              type="button"
              className={on ? 'c-opt col on' : 'c-opt col'}
              role="radio"
              aria-checked={on}
              style={on ? { padding: '10px 0', fontSize: 'calc(12px * var(--c-fs))', position: 'relative', color: 'var(--c-text)' } : { padding: '10px 0', fontSize: 'calc(12px * var(--c-fs))' }}
              onClick={() => onChange(m)}
            >
              {on && (
                <span className="c-ck on" aria-hidden="true" style={{ position: 'absolute', top: -8, right: -7, boxShadow: '0 0 0 3px var(--c-bg)' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
              )}
              <ModIcon m={m} stroke={on ? 'var(--c-sel-t)' : 'currentColor'} />
              {NOME_MOD[m]}
            </button>
          )
        })}
      </div>
      <p className="c-xs c-mute c-row" style={{ gap: 6 }}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5M12 7v5l3 2" />
        </svg>
        <span>Lembramos a última. Natação: metros, sem mapa.</span>
      </p>
    </div>
  )
}

const CHECK = (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)

const DIGITO: CSSProperties = {
  width: 34,
  height: 46,
  borderRadius: 'calc(var(--c-r2) * .7)',
  background: 'var(--c-card2)',
  border: 'var(--c-bw) solid var(--c-line2)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))',
}

// ───────────────────────────── sala aberta ─────────────────────────────
function SalaAberta({ s }: { s: Session }) {
  const { db, update } = useDB()
  const me = useMe()
  const router = useRouter()
  const toast = useToast()
  const origin = useOrigin()
  const { completo, leve, zen } = useModoJogo()
  const rolando = useRolando()
  const grupo = s.grupoId ? S.grupo(db, s.grupoId) : null
  const criador = S.pessoa(db, s.criadorId)
  const souCriador = s.criadorId === db.meId
  const apelido = apelidoDoGrupo(db, s)
  const lista = quemNaSala(db, s)
  const presentes = lista.filter((x) => x.presente)
  const lugar = noLugar(db, s.placeId)
  const [folha, setFolha] = useState<null | 'convidar' | 'quemVe' | 'voz' | 'aparece' | 'status'>(null)

  // QR que muda a cada 30 s (e o código fixo da sala)
  const [giro, setGiro] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setGiro((g) => g + 1), 30_000)
    return () => clearInterval(t)
  }, [])
  const qrValor = `${origin}/treinar/entrar?codigo=${s.codigo}&q=${(giro % 97) + 1}`

  // quem disse "tô indo" chega na sala alguns segundos depois; quem foi convidado agora aceita
  const [chegouAgora, setChegouAgora] = useState<string[]>([])
  const agendados = useRef(new Set<string>())
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
      agendados.current.clear()
    },
    [],
  )
  const pendentes = lista.filter((x) => !x.eu && !x.presente && (x.convidado || x.statusTipo === 'indo')).map((x) => `${x.person.id}:${x.convidado ? 'c' : 'i'}`)
  const chavePendentes = pendentes.join(',')
  useEffect(() => {
    let atraso = 0
    for (const chave of chavePendentes ? chavePendentes.split(',') : []) {
      if (agendados.current.has(chave)) continue
      agendados.current.add(chave)
      const [pid, tipo] = chave.split(':')
      atraso += tipo === 'c' ? 6000 : 7000
      timers.current.push(
        setTimeout(() => {
          if (tipo === 'c') update((d) => aceitarConvite(d, s.id, pid))
          else {
            update((d) => chegarNaSala(d, s.id, pid, lugar))
            setChegouAgora((c) => [...c, pid])
          }
        }, atraso),
      )
    }
  }, [chavePendentes, s.id, lugar, update])

  const grade = useRef<HTMLDivElement>(null)
  const umaLinha = useUmaLinha(grade)

  const membrosAtivos = grupo ? db.groupMembers.filter((m) => m.grupoId === grupo.id && m.status === 'ativo').map((m) => m.personId) : []
  const completoGrupo = membrosAtivos.length > 1 && membrosAtivos.every((id) => presentes.some((p) => p.person.id === id))
  const faltando = lista.filter((x) => !x.presente && !x.eu && x.rsvp === 'vou')
  const resumoSala = faltando.length === 0 && completoGrupo
    ? `${apelido === 'trio' ? 'trio' : 'grupo'} completo`
    : faltando.length === 1
      ? `${faltando[0].person.nome} a caminho`
      : faltando.length > 1
        ? `${faltando.length} a caminho`
        : presentes.length < 2
          ? 'chama a galera'
          : ''

  const info = infoPasse(db, s.id)
  const prev = info.prev
  const sozinhoPrev = S.previsaoXP(db, null, true)
  const temDesafio = S.desafiosAtivos(db).some((c) => c.tipo === 'treinos-semana' && c.participantes.includes(db.meId))
  const voz = s.vozAviso
  const vozPessoa = voz !== 'nenhuma' ? S.pessoa(db, voz) : null
  const freq = db.settings.telaTreino.frequenciaVoz === '500m' ? 'A cada 500 m' : 'A cada 1 km'
  const meuStatus = participante(db, s.id, db.meId)?.status
  const subEu = meuStatus && meuStatus !== 'entrou agora' ? meuStatus : souCriador ? 'abriu a sala' : 'na sala'
  const aoVivo = s.status === 'ao-vivo'
  const comMapa = s.modalidade === 'corrida' || s.modalidade === 'caminhada'
  const rolandoAqui = rolando && rolando.sessionId === s.id
  const fraseValor = prev.fechaDesafio && prev.fechaSemana ? 'Hoje fecha o desafio e a semana' : prev.fechaDesafio ? 'Hoje fecha o desafio' : prev.linhas.some((l) => l.tipo === 'junto') ? 'Treino feito e bônus junto' : 'Treino feito'
  const oque = s.modalidade === 'corrida' ? 'essa corrida' : s.modalidade === 'caminhada' ? 'essa caminhada' : 'esse treino'

  const mudarModalidade = (m: Modalidade) => {
    if (m === s.modalidade) return
    update((d) => {
      const x = d.sessions.find((y) => y.id === s.id)
      if (!x) return
      const antes = NOME_MOD[x.modalidade]
      x.modalidade = m
      if (x.titulo.startsWith(antes)) x.titulo = NOME_MOD[m] + x.titulo.slice(antes.length)
      if (m === 'academia' || m === 'natacao') x.metaKm = null
      else if (!x.metaKm) x.metaKm = m === 'corrida' ? 5 : 3
      d.settings.modalidadeLembrada = m
    })
    toast(`Sala mudou pra ${NOME_MOD[m].toLowerCase()}`)
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(s.codigo)
      toast(`Código ${codigoBonito(s.codigo)} copiado`)
    } catch {
      toast(`Código da sala: ${codigoBonito(s.codigo)}`)
    }
  }

  const comecar = () => {
    if (rolandoAqui) return router.push(`${R.aoVivo}?sessao=${s.id}`)
    if (s.modalidade === 'academia' || s.modalidade === 'natacao') {
      update((d) => void comecarSessao(d, s.id))
      return router.push(`${s.modalidade === 'academia' ? R.academia : R.natacao}?sessao=${s.id}`)
    }
    update((d) => void comecarSessao(d, s.id))
    router.push(`${R.aoVivo}?sessao=${s.id}`)
  }

  const label = `Sala ${doNome(grupo?.nome ?? s.titulo)} · ${souCriador ? 'você abriu' : `${criador?.nome ?? 'alguém'} abriu`}`

  return (
    <Screen nav={false} padTop={40}>
      <Cabecalho label={label} titulo="Treinar junto" />
      {rolando && !rolandoAqui && <BannerRolando texto={`Treino ao vivo rolando · ${fmtTempo(rolando.seg)}`} href={rolando.sozinho ? `${R.aoVivo}?sozinho=1&mod=${rolando.modalidade}` : `${R.aoVivo}?sessao=${rolando.sessionId}`} />}

      <Modalidades valor={s.modalidade} onChange={mudarModalidade} />

      {/* QR grande + código, como um ingresso */}
      <section className="c-card" aria-label="QR code e código da sala" style={{ gap: 14, overflow: 'hidden' }}>
        <div className="c-row c-sb c-wrap" style={{ rowGap: 8 }}>
          <span className="c-live">
            <i />
            {aoVivo ? 'Ao vivo agora' : 'Sala aberta'}
          </span>
          <span className="c-tag">
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            {horaCurta(s.inicio)}
            {s.localTexto ? ` · ${s.localTexto}` : ''}
          </span>
        </div>

        {/* o QR é sempre preto no branco, em qualquer tema: é o que a câmera lê */}
        <div style={{ position: 'relative', alignSelf: 'center', width: 208, height: 208, marginTop: 2, borderRadius: 20, boxShadow: 'var(--c-hard), 0 14px 34px rgba(0, 0, 0, .32)' }}>
          <QRSala value={qrValor} size={208} margin={2} label={`QR code da sala${grupo ? ` ${doNome(grupo.nome)}` : ''}. Muda a cada 30 segundos`} />
          <img className="c-av" src={me.foto} alt={`${me.nome}, quem mostra o QR`} style={{ position: 'absolute', left: '50%', top: '50%', width: 54, height: 54, margin: '-27px 0 0 -27px', border: '4px solid var(--c-on-photo)', boxShadow: '0 0 0 2.5px var(--c-grp)' }} />
        </div>
        <div className="c-col c-ctr" style={{ gap: 2 }}>
          <p className="c-b c-lg">Mostra pra quem vai treinar com você</p>
          <p className="c-xs c-mute">O QR muda a cada 30 s e vale pra quem tá até 100 m</p>
        </div>

        {/* picote do ingresso */}
        <div aria-hidden="true" style={{ position: 'relative', height: 0, margin: '2px calc(var(--c-pad) * -1) 0', borderTop: '2px dashed var(--c-line2)' }}>
          <span style={{ position: 'absolute', left: -12, top: -11, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-bg)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line)' }} />
          <span style={{ position: 'absolute', right: -12, top: -11, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-bg)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line)' }} />
        </div>

        <div className="c-row" style={{ gap: 10, alignItems: 'flex-end' }}>
          <div className="c-col c-f1" style={{ gap: 8, minWidth: 0 }}>
            <span className="c-lbl">Ou digita o código</span>
            <p className="c-row" role="img" aria-label={`Código da sala: ${codigoBonito(s.codigo)}`} style={{ gap: 5 }}>
              {s.codigo.split('').map((n, i) => (
                <span key={i} style={{ display: 'contents' }}>
                  {i === 3 && <span aria-hidden="true" style={{ width: 8, height: 3, borderRadius: 2, background: 'var(--c-line2)', margin: '0 2px', flex: 'none' }} />}
                  <span aria-hidden="true" className="c-num" style={DIGITO}>
                    {n}
                  </span>
                </span>
              ))}
            </p>
          </div>
          <button type="button" className="c-icobtn" aria-label={`Copiar o código ${codigoBonito(s.codigo)}`} onClick={copiar}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V6a2 2 0 0 1 2-2h9" />
            </svg>
          </button>
        </div>
      </section>

      {/* lobby: quem já entrou + bônus de treinar junto + convite */}
      <section className="c-card" aria-label="Quem já entrou na sala" style={{ gap: 14 }}>
        <div className="c-row c-sb" style={{ gap: 8 }}>
          <h2 className="c-d c-h3" style={{ flex: 'none' }}>
            Quem já entrou
          </h2>
          {/* com texto grande o resumo quebra à direita, com a bolinha presa na primeira linha */}
          <span className="c-xs c-b c-tl" style={{ textAlign: 'right', minWidth: 0 }}>
            <i className="c-dot live" style={{ marginRight: 6, verticalAlign: '-0.05em' }} />
            {presentes.length} na sala{resumoSala ? ` · ${resumoSala}` : ''}
          </span>
        </div>
        <div ref={grade} className="c-g4" style={{ gap: 4, alignItems: 'start', rowGap: 12 }}>
          {lista.map((x) => {
            const sub = x.eu ? subEu : x.presente ? (chegouAgora.includes(x.person.id) ? 'entrou agora' : (x.status ?? g(x.person, 'pronto', 'pronta'))) : x.convidado ? g(x.person, 'convidado', 'convidada') : (x.status ?? 'confirmou')
            const destaque = !x.eu && x.presente && chegouAgora.includes(x.person.id)
            const corpo = (
              <>
                <span style={{ position: 'relative', display: 'flex', marginBottom: 4, opacity: x.presente || x.eu ? 1 : 0.55 }}>
                  <img className={x.eu ? 'c-av l me' : 'c-av l g'} src={x.person.foto} alt={x.eu ? 'Você' : x.person.nome} />
                  {(x.presente || x.eu) && (
                    <span style={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: '50%', background: 'var(--c-live)', border: '2px solid var(--c-card)', color: 'var(--c-grp-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{CHECK}</span>
                  )}
                </span>
                <span className="c-sm c-b">{x.eu ? 'Você' : x.person.nome}</span>
                {/* o status escrito numa linha só (como no desenho) quando cabe sem encostar no vizinho;
                    se encostar, quebra em duas (useUmaLinha mede o texto de verdade) */}
                <span data-sub={x.person.id} className={destaque ? 'c-xs c-b c-tl' : x.statusTipo === 'cheguei' ? 'c-xs c-tl' : 'c-xs c-mute'} style={{ textAlign: 'center', lineHeight: 1.25, whiteSpace: umaLinha[x.person.id] ? 'nowrap' : undefined }}>
                  {sub}
                </span>
              </>
            )
            return x.eu ? (
              <button key={x.person.id} type="button" className="c-col c-ctr" aria-label={`Você: ${sub}. Mudar seu status`} onClick={() => setFolha('status')} style={{ gap: 2, border: 0, padding: 0, background: 'none', color: 'inherit', cursor: 'pointer', font: 'inherit' }}>
                {corpo}
              </button>
            ) : (
              <div key={x.person.id} className="c-col c-ctr" style={{ gap: 2 }}>
                {corpo}
              </div>
            )
          })}
          <button type="button" className="c-col c-ctr" aria-label="Chamar mais alguém pro treino" onClick={() => setFolha('convidar')} style={{ gap: 2, border: 0, padding: 0, background: 'none', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
            <span style={{ width: 58, height: 58, marginBottom: 4, borderRadius: '50%', border: '2px dashed var(--c-line2)', background: 'var(--c-sel-soft)', color: 'var(--c-sel-t)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span className="c-sm c-b c-mute">Convidar</span>
            <span className="c-xs c-mute">mais alguém</span>
          </button>
        </div>

        {/* bônus de treinar junto: liga com 2 ou mais no mesmo lugar */}
        {!zen && (
          <div className="c-row" style={{ gap: 12, padding: '8px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
            <span className="c-lico g" style={{ width: 38, height: 38 }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="8" r="3" />
                <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
                <circle cx="17" cy="9" r="2.5" />
                <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
              </svg>
            </span>
            <div className="c-col c-f1" style={{ gap: 2 }}>
              {presentes.length >= 2 ? (
                <span className="c-b">
                  Bônus junto ligado{completo ? (
                    <>
                      : <span className="c-ta">+{XP.junto} XP</span> cada
                    </>
                  ) : null}
                </span>
              ) : (
                <span className="c-b">Bônus junto liga com 2 ou mais na sala</span>
              )}
              <span className="c-xs c-mute">Mesmo lugar, juntos em 70% do treino</span>
            </div>
          </div>
        )}

        <div className="c-col" style={{ gap: 6 }}>
          <button
            type="button"
            className="c-btn sec in"
            id="convite"
            onClick={() => (abrirWhatsApp(textoConvite(s, origin, me.nome)) ? toast('Convite aberto no WhatsApp') : toast(`Não deu pra abrir o WhatsApp. Código: ${codigoBonito(s.codigo)}`))}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20l1.3-3.8A8 8 0 1 1 8.2 19z" />
              <path d="M9.2 8.8c.2 2.9 2.6 5.3 5.5 5.6l1.1-1.3-1.8-.9-.8.7a3.8 3.8 0 0 1-1.8-1.8l.7-.8-.9-1.8z" />
            </svg>
            Convidar pelo WhatsApp
          </button>
          <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
            {completo ? (
              <>
                Amigo que estreia pelo seu convite: <b className="c-ta">+{XP.convite} XP</b> pra você
              </>
            ) : (
              'Chama quem ainda não treina: estrear junto é mais fácil'
            )}
          </p>
        </div>
      </section>

      {/* ajustes da sessão: valem pra sala toda. Os dados da SUA tela ficam em "Dados na tela" */}
      <div className="c-sec">
        <h2 className="c-st">Ajustes da sessão</h2>
        <Link className="c-lk" href={R.telaTreino}>
          Dados na tela
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
      <div className="c-col" style={{ gap: 8 }}>
        <div className="c-list" role="group" aria-label="Ajustes da sessão: valem pra todo mundo da sala">
          <button type="button" className="c-li" onClick={() => setFolha('quemVe')}>
            <span className="c-lico">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">Quem vê a sala</span>
              <span className="c-xs c-mute">{s.quemVe === 'amigos' ? 'Amigos também' : grupo ? `Só ${artigo(grupo.nome)} ${grupo.nome}` : 'Só quem tiver o código'}</span>
            </span>
            <Chev />
          </button>
          <button type="button" className="c-li" onClick={() => setFolha('voz')}>
            {vozPessoa ? (
              <span style={{ position: 'relative', display: 'flex', flex: 'none' }}>
                <img className="c-av" src={vozPessoa.foto} alt="" />
                <span style={{ position: 'absolute', right: -4, bottom: -3, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', border: '2px solid var(--c-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 5L6 9H3v6h3l5 4z" />
                    <path d="M16 9a4 4 0 0 1 0 6" />
                  </svg>
                </span>
              </span>
            ) : (
              <span className="c-lico">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H3v6h3l5 4z" />
                  <path d="M22 9l-6 6M16 9l6 6" />
                </svg>
              </span>
            )}
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">Aviso por voz: {vozPessoa ? vozPessoa.nome : 'desligado'}</span>
              <span className="c-xs c-mute">{vozPessoa ? `${freq}, fala km juntos e tempo` : 'Ninguém fala durante o treino'}</span>
            </span>
            <Chev />
          </button>
          <button type="button" className="c-li" onClick={() => setFolha('aparece')}>
            <span className="c-lico">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <path d="M3 10h18M9 10v10" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">Aparece pra todos</span>
              <span className="c-xs c-mute">{apareceParaTodos(s)}</span>
            </span>
            <Chev />
          </button>
        </div>
        <Nota>Ritmo, cada um vê o seu. Localização ao vivo só pra quem tá na sala.</Nota>
      </div>

      {/* camada de jogo (modo Completo): quanto esse treino vale, com o bônus junto dentro da conta */}
      {completo && prev.total > 0 && (
        <section className="c-card hi" aria-label={`Quanto ${oque} vale`} style={{ gap: 12 }}>
          <div className="c-row c-sb" style={{ gap: 10 }}>
            <div className="c-col" style={{ gap: 2 }}>
              <span className="c-lbl">Cada um ganha</span>
              <span className="c-sm c-mute">{fraseValor}</span>
            </div>
            <span className="c-xptag">+{prev.total} XP</span>
          </div>
          <div className={prev.linhas.length >= 4 ? 'c-g4' : prev.linhas.length === 3 ? 'c-g3' : 'c-g2'} style={{ gap: 6 }}>
            {prev.linhas.map((l) => (
              <div key={l.tipo + l.label} className="c-col c-ctr" style={{ gap: 4, justifyContent: 'flex-start', padding: '8px 2px 7px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                <b className="c-num c-ta" style={{ fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
                  +{l.xp}
                </b>
                <span className="c-xs c-mute" style={{ lineHeight: 1.2 }}>
                  {rotuloLinha(l.tipo, l.label)}
                </span>
              </div>
            ))}
          </div>
          <div className="c-row" style={{ gap: 12 }}>
            <Hexa n={info.lp.nivel} s={58} label={`Passe da temporada: nível ${info.lp.nivel} de 50`} />
            <div className="c-col c-f1" style={{ gap: 7 }}>
              <div className="c-row c-sb" style={{ gap: 8, alignItems: 'baseline' }}>
                <span className="c-d c-h3">Passe · Nível {info.lp.nivel}</span>
                <span className="c-xs c-tn">
                  <b>{info.lp.feito}</b>
                  <span className="c-mute"> / {info.lp.total} XP</span>
                </span>
              </div>
              <LinhaXP
                feito={info.lp.feito}
                total={info.lp.total}
                ganho={prev.total}
                proximo={info.proximoNivel}
                label={`Passe: ${info.lp.feito} de ${info.lp.total} XP no nível ${info.lp.nivel}, faltam ${info.lp.faltam} pro ${info.lp.nivel + 1}. ${oque[0].toUpperCase() + oque.slice(1)} de hoje soma ${prev.total}${prev.sobeNivel ? ` e passa pro nível ${prev.nivelDepois}` : ''}`}
              />
            </div>
          </div>
          {prev.sobeNivel && (
            <p className="c-sm c-mute" style={{ marginTop: -4 }}>
              {oque[0].toUpperCase() + oque.slice(1)} te leva pro{' '}
              <b className="c-ta" style={{ whiteSpace: 'nowrap' }}>
                nível {prev.nivelDepois} · {info.nomeDepois}
              </b>
            </p>
          )}
          <RodapePremio db={db} />
        </section>
      )}
      {leve && <DicaModoCompleto total={prev.total} oque={oque} />}

      {/* ação: começa a sessão no celular de todo mundo */}
      <div className="c-col c-mta" style={{ gap: 8 }}>
        <button type="button" className="c-btn xl" onClick={comecar} style={XL_QUEBRA}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z" />
          </svg>
          {rolandoAqui ? 'Voltar pro treino' : aoVivo ? 'Entrar no treino' : 'Começar pra todos'}
        </button>
        {comMapa && !rolandoAqui && (
          <div className="c-row c-ctr c-wrap" style={{ gap: '0 6px', marginTop: -4 }}>
            <span className="c-sm c-mute">Prefere ir só?</span>
            <Link className="c-lk" href={`${R.aoVivo}?sozinho=1&mod=${s.modalidade}`}>
              {`Treinar ${gEu(db, 'sozinho', 'sozinha')}`}
            </Link>
            {!zen && (sozinhoPrev.total > 0 || temDesafio) && (
              <span className="c-sm c-mute">
                ·{completo && sozinhoPrev.total > 0 ? ` +${sozinhoPrev.total}` : ''}
                {temDesafio ? `${completo && sozinhoPrev.total > 0 ? ' e' : ''} conta pro desafio` : ''}
              </span>
            )}
          </div>
        )}
      </div>

      <SheetConvidar open={folha === 'convidar'} onClose={() => setFolha(null)} s={s} origin={origin} />
      <SheetQuemVe open={folha === 'quemVe'} onClose={() => setFolha(null)} s={s} />
      <SheetVoz open={folha === 'voz'} onClose={() => setFolha(null)} s={s} />
      <SheetAparece open={folha === 'aparece'} onClose={() => setFolha(null)} s={s} />
      <SheetStatus open={folha === 'status'} onClose={() => setFolha(null)} s={s} />
    </Screen>
  )
}

/**
 * Quais status de "Quem já entrou" ficam numa linha só: o texto pode passar um pouco da coluna (como
 * o "cheguei na praça" do desenho), mas nunca encostar no texto do vizinho. Mede com a fonte de
 * verdade (tema, tamanho do texto) e refaz quando a largura muda.
 */
function useUmaLinha(grade: RefObject<HTMLDivElement | null>) {
  const [mapa, setMapa] = useState<Record<string, boolean>>({})
  const ctx = useRef<CanvasRenderingContext2D | null>(null)
  const atual = useRef(mapa)
  atual.current = mapa
  useLayoutEffect(() => {
    const g = grade.current
    if (!g) return
    const medir = () => {
      const c = ctx.current ?? (ctx.current = document.createElement('canvas').getContext('2d'))
      if (!c) return
      const gap = parseFloat(getComputedStyle(g).columnGap) || 0
      const itens = Array.from(g.querySelectorAll<HTMLElement>('[data-sub]')).map((el) => {
        const cs = getComputedStyle(el)
        c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        const col = (el.parentElement ?? el).getBoundingClientRect()
        // e: quanto o texto passa da coluna de cada lado (negativo = sobra espaço)
        return { id: el.dataset.sub ?? '', e: (c.measureText(el.textContent ?? '').width - col.width) / 2, top: col.top, uma: true }
      })
      for (const x of itens) if (x.e > 14) x.uma = false
      const ef = (x: (typeof itens)[number]) => (x.uma ? x.e : 0)
      for (let i = 0; i + 1 < itens.length; i++) {
        const a = itens[i]
        const b = itens[i + 1]
        if (Math.abs(a.top - b.top) > 2) continue
        if (gap - ef(a) - ef(b) < 6) {
          const quebra = ef(a) >= ef(b) ? a : b
          quebra.uma = false
          if (quebra === b && gap - ef(a) - ef(b) < 6) a.uma = false
        }
      }
      const novo: Record<string, boolean> = {}
      for (const x of itens) novo[x.id] = x.uma
      const velho = atual.current
      if (Object.keys(novo).length !== Object.keys(velho).length || Object.keys(novo).some((k) => novo[k] !== velho[k])) setMapa(novo)
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(g)
    document.fonts?.ready.then(medir).catch(() => undefined)
    return () => ro.disconnect()
  })
  return mapa
}

// ───────────────────────────── sala nova ─────────────────────────────
function SalaNova() {
  const { db, update } = useDB()
  const router = useRouter()
  const toast = useToast()
  const { completo, leve, zen } = useModoJogo()
  const rolando = useRolando()
  const grupos = S.meusGrupos(db)
  const [mod, setMod] = useState<Modalidade>(MODS.includes(db.settings.modalidadeLembrada) ? db.settings.modalidadeLembrada : 'caminhada')
  const [grupoId, setGrupoId] = useState<string | null>(grupos[0]?.id ?? null)
  const lugares = useMemo(() => lugaresPara(db, mod), [db, mod])
  const [placeId, setPlaceId] = useState<string | null>(null)
  const lugar = lugares.find((p) => p.id === placeId) ?? lugares[0] ?? null
  const comMapa = mod === 'corrida' || mod === 'caminhada'
  const metas = mod === 'caminhada' ? [2, 3, 5] : [3, 5, 8]
  const [meta, setMeta] = useState<number | null>(null)
  const metaEf = comMapa ? (meta ?? (mod === 'corrida' ? 5 : 3)) : null
  const depois = maisTardeHoje(db)
  const sozinhoPrev = S.previsaoXP(db, null, true)

  const abrir = (sessionId?: string) => {
    let id = ''
    update((d) => {
      const s = sessionId ? openSession(d, { sessionId }) : openSession(d, { modalidade: mod, grupoId, placeId: lugar?.id ?? null, metaKm: metaEf })
      id = s.id
      if (!sessionId) d.settings.modalidadeLembrada = mod
    })
    toast('Sala aberta: mostra o QR pra quem vai junto')
    if (id) router.replace(`${R.treinar}?sala=${id}`)
  }

  return (
    <Screen nav={false} padTop={40}>
      <Cabecalho label="Treinar junto · sala nova" titulo="Abrir uma sala" />
      {rolando && <BannerRolando texto={`Treino ao vivo rolando · ${fmtTempo(rolando.seg)}`} href={rolando.sozinho ? `${R.aoVivo}?sozinho=1&mod=${rolando.modalidade}` : `${R.aoVivo}?sessao=${rolando.sessionId}`} />}
      <Modalidades
        valor={mod}
        onChange={(m) => {
          setMod(m)
          setPlaceId(null)
          setMeta(null)
        }}
      />

      {depois && (
        <section className="c-card" aria-label="Treino marcado pra mais tarde" style={{ gap: 10 }}>
          <div className="c-row" style={{ gap: 12 }}>
            <span className="c-lico g" style={{ width: 40, height: 40 }}>
              <ModIcon m={depois.modalidade} size={20} />
            </span>
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-lbl">Marcado pra hoje</span>
              <span className="c-b">
                {depois.titulo} · {horaCurta(depois.inicio)}
              </span>
              <span className="c-xs c-mute">{depois.localTexto || 'Sem lugar marcado'}</span>
            </div>
          </div>
          <button type="button" className="c-btn sec" onClick={() => abrir(depois.id)}>
            Abrir essa sala agora
          </button>
        </section>
      )}

      <section className="c-card" aria-label="Pra quem é a sala" style={{ gap: 12 }}>
        <span className="c-lbl">Pra quem é a sala</span>
        <div className="c-row c-wrap" role="radiogroup" aria-label="Grupo da sala" style={{ gap: 8 }}>
          {grupos.map((g) => (
            <button key={g.id} type="button" role="radio" aria-checked={grupoId === g.id} className={grupoId === g.id ? 'c-chip on' : 'c-chip'} onClick={() => setGrupoId(g.id)}>
              {g.nome}
            </button>
          ))}
          <button type="button" role="radio" aria-checked={grupoId === null} className={grupoId === null ? 'c-chip on' : 'c-chip'} onClick={() => setGrupoId(null)}>
            Só quem tiver o código
          </button>
        </div>
        <span className="c-lbl">Onde</span>
        {lugares.length ? (
          <div className="c-row c-wrap" role="radiogroup" aria-label="Lugar da sala" style={{ gap: 8 }}>
            {lugares.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={lugar?.id === p.id} className={lugar?.id === p.id ? 'c-chip on' : 'c-chip'} onClick={() => setPlaceId(p.id)}>
                {p.nome}
              </button>
            ))}
          </div>
        ) : (
          <p className="c-sm c-mute">Nenhum lugar da lista TB3 pra essa modalidade ainda.</p>
        )}
        {comMapa && (
          <>
            <span className="c-lbl">Meta do treino</span>
            <div className="c-row c-wrap" role="radiogroup" aria-label="Meta em km" style={{ gap: 8 }}>
              {metas.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={metaEf === m} className={metaEf === m ? 'c-chip on' : 'c-chip'} onClick={() => setMeta(m)}>
                  {m} km
                </button>
              ))}
            </div>
          </>
        )}
        <Nota>Quem é do grupo recebe o convite. Localização ao vivo só pra quem tá na sala.</Nota>
      </section>

      {leve && <DicaModoCompleto total={S.previsaoXP(db, null, false).total} oque={mod === 'corrida' ? 'essa corrida' : mod === 'caminhada' ? 'essa caminhada' : 'esse treino'} />}

      <div className="c-col c-mta" style={{ gap: 8 }}>
        <button type="button" className="c-btn xl" onClick={() => abrir()} style={XL_QUEBRA}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
            <path d="M14 14h2v2h-2zM20 14v2M14 20h2M18 18h2v2" />
          </svg>
          Abrir a sala
        </button>
        <div className="c-row c-ctr c-wrap" style={{ gap: '0 6px', marginTop: -4 }}>
          <span className="c-sm c-mute">Prefere ir só?</span>
          <Link className="c-lk" href={mod === 'academia' ? R.academia : mod === 'natacao' ? R.natacao : `${R.aoVivo}?sozinho=1&mod=${mod}`}>
            {`Treinar ${gEu(db, 'sozinho', 'sozinha')}`}
          </Link>
          {completo && sozinhoPrev.total > 0 && <span className="c-sm c-mute">· +{sozinhoPrev.total}</span>}
        </div>
        {!zen && (
          <Link className="c-lk" href={R.entrar} style={{ alignSelf: 'center' }}>
            Ou entra na sala de alguém
          </Link>
        )}
      </div>
    </Screen>
  )
}
