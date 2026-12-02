'use client'
// CTemaCores · /personalizar/cores — paletas do tema, as ganhas na trilha, "Sua cor" com seletor,
// código e da foto, aviso de contraste com antes e depois, claro/escuro/automático, texto e densidade.
// A prévia muda na hora; o app, só quando salvar (Desfazer conta as mudanças ainda não salvas).
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtNum } from '@/lib/economy'
import type { Paleta, Settings, Tema } from '@/lib/types'
import { BackButton, Screen, effectiveTema, useModoJogo, useToast } from '@/components'
import { faltamTexto, minhaCorDe, nomePaleta, paletasInfo, type PaletaInfo } from '../temas/_lib/visual'
import { precisaAjuste, nomeDaCor } from '../temas/_lib/cor'
import { Cadeado, Ingresso } from '../temas/_components/TemaCard'
import { SeletorCor } from './_components/SeletorCor'
import { DaFoto } from './_components/DaFoto'

interface Rascunho {
  tema: Tema
  paleta: Paleta
  paletaPasse: string | null
  minhaCor: string
  claroEscuro: Settings['claroEscuro']
  texto: Settings['texto']
  densidade: Settings['densidade']
}

const igual = (a: Rascunho, b: Rascunho) => (Object.keys(a) as (keyof Rascunho)[]).every((k) => a[k] === b[k])

const Check = ({ px = 11, sw = 3.2 }: { px?: number; sw?: number }) => (
  <svg aria-hidden="true" width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const VoltaPadrao = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
)
const Desfazer = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
  </svg>
)

const DENS: Record<Rascunho['densidade'], Record<string, string>> = {
  normal: { '--c-gap': '14px', '--c-pad': '16px', '--c-li': '62px', '--c-bh': '54px', '--c-bxl': '64px' },
  compacto: { '--c-gap': '10px', '--c-pad': '12px', '--c-li': '52px', '--c-bh': '48px', '--c-bxl': '56px' },
}
const FS: Record<Rascunho['texto'], string> = { normal: '1', g: '1.12', xg: '1.25' }
const NOME_TEXTO: Record<Rascunho['texto'], string> = { normal: 'Padrão', g: 'Grande', xg: 'Maior' }

function deSettings(s: Settings): Rascunho {
  return { tema: s.tema, paleta: s.paleta, paletaPasse: s.paletaPasse ?? null, minhaCor: minhaCorDe(s), claroEscuro: s.claroEscuro, texto: s.texto, densidade: s.densidade }
}

export default function Cores() {
  const { db, update, ready } = useDB()
  const toast = useToast()
  const { completo, leve, zen, modo } = useModoJogo()
  const s = db.settings
  const salvo = useMemo(() => deSettings(s), [s])
  const [r, setR] = useState<Rascunho>(salvo)
  const [hist, setHist] = useState<Rascunho[]>([])
  const [foto, setFoto] = useState(false)
  const [prefereClaro, setPrefereClaro] = useState(false)
  const [compacta, setCompacta] = useState(false)
  const previaRef = useRef<HTMLElement>(null)

  // sem mudança pendente, o rascunho acompanha o que está salvo (carregou do aparelho, desfez...)
  useEffect(() => {
    if (!hist.length) setR(salvo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salvo, ready])

  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const on = () => setPrefereClaro(mq.matches)
    on()
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])

  // prévia compacta presa no topo quando a grande sai da tela
  useEffect(() => {
    const el = previaRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setCompacta(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const marcar = () => setHist((h) => (h.length && igual(h[h.length - 1], r) ? h : [...h, r]))
  const mudar = (novo: Partial<Rascunho>, historico = true) => {
    // tocar no que já está escolhido não vira um passo do Desfazer
    if (igual({ ...r, ...novo }, r)) return
    if (historico) marcar()
    setR((x) => ({ ...x, ...novo }))
  }
  const desfazer = () => {
    if (!hist.length) return
    setR(hist[hist.length - 1])
    setHist(hist.slice(0, -1))
  }

  const temaItem = db.themes.find((t) => t.id === r.tema) ?? db.themes[0]
  const efetivo = effectiveTema({ ...s, tema: r.tema, claroEscuro: r.claroEscuro, claroDeDia: false } as Settings, { prefersLight: prefereClaro })
  const claro = efetivo === 'simply'
  const corAtiva = r.paletaPasse ? db.palettes.find((p) => p.id === r.paletaPasse)?.cor ?? r.minhaCor : r.minhaCor
  const pickStyle = (r.paleta === 'livre' ? { '--pick': corAtiva } : {}) as CSSProperties
  const escopo = (tema: Tema) => `c-scope t-${tema} a-${r.paleta}`
  const previaVars = { ...DENS[r.densidade], '--c-fs': FS[r.texto], ...pickStyle } as CSSProperties
  const pals = paletasInfo(db, r.tema, { paleta: r.paleta, paletaPasse: r.paletaPasse })
  const trilha = pals.trilha.filter((p) => !p.oculto && (!zen || p.liberado)).sort((a, b) => Number(b.liberado) - Number(a.liberado) || (a.nivel ?? 0) - (b.nivel ?? 0))
  const escolhida: PaletaInfo | null = r.paletaPasse ? pals.trilha.find((p) => p.id === r.paletaPasse) ?? null : r.paleta === 'livre' ? null : [...pals.tema, ...pals.trilha].find((p) => p.paleta === r.paleta && p.origem !== 'passe') ?? null
  const travada = !!escolhida && !escolhida.liberado
  const sua = r.paleta === 'livre' && !r.paletaPasse
  const ajuste = r.paleta === 'livre' && precisaAjuste(corAtiva, claro)

  // o que mudou em relação ao salvo, em palavras
  const nomeRasc = (x: Rascunho) => nomePaleta(db, { paleta: x.paleta, paletaPasse: x.paletaPasse })
  const doNome = (n?: string) => `${n && ['Sua cor', 'Maré', 'Noite na Praça', 'Noite Dourada'].includes(n) ? 'da' : 'do'} ${n ?? ''}`
  const mudancas: string[] = []
  if (r.tema !== salvo.tema) mudancas.push(`${db.themes.find((t) => t.id === r.tema)?.nome} no lugar ${doNome(db.themes.find((t) => t.id === salvo.tema)?.nome)}`)
  if (nomeRasc(r) !== nomeRasc(salvo)) mudancas.push(`${nomeRasc(r)} no lugar ${doNome(nomeRasc(salvo))}`)
  else if (sua && r.minhaCor !== salvo.minhaCor) mudancas.push(`Sua cor nova (${nomeDaCor(r.minhaCor)})`)
  if (r.claroEscuro !== salvo.claroEscuro) mudancas.push(`${{ escuro: 'Escuro', claro: 'Claro', auto: 'Automático' }[r.claroEscuro]} no lugar ${doNome({ escuro: 'Escuro', claro: 'Claro', auto: 'Automático' }[salvo.claroEscuro])}`)
  if (r.texto !== salvo.texto) mudancas.push(`texto ${NOME_TEXTO[r.texto]}`)
  if (r.densidade !== salvo.densidade) mudancas.push(r.densidade === 'compacto' ? 'modo compacto' : 'densidade confortável')

  const salvar = () => {
    if (travada || !mudancas.length) return
    const antes = { ...s }
    update((d) => {
      const st = d.settings
      st.tema = r.tema
      st.paleta = r.paleta
      st.paletaPasse = r.paletaPasse
      st.minhaCor = r.minhaCor
      st.corLivre = r.paletaPasse ? corAtiva : r.minhaCor
      st.claroEscuro = r.claroEscuro
      st.texto = r.texto
      st.densidade = r.densidade
    })
    setHist([])
    toast(<>Cores salvas: {mudancas.length === 1 ? mudancas[0] : `${mudancas.length} mudanças`}</>, {
      undo: () =>
        update((d) => {
          for (const k of ['tema', 'paleta', 'paletaPasse', 'minhaCor', 'corLivre', 'claroEscuro', 'texto', 'densidade'] as const) (d.settings as Record<string, unknown>)[k] = antes[k]
        }),
    })
  }

  const padrao = () => {
    const alvo: Rascunho = { ...r, paleta: temaItem.paletaPadrao, paletaPasse: null, claroEscuro: 'escuro', texto: 'normal', densidade: 'normal', tema: r.tema }
    if (igual(alvo, r)) {
      toast('As cores já estão no padrão do tema')
      return
    }
    mudar(alvo)
  }

  // prévia: o treino de agora (ou o próximo) com os números de verdade
  const eu = S.me(db)
  const agora = S.treinoDeAgora(db) ?? S.proximoTreino(db)
  const prev = agora ? S.previsaoXP(db, agora.session.id) : S.previsaoXP(db, null, true)
  const lp = S.levelProgress(eu.xp)
  const prox = S.nextFreePrize(db)
  const meta = agora?.session.metaKm ? ` · ${String(agora.session.metaKm).replace('.', ',')} km` : ''
  const pessoasAgora = agora ? agora.participantes.filter((p) => p.rsvp === 'vou' || p.presente || p.status).slice(0, 2) : []
  const ganhoPassa = prev.total > 0 && prev.sobeNivel

  const fotos = useMemo(() => {
    const lista: { src: string; nome: string }[] = []
    const add = (src: string | null | undefined, nome: string) => {
      if (src && src.startsWith('/') && !lista.some((x) => x.src === src)) lista.push({ src, nome })
    }
    add(s.cartao?.foto, 'foto do cartão')
    for (const a of S.ultimosTreinos(db, 12)) add(a.foto, a.titulo ?? 'treino')
    for (const g of S.meusGrupos(db)) add(g.capa, g.nome)
    add(eu.capa, 'sua capa')
    for (const f of ['/fotos/caminhada.jpg', '/fotos/hero.jpg', '/fotos/noite.jpg', '/fotos/rua.jpg', '/fotos/acai.jpg', '/fotos/amigas.jpg']) add(f, 'da galeria TB3')
    return lista.slice(0, 9)
  }, [db, s.cartao?.foto, eu.capa])

  const ordemTrilha = trilha.map((p) => p)
  const explica = ordemTrilha.filter((p) => !p.liberado)

  const previa = (compacto?: boolean) =>
    compacto ? (
      <div className={`c-row ${escopo(efetivo)}`} style={{ ...previaVars, gap: 10, padding: '8px 10px', borderRadius: 'var(--c-r)', border: 'var(--c-bw) solid var(--c-line)' }}>
        <span className="c-btn sm" style={{ height: 36, padding: '0 14px', fontSize: 'calc(16px * var(--c-dz) * var(--c-fs))' }}>
          {agora ? 'Entrar' : 'Bora'}
        </span>
        {completo ? (
          <span className="c-xp c-f1" style={{ height: 10 }}>
            <i style={{ width: `${lp.pct}%`, minWidth: 0 }} />
            <u />
          </span>
        ) : (
          <span className="c-f1 c-xs c-b c-tsel">Prévia</span>
        )}
        <span className="c-tag sel">Prévia</span>
      </div>
    ) : (
      <div className={`${escopo(efetivo)} c-col`} aria-hidden="true" style={{ ...previaVars, background: 'none', gap: 0 }}>
        <div className="c-card" style={{ gap: 10 }}>
          <div className="c-col" style={{ gap: 4 }}>
            <div className="c-row c-sb" style={{ gap: 8 }}>
              <span className="c-row" style={{ gap: 8, minWidth: 0 }}>
                <span className="c-d c-h2" style={{ minWidth: 0 }}>
                  {agora?.session.titulo ?? 'Treino de hoje'}
                </span>
                {agora && <span className="c-tag g">{agora.quando}</span>}
              </span>
              {pessoasAgora.length > 0 && (
                <span className="c-row" style={{ gap: 4 }}>
                  {pessoasAgora.map((p) => (
                    <span key={p.person.id} style={{ position: 'relative', display: 'flex' }}>
                      <img className="c-av s g" src={p.person.foto} alt="" />
                      {p.statusTipo && <i className={`c-st-dot${p.statusTipo === 'indo' ? ' go' : ''}`} />}
                    </span>
                  ))}
                </span>
              )}
            </div>
            <div className="c-row c-sb">
              <span className="c-mute c-sm">{agora ? `${agora.session.localTexto}${meta}` : 'Sozinho, no seu ritmo'}</span>
              {completo && prev.total > 0 && <span className="c-xptag">+{prev.total} XP</span>}
            </div>
          </div>
          <span className="c-btn">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
              <circle cx="17" cy="9" r="2.5" />
              <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
            </svg>
            {agora ? `Entrar na ${({ corrida: 'corrida', caminhada: 'caminhada', academia: 'academia', natacao: 'natação' } as Record<string, string>)[agora.session.modalidade] ?? 'sessão'}` : 'Treinar agora'}
          </span>
          {!zen && (
            <>
              <hr className="c-hr" style={{ margin: '2px calc(var(--c-pad) * -1) 0' }} />
              {completo ? (
                <div className="c-row" style={{ gap: 12 }}>
                  <span className="c-lvl sm" style={{ '--s': '40px' } as CSSProperties}>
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
                    <span className="c-row" style={{ gap: 6 }}>
                      <span className="c-xp c-f1">
                        <i style={{ width: `${lp.pct}%` }} />
                        <u />
                      </span>
                      {lp.proximo && (
                        <>
                          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 6l6 6-6 6" />
                          </svg>
                          <span className="c-lvl sm" style={{ '--s': '26px', opacity: 0.55 } as CSSProperties}>
                            <b style={{ fontSize: 'calc(12px * var(--c-fs))' }}>{lp.proximo}</b>
                          </span>
                        </>
                      )}
                    </span>
                    <span className="c-xs c-ta c-b">
                      {lp.proximo ? `Faltam ${fmtNum(lp.faltam)} pro ${lp.proximo}` : 'Trilha completa'}
                      {ganhoPassa ? ` · +${prev.total} hoje passa` : ''}
                    </span>
                  </span>
                </div>
              ) : (
                <div className="c-row" style={{ gap: 12 }}>
                  <span className="c-fig sm soon flat" style={{ width: 40, height: 40 }} />
                  <span className="c-col c-f1" style={{ gap: 2 }}>
                    <span className="c-b c-sm">Passe · {prox ? `próximo prêmio: ${prox.rotulo || prox.nome}` : 'trilha completa'}</span>
                    {prox && <span className="c-xs c-tsel c-b">{faltamTexto(db, prox.faltam, 'leve')}</span>}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    )

  const bolaTrilha = (p: PaletaInfo) => {
    const on = r.paletaPasse === p.id || (!r.paletaPasse && p.paleta !== 'livre' && r.paleta === p.paleta && p.id !== 'livre' && p.origem !== 'passe')
    const premiumTrav = !p.liberado && (p.estado === 'alcancado' || p.estado === 'premium')
    const bloq = !p.liberado && !premiumTrav
    const aplicar = () => mudar(p.paleta === 'livre' ? { paleta: 'livre', paletaPasse: p.id } : { paleta: p.paleta, paletaPasse: null })
    const n = p.nivel ?? 0
    const sub = p.liberado ? (completo ? `nível ${n}` : 'ganha') : p.estado === 'pronto' ? 'abrir no passe' : premiumTrav ? 'Premium' : completo ? `nível ${n}` : 'mais pra frente'
    const aria = `${p.nome}, ${p.descricao.replace(/\.$/, '').toLowerCase()}. ${p.liberado ? `Ganha ${completo ? `no nível ${n} ` : 'na trilha '}do passe` : premiumTrav ? `${p.estado === 'alcancado' ? 'Alcançado' : 'Premium'}${completo ? ` no nível ${n}` : ''}, disponível no Premium. Toque pra ver como fica` : `Sai ${completo ? `no nível ${n} ` : 'na trilha '}do passe, ${faltamTexto(db, p.faltamXP, modo)}. Toque pra ver como fica`}`
    return (
      <button key={p.id} type="button" className="c-col c-ctr" role="radio" aria-checked={on} aria-label={aria} onClick={aplicar} style={{ gap: 3, padding: 0, border: 0, background: 'none', cursor: 'pointer', minWidth: 0 }}>
        <span aria-hidden="true" style={{ position: 'relative', display: 'flex' }}>
          <span className={`c-color ${p.paleta === 'livre' ? 'a-livre' : `a-${p.paleta}`}${on ? ' on' : ''}`} style={{ ...(p.paleta === 'livre' ? ({ '--pick': p.cor } as CSSProperties) : null), ...(bloq ? { opacity: 0.5 } : null) }} />
          {!p.liberado && (
            <span style={{ position: 'absolute', right: 0, bottom: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {premiumTrav ? <Cadeado px={11} sw={3} /> : <Ingresso px={12} />}
            </span>
          )}
        </span>
        <span className="c-xs c-b" style={{ lineHeight: 1.2, minHeight: 'calc(29px * var(--c-fs))' }}>
          {p.nome}
        </span>
        {p.liberado ? (
          <span className="c-row c-xs c-tsel c-b" style={{ gap: 2, justifyContent: 'center', flexWrap: 'wrap', lineHeight: 1.2 }}>
            <Check />
            {sub}
          </span>
        ) : (
          <span className="c-xs c-mute" style={{ lineHeight: 1.2 }}>
            {sub}
          </span>
        )}
      </button>
    )
  }

  const opcaoClaro = (id: Rascunho['claroEscuro']) => {
    const temaEscuro: Tema = r.tema === 'simply' ? 'petroleo' : r.tema
    const nomeEscuro = db.themes.find((t) => t.id === temaEscuro)?.nome ?? 'Petróleo'
    // no Simply o app já é claro: "Escuro" quer dizer ir pro Petróleo
    const on = r.tema === 'simply' && id !== 'auto' ? (id === 'claro' ? r.claroEscuro !== 'auto' : false) : r.claroEscuro === id
    const pal = (t: Tema) => (r.paleta === 'livre' || db.themes.find((x) => x.id === t)?.paletas.includes(r.paleta) ? r.paleta : db.themes.find((x) => x.id === t)?.paletaPadrao ?? 'laranja')
    const prev = (t: Tema) => (
      <span className={`c-tprev c-scope t-${t} a-${pal(t)}`} aria-hidden="true" style={{ ...pickStyle, height: 36, justifyContent: 'center' }}>
        <span className="c-row c-sb">
          <span className="c-d">Aa</span>
          <i className="c-tbtn" />
        </span>
      </span>
    )
    const escolher = () => {
      if (on) return
      if (id === 'escuro' && r.tema === 'simply') mudar({ claroEscuro: 'escuro', tema: 'petroleo', paleta: r.paleta === 'livre' || db.themes.find((x) => x.id === 'petroleo')?.paletas.includes(r.paleta) ? r.paleta : 'laranja' })
      else mudar({ claroEscuro: id })
    }
    if (id === 'escuro')
      return (
        <button type="button" className={`c-opt col${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={`Escuro: sempre o ${nomeEscuro}`} onClick={escolher} style={{ padding: '8px 6px', gap: 5 }}>
          {prev(temaEscuro)}
          <span>Escuro</span>
          <span className={`c-xs${on ? '' : ' c-mute'}`} style={{ marginTop: -4, fontWeight: 400, ...(on ? { color: 'var(--c-text)' } : null) }}>
            {nomeEscuro}
          </span>
        </button>
      )
    if (id === 'claro')
      return (
        <button type="button" className={`c-opt col${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label="Claro: o app usa o Simply, com a sua paleta ajustada pro fundo claro" onClick={escolher} style={{ padding: '8px 6px', gap: 5 }}>
          {prev('simply')}
          <span>Claro</span>
          <span className={`c-xs${on ? '' : ' c-mute'}`} style={{ marginTop: -4, fontWeight: 400, ...(on ? { color: 'var(--c-text)' } : null) }}>
            Simply
          </span>
        </button>
      )
    return (
      <button type="button" className={`c-opt col${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label="Automático: segue o celular, claro de dia e escuro à noite" onClick={escolher} style={{ padding: '8px 6px', gap: 5 }}>
        <span aria-hidden="true" style={{ width: '100%', height: 36, display: 'flex', borderRadius: 11, overflow: 'hidden', border: '1px solid var(--c-line)' }}>
          <span className={`c-scope t-simply a-${pal('simply')} c-ctr`} style={{ ...pickStyle, flex: 1, display: 'flex' }}>
            <span className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz))', lineHeight: 1 }}>
              Aa
            </span>
          </span>
          <span className={`c-scope t-${temaEscuro} a-${pal(temaEscuro)} c-ctr`} style={{ ...pickStyle, flex: 1, display: 'flex' }}>
            <span className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz))', lineHeight: 1 }}>
              Aa
            </span>
          </span>
        </span>
        <span>Automático</span>
        <span className={`c-xs${on ? '' : ' c-mute'}`} style={{ marginTop: -4, fontWeight: 400, ...(on ? { color: 'var(--c-text)' } : null) }}>
          segue o celular
        </span>
      </button>
    )
  }

  const nomeTema = temaItem.nome
  const resumoMudanca = mudancas.length ? `${mudancas.length} ${mudancas.length === 1 ? 'mudança' : 'mudanças'}:` : 'Nada mudou ainda.'
  const fraseMudanca = mudancas.length ? ` ${mudancas.join(', ').replace(/^./, (c) => c.toUpperCase())}.` : ''

  return (
    <Screen nav={false} style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}>
      {/* cabeçalho: volta pros temas; o desfazer conta as mudanças ainda não salvas */}
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.temas} label="Voltar pros temas" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Tema {nomeTema}</span>
          <h1 className="c-d c-h1">Cores do tema</h1>
        </div>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        A prévia muda na hora; o app, só quando você salvar.
      </p>

      {/* prévia ao vivo: cartão, botão e barra do passe de verdade, com a cor em teste */}
      <section ref={previaRef} aria-label={`Prévia ao vivo: cartão do treino, botão e barra do passe com ${nomeRasc(r)}${sua ? `, ${nomeDaCor(r.minhaCor)}` : ''}${ajuste ? ' ajustada' : ''}`} className="c-col" style={{ gap: 6 }}>
        <div className="c-row c-sb">
          <span className="c-row c-lbl" style={{ gap: 7 }}>
            <i className="c-dot live" />
            Prévia ao vivo
          </span>
          <button type="button" className="c-undo" disabled={!hist.length} onClick={desfazer} aria-label={hist.length ? `Desfazer a última mudança. ${hist.length} ${hist.length === 1 ? 'mudança' : 'mudanças'} até agora` : 'Desfazer: nenhuma mudança ainda'}>
            <Desfazer />
            Desfazer
            {hist.length > 0 && <b>{hist.length}</b>}
          </button>
        </div>
        {previa()}
      </section>

      {/* a mesma prévia, compacta, presa no topo enquanto rola */}
      <div aria-hidden={!compacta} style={{ position: 'sticky', top: 0, zIndex: 25, height: 0, marginTop: 'calc(var(--c-gap) * -1)' }}>
        <div
          style={{
            position: 'absolute',
            left: -18,
            right: -18,
            top: 0,
            padding: '8px 18px',
            background: 'var(--c-nav-bg)',
            borderBottom: 'var(--c-bw) solid var(--c-nav-line)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            transform: compacta ? 'translateY(0)' : 'translateY(-110%)',
            opacity: compacta ? 1 : 0,
            pointerEvents: compacta ? 'auto' : 'none',
            transition: 'transform .2s, opacity .2s',
          }}
        >
          <div className="c-f1">
            {previa(true)}
          </div>
          <button type="button" className="c-undo" disabled={!hist.length} onClick={desfazer} tabIndex={compacta ? 0 : -1} aria-label="Desfazer a última mudança" style={{ padding: '0 12px' }}>
            <Desfazer />
            {hist.length > 0 && <b>{hist.length}</b>}
          </button>
        </div>
      </div>

      {/* paleta: uma escolha só entre as do tema, as ganhas na trilha e Sua cor */}
      <div className="c-sec">
        <h2 className="c-st">Paletas do {nomeTema}</h2>
        <Link className="c-lk" href={R.temas}>
          Trocar tema
        </Link>
      </div>
      <div className="c-col" role="radiogroup" aria-label="Paleta" style={{ gap: 'var(--c-gap)' }}>
        <section className="c-card" aria-label="Paletas prontas" style={{ gap: 10, padding: '12px 12px 14px' }}>
          <span className="c-lbl" style={{ padding: '2px 2px 0' }}>
            Do tema · grátis
          </span>
          <div className="c-g5" style={{ gap: 4, marginTop: -4 }}>
            {pals.tema.map((p) => {
              const on = !r.paletaPasse && r.paleta === p.paleta
              const padraoSalvo = !salvo.paletaPasse && salvo.paleta === p.paleta
              return (
                <button
                  key={p.id}
                  type="button"
                  className="c-col c-ctr"
                  role="radio"
                  aria-checked={on}
                  aria-label={`${p.nome}: ${p.descricao.replace(/\.$/, '').toLowerCase()}${p.paleta === temaItem.paletaPadrao ? '. O padrão do tema' : ', grátis'}${padraoSalvo ? ', salvo agora' : ''}`}
                  onClick={() => mudar({ paleta: p.paleta, paletaPasse: null })}
                  style={{ gap: 3, padding: 0, border: 0, background: 'none', cursor: 'pointer', minWidth: 0 }}
                >
                  <span className={`c-color${p.paleta === 'laranja' ? ' duo' : ''} a-${p.paleta}${on ? ' on' : ''}`} aria-hidden="true" />
                  <span className="c-xs c-b" style={{ lineHeight: 1.2 }}>
                    {p.nome}
                  </span>
                </button>
              )
            })}
          </div>

          {!zen || trilha.length ? (
            <>
              <hr className="c-hr" style={{ margin: '0 2px' }} />
              <div className="c-row c-sb" style={{ margin: '-10px 2px -12px' }}>
                <span className="c-lbl">{zen ? 'Ganhas' : 'Ganhas no passe'}</span>
                {!zen && (
                  <Link className="c-lk" href={R.passe}>
                    Ver o passe
                  </Link>
                )}
              </div>
              {trilha.length > 0 && <div className="c-g5" style={{ gap: 4 }}>{trilha.map(bolaTrilha)}</div>}
              {explica.length > 0 && !zen && (
                <p className="c-xs c-mute" style={{ padding: '0 2px' }}>
                  {explica.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && ' '}
                      <b style={{ color: 'var(--c-text)' }}>
                        {p.nome}
                        {p.estado === 'pronto' || p.estado === 'alcancado' || p.estado === 'premium' ? ':' : ''}
                      </b>
                      {p.estado === 'pronto'
                        ? ' ganha, abre no passe.'
                        : p.estado === 'alcancado'
                          ? ` alcançado${completo ? ` no nível ${p.nivel}` : ''} · disponível no Premium.`
                          : p.estado === 'premium'
                            ? ` Premium${completo ? `, nível ${p.nivel}` : ''}.`
                            : ` sai ${completo ? `no nível ${p.nivel}` : 'na trilha'}, ${faltamTexto(db, p.faltamXP, modo)}.`}
                    </span>
                  ))}
                  {leve ? ' Dá pra tocar e ver como fica.' : ''}
                </p>
              )}
              {zen && <p className="c-xs c-mute">No modo Zen o passe fica escondido: as outras paletas saem na trilha.</p>}
            </>
          ) : null}
        </section>

        {/* Sua cor: a cor livre, com seletor, código e o aviso automático de contraste */}
        <section className="c-card" aria-label="Sua cor" style={{ '--pick': r.minhaCor, gap: 10, padding: '8px 14px 14px' } as CSSProperties}>
          <button
            type="button"
            className="c-row"
            role="radio"
            aria-checked={sua}
            aria-label={`Sua cor: ${nomeDaCor(r.minhaCor)}, código ${r.minhaCor.slice(1)}${precisaAjuste(r.minhaCor, claro) ? ', com o tom ajustado pra ficar legível' : ''}${sua && (salvo.paleta !== 'livre' || salvo.paletaPasse || salvo.minhaCor !== r.minhaCor) ? '. Escolhida agora, falta salvar' : ''}`}
            onClick={() => mudar({ paleta: 'livre', paletaPasse: null })}
            style={{ gap: 12, minHeight: 56, margin: '0 -6px', padding: '0 6px', border: 0, borderRadius: 'var(--c-r2)', background: 'none', textAlign: 'left', cursor: 'pointer' }}
          >
            <span className="c-pick a-livre" aria-hidden="true">
              <span style={{ position: 'relative', width: 24, height: 24, borderRadius: '50%', background: 'var(--c-acc)' }} />
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-d c-h3">Sua cor</span>
              <span className="c-xs c-mute">Uma cor de destaque, do seu jeito</span>
            </span>
            <span className={`c-ck${sua ? ' on' : ''}`} aria-hidden="true">
              <Check px={14} sw={3.4} />
            </span>
          </button>
          <SeletorCor
            cor={r.minhaCor}
            onInicio={marcar}
            onCor={(hex) => setR((x) => ({ ...x, minhaCor: hex, paleta: 'livre', paletaPasse: null }))}
            onFoto={() => setFoto(true)}
            fotoMiniatura={fotos.find((f) => f.src === '/fotos/caminhada.jpg')?.src ?? fotos[0]?.src ?? '/fotos/caminhada.jpg'}
          />

          {/* aviso automático: aparece sozinho quando a cor escolhida some no fundo do tema */}
          {sua && ajuste && (
            <div role="status" className="c-col" style={{ gap: 10, padding: 12, borderRadius: 'var(--c-r2)', background: 'var(--c-sel-soft)', border: 'var(--c-bw) solid var(--c-sel-line)' }}>
              <div className="c-row" style={{ gap: 10 }}>
                <span aria-hidden="true" style={{ width: 30, height: 30, flex: 'none', borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span className="c-b">Ajustamos o tom pra ficar legível</span>
                  <span className="c-xs" style={{ color: 'var(--c-text)' }}>
                    Seu código continua guardado.
                  </span>
                </span>
              </div>
              <div className="c-row" style={{ gap: 8 }}>
                <div className="c-col c-f1" style={{ gap: 5 }}>
                  <span className={`c-scope t-${efetivo} a-livre`} aria-hidden="true" style={{ display: 'flex', padding: 7, borderRadius: 12, background: 'var(--c-bg)' }}>
                    <span style={{ flex: 1, height: 34, borderRadius: 'var(--c-br)', background: 'var(--pick)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <i className="c-sk" style={{ width: 38, height: 6, background: 'var(--c-acc-ink)' }} />
                    </span>
                  </span>
                  <span className="c-xs" style={{ textAlign: 'center' }}>
                    <b>Antes</b> · quase some
                  </span>
                </div>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 22 }}>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
                <div className="c-col c-f1" style={{ gap: 5 }}>
                  <span className={`c-scope t-${efetivo} a-livre`} aria-hidden="true" style={{ display: 'flex', padding: 7, borderRadius: 12, background: 'var(--c-bg)' }}>
                    <span className="c-btn sm" style={{ flex: 1, height: 34, padding: '0 10px' }}>
                      Bora
                    </span>
                  </span>
                  <span className="c-xs" style={{ textAlign: 'center' }}>
                    <b>Depois</b> · lê fácil
                  </span>
                </div>
              </div>
            </div>
          )}
          {sua && !ajuste && (
            <p className="c-xs c-mute" role="status">
              Essa cor já fica legível no {db.themes.find((t) => t.id === efetivo)?.nome}: o botão usa ela do jeito que está.
            </p>
          )}
        </section>
      </div>

      {/* claro, escuro ou automático, texto e densidade */}
      <div className="c-sec">
        <h2 className="c-st">Claro, texto e densidade</h2>
        <span className="c-xs c-mute">vale no app todo</span>
      </div>
      <section className="c-card" aria-label="Claro ou escuro, texto e densidade" style={{ gap: 10, padding: 12 }}>
        <div className="c-g3" role="radiogroup" aria-label="Claro, escuro ou automático" style={{ gap: 8 }}>
          {opcaoClaro('escuro')}
          {opcaoClaro('claro')}
          {opcaoClaro('auto')}
        </div>
        <hr className="c-hr" />
        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-b" id="ctc-txt" style={{ width: 'calc(78px * var(--c-fs))', flex: 'none' }}>
            Texto
          </span>
          <div className="c-seg c-f1" role="radiogroup" aria-labelledby="ctc-txt">
            {(['normal', 'g', 'xg'] as const).map((k) => (
              <button key={k} type="button" className={r.texto === k ? 'on' : undefined} role="radio" aria-checked={r.texto === k} aria-label={k === 'normal' ? 'Texto padrão' : k === 'g' ? 'Texto grande, 112%' : 'Texto maior, 125%'} onClick={() => mudar({ texto: k })} style={{ padding: '0 4px' }}>
                <span style={{ fontSize: `calc(${k === 'normal' ? 13 : k === 'g' ? 14.5 : 16}px * var(--c-fs))` }}>{NOME_TEXTO[k]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-b" id="ctc-dens" style={{ width: 'calc(78px * var(--c-fs))', flex: 'none' }}>
            Densidade
          </span>
          <div className="c-seg c-f1" role="radiogroup" aria-labelledby="ctc-dens">
            <button type="button" className={r.densidade === 'normal' ? 'on' : undefined} role="radio" aria-checked={r.densidade === 'normal'} onClick={() => mudar({ densidade: 'normal' })} style={{ padding: '0 4px' }}>
              Confortável
            </button>
            <button type="button" className={r.densidade === 'compacto' ? 'on' : undefined} role="radio" aria-checked={r.densidade === 'compacto'} aria-label="Compacto: cabe mais na tela, e tocar continua fácil" onClick={() => mudar({ densidade: 'compacto' })} style={{ padding: '0 4px' }}>
              Compacto
            </button>
          </div>
        </div>
      </section>

      {/* voltar ao padrão e salvar */}
      <div className="c-col c-mta" style={{ gap: 10, marginTop: 4 }}>
        <div className="c-g2">
          <button type="button" className="c-btn ln in" style={{ gap: 8, padding: '0 10px', whiteSpace: 'normal', textAlign: 'center' }} onClick={padrao}>
            <VoltaPadrao />
            Voltar ao padrão
          </button>
          <button type="button" className={`c-btn${travada || !mudancas.length ? ' off' : ''}`} disabled={travada || !mudancas.length} onClick={salvar}>
            Salvar
          </button>
        </div>
        <p className="c-xs c-mute" style={{ textAlign: 'center' }} aria-live="polite">
          {travada && escolhida ? (
            <>
              <b style={{ color: 'var(--c-text)' }}>{escolhida.nome}</b> ainda não é sua: dá pra ver como fica, mas pra salvar escolha outra paleta.
            </>
          ) : (
            <>
              <b style={{ color: 'var(--c-text)' }}>{resumoMudanca}</b>
              {fraseMudanca} O grupo vê tudo igual; treinos e prêmios ganhos não mudam.
            </>
          )}
        </p>
      </div>

      <DaFoto
        open={foto}
        onClose={() => setFoto(false)}
        fotos={fotos}
        onCor={(hex, de) => {
          mudar({ minhaCor: hex, paleta: 'livre', paletaPasse: null })
          toast(
            <>
              Cor <b>{hex}</b> tirada da foto: {de}
            </>,
          )
        }}
      />
    </Screen>
  )
}
