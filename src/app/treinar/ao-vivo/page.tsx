'use client'
// CAoVivo · /treinar/ao-vivo — o treino ao vivo: mapa real (Leaflet + OpenStreetMap) com você e quem
// está na sala andando na rota (simulação por tempo), cronômetro, km, ritmo, meta, quem tá com você,
// XP garantido (modo Completo), Boa!, Me espera, áudio, foto, pausar e finalizar (finishWorkout).
// ?sessao=<id> entra nessa sessão · ?sozinho=1 treina sozinho · "Usar meu GPS de verdade" desenha o seu ponto real.
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Screen, ScreenSkeleton, Sheet, useModoJogo, useToast } from '@/components'
import { useDB, useMe } from '@/lib/store'
import type { DB, LatLng, Modalidade, Session, TreinoDado } from '@/lib/types'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { addMin, finishWorkout, fmtKm, fmtNum, fmtRitmo, fmtTempo, horaCurta, ms, setPresenceStatus, validarTreino } from '@/lib/economy'
import { Hexa, LinhaXP, infoPasse } from './_components/comum'
import { COM_MAPA, NOME_MOD, apelidoDoGrupo, doNome, comecarSessao, corredores, jaTreinei, ritmoDe, salaAtual, sessaoVencida } from './_lib/sala'
import { addFoto, addRecado, avancar, completarMeta, lerCorrida, novaCorrida, recadoAgora, ritmoAgora, salvarCorrida, type Corrida } from './_lib/corrida'
import { caminhoFeito, pontoNoPercurso, trecho, voltaDoLugar } from './_lib/rotas'
import { calar, falar } from './_lib/voz'
import { doNutri, gEu } from '@/lib/pessoa'

const Mapa = dynamic(() => import('./_components/Mapa'), { ssr: false })

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton header={false} padTop={52} cards={[260, 90, 120, 90]} />}>
      <AoVivo />
    </Suspense>
  )
}

type Folha = null | 'fim' | 'privacidade' | 'gps' | 'recados' | 'fotos'

/** A corrida guardada ainda vale pra esse estado (mesma pessoa, sessão ainda ao vivo, relógio não voltou)? */
function corridaValida(db: DB, c: Corrida, sessao: Session | null, sozinho: boolean, modalidade: Modalidade) {
  if (c.meId !== db.meId || c.persona !== db.persona || c.modalidade !== modalidade) return false
  if (ms(db.clock) < ms(c.clockBase)) return false
  if (sozinho !== c.sozinho) return false
  if (sozinho) return !db.activities.some((a) => a.personId === db.meId && a.inicio === c.inicioSim)
  return !!sessao && c.sessionId === sessao.id && sessao.status === 'ao-vivo' && !jaTreinei(db, sessao.id)
}

function AoVivo() {
  const { db, update, ready } = useDB()
  const me = useMe()
  const router = useRouter()
  const params = useSearchParams()
  const toast = useToast()
  const { completo, leve } = useModoJogo()
  const pedida = params.get('sessao')
  const querSozinho = params.get('sozinho') === '1'

  // qual treino: a sessão pedida, a sala de agora, ou sozinho
  const sessao = useMemo(() => {
    if (!ready || querSozinho) return null
    if (pedida) return db.sessions.find((s) => s.id === pedida) ?? null
    return salaAtual(db, null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, querSozinho, pedida, db.sessions])
  const acabou = !!sessao && (jaTreinei(db, sessao.id) || (sessao.status !== 'ao-vivo' && sessaoVencida(db, sessao)))
  const sozinho = !sessao
  // sozinho: a modalidade pedida, a do treino que já está rodando neste aparelho ou a última lembrada
  const modPedida = params.get('mod') as Modalidade | null
  const soloSalvo = ready && sozinho && !modPedida ? lerCorrida() : null
  const modalidade: Modalidade = sessao
    ? sessao.modalidade
    : modPedida && ['corrida', 'caminhada', 'academia', 'natacao'].includes(modPedida)
      ? modPedida
      : soloSalvo && soloSalvo.sozinho && soloSalvo.meId === db.meId
        ? soloSalvo.modalidade
        : db.settings.modalidadeLembrada

  // academia e natação têm tela própria
  useEffect(() => {
    if (!ready || acabou) return
    if (modalidade === 'academia' || modalidade === 'natacao') {
      const destino = modalidade === 'academia' ? R.academia : R.natacao
      router.replace(sessao ? `${destino}?sessao=${sessao.id}` : destino)
    }
  }, [ready, acabou, modalidade, sessao, router])

  // ── a corrida (estado local, guardado no aparelho) ──
  const corrida = useRef<Corrida | null>(null)
  const [, setTique] = useState(0)
  const render = useCallback(() => setTique((t) => t + 1), [])
  const iniciado = useRef<string | null>(null)
  // finalizando: a sala some de "agora" (já treinei) e a tela não pode começar um treino sozinho no lugar
  const fechando = useRef(false)
  const chave = sessao ? `s:${sessao.id}` : 'sozinho'

  useEffect(() => {
    if (!ready || acabou || fechando.current || !COM_MAPA.includes(modalidade) || iniciado.current === chave) return
    iniciado.current = chave
    // sem ?sessao= na URL (veio do Início): fixa a sessão na URL, pra que voltar depois de finalizar
    // mostre "Esse treino já terminou" em vez de começar um treino sozinho
    if (sessao && !pedida) router.replace(`${R.aoVivo}?sessao=${sessao.id}`, { scroll: false })
    const salvo = lerCorrida()
    if (salvo && corridaValida(db, salvo, sessao, sozinho, modalidade)) {
      corrida.current = salvo
      render()
      return
    }
    let inicioSim = db.clock
    let atrasoSeg = 0
    if (sessao) {
      const falta = ms(sessao.inicio) - ms(db.clock)
      if (sessao.status !== 'ao-vivo' && falta > 0 && falta <= 45 * 60_000) inicioSim = sessao.inicio
      if (sessao.status === 'ao-vivo' && falta < 0) atrasoSeg = Math.min(-falta / 1000, 3 * 3600)
      update((d) => void comecarSessao(d, sessao.id))
    }
    const outros = sessao
      ? corredores(db, sessao).map((p) => {
          const ritmo = ritmoDe(db, p.id, modalidade)
          return { id: p.id, nome: p.nome, ritmo, km: atrasoSeg / ritmo, seg: atrasoSeg }
        })
      : []
    const passoVoz = db.settings.telaTreino.frequenciaVoz === '500m' ? 0.5 : 1
    const vozPessoal = db.settings.telaTreino.voz
    const vozId = vozPessoal === 'nenhuma' ? 'nenhuma' : (sessao?.vozAviso ?? vozPessoal)
    const metaKm = sessao ? sessao.metaKm : modalidade === 'caminhada' ? 3 : 5
    const nova = novaCorrida({
      meId: db.meId,
      persona: db.persona,
      sessionId: sessao?.id ?? null,
      sozinho,
      modalidade,
      placeId: sessao?.placeId ?? 'pacificador',
      metaKm,
      inicioSim,
      clockBase: db.clock,
      ritmo: ritmoDe(db, db.meId, modalidade),
      outros,
      vozId,
      passoVoz,
      agora: Date.now(),
    })
    corrida.current = nova
    salvarCorrida(nova)
    render()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, acabou, chave, modalidade])

  // o relógio do treino: anda a cada segundo (e alcança o tempo real ao voltar pra tela)
  const nomeRef = useRef(me.nome)
  nomeRef.current = me.nome
  const volume = db.settings.telaTreino.volume
  useEffect(() => {
    const passo = () => {
      const c = corrida.current
      if (!c) return
      const ev = avancar(c, Date.now(), nomeRef.current)
      for (const e of ev) if (e.voz) falar(e.voz, c.vozId, volume)
      salvarCorrida(c)
      render()
    }
    const t = setInterval(passo, 1000)
    const vis = () => document.visibilityState === 'visible' && passo()
    document.addEventListener('visibilitychange', vis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [render, volume])
  useEffect(() => () => calar(), [])

  // tela sempre acesa durante o treino (ajuste da Tela do treino; padrão: ligada)
  const acesa = ready && db.settings.telaSempreAcesa !== false && !!corrida.current
  useEffect(() => {
    if (!acesa || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return
    let trava: WakeLockSentinel | null = null
    let vivo = true
    const pedir = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((t) => {
          if (vivo) trava = t
          else void t.release()
        })
        .catch(() => undefined)
    }
    pedir()
    const vis = () => pedir()
    document.addEventListener('visibilitychange', vis)
    return () => {
      vivo = false
      document.removeEventListener('visibilitychange', vis)
      void trava?.release().catch(() => undefined)
    }
  }, [acesa])

  const c = corrida.current
  const [folha, setFolha] = useState<Folha>(null)
  const [seguir, setSeguir] = useState(true)
  const [centrar, setCentrar] = useState(0)

  // ── GPS de verdade ──
  const [gps, setGps] = useState<{ pos: LatLng; precisao: number } | null>(null)
  const [trilhaGps, setTrilhaGps] = useState<LatLng[]>([])
  const watch = useRef<number | null>(null)
  const desligarGps = useCallback(() => {
    if (watch.current !== null && typeof navigator !== 'undefined') navigator.geolocation?.clearWatch(watch.current)
    watch.current = null
    setGps(null)
    setTrilhaGps([])
  }, [])
  useEffect(() => () => desligarGps(), [desligarGps])
  const ligarGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast('Esse aparelho não tem localização no navegador')
      return
    }
    let primeiro = true
    watch.current = navigator.geolocation.watchPosition(
      (p) => {
        const pos: LatLng = [p.coords.latitude, p.coords.longitude]
        setGps({ pos, precisao: p.coords.accuracy })
        setTrilhaGps((t) => [...t, pos].slice(-600))
        if (primeiro) {
          primeiro = false
          setSeguir(true)
          setCentrar((n) => n + 1)
          toast('GPS ligado: o ponto “Você · GPS” é onde você está de verdade')
        }
      },
      (e) => {
        if (e.code === 1) {
          toast('Localização não liberada. Libera no navegador pra usar o GPS.')
          desligarGps()
        } else if (primeiro) toast('Procurando o sinal do GPS… num lugar aberto ele aparece mais rápido.')
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 },
    )
  }
  const alternarGps = () => {
    if (gps || watch.current !== null) {
      desligarGps()
      setCentrar((n) => n + 1)
      toast('GPS desligado: o mapa volta pra simulação')
      return
    }
    if (!db.settings.privacidade.localizacao) setFolha('gps')
    else ligarGps()
  }

  // ── áudio e foto ──
  const gravador = useRef<MediaRecorder | null>(null)
  const [gravando, setGravando] = useState<number | null>(null)
  const audios = useRef(new Map<string, string>())
  const inputFoto = useRef<HTMLInputElement>(null)

  if (!ready) return <ScreenSkeleton header={false} padTop={52} cards={[260, 90, 120, 90]} />
  if (acabou && sessao) return <Acabou s={sessao} />
  if (!c || !COM_MAPA.includes(modalidade)) return <ScreenSkeleton header={false} padTop={52} cards={[260, 90, 120, 90]} />

  // ── números da simulação ──
  const tt = db.settings.telaTreino
  const grupo = sessao?.grupoId ? S.grupo(db, sessao.grupoId) : null
  const apelido = apelidoDoGrupo(db, sessao)
  const volta = voltaDoLugar(db, c.placeId, c.sessionId ?? `solo-${c.inicioSim}`, c.metaKm)
  const minhaPos = pontoNoPercurso(volta, c.km)
  const mapaSala = sessao?.mapaSala !== false
  const outros = c.outros.map((o) => ({ ...o, person: S.pessoa(db, o.id), pos: pontoNoPercurso(volta, o.km), dist: Math.round(Math.abs(o.km - c.km) * 1000), frente: o.km > c.km }))
  const ritmoNow = c.pausado ? 0 : ritmoAgora(c.ritmo, c.seg, c.km)
  const ritmoMed = c.km > 0.01 ? c.seg / c.km : 0
  const faltam = c.metaKm ? Math.max(0, c.metaKm - c.km) : 0
  const pct = c.metaKm ? Math.min(100, (c.km / c.metaKm) * 100) : 0
  const agoraSim = addMin(c.inicioSim, c.segTotal / 60)
  const oque = modalidade === 'corrida' ? 'a corrida' : 'a caminhada'
  const info = infoPasse(db, sozinho ? null : c.sessionId, sozinho)
  const prev = info.prev
  const juntos = 1 + c.outros.length
  const recado = recadoAgora(c)
  const ultimaFoto = c.fotos[c.fotos.length - 1] ?? null
  const comMapa = tt.mapa
  const compacto = tt.layout === 'compacto'
  const mostraXP = completo && (tt.dados.includes('xp') || tt.avisarXP)
  const mostraQuem = !sozinho && tt.dados.includes('quem') && outros.length > 0
  const nomeDe = (id: string) => (id === db.meId ? 'Você' : id === 'sistema' ? 'TB3' : (S.pessoa(db, id)?.nome ?? ''))

  // os dados que a pessoa escolheu (CTelaTreino), na ordem
  const numeros: { id: TreinoDado; valor: ReactNode; rotulo: string; aria: string; brilho?: boolean }[] = []
  for (const d of tt.dados) {
    if (d === 'distancia') numeros.push({ id: d, valor: <>{kmTela(c.km)}<span className="c-mute" style={{ fontSize: '.44em' }}> km</span></>, rotulo: 'Distância', aria: `${kmTela(c.km)} km`, brilho: true })
    if (d === 'tempo') numeros.push({ id: d, valor: fmtTempo(c.seg), rotulo: 'Tempo', aria: fmtTempo(c.seg) })
    if (d === 'ritmoAgora') numeros.push({ id: d, valor: <>{c.pausado ? '–:––' : fmtRitmo(ritmoNow)}<span className="c-mute" style={{ fontSize: '.38em' }}>/km</span></>, rotulo: 'Ritmo agora', aria: c.pausado ? 'pausado' : `${fmtRitmo(ritmoNow)} por km` })
    if (d === 'ritmoMedio') numeros.push({ id: d, valor: <>{ritmoMed ? fmtRitmo(ritmoMed) : '–:––'}<span className="c-mute" style={{ fontSize: '.38em' }}>/km</span></>, rotulo: 'Ritmo médio', aria: ritmoMed ? `${fmtRitmo(ritmoMed)} por km` : 'sem ritmo ainda' })
    if (d === 'horario') numeros.push({ id: d, valor: horaCurta(agoraSim), rotulo: 'Horário', aria: horaCurta(agoraSim) })
    if (d === 'passos') numeros.push({ id: d, valor: fmtNum(c.km * (modalidade === 'caminhada' ? 1400 : 1250)), rotulo: 'Passos', aria: `${fmtNum(c.km * (modalidade === 'caminhada' ? 1400 : 1250))} passos` })
    if (d === 'calorias') numeros.push({ id: d, valor: <>{fmtNum(c.km * 62)}<span className="c-mute" style={{ fontSize: '.38em' }}> kcal</span></>, rotulo: 'Calorias', aria: `${fmtNum(c.km * 62)} quilocalorias` })
    if (d === 'batimentos' && db.settings.privacidade.saudeCelular) {
      const bpm = Math.round((modalidade === 'caminhada' ? 112 : 148) + 6 * Math.sin(c.seg / 31))
      numeros.push({ id: d, valor: <>{c.pausado ? '–' : bpm}<span className="c-mute" style={{ fontSize: '.38em' }}> bpm</span></>, rotulo: 'Batimentos', aria: `${bpm} batimentos por minuto` })
    }
  }
  const linhas: (typeof numeros)[] = []
  if (compacto) linhas.push(numeros)
  else if (numeros.length === 4) linhas.push(numeros.slice(0, 2), numeros.slice(2))
  else for (let i = 0; i < numeros.length; i += 3) linhas.push(numeros.slice(i, i + 3))
  const tamNum = compacto ? 30 : 46

  // ── ações ──
  const salvar = () => {
    salvarCorrida(c)
    render()
  }
  const RESPOSTAS: Record<string, string> = { 'Salve!': 'Salve! Tamo junto.', 'Bora!': 'Bora! Tá bonito hoje.', 'Tô chegando': 'Tranquilo, segura o seu ritmo.', 'Água no km 3?': 'Fechou, paramos no bebedouro.' }
  const mandarRecado = (texto: string) => {
    addRecado(c, { deId: db.meId, texto, em: c.segTotal, tipo: 'msg' })
    const quem = [...c.outros].sort((a, b) => Math.abs(a.km - c.km) - Math.abs(b.km - c.km))[0]
    if (quem && RESPOSTAS[texto]) addRecado(c, { deId: quem.id, texto: RESPOSTAS[texto], em: c.segTotal + 3, tipo: 'msg' })
    salvar()
    toast(`“${texto}” enviado pro ${apelido}`)
  }
  const mandarBoa = () => {
    addRecado(c, { deId: db.meId, texto: 'Boa!', em: c.segTotal, tipo: 'boa' })
    if (c.outros.length) {
      const respostas = ['Boa! Bora que tá bonito.', 'Valeu! Tamo junto.', gEu(db, 'Boa, parceiro!', 'Boa, parceira!'), 'Isso! Segue assim.']
      const n = c.recados.filter((r) => r.tipo === 'boa').length
      const quem = [...c.outros].sort((a, b) => Math.abs(a.km - c.km) - Math.abs(b.km - c.km))[0]
      addRecado(c, { deId: quem.id, texto: respostas[n % respostas.length], em: c.segTotal + 3, tipo: 'msg' })
    }
    salvar()
    toast(`Boa! enviado pro ${apelido}`)
  }
  const meEspera = () => {
    addRecado(c, { deId: db.meId, texto: 'Me espera!', em: c.segTotal, tipo: 'espera' })
    c.esperaAte = c.segTotal + 90
    const quem = [...c.outros].sort((a, b) => b.km - a.km)[0]
    if (quem) addRecado(c, { deId: quem.id, texto: 'Segurei o ritmo, tô te esperando.', em: c.segTotal + 3, tipo: 'msg' })
    salvar()
    toast(`Pedido enviado: o ${apelido} segura o ritmo por 1 min e meio`)
  }
  const avisarGrupo = () => {
    update((d) => setPresenceStatus(d, `${modalidade === 'caminhada' ? 'caminhando' : 'correndo'} agora`, 'treinando'))
    toast(`Seu grupo vê: “${modalidade === 'caminhada' ? 'caminhando' : 'correndo'} agora”`)
  }
  const audio = async () => {
    if (gravador.current) {
      gravador.current.stop()
      return
    }
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      toast('Esse aparelho não grava áudio pelo navegador. Manda um Boa! ou Me espera.')
      return
    }
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(st)
      const partes: Blob[] = []
      const ini = Date.now()
      r.ondataavailable = (e) => e.data.size && partes.push(e.data)
      r.onstop = () => {
        st.getTracks().forEach((t) => t.stop())
        gravador.current = null
        setGravando(null)
        const cc = corrida.current
        if (!cc) return
        const url = URL.createObjectURL(new Blob(partes, { type: r.mimeType || 'audio/webm' }))
        const dur = Math.max(1, Math.round((Date.now() - ini) / 1000))
        addRecado(cc, { deId: db.meId, texto: `Áudio de ${fmtTempo(dur)}`, em: cc.segTotal, tipo: 'audio' })
        audios.current.set(cc.recados[cc.recados.length - 1].id, url)
        salvarCorrida(cc)
        render()
        toast(`Áudio de ${fmtTempo(dur)} enviado pro ${apelido}`, { action: { label: 'Ouvir', onClick: () => void new Audio(url).play() } })
      }
      r.start()
      gravador.current = r
      setGravando(Date.now())
      setTimeout(() => gravador.current === r && r.state === 'recording' && r.stop(), 30_000)
    } catch {
      toast('Sem microfone liberado. Dá pra mandar Boa! ou Me espera.')
    }
  }
  const fotoEscolhida = async (f: File | undefined) => {
    if (!f) return
    try {
      const src = await reduzirFoto(f, 720)
      const cc = corrida.current
      if (!cc) return
      addFoto(cc, { deId: db.meId, src, km: Math.round(cc.km * 10) / 10 })
      addRecado(cc, { deId: db.meId, texto: cc.km < 0.1 ? 'Tirei uma foto na largada' : `Tirei uma foto no km ${fmtKm(cc.km)}`, em: cc.segTotal, tipo: 'foto' })
      salvarCorrida(cc)
      render()
      toast('Foto guardada pro cartão do treino', { action: { label: 'Ver', onClick: () => setFolha('fotos') } })
    } catch {
      toast('Não deu pra usar essa foto')
    }
  }
  const pausar = () => {
    avancar(c, Date.now(), me.nome)
    c.pausado = !c.pausado
    if (c.pausado) c.pausas += 1
    salvar()
    toast(c.pausado ? (sozinho ? 'Pausado. Seu tempo parou.' : `Pausado. Seu tempo parou; o ${apelido} segue.`) : 'Bora de novo!')
  }

  const durMin = Math.max(1, Math.round(c.segTotal / 60))
  const motivo = validarTreino(db, { modalidade, duracaoMin: durMin, km: Math.round(c.km * 100) / 100, tempoSeg: Math.round(c.seg), placeId: c.placeId })
  const finalizar = (completar: boolean) => {
    const cc = corrida.current
    if (!cc) return
    fechando.current = true
    if (gravador.current) gravador.current.stop()
    if (completar) completarMeta(cc, Date.now(), me.nome)
    else avancar(cc, Date.now(), me.nome)
    const dur = Math.max(1, Math.round(cc.segTotal / 60))
    const km = Math.round(cc.km * 100) / 100
    const passos = Math.round(km * (cc.modalidade === 'caminhada' ? 1400 : 1250))
    const minhaFoto = [...cc.fotos].reverse().find((f) => f.deId === db.meId)?.src
    const foto = minhaFoto ?? cc.fotos[cc.fotos.length - 1]?.src ?? null
    const rot = S.minhaRotina(db)
    const rotinaId = rot && !rot.rotina.emCasa && COM_MAPA.includes(rot.rotina.modalidade) ? rot.rotina.id : null
    const sessionId = cc.sozinho ? null : cc.sessionId
    update((d) => {
      finishWorkout(d, {
        modalidade: cc.modalidade,
        sessionId,
        inicio: cc.inicioSim,
        duracaoMin: dur,
        km,
        tempoSeg: Math.round(cc.seg),
        splits: cc.splits.length ? cc.splits : null,
        paradas: cc.pausas,
        passos,
        rota: caminhoFeito(volta, cc.km, true),
        comIds: cc.outros.map((o) => o.id),
        outros: cc.outros.map((o) => ({ personId: o.id, km: Math.round(o.km * 100) / 100, tempoSeg: Math.round(o.seg), duracaoMin: dur })),
        placeId: cc.placeId,
        foto,
        rotinaId,
      })
      setPresenceStatus(d, null)
      for (const o of cc.outros) {
        const p = d.people.find((x) => x.id === o.id)
        if (p) p.status = null
      }
      d.health.passosHoje += passos
      d.health.minutosHoje += dur
    })
    salvarCorrida(null)
    corrida.current = null
    calar()
    desligarGps()
    // replace: voltar do resumo não reabre o treino que acabou
    router.replace(R.resumo)
  }

  // ── rótulos do mapa e de quem tá com você ──
  const pinos = [...(mapaSala ? outros.filter((o) => o.person).map((o) => ({ id: o.id, pos: o.pos, foto: o.person!.foto })) : []), { id: db.meId, pos: minhaPos, foto: me.foto, eu: true }]
  const perto = [...outros].sort((a, b) => a.dist - b.dist)
  // a rota que o grupo já fez (até quem vai mais à frente, no máximo 88% da volta) e o resto pontilhado
  const lider = Math.max(c.km, ...(mapaSala ? c.outros.map((o) => o.km) : []))
  const rotaFeita = trecho(volta, Math.max(0, lider - volta.km * 0.88), lider)
  const labelMapa = `Mapa ao vivo: você na rota${perto.length && mapaSala ? `, ${perto.map((o) => `${o.nome} a ${distTexto(o.dist)}`).join(', ')}` : ''}${c.metaKm ? `, chegada a ${fmtKm(faltam)} km` : ''}`
  const topo = 'calc(40px + env(safe-area-inset-top, 0px))'
  const iconeMod = <ModLinha m={modalidade} />

  const linhaTopo = (
    <div className="c-row" style={comMapa ? { position: 'absolute', top: topo, left: 18, right: 18, gap: 8, zIndex: 3 } : { gap: 8 }}>
      <Link className="c-icobtn sm" href={R.inicio} aria-label={`Minimizar, ${oque} continua rodando`}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </Link>
      {c.pausado ? (
        <span className="c-tag" style={{ height: 30, borderRadius: 15, padding: '0 12px', background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)' }}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1.2" />
            <rect x="14" y="4" width="4" height="16" rx="1.2" />
          </svg>
          Pausado
        </span>
      ) : (
        <button type="button" className="c-live" onClick={() => setFolha('recados')} aria-label={`${sozinho ? `Ao vivo, ${gEu(db, 'sozinho', 'sozinha')}` : `Ao vivo, ${juntos} juntos`}. Ver os recados e mandar um Salve`} style={{ height: 'auto', minHeight: 30, padding: '4px 12px', lineHeight: 1.15, whiteSpace: 'nowrap', cursor: 'pointer', background: 'color-mix(in srgb, var(--c-live) 10%, var(--c-card))' }}>
          <i style={{ boxShadow: '0 0 0 4px color-mix(in srgb, var(--c-live) 25%, transparent)' }} />
          {sozinho ? `Ao vivo · ${gEu(db, 'sozinho', 'sozinha')}` : `Ao vivo · ${juntos} juntos`}
        </button>
      )}
      <TagLocal texto={sozinho ? 'Só você vê' : 'Só o grupo vê'} onClick={() => setFolha('privacidade')} />
    </div>
  )

  const alturaMapa = compacto ? 380 : 300

  return (
    <Screen nav={false} style={{ gap: 'calc(10px - (var(--c-fs) - 1) * 20px)' }} label={`${NOME_MOD[modalidade]} ao vivo`}>
      {comMapa ? (
        <div data-bleed="mapa" style={{ position: 'relative', margin: 'calc(-52px - env(safe-area-inset-top, 0px)) -18px 0', height: `calc(${alturaMapa}px + env(safe-area-inset-top, 0px))`, flex: 'none', overflow: 'hidden' }}>
          <Mapa volta={volta.pontos} feito={rotaFeita} pinos={pinos} centro={gps ? gps.pos : minhaPos} seguir={seguir} onSoltar={() => setSeguir(false)} gps={gps} trilhaGps={trilhaGps} centrar={centrar} label={labelMapa} foco={FOCO_MAPA} />

          {/* foto do km (a do grupo ou a sua): vai pro cartão do treino */}
          {ultimaFoto && (
            <>
              <button type="button" aria-label={`Ver a foto que ${ultimaFoto.deId === db.meId ? 'você tirou' : `${nomeDe(ultimaFoto.deId)} tirou`} ${ultimaFoto.km < 0.1 ? 'na largada' : `no km ${fmtKm(ultimaFoto.km, Number.isInteger(ultimaFoto.km) ? 0 : 1)}`}`} onClick={() => setFolha('fotos')} style={{ position: 'absolute', left: 12, top: 182, width: 50, height: 50, padding: 0, border: 0, borderRadius: 14, background: 'var(--c-card)', cursor: 'pointer', boxShadow: '0 0 0 1px var(--c-line2), 0 8px 18px rgba(0, 0, 0, .35)', zIndex: 3 }}>
                <img src={ultimaFoto.src} alt="" style={{ position: 'absolute', inset: 3, width: 44, height: 44, borderRadius: 11, objectFit: 'cover', objectPosition: '40% 35%', display: 'block' }} />
                <span aria-hidden="true" style={{ position: 'absolute', right: -7, top: -7, width: 22, height: 22, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
              </button>
              <span aria-hidden="true" className="c-tag" style={{ position: 'absolute', left: 12, top: 237, width: 50, height: 22, padding: 0, justifyContent: 'center', fontWeight: 700, background: 'var(--c-ctl)', color: 'var(--c-text)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)', zIndex: 3 }}>
                {ultimaFoto.km < 0.1 ? 'largada' : `km ${fmtKm(ultimaFoto.km, Number.isInteger(ultimaFoto.km) ? 0 : 1)}`}
              </span>
            </>
          )}

          {/* recado que chegou agora (toque pra ver todos) */}
          <div role="status" aria-live="polite" style={{ position: 'absolute', left: 26, top: 96, zIndex: 3 }}>
          {recado && (
            <button type="button" onClick={() => setFolha('recados')} aria-label={`${nomeDe(recado.deId)}: ${recado.texto}. Ver todos os recados`} style={{ display: 'block', width: 150, padding: '7px 11px 8px', borderRadius: '14px 14px 4px 14px', border: 0, textAlign: 'left', font: 'inherit', cursor: 'pointer', background: 'var(--c-inv)', color: 'var(--c-inv-text)', boxShadow: '0 8px 18px rgba(0, 0, 0, .3)' }}>
              <span className="c-xs c-b" style={{ display: 'block', color: 'var(--c-inv-mute)' }}>
                {recado.tipo === 'voz' ? `Voz ${doNutri(db, recado.deId)}` : nomeDe(recado.deId)} · agora
              </span>
              {/* uma frase por linha, como no desenho ("Bora, Yuri!" / "Tô logo ali.") */}
              {frases(recado.texto).map((f, i) => (
                <span key={i} className="c-sm c-bb" style={{ display: 'block', lineHeight: 1.3 }}>
                  {f}
                </span>
              ))}
            </button>
          )}
          </div>

          {c.metaKm && (
            <span className="c-tag" style={{ position: 'absolute', right: 10, top: 178, height: 28, background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)', color: 'var(--c-text)', zIndex: 3 }}>
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
              </svg>
              {faltam > 0 ? `Chegada a ${fmtKm(faltam)} km` : 'Meta batida'}
            </span>
          )}

          <button type="button" className="c-icobtn sm" aria-pressed={!!gps} aria-label={gps ? 'Desligar o GPS de verdade' : 'Usar meu GPS de verdade'} onClick={alternarGps} style={{ position: 'absolute', right: 70, top: 214, zIndex: 3, ...(gps ? { background: 'var(--c-sel)', color: 'var(--c-sel-ink)', borderColor: 'var(--c-sel)' } : {}) }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 11l18-8-8 18-2-8z" />
            </svg>
          </button>
          <button
            type="button"
            className="c-icobtn sm"
            aria-label="Centralizar o mapa em você"
            onClick={() => {
              setSeguir(true)
              setCentrar((n) => n + 1)
            }}
            style={{ position: 'absolute', right: 18, top: 214, zIndex: 3 }}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="6" />
              <circle cx="12" cy="12" r="1.5" fill="var(--c-sel-t)" />
              <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
            </svg>
          </button>

          <span className="c-xs" style={{ position: 'absolute', right: 18, top: `calc(${topo} + 36px)`, zIndex: 3, color: 'var(--c-mute)', fontSize: 'calc(10px * var(--c-fs))' }}>
            ©{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>
              OpenStreetMap
            </a>
            {' · '}
            <a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
              Leaflet
            </a>
          </span>

          {/* topo: minimizar (o treino continua), ao vivo e privacidade */}
          {linhaTopo}
        </div>
      ) : (
        linhaTopo
      )}

      {/* os dados que você escolheu (CTelaTreino) */}
      <section className="c-col" aria-label="Seus dados na tela" style={{ gap: 2, marginTop: comMapa ? -42 : 4, position: 'relative', zIndex: 2 }}>
        <div className="c-row c-sb" style={{ gap: 8, marginBottom: -5 }}>
          <h1 className="c-row c-sm c-mute" style={{ gap: 6, fontWeight: 500, minWidth: 0 }}>
            {iconeMod}
            <span style={{ minWidth: 0 }}>
              {NOME_MOD[modalidade]} · {grupo?.nome ?? (sozinho ? gEu(db, 'sozinho', 'sozinha') : (S.pessoa(db, sessao!.criadorId)?.nome ?? 'galera'))} · saiu {horaCurta(c.inicioSim)}
            </span>
          </h1>
          <Link className="c-lk" href={R.telaTreino} style={{ gap: 5, color: 'var(--c-mute)', flex: 'none' }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
              <circle cx="15" cy="7" r="2" />
              <circle cx="9" cy="17" r="2" />
            </svg>
            Editar campos
          </Link>
        </div>
        {linhas.map((ln, i) => (
          <LinhaNumeros key={i} style={{ display: 'grid', gridTemplateColumns: ln.map((_, k) => (k ? 'var(--c-bw) auto' : 'auto')).join(' '), justifyContent: 'space-between', columnGap: 6, marginTop: i ? 10 : -2 }}>
            {ln.map((n, k) => (
              <Fragmento key={n.id} divisor={k > 0}>
                <div className="c-col" style={{ gap: 5, minWidth: 0 }} role="group" aria-label={`${n.rotulo}: ${n.aria}`}>
                  <span className="c-num" data-num="" style={{ fontSize: `calc(${tamNum}px * var(--c-dz) * min(var(--c-fs), 1.12) * var(--k, 1))`, whiteSpace: 'nowrap', textShadow: n.brilho ? '0 0 calc(24px * var(--c-glow)) color-mix(in srgb, var(--c-grp) 35%, transparent)' : undefined }} aria-hidden="true">
                    {n.valor}
                  </span>
                  <span className="c-sm c-mute" aria-hidden="true">
                    {n.rotulo}
                  </span>
                </div>
              </Fragmento>
            ))}
          </LinhaNumeros>
        ))}
      </section>

      {/* meta do treino (aparece pra todos) */}
      {c.metaKm ? (
        <div className="c-col" style={{ gap: 6 }}>
          <div className="c-row c-sb c-sm" style={{ gap: 8 }}>
            <span className="c-mute">
              Meta do treino:{' '}
              <b style={{ color: 'var(--c-text)' }}>
                {fmtKm(c.metaKm, Number.isInteger(c.metaKm) ? 0 : 1)} km{sozinho ? '' : ' juntos'}
              </b>
            </span>
            <span className="c-tg c-bb c-tn" style={{ whiteSpace: 'nowrap' }}>{faltam > 0 ? `faltam ${fmtKm(faltam)} km` : 'meta batida!'}</span>
          </div>
          <div className="c-bar" role="img" aria-label={`${fmtKm(c.km)} de ${fmtKm(c.metaKm, 0)} km feitos${sozinho ? '' : ' juntos'}`}>
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
      ) : null}

      {/* quem tá com você: perto, sem ranking e sem "na frente/atrás" */}
      {mostraQuem && <QuemTaComVoce outros={perto} meFoto={me.foto} grupoNome={grupo?.nome ?? 'Na sala'} total={juntos} mapaSala={mapaSala} />}

      {/* XP rolando (modo Completo): treino e junto já garantidos; desafio e semana chegam ao finalizar */}
      {mostraXP && (
        <section className="c-card" aria-label="XP deste treino e passe da temporada" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '9px 14px 10px' }}>
          <Hexa n={info.lp.nivel} s="calc(46px * min(var(--c-fs), 1.12))" label={`Nível ${info.lp.nivel} do passe`} />
          <div className="c-col c-f1" style={{ gap: 'calc(6px - (var(--c-fs) - 1) * 16px)', minWidth: 0 }}>
            <div className="c-row c-sb" style={{ gap: 8 }}>
              <span className="c-row c-sm c-b" style={{ gap: 6 }}>
                <i className="c-dot live" style={{ width: 8, height: 8, boxShadow: '0 0 0 3px color-mix(in srgb, var(--c-live) 22%, transparent)' }} />
                XP rolando
              </span>
              {prev.garantido > 0 ? (
                <span className="c-num c-ta" role="img" aria-label={`${prev.garantido} XP já garantidos: ${prev.linhas.filter((l) => l.tipo === 'treino' || l.tipo === 'junto').map((l) => `${l.xp} ${l.tipo === 'junto' ? 'por treinar junto' : 'do treino'}`).join(' e ')}`} style={{ fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
                  +{prev.garantido}
                  <span style={{ fontSize: '.55em' }}> XP</span>
                </span>
              ) : null}
            </div>
            <LinhaXP feito={info.lp.feito} total={info.lp.total} ganho={prev.total} proximo={info.proximoNivel} height={10} gap={7} arrow={10} arrowW={3.4} nextSize={28} label={`Passe: ${info.lp.feito} de ${info.lp.total} XP no nível ${info.lp.nivel}.${prev.total ? ` Com os ${prev.garantido} deste treino${prev.noFim ? ` e os ${prev.noFim} do fim` : ''}${prev.sobeNivel ? `, passa pro nível ${prev.nivelDepois}` : ''}` : ''}`} />
            <span className="c-xs c-mute">
              {prev.noFim > 0 || prev.sobeNivel ? (
                <>
                  No fim:{prev.noFim > 0 && <b style={{ color: 'var(--c-text)' }}> +{prev.noFim}</b>}
                  {prev.noFim > 0 && prev.sobeNivel && ' e'}
                  {prev.sobeNivel && (
                    <>
                      {' '}o <b className="c-ta">nível {prev.nivelDepois}</b>, <b style={{ color: 'var(--c-text)' }}>{info.nomeDepois}</b>
                    </>
                  )}
                  {prev.noFim > 0 && !prev.sobeNivel && ' do desafio e da semana'}
                </>
              ) : prev.total > 0 ? (
                'Garantido: chega no passe quando você finalizar'
              ) : (
                'O XP de treino de hoje já veio. Esse conta pra sua semana.'
              )}
            </span>
          </div>
        </section>
      )}
      {leve && prev.fechaDesafio && (
        <div className="c-row" style={{ gap: 10, padding: '10px 14px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
          <i className="c-dot live" aria-hidden="true" />
          <span className="c-sm c-f1">
            No fim: <b>fecha o desafio</b>
            {prev.fechaSemana ? ' e a semana do grupo' : ''}
          </span>
        </div>
      )}

      {/* mandar pro grupo */}
      {sozinho ? (
        <div className="c-g2" role="group" aria-label="Ações do treino" style={{ gap: 8 }}>
          <button type="button" className="c-opt col" onClick={avisarGrupo} style={{ minHeight: 52, padding: 5, gap: 3 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
              <path d="M16 11h6M19 8v6" />
            </svg>
            Avisar o grupo
          </button>
          <BotaoFoto onClick={() => inputFoto.current?.click()} />
        </div>
      ) : (
        <div className="c-g4" role="group" aria-label={`Mandar pro ${apelido}`} style={{ gap: 'calc(8px - (var(--c-fs) - 1) * 16px)' }}>
          <button type="button" className="c-opt col" aria-label={`Mandar Boa! pro ${apelido}`} onClick={mandarBoa} style={ESTILO_ACAO}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-fire-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22c4 0 7-2.8 7-7 0-3-1.6-5.4-3.4-7.2-.3 1.8-1.2 3-2.6 3.6.3-3.2-1-6.2-3.5-8.4C9.2 6 5 8.8 5 15c0 4.2 3 7 7 7z" />
            </svg>
            Boa!
          </button>
          <button type="button" className="c-opt col" aria-label={`Me espera: pedir pro ${apelido} te esperar`} onClick={meEspera} style={ESTILO_ACAO}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7-2.5 0-4-1.2-5.2-3L3.5 15a1.5 1.5 0 0 1 2.4-1.8L8 15.5" />
            </svg>
            Me espera
          </button>
          <button type="button" className={gravando ? 'c-opt col on' : 'c-opt col'} aria-pressed={!!gravando} aria-label={gravando ? 'Parar e mandar o áudio' : `Gravar áudio pro ${apelido}`} onClick={audio} style={ESTILO_ACAO}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {gravando ? <rect x="7" y="7" width="10" height="10" rx="2" fill="var(--c-sel-t)" /> : <rect x="9" y="3" width="6" height="11" rx="3" />}
              {!gravando && <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />}
            </svg>
            {gravando ? <Gravando desde={gravando} /> : 'Áudio'}
          </button>
          <BotaoFoto onClick={() => inputFoto.current?.click()} />
        </div>
      )}
      <input ref={inputFoto} type="file" accept="image/*" capture="environment" hidden aria-hidden="true" tabIndex={-1} onChange={(e) => {
        void fotoEscolhida(e.target.files?.[0])
        e.target.value = ''
      }} />

      <div className="c-row c-mta" style={{ gap: 10 }}>
        <button type="button" className="c-btn sec" onClick={pausar} style={{ flex: 1, gap: 8 }}>
          {c.pausado ? (
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z" />
            </svg>
          ) : (
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1.2" />
              <rect x="14" y="4" width="4" height="16" rx="1.2" />
            </svg>
          )}
          {c.pausado ? 'Continuar' : 'Pausar'}
        </button>
        <button type="button" className="c-btn" onClick={() => setFolha('fim')} style={{ flex: 1.3, gap: 8 }}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <rect x="4" y="4" width="16" height="16" rx="3" />
          </svg>
          Finalizar
        </button>
      </div>

      {/* ── folhas ── */}
      <Sheet
        open={folha === 'fim'}
        onClose={() => setFolha(null)}
        eyebrow={sozinho ? `${NOME_MOD[modalidade]} ${gEu(db, 'sozinho', 'sozinha')}` : `${NOME_MOD[modalidade]} · ${grupo?.nome ?? 'sala'}`}
        title={`Finalizar ${oque}?`}
        footer={
          motivo ? (
            <>
              <button type="button" className="c-btn" onClick={() => setFolha(null)}>
                Continuar treinando
              </button>
              <button type="button" className="c-btn sec" onClick={() => finalizar(false)}>
                Finalizar assim mesmo
              </button>
            </>
          ) : (
            <div className="c-row" style={{ gap: 8 }}>
              <button type="button" className="c-btn sec" style={{ flex: 1 }} onClick={() => setFolha(null)}>
                Continuar
              </button>
              <button type="button" className="c-btn" style={{ flex: 1.3 }} onClick={() => finalizar(false)}>
                Finalizar
              </button>
            </div>
          )
        }
      >
        <div className="c-g3" style={{ gap: 8 }}>
          <Stat valor={`${fmtKm(c.km, 2)} km`} rotulo="Distância" />
          <Stat valor={fmtTempo(c.seg)} rotulo="Tempo" />
          <Stat valor={ritmoMed ? `${fmtRitmo(ritmoMed)}/km` : '–'} rotulo="Ritmo médio" />
        </div>
        {motivo ? (
          <div className="c-col" style={{ gap: 4, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
            <span className="c-b">Ainda não conta como treino</span>
            <span className="c-sm c-mute">{motivo} Se finalizar agora, fica salvo, mas não conta{completo ? ' XP nem' : ''} pro desafio. Sem culpa: dá pra contestar depois.</span>
          </div>
        ) : (
          <p className="c-sm c-mute">
            {sozinho ? 'Vai pro seu resumo e pro feed do grupo.' : `Fecha ${oque} pra você. Quem tá na sala recebe o resumo também.`}
            {completo && prev.total > 0 && (
              <>
                {' '}No fim: <b className="c-ta">+{prev.total} XP</b>
                {prev.sobeNivel ? ` e o nível ${prev.nivelDepois}` : ''}.
              </>
            )}
          </p>
        )}
        {c.metaKm && c.km < c.metaKm && (
          <button type="button" className="c-lk" onClick={() => finalizar(true)} style={{ alignSelf: 'flex-start', border: 0, background: 'none', padding: '8px 0', minHeight: 44, cursor: 'pointer', font: 'inherit', textAlign: 'left', whiteSpace: 'normal', lineHeight: 1.35 }}>
            Demonstração: completar os {fmtKm(c.metaKm, 0)} km no seu ritmo e finalizar
          </button>
        )}
      </Sheet>

      <Sheet open={folha === 'privacidade'} onClose={() => setFolha(null)} eyebrow="Localização" title={sozinho ? 'Só você vê o seu mapa' : 'Só quem tá na sala vê'}>
        <p className="c-sm c-mute">{sozinho ? `Treinando ${gEu(db, 'sozinho', 'sozinha')}, ninguém vê sua posição. No feed aparece só o resumo${db.settings.privacidade.esconderPontas ? ', sem o começo e o fim da rota' : ''}.` : `A posição ao vivo aparece só pra quem tá nessa sala${grupo ? ` ${doNome(grupo.nome)}` : ''}. Fora da sala, o grupo vê só o status que você marca.`}</p>
        <div className="c-li" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Usar meu GPS de verdade</span>
            <span className="c-xs c-mute">Desenha o seu ponto real no mapa. Os números da demonstração continuam simulados.</span>
          </span>
          <button type="button" className={gps ? 'c-sw on' : 'c-sw'} role="switch" aria-checked={!!gps} aria-label="Usar meu GPS de verdade" onClick={() => { setFolha(null); alternarGps() }} />
        </div>
        {!sozinho && sessao && <p className="c-xs c-mute">Mapa da sala {mapaSala ? 'ligado' : 'desligado'} · quem abriu muda em Ajustes da sessão.</p>}
      </Sheet>

      <Sheet
        open={folha === 'gps'}
        onClose={() => setFolha(null)}
        eyebrow="Pedido de localização"
        title="Usar sua localização de verdade?"
        footer={
          <div className="c-row" style={{ gap: 8 }}>
            <button type="button" className="c-btn sec" style={{ flex: 1 }} onClick={() => setFolha(null)}>
              Agora não
            </button>
            <button
              type="button"
              className="c-btn"
              style={{ flex: 1 }}
              onClick={() => {
                update((d) => {
                  d.settings.privacidade.localizacao = true
                })
                setFolha(null)
                ligarGps()
              }}
            >
              Permitir
            </button>
          </div>
        }
      >
        <p className="c-sm c-mute">O app usa o GPS só durante o treino, pra desenhar o seu ponto no mapa. Só quem tá na sala vê. Dá pra desligar quando quiser em Configurações.</p>
      </Sheet>

      <Sheet open={folha === 'recados'} onClose={() => setFolha(null)} eyebrow={sozinho ? 'Durante o treino' : `Sala${grupo ? ` ${doNome(grupo.nome)}` : ''}`} title="Recados do treino">
        {!sozinho && (
          <>
            <p className="c-xs c-mute">Na sala: {['Você', ...c.outros.map((o) => o.nome)].join(', ')}. Carinho não é moeda: recado não vale XP.</p>
            <div className="c-row c-wrap" role="group" aria-label="Mandar um recado rápido" style={{ gap: 8 }}>
              {Object.keys(RESPOSTAS).map((t) => (
                <button key={t} type="button" className="c-chip" onClick={() => mandarRecado(t)}>
                  {t}
                </button>
              ))}
            </div>
          </>
        )}
        {c.recados.filter((r) => r.em <= c.segTotal).length === 0 && <p className="c-sm c-mute">Nenhum recado ainda.</p>}
        <div className="c-col" style={{ gap: 8 }}>
          {[...c.recados]
            .filter((r) => r.em <= c.segTotal)
            .reverse()
            .map((r) => {
              const p = r.deId === 'ana' || r.deId === 'roger' || r.deId === db.meId || c.outros.some((o) => o.id === r.deId) ? S.pessoa(db, r.deId) : null
              const url = audios.current.get(r.id)
              return (
                <div key={r.id} className="c-row" style={{ gap: 10, alignItems: 'flex-start' }}>
                  {p ? <img className={r.deId === db.meId ? 'c-av s me' : 'c-av s g'} src={p.foto} alt="" /> : <span className="c-lico" style={{ width: 28, height: 28 }} aria-hidden="true" />}
                  <div className="c-col c-f1" style={{ gap: 1 }}>
                    <span className="c-xs c-mute">
                      {r.tipo === 'voz' ? `Voz ${doNutri(db, r.deId)}` : nomeDe(r.deId)} · {fmtTempo(r.em)}
                    </span>
                    <span className="c-sm">{r.texto}</span>
                    {url && (
                      <button type="button" className="c-lk" onClick={() => void new Audio(url).play()} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', font: 'inherit', alignSelf: 'flex-start', minHeight: 32 }}>
                        Ouvir
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
        </div>
      </Sheet>

      <Sheet open={folha === 'fotos'} onClose={() => setFolha(null)} eyebrow="Vai pro cartão do treino" title="Fotos do treino" footer={<button type="button" className="c-btn sec" onClick={() => { setFolha(null); inputFoto.current?.click() }}>Tirar outra foto</button>}>
        {c.fotos.length === 0 && <p className="c-sm c-mute">Nenhuma foto ainda.</p>}
        {[...c.fotos].reverse().map((f) => (
          <figure key={f.id} className="c-col" style={{ gap: 6, margin: 0 }}>
            <img src={f.src} alt={`Foto do km ${fmtKm(f.km)}`} style={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 'var(--c-r2)', display: 'block' }} />
            <figcaption className="c-xs c-mute">
              {f.deId === db.meId ? 'Você' : nomeDe(f.deId)} · {f.km < 0.1 ? 'largada' : `km ${fmtKm(f.km, Number.isInteger(f.km) ? 0 : 1)}`}
            </figcaption>
          </figure>
        ))}
      </Sheet>
    </Screen>
  )
}

/** Onde "Você" fica no mapa, como no desenho: um pouco à esquerda e abaixo do meio (o recado e a foto do km ficam livres). */
const FOCO_MAPA = { x: 150 / 390, base: 118 }

const ESTILO_ACAO: CSSProperties = { minHeight: 52, padding: '5px calc(4px - (var(--c-fs) - 1) * 16px)', gap: 3 }

function BotaoFoto({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="c-opt col" aria-label="Tirar foto pro cartão do treino" onClick={onClick} style={ESTILO_ACAO}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
      Foto
    </button>
  )
}

function Gravando({ desde }: { desde: number }) {
  const [, set] = useState(0)
  useEffect(() => {
    const t = setInterval(() => set((n) => n + 1), 500)
    return () => clearInterval(t)
  }, [])
  return <>{fmtTempo((Date.now() - desde) / 1000)}</>
}

/** "Bora, Yuri! Tô logo ali." → ["Bora, Yuri!", "Tô logo ali."] */
const frases = (t: string) => (t.match(/[^!?.]+[!?.]*/g) ?? [t]).map((f) => f.trim()).filter(Boolean)

/** Distância até a pessoa: "25 m", "1,2 km". */
const distTexto = (m: number) => (m >= 1000 ? `${fmtKm(m / 1000, 1)} km` : `${m} m`)

/** Distância na tela: 2 casas no primeiro km (pra largada andar), 1 casa depois, como no desenho ("3,2 km"). */
const kmTela = (km: number) => (km < 1 ? fmtKm(km, 2) : fmtKm(Math.floor(km * 10) / 10, 1))

/**
 * Uma linha de números grandes que sempre cabe na largura: se a fonte do tema (a Unbounded do Neon é
 * larga) ou o texto grande não couberem, diminui só os números (--k), sem quebrar nem rolar de lado.
 */
function LinhaNumeros({ style, children }: { style: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ajustar = () => {
      const k0 = Number(el.style.getPropertyValue('--k')) || 1
      const celulas = Array.from(el.children).filter((x) => x.tagName !== 'I') as HTMLElement[]
      const divisores = Array.from(el.children).filter((x) => x.tagName === 'I') as HTMLElement[]
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0
      const fixo = divisores.reduce((t, d) => t + d.getBoundingClientRect().width, 0) + gap * Math.max(0, el.children.length - 1)
      // largura do conteúdo (não da caixa, que estica até a coluna)
      const larg = (x: Element) => {
        const r = document.createRange()
        r.selectNodeContents(x)
        return r.getBoundingClientRect().width
      }
      const medidas = celulas.map((c) => {
        const num = c.querySelector('[data-num]')
        const nw = num ? larg(num) / k0 : 0
        const outros = Array.from(c.children).filter((x) => x !== num).reduce((m, x) => Math.max(m, larg(x)), 0)
        return { nw, outros }
      })
      const tem = el.clientWidth - 2
      const total = (k: number) => fixo + medidas.reduce((t, m) => t + Math.max(m.nw * k, m.outros), 0)
      let k = 1
      if (total(1) > tem) {
        let lo = 0.5
        let hi = 1
        for (let i = 0; i < 14; i++) {
          const mid = (lo + hi) / 2
          if (total(mid) > tem) hi = mid
          else lo = mid
        }
        k = Math.floor(lo * 1000) / 1000
      }
      if (Math.abs(k - k0) > 0.004) el.style.setProperty('--k', String(k))
    }
    ajustar()
    const ro = new ResizeObserver(ajustar)
    ro.observe(el)
    return () => ro.disconnect()
  })
  return (
    <div ref={ref} style={style}>
      {children}
    </div>
  )
}

function Fragmento({ divisor, children }: { divisor: boolean; children: ReactNode }) {
  return (
    <>
      {divisor && <i aria-hidden="true" style={{ background: 'var(--c-div)' }} />}
      {children}
    </>
  )
}

/**
 * "Só o grupo vê" (abre Localização e GPS). Com texto grande, se o texto não couber ao lado do
 * "Ao vivo", fica só o cadeado (o nome continua no aria-label) em vez de aparecer cortado.
 */
function TagLocal({ texto, onClick }: { texto: string; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [soIcone, setSoIcone] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    const linha = el?.parentElement
    if (!el || !linha) return
    const ctx = document.createElement('canvas').getContext('2d')
    const medir = () => {
      if (!ctx) return
      const cs = getComputedStyle(el)
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const gapLinha = parseFloat(getComputedStyle(linha).columnGap) || 0
      const irmaos = Array.from(linha.children).filter((x) => x !== el && getComputedStyle(x).position !== 'absolute')
      const livre = linha.clientWidth - irmaos.reduce((t, x) => t + (x as HTMLElement).offsetWidth, 0) - gapLinha * irmaos.length
      const precisa = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 13 + (parseFloat(cs.columnGap) || 6) + ctx.measureText(texto).width + 2
      setSoIcone(precisa > livre)
    }
    medir()
    // a linha e os vizinhos (o "Ao vivo" cresce com o tamanho do texto e a fonte do tema)
    const ro = new ResizeObserver(medir)
    ro.observe(linha)
    for (const x of Array.from(linha.children)) if (x !== el) ro.observe(x)
    return () => ro.disconnect()
  }, [texto])
  return (
    <button ref={ref} type="button" className="c-tag" onClick={onClick} aria-label={`${texto} sua localização. Ajustes de localização e GPS`} style={{ marginLeft: 'auto', flex: 'none', height: 30, minWidth: 30, borderRadius: 15, padding: soIcone ? '0 9px' : '0 11px', border: 0, color: 'var(--c-text)', background: 'var(--c-ctl)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)', cursor: 'pointer', font: 'inherit', fontSize: 'calc(12px * var(--c-fs))', fontWeight: 600, whiteSpace: 'nowrap' }}>
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      {!soIcone && texto}
    </button>
  )
}

function ModLinha({ m }: { m: Modalidade }) {
  return m === 'caminhada' ? (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <circle cx="13" cy="4" r="2" />
      <path d="M12.5 8L11 14l-3 7M11 14l3 3 1 4M12.5 8L9 10.5 8 13M12.5 8l2.5 3 2.5.5" />
    </svg>
  ) : (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <circle cx="14" cy="5" r="2" />
      <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
    </svg>
  )
}

function Stat({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="c-col c-ctr" style={{ gap: 2, padding: '10px 4px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
      <b className="c-num" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>
        {valor}
      </b>
      <span className="c-xs c-mute">{rotulo}</span>
    </div>
  )
}

/** Quem tá com você: a distância de cada um até você, sem ranking e sem "na frente/atrás". */
function QuemTaComVoce({ outros, meFoto, grupoNome, total, mapaSala }: { outros: { id: string; nome: string; dist: number; frente: boolean; chegou: boolean; person?: { foto: string } }[]; meFoto: string; grupoNome: string; total: number; mapaSala: boolean }) {
  // na linha: o mais perto no primeiro terço e o mais longe na ponta (sem ranking: é só a distância até você)
  const n = outros.length
  const xs = outros.map((_, i) => (n === 1 ? 1 : 0.3 + (0.7 * i) / (n - 1)))
  // largura de cada rótulo: o espaço entre duas fotos (com texto grande, quebra em vez de encostar no vizinho)
  const larg = n > 1 ? `min(126px, calc((100% - 42px) * ${(0.7 / (n - 1)).toFixed(4)} - 6px))` : '126px'
  const rotulos = outros.map((o, i) => {
    const fim = xs[i] > 0.99
    const pertinho = o.dist < 40
    // quem está um pouco mais pra frente segura o ritmo pra você (como no desenho: "90 m · te esperando")
    const esperando = o.frente && o.dist >= 60 && o.dist <= 400
    const texto = !mapaSala ? 'na corrida' : o.chegou ? 'chegou · te esperando' : o.dist < 10 ? 'do seu lado' : pertinho ? `pertinho · ${o.dist} m` : esperando ? `${o.dist} m · te esperando` : distTexto(o.dist)
    const st: CSSProperties = fim ? { position: 'absolute', right: 0, top: 0, maxWidth: larg, alignItems: 'flex-end', textAlign: 'right' } : { position: 'absolute', left: `calc(${xs[i] * 100}% - ${xs[i] * 42}px + 21px - ${larg} / 2)`, top: 0, width: larg, alignItems: 'center', textAlign: 'center' }
    return { id: o.id, nome: o.nome, texto, fim, st, destaque: pertinho && mapaSala && !o.chegou }
  })
  return (
    <section className="c-card" aria-label="Quem tá com você" style={{ padding: '11px 16px 10px', gap: 8 }}>
      <div className="c-row c-sb" style={{ gap: 8 }}>
        <h2 className="c-d c-h3">Quem tá com você</h2>
        <span className="c-tag g">
          {grupoNome} · {total} de {total}
        </span>
      </div>
      <div style={{ position: 'relative', height: 46 }}>
        <i aria-hidden="true" style={{ position: 'absolute', left: 24, right: 22, top: 21, height: 4, borderRadius: 2, background: 'linear-gradient(90deg, var(--c-text), var(--c-grp))', boxShadow: '0 0 calc(10px * var(--c-glow)) color-mix(in srgb, var(--c-grp) 45%, transparent)' }} />
        <img className="c-av me" src={meFoto} alt="Você" style={{ position: 'absolute', left: 0, top: 0, width: 46, height: 46 }} />
        {outros.map((o, i) => (
          <img key={o.id} className="c-av g" src={o.person?.foto ?? '/fotos/av1.jpg'} alt={o.nome} style={{ position: 'absolute', left: `calc(${xs[i] * 100}% - ${xs[i] * 42}px)`, top: 2, width: 42, height: 42 }} />
        ))}
      </div>
      {/* rótulos: absolutos sob cada foto; a cópia invisível empilhada dá a altura (cresce com texto grande) */}
      <div style={{ position: 'relative' }}>
        <div aria-hidden="true" style={{ display: 'grid', visibility: 'hidden', marginBottom: -4.5 }}>
          <span className="c-sm c-b" style={{ gridArea: '1 / 1' }}>
            Você
          </span>
          {rotulos.map((r) => (
            <span key={r.id} className="c-col" style={{ gridArea: '1 / 1', ...(r.fim ? { maxWidth: larg } : { width: larg }) }}>
              <span className="c-sm c-b">{r.nome}</span>
              <span className="c-xs c-b">{r.texto}</span>
            </span>
          ))}
        </div>
        <span className="c-col" style={{ position: 'absolute', left: 0, top: 0 }}>
          <span className="c-sm c-b">Você</span>
        </span>
        {rotulos.map((r) => (
          <span key={r.id} className="c-col" style={r.st}>
            <span className="c-sm c-b">{r.nome}</span>
            <span className={r.destaque ? 'c-xs c-tg c-b c-tn' : 'c-xs c-mute c-tn'}>{r.texto}</span>
          </span>
        ))}
      </div>
    </section>
  )
}

/** Treino dessa sessão já terminou. */
function Acabou({ s }: { s: Session }) {
  const { db } = useDB()
  return (
    <Screen nav={false} padTop={52}>
      <div className="c-hd">
        <Link className="c-bk" href={R.inicio} aria-label="Voltar pro Início">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      </div>
      <section className="c-card" style={{ gap: 10 }}>
        <span className="c-lbl">{s.titulo}</span>
        <h1 className="c-d c-h2">Esse treino já terminou</h1>
        <p className="c-sm c-mute">Seu treino dessa sessão já foi gravado. Veja o resumo ou comece outro.</p>
        <Link className="c-btn" href={R.resumo}>
          Ver o resumo
        </Link>
        <Link className="c-btn sec" href={`${R.aoVivo}?sozinho=1&mod=${s.modalidade === 'caminhada' ? 'caminhada' : 'corrida'}`}>
          {`Treinar ${gEu(db, 'sozinho', 'sozinha')} agora`}
        </Link>
        <Link className="c-lk" href={R.treinar} style={{ alignSelf: 'center' }}>
          Abrir uma sala nova
        </Link>
      </section>
    </Screen>
  )
}

/** Reduz a foto (até `max` px) e devolve em JPEG (data URL), pra caber no aparelho. */
function reduzirFoto(f: File, max: number): Promise<string> {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.round(img.width * k)
      cv.height = Math.round(img.height * k)
      const ctx = cv.getContext('2d')
      if (!ctx) return erro(new Error('sem canvas'))
      ctx.drawImage(img, 0, 0, cv.width, cv.height)
      URL.revokeObjectURL(url)
      ok(cv.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => erro(new Error('imagem'))
    img.src = url
  })
}
