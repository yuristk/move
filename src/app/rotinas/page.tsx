'use client'
// CRotinas · as rotinas guiadas (sempre com responsável com CREF e registro verificado): a sua rotina
// (trilha de fases e os treinos da semana), o treino de hoje (intervalos, quem vai, fazer com o grupo
// ou sozinho com áudio guiado → player de passos com cronômetro), o seu plano (dias e lembrete, com
// prévia e voltar ao sugerido) e as outras rotinas (filtro e detalhes). ?rotina=<id> abre os detalhes.
import Link from 'next/link'
import { Suspense, useEffect, useState, type CSSProperties } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { BackButton, Screen, ScreenSkeleton, XPTag, useModoJogo, useToast } from '@/components'
import { useDB, useMe } from '@/lib/store'
import * as S from '@/lib/selectors'
import { diaBR, diaSemana, rsvp } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Routine } from '@/lib/types'
import {
  ALTURA_BLOCO,
  DIAS_PLANO,
  FALA_BLOCO,
  FILTROS_ROTINA,
  NOME_MOD,
  POS_FOTO_ROTINA,
  TOM_BLOCO,
  blocosFalados,
  curtoDoDia,
  deQuemEhASessao,
  diaDoProximo,
  diaIdDe,
  etiquetaDa,
  fraseDa,
  horaBonita,
  legendaDo,
  linkPlayer,
  listaDias,
  nomes,
  ordenarDias,
  outrasRotinas,
  passosDo,
  profDa,
  quemFazDa,
  resumoCurto,
  rotinaAtual,
  sessaoDoGrupo,
  somarHora,
  trilhaDa,
  xpDaMissao,
  type FiltroRotina,
  type RotinaAtual,
} from './_lib/rotinas'
import { RotinaSheet } from './_components/RotinaSheet'
import { FotoPro } from '@/app/profissionais/_components/FotoPro'
import { Escudo, FonesIco, GrupoIco, PoolArte } from './_components/icones'
import { dele, g, gEu } from '@/lib/pessoa'

export default function RotinasPage() {
  return (
    <Suspense fallback={<ScreenSkeleton nav="dicas" header="interna" padTop={36} cards={[330, 420, 380, 220]} />}>
      <Rotinas />
    </Suspense>
  )
}

function Rotinas() {
  const { db, ready } = useDB()
  const params = useSearchParams()
  const pedida = params?.get('rotina') ?? null
  const [aberta, setAberta] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<FiltroRotina>('todas')

  useEffect(() => {
    if (ready && pedida && db.routines.some((r) => r.id === pedida)) setAberta(pedida)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pedida])

  const atual = rotinaAtual(db)
  const outras = outrasRotinas(db, filtro)

  if (!ready) return <ScreenSkeleton nav="dicas" header="interna" padTop={36} cards={[330, 420, 380, 220]} />

  return (
    <Screen nav="dicas" padTop={36}>
      {/* cabeçalho: volta pras Dicas */}
      <div className="c-hd">
        <BackButton href={R.dicas} label="Voltar pras Dicas" />
        <h1 className="c-d c-h1">Rotinas de treino</h1>
      </div>

      {atual ? (
        <>
          <SuaRotina a={atual} onDetalhes={() => setAberta(atual.rotina.id)} />
          <TreinoDeHoje a={atual} />
          <SeuPlano a={atual} />
        </>
      ) : (
        <section className="c-card" aria-labelledby="sem-rotina-t" style={{ gap: 8 }}>
          <span className="c-lbl">Sua rotina</span>
          <h2 className="c-d c-h2" id="sem-rotina-t">
            Escolhe uma rotina pra começar
          </h2>
          <p className="c-sm c-mute">Todas têm responsável com registro verificado. O treino de cada dia toca no seu fone: “agora corre, 3 min!”.</p>
        </section>
      )}

      {/* outras rotinas: filtro e cartões que rolam de lado (natação pra iniciante entre elas) */}
      <div className="c-sec">
        <h2 className="c-st" style={{ flex: 'none' }}>
          {atual ? 'Outras rotinas' : 'Rotinas'}
        </h2>
        <span className="c-xs c-mute" style={{ textAlign: 'right' }}>
          responsável com registro verificado
        </span>
      </div>
      <div className="c-row" role="group" aria-label="Filtrar rotinas" data-bleed="" style={{ gap: 8, marginRight: -18, paddingRight: 18, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {FILTROS_ROTINA.map((f) => (
          <button key={f.id} type="button" className={`c-chip${filtro === f.id ? ' on' : ''}`} aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
            {f.nome}
          </button>
        ))}
      </div>
      {outras.length ? (
        <div className="c-row" data-bleed="" style={{ gap: 10, marginRight: -18, paddingRight: 18, overflowX: 'auto', scrollbarWidth: 'none', alignItems: 'stretch' }}>
          {outras.map((r) => (
            <CartaoRotina key={r.id} r={r} onAbrir={() => setAberta(r.id)} />
          ))}
        </div>
      ) : (
        <p className="c-sm c-mute" style={{ padding: '0 4px' }}>
          {filtro === 'todas' ? 'Você já tá na única rotina daqui.' : `A rotina ${FILTROS_ROTINA.find((f) => f.id === filtro)?.nome.toLowerCase()} é a que você tá fazendo.`}{' '}
          <button type="button" className="c-lk" style={{ display: 'inline-flex', minHeight: 0, padding: 0 }} onClick={() => setFiltro('todas')}>
            Ver todas
          </button>
        </p>
      )}

      {/* aviso de segurança e de quem responde pelas rotinas (CONFEF e aviso de risco da natação) */}
      <div className="c-row" style={{ gap: 12, alignItems: 'flex-start', padding: '0 2px' }}>
        <span className="c-lico g" style={{ width: 36, height: 36 }}>
          <Escudo />
        </span>
        <p className="c-xs c-mute c-f1" style={{ lineHeight: 1.5 }}>
          Natação: aula só em piscina com guarda-vidas. Avise o professor se você não sabe nadar. Sentiu dor ou mal-estar, pare e procure um profissional.
        </p>
      </div>

      <RotinaSheet id={aberta} onClose={() => setAberta(null)} />
    </Screen>
  )
}

// ───────────────────────────── 1. sua rotina ─────────────────────────────
function SuaRotina({ a, onDetalhes }: { a: RotinaAtual; onDetalhes: () => void }) {
  const { db } = useDB()
  const me = useMe()
  const r = a.rotina
  const trilha = trilhaDa(r, a.semana)
  const n = r.semanas
  const verificado = r.responsavel.profissionalId ? db.professionals.find((p) => p.id === r.responsavel.profissionalId) : undefined
  const ariaTrilha = `Trilha da rotina em ${r.fases.length} fases. ${r.fases
    .map((f, i) => {
      const nome = i === r.fases.length - 1 && /km$/.test(f.nome) ? `os ${f.nome}` : f.nome.toLowerCase()
      const sem = f.semanas.length > 1 ? `semanas ${f.semanas[0]} ${f.semanas.length === 2 ? 'e' : 'a'} ${f.semanas[f.semanas.length - 1]}` : `semana ${f.semanas[0]}`
      const fim = f.semanas[f.semanas.length - 1] < a.semana ? ': feitas' : f.semanas.includes(a.semana) ? `: você está na semana ${a.semana}` : ''
      return `Fase ${i + 1}, ${nome}, ${sem}${fim}`
    })
    .join('. ')}`
  const treinos = a.treinosDaSemana.length || r.vezesSemana
  const prox = diaDoProximo(db, r)
  const linhas = Array.from({ length: treinos }, (_, i) => {
    const f = a.feitos.find((x) => x.n === i + 1) ?? a.feitos[i]
    if (f) return { tipo: f.emGrupo ? ('grupo' as const) : ('sozinho' as const), f }
    const proxN = a.proximo?.n ?? a.feitos.length + 1
    return { tipo: i + 1 === proxN ? ('proximo' as const) : ('depois' as const), f: null, n: i + 1 }
  })
  const ariaSemana = linhas
    .map((l, i) => {
      if (l.f) return `Treino ${i + 1} feito ${l.f.dia ? `na ${DIAS_PLANO.find((d) => d.curto === l.f!.dia)?.nome.toLowerCase() ?? l.f.dia}` : ''}, ${l.tipo === 'grupo' ? (l.f.com.length ? `com ${nomes(l.f.com)}` : 'em grupo') : gEu(db, 'sozinho', 'sozinha')}`
      if (l.tipo === 'proximo') return `Treino ${i + 1} é ${prox.hoje ? 'hoje' : prox.nome}`
      return `Treino ${i + 1} ainda vem`
    })
    .join('. ')
  return (
    <section className="c-card ph" aria-labelledby="rotina-t">
      <div className="c-photo" style={{ minHeight: 140, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, padding: '10px 12px 11px 16px', color: '#FFFFFF' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.foto} alt={r.id === 'caminhada-aos-5km' ? 'Três pessoas correndo ao amanhecer, em silhueta' : `Foto da rotina ${r.titulo}`} style={{ objectPosition: POS_FOTO_ROTINA[r.foto] ?? '50% 40%' }} />
        <div className="c-row c-sb" style={{ marginLeft: -4 }}>
          <span className="c-tag ov">Sua rotina</span>
          <button type="button" className="c-tag ov" onClick={onDetalhes} aria-label={`Ver os detalhes da rotina: ${r.resumo}`} style={{ gap: 6, border: 0, cursor: 'pointer' }}>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="5" width="16" height="15" rx="2" />
              <path d="M8 3v4M16 3v4M4 10h16" />
            </svg>
            {r.resumo}
          </button>
        </div>
        <div className="c-col" style={{ gap: 4 }}>
          <h2 className="c-d c-h1" id="rotina-t">
            {r.titulo}
          </h2>
          <span className="c-xs">
            Responsável:{' '}
            {verificado ? (
              <Link href={R.profissional(verificado.id)} style={{ color: 'inherit', textDecoration: 'none' }}>
                <b>{r.responsavel.nome}</b>
              </Link>
            ) : (
              <b>{r.responsavel.nome}</b>
            )}
            , {r.responsavel.cref}
          </span>
          <span className="c-row c-xs" style={{ gap: 5 }}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24">
              <path d="M12 2.5l8 3v6.2c0 4.8-3.4 8.6-8 9.8-4.6-1.2-8-5-8-9.8V5.5z" fill="currentColor" />
              <path d="M8.6 12.2l2.4 2.4 4.5-5" fill="none" stroke="#000000" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <b>Registro verificado</b>
          </span>
        </div>
      </div>

      <div className="c-col" style={{ padding: '12px 16px 16px', gap: 12 }}>
        <div className="c-row c-sb" style={{ alignItems: 'flex-end' }}>
          <span className="c-row" style={{ gap: 6, alignItems: 'baseline' }}>
            <span className="c-d c-h3 c-mute">Semana</span>
            <span className="c-num" style={{ fontSize: 'calc(46px * var(--c-dz) * var(--c-fs))' }}>
              {a.semana}
            </span>
            <span className="c-d c-h3 c-mute">de {n}</span>
          </span>
          <span className="c-col" style={{ alignItems: 'flex-end', gap: 3, textAlign: 'right' }}>
            <span className="c-lbl">
              Fase {a.fase} de {a.fases}
            </span>
            <span className="c-sm c-b">{a.faseNome}</span>
          </span>
        </div>

        {/* trilha: semanas em fases; você (foto) na semana atual; bandeira na última. Feito = neutro */}
        <div className="c-col" role="img" aria-label={ariaTrilha} style={{ gap: 6 }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, alignItems: 'center', justifyItems: 'center', height: 42 }}>
            {r.fases.map((f) => {
              const de = f.semanas[0]
              const ate = f.semanas[f.semanas.length - 1]
              const feita = ate < a.semana
              const agora = f.semanas.includes(a.semana)
              const pct = agora ? Math.round(((a.semana - de + 0.5) / f.semanas.length) * 100) : 0
              const bg = feita ? 'color-mix(in srgb, var(--c-text) 60%, transparent)' : agora ? `linear-gradient(90deg, color-mix(in srgb, var(--c-text) 60%, transparent) 0 ${pct}%, var(--c-card2) ${pct}% 100%)` : 'var(--c-card2)'
              return <i key={f.nome} style={{ gridColumn: `${de} / ${ate + 1}`, gridRow: 1, justifySelf: 'stretch', height: 8, margin: '0 2px', borderRadius: 4, background: bg }} />
            })}
            {trilha.map((t) =>
              t.estado === 'agora' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={t.s} className="c-av me" src={me.foto} alt="" style={{ gridColumn: t.s, gridRow: 1, width: 42, height: 42, borderWidth: 3, boxShadow: '0 0 0 3px var(--c-card)', position: 'relative' }} />
              ) : t.estado === 'feita' ? (
                <span key={t.s} style={{ gridColumn: t.s, gridRow: 1, width: 26, height: 26, borderRadius: '50%', background: 'var(--c-text)', color: 'var(--c-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
              ) : t.meta ? (
                <span key={t.s} style={{ gridColumn: t.s, gridRow: 1, width: 30, height: 30, borderRadius: '50%', background: 'var(--c-card)', border: '2px solid var(--c-text)', color: 'var(--c-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 21V4" />
                    <path d="M6 4h11l-2.5 4L17 12H6" />
                  </svg>
                </span>
              ) : (
                <span key={t.s} className="c-tn" style={{ gridColumn: t.s, gridRow: 1, width: 24, height: 24, borderRadius: '50%', background: 'var(--c-card)', border: '2px solid var(--c-line2)', color: 'var(--c-mute)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '600 calc(12px * var(--c-fs))/1 var(--c-font)', position: 'relative' }}>
                  {t.s}
                </span>
              ),
            )}
          </div>
          <div className="c-xs" style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, textAlign: 'center', lineHeight: 1.25 }}>
            {r.fases.map((f, i) => {
              const forte = f.semanas.includes(a.semana) || i === r.fases.length - 1
              return (
                <span key={f.nome} className={forte ? 'c-b' : 'c-mute'} style={{ gridColumn: `${f.semanas[0]} / ${f.semanas[f.semanas.length - 1] + 1}` }}>
                  {f.nome}
                </span>
              )
            })}
          </div>
        </div>

        <hr className="c-hr" />

        {/* treinos desta semana: grupo e sozinho com cor e com texto */}
        <div className="c-col" style={{ gap: 7 }}>
          <div className="c-row c-sb">
            <span className="c-sm c-b">Treinos desta semana</span>
            <span className="c-xs c-mute">
              <b style={{ color: 'var(--c-text)' }}>
                {a.feitos.length} de {treinos}
              </b>{' '}
              {a.feitos.length === 1 ? 'feito' : 'feitos'}
            </span>
          </div>
          <div className="c-steps" role="img" aria-label={ariaSemana}>
            {linhas.map((l, i) => (
              <i key={i} className={l.tipo === 'sozinho' ? 's' : l.tipo === 'proximo' ? 'nx' : undefined} style={l.tipo === 'depois' ? { background: 'var(--c-card2)' } : undefined} />
            ))}
          </div>
          <div className="c-xs" style={{ display: 'grid', gridTemplateColumns: `repeat(${treinos}, minmax(0, 1fr))`, gap: 6, alignItems: 'center' }}>
            {linhas.map((l, i) => (
              <span key={i} className="c-row c-wrap" style={{ gap: '2px 5px' }}>
                {l.f ? (
                  <>
                    <b>{l.f.dia || `Treino ${i + 1}`}</b>
                    {l.tipo === 'grupo' ? (
                      <span className="c-row" style={{ gap: 4 }}>
                        {l.f.com.length > 0 && (
                          <span className="c-stk">
                            {l.f.com.slice(0, 3).map((p) => (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img key={p.id} className="c-av xs g" src={p.foto} alt="" />
                            ))}
                          </span>
                        )}
                        <span className="c-tg c-b">junto</span>
                      </span>
                    ) : (
                      <span className="c-ts c-b">{gEu(db, 'sozinho', 'sozinha')}</span>
                    )}
                  </>
                ) : l.tipo === 'proximo' ? (
                  <>
                    <b>{prox.hoje ? 'Hoje' : curtoDoDia(diaIdDe(diaSemana(prox.dia)))}</b>
                    <span className="c-mute">treino {i + 1}</span>
                  </>
                ) : (
                  <span className="c-mute">treino {i + 1}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ───────────────────────────── 2. treino de hoje ─────────────────────────────
function TreinoDeHoje({ a }: { a: RotinaAtual }) {
  const { db, update } = useDB()
  const toast = useToast()
  const router = useRouter()
  const r = a.rotina
  const t = a.proximo
  const prox = diaDoProximo(db, r)
  const grupo = sessaoDoGrupo(db, r)
  const prev = S.previsaoXP(db, grupo?.hoje ? grupo.session.id : null, !grupo?.hoje)

  if (!t) {
    return (
      <section className="c-card hi" aria-labelledby="hoje-t" style={{ gap: 10 }}>
        <h2 className="c-d c-h2" id="hoje-t">
          {a.terminou ? 'Rotina completa!' : 'Semana fechada'}
        </h2>
        <p className="c-sm c-mute">{a.terminou ? `Você fez as ${r.semanas} semanas de ${r.titulo}. O Thiago montou o próximo passo pra você.` : 'Os treinos da semana estão feitos. A próxima semana abre na segunda.'}</p>
        <Link className="c-btn" href={`${R.rotinas}?rotina=dos-5-aos-10`}>
          Ver o próximo passo
        </Link>
      </section>
    )
  }

  const passos = passosDo(t)
  const legenda = legendaDo(t)
  const principal = passos.find((p) => p.tipo !== 'aquece') ?? passos[0]
  const criador = grupo ? S.pessoa(db, grupo.session.criadorId) : null
  const meta = grupo?.session.metaKm ? `nos ${grupo.session.metaKm} km ${dele(criador)}` : `no treino ${dele(criador)}`
  const vaoTexto = grupo ? `${nomes(grupo.quem)} ${grupo.quem.length === 1 ? 'vai' : 'vão'} ${grupo.quando}` : ''

  const vouComOGrupo = () => {
    if (!grupo) return
    update((d) => void rsvp(d, grupo.session.id, 'vou'))
    toast(
      <>
        Confirmado: <b>{grupo.quando}</b> com {nomes(grupo.quem)}. A rotina toca no seu fone.
      </>,
      { action: { label: 'Agenda', onClick: () => router.push(R.agenda) } },
    )
  }

  return (
    <section className="c-card hi" aria-labelledby="hoje-t">
      <div className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <div className="c-col c-f1" style={{ gap: 3 }}>
          <div className="c-row" style={{ gap: 8 }}>
            <h2 className="c-d c-h2" id="hoje-t">
              Treino {t.n}
            </h2>
            <span className={`c-tag${prox.hoje ? ' g' : ''}`}>{prox.label}</span>
          </div>
          <span className="c-sm c-mute">{t.titulo}</span>
        </div>
        <span className="c-num" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
          {t.totalMin}
          <span className="c-sm c-mute" style={{ fontFamily: 'var(--c-font)', fontWeight: 500, letterSpacing: 0 }}>
            {' '}
            min
          </span>
        </span>
      </div>

      <div className="c-col" style={{ gap: 8 }}>
        <div role="img" aria-label={blocosFalados(t)} style={{ display: 'flex', gap: 3, height: 34, alignItems: 'flex-end' }}>
          {passos.map((p) => (
            <i key={p.i} style={{ flex: p.min, height: ALTURA_BLOCO[p.tipo], borderRadius: ALTURA_BLOCO[p.tipo] > 30 ? 5 : 4, background: `color-mix(in srgb, var(--c-text) ${TOM_BLOCO[p.tipo]}%, transparent)` }} />
          ))}
        </div>
        <div className="c-legend">
          {legenda.map((l) => (
            <span key={l.tipo}>
              <i className="c-dot" style={{ borderRadius: 3, background: `color-mix(in srgb, var(--c-text) ${TOM_BLOCO[l.tipo]}%, transparent)` }} />
              {l.texto}
            </span>
          ))}
        </div>
      </div>

      {grupo ? (
        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-stk">
            {grupo.quem.slice(0, 3).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} className="c-av s g" src={p.foto} alt={p.nome} />
            ))}
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-sm c-b">{vaoTexto}</span>
            <span className="c-xs c-mute">{grupo.lugar}</span>
          </span>
          <XPTag xp={prev.total} />
        </div>
      ) : (
        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-sm c-b">Ninguém do grupo marcou {NOME_MOD[r.modalidade]} por agora</span>
            <span className="c-xs c-mute">Faz no seu ritmo ou chama a galera na agenda</span>
          </span>
          <XPTag xp={prev.total} />
        </div>
      )}

      {/* como funciona: uma sessão, duas rotinas (cada um ouve a sua no fone) */}
      {grupo && (
        <div className="c-row" style={{ gap: 10, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', alignItems: 'flex-start' }}>
          <span className="c-lico" style={{ width: 36, height: 36, flex: 'none' }}>
            <FonesIco size={18} />
          </span>
          <p className="c-xs c-f1" style={{ lineHeight: 1.45 }}>
            <b className="c-sm">Uma sessão, duas rotinas.</b>{' '}
            <span className="c-mute">
              No seu fone: “{FALA_BLOCO[principal.tipo]}, {principal.min} min!”.{criador && criador.id !== db.meId ? ` ${g(criador, 'O', 'A')} ${criador.nome} segue ${meta}, e o treino conta pra todo mundo.` : ' Cada um no seu ritmo, e o treino conta pra todo mundo.'}
            </span>
          </p>
        </div>
      )}

      {grupo?.hoje ? (
        <Link className="c-btn xl" href={`${R.treinar}?sala=${encodeURIComponent(grupo.session.id)}`}>
          <GrupoIco size={26} />
          Fazer com o grupo
        </Link>
      ) : grupo && !grupo.euVou ? (
        <button type="button" className="c-btn xl" onClick={vouComOGrupo} aria-label={`Fazer com o grupo: confirmar presença ${grupo.quando}`}>
          <GrupoIco size={26} />
          Fazer com o grupo
        </button>
      ) : (
        <Link className="c-btn xl" href={R.agenda} aria-label={grupo ? `Fazer com o grupo: você já confirmou ${grupo.quando}. Ver na agenda` : 'Fazer com o grupo: marcar um treino na agenda'}>
          <GrupoIco size={26} />
          {grupo ? 'Ver na agenda' : 'Marcar com o grupo'}
        </Link>
      )}
      <Link className="c-btn sec in" href={linkPlayer(r.id, t.semana, t.n)} style={{ gap: 8 }}>
        <FonesIco size={20} solo />
        {`${gEu(db, 'Sozinho', 'Sozinha')} com áudio guiado`}
      </Link>
    </section>
  )
}

// ───────────────────────────── 3. seu plano ─────────────────────────────
function SeuPlano({ a }: { a: RotinaAtual }) {
  const { db, update } = useDB()
  const toast = useToast()
  const r = a.rotina
  const lem = db.settings.lembreteRotina
  const dias = ordenarDias(r.dias.length ? r.dias : r.diasSugeridos)
  const grupo = sessaoDoGrupo(db, r)
  const diaGrupo = grupo ? diaIdDe(diaSemana(diaBR(grupo.session.inicio))) : null
  const personalizado = lem.hora !== r.horaSugerida || dias.length !== r.diasSugeridos.length || r.diasSugeridos.some((d) => !dias.includes(d))
  const t = a.proximo

  const mudarDias = (id: string) => {
    const tem = dias.includes(id)
    if (tem && dias.length <= 1) {
      toast('Deixa pelo menos 1 dia no plano')
      return
    }
    update((d) => {
      const rr = d.routines.find((x) => x.id === r.id)
      if (!rr) return
      const atual = rr.dias.length ? rr.dias : [...rr.diasSugeridos]
      rr.dias = ordenarDias(tem ? atual.filter((x) => x !== id) : [...atual, id])
      d.settings.lembreteRotina = { ...d.settings.lembreteRotina, dias: [...rr.dias] }
    })
  }
  const mudarHora = (min: number) =>
    update((d) => {
      d.settings.lembreteRotina = { ...d.settings.lembreteRotina, hora: somarHora(d.settings.lembreteRotina.hora, min) }
    })
  const ligar = () => {
    update((d) => {
      d.settings.lembreteRotina = { ...d.settings.lembreteRotina, ligado: !d.settings.lembreteRotina.ligado }
    })
    toast(lem.ligado ? 'Lembrete desligado' : `Lembrete ligado: ${listaDias(dias)}, ${horaBonita(lem.hora)}`)
  }
  const voltar = () => {
    const antes = { dias: [...r.dias], lem: { ...lem, dias: [...lem.dias] } }
    update((d) => {
      const rr = d.routines.find((x) => x.id === r.id)
      if (!rr) return
      rr.dias = [...rr.diasSugeridos]
      d.settings.lembreteRotina = { ...d.settings.lembreteRotina, dias: [...rr.diasSugeridos], hora: rr.horaSugerida }
    })
    toast('Plano voltou ao sugerido', {
      undo: () =>
        update((d) => {
          const rr = d.routines.find((x) => x.id === r.id)
          if (rr) rr.dias = antes.dias
          d.settings.lembreteRotina = antes.lem
        }),
    })
  }

  const hint = grupo && diaGrupo ? `${curtoDoDia(diaGrupo)} tem ${NOME_MOD[grupo.session.modalidade]} ${deQuemEhASessao(db, grupo.session)}. Outro dia também conta.` : 'Outro dia também conta: o treino vale em qualquer dia.'
  const linhaTreino = t ? `Treino ${t.n} hoje: ${resumoCurto(t)}` : `${r.titulo}: semana fechada`
  const linhaGrupo = grupo ? `${nomes(grupo.quem)} ${grupo.quem.length === 1 ? 'vai' : 'vão'} ${grupo.hoje ? `às ${grupo.quando.replace('às ', '')}` : grupo.quando} na ${grupo.lugarCurto}.` : `${r.responsavel.nome.split(' ')[0]} montou: ${r.vezesSemana}x por semana.`
  const ariaPrevia = `Prévia do lembrete${lem.ligado ? '' : ' (desligado)'}: TB3 Move Junto, ${listaDias(dias, true)} às ${horaBonita(lem.hora)}. ${linhaTreino}. ${linhaGrupo.replace('na Praça', `na ${grupo?.lugar ?? 'Praça'}`)}`

  return (
    <section className="c-card" aria-labelledby="plano-t" style={{ paddingLeft: 14, paddingRight: 14 }}>
      <div className="c-row c-sb" style={{ minHeight: 44, margin: '-8px 0 -6px' }}>
        <h2 className="c-lbl" id="plano-t">
          Seu plano
        </h2>
        {personalizado && (
          <span className="c-custom">
            <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20h4L19 9l-4-4L4 16z" />
            </svg>
            Personalizado
          </span>
        )}
      </div>
      <div className="c-col" style={{ gap: 6 }}>
        <div className="c-row c-sb">
          <span className="c-b">Dias de treino</span>
          <span className="c-xs c-mute">{dias.length} por semana</span>
        </div>
        <div className="c-g7" role="group" aria-label="Dias da rotina" style={{ gap: 2 }}>
          {DIAS_PLANO.map((d) => {
            const on = dias.includes(d.id)
            const comGrupo = d.id === diaGrupo
            const aria = `${d.nome}${on ? ', no plano' : ''}${comGrupo && grupo ? `. Dia da ${NOME_MOD[grupo.session.modalidade]} ${deQuemEhASessao(db, grupo.session)}` : ''}`
            return (
              <button key={d.id} type="button" className={`c-opt${on ? ' on' : ''}`} aria-pressed={on} aria-label={aria} onClick={() => mudarDias(d.id)} style={{ padding: 0, minHeight: 52, flexDirection: 'column', gap: 3, fontSize: 'calc(13px * var(--c-fs))' }}>
                {d.curto}
                {comGrupo ? <GrupoMini /> : <i style={{ height: 12 }} />}
              </button>
            )
          })}
        </div>
        <p className="c-xs c-mute">{hint}</p>
      </div>

      <hr className="c-hr" />

      <div className="c-row" style={{ gap: 8 }}>
        <span className="c-col c-f1" style={{ gap: 1 }}>
          <span className="c-b">Lembrete</span>
          <span className="c-xs c-mute">nos dias do plano</span>
        </span>
        <div className="c-row" role="group" aria-label={`Horário do lembrete: ${horaBonita(lem.hora)}`} style={{ gap: 2, opacity: lem.ligado ? 1 : 0.55 }}>
          <button type="button" className="c-icobtn sm" aria-label="Lembrar 15 minutos mais cedo" onClick={() => mudarHora(-15)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 12h12" />
            </svg>
          </button>
          <b className="c-num" aria-live="polite" style={{ minWidth: 58, textAlign: 'center', fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
            {horaBonita(lem.hora)}
          </b>
          <button type="button" className="c-icobtn sm" aria-label="Lembrar 15 minutos mais tarde" onClick={() => mudarHora(15)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 12h12M12 6v12" />
            </svg>
          </button>
        </div>
        <button type="button" className={`c-sw${lem.ligado ? ' on' : ''}`} aria-pressed={lem.ligado} aria-label={lem.ligado ? 'Lembrete ligado' : 'Lembrete desligado'} onClick={ligar} />
      </div>

      {/* prévia ao vivo: é assim que o lembrete chega */}
      <div className="c-lockact" role="img" aria-label={ariaPrevia} style={{ padding: '10px 12px 11px', gap: 4, borderRadius: 18, opacity: lem.ligado ? 1 : 0.5 }}>
        <span className="c-row" style={{ gap: 8 }}>
          <span className="c-appic" aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 6 }}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 48 48" fill="none">
              <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" strokeWidth="6" strokeLinecap="round" opacity="0.3" style={{ stroke: 'var(--c-text)' }} />
              <circle cx="12" cy="34" r="6" style={{ fill: 'var(--c-grp2)' }} />
              <circle cx="24.5" cy="24" r="6" style={{ fill: 'var(--c-acc2)' }} />
              <circle cx="37" cy="13.5" r="6.5" style={{ fill: 'var(--c-text)' }} />
            </svg>
          </span>
          <span className="c-xs c-mute c-f1">
            TB3 Move Junto · {horaBonita(lem.hora)}
            {lem.ligado ? '' : ' · desligado'}
          </span>
        </span>
        <b className="c-sm">{linhaTreino}</b>
        <span className="c-xs c-mute">{linhaGrupo}</span>
      </div>

      <div className="c-row" style={{ gap: 8, margin: '-6px 0 -12px', minHeight: 44 }}>
        <span className="c-xs c-mute c-f1">
          Sugerido: {listaDias(r.diasSugeridos)}, {horaBonita(r.horaSugerida)}
        </span>
        {personalizado && (
          <button type="button" className="c-lk" onClick={voltar}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
              <path d="M3 4v5h5" />
            </svg>
            Voltar ao sugerido
          </button>
        )}
      </div>
    </section>
  )
}

function GrupoMini() {
  return (
    <svg aria-hidden="true" width="14" height="12" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <circle cx="8" cy="6" r="3" />
      <path d="M2 18c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
      <circle cx="17" cy="7" r="2.5" />
      <path d="M17 12.5c2.2.2 3.6 1.7 4 4.5" />
    </svg>
  )
}

// ───────────────────────────── 4. cartões das outras rotinas ─────────────────────────────
function CartaoRotina({ r, onAbrir }: { r: Routine; onAbrir: () => void }) {
  const { db } = useDB()
  const { completo, leve } = useModoJogo()
  const q = quemFazDa(db, r)
  const frase = fraseDa(db, r)
  const etq = etiquetaDa(r)
  // altura do desenho (204) no texto normal; cresce junto com o tamanho do texto (txt-g, txt-xg)
  const base: CSSProperties = { width: 160, height: 'calc(204px * var(--c-fs))', flex: 'none', textAlign: 'left', cursor: 'pointer', font: 'inherit' }

  if (r.categoria === 'natacao') {
    const prof = profDa(db, r)
    const missao = r.missao && (completo || leve)
    const aria = `${r.novo ? 'Novo: ' : ''}${r.titulo}, ${etq.replace('sem', 'semanas').replace('2x', '2 vezes por semana')}, ${prof.texto.replace('prof.', 'professora')} ${r.responsavel.nome}, registro verificado. ${r.aviso ?? ''}${missao ? ` ${r.missao!.replace('(+150 XP)', completo ? 'mais 150 XP' : '').trim()}` : ''}`
    return (
      <button type="button" className="c-card" onClick={onAbrir} aria-label={aria} style={{ ...base, padding: 0, gap: 0, overflow: 'hidden', color: 'var(--c-text)' }}>
        <span style={{ position: 'relative', display: 'block', height: 70, flex: 'none', width: '100%' }}>
          <PoolArte />
          {r.novo && (
            <span className="c-tag ov" style={{ position: 'absolute', top: 8, left: 8 }}>
              Novo
            </span>
          )}
        </span>
        <span className="c-col" style={{ flex: 1, gap: 5, padding: '9px 12px 12px', width: '100%' }}>
          <span className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))', lineHeight: 1 }}>
            {r.titulo}
          </span>
          <span className="c-xs c-mute">{etq}</span>
          <span className="c-row c-xs" style={{ gap: 6 }}>
            {prof.pro && <FotoPro p={prof.pro} lado={22} raio="50%" style={{ border: '1.5px solid var(--c-line2)' }} />}
            <span>
              {prof.texto} <b>{prof.nome}</b>
            </span>
          </span>
          {missao && (
            <span className="c-tag a c-mta" style={{ alignSelf: 'flex-start' }}>
              {completo && xpDaMissao(r) ? `Missão +${xpDaMissao(r)} XP` : 'Vale uma missão'}
            </span>
          )}
        </span>
      </button>
    )
  }

  const aria = `${r.titulo}: ${r.resumo}. ${frase}. ${q.texto}`
  return (
    <button type="button" className="c-photo" onClick={onAbrir} aria-label={aria} style={{ ...base, display: 'block', color: '#FFFFFF', padding: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.foto} alt="" style={{ objectPosition: POS_FOTO_ROTINA[r.foto] ?? '50% 50%' }} />
      <span className="c-tag ov" style={{ position: 'absolute', top: 8, left: 8 }}>
        {etq}
      </span>
      <span className="c-col" style={{ position: 'absolute', left: 12, right: 10, bottom: 12, gap: 4 }}>
        <span className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))', lineHeight: 1 }}>
          {r.titulo}
        </span>
        <span className="c-xs">{frase}</span>
        {q.pessoas.length > 0 && (
          <span className="c-row c-xs" style={{ gap: 6, marginTop: 2 }}>
            {q.pessoas.length > 1 ? (
              <span className="c-stk">
                {q.pessoas.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.id} className="c-av xs" src={p.foto} alt="" style={{ borderColor: '#FFFFFF' }} />
                ))}
              </span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="c-av xs" src={q.pessoas[0].foto} alt="" style={{ borderColor: '#FFFFFF' }} />
            )}
            <b>{q.texto}</b>
          </span>
        )}
      </span>
    </button>
  )
}
