'use client'
// A trilha do CPasse: faixa horizontal que rola de verdade (grátis em cima, régua no meio,
// Premium embaixo), aberta no nível atual, com "Voltar pro meu nível", setas e o mapa da temporada.
import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { fmtNum, levelForXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import { useToast } from '@/components'
import { blocos, estadoVista, fracNaCelula, MARCOS, nomeMarco, premioDe, premiumAtivo, premiumRecolhido, rotuloCurto, type EstadoVista, type PremioVista } from '../_lib/passe'
import { HexNivel, Ic, PrizeArt, TagEstado } from './art'
import { ExtraSheet } from './ExtraSheet'

const CHAVE_X = 'tb3-trilha-x'
const CHAVE_VOLTA = 'tb3-trilha-volta'
const ss = {
  get(k: string) {
    try {
      return window.sessionStorage.getItem(k)
    } catch {
      return null
    }
  },
  set(k: string, v: string | null) {
    try {
      if (v === null) window.sessionStorage.removeItem(k)
      else window.sessionStorage.setItem(k, v)
    } catch {
      /* sem armazenamento: tudo bem */
    }
  },
}
/** Marca que o /passe deve voltar pra posição em que estava (a folha do nível chama antes de fechar). */
export function lembrarVoltaDaTrilha() {
  ss.set(CHAVE_VOLTA, '1')
}
const CHAVE_ORIGEM = 'tb3-nivel-origem'
/** Quem abriu a folha do nível (o /passe ou a lista): o "Fechar" volta pra lá. */
export function marcarOrigemDoNivel(caminho: string) {
  ss.set(CHAVE_ORIGEM, caminho)
}
export function origemDoNivel(limpar = false): string | null {
  const v = ss.get(CHAVE_ORIGEM)
  if (limpar) ss.set(CHAVE_ORIGEM, null)
  return v
}

const suave = (): ScrollBehavior => (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

function textoEstado(ev: EstadoVista, p: PremioVista) {
  const e = p.reward?.estado
  if (ev.tipo === 'faltam') return ev.texto
  if (ev.tipo === 'alcancado') return 'alcançado, disponível no Premium'
  if (ev.cls === 'lock') return 'no Premium'
  switch (e) {
    case 'guardado':
      return 'ganho e guardado'
    case 'usado':
      return 'ganho e já usado'
    case 'retirar':
      return 'ganha, pronta pra retirar'
    case 'escolher':
      return 'ganha, falta escolher a turma'
    case 'ativar':
      return 'ganha, falta ativar'
    case 'pronto':
      return 'pronto pra abrir'
    case 'ativo':
      return 'ativo agora'
    default:
      return ev.texto.toLowerCase()
  }
}

export interface TrilhaProps {
  /** nível pra abrir no centro (padrão: o seu) */
  foco?: number
  /** guarda a posição pra voltar dela depois da folha do nível (só no /passe) */
  lembrar?: boolean
}

export function Trilha({ foco, lembrar }: TrilhaProps) {
  const { db, update } = useDB()
  const toast = useToast()
  const eu = S.me(db)
  const xp = eu.xp
  const nivel = levelForXP(xp)
  const lista = S.trilha(db)
  const extras = S.trilhaExtra(db)
  const agora = S.treinoDeAgora(db)
  const ganho = agora ? S.previsaoXP(db, agora.session.id).total : 0
  const recolhido = premiumRecolhido(db)
  const [verPremium, setVerPremium] = useState(false)
  const semPremium = !!recolhido && !(recolhido === 'agora-nao' && verPremium)
  const bls = blocos(db)
  const olRef = useRef<HTMLOListElement>(null)
  const [pilula, setPilula] = useState<null | 'esq' | 'dir'>(null)
  const [visto, setVisto] = useState(() => Math.min(4, Math.floor((Math.max(1, foco ?? nivel) - 1) / 10)))
  const [extraAberto, setExtraAberto] = useState(false)
  const raf = useRef(0)

  const liDe = (n: number) => olRef.current?.querySelector<HTMLElement>(`[data-n="${n}"]`) ?? null

  const medir = useCallback(() => {
    const ol = olRef.current
    if (!ol) return
    const x = ol.scrollLeft
    const w = ol.clientWidth
    const meu = ol.querySelector<HTMLElement>(`[data-n="${nivel}"]`)
    if (meu) {
      const a = meu.offsetLeft
      const b = a + meu.offsetWidth
      setPilula(b < x + 30 ? 'esq' : a > x + w - 30 ? 'dir' : null)
    }
    const meio = x + w / 2
    let n = 1
    for (const li of Array.from(ol.querySelectorAll<HTMLElement>('[data-n]'))) {
      if (li.offsetLeft <= meio) n = Number(li.dataset.n)
    }
    setVisto(n > 50 ? 5 : Math.floor((n - 1) / 10))
    // só guarda com a faixa na tela (na troca de página ela some e o navegador zera a rolagem)
    if (lembrar && ol.isConnected && w > 0) ss.set(CHAVE_X, String(Math.round(x)))
  }, [nivel, lembrar])

  const centrar = useCallback((n: number, behavior: ScrollBehavior = 'auto') => {
    const ol = olRef.current
    const li = ol?.querySelector<HTMLElement>(`[data-n="${n}"]`)
    if (!ol || !li) return
    // como no desenho (scroll-margin-right de 30 px): o nível fica 15 px à esquerda do meio
    ol.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 + 15 - ol.clientWidth / 2, behavior })
  }, [])

  // abre centralizada no nível (ou volta pra posição de antes da folha)
  useLayoutEffect(() => {
    const ol = olRef.current
    if (!ol) return
    const volta = lembrar && ss.get(CHAVE_VOLTA) === '1'
    const salvo = ss.get(CHAVE_X)
    const x = Number(salvo)
    if (volta && salvo !== null && Number.isFinite(x) && x >= 0) ol.scrollLeft = x
    else centrar(foco ?? nivel)
    // limpa a marca depois (o modo estrito do React monta duas vezes)
    const t = lembrar ? window.setTimeout(() => ss.set(CHAVE_VOLTA, null), 0) : 0
    medir()
    return () => window.clearTimeout(t)
    // só na montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const onScroll = () => {
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(medir)
  }

  const passo = (dir: 1 | -1) => {
    const ol = olRef.current
    if (!ol) return
    ol.scrollBy({ left: dir * Math.round(ol.clientWidth * 0.75), behavior: suave() })
  }
  const irBloco = (i: number) => {
    const ol = olRef.current
    const li = liDe(i === 5 ? 51 : i * 10 + 1)
    if (!ol || !li) return
    ol.scrollTo({ left: Math.max(0, li.offsetLeft - 26), behavior: suave() })
  }

  const mostrarPremium = () => {
    if (recolhido === 'ocultar') {
      update((d) => {
        d.settings.ocultarPreviasPremium = false
      })
      toast('Prévias Premium de volta no Passe', {
        undo: () =>
          update((d) => {
            d.settings.ocultarPreviasPremium = true
          }),
      })
    } else setVerPremium(true)
  }

  // largura de cada célula (a mesma do estilo do <li> abaixo, no texto normal)
  const larguraCelula = (k: number) => (MARCOS.includes(k as (typeof MARCOS)[number]) ? 128 : k === nivel ? 100 : 90)
  const altLinha = 'calc(22px * var(--c-fs))'
  const altGratis = 'calc(94px * var(--c-fs))'
  const altPremium = 'calc(118px * var(--c-fs))'
  const cardBase: CSSProperties = { gap: 4, margin: '0 3px', padding: '6px 4px', borderRadius: 'var(--c-r2)', position: 'relative' }

  return (
    <>
      <div className="c-row c-sb" style={{ gap: 6 }}>
        <h2 id="trilha-t" className="c-st">
          Trilha
        </h2>
        <div className="c-row" style={{ gap: 6 }}>
          <Link className="c-lk" href={R.passeLista} style={{ marginRight: 4 }}>
            <Ic.lista />
            Ver em lista
          </Link>
          <button type="button" className="c-icobtn sm" aria-label="Níveis anteriores" onClick={() => passo(-1)}>
            <Ic.esq size={20} sw={2.4} />
          </button>
          <button type="button" className="c-icobtn sm" aria-label="Próximos níveis" onClick={() => passo(1)}>
            <Ic.dir size={20} sw={2.4} />
          </button>
        </div>
      </div>

      <div style={{ position: 'relative', margin: '0 -18px' }}>
        <span aria-hidden="true" className="c-ctr" style={{ position: 'absolute', left: 0, top: `calc(${altLinha} + 4px)`, height: altGratis, width: 22, zIndex: 3, display: 'flex', borderRadius: '0 10px 10px 0', background: 'var(--c-nav-solid)', border: 'var(--c-bw) solid var(--c-line2)', borderLeft: 0 }}>
          <span className="c-lbl" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', display: 'flex', alignItems: 'center', gap: 5, color: 'var(--c-text)', whiteSpace: 'nowrap' }}>
            Grátis
          </span>
        </span>
        {!semPremium && (
          <span aria-hidden="true" className="c-ctr" style={{ position: 'absolute', left: 0, top: 'calc(116px * var(--c-fs) + 60px)', height: altPremium, width: 22, zIndex: 3, display: 'flex', borderRadius: '0 10px 10px 0', background: 'var(--c-nav-solid)', border: 'var(--c-bw) solid var(--c-line2)', borderLeft: 0 }}>
            <span className="c-lbl" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', display: 'flex', alignItems: 'center', gap: 5, color: 'var(--c-text)', whiteSpace: 'nowrap' }}>
              <span style={{ display: 'flex', transform: 'rotate(90deg)' }}>
                {premiumAtivo(db) ? <Ic.coroa size={11} sw={2.6} /> : <Ic.cadeado sw={2.8} />}
              </span>
              Premium
            </span>
          </span>
        )}

        <ol
          ref={olRef}
          role="list"
          aria-label={`Trilha da Temporada 1, níveis 1 a 50 e trilha extra. Você está no nível ${nivel}`}
          data-bleed="true"
          onScroll={onScroll}
          style={{
            position: 'relative',
            display: 'flex',
            margin: 0,
            padding: '0 18px 0 26px',
            listStyle: 'none',
            overflowX: 'auto',
            overflowY: 'hidden',
            overscrollBehaviorX: 'contain',
            scrollSnapType: 'x proximity',
            scrollbarWidth: 'none',
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0, var(--c-text) 30px, var(--c-text) calc(100% - 26px), transparent 100%)',
            maskImage: 'linear-gradient(90deg, transparent 0, var(--c-text) 30px, var(--c-text) calc(100% - 26px), transparent 100%)',
          }}
        >
          {lista.map((l) => {
            const n = l.nivel
            const marco = MARCOS.includes(n as (typeof MARCOS)[number])
            const atual = n === nivel
            const proximo = n === nivel + 1 && nivel < 50
            const g = premioDe(db, n, 'gratis')
            const pr = premioDe(db, n, 'premium')
            const evG = g ? estadoVista(db, g) : null
            const evP = pr ? estadoVista(db, pr) : null
            const f1 = fracNaCelula(n, xp, larguraCelula)
            const f2 = fracNaCelula(n, xp + ganho, larguraCelula)
            const bloqueado = n > nivel
            const borda = proximo
              ? { border: '1.5px dashed var(--c-acc)', boxShadow: '0 0 0 3px var(--c-acc-soft)', background: 'var(--c-card-bg)' }
              : bloqueado
                ? { border: 'var(--c-bw) dashed var(--c-line2)', background: 'var(--c-card-bg)' }
                : { border: `var(--c-bw) solid ${evG?.acao ? 'var(--c-acc-line)' : 'var(--c-line)'}`, boxShadow: 'var(--c-card-sh)', background: 'var(--c-card-bg)' }
            const aria = `Nível ${n}${marco ? `, marco ${nomeMarco(n)}` : ''}${atual ? ', você está aqui' : ''}. Grátis: ${g?.nome.replace(/"/g, '') ?? ''}, ${g && evG ? textoEstado(evG, g) : ''}. ${pr && evP ? `Premium: ${pr.nome.replace(/"/g, '')}, ${textoEstado(evP, pr)}.` : 'Sem prêmio Premium neste nível.'}`
            const liStyle: CSSProperties = atual
              ? { flex: 'none', width: marco ? 'max(128px, calc(100px * var(--c-fs)))' : 'calc(100px * var(--c-fs))', scrollSnapAlign: 'center', scrollMarginRight: 30, background: 'var(--c-acc-soft)', borderRadius: 18 }
              : marco
                ? { flex: 'none', width: 128, scrollSnapAlign: 'center' }
                : { flex: 'none', width: 90 }
            return (
              <li key={n} data-n={n} style={liStyle}>
                <Link href={R.passeNivel(n)} scroll={false} aria-label={aria} onClick={() => {
                    if (!lembrar) return
                    marcarOrigemDoNivel(R.passe)
                    if (olRef.current) ss.set(CHAVE_X, String(Math.round(olRef.current.scrollLeft)))
                  }} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 4, padding: '0 0 6px', textAlign: 'center', ...(bloqueado && !proximo ? { lineHeight: 'normal' } : null) }}>
                  {atual ? (
                    <span className="c-ctr" style={{ height: altLinha, display: 'flex', whiteSpace: 'nowrap' }}>
                      <span className="c-tag A" style={{ height: 22 }}>
                        Você está aqui
                      </span>
                    </span>
                  ) : marco ? (
                    <span className="c-lbl c-ctr" style={{ height: altLinha, display: 'flex', gap: 4, whiteSpace: 'nowrap', ...(proximo ? { color: 'var(--c-acc-t)' } : null) }}>
                      <Ic.estrela />
                      {nomeMarco(n)}
                    </span>
                  ) : (
                    <span style={{ height: altLinha }} />
                  )}

                  {/* grátis */}
                  <span className="c-col c-ctr" style={{ ...cardBase, height: altGratis, ...borda }}>
                    {g && <PrizeArt db={db} p={g} wide={marco} />}
                    <span className="c-xs c-b" style={{ lineHeight: 1.15 }}>
                      {g ? rotuloCurto(db, g) : ''}
                    </span>
                    {evG && (evG.tipo === 'faltam' ? <span className={proximo ? 'c-xs c-ta c-b' : 'c-xs c-mute'}>{evG.texto}</span> : <TagEstado cls={evG.cls} texto={evG.texto} check={evG.check} />)}
                  </span>

                  {/* régua */}
                  <span className="c-ctr" style={{ position: 'relative', height: 48, display: 'flex' }}>
                    <i style={{ position: 'absolute', left: 0, width: '100%', top: 22, height: 4, background: 'var(--c-card2)' }} />
                    {f1 > 0 && <i style={{ position: 'absolute', left: 0, width: `${f1 * 100}%`, top: 22, height: 4, background: 'var(--c-acc)' }} />}
                    {f2 > f1 && <i style={{ position: 'absolute', left: `${f1 * 100}%`, width: `${(f2 - f1) * 100}%`, top: 22, height: 4, background: 'repeating-linear-gradient(90deg, var(--c-acc) 0 6px, transparent 6px 11px)' }} />}
                    {atual ? (
                      <span style={{ position: 'relative', display: 'flex', zIndex: 1 }}>
                        <img className="c-av a" src={eu.foto} alt="" style={{ width: 40, height: 40, borderWidth: 3 }} />
                        <span className="c-badge" style={{ right: -12, bottom: -6, background: 'var(--c-acc)', color: 'var(--c-acc-ink)', borderColor: 'var(--c-bg)' }}>
                          {n}
                        </span>
                      </span>
                    ) : marco && !bloqueado ? (
                      <span className="c-lvl sm" style={{ '--s': '32px', zIndex: 1 } as CSSProperties}>
                        <b style={{ fontSize: 'calc(14px * var(--c-fs))' }}>{n}</b>
                      </span>
                    ) : marco ? (
                      <HexNivel n={n} proximo={proximo} />
                    ) : !bloqueado ? (
                      <span className="c-ctr" style={{ display: 'flex', width: 24, height: 24, borderRadius: '50%', background: 'var(--c-acc)', color: 'var(--c-acc-ink)', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)', fontVariantNumeric: 'tabular-nums', zIndex: 1 }}>
                        {n}
                      </span>
                    ) : (
                      <span className="c-ctr" style={{ display: 'flex', width: 24, height: 24, borderRadius: '50%', background: 'var(--c-card)', border: '1.5px solid var(--c-line2)', color: 'var(--c-mute)', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)', fontVariantNumeric: 'tabular-nums', zIndex: 1 }}>
                        {n}
                      </span>
                    )}
                  </span>

                  {/* Premium */}
                  {!semPremium &&
                    (!pr || !evP ? (
                      <span className="c-col c-ctr" style={{ ...cardBase, height: altPremium, border: 'var(--c-bw) dashed var(--c-line)' }}>
                        <i style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--c-line2)' }} />
                      </span>
                    ) : evP.tipo === 'alcancado' ? (
                      <span className="c-col c-ctr" style={{ ...cardBase, height: altPremium, background: 'var(--c-card-bg)', border: 'var(--c-bw) solid var(--c-line)', boxShadow: 'var(--c-card-sh)', overflow: 'hidden', justifyContent: 'flex-start', paddingTop: 0 }}>
                        <span className="c-ctr" style={{ display: 'flex', alignSelf: 'stretch', height: 20, margin: '0 -4px 2px', background: 'var(--c-card2)', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>
                          Alcançado
                        </span>
                        <PrizeArt db={db} p={pr} wide={marco} lock />
                        <span className="c-xs c-b" style={{ lineHeight: 1.15 }}>
                          {rotuloCurto(db, pr)}
                        </span>
                        <span className="c-xs c-mute" style={{ lineHeight: 1.2 }}>
                          disponível no Premium
                        </span>
                      </span>
                    ) : (
                      <span
                        className="c-col c-ctr"
                        style={{
                          ...cardBase,
                          height: altPremium,
                          background: 'var(--c-card-bg)',
                          ...(evP.cls === 'lock' || evP.tipo === 'faltam' ? { border: 'var(--c-bw) dashed var(--c-line2)' } : { border: `var(--c-bw) solid ${evP.acao ? 'var(--c-acc-line)' : 'var(--c-line)'}`, boxShadow: 'var(--c-card-sh)' }),
                        }}
                      >
                        <PrizeArt db={db} p={pr} wide={marco} />
                        <span className="c-xs c-b" style={{ lineHeight: 1.15 }}>
                          {rotuloCurto(db, pr)}
                        </span>
                        {evP.tipo === 'faltam' ? <span className="c-xs c-mute">{evP.texto}</span> : <TagEstado cls={evP.cls} texto={evP.texto} check={evP.check} />}
                      </span>
                    ))}
                </Link>
              </li>
            )
          })}

          {extras.map((e, i) => (
            <li key={`x${e.estrela}`} data-n={50 + e.estrela} style={{ flex: 'none', width: i === extras.length - 1 ? 112 : 90 }}>
              <button
                type="button"
                onClick={() => setExtraAberto(true)}
                aria-label={`Trilha extra, estrela ${e.estrela}, com ${fmtNum(e.xp)} XP na temporada. ${e.titulo ? `Título ${e.titulo} e 1` : '1'} Turbo de presente pra dar a alguém do grupo. Igual pra grátis e Premium.${e.ganha ? ' Ganha.' : ''}`}
                style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 4, padding: '0 0 6px', border: 0, background: 'none', cursor: 'pointer', textAlign: 'center', color: 'inherit' }}
              >
                {i === 0 ? (
                  <span className="c-lbl c-ctr" style={{ height: altLinha, display: 'flex', whiteSpace: 'nowrap' }}>
                    Extra
                  </span>
                ) : (
                  <span style={{ height: altLinha }} />
                )}
                <span
                  className="c-col c-ctr"
                  style={{
                    ...cardBase,
                    gap: 6,
                    height: semPremium ? 'calc(94px * var(--c-fs) + 52px)' : 'calc(212px * var(--c-fs) + 56px)',
                    border: e.ganha ? 'var(--c-bw) solid var(--c-fire)' : 'var(--c-bw) dashed var(--c-line2)',
                    background: 'var(--c-fire-soft)',
                  }}
                >
                  <span className="c-tf" style={{ display: 'flex' }}>
                    <Ic.estrela size={e.titulo ? 30 : 26} />
                  </span>
                  <span className="c-xs c-b" style={{ lineHeight: 1.15 }}>
                    {e.titulo ?? `Estrela ${e.estrela}`}
                  </span>
                  <span className="c-xs c-mute" style={{ lineHeight: 1.25 }}>
                    +600 XP
                    <br />
                    {e.titulo ? 'Título e Turbo' : 'Turbo de presente'}
                  </span>
                  {e.ganha ? (
                    <TagEstado cls="sel" texto="Ganha" check />
                  ) : (
                    <span className="c-xs c-mute" style={{ lineHeight: 1.25, marginTop: 6 }}>
                      Igual pra todos
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>

        {pilula && (
          <button
            type="button"
            onClick={() => centrar(nivel, suave())}
            style={{ position: 'absolute', left: '50%', top: 'calc(11px * var(--c-fs) - 22px)', transform: 'translateX(-50%)', zIndex: 4, height: 44, padding: 0, border: 0, background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <span className="c-tag A" style={{ height: 30, padding: '0 12px', gap: 4, boxShadow: 'var(--c-lift-sh)' }}>
              {pilula === 'esq' && <Ic.esq size={14} sw={2.8} />}
              Voltar pro meu nível
              {pilula === 'dir' && <Ic.dir size={14} sw={2.8} />}
            </span>
          </button>
        )}
      </div>

      {semPremium && (
        <button type="button" className="c-row c-xs c-mute" onClick={mostrarPremium} style={{ gap: 8, minHeight: 44, padding: '0 2px', border: 0, background: 'none', cursor: 'pointer', textAlign: 'left', marginTop: -6 }}>
          <Ic.cadeado size={13} sw={2.6} />
          <span className="c-f1">Faixa Premium recolhida</span>
          <span className="c-b c-tsel">Mostrar</span>
        </button>
      )}

      {/* miniatura da temporada inteira: toque pula a faixa pro trecho */}
      <div className="c-row" role="group" aria-label="A temporada inteira: pular pra um trecho da trilha" style={{ gap: 5, alignItems: 'stretch', marginTop: 2 }}>
        {bls.map((b) => {
          const on = visto === b.idx
          return (
            <button
              key={b.idx}
              type="button"
              className={['c-opt', on ? 'on' : ''].filter(Boolean).join(' ')}
              aria-label={`Ir pros ${b.aria.charAt(0).toLowerCase()}${b.aria.slice(1)}`}
              aria-current={b.temAtual ? 'true' : undefined}
              onClick={() => irBloco(b.idx)}
              style={{ flex: 1, minWidth: 0, minHeight: 48, padding: '6px 5px 5px', flexDirection: 'column', gap: 5, borderRadius: 12, ...(b.extra ? { borderStyle: 'dashed' } : null) }}
            >
              {b.extra ? (
                <span className="c-tf" aria-hidden="true" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 1, height: 18 }}>
                  <Ic.estrela size={11} />
                  <Ic.estrela size={14} />
                  <Ic.estrela size={11} />
                </span>
              ) : (
                <span aria-hidden="true" style={{ display: 'flex', alignItems: 'flex-end', gap: 1.5, width: '100%', height: 18 }}>
                  {Array.from({ length: 10 }, (_, k) => {
                    const n = b.de + k
                    const eh = n === nivel
                    return <i key={n} style={{ flex: 1, height: eh ? 18 : n % 5 === 0 ? 16 : 10, borderRadius: 2, background: eh ? 'var(--c-text)' : n <= nivel ? 'var(--c-acc)' : 'var(--c-line2)' }} />
                  })}
                </span>
              )}
              <span className={['c-xs c-b', b.extra ? '' : 'c-tn'].filter(Boolean).join(' ')} style={{ whiteSpace: 'nowrap', ...(on ? { color: 'var(--c-text)' } : null) }}>
                {b.rotulo}
              </span>
            </button>
          )
        })}
      </div>

      <ExtraSheet open={extraAberto} onClose={() => setExtraAberto(false)} />
    </>
  )
}

export default Trilha
