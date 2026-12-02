'use client'
// CDica · uma dica do Roger ou da Ana (qualquer dica do seed). Depois do treino (a dica pós-treino
// publicada no dia do último treino) vira o fecho do fluxo: "Mandou bem. E agora?", o desafio do
// grupo fechado, a próxima figurinha e o próximo treino junto. Sempre: a carta da coleção (texto,
// itens, vídeo com player simulado, o aviso), o quiz (+10 XP, acertando ou não, pela economia),
// "Leva pro seu dia" (aplicar e salvar: 0 XP) e o ajuste de quem/sobre o quê/quando.
import Link from 'next/link'
import { Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { AvatarStack, Icon, Screen, ScreenSkeleton, useModoJogo, useToast, XPTag } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP, answerQuiz, diaBR, diaSemana, fmtKm, horaCurta, ms, readTip, rsvp } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { DicasAjustes, Tip } from '@/lib/types'
import { CATEGORIA_LABEL, DICAS_PADRAO, TEMA_LABEL, TEMAS_DICA, alternarAplicar, autorDe, dicasAplicadas, ehPadraoDicas, nomeCarta, proximaEntrega, quandoPublicada, type Autor } from '../_lib/dicas'
import { Marca } from '../_components/Marca'
import { VideoSheet } from '../_components/VideoSheet'
import { ColecaoSheet } from '../_components/ColecaoSheet'
import { useSalvar } from '../_components/Linhas'
import { dosNutris, fotoNutri, gEu, nutri } from '@/lib/pessoa'

const NOME_MOD: Record<string, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Treino em casa' }
const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const voltarIco = (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
)
const textoIco = (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 19L8 5l5.5 14M4.6 14h6.8" />
    <path d="M14.5 19l3.5-8.5 3.5 8.5M15.8 16h4.4" />
  </svg>
)
const checkIco = (n = 13, sw = 3) => (
  <svg aria-hidden="true" width={n} height={n} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)

/** Ícones das opções do quiz (os alimentos que aparecem nas dicas). */
const ICONE_OPCAO: Record<string, ReactNode> = {
  ovo: (
    <>
      <path d="M12 3c3.6 0 6.5 5.4 6.5 10.2A6.5 6.5 0 0 1 5.5 13.2C5.5 8.4 8.4 3 12 3z" />
      <circle cx="12" cy="14" r="2.6" />
    </>
  ),
  banana: (
    <>
      <path d="M5 5.5c-.8 7.2 3.6 13 12.5 12.7-1.7 2-4.5 2.8-7.3 2.1C5.6 19 3 13.6 3.6 7z" />
      <path d="M5 5.5L4.3 3.4" />
    </>
  ),
  laranja: (
    <>
      <circle cx="12" cy="13.5" r="7" />
      <path d="M12 6.5c0-2 1-3.5 3-4" />
      <path d="M12 6.5c-1.8-1.6-4-1.6-5.5-.6" />
    </>
  ),
}

export default function DicaPage() {
  return (
    <Suspense fallback={<ScreenSkeleton padTop={28} header="interna" />}>
      <Dica />
    </Suspense>
  )
}

/** "A Ana", "O Roger", "O Roger e a Ana" */
const comArtigo = (a: Autor) => a.o.charAt(0).toUpperCase() + a.o.slice(1)

function Dica() {
  const params = useParams<{ id: string }>()
  const busca = useSearchParams()
  const id = decodeURIComponent(String(params?.id ?? ''))
  const { db, update, ready } = useDB()
  const toast = useToast()
  const modo = useModoJogo()
  const salvar = useSalvar()
  const [video, setVideo] = useState(false)
  const [colecao, setColecao] = useState(false)
  const t = db.tips.find((x) => x.id === id)
  const publicada = !!t && ms(t.publicadaEm) <= ms(db.clock)

  // abrir a dica = ler (0 XP; conta na sequência de leitura)
  useEffect(() => {
    if (ready && t && publicada && !t.lidaEm) update((d) => readTip(d, t.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, t?.id, publicada])

  if (!t) return <NaoAchou />
  const a = autorDe(db, t.autorId)
  if (!publicada) return <AindaFechada t={t} a={a} />

  const hoje = S.hoje(db)
  const ult = S.ultimoTreino(db)
  const ctx = !!ult && ult.validado && diaBR(ult.inicio) === hoje && ((t.temas.includes('pos-treino') && diaBR(t.publicadaEm) === hoje) || busca?.get('de') === 'treino')
  // o selo "Carta nova!" é de jogo (ganhou): some no modo Zen
  const novaCarta = !modo.zen && t.carta !== null && (!t.lidaEm || diaBR(t.lidaEm) === hoje)
  const aplicando = dicasAplicadas(db)[t.id]

  const tagTreino = ult ? (ult.km ? `${NOME_MOD[ult.modalidade]} de ${fmtKm(ult.km)} km concluída` : `${NOME_MOD[ult.modalidade]} de ${ult.duracaoMin} min concluída`) : ''
  const sub = t.contexto && t.contexto !== 'Novo hoje' && t.contexto !== 'Primeira dica' ? t.contexto[0].toLowerCase() + t.contexto.slice(1) : CATEGORIA_LABEL[t.categoria].toLowerCase()
  const textoGrande: CSSProperties = { fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))', lineHeight: 1.06 }

  // leva pro seu dia: aplicar e salvar (0 XP)
  const levaProDia = (
    <section className="c-card" aria-labelledby="dia-t" style={{ gap: 10 }}>
      <div className="c-row" style={{ gap: 12 }}>
        <span className={`c-lico${aplicando ? ' g' : ''}`}>
          {aplicando ? (
            checkIco(20, 2.6)
          ) : (
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="5" width="16" height="15" rx="2.5" />
              <path d="M4 10h16M9 3v4M15 3v4" />
            </svg>
          )}
        </span>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <h2 className="c-d c-h3" id="dia-t">
            {aplicando ? 'Você tá aplicando' : 'Leva pro seu dia'}
          </h2>
          <span className="c-xs c-mute">{aplicando ? `Desde ${quandoPublicada(db, aplicando)}. Aparece no seu hábito em Dicas.` : modo.zen ? 'Marca pra lembrar dela no dia a dia.' : 'Aplicar e salvar não valem XP: é por você.'}</span>
        </div>
      </div>
      <div className="c-g2" style={{ gap: 8 }}>
        <button
          type="button"
          className={`c-opt${aplicando ? ' on' : ''}`}
          aria-pressed={!!aplicando}
          onClick={() => {
            update((d) => alternarAplicar(d, t.id))
            toast(aplicando ? 'Tirou do seu dia a dia' : <>Boa! <b>{t.titulo}</b> tá no seu hábito</>, { undo: () => update((d) => alternarAplicar(d, t.id)) })
          }}
          style={{ gap: 6, minHeight: 44 }}
        >
          {aplicando ? checkIco(15, 3) : null}
          {aplicando ? 'Aplicando' : 'Vou aplicar'}
        </button>
        <button type="button" className={`c-opt${t.salva ? ' on' : ''}`} aria-pressed={t.salva} onClick={() => salvar('dica', t.id, t.titulo, t.salva)} style={{ gap: 6, minHeight: 44 }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill={t.salva ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M6 3h12v18l-6-4.5L6 21z" />
          </svg>
          {t.salva ? 'Salva' : 'Salvar'}
        </button>
      </div>
    </section>
  )

  return (
    <Screen nav={false} padTop={28}>
      {/* cabeçalho de fluxo; o tamanho do texto vale aqui (atalho pras cores, texto e densidade) */}
      <div className="c-row" style={{ gap: 8, minHeight: 44 }}>
        <Link className="c-bk" href={ctx ? R.cartao : R.dicas} aria-label={ctx ? 'Voltar pro cartão do treino' : 'Voltar pras Dicas'}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        {ctx ? (
          <span className="c-tag g" style={{ gap: 6, marginRight: 'auto' }}>
            {checkIco()}
            {tagTreino}
          </span>
        ) : (
          <span className="c-tag sel" style={{ gap: 6, marginRight: 'auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {t.temas.slice(0, 2).map((x) => TEMA_LABEL[x] ?? x).join(' · ') || CATEGORIA_LABEL[t.categoria]}
          </span>
        )}
        <Link className="c-icobtn sm" href={R.cores} aria-label="Tamanho do texto">
          {textoIco}
        </Link>
      </div>
      {ctx ? (
        <div className="c-col" style={{ gap: 6, marginTop: -4 }}>
          <h1 className="c-d c-h1">
            Mandou bem. <span className="c-ta">E agora?</span>
          </h1>
          <p className="c-mute">{comArtigo(a)} separou uma dica pra fechar esse treino.</p>
        </div>
      ) : (
        <div className="c-col" style={{ gap: 6, marginTop: -4 }}>
          <h1 className="c-d c-h1">{t.titulo}</h1>
          <p className="c-mute">
            {a.nome}, {a.papel.toLowerCase()} · {quandoPublicada(db, t.publicadaEm)}
          </p>
        </div>
      )}

      {/* a dica vira carta da coleção: o pico da tela */}
      <section aria-label={`${novaCarta ? 'Carta nova desbloqueada: ' : ''}dica ${a.da}${t.carta ? `, número ${t.carta} de 24` : ''}`} style={{ position: 'relative', paddingTop: t.carta ? 12 : 0 }}>
        {t.carta !== null && (
          <>
            <i aria-hidden="true" style={{ position: 'absolute', top: 0, left: 36, right: 36, height: 80, borderRadius: 'var(--c-r)', background: 'var(--c-card2)', border: 'var(--c-bw) solid var(--c-line2)', opacity: 0.6, transform: 'rotate(calc(2.5deg * var(--c-tilt)))' }} />
            <i aria-hidden="true" style={{ position: 'absolute', top: 7, left: 17, right: 17, height: 80, borderRadius: 'var(--c-r)', background: 'var(--c-card)', border: 'var(--c-bw) solid var(--c-line2)', transform: 'rotate(calc(-2deg * var(--c-tilt)))' }} />
          </>
        )}
        <article className="c-card inv" style={{ gap: 10, transform: t.carta ? 'rotate(calc(-.8deg * var(--c-tilt)))' : undefined }}>
          <div className="c-row" style={{ gap: 12, alignItems: 'center' }}>
            {a.fotos.length > 1 ? (
              <span className="c-stk" style={{ flex: 'none' }}>
                {a.fotos.map((f) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={f} className="c-av m" src={f} alt="" style={{ borderColor: 'var(--c-inv-line)' }} />
                ))}
              </span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.foto} alt={`${a.nome}, nutricionista`} style={{ width: 56, height: 64, flex: 'none', display: 'block', borderRadius: 'var(--c-r2)', objectFit: 'cover', objectPosition: '50% 30%', border: '2px solid var(--c-inv-line)' }} />
            )}
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-lbl" style={{ color: 'var(--c-inv-acc)' }}>
                {t.carta ? nomeCarta(t.carta) : t.formato === 'ele-disse' ? 'Ele disse, ela disse' : 'Dica'}
              </span>
              <span className="c-d c-h2">{a.ids.length > 1 ? a.nome : `Dica ${a.da}`}</span>
              <span className="c-xs c-mute">
                {a.papel} · {sub}
              </span>
            </div>
          </div>

          {t.formato === 'ele-disse' && t.eleDisse ? (
            <>
              <p className="c-d" style={textoGrande}>
                {t.titulo}
              </p>
              <Bolha quem={nutri(db, 'roger').nome} foto={fotoNutri(db, 'roger')} texto={t.eleDisse.roger} lado="e" />
              <Bolha quem={nutri(db, 'ana').nome} foto={fotoNutri(db, 'ana')} texto={t.eleDisse.ana} lado="d" />
              <p className="c-sm">{t.texto}</p>
            </>
          ) : (
            <p className="c-d" style={textoGrande}>
              <Marca texto={t.texto} />
            </p>
          )}

          {t.itens.length > 0 && (
            <div className="c-row c-wrap" style={{ gap: 8 }}>
              {t.itens.map((x) => (
                <span key={x} className="c-tag" style={{ height: 32, padding: '0 14px', fontSize: 'calc(14px * var(--c-fs))', background: 'color-mix(in srgb, var(--c-inv-text) 8%, transparent)', color: 'var(--c-inv-text)' }}>
                  {x}
                </span>
              ))}
              {t.categoria === 'alimentacao' && <span className="c-sm c-mute">já resolvem</span>}
            </div>
          )}

          {t.troca && (
            <div className="c-row c-b c-sm" style={{ gap: 8 }}>
              <span className="c-tag" style={{ background: 'color-mix(in srgb, var(--c-inv-text) 8%, transparent)', color: 'var(--c-inv-text)', textDecoration: 'line-through' }}>
                {t.troca.de}
              </span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
              <span className="c-tag" style={{ background: 'color-mix(in srgb, var(--c-inv-grp) 16%, transparent)', color: 'var(--c-inv-text)' }}>
                {t.troca.para}
              </span>
            </div>
          )}

          {t.extra && (
            <div className="c-row" style={{ gap: 10 }}>
              <span aria-hidden="true" style={{ width: 32, height: 32, flex: 'none', borderRadius: '50%', background: 'color-mix(in srgb, var(--c-inv-grp) 14%, transparent)', color: 'var(--c-inv-grp)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/água|beb/i.test(t.extra) ? (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3c3 4 6 7.2 6 11a6 6 0 0 1-12 0c0-3.8 3-7 6-11z" />
                  </svg>
                ) : (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z" />
                  </svg>
                )}
              </span>
              <p className="c-b">{t.extra}</p>
            </div>
          )}

          {t.video && (
            <button
              type="button"
              className="c-row"
              aria-label={`Ver o vídeo ${a.da}, ${t.video.duracao}: ${t.video.titulo}`}
              onClick={() => setVideo(true)}
              style={{ gap: 12, width: '100%', padding: '6px 12px 6px 6px', borderRadius: 'var(--c-r2)', border: 0, background: 'color-mix(in srgb, var(--c-inv-text) 6%, transparent)', color: 'inherit', textAlign: 'left', cursor: 'pointer', lineHeight: 'normal' }}
            >
              <span style={{ position: 'relative', width: 88, height: 56, flex: 'none', borderRadius: 10, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.video.foto} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 45%' }} />
                <span style={{ position: 'relative', width: 34, height: 34, borderRadius: '50%', background: 'var(--c-acc)', color: 'var(--c-acc-ink)', border: '2px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </span>
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-b">Ver o vídeo de {duracaoCurta(t.video.duracao)}</span>
                <span className="c-xs c-mute">
                  {t.video.titulo} · {t.video.duracao}
                </span>
              </span>
            </button>
          )}

          <div className="c-row c-sb" style={{ gap: 8, marginBottom: -12 }}>
            <span className="c-xs c-mute">{t.aviso}</span>
            <button type="button" className="c-lk" onClick={() => setColecao(true)} aria-label="Ver a coleção de cartas">
              Coleção
            </button>
          </div>
        </article>

        {/* selo de carta nova colado na quina (chapado = ganhou) */}
        {novaCarta && (
          <span className="c-tag A" style={{ position: 'absolute', top: 2, right: 2, zIndex: 2, height: 30, padding: '0 12px', fontSize: 'calc(12px * var(--c-fs))', fontWeight: 800, border: '2px solid var(--c-bg)', boxShadow: 'var(--c-hard)', transform: 'rotate(calc(6deg * var(--c-tilt)))' }}>
            Carta nova!
          </span>
        )}
      </section>

      {t.quiz && <Quiz t={t} a={a} />}

      {!ctx && levaProDia}

      {ctx && ult?.grupoId && <DesafioFechado grupoId={ult.grupoId} />}
      {ctx && <ProximoJunto />}

      <PrefsDicas />

      {/* depois do treino, o "leva pro seu dia" fica no fim (o desenho do fluxo vai até o ajuste) */}
      {ctx && levaProDia}

      {/* fim do fluxo */}
      <Link className="c-btn c-mta" href={R.inicio}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />
        </svg>
        Voltar pro início
      </Link>

      {t.video && (
        <VideoSheet
          open={video}
          onClose={() => setVideo(false)}
          tip={t}
          autor={a.nome}
          onFim={() =>
            update((d) => {
              const x = d.tips.find((y) => y.id === t.id)
              if (!x) return
              if (!x.viramIds.includes(d.meId)) x.viramIds.push(d.meId)
              if (!x.lidaEm) x.lidaEm = d.clock
            })
          }
        />
      )}
      <ColecaoSheet open={colecao} onClose={() => setColecao(false)} atual={t.id} />
    </Screen>
  )
}

/** "0:40" → "40 s"; "1:20" → "1 min e 20" */
function duracaoCurta(d: string) {
  const [m, s] = d.split(':').map(Number)
  return m ? (s ? `${m} min e ${s}` : `${m} min`) : `${s} s`
}

function Bolha({ quem, foto, texto, lado }: { quem: string; foto: string; texto: string; lado: 'e' | 'd' }) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="c-av s" src={foto} alt={quem} style={{ borderColor: 'var(--c-inv-line)' }} />
  )
  return (
    <div className="c-row" style={{ alignItems: 'flex-end', gap: 8, [lado === 'e' ? 'paddingRight' : 'paddingLeft']: 16 }}>
      {lado === 'e' && img}
      <p className="c-f1" style={{ padding: '8px 12px 9px', borderRadius: lado === 'e' ? '16px 16px 16px 5px' : '16px 16px 5px 16px', background: `color-mix(in srgb, var(--c-inv-text) ${lado === 'e' ? 7 : 11}%, transparent)`, lineHeight: 1.38 }}>
        <b>{quem}:</b> {texto[0].toLowerCase() + texto.slice(1)}
      </p>
      {lado === 'd' && img}
    </div>
  )
}

function Quiz({ t, a }: { t: Tip; a: Autor }) {
  const { db, update } = useDB()
  const toast = useToast()
  const { completo, zen } = useModoJogo()
  const q = t.quiz!
  const respondido = t.quizEm !== null && t.quizResposta !== null
  const ev = db.xpEvents.find((e) => e.personId === db.meId && e.tipo === 'quiz' && e.ref === t.id)
  const pendente = useRef(false)
  useEffect(() => {
    if (!pendente.current || !respondido) return
    pendente.current = false
    const certo = t.quizResposta === q.correta
    toast(completo && ev ? <>{certo ? 'Acertou!' : 'Valeu por tentar!'} <b>+{ev.xp} XP</b></> : certo ? 'Acertou!' : 'Valeu por tentar!')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [respondido])
  const quizDe = `Quiz ${a.da}`
  const certo = respondido && t.quizResposta === q.correta
  return (
    <section className="c-card" aria-label={`${quizDe}, uma pergunta${completo ? `, vale ${XP.quiz} XP` : ''}`} style={{ gap: 12 }}>
      <div className="c-row c-sb" style={{ minHeight: 26 }}>
        <span className="c-lbl">{quizDe} · 1 pergunta</span>
        {respondido ? (
          <span className="c-tag g" style={{ gap: 5 }}>
            {checkIco(12, 3.2)}
            Respondido
          </span>
        ) : (
          <XPTag xp={XP.quiz} />
        )}
      </div>
      <h2 className="c-d c-h3" id="quiz-q" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>
        {q.pergunta}
      </h2>
      <div className={q.opcoes.some((o) => o.length > 12) ? 'c-col' : 'c-g3'} role="radiogroup" aria-labelledby="quiz-q" style={{ gap: 8 }}>
        {q.opcoes.map((o, i) => {
          const correta = i === q.correta
          const escolhida = respondido && t.quizResposta === i
          const on = respondido ? correta : false
          const ico = ICONE_OPCAO[o.toLowerCase()]
          return (
            <button
              key={o}
              type="button"
              className={`c-opt${on ? ' on' : ''}`}
              role="radio"
              aria-checked={escolhida}
              aria-disabled={respondido}
              onClick={() => {
                if (respondido) return
                pendente.current = true
                update((d) => {
                  answerQuiz(d, t.id, i)
                })
              }}
              style={{ minHeight: 44, padding: '0 6px', gap: 6, ...(escolhida && !correta ? { borderStyle: 'dashed', color: 'var(--c-mute)' } : null), cursor: respondido ? 'default' : 'pointer' }}
            >
              {respondido && correta ? (
                checkIco(18, 2.8)
              ) : ico ? (
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {ico}
                </svg>
              ) : null}
              {o}
            </button>
          )
        })}
      </div>
      <p className="c-xs c-mute" aria-live="polite">
        {respondido ? (
          <>
            <b style={{ color: 'var(--c-text)' }}>{certo ? 'Isso!' : `Quase: é ${q.opcoes[q.correta].toLowerCase()}.`}</b> {t.texto}
            {completo ? (ev ? ` Os +${ev.xp} XP são seus.` : ' O XP do quiz vale 1 por dia e 3 por semana: esse fica sem XP.') : ''}
          </>
        ) : zen ? (
          'Uma pergunta rápida. Vale errar.'
        ) : completo ? (
          `Acertando ou não, os +${XP.quiz} XP são seus.`
        ) : (
          'Vale errar: é pra aprender junto.'
        )}
      </p>
    </section>
  )
}

function chamaDo(nome: string) {
  if (nome.startsWith('Trio')) return 'do Trio'
  const p = nome.split(' ')[0]
  return /a$/i.test(p) ? `da ${nome}` : `do ${nome}`
}

function DesafioFechado({ grupoId }: { grupoId: string }) {
  const { db } = useDB()
  const { completo, leve, zen } = useModoJogo()
  const g = S.grupo(db, grupoId)
  const ds = S.desafioDaSemana(db, grupoId)
  if (!g || !ds || !ds.fechou) return null
  const hoje = S.hoje(db)
  const emGrupo = ds.dias.filter((d) => d.emGrupo).length
  const sozinho = ds.dias.length - emGrupo
  const seq = S.sequencia(db, grupoId)
  const alb = S.album(db)
  const prox = alb.proxima
  const ms_ = S.missoes(db)
  const premioXP = ds.challenge.premio.xp
  const diasAria = ds.dias.map((d) => `${d.dia === hoje ? 'hoje' : DIAS_LONGOS[diaSemana(d.dia)].toLowerCase()} ${d.emGrupo ? 'em grupo' : gEu(db, 'sozinho', 'sozinha')}`).join(', ')
  return (
    <section className="c-card hi" aria-label={`Desafio do grupo concluído: ${ds.meta} de ${ds.meta} treinos na semana${completo ? `, mais ${premioXP} XP pra cada um` : ''}`} style={{ gap: 12 }}>
      <div className="c-row" style={{ gap: 12 }}>
        <span className="c-lico g" style={{ width: 36, height: 36 }}>
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
            <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4" />
          </svg>
        </span>
        <div className="c-col c-f1">
          <span className="c-lbl">Desafio do grupo</span>
          <span className="c-xs c-mute">
            {g.nome} · cada um fez {ds.meta}
          </span>
        </div>
        <span className="c-tag g">
          {checkIco(12, 3.2)}
          Concluído
        </span>
      </div>
      <div className="c-row" style={{ alignItems: 'flex-end', gap: 12 }}>
        <span className="c-num c-tg" style={{ fontSize: 'calc(54px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9 }}>
          {Math.min(ds.meus, ds.meta)}
          <span style={{ fontSize: '.55em', color: 'var(--c-mute)' }}>/{ds.meta}</span>
        </span>
        <span className="c-col" style={{ gap: 3, paddingBottom: 1 }}>
          <span className="c-row" style={{ gap: 8 }}>
            <span className="c-b c-lg">treinos na semana</span>
            {completo && <span className="c-tag A">+{premioXP} XP</span>}
            {leve && <span className="c-tag a">figurinha</span>}
          </span>
          <span className="c-legend">
            <span>
              <i className="c-dot" />
              {emGrupo} em grupo
            </span>
            {sozinho > 0 && (
              <span>
                <i className="c-dot s" />
                {sozinho}{` ${gEu(db, 'sozinho', 'sozinha')}`}
              </span>
            )}
          </span>
        </span>
      </div>
      <div className="c-col" style={{ gap: 6 }}>
        <div className="c-steps" role="img" aria-label={diasAria}>
          {ds.dias.map((d) => (
            <i key={d.activityId} className={d.emGrupo ? undefined : 's'} />
          ))}
        </div>
        <div className="c-xs c-mute" aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${ds.dias.length}, minmax(0,1fr))`, gap: 6, textAlign: 'center' }}>
          {ds.dias.map((d) =>
            d.dia === hoje ? (
              <span key={d.activityId} className="c-bb" style={{ color: 'var(--c-text)' }}>
                Hoje
              </span>
            ) : (
              <span key={d.activityId}>{d.sigla[0].toUpperCase() + d.sigla.slice(1)}</span>
            ),
          )}
        </div>
      </div>
      {seq.semanas > 0 && (
        <div className="c-row" style={{ gap: 10, padding: '8px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--c-fire)' }}>
            <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
          </svg>
          <span className="c-sm c-f1">
            A chama {chamaDo(g.nome)} subiu pra{' '}
            <b className="c-tf">
              {seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}
            </b>
          </span>
        </div>
      )}
      {!zen && prox && (
        <Link
          className="c-row"
          href={R.missoes}
          aria-label={`Próxima figurinha do álbum: ${prox.nome}, ${prox.numero} de ${alb.total}. Sai no nível ${prox.nivel} do passe${ms_.xpProntas >= prox.faltam ? `: resgate as missões prontas${completo ? `, mais ${ms_.xpProntas} XP` : ''}, e ela é sua` : ''}. Ver missões`}
          style={{ gap: 14, margin: '0 -16px -4px', padding: '12px 12px 4px 16px', borderTop: 'var(--c-bw) solid var(--c-div)', color: 'inherit', textDecoration: 'none' }}
        >
          <div className="c-fig soon" aria-hidden="true" style={{ margin: '2px 0 2px 2px' }}>
            {prox.icone === 'sol' ? (
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            ) : (
              <Icon name="medalha" size={34} />
            )}
            <span className="c-pin">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
          </div>
          <div className="c-col c-f1" style={{ gap: 4 }}>
            <span className="c-lbl">
              Próxima figurinha · {prox.numero}/{alb.total}
            </span>
            <span className="c-b c-lg" style={{ lineHeight: 1.2 }}>
              {prox.nome}
            </span>
            <span className="c-xs c-mute">
              {completo ? `Sai no nível ${prox.nivel}, faltam ${prox.faltam} XP. ` : `Sai no nível ${prox.nivel} do passe. `}
              {ms_.xpProntas >= prox.faltam && ms_.prontas.length > 0 ? (
                completo ? (
                  <>
                    Resgata as missões (<b className="c-ta">+{ms_.xpProntas}</b>) e ela é sua.
                  </>
                ) : (
                  'Resgata as missões prontas e ela é sua.'
                )
              ) : (
                'Mais uns treinos e ela é sua.'
              )}
            </span>
          </div>
          <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      )}
    </section>
  )
}

function ProximoJunto() {
  const { db, update } = useDB()
  const toast = useToast()
  const { completo } = useModoJogo()
  const info = S.proximoTreino(db)
  if (!info) return null
  const s = info.session
  const dia = diaBR(s.inicio)
  const n = Number(dia.slice(8))
  const nomeDia = DIAS_LONGOS[diaSemana(dia)]
  const sigla = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'][diaSemana(dia)]
  // quem confirmou, na ordem do grupo (quem criou primeiro), como no desenho: Roger e Ana
  const ordem = info.grupo ? db.groupMembers.filter((m) => m.grupoId === info.grupo!.id).sort((x, y) => Number(y.papel === 'criador') - Number(x.papel === 'criador')).map((m) => m.personId) : []
  const pos = (id: string) => (ordem.indexOf(id) < 0 ? 99 : ordem.indexOf(id))
  const vao = info.participantes.filter((p) => p.rsvp === 'vou').map((p) => p.person).sort((x, y) => pos(x.id) - pos(y.id))
  const meu = info.eu?.rsvp ?? null
  const mod = NOME_MOD[s.modalidade]
  const responder = (r: 'vou' | 'nao') => {
    const antes = meu
    update((d) => {
      rsvp(d, s.id, r)
    })
    toast(r === 'vou' ? (completo && !info.eu?.xpEuVou && s.grupoId ? <>Presença confirmada · <b>Eu vou</b></> : 'Presença confirmada') : 'Avisamos o grupo que não dá', antes ? { undo: () => update((d) => void rsvp(d, s.id, antes as 'vou' | 'nao' | 'talvez')) } : undefined)
  }
  return (
    <section className="c-card" aria-label={`Próximo treino junto: ${nomeDia.toLowerCase()}, ${n === 1 ? '1º' : n} de ${['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][Number(dia.slice(5, 7)) - 1]}, ${horaCurta(s.inicio)}, ${mod.toLowerCase()}`} style={{ gap: 12 }}>
      <div className="c-row" style={{ gap: 12 }}>
        <span className="c-col c-ctr" style={{ width: 52, height: 54, flex: 'none', gap: 1, borderRadius: 14, background: 'var(--c-grp-soft)', border: 'var(--c-bw) solid color-mix(in srgb, var(--c-grp) 45%, transparent)' }}>
          <span className="c-xs c-bb c-tg">{sigla}</span>
          <span className="c-num" style={{ fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
            {n === 1 ? '1º' : n}
          </span>
        </span>
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Próximo treino junto</span>
          <span className="c-d c-h3">
            {nomeDia}, {horaCurta(s.inicio)} · {mod}
          </span>
          <span className="c-xs c-mute">
            {s.localTexto}
            {info.grupo ? ` · ${info.grupo.nome}` : ''}
          </span>
        </span>
      </div>
      <div className="c-row c-wrap" style={{ gap: 8 }}>
        <span className="c-row" style={{ gap: 8, flex: '1 1 auto' }}>
          {vao.length > 0 && <AvatarStack people={vao} size="s" ring="grupo" />}
          <span className="c-xs c-mute">{vao.length ? (vao.length === 1 ? 'confirmou' : 'confirmaram') : 'Ninguém confirmou ainda'}</span>
        </span>
        <span className="c-row" style={{ gap: 8, marginLeft: 'auto' }}>
          <button type="button" className={`c-btn sec sm in${meu === 'vou' ? ' on' : ''}`} aria-pressed={meu === 'vou'} onClick={() => responder('vou')} style={{ padding: '0 16px', ...(meu === 'vou' ? { background: 'var(--c-sel-soft)', borderColor: 'var(--c-sel)', color: 'var(--c-sel-t)' } : null) }}>
            {meu === 'vou' && checkIco(14, 3)}
            Eu vou
          </button>
          <button type="button" className="c-btn sec sm in" aria-pressed={meu === 'nao'} onClick={() => responder('nao')} style={{ padding: '0 16px', ...(meu === 'nao' ? { background: 'var(--c-card2)', borderColor: 'var(--c-text)' } : null) }}>
            Não dá
          </button>
        </span>
      </div>
    </section>
  )
}

function PrefsDicas() {
  const { db, update } = useDB()
  const toast = useToast()
  const p = db.settings.dicas
  const roger = fotoNutri(db, 'roger')
  const ana = fotoNutri(db, 'ana')
  const mudar = (fn: (x: DicasAjustes) => void) =>
    update((d) => {
      fn(d.settings.dicas)
    })
  const quem: { id: DicasAjustes['deQuem']; nome: string; fotos: string[] }[] = [
    { id: 'roger', nome: nutri(db, 'roger').nome, fotos: [roger] },
    { id: 'ana', nome: nutri(db, 'ana').nome, fotos: [ana] },
    { id: 'os-dois', nome: 'Os dois', fotos: [roger, ana] },
  ]
  const quando: { id: DicasAjustes['quando']; nome: string }[] = [
    { id: 'todo-treino', nome: 'Todo treino' },
    { id: '1-por-dia', nome: '1 por dia' },
    { id: '3-na-semana', nome: '3 na semana' },
  ]
  const temas = TEMAS_DICA.filter((x) => p.temas.includes(x)).length
  const padrao = ehPadraoDicas(p)
  return (
    <section className="c-card" aria-label="Suas dicas: de quem, sobre o quê e quando" style={{ gap: 10 }}>
      <div className="c-row c-sb" style={{ gap: 8 }}>
        <h2 className="c-d c-h3">Dicas do seu jeito</h2>
        {!padrao && <span className="c-custom">Personalizado</span>}
      </div>

      <div className="c-col" style={{ gap: 7 }}>
        <span className="c-lbl" id="pref-quem">
          De quem
        </span>
        <div className="c-g3" role="radiogroup" aria-labelledby="pref-quem" style={{ gap: 8, gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr)' }}>
          {quem.map((x) => {
            const on = p.deQuem === x.id
            return (
              <button
                key={x.id}
                type="button"
                className={`c-opt${on ? ' on' : ''}`}
                role="radio"
                aria-checked={on}
                style={{ minHeight: 44, padding: '0 4px', gap: x.fotos.length > 1 ? 6 : 7 }}
                onClick={() =>
                  mudar((d) => {
                    d.deQuem = x.id
                  })
                }
              >
                {x.fotos.length > 1 ? (
                  <span className="c-stk">
                    {x.fotos.map((f) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={f} className="c-av xs" src={f} alt="" />
                    ))}
                  </span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="c-av xs" src={x.fotos[0]} alt="" />
                )}
                {x.nome}
              </button>
            )
          })}
        </div>
      </div>

      <div className="c-col" style={{ gap: 7 }}>
        <div className="c-row c-sb">
          <span className="c-lbl" id="pref-tema">
            Sobre o quê
          </span>
          <span className="c-xs c-mute">
            {temas} de {TEMAS_DICA.length}
          </span>
        </div>
        <div className="c-row c-wrap" role="group" aria-labelledby="pref-tema" style={{ gap: 8 }}>
          {TEMAS_DICA.map((x) => {
            const on = p.temas.includes(x)
            return (
              <button
                key={x}
                type="button"
                className={`c-chip${on ? ' on' : ''}`}
                aria-pressed={on}
                onClick={() => {
                  if (on && p.temas.length <= 1) {
                    toast('Deixa pelo menos 1 tema')
                    return
                  }
                  mudar((d) => {
                    d.temas = on ? d.temas.filter((y) => y !== x) : [...d.temas, x]
                  })
                }}
              >
                {TEMA_LABEL[x]}
              </button>
            )
          })}
        </div>
      </div>

      <div className="c-col" style={{ gap: 7 }}>
        <span className="c-lbl" id="pref-quando">
          Quando
        </span>
        <div className="c-g3" role="radiogroup" aria-labelledby="pref-quando" style={{ gap: 8 }}>
          {quando.map((x) => {
            const on = p.quando === x.id
            return (
              <button
                key={x.id}
                type="button"
                className={`c-opt${on ? ' on' : ''}`}
                role="radio"
                aria-checked={on}
                style={{ minHeight: 44, padding: '0 4px' }}
                onClick={() =>
                  mudar((d) => {
                    d.quando = x.id
                  })
                }
              >
                {x.nome}
              </button>
            )
          })}
        </div>
      </div>

      <div className="c-row c-sb" style={{ gap: 8, margin: '-4px 0 -12px' }}>
        <span className="c-xs c-mute">Próxima: {proximaEntrega(db)}</span>
        <button
          type="button"
          className="c-lk"
          style={{ gap: 6 }}
          onClick={() => {
            if (padrao) {
              toast('Já tá no padrão')
              return
            }
            const antes: DicasAjustes = { ...p, temas: [...p.temas] }
            update((d) => {
              d.settings.dicas = { ...DICAS_PADRAO, temas: [...DICAS_PADRAO.temas] }
            })
            toast('Dicas voltaram ao padrão', {
              undo: () =>
                update((d) => {
                  d.settings.dicas = antes
                }),
            })
          }}
        >
          {voltarIco}
          Voltar ao padrão
        </button>
      </div>
    </section>
  )
}

function NaoAchou() {
  const { db } = useDB()
  return (
    <Screen nav={false} padTop={28}>
      <div className="c-row" style={{ gap: 8, minHeight: 44 }}>
        <Link className="c-bk" href={R.dicas} aria-label="Voltar pras Dicas">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      </div>
      <h1 className="c-d c-h1">Essa dica não tá aqui</h1>
      <p className="c-mute">{`Pode ter saído da lista. As ${dosNutris(db)} estão todas em Dicas.`}</p>
      <Link className="c-btn" href={R.dicas}>
        Ver as dicas
      </Link>
    </Screen>
  )
}

function AindaFechada({ t, a }: { t: Tip; a: Autor }) {
  const { db } = useDB()
  const agora = S.treinoDeAgora(db)
  return (
    <Screen nav={false} padTop={28}>
      <div className="c-row" style={{ gap: 8, minHeight: 44 }}>
        <Link className="c-bk" href={R.dicas} aria-label="Voltar pras Dicas">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      </div>
      <div className="c-col" style={{ gap: 6 }}>
        <h1 className="c-d c-h1">Essa carta ainda não abriu</h1>
        <p className="c-mute">
          {comArtigo(a)} solta essa dica {quandoPublicada(db, t.publicadaEm)}
          {t.temas.includes('pos-treino') ? ', depois do treino' : ''}.
        </p>
      </div>
      <section className="c-card c-col c-ctr" style={{ gap: 10, minHeight: 220, borderStyle: 'dashed', textAlign: 'center', background: 'transparent' }}>
        <span className="c-lico" style={{ width: 56, height: 56 }}>
          <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </span>
        <span className="c-lbl">{t.carta ? nomeCarta(t.carta) : 'Dica'} · fechada</span>
        <span className="c-d c-h2">Dica {a.da}</span>
        <span className="c-xs c-mute">{t.aviso}</span>
      </section>
      {agora && (
        <Link className="c-btn" href={R.treinar}>
          Ir pro treino · {agora.quando}
        </Link>
      )}
      <Link className={agora ? 'c-btn sec in' : 'c-btn'} href={R.dicas}>
        Ver as dicas de hoje
      </Link>
    </Screen>
  )
}

