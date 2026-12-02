'use client'
// CAgenda · Marcar treino: a prévia do convite (o que o grupo recebe), modalidade, dia (os próximos
// 7, com o pontinho do que já tem), hora, lugar (lista TB3, com GPS), repetir, lembrete (quando e
// como) e quem vai, com Eu vou / Não dá que grava (economia rsvp). "Mandar convite" marca o
// treino (createSession) ou confirma o que já existe nesse horário e chama quem falta.
// ?grupo=<id> escolhe o grupo · ?sessao=<id> abre um treino marcado (Mudar) · ?dia=AAAA-MM-DD
import Link from 'next/link'
import { Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Avatar, BackButton, Icon, Screen, ScreenSkeleton, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP, addDias, createSession, diaBR, diaSemana, horaBR, horaCurta, iso, novoId, rsvp, DIAS_CURTOS, MESES } from '@/lib/economy'
import { distKm } from '@/data/geo'
import { R } from '@/lib/routes'
import type { Group, Modalidade, Person, Place, Session } from '@/lib/types'
import { DIAS_LONGOS, diaMes, doGrupo, meuRsvp, nomeDiaRel, nomeModalidade, proGrupo, quemTreinaNessaHora, sessoesDoGrupo } from '@/app/grupos/_lib/grupos'
import { useRsvp } from '@/app/grupos/_components/useRsvp'
import { Emblema } from '@/app/grupos/_components/ui'
import { COMOS, LEMBRETE_PADRAO, QUANDOS, ehPadrao, emQuantoTexto, lembreteMaisPerto, lembreteSalvo, salvarLembrete, ultimoLembrete, type Como, type Lembrete, type Quando } from './_lib/lembrete'
import { amigosParaChamar, fraseCurta, jaTemNoDia } from './_lib/agenda'
import { gEu } from '@/lib/pessoa'

const MODS: { id: Modalidade; nome: string; d: ReactNode; sw: number }[] = [
  { id: 'caminhada', nome: 'Caminhada', sw: 2, d: <><circle cx="13" cy="4" r="2" /><path d="M12.5 8L11 14l-3 7M11 14l3 3 1 4M12.5 8L9 10.5 8 13M12.5 8l2.5 3 2.5.5" /></> },
  { id: 'corrida', nome: 'Corrida', sw: 2, d: <><circle cx="14" cy="5" r="2" /><path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" /></> },
  { id: 'academia', nome: 'Academia', sw: 2.2, d: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" /> },
  { id: 'natacao', nome: 'Natação', sw: 2, d: <><circle cx="17" cy="6.5" r="2" /><path d="M5 13.5l4.5-4 3 2.5 3.5-2M2 18.5c1.7 0 1.7-1.2 3.3-1.2s1.7 1.2 3.4 1.2 1.6-1.2 3.3-1.2 1.7 1.2 3.3 1.2 1.7-1.2 3.4-1.2 1.6 1.2 3.3 1.2" /></> },
]
const HORAS = ['06:00', '12:00', '18:30', '20:00']
const FOTO: Record<string, { src: string; pos: string; alt: string }> = {
  academia: { src: '/fotos/academia.jpg', pos: '53% 18%', alt: 'Homem e mulher virando pneu juntos na academia' },
  corrida: { src: '/fotos/hero.jpg', pos: 'center 30%', alt: 'Três amigos correndo juntos ao amanhecer' },
  caminhada: { src: '/fotos/caminhada.jpg', pos: '60% 58%', alt: 'Duas pessoas caminhando num parque' },
  natacao: { src: '/fotos/movimento.jpg', pos: 'center 40%', alt: 'Movimento de treino em grupo' },
}
const LUGAR_PADRAO: Record<string, string> = { academia: 'academia-bairro', corrida: 'pacificador', caminhada: 'pacificador', natacao: 'raia-mansa' }
const horaTxt = (h: string) => {
  const [a, b] = h.split(':').map(Number)
  return b ? `${a}h${String(b).padStart(2, '0')}` : `${a}h`
}
const tipoLugarOk = (m: Modalidade, p: Place) => (m === 'natacao' ? p.tipo === 'piscina' && p.guardaVidas : m === 'academia' ? p.tipo === 'academia' : ['praca', 'parque', 'pista'].includes(p.tipo))

export default function AgendaPage() {
  return (
    <Suspense fallback={<ScreenSkeleton padTop={32} header="interna" />}>
      <MarcarTreino />
    </Suspense>
  )
}

function MarcarTreino() {
  const { db, update, ready } = useDB()
  const busca = useSearchParams()
  const router = useRouter()
  const toast = useToast()
  const responder = useRsvp()
  const { completo } = useModoJogo()
  const me = S.me(db)
  const meus = S.meusGrupos(db)
  const hj = S.hoje(db)

  // de onde vem: sessão (Mudar), grupo (?grupo) ou o grupo principal
  const sessParam = busca?.get('sessao') ?? null
  const s0 = sessParam ? db.sessions.find((s) => s.id === sessParam) : undefined
  const [grupoId, setGrupoId] = useState<string | null>(s0 ? s0.grupoId : (busca?.get('grupo') ?? meus[0]?.id ?? null))
  // só dá pra marcar treino de grupo em que você está
  const g: Group | undefined = grupoId && meus.some((x) => x.id === grupoId) ? S.grupo(db, grupoId) : undefined
  useEffect(() => {
    // só depois de carregar o estado do aparelho (o 1º render é o seed: grupo criado ou recém-aceito ainda não está lá)
    if (!ready) return
    if (grupoId && !meus.some((x) => x.id === grupoId)) setGrupoId(meus[0]?.id ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, db.meId, meus.length])
  const membros = g ? S.membros(db, g.id) : []
  const outros = membros.filter((p) => p.id !== db.meId)

  // o treino de partida: o pedido, ou o próximo do grupo que você ainda não respondeu
  // (fica fixo enquanto a pessoa mexe: responder "Eu vou" aqui não troca o treino da tela)
  const acharBase = () => s0 ?? (g ? sessoesDoGrupo(db, g.id, 8).find((s) => diaBR(s.inicio) > hj && meuRsvp(db, s.id) === null) : undefined)
  const [baseId, setBaseId] = useState<string | null>(() => acharBase()?.id ?? null)
  useEffect(() => {
    setBaseId(acharBase()?.id ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, grupoId, db.meId, hj, s0?.id, g?.id])
  const base: Session | undefined = baseId ? db.sessions.find((s) => s.id === baseId) : undefined
  const diaParam = busca?.get('dia')
  const dias = Array.from({ length: 7 }, (_, i) => addDias(hj, i))

  const inicial = () => {
    // grupo criado no app guarda os dias, a hora e as modalidades: o primeiro treino já vem com eles
    const gMods = (g?.modalidades as Modalidade[] | undefined)?.filter((x) => MODS.some((y) => y.id === x))
    const gHora = typeof g?.hora === 'string' ? (g.hora as string) : null
    const gDias = Array.isArray(g?.dias) ? (g.dias as string[]) : null
    const SIGLAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']
    const diaDoGrupo = gDias ? dias.slice(1).find((d) => gDias.includes(SIGLAS[diaSemana(d)])) : undefined
    const m: Modalidade = base ? base.modalidade : gMods?.length ? gMods[0] : (['caminhada', 'corrida', 'academia', 'natacao'] as Modalidade[]).includes(db.settings.modalidadeLembrada) ? db.settings.modalidadeLembrada : 'caminhada'
    const dia = diaParam && diaParam >= hj ? diaParam : base ? diaBR(base.inicio) : (diaDoGrupo ?? addDias(hj, 1))
    const lugar = base ? base.localTexto || db.places.find((p) => p.id === base.placeId)?.nome || '' : db.places.find((p) => p.id === LUGAR_PADRAO[m])?.nome ?? ''
    return { m, dia, hora: base ? horaBR(base.inicio) : (gHora ?? HORAS[0]), lugar, repetir: base ? base.repetir === 'semanal' : !!gDias?.length }
  }
  const [mod, setMod] = useState<Modalidade>(() => inicial().m)
  const [dia, setDia] = useState(() => inicial().dia)
  const [hora, setHora] = useState(() => inicial().hora)
  const [lugar, setLugar] = useState(() => inicial().lugar)
  const [repetir, setRepetir] = useState(() => inicial().repetir)
  const [outroHorario, setOutroHorario] = useState(false)
  const [extras, setExtras] = useState<string[]>([])
  const [maisGente, setMaisGente] = useState(false)
  const [trocarGrupo, setTrocarGrupo] = useState(false)
  const [gpsMsg, setGpsMsg] = useState('')
  const [lemb, setLemb] = useState<Lembrete>(() => (base ? lembreteSalvo(db, base.id) : null) ?? ultimoLembrete(db))

  // trocar de grupo (ou abrir outro treino) recomeça o formulário
  useEffect(() => {
    const x = inicial()
    setMod(x.m)
    setDia(x.dia)
    setHora(x.hora)
    setLugar(x.lugar)
    setRepetir(x.repetir)
    setExtras([])
    setLemb((base ? lembreteSalvo(db, base.id) : null) ?? ultimoLembrete(db))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, baseId, grupoId, db.meId, hj])

  const textoGrande = db.settings.texto === 'g' || db.settings.texto === 'xg'
  const place = db.places.find((p) => p.nome.toLowerCase() === lugar.trim().toLowerCase())
  const naLista = !!place?.listaTB3
  const lugarRuimNatacao = mod === 'natacao' && (!place || place.tipo !== 'piscina' || !place.guardaVidas)

  // já existe treino do grupo nesse dia, hora e modalidade? então é ele que a gente confirma
  const match = db.sessions.find(
    (s) => (g ? s.grupoId === g.id : !s.grupoId && s.criadorId === db.meId) && diaBR(s.inicio) === dia && horaBR(s.inicio) === hora && s.modalidade === mod && s.status !== 'cancelada' && s.status !== 'encerrada',
  )
  const conflito = !match && g ? db.sessions.find((s) => s.grupoId === g.id && diaBR(s.inicio) === dia && horaBR(s.inicio) === hora && s.status === 'agendada') : undefined
  const inicio = iso(dia, hora)
  const ds = diaSemana(dia)
  const nomeDia = DIAS_LONGOS[ds].toLowerCase()
  const repeteEm = [0, 7, 14].map((k) => diaMes(addDias(dia, k)).replace(' ', ' '))
  const repeteTxt = `${repeteEm[0].split(' ')[0]}, ${repeteEm[1].split(' ')[0]} e ${repeteEm[2]}`

  // quem vai
  const pessoasQuem: Person[] = g ? [...outros, ...(membros.some((p) => p.id === db.meId) ? [me] : [])] : [me]
  const rsvpDe = (id: string) => (match ? (db.sessionParticipants.find((p) => p.sessionId === match.id && p.personId === id)?.rsvp ?? null) : null)
  const meuR = match ? rsvpDe(db.meId) : null
  const confirmados = match ? pessoasQuem.filter((p) => rsvpDe(p.id) === 'vou').length : 1
  const outrosConf = outros.filter((p) => rsvpDe(p.id) === 'vou')
  const xpEuVou = match ? db.sessionParticipants.find((p) => p.sessionId === match.id && p.personId === db.meId)?.xpEuVou : false
  const turma = membros.length === 3 ? 'o trio' : membros.length === 2 ? 'a dupla' : 'o grupo'

  // lembrete
  const perto = lembreteMaisPerto(inicio, lemb)
  const custom = !ehPadrao(lemb)

  // o que já tem nos próximos 7 dias (pontinho)
  const jaTem = dias.map((d) => ({ dia: d, ...jaTemNoDia(db, d) }))
  const frases = jaTem.filter((x) => x.itens.length).map((x) => ({ quando: x.dia === hj ? 'Hoje' : DIAS_CURTOS[diaSemana(x.dia)], itens: x.itens }))
  // quem não é do grupo, de quem mais treina com você pra quem menos
  const amigosFora = amigosParaChamar(db, membros.map((m) => m.id))

  const quemHora = g ? quemTreinaNessaHora(db, outros.map((p) => p.id), hora) : []

  function escolherMod(m: Modalidade) {
    const antigoPadrao = db.places.find((p) => p.id === LUGAR_PADRAO[mod])?.nome
    setMod(m)
    if (!lugar || lugar === antigoPadrao || (place && !tipoLugarOk(m, place))) setLugar(db.places.find((p) => p.id === LUGAR_PADRAO[m])?.nome ?? '')
  }

  function usarGps() {
    if (!navigator.geolocation) {
      setGpsMsg('Esse aparelho não tem localização. Escolhe da lista.')
      return
    }
    setGpsMsg('Procurando o lugar da lista mais perto de você…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const aqui: [number, number] = [pos.coords.latitude, pos.coords.longitude]
        const op = db.places.filter((p) => p.listaTB3 && tipoLugarOk(mod, p)).map((p) => ({ p, km: distKm(aqui, p.pos) })).sort((a, b) => a.km - b.km)[0]
        if (!op) {
          setGpsMsg('Não achei lugar da lista pra essa modalidade.')
          return
        }
        setLugar(op.p.nome)
        setGpsMsg(`Mais perto de você: ${op.p.nome}, a ${op.km < 10 ? op.km.toFixed(1).replace('.', ',') : Math.round(op.km)} km. Sua localização não sai do celular.`)
      },
      () => setGpsMsg('Sem permissão de localização. Escolhe da lista.'),
      { timeout: 8000, maximumAge: 600000 },
    )
  }

  function padraoLembrete() {
    const antes = lemb
    setLemb(LEMBRETE_PADRAO)
    toast('Lembrete de volta ao padrão: 1 hora antes, com aviso', { undo: () => setLemb(antes) })
  }

  function mandar() {
    if (!lugar.trim()) {
      toast('Fala onde vai ser o treino.')
      document.getElementById('local')?.focus()
      return
    }
    if (iso(dia, hora) <= db.clock) {
      toast('Esse horário já passou. Escolhe outro.')
      return
    }
    let sid = ''
    let ganhou = 0
    const nomes = S.juntarNomes(db, [...outros.map((p) => p.id), ...extras])
    update((d) => {
      if (match) {
        sid = match.id
        const s = d.sessions.find((x) => x.id === sid)!
        s.repetir = repetir ? 'semanal' : 'nao'
        if (s.criadorId === d.meId) {
          s.placeId = place?.id ?? null
          s.localTexto = lugar.trim()
        }
        // chama quem ainda não respondeu (e quem você pôs a mais)
        for (const pid of [...outros.map((p) => p.id), ...extras]) {
          const sp = d.sessionParticipants.find((p) => p.sessionId === sid && p.personId === pid)
          if (sp?.rsvp) continue
          if (!sp) d.sessionParticipants.push({ id: `sp-${sid}-${pid}`, sessionId: sid, personId: pid, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null })
          if (!d.invites.some((i) => i.sessionId === sid && i.paraId === pid && i.deId === d.meId && i.status === 'pendente')) d.invites.push({ id: novoId(d, 'inv'), tipo: 'treino', grupoId: g?.id ?? null, sessionId: sid, deId: d.meId, paraId: pid, em: d.clock, status: 'pendente', texto: null })
        }
        const eu = d.sessionParticipants.find((p) => p.sessionId === sid && p.personId === d.meId)
        if (!eu || eu.rsvp === null || eu.rsvp === 'talvez') ganhou = rsvp(d, sid, 'vou').xp
      } else {
        const s = createSession(d, { grupoId: g?.id ?? null, modalidade: mod, titulo: `${nomeModalidade(mod)} das ${horaTxt(hora)}`, dia, hora, placeId: place?.id ?? null, localTexto: lugar.trim(), repetir: repetir ? 'semanal' : 'nao', convidados: extras, metaKm: mod === 'corrida' ? 5 : null, duracaoMin: mod === 'academia' ? 50 : mod === 'natacao' ? 45 : 40 })
        sid = s.id
        if (s.grupoId) {
          // quem marca, vai: o "Eu vou" do grupo (+10, 1 por dia e 3 por semana)
          const sp = d.sessionParticipants.find((p) => p.sessionId === sid && p.personId === d.meId)
          if (sp) sp.rsvp = null
          ganhou = rsvp(d, sid, 'vou').xp
        }
      }
      const s = d.sessions.find((x) => x.id === sid)!
      salvarLembrete(d, sid, lemb, {
        titulo: nomeModalidade(s.modalidade),
        inicio: s.inicio,
        href: g ? R.grupo(g.id) : `${R.agenda}/mes?dia=${dia}`,
        texto: g ? `${doGrupo(g).replace(/^d/, 'D')}. ${lugar.trim()}.` : lugar.trim(),
        sessionId: sid,
      })
      d.settings.modalidadeLembrada = mod
    })
    toast(
      <>
        {match ? 'Presença confirmada e convite mandado' : 'Treino marcado e convite mandado'}
        {nomes ? ` pra ${nomes}` : ''}
        {completo && ganhou ? (
          <>
            {' · '}
            <b className="c-ta">+{ganhou} XP</b>
          </>
        ) : null}
      </>,
    )
    router.push(g ? R.grupo(g.id) : `${R.agenda}/mes?dia=${dia}`)
  }

  const foto = FOTO[mod] ?? FOTO.caminhada
  const diaLongo = `${nomeDiaRel(db, dia)}, ${horaTxt(hora)}`
  const ariaPrevia = `Prévia do convite: ${nomeModalidade(mod).toLowerCase()} ${nomeDiaRel(db, dia).toLowerCase()}, ${diaMes(dia)}, às ${horaTxt(hora)}, ${lugar ? `em ${lugar}` : 'sem lugar ainda'}${repetir ? `, toda ${nomeDia}` : ''}`

  return (
    <Screen nav={db.settings.barra?.includes('agenda') ? 'agenda' : false} padTop={32}>
      {/* cabeçalho de tela interna: volta pro grupo */}
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={g ? R.grupo(g.id) : R.grupos} label={g ? `Voltar ${proGrupo(g)}` : 'Voltar pra Meus grupos'} />
        <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <button type="button" className="c-lbl c-row" onClick={() => setTrocarGrupo(true)} aria-label={`${g ? g.nome : 'Sem grupo'}. Trocar o grupo do treino`} style={{ gap: 4, background: 'none', border: 0, padding: '14px 8px 6px 0', margin: '-14px 0 -6px', cursor: 'pointer', alignSelf: 'flex-start' }}>
            {g ? g.nome : 'Treino com amigos'}
            {(meus.length > 1 || !g) && <Icon name="seta-baixo" size={13} strokeWidth={2.6} />}
          </button>
          <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
            Marcar treino
          </h1>
        </div>
        <Link className="c-icobtn sm" href={`${R.agenda}/mes?dia=${dia}`} aria-label="Ver a agenda do mês: treinos, encontros e aulas abertas" style={{ background: 'transparent' }}>
          <Icon name="calendario" size={22} />
        </Link>
      </div>

      {/* prévia do convite: é exatamente o que o grupo recebe (atualiza a cada escolha abaixo) */}
      <section className="c-card hi ph" aria-label={ariaPrevia}>
        <div className="c-photo" style={{ minHeight: 180, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, padding: '10px 12px 12px 16px', ['--c-photo-ov' as string]: 'linear-gradient(180deg, rgba(5,13,18,.5) 0%, rgba(5,13,18,.08) 30%, rgba(5,13,18,.62) 62%, rgba(5,13,18,.9) 100%)' } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto.src} alt={foto.alt} style={{ objectPosition: foto.pos }} />
          <div className="c-row c-sb" style={{ marginLeft: -2 }}>
            <span className="c-tag ov">Prévia do convite</span>
            <span className="c-stk" role="img" aria-label={g ? `${g.nome}: ${S.juntarNomes(db, membros.map((p) => p.id), false)}` : `Você${extras.length ? ` e ${S.juntarNomes(db, extras)}` : ''}`}>
              {(g ? outros : extras.map((id) => S.pessoa(db, id)!).filter(Boolean)).slice(0, 3).map((p) => (
                <Avatar key={p.id} person={p} size="s" ring="grupo" decorative />
              ))}
              <Avatar person={me} size="s" ring="eu" decorative style={{ borderColor: '#FFFFFF' }} />
            </span>
          </div>
          <div className="c-col" style={{ gap: 6 }}>
            <span className="c-xs c-b" style={{ color: '#FFFFFF' }}>
              {me.nome} chamou {g ? `${doGrupo(g).startsWith('da') ? 'a' : 'o'} ${g.nome}` : extras.length ? S.juntarNomes(db, extras) : 'pra treinar junto'}
            </span>
            <span className="c-d c-x" style={{ color: '#FFFFFF' }}>
              {diaLongo}
            </span>
            <div className="c-row c-wrap" style={{ gap: 6, marginTop: 2 }}>
              <span className="c-tag ov" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 600, gap: 5 }}>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  {MODS.find((x) => x.id === mod)?.d}
                </svg>
                {nomeModalidade(mod)}
              </span>
              <span className="c-tag ov" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 600, gap: 5 }}>
                <Icon name="agenda" size={14} strokeWidth={2.2} />
                {diaMes(dia)}
              </span>
              {lugar.trim() && (
                <span className="c-tag ov" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 600, gap: 5, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <Icon name="local" size={14} strokeWidth={2.2} />
                  {lugar.trim()}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* modalidade: as quatro do app, natação inclusa */}
      <section className="c-col" aria-label="Modalidade" style={{ gap: 8 }}>
        <span className="c-lbl">O que vai ser</span>
        <div className="c-g4" role="radiogroup" aria-label="Modalidade do treino" style={{ gap: 8 }}>
          {MODS.map((m) => {
            const on = mod === m.id
            return (
              <button
                key={m.id}
                type="button"
                className={`c-opt col${on ? ' on' : ''}`}
                role="radio"
                aria-checked={on}
                aria-label={m.id === 'natacao' ? 'Natação: só em piscina da lista TB3, com metros registrados e sem mapa' : undefined}
                onClick={() => escolherMod(m.id)}
                style={{ minHeight: 60, padding: '8px 0', fontSize: 'calc(12px * var(--c-fs))', position: 'relative', ...(on ? { background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' } : null) }}
              >
                {on && (
                  <span className="c-ck on" aria-hidden="true" style={{ position: 'absolute', top: -8, right: -7, boxShadow: '0 0 0 3px var(--c-bg)' }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  </span>
                )}
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={m.sw} strokeLinecap="round" strokeLinejoin="round">
                  {m.d}
                </svg>
                {m.nome}
              </button>
            )
          })}
        </div>
      </section>

      {/* dia: os próximos 7; o pontinho mostra o que já tem (grupo ou sozinho) */}
      <section className="c-col" aria-label="Dia" style={{ gap: 8 }}>
        <div className="c-row c-sb">
          <span className="c-lbl">Que dia</span>
          <span className="c-legend">
            <span>
              <i className="c-dot" />
              grupo
            </span>
            <span>
              <i className="c-dot s" />
              {gEu(db, 'sozinho', 'sozinha')}
            </span>
          </span>
        </div>
        <div className="c-g7" role="radiogroup" aria-label="Dia do treino" style={{ gap: 5 }}>
          {jaTem.map((x) => {
            const on = x.dia === dia
            const ehHoje = x.dia === hj
            const sigla = DIAS_CURTOS[diaSemana(x.dia)]
            const n = Number(x.dia.slice(8))
            const numTxt = n === 1 ? `1º de ${MESES[Number(x.dia.slice(5, 7)) - 1]}` : String(n)
            const temTxt = x.itens
              .map((i) => (i.tipo === 'evento' ? `${i.event?.tipo === 'encontro' ? 'o' : 'a'} ${fraseCurta(i, db)}${i.event?.cidade && i.event.cidade !== 'online' ? `, em ${i.event.cidade}` : ''}` : i.sozinho ? `você tem ${nomeModalidade(i.session!.modalidade).toLowerCase()} ${gEu(db, 'sozinho', 'sozinha')}` : `a ${fraseCurta(i, db)}${i.grupo ? ` ${doGrupo(i.grupo)}` : ''}`))
              .join(' e ')
            const label = `${ehHoje ? `Hoje, ${DIAS_LONGOS[diaSemana(x.dia)].toLowerCase()} ${numTxt}` : `${DIAS_LONGOS[diaSemana(x.dia)]}, ${numTxt}`}${temTxt ? `: ${temTxt.startsWith('você') ? temTxt : `já tem ${temTxt}`}` : ''}`
            return (
              <button
                key={x.dia}
                type="button"
                className={`c-opt col${on ? ' on' : ''}`}
                role="radio"
                aria-checked={on}
                aria-label={label}
                onClick={() => setDia(x.dia)}
                style={{ minHeight: 60, padding: '6px 0 12px', gap: 2, position: 'relative', ...(ehHoje && !on ? { borderColor: 'var(--c-text)' } : null), ...(on ? { background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' } : null) }}
              >
                <span className="c-lbl" style={on ? { color: 'inherit' } : ehHoje ? { color: 'var(--c-text)' } : undefined}>
                  {ehHoje ? 'Hoje' : sigla.charAt(0).toUpperCase() + sigla.slice(1)}
                </span>
                <span className="c-num" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>
                  {Number(x.dia.slice(8))}
                </span>
                {x.tipo && <i className={`c-dot${x.tipo === 'sozinho' ? ' s' : ''}`} aria-hidden="true" style={{ position: 'absolute', bottom: 4, left: '50%', marginLeft: -4, width: 8, height: 8 }} />}
              </button>
            )
          })}
        </div>
        {frases.length > 0 && (
          <div className="c-row" style={{ gap: 10, padding: '7px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
            <Icon name="treinar" size={18} strokeWidth={2} color="var(--c-grp-t)" />
            <span className="c-xs c-f1">
              {frases.map((f, k) => (
                <span key={k} style={{ display: 'inline-block' }}>
                  {f.quando},{' '}
                  {f.itens.map((i, j) => (
                    <span key={i.id}>
                      {j > 0 ? ' e ' : ''}
                      <b className={i.sozinho ? 'c-ts' : 'c-tg'}>{fraseCurta(i, db)}</b>
                    </span>
                  ))}
                  {k < frases.length - 1 ? ' · ' : ''}
                </span>
              ))}
            </span>
          </div>
        )}
      </section>

      {/* horário */}
      <section className="c-col" aria-label="Horário" style={{ gap: 8 }}>
        <div className="c-row c-sb" style={{ margin: '-14px 0 -12px' }}>
          <span className="c-lbl">Que horas</span>
          <button type="button" className="c-lk" aria-expanded={outroHorario} onClick={() => setOutroHorario(!outroHorario)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
            {outroHorario ? 'Fechar' : 'Outro horário'}
          </button>
        </div>
        <div className="c-g4" role="radiogroup" aria-label="Horário do treino" style={{ gap: 8 }}>
          {HORAS.map((h) => {
            const on = hora === h
            return (
              <button key={h} type="button" className={`c-opt${on ? ' on' : ''}`} role="radio" aria-checked={on} onClick={() => setHora(h)} style={{ minHeight: 48, ...(on ? { background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' } : null) }}>
                <span className="c-num" style={{ fontSize: 'calc(23px * var(--c-dz) * var(--c-fs))' }}>
                  {horaTxt(h)}
                </span>
              </button>
            )
          })}
        </div>
        {(outroHorario || !HORAS.includes(hora)) && (
          <label className={`c-opt${!HORAS.includes(hora) ? ' on' : ''}`} style={{ minHeight: 48, justifyContent: 'space-between', padding: '0 14px' }}>
            <span className="c-b">Outro horário</span>
            <input type="time" value={hora} step={300} onChange={(e) => e.target.value && setHora(e.target.value)} style={{ border: 0, background: 'transparent', color: 'inherit', font: 'inherit', fontWeight: 700 }} />
          </label>
        )}
        {g && (
          <div className="c-row c-xs c-mute" style={{ gap: 8 }}>
            {quemHora.length > 0 && (
              <span className="c-stk">
                {quemHora.map((id) => (
                  <Avatar key={id} person={id} size="xs" ring="grupo" decorative />
                ))}
              </span>
            )}
            <span>{quemHora.length ? `${S.juntarNomes(db, quemHora)} ${quemHora.length === 1 ? 'costuma' : 'costumam'} treinar nesse horário` : 'Ninguém do grupo costuma treinar nesse horário'}</span>
          </div>
        )}
        {conflito && (
          <p className="c-xs" role="status" style={{ color: 'var(--c-fire-t)' }}>
            Nesse horário o grupo já tem {nomeModalidade(conflito.modalidade).toLowerCase()}. Mandando, vira um treino a mais.
          </p>
        )}
      </section>

      {/* local */}
      <section className="c-field" aria-label="Local">
        <label className="c-lbl" htmlFor="local">
          Onde
        </label>
        <div style={{ position: 'relative' }}>
          <button type="button" onClick={usarGps} aria-label="Usar o lugar da lista mais perto de mim (GPS)" style={{ position: 'absolute', left: 2, top: 4, width: 44, height: 44, border: 0, background: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--c-sel-t)', zIndex: 1 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" />
              <circle cx="12" cy="9" r="2.5" />
            </svg>
          </button>
          <input className="c-in" id="local" type="text" list="lugares-tb3" value={lugar} onChange={(e) => setLugar(e.target.value)} aria-describedby="local-tb3" autoComplete="off" style={{ paddingLeft: 44, paddingRight: textoGrande ? 14 : 128, fontWeight: 500 }} />
          <datalist id="lugares-tb3">
            {db.places
              .filter((p) => p.listaTB3)
              .map((p) => (
                <option key={p.id} value={p.nome}>
                  {p.cidade}
                </option>
              ))}
          </datalist>
          {/* texto grande: o selo desce pra baixo do campo (o nome do lugar não fica cortado) */}
          <span className={`c-tag${naLista ? '' : ' lock'}`} id="local-tb3" style={textoGrande ? { marginTop: 8 } : { position: 'absolute', right: 12, top: 13 }}>
            {naLista ? <Icon name="check" size={13} strokeWidth={3} /> : <Icon name="info" size={13} strokeWidth={2.4} />}
            {naLista ? 'Na lista TB3' : 'Fora da lista'}
          </span>
        </div>
        <p className="c-row c-xs c-mute" style={{ gap: 6, alignItems: 'flex-start' }}>
          <Icon name="cadeado" size={14} strokeWidth={2.2} />
          <span>{lugarRuimNatacao ? 'Natação só em piscina da lista TB3, com guarda-vidas. Escolhe uma piscina da lista.' : naLista ? 'Na lista TB3, o treino conta. O endereço só o grupo vê.' : 'Fora da lista TB3 o treino pode não validar. Toca no alfinete pra achar o lugar da lista mais perto.'}</span>
        </p>
        {gpsMsg && (
          <p className="c-xs c-mute" role="status">
            {gpsMsg}
          </p>
        )}
      </section>

      {/* repetir */}
      <section className="c-card" aria-label="Repetir" style={{ padding: '4px 14px' }}>
        <div className="c-row" style={{ gap: 12, minHeight: 60 }}>
          <span className="c-lico g">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h16M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4" />
            </svg>
          </span>
          <span className="c-col c-f1">
            <span className="c-b">
              Repetir {ds === 0 || ds === 6 ? 'todo' : 'toda'} {nomeDia}
            </span>
            <span className="c-xs c-mute">
              {repetir ? (
                <>
                  <b className="c-tg">{repeteTxt}</b> e segue
                </>
              ) : (
                'Só nesse dia'
              )}
            </span>
          </span>
          <button type="button" className={`c-sw${repetir ? ' on' : ''}`} aria-pressed={repetir} aria-label={`Repetir ${ds === 0 || ds === 6 ? 'todo' : 'toda'} ${nomeDia}`} onClick={() => setRepetir(!repetir)} />
        </div>
      </section>

      {/* lembrete: o ponto de personalização desta tela (quando e como) */}
      <div className="c-sec">
        <span className="c-row" style={{ gap: 8 }}>
          <h2 className="c-st">Lembrete</h2>
          {custom && (
            <span className="c-custom" style={{ background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' }}>
              Personalizado
            </span>
          )}
        </span>
        {custom && (
          <button type="button" className="c-lk" aria-label="Voltar o lembrete ao padrão: 1 hora antes, com aviso" onClick={padraoLembrete} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
            <Icon name="voltar-padrao" size={15} strokeWidth={2.4} />
            Padrão
          </button>
        )}
      </div>
      <section className="c-card" aria-label="Lembrete" style={{ gap: 12, padding: '6px 14px 14px' }}>
        <div className="c-row" style={{ gap: 12, minHeight: 44, marginBottom: lemb.ligado ? -4 : 0 }}>
          <Icon name="sino" size={20} strokeWidth={2.2} color="var(--c-sel-t)" />
          <span className="c-b c-f1">Me lembrar deste treino</span>
          <button type="button" className={`c-sw${lemb.ligado ? ' on' : ''}`} aria-pressed={lemb.ligado} aria-label="Me lembrar deste treino" onClick={() => setLemb({ ...lemb, ligado: !lemb.ligado })} />
        </div>
        {lemb.ligado && (
          <>
            <div className="c-col" style={{ gap: 6 }}>
              <span className="c-lbl">Quando · dá pra marcar mais de um</span>
              <div className="c-g4" role="group" aria-label="Quando lembrar" style={{ gap: 6 }}>
                {QUANDOS.map((q) => {
                  const on = lemb.quando.includes(q.id)
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className={`c-opt col${on ? ' on' : ''}`}
                      aria-pressed={on}
                      onClick={() => {
                        const lista: Quando[] = on ? lemb.quando.filter((x) => x !== q.id) : [...lemb.quando, q.id]
                        setLemb({ ...lemb, quando: lista, ligado: lista.length ? lemb.ligado : false })
                      }}
                      style={{ minHeight: 52, padding: '6px 2px', gap: 1 }}
                    >
                      <span className="c-b">{q.titulo}</span>
                      <span className={on ? 'c-xs' : 'c-xs c-mute'}>{q.sub}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="c-col" style={{ gap: 6 }}>
              <span className="c-lbl">Como</span>
              <div className="c-g3" role="radiogroup" aria-label="Como lembrar" style={{ gap: 6 }}>
                {COMOS.map((c) => {
                  const on = lemb.como === c.id
                  return (
                    <button key={c.id} type="button" className={`c-opt${on ? ' on' : ''}`} role="radio" aria-checked={on} onClick={() => setLemb({ ...lemb, como: c.id as Como })} style={{ padding: '0 6px', gap: 6 }}>
                      <ComoIcone id={c.id} />
                      {c.nome}
                    </button>
                  )
                })}
              </div>
            </div>
            {perto && (
              <div className="c-col" style={{ gap: 6 }}>
                <span className="c-lbl">Assim chega, {perto.q === 'vespera' ? 'na véspera, ' : ''}às {horaCurta(perto.em)}</span>
                <div className="c-wall" role="img" aria-label={`Prévia do lembrete na tela de bloqueio: ${nomeModalidade(mod)} ${emQuantoTexto(perto.q, inicio)}. ${outrosConf.length ? `${S.juntarNomes(db, outrosConf.map((p) => p.id))} confirmaram.` : ''} Botões Tô indo e Não dá`} style={{ padding: 8, borderRadius: 'var(--c-r2)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/fotos/noite.jpg" alt="" style={{ opacity: 0.6, objectPosition: 'center 40%' }} />
                  <div className="c-lockact" style={{ gap: 4, padding: '9px 12px 2px', borderRadius: 16 }}>
                    <div className="c-row" style={{ gap: 8 }}>
                      <span className="c-appic c-scope t-petroleo a-laranja" aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 6, background: 'var(--c-frame)' }}>
                        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 48 48" fill="none">
                          <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" stroke="var(--c-text)" strokeWidth="6" strokeLinecap="round" opacity="0.3" />
                          <circle cx="12" cy="34" r="6" fill="var(--c-grp2)" />
                          <circle cx="24.5" cy="24" r="6" fill="var(--c-acc2)" />
                          <circle cx="37" cy="13.5" r="6.5" fill="var(--c-text)" />
                        </svg>
                      </span>
                      <span className="c-xs c-mute c-f1">TB3 Move Junto</span>
                      <span className="c-xs c-mute">{horaCurta(perto.em)}</span>
                    </div>
                    <div className="c-row" style={{ gap: 10 }}>
                      <span className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
                        <span className="c-sm c-b">
                          {nomeModalidade(mod)} {emQuantoTexto(perto.q, inicio)}
                        </span>
                        <span className="c-xs c-mute">
                          {outrosConf.length ? `${S.juntarNomes(db, outrosConf.map((p) => p.id))} ${outrosConf.length === 1 ? 'confirmou' : 'confirmaram'}. ` : g ? `${g.nome}. ` : ''}Bora, {me.nome}?
                        </span>
                      </span>
                      {outrosConf.length > 0 && (
                        <span className="c-stk">
                          {outrosConf.slice(0, 3).map((p) => (
                            <Avatar key={p.id} person={p} size="s" ring="nenhum" decorative style={{ borderColor: '#FFFFFF' }} />
                          ))}
                        </span>
                      )}
                    </div>
                    <div className="c-row c-sm c-b" style={{ gap: 22, minHeight: 28 }}>
                      Tô indo<span>Não dá</span>
                    </div>
                  </div>
                </div>
                <p className="c-xs c-mute">{g && outros.length ? `${S.juntarNomes(db, outros.map((p) => p.id))} também ${outros.length === 1 ? 'recebe' : 'recebem'}, do jeito de cada um.` : 'Chega no seu celular, do jeito que você escolheu.'}</p>
              </div>
            )}
          </>
        )}
      </section>

      {/* quem vai: presença do grupo + XP de confirmar (modo Completo) */}
      <div className="c-sec">
        <h2 className="c-st">Quem vai</h2>
        <span className="c-sm c-b c-tg">
          {confirmados} de {pessoasQuem.length + extras.filter((id) => !pessoasQuem.some((p) => p.id === id)).length} {confirmados === 1 ? 'confirmou' : 'confirmaram'}
        </span>
      </div>
      <section className="c-card" aria-label="Quem vai" style={{ gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(4, Math.max(3, pessoasQuem.length))}, minmax(0, 1fr))`, gap: 8 }}>
          {pessoasQuem.map((p) => {
            const eu = p.id === db.meId
            const r = match ? rsvpDe(p.id) : eu ? 'vou' : null
            return (
              <div key={p.id} className="c-col c-ctr" style={{ gap: 3, justifyContent: 'flex-start', minWidth: 0 }}>
                <span style={{ position: 'relative', display: 'block' }}>
                  <Avatar person={p} size="m" ring={eu ? 'eu' : 'grupo'} alt={eu ? `Você, ${p.nome}` : p.nome} style={eu && r !== 'vou' ? { borderStyle: 'dashed', padding: 3 } : undefined} />
                  <span
                    aria-hidden="true"
                    style={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: '50%', background: r === 'vou' ? 'var(--c-grp)' : 'var(--c-card2)', color: r === 'vou' ? 'var(--c-grp-ink)' : 'var(--c-text)', border: '2px solid var(--c-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}
                  >
                    {r === 'vou' ? (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12l5 5 9-10" />
                      </svg>
                    ) : r === 'nao' ? (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    ) : match ? (
                      '?'
                    ) : (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                      </svg>
                    )}
                  </span>
                </span>
                <span className="c-b" style={{ marginTop: 4 }}>
                  {eu ? 'Você' : p.nome}
                </span>
                <span className={`c-xs c-b${r === 'vou' ? ' c-tg' : ''}`} style={r === 'nao' ? { color: 'var(--c-mute)' } : undefined}>
                  {r === 'vou' ? (eu && !match ? 'Você marca' : 'Confirmou') : r === 'nao' ? 'Não vai' : match ? 'Falta responder' : 'Recebe o convite'}
                </span>
              </div>
            )
          })}
        </div>
        <div className="c-steps" role="img" aria-label={`${confirmados} de ${pessoasQuem.length} confirmados`} style={{ marginTop: -2 }}>
          {pessoasQuem.map((p, i) => (
            <i key={p.id} className={i < confirmados ? undefined : 'nx'} />
          ))}
        </div>

        {match && (
          <div className="c-col" style={{ gap: 10 }}>
            <div className="c-row c-sb" style={{ gap: 10 }}>
              <span className="c-b">
                {meuR === 'vou' ? `Você vai. ${confirmados === pessoasQuem.length ? `Fechou ${turma}!` : 'Agora é chamar quem falta.'}` : meuR === 'nao' ? 'Você disse que dessa vez não dá' : outrosConf.length === outros.length && outros.length ? `Falta só você pra fechar ${turma}` : 'Responde aí: o grupo conta com você'}
              </span>
              {completo && !xpEuVou && match.grupoId && meuR !== 'nao' && <span className="c-xptag">+{XP.euVou} XP</span>}
            </div>
            {completo && match.grupoId ? (
              <p className="c-xs c-mute" style={{ marginTop: -6 }}>
                Confirmar dá <b style={{ color: 'var(--c-text)' }}>+{XP.euVou} XP</b>. No dia: treino <b style={{ color: 'var(--c-text)' }}>+{XP.treino}</b> e junto <b style={{ color: 'var(--c-text)' }}>+{XP.junto}</b>.
              </p>
            ) : (
              <p className="c-xs c-mute" style={{ marginTop: -6 }}>
                Sua resposta chega na hora pra quem vai.
              </p>
            )}
            <div className="c-g2">
              <button type="button" className={`c-btn sm in ${meuR === 'vou' ? 'ln' : 'sec'}`} aria-pressed={meuR === 'vou'} onClick={() => responder(match.id, 'vou')} style={{ gap: 8 }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
                Eu vou
              </button>
              <button type="button" className={`c-btn sm in ${meuR === 'nao' ? 'ln' : 'sec'}`} aria-pressed={meuR === 'nao'} onClick={() => responder(match.id, 'nao')} style={{ gap: 8 }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
                Não dá
              </button>
            </div>
          </div>
        )}
        {!match && (
          <p className="c-xs c-mute">
            Quem marca já vai junto{completo && g ? <> (o “Eu vou” vale <b style={{ color: 'var(--c-text)' }}>+{XP.euVou} XP</b>)</> : null}. {outros.length ? `${S.juntarNomes(db, outros.map((p) => p.id))} ${outros.length === 1 ? 'recebe' : 'recebem'} o convite e ${outros.length === 1 ? 'responde' : 'respondem'} com Eu vou ou Não dá.` : ''}
          </p>
        )}

        <button type="button" className="c-row" onClick={() => setMaisGente(true)} style={{ width: '100%', gap: 12, minHeight: 52, border: 0, borderTop: 'var(--c-bw) solid var(--c-div)', background: 'none', padding: '10px 0 0', marginBottom: -8, color: 'var(--c-text)', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
          <span style={{ width: 40, height: 40, flex: 'none', borderRadius: '50%', border: '2px dashed var(--c-line2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--c-sel-t)' }}>
            <Icon name="mais" size={18} strokeWidth={2.4} />
          </span>
          <span className="c-col c-f1" style={{ gap: 3, minWidth: 0 }}>
            <span className="c-b">Chamar mais alguém</span>
            <span className="c-row c-xs c-mute" style={{ gap: 6 }}>
              <span className="c-stk">
                {(extras.length ? extras : amigosFora.map((p) => p.id)).slice(0, 3).map((id) => (
                  <Avatar key={id} person={id} size="xs" ring="nenhum" decorative />
                ))}
              </span>
              {extras.length ? `${S.juntarNomes(db, extras)} ${extras.length === 1 ? 'vai receber' : 'vão receber'}` : S.juntarNomes(db, amigosFora.slice(0, 3).map((p) => p.id))}
            </span>
          </span>
          <Icon name="seta-dir" size={18} className="c-chev" />
        </button>
      </section>

      {/* ação principal */}
      <div className="c-col c-mta" style={{ gap: 8 }}>
        <button type="button" className="c-btn xl" onClick={mandar}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
          Mandar convite
        </button>
        <p className="c-sm c-mute" style={{ textAlign: 'center' }}>
          {outros.length || extras.length ? `${S.juntarNomes(db, [...outros.map((p) => p.id), ...extras])} ${outros.length + extras.length === 1 ? 'recebe' : 'recebem'} na hora. Dá pra mudar depois.` : 'Fica na sua agenda. Dá pra mudar depois.'}
        </p>
      </div>

      {/* chamar mais alguém (amigos de fora do grupo) */}
      <Sheet open={maisGente} onClose={() => setMaisGente(false)} eyebrow="Pra esse treino" title="Chamar mais alguém" footer={<button type="button" className="c-btn" onClick={() => setMaisGente(false)}>Pronto</button>}>
        <p className="c-sm c-mute">Quem você chamar recebe o convite só desse treino.</p>
        <div className="c-list">
          {amigosFora.map((p) => {
            const on = extras.includes(p.id)
            return (
              <button key={p.id} type="button" className="c-li" aria-pressed={on} onClick={() => setExtras(on ? extras.filter((x) => x !== p.id) : [...extras, p.id])} style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', font: 'inherit', textAlign: 'left', cursor: 'pointer', color: 'var(--c-text)' }}>
                <Avatar person={p} size="md" decorative />
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span className="c-b">{p.nome}</span>
                  <span className="c-xs c-mute">
                    {p.bairro}, {p.cidade}
                  </span>
                </span>
                <span className={`c-ck${on ? ' on' : ''}`} aria-hidden="true">
                  {on && <Icon name="check" size={12} strokeWidth={4} />}
                </span>
              </button>
            )
          })}
        </div>
      </Sheet>

      {/* trocar o grupo do treino */}
      <Sheet open={trocarGrupo} onClose={() => setTrocarGrupo(false)} eyebrow="Marcar treino" title="Com quem?">
        <div className="c-list" role="radiogroup" aria-label="Grupo do treino">
          {meus.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={x.id === grupoId} className="c-li" onClick={() => { setGrupoId(x.id); setTrocarGrupo(false); router.replace(`${R.agenda}?grupo=${x.id}`) }} style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', font: 'inherit', textAlign: 'left', cursor: 'pointer', color: 'var(--c-text)' }}>
              <Emblema g={x} size={40} icon={22} radius={12} border={false} label={false} />
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{x.nome}</span>
                <span className="c-xs c-mute">{x.agenda}</span>
              </span>
              <span className={`c-ck${x.id === grupoId ? ' on' : ''}`} aria-hidden="true">
                {x.id === grupoId && <Icon name="check" size={12} strokeWidth={4} />}
              </span>
            </button>
          ))}
          <button type="button" role="radio" aria-checked={grupoId === null} className="c-li" onClick={() => { setGrupoId(null); setTrocarGrupo(false); router.replace(`${R.agenda}?grupo=`) }} style={{ background: 'none', border: 0, font: 'inherit', textAlign: 'left', cursor: 'pointer', color: 'var(--c-text)' }}>
            <span className="c-lico" aria-hidden="true">
              <Icon name="perfil" size={20} />
            </span>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">Sem grupo</span>
              <span className="c-xs c-mute">Só você ou com quem você chamar</span>
            </span>
            <span className={`c-ck${grupoId === null ? ' on' : ''}`} aria-hidden="true">
              {grupoId === null && <Icon name="check" size={12} strokeWidth={4} />}
            </span>
          </button>
        </div>
      </Sheet>
    </Screen>
  )
}

function ComoIcone({ id }: { id: string }) {
  if (id === 'alarme')
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="13" r="7" />
        <path d="M12 10v3l2 2M5 4L2 7M19 4l3 3" />
      </svg>
    )
  if (id === 'vibrar')
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="8" y="4" width="8" height="16" rx="2" />
        <path d="M4 8v8M20 8v8" />
      </svg>
    )
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
    </svg>
  )
}
