'use client'
// Folhas do feed: comentários (grava), opções do post (esconder no post / silenciar), filtros salvos e silenciados.
import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { addComment, addDias, diaBR, horaCurta, ms, MESES_CURTOS } from '@/lib/economy'
import type { Modalidade } from '@/lib/types'
import { Avatar, Sheet, useToast } from '@/components'
import { ajustesFeed, apagarFiltro, chaveTipo, esconderNoPost, fraseBoa, NOME_MOD, nomesDoPost, nomeTipo, salvarFiltro, silenciar, silencios, type ItemFeed } from '../_lib/feed'

/** "agora", "há 12 min", "há 3 h", "ontem, 20h", "25 nov". */
export function haQuanto(iso: string, clock: string) {
  const min = Math.round((ms(clock) - ms(iso)) / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  if (diaBR(iso) === diaBR(clock)) return `há ${Math.floor(min / 60)} h`
  if (diaBR(iso) === addDias(diaBR(clock), -1)) return `ontem, ${horaCurta(iso)}`
  const [, m, d] = diaBR(iso).split('-').map(Number)
  return `${d} ${MESES_CURTOS[m - 1]}`
}

/** Quando o item tocado some da folha (apagar, voltar a ver), o foco fica dentro dela (o Esc continua fechando). */
function refocar(e: { currentTarget: HTMLElement }) {
  const dlg = e.currentTarget.closest('[role="dialog"]') as HTMLElement | null
  requestAnimationFrame(() => {
    if (dlg && !dlg.contains(document.activeElement)) dlg.querySelector<HTMLElement>('button:not([disabled]), input')?.focus({ preventScroll: true })
  })
}

const SEND = (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 12l16-8-6 16-3-7z" />
    <path d="M11 13l9-9" />
  </svg>
)

const FEM = ['Ana', 'Jú', 'Duda', 'Bia', 'Carla', 'Thaís', 'Thais']
/** "Treino do Roger", "Seu treino", "Treino de Roger, Ana e você", "Desafio do Trio das 6h". */
function tituloPost(meId: string, it: ItemFeed, nomes: string) {
  if (it.post.tipo === 'desafio') return it.grupo ? `Desafio do ${it.grupo.nome}` : 'Desafio fechado'
  const ps = [it.autor, ...it.com]
  if (ps.length === 1) return ps[0].id === meId ? 'Seu treino' : `Treino ${FEM.includes(ps[0].nome) ? 'da' : 'do'} ${ps[0].nome}`
  return `Treino de ${nomes}`
}

// ─────────────────────────── comentários ───────────────────────────
export function FolhaComentarios({ it, open, onClose }: { it: ItemFeed | null; open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const [txt, setTxt] = useState('')
  const fim = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const postId = it?.post.id ?? null
  const lista = postId ? S.comentarios(db, postId) : []
  useEffect(() => {
    if (open) setTxt('')
  }, [open, postId])
  useEffect(() => {
    if (open) fim.current?.scrollIntoView({ block: 'end' })
  }, [open, lista.length])
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const t = txt.trim()
    if (!t || !postId) return
    update((d) => {
      addComment(d, postId, t)
    })
    setTxt('')
    campo.current?.focus()
  }
  const fb = it ? fraseBoa(db, { ...it, reacoes: S.reacoes(db, it.post.id) }) : null
  const nomes = it ? nomesDoPost(db, it) : ''
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={`${lista.length} ${lista.length === 1 ? 'comentário' : 'comentários'}`}
      title={it ? tituloPost(db.meId, it, nomes) : 'Comentários'}
      footer={
        <form className="c-row" style={{ gap: 8 }} onSubmit={enviar}>
          <label htmlFor="tb3-comentario" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            Escreva um comentário
          </label>
          <input ref={campo} id="tb3-comentario" className="c-in c-f1" value={txt} maxLength={280} placeholder="Escreva um comentário" autoComplete="off" onChange={(e) => setTxt(e.target.value)} style={{ height: 48 }} />
          <button type="submit" className="c-btn ico" aria-label="Enviar comentário" disabled={!txt.trim()} style={{ width: 48, height: 48 }}>
            {SEND}
          </button>
        </form>
      }
    >
      {fb && fb.pessoas.length > 0 && (
        <div className="c-row" style={{ gap: 8, marginBottom: 10 }}>
          <span className="c-stk" aria-hidden="true">
            {fb.pessoas.slice(0, 4).map((p) => (
              <Avatar key={p.id} person={p} size="xs" ring="nenhum" decorative />
            ))}
          </span>
          <span className="c-xs c-mute">{it?.reacoes.euMandei ? `Você e ${fb.frase.replace(/ também$/, '')} mandaram boa` : fb.frase}</span>
        </div>
      )}
      <div className="c-col" style={{ gap: 12 }} role="list" aria-label="Comentários">
        {lista.map((c) => (
          <div key={c.id} role="listitem" className="c-row" style={{ gap: 10, alignItems: 'flex-start' }}>
            <Avatar person={c.person} size="s" ring={c.personId === db.meId ? 'eu' : 'grupo'} decorative />
            <div className="c-col c-f1" style={{ gap: 3, minWidth: 0 }}>
              <p className="c-sm" style={{ background: 'var(--c-card2)', borderRadius: '4px 14px 14px 14px', padding: '8px 12px', lineHeight: 1.4, overflowWrap: 'anywhere' }}>
                <b>{c.personId === db.meId ? 'Você' : c.person.nome}</b> {c.texto}
              </p>
              <span className="c-xs c-mute" style={{ paddingLeft: 12 }}>
                {haQuanto(c.em, db.clock)}
              </span>
            </div>
          </div>
        ))}
        {!lista.length && <p className="c-sm c-mute">Ninguém comentou ainda. Manda o primeiro: só o pessoal do treino e do grupo vê.</p>}
        <div ref={fim} />
      </div>
    </Sheet>
  )
}

// ─────────────────────────── opções do post ───────────────────────────
export function FolhaOpcoes({ it, open, onClose, onCompartilhar }: { it: ItemFeed | null; open: boolean; onClose: () => void; onCompartilhar: (it: ItemFeed) => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  if (!it) return <Sheet open={open} onClose={onClose} label="Opções do post" />
  const post = db.posts.find((x) => x.id === it.post.id) ?? it.post
  const esc = post.escondido ?? { mapa: false, foto: false, numeros: false }
  const aj = ajustesFeed(db)
  const a = it.activity
  const ultimo = S.ultimoTreino(db)
  const ehUltimo = !!a && it.autorEu && ultimo?.id === a.id
  const art = (n: string) => (['Ana', 'Jú', 'Duda', 'Bia'].includes(n) ? 'a' : 'o')
  if (it.autorEu) {
    const itens: { k: 'mapa' | 'foto' | 'numeros'; nome: string; tem: boolean }[] = [
      { k: 'mapa', nome: 'Mapa', tem: !!a?.rota?.length },
      { k: 'foto', nome: 'Foto', tem: !!(post.foto ?? a?.foto) },
      { k: 'numeros', nome: 'Números', tem: true },
    ]
    return (
      <Sheet open={open} onClose={onClose} eyebrow="Seu post" title="O que aparece no post" footer={<button type="button" className="c-btn" onClick={onClose}>Pronto</button>}>
        <p className="c-sm c-mute" style={{ marginBottom: 10 }}>
          Vale pra todo mundo que vê o post. O treino continua contando igual.
        </p>
        <div className="c-g3" role="group" aria-label="Mostrar no post" style={{ gap: 8 }}>
          {itens.map((x) => {
            const on = !esc[x.k]
            return (
              <button
                key={x.k}
                type="button"
                className={`c-opt sm${on && x.tem ? ' on' : ''}`}
                aria-pressed={on && x.tem}
                disabled={!x.tem}
                style={{ padding: '0 6px', gap: 6, opacity: x.tem ? 1 : 0.5 }}
                onClick={() => update((d) => void esconderNoPost(d, post.id, x.k, on))}
              >
                {x.nome}
              </button>
            )
          })}
        </div>
        {!itens[0].tem && <p className="c-xs c-mute" style={{ marginTop: 8 }}>Esse treino não tem mapa (academia e natação não guardam rota).</p>}
        <div className="c-col" style={{ marginTop: 12 }}>
          {ehUltimo && (
            <Link className="c-li" href={R.resumo} onClick={onClose}>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">Ver o resumo do treino</span>
                <span className="c-xs c-mute">Ritmo por km, com quem e o que rendeu</span>
              </span>
              <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </Link>
          )}
          {ehUltimo ? (
            <Link className="c-li" href={R.cartao} onClick={onClose}>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">Postar o cartão do treino</span>
                <span className="c-xs c-mute">Pra story e WhatsApp</span>
              </span>
              <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </Link>
          ) : (
            <button type="button" className="c-li" style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', textAlign: 'left', cursor: 'pointer', font: 'inherit' }} onClick={() => onCompartilhar(it)}>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">Compartilhar esse treino</span>
                <span className="c-xs c-mute">Manda o link pelo celular</span>
              </span>
            </button>
          )}
        </div>
      </Sheet>
    )
  }
  const autor = it.autor
  const chave = chaveTipo(a)
  const pessoaSil = aj.silenciados.includes(autor.id)
  const tipoSil = !!chave && aj.silenciados.includes(chave)
  const alternar = (id: string, on: boolean, nome: string) => {
    update((d) => silenciar(d, id, on))
    onClose()
    toast(on ? <>Silenciado: <b>{nome}</b>. Ninguém é avisado.</> : <>Voltou a ver: <b>{nome}</b></>, { undo: () => update((d) => silenciar(d, id, !on)) })
  }
  const btn = { background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', textAlign: 'left' as const, cursor: 'pointer', font: 'inherit' }
  return (
    <Sheet open={open} onClose={onClose} eyebrow={`Post ${art(autor.nome) === 'a' ? 'da' : 'do'} ${autor.nome}`} title="Opções do post">
      <div className="c-col">
        <button type="button" className="c-li" style={btn} onClick={() => alternar(autor.id, !pessoaSil, autor.nome)}>
          <Avatar person={autor} size={40} ring="grupo" decorative />
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">{pessoaSil ? `Voltar a ver ${art(autor.nome)} ${autor.nome}` : `Silenciar ${art(autor.nome)} ${autor.nome}`}</span>
            <span className="c-xs c-mute">{pessoaSil ? 'Os treinos voltam pro seu feed.' : 'Os treinos somem só do seu feed. Ninguém é avisado.'}</span>
          </span>
        </button>
        {chave && (
          <button type="button" className="c-li" style={btn} onClick={() => alternar(chave, !tipoSil, nomeTipo(chave))}>
            <span className="c-lico">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 16V11a6 6 0 0 1 9.2-5.1M18 11v5l2 2H8M10 21h4M3 3l18 18" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">{tipoSil ? `Voltar a ver ${nomeTipo(chave)}` : `Silenciar ${nomeTipo(chave)}`}</span>
              <span className="c-xs c-mute">De todo mundo. Os seus continuam aparecendo.</span>
            </span>
          </button>
        )}
        {it.grupo && (
          <Link className="c-li" href={R.grupo(it.grupo.id)} onClick={onClose}>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">Ver o grupo</span>
              <span className="c-xs c-mute">{it.grupo.nome}</span>
            </span>
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
          </Link>
        )}
      </div>
    </Sheet>
  )
}

// ─────────────────────────── filtros salvos ───────────────────────────
const MODS: Modalidade[] = ['corrida', 'caminhada', 'academia', 'natacao']
const NOME_FILTRO_MOD: Record<string, string> = { corrida: 'Só corridas', caminhada: 'Só caminhadas', academia: 'Só academia', natacao: 'Só natação' }

export function FolhaFiltros({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const aj = ajustesFeed(db)
  const grupos = S.meusGrupos(db)
  const [tipo, setTipo] = useState<'grupo' | 'modalidade'>(grupos.length ? 'grupo' : 'modalidade')
  const [alvo, setAlvo] = useState<string>('')
  const [nome, setNome] = useState('')
  const [mexeu, setMexeu] = useState(false)
  useEffect(() => {
    if (!open) return
    setTipo(grupos.length ? 'grupo' : 'modalidade')
    setAlvo('')
    setNome('')
    setMexeu(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const opcoes = tipo === 'grupo' ? grupos.map((g) => ({ id: g.id, nome: g.nome })) : MODS.map((m) => ({ id: m, nome: NOME_MOD[m] }))
  const escolher = (id: string) => {
    setAlvo(id)
    if (!mexeu) setNome(tipo === 'grupo' ? (grupos.find((g) => g.id === id)?.nome ?? '') : NOME_FILTRO_MOD[id] ?? '')
  }
  const jaExiste = aj.filtrosSalvos.some((f) => (tipo === 'grupo' ? f.grupoId === alvo : f.modalidade === alvo))
  const salvar = () => {
    if (!alvo) return
    update((d) => void salvarFiltro(d, tipo === 'grupo' ? { nome, grupoId: alvo } : { nome, modalidade: alvo as Modalidade }))
    toast(<>Filtro <b>{nome.trim() || 'Meu filtro'}</b> salvo</>)
    onClose()
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Filtros salvos"
      title="Salvar um filtro"
      footer={
        <button type="button" className="c-btn" disabled={!alvo || jaExiste} onClick={salvar}>
          {jaExiste ? 'Esse filtro já está salvo' : 'Salvar filtro'}
        </button>
      }
    >
      {aj.filtrosSalvos.length > 0 && (
        <div className="c-col" style={{ marginBottom: 14 }}>
          <span className="c-lbl" style={{ marginBottom: 4 }}>
            Seus filtros
          </span>
          {aj.filtrosSalvos.map((f) => (
            <div key={f.id} className="c-li" style={{ minHeight: 52 }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.4" strokeLinejoin="round">
                <path d="M6 3h12v18l-6-4.5L6 21z" />
              </svg>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{f.nome}</span>
                <span className="c-xs c-mute">{f.grupoId ? `Grupo · ${S.grupo(db, f.grupoId)?.nome ?? ''}` : f.modalidade ? `Modalidade · ${NOME_MOD[f.modalidade]}` : ''}</span>
              </span>
              <button
                type="button"
                className="c-lk"
                aria-label={`Apagar o filtro ${f.nome}`}
                onClick={(e) => {
                  const antes = aj
                  refocar(e)
                  update((d) => apagarFiltro(d, f.id))
                  toast(<>Filtro <b>{f.nome}</b> apagado</>, { undo: () => update((d) => void (d.settings.feed = antes)) })
                }}
              >
                Apagar
              </button>
            </div>
          ))}
        </div>
      )}
      <span className="c-lbl">Novo filtro</span>
      <div className="c-seg" role="radiogroup" aria-label="Filtrar por" style={{ margin: '8px 0 10px' }}>
        <button type="button" role="radio" aria-checked={tipo === 'grupo'} className={tipo === 'grupo' ? 'on' : undefined} disabled={!grupos.length} onClick={() => { setTipo('grupo'); setAlvo(''); if (!mexeu) setNome('') }}>
          Um grupo
        </button>
        <button type="button" role="radio" aria-checked={tipo === 'modalidade'} className={tipo === 'modalidade' ? 'on' : undefined} onClick={() => { setTipo('modalidade'); setAlvo(''); if (!mexeu) setNome('') }}>
          Uma modalidade
        </button>
      </div>
      <div className="c-g2" role="radiogroup" aria-label={tipo === 'grupo' ? 'Grupo' : 'Modalidade'} style={{ gap: 8 }}>
        {opcoes.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={alvo === o.id} className={`c-opt sm${alvo === o.id ? ' on' : ''}`} onClick={() => escolher(o.id)} style={{ padding: '0 8px' }}>
            {o.nome}
          </button>
        ))}
      </div>
      <div className="c-field" style={{ marginTop: 12 }}>
        <label className="c-sm c-b" htmlFor="tb3-filtro-nome">
          Nome do filtro
        </label>
        <input
          id="tb3-filtro-nome"
          className="c-in"
          value={nome}
          maxLength={24}
          placeholder="Ex.: Trio das 6h"
          onChange={(e) => {
            setNome(e.target.value)
            setMexeu(true)
          }}
        />
      </div>
    </Sheet>
  )
}

// ─────────────────────────── silenciados ───────────────────────────
export function FolhaSilenciados({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const lista = silencios(db)
  const sil = new Set(lista.map((s) => s.id))
  const grupos = S.meusGrupos(db).map((g) => g.id)
  const candidatos = Array.from(new Set([...db.people.filter((p) => p.amigo).map((p) => p.id), ...grupos.flatMap((g) => S.membros(db, g).map((p) => p.id))]))
    .filter((id) => id !== db.meId && !sil.has(id))
    .map((id) => S.pessoa(db, id)!)
    .filter(Boolean)
  const alternar = (id: string, on: boolean, nome: string) => {
    update((d) => silenciar(d, id, on))
    toast(on ? <>Silenciado: <b>{nome}</b></> : <>Voltou a ver: <b>{nome}</b></>, { undo: () => update((d) => silenciar(d, id, !on)) })
  }
  const nivel = sil.has('avisos-nivel')
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Só muda o que você vê" title={`Silenciados · ${lista.length}`} footer={<button type="button" className="c-btn" onClick={onClose}>Pronto</button>}>
      <p className="c-sm c-mute" style={{ marginBottom: 8 }}>
        Ninguém é avisado. Treinos em que você está aparecem sempre.
      </p>
      <div className="c-col">
        {lista.map((s) => (
          <div key={s.id} className="c-li" style={{ minHeight: 56 }}>
            {s.pessoa ? (
              <Avatar person={s.pessoa} size={40} ring="nenhum" decorative />
            ) : (
              <span className="c-lico">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 16V11a6 6 0 0 1 9.2-5.1M18 11v5l2 2H8M10 21h4M3 3l18 18" />
                </svg>
              </span>
            )}
            <span className="c-b c-f1">{s.nome[0].toUpperCase() + s.nome.slice(1)}</span>
            <button type="button" className="c-lk" onClick={(e) => { refocar(e); alternar(s.id, false, s.nome) }}>
              Voltar a ver
            </button>
          </div>
        ))}
        {!nivel && (
          <div className="c-li" style={{ minHeight: 56 }}>
            <span className="c-lico a">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">Avisos de nível do passe</span>
              <span className="c-xs c-mute">Quando alguém sobe de nível</span>
            </span>
            <button type="button" className="c-lk" onClick={(e) => { refocar(e); alternar('avisos-nivel', true, 'os avisos de nível do passe') }}>
              Silenciar
            </button>
          </div>
        )}
      </div>
      {candidatos.length > 0 && (
        <>
          <span className="c-lbl" style={{ display: 'block', margin: '16px 0 4px' }}>
            Silenciar alguém
          </span>
          <div className="c-col">
            {candidatos.map((p) => (
              <div key={p.id} className="c-li" style={{ minHeight: 52 }}>
                <Avatar person={p} size={36} ring="nenhum" decorative />
                <span className="c-b c-f1">{p.nome}</span>
                <button type="button" className="c-lk" aria-label={`Silenciar ${p.nome}`} onClick={(e) => { refocar(e); alternar(p.id, true, p.nome) }}>
                  Silenciar
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}

