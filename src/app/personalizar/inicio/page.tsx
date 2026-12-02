'use client'
// /personalizar/inicio: o Início em modo edição (CEditarPainel).
// Mover (arrastar pela alça, setas do teclado ou "Mover pra cima / pra baixo"), tamanho P/G,
// esconder e mostrar (esconder nunca apaga), galeria, desfazer com contador (um caminho só, sem aviso
// flutuante), voltar ao padrão, "Ver como fica", Salvar (grava em db.settings.inicio) e Cancelar.
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react'
import { Icon, Screen, ScreenSkeleton, Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import type { DB, HomeSlot, ModoJogo, Tamanho, WidgetId } from '@/lib/types'
import { MODO_NOME, agrupar, layoutEfetivo, layoutPadrao, ordinal } from '@/app/(inicio)/_lib/inicio'
import { IconeTamanho } from '@/app/(inicio)/_components/w/comum'
import { InicioHeader } from '@/app/(inicio)/_components/Header'
import { InicioWidgets } from '@/app/(inicio)/_components/Widgets'
import { SaudeSheet } from '@/app/(inicio)/_components/w/Extras'
import { Previa } from './_components/Previa'
import { Galeria } from './_components/Galeria'
import { adicionar, clone, escondidos, igual, moverPara, moverUm, posicao, tamanho, visiveis, visivel } from './_lib/edit'
import { umNutri } from '@/lib/pessoa'

interface Estado {
  slots: HomeSlot[]
  tocados: WidgetId[]
}
interface Arrasto {
  id: WidgetId
  x: number
  y: number
  w: number
  h: number
  alvo: number
}

export default function EditarInicio() {
  const { db, ready, update } = useDB()
  const router = useRouter()
  const toast = useToast()
  const [est, setEst] = useState<Estado | null>(null)
  const [hist, setHist] = useState<Estado[]>([])
  const [aba, setAba] = useState<'editar' | 'ver'>('editar')
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const [mover, setMover] = useState<WidgetId | null>(null)
  const [saude, setSaude] = useState(false)
  const orig = useRef<HomeSlot[] | null>(null)
  const lista = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    id: WidgetId
    offX: number
    offY: number
    w: number
    h: number
    sx: number
    sy: number
    movido: boolean
    alvo: number
    rects: { top: number; bottom: number; mx: number }[]
    lx: number
    ly: number
    raf: number
    scroller: HTMLElement | null
  } | null>(null)

  // abre com o Início salvo
  useEffect(() => {
    if (ready && !est) {
      const atual = layoutEfetivo(db)
      orig.current = clone(atual)
      setEst({ slots: clone(atual), tocados: [] })
    }
  }, [ready, est, db])

  const estRef = useRef<Estado | null>(null)
  estRef.current = est
  /** aplica uma mudança no rascunho e guarda o passo pro Desafazer (o contador). */
  const aplicar = useCallback((fn: (s: HomeSlot[]) => HomeSlot[], ids: WidgetId[]) => {
    const atual = estRef.current
    if (!atual) return
    const novo = fn(atual.slots)
    if (igual(novo, atual.slots)) return
    const prox = { slots: novo, tocados: Array.from(new Set([...atual.tocados, ...ids])) }
    estRef.current = prox
    setHist((h) => [...h, atual])
    setEst(prox)
  }, [])

  const desfazer = () => {
    if (!hist.length) return
    setEst(hist[hist.length - 1])
    setHist(hist.slice(0, -1))
  }
  const padrao = () => {
    const p = layoutPadrao(db)
    aplicar(() => p, p.map((x) => x.id))
  }
  const salvar = () => {
    if (!est) return
    const antes = clone(db.settings.inicio)
    const novo = clone(est.slots)
    const mudou = !igual(antes, novo)
    update((d) => {
      d.settings.inicio = novo
    })
    router.push(R.inicio)
    if (mudou)
      toast('Início salvo', {
        undo: () =>
          update((d) => {
            d.settings.inicio = antes
          }),
      })
  }
  const cancelar = () => router.push(R.inicio)

  // ── arrastar pela alça (pointer events na janela: o cartão muda de lugar no DOM durante o arrasto) ──
  const acharScroller = (el: HTMLElement | null): HTMLElement | null => {
    let n = el?.parentElement ?? null
    while (n) {
      const oy = getComputedStyle(n).overflowY
      if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n
      n = n.parentElement
    }
    return null
  }
  const calcular = (cx: number, cy: number) => {
    const d = drag.current
    if (!d || !lista.current) return
    const L = lista.current.getBoundingClientRect()
    const x = cx - L.left - d.offX
    const y = cy - L.top - d.offY
    const mx = x + d.w / 2
    const my = y + d.h / 2
    let alvo = 0
    for (const r of d.rects) if (r.bottom <= my || (r.top < my && my < r.bottom && r.mx < mx)) alvo++
    d.alvo = alvo
    setArrasto({ id: d.id, x, y, w: d.w, h: d.h, alvo })
  }
  const rolar = () => {
    const d = drag.current
    if (!d) return
    if (d.movido) {
      const box = d.scroller ? d.scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }
      const passo = d.ly < box.top + 90 ? -12 : d.ly > box.bottom - 90 ? 12 : 0
      if (passo) {
        if (d.scroller) d.scroller.scrollTop += passo
        else window.scrollBy(0, passo)
        calcular(d.lx, d.ly)
      }
    }
    d.raf = requestAnimationFrame(rolar)
  }
  // os ouvintes da janela ficam num ref: são os mesmos do começo ao fim do arrasto
  const ouvintes = useRef<{ move: (ev: PointerEvent) => void; up: (ev: PointerEvent) => void } | null>(null)
  const soltar = () => {
    const o = ouvintes.current
    if (!o) return
    window.removeEventListener('pointermove', o.move)
    window.removeEventListener('pointerup', o.up)
    window.removeEventListener('pointercancel', o.up)
    ouvintes.current = null
  }
  useEffect(() => () => soltar(), [])
  const comecarArrasto = (e: RPointerEvent<HTMLButtonElement>, id: WidgetId) => {
    if (e.button > 0 || !lista.current) return
    const card = e.currentTarget.closest('[data-id]') as HTMLElement | null
    if (!card) return
    const L = lista.current.getBoundingClientRect()
    const r = card.getBoundingClientRect()
    const rects = Array.from(lista.current.querySelectorAll<HTMLElement>('[data-id]'))
      .filter((el) => el.dataset.id !== id)
      .map((el) => {
        const b = el.getBoundingClientRect()
        return { top: b.top - L.top, bottom: b.bottom - L.top, mx: (b.left + b.right) / 2 - L.left }
      })
    // a altura do cartão levantado: a borda dele é sempre de 2 px (.c-w.lift), seja qual for a do tema
    const bw = parseFloat(getComputedStyle(card).borderTopWidth) || 0
    drag.current = { id, offX: e.clientX - r.left, offY: e.clientY - r.top, w: r.width, h: r.height - 2 * bw + 4, sx: e.clientX, sy: e.clientY, movido: false, alvo: posicao(estRef.current?.slots ?? [], id), rects, lx: e.clientX, ly: e.clientY, raf: 0, scroller: acharScroller(lista.current) }
    drag.current.raf = requestAnimationFrame(rolar)
    soltar()
    const move = (ev: PointerEvent) => {
      const d = drag.current
      if (!d) return
      d.lx = ev.clientX
      d.ly = ev.clientY
      if (!d.movido && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 6) return
      d.movido = true
      ev.preventDefault()
      calcular(ev.clientX, ev.clientY)
    }
    const up = (ev: PointerEvent) => {
      const d = drag.current
      soltar()
      if (!d) return
      cancelAnimationFrame(d.raf)
      drag.current = null
      setArrasto(null)
      if (ev.type === 'pointercancel') return
      if (!d.movido) {
        setMover(d.id)
        return
      }
      aplicar((x) => moverPara(x, d.id, d.alvo), [d.id])
    }
    ouvintes.current = { move, up }
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  const teclaAlca = (e: KeyboardEvent<HTMLButtonElement>, id: WidgetId) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault()
      aplicar((s) => moverUm(s, id, -1), [id])
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault()
      aplicar((s) => moverUm(s, id, 1), [id])
    }
  }

  if (!ready || !est || !orig.current) return <ScreenSkeleton header="interna" />

  const slots = est.slots
  const vis = visiveis(slots)
  const ocu = escondidos(slots)
  const o = orig.current
  const def = (id: WidgetId) => db.homeWidgets.find((w) => w.id === id)!
  const modo = db.settings.modoJogo
  const n = hist.length
  const mudouAgora = (id: WidgetId) => {
    if (!est.tocados.includes(id)) return false
    const a = slots.find((x) => x.id === id)
    const b = o.find((x) => x.id === id)
    if (!a) return false
    if (!b) return true
    return a.tamanho !== b.tamanho || a.visivel !== b.visivel || (a.visivel && posicao(o, id) !== posicao(slots, id))
  }

  // a lista visível com o espaço de soltar no lugar do cartão arrastado
  type Item = { tipo: 'card'; slot: HomeSlot; tamanho: Tamanho } | { tipo: 'slot'; tamanho: Tamanho; id: string }
  const arrastado = arrasto ? slots.find((x) => x.id === arrasto.id) ?? null : null
  let itens: Item[] = vis.map((s) => ({ tipo: 'card', slot: s, tamanho: s.tamanho }))
  if (arrasto && arrastado) {
    itens = itens.filter((it) => it.tipo !== 'card' || it.slot.id !== arrasto.id)
    itens.splice(Math.min(arrasto.alvo, itens.length), 0, { tipo: 'slot', tamanho: arrastado.tamanho, id: '__slot' })
  }
  const linhas = agrupar(itens)

  const legenda = (s: HomeSlot, pos: number, pequeno: boolean) => {
    const d = def(s.id)
    const vale = d.modos.includes(modo)
    const era = posicao(o, s.id)
    if (!vale) return `${ordinal(pos)} · não aparece no modo ${MODO_NOME[modo]}`
    if (!o.some((x) => x.id === s.id)) return `${ordinal(pos)} · novo`
    if (mudouAgora(s.id) && era >= 0 && era + 1 !== pos) return `Era o ${ordinal(era + 1)} · agora ${ordinal(pos)}`
    return pequeno ? `${ordinal(pos)} · pequeno` : `${ordinal(pos)} · ${legendaCurta(s.id, modo, db) ?? d.descricao[0].toLowerCase() + d.descricao.slice(1)}`
  }

  // durante o arrasto, as posições dos outros já contam com o cartão no lugar onde ele vai cair (como no desenho:
  // a Dica indo pro 3º deixa o Passe em 4º)
  const base = arrasto && arrastado ? moverPara(slots, arrasto.id, arrasto.alvo) : slots
  const cartao = (s: HomeSlot, opts: { lift?: boolean; style?: CSSProperties } = {}) => {
    const d = def(s.id)
    const atual = posicao(slots, s.id) + 1
    const pos = posicao(base, s.id) + 1
    const P = s.tamanho === 'P'
    const vale = d.modos.includes(modo)
    const dot = mudouAgora(s.id)
    const era = posicao(o, s.id) >= 0 ? posicao(o, s.id) + 1 : atual
    const sub = opts.lift && arrasto ? `Era o ${ordinal(era)} · ${arrasto.alvo + 1 < atual ? 'subindo' : arrasto.alvo + 1 > atual ? 'descendo' : 'no mesmo lugar'}` : legenda(s, pos, P)
    return (
      <section
        key={s.id}
        data-id={opts.lift ? undefined : s.id}
        className={`c-card c-w edit${P ? ' sm' : ''}${opts.lift ? ' lift' : ''}`}
        aria-label={opts.lift && arrasto ? `${d.nome}: sendo arrastado para a ${ordinal(arrasto.alvo + 1)} posição` : `${d.nome}: ${ordinal(pos)}, ${P ? 'pequeno' : 'grande'}, ${vale ? 'aparece no Início' : `não aparece no modo ${MODO_NOME[modo]}`}`}
        style={{ ...(P ? { padding: '4px 12px 12px', gap: 8 } : {}), ...opts.style }}
      >
        <div className={`c-wbar${P ? ' sm' : ''}`}>
          <button
            type="button"
            className="c-grip"
            aria-label={opts.lift && arrasto ? `Soltando ${d.nome} na ${ordinal(arrasto.alvo + 1)} posição` : `Mover ${d.nome}. Arraste ou use as setas`}
            onPointerDown={(e) => comecarArrasto(e, s.id)}
            onKeyDown={(e) => teclaAlca(e, s.id)}
            onClick={(e) => {
              // teclado (Enter/Espaço) abre as opções de mover; o toque é tratado no pointerup
              if (e.detail === 0) setMover(s.id)
            }}
          >
            <Icon name="alca" size={20} />
          </button>
          <b>
            {d.nome}
            {dot && <span className="c-custom dot" role="img" aria-label="mudou agora" style={{ display: 'inline-block', verticalAlign: 1, marginLeft: 6 }} />}
            <small>{sub}</small>
          </b>
          <div className="c-size" role="radiogroup" aria-label={`Tamanho: ${d.nome}`}>
            {(['P', 'G'] as Tamanho[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={s.tamanho === t}
                aria-label={t === 'P' ? 'Pequeno, meia largura' : 'Grande, largura toda'}
                className={s.tamanho === t ? 'on' : undefined}
                onClick={() => aplicar((x) => tamanho(x, s.id, t), [s.id])}
              >
                <IconeTamanho t={t} />
              </button>
            ))}
          </div>
          {!opts.lift && (
            <button type="button" className="c-eye" aria-pressed="true" aria-label={`${d.nome} aparece no Início. Toque pra esconder`} onClick={() => aplicar((x) => visivel(x, s.id, false), [s.id])}>
              <Icon name="olho" size={20} />
            </button>
          )}
        </div>
        {vale ? (
          <div className="c-wprev" aria-hidden="true" style={P ? { gap: 4 } : undefined}>
            <Previa id={s.id} size={s.tamanho} />
          </div>
        ) : (
          <p className="c-xs c-mute" style={{ marginTop: -4 }}>
            Fica guardado neste lugar e volta quando você trocar de modo.
          </p>
        )}
      </section>
    )
  }

  const moverSlot = mover ? slots.find((x) => x.id === mover) ?? null : null
  const moverPos = moverSlot ? posicao(slots, moverSlot.id) : -1

  return (
    <Screen nav={false} label="Editar Início">
      <div className="c-editbar" style={{ position: 'sticky', top: 0, zIndex: 20 }}>
        <div className="c-row c-sb" style={{ gap: 12 }}>
          <button type="button" className="c-cancel" onClick={cancelar}>
            Cancelar
          </button>
          <h1 className="c-d c-h2" style={{ flex: 1, textAlign: 'center' }}>
            Editar Início
          </h1>
          <button type="button" className="c-btn sm" style={{ padding: '0 18px' }} onClick={salvar}>
            Salvar
          </button>
        </div>
        <div className="c-seg" role="tablist" aria-label="Modo da tela">
          <button type="button" role="tab" aria-selected={aba === 'editar'} className={aba === 'editar' ? 'on' : undefined} onClick={() => setAba('editar')}>
            <Icon name="lapis" size={16} />
            Editar
          </button>
          <button type="button" role="tab" aria-selected={aba === 'ver'} className={aba === 'ver' ? 'on' : undefined} onClick={() => setAba('ver')}>
            <Icon name="olho" size={16} strokeWidth={2} />
            Ver como fica
          </button>
        </div>
      </div>

      {aba === 'ver' ? (
        <>
          <p className="c-sm c-mute" style={{ marginTop: 2 }}>
            É assim que o seu Início fica{n ? ' com as mudanças' : ''}. Toque em Salvar pra usar, ou volte pra Editar.
          </p>
          <div inert style={{ display: 'flex', flexDirection: 'column', gap: 'var(--c-gap)' }}>
            <InicioHeader preview />
            <InicioWidgets slots={slots} preview />
          </div>
        </>
      ) : (
        <>
          <div className="c-row c-sb" style={{ marginTop: 2 }}>
            <button type="button" className="c-undo" disabled={!n} aria-label={n ? `Desfazer a última mudança. ${n} ${n === 1 ? 'mudança' : 'mudanças'} até agora` : 'Desfazer: nada mudou ainda'} onClick={desfazer}>
              <Icon name="desfazer" size={18} />
              Desfazer
              {n > 0 && <b>{n}</b>}
            </button>
            <button type="button" className="c-lk" style={{ color: 'var(--c-text)', gap: 6 }} onClick={padrao} aria-label={`Voltar ao padrão do modo ${MODO_NOME[modo]}`}>
              <Icon name="voltar-padrao" size={16} strokeWidth={2.2} />
              Voltar ao padrão
            </button>
          </div>
          <p className="c-row c-sm c-mute" style={{ marginTop: -6, gap: 8, alignItems: 'flex-start' }}>
            <span className="c-custom dot" role="img" aria-label="Marca de mudança" style={{ marginTop: 4 }} />
            Segure a alça e arraste. O olho esconde sem apagar. A bolinha marca o que você mudou agora.
          </p>

          <div ref={lista} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 'var(--c-gap)' }}>
            {linhas.map((l) => {
              const render = (it: Item) =>
                it.tipo === 'slot' ? (
                  <div key="__slot" className="c-slot" style={{ height: Math.max(SLOT_MIN, (arrasto?.h ?? 120) + SLOT_EXTRA), alignItems: 'flex-end', paddingBottom: 14, textAlign: 'center' }}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 5v14M6 13l6 6 6-6" />
                    </svg>
                    Solte aqui pra virar o {ordinal((arrasto?.alvo ?? 0) + 1)}
                  </div>
                ) : (
                  cartao(it.slot)
                )
              return l.tipo === 'G' ? (
                render(l.item)
              ) : (
                <div key={l.itens.map((x) => (x.tipo === 'card' ? x.slot.id : x.id)).join('+')} className="c-wgrid">
                  {l.itens.map(render)}
                </div>
              )
            })}
            {arrasto && arrastado && cartao(arrastado, { lift: true, style: { position: 'absolute', left: arrasto.x, top: arrasto.y, width: arrasto.w - LIFT_MENOS, margin: 0, pointerEvents: 'none', zIndex: 25 } })}
            {!vis.length && <p className="c-sm c-mute">Nenhum widget visível. Toque no olho de um escondido pra ele voltar.</p>}
          </div>

          {ocu.map((s) => {
            const d = def(s.id)
            return (
              <section key={s.id} className="c-card c-w edit off" aria-label={`${d.nome}: escondido`}>
                <div className="c-wbar">
                  <button type="button" className="c-grip" aria-label={`Opções de ${d.nome}`} onClick={() => setMover(s.id)}>
                    <Icon name="alca" size={20} />
                  </button>
                  <b>
                    {d.nome}
                    {mudouAgora(s.id) && <span className="c-custom dot" role="img" aria-label="mudou agora" style={{ display: 'inline-block', verticalAlign: 1, marginLeft: 6 }} />}
                    <small>Escondido · {d.escondidoTexto}</small>
                  </b>
                  <button type="button" className="c-eye off" aria-pressed="false" aria-label={`${d.nome} está escondido. Toque pra mostrar`} onClick={() => aplicar((x) => visivel(x, s.id, true), [s.id])}>
                    <Icon name="olho-off" size={20} />
                  </button>
                </div>
              </section>
            )
          })}

          <Galeria rascunho={slots} onAdd={(id) => aplicar((x) => adicionar(x, id), [id])} onLigarSaude={() => setSaude(true)} />
        </>
      )}

      <Sheet
        open={!!moverSlot}
        onClose={() => setMover(null)}
        eyebrow={moverSlot ? (moverSlot.visivel ? `${ordinal(moverPos + 1)} de ${vis.length} no Início` : 'Escondido') : undefined}
        title={moverSlot ? `${moverSlot.visivel ? 'Mover' : 'Mostrar'} ${def(moverSlot.id).nome}` : ''}
      >
        {moverSlot && (
          <div className="c-col" style={{ gap: 8 }}>
            {moverSlot.visivel ? (
              <>
                <button type="button" className="c-opt" disabled={moverPos <= 0} style={opt(moverPos <= 0)} onClick={() => { aplicar((x) => moverUm(x, moverSlot.id, -1), [moverSlot.id]); setMover(null) }}>
                  <Icon name="seta-cima" size={18} />
                  Mover pra cima
                </button>
                <button type="button" className="c-opt" disabled={moverPos >= vis.length - 1} style={opt(moverPos >= vis.length - 1)} onClick={() => { aplicar((x) => moverUm(x, moverSlot.id, 1), [moverSlot.id]); setMover(null) }}>
                  <Icon name="seta-baixo" size={18} />
                  Mover pra baixo
                </button>
                <div className="c-g2">
                  <button type="button" className="c-opt" disabled={moverPos <= 0} style={opt(moverPos <= 0)} onClick={() => { aplicar((x) => moverPara(x, moverSlot.id, 0), [moverSlot.id]); setMover(null) }}>
                    Pro topo
                  </button>
                  <button type="button" className="c-opt" disabled={moverPos >= vis.length - 1} style={opt(moverPos >= vis.length - 1)} onClick={() => { aplicar((x) => moverPara(x, moverSlot.id, vis.length), [moverSlot.id]); setMover(null) }}>
                    Pro fim
                  </button>
                </div>
                <button type="button" className="c-opt" style={opt(false)} onClick={() => { aplicar((x) => visivel(x, moverSlot.id, false), [moverSlot.id]); setMover(null) }}>
                  <Icon name="olho-off" size={18} />
                  Esconder
                </button>
                <p className="c-xs c-mute">Dica: dá pra arrastar pela alça, ou usar as setas do teclado com a alça em foco.</p>
              </>
            ) : (
              <>
                <button type="button" className="c-opt" style={opt(false)} onClick={() => { aplicar((x) => visivel(x, moverSlot.id, true, true), [moverSlot.id]); setMover(null) }}>
                  <Icon name="seta-cima" size={18} />
                  Mostrar no topo
                </button>
                <button type="button" className="c-opt" style={opt(false)} onClick={() => { aplicar((x) => visivel(x, moverSlot.id, true), [moverSlot.id]); setMover(null) }}>
                  <Icon name="olho" size={18} />
                  Mostrar no fim
                </button>
              </>
            )}
          </div>
        )}
      </Sheet>
      <SaudeSheet open={saude} onClose={() => setSaude(false)} />
    </Screen>
  )
}

/** a legenda curta do cartão grande (uma linha, como "1º · foto e os 7 dias" no desenho) */
function legendaCurta(id: WidgetId, modo: ModoJogo, db: DB): string | null {
  switch (id) {
    case 'sequencia':
      return 'foto e os 7 dias'
    case 'treinarJunto':
      return 'treino e atalhos'
    case 'passe':
      return modo === 'completo' ? 'nível e prêmio' : 'trilha e prêmios'
    case 'desafio':
      return 'meta da semana'
    case 'proximo':
      return 'dia e quem vai'
    case 'dica':
      return umNutri(db, ['ana', 'roger'])
    case 'atividade':
      return modo === 'completo' ? 'pódio de presença' : 'treinos e Boa!'
    case 'semana':
      return 'treinos, km e tempo'
    case 'agua':
      return 'copos de hoje'
    case 'missoes':
      return 'prontas e Resgatar tudo'
    case 'passos':
      return 'passos de hoje'
  }
  return null
}

/** o espaço de soltar é uns 22 px mais alto que o cartão levantado (o texto "Solte aqui" aparece embaixo dele),
 *  com no mínimo os 168 px do desenho, e o cartão levantado fica 6 px mais estreito, como no desenho. */
const SLOT_EXTRA = 22
const SLOT_MIN = 168
const LIFT_MENOS = 6
const opt = (off: boolean): CSSProperties => ({ justifyContent: 'flex-start', opacity: off ? 0.45 : 1, cursor: off ? 'default' : 'pointer' })
