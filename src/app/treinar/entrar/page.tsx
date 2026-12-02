'use client'
// CEntrar · /treinar/entrar — entrar na sessão de alguém: ler o QR com a câmera (jsQR) ou digitar o
// código de 6 números, e a lista das sessões dos amigos abertas agora (só o lugar marcado, nunca GPS).
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { BackButton, Screen, ScreenSkeleton, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import type { DB, Session } from '@/lib/types'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { XP, fmtTempo, horaCurta, joinSession } from '@/lib/economy'
import { Chev, XL_QUEBRA, Hexa, LinhaXP, Nota, RodapePremio, infoPasse, BannerRolando } from '../ao-vivo/_components/comum'
import { NOME_MOD, comecarSessao, doNome, jaTreinei, quandoSessao, sessaoVencida } from '../ao-vivo/_lib/sala'
import { lerCorrida } from '../ao-vivo/_lib/corrida'
import { DEFAULT_TELA_TREINO } from '@/data/catalogo'
import { Leitor } from './_components/Leitor'
import { deArt, doNutri, gEu, porArt } from '@/lib/pessoa'

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton header="interna" padTop={40} cards={[296, 90, 420, 110]} />}>
      <Entrar />
    </Suspense>
  )
}

/** Tira o código de 6 números de um QR (link do app, "TB3:482615" ou só os números). */
function codigoDoQR(texto: string): string | null {
  const t = texto.trim()
  try {
    const u = new URL(t)
    const c = u.searchParams.get('codigo') ?? u.searchParams.get('sala')
    if (c) return c
  } catch {
    // não é link
  }
  const m = t.match(/(\d{3})\s?(\d{3})/)
  return m ? m[1] + m[2] : null
}

/** A sessão que esse código (ou id) abre, sem mudar nada (a mesma regra do joinSession). */
function sessaoDoCodigo(db: DB, codigoOuId: string): Session | null {
  const c = codigoOuId.replace(/\D/g, '')
  return db.sessions.find((x) => x.id === codigoOuId || (c.length === 6 && x.codigo === c && x.status !== 'encerrada')) ?? null
}

function Entrar() {
  const { db, update, ready } = useDB()
  const router = useRouter()
  const params = useSearchParams()
  const toast = useToast()
  const { completo } = useModoJogo()
  const [cod, setCod] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [rolando, setRolando] = useState<ReturnType<typeof lerCorrida>>(null)
  const viaLink = useRef(false)
  const campo = useRef<HTMLInputElement>(null)
  useCabeNoCampo(campo)

  useEffect(() => {
    if (!ready) return
    const x = lerCorrida()
    setRolando(x && x.meId === db.meId && (x.sozinho || db.sessions.some((s) => s.id === x.sessionId && s.status === 'ao-vivo')) ? x : null)
  }, [ready, db])

  /** Entra na sessão e abre a sala (ou o treino, se já está rolando). */
  const entrarNa = (s: Session, direto = false) => {
    const grupo = s.grupoId ? S.grupo(db, s.grupoId) : null
    if (jaTreinei(db, s.id)) {
      setErro('Você já treinou nessa sessão hoje.')
      return false
    }
    if (direto || s.status === 'ao-vivo') {
      // direto pro treino: a própria tela mostra "Ao vivo · N juntos" (um aviso aqui cobriria Pausar e Finalizar)
      update((d) => void comecarSessao(d, s.id))
      const destino = s.modalidade === 'academia' ? R.academia : s.modalidade === 'natacao' ? R.natacao : R.aoVivo
      router.push(`${destino}?sessao=${s.id}`)
    } else {
      update((d) => void joinSession(d, s.id))
      toast(`Você entrou ${grupo ? `na sala ${doNome(grupo.nome)}` : `na ${s.titulo.charAt(0).toLowerCase()}${s.titulo.slice(1)}`}`)
      router.push(`${R.treinar}?sala=${s.id}`)
    }
    return true
  }

  const entrarComCodigo = (codigo: string) => {
    const s = sessaoDoCodigo(db, codigo)
    if (!s || sessaoVencida(db, s)) {
      setErro('Código não encontrado. Confere com quem abriu a sala.')
      return false
    }
    // a sala só abre perto da hora (como no salaAtual: até 90 min antes)
    const info = S.sessao(db, s.id)
    if (s.status === 'agendada' && info && info.minutos > 90) {
      const quando = info.quando.replace(/^(Hoje|Amanhã|Domingo|Segunda|Terça|Quarta|Quinta|Sexta|Sábado)/, (d) => d.toLowerCase())
      // "Academia das 18h30, terça" (sem repetir a hora que já está no título)
      const quandoCurto = s.titulo.includes(horaCurta(s.inicio)) ? quando.replace(/, .*$/, '') : quando
      setErro(`Essa sala ainda não abriu: ${s.titulo}, ${quandoCurto}. O código vale quando ela abrir.`)
      return false
    }
    setErro(null)
    return entrarNa(s)
  }

  // QR lido pela câmera do celular (fora do app) abre /treinar/entrar?codigo=482615
  useEffect(() => {
    if (!ready || viaLink.current) return
    const c = params.get('codigo')
    if (!c) return
    viaLink.current = true
    setCod(c.replace(/\D/g, '').slice(0, 6))
    entrarComCodigo(c)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, params])

  if (!ready) return <ScreenSkeleton header="interna" padTop={40} cards={[296, 90, 420, 110]} />

  const digitos = cod.replace(/\D/g, '').slice(0, 6)
  const mostrado = digitos.length > 3 ? `${digitos.slice(0, 3)} ${digitos.slice(3)}` : digitos
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (digitos.length === 6) entrarComCodigo(digitos)
  }

  // sessões dos amigos abertas agora (só o lugar marcado) — as do grupo e as dos amigos que deixam ver
  const meus = new Set(S.meusGrupos(db).map((g) => g.id))
  const abertas = S.sessoesAbertas(db).filter((x) => {
    const s = x.session
    if (sessaoVencida(db, s) || jaTreinei(db, s.id)) return false
    const souDaSessao = db.sessionParticipants.some((p) => p.sessionId === s.id && p.personId === db.meId)
    return (s.grupoId && meus.has(s.grupoId)) || s.quemVe === 'amigos' || souDaSessao
  })
  const destaque = abertas.find((x) => x.session.grupoId && meus.has(x.session.grupoId)) ?? null
  const outras = abertas.filter((x) => x !== destaque)
  const fotoQR = destaque ? (S.pessoa(db, destaque.session.criadorId)?.foto ?? '/fotos/av8.jpg') : (abertas[0] ? S.pessoa(db, abertas[0].session.criadorId)?.foto : null) ?? '/fotos/av8.jpg'

  const tt = db.settings.telaTreino
  const nDados = tt.dados.length
  const vozNome = tt.voz === 'ana' || tt.voz === 'roger' ? `voz ${doNutri(db, tt.voz)}` : 'sem voz'
  const padrao = tt.dados.join() === DEFAULT_TELA_TREINO.dados.join() && tt.voz === DEFAULT_TELA_TREINO.voz && tt.mapa === DEFAULT_TELA_TREINO.mapa && tt.layout === DEFAULT_TELA_TREINO.layout && tt.frequenciaVoz === DEFAULT_TELA_TREINO.frequenciaVoz

  return (
    <Screen nav={false} padTop={40}>
      {/* cabeçalho de tela interna: voltar, título e o atalho inverso do CSala (abrir a sua sala) */}
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.inicio} label="Voltar pro Início" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Treinar junto</span>
          <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
            Entrar na sessão
          </h1>
        </div>
        <Link className="c-icobtn" href={R.treinar} aria-label="Abrir sua própria sala e mostrar seu QR">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
            <path d="M14 14h2v2h-2zM20 14v2M14 20h2M18 18h2v2" />
          </svg>
        </Link>
      </div>
      {rolando && <BannerRolando texto={`Treino ao vivo rolando · ${fmtTempo(rolando.seg)}`} href={rolando.sozinho ? `${R.aoVivo}?sozinho=1&mod=${rolando.modalidade}` : `${R.aoVivo}?sessao=${rolando.sessionId}`} />}

      {/* câmera lendo o QR: foto escurecida (sem blur), moldura branca e linha de leitura na cor do grupo */}
      <Leitor
        autoAbrir={db.settings.privacidade.camera}
        fotoQR={fotoQR}
        onAviso={(t) => toast(t)}
        onConsentir={() => {
          if (!db.settings.privacidade.camera)
            update((d) => {
              d.settings.privacidade.camera = true
            })
        }}
        onLido={(texto) => {
          const c = codigoDoQR(texto)
          if (!c) {
            toast('Esse QR não é de uma sala do TB3')
            return false
          }
          setCod(c)
          return entrarComCodigo(c)
        }}
      />

      {/* ou o código de 6 números (o botão só acende com os 6) */}
      <form className="c-col" style={{ gap: 10 }} onSubmit={enviar}>
        <div className="c-row" style={{ gap: 12 }}>
          <span className="c-hr c-f1" />
          <label className="c-lbl" htmlFor="cod">
            Ou digita o código de 6 números
          </label>
          <span className="c-hr c-f1" />
        </div>
        <div className="c-row" style={{ gap: 8 }}>
          <input
            ref={campo}
            className="c-in c-f1"
            id="cod"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            placeholder="000 000"
            aria-describedby="cod-ajuda"
            aria-invalid={!!erro}
            value={mostrado}
            onChange={(e) => {
              setCod(e.target.value)
              setErro(null)
            }}
            style={{ height: 'var(--c-bh)', minWidth: 0, textAlign: 'center', letterSpacing: 'calc(6px * var(--k, 1))', fontFamily: 'var(--c-dfont)', fontWeight: 'var(--c-dw)', fontSize: 'calc(28px * var(--c-dz) * var(--c-fs) * var(--k, 1))' }}
          />
          <button type="submit" className="c-btn" disabled={digitos.length !== 6} style={{ padding: '0 18px' }}>
            Entrar
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
        {erro ? (
          <p className="c-xs c-b" id="cod-ajuda" role="alert" style={{ textAlign: 'center', color: 'var(--c-fire-t)' }}>
            {erro}
          </p>
        ) : (
          <p className="c-xs c-mute" id="cod-ajuda" style={{ textAlign: 'center' }}>
            O código vem junto do convite no WhatsApp
          </p>
        )}
      </form>

      {/* amigos com sessão aberta: lugar marcado da sessão, nunca distância nem GPS */}
      <div className="c-sec" style={{ marginTop: 4 }}>
        <h2 className="c-st">Sessões dos amigos</h2>
        <span className="c-row c-xs c-b c-tl" style={{ gap: 6, flex: 'none', whiteSpace: 'nowrap', color: abertas.length ? undefined : 'var(--c-mute)' }}>
          <i className={abertas.length ? 'c-dot live' : 'c-dot'} style={abertas.length ? undefined : { background: 'var(--c-mute)' }} />
          {abertas.length === 0 ? 'nenhuma agora' : abertas.length === 1 ? '1 aberta agora' : `${abertas.length} abertas agora`}
        </span>
      </div>

      {destaque && <CartaoDestaque info={destaque} completo={completo} onEntrar={() => entrarNa(destaque.session, true)} />}

      {outras.map((x) => (
        <CartaoCompacto key={x.session.id} info={x} completo={completo} onEntrar={() => entrarNa(x.session, true)} />
      ))}

      {abertas.length === 0 && (
        <section className="c-card" aria-label="Nenhuma sessão aberta agora" style={{ gap: 10 }}>
          <p className="c-b">Ninguém do seu círculo tá treinando agora.</p>
          <p className="c-sm c-mute">Abre a sua sala e chama a galera: quem entrar pelo QR ou pelo código treina junto com você.</p>
          <Link className="c-btn sec" href={R.treinar}>
            Abrir a minha sala
          </Link>
          <Link className="c-lk" href={R.agenda} style={{ alignSelf: 'center' }}>
            Ver os próximos treinos na agenda
          </Link>
        </section>
      )}

      <div style={{ marginTop: -4 }}>
        <Nota>Aqui aparece só o lugar marcado. Localização ao vivo só pra quem tá na sala.</Nota>
      </div>

      {/* chegou atrasado */}
      <div className="c-row" style={{ gap: 12, padding: '12px 14px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
        <span className="c-lico" style={{ width: 38, height: 38 }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2M9 2h6" />
          </svg>
        </span>
        <p className="c-sm c-mute c-f1" style={{ lineHeight: 1.4 }}>
          <b style={{ color: 'var(--c-text)' }}>{`Chegou ${gEu(db, 'atrasado', 'atrasada')}?`}</b> Dá pra entrar com a sessão já rolando. Seu treino conta a partir de quando você entra
          {completo ? (
            <>
              , e o <b className="c-ta">+{XP.junto}</b> junto vale se você ficar 70% do treino com o grupo.
            </>
          ) : (
            ', e ele conta como treino junto se você ficar 70% do treino com o grupo.'
          )}
        </p>
      </div>

      {/* ponto de personalização desta tela: o que a SUA tela mostra no treino (só você vê) */}
      <div className="c-list">
        <Link className="c-li" href={R.telaTreino}>
          <span className="c-lico">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="6" y="2.5" width="12" height="19" rx="3" />
              <path d="M9.5 7.5h5M9.5 11h5M9.5 14.5h2.5" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-row c-wrap" style={{ gap: '4px 8px' }}>
              <span className="c-b">Dados na tela</span>
              {!padrao && <span className="c-custom">Personalizado</span>}
            </span>
            <span className="c-xs c-mute">
              {nDados} dados{tt.mapa ? ', mapa' : ', sem mapa'} e {vozNome} <span style={{ whiteSpace: 'nowrap' }}>· só você vê</span>
            </span>
          </span>
          <Chev />
        </Link>
      </div>
    </Screen>
  )
}

/**
 * O "000 000" sempre cabe no campo: com a fonte larga do Neon ou o texto grande, diminui só os números
 * (--k) em vez de cortar. No tamanho normal fica igual ao desenho.
 */
function useCabeNoCampo(ref: RefObject<HTMLInputElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ctx = document.createElement('canvas').getContext('2d')
    const ajustar = () => {
      if (!ctx) return
      el.style.setProperty('--k', '1')
      const cs = getComputedStyle(el)
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const texto = '000 000'
      const precisa = ctx.measureText(texto).width + (parseFloat(cs.letterSpacing) || 0) * texto.length
      const livre = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4
      const k = precisa > livre && livre > 0 ? Math.max(0.5, Math.floor((livre / precisa) * 1000) / 1000) : 1
      el.style.setProperty('--k', String(k))
    }
    ajustar()
    const ro = new ResizeObserver(ajustar)
    ro.observe(el)
    document.fonts?.ready.then(ajustar).catch(() => undefined)
    return () => ro.disconnect()
  })
}

type Aberta = ReturnType<typeof S.sessoesAbertas>[number]

/** A corrida do grupo: cartão em destaque, o único botão cheio da tela. */
function CartaoDestaque({ info, completo, onEntrar }: { info: Aberta; completo: boolean; onEntrar: () => void }) {
  const { db } = useDB()
  const s = info.session
  const grupo = info.grupo
  const criador = S.pessoa(db, s.criadorId)
  const souCriador = s.criadorId === db.meId
  const q = quandoSessao(db, s)
  const pass = infoPasse(db, s.id)
  const prev = pass.prev
  const gente = info.participantes.filter((p) => p.presente || p.rsvp === 'vou')
  // na sala: quem entrou ou já marcou o status nela (como no desenho: "Na sala: Roger e Ana", com a Ana "tô indo")
  const presentes = gente.filter((p) => p.presente || p.statusTipo === 'cheguei' || p.statusTipo === 'indo')
  const frase = S.trioAgora(db, s.id).frase
  const nomes = (ps: typeof gente) => {
    const n = ps.map((p) => p.person.nome)
    return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`
  }
  const verbo = s.modalidade === 'corrida' ? 'Entrar na corrida' : s.modalidade === 'caminhada' ? 'Entrar na caminhada' : 'Entrar no treino'
  const curto: Record<string, string> = { treino: 'treino', junto: 'junto', desafio: 'desafio', semana: 'sequência' }
  return (
    <section className="c-card hi" aria-label={`${s.titulo}${grupo ? ` ${doNome(grupo.nome)}` : ''}, sala aberta ${souCriador ? 'por você' : `${porArt(criador)} ${criador?.nome ?? ''}`}`}>
      <div className="c-col" style={{ gap: 4 }}>
        <span className="c-lbl">
          {grupo ? `${grupo.nome} · ` : ''}
          {souCriador ? 'você abriu a sala' : `${criador?.nome ?? 'Alguém'} abriu a sala`}
        </span>
        <div className="c-row c-wrap" style={{ gap: 8 }}>
          <h3 className="c-d c-h2">{s.titulo}</h3>
          <span className="c-tag g">{q.rolando ? q.texto.replace('Rolando', 'rolando') : q.texto}</span>
        </div>
        <div className="c-row c-sb" style={{ gap: 8 }}>
          <span className="c-mute c-sm">
            {s.localTexto || 'Lugar a combinar'}
            {s.metaKm ? ` · ${String(s.metaKm).replace('.', ',')} km` : ''}
          </span>
          {completo && prev.total > 0 && <span className="c-xptag">+{prev.total} XP</span>}
        </div>
      </div>
      {gente.length > 0 && (
        <div className="c-row" style={{ gap: 10, marginTop: -4 }}>
          <div className="c-row" style={{ gap: 4 }} role="group" aria-label={`Na sala: ${frase || nomes(presentes)}`}>
            {gente.map((p) => (
              <span key={p.person.id} style={{ position: 'relative', display: 'flex' }}>
                <img className="c-av s g" src={p.person.foto} alt={p.person.nome} />
                {(p.statusTipo === 'cheguei' || p.statusTipo === 'indo' || p.presente) && <i className={p.statusTipo === 'indo' ? 'c-st-dot go' : 'c-st-dot'} />}
              </span>
            ))}
          </div>
          <div className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
            <span className="c-xs c-b">{presentes.length ? `Na sala: ${nomes(presentes)}` : `Confirmaram: ${nomes(gente)}`}</span>
            {frase && (
              <span className="c-xs c-mute">
                {S.trioAgora(db, s.id).itens.map((it, i) => (
                  <span key={it.person.id}>
                    {i > 0 && ' · '}
                    {it.person.nome}: {it.tipo === 'cheguei' ? <b className="c-tl">“{it.status}”</b> : `“${it.status}”`}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
      )}
      <button type="button" className="c-btn xl" onClick={onEntrar} style={XL_QUEBRA}>
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
        </svg>
        {verbo}
      </button>

      {/* camada de jogo (modo Completo): de onde vêm os XP e o que eles fazem no passe ("Nível" só existe no passe) */}
      {completo && prev.total > 0 && (
        <>
          <div className="c-col" style={{ gap: 10, margin: '2px calc(var(--c-pad) * -1) 0', padding: '12px var(--c-pad) 0', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <p className="c-xs c-mute c-row c-wrap" style={{ gap: '2px 12px' }}>
              {prev.linhas.map((l) => (
                <span key={l.tipo + l.label} style={{ whiteSpace: 'nowrap' }}>
                  <b className="c-ta">+{l.xp}</b> {curto[l.tipo] ?? l.label}
                </span>
              ))}
            </p>
            <div className="c-row" style={{ gap: 12 }}>
              <Hexa n={pass.lp.nivel} sm label={`Passe da temporada: nível ${pass.lp.nivel} de 50`} />
              <div className="c-col c-f1" style={{ gap: 6 }}>
                <div className="c-row c-sb" style={{ gap: 8, alignItems: 'baseline' }}>
                  <span className="c-sm c-b">Passe · Nível {pass.lp.nivel}</span>
                  <span className="c-xs c-tn">
                    <b>{pass.lp.feito}</b>
                    <span className="c-mute"> / {pass.lp.total} XP</span>
                  </span>
                </div>
                <LinhaXP feito={pass.lp.feito} total={pass.lp.total} ganho={prev.total} proximo={pass.proximoNivel} label={`${pass.lp.feito} de ${pass.lp.total} XP no nível ${pass.lp.nivel} do passe. Esse treino soma ${prev.total}${prev.sobeNivel ? ` e passa pro nível ${prev.nivelDepois}` : ''}`} />
              </div>
            </div>
            {prev.sobeNivel && (
              <p className="c-sm c-mute">
                Entra e chega no{' '}
                <b className="c-ta">
                  nível {prev.nivelDepois} · {pass.nomeDepois}
                </b>
              </p>
            )}
          </div>
          <RodapePremio db={db} marginTop={-4} icon="estrela" />
        </>
      )}
    </section>
  )
}

/** Sessão de amigo já rolando (ou abrindo): valor em texto, botão secundário. */
function CartaoCompacto({ info, completo, onEntrar }: { info: Aberta; completo: boolean; onEntrar: () => void }) {
  const { db } = useDB()
  const s = info.session
  const criador = S.pessoa(db, s.criadorId)
  const outros = db.sessionParticipants.filter((p) => p.sessionId === s.id && p.presente && p.personId !== s.criadorId && p.personId !== db.meId).map((p) => S.pessoa(db, p.personId)!).filter(Boolean)
  const q = quandoSessao(db, s)
  const prev = S.previsaoXP(db, s.id)
  const titulo = NOME_MOD[s.modalidade]
  return (
    <section className="c-card" aria-label={`${titulo} ${criador ? `${deArt(criador)} ${criador.nome}` : ''}, ${q.rolando ? 'rolando agora' : q.texto}`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, padding: '12px 12px 12px 14px' }}>
      <div style={{ position: 'relative', flex: 'none' }}>
        <img className="c-av l" src={criador?.foto ?? '/fotos/av1.jpg'} alt={criador?.nome ?? ''} />
        {outros.length > 0 && (
          <span className="c-stk" style={{ position: 'absolute', right: -12, bottom: -6 }}>
            {outros.slice(0, 2).map((p) => (
              <img key={p.id} className="c-av xs" src={p.foto} alt={`${p.nome}, na sala`} style={{ boxShadow: '0 0 0 2px var(--c-card)' }} />
            ))}
          </span>
        )}
      </div>
      <div className="c-col c-f1" style={{ gap: 3, minWidth: 'min-content' }}>
        <span className="c-lbl">{criador ? `${criador.nome} abriu` : 'Sala aberta'}</span>
        <span className="c-d c-h3">{titulo}</span>
        <span className={q.rolando ? 'c-row c-xs c-b c-tl' : 'c-row c-xs c-b c-mute'} style={{ gap: 5 }}>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <circle cx="12" cy="12" r="2.5" fill="currentColor" />
            <path d="M7.5 7.5a6.5 6.5 0 0 0 0 9M16.5 7.5a6.5 6.5 0 0 1 0 9M4.5 4.5a10.5 10.5 0 0 0 0 15M19.5 4.5a10.5 10.5 0 0 1 0 15" />
          </svg>
          {q.rolando ? q.texto : `Começa ${q.texto}`}
        </span>
        <span className="c-xs c-mute">
          {(db.places.find((p) => p.id === s.placeId)?.nome.replace(/ de Duque de Caxias$/, '') ?? s.localTexto) || 'Lugar a combinar'} · {info.naSala} na sala
        </span>
      </div>
      <div className="c-col c-ctr" style={{ gap: 4, flex: 'none', marginLeft: 'auto' }}>
        <button type="button" className="c-btn sec sm" aria-label={`Entrar na ${titulo.toLowerCase()} ${criador ? `${deArt(criador)} ${criador.nome}` : ''}${completo && prev.total > 0 ? `, vale ${prev.total} XP hoje` : ''}`} onClick={onEntrar}>
          Entrar
        </button>
        {completo && prev.total > 0 && (
          <span className="c-xs c-mute" style={{ whiteSpace: 'nowrap' }}>
            vale <b className="c-ta">+{prev.total} XP</b>
          </span>
        )}
      </div>
    </section>
  )
}

