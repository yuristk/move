'use client'
// Card de um post do feed (CFeed). Três jeitos, conforme o que o post tem e o que a pessoa escolheu mostrar:
// mapa (treino em grupo com rota), foto (academia, surpresa) e compacto (sozinho, com a rota pequena).
// O desafio fechado tem o seu card. "Boa!" alterna (0 XP), comentários abrem a folha, ⋯ abre as opções.
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtKm, fmtNum, fmtRitmo, fmtTempo } from '@/lib/economy'
import { Avatar, XPTag, useModoJogo } from '@/components'
import { MapaRota, RotaMini, cortarPontas } from './Rota'
import { resumoPremio } from '../../avisos/_lib/avisos'
import { ajustesFeed, fraseBoa, nomesDoPost, NOME_MOD, pessoasDoPost, praQuem, quandoPost, temBoa, type ItemFeed } from '../_lib/feed'

const NUM = (px: number): CSSProperties => ({ fontSize: `calc(${px}px * var(--c-dz) * var(--c-fs))` })
const CHAMA = <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
const BTN_MAIS: CSSProperties = { background: 'transparent', border: 0, boxShadow: 'none', color: 'var(--c-mute)' }

function Mais({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="c-icobtn sm" aria-label={label} aria-haspopup="dialog" style={BTN_MAIS} onClick={onClick}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="5" cy="12" r="1.9" />
        <circle cx="12" cy="12" r="1.9" />
        <circle cx="19" cy="12" r="1.9" />
      </svg>
    </button>
  )
}

function IcoComentar() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5h16v11H10l-6 4z" />
    </svg>
  )
}

/** "Kit Reta Final: Turbo 24 h + medalha "Reta Final"" → título "Reta Final", "Turbo 24 h + medalha". */
function partesPremio(liberou: string, nome: string) {
  const semKit = resumoPremio(liberou).replace(/^Kit\s+/, '')
  if (semKit.includes(':')) {
    const [t, ...r] = semKit.split(':')
    return { titulo: t.trim(), sub: r.join(':').replace(/\s+"[^"]*"\s*$/, '').trim().replace(/"([^"]*)"/g, '\u201c$1\u201d') }
  }
  return { titulo: nome ? nome[0].toUpperCase() + nome.slice(1) : 'Prêmio novo', sub: semKit.replace(/"([^"]*)"/g, '\u201c$1\u201d') }
}

export interface PostCardProps {
  it: ItemFeed
  destaque?: boolean
  onBoa: (it: ItemFeed) => void
  onComentar: (it: ItemFeed) => void
  onOpcoes: (it: ItemFeed) => void
  onCompartilhar: (it: ItemFeed) => void
}

export function PostCard(props: PostCardProps) {
  const { it } = props
  if (it.post.tipo === 'desafio') return <DesafioCard {...props} />
  return <TreinoCard {...props} />
}

// ─────────────────────────── linha do "Boa!" ───────────────────────────
function LinhaBoa({ it, onBoa, onComentar, extra, comentarLabel, semComentar }: { it: ItemFeed; onBoa: (it: ItemFeed) => void; onComentar: (it: ItemFeed) => void; extra?: ReactNode; comentarLabel: string; semComentar?: boolean }) {
  const { db } = useDB()
  const fb = fraseBoa(db, it)
  const [antes, depois] = (() => {
    const m = fb.frase.match(/^(.*) (mandaram boa|mandou boa|também)$/)
    // quebra em 2 linhas só quando divide a linha com o botão de comentar (como no desenho)
    return m && fb.quebra && (!semComentar || !!extra) ? [m[1], m[2]] : [fb.frase, '']
  })()
  const comBoa = temBoa(it)
  const enviada = it.reacoes.euMandei
  return (
    <div className="c-row" style={{ gap: 8 }}>
      {comBoa &&
        (enviada ? (
          <button type="button" className="c-react sent" aria-pressed="true" aria-label={`Você mandou boa ${praQuem(db, it)}. Tocar desfaz`} style={{ cursor: 'pointer' }} onClick={() => onBoa(it)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
            Mandou
          </button>
        ) : (
          <button type="button" className="c-react" aria-pressed="false" aria-label={`Mandar boa ${praQuem(db, it)}`} onClick={() => onBoa(it)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="var(--c-fire)">
              {CHAMA}
            </svg>
            Boa!
          </button>
        ))}
      {fb.pessoas.length > 0 && (
        <span className="c-stk" aria-hidden="true">
          {fb.pessoas.slice(0, 3).map((p) => (
            <Avatar key={p.id} person={p} size="xs" ring="nenhum" decorative />
          ))}
        </span>
      )}
      <span className="c-xs c-mute c-f1" aria-live="polite">
        {antes}
        {depois && (
          <>
            <br />
            {depois}
          </>
        )}
      </span>
      {!semComentar && <button type="button" className="c-react" aria-haspopup="dialog" aria-label={it.comentarios ? `${comentarLabel}, ${it.comentarios} ${it.comentarios === 1 ? 'comentário' : 'comentários'}` : comentarLabel} style={{ padding: '0 12px' }} onClick={() => onComentar(it)}>
        <IcoComentar />
        {it.comentarios > 0 && it.comentarios}
      </button>}
      {extra}
    </div>
  )
}

// ─────────────────────────── treino ───────────────────────────
function TreinoCard({ it, destaque, onBoa, onComentar, onOpcoes, onCompartilhar }: PostCardProps) {
  const { db } = useDB()
  const { completo, zen } = useModoJogo()
  const aj = ajustesFeed(db)
  const p = it.post
  const a = it.activity
  const esc = p.escondido ?? { mapa: false, foto: false, numeros: false }
  const rotaBruta = a?.rota?.length ? a.rota : null
  const cortar = it.autorEu ? db.settings.privacidade.esconderPontas : true
  const rota = rotaBruta ? (cortar ? cortarPontas(rotaBruta) : rotaBruta) : null
  const foto = p.foto ?? a?.foto ?? null
  const mostraMapa = aj.mostrar.mapa && !esc.mapa && !!rota
  const mostraFoto = aj.mostrar.foto && !esc.foto && !!foto
  const mostraNum = aj.mostrar.numeros && !esc.numeros
  const emGrupo = a?.emGrupo ?? (p.comIds.length > 0)
  const variante: 'mapa' | 'foto' | 'compacto' = mostraMapa && emGrupo ? 'mapa' : mostraFoto ? 'foto' : 'compacto'
  const pessoas = pessoasDoPost(db, it)
  const nomes = nomesDoPost(db, it)
  const quando = quandoPost(db, it)
  const mod = a ? NOME_MOD[a.modalidade] : p.tipo === 'surpresa' ? 'Treino surpresa' : 'Treino'
  const ritmo = a?.km && a.tempoSeg ? a.tempoSeg / a.km : null
  const corRota = emGrupo ? 'var(--c-grp)' : 'var(--c-solo)'
  const ultimo = S.ultimoTreino(db)
  const ehUltimo = !!a && it.autorEu && ultimo?.id === a.id
  const doGrupoAgora = !!p.grupoId && !!a && a.inicio.slice(0, 10) >= S.resumoSemana(db).de
  const seq = doGrupoAgora && !zen ? S.sequencia(db, p.grupoId!) : null
  const silNivel = aj.silenciados.includes('avisos-nivel') && !it.autorEu
  const passe = p.passe && !zen && !silNivel ? p.passe : null
  const pr = passe ? partesPremio(passe.liberou, passe.nome) : null
  const nivelAgora = S.passe(db)
  const ariaCard = `${a ? `${mod}${emGrupo ? ' em grupo' : ''}` : mod} ${it.autorEu && !it.com.length ? 'sua' : `de ${nomes}`}${it.grupo ? ` do ${it.grupo.nome}` : ''}, ${quando.toLowerCase()}`

  const grande = (() => {
    if (!a) return null
    if (a.km) return { valor: fmtKm(a.km), unidade: emGrupo ? 'km juntos' : 'km' }
    if (a.metros) return { valor: fmtNum(a.metros), unidade: 'm de nado' }
    return { valor: String(a.duracaoMin), unidade: 'min de treino' }
  })()

  const opcoesLabel = it.autorEu ? 'Opções do post: esconder o mapa, a foto ou os números' : `Opções do post ${['Ana', 'Jú', 'Duda', 'Bia'].includes(it.autor.nome) ? 'da' : 'do'} ${it.autor.nome}: silenciar ${['Ana', 'Jú', 'Duda', 'Bia'].includes(it.autor.nome) ? 'a' : 'o'} ${it.autor.nome} ou silenciar ${a ? (emGrupo || a.modalidade === 'academia' || a.modalidade === 'natacao' ? `treinos de ${mod.toLowerCase()}` : `${mod.toLowerCase()}s sozinho`) : 'esse tipo'}`
  const comentarLabel = it.meu ? 'Comentar' : `Comentar no post ${['Ana', 'Jú', 'Duda', 'Bia'].includes(it.autor.nome) ? 'da' : 'do'} ${it.autor.nome}`

  const compartilhar = it.autorEu ? (
    ehUltimo ? (
      <Link className="c-react" href={R.cartao} aria-label="Postar o cartão do treino" style={{ padding: '0 12px', color: 'var(--c-sel-t)' }}>
        <IcoPost />
      </Link>
    ) : (
      <button type="button" className="c-react" aria-label="Compartilhar esse treino" style={{ padding: '0 12px', color: 'var(--c-sel-t)' }} onClick={() => onCompartilhar(it)}>
        <IcoPost />
      </button>
    )
  ) : null

  const meta = (
    <span className="c-xs c-mute">
      {quando}
      {emGrupo ? (
        <>
          {it.grupo ? ` · ${it.grupo.nome}` : ''} · {mod}
        </>
      ) : (
        <>
          {' · '}
          <b className="c-ts">sozinho</b>
          {a && variante !== 'compacto' ? ` · ${mod}` : ''}
        </>
      )}
    </span>
  )

  const avatares = (sz?: 's') => (
    <div className="c-stk">
      {pessoas.map((x) => (
        <Avatar key={x.id} person={x} size={sz ?? 'md'} ring={x.id === db.meId ? 'eu' : emGrupo ? 'grupo' : 'grupo'} alt={x.id === db.meId ? `Você, ${x.nome}` : x.nome} />
      ))}
    </div>
  )

  const blocoPasse = passe && pr && (
    <Link
      className="c-row"
      href={ehUltimo ? R.resumo : R.passeNivel(passe.nivel)}
      aria-label={`Passe da temporada: ${completo ? `você chegou ao nível ${passe.nivel}, ` : 'prêmio novo: '}${pr.titulo}, e liberou ${pr.sub}.${completo && nivelAgora.nivel === passe.nivel && nivelAgora.progresso.proximo ? ` Faltam ${nivelAgora.progresso.faltam} XP pro nível ${nivelAgora.progresso.proximo}.` : ''} ${ehUltimo ? 'Ver o resumo do treino' : 'Ver o nível no passe'}`}
      style={{ gap: 12, padding: '10px 6px 10px 12px', borderRadius: 14, background: 'var(--c-card2)' }}
    >
      {completo ? (
        <div className="c-lvl sm" style={{ '--s': '40px' } as CSSProperties} aria-hidden="true">
          <b>{passe.nivel}</b>
        </div>
      ) : (
        <span className="c-lico a" style={{ width: 40, height: 40 }}>
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
            <path d="M14 7v2M14 12v1M14 16v1" />
          </svg>
        </span>
      )}
      <span className="c-col c-f1" style={{ gap: 2 }}>
        <span className="c-xs c-ta c-bb">{completo ? `Passe · subiu pro nível ${passe.nivel}` : 'Passe · prêmio novo'}</span>
        <span className="c-row c-d c-h3" style={{ gap: 5 }}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="var(--c-acc-t)">
            <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z" />
          </svg>
          {pr.titulo}
        </span>
        <span className="c-xs c-mute">Liberou {pr.sub}</span>
      </span>
      <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  )

  const texto = p.texto && p.tipo !== 'surpresa' ? p.texto : p.tipo === 'surpresa' && p.texto && p.texto !== 'Treino surpresa' ? p.texto : null
  const primeiro = it.comentarios ? S.comentarios(db, p.id)[0] : null

  const conversa = (texto || (variante === 'foto' && primeiro)) && (
    <>
      {texto && (
        <p className="c-b c-lg" style={{ lineHeight: 1.35 }}>
          “{texto}”
        </p>
      )}
      {variante === 'foto' && primeiro && (
        <button type="button" className="c-row" onClick={() => onComentar(it)} aria-label={`Comentário de ${primeiro.person.nome}: ${primeiro.texto}. Ver todos os comentários`} style={{ gap: 10, alignItems: 'flex-start', background: 'none', border: 0, padding: 0, textAlign: 'left', color: 'inherit', cursor: 'pointer' }}>
          <Avatar person={primeiro.person} size="s" ring="grupo" decorative />
          <p className="c-sm" style={{ flex: 1, background: 'var(--c-card2)', borderRadius: '4px 14px 14px 14px', padding: '8px 12px', lineHeight: 1.4 }}>
            <b>{primeiro.person.id === db.meId ? 'Você' : primeiro.person.nome}</b> {primeiro.texto}
          </p>
        </button>
      )}
    </>
  )

  if (variante === 'mapa' && rota && a) {
    return (
      <article id={p.id} className={`c-card ph${destaque ? ' hi' : ''}`} aria-label={ariaCard} style={{ scrollMarginTop: 16 }}>
        <div className="c-row" style={{ padding: '8px 4px 8px 16px', gap: 12 }}>
          {avatares()}
          <div className="c-col c-f1" style={{ minWidth: 0 }}>
            <span className="c-b">{nomes[0].toUpperCase() + nomes.slice(1)}</span>
            {meta}
          </div>
          <Mais label={opcoesLabel} onClick={() => onOpcoes(it)} />
        </div>
        <div style={{ position: 'relative', height: 132, flex: 'none', overflow: 'hidden' }}>
          <MapaRota rota={rota} label={`Rota ${a.modalidade === 'corrida' ? 'da corrida' : 'do treino'}: ${a.localTexto || 'no bairro'}`}>
            {(fim) => (
              <div className="c-stk" aria-hidden="true" style={{ position: 'absolute', left: fim.left, top: fim.top }}>
                {pessoas.slice(0, 3).map((x) => (
                  <Avatar key={x.id} person={x} size="s" ring={x.id === db.meId ? 'eu' : 'grupo'} decorative />
                ))}
              </div>
            )}
          </MapaRota>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, color-mix(in srgb, var(--c-card) 0%, transparent) 40%, color-mix(in srgb, var(--c-card) 92%, transparent) 88%)' }} />
          {a.localTexto && (
            <span className="c-tag" style={{ position: 'absolute', top: 12, left: 14, background: 'var(--c-card)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)', maxWidth: 'calc(100% - 130px)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                <path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
              {a.localTexto}
            </span>
          )}
          <span className="c-tag" style={{ position: 'absolute', top: 12, right: 14, background: 'var(--c-grp)', color: 'var(--c-grp-ink)', boxShadow: 'none' }}>
            Em grupo
          </span>
          {mostraNum && grande && (
            <div className="c-row c-sb" style={{ position: 'absolute', left: 16, right: 14, bottom: 10, alignItems: 'flex-end' }}>
              <span className="c-row" style={{ gap: 6, alignItems: 'baseline' }}>
                <span className="c-num" style={{ ...NUM(62), lineHeight: 0.9 }}>
                  {grande.valor}
                </span>
                <span className="c-d c-h2 c-tg">{grande.unidade}</span>
              </span>
              {p.xp ? <XPTag xp={p.xp} style={{ marginBottom: 4 }} /> : null}
            </div>
          )}
        </div>
        <div className="c-col" style={{ padding: '12px 16px 16px', gap: 12 }}>
          {mostraNum && (a.tempoSeg || seq) && (
            <div className="c-g3" style={{ gap: 0, gridTemplateColumns: '1fr 1fr 1.3fr' }}>
              <div className="c-col">
                <span className="c-num" style={NUM(28)}>
                  {a.tempoSeg ? fmtTempo(a.tempoSeg) : `${a.duracaoMin}`}
                </span>
                <span className="c-xs c-mute">{a.tempoSeg ? 'tempo' : 'min'}</span>
              </div>
              <div className="c-col" style={{ borderLeft: 'var(--c-bw) solid var(--c-div)', paddingLeft: 14 }}>
                <span className="c-num" style={NUM(28)}>
                  {ritmo ? fmtRitmo(ritmo) : '—'}
                </span>
                <span className="c-xs c-mute">min/km</span>
              </div>
              <div className="c-col" style={{ borderLeft: 'var(--c-bw) solid var(--c-div)', paddingLeft: 14 }}>
                {seq ? (
                  <>
                    <span className="c-row" style={{ gap: 4 }}>
                      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="var(--c-fire)">
                        {CHAMA}
                      </svg>
                      <span className="c-num c-tf" style={NUM(28)}>
                        {seq.semanas}
                      </span>
                    </span>
                    <span className="c-xs c-mute">{seq.semanas === 1 ? 'semana seguida' : 'semanas seguidas'}</span>
                  </>
                ) : (
                  <>
                    <span className="c-num" style={NUM(28)}>
                      {pessoas.length}
                    </span>
                    <span className="c-xs c-mute">juntos</span>
                  </>
                )}
              </div>
            </div>
          )}
          {blocoPasse}
          {conversa}
          <LinhaBoa it={it} onBoa={onBoa} onComentar={onComentar} comentarLabel={comentarLabel} extra={compartilhar} />
        </div>
      </article>
    )
  }

  if (variante === 'foto' && foto) {
    return (
      <article id={p.id} className={`c-card ph${destaque ? ' hi' : ''}`} aria-label={ariaCard} style={{ scrollMarginTop: 16 }}>
        <div className="c-row" style={{ padding: '8px 4px 8px 16px', gap: 12 }}>
          {avatares()}
          <div className="c-col c-f1" style={{ minWidth: 0 }}>
            <span className="c-b">{nomes[0].toUpperCase() + nomes.slice(1)}</span>
            {meta}
          </div>
          <Mais label={opcoesLabel} onClick={() => onOpcoes(it)} />
        </div>
        <div className="c-photo" style={{ height: 116, border: 0, borderRadius: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto} alt={p.tipo === 'surpresa' ? `Foto do treino surpresa de ${nomes}` : `${nomes[0].toUpperCase() + nomes.slice(1)} no treino de ${mod.toLowerCase()}`} style={{ objectPosition: '55% 40%' }} />
          {(p.titulo || a?.titulo || p.tipo === 'surpresa') && (
            <span className="c-tag ov" style={{ position: 'absolute', top: 12, left: 14, maxWidth: 'calc(100% - 130px)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" style={{ flex: 'none' }}>
                {p.tipo === 'surpresa' ? <path d="M13 2L4 14h7l-1 8 9-12h-7z" /> : <path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" />}
              </svg>
              {p.tipo === 'surpresa' ? 'Treino surpresa' : (p.titulo ?? a?.titulo)}
            </span>
          )}
          {emGrupo && (
            <span className="c-tag" style={{ position: 'absolute', top: 12, right: 14, background: 'var(--c-grp)', color: 'var(--c-grp-ink)', boxShadow: 'none' }}>
              Em grupo
            </span>
          )}
          {mostraNum && (grande || p.xp) && (
            <div className="c-row c-sb" style={{ position: 'absolute', left: 16, right: 14, bottom: 10, alignItems: 'flex-end' }}>
              {grande ? (
                <span className="c-row" style={{ gap: 6, alignItems: 'baseline', color: '#FFFFFF' }}>
                  <span className="c-num" style={{ ...NUM(58), lineHeight: 0.9 }}>
                    {grande.valor}
                  </span>
                  <span className="c-d c-h2">{grande.unidade}</span>
                </span>
              ) : (
                <span />
              )}
              {p.xp ? <XPTag xp={p.xp} style={{ marginBottom: 4 }} /> : null}
            </div>
          )}
        </div>
        <div className="c-col" style={{ padding: '12px 16px 14px', gap: 10 }}>
          {blocoPasse}
          {conversa}
          <LinhaBoa it={it} onBoa={onBoa} onComentar={onComentar} comentarLabel={comentarLabel} extra={compartilhar} />
        </div>
      </article>
    )
  }

  // compacto
  const cor = emGrupo ? 'c-tg' : 'c-ts'
  return (
    <article id={p.id} className={`c-card${destaque ? ' hi' : ''}`} aria-label={ariaCard} style={{ gap: 10, scrollMarginTop: 16 }}>
      <div className="c-row" style={{ gap: 12, margin: '-6px -12px -2px 0' }}>
        {avatares()}
        <div className="c-col c-f1" style={{ minWidth: 0 }}>
          <span className="c-b">{nomes[0].toUpperCase() + nomes.slice(1)}</span>
          {meta}
        </div>
        {p.xp ? <XPTag xp={p.xp} /> : null}
        <Mais label={opcoesLabel} onClick={() => onOpcoes(it)} />
      </div>
      {mostraNum && grande && a && (
        <div className="c-row c-sb" style={{ alignItems: 'flex-end', gap: 10 }}>
          <div className="c-col" style={{ gap: 6, minWidth: 0 }}>
            <span className="c-row" style={{ gap: 6, alignItems: 'baseline' }}>
              <span className="c-num" style={{ ...NUM(58), lineHeight: 0.9 }}>
                {grande.valor}
              </span>
              <span className={`c-d c-h2 ${cor}`}>{a.km || a.metros ? grande.unidade.replace(' juntos', '') : 'min'}</span>
            </span>
            <span className="c-xs c-mute">
              {a.tempoSeg ? (
                <>
                  <b className="c-tn" style={{ color: 'var(--c-text)' }}>
                    {fmtTempo(a.tempoSeg)}
                  </b>{' '}
                  tempo{ritmo ? ' · ' : ''}
                  {ritmo && (
                    <>
                      <b className="c-tn" style={{ color: 'var(--c-text)' }}>
                        {fmtRitmo(ritmo)}
                      </b>{' '}
                      min/km
                    </>
                  )}
                </>
              ) : (
                <>
                  {mod}
                  {a.localTexto ? ` · ${a.localTexto}` : ''}
                </>
              )}
            </span>
          </div>
          {aj.mostrar.mapa && !esc.mapa && rota && <RotaMini rota={rota} cor={corRota} label={`Rota ${a.modalidade === 'corrida' ? 'da corrida' : 'do treino'} ${it.autorEu ? 'sua' : `${['Ana', 'Jú', 'Duda', 'Bia'].includes(it.autor.nome) ? 'da' : 'do'} ${it.autor.nome}`}`} />}
        </div>
      )}
      {!mostraNum && (
        <span className="c-sm c-mute">
          {mod}
          {a?.localTexto ? ` · ${a.localTexto}` : ''}
        </span>
      )}
      {blocoPasse}
      {conversa}
      <LinhaBoa it={it} onBoa={onBoa} onComentar={onComentar} comentarLabel={comentarLabel} extra={compartilhar} />
    </article>
  )
}

function IcoPost() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V3M7 8l5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  )
}

// ─────────────────────────── desafio fechado ───────────────────────────
function DesafioCard({ it, onBoa, onComentar }: PostCardProps) {
  const { db } = useDB()
  const { zen, leve } = useModoJogo()
  const p = it.post
  const nomes = nomesDoPost(db, it)
  const n = pessoasDoPost(db, it).length
  const meta = Number((p.texto ?? '').match(/\d+/)?.[0] ?? 4)
  const seq = p.grupoId && !zen ? S.sequencia(db, p.grupoId) : null
  return (
    <article id={p.id} className="c-card" aria-label={`${it.grupo?.nome ?? 'O grupo'} fechou o desafio da semana: ${p.texto ?? ''}.${seq ? ` Sequência do grupo em ${seq.semanas} semanas` : ''}`} style={{ gap: 8, scrollMarginTop: 16 }}>
      <div className="c-row" style={{ gap: 14 }}>
        <span className="c-lico g" style={{ width: 56, height: 56, borderRadius: 16 }}>
          <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
            <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" />
          </svg>
        </span>
        <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <div className="c-row c-sb" style={{ gap: 8 }}>
            <span className="c-d c-h3 c-tg">{p.titulo ?? 'Desafio fechado'}</span>
            {p.xp ? <XPTag>+{p.xp} XP cada</XPTag> : null}
            {leve && <span className="c-tag a">figurinha</span>}
          </div>
          <span className="c-sm">
            <b>{nomes[0].toUpperCase() + nomes.slice(1)}</b>: {p.texto ?? 'meta batida'}
          </span>
          {it.grupo && (
            <span className="c-row c-xs c-mute" style={{ gap: 4 }}>
              {seq && (
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="var(--c-fire)">
                  {CHAMA}
                </svg>
              )}
              <span>
                {it.grupo.nome}
                {seq ? (
                  <>
                    {' '}
                    · sequência em <b className="c-tf">{seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}</b>
                  </>
                ) : null}
              </span>
            </span>
          )}
        </div>
      </div>
      <div className="c-steps" role="img" aria-label={`Desafio${it.grupo ? ` do ${it.grupo.nome}` : ''}: ${meta} de ${meta} treinos para cada um${n > 1 ? ` dos ${n}` : ''}`}>
        {Array.from({ length: meta }, (_, k) => (
          <i key={k} />
        ))}
      </div>
      <LinhaBoa it={it} onBoa={onBoa} onComentar={onComentar} comentarLabel="Comentar no desafio" semComentar={!it.comentarios} />
    </article>
  )
}
