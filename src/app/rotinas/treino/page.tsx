'use client'
// Player de passos da rotina (sozinho com áudio guiado): cada passo com cronômetro regressivo
// (aquece, corre, anda...), a voz no fone ("agora corre, 3 min!"), pausar, voltar e pular passo,
// e o fim do treino pela economia (finishWorkout com a rotina: +100 treino, e a rotina anda).
// Fica guardado no aparelho: dá pra sair da tela e voltar com o cronômetro rodando.
// ?rotina=<id>&semana=<n>&n=<n> (sem semana/n: o próximo treino da rotina).
import Link from 'next/link'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { BackButton, Screen, ScreenSkeleton, Sheet, XPTag, useModoJogo, useToast } from '@/components'
import { useDB, useMe } from '@/lib/store'
import * as S from '@/lib/selectors'
import { finishWorkout, fmtKm, validarTreino } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Modalidade } from '@/lib/types'
import { ALTURA_BLOCO, FALA_BLOCO, NOME_BLOCO, TOM_BLOCO, kmEstimado, lugarDoTreino, passosDo, treinoDa, type Passo } from '../_lib/rotinas'
import { calar, falar, temVoz, vibrar } from '../_lib/voz'
import { SeloVerificado } from '../_components/icones'
import { FotoPro } from '@/app/profissionais/_components/FotoPro'
import { gEu } from '@/lib/pessoa'
import { chaveDaSessao } from '@/lib/persist'

// por sessão (conta ou visitante): o player de uma conta não aparece pra outra no mesmo aparelho
const CHAVE = () => chaveDaSessao('tb3:rotina-player:v1')

interface Estado {
  v: 1
  meId: string
  chave: string // rotina|semana|n
  clockBase: string
  idx: number
  gasto: number[] // segundos em cada passo
  rodando: boolean
  ultimo: number // Date.now do último tique
  comecou: boolean
  fim: boolean
}

function ler(): Estado | null {
  try {
    const x = JSON.parse(localStorage.getItem(CHAVE()) ?? 'null') as Estado | null
    return x && x.v === 1 ? x : null
  } catch {
    return null
  }
}
function gravar(e: Estado | null) {
  try {
    if (e) localStorage.setItem(CHAVE(), JSON.stringify(e))
    else localStorage.removeItem(CHAVE())
  } catch {
    // aparelho sem armazenamento: o player segue só na memória
  }
}

const mmss = (s: number) => {
  const v = Math.max(0, Math.ceil(s))
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`
}

export default function PlayerPage() {
  return (
    <Suspense fallback={<ScreenSkeleton header="interna" padTop={40} cards={[360, 160, 300]} />}>
      <Player />
    </Suspense>
  )
}

function Player() {
  const { db, update, ready } = useDB()
  const me = useMe()
  const router = useRouter()
  const params = useSearchParams()
  const toast = useToast()
  const { completo } = useModoJogo()
  const rid = params?.get('rotina') ?? S.minhaRotina(db)?.rotina.id ?? null
  const r = rid ? db.routines.find((x) => x.id === rid) : undefined
  const semana = Number(params?.get('semana')) || undefined
  const n = Number(params?.get('n')) || undefined
  const t = r ? treinoDa(r, semana, n) : null
  const passos = useMemo<Passo[]>(() => (t ? passosDo(t) : []), [t])
  const durs = useMemo(() => passos.map((p) => p.min * 60), [passos])
  const total = durs.reduce((a, b) => a + b, 0)
  const chave = r && t ? `${r.id}|${t.semana}|${t.n}` : ''

  const [e, setE] = useState<Estado | null>(null)
  const eRef = useRef<Estado | null>(null)
  const [som, setSom] = useState(true)
  const somRef = useRef(true)
  const [sair, setSair] = useState(false)
  const [resultado, setResultado] = useState<{ motivo: string } | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    somRef.current = som
  }, [som])
  useEffect(() => {
    if (ready) setSom(db.settings.telaTreino.voz !== 'nenhuma')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // começa ou retoma o que estava rodando neste aparelho
  useEffect(() => {
    if (!ready || !chave) return
    const salvo = ler()
    const novo: Estado = { v: 1, meId: db.meId, chave, clockBase: db.clock, idx: 0, gasto: durs.map(() => 0), rodando: false, ultimo: Date.now(), comecou: false, fim: false }
    const x = salvo && salvo.chave === chave && salvo.meId === db.meId && salvo.clockBase === db.clock && salvo.gasto.length === durs.length ? salvo : novo
    eRef.current = x
    setE({ ...x })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, chave])

  const anunciar = useCallback(
    (i: number) => {
      const p = passos[i]
      if (!p) return
      const texto = `${FALA_BLOCO[p.tipo][0].toUpperCase()}${FALA_BLOCO[p.tipo].slice(1)}, ${p.min} ${p.min === 1 ? 'minuto' : 'minutos'}${p.reps ? `. ${p.rep} de ${p.reps}` : ''}!`
      setAviso(texto)
      vibrar([80, 60, 80])
      if (somRef.current) falar(texto)
    },
    [passos],
  )

  const salvarE = (x: Estado) => {
    eRef.current = x
    gravar(x)
    setE({ ...x, gasto: [...x.gasto] })
  }

  // o cronômetro (tempo de verdade: é o treino da pessoa)
  useEffect(() => {
    if (!e?.rodando) return
    const id = window.setInterval(() => {
      const x = eRef.current
      if (!x || !x.rodando) return
      const agora = Date.now()
      let dt = (agora - x.ultimo) / 1000
      x.ultimo = agora
      while (dt > 0 && x.idx < durs.length) {
        const falta = durs[x.idx] - x.gasto[x.idx]
        if (dt < falta) {
          x.gasto[x.idx] += dt
          if (falta - dt <= 10 && falta > 10 && somRef.current && x.idx < durs.length - 1) falar('Faltam 10 segundos')
          dt = 0
        } else {
          x.gasto[x.idx] = durs[x.idx]
          dt -= falta
          x.idx += 1
          if (x.idx < durs.length) anunciar(x.idx)
        }
      }
      if (x.idx >= durs.length) {
        x.idx = durs.length - 1
        x.rodando = false
        x.fim = true
        if (somRef.current) falar(`Treino feito! Boa, ${me.nome}.`)
        vibrar([200, 100, 200])
      }
      salvarE(x)
    }, 250)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e?.rodando, durs, anunciar])

  useEffect(() => () => calar(), [])

  if (!ready || !e) return <ScreenSkeleton header="interna" padTop={40} cards={[360, 160, 300]} />
  if (!r || !t || !passos.length) {
    return (
      <Screen nav={false} padTop={40}>
        <div className="c-hd">
          <BackButton href={R.rotinas} label="Voltar pras rotinas" />
          <h1 className="c-d c-h1">Treino guiado</h1>
        </div>
        <section className="c-card" style={{ gap: 10 }}>
          <p className="c-sm">Não achamos esse treino. Escolhe uma rotina pra começar.</p>
          <Link className="c-btn" href={R.rotinas}>
            Ver as rotinas
          </Link>
        </section>
      </Screen>
    )
  }

  const p = passos[e.idx]
  const restante = durs[e.idx] - e.gasto[e.idx]
  const feitoSeg = e.gasto.reduce((a, b) => a + b, 0)
  const proximo = passos[e.idx + 1]
  const comMapa = r.modalidade === 'corrida' || r.modalidade === 'caminhada'
  const km = comMapa ? kmEstimado(passos, e.gasto) : 0
  const pro = r.responsavel.profissionalId ? db.professionals.find((x) => x.id === r.responsavel.profissionalId) : undefined
  const minhaRotina = S.minhaRotina(db)?.rotina.id === r.id
  const prev = S.previsaoXP(db, null, true)

  const tocar = () => {
    const x = eRef.current!
    if (x.fim) return
    x.rodando = !x.rodando
    x.ultimo = Date.now()
    if (x.rodando && !x.comecou) {
      x.comecou = true
      anunciar(x.idx)
    } else if (x.rodando) {
      setAviso('Bora de novo!')
      if (somRef.current) falar('Bora de novo!')
    } else {
      setAviso('Pausado. Seu tempo parou.')
      calar()
    }
    salvarE(x)
  }
  const irPara = (i: number) => {
    const x = eRef.current!
    if (i < 0 || i >= durs.length) return
    // voltar refaz o passo (e os que vêm depois dele); pular deixa o que foi feito como está
    if (i <= x.idx) for (let k = i; k < durs.length; k++) x.gasto[k] = 0
    else if (x.gasto[i] >= durs[i]) x.gasto[i] = 0
    x.idx = i
    x.fim = false
    x.ultimo = Date.now()
    if (x.rodando || x.comecou) anunciar(i)
    salvarE(x)
  }

  const finalizar = (completar: boolean) => {
    const x = eRef.current!
    const gasto = completar ? durs.slice() : x.gasto.slice()
    const seg = Math.round(gasto.reduce((a, b) => a + b, 0))
    const dur = Math.max(1, Math.round(seg / 60))
    const kmF = comMapa ? kmEstimado(passos, gasto) : null
    const nadou = passos.reduce((s, pp, i) => s + (pp.tipo === 'nada' ? gasto[i] / 60 : 0), 0)
    const metros = r.modalidade === 'natacao' ? Math.round((nadou * 25) / 25) * 25 : null
    const placeId = lugarDoTreino(db, r)
    const passosTot = kmF ? Math.round(kmF * (r.modalidade === 'caminhada' ? 1400 : 1250)) : null
    let res: ReturnType<typeof finishWorkout> | null = null
    calar()
    update((d) => {
      res = finishWorkout(d, {
        modalidade: r.modalidade as Modalidade,
        inicio: d.clock,
        duracaoMin: dur,
        km: kmF,
        tempoSeg: comMapa ? seg : null,
        metros,
        passos: passosTot,
        placeId,
        rotinaId: r.id,
        titulo: `Treino ${t.n} · ${r.titulo}`,
        comIds: [],
      })
      if (passosTot) d.health.passosHoje += passosTot
      d.health.minutosHoje += dur
    })
    gravar(null)
    eRef.current = null
    const fim = res as ReturnType<typeof finishWorkout> | null
    if (fim && !fim.ok) {
      setSair(false)
      setResultado({ motivo: fim.motivo ?? 'O treino não validou.' })
      return
    }
    router.push(R.resumo)
  }

  const descartar = () => {
    calar()
    gravar(null)
    eRef.current = null
    toast('Treino descartado. Nada foi salvo.')
    router.push(R.rotinas)
  }

  const durMin = Math.max(1, Math.round(feitoSeg / 60))
  const motivo = validarTreino(db, { modalidade: r.modalidade, duracaoMin: durMin, km: comMapa ? km : null, tempoSeg: comMapa ? Math.round(feitoSeg) : null, metros: r.modalidade === 'natacao' ? Math.round(feitoSeg / 60) * 25 : null, placeId: lugarDoTreino(db, r), rotinaId: r.id })

  if (resultado) {
    return (
      <Screen nav={false} padTop={40}>
        <div className="c-hd">
          <BackButton href={R.rotinas} label="Voltar pras rotinas" />
          <h1 className="c-d c-h1">Treino salvo</h1>
        </div>
        <section className="c-card" style={{ gap: 10 }}>
          <span className="c-lbl">Ainda não contou</span>
          <p className="c-sm">{resultado.motivo}</p>
          <p className="c-xs c-mute">Sem culpa: fica no seu histórico. Se achar que contou, dá pra contestar na Evolução.</p>
          <Link className="c-btn" href={R.rotinas}>
            Voltar pras rotinas
          </Link>
          <Link className="c-btn sec in" href={R.evolucao}>
            Ver na Evolução
          </Link>
        </section>
      </Screen>
    )
  }

  return (
    <Screen nav={false} padTop={40}>
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.rotinas} label={e.rodando ? 'Voltar pras rotinas (o treino continua rodando)' : 'Voltar pras rotinas'} />
        <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-lbl">{`${gEu(db, 'Sozinho', 'Sozinha')} com áudio guiado`}</span>
          <h1 className="c-d c-h1">Treino {t.n}</h1>
        </div>
        <button type="button" className="c-icobtn" aria-pressed={som} aria-label={som ? 'Voz no fone ligada. Desligar' : 'Voz no fone desligada. Ligar'} onClick={() => setSom((s) => !s)}>
          {som ? (
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
            </svg>
          ) : (
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              <path d="M17 9l5 6M22 9l-5 6" />
            </svg>
          )}
        </button>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        {r.titulo} · {t.titulo}
      </p>

      {/* o passo de agora, com o cronômetro */}
      <section className="c-card hi" aria-labelledby="passo-t" style={{ gap: 12, alignItems: 'stretch' }}>
        <div className="c-row c-sb">
          <span className="c-lbl">
            Passo {e.idx + 1} de {passos.length}
          </span>
          {p.reps ? (
            <span className="c-tag g">
              {p.rep} de {p.reps}
            </span>
          ) : (
            <span className="c-tag">{NOME_BLOCO[p.tipo]}</span>
          )}
        </div>
        <div className="c-col c-ctr" style={{ gap: 2, textAlign: 'center' }}>
          <h2 className="c-d" id="passo-t" style={{ fontSize: 'calc(44px * var(--c-dz) * var(--c-fs))', lineHeight: 1 }}>
            {e.fim ? 'Treino feito!' : NOME_BLOCO[p.tipo]}
          </h2>
          <span className="c-num" role="timer" aria-live="off" aria-label={`Faltam ${mmss(restante)} neste passo`} style={{ fontSize: 'calc(76px * var(--c-dz) * var(--c-fs))', lineHeight: 1 }}>
            {e.fim ? mmss(feitoSeg) : mmss(restante)}
          </span>
          <span className="c-sm c-mute">{e.fim ? 'tempo total' : `${p.min} ${p.min === 1 ? 'minuto' : 'minutos'} neste passo`}</span>
        </div>
        <div className="c-bar a" role="progressbar" aria-label="Progresso do passo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((e.gasto[e.idx] / durs[e.idx]) * 100)}>
          <i style={{ width: `${Math.min(100, (e.gasto[e.idx] / durs[e.idx]) * 100)}%` }} />
        </div>
        <p className="c-sm" aria-live="polite" style={{ minHeight: 20, textAlign: 'center' }}>
          {e.fim ? `Boa, ${me.nome}! Agora é só salvar.` : !e.comecou ? 'Toca no play e põe o fone: a voz avisa cada troca.' : aviso ?? ''}
        </p>

        <div className="c-row" style={{ gap: 18, justifyContent: 'center' }}>
          <button type="button" className="c-icobtn" aria-label="Voltar ao passo anterior" onClick={() => irPara(e.idx - 1)} disabled={e.idx === 0} style={{ opacity: e.idx === 0 ? 0.4 : 1 }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 5h2v14H6zM20 5v14L9 12z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={e.fim ? () => finalizar(false) : tocar}
            aria-label={e.fim ? 'Salvar o treino' : e.rodando ? 'Pausar' : e.comecou ? 'Continuar' : 'Começar o treino'}
            style={{ width: 76, height: 76, borderRadius: '50%', border: 0, cursor: 'pointer', background: 'linear-gradient(180deg, var(--c-acc2), var(--c-acc3))', color: 'var(--c-acc-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--c-card-sh)' }}
          >
            {e.fim ? (
              <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12l5 5 9-10" />
              </svg>
            ) : e.rodando ? (
              <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1.2" />
                <rect x="14" y="4" width="4" height="16" rx="1.2" />
              </svg>
            ) : (
              <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 4 }}>
                <path d="M7 4.5v15l12.5-7.5z" />
              </svg>
            )}
          </button>
          <button type="button" className="c-icobtn" aria-label="Pular pro próximo passo" onClick={() => irPara(e.idx + 1)} disabled={e.idx >= passos.length - 1} style={{ opacity: e.idx >= passos.length - 1 ? 0.4 : 1 }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M16 5h2v14h-2zM4 5v14l11-7z" />
            </svg>
          </button>
        </div>
        {proximo && !e.fim && (
          <span className="c-xs c-mute" style={{ textAlign: 'center' }}>
            Depois: <b style={{ color: 'var(--c-text)' }}>{proximo.nome.toLowerCase()}</b>
          </span>
        )}
      </section>

      {/* o treino inteiro: barrinhas, tempo e distância estimada */}
      <section className="c-card" aria-label="O treino inteiro" style={{ gap: 10 }}>
        <div className="c-row c-sb">
          <span className="c-b">
            {mmss(feitoSeg)} <span className="c-mute c-sm">de {mmss(total)}</span>
          </span>
          {comMapa && <span className="c-sm c-mute c-tn">~{fmtKm(km, 2)} km</span>}
        </div>
        <div role="img" aria-label={`Passo ${e.idx + 1} de ${passos.length}`} style={{ display: 'flex', gap: 3, height: 34, alignItems: 'flex-end' }}>
          {passos.map((pp, i) => (
            <i
              key={pp.i}
              style={{
                flex: pp.min,
                height: ALTURA_BLOCO[pp.tipo],
                borderRadius: ALTURA_BLOCO[pp.tipo] > 30 ? 5 : 4,
                background: i === e.idx && !e.fim ? 'var(--c-acc2)' : i < e.idx || e.fim ? `color-mix(in srgb, var(--c-grp) ${Math.max(40, TOM_BLOCO[pp.tipo] + 20)}%, transparent)` : `color-mix(in srgb, var(--c-text) ${TOM_BLOCO[pp.tipo]}%, transparent)`,
              }}
            />
          ))}
        </div>
        <div className="c-legend c-wrap" style={{ rowGap: 4 }}>
          <span>
            <i className="c-dot" style={{ borderRadius: 3, background: 'var(--c-grp)' }} />
            feito
          </span>
          <span>
            <i className="c-dot" style={{ borderRadius: 3, background: 'var(--c-acc2)' }} />
            agora
          </span>
          <span>
            <i className="c-dot" style={{ borderRadius: 3, background: 'color-mix(in srgb, var(--c-text) 30%, transparent)' }} />
            vem
          </span>
        </div>
        {comMapa && <p className="c-xs c-mute">Sem GPS no áudio guiado: a distância é uma estimativa pelo tempo de cada passo.</p>}
      </section>

      {/* os passos (toca pra ir direto) */}
      <section className="c-list" aria-label="Passos do treino">
        {passos.map((pp, i) => {
          const feito = i < e.idx || (e.fim && i <= e.idx)
          const agora = i === e.idx && !e.fim
          return (
            <button key={pp.i} type="button" className="c-li" onClick={() => irPara(i)} aria-current={agora ? 'step' : undefined} aria-label={`${pp.nome}${pp.reps ? `, ${pp.rep} de ${pp.reps}` : ''}${feito ? ', feito' : agora ? ', agora' : ''}. Ir pra esse passo`} style={{ background: 'transparent', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', cursor: 'pointer', textAlign: 'left', minHeight: 48 }}>
              <span style={{ width: 26, height: 26, flex: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: feito ? 'var(--c-text)' : agora ? 'var(--c-acc2)' : 'var(--c-card2)', color: feito ? 'var(--c-card)' : agora ? 'var(--c-acc-ink)' : 'var(--c-mute)', font: '600 calc(12px * var(--c-fs))/1 var(--c-font)' }}>
                {feito ? (
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <span className={`c-f1 c-sm${agora ? ' c-b' : ''}`}>
                {pp.nome}
                {pp.reps ? <span className="c-mute"> · {pp.rep} de {pp.reps}</span> : null}
              </span>
              <span className="c-xs c-mute c-tn">{agora ? mmss(durs[i] - e.gasto[i]) : feito ? mmss(e.gasto[i]) : mmss(durs[i])}</span>
            </button>
          )
        })}
      </section>

      {/* quem responde pela rotina */}
      <div className="c-row c-xs" style={{ gap: 10, alignItems: 'flex-start', padding: '0 2px' }}>
        {pro && <FotoPro p={pro} lado={28} raio="50%" />}
        <span className="c-f1 c-mute" style={{ lineHeight: 1.45 }}>
          Rotina de <b style={{ color: 'var(--c-text)' }}>{r.responsavel.nome}</b>, {r.responsavel.cref}{' '}
          <span className="c-row" style={{ display: 'inline-flex', gap: 4, verticalAlign: 'middle', color: 'var(--c-text)' }}>
            <SeloVerificado size={13} fundo="var(--c-bg)" />
            <b>Registro verificado</b>
          </span>
          . Sentiu dor ou mal-estar, pare e procure um profissional.
        </span>
      </div>

      <div className="c-col" style={{ gap: 8 }}>
        {e.fim ? (
          <button type="button" className="c-btn" onClick={() => finalizar(false)}>
            Salvar o treino
          </button>
        ) : (
          <button type="button" className="c-btn sec in" onClick={() => setSair(true)} disabled={!e.comecou && feitoSeg === 0} style={{ opacity: !e.comecou && feitoSeg === 0 ? 0.5 : 1 }}>
            Terminar o treino
          </button>
        )}
        {!e.fim && (
          <button type="button" className="c-lk" onClick={() => finalizar(true)} style={{ alignSelf: 'flex-start', border: 0, background: 'none', padding: '8px 0', minHeight: 44, cursor: 'pointer', textAlign: 'left', whiteSpace: 'normal', lineHeight: 1.35 }}>
            Demonstração: completar os {t.totalMin} min no seu ritmo e salvar
          </button>
        )}
        {!minhaRotina && <p className="c-xs c-mute">Essa não é a sua rotina atual: o treino conta, mas a sua rotina não anda.</p>}
        {completo && (
          <p className="c-row c-xs c-mute" style={{ gap: 6 }}>
            Treino feito vale <XPTag xp={prev.total} />
          </p>
        )}
        {!temVoz() && <p className="c-xs c-mute">Seu aparelho não tem voz: o aviso de cada troca aparece aqui e vibra.</p>}
      </div>

      <Sheet
        open={sair}
        onClose={() => setSair(false)}
        eyebrow={`Você fez ${mmss(feitoSeg)} de ${mmss(total)}`}
        title="Terminar agora?"
        footer={
          <div className="c-col" style={{ gap: 8 }}>
            <button type="button" className="c-btn" onClick={() => setSair(false)}>
              Continuar o treino
            </button>
            <button type="button" className="c-btn sec in" onClick={() => finalizar(false)}>
              Terminar e salvar
            </button>
            <button type="button" className="c-lk" onClick={descartar} style={{ alignSelf: 'center', minHeight: 44 }}>
              Sair sem salvar
            </button>
          </div>
        }
      >
        <p className="c-sm">{motivo ? `Assim ainda não conta: ${motivo.charAt(0).toLowerCase()}${motivo.slice(1)}` : `Com ${durMin} min${comMapa ? ` e uns ${fmtKm(km, 1)} km` : ''} o treino já conta.`}</p>
        <p className="c-xs c-mute">{minhaRotina ? 'Salvar marca esse treino na sua rotina.' : 'O treino fica no seu histórico.'}</p>
      </Sheet>
    </Screen>
  )
}
