'use client'
// CTemas · /personalizar/temas — galeria de temas com miniatura real, prévia ao vivo e "Usar".
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { horaBR } from '@/lib/economy'
import type { Tema } from '@/lib/types'
import { BackButton, Screen, useModoJogo, useToast, effectiveTema } from '@/components'
import { aplicarTema, nivelAtual, nomePaleta, paletaNoTema, PADRAO_VISUAL, restaurarVisual, temasInfo, visualDe, type TemaInfo } from './_lib/visual'
import { MiniPrevia, PaletaDots, useMiniDados } from './_components/Mini'
import { Cadeado, Ingresso, TemaCard } from './_components/TemaCard'
import { BotaoTema } from './_components/BotaoTema'

const Seta = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
const Check = ({ px = 11 }: { px?: number }) => (
  <svg aria-hidden="true" width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const hex: CSSProperties = { clipPath: 'polygon(50% 0, 100% 24%, 100% 76%, 50% 100%, 0 76%, 0 24%)' }

export default function Temas() {
  const { db, update } = useDB()
  const toast = useToast()
  const { modo, zen, completo } = useModoJogo()
  const d = useMiniDados()
  const s = db.settings
  const temas = temasInfo(db)
  const [escolhido, setPreviaId] = useState<Tema | null>(null)
  const previaId: Tema = escolhido ?? s.tema
  const previaRef = useRef<HTMLElement>(null)

  // ?previa=neon abre a prévia naquele tema (vem do Personalizar e da tela cheia)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('previa') as Tema | null
    if (q && db.themes.some((t) => t.id === q)) setPreviaId(q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const t = temas.find((x) => x.id === previaId) ?? temas[0]
  const lvl = nivelAtual(db)
  const seus = temas.filter((x) => x.liberado).length
  const premium = !!S.temPremium(db)
  const { paleta, pick } = paletaNoTema(t, s)
  const nomePal = paleta === 'livre' ? nomePaleta(db, s) : db.palettes.find((p) => p.paleta === paleta && p.origem !== 'passe')?.nome ?? paleta
  const outros = (() => {
    const g = S.grupoPrincipal(db)
    return g ? S.membros(db, g.id).filter((p) => p.id !== db.meId).slice(0, 2) : []
  })()
  const hora = Number(horaBR(db.clock).slice(0, 2))
  const efetivo = effectiveTema(s, { hour: hora })

  const tocar = (id: Tema) => {
    setPreviaId(id)
    const r = previaRef.current?.getBoundingClientRect()
    if (r && r.bottom < 80) previaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const usar = (x: TemaInfo) => {
    const antes = visualDe(db.settings)
    update((dd) => aplicarTema(dd, x.id))
    toast(
      <>
        Tema <b>{x.nome}</b> aplicado
      </>,
      { undo: () => update((dd) => restaurarVisual(dd, antes)) },
    )
  }

  const padrao = () => {
    const ehPadrao = s.tema === 'petroleo' && s.paleta === 'laranja' && !s.paletaPasse && s.claroEscuro === 'escuro' && !s.claroDeDia
    if (ehPadrao) {
      toast('O app já está no Petróleo, o padrão')
      return
    }
    const antes = visualDe(db.settings)
    update((dd) => {
      dd.settings.tema = PADRAO_VISUAL.tema
      dd.settings.paleta = PADRAO_VISUAL.paleta
      dd.settings.paletaPasse = null
      dd.settings.claroEscuro = PADRAO_VISUAL.claroEscuro
      dd.settings.claroDeDia = false
    })
    setPreviaId('petroleo')
    toast(
      <>
        De volta ao <b>Petróleo</b>, o padrão
      </>,
      { undo: () => update((dd) => restaurarVisual(dd, antes)) },
    )
  }

  const claroDeDia = () => {
    const novo = !s.claroDeDia
    update((dd) => {
      dd.settings.claroDeDia = novo
    })
    toast(novo ? 'Claro de dia ligado: Simply das 6h às 18h' : 'Claro de dia desligado', { undo: () => update((dd) => void (dd.settings.claroDeDia = !novo)) })
  }

  // tag da prévia
  const tagPrevia = (() => {
    const n = t.nivel ?? 0
    switch (t.estado) {
      case 'em-uso':
        return <span className="c-tag sel" style={{ alignSelf: 'flex-start', height: 24 }}><Check />Em uso</span>
      case 'seu':
        return t.origem === 'gratis' ? (
          <span className="c-tag" style={{ alignSelf: 'flex-start', height: 24 }}>Grátis pra todo mundo</span>
        ) : (
          <span className="c-tag sel" style={{ alignSelf: 'flex-start', height: 24 }}><Check />{completo ? `Ganho no nível ${n}` : 'Ganho na trilha'}</span>
        )
      case 'pronto':
        return <span className="c-tag a" style={{ alignSelf: 'flex-start', height: 24 }}>Pronto pra abrir no passe</span>
      case 'alcancado':
        return <span className="c-tag lock" style={{ alignSelf: 'flex-start', height: 24 }}><Cadeado />Alcançado · Premium</span>
      case 'premium':
        return <span className="c-tag lock" style={{ alignSelf: 'flex-start', height: 24 }}><Cadeado />{completo ? `Premium · nível ${n}` : 'Premium'}</span>
      default:
        return <span className="c-tag lock" style={{ alignSelf: 'flex-start', height: 24 }}><Ingresso />{completo ? `Sai no nível ${n}` : 'Sai na trilha'}</span>
    }
  })()

  const gratis = temas.filter((x) => x.origem === 'gratis')
  const trilhaG = temas.filter((x) => x.origem === 'passe').sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))
  const trilhaP = temas.filter((x) => x.origem === 'premium' && !x.oculto).sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))
  const ocultos = temas.some((x) => x.oculto)
  const marcos = [...trilhaG, ...trilhaP].sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))
  const pos = (n: number) => Math.min(100, Math.max(0, n * 2))
  const trilhaGanha = trilhaG.filter((x) => x.liberado || x.emUso)
  const paletasGanhas = db.palettes.filter((p) => (p.origem === 'passe' || p.origem === 'premium') && db.inventory.paletas.includes(p.id)).length

  return (
    <Screen nav={false} style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}>
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.personalizar} label="Voltar pro Personalizar" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Personalizar</span>
          <h1 className="c-d c-h1">Temas</h1>
        </div>
        <span className="c-xs c-mute c-tn" style={{ paddingBottom: 6 }}>
          {seus} de {temas.length} são seus
        </span>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Tema troca só cor, canto e fonte. O Início fica igual, não baixa nada e o grupo vê tudo do mesmo jeito.
      </p>

      {/* prévia ao vivo: o tema tocado aparece no Início em miniatura; só vira o app quando toca em Usar */}
      <section ref={previaRef} className="c-card hi" aria-label={`Prévia ao vivo do tema ${t.nome}`} style={{ padding: 14, gap: 12, scrollMarginTop: 12 }} aria-live="polite">
        <div className="c-row" style={{ gap: 14, alignItems: 'stretch' }}>
          <MiniPrevia tema={t.id} paleta={paleta} pick={pick} d={d} label={`Seu Início no tema ${t.nome}, paleta ${nomePal}${zen ? '' : `: sequência de ${d.seq} semanas, botão de treinar${completo ? ` e o nível ${lvl} do passe` : ''}`}`} />
          <div className="c-col c-f1" style={{ gap: 6 }}>
            <span className="c-row c-lbl" style={{ gap: 7 }}>
              <i className="c-dot live" />
              Prévia ao vivo
            </span>
            <span className="c-d c-h2" style={{ marginTop: 1 }}>
              {t.nome}
            </span>
            {tagPrevia}
            <span className="c-col" style={{ gap: 5, marginTop: 4 }}>
              <span className="c-row c-sb c-xs" style={{ gap: 6 }}>
                <span className="c-mute">Canto</span>
                <span className="c-b" style={{ textAlign: 'right' }}>{t.canto} px</span>
              </span>
              <span className="c-row c-sb c-xs" style={{ gap: 6 }}>
                <span className="c-mute">Fonte</span>
                <span className="c-b" style={{ textAlign: 'right' }}>{t.fonte}</span>
              </span>
              <span className="c-row c-sb c-xs" style={{ gap: 6 }}>
                <span className="c-mute">Cartão</span>
                <span className="c-b" style={{ textAlign: 'right' }}>{t.superficie}</span>
              </span>
            </span>
            <span className="c-row c-wrap" style={{ gap: '4px 8px', marginTop: 2 }}>
              <span className="c-xs c-mute">Paleta {nomePal}</span>
              <PaletaDots t={t} px={12} primeira={paleta} />
            </span>
            <Link className="c-btn sec sm in c-mta" href={`${R.temas}/previa?tema=${t.id}`} style={{ padding: '0 10px', gap: 6, fontSize: 'calc(13px * var(--c-fs))' }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
              Ver em tela cheia
            </Link>
          </div>
        </div>
        <BotaoTema db={db} t={t} modo={modo} onUsar={() => usar(t)} />
        <div className="c-row" style={{ gap: 10, marginTop: -2 }}>
          {outros.length > 0 && (
            <span className="c-stk" aria-hidden="true">
              {outros.map((p) => (
                <img key={p.id} className="c-av xs g" src={p.foto} alt="" />
              ))}
            </span>
          )}
          <span className="c-xs c-mute">
            {t.liberado || t.emUso
              ? `Muda na hora e dá pra desfazer. ${outros.length ? `${S.juntarNomes(db, outros.map((p) => p.id), false)} seguem vendo o tema ${outros.length > 1 ? 'deles' : 'dele'}.` : 'Quem treina com você segue vendo o tema que escolheu.'}`
              : 'Toque pra ver como fica: a prévia não muda o app. Tema se ganha treinando, sem sorteio.'}
            {efetivo !== s.tema && (s.claroEscuro === 'claro' || s.claroEscuro === 'auto' || s.claroDeDia) && (
              <>
                {' '}
                <b style={{ color: 'var(--c-text)' }}>Agora o app está no Simply</b> ({s.claroEscuro === 'claro' ? 'você escolheu Claro em Cores' : s.claroEscuro === 'auto' ? 'segue o celular' : 'Claro de dia, até as 18h'}).
              </>
            )}
          </span>
        </div>
      </section>

      {/* grátis de saída */}
      <div className="c-sec">
        <h2 className="c-st">Grátis</h2>
        <span className="c-xs c-mute">pra todo mundo, sempre</span>
      </div>
      <div className="c-g3" style={{ gap: 8, alignItems: 'stretch' }}>
        {gratis.map((x) => (
          <TemaCard key={x.id} db={db} t={x} d={d} modo={modo} previa={previaId === x.id} onTap={() => tocar(x.id)} />
        ))}
      </div>

      {zen ? (
        <>
          <div className="c-sec">
            <h2 className="c-st">Ganhos na trilha</h2>
            <Link className="c-lk" href={R.jogo}>
              Ver modos
              <Seta />
            </Link>
          </div>
          {trilhaGanha.length > 0 && (
            <div className="c-g3" style={{ gap: 8, alignItems: 'stretch' }}>
              {trilhaGanha.map((x) => (
                <TemaCard key={x.id} db={db} t={x} d={d} modo={modo} previa={previaId === x.id} onTap={() => tocar(x.id)} />
              ))}
            </div>
          )}
          <p className="c-xs c-mute" style={{ marginTop: -4 }}>
            {trilhaGanha.length ? 'Os temas que você ganhou continuam aqui. ' : ''}No modo Zen o passe fica escondido: os outros temas saem na trilha, e dá pra ver no modo Leve ou Completo.
          </p>
        </>
      ) : (
        <>
          <div className="c-sec">
            <h2 className="c-st">Da trilha do passe</h2>
            <Link className="c-lk" href={R.passe}>
              Ver o Passe
              <Seta />
            </Link>
          </div>
          <section className="c-card" aria-label={`Temas da trilha do passe, ${S.temporadaAgora(db).temporada?.nome ? `Temporada ${S.temporadaAgora(db).temporada?.numero} ${S.temporadaAgora(db).temporada?.nome}` : 'temporada atual'}`} style={{ gap: 0, paddingBottom: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(100, minmax(0, 1fr))', columnGap: 0, rowGap: 0 }}>
              <div className="c-row c-sb" style={{ gridColumn: '1 / -1', gridRow: 1, gap: 8, margin: '-6px 0 6px' }}>
                <span className="c-lbl">Faixa grátis</span>
                <span className="c-xs c-mute">quem chega no nível leva</span>
              </div>
              {trilhaG.map((x, i) => {
                const w = Math.floor(78 / Math.max(1, trilhaG.length)) - 1
                const a = 2 + i * (w + 2)
                return <TemaCard key={x.id} db={db} t={x} d={d} modo={modo} previa={previaId === x.id} onTap={() => tocar(x.id)} style={{ gridColumn: `${a} / ${a + w}`, gridRow: 2 }} />
              })}
              <span className="c-col" style={{ gridColumn: '81 / 101', gridRow: 2, alignSelf: 'end', gap: 0, padding: '0 0 2px 6px' }}>
                <span className="c-xs c-b c-ta">Você</span>
                <span className="c-xs c-mute c-tn">{completo ? `nível ${lvl}` : 'na trilha'}</span>
              </span>
              <div
                role="img"
                aria-label={`Trilha do passe: ${completo ? `você está no nível ${lvl} de 50. ` : ''}${marcos.map((m) => `${m.nome}${completo ? ` no ${m.nivel}` : ''}, ${m.origem === 'premium' ? 'faixa Premium' : 'faixa grátis'}${m.liberado ? ', já é seu' : ''}`).join('. ')}`}
                style={{ gridColumn: '1 / -1', gridRow: 3, position: 'relative', height: 56 }}
              >
                <i style={{ position: 'absolute', left: 0, right: 0, top: 38, height: 4, borderRadius: 2, background: 'var(--c-card2)' }} />
                <i style={{ position: 'absolute', left: 0, width: `${pos(lvl)}%`, top: 38, height: 4, borderRadius: 2, background: 'var(--c-acc)' }} />
                {marcos.map((m) => {
                  const ok = lvl >= (m.nivel ?? 0)
                  return ok ? (
                    <span key={m.id} style={{ position: 'absolute', left: `${pos(m.nivel ?? 0)}%`, top: 28, width: 22, height: 24, marginLeft: -11, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--c-acc)', color: 'var(--c-acc-ink)', ...hex }}>
                      {completo ? <b className="c-num" style={{ fontSize: 'calc(11px * var(--c-fs))' }}>{m.nivel}</b> : <Check px={10} />}
                    </span>
                  ) : (
                    <span key={m.id} style={{ position: 'absolute', left: `${pos(m.nivel ?? 0)}%`, top: 28, width: 22, height: 24, marginLeft: -11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg aria-hidden="true" width="22" height="24" viewBox="0 0 22 24" style={{ position: 'absolute', inset: 0 }}>
                        <path d="M11 1.5l9 5.2v10.6l-9 5.2-9-5.2V6.7z" style={{ fill: 'var(--c-card)', stroke: 'var(--c-acc)' }} strokeWidth="1.8" strokeDasharray="3 2.4" />
                      </svg>
                      {completo && <b className="c-num" style={{ position: 'relative', fontSize: 'calc(11px * var(--c-fs))', color: 'var(--c-acc-t)' }}>{m.nivel}</b>}
                    </span>
                  )
                })}
                <img className="c-av a" src={d.foto} alt="" style={{ position: 'absolute', left: `${pos(lvl)}%`, top: 0, width: 24, height: 24, marginLeft: -12, borderWidth: 2 }} />
                <span className="c-xs c-mute c-tn" style={{ position: 'absolute', right: 0, top: 32, paddingLeft: 4, background: 'var(--c-card)' }}>
                  {completo ? '50' : 'fim'}
                </span>
              </div>
              {trilhaP.length > 0 && (
                <>
                  <span className="c-col" style={{ gridColumn: '1 / 22', gridRow: 4, alignSelf: 'start', gap: 6, padding: '8px 2px 0 0' }}>
                    <span className="c-mute" style={{ display: 'flex' }}>
                      <Cadeado px={16} />
                    </span>
                    <span className="c-lbl" style={{ lineHeight: 1.25 }}>
                      Faixa Premium
                    </span>
                    <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
                      {premium ? 'Você tem o Premium' : 'Toque pra ver como fica'}
                    </span>
                  </span>
                  {trilhaP.map((x, i) => {
                    const w = Math.floor(76 / Math.max(1, trilhaP.length))
                    const a = 22 + i * (w + 2)
                    return <TemaCard key={x.id} db={db} t={x} d={d} modo={modo} previa={previaId === x.id} onTap={() => tocar(x.id)} style={{ gridColumn: `${a} / ${a + w}`, gridRow: 4 }} />
                  })}
                </>
              )}
            </div>
            {ocultos && (
              <p className="c-xs c-mute" style={{ marginTop: 10 }}>
                As prévias Premium estão escondidas.{' '}
                <Link className="c-lk" href={R.jogo} style={{ minHeight: 0, display: 'inline' }}>
                  Mudar em Modo de jogo
                </Link>
              </p>
            )}
            <p className="c-xs c-mute" style={{ marginTop: 12 }}>
              Tema se ganha treinando, sem sorteio. O Premium não dá XP a mais: o nível é igual pra todo mundo.
            </p>
          </section>
        </>
      )}

      {/* cores e claro de dia */}
      <div className="c-list" style={{ padding: '2px 14px' }}>
        <Link className="c-li" href={R.cores}>
          <span className="c-lico" aria-hidden="true" style={{ position: 'relative' }}>
            <i className="c-dot" style={{ position: 'absolute', left: 9, top: 9, width: 13, height: 13, background: 'var(--c-acc)' }} />
            <i className="c-dot" style={{ position: 'absolute', right: 9, top: 11, width: 11, height: 11 }} />
            <i className="c-dot a a-rosa" style={{ position: 'absolute', left: 14, bottom: 8, width: 12, height: 12 }} />
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Cores e paletas</span>
            <span className="c-xs c-mute">
              {nomePaleta(db)} em uso{zen ? '' : ` · ${paletasGanhas} ${paletasGanhas === 1 ? 'ganha' : 'ganhas'} na trilha`}
            </span>
          </span>
          <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-lico" aria-hidden="true">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Claro de dia</span>
            <span className="c-xs c-mute">
              Simply até as 18h{s.claroDeDia ? (hora >= 6 && hora < 18 ? ' · valendo agora' : ' · volta às 6h') : ''}
            </span>
          </span>
          <button type="button" className={`c-sw${s.claroDeDia ? ' on' : ''}`} aria-pressed={!!s.claroDeDia} aria-label="Claro de dia: usar o Simply até as 18h" onClick={claroDeDia} />
        </div>
      </div>

      {/* voltar ao padrão */}
      <button type="button" className="c-btn ln in" style={{ gap: 8, marginTop: 2 }} onClick={padrao}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        Voltar ao Petróleo, o padrão
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6 }}>
        Treinos, grupos, figurinhas e temas ganhos não mudam.
      </p>
    </Screen>
  )
}
