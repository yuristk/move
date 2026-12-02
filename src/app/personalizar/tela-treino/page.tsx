'use client'
// CTelaTreino · /personalizar/tela-treino — o que aparece durante o treino: os dados (de 3 a 6 na
// corrida, na ordem que você arrastar), layout e mapa, a voz a cada km (Ana, Roger ou sem voz),
// o volume, o aviso de XP e a tela sempre acesa. Prévia ao vivo, Desfazer e Voltar ao padrão.
// Salvar grava em settings (telaTreino; telaNatacao, telaAcademia, cronometro e telaSempreAcesa),
// que o /treinar/ao-vivo, a academia e a natação leem. ?mod=natacao|academia edita a tela delas.
import Link from 'next/link'
import { Suspense, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Screen, ScreenSkeleton, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import type { TelaTreinoAjustes } from '@/lib/types'
import { falar, temVoz, calar } from '@/app/treinar/academia/_lib/aparelho'
import {
  CAMPOS,
  LIMITES,
  NOME_CAMPO,
  NOME_MOD_TELA,
  PADRAO_TELA,
  comCampos,
  escolhidos,
  gravarRascunho,
  iguais,
  modDaUrl,
  padraoDe,
  rascunhoDe,
  type Campo,
  type ModTela,
  type Rascunho,
} from './_lib/campos'
import { amostra, falaExemplo, nomesE, valorDe } from './_lib/previa'
import { Mini } from './_components/Mini'
import { ICONE } from './_components/icones'
import css from './tela.module.css'
import { doNutri, nutri, oNome } from '@/lib/pessoa'

interface Mudanca {
  campo: Campo | null
  texto: string // 'entrou agora', 'mudou de lugar', 'Layout compacto'
}

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton header="interna" padTop={52} cards={[330, 360, 160, 300]} />}>
      <TelaTreino />
    </Suspense>
  )
}

const Check = () => (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const Cadeado = ({ size = 16 }: { size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-mute)', flex: 'none' }}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

function TelaTreino() {
  const { db, update, ready } = useDB()
  const router = useRouter()
  const params = useSearchParams()
  const mod = modDaUrl(params.get('mod'))
  const toast = useToast()
  const { completo, leve, zen } = useModoJogo()
  const [r, setR] = useState<Rascunho | null>(null)
  const [hist, setHist] = useState<{ r: Rascunho; mudou: Mudanca | null }[]>([])
  const [mudou, setMudou] = useState<Mudanca | null>(null)
  const [folha, setFolha] = useState<'mod' | 'cheia' | null>(null)
  const [arrastando, setArrastando] = useState<Campo | null>(null)
  const drag = useRef<{ c: Campo; y0: number; antes: Rascunho; moveu: boolean } | null>(null)
  const topo = useRef<HTMLDivElement>(null)
  const previaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ready && !r) setR(rascunhoDe(db))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // a prévia gruda logo abaixo da barra de edição (a altura dela muda com o tamanho do texto)
  useEffect(() => {
    const el = topo.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => previaRef.current?.style.setProperty('--tt-topo', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [r === null])

  useEffect(() => () => calar(), [])

  if (!ready || !r) return <ScreenSkeleton header="interna" padTop={52} cards={[330, 360, 160, 300]} />

  const me = S.me(db)
  const a = amostra(db)
  const saude = db.settings.privacidade.saudeCelular
  const lista = escolhidos(r, mod)
  const lim = LIMITES[mod]
  const tt = r.corrida
  const vozNome = tt.voz === 'ana' || tt.voz === 'roger' ? doNutri(db, tt.voz) : null
  const freq = mod === 'corrida' ? (tt.frequenciaVoz === '500m' ? '500 m' : 'km') : mod === 'natacao' ? 'série' : '10 min'
  const ana = S.pessoa(db, 'ana') // a voz é sempre da Ana ou do Roger (nutricionistas); nome e foto vêm do estado
  const roger = S.pessoa(db, 'roger')
  const vozPessoa = tt.voz === 'ana' ? ana : tt.voz === 'roger' ? roger : null
  const fala = falaExemplo(mod, a, tt.voz)
  const vozPers = tt.voz !== PADRAO_TELA.voz || tt.volume !== PADRAO_TELA.volume || tt.avisarXP !== PADRAO_TELA.avisarXP
  const disponiveis = CAMPOS[mod].filter((c) => !lista.includes(c) && (c !== 'xp' || completo))

  // ── mudanças (com Desfazer) ──
  const mudar = (novo: Rascunho, m: Mudanca) => {
    setHist((h) => [...h, { r, mudou }])
    setR(novo)
    setMudou(m)
  }
  const desfazer = () => {
    const ult = hist[hist.length - 1]
    if (!ult) return
    setHist(hist.slice(0, -1))
    setR(ult.r)
    setMudou(ult.mudou)
  }
  const tirar = (c: Campo) => {
    if (lista.length <= lim.min) {
      toast(`Mínimo de ${lim.min}. Pra tirar ${NOME_CAMPO[c].toLowerCase()}, coloque outro antes.`)
      return
    }
    mudar(comCampos(r, mod, lista.filter((x) => x !== c)), { campo: null, texto: `${NOME_CAMPO[c]} saiu da tela` })
  }
  const colocar = (c: Campo) => {
    if (lista.length >= lim.max) {
      toast(`Máximo de ${lim.max}. Pra colocar ${NOME_CAMPO[c].toLowerCase()}, tire um.`)
      return
    }
    // na corrida, número entra logo depois do último número (a grade da prévia); Quem e XP ficam embaixo
    const nova = [...lista]
    const ultimoNum = mod === 'corrida' && c !== 'quem' && c !== 'xp' ? nova.map((x) => x !== 'quem' && x !== 'xp').lastIndexOf(true) : nova.length - 1
    nova.splice(ultimoNum + 1, 0, c)
    mudar(comCampos(r, mod, nova), { campo: c, texto: 'entrou agora' })
  }
  const mover = (c: Campo, dir: -1 | 1, base = r, registrar = true) => {
    const l = escolhidos(base, mod)
    const i = l.indexOf(c)
    const j = i + dir
    if (i < 0 || j < 0 || j >= l.length) return base
    const nova = [...l]
    ;[nova[i], nova[j]] = [nova[j], nova[i]]
    const novo = comCampos(base, mod, nova)
    if (registrar) mudar(novo, { campo: c, texto: 'mudou de lugar' })
    else setR(novo)
    return novo
  }
  const corrida = (p: Partial<TelaTreinoAjustes>, m: Mudanca) => mudar({ ...r, corrida: { ...r.corrida, ...p } }, m)

  // arrastar pela alça (ou setas do teclado)
  const pegar = (e: RPointerEvent<HTMLButtonElement>, c: Campo) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { c, y0: e.clientY, antes: r, moveu: false }
    setArrastando(c)
  }
  const arrastar = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const dy = e.clientY - d.y0
    if (Math.abs(dy) < 30) return
    const dir = dy > 0 ? 1 : -1
    setR((atual) => {
      if (!atual) return atual
      const novo = mover(d.c, dir, atual, false)
      if (novo !== atual) d.moveu = true
      return novo
    })
    d.y0 += dir * 52
  }
  const soltar = () => {
    const d = drag.current
    drag.current = null
    setArrastando(null)
    if (d?.moveu) {
      setHist((h) => [...h, { r: d.antes, mudou }])
      setMudou({ campo: d.c, texto: 'mudou de lugar' })
    }
  }

  // ── sair ──
  const voltar = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back()
    else router.push(R.personalizar)
  }
  const salvar = () => {
    const rr = r
    update((d) => gravarRascunho(d, rr))
    toast(hist.length ? 'Tela do treino salva. Vale a partir do próximo segundo do treino.' : 'Nada mudou: a tela do treino continua igual.')
    voltar()
  }
  const cancelar = () => {
    if (hist.length) toast(`${hist.length} ${hist.length === 1 ? 'mudança descartada' : 'mudanças descartadas'}`)
    voltar()
  }
  const padrao = () => {
    const p = padraoDe(r, mod)
    if (iguais(p, r)) {
      toast('Já tá tudo no padrão.')
      return
    }
    mudar(p, { campo: null, texto: 'Tudo de volta ao padrão' })
  }
  const ouvir = () => {
    if (tt.voz === 'nenhuma') {
      toast('Sem voz: o celular só vibra.')
      return
    }
    if (!temVoz() || !falar(fala.texto, tt.voz, tt.volume)) toast(`Esse aparelho não fala pelo navegador. ${tt.voz === 'ana' ? oNome(nutri(db, 'ana'), true) : `A voz ${doNutri(db, 'roger')}`} diria: “${fala.texto}”`)
  }

  // ── textos da prévia ──
  const tituloPrevia = mod === 'corrida' ? (tt.layout === 'grande' ? 'Grande' : 'Compacto') : mod === 'natacao' ? 'Natação' : r.cronometro === 'grande' ? 'Grande' : 'Circular'
  const vozTexto = vozNome ? `voz ${vozNome} a cada ${freq}` : 'sem voz'
  const subPrevia =
    mod === 'corrida'
      ? `${lista.length} dados · mapa ${tt.mapa ? 'ligado' : 'desligado'} · ${vozTexto}`
      : `${lista.length} ${lista.length === 1 ? 'dado' : 'dados'} · ${mod === 'academia' ? 'cronômetro ' + (r.cronometro === 'grande' ? 'grande' : 'circular') + ' · ' : ''}${vozTexto}`
  const ariaPrevia = `Prévia ${mod === 'corrida' ? 'da corrida' : mod === 'natacao' ? 'da natação' : 'da academia'} ao vivo: ${mod === 'corrida' && tt.mapa ? 'mapa em cima; ' : ''}${lista
    .filter((c) => c !== 'quem' && c !== 'xp')
    .map((c) => `${NOME_CAMPO[c].toLowerCase()} ${valorDe(c, a, saude)}`)
    .join(', ')}${lista.includes('quem') ? '; quem tá com você' : ''}${lista.includes('xp') && completo ? '; XP rolando' : ''}; Pausar e ${mod === 'corrida' ? 'Finalizar' : 'Encerrar'}`

  const sub = (c: Campo, i: number): ReactNode => {
    const pos = `${i + 1}º`
    const agora = mudou?.campo === c ? mudou.texto : null
    if (c === 'quem')
      return (
        <span className="c-row c-xs c-mute" style={{ gap: 6 }}>
          <span className="c-stk" aria-hidden="true">
            {a.quem.slice(0, 2).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} className="c-av xs g" src={p.foto} alt="" />
            ))}
          </span>
          {agora ? `${pos} · ${agora}` : valorDe(c, a, saude)}
        </span>
      )
    if (c === 'xp') return <span className="c-xs c-mute">{completo ? (agora ? `${pos} · ${agora}` : valorDe(c, a, saude)) : 'Aparece só no modo Completo'}</span>
    const tipo = mod === 'corrida' ? (tt.layout === 'grande' ? 'número grande' : 'na faixa fina') : mod === 'academia' ? (i === 0 ? 'à esquerda do cronômetro' : 'à direita do cronômetro') : 'número grande'
    return <span className="c-xs c-mute">{`${pos} · ${agora ?? tipo} · ${valorDe(c, a, saude)}`}</span>
  }

  const sempre =
    mod === 'corrida'
      ? `ao vivo só pro grupo, meta de ${String(a.meta).replace('.', ',')} km juntos, Boa!, Me espera, áudio, foto, Pausar e Finalizar.`
      : mod === 'natacao'
        ? 'tempo de treino, check-in da piscina, séries, +1 volta, quem nada junto, Pausar e Encerrar (segurando 2 s).'
        : 'o cronômetro, quem tá aqui, Boa!, Falta pouco, foto, Pausar e Encerrar.'
  const rodape =
    mod === 'corrida'
      ? `Voltar ao padrão: 5 dados, grande, com mapa e a voz ${doNutri(db, 'roger')}. Seus treinos não mudam.`
      : mod === 'natacao'
        ? 'Voltar ao padrão: metros, voltas e ritmo por 100 m. Seus treinos não mudam.'
        : 'Voltar ao padrão: começou e faltam, cronômetro circular. Seus treinos não mudam.'

  return (
    <Screen nav={false} style={{ gap: 12 }}>
      {/* barra de edição: Cancelar · título · Salvar (o único botão cheio da tela) + um caminho só pra desfazer */}
      <div ref={topo} className={`c-editbar ${css.topo}`}>
        <div className="c-row c-sb" style={{ gap: 12 }}>
          <button type="button" className="c-cancel" onClick={cancelar}>
            Cancelar
          </button>
          <div className="c-col c-ctr c-f1" style={{ gap: 2, minWidth: 0 }}>
            <h1 className="c-d c-h2">Tela do treino</h1>
            <button type="button" className="c-xs c-mute c-row" onClick={() => setFolha('mod')} aria-label={`${NOME_MOD_TELA[mod]}. Trocar a modalidade`} style={{ gap: 3, border: 0, background: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', lineHeight: 'inherit', color: 'var(--c-mute)', minHeight: 0 }}>
              {NOME_MOD_TELA[mod]}
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          </div>
          <button type="button" className="c-btn sm" onClick={salvar} style={{ padding: '0 18px' }}>
            Salvar
          </button>
        </div>
        <div className="c-row c-sb">
          <button type="button" className="c-undo" disabled={!hist.length} onClick={desfazer} aria-label={hist.length ? `Desfazer a última mudança. ${hist.length} ${hist.length === 1 ? 'mudança' : 'mudanças'} até agora` : 'Nada pra desfazer ainda'}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14L4 9l5-5" />
              <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
            </svg>
            Desfazer{hist.length > 0 && <b>{hist.length}</b>}
          </button>
          <button type="button" className="c-lk" style={{ color: 'var(--c-text)', gap: 6 }} onClick={padrao}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Voltar ao padrão
          </button>
        </div>
      </div>

      {/* prévia ao vivo: o treino em miniatura, muda junto com cada escolha (gruda no topo enquanto rola) */}
      <div ref={previaRef} className={css.previa} style={{ margin: '-10px -18px 0', padding: '10px 18px 0', background: 'var(--c-bg)' }}>
        <section className="c-card hi" aria-label="Prévia ao vivo" style={{ flexDirection: 'row', gap: 14, padding: 14, marginTop: 2 }}>
          <div className="c-mini" role="img" aria-label={ariaPrevia}>
            <Mini mod={mod} r={r} a={a} mudou={mudou?.campo ?? null} completo={completo} saude={saude} meFoto={me.foto} />
          </div>
          <div className="c-col c-f1" style={{ gap: 6, minWidth: 0 }}>
            <span className="c-row c-lbl" style={{ gap: 7 }}>
              <i className="c-dot live" />
              Prévia ao vivo
            </span>
            <span className="c-d c-h2" style={{ marginTop: 2 }}>
              {tituloPrevia}
            </span>
            <span className="c-xs c-mute">{subPrevia}</span>
            <hr className="c-hr" style={{ margin: '4px 0 2px' }} />
            <p className="c-row c-xs" style={{ gap: 7, alignItems: 'flex-start' }} role="status">
              <span className="c-custom dot" role="img" aria-label="Marca de mudança" style={{ marginTop: 3, ...(mudou ? {} : { opacity: 0.45 }) }} />
              {mudou ? (
                mudou.campo ? (
                  <span>
                    <b>{NOME_CAMPO[mudou.campo]}</b> <span className="c-mute">{mudou.texto}. A bolinha marca o que você mudou.</span>
                  </span>
                ) : (
                  <span>
                    <b>{mudou.texto}.</b> <span className="c-mute">Salve pra valer no próximo treino.</span>
                  </span>
                )
              ) : (
                <span className="c-mute">Toque num dado pra tirar ou colocar. A bolinha marca o que você mudar.</span>
              )}
            </p>
            <p className="c-row c-xs c-mute" style={{ gap: 7, alignItems: 'flex-start' }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp-t)', marginTop: 1, flex: 'none' }}>
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              Muda só no seu celular. O grupo não vê a sua tela.
            </p>
            <button type="button" className="c-btn sec sm in c-mta" onClick={() => setFolha('cheia')} style={{ padding: '0 10px', gap: 6, fontSize: 'calc(13px * var(--c-fs))' }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
              Ver em tela cheia
            </button>
          </div>
        </section>
      </div>

      {/* dados na tela: de 3 a 6, na ordem que você arrastar */}
      <div className="c-sec" style={{ marginTop: 4 }}>
        <h2 className="c-st">Dados na tela</h2>
        <span className="c-row" style={{ gap: 8 }}>
          <span className="c-xs c-mute">
            de {lim.min} a {lim.max}
          </span>
          <span className="c-tag" role="status" aria-label={`${lista.length} de ${lim.max} dados escolhidos`} style={{ fontWeight: 700 }}>
            {lista.length} de {lim.max}
          </span>
        </span>
      </div>
      <div className="c-list" role="group" aria-label={`Dados que aparecem ${mod === 'corrida' ? 'na corrida' : mod === 'natacao' ? 'na natação' : 'na academia'}, em ordem`} style={{ padding: '2px 6px 2px 10px' }}>
        {lista.map((c, i) => (
          <div key={c} className={`c-li ${css.linha} ${arrastando === c ? css.arrastando : ''}`} style={{ minHeight: 52, padding: '2px 0', gap: 8 }}>
            <button
              type="button"
              className="c-grip"
              aria-label={`Mover ${NOME_CAMPO[c]}, ${i + 1}º. Arraste ou use as setas`}
              onPointerDown={(e) => pegar(e, c)}
              onPointerMove={arrastar}
              onPointerUp={soltar}
              onPointerCancel={soltar}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                  e.preventDefault()
                  mover(c, e.key === 'ArrowUp' ? -1 : 1)
                }
              }}
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="9" cy="6" r="1.7" />
                <circle cx="15" cy="6" r="1.7" />
                <circle cx="9" cy="12" r="1.7" />
                <circle cx="15" cy="12" r="1.7" />
                <circle cx="9" cy="18" r="1.7" />
                <circle cx="15" cy="18" r="1.7" />
              </svg>
            </button>
            {c === 'xp' && completo ? (
              <span aria-hidden="true" style={{ width: 36, height: 36, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="c-lvl sm" style={{ '--s': '28px' } as React.CSSProperties}>
                  <b>{a.nivel}</b>
                </span>
              </span>
            ) : (
              <span className={c === 'quem' || c === 'juntos' ? 'c-lico g' : 'c-lico'} aria-hidden="true" style={{ width: 36, height: 36 }}>
                {ICONE[c]}
              </span>
            )}
            <span className="c-col c-f1" style={{ gap: c === 'quem' || c === 'xp' ? 2 : 1, minWidth: 0 }}>
              <span className="c-row" style={{ gap: 7 }}>
                <span className="c-b">{NOME_CAMPO[c]}</span>
                {c === 'xp' && (
                  <span className="c-tag a" style={{ height: 20, padding: '0 8px' }}>
                    Completo
                  </span>
                )}
                {mudou?.campo === c && <span className="c-custom dot" role="img" aria-label="mudou agora" />}
              </span>
              {sub(c, i)}
            </span>
            <button type="button" role="checkbox" aria-checked="true" aria-label={`${NOME_CAMPO[c]} na tela. Toque pra tirar`} onClick={() => tirar(c)} style={{ width: 44, height: 44, flex: 'none', border: 0, background: 'none', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <span className="c-ck on">
                <Check />
              </span>
            </button>
          </div>
        ))}
      </div>

      {/* pra colocar */}
      <p className="c-row c-sm" style={{ gap: 8, marginTop: 2, alignItems: 'flex-start' }}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-sel-t)', marginTop: 1, flex: 'none' }}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 7.5v.5" />
        </svg>
        {lista.length >= lim.max ? (
          <span>
            <b>Máximo de {lim.max}.</b> <span className="c-mute">Pra colocar outro, tire um.</span>
          </span>
        ) : (
          <span>
            <b>
              Dá pra colocar mais {lim.max - lista.length}.
            </b>{' '}
            <span className="c-mute">Toque num dado pra colocar.</span>
          </span>
        )}
      </p>
      {disponiveis.length > 0 && (
        <div className="c-g2" role="group" aria-label="Dados pra colocar">
          {disponiveis.map((c) =>
            c === 'batimentos' && !saude ? (
              <Link key={c} className="c-opt" href={R.permissoes} aria-label="Batimentos: precisa ligar a Saúde do celular. Toque pra ligar" style={{ justifyContent: 'flex-start', textAlign: 'left', minHeight: 54, padding: '6px 10px', gap: 9, borderStyle: 'dashed', background: 'transparent' }}>
                <span style={{ color: 'var(--c-mute)', display: 'flex', flex: 'none' }}>{ICONE[c]}</span>
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span>Batimentos</span>
                  <span className="c-xs c-b c-tsel">Ligar a Saúde</span>
                </span>
                <Cadeado />
              </Link>
            ) : (
              <button key={c} type="button" className="c-opt" role="checkbox" aria-checked="false" aria-label={`${NOME_CAMPO[c]}: ${valorDe(c, a, saude)}. Toque pra colocar`} onClick={() => colocar(c)} style={{ justifyContent: 'flex-start', textAlign: 'left', minHeight: 54, padding: '6px 10px', gap: 9 }}>
                <span style={{ color: 'var(--c-mute)', display: 'flex', flex: 'none' }}>{ICONE[c]}</span>
                <span className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
                  <span>{NOME_CAMPO[c]}</span>
                  <span className="c-xs c-mute">{c === 'calorias' ? 'Desligado no padrão' : c === 'xp' ? `+${a.garantido} garantidos` : valorDe(c, a, saude)}</span>
                </span>
                <span className="c-ck" />
              </button>
            ),
          )}
        </div>
      )}
      <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', marginTop: 2 }}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span>
          <b style={{ color: 'var(--c-text)' }}>Sempre na tela:</b> {sempre}
        </span>
      </p>

      {/* layout e mapa (corrida) · cronômetro (academia) */}
      {mod !== 'natacao' && (
        <div className="c-sec" style={{ marginTop: 6 }}>
          <h2 className="c-st">{mod === 'corrida' ? 'Layout e mapa' : 'Cronômetro'}</h2>
        </div>
      )}
      {mod === 'corrida' && (
        <div className="c-g2" role="radiogroup" aria-label="Layout da tela do treino" style={{ marginTop: 4 }}>
          <OpcaoLayout on={tt.layout === 'grande'} titulo="Grande" sub="2 números por linha" onClick={() => tt.layout !== 'grande' && corrida({ layout: 'grande' }, { campo: null, texto: 'Layout grande' })} desenho="grande" />
          <OpcaoLayout on={tt.layout === 'compacto'} titulo="Compacto" sub="Faixa fina, mais mapa" onClick={() => tt.layout !== 'compacto' && corrida({ layout: 'compacto' }, { campo: null, texto: 'Layout compacto' })} desenho="compacto" />
        </div>
      )}
      {mod === 'academia' && (
        <div className="c-g2" role="radiogroup" aria-label="Estilo do cronômetro" style={{ marginTop: 4 }}>
          <OpcaoLayout on={r.cronometro === 'circular'} titulo="Circular" sub="Anel do tempo, campos dos lados" onClick={() => r.cronometro !== 'circular' && mudar({ ...r, cronometro: 'circular' }, { campo: null, texto: 'Cronômetro circular' })} desenho="circular" />
          <OpcaoLayout on={r.cronometro === 'grande'} titulo="Grande" sub="Números enormes, barra embaixo" onClick={() => r.cronometro !== 'grande' && mudar({ ...r, cronometro: 'grande' }, { campo: null, texto: 'Cronômetro grande' })} desenho="numeros" />
        </div>
      )}
      {mod === 'corrida' && (
        <section className="c-card" aria-label="Mapa ao vivo" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '10px 10px 10px 14px' }}>
          <span className="c-lico g" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z" />
              <path d="M9 4v13.5M15 6.5V20" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Mapa ao vivo</span>
            <span className="c-xs c-mute">Só quem tá na sessão vê. Desligado, poupa bateria e internet.</span>
          </span>
          <button type="button" className={tt.mapa ? 'c-sw on' : 'c-sw'} aria-pressed={tt.mapa} aria-label={tt.mapa ? 'Mapa ao vivo ligado. Toque pra desligar' : 'Mapa ao vivo desligado. Toque pra ligar'} onClick={() => corrida({ mapa: !tt.mapa }, { campo: null, texto: tt.mapa ? 'Mapa desligado' : 'Mapa ligado' })} />
        </section>
      )}

      {/* voz: Ana ou Roger */}
      <div className="c-sec" style={{ marginTop: 6 }}>
        <h2 className="c-st">Voz a cada {freq}</h2>
        {vozPers && (
          <span className="c-custom" style={{ background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-bg)' }}>
            Personalizado
          </span>
        )}
      </div>
      <section className="c-card" aria-label={`Voz a cada ${freq}`} style={{ gap: 12, marginTop: 4 }}>
        <div className="c-seg" role="radiogroup" aria-label="Quem fala com você">
          {(['ana', 'roger', 'nenhuma'] as const).map((v) => {
            const p = v === 'ana' ? ana : v === 'roger' ? roger : null
            return (
              <button key={v} type="button" className={tt.voz === v ? 'on' : undefined} role="radio" aria-checked={tt.voz === v} onClick={() => tt.voz !== v && corrida({ voz: v }, { campo: null, texto: v === 'nenhuma' ? 'Sem voz' : `Voz ${doNutri(db, v)}` })}>
                {p ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="c-av xs" src={p.foto} alt="" style={{ width: 26, height: 26 }} />
                ) : (
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 9v6h4l5 4V5L8 9z" />
                    <path d="M17 9l4 6M21 9l-4 6" />
                  </svg>
                )}
                {p ? p.nome : 'Sem voz'}
              </button>
            )
          })}
        </div>
        {vozPessoa ? (
          <div className="c-row" style={{ gap: 10, alignItems: 'flex-start' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="c-av m g" src={vozPessoa.foto} alt={vozPessoa.nome} />
            <div className="c-col c-f1" style={{ gap: 3, padding: '9px 12px 10px', borderRadius: '4px 16px 16px 16px', background: 'var(--c-card2)' }}>
              <span className="c-xs c-mute">{fala.quando}</span>
              <span className="c-sm" style={{ lineHeight: 1.4 }}>
                “{fala.texto}”
              </span>
            </div>
          </div>
        ) : (
          <p className="c-sm c-mute">Sem voz: o celular só vibra a cada {freq}{db.settings.vibracao ? '' : ' (a vibração tá desligada nos ajustes)'}.</p>
        )}
        <div className="c-col" style={{ gap: 4 }}>
          <div className="c-row c-sb">
            <label className="c-sm c-b" htmlFor="ctt-vol">
              Volume da voz
            </label>
            <span className="c-xs c-mute c-tn">{tt.volume}% · abaixa a música</span>
          </div>
          <div className="c-row" style={{ gap: 12 }}>
            <button type="button" className="c-btn sec sm in" onClick={ouvir} disabled={tt.voz === 'nenhuma'} style={{ gap: 7, padding: '0 14px', fontSize: 'calc(14px * var(--c-fs))', ...(tt.voz === 'nenhuma' ? { opacity: 0.5 } : {}) }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.5v13l10.5-6.5z" />
              </svg>
              Ouvir exemplo
            </button>
            <input
              type="range"
              className="c-range c-f1"
              id="ctt-vol"
              min={0}
              max={100}
              step={5}
              value={tt.volume}
              disabled={tt.voz === 'nenhuma'}
              aria-valuetext={`${tt.volume}%`}
              onChange={(e) => {
                const v = Number(e.target.value)
                // arrastar o volume conta como uma mudança só
                if (mudou?.texto === 'Volume da voz') setR({ ...r, corrida: { ...r.corrida, volume: v } })
                else corrida({ volume: v }, { campo: null, texto: 'Volume da voz' })
              }}
              style={{ '--v': `${tt.volume}%` } as React.CSSProperties}
            />
          </div>
        </div>
        {!zen && (
          <div className="c-row" style={{ gap: 10, borderTop: 'var(--c-bw) solid var(--c-div)', paddingTop: 6, marginBottom: -6 }}>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-row" style={{ gap: 7 }}>
                <span className="c-sm c-b">{completo ? 'Avisar XP e figurinha' : 'Avisar figurinha'}</span>
                {completo && (
                  <span className="c-tag a" style={{ height: 20, padding: '0 8px' }}>
                    Completo
                  </span>
                )}
              </span>
              <span className="c-xs c-mute">{completo ? 'No fim: “+80, fechou o desafio!”' : leve ? 'No fim: “figurinha nova no álbum!”' : ''}</span>
            </span>
            <button type="button" className={tt.avisarXP ? 'c-sw on' : 'c-sw'} aria-pressed={tt.avisarXP} aria-label={`${completo ? 'Avisar XP e figurinha' : 'Avisar figurinha'} na voz: ${tt.avisarXP ? 'ligado' : 'desligado'}`} onClick={() => corrida({ avisarXP: !tt.avisarXP }, { campo: null, texto: tt.avisarXP ? 'Aviso no fim desligado' : 'Aviso no fim ligado' })} />
          </div>
        )}
      </section>

      {/* durante o treino: a tela não apaga sozinha (vale pra corrida, natação e academia) */}
      <section className="c-card" aria-label="Tela sempre acesa" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '10px 10px 10px 14px' }}>
        <span className="c-lico" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6" y="2.5" width="12" height="19" rx="3" />
            <path d="M12 7.5v3M9.5 9l1 1M14.5 9l-1 1" />
          </svg>
        </span>
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-b">Tela sempre acesa</span>
          <span className="c-xs c-mute">Durante o treino a tela não apaga sozinha. Gasta um pouco mais de bateria.</span>
        </span>
        <button type="button" className={r.acesa ? 'c-sw on' : 'c-sw'} aria-pressed={r.acesa} aria-label={r.acesa ? 'Tela sempre acesa: ligada. Toque pra desligar' : 'Tela sempre acesa: desligada. Toque pra ligar'} onClick={() => mudar({ ...r, acesa: !r.acesa }, { campo: null, texto: r.acesa ? 'Tela pode apagar' : 'Tela sempre acesa' })} />
      </section>

      <p className="c-xs c-mute c-mta" style={{ textAlign: 'center' }}>
        {rodape}
      </p>

      {/* trocar a modalidade da tela que está editando */}
      <Sheet open={folha === 'mod'} onClose={() => setFolha(null)} eyebrow="Tela do treino" title="Qual tela editar">
        <div className="c-col" role="radiogroup" aria-label="Modalidade" style={{ gap: 8 }}>
          {(['corrida', 'natacao', 'academia'] as ModTela[]).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mod === m}
              className={mod === m ? 'c-opt on' : 'c-opt'}
              onClick={() => {
                setFolha(null)
                setMudou(null)
                if (m !== mod) window.history.replaceState(null, '', `${R.telaTreino}?mod=${m}`) // troca na hora, sem recarregar
              }}
              style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '8px 12px', gap: 10 }}
            >
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{NOME_MOD_TELA[m]}</span>
                <span className="c-xs c-mute">
                  {escolhidos(r, m)
                    .map((c) => NOME_CAMPO[c])
                    .join(', ')}
                </span>
              </span>
              <span className={mod === m ? 'c-ck on' : 'c-ck'}>
                <Check />
              </span>
            </button>
          ))}
        </div>
        <p className="c-xs c-mute">As mudanças das três telas ficam no mesmo rascunho até você tocar em Salvar.</p>
      </Sheet>

      {/* a prévia em tela cheia */}
      <Sheet
        open={folha === 'cheia'}
        onClose={() => setFolha(null)}
        eyebrow="Prévia ao vivo"
        title={`${NOME_MOD_TELA[mod]} · ${tituloPrevia}`}
        footer={
          <button type="button" className="c-btn sec" onClick={() => setFolha(null)}>
            Voltar pra edição
          </button>
        }
      >
        <div style={{ display: 'flex', justifyContent: 'center', height: 300 * 1.7 + 12 }}>
          <div style={{ transform: 'scale(1.7)', transformOrigin: 'top center' }}>
            <div className="c-mini" role="img" aria-label={ariaPrevia}>
              <Mini mod={mod} r={r} a={a} mudou={mudou?.campo ?? null} completo={completo} saude={saude} meFoto={me.foto} />
            </div>
          </div>
        </div>
        <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
          {mod === 'corrida' && a.quem.length ? `Com ${nomesE(a.quem)}, como no próximo treino do grupo. ` : ''}Os números são de exemplo, tirados dos seus treinos.
        </p>
      </Sheet>
    </Screen>
  )
}

function OpcaoLayout({ on, titulo, sub, onClick, desenho }: { on: boolean; titulo: string; sub: string; onClick: () => void; desenho: 'grande' | 'compacto' | 'circular' | 'numeros' }) {
  // como no desenho: a opção escolhida usa a cor do texto (currentColor); a outra, os cinzas do tema (c-sk m)
  const cor = on ? 'currentColor' : 'var(--c-mute)'
  const bloco = (h: number, k?: number, raio?: number) =>
    on ? <i key={k} className="c-sk" style={{ height: h, background: 'currentColor', ...(raio !== undefined ? { borderRadius: raio } : {}) }} /> : <i key={k} className="c-sk m" style={{ height: h, ...(raio !== undefined ? { borderRadius: raio } : {}) }} />
  const barra = () => (on ? <i className="c-sk" style={{ height: 6, borderRadius: 2, background: 'color-mix(in srgb, currentColor 35%, transparent)' }} /> : <i className="c-sk m" style={{ height: 6, borderRadius: 2, opacity: 0.35 }} />)
  return (
    <button type="button" className={on ? 'c-opt on' : 'c-opt'} role="radio" aria-checked={on} onClick={onClick} style={{ ...(on ? { background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-bg)' } : {}), justifyContent: 'flex-start', textAlign: 'left', minHeight: 74, padding: '8px 10px', gap: 10 }}>
      <span aria-hidden="true" style={{ width: 36, height: 56, flex: 'none', borderRadius: 8, border: `1.5px solid ${cor}`, padding: 4, display: 'flex', flexDirection: 'column', gap: 3, overflow: 'hidden' }}>
        {desenho === 'grande' && (
          <>
            <span style={{ height: 14, flex: 'none', borderRadius: 4, background: `color-mix(in srgb, ${cor} 22%, transparent)` }} />
            <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>{[0, 1, 2, 3].map((k) => bloco(7, k))}</span>
            {barra()}
            {barra()}
          </>
        )}
        {desenho === 'compacto' && (
          <>
            <span style={{ height: 28, flex: 'none', borderRadius: 4, background: `color-mix(in srgb, ${cor} 24%, transparent)` }} />
            <span style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 }}>{[0, 1, 2, 3].map((k) => bloco(5, k))}</span>
            {barra()}
            {barra()}
          </>
        )}
        {desenho === 'circular' && (
          <>
            <span style={{ height: 24, width: 24, margin: '2px auto 0', flex: 'none', borderRadius: '50%', border: `3px solid ${cor}` }} />
            {barra()}
            {barra()}
          </>
        )}
        {desenho === 'numeros' && (
          <>
            <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, marginTop: 4 }}>{[0, 1].map((k) => bloco(14, k, 4))}</span>
            {bloco(3)}
            {barra()}
            {barra()}
          </>
        )}
      </span>
      <span className="c-col c-f1" style={{ gap: 3 }}>
        <span className="c-b">{titulo}</span>
        {on ? (
          <span className="c-xs" style={{ color: 'var(--c-text)' }}>
            {sub}
          </span>
        ) : (
          <span className="c-xs c-mute">{sub}</span>
        )}
      </span>
    </button>
  )
}
