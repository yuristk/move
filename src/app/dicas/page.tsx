'use client'
// CDicas · a aba Dicas: quem manda (Roger e Ana), as novas de hoje e a busca; filtros (Pra você,
// Alimentação, Treino, Sono, Receitas); a dica em destaque (a dica do dia, com vídeo); refeições
// rápidas; "Ele disse, ela disse"; a lista do filtro com salvar; rotinas pra começar; o ajuste do
// "Pra você" (temas e formato); o hábito (sequência de leitura, quiz +10, receita +15) e o atalho
// pros profissionais. Ler, salvar e aplicar valem 0 XP. ?filtro=<id> abre num filtro.
import Link from 'next/link'
import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Screen, ScreenSkeleton, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { DicasAjustes, Tip } from '@/lib/types'
import {
  CATEGORIA_LABEL,
  DICAS_PADRAO,
  FILTROS,
  MOMENTO_CURTO,
  TEMA_LABEL,
  TEMAS_DICA,
  autorDe,
  destaqueDoFiltro,
  dicasAplicadas,
  dicasDoFiltro,
  dicasSalvas,
  duracaoFalada,
  eleDisseAtual,
  fotoDa,
  leituraMin,
  nomesDe,
  quandoPublicada,
  quemFazCurto,
  quizPendente,
  receitaSugerida,
  receitasRapidas,
  receitasSalvas,
  rotinasPraComecar,
  semanaLeitura,
  type Filtro,
} from './_lib/dicas'
import { BuscaSheet } from './_components/BuscaSheet'
import { DicaLinha, ReceitaLinha } from './_components/Linhas'
import { doNutri, dosNutris, fotoNutri, nutri, osNutris } from '@/lib/pessoa'

const POS_FOTO: Record<string, string> = { '/fotos/acai.jpg': '50% 40%', '/fotos/prato4.jpg': '45% 40%', '/fotos/omelete.jpg': '55% 45%', '/fotos/prato1.jpg': '50% 45%', '/fotos/casal.jpg': '50% 18%' }
/** Miniatura das rotinas na lista (a foto que mostra o começo de cada uma). */
const MINI_ROTINA: Record<string, { src: string; pos?: string }> = { 'caminhada-aos-5km': { src: '/fotos/movimento.jpg', pos: '50% 60%' } }
const ORDEM_POR = ['sono', 'marmita', 'lanche-da-rua', 'agua', 'pos-treino', 'treino-cedo']

const chev = (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
const voltarIco = (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
)

export default function DicasPage() {
  return (
    <Suspense fallback={<ScreenSkeleton nav="dicas" padTop={34} />}>
      <Dicas />
    </Suspense>
  )
}

function Dicas() {
  const { db, update } = useDB()
  const toast = useToast()
  const busca = useSearchParams()
  const router = useRouter()
  const { completo, zen } = useModoJogo()
  const param = busca?.get('filtro') as Filtro | null
  const [filtro, setFiltro] = useState<Filtro>(param && FILTROS.some((f) => f.id === param) ? param : 'pra-voce')
  const [buscando, setBuscando] = useState(false)
  const [salvasAberta, setSalvasAberta] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const listaRef = useRef<HTMLDivElement>(null)
  const rolar = useRef(false)

  useEffect(() => {
    if (param && FILTROS.some((f) => f.id === param)) setFiltro(param)
  }, [param])
  useEffect(() => {
    if (rolar.current) {
      rolar.current = false
      listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    setVerTodas(false)
  }, [filtro])

  const roger = nutri(db, 'roger')
  const ana = nutri(db, 'ana')
  const novas = S.dicasNovasHoje(db)
  const autoresNovas = new Set(novas.flatMap((t) => (t.autorId === 'ambos' ? ['roger', 'ana'] : [t.autorId])))
  const deQuemNovas = autoresNovas.has('roger') && autoresNovas.has('ana') ? dosNutris(db) : autoresNovas.has('roger') ? doNutri(db, 'roger') : doNutri(db, 'ana')

  const destaque = filtro === 'receitas' ? null : destaqueDoFiltro(db, filtro)
  const eleDisse = eleDisseAtual(db)
  const mostraEleDisse = !!eleDisse && (filtro === 'pra-voce' || filtro === 'alimentacao' || filtro === 'treino')
  const lista = dicasDoFiltro(db, filtro).filter((t) => t.id !== destaque?.id && !(mostraEleDisse && t.id === eleDisse?.id))
  const rapidas = receitasRapidas(db)
  const mostraRapidas = filtro === 'pra-voce' || filtro === 'alimentacao'
  const prefs = db.settings.dicas
  const salvas = dicasSalvas(db).length + receitasSalvas(db).length
  const nFiltro = FILTROS.find((f) => f.id === filtro)!.nome

  const escolher = (f: Filtro, rolarAte = false) => {
    rolar.current = rolarAte
    setFiltro(f)
    // o filtro fica no endereço: recarregar ou voltar de uma dica cai no mesmo filtro
    router.replace(f === 'pra-voce' ? R.dicas : `${R.dicas}?filtro=${f}`, { scroll: false })
  }

  const mudarPrefs = (fn: (p: DicasAjustes) => void) =>
    update((d) => {
      fn(d.settings.dicas)
    })

  // ── lista do filtro (Pra você: depois do "Ele disse"; nos outros: logo depois do destaque)
  const LIMITE = 4
  const listaSecao = (
    <div ref={listaRef} className="c-col" style={{ gap: 'var(--c-gap)', scrollMarginTop: 16 }}>
      <div className="c-sec">
        <h2 className="c-st">{filtro === 'receitas' ? 'Todas as receitas' : nFiltro}</h2>
        <button type="button" className="c-lk" onClick={() => setSalvasAberta(true)} aria-label={`Ver o que você salvou: ${salvas}`} style={{ gap: 6 }}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M6 3h12v18l-6-4.5L6 21z" />
          </svg>
          Salvas · {salvas}
        </button>
      </div>
      {filtro === 'receitas' ? (
        <section className="c-list" aria-label={`Receitas ${dosNutris(db)}`}>
          {rapidas.map((r) => (
            <ReceitaLinha key={r.id} r={r} />
          ))}
        </section>
      ) : lista.length ? (
        <section className="c-list" aria-label={`Dicas: ${nFiltro}`}>
          {(verTodas ? lista : lista.slice(0, LIMITE)).map((t) => (
            <DicaLinha key={t.id} t={t} />
          ))}
          {lista.length > LIMITE && (
            <button type="button" className="c-li c-lk" onClick={() => setVerTodas((x) => !x)} style={{ justifyContent: 'center', border: 0, background: 'transparent', cursor: 'pointer' }}>
              {verTodas ? 'Mostrar menos' : `Ver as ${lista.length} dicas`}
            </button>
          )}
        </section>
      ) : (
        <p className="c-sm c-mute" style={{ padding: '0 4px' }}>
          {filtro === 'pra-voce' ? 'Nada novo pros seus temas agora. Põe mais um tema aqui embaixo.' : `Ainda não tem dica desse tema. ${osNutris(db, true)} soltam uma nova a cada treino.`}
        </p>
      )}
    </div>
  )

  // refeições rápidas (no Pra você com o formato "Receita", elas sobem pro topo)
  const rapidasPrimeiro = filtro === 'pra-voce' && prefs.formato === 'receita'
  const rapidasSecao = mostraRapidas ? (
    <>
      <div className="c-sec">
        <h2 className="c-st">Refeições rápidas</h2>
        <button type="button" className="c-lk" aria-label="Ver todas as receitas" onClick={() => escolher('receitas', true)}>
          Ver todas
        </button>
      </div>
      <div className="c-row" style={{ gap: 10, marginRight: -18, paddingRight: 18, overflowX: 'auto', scrollbarWidth: 'none', alignItems: 'stretch' }}>
        {rapidas.map((r) => (
          <Link key={r.id} className="c-photo" href={R.receita(r.id)} aria-label={`${r.titulo}, ${MOMENTO_CURTO[r.momento]}, ${r.minutos} minutos`} style={{ width: 148, height: 132, display: 'block', color: '#FFFFFF' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.foto} alt={r.fotoAlt} style={{ objectPosition: POS_FOTO[r.foto] ?? '50% 45%' }} />
            <span className="c-tag ov c-tn" style={{ position: 'absolute', top: 8, left: 8, gap: 5 }}>
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {r.minutos} min
            </span>
            <span className="c-col" style={{ position: 'absolute', left: 12, right: 10, bottom: 10, gap: 3 }}>
              <span className="c-d" style={{ fontSize: 'calc(21px * var(--c-dz) * var(--c-fs))', lineHeight: 1 }}>
                {r.titulo}
              </span>
              <span className="c-xs">{MOMENTO_CURTO[r.momento]}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  ) : null

  return (
    <Screen nav="dicas" padTop={34}>
      {/* cabeçalho: quem manda as dicas, quantas novas hoje e a busca */}
      <div className="c-row" style={{ gap: 12 }}>
        <span className="c-stk" style={{ flex: 'none' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av m" src={fotoNutri(db, 'roger')} alt={`${roger.nome}, nutricionista`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av m" src={fotoNutri(db, 'ana')} alt={`${ana.nome}, nutricionista`} />
        </span>
        <div className="c-col c-f1">
          <span className="c-xs">
            {novas.length ? (
              <>
                <b className="c-tsel">
                  {novas.length} {novas.length === 1 ? 'nova' : 'novas'}
                </b>{' '}
                <span className="c-mute">{deQuemNovas} hoje</span>
              </>
            ) : (
              <span className="c-mute">{`${dosNutris(db, true)}, nutricionistas`}</span>
            )}
          </span>
          <h1 className="c-d c-h1">Dicas</h1>
        </div>
        <button type="button" className="c-icobtn" aria-label="Buscar dicas: café da manhã, sono, pré-treino" onClick={() => setBuscando(true)}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </button>
      </div>

      {/* filtros */}
      <div className="c-row" role="group" aria-label="Filtrar dicas" style={{ gap: 8, marginRight: -18, paddingRight: 18, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {FILTROS.map((f) => {
          const on = filtro === f.id
          return (
            <button key={f.id} type="button" className={`c-chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => escolher(f.id)} style={f.id === 'pra-voce' ? { padding: '0 16px 0 14px', gap: 6 } : undefined}>
              {f.id === 'pra-voce' && (
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4L3.5 11l6.4-2.1z" />
                </svg>
              )}
              {f.nome}
            </button>
          )
        })}
      </div>

      {rapidasPrimeiro && rapidasSecao}

      {/* a dica em destaque (vem do filtro: no Pra você, seus temas + o formato que você prefere) */}
      {destaque && <Destaque t={destaque} />}

      {filtro !== 'pra-voce' && listaSecao}

      {!rapidasPrimeiro && rapidasSecao}

      {/* Ele disse, ela disse: cartão invertido (dica de nutricionista) */}
      {mostraEleDisse && eleDisse?.eleDisse && (
        <article className="c-card inv" aria-labelledby="debate-t" style={{ gap: 8 }}>
          <span className="c-lbl c-row" style={{ gap: 7 }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5h11v8H8l-4 3z" />
              <path d="M15 9h5v8l-3-2h-6v-2" />
            </svg>
            {eleDisse.contexto ?? 'Ele disse, ela disse · toda sexta'}
          </span>
          <h2 className="c-d c-h2" id="debate-t" style={{ margin: '0 0 2px' }}>
            {eleDisse.titulo}
          </h2>
          <div className="c-row" style={{ alignItems: 'flex-end', gap: 8, paddingRight: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="c-av s" src={fotoNutri(db, 'roger')} alt={roger.nome} style={{ borderColor: 'var(--c-inv-line)' }} />
            <p className="c-f1" style={{ padding: '8px 12px 9px', borderRadius: '16px 16px 16px 5px', background: 'color-mix(in srgb, var(--c-inv-text) 7%, transparent)', lineHeight: 1.38 }}>
              <b>{roger.nome}:</b> {minuscula(eleDisse.eleDisse.roger)}
            </p>
          </div>
          <div className="c-row" style={{ alignItems: 'flex-end', gap: 8, paddingLeft: 16 }}>
            <p className="c-f1" style={{ padding: '8px 12px 9px', borderRadius: '16px 16px 5px 16px', background: 'color-mix(in srgb, var(--c-inv-text) 11%, transparent)', lineHeight: 1.38 }}>
              <b>{ana.nome}:</b> {minuscula(eleDisse.eleDisse.ana)}
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="c-av s" src={fotoNutri(db, 'ana')} alt={ana.nome} style={{ borderColor: 'var(--c-inv-line)' }} />
          </div>
          <div className="c-row c-sb" style={{ gap: 8, marginBottom: -12 }}>
            <span className="c-mute c-xs">{eleDisse.aviso}</span>
            <Link className="c-lk" href={R.dica(eleDisse.id)} aria-label={`Ler tudo: ${eleDisse.titulo}`}>
              Ler tudo
            </Link>
          </div>
        </article>
      )}

      {/* rotinas pra começar */}
      {(filtro === 'pra-voce' || filtro === 'treino') && <Rotinas />}

      {/* ajuste desta tela: o que entra no "Pra você" (temas e formato). Muda na hora, só você vê */}
      <section className="c-card" aria-labelledby="pv-t" style={{ gap: 10 }}>
        <div className="c-row c-sb" style={{ gap: 8, margin: '-8px 0 -6px' }}>
          <h2 className="c-d c-h3" id="pv-t">
            Monta o seu Pra você
          </h2>
          <button
            type="button"
            className="c-lk"
            style={{ gap: 6 }}
            onClick={() => {
              const antes = { temas: [...prefs.temas], formato: prefs.formato }
              mudarPrefs((p) => {
                p.temas = [...DICAS_PADRAO.temas]
                p.formato = DICAS_PADRAO.formato
              })
              if (filtro !== 'pra-voce') escolher('pra-voce')
              toast('Pra você voltou ao padrão', {
                undo: () =>
                  mudarPrefs((p) => {
                    p.temas = antes.temas
                    p.formato = antes.formato
                  }),
              })
            }}
          >
            {voltarIco}
            Voltar ao padrão
          </button>
        </div>

        <div className="c-col" style={{ gap: 7 }}>
          <div className="c-row c-sb">
            <span className="c-lbl" id="pv-temas">
              Seus temas
            </span>
            <span className="c-xs c-mute">muda na hora · só você vê</span>
          </div>
          <div className="c-row c-wrap" role="group" aria-labelledby="pv-temas" style={{ gap: 6 }}>
            {prefs.temas
              .filter((x) => TEMA_LABEL[x])
              .map((x) => (
                <button
                  key={x}
                  type="button"
                  className="c-chip on"
                  aria-label={`Tirar ${TEMA_LABEL[x]}`}
                  style={{ padding: '0 8px 0 12px', gap: 4 }}
                  onClick={() => {
                    if (prefs.temas.length <= 1) {
                      toast('Deixa pelo menos 1 tema no Pra você')
                      return
                    }
                    mudarPrefs((p) => {
                      p.temas = p.temas.filter((y) => y !== x)
                    })
                  }}
                >
                  {TEMA_LABEL[x]}
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              ))}
          </div>
          {TEMAS_DICA.some((x) => !prefs.temas.includes(x)) && (
            <div style={{ margin: '0 -16px', padding: '0 16px', overflowX: 'auto', scrollbarWidth: 'none' }}>
              <div className="c-row" role="group" aria-label="Temas pra pôr" style={{ gap: 8, width: 'max-content' }}>
                {ORDEM_POR.filter((x) => !prefs.temas.includes(x)).map((x) => (
                  <button
                    key={x}
                    type="button"
                    className="c-chip"
                    aria-label={`Pôr ${TEMA_LABEL[x]}`}
                    style={{ padding: '0 14px 0 11px', gap: 6, borderStyle: 'dashed' }}
                    onClick={() =>
                      mudarPrefs((p) => {
                        if (!p.temas.includes(x)) p.temas = [...p.temas, x]
                      })
                    }
                  >
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" style={{ color: 'var(--c-sel-t)' }} strokeLinecap="round">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    {TEMA_LABEL[x]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-lbl" id="pv-formato" style={{ width: 'calc(76px * var(--c-fs))', flex: 'none', lineHeight: 1.35 }}>
            Formato preferido
          </span>
          <div className="c-g3 c-f1" role="radiogroup" aria-labelledby="pv-formato" style={{ gap: 6 }}>
            {(
              [
                ['video', 'Vídeo'],
                ['texto', 'Texto'],
                ['receita', 'Receita'],
              ] as const
            ).map(([id, nome]) => {
              const on = prefs.formato === id
              return (
                <button
                  key={id}
                  type="button"
                  className={`c-opt sm${on ? ' on' : ''}`}
                  role="radio"
                  aria-checked={on}
                  style={{ padding: '0 4px' }}
                  onClick={() =>
                    mudarPrefs((p) => {
                      p.formato = id
                    })
                  }
                >
                  {nome}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* camada de jogo: sequência de leitura (0 XP), quiz +10 e receita +15 */}
      <Habito completo={completo} zen={zen} />

      {/* atalho: profissionais com registro verificado (Roger e Ana não aparecem pra contratar) */}
      <Link className="c-card" href={R.profissionais} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12, paddingBottom: 12, color: 'inherit', textDecoration: 'none' }}>
        <span className="c-lico" style={{ width: 44, height: 44 }}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
            <path d="M8.5 12l2.5 2.5 4.5-5" />
          </svg>
        </span>
        <span className="c-col c-f1" style={{ gap: 3 }}>
          <span className="c-b">Profissionais</span>
          <span className="c-xs c-mute">Registro verificado no conselho</span>
        </span>
        {chev}
      </Link>

      <p className="c-xs c-mute" style={{ padding: '0 4px', lineHeight: 1.45 }}>
        Tudo de alimentação aqui é revisado por nutricionista antes de entrar. Orientação geral, não substitui consulta.
      </p>

      <BuscaSheet open={buscando} onClose={() => setBuscando(false)} onSalvas={() => setSalvasAberta(true)} />
      <SalvasSheet open={salvasAberta} onClose={() => setSalvasAberta(false)} />
    </Screen>
  )
}

/** "Treino leve, muita gente..." → "treino leve, muita gente..." (depois do "Roger:"). */
function minuscula(s: string) {
  return s ? s[0].toLowerCase() + s.slice(1) : s
}

function Destaque({ t }: { t: Tip }) {
  const { db } = useDB()
  const a = autorDe(db, t.autorId)
  const viram = nomesDe(db, t.viramIds)
  const foto = fotoDa(t) ?? '/fotos/casal.jpg'
  const video = t.formato === 'video' && t.video
  const titulo = video ? t.video!.titulo : t.titulo
  const verbo = viram.pessoas.length === 1 && !t.viramIds.includes(db.meId) ? 'viu' : 'viram'
  const ov = 'linear-gradient(180deg, rgba(5,13,18,.55) 0%, rgba(5,13,18,.32) 24%, color-mix(in srgb, var(--c-photo-end) 74%, transparent) 52%, var(--c-photo-end) 100%)'
  return (
    <Link
      className="c-photo"
      href={R.dica(t.id)}
      aria-label={`${video ? 'Assistir' : 'Ler'}: ${titulo}. ${video ? `Vídeo ${a.da}, ${duracaoFalada(t.video!.duracao)}` : `Dica ${a.da}, leitura de ${leituraMin(t)} minuto${leituraMin(t) > 1 ? 's' : ''}`}.${viram.texto ? ` ${viram.texto} já ${verbo}` : ''}`}
      style={{ minHeight: 198, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14, padding: '12px 14px 14px 16px', color: '#FFFFFF', textDecoration: 'none', ['--c-photo-ov' as string]: ov } as CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={foto} alt="" style={{ objectPosition: POS_FOTO[foto] ?? '50% 30%' }} />
      <div className="c-row" style={{ gap: 6, marginLeft: -4 }}>
        <span className="c-tag ov" style={{ gap: 6, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" style={{ flex: 'none' }}>
            <path d="M3 19h18M7 15.5a5 5 0 0 1 10 0M12 3v7M9 6l3-3 3 3" />
          </svg>
          {t.contexto && t.contexto !== 'Novo hoje' ? t.contexto : S.dicaDoDia(db)?.id === t.id ? 'Dica do dia' : CATEGORIA_LABEL[t.categoria]}
        </span>
        <span className="c-tag ov c-tn" style={{ marginLeft: 'auto' }}>
          {video ? t.video!.duracao : `${leituraMin(t)} min`}
        </span>
      </div>
      <div className="c-col" style={{ gap: 10 }}>
        <span className="c-d" style={{ fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))', lineHeight: 1.02 }}>
          {titulo}
        </span>
        <span className="c-row" style={{ gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av s" src={a.foto} alt="" style={{ borderColor: '#FFFFFF' }} />
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-sm">
              <b>{a.nome}</b> · {a.papel.toLowerCase()}
            </span>
            {viram.texto ? (
              <span className="c-row c-xs" style={{ gap: 6 }}>
                <span className="c-stk">
                  {viram.pessoas.slice(0, 3).map((p) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={p.id} className="c-av xs" src={p.foto} alt="" />
                  ))}
                </span>
                {viram.texto} {verbo}
              </span>
            ) : (
              <span className="c-xs">Publicada {quandoPublicada(db, t.publicadaEm)}</span>
            )}
          </span>
          <span style={{ width: 54, height: 54, flex: 'none', borderRadius: '50%', background: 'linear-gradient(180deg, var(--c-acc2), var(--c-acc3))', color: 'var(--c-acc-ink)', border: '3px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px rgba(0,0,0,.4)' }}>
            {video ? (
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 3 }}>
                <path d="M7 4.5v15l12.5-7.5z" />
              </svg>
            ) : (
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            )}
          </span>
        </span>
      </div>
    </Link>
  )
}

function Rotinas() {
  const { db } = useDB()
  const rotinas = rotinasPraComecar(db).slice(0, 2)
  const sono = S.dicas(db).find((t) => t.categoria === 'sono' && t.formato === 'texto')
  const tituloSono = sono ? tiraContexto(sono.titulo, sono.contexto) : ''
  return (
    <section className="c-list" aria-labelledby="rot-t">
      <div className="c-row c-sb" style={{ minHeight: 44, margin: '0 0 -8px' }}>
        <h2 className="c-lbl" id="rot-t">
          Rotinas pra começar
        </h2>
        <Link className="c-lk" href={R.rotinas}>
          Ver todas
        </Link>
      </div>
      {rotinas.map((r) => {
        const minha = !!r.progresso
        const q = minha ? null : quemFazCurto(db, r)
        const mini = MINI_ROTINA[r.id] ?? { src: r.foto }
        return (
          <Link key={r.id} className="c-li" href={minha ? R.rotinas : `${R.rotinas}?rotina=${encodeURIComponent(r.id)}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mini.src} alt="" style={{ width: 48, height: 48, flex: 'none', borderRadius: 'var(--c-r2)', objectFit: 'cover', objectPosition: mini.pos }} />
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">{r.titulo}</span>
              {q ? (
                <span className="c-row" style={{ gap: 6 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {q.person && <img className="c-av xs g" src={q.person.foto} alt="" />}
                  <span className="c-xs c-mute">
                    {r.vezesSemana}x por semana · <b className="c-tg">{q.texto}</b>
                  </span>
                </span>
              ) : (
                <span className="c-xs c-mute">
                  {r.semanas} semanas · {r.vezesSemana}x por semana
                </span>
              )}
            </span>
            {chev}
          </Link>
        )
      })}
      {sono && (
        <Link className="c-li" href={R.dica(sono.id)}>
          <span className="c-lico" style={{ width: 48, height: 48, borderRadius: 'var(--c-r2)' }}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z" />
              <path d="M17.5 3v3M16 4.5h3" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{tituloSono}</span>
            <span className="c-xs c-mute">{sono.contexto ?? `Leitura de ${leituraMin(sono)} min`}</span>
          </span>
          {chev}
        </Link>
      )}
    </section>
  )
}

/** "Sono: dormir melhor em dia de treino" + contexto "Em dia de treino · ..." → "Sono: dormir melhor". */
function tiraContexto(titulo: string, contexto: string | null) {
  if (!contexto) return titulo
  const c = contexto.split(' · ')[0].toLowerCase()
  return titulo.toLowerCase().endsWith(` ${c}`) ? titulo.slice(0, titulo.length - c.length - 1) : titulo
}

function Habito({ completo, zen }: { completo: boolean; zen: boolean }) {
  const { db } = useDB()
  const h = semanaLeitura(db)
  const quiz = quizPendente(db)
  const receita = receitaSugerida(db)
  const aplicadas = Object.entries(dicasAplicadas(db))
    .map(([id, desde]) => ({ t: db.tips.find((x) => x.id === id), desde }))
    .filter((x): x is { t: Tip; desde: string } => !!x.t)
  if (zen && !aplicadas.length) return null
  const aplicando = aplicadas.length ? (
    <div className="c-col" style={{ gap: 0, margin: zen ? '0 0 -8px' : 0, borderTop: zen ? 0 : 'var(--c-bw) solid var(--c-div)' }}>
      {aplicadas.map(({ t, desde }) => (
        <Link key={t.id} className="c-li" href={R.dica(t.id)} style={{ minHeight: 52 }}>
          <span className="c-lico g">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{t.titulo}</span>
            <span className="c-xs c-mute">Aplicando desde {quandoPublicada(db, desde).split(',')[0]} · por você, 0 XP</span>
          </span>
          {chev}
        </Link>
      ))}
    </div>
  ) : null
  if (zen)
    return (
      <section className="c-card" aria-labelledby="hab-t" style={{ gap: 10 }}>
        <h2 className="c-lbl" id="hab-t">
          Você tá aplicando
        </h2>
        {aplicando}
      </section>
    )
  return (
    <section className="c-card" aria-labelledby="hab-t" style={{ gap: 10 }}>
      <div className="c-row c-sb" style={{ minHeight: 44, margin: 'calc(var(--c-pad) * -.75) 0 calc(var(--c-pad) * -.6)' }}>
        <h2 className="c-lbl" id="hab-t">
          Seu hábito nas dicas
        </h2>
        <span className="c-xs c-mute">{completo ? 'ler não vale XP' : 'é por você'}</span>
      </div>
      <div className="c-row" style={{ gap: 10 }}>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-b">
            {h.dias ? (
              <>
                <span className="c-tf">
                  {h.dias} {h.dias === 1 ? 'dia' : 'dias'}
                </span>{' '}
                {h.dias === 1 ? 'lendo' : 'seguidos lendo'}
              </>
            ) : (
              'Começa a sequência hoje'
            )}
          </span>
          <span className="c-xs c-mute">{h.leuHoje ? 'Já leu hoje. Amanhã tem mais' : h.dias ? `Lê uma hoje e vira ${h.dias + 1}` : 'Lê uma dica e marca o 1º dia'}</span>
        </div>
        <div className="c-row" role="img" aria-label={h.aria} style={{ gap: 5 }}>
          {h.semana.map((d, i) => {
            const hoje = d.dia === h.hoje
            return (
              <span key={d.dia} className="c-col c-ctr" style={{ gap: 4, width: 15 }}>
                <span className="c-lbl" style={hoje ? { color: 'var(--c-text)' } : undefined}>
                  {h.letras[i]}
                </span>
                {d.leu ? (
                  <i style={{ width: 14, height: 14, borderRadius: '50%', background: 'var(--c-fire)' }} />
                ) : hoje ? (
                  <i style={{ width: 14, height: 14, borderRadius: '50%', border: '2px dashed var(--c-text)' }} />
                ) : d.futuro ? (
                  <i style={{ width: 14, height: 14, borderRadius: '50%', border: '1.5px dotted var(--c-line2)' }} />
                ) : (
                  <i style={{ width: 14, height: 14, borderRadius: '50%', background: 'var(--c-card2)' }} />
                )}
              </span>
            )
          })}
        </div>
      </div>
      <div className="c-col" style={{ gap: 0, margin: aplicando ? 0 : '0 0 -8px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
        {quiz ? (
          <Link className="c-li" href={R.dica(quiz.id)} style={{ minHeight: 52 }} aria-label={`Quiz da dica: ${quiz.titulo}. Vale errar${completo ? `, mais ${XP.quiz} XP. ${h.quizzes} de 3 na semana` : ''}`}>
            <span className="c-lico a">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.5 9.6a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.1-2.5 3.6" />
                <path d="M12 17.2v.1" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Quiz da dica</span>
              <span className="c-xs c-mute c-tn">Vale errar{completo ? ` · ${Math.min(3, h.quizzes)} de 3 na semana` : ''}</span>
            </span>
            {completo && <span className="c-xptag">+{XP.quiz} XP</span>}
          </Link>
        ) : (
          <div className="c-li" style={{ minHeight: 52, cursor: 'default' }}>
            <span className="c-lico a">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12l5 5 9-10" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Quiz da dica</span>
              <span className="c-xs c-mute">Respondeu todos. O próximo chega com a próxima dica</span>
            </span>
          </div>
        )}
        {receita && (
          <Link className="c-li" href={R.receita(receita.id)} style={{ minHeight: 52 }} aria-label={`Fez uma receita? Foto do prato${completo ? `, mais ${XP.receita} XP. ${h.receitas} de 2 na semana` : ''}. Sugestão: ${receita.titulo}`}>
            <span className="c-lico a">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8.5h3l2-3h6l2 3h3V19H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Fez uma receita?</span>
              <span className="c-xs c-mute c-tn">Foto do prato{completo ? ` · ${Math.min(2, h.receitas)} de 2 na semana` : ''}</span>
            </span>
            {completo && <span className="c-xptag">+{XP.receita} XP</span>}
          </Link>
        )}
      </div>
      {aplicando}
    </section>
  )
}

function SalvasSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const ds = dicasSalvas(db)
  const rs = receitasSalvas(db)
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Só você vê" title="O que você salvou">
      {ds.length + rs.length === 0 && <p className="c-sm c-mute">Nada salvo ainda. Toca no marcador de uma dica ou receita pra guardar aqui.</p>}
      {ds.length > 0 && (
        <>
          <span className="c-lbl">Dicas · {ds.length}</span>
          <div className="c-list" style={{ boxShadow: 'none' }}>
            {ds.map((t) => (
              <DicaLinha key={t.id} t={t} />
            ))}
          </div>
        </>
      )}
      {rs.length > 0 && (
        <>
          <span className="c-lbl">Receitas · {rs.length}</span>
          <div className="c-list" style={{ boxShadow: 'none' }}>
            {rs.map((r) => (
              <ReceitaLinha key={r.id} r={r} />
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}
