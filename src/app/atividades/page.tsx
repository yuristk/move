'use client'
// CFeed · Atividades: o que o seu pessoal fez na semana. Filtros (fixos + salvos), quem treinou (soma, nunca
// ranking), posts com "Boa!" que alterna e conta, comentários numa folha que grava, opções por post
// (esconder no post / silenciar pessoa ou tipo) e o ajuste do feed (o que aparece no card, silenciados).
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { MESES_CURTOS } from '@/lib/economy'
import type { FeedAjustes } from '@/lib/types'
import { Avatar, BackButton, Screen, ScreenSkeleton, useToast } from '@/components'
import { PostCard } from './_components/PostCard'
import { FolhaComentarios, FolhaFiltros, FolhaOpcoes, FolhaSilenciados } from './_components/Folhas'
import { ajustesFeed, alternarBoa, FILTROS_FIXOS, fraseSilenciados, itensFeed, MOSTRAR_PADRAO, nomesDoPost, secoes, setFiltro, setMostrar, silencios, type ItemFeed } from './_lib/feed'

const BOOKMARK = (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.4" strokeLinejoin="round">
    <path d="M6 3h12v18l-6-4.5L6 21z" />
  </svg>
)

export default function Atividades() {
  const { db, update, ready } = useDB()
  const toast = useToast()
  const aj = ajustesFeed(db)
  const [filtroTemp, setFiltroTemp] = useState<string | null>(null)
  const filtroSalvoExiste = (id: string) => FILTROS_FIXOS.some((f) => f.id === id) || aj.filtrosSalvos.some((f) => f.id === id)
  const filtro = filtroTemp ?? (filtroSalvoExiste(aj.filtro) ? aj.filtro : 'todos')
  const itens = itensFeed(db, filtro)
  const { atuais, anteriores } = secoes(db, itens)
  const [verAntesEscolha, setVerAntes] = useState(false)
  // semana vazia (segunda cedo, pessoa nova): as semanas anteriores já aparecem
  const verAntes = verAntesEscolha || (!atuais.length && anteriores.length > 0)
  const [comentar, setComentar] = useState<{ id: string; open: boolean } | null>(null)
  const [opcoes, setOpcoes] = useState<{ id: string; open: boolean } | null>(null)
  const [filtros, setFiltros] = useState(false)
  const [silOpen, setSilOpen] = useState(false)
  const ajustar = useRef<HTMLElement>(null)
  const quem = S.quemTreinouSemana(db)
  const grupoP = S.grupoPrincipal(db)
  const sil = silencios(db)

  // aviso de reação (#post-id): mostra o post mesmo que esteja numa semana anterior ou fora do filtro
  useEffect(() => {
    if (!ready) return
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    if (id === 'ajustar-feed') {
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 120)
      return
    }
    const todos = itensFeed(db, 'todos')
    if (!itens.some((i) => i.post.id === id) && todos.some((i) => i.post.id === id)) setFiltroTemp('todos')
    if (secoes(db, todos).anteriores.some((s) => s.itens.some((i) => i.post.id === id))) setVerAntes(true)
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 250)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const todosItens = [...atuais, ...anteriores].flatMap((s) => s.itens)
  const achar = (id: string | undefined): ItemFeed | null => (id ? todosItens.find((i) => i.post.id === id) ?? itensFeed(db, 'todos').find((i) => i.post.id === id) ?? null : null)
  const itComentar = achar(comentar?.id)
  const itOpcoes = achar(opcoes?.id)

  const escolherFiltro = (id: string) => {
    setFiltroTemp(null)
    update((d) => setFiltro(d, id))
  }
  const boa = (it: ItemFeed) => {
    update((d) => void alternarBoa(d, it.post.id))
  }
  const compartilhar = async (it: ItemFeed) => {
    const a = it.activity
    const txt = `${it.post.tipo === 'desafio' ? 'Desafio fechado' : 'Treino'} com ${nomesDoPost(db, it)}${a?.km ? `: ${String(a.km).replace('.', ',')} km` : ''} no TB3 Move Junto`
    const url = `${window.location.origin}${R.atividades}#${it.post.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'TB3 Move Junto', text: txt, url })
        return
      }
      await navigator.clipboard.writeText(`${txt} ${url}`)
      toast('Link copiado. É só colar no WhatsApp.')
    } catch {
      /* a pessoa cancelou o compartilhar */
    }
  }
  const irAjustar = () => {
    ajustar.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    ajustar.current?.focus({ preventScroll: true })
  }
  const padrao = filtro === 'todos' && !aj.silenciados.length && aj.mostrar.mapa && aj.mostrar.foto && aj.mostrar.numeros
  const voltarPadrao = () => {
    const antes: FeedAjustes = { ...aj }
    setFiltroTemp(null)
    update((d) => void (d.settings.feed = { ...ajustesFeed(d), filtro: 'todos', mostrar: { ...MOSTRAR_PADRAO }, silenciados: [] }))
    toast('O feed voltou ao padrão', { undo: () => update((d) => void (d.settings.feed = antes)) })
  }

  const destaqueId = atuais[0]?.id === 'hoje' ? atuais[0].itens.find((i) => i.meu && i.post.tipo !== 'desafio')?.post.id : undefined
  const primeiroAntigo = anteriores.length ? anteriores[anteriores.length - 1].itens[anteriores[anteriores.length - 1].itens.length - 1] : null
  const desdeTxt = primeiroAntigo ? (() => {
    const [, m, d] = primeiroAntigo.post.em.slice(0, 10).split('-').map(Number)
    return `${d} ${MESES_CURTOS[m - 1]}`
  })() : ''

  const card = (it: ItemFeed) => (
    <PostCard
      key={it.post.id}
      it={it}
      destaque={it.post.id === destaqueId}
      onBoa={boa}
      onComentar={(x) => setComentar({ id: x.post.id, open: true })}
      onOpcoes={(x) => setOpcoes({ id: x.post.id, open: true })}
      onCompartilhar={compartilhar}
    />
  )

  const nomeFiltro = FILTROS_FIXOS.find((f) => f.id === filtro)?.nome ?? aj.filtrosSalvos.find((f) => f.id === filtro)?.nome ?? 'Todos'

  if (!ready) return <ScreenSkeleton nav="atividades" padTop={34} header="interna" cards={[60, 420, 200, 240]} />

  return (
    <Screen nav="atividades" padTop={34}>
      {/* cabeçalho: voltar pro Início, título e o atalho discreto pra ajustar o feed */}
      <div className="c-hd" style={{ gap: 6 }}>
        <BackButton href={R.inicio} label="Voltar pro Início" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <h1 className="c-d c-h1">Atividades</h1>
          <span className="c-sm c-mute">O que o seu pessoal fez essa semana</span>
        </div>
        <a
          className="c-icobtn sm"
          href="#ajustar-feed"
          aria-label="Ajustar o feed: filtros salvos, silenciados e o que aparece no card"
          style={{ background: 'transparent' }}
          onClick={(e) => {
            e.preventDefault()
            irAjustar()
          }}
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
            <circle cx="15" cy="7" r="2.2" />
            <circle cx="9" cy="17" r="2.2" />
          </svg>
        </a>
      </div>

      {/* filtros: os três de sempre + os que você salvou (marcador) + salvar um novo */}
      <div data-bleed="" style={{ margin: '0 -18px', padding: '0 18px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        <div className="c-row" style={{ gap: 6, width: 'max-content' }}>
          <div className="c-row" role="radiogroup" aria-label="Filtrar atividades" style={{ gap: 6 }}>
            {FILTROS_FIXOS.map((f) => (
              <button key={f.id} type="button" className={`c-chip${filtro === f.id ? ' on' : ''}`} role="radio" aria-checked={filtro === f.id} style={{ padding: '0 12px' }} onClick={() => escolherFiltro(f.id)}>
                {f.nome}
              </button>
            ))}
            {aj.filtrosSalvos.map((f) => (
              <button key={f.id} type="button" className={`c-chip${filtro === f.id ? ' on' : ''}`} role="radio" aria-checked={filtro === f.id} aria-label={`Filtro salvo: ${f.nome}`} style={{ padding: '0 12px' }} onClick={() => escolherFiltro(f.id)}>
                {filtro === f.id ? (
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
                    <path d="M6 3h12v18l-6-4.5L6 21z" />
                  </svg>
                ) : (
                  BOOKMARK
                )}
                {f.nome}
              </button>
            ))}
          </div>
          <button type="button" className="c-chip" aria-haspopup="dialog" style={{ padding: '0 12px', borderStyle: 'dashed', background: 'transparent', color: 'var(--c-sel-t)' }} onClick={() => setFiltros(true)}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Salvar filtro
          </button>
        </div>
      </div>

      {/* quem treinou essa semana: soma, nunca ranking */}
      <section className="c-row" aria-label="Quem treinou essa semana" style={{ gap: 12 }}>
        {quem.pessoas.length > 0 ? (
          <div className="c-stk">
            {quem.pessoas.slice(0, 4).map((p) => (
              <Avatar key={p.id} person={p} size={36} ring={p.id === db.meId ? 'eu' : 'grupo'} alt={p.id === db.meId ? `Você, ${p.nome}` : p.nome} />
            ))}
          </div>
        ) : (
          <span className="c-lico g" style={{ width: 36, height: 36 }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
              <circle cx="17" cy="9" r="2.5" />
            </svg>
          </span>
        )}
        <div className="c-col c-f1" style={{ gap: 1 }}>
          <span className="c-sm c-b">{quem.pessoas.length ? 'Treinaram essa semana' : 'Ninguém do grupo treinou ainda'}</span>
          <span className="c-xs c-b c-tg">{quem.total ? `${quem.total} ${quem.total === 1 ? 'treino somado' : 'treinos somados'}` : 'A semana tá começando'}</span>
        </div>
        <Link
          href={grupoP ? R.grupo(grupoP.id) : R.grupos}
          aria-label="Chamar alguém pro grupo"
          style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: '2px dashed var(--c-sel)', background: 'var(--c-sel-soft)', color: 'var(--c-sel-t)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
      </section>

      {atuais.map((s, i) => (
        <SecaoFeed key={s.id} titulo={s.titulo} primeira={i === 0}>
          {s.itens.map(card)}
        </SecaoFeed>
      ))}

      {!itens.length && (
        <section className="c-card" style={{ gap: 10 }}>
          <span className="c-d c-h3">Nada por aqui{filtro !== 'todos' ? ` em “${nomeFiltro}”` : ''}</span>
          <p className="c-sm c-mute">{filtro !== 'todos' ? 'Esse filtro não achou treino. Troca pra Todos ou salva outro filtro.' : 'Quando o seu pessoal treinar, aparece aqui. Chama alguém pro grupo!'}</p>
          {filtro !== 'todos' ? (
            <button type="button" className="c-btn sec sm in" onClick={() => escolherFiltro('todos')}>
              Ver todos
            </button>
          ) : (
            <Link className="c-btn sec sm in" href={R.grupos}>
              Ver grupos
            </Link>
          )}
        </section>
      )}

      {itens.length > 0 && !atuais.length && (
        <section className="c-card" style={{ gap: 6 }}>
          <span className="c-d c-h3">Ninguém treinou essa semana ainda</span>
          <p className="c-sm c-mute">A semana começou segunda. Aqui embaixo, o que o pessoal fez antes.</p>
        </section>
      )}

      {verAntes &&
        anteriores.map((s) => (
          <SecaoFeed key={s.id} titulo={s.titulo} primeira={false}>
            {s.itens.map(card)}
          </SecaoFeed>
        ))}

      {itens.length > 0 && (
        <div className="c-row" style={{ gap: 10, marginTop: -2 }}>
          <span style={{ width: 32, height: 32, flex: 'none', borderRadius: '50%', background: 'var(--c-grp-soft)', color: 'var(--c-grp-t)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
          <span className="c-d c-h3 c-f1">{verAntes && anteriores.length ? `Você viu tudo desde ${desdeTxt}` : 'Você viu tudo da semana'}</span>
          {anteriores.length && !verAntes ? (
            <button type="button" className="c-lk" aria-expanded="false" onClick={() => setVerAntes(true)}>
              Semanas anteriores
            </button>
          ) : (
            <Link className="c-lk" href={R.evolucao}>
              {verAntes ? 'Sua evolução' : 'Semanas anteriores'}
            </Link>
          )}
        </div>
      )}

      {/* ponto de personalização da tela: o que aparece no card, filtros salvos, silenciados */}
      <section className="c-card" id="ajustar-feed" ref={ajustar} tabIndex={-1} aria-label="Ajustar o feed" style={{ gap: 10, scrollMarginTop: 16, outline: 'none' }}>
        <div className="c-wh">
          <span className="c-lbl">Ajustar o feed</span>
          <button type="button" className="c-lk" style={{ color: padrao ? 'var(--c-mute)' : 'var(--c-text)', gap: 6 }} disabled={padrao} onClick={voltarPadrao}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Voltar ao padrão
          </button>
        </div>
        <div className="c-row c-sb" style={{ gap: 8 }}>
          <span className="c-sm c-b">No card, mostrar</span>
          <span className="c-xs c-mute">Só muda o que você vê</span>
        </div>
        <div className="c-g3" role="group" aria-label="O que aparece no card" style={{ gap: 8, marginTop: -2 }}>
          {(
            [
              ['mapa', 'Mapa', <path key="m" d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />],
              ['foto', 'Foto', <g key="f"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-8 8" /></g>],
              ['numeros', 'Números', <path key="n" d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16" />],
            ] as const
          ).map(([k, nome, ico]) => (
            <button key={k} type="button" className={`c-opt sm${aj.mostrar[k] ? ' on' : ''}`} aria-pressed={aj.mostrar[k]} style={{ padding: '0 6px', gap: 6 }} onClick={() => update((d) => setMostrar(d, k, !aj.mostrar[k]))}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {ico}
              </svg>
              {nome}
            </button>
          ))}
        </div>
        <div className="c-col" style={{ gap: 0, margin: '0 0 -8px' }}>
          <button type="button" className="c-li" aria-haspopup="dialog" style={{ minHeight: 56, background: 'none', border: 0, textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit', padding: '8px 0' }} onClick={() => setSilOpen(true)}>
            <span className="c-lico">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 16V11a6 6 0 0 1 9.2-5.1M18 11v5l2 2H8M10 21h4M3 3l18 18" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">Silenciados · {sil.length}</span>
              <span className="c-xs c-mute">{fraseSilenciados(db)}</span>
            </span>
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </section>

      <FolhaComentarios it={itComentar} open={!!comentar?.open} onClose={() => setComentar((c) => (c ? { ...c, open: false } : c))} />
      <FolhaOpcoes
        it={itOpcoes}
        open={!!opcoes?.open}
        onClose={() => setOpcoes((c) => (c ? { ...c, open: false } : c))}
        onCompartilhar={(it) => {
          setOpcoes((c) => (c ? { ...c, open: false } : c))
          void compartilhar(it)
        }}
      />
      <FolhaFiltros open={filtros} onClose={() => setFiltros(false)} />
      <FolhaSilenciados open={silOpen} onClose={() => setSilOpen(false)} />
    </Screen>
  )
}

function SecaoFeed({ titulo, primeira, children }: { titulo: string; primeira: boolean; children: ReactNode }) {
  return (
    <>
      <span className="c-lbl" style={{ marginTop: primeira ? 0 : 4, marginBottom: -4 }}>
        {titulo}
      </span>
      {children}
    </>
  )
}
