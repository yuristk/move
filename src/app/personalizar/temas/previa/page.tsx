'use client'
// CTemaPrevia · /personalizar/temas/previa?tema=neon — o Início em tela cheia no tema tocado,
// deslizando entre os temas; "Usar este" e "Voltar". Tema que ainda não é seu mostra o caminho (passe).
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtNum } from '@/lib/economy'
import type { Tema } from '@/lib/types'
import { BackButton, Icon, Screen, useModoJogo, useToast } from '@/components'
import { aplicarTema, faltamTexto, nomePaleta, paletaNoTema, restaurarVisual, temasInfo, visualDe, type TemaInfo } from '../_lib/visual'
import { PaletaDots, useMiniDados } from '../_components/Mini'
import { rotuloTema } from '../_components/TemaCard'
import { BotaoTema } from '../_components/BotaoTema'

function InicioEmTema({ t }: { t: TemaInfo }) {
  const { db } = useDB()
  const { completo, zen, leve } = useModoJogo()
  const d = useMiniDados()
  const eu = S.me(db)
  const g = S.grupoPrincipal(db)
  const seq = g ? S.sequencia(db, g.id) : null
  const agora = S.treinoDeAgora(db) ?? S.proximoTreino(db)
  const prev = agora ? S.previsaoXP(db, agora.session.id) : null
  const lp = S.levelProgress(eu.xp)
  const prox = S.nextFreePrize(db)
  const { paleta, pick } = paletaNoTema(t, db.settings)
  const naoLidos = S.avisosNaoLidos(db)
  const dia = (() => {
    const x = new Date(Date.parse(db.clock) - 3 * 3600_000)
    return `${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][x.getUTCDay()]}, ${x.getUTCDate()} ${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][x.getUTCMonth()]}`
  })()
  const h = new Date(Date.parse(db.clock) - 3 * 3600_000).getUTCHours()
  const saudacao = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
  return (
    <div
      className={`c-scope t-${t.id} a-${paleta}`}
      aria-hidden="true"
      style={{ height: 560, borderRadius: 28, overflow: 'hidden', padding: '18px 12px 0', display: 'flex', flexDirection: 'column', gap: 10, position: 'relative', ...(pick ? ({ '--pick': pick } as CSSProperties) : null) }}
    >
      <div className="c-row" style={{ gap: 10 }}>
        <img className="c-av me" src={eu.foto} alt="" style={{ width: 38, height: 38 }} />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">{dia}</span>
          <span className="c-d c-h3">
            {saudacao}, {eu.apelido || eu.nome}
          </span>
        </div>
        <span className="c-icobtn sm">
          <Icon name="sino" size={20} />
          {naoLidos > 0 && <span className="c-ping">{naoLidos}</span>}
        </span>
      </div>
      {g && (
        <div className="c-card hi ph" style={{ flex: 'none' }}>
          <div className="c-photo" style={{ height: 104, border: 0, borderRadius: 0 }}>
            <img src={g.capa} alt="" style={{ objectPosition: 'center 30%' }} />
            <div className="c-col" style={{ position: 'absolute', left: 12, right: 12, bottom: 8, color: 'var(--c-on-photo)', gap: 0 }}>
              <span className="c-lbl" style={{ color: 'var(--c-on-photo)' }}>
                {g.nome}
              </span>
              {zen ? (
                <span className="c-d c-h3">{g.agenda}</span>
              ) : (
                <span className="c-row" style={{ gap: 6, alignItems: 'flex-end' }}>
                  <Icon name="chama" size={20} color="var(--c-fire)" />
                  <span className="c-num" style={{ fontSize: 'calc(34px * var(--c-dz))', color: 'var(--c-fire)' }}>
                    {seq?.semanas ?? 0}
                  </span>
                  <span className="c-xs c-b" style={{ paddingBottom: 3 }}>
                    semanas
                  </span>
                </span>
              )}
            </div>
          </div>
          <div className="c-row" style={{ justifyContent: 'space-between', padding: '8px 12px 10px' }}>
            {d.dias.map((x, i) => (
              <span key={i} className={`c-dayck xs${x === 'g' ? ' g' : x === 's' ? ' s' : x === 'hj' ? ' hj' : ''}`} style={{ margin: 0 }} />
            ))}
            {!zen && seq && <span className="c-xs c-mute">{seq.fechaHoje ? `vira ${seq.vira}` : `${seq.semanas} sem.`}</span>}
          </div>
        </div>
      )}
      <div className="c-card" style={{ gap: 8, flex: 'none' }}>
        <span className="c-lbl">Treinar junto</span>
        <div className="c-row c-sb" style={{ gap: 6 }}>
          <span className="c-d c-h3" style={{ minWidth: 0 }}>
            {agora?.session.titulo ?? 'Treino sozinho'}
          </span>
          {agora && <span className="c-tag g">{agora.quando}</span>}
        </div>
        <div className="c-row c-sb">
          <span className="c-xs c-mute">{agora ? agora.session.localTexto : 'Quando quiser, no seu ritmo'}</span>
          {completo && prev && prev.total > 0 && <span className="c-xptag">+{prev.total} XP</span>}
        </div>
        <span className="c-btn" style={{ height: 46, fontSize: 'calc(19px * var(--c-dz) * var(--c-fs))' }}>
          {agora ? 'Entrar' : 'Treinar'}
        </span>
      </div>
      {completo && (
        <div className="c-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, flex: 'none' }}>
          <span className="c-lvl sm" style={{ '--s': '38px' } as CSSProperties}>
            <b>{lp.nivel}</b>
          </span>
          <span className="c-col c-f1" style={{ gap: 6 }}>
            <span className="c-row c-sb c-xs">
              <b>Passe · Nível {lp.nivel}</b>
              <span className="c-tn">
                <b>{fmtNum(lp.feito)}</b>
                <span className="c-mute"> / {fmtNum(lp.total)} XP</span>
              </span>
            </span>
            <span className="c-xp">
              <i style={{ width: `${lp.pct}%` }} />
              <u />
            </span>
          </span>
        </div>
      )}
      {leve && prox && (
        <div className="c-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, flex: 'none' }}>
          <span className="c-fig sm soon flat" style={{ width: 40, height: 40 }} />
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b c-sm">Próximo prêmio: {prox.rotulo || prox.nome}</span>
            <span className="c-xs c-mute">{faltamTexto(db, prox.faltam, 'leve')}</span>
          </span>
        </div>
      )}
      <span className="c-sk nav" style={{ margin: 'auto -12px 0', height: 46 }}>
        <i className="on" style={{ width: 14, height: 14 }} />
        <i style={{ width: 14, height: 14 }} />
        <i className="go" style={{ width: 26, height: 26 }} />
        <i style={{ width: 14, height: 14 }} />
        <i style={{ width: 14, height: 14 }} />
      </span>
    </div>
  )
}

export default function TemaPrevia() {
  const { db, update } = useDB()
  const router = useRouter()
  const toast = useToast()
  const { modo, zen, completo } = useModoJogo()
  const temas = temasInfo(db).filter((x) => !x.oculto && (!zen || x.liberado || x.emUso))
  const [idx, setIdx] = useState(0)
  const [iniciado, setIniciado] = useState(false)
  const trilho = useRef<HTMLDivElement>(null)

  // abre no tema do endereço (?tema=neon)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('tema') as Tema | null
    const i = temas.findIndex((x) => x.id === (q ?? db.settings.tema))
    if (i >= 0) {
      setIdx(i)
      requestAnimationFrame(() => {
        const el = trilho.current
        if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'instant' as ScrollBehavior })
        setIniciado(true)
      })
    } else setIniciado(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const t = temas[idx] ?? temas[0]

  const onScroll = useCallback(() => {
    const el = trilho.current
    if (!el) return
    if (!iniciado) return
    const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth))
    setIdx(i)
  }, [iniciado])

  // o endereço acompanha o tema da vez (dá pra compartilhar ou voltar nele)
  const idAtual = temas[idx]?.id
  useEffect(() => {
    if (iniciado && idAtual && !window.location.search.includes(`tema=${idAtual}`)) window.history.replaceState(window.history.state, '', `${R.temas}/previa?tema=${idAtual}`)
  }, [idAtual, iniciado])

  const ir = (i: number) => {
    const el = trilho.current
    if (!el) return
    const j = Math.max(0, Math.min(temas.length - 1, i))
    el.scrollTo({ left: j * el.clientWidth, behavior: 'smooth' })
  }

  const usar = () => {
    const antes = visualDe(db.settings)
    update((d) => aplicarTema(d, t.id))
    toast(
      <>
        Tema <b>{t.nome}</b> aplicado
      </>,
      { undo: () => update((d) => restaurarVisual(d, antes)) },
    )
  }

  if (!t) return null
  const r = rotuloTema(db, t, modo)
  const { paleta } = paletaNoTema(t, db.settings)
  const nomePal = paleta === 'livre' ? nomePaleta(db) : db.palettes.find((p) => p.paleta === paleta && p.origem !== 'passe')?.nome ?? paleta

  return (
    <Screen nav={false} style={{ gap: 12 }}>
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={`${R.temas}?previa=${t.id}`} label="Voltar pros temas" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Prévia em tela cheia</span>
          <h1 className="c-d c-h1">{t.nome}</h1>
        </div>
        <span className="c-xs c-mute c-tn" style={{ paddingBottom: 6 }}>
          {idx + 1} de {temas.length}
        </span>
      </div>

      <div
        ref={trilho}
        onScroll={onScroll}
        role="group"
        aria-roledescription="carrossel"
        aria-label="Temas: deslize pros lados"
        style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', margin: '0 -18px', scrollbarWidth: 'none', overscrollBehaviorX: 'contain' }}
      >
        {temas.map((x) => (
          <div key={x.id} style={{ flex: '0 0 100%', scrollSnapAlign: 'center', padding: '0 18px', display: 'flex', justifyContent: 'center' }}>
            <div className="c-mini" role="img" aria-label={`Seu Início no tema ${x.nome}`} style={{ width: '100%', maxWidth: 340, borderRadius: 36, padding: 7 }}>
              <InicioEmTema t={x} />
            </div>
          </div>
        ))}
      </div>

      <div className="c-row" style={{ justifyContent: 'center', gap: 0, marginTop: -4 }} role="tablist" aria-label="Escolher o tema da prévia">
        {temas.map((x, i) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={i === idx}
            aria-label={x.nome}
            onClick={() => ir(i)}
            style={{ width: 30, height: 44, border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <i style={{ width: i === idx ? 18 : 8, height: 8, borderRadius: 4, background: i === idx ? 'var(--c-sel)' : 'var(--c-line2)', transition: 'width .2s' }} />
          </button>
        ))}
      </div>

      <section className="c-card" aria-live="polite" style={{ gap: 10 }}>
        <div className="c-row c-sb" style={{ gap: 8 }}>
          <span className="c-col" style={{ gap: 2 }}>
            <span className="c-b">{t.nome}</span>
            <span className="c-xs c-mute">
              {t.fonteCurta} · {t.superficie}
            </span>
          </span>
          <span className={`c-tag ${r.tagCls}`}>{r.tag}</span>
        </div>
        <span className="c-row c-wrap" style={{ gap: '4px 8px' }}>
          <span className="c-xs c-mute">Paleta {nomePal}</span>
          <PaletaDots t={t} px={12} primeira={paleta} />
          {r.sub && <span className="c-xs c-mute">· {r.sub}</span>}
        </span>
        <p className="c-xs c-mute">{t.descricao}</p>
        <BotaoTema db={db} t={t} modo={modo} onUsar={usar} usarLabel="Usar este" />
        <div className="c-g2">
          <button type="button" className="c-btn ln in" onClick={() => ir(idx - 1)} disabled={idx === 0} aria-label="Tema anterior" style={idx === 0 ? { opacity: 0.45 } : undefined}>
            <Icon name="voltar" size={18} />
            Anterior
          </button>
          <button type="button" className="c-btn ln in" onClick={() => ir(idx + 1)} disabled={idx === temas.length - 1} aria-label="Próximo tema" style={idx === temas.length - 1 ? { opacity: 0.45 } : undefined}>
            Próximo
            <Icon name="avancar" size={18} />
          </button>
        </div>
        <button type="button" className="c-btn ln in" onClick={() => router.push(`${R.temas}?previa=${t.id}`)}>
          Voltar
        </button>
      </section>
      {!completo && !zen && <p className="c-xs c-mute" style={{ textAlign: 'center' }}>Tema se ganha treinando, sem sorteio.</p>}
      {completo && (
        <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
          Tema se ganha treinando, sem sorteio. O Premium não dá XP a mais.{' '}
          <Link className="c-lk" href={R.passe} style={{ minHeight: 0, display: 'inline' }}>
            Ver o passe
          </Link>
        </p>
      )}
    </Screen>
  )
}
