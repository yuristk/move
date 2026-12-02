'use client'
// CIcones · /personalizar/icone — escolher o ícone do app (grava em settings.icone e troca o favicon e o
// apple-touch-icon da página na hora), ver como o celular mostra, número de avisos e atalhos no ícone.
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { diaMesCurto } from '@/lib/economy'
import { BackButton, Screen, useModoJogo, useToast } from '@/components'
import { aplicarIconeNaPagina } from '../temas/_lib/icone'
import { faltamTexto, iconesInfo, nivelAtual, type IconeInfo } from '../temas/_lib/visual'
import { AppIcon, type IconeVariante } from '../temas/_components/AppIcon'
import { Cadeado, Ingresso } from '../temas/_components/TemaCard'
import { TelaInicial } from './_components/TelaInicial'
import { regua } from './_lib/regua'

const Check = ({ px = 11 }: { px?: number }) => (
  <svg aria-hidden="true" width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const hex: CSSProperties = { clipPath: 'polygon(50% 0, 100% 24%, 100% 76%, 50% 100%, 0 76%, 0 24%)' }
const VARIANTES: { id: IconeVariante; nome: string; aria: string }[] = [
  { id: 'claro', nome: 'Claro', aria: 'claro, o jeito normal' },
  { id: 'escuro', nome: 'Escuro', aria: 'escuro, quando o iPhone está com a tela inicial escura' },
  { id: 'tingido', nome: 'Tingido', aria: 'tingido, um tom só na cor que você escolheu no iPhone' },
  { id: 'tematico', nome: 'Temático', aria: 'temático, no Android, segue a cor do seu papel de parede' },
]
const SISTEMA_VAR: Record<string, IconeVariante> = { escuro: 'escuro', tingido: 'tingido', tematico: 'tematico' }

export default function Icones() {
  const { db, update } = useDB()
  const toast = useToast()
  const { modo, completo, zen } = useModoJogo()
  const s = db.settings
  const icones = iconesInfo(db)
  const [previaId, setPreviaId] = useState<string | null>(null)
  const [variante, setVariante] = useState<IconeVariante>(SISTEMA_VAR[s.icone] ?? 'claro')
  const previaRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('previa')
    if (q && db.icons.some((i) => i.id === q)) setPreviaId(q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const atual = icones.find((i) => i.id === (previaId ?? s.icone)) ?? icones[0]
  const lvl = nivelAtual(db)
  // a grade é a do desenho: os grátis e os ícones que são prêmio do passe (Chama, Largada, Dourado).
  // Os do sistema (escuro, tingido, temático) aparecem em "Como o celular mostra"; os que vêm com um
  // tema (Neon, Brasa) e os do sistema também dá pra pôr direto em Na tela do celular.
  const daTrilha = icones.filter((i) => (i.origem === 'passe' || i.origem === 'premium') && !i.tema)
  const naGrade = [...icones.filter((i) => i.origem === 'gratis'), ...daTrilha]
  const seus = naGrade.filter((i) => i.liberado).length
  const avisos = s.notificacoes.numeroNoIcone ? S.avisosNaoLidos(db) : 0
  const proj = S.projecaoFim(db)

  const tocar = (i: IconeInfo) => {
    if (i.liberado) {
      if (i.id !== s.icone) {
        const antes = s.icone
        update((d) => {
          d.settings.icone = i.id
        })
        aplicarIconeNaPagina(i.id)
        toast(
          <>
            Ícone <b>{i.nome}</b> aplicado
          </>,
          { undo: () => update((d) => void (d.settings.icone = antes)) },
        )
      }
      setPreviaId(null)
      setVariante(SISTEMA_VAR[i.id] ?? 'claro')
    } else {
      setPreviaId(i.id)
      setVariante('claro')
    }
    const r = previaRef.current?.getBoundingClientRect()
    if (r && r.bottom < 80) previaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const padrao = () => {
    if (s.icone === 'petroleo') {
      toast('O ícone já é o Petróleo, o padrão')
      setPreviaId(null)
      return
    }
    const antes = s.icone
    update((d) => {
      d.settings.icone = 'petroleo'
    })
    setPreviaId(null)
    setVariante('claro')
    toast(
      <>
        De volta ao ícone <b>Petróleo</b>
      </>,
      { undo: () => update((d) => void (d.settings.icone = antes)) },
    )
  }

  const chave = (k: 'numeroNoIcone' | 'atalhosNoIcone') => {
    const novo = !s.notificacoes[k]
    update((d) => {
      d.settings.notificacoes[k] = novo
    })
    toast(k === 'numeroNoIcone' ? (novo ? 'Número de avisos no ícone ligado' : 'Número de avisos no ícone desligado') : novo ? 'Atalhos ao segurar ligados' : 'Atalhos ao segurar desligados', {
      undo: () => update((d) => void (d.settings.notificacoes[k] = !novo)),
    })
  }

  // tag e texto do ícone na prévia
  const n = atual.nivel ?? 0
  const temporada = S.temporadaAgora(db).temporada
  const tag =
    atual.estado === 'em-uso' || atual.liberado ? (
      atual.origem === 'passe' || atual.origem === 'premium' ? (
        <span className="c-tag sel" style={{ height: 24, alignSelf: 'flex-start' }}>
          <Check px={12} />
          {completo ? `Ganho no nível ${n}` : 'Ganho na trilha'}
        </span>
      ) : atual.origem === 'sistema' ? (
        <span className="c-tag sel" style={{ height: 24, alignSelf: 'flex-start' }}>
          <Check px={12} />
          Do celular
        </span>
      ) : (
        <span className="c-tag sel" style={{ height: 24, alignSelf: 'flex-start' }}>
          <Check px={12} />
          {atual.estado === 'em-uso' ? 'Em uso · grátis' : 'Grátis'}
        </span>
      )
    ) : atual.estado === 'pronto' ? (
      <span className="c-tag a" style={{ height: 24, alignSelf: 'flex-start' }}>
        Pronto pra abrir
      </span>
    ) : atual.estado === 'alcancado' || atual.estado === 'premium' ? (
      <span className="c-tag lock" style={{ height: 24, alignSelf: 'flex-start' }}>
        <Cadeado />
        {atual.estado === 'alcancado' ? 'Alcançado · Premium' : 'Premium'}
      </span>
    ) : (
      <span className="c-tag lock" style={{ height: 24, alignSelf: 'flex-start' }}>
        <Ingresso />
        {completo ? `Sai no nível ${n}` : 'Sai na trilha'}
      </span>
    )
  const texto = atual.liberado
    ? atual.origem === 'passe' || atual.origem === 'premium'
      ? `Do passe da Temporada ${temporada.numero} ${temporada.nome}. É seu pra sempre.`
      : atual.origem === 'sistema'
        ? `${atual.legenda === 'Android' ? 'No Android' : 'No iPhone'}, do jeito do celular. Grátis.`
        : `${atual.legenda[0].toUpperCase()}${atual.legenda.slice(1)}. Grátis pra todo mundo.`
    : atual.estado === 'pronto'
      ? 'Você já ganhou: abre no passe e ele vem pra cá.'
      : atual.estado === 'alcancado'
        ? `Alcançado${completo ? ` no nível ${n}` : ''}, disponível no Premium. Só a prévia: o ícone não muda.`
        : atual.estado === 'premium'
          ? `Faixa Premium${completo ? `, nível ${n}` : ''}. Só a prévia: o ícone não muda.`
          : `Sai ${completo ? `no nível ${n}` : 'na trilha'} do passe${faltamTexto(db, atual.faltamXP, modo) ? `, ${faltamTexto(db, atual.faltamXP, modo)}` : ''}. Só a prévia: o ícone não muda.`

  // widget do passe na tela inicial (segue o tema do app; no Zen vira Sua semana)
  const lp = S.levelProgress(S.me(db).xp)
  const widget = (
    <span style={{ gridColumn: 'span 2', gridRow: 'span 2', borderRadius: 14, padding: '8px 7px', display: 'flex', flexDirection: 'column', gap: 5, background: 'var(--c-card-bg), var(--c-bg)', backgroundColor: 'var(--c-card)', border: '1px solid var(--c-line)', boxShadow: '0 6px 14px rgba(0,0,0,.3)' }}>
      <i className="c-sk m" style={{ width: '58%', height: 3 }} />
      {completo ? (
        <>
          <span className="c-row" style={{ gap: 4 }}>
            <span className="c-lvl" style={{ '--s': '17px' } as CSSProperties} />
            <i className="c-sk" style={{ width: 20, height: 6 }} />
          </span>
          <span className="c-xp" style={{ height: 6, borderRadius: 3 }}>
            <i style={{ width: `${lp.pct}%`, minWidth: 0, borderRadius: 3 }} />
          </span>
        </>
      ) : zen ? (
        <span className="c-row" style={{ gap: 2 }}>
          <i className="c-sk g" style={{ flex: 1, height: 8 }} />
          <i className="c-sk s" style={{ flex: 1, height: 8 }} />
          <i className="c-sk g" style={{ flex: 1, height: 8 }} />
          <i className="c-sk m" style={{ flex: 1, height: 8, opacity: 0.35 }} />
        </span>
      ) : (
        <>
          <i className="c-sk" style={{ width: '70%', height: 6 }} />
          <span className="c-bar a" style={{ height: 6 }}>
            <i style={{ width: `${lp.pct}%` }} />
          </span>
        </>
      )}
      <i className="c-sk m" style={{ width: '88%', height: 3, marginTop: 'auto' }} />
      <i className="c-sk m" style={{ width: '62%', height: 3 }} />
    </span>
  )

  const iconeBotao = (i: IconeInfo, opts: { sub?: string; tagUso?: boolean; pinDir?: number; style?: CSSProperties } = {}) => {
    const on = i.id === s.icone
    const vendo = previaId === i.id
    const premiumTrav = !i.liberado && (i.estado === 'alcancado' || i.estado === 'premium')
    const passeTrav = !i.liberado && !premiumTrav && i.estado !== 'pronto'
    const aria = `Ícone ${i.nome}${i.origem === 'gratis' ? `, ${i.legenda}, grátis` : i.origem === 'sistema' ? `, ${i.legenda}` : i.liberado ? `, ganho${completo ? ` no nível ${i.nivel}` : ''} do passe` : premiumTrav ? `, da faixa Premium${completo ? `, nível ${i.nivel}` : ''}. ${i.estado === 'alcancado' ? 'Alcançado, disponível no Premium. ' : ''}Toque pra ver como fica` : `, sai ${completo ? `no nível ${i.nivel}` : 'na trilha'} do passe. ${faltamTexto(db, i.faltamXP, modo)}. Toque pra ver como fica`}${on ? '. Em uso' : ''}${vendo ? '. Na prévia agora' : ''}`
    return (
      <button key={i.id} type="button" className={`c-icopt${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={aria} onClick={() => tocar(i)} style={opts.style}>
        {(premiumTrav || passeTrav) && (
          <span className="c-pin" style={{ right: opts.pinDir ?? 4 }}>
            {premiumTrav ? <Cadeado px={11} sw={2.8} /> : <Ingresso px={12} />}
          </span>
        )}
        <AppIcon id={i.id} apagado={passeTrav} style={vendo ? { boxShadow: '0 0 0 2px var(--c-bg), 0 0 0 4px var(--c-sel)', outline: '2px dashed var(--c-sel)', outlineOffset: 5 } : undefined} />
        <span className="c-xs c-b" style={{ textAlign: 'center' }}>
          {i.nome}
        </span>
        {opts.tagUso && (on || i.liberado) ? (
          <span className="c-tag sel" style={{ height: 22, padding: '0 8px', gap: 4 }}>
            <Check />
            {on ? 'Em uso' : 'Ganho'}
          </span>
        ) : premiumTrav ? (
          <>
            <span className="c-tag lock" style={{ height: 22, padding: '0 7px', gap: 3 }}>
              <Cadeado px={11} sw={2.8} />
              {i.estado === 'alcancado' ? 'Alcançado' : 'Premium'}
            </span>
            <span className="c-xs c-mute" style={{ marginTop: -2, lineHeight: 1.25, textAlign: 'center' }}>
              {i.estado === 'alcancado' ? 'disponível no Premium' : completo ? `nível ${i.nivel}` : 'mais pra frente'}
            </span>
          </>
        ) : i.estado === 'pronto' ? (
          <span className="c-tag a" style={{ height: 22, padding: '0 8px' }}>
            abrir no passe
          </span>
        ) : passeTrav ? (
          <span className="c-xs c-mute" style={{ marginTop: -2, lineHeight: 1.25, textAlign: 'center' }}>
            {faltamTexto(db, i.faltamXP, modo) || 'na trilha'}
          </span>
        ) : (
          opts.sub && (
            <span className="c-xs c-mute" style={{ marginTop: -5, textAlign: 'center' }}>
              {opts.sub}
            </span>
          )
        )}
      </button>
    )
  }

  const gratis = icones.filter((i) => i.origem === 'gratis')
  const trilhaG = daTrilha.filter((i) => i.origem === 'passe' && (!zen || i.liberado)).sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))
  const trilhaP = daTrilha.filter((i) => i.origem === 'premium' && !i.oculto && (!zen || i.liberado)).sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))
  const marcos = [...trilhaG, ...trilhaP].sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))
  const rg = regua(marcos.map((m) => m.nivel ?? 0), lvl)
  const ocultos = icones.some((i) => i.oculto && !i.tema)
  const passeNivel = S.passe(db)

  return (
    <Screen nav={false} style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}>
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.widgets} label="Voltar pra Na tela do celular" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Na tela do celular</span>
          <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
            Ícone do app
          </h1>
        </div>
        <span className="c-xs c-mute c-tn" style={{ paddingBottom: 4 }}>
          {seus} de {naGrade.length} são seus
        </span>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Muda na hora, dá pra desfazer e só você vê. Todos já vêm no app: trocar não gasta dado.
      </p>

      {/* prévia: a tela inicial em miniatura, com o papel de parede e o ícone em uso */}
      <section ref={previaRef} className="c-card hi" aria-label="Prévia na tela inicial" aria-live="polite" style={{ flexDirection: 'row', gap: 12, padding: 14, scrollMarginTop: 12 }}>
        <TelaInicial
          icone={atual.id}
          variante={SISTEMA_VAR[atual.id] ?? variante}
          avisos={avisos}
          widget={widget}
          label={`Prévia da tela inicial com papel de parede de corrida ao amanhecer: o ícone ${atual.nome} do TB3${avisos ? ` com ${avisos} ${avisos === 1 ? 'aviso' : 'avisos'}` : ''}, o widget ${completo ? 'do passe' : zen ? 'da semana' : 'do passe'} e outros apps`}
        />
        <div className="c-col c-f1" style={{ gap: 6 }}>
          <span className="c-row c-lbl" style={{ gap: 7 }}>
            <i className="c-dot" style={{ background: previaId ? 'var(--c-line2)' : 'var(--c-sel)' }} />
            {previaId ? 'Só a prévia' : 'Na sua tela'}
          </span>
          <span className="c-d c-h2" style={{ marginTop: 2 }}>
            {atual.nome}
          </span>
          {tag}
          <p className="c-xs c-mute">{texto}</p>
          {previaId && (
            <span className="c-row c-wrap" style={{ gap: '0 10px', marginTop: -6 }}>
              {atual.estado === 'pronto' ? (
                <Link className="c-lk" href={R.passeAbrir}>
                  Abrir no passe
                </Link>
              ) : (
                !zen && (
                  <Link className="c-lk" href={R.passeNivel(n)}>
                    Ver no passe
                  </Link>
                )
              )}
              <button type="button" className="c-lk" onClick={() => setPreviaId(null)}>
                Ver o meu
              </button>
            </span>
          )}
          <hr className="c-hr" style={{ margin: '4px 0 2px' }} />
          <span className="c-xs c-b">Como o celular mostra</span>
          {SISTEMA_VAR[atual.id] ? (
            <p className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
              Esse já é o jeito {atual.nome.toLowerCase()} do {atual.legenda === 'Android' ? 'Android' : 'iPhone'}. Pra ver os outros jeitos, toque num ícone de tema.
            </p>
          ) : (
            <div className="c-g2" role="radiogroup" aria-label="Ver na prévia" style={{ gap: 6 }}>
              {VARIANTES.map((v) => (
                <button key={v.id} type="button" className={`c-opt col${variante === v.id ? ' on' : ''}`} role="radio" aria-checked={variante === v.id} aria-label={`Ver na prévia: ${v.aria}`} onClick={() => setVariante(v.id)} style={{ minHeight: 64, padding: '7px 2px', gap: 5 }}>
                  <AppIcon id={atual.id} variante={v.id} size={30} />
                  {v.nome}
                </button>
              ))}
            </div>
          )}
          <p className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
            iPhone: escuro e tingido. Android: temático. O celular troca sozinho.
          </p>
        </div>
      </section>

      {/* todos os ícones: uma escolha só (grátis, do celular e da trilha do passe) */}
      <div role="radiogroup" aria-label="Ícone do app" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--c-gap)' }}>
        <div className="c-sec" style={{ marginTop: 4 }}>
          <h2 className="c-st">Grátis</h2>
          <span className="c-xs c-mute">pra todo mundo, sempre</span>
        </div>
        <div className="c-g4" style={{ gap: '6px 4px' }}>
          {gratis.map((i) => iconeBotao(i, { sub: i.legenda }))}
        </div>

        {(trilhaG.length > 0 || trilhaP.length > 0 || !zen) && (
          <>
            <div className="c-sec" style={{ marginTop: 4 }}>
              <h2 className="c-st">{zen ? 'Ganhos na trilha' : 'Da trilha do passe'}</h2>
              <Link className="c-lk" href={zen ? R.jogo : R.passe}>
                {zen ? 'Ver modos' : 'Ver o Passe'}
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
            <section className="c-card" aria-label={`Ícones da trilha do passe, Temporada ${temporada.numero} ${temporada.nome}`} style={{ gap: 0, paddingBottom: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(100, minmax(0, 1fr))' }}>
                {/* faixa grátis em cima */}
                <span className="c-col" style={{ gridColumn: `1 / ${103 - trilhaG.length * 30 - 1}`, gridRow: 1, alignSelf: 'center', gap: 5, paddingRight: 6 }}>
                  {!zen && (
                    <span className="c-tsel" style={{ display: 'flex' }}>
                      <Ingresso px={18} sw={2.2} />
                    </span>
                  )}
                  <span className="c-lbl" style={{ lineHeight: 1.25 }}>
                    {zen ? 'Seus' : 'Faixa grátis'}
                  </span>
                  <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
                    {zen ? 'Ganhos treinando, sem sorteio.' : `Quem chega no nível leva.${completo ? ` Você está no ${lvl}.` : ''}`}
                  </span>
                </span>
                {trilhaG.map((i, k) => {
                  const a = 103 - trilhaG.length * 30 + k * 30
                  return iconeBotao(i, { tagUso: true, style: { gridColumn: `${a} / ${Math.min(101, a + 29)}`, gridRow: 1, gap: 5 } })
                })}

                {/* régua no meio */}
                {!zen && (
                  <div
                    role="img"
                    aria-label={`Trilha do passe: ${completo ? `você está no nível ${lvl} de 50. ` : ''}${marcos.map((m) => `${m.nome}${completo ? ` no ${m.nivel}` : ''}${m.liberado ? ', já é seu' : m.origem === 'premium' ? ', na faixa Premium' : ', na faixa grátis'}`).join('. ')}`}
                    style={{ gridColumn: '1 / -1', gridRow: 2, position: 'relative', height: 58 }}
                  >
                    <i style={{ position: 'absolute', left: 0, width: `${rg.fim}%`, top: 38, height: 4, borderRadius: 2, background: 'var(--c-card2)' }} />
                    {rg.trechos.map((t, k) =>
                      t.pontilhado ? (
                        <i key={k} style={{ position: 'absolute', left: `${t.de}%`, width: `${t.ate - t.de}%`, top: 38, height: 0, borderTop: `4px dotted ${t.cheio ? 'var(--c-acc)' : 'var(--c-line2)'}` }} />
                      ) : t.cheio ? (
                        <i key={k} style={{ position: 'absolute', left: `${t.de}%`, width: `${t.ate - t.de}%`, top: 38, height: 4, borderRadius: 2, background: 'var(--c-acc)' }} />
                      ) : null,
                    )}
                    {completo &&
                      rg.rotulos.map((r) => (
                        <span key={r.texto} className="c-xs c-mute c-tn" style={{ position: 'absolute', left: `${r.de}%`, width: `${r.largura}%`, top: 14, display: 'flex', justifyContent: 'center', whiteSpace: 'nowrap' }}>
                          {r.texto}
                        </span>
                      ))}
                    {Array.from(new Set(marcos.map((m) => m.nivel ?? 0))).map((nv) => {
                      const ok = lvl >= nv
                      return ok ? (
                        <span key={nv} style={{ position: 'absolute', left: `${rg.x(nv)}%`, top: 28, width: 22, height: 24, marginLeft: -11, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--c-acc)', color: 'var(--c-acc-ink)', ...hex }}>
                          {completo ? <b className="c-num" style={{ fontSize: 'calc(11px * var(--c-fs))' }}>{nv}</b> : <Check px={10} />}
                        </span>
                      ) : (
                        <span key={nv} style={{ position: 'absolute', left: `${rg.x(nv)}%`, top: 28, width: 22, height: 24, marginLeft: -11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <svg aria-hidden="true" width="22" height="24" viewBox="0 0 22 24" style={{ position: 'absolute', inset: 0 }}>
                            <path d="M11 1.5l9 5.2v10.6l-9 5.2-9-5.2V6.7z" style={{ fill: 'var(--c-card)', stroke: 'var(--c-acc)' }} strokeWidth="1.8" strokeDasharray="3 2.4" />
                          </svg>
                          {completo && <b className="c-num" style={{ position: 'relative', fontSize: 'calc(11px * var(--c-fs))', color: 'var(--c-acc-t)' }}>{nv}</b>}
                        </span>
                      )
                    })}
                    <i style={{ position: 'absolute', left: `${rg.x(lvl)}%`, top: 24, width: 2, height: 14, marginLeft: -1, background: 'var(--c-acc)' }} />
                    <img className="c-av a" src={S.me(db).foto} alt="" style={{ position: 'absolute', left: `${rg.x(lvl)}%`, top: 0, width: 24, height: 24, marginLeft: -12, borderWidth: 2 }} />
                    <span className="c-xs c-b c-ta" style={{ position: 'absolute', ...(rg.x(lvl) > 74 ? { right: `${100 - rg.x(lvl)}%`, marginRight: 16 } : { left: `${rg.x(lvl)}%`, marginLeft: 16 }), top: 4, whiteSpace: 'nowrap' }}>
                      {completo ? `Você · ${lvl}` : 'Você'}
                    </span>
                    <span className="c-xs c-mute c-tn" style={{ position: 'absolute', right: 0, top: 32, paddingLeft: 4, background: 'var(--c-card)' }}>
                      {completo ? '50' : 'fim'}
                    </span>
                  </div>
                )}

                {/* faixa Premium embaixo */}
                {trilhaP.map((i, k) => iconeBotao(i, { tagUso: true, pinDir: 2, style: { gridColumn: `${1 + k * 32} / ${31 + k * 32}`, gridRow: 3, gap: 5 } }))}
                {trilhaP.length > 0 && (
                  <span className="c-col" style={{ gridColumn: `${trilhaP.length * 32 + 1} / 101`, gridRow: 3, alignSelf: 'center', gap: 5 }}>
                    <span className="c-mute" style={{ display: 'flex' }}>
                      <Cadeado px={16} />
                    </span>
                    <span className="c-lbl" style={{ lineHeight: 1.25 }}>
                      Faixa Premium
                    </span>
                    <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
                      {trilhaP.map((i) => `${completo ? `Nível ${i.nivel}: ícone` : 'Ícone'} ${i.nome}${i.legenda.startsWith('com ') ? ` ${i.legenda}` : ''}.`).join(' ')}{' '}
                      {S.temPremium(db)
                        ? trilhaP.some((i) => i.estado === 'pronto')
                          ? 'Você tem o Premium: abre no passe e ele vem pra cá.'
                          : 'Você tem o Premium: é seu.'
                        : `Toque ${trilhaP.length > 1 ? 'num deles' : 'nele'} pra ver como fica na sua tela.`}
                    </span>
                  </span>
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
              <p className="c-xs c-mute" style={{ marginTop: 14, paddingTop: 12, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
                {zen
                  ? 'No modo Zen o passe fica escondido. Os ícones que você ganhou continuam aqui.'
                  : `Ícone se ganha treinando, sem sorteio. ${passeNivel.nivel >= 50 ? 'Você fechou a trilha: todos os ícones grátis são seus.' : proj.fecha && proj.data ? `No seu ritmo, você fecha a trilha por volta de ${diaMesCurto(proj.data)}.` : 'No seu ritmo, cada treino te deixa mais perto do próximo.'}`}
              </p>
            </section>
          </>
        )}
      </div>

      {/* o que aparece no ícone (avisos e atalhos) */}
      <div className="c-sec" style={{ marginTop: 4 }}>
        <h2 className="c-st">No ícone</h2>
      </div>
      <section className="c-list" aria-label="O que aparece no ícone">
        <div className="c-li" style={{ cursor: 'default' }}>
          <span style={{ position: 'relative', display: 'flex', flex: 'none' }}>
            <AppIcon id={s.icone} size={40} style={{ borderRadius: 10 }} />
            {s.notificacoes.numeroNoIcone && S.avisosNaoLidos(db) > 0 && (
              <span className="c-ping" aria-hidden="true" style={{ top: -6, right: -6, borderColor: 'var(--c-card)' }}>
                {S.avisosNaoLidos(db)}
              </span>
            )}
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Número de avisos</span>
            <span className="c-xs c-mute">Convites, sessão aberta e desafio do grupo. Propaganda, nunca.</span>
          </span>
          <button type="button" className={`c-sw${s.notificacoes.numeroNoIcone ? ' on' : ''}`} aria-pressed={s.notificacoes.numeroNoIcone} aria-label="Número de avisos no ícone" onClick={() => chave('numeroNoIcone')} />
        </div>
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-lico g" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="4" width="9" height="9" rx="2.5" />
              <path d="M15 9h5M15 13h5M6 17h14M6 20.5h9" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Atalhos ao segurar</span>
            <span className="c-xs c-mute">Treinar agora, Entrar com QR e {zen ? 'Agenda' : completo ? `Passe · nível ${lvl}` : 'Passe'}</span>
          </span>
          <button type="button" className={`c-sw${s.notificacoes.atalhosNoIcone ? ' on' : ''}`} aria-pressed={s.notificacoes.atalhosNoIcone} aria-label="Atalhos ao segurar o ícone" onClick={() => chave('atalhosNoIcone')} />
        </div>
      </section>

      {/* voltar ao padrão */}
      <button type="button" className="c-btn ln in" style={{ marginTop: 2, gap: 8 }} onClick={padrao}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        Voltar ao Petróleo, o padrão
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6 }}>
        Os ícones que você ganhou ficam guardados.
      </p>
    </Screen>
  )
}
