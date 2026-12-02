'use client'
// CCartaoEditor: modelo, foto (galeria do treino ou do aparelho), dados que aparecem, fundo, marca,
// adesivos (arrastar pra mover, setas do teclado), desfazer com contador, voltar ao padrão e
// "Salvar como meu padrão". O que muda aqui é o cartão do treino (db.settings.cartao).
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Screen, ScreenSkeleton, useToast } from '@/components'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import type { CartaoAjustes, DB } from '@/lib/types'
import { deGrupo, diaCurto, nomesE, tempoDo, useTreinoAtual } from '@/app/treinar/resumo/_lib/treino'
import { DicaTreino } from '@/app/treinar/resumo/_components/DicaTreino'
import { NotaPrevia, SemTreino } from '@/app/treinar/resumo/_components/SemTreino'
import { Cartao } from '../_components/Cartao'
import { AdesivoMini } from '../_components/Adesivo'
import { Modelos, opcoesDeModelo, type ModeloOpcao } from '../_components/Modelos'
import { FotoSheet } from '../_components/FotoSheet'
import { adesivosDisponiveis, cartaoInicial, dadosDoCartao, extra, fundosDisponiveis, iguais, paraPadrao, posDe, posPadrao, type PosAdesivo } from '../_lib/cartao'
import { apelidoGrupo, grupoDoCartao, useAcoesCartao } from '../_lib/acoes'
import { useCartao } from '../_lib/useCartao'
import { fmtRitmo } from '@/lib/economy'

type Vars = CSSProperties & Record<`--${string}`, string | number>
interface Estado {
  cartao: CartaoAjustes
  pos: Record<string, PosAdesivo>
}
const DOT = <span className="c-custom dot" aria-hidden="true" />
const MARCAS: { id: CartaoAjustes['marca']; nome: string; aria?: string }[] = [
  { id: 'embaixo', nome: 'Embaixo' },
  { id: 'em-cima', nome: 'Em cima' },
  { id: 'discreta', nome: 'Discreta', aria: 'Discreta: só o símbolo, pequeno' },
]

export default function CartaoEditorPage() {
  const t = useTreinoAtual()
  const { ready, view: db, preview, r } = t
  const cartao = useCartao(t)
  const acoes = useAcoesCartao(t, cartao)
  const toast = useToast()
  const router = useRouter()
  const cardRef = useRef<HTMLElement>(null)
  const [hist, setHist] = useState<Estado[]>([])
  const [inicio, setInicio] = useState<(Estado & { padrao: CartaoAjustes | undefined }) | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [fotoAberta, setFotoAberta] = useState(false)
  const [fundoPrevia, setFundoPrevia] = useState<{ id: string; foto: string | null } | null>(null)
  const [padraoOn, setPadraoOn] = useState<boolean | null>(null)
  const sx = extra(db.settings)

  // guarda como estava ao abrir (pra Cancelar e pra bolinha do que mudou agora)
  useEffect(() => {
    if (!inicio && r && cartao && sx.cartaoTreino === r.act.id) {
      setInicio({ cartao, pos: { ...(sx.cartaoPos ?? {}) }, padrao: sx.cartaoPadrao })
      setPadraoOn(!!sx.cartaoPadrao && iguais(paraPadrao(cartao, r), sx.cartaoPadrao))
    }
  }, [inicio, r, cartao, sx.cartaoTreino, sx.cartaoPos, sx.cartaoPadrao])

  if (!ready) return <ScreenSkeleton header="interna" cards={[416, 80, 80, 60, 120]} />
  if (!r || !cartao) return <SemTreino titulo="Editar cartão" texto="Depois do treino você escolhe o modelo, a foto, os dados, o fundo e os adesivos do cartão." />

  const zen = db.settings.modoJogo === 'zen'
  const atual: Estado = { cartao, pos: { ...(sx.cartaoPos ?? {}) } }
  const ini = inicio?.cartao ?? cartao
  const dados = dadosDoCartao(db, r, cartao)
  const adesivos = adesivosDisponiveis(db, r)
  const fundos = fundosDisponiveis(db)
  const opcoes = opcoesDeModelo(db, cartao.modelo, 'figurinha')
  const g = grupoDoCartao(db, r)
  const ap = apelidoGrupo(g)
  const album = S.album(db)
  const listaAdesivos = adesivos.filter((a) => (a.liberado || a.hoje) && (!zen || !a.jogo) && (a.id !== 'chama' || (r.sequencia?.semanas ?? 0) > 0)).sort((a, b) => Number(b.hoje) - Number(a.hoje) || ['tamo-junto', 'chama', 'bora'].indexOf(a.id) - ['tamo-junto', 'chama', 'bora'].indexOf(b.id))
  const ordenados = [...listaAdesivos.filter((a) => a.hoje), ...listaAdesivos.filter((a) => !a.hoje && !a.stickerId), ...listaAdesivos.filter((a) => !a.hoje && a.stickerId)]
  const fundoAtual = fundos.find((f) => f.id === (fundoPrevia?.id ?? cartao.fundo)) ?? fundos[0]
  const ganhosPasse = fundos.filter((f) => f.liberado && f.origem === 'passe')
  const proximoFundo = fundos.find((f) => !f.liberado)
  const subtitulo = `${r.modalidade}${r.grupo ? ` ${deGrupo(ap.nome)}` : ''} · ${diaCurto(r.act.inicio)}`

  // ── aplicar com desfazer ──
  const gravar = (e: Estado, padrao?: boolean) =>
    t.update((d: DB) => {
      d.settings.cartao = e.cartao
      const x = extra(d.settings)
      x.cartaoTreino = r.act.id
      x.cartaoPos = e.pos
      if (padrao ?? padraoOn) x.cartaoPadrao = paraPadrao(e.cartao, r)
    })
  const aplicar = (c: Partial<CartaoAjustes>, pos?: Record<string, PosAdesivo>) => {
    setHist((h) => [...h, atual])
    gravar({ cartao: { ...cartao, ...c, dados: { ...cartao.dados, ...(c.dados ?? {}) } }, pos: pos ?? atual.pos })
  }
  const desfazer = () => {
    const ant = hist[hist.length - 1]
    if (!ant) return
    setHist((h) => h.slice(0, -1))
    gravar(ant)
    setSel(null)
  }
  const voltarPadrao = () => {
    setFundoPrevia(null)
    setSel(null)
    aplicar(cartaoInicial(db.settings, r), {})
    toast('Cartão de volta ao padrão')
  }
  const cancelar = () => {
    if (inicio) {
      t.update((d: DB) => {
        d.settings.cartao = inicio.cartao
        const x = extra(d.settings)
        x.cartaoPos = inicio.pos
        x.cartaoPadrao = inicio.padrao
      })
    }
    router.push(R.cartao)
  }
  const pronto = () => {
    if (hist.length) toast(padraoOn ? 'Cartão salvo · os próximos já saem assim' : 'Cartão salvo')
    router.push(R.cartao)
  }

  const escolherModelo = (o: ModeloOpcao) => {
    if (!o.liberado) {
      toast(`O modelo ${o.t.nome} sai no nível ${o.t.nivel} do passe, na trilha grátis.`)
      return
    }
    if (o.t.id !== cartao.modelo) aplicar({ modelo: o.t.id })
  }
  const toggleDado = (k: keyof CartaoAjustes['dados']) => {
    const n = { ...cartao.dados, [k]: !cartao.dados[k] }
    if (!Object.values(n).some(Boolean)) {
      toast('Deixa pelo menos um dado no cartão')
      return
    }
    aplicar({ dados: n })
  }
  const escolherFundo = (id: string) => {
    const f = fundos.find((x) => x.id === id)
    if (!f) return
    if (!f.liberado) {
      setFundoPrevia({ id: f.id, foto: f.foto })
      toast(`Cartão ${f.nome}: sai no nível ${f.nivel} do passe, na trilha grátis. Essa é só a prévia.`)
      return
    }
    setFundoPrevia(null)
    if (id !== cartao.fundo) aplicar({ fundo: id })
  }
  const toggleAdesivo = (id: string) => {
    const tem = cartao.adesivos.includes(id)
    if (tem) {
      aplicar({ adesivos: cartao.adesivos.filter((x) => x !== id) })
      if (sel === id) setSel(null)
    } else {
      aplicar({ adesivos: [...cartao.adesivos, id] })
      setSel(id)
    }
  }
  const moverAdesivo = (id: string, p: PosAdesivo) => aplicar({}, { ...atual.pos, [id]: p })
  const girarAdesivo = (id: string) => {
    const p = posDe(db.settings, id)
    aplicar({}, { ...atual.pos, [id]: { ...p, rot: ((p.rot + 15 + 180) % 360) - 180 } })
  }
  const togglePadrao = () => {
    const on = !padraoOn
    setPadraoOn(on)
    t.update((d: DB) => {
      const x = extra(d.settings)
      x.cartaoPadrao = on ? paraPadrao(cartao, r) : inicio?.padrao && !iguais(inicio.padrao, paraPadrao(cartao, r)) ? inicio.padrao : undefined
    })
    toast(on ? 'Padrão salvo: os próximos cartões já saem assim' : 'Os próximos cartões voltam ao padrão anterior')
  }

  const mudou = {
    modelo: cartao.modelo !== ini.modelo,
    fundo: cartao.fundo !== ini.fundo,
    marca: cartao.marca !== ini.marca,
    dado: (k: keyof CartaoAjustes['dados']) => cartao.dados[k] !== ini.dados[k],
    adesivo: (id: string) => cartao.adesivos.includes(id) && !ini.adesivos.includes(id),
    foto: cartao.foto !== ini.foto,
  }
  const outros = r.com.map((p) => p.nome)
  const descricaoPrevia = `Prévia do cartão no modelo ${db.cardTemplates.find((x) => x.id === cartao.modelo)?.nome ?? ''}, com o fundo ${fundoAtual?.nome ?? 'do tema'}: ${dados.descricao.replace(/^Cartão no modelo [^,]+, /, '')}.${cartao.dados.ritmo ? '' : ' O ritmo está escondido.'} A marca fica ${cartao.marca === 'em-cima' ? 'em cima' : cartao.marca === 'discreta' ? 'discreta' : 'embaixo'}.`

  const DADOS: { k: keyof CartaoAjustes['dados']; topo: ReactNode; nome: string; aria: string }[] = [
    { k: 'distancia', topo: <span className="c-num" aria-hidden="true" style={{ fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>{r.principal.valor}</span>, nome: r.principal.unidade, aria: `Distância: ${r.principal.valor} ${r.principal.unidade}` },
    { k: 'tempo', topo: <span className="c-num" aria-hidden="true" style={{ fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>{tempoDo(r)}</span>, nome: 'tempo', aria: `Tempo: ${tempoDo(r)}` },
    ...(r.ritmo ? [{ k: 'ritmo' as const, topo: <span className="c-num" aria-hidden="true" style={{ fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>{fmtRitmo(r.ritmo)}</span>, nome: 'ritmo', aria: `Ritmo: ${fmtRitmo(r.ritmo)} por km` }] : []),
    ...(!zen && r.sequencia?.semanas
      ? [
          {
            k: 'sequencia' as const,
            topo: (
              <span className="c-row c-num" aria-hidden="true" style={{ gap: 2, fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)' }}>
                  <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                </svg>
                {r.sequencia.semanas}
              </span>
            ),
            nome: 'semanas',
            aria: `Sequência: ${r.sequencia.semanas} semanas seguidas`,
          },
        ]
      : []),
    {
      k: 'grupo',
      topo: (
        <span className="c-stk" aria-hidden="true">
          {dados.pessoas.slice(0, 3).map((p, i, arr) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.id} className={`c-av xs ${i === arr.length - 1 ? 'me' : 'g'}`} src={p.foto} alt="" />
          ))}
        </span>
      ),
      nome: r.emGrupo ? 'grupo' : 'você',
      aria: `${r.emGrupo ? 'Grupo' : 'Quem foi'}: ${nomesE(dados.pessoas.map((p) => p.nome))}`,
    },
  ]

  return (
    <Screen nav={false} label="Editar cartão">
      {/* barra de edição: Cancelar · título · Pronto + desfazer com contador */}
      <div className="c-editbar">
        <div className="c-row c-sb" style={{ gap: 12 }}>
          <button type="button" className="c-cancel" onClick={cancelar}>
            Cancelar
          </button>
          <div className="c-col c-ctr c-f1" style={{ gap: 2 }}>
            <h1 className="c-d c-h2">Editar cartão</h1>
            <span className="c-xs c-mute">{subtitulo}</span>
          </div>
          <button type="button" className="c-btn sm" onClick={pronto} style={{ padding: '0 18px' }}>
            Pronto
          </button>
        </div>
        <div className="c-row c-sb">
          <button type="button" className="c-undo" disabled={!hist.length} onClick={desfazer} aria-label={`Desfazer a última mudança. ${hist.length} ${hist.length === 1 ? 'mudança' : 'mudanças'} até agora`}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14L4 9l5-5" />
              <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
            </svg>
            Desfazer{hist.length > 0 && <b>{hist.length}</b>}
          </button>
          <button type="button" className="c-lk" onClick={voltarPadrao} style={{ color: 'var(--c-text)', gap: 6 }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Voltar ao padrão
          </button>
        </div>
      </div>

      {/* prévia 9:16 do cartão: o adesivo selecionado fica marcado pra mover */}
      <section aria-label="Prévia do cartão" style={{ position: 'relative', flex: 'none', margin: '-2px -18px 0', paddingTop: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(180px 230px at 50% 44%, color-mix(in srgb, var(--c-grp) calc(22% * var(--c-glow)), transparent) 0%, transparent 100%), radial-gradient(140px 90px at 70% 72%, color-mix(in srgb, var(--c-fire) calc(18% * var(--c-glow)), transparent) 0%, transparent 100%)' }} />
        <div style={{ position: 'relative' }} onPointerDown={(e) => { if (e.target === e.currentTarget) setSel(null) }}>
          <Cartao
            ref={cardRef}
            dados={dados}
            ajustes={cartao}
            adesivos={adesivos}
            pos={(id) => atual.pos[id] ?? posPadrao(cartao.modelo, id)}
            largura={234}
            zen={zen}
            fundos={fundos}
            fundoPrevia={fundoPrevia}
            label={descricaoPrevia}
            edicao={{ selecionado: sel, onSelect: setSel, onMove: moverAdesivo, onRemove: (id) => toggleAdesivo(id), onRotate: girarAdesivo }}
          />
          {fundoPrevia && (
            <span className="c-tag" style={{ position: 'absolute', left: '50%', bottom: -12, transform: 'translateX(-50%)', background: 'var(--c-inv)', color: 'var(--c-inv-text)', whiteSpace: 'nowrap', zIndex: 4 }}>
              Prévia · sai no nível {fundos.find((f) => f.id === fundoPrevia.id)?.nivel}
            </span>
          )}
        </div>
        <p className="c-row c-wrap c-xs c-mute" style={{ position: 'relative', gap: '2px 12px', justifyContent: 'center', padding: '0 18px' }}>
          <span className="c-row" style={{ gap: 6 }}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <b style={{ color: 'var(--c-text)' }}>Assim o grupo vê</b>
          </span>
          <span className="c-row" style={{ gap: 6 }}>
            <span className="c-custom dot" role="img" aria-label="A bolinha" />
            marca o que você mudou agora
          </span>
        </p>
      </section>

      {/* modelo */}
      <div className="c-sec">
        <h2 className="c-st">Modelo</h2>
        <button type="button" className="c-lk" aria-haspopup="dialog" onClick={() => setFotoAberta(true)}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="6" width="18" height="14" rx="3" />
            <circle cx="12" cy="13" r="3.5" />
            <path d="M8.5 6l1.5-2.5h4L15.5 6" />
          </svg>
          Trocar foto
          {mudou.foto && DOT}
        </button>
      </div>
      <Modelos
        opcoes={opcoes}
        atual={cartao.modelo}
        foto={cartao.foto}
        valor={r.principal.valor}
        variante="editor"
        onEscolher={escolherModelo}
        rotulo={(o) => (
          <span className="c-row" style={{ gap: 4, justifyContent: 'center' }}>
            {o.t.curto}
            {mudou.modelo && o.t.id === cartao.modelo && DOT}
          </span>
        )}
      />

      {/* quais dados aparecem */}
      <div className="c-sec">
        <h2 className="c-st">Dados</h2>
        <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          {zen ? 'Só o que você escolher' : 'XP e nível ficam com você'}
        </span>
      </div>
      <div role="group" aria-label="Dados que aparecem no cartão" style={{ display: 'grid', gridTemplateColumns: `repeat(${DADOS.length}, minmax(0, 1fr))`, gap: 5 }}>
        {DADOS.map((x) => {
          const on = cartao.dados[x.k]
          return (
            <button
              key={x.k}
              type="button"
              className={`c-opt col${on ? ' on' : ''}`}
              aria-pressed={on}
              aria-label={`${x.aria}. ${on ? 'Aparece' : 'Escondido agora'}`}
              onClick={() => toggleDado(x.k)}
              style={{ ...(on ? { background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' } : null), position: 'relative', minHeight: 66, padding: '8px 2px 7px', gap: 4, fontSize: 'calc(12px * var(--c-fs))', fontWeight: 500, color: on ? undefined : 'var(--c-mute)' }}
            >
              {x.topo}
              <span className="c-row" style={{ gap: 4 }}>
                {x.nome}
                {mudou.dado(x.k) && DOT}
              </span>
            </button>
          )
        })}
      </div>
      <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', marginTop: -2 }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp-t)', marginTop: 1, flex: 'none' }}>
          <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
        <span>
          {outros.length ? `${nomesE(outros)} ${outros.length === 1 ? 'topou' : 'toparam'} aparecer. ` : 'Só você aparece. '}
          {dados.rota ? (
            db.settings.privacidade.esconderPontas ? (
              <>
                Rota <b style={{ color: 'var(--c-text)' }}>sem início e fim</b>.
              </>
            ) : (
              <>
                Rota <b style={{ color: 'var(--c-text)' }}>inteira</b>.
              </>
            )
          ) : (
            <>Sem mapa.</>
          )}
        </span>
      </p>

      {/* fundo: as do tema e os cartões de story que saem na trilha grátis do passe */}
      <div className="c-sec">
        <h2 className="c-st">Fundo</h2>
        <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
          <span>
            <b style={{ color: 'var(--c-text)' }}>{fundoAtual?.nome}</b> · {fundoAtual?.id === 'tema' ? 'segue o seu tema' : fundoAtual?.id === 'invertido' ? 'o contrário do tema' : fundoAtual?.id === 'grupo' ? 'na cor do grupo' : fundoPrevia ? 'só a prévia' : 'do passe'}
          </span>
          {mudou.fundo && DOT}
        </span>
      </div>
      {/* com mais de 7 fundos (fim da temporada), a fileira rola de lado em vez de quebrar */}
      <div data-bleed="" style={fundos.length > 7 ? { margin: '0 -18px', padding: '2px 18px', overflowX: 'auto' } : { display: 'contents' }}>
      <div className="c-row c-sb" role="radiogroup" aria-label="Fundo do cartão" style={fundos.length > 7 ? { gap: 6, width: 'max-content' } : { gap: 0 }}>
        {fundos.map((f) => {
          const on = (fundoPrevia?.id ?? cartao.fundo) === f.id
          const cores: Vars = f.id === 'tema' ? { '--c-acc2': 'var(--c-card)', '--c-acc3': 'var(--c-card2)', '--c-acc-ink': 'var(--c-text)' } : f.id === 'invertido' ? { '--c-acc2': 'var(--c-inv)', '--c-acc3': 'var(--c-inv)', '--c-acc-ink': 'var(--c-inv-text)' } : f.id === 'grupo' ? { '--c-acc2': 'var(--c-grp2)', '--c-acc3': 'var(--c-grp3)', '--c-acc-ink': 'var(--c-grp-ink)' } : {}
          const aria = f.id === 'tema' ? 'Do tema: segue o seu tema' : f.id === 'invertido' ? 'Invertido: claro no tema escuro, escuro no tema claro' : f.id === 'grupo' ? 'Cor do grupo' : f.liberado ? `Cartão ${f.nome}, ganho no nível ${f.nivel} do passe` : `Cartão ${f.nome}: sai no nível ${f.nivel} do passe, na trilha grátis. Toque pra ver como fica`
          return (
            <button key={f.id} type="button" className={`c-color${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={`${aria}${on ? '. Em uso' : ''}`} onClick={() => escolherFundo(f.id)} style={cores}>
              {f.foto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.foto} alt="" style={{ position: 'absolute', inset: 6, width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', opacity: f.liberado ? 1 : 0.55 }} />
              )}
              {!f.liberado && (
                <span aria-hidden="true" style={{ position: 'absolute', right: 0, top: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
                  </svg>
                </span>
              )}
              {on && (
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" style={f.foto ? { position: 'relative', zIndex: 1, color: '#FFFFFF', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.6))' } : undefined}>
                  <path d="M5 12l5 5 9-10" />
                </svg>
              )}
            </button>
          )
        })}
      </div>
      </div>
      <p className="c-col c-xs c-mute" style={{ marginTop: -4, gap: 0 }}>
        {ganhosPasse.length > 0 && <span>Ganhos no passe: {nomesE(ganhosPasse.map((f) => f.nome.replace(' na Baixada', '')))}</span>}
        {proximoFundo && (
          <span>
            {proximoFundo.nome}: sai no nível {proximoFundo.nivel}, na trilha grátis
          </span>
        )}
      </p>

      {/* posição da marca */}
      <div className="c-row c-sb" style={{ gap: 12 }}>
        <h2 className="c-st c-row" style={{ gap: 6 }}>
          Marca{mudou.marca && DOT}
        </h2>
        <div className="c-seg c-f1" role="radiogroup" aria-label="Posição da marca TB3 no cartão" style={{ maxWidth: 252 }}>
          {MARCAS.map((m) => (
            <button key={m.id} type="button" className={cartao.marca === m.id ? 'on' : undefined} role="radio" aria-checked={cartao.marca === m.id} aria-label={m.aria} onClick={() => cartao.marca !== m.id && aplicar({ marca: m.id })}>
              {m.nome}
            </button>
          ))}
        </div>
      </div>

      {/* adesivos: a medalha de hoje, os pacotes TB3 e as figurinhas ganhos na trilha grátis */}
      <div className="c-sec">
        <h2 className="c-st">Adesivos</h2>
        {!zen && (
          <Link className="c-lk" href={R.perfil} aria-label={`Ver o álbum da Temporada 1: ${album.ganhas} de ${album.total} figurinhas`}>
            Álbum {album.ganhas}/{album.total}
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        )}
      </div>
      <div data-bleed="" style={{ margin: '0 -18px', padding: '4px 18px 2px', overflowX: 'auto' }}>
        <div className="c-row" role="group" aria-label="Adesivos no cartão" style={{ gap: 8, width: 'max-content', alignItems: 'stretch' }}>
          {ordenados.map((a) => {
            const on = cartao.adesivos.includes(a.id)
            const fig = a.stickerId ? S.figurinha(db, a.stickerId) : undefined
            const aria = a.hoje ? `Medalha ${a.nome}, ganha hoje${r.subiu ? ` no nível ${r.nivelDepois} do passe` : ''}` : a.id === 'chama' ? `Adesivo da chama: ${r.sequencia?.semanas ?? 0} semanas seguidas` : fig ? `Figurinha ${a.nome}, ${fig.numero} de ${album.total} do álbum da temporada` : `Adesivo ${a.nome}, do pacote TB3`
            return (
              <button
                key={a.id}
                type="button"
                className={`c-opt col${on ? ' on' : ''}`}
                aria-pressed={on}
                aria-label={`${aria}. ${on ? (sel === a.id ? 'Colado: mova arrastando na prévia ou com as setas do teclado' : 'Está no cartão') : 'Toque pra colar'}`}
                onClick={() => toggleAdesivo(a.id)}
                style={{ ...(on ? { background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' } : null), position: 'relative', width: 84, minHeight: 100, padding: '10px 4px 8px', gap: 7, fontSize: 'calc(12px * var(--c-fs))', lineHeight: 1.2 }}
              >
                <AdesivoMini a={a} semanas={r.sequencia?.semanas ?? null} />
                <span className="c-row" style={{ gap: 5, justifyContent: 'center', textAlign: 'center' }} title={a.nome}>
                  <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{a.id === 'chama' ? `${r.sequencia?.semanas ?? 0} semanas` : a.nome}</span>
                  {mudou.adesivo(a.id) && DOT}
                </span>
                {on && (
                  <span aria-hidden="true" style={{ position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
      <p className="c-xs c-mute" style={{ marginTop: -4 }}>
        Pacotes TB3 e figurinhas: ganhos na trilha grátis do passe
      </p>

      {/* salvar como meu padrão */}
      <div className="c-row" style={{ gap: 12, padding: '4px 0 0 2px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-sel-t)', flex: 'none' }}>
          <path d="M6 3h12v18l-6-4-6 4z" />
        </svg>
        <span className="c-col c-f1" style={{ gap: 1 }}>
          <span className="c-b">Salvar como meu padrão</span>
          <span className="c-xs c-mute">Os próximos cartões já saem assim</span>
        </span>
        <button type="button" className={`c-sw${padraoOn ? ' on' : ''}`} aria-pressed={!!padraoOn} aria-label="Salvar como meu padrão: os próximos cartões já saem com este modelo, dados, fundo, marca e adesivos" onClick={togglePadrao} />
      </div>

      {/* postar: a única ação cheia desta dobra */}
      <button type="button" className="c-btn xl" onClick={() => { setSel(null); setFundoPrevia(null); setTimeout(() => acoes.postar(cardRef.current), 30) }} disabled={!!acoes.ocupado} aria-busy={acoes.ocupado === 'postar'}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" strokeDasharray="4 2.5" />
          <path d="M12 8.5v7M8.5 12h7" />
        </svg>
        {acoes.ocupado === 'postar' ? 'Gerando o cartão…' : 'Postar nos stories'}
      </button>
      <div className="c-row c-wrap" style={{ gap: 10, marginTop: -2 }}>
        <button type="button" className="c-btn sec in" onClick={acoes.mandar} style={{ flex: '1 1 150px', padding: '0 10px', gap: 8 }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp-t)' }}>
            <circle cx="9" cy="8" r="3" />
            <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
            <circle cx="17" cy="9" r="2.5" />
            <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
          </svg>
          Mandar {ap.no}
        </button>
        <button type="button" className="c-btn sec in" onClick={() => { setSel(null); setFundoPrevia(null); setTimeout(() => acoes.salvar(cardRef.current), 30) }} disabled={!!acoes.ocupado} aria-busy={acoes.ocupado === 'salvar'} style={{ flex: '1 1 150px', padding: '0 10px', gap: 8 }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp-t)' }}>
            <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
          </svg>
          {acoes.ocupado === 'salvar' ? 'Salvando…' : 'Salvar imagem'}
        </button>
      </div>

      <DicaTreino db={db} r={r} tituloDaDica style={{ marginTop: 2 }} />
      {preview && <NotaPrevia />}

      <FotoSheet
        open={fotoAberta}
        onClose={() => setFotoAberta(false)}
        db={db}
        r={r}
        atual={cartao.foto}
        onEscolher={(src) => {
          if (src !== cartao.foto) aplicar({ foto: src, modelo: cartao.modelo === 'foto-grupo' ? cartao.modelo : 'foto-grupo' })
          toast('Foto trocada no cartão')
        }}
      />
    </Screen>
  )
}
