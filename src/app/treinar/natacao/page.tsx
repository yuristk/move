'use client'
// CNatacao · /treinar/natacao — natação ao vivo: a piscina vista de cima (sem mapa, sem GPS), o
// cronômetro, check-in por QR na piscina da lista TB3 (com guarda-vidas), metros e voltas com o
// botão de volta, as séries do dia, quem nada junto (metros somados), o XP rolando (Completo),
// a trava de água, pausar e encerrar segurando 2 s (economia: finishWorkout → /treinar/resumo).
// ?sessao=<id> abre a sessão; ?checkin=<piscina> faz o check-in (QR da recepção lido pela câmera do celular).
import Link from 'next/link'
import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'next/navigation'
import { ScreenSkeleton, Screen, Sheet, useModoJogo } from '@/components'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { finishWorkout, fmtTempo, horaCurta, setPresenceStatus, validarTreino } from '@/lib/economy'
import type { Place } from '@/lib/types'
import { camposNatacao, type CampoNatacao } from '@/app/personalizar/tela-treino/_lib/campos'
import { useTreinoVivo, type Ctx } from '@/app/treinar/academia/_lib/useTreino'
import { addRecado, agoraSim, falaTempo, partesTempo, uma, xpDoTreino } from '@/app/treinar/academia/_lib/treino'
import { calar, falar, vibrar } from '@/app/treinar/academia/_lib/aparelho'
import { oa, pro } from '@/app/treinar/academia/_lib/texto'
import { Acabou, Cedo, IcoAjustes, IcoChama, IcoMinimizar, IcoPausa } from '@/app/treinar/academia/_components/comum'
import { CheckinSheet } from './_components/CheckinSheet'
import { megaQueFecha, metrosDe, minSeg, ondeNoPlano, piscinaDo, piscinaValida, planoDoDia, ritmo100, totalVoltas } from './_lib/natacao'
import { gEu } from '@/lib/pessoa'

const VALIDA_SEG = 20 * 60

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton header={false} padTop={52} cards={[280, 60, 200, 160]} />}>
      <Natacao />
    </Suspense>
  )
}

/** O que acontece sozinho na piscina: o fim do descanso e o aviso de que o treino já valida. */
function roteiroNatacao(c: Ctx) {
  const { t, db, seg, segTotal } = c
  const tt = db.settings.telaTreino
  if (t.descansoAte !== null && segTotal >= t.descansoAte) {
    t.descansoAte = null
    vibrar(db.settings.vibracao, [40, 30, 40])
    addRecado(t, { deId: 'sistema', texto: 'Descanso acabou: bora pra próxima volta.', em: segTotal, tipo: 'sistema' })
  }
  if (seg >= VALIDA_SEG && t.voltas > 0 && uma(t, 'valida')) {
    addRecado(t, { deId: 'sistema', texto: '20 min com metros registrados: o treino já conta.', em: segTotal, tipo: 'sistema' })
    if (tt.voz !== 'nenhuma') falar('Vinte minutos. O treino já conta. Boa!', tt.voz, tt.volume)
  }
}

function Natacao() {
  const v = useTreinoVivo('natacao', roteiroNatacao)
  const { completo, zen } = useModoJogo()
  const params = useSearchParams()
  const [folha, setFolha] = useState<'checkin' | 'fim' | null>(null)
  const [trava, setTrava] = useState(false)
  const [boaAte, setBoaAte] = useState(0)
  const [segurando, setSegurando] = useState(false)
  const hold = useRef<number | null>(null)
  const { db, t, seg, segTotal, sessao, grupo, juntos, toast, update, router } = v

  // check-in pelo link do QR da recepção (?checkin=raia-mansa)
  const pedidoCheckin = params.get('checkin')
  const temTreino = !!t
  useEffect(() => {
    if (!temTreino || !pedidoCheckin) return
    const p = db.places.find((x) => x.id === pedidoCheckin)
    if (p) fazerCheckin(p, true)
    router.replace(sessao ? `${R.natacao}?sessao=${sessao.id}` : R.natacao)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temTreino, pedidoCheckin])

  useEffect(() => () => (hold.current ? window.clearTimeout(hold.current) : undefined), [])

  if (!v.ready || !v.res) return <ScreenSkeleton header={false} padTop={52} cards={[280, 60, 200, 160]} />
  if (v.res.tipo === 'acabou') return <Acabou mod="natacao" sessao={v.res.sessao} />
  if (v.res.tipo === 'cedo') return <Cedo mod="natacao" sessao={v.res.sessao} />
  if (!t) return <ScreenSkeleton header={false} padTop={52} cards={[280, 60, 200, 160]} />

  const me = S.me(db)
  const pausado = !!t.pausadoEm
  const piscina = piscinaDo(db, t)
  const piscinaM = piscina?.piscinaM ?? 25
  const plano = planoDoDia(piscinaM)
  const total = totalVoltas(plano)
  const onde = ondeNoPlano(plano, t.voltas)
  const metros = t.voltas * piscinaM
  const aqui = juntos.filter((j) => j.aqui)
  const outrosAqui = aqui.filter((j) => !j.eu)
  const parceiro = outrosAqui[0] ?? null
  const somados = aqui.reduce((s, j) => s + metrosDe(j, segTotal, piscinaM, metros), 0)
  const xp = xpDoTreino(db, sessao, aqui.length)
  const mega = megaQueFecha(db)
  const campos = camposNatacao(db.settings)
  const agoraS = agoraSim(t, Date.now())
  const p = partesTempo(seg)
  const faltaValidar = Math.max(0, VALIDA_SEG - seg)
  const checkin = t.checkin
  const lugarCheckin = checkin ? db.places.find((x) => x.id === checkin.placeId) : null
  const nomeGrupo = grupo?.nome ?? null
  const praChamar = juntos.find((j) => !j.eu && !j.aqui && !j.chamado && j.person.modalidades.includes('natacao')) ?? juntos.find((j) => !j.eu && !j.aqui && !j.chamado) ?? null
  const chamadoPendente = juntos.find((j) => !j.eu && !j.aqui && j.chamado) ?? null
  const descansando = t.descansoAte !== null && t.descansoAte > segTotal
  const boaMandada = boaAte > Date.now()

  // a reação de quem nada junto (o balão em cima dela) e o aviso do sistema
  const recado = (() => {
    for (let i = t.recados.length - 1; i >= 0; i--) {
      const r = t.recados[i]
      if (r.em > segTotal) continue
      if (r.deId === me.id || r.deId === 'sistema' || r.tipo === 'sistema') continue
      return segTotal - r.em <= 8 ? r : null
    }
    return null
  })()
  const sistema = (() => {
    const r = [...t.recados].reverse().find((x) => x.em <= segTotal && x.tipo === 'sistema')
    return r && segTotal - r.em <= 8 ? r : null
  })()
  const quemRecado = recado ? juntos.find((j) => j.person.id === recado.deId && j.aqui) : null

  const valor = (c: CampoNatacao): { num: string; uni: string; rotulo: string; aria: string } => {
    switch (c) {
      case 'metros':
        return { num: String(metros), uni: ' m', rotulo: 'Metros', aria: `${metros} metros` }
      case 'voltas':
        return { num: String(t.voltas), uni: ` de ${total}`, rotulo: 'Voltas', aria: `${t.voltas} de ${total} voltas` }
      case 'ritmo100': {
        const r = ritmo100(seg, metros)
        return { num: r ?? '–:––', uni: '/100 m', rotulo: 'Ritmo médio', aria: r ? `ritmo médio de ${r} por 100 metros` : 'ritmo médio: ainda sem volta' }
      }
      case 'serie':
        return { num: String(onde.i + 1), uni: ` de ${plano.length}`, rotulo: 'Série', aria: `série ${onde.i + 1} de ${plano.length}` }
      case 'horario':
        return { num: horaCurta(agoraS), uni: '', rotulo: 'Horário', aria: `agora são ${horaCurta(agoraS)}` }
      case 'calorias': {
        const k = Math.round((seg / 60) * 8)
        return { num: String(k), uni: ' kcal', rotulo: 'Calorias', aria: `${k} quilocalorias, estimativa` }
      }
      case 'batimentos': {
        if (!db.settings.privacidade.saudeCelular) return { num: '–', uni: ' bpm', rotulo: 'Batimentos', aria: 'batimentos: ligue a Saúde do celular' }
        const bpm = Math.round(126 + 8 * Math.sin(seg / 41))
        return { num: pausado ? '–' : String(bpm), uni: ' bpm', rotulo: 'Batimentos', aria: `${bpm} batimentos por minuto` }
      }
    }
  }

  // ── ações ──
  function fazerCheckin(pl: Place, comoQR: boolean) {
    const x = v.ref.current
    if (!x) return
    if (!piscinaValida(pl)) {
      toast(`${pl.nome} não tá na lista TB3 com guarda-vidas: lá a natação não conta.`)
      return
    }
    x.checkin = { em: agoraSim(x, Date.now()), placeId: pl.id }
    x.placeId = pl.id
    v.salvar()
    setFolha(null)
    update((d) => setPresenceStatus(d, `na piscina · ${pl.nome}`, 'treinando'))
    toast(`Check-in${comoQR ? ' por QR' : ''} feito: ${pl.nome}`)
  }

  const maisVolta = () => {
    const x = v.ref.current
    if (!x) return
    const antes = ondeNoPlano(plano, x.voltas)
    x.voltas += 1
    const depois = ondeNoPlano(plano, x.voltas)
    x.descansoAte = !depois.acabou && antes.serie.descansoSeg ? segTotal + antes.serie.descansoSeg : null
    vibrar(db.settings.vibracao, 25)
    const tt = db.settings.telaTreino
    if (depois.acabou && !antes.acabou) {
      addRecado(x, { deId: 'sistema', texto: `Plano do dia feito: ${x.voltas * piscinaM} m!`, em: segTotal, tipo: 'sistema' })
      if (tt.voz !== 'nenhuma') falar(`Plano do dia feito. ${x.voltas * piscinaM} metros.`, tt.voz, tt.volume)
    } else if (depois.i !== antes.i) {
      addRecado(x, { deId: 'sistema', texto: `Série ${antes.i + 1} feita. Agora: ${depois.serie.nome.toLowerCase()}.`, em: segTotal, tipo: 'sistema' })
      if (tt.voz !== 'nenhuma') falar(`Série ${antes.i + 1} feita. Agora, ${depois.serie.nome}.`, tt.voz, tt.volume)
    }
    v.salvar()
  }
  const menosVolta = () => {
    const x = v.ref.current
    if (!x || x.voltas <= 0) return
    x.voltas -= 1
    x.descansoAte = null
    v.salvar()
    toast(`Tirei uma volta: ${x.voltas} ${x.voltas === 1 ? 'volta' : 'voltas'}`)
  }
  const mandarBoa = () => {
    if (!parceiro) return
    v.mandar('boa', 'Boa!', ['Boa, {eu}! Bora mais uma série.', 'Valeu! Tô na pernada.', 'Isso aí, ritmo bom!'])
    setBoaAte(Date.now() + 8000)
    toast(`Boa! enviado ${pro(parceiro.person)}`)
  }
  const alternarTrava = () => {
    setTrava((x) => !x)
    toast(trava ? 'Trava de água solta: todos os botões voltam a responder.' : 'Trava de água ligada: com a mão molhada, só o +1 volta responde.', { duration: 3500 })
  }

  const motivo = validarTreino(db, { modalidade: 'natacao', duracaoMin: Math.max(1, Math.round(seg / 60)), metros, placeId: checkin?.placeId ?? sessao?.placeId ?? null })

  const finalizar = (completar: boolean) => {
    const x = v.ref.current
    if (!x) return
    if (completar && seg < VALIDA_SEG) x.extraSeg += VALIDA_SEG - seg + 1
    if (completar && x.voltas === 0) x.voltas = Math.min(total, 8)
    const segFim = completar ? Math.max(seg, VALIDA_SEG + 1) : seg
    const duracaoMin = Math.max(1, Math.round(segFim / 60))
    const stFim = completar ? segTotal + Math.max(0, VALIDA_SEG - seg) : segTotal
    const voltas = x.voltas
    const presentes = juntos.filter((j) => !j.eu && j.aqui)
    update((d) => {
      finishWorkout(d, {
        modalidade: 'natacao',
        sessionId: x.sessionId,
        inicio: x.inicioSim,
        duracaoMin,
        metros: voltas * piscinaM,
        voltas,
        placeId: x.checkin?.placeId ?? undefined,
        comIds: presentes.map((j) => j.person.id),
        outros: presentes.map((j) => ({ personId: j.person.id, duracaoMin: Math.max(1, Math.round((stFim - j.desdeSeg) / 60)) })),
        paradas: x.pausas,
        titulo: `Natação · ${voltas * piscinaM} m`,
        foto: x.foto,
      })
      setPresenceStatus(d, null)
      for (const j of presentes) {
        const pp = d.people.find((y) => y.id === j.person.id)
        if (pp) pp.status = null
      }
      d.health.minutosHoje += duracaoMin
    })
    calar()
    v.encerrarLocal()
    router.push(R.resumo)
  }
  const tentarEncerrar = () => {
    if (motivo) setFolha('fim')
    else finalizar(false)
  }
  const comecarHold = () => {
    if (trava || hold.current) return
    setSegurando(true)
    vibrar(db.settings.vibracao, 15)
    hold.current = window.setTimeout(() => {
      hold.current = null
      setSegurando(false)
      vibrar(db.settings.vibracao, [30, 30, 60])
      tentarEncerrar()
    }, 2000)
  }
  const soltarHold = () => {
    if (hold.current) {
      window.clearTimeout(hold.current)
      hold.current = null
      if (segurando) toast('Segure 2 s pra encerrar (com a mão molhada, não fecha sem querer).')
    }
    setSegurando(false)
  }

  const travado: CSSProperties | undefined = trava ? { opacity: 0.45, pointerEvents: 'none' } : undefined
  const ariaTempo = `Tempo de treino: ${falaTempo(seg)}.${nomeGrupo && sessao?.grupoId ? ` Sessão do grupo ${nomeGrupo},` : ''} começou às ${horaCurta(t.inicioSim)}${pausado ? '. Pausado' : ''}`
  const cols = campos.map(valor)

  return (
    <Screen nav={false} label="Natação ao vivo" toastAcima={88} style={{ height: 'var(--app-h, 100dvh)' }}>
      {/* topo: a piscina vista de cima (sem mapa, sem GPS). A água é tingida com a cor do grupo do tema */}
      <section
        aria-label="Tempo de treino na piscina"
        style={{
          position: 'relative',
          flex: 'none',
          margin: '-52px -18px 0',
          padding: '40px 18px 12px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          borderRadius: '0 0 calc(var(--c-r) + 8px) calc(var(--c-r) + 8px)',
          borderBottom: 'var(--c-bw) solid var(--c-line)',
          background:
            'linear-gradient(180deg, color-mix(in srgb, var(--c-bg) 62%, transparent) 0%, transparent 34%, transparent 72%, color-mix(in srgb, var(--c-bg) 46%, transparent) 100%), linear-gradient(180deg, color-mix(in srgb, var(--c-grp) 22%, var(--c-bg)) 0%, color-mix(in srgb, var(--c-grp) 11%, var(--c-bg)) 100%)',
        }}
      >
        {/* as raias: cordas, a faixa do fundo com o T na ponta e a parede da virada; somem atrás do cronômetro */}
        <svg aria-hidden="true" width="390" height="280" viewBox="0 0 390 280" fill="none" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
          <defs>
            <linearGradient id="natFundo" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset=".2" stopColor="#FFFFFF" />
              <stop offset=".33" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset=".67" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset=".8" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#FFFFFF" />
            </linearGradient>
            <mask id="natMFundo" maskUnits="userSpaceOnUse" x="0" y="0" width="390" height="280">
              <rect width="390" height="280" fill="url(#natFundo)" />
            </mask>
          </defs>
          <g mask="url(#natMFundo)" style={{ stroke: 'var(--c-text)', opacity: 0.16 }} strokeLinecap="round">
            <path d="M40 119H338M40 182H338" strokeWidth="7" />
            <path d="M338 107v24M338 170v24M40 107v24M40 170v24" strokeWidth="5" />
          </g>
          <g mask="url(#natMFundo)" strokeWidth="4" strokeLinecap="round">
            <path d="M0 26H390M0 88H390M0 151H390M0 214H390" style={{ stroke: 'var(--c-grp)', opacity: 0.7 }} strokeDasharray="7 9" />
            <path d="M8 26H390M8 88H390M8 151H390M8 214H390" style={{ stroke: 'var(--c-text)', opacity: 0.36 }} strokeDasharray="7 9" />
          </g>
          <path d="M384 0V280" style={{ stroke: 'var(--c-text)', opacity: 0.16 }} strokeWidth="6" />
        </svg>

        <div className="c-row" style={{ position: 'relative', minHeight: 44, gap: 8 }}>
          <Link className="c-icobtn sm" href={R.inicio} aria-label="Minimizar, o treino continua rodando" style={{ background: 'color-mix(in srgb, var(--c-bg) 55%, transparent)', ...travado }}>
            <IcoMinimizar />
          </Link>
          <h1 className="c-live" style={{ height: 'auto', minHeight: 30, padding: '4px 12px', lineHeight: 1.15, background: 'color-mix(in srgb, var(--c-bg) 88%, transparent)' }}>
            <i style={pausado ? { animation: 'none', opacity: 0.5 } : undefined} />
            {pausado ? 'Natação pausada' : 'Natação ao vivo'}
          </h1>
          <button
            type="button"
            className="c-icobtn sm"
            aria-pressed={trava}
            aria-label={trava ? 'Trava de água ligada: toque pra soltar' : 'Trava de água: com a mão molhada, só o mais 1 volta responde'}
            onClick={alternarTrava}
            style={{ marginLeft: 'auto', ...(trava ? { background: 'var(--c-sel)', color: 'var(--c-sel-ink)', borderColor: 'var(--c-sel)' } : { background: 'color-mix(in srgb, var(--c-bg) 55%, transparent)' }) }}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3s6 6.4 6 10.8A6 6 0 0 1 6 13.8C6 9.4 12 3 12 3z" />
              <path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4" />
            </svg>
          </button>
          <Link className="c-icobtn sm" href={`${R.telaTreino}?mod=natacao`} aria-label="Editar os dados que aparecem na tela do treino" style={{ background: 'color-mix(in srgb, var(--c-bg) 55%, transparent)', ...travado }}>
            <IcoAjustes />
          </Link>
        </div>

        {/* número das raias e quem está em cada uma (o grupo se vê; nada de posição na água) */}
        <span className="c-xs c-b c-mute c-tn" aria-hidden="true" style={{ position: 'absolute', left: 16, top: 111 }}>
          3
        </span>
        <span className="c-xs c-b c-mute c-tn" aria-hidden="true" style={{ position: 'absolute', left: 16, top: 174 }}>
          4
        </span>
        <div role="img" aria-label={parceiro ? `Você na raia 3 e ${oa(parceiro.person)} na raia 4` : 'Você na raia 3'} style={{ position: 'absolute', right: 18, top: 103, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 31 }}>
          <span className="c-row" style={{ gap: 6 }}>
            <span className="c-xs c-b">Você</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="c-av s me" src={me.foto} alt="" style={{ width: 32, height: 32 }} />
          </span>
          {parceiro && (
            <span className="c-row" style={{ gap: 6 }}>
              <span className="c-xs c-b">{parceiro.person.nome}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="c-av s g" src={parceiro.person.foto} alt="" style={{ width: 32, height: 32 }} />
            </span>
          )}
        </div>

        <div className="c-col c-ctr" role="timer" aria-label={ariaTempo} style={{ position: 'relative', gap: 0, marginTop: 4, minHeight: 119 }}>
          <span className="c-lbl" style={{ color: 'var(--c-text)' }}>
            {pausado ? 'Pausado' : 'Tempo de treino'}
          </span>
          <span className="c-num" style={{ fontSize: `calc(${p.m.length > 2 ? 64 : 84}px * var(--c-dz) * min(var(--c-fs), 1.12))`, marginTop: 2, textShadow: '0 0 calc(60px * var(--c-glow) * (1 - var(--c-tilt))) color-mix(in srgb, var(--c-grp) 40%, transparent)', opacity: pausado ? 0.7 : 1 }}>
            {p.m}
            <span className="c-tg">:</span>
            {p.s}
          </span>
          <span className="c-sm c-mute" style={{ marginTop: 2 }}>
            Começou às {horaCurta(t.inicioSim)}
          </span>
        </div>

        <div className="c-row c-sb c-wrap c-xs" style={{ position: 'relative', gap: '4px 12px', marginTop: 8 }}>
          {checkin && lugarCheckin ? (
            <button type="button" className="c-row" aria-label={`Check-in por QR feito às ${horaCurta(checkin.em)} no ${lugarCheckin.nome}, piscina da lista TB3. Toque pra trocar`} onClick={() => setFolha('checkin')} style={{ gap: 6, border: 0, background: 'none', padding: '12px 0', margin: '-12px 0', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer', ...travado }}>
              <IcoQRCheck />
              <span>
                Check-in · <b>{lugarCheckin.nome}</b>
              </span>
            </button>
          ) : (
            <button type="button" className="c-lk" onClick={() => setFolha('checkin')} style={{ gap: 6, minHeight: 0, padding: '12px 0', margin: '-12px 0', fontSize: 'inherit', lineHeight: 'inherit', ...travado }}>
              <IcoQRCheck />
              Fazer check-in por QR
            </button>
          )}
          <span className="c-row" role="img" aria-label={piscina ? `${piscina.nome}: piscina de ${piscinaM} metros${piscina.guardaVidas ? ', com guarda-vidas de plantão' : ', sem guarda-vidas'}` : 'Piscina ainda não escolhida'} style={{ gap: 6 }}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="8.5" />
              <circle cx="12" cy="12" r="3.5" />
              <path d="M6 6l3.5 3.5M14.5 14.5L18 18M18 6l-3.5 3.5M9.5 14.5L6 18" />
            </svg>
            <span>
              {piscinaM}&nbsp;m · <span style={{ whiteSpace: 'nowrap' }}>{piscina?.guardaVidas ? 'guarda-vidas' : 'sem guarda-vidas'}</span>
            </span>
          </span>
        </div>
      </section>

      {/* os dados que a pessoa escolheu pra natação (CTelaTreino) */}
      <section aria-label="Seus números na piscina" style={{ display: 'grid', gridTemplateColumns: cols.map(() => 'auto').join(' var(--c-bw) '), justifyContent: 'space-between', columnGap: 6, padding: '0 2px', flex: 'none' }}>
        {cols.map((c, i) => [
          i > 0 && <i key={`d${i}`} aria-hidden="true" style={{ background: 'var(--c-div)' }} />,
          <div key={c.rotulo} className="c-col" style={{ gap: 4 }} aria-label={c.aria}>
            <span className="c-num" style={{ fontSize: 'calc(42px * var(--c-dz) * min(var(--c-fs), 1.12))' }}>
              {c.num}
              {c.uni && (
                <span className="c-mute" style={{ fontSize: '.44em' }}>
                  {c.uni}
                </span>
              )}
            </span>
            <span className="c-sm c-mute">{c.rotulo}</span>
          </div>,
        ])}
      </section>

      {/* meio: rola sozinho se o texto estiver grande; Pausar e Encerrar ficam sempre à vista */}
      <div className="c-col" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', gap: 'var(--c-gap)', margin: '0 -18px', padding: '0 18px 2px' }}>
        {sistema && (
          <p role="status" className="c-row c-sm" style={{ flex: 'none', gap: 8, padding: '8px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', border: 'var(--c-bw) solid var(--c-line)' }}>
            <i className="c-dot live" style={{ width: 8, height: 8, flex: 'none' }} />
            <span>{sistema.texto}</span>
          </p>
        )}

        {/* séries do dia + contador de voltas (o botão cheio da tela: na borda, com a mão molhada) */}
        <section className="c-card hi" aria-label="Séries de hoje" style={{ flex: 'none', gap: 12 }}>
          <div className="c-row c-sb c-wrap" style={{ alignItems: 'flex-end', gap: '6px 10px' }}>
            <div className="c-col" style={{ gap: 3 }}>
              <span className="c-lbl">{onde.acabou ? `Plano do dia · ${total * piscinaM} m` : `Série ${onde.i + 1} de ${plano.length} · ${onde.serie.estilo}`}</span>
              <h2 className="c-d c-h2">{onde.acabou ? (onde.extra ? `Plano feito · +${onde.extra} ${onde.extra === 1 ? 'volta' : 'voltas'}` : 'Plano feito!') : `Volta ${onde.feitasNaSerie + 1} de ${onde.serie.voltas}`}</h2>
            </div>
            <span className={descansando ? 'c-tag sel' : 'c-tag'} role={descansando ? 'timer' : undefined} style={{ marginBottom: 2 }}>
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 2M9 2h6" />
              </svg>
              {descansando ? `descanso ${fmtTempo(Math.ceil((t.descansoAte ?? 0) - segTotal))}` : onde.acabou ? 'voltas extras contam' : onde.serie.descansoSeg ? `descanso ${onde.serie.descansoSeg} s` : 'sem descanso'}
            </span>
          </div>

          {/* cada traço é uma volta, agrupadas por série */}
          <div
            role="img"
            aria-label={`Séries: ${plano.map((s, i) => (i < onde.i || onde.acabou ? `${s.nome.toLowerCase()} ${s.voltas} voltas feitas` : i === onde.i ? `${s.nome.toLowerCase()} ${onde.feitasNaSerie} de ${s.voltas} feitas` : `${s.nome.toLowerCase()} ${s.voltas} voltas a fazer`)).join(', ')}`}
            style={{ display: 'grid', gridTemplateColumns: plano.map((s, i) => (i === plano.length - 1 || (i === onde.i && !onde.acabou) ? `minmax(max-content, ${s.voltas}fr)` : `minmax(0, ${s.voltas}fr)`)).join(' '), gap: 8 }}
          >
            {plano.map((s, i) => {
              const feitas = i < onde.i || onde.acabou ? s.voltas : i === onde.i ? onde.feitasNaSerie : 0
              const agora = i === onde.i && !onde.acabou
              return (
                <div key={s.nome} className="c-col" style={{ gap: 6 }}>
                  <div className="c-steps" style={{ gap: 3 }}>
                    {Array.from({ length: s.voltas }, (_, k) => (k < feitas ? <i key={k} /> : <i key={k} className="nx" style={agora && k === feitas ? { borderColor: 'var(--c-sel)', background: 'var(--c-sel-soft)' } : undefined} />))}
                  </div>
                  <span className={agora ? 'c-xs c-b c-tsel' : 'c-xs c-mute'}>{agora ? `${s.nome} · agora` : s.nome}</span>
                </div>
              )
            })}
          </div>

          <div className="c-row" style={{ gap: 10 }}>
            <button type="button" className="c-btn sec ico" aria-label="Tirar uma volta, se contou a mais" onClick={menosVolta} disabled={t.voltas === 0} style={trava ? travado : t.voltas === 0 ? { opacity: 0.5 } : undefined}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M6 12h12" />
              </svg>
            </button>
            <button type="button" className="c-btn" aria-label={`Mais 1 volta, ${piscinaM} metros`} style={{ flex: 1 }} onClick={maisVolta}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              1 volta
              <span style={{ fontFamily: 'var(--c-font)', fontWeight: 600, fontSize: 'calc(13px * var(--c-fs))', letterSpacing: 0, textTransform: 'none' }}>{piscinaM} m</span>
            </button>
          </div>
        </section>

        {/* nadando junto + XP rolando (Completo) */}
        <section className="c-card" aria-label={parceiro ? `Nadando junto: ${aqui.length > 2 ? `${aqui.length} pessoas` : `você e ${oa(parceiro.person)}`}${nomeGrupo ? `, do grupo ${nomeGrupo}` : ''}, ${somados} metros somados.${completo ? ' XP deste treino' : ''}` : 'Quem nada com você'} style={{ flex: 'none', gap: 12, ...travado }}>
          {parceiro ? (
            <div className="c-row" style={{ gap: 12 }}>
              <div className="c-stk" style={{ flex: 'none', position: 'relative' }}>
                {aqui.slice(0, 3).map((j, i) => (
                  <span key={j.person.id} style={{ position: 'relative', display: 'flex', marginLeft: i ? -9 : 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={j.eu ? 'c-av me' : 'c-av g'} src={j.person.foto} alt={j.eu ? `Você, ${j.person.nome}` : j.person.nome} />
                    <i className="c-st-dot" />
                  </span>
                ))}
                {/* a reação que a pessoa mandou agora: a ponta do balão fica em cima dela */}
                {recado && quemRecado && (
                  <span role="status" aria-label={`${quemRecado.person.nome} mandou: ${recado.texto}`} style={{ position: 'absolute', zIndex: 2, bottom: 'calc(100% + 4px)', ...(recado.texto.length > 12 ? { left: Math.max(0, aqui.findIndex((j) => j.person.id === quemRecado.person.id)) * 31 + 4 } : { right: 0 }), padding: '5px 10px', borderRadius: recado.texto.length > 12 ? '12px 12px 12px 3px' : '12px 12px 3px 12px', background: 'var(--c-inv)', color: 'var(--c-inv-text)', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)', whiteSpace: 'nowrap', boxShadow: '0 6px 14px rgba(0, 0, 0, .25)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {recado.texto}
                  </span>
                )}
              </div>
              <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
                <span className="c-b">{aqui.length > 2 ? `Você e mais ${aqui.length - 1}` : `Você e ${oa(parceiro.person)}`}</span>
                <span className="c-xs c-mute">
                  nadando junto · <b className="c-tg">{somados} m</b>
                </span>
              </div>
              <button type="button" className={boaMandada ? 'c-react sent' : 'c-react'} aria-label={boaMandada ? 'Boa! enviado' : `Mandar Boa! ${pro(parceiro.person)}`} onClick={boaMandada ? undefined : mandarBoa}>
                <IcoChama size={18} color="var(--c-fire-t)" />
                {boaMandada ? 'Mandou' : 'Boa!'}
              </button>
            </div>
          ) : (
            <div className="c-row" style={{ gap: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="c-av me" src={me.foto} alt={`Você, ${me.nome}`} style={{ flex: 'none' }} />
              <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
                <span className="c-b">{chamadoPendente ? `Chamou ${oa(chamadoPendente.person)}` : `Nadando ${gEu(db, 'sozinho', 'sozinha')}`}</span>
                <span className="c-xs c-mute">
                  {chamadoPendente ? (chamadoPendente.chamado?.respondeu ? (chamadoPendente.chamado.resposta === 'indo' ? 'tô indo · chega já já' : 'hoje não dá') : 'toque enviado agora') : praChamar ? `${praChamar.person.nome} ${praChamar.person.modalidades.includes('natacao') ? 'também nada' : `é ${grupo ? `do ${grupo.nome}` : 'do grupo'}`}` : 'Abra uma sala pra nadar junto'}
                  {' · '}
                  <b className="c-tg">{metros} m</b>
                </span>
              </div>
              {praChamar ? (
                <button type="button" className="c-react" aria-label={`Chamar ${oa(praChamar.person)} pra nadar junto`} onClick={() => v.chamarPessoa(praChamar.person.id)}>
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                  </svg>
                  Chamar
                </button>
              ) : !chamadoPendente ? (
                <Link className="c-react" href={R.treinar} style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
                  Abrir sala
                </Link>
              ) : null}
            </div>
          )}

          {/* XP rolando: garantido quando o treino passar dos 20 min com os metros registrados */}
          <div className="c-row" style={{ gap: 14, alignItems: 'center' }}>
            {completo && xp.garantido > 0 && (
              <div className="c-col" role="img" aria-label={`${xp.garantido} XP rolando: ${xp.treino} do treino${aqui.length > 1 && xp.junto ? ` e ${xp.junto} por nadar junto` : ''}`} style={{ gap: 3, flex: 'none' }}>
                <span className="c-num c-ta" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
                  +{xp.garantido}
                  <span style={{ fontSize: '.5em' }}> XP</span>
                </span>
                <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
                  <i className="c-dot live" style={{ width: 8, height: 8 }} />
                  rolando
                </span>
              </div>
            )}
            <div className="c-col c-f1" style={{ gap: 7 }}>
              <div className="c-row c-sb c-wrap c-xs" style={{ gap: '2px 8px' }}>
                <b>{faltaValidar > 0 ? 'Valida aos 20 min' : metros > 0 ? 'Treino já conta' : 'Registre os metros'}</b>
                <span className="c-mute c-tn" style={{ whiteSpace: 'nowrap' }}>
                  {faltaValidar > 0 ? `faltam ${fmtTempo(faltaValidar)}` : metros > 0 ? `${minSeg(seg)}` : 'toque em +1 volta'}
                </span>
              </div>
              <div className="c-bar a" role="img" aria-label={faltaValidar > 0 ? `${minSeg(seg)} de 20 min: faltam ${minSeg(faltaValidar)} pra validar o treino` : 'Passou dos 20 min'}>
                <i style={{ width: `${Math.min(100, Math.round((seg / VALIDA_SEG) * 100))}%` }} />
              </div>
              <span className="c-xs c-mute">
                {completo
                  ? [xp.treino ? `+${xp.treino} treino` : null, xp.junto ? (aqui.length > 1 ? `+${xp.junto} junto` : `+${xp.junto} se alguém nadar junto`) : null].filter(Boolean).join(' · ') || 'Hoje o treino já rendeu o XP do dia'
                  : `Na piscina da lista, com guarda-vidas${checkin ? '' : ' · falta o check-in'}`}
              </span>
            </div>
          </div>

          {mega && !zen && (
            <div className="c-row" style={{ gap: 10, margin: '0 calc(var(--c-pad) * -1) calc(var(--c-pad) * -1)', padding: '8px var(--c-pad)', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <span className="c-lico a" style={{ width: 34, height: 34 }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="8.5" />
                  <circle cx="12" cy="12" r="4.5" />
                  <circle cx="12" cy="12" r=".8" fill="currentColor" />
                </svg>
              </span>
              <Link href={R.missoes} className="c-sm c-f1" style={{ color: 'inherit', textDecoration: 'none' }}>
                Fecha a mega <b>{mega.titulo}</b>
              </Link>
              {completo && <span className="c-tag a">+{mega.xp}</span>}
            </div>
          )}
        </section>
      </div>

      {/* com a mão molhada: encerrar pede um toque longo, pra não fechar o treino sem querer */}
      <div className="c-row c-mta" style={{ gap: 10 }}>
        <button type="button" className="c-btn sec ico" aria-label={pausado ? 'Continuar o treino' : 'Pausar o treino'} aria-pressed={pausado} onClick={v.pausar} style={travado}>
          <IcoPausa pausado={pausado} />
        </button>
        <button
          type="button"
          className="c-btn sec"
          aria-label="Encerrar treino: segure por 2 segundos"
          style={{ flex: 1, gap: 12, position: 'relative', overflow: 'hidden', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', ...travado }}
          onPointerDown={comecarHold}
          onPointerUp={soltarHold}
          onPointerLeave={soltarHold}
          onPointerCancel={soltarHold}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (e.detail === 0) setFolha('fim') // teclado: abre a confirmação
          }}
        >
          <i aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: segurando ? '100%' : 0, background: 'var(--c-acc-soft)', transition: segurando ? 'width 2s linear' : 'width .2s', pointerEvents: 'none' }} />
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style={{ position: 'relative' }}>
            <rect x="4" y="4" width="16" height="16" rx="3" />
          </svg>
          <span className="c-col" style={{ gap: 3, alignItems: 'flex-start', position: 'relative' }}>
            Encerrar treino
            <span className="c-xs c-mute" style={{ fontFamily: 'var(--c-font)', fontWeight: 500, letterSpacing: 0, textTransform: 'none', lineHeight: 1 }}>
              {segurando ? 'segurando…' : 'segure 2 s'}
            </span>
          </span>
        </button>
      </div>

      <CheckinSheet open={folha === 'checkin'} onClose={() => setFolha(null)} db={db} atual={checkin?.placeId ?? null} onCheckin={fazerCheckin} />

      <Sheet
        open={folha === 'fim'}
        onClose={() => setFolha(null)}
        eyebrow="Encerrar treino"
        title={`${metros} m em ${fmtTempo(seg)}`}
        footer={
          <div className="c-col" style={{ gap: 8 }}>
            {motivo ? (
              <>
                <button type="button" className="c-btn" onClick={() => setFolha(null)}>
                  Continuar nadando
                </button>
                <button type="button" className="c-btn sec" onClick={() => finalizar(false)}>
                  Encerrar mesmo assim
                </button>
              </>
            ) : (
              <>
                <button type="button" className="c-btn" onClick={() => finalizar(false)}>
                  Encerrar e ver o resumo
                </button>
                <button type="button" className="c-btn sec" onClick={() => setFolha(null)}>
                  Continuar nadando
                </button>
              </>
            )}
          </div>
        }
      >
        <p className="c-sm c-mute">
          {t.voltas} {t.voltas === 1 ? 'volta' : 'voltas'} de {piscinaM} m · {aqui.length > 1 ? `${aqui.length} nadando junto` : gEu(db, 'sozinho', 'sozinha')}
          {piscina ? ` · ${piscina.nome}` : ''}
        </p>
        {motivo ? (
          <section className="c-card" style={{ gap: 6, padding: '12px 14px' }}>
            <span className="c-b">Ainda não valida</span>
            <span className="c-sm c-mute">{motivo} Sem culpa: dá pra continuar, ou encerrar e contestar depois.</span>
            {!checkin && (
              <button type="button" className="c-lk" style={{ alignSelf: 'flex-start' }} onClick={() => setFolha('checkin')}>
                Fazer o check-in na piscina
              </button>
            )}
            {(seg < VALIDA_SEG || metros === 0) && (checkin || sessao?.placeId) && (
              <button type="button" className="c-lk" style={{ alignSelf: 'flex-start' }} onClick={() => finalizar(true)}>
                Demonstração: completar os 20 min e encerrar
              </button>
            )}
          </section>
        ) : (
          <section className="c-card" style={{ gap: 4, padding: '12px 14px' }}>
            <span className="c-b">Treino válido</span>
            <span className="c-sm c-mute">
              20 min ou mais, com os metros, numa piscina da lista TB3 com guarda-vidas.
              {completo && xp.prev.total ? ` Entram +${xp.prev.total} XP no fim.` : ''}
            </span>
          </section>
        )}
      </Sheet>

      <span className="tb3-sr" aria-live="polite">
        {recado && quemRecado ? `${quemRecado.person.nome}: ${recado.texto}` : sistema ? sistema.texto : ''}
      </span>
    </Screen>
  )
}

function IcoQRCheck() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
      <path d="M14 17l2 2 4-4" />
    </svg>
  )
}
