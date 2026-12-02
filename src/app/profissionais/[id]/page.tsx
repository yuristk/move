'use client'
// CProfissional · o perfil de um profissional (qualquer um do diretório): capa, selo "Registro
// verificado" com o número do conselho e o curso exigido, pra quem é, onde atende (mapa), o aviso de
// natação, a aula aberta do passe (nível 25: escolher a turma, cupom com QR e código), como contratar
// (horário, mensagem pronta e WhatsApp), o Vale TB3, avaliações de quem fez aula pelo app e o aviso
// fixo (Roger e Ana são sócios). Nutricionista: sem preço, desconto, cupom nem aula aberta.
import Link from 'next/link'
import { Suspense, useState } from 'react'
import { useParams } from 'next/navigation'
import { QR, Screen, ScreenSkeleton, Sheet, XPTag, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { XP, redeemReward } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Professional } from '@/lib/types'
import { MandarSheet } from '@/app/dicas/_components/MandarSheet'
import { FotoPro } from '../_components/FotoPro'
import { Capa, IconeCurso, IconeProfissao, MiniLugar } from '../_components/Capa'
import { Bilhete, Estrela } from '../_components/icones'
import {
  amigoNaTurma,
  aulaAberta,
  avaliacoesDe,
  cursoEmDuas,
  daAula,
  dataLonga,
  diaTurma,
  ehEla,
  ehNutri,
  experiencia,
  linkWhats,
  mensagem,
  notaBR,
  oQueContar,
  pedidoDe,
  primeiroNome,
  quandoTurma,
  quandoTurmaComData,
  salvarPedido,
  turmas,
  valeAtivo,
  type Pedido,
} from '../_lib/profissionais'

export default function ProfissionalPage() {
  return (
    <Suspense fallback={<ScreenSkeleton header="interna" cards={[200, 300, 330, 420]} />}>
      <Perfil />
    </Suspense>
  )
}

const BADGE = { gap: 8, padding: '6px 12px 6px 9px', borderRadius: 14, background: 'color-mix(in srgb, var(--c-text) 7%, transparent)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)' } as const
const NUM = { width: 34, height: 34, flex: 'none', borderRadius: '50%', border: '2px solid var(--c-line2)', background: 'var(--c-card2)', fontSize: 'calc(19px * var(--c-fs))', display: 'flex', alignItems: 'center', justifyContent: 'center' } as const
const LINHA = { position: 'absolute', left: 16, top: 36, bottom: 2, width: 2, borderRadius: 1, background: 'var(--c-line2)' } as const

const TERMOS = ['trava na água', 'tá começando', 'já corre 5 km', 'treina em casa', 'sentiu dor', 'comer melhor', 'treinar em dupla']
function destaque(t: string) {
  const baixo = t.toLowerCase()
  for (const x of TERMOS) {
    const i = baixo.indexOf(x)
    if (i >= 0) return [t.slice(0, i), t.slice(i, i + x.length), t.slice(i + x.length)] as const
  }
  return null
}

const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t)

function Perfil() {
  const params = useParams<{ id: string }>()
  const id = decodeURIComponent(String(params?.id ?? ''))
  const { db, update, ready } = useDB()
  const toast = useToast()
  const { zen } = useModoJogo()
  const [mandar, setMandar] = useState(false)
  const [mapa, setMapa] = useState(false)
  const [todas, setTodas] = useState(false)
  const [qrGrande, setQrGrande] = useState<null | 'aula' | 'vale'>(null)
  const p = db.professionals.find((x) => x.id === id)

  if (!ready) return <ScreenSkeleton header="interna" cards={[200, 300, 330, 420]} />
  if (!p) {
    return (
      <Screen nav={false}>
        <div className="c-hd">
          <Link className="c-icobtn sm" href={R.profissionais} aria-label="Voltar pros profissionais">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
          <h1 className="c-d c-h1">Profissional</h1>
        </div>
        <section className="c-card" style={{ gap: 10 }}>
          <p className="c-sm">Esse profissional não tá mais na lista (o registro precisa estar em dia).</p>
          <Link className="c-btn" href={R.profissionais}>
            Ver os profissionais
          </Link>
        </section>
      </Screen>
    )
  }

  const ela = ehEla(p)
  const nome = primeiroNome(p)
  const nutri = ehNutri(p)
  const place = p.placeId ? db.places.find((x) => x.id === p.placeId) : undefined
  const piscina = place?.tipo === 'piscina'
  const curso = p.cursos[0]
  const [cursoA, cursoB] = curso ? cursoEmDuas(curso) : ['', '']
  const publico = destaque(p.publico)
  const consultorio = p.tipo === 'nutricao' || p.tipo === 'fisioterapia'
  const tituloLugar = consultorio || !place ? cap(p.locais) : place.nome
  const subLugar = consultorio
    ? `${p.bairro}, ${p.cidade}${place ? ` · perto da ${place.nome}` : ''}`
    : place
    ? piscina
      ? [place.parceiro ? 'Piscina parceira' : 'Piscina da lista TB3', place.coberta ? 'coberta' : null, place.piscinaM ? `${place.piscinaM} m` : null].filter(Boolean).join(' · ')
      : [place.nome === p.locais ? `${place.bairro}, ${place.cidade}` : cap(p.locais), place.parceiro ? 'parceiro TB3' : null].filter(Boolean).join(' · ')
    : [cap(p.locais), `${p.bairro}, ${p.cidade}`].join(' · ')
  const aula = !nutri && p.aulaAberta && !zen ? aulaAberta(db) : null
  const minhasTurmas = turmas(db, p)
  const turmaAqui = aula?.evento && aula.evento.profissionalId === p.id ? aula.evento : null
  const turmaOutro = aula?.evento && aula.evento.profissionalId !== p.id ? aula.evento : null
  const outroPro = turmaOutro?.profissionalId ? db.professionals.find((x) => x.id === turmaOutro.profissionalId) : undefined
  const pedido = pedidoDe(db, p)
  const conta = oQueContar(p)
  const msg = mensagem(p, pedido)
  const lotadas = p.horariosAula.filter((h) => h.lotada)
  const livres = p.horariosAula.filter((h) => !h.lotada)
  const vale = p.aceitaVale && !nutri ? valeAtivo(db) : null
  const avs = avaliacoesDe(db, p)
  const nota = p.nota

  const mudarPedido = (x: Partial<Pedido>) => update((d) => salvarPedido(d, p.id, { ...pedido, ...x }))
  const salvar = () => {
    const antes = p.salvo
    const set = (v: boolean) =>
      update((d) => {
        const x = d.professionals.find((y) => y.id === p.id)
        if (x) x.salvo = v
      })
    set(!antes)
    toast(antes ? <>Tirou {ela ? 'a' : 'o'} <b>{nome}</b> dos seus profissionais</> : <>Salvou {ela ? 'a' : 'o'} <b>{nome}</b> nos seus profissionais</>, { undo: () => set(antes) })
  }
  const escolherTurma = (eventId: string) => {
    if (!aula) return
    let ok = true
    update((d) => {
      const r = redeemReward(d, aula.reward.id, { eventId })
      ok = r.ok
    })
    const ev = db.events.find((e) => e.id === eventId)
    toast(ok ? <>Turma marcada: <b>{ev ? quandoTurmaComData(ev) : ''}</b>. O cupom vale nela.</> : 'Não deu pra marcar essa turma.')
  }
  const copiar = async (codigo: string) => {
    try {
      await navigator.clipboard.writeText(codigo)
      toast(<>Código <b>{codigo}</b> copiado</>)
    } catch {
      toast(<>Seu código: <b>{codigo}</b></>)
    }
  }
  const whats = () => {
    update((d) => {
      const lista = (d.settings['contatosProfissionais'] as { id: string; em: string; texto: string }[] | undefined) ?? []
      d.settings['contatosProfissionais'] = [...lista, { id: p.id, em: d.clock, texto: msg.texto }]
    })
    window.open(linkWhats(msg.texto), '_blank', 'noopener')
    toast(<>Mensagem pronta no WhatsApp {ela ? 'pra' : 'pro'} {nome}</>)
  }

  const estrelas = (n: number) => (
    <span role="img" aria-label={`${n} de 5 estrelas`} className="c-row" style={{ gap: 1 }}>
      {Array.from({ length: 5 }, (_, i) => (
        <Estrela key={i} size={13} style={{ fill: i < n ? 'var(--c-text)' : 'var(--c-line2)' }} />
      ))}
    </span>
  )

  return (
    <Screen nav={false}>
      {/* capa: a raia (ou a pista) desenhada com os tokens do tema; o retrato é foto real */}
      <header className="c-col" style={{ margin: '-52px -18px 0', padding: '30px 18px 0', position: 'relative', gap: 14 }}>
        <Capa tipo={p.tipo} />

        <div className="c-row" style={{ gap: 8, position: 'relative' }}>
          <Link className="c-icobtn sm" href={R.profissionais} aria-label="Voltar pros profissionais">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
          <span className="c-f1" />
          <button type="button" className="c-chip" style={{ padding: '0 15px 0 13px' }} onClick={() => setMandar(true)}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />
            </svg>
            Mandar no grupo
          </button>
          <button type="button" className="c-icobtn sm" aria-pressed={p.salvo} aria-label={p.salvo ? `${nome} tá salv${ela ? 'a' : 'o'}. Tirar dos seus profissionais` : `Salvar ${ela ? 'a' : 'o'} ${nome} nos seus profissionais`} onClick={salvar}>
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill={p.salvo ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={p.salvo ? { color: 'var(--c-sel-t)' } : undefined}>
              <path d="M6 3h12v18l-6-4.5L6 21z" />
            </svg>
          </button>
        </div>

        <div className="c-row" style={{ gap: 14, position: 'relative' }}>
          <FotoPro p={p} lado={94} alt={`${p.nome}, ${p.profissao.toLowerCase()}`} raio="var(--c-r)" style={{ border: 'var(--c-bw) solid var(--c-line2)', boxShadow: '0 10px 24px rgba(0, 0, 0, .28)' }} />
          <div className="c-col c-f1" style={{ gap: 4 }}>
            <span className="c-lbl c-row" style={{ gap: 6 }}>
              <IconeProfissao tipo={p.tipo} />
              {p.profissao}
            </span>
            <h1 className="c-d c-h1">{p.nome}</h1>
            <span className="c-sm c-mute">
              {p.cidade} · {p.bairro}
            </span>
            <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
              {nota ? (
                <>
                  <Estrela size={13} style={{ fill: 'var(--c-text)' }} />
                  <b style={{ color: 'var(--c-text)' }}>{notaBR(nota)}</b>
                  <span>
                    ({p.avaliacoes}){experiencia(p) ? ` · ${experiencia(p)}` : ''}
                  </span>
                </>
              ) : (
                <span>{[nutri ? null : 'Ainda sem avaliação', experiencia(p)].filter(Boolean).join(' · ')}</span>
              )}
            </span>
          </div>
        </div>

        {/* selo "Registro verificado" com o número do conselho e o curso que a TB3 exige */}
        <div className="c-row c-wrap" style={{ gap: 8, position: 'relative' }}>
          <span className="c-row" style={BADGE}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
              <path d="M12 2.5l8 3v6.2c0 4.8-3.4 8.6-8 9.8-4.6-1.2-8-5-8-9.8V5.5z" style={{ fill: 'var(--c-text)' }} />
              <path d="M8.6 12.2l2.4 2.4 4.5-5" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-bg)' }} />
            </svg>
            <span className="c-col" style={{ gap: 1 }}>
              <b className="c-xs" style={{ lineHeight: 1.15 }}>
                Registro verificado
              </b>
              <span className="c-xs c-mute c-tn" style={{ lineHeight: 1.15 }}>
                {p.registro}
              </span>
            </span>
          </span>
          {curso && (
            <span className="c-row" style={BADGE}>
              <IconeCurso curso={curso} />
              <span className="c-col" style={{ gap: 1 }}>
                <b className="c-xs" style={{ lineHeight: 1.15 }}>
                  {cursoA}
                </b>
                <span className="c-xs c-mute" style={{ lineHeight: 1.15 }}>
                  {cursoB}
                </span>
              </span>
            </span>
          )}
        </div>
      </header>

      {/* pra quem é, onde atende e o aviso de risco da piscina */}
      <section className="c-card" aria-labelledby="pq-t" style={{ gap: 12 }}>
        <div className="c-col" style={{ gap: 6 }}>
          <h2 className="c-lbl" id="pq-t">
            Pra quem é
          </h2>
          <p className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))', lineHeight: 1.1 }}>
            {publico ? (
              <>
                {publico[0]}
                <span style={{ background: 'linear-gradient(180deg, transparent 58%, var(--c-sel-soft) 58%)' }}>{publico[1]}</span>
                {publico[2]}
              </>
            ) : (
              p.publico
            )}
          </p>
        </div>
        <div className="c-row c-wrap" style={{ gap: 6 }}>
          {p.publicoTags.map((t) => (
            <span key={t} className="c-tag">
              {t}
            </span>
          ))}
        </div>
        <hr className="c-hr" />
        <div className="c-row" style={{ gap: 12 }}>
          <MiniLugar piscina={piscina} />
          <div className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">{tituloLugar}</span>
            <span className="c-xs c-mute">{subLugar}</span>
            {piscina && place?.guardaVidas && (
              <span className="c-row c-xs" style={{ gap: 5 }}>
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
                Guarda-vidas em todo horário
              </span>
            )}
          </div>
          {place && (
            <button type="button" className="c-lk" aria-label={`Ver ${piscina ? 'a piscina' : 'o lugar'} no mapa`} style={{ gap: 2 }} onClick={() => setMapa(true)}>
              Mapa
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          )}
        </div>
        {p.tipo === 'natacao' && (
          <p className="c-row" role="note" style={{ gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', boxShadow: 'inset 3px 0 0 var(--c-text)' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
              <path d="M12 3.5L2.5 20h19z" />
              <path d="M12 10v4.5M12 17.4v.1" />
            </svg>
            <span className="c-sm c-b c-f1">Aula só em piscina com guarda-vidas. Avise o professor se você não sabe nadar.</span>
          </p>
        )}
      </section>

      {/* camada de jogo: a aula aberta do passe (nível 25), com o cupom (QR e código) */}
      {aula && minhasTurmas.length > 0 && (
        <section className="c-card hi" aria-labelledby="aula-t" style={{ gap: 12 }}>
          <div className="c-col" style={{ gap: 6 }}>
            <div className="c-row c-sb" style={{ gap: 8, margin: '-10px 0 -8px' }}>
              <span className="c-tag a">
                <Bilhete size={13} />
                Prêmio do passe · nível {aula.reward.nivel}
              </span>
              <Link className="c-lk" href={R.resgate(aula.reward.id)}>
                Seus prêmios
              </Link>
            </div>
            <h2 className="c-d c-h2" id="aula-t">
              {turmaAqui ? `Sua aula aberta com ${ela ? 'ela' : 'ele'} tá marcada` : `Usa sua aula aberta com ${ela ? 'ela' : 'ele'}`}
            </h2>
            <div className="c-row" style={{ gap: 10 }}>
              <span className="c-sm c-mute c-f1" id="turma-t">
                {turmaAqui ? `${quandoTurmaComData(turmaAqui)} · dá pra trocar a turma` : turmaOutro && outroPro ? `Sua aula tá marcada com ${ehEla(outroPro) ? 'a' : 'o'} ${primeiroNome(outroPro)}. Escolhe aqui pra trocar` : `Escolhe a turma · ${quandoTurma(minhasTurmas[0])}`}
              </span>
              <XPTag xp={XP.treino} />
            </div>
          </div>
          <div className="c-row c-wrap" role="radiogroup" aria-labelledby="turma-t" style={{ gap: 8, marginTop: -2 }}>
            {minhasTurmas.map((ev) => {
              const on = turmaAqui?.id === ev.id
              const amigo = amigoNaTurma(db, ev)
              return (
                <button key={ev.id} type="button" className={`c-chip${on ? ' on' : ''}`} role="radio" aria-checked={on} onClick={() => !on && escolherTurma(ev.id)} style={{ padding: amigo ? '0 14px 0 9px' : '0 14px' }}>
                  {amigo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="c-av xs g" src={amigo.foto} alt="" />
                  )}
                  {diaTurma(ev)}
                  {amigo ? ` · ${amigo.id === 'ana' || amigo.nome.endsWith('a') || amigo.id === 'ju' ? 'a' : 'o'} ${amigo.nome} vai` : ''}
                </button>
              )
            })}
          </div>
          <div className="c-row" style={{ gap: 14, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', border: '1.5px dashed var(--c-line2)' }}>
            <button type="button" onClick={() => setQrGrande('aula')} aria-label={`QR code do cupom ${aula.codigo}. Ampliar`} style={{ width: 90, height: 90, flex: 'none', padding: 7, borderRadius: 12, background: 'var(--c-on-photo)', border: 0, cursor: 'zoom-in' }}>
              <QR value={aula.qr} size={76} margin={0} radius={0} label={`QR code do cupom ${aula.codigo}`} />
            </button>
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-lbl">Seu cupom</span>
              <span className="c-num" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))', letterSpacing: '.04em' }}>
                {aula.codigo}
              </span>
              <span className="c-xs c-mute">Uso único · vale até {dataLonga(aula.validoAte)}</span>
              <button type="button" className="c-lk" style={{ alignSelf: 'flex-start', margin: '-6px 0 -12px', gap: 6 }} onClick={() => copiar(aula.codigo)}>
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="11" height="11" rx="2" />
                  <path d="M5 15V5a1 1 0 0 1 1-1h9" />
                </svg>
                Copiar código
              </button>
            </div>
          </div>
          <p className="c-row c-xs" style={{ gap: 8, alignItems: 'flex-start' }}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span className="c-f1">
              {ela ? 'Ela' : 'Ele'} lê o QR {piscina ? 'na piscina' : 'na aula'} e recebe <b>só seu nome e esse código</b>. Nada de treinos, XP ou dados de saúde.
            </span>
          </p>
        </section>
      )}

      {/* como contratar (o ponto de ajuste da tela é a mensagem: horário e o que você quer contar) */}
      <div className="c-sec">
        <h2 className="c-st">{nutri ? 'Como marcar' : 'Como contratar'}</h2>
        <span className="c-xs c-mute">direto com {ela ? 'ela' : 'ele'}</span>
      </div>
      <section className="c-card" aria-label={`Como ${nutri ? 'marcar' : 'contratar'} ${ela ? 'a' : 'o'} ${nome} em 3 passos`} style={{ gap: 14 }}>
        <ol className="c-col" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 0 }}>
          <li className="c-row" style={{ alignItems: 'flex-start', gap: 12, position: 'relative', paddingBottom: 8 }}>
            <i aria-hidden="true" style={LINHA} />
            <span className="c-num" style={NUM}>
              1
            </span>
            <div className="c-col c-f1" style={{ gap: 8, paddingTop: 7 }}>
              <span className="c-b" id="hora-t">
                {livres.length ? 'Escolhe o horário' : nutri ? 'Vê os horários' : 'Escolhe quando'}
              </span>
              {livres.length > 0 ? (
                <>
                  <div className="c-row c-wrap" role="radiogroup" aria-labelledby="hora-t" style={{ gap: 8 }}>
                    {livres.map((h) => {
                      const on = pedido.horario === h.label
                      return (
                        <button key={h.label} type="button" className={`c-chip${on ? ' on' : ''}`} role="radio" aria-checked={on} style={{ padding: '0 13px' }} onClick={() => mudarPedido({ horario: on ? null : h.label })}>
                          {h.label}
                        </button>
                      )
                    })}
                  </div>
                  <span className="c-xs c-mute" style={{ marginTop: -2 }}>
                    {lotadas.length ? `${lotadas.map((h) => h.label).join(' e ')} tá lotada · turma de até 4` : 'Turma de até 4'}
                  </span>
                </>
              ) : (
                <span className="c-sm c-mute">{p.horarios}</span>
              )}
            </div>
          </li>
          <li className="c-row" style={{ alignItems: 'flex-start', gap: 12, position: 'relative', paddingBottom: 8 }}>
            <i aria-hidden="true" style={LINHA} />
            <span className="c-num" style={NUM}>
              2
            </span>
            <div className="c-col c-f1" style={{ gap: 8, paddingTop: 7 }}>
              <span className="c-b">Pede no WhatsApp</span>
              {conta && (
                <div className="c-row" style={{ gap: 10, margin: '-6px 0 -4px' }}>
                  <span className="c-sm c-f1" id="contar-t">
                    {conta.label}
                  </span>
                  <button type="button" className={`c-sw${pedido.contar ? ' on' : ''}`} aria-pressed={pedido.contar} aria-labelledby="contar-t" onClick={() => mudarPedido({ contar: !pedido.contar })} />
                </div>
              )}
              <p className="c-sm" style={{ padding: '9px 12px', borderRadius: '16px 16px 16px 4px', background: 'var(--c-card2)', lineHeight: 1.4 }}>
                {msg.partes.map((x, i) =>
                  x.forte ? (
                    <b key={i} className="c-tsel">
                      {x.t}
                    </b>
                  ) : (
                    <span key={i}>{x.t}</span>
                  ),
                )}
              </p>
            </div>
          </li>
          <li className="c-row" style={{ alignItems: 'flex-start', gap: 12 }}>
            <span className="c-num" style={NUM}>
              3
            </span>
            <div className="c-col c-f1" style={{ gap: 4, paddingTop: 7 }}>
              {nutri ? (
                <>
                  <span className="c-b">Combina direto com {ela ? 'ela' : 'ele'}</span>
                  <span className="c-sm c-mute">Consulta, valor e retorno são com {ela ? 'ela' : 'ele'}. O app não mostra preço nem tem cupom com nutricionista.</span>
                </>
              ) : (
                <>
                  <span className="c-b">Paga direto a {ela ? 'ela' : 'ele'}</span>
                  <span className="c-sm c-mute">{p.preco}</span>
                  {p.aceitaVale && (
                    <span className="c-sm" style={{ marginTop: 4, lineHeight: 1.42 }}>
                      <b className="c-row" style={{ display: 'inline-flex', gap: 6, verticalAlign: 'top' }}>
                        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1 }}>
                          <rect x="3" y="6" width="18" height="12" rx="2.5" />
                          <path d="M3 10h18M7 14.5h4" />
                        </svg>
                        Aceita Vale TB3:
                      </b>{' '}
                      na 1ª aula, a TB3 paga R$ 30 e {ela ? 'ela' : 'ele'} recebe o valor cheio.
                    </span>
                  )}
                  {vale && (
                    <button type="button" className="c-row c-sm" onClick={() => setQrGrande('vale')} style={{ gap: 10, marginTop: 6, padding: '8px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', border: 'var(--c-bw) dashed var(--c-line2)', color: 'var(--c-text)', cursor: 'pointer', textAlign: 'left', minHeight: 44 }}>
                      <span className="c-f1">
                        Seu Vale: <b className="c-tn">{vale.codigo}</b> · {(vale.valor ?? 'R$ 30').replace(' ', '\u00a0')}
                      </span>
                      <span className="c-lk">Mostrar QR</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </li>
        </ol>
        <button type="button" className="c-btn" onClick={whats}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 20.5l1.6-4.3A8.5 8.5 0 1 1 8 19.2z" />
            <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z" />
          </svg>
          Falar no WhatsApp
        </button>
      </section>

      {/* avaliações: só de quem fez aula pelo app (nutricionista não recebe nota) */}
      {!nutri && (
      <div className="c-sec" style={{ alignItems: 'flex-end' }}>
        <div className="c-col" style={{ gap: 2 }}>
          <h2 className="c-st">Avaliações</h2>
          <span className="c-xs c-mute">Só avalia quem fez aula pelo app</span>
        </div>
        {nota && avs.length > 0 && (
          <button type="button" className="c-lk" style={{ gap: 5 }} onClick={() => setTodas(true)}>
            <Estrela size={13} />
            {notaBR(nota)} · ver as {p.avaliacoes}
          </button>
        )}
      </div>
      )}
      {nutri ? null : avs.length > 0 ? (
        <div className="c-g2" style={{ alignItems: 'stretch' }}>
          {avs.slice(0, 2).map((a) => (
            <article key={a.personId} className="c-card" style={{ padding: 12, gap: 8 }}>
              <div className="c-row" style={{ gap: 8 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="c-av s" src={a.pessoa!.foto} alt={a.pessoa!.nome} />
                <span className="c-col c-f1">
                  <b className="c-sm">{a.pessoa!.nome}</b>
                  <span className="c-xs c-mute">{a.contexto}</span>
                </span>
              </div>
              {estrelas(a.estrelas)}
              <p className="c-sm">“{a.texto}”</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="c-sm c-mute" style={{ padding: '0 4px', marginTop: -6 }}>
          Ainda sem avaliação de quem marcou pelo app.{daAula(p) ? ' A primeira aula aberta já conta.' : ''}
        </p>
      )}

      {/* aviso fixo */}
      <div className="c-row" style={{ gap: 10, alignItems: 'flex-start', padding: '0 2px' }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ flex: 'none', marginTop: 1, color: 'var(--c-mute)' }}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 7.5v.1" />
        </svg>
        <p className="c-xs c-mute" style={{ lineHeight: 1.45 }}>
          {nutri ? `Consulta é direto com ${ela ? 'ela' : 'ele'}.` : `Aula paga é direto com ${ela ? 'ela' : 'ele'}.`} Roger e Ana são sócios da TB3. A TB3 cobra uma taxa fixa mensal dos profissionais listados e não cobra por indicação.
        </p>
      </div>

      <MandarSheet open={mandar} onClose={() => setMandar(false)} eyebrow={`Profissional · ${p.profissao}`} titulo={p.nome} texto={`${p.nome}, ${p.profissao.toLowerCase()} com registro verificado (${p.registro}). ${p.horarios}.${p.aulaAberta ? ` ${p.aulaAberta.texto}.` : ''}`} foto={p.foto} link={R.profissional(p.id)} />

      <MapaSheet p={p} open={mapa} onClose={() => setMapa(false)} />

      <Sheet open={todas} onClose={() => setTodas(false)} eyebrow={`${notaBR(nota ?? 0)} de 5 · ${p.avaliacoes} avaliações`} title={`Avaliações ${ela ? 'da' : 'do'} ${nome}`}>
        <p className="c-xs c-mute">Só avalia quem fez aula pelo app. Mostrando as {avs.length} mais recentes.</p>
        {avs.map((a) => (
          <article key={a.personId} className="c-card" style={{ padding: 12, gap: 6 }}>
            <div className="c-row" style={{ gap: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="c-av s" src={a.pessoa!.foto} alt="" />
              <span className="c-col c-f1">
                <b className="c-sm">{a.pessoa!.nome}</b>
                <span className="c-xs c-mute">{a.contexto}</span>
              </span>
              {estrelas(a.estrelas)}
            </div>
            <p className="c-sm">“{a.texto}”</p>
          </article>
        ))}
      </Sheet>

      <Sheet
        open={!!qrGrande}
        onClose={() => setQrGrande(null)}
        eyebrow={qrGrande === 'vale' ? 'Vale TB3 · R$ 30 na 1ª aula' : 'Aula aberta · prêmio do passe'}
        title={qrGrande === 'vale' ? vale?.codigo : aula?.codigo}
        footer={
          <button type="button" className="c-btn sec in" onClick={() => copiar((qrGrande === 'vale' ? vale?.codigo : aula?.codigo) ?? '')}>
            Copiar código
          </button>
        }
      >
        <div className="c-col c-ctr" style={{ gap: 10 }}>
          <div style={{ padding: 14, borderRadius: 18, background: 'var(--c-on-photo)' }}>
            <QR value={(qrGrande === 'vale' ? vale?.qr : aula?.qr) ?? ''} size={220} margin={1} radius={0} label={`QR do código ${(qrGrande === 'vale' ? vale?.codigo : aula?.codigo) ?? ''}`} />
          </div>
          <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
            {ela ? 'Ela' : 'Ele'} lê o QR e recebe só seu nome e o código. Uso único.
          </p>
        </div>
      </Sheet>
    </Screen>
  )
}

function MapaSheet({ p, open, onClose }: { p: Professional; open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const place = p.placeId ? db.places.find((x) => x.id === p.placeId) : undefined
  if (!place) return null
  const [lat, lng] = place.pos
  const d = 0.006
  const bbox = `${lng - d},${lat - d * 0.7},${lng + d},${lat + d * 0.7}`
  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`
  const geo = `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(place.nome)})`
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={`${place.bairro} · ${place.cidade}`}
      title={place.nome}
      footer={
        <div className="c-col" style={{ gap: 8 }}>
          <a className="c-btn" href={geo}>
            Como chegar
          </a>
          <a className="c-btn sec in" href={osm} target="_blank" rel="noopener noreferrer">
            Abrir no OpenStreetMap
          </a>
        </div>
      }
    >
      {open && <iframe title={`Mapa: ${place.nome}`} src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`} style={{ width: '100%', height: 260, border: 0, borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }} loading="lazy" />}
      <p className="c-xs c-mute">Mapa © colaboradores do OpenStreetMap.</p>
      <p className="c-sm">{place.descricao}</p>
      {place.horarios && <p className="c-xs c-mute">{place.horarios}</p>}
    </Sheet>
  )
}
