'use client'
// CReceita · uma receita do Roger ou da Ana (qualquer receita do seed): capa com voltar, mandar no
// grupo e salvar; por que depois do treino (com o aviso); ingredientes com porções (1 a 4), trocas
// e marcar o que já separou; modo de preparo com timers que correm de verdade; e "Fiz essa receita"
// com a foto do prato (recipeDone: +15 XP, 1 por dia e 2 por semana; no Completo mostra o passe).
import Link from 'next/link'
import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useParams } from 'next/navigation'
import { LevelBadge, Screen, ScreenSkeleton, Sheet, useModoJogo, useToast, XPBar, XPTag } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP, diaBR, levelProgress, nextFreePrize, postToWall, recipeDone } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Recipe } from '@/lib/types'
import { autorDe, nomesDe, quandoPublicada } from '@/app/dicas/_lib/dicas'
import { Marca } from '@/app/dicas/_components/Marca'
import { MandarSheet, doGrupo } from '@/app/dicas/_components/MandarSheet'
import { useSalvar } from '@/app/dicas/_components/Linhas'
import { alternarMarcado, ehMedida, limparMarcados, marcados, partesDoPasso, premioCurto, quantidade } from '../_lib/receita'
import { dosNutris } from '@/lib/pessoa'

const BTN_FOTO: CSSProperties = { height: 44, flex: 'none', whiteSpace: 'nowrap', padding: '0 13px 0 11px', borderRadius: 22, background: 'rgba(0, 0, 0, .46)', border: '1px solid rgba(255, 255, 255, .26)', display: 'flex', alignItems: 'center', gap: 6, color: '#FFFFFF', font: '600 calc(14px * var(--c-fs))/1 var(--c-font)', cursor: 'pointer' }
const POS_CAPA: Record<string, string> = { '/fotos/omelete.jpg': '62% 36%' }
const voltarIco = (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
)
const relogio = (n = 15) => (
  <svg aria-hidden="true" width={n} height={n} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2M10 2h4" />
  </svg>
)

export default function ReceitaPage() {
  return (
    <Suspense fallback={<ScreenSkeleton header="interna" />}>
      <Receita />
    </Suspense>
  )
}

function mmss(s: number) {
  const v = Math.max(0, Math.ceil(s))
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`
}

function Receita() {
  const params = useParams<{ id: string }>()
  const id = decodeURIComponent(String(params?.id ?? ''))
  const { db, update } = useDB()
  const toast = useToast()
  const salvar = useSalvar()
  const [mandar, setMandar] = useState(false)
  const [fiz, setFiz] = useState(false)
  const [timer, setTimer] = useState<{ label: string; total: number; fim: number } | null>(null)
  const [agora, setAgora] = useState(0)

  // o timer corre no tempo de verdade (é o forno da pessoa, não o relógio da simulação)
  useEffect(() => {
    if (!timer) return
    setAgora(Date.now())
    const t = setInterval(() => setAgora(Date.now()), 500)
    return () => clearInterval(t)
  }, [timer])
  const restante = timer ? (timer.fim - agora) / 1000 : 0
  useEffect(() => {
    if (timer && agora && restante <= 0) {
      setTimer(null)
      try {
        navigator.vibrate?.([200, 100, 200])
      } catch {}
      toast(
        <>
          <b>{timer.label}</b>: deu o tempo. Dá uma olhada!
        </>,
        { duration: 8000 },
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restante <= 0, timer, agora])

  const esc = S.receitaEscalada(db, id)
  if (!esc) return <NaoAchou />
  const r = esc.recipe
  const a = autorDe(db, r.autorId)
  const fizeram = nomesDe(db, r.fizeramIds)
  const fator = esc.porcoes / r.porcoesPadrao
  const temLactose = r.ingredientes.some((i) => i.lactose)
  const marc = marcados(db, r.id)
  const n = r.ingredientes.length
  const timerPasso = (() => {
    if (!r.timers.length) return -1
    let idx = -1
    esc.passos.forEach((p, i) => {
      if (r.timers.some((t) => p.toLowerCase().includes(t.label.toLowerCase()))) idx = i
    })
    return idx >= 0 ? idx : esc.passos.length - 1
  })()

  const mudar = (fn: (x: Recipe) => void) =>
    update((d) => {
      const x = d.recipes.find((y) => y.id === r.id)
      if (x) fn(x)
    })
  const padrao = () => {
    if (!esc.personalizado) {
      toast('Já tá no padrão da receita')
      return
    }
    const antes = { porcoes: r.porcoes, trocas: { ...r.trocas } }
    mudar((x) => {
      x.porcoes = x.porcoesPadrao
      x.trocas = { semLactose: false, vegetariana: false }
    })
    toast(`Voltou pra ${r.porcoesPadrao} ${r.porcoesPadrao === 1 ? 'porção' : 'porções'}, sem trocas`, {
      undo: () =>
        mudar((x) => {
          x.porcoes = antes.porcoes
          x.trocas = antes.trocas
        }),
    })
  }
  const ariaIngr = `Ingredientes pra ${esc.porcoes} ${esc.porcoes === 1 ? 'porção' : 'porções'}${r.trocas.semLactose ? ', sem lactose' : ''}`
  const dif = r.dificuldade === 'Fácil' ? 1 : 2

  return (
    <Screen nav={false}>
      {/* capa: foto sangrando; voltar, mandar no grupo e salvar sobre a foto escurecida */}
      <div className="c-photo" style={{ minHeight: 280, margin: '-52px -18px 0', padding: '92px 18px 16px', border: 0, borderRadius: '0 0 calc(var(--c-r) + 6px) calc(var(--c-r) + 6px)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.foto} alt={r.fotoAlt} style={{ objectPosition: POS_CAPA[r.foto] ?? '50% 45%' }} />
        <div className="c-row" style={{ position: 'absolute', top: 30, left: 14, right: 14, gap: 6 }}>
          <Link href={R.dicas} aria-label="Voltar pras dicas" style={{ width: 44, height: 44, marginRight: 'auto', borderRadius: '50%', background: 'rgba(0, 0, 0, .46)', border: '1px solid rgba(255, 255, 255, .26)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
          <button type="button" style={BTN_FOTO} onClick={() => setMandar(true)}>
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />
            </svg>
            Mandar no grupo
          </button>
          <button type="button" aria-pressed={r.salva} aria-label={r.salva ? `Receita salva. Tirar ${r.titulo} das salvas` : `Salvar ${r.titulo}`} style={BTN_FOTO} onClick={() => salvar('receita', r.id, r.titulo, r.salva)}>
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill={r.salva ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h12v18l-6-4.5L6 21z" />
            </svg>
            {r.salva ? 'Salva' : 'Salvar'}
          </button>
        </div>
        <div className="c-col" style={{ gap: 8, color: '#FFFFFF' }}>
          <span className="c-tag ov" style={{ alignSelf: 'flex-start', gap: 6 }}>
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
            </svg>
            Receita · {r.momentoLabel}
          </span>
          <h1 className="c-d c-x" style={{ color: '#FFFFFF', lineHeight: 0.98 }}>
            {r.titulo}
          </h1>
          <div className="c-row c-wrap c-sm c-b" style={{ gap: '4px 16px', color: '#FFFFFF' }}>
            <span className="c-row" style={{ gap: 6 }}>
              {relogio(16)}
              {r.minutos} min de preparo
            </span>
            <span className="c-row" style={{ gap: 6 }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M5 20v-5" />
                <path d="M12 20V11" opacity={dif >= 2 ? 1 : 0.4} />
                <path d="M19 20V5" opacity=".4" />
              </svg>
              {r.dificuldade}
            </span>
            <span className="c-row" style={{ gap: 6 }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="8" width="18" height="11" rx="2.5" />
                <path d="M7 8V6M17 8V6" />
              </svg>
              {r.utensilio}
            </span>
            {fizeram.pessoas.length > 0 && (
              <span className="c-row" style={{ gap: 7 }}>
                <span className="c-stk">
                  {fizeram.pessoas.slice(0, 3).map((p) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={p.id} className="c-av xs" src={p.foto} alt="" style={{ borderColor: '#FFFFFF' }} />
                  ))}
                </span>
                {fizeram.texto} já {fizeram.pessoas.length === 1 && !r.fizeramIds.includes(db.meId) ? 'fez' : 'fizeram'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* quem assina e por que: cartão invertido (fala de nutricionista) com o aviso */}
      <section className="c-card inv" aria-labelledby="pq-t" style={{ gap: 10 }}>
        <div className="c-row" style={{ gap: 12 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av m" src={a.foto} alt={`${a.nome}, nutricionista`} style={{ borderColor: 'var(--c-inv-line)' }} />
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <h2 className="c-lbl" id="pq-t">
              Por que {r.momento === 'pos-treino' ? 'depois do treino' : r.momento === 'pre-treino' ? 'antes do treino' : 'no café'}
            </h2>
            <span className="c-row" style={{ gap: 5 }}>
              <span className="c-bb">Receita {a.da}</span>
              <svg role="img" aria-label="Nutricionista com registro verificado" width="16" height="16" viewBox="0 0 24 24" fill="var(--c-inv-text)">
                <path d="M12 2l2.4 1.8 3-.2 1 2.8 2.6 1.6-.8 2.9.8 2.9-2.6 1.6-1 2.8-3-.2L12 22l-2.4-1.8-3 .2-1-2.8-2.6-1.6.8-2.9-.8-2.9 2.6-1.6 1-2.8 3 .2z" />
                <path d="M8.3 12.2l2.5 2.5 5-5" fill="none" stroke="var(--c-inv)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="c-xs c-mute">
              {a.papel} · revisada em {r.revisadaEm}
            </span>
          </div>
        </div>
        <p className="c-d" style={{ fontSize: 'calc(21px * var(--c-dz) * var(--c-fs))', lineHeight: 1.16 }}>
          <Marca texto={r.porQue} termos={['proteína do ovo', 'proteína do grão-de-bico', 'fruta e carboidrato', 'sustenta', 'proteína rápida', 'leve e rápido', 'rápido e gelado']} />
        </p>
        <p className="c-row c-b c-sm" style={{ gap: 8 }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-inv-grp)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
            <rect x="4" y="5" width="16" height="15" rx="2.5" />
            <path d="M4 10h16M9 3v4M15 3v4" />
          </svg>
          {r.extra}
        </p>
        <p className="c-xs c-mute" style={{ paddingTop: 8, borderTop: '1px solid color-mix(in srgb, var(--c-inv-text) 12%, transparent)' }}>
          {r.aviso.includes('não substitui consulta') ? r.aviso : `Orientação geral, não substitui consulta. ${r.aviso}`}
        </p>
      </section>

      {/* ingredientes: porções de 1 a 4, trocas e marcar o que já separou */}
      <div className="c-sec">
        <h2 className="c-st">Ingredientes</h2>
        <span className="c-xs c-mute">
          {n} itens{r.vegetariana ? ' · já é vegetariana' : ''}
        </span>
      </div>
      <section className="c-card" aria-label={ariaIngr} style={{ gap: 10 }}>
        <div className="c-row c-sb" style={{ gap: 10 }}>
          <span className="c-b" id="por-t">
            Porções
          </span>
          <div className="c-seg" role="radiogroup" aria-labelledby="por-t" style={{ width: 196, flex: 'none' }}>
            {[1, 2, 3, 4].map((k) => {
              const on = esc.porcoes === k
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={on ? 'on' : undefined}
                  aria-label={`${k} ${k === 1 ? 'porção' : 'porções'}${k === r.porcoesPadrao ? ', o padrão da receita' : ''}`}
                  style={{ padding: 0 }}
                  onClick={() =>
                    mudar((x) => {
                      x.porcoes = k
                    })
                  }
                >
                  {k}
                </button>
              )
            })}
          </div>
        </div>
        <div className="c-row c-sb c-wrap" style={{ gap: '8px 10px' }}>
          <span className="c-b" id="pref-t">
            Trocas
          </span>
          <div className="c-row c-wrap" role="group" aria-labelledby="pref-t" style={{ gap: 8, justifyContent: 'flex-end', marginLeft: 'auto' }}>
            {temLactose && r.semLactosePossivel ? (
              <button
                type="button"
                className={`c-chip${r.trocas.semLactose ? ' on' : ''}`}
                aria-pressed={r.trocas.semLactose}
                style={{ padding: '0 12px 0 10px' }}
                onClick={() =>
                  mudar((x) => {
                    x.trocas = { ...x.trocas, semLactose: !x.trocas.semLactose }
                  })
                }
              >
                {r.trocas.semLactose && (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                )}
                Sem lactose
              </button>
            ) : (
              <span className="c-chip fix" style={{ padding: '0 12px 0 10px' }} title="Essa receita já não leva lactose">
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
                Sem lactose
              </span>
            )}
            {r.vegetariana ? (
              <span className="c-chip fix" style={{ padding: '0 12px 0 10px' }} title="Essa receita já é vegetariana">
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
                Vegetariana
              </span>
            ) : (
              <button
                type="button"
                className={`c-chip${r.trocas.vegetariana ? ' on' : ''}`}
                aria-pressed={r.trocas.vegetariana}
                style={{ padding: '0 12px 0 10px' }}
                onClick={() =>
                  mudar((x) => {
                    x.trocas = { ...x.trocas, vegetariana: !x.trocas.vegetariana }
                  })
                }
              >
                Vegetariana
              </button>
            )}
          </div>
        </div>

        <div className="c-col" role="group" aria-label={`Marque o que já separou: ${marc.length} de ${n}`} style={{ margin: '2px -16px 0', padding: '0 16px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          {esc.ingredientes.map((i, k) => {
            const base = r.ingredientes[k].nome
            const on = marc.includes(base)
            const q = quantidade(r.ingredientes[k], fator)
            const nota = i.trocado ? null : i.nota
            return (
              <button
                key={base}
                type="button"
                className="c-li"
                role="checkbox"
                aria-checked={on}
                aria-label={`${i.nome}, ${q}${i.trocado ? ', trocado' : ''}`}
                onClick={() => update((d) => alternarMarcado(d, r.id, base))}
                style={{ minHeight: 36, padding: nota || i.trocado ? '7px 0' : '6px 0', alignItems: nota || i.trocado ? 'flex-start' : 'center', background: 'transparent', border: 0, borderBottom: k < n - 1 ? 'var(--c-bw) solid var(--c-div)' : 0, font: 'inherit', textAlign: 'left', cursor: 'pointer', color: on ? 'var(--c-mute)' : 'var(--c-text)' }}
              >
                {on ? (
                  <span aria-hidden="true" style={{ width: 18, height: 18, flex: 'none', margin: nota || i.trocado ? '1px -5px 0 -5px' : '0 -5px', borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  </span>
                ) : i.trocado ? (
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '3px -4px 0 -4px', flex: 'none' }}>
                    <path d="M4 8h13l-3-3M20 16H7l3 3" />
                  </svg>
                ) : (
                  <i className="c-dot" aria-hidden="true" style={{ width: 7, height: 7, background: 'var(--c-mute)', marginTop: nota ? 7 : 0 }} />
                )}
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span style={{ textDecoration: on ? 'line-through' : undefined }}>{i.nome}</span>
                  {i.trocado ? (
                    <span className="c-xs c-mute">
                      <b className="c-tsel">Trocado</b>
                      {r.ingredientes[k].nota ? ` · ${r.ingredientes[k].nota![0].toLowerCase()}${r.ingredientes[k].nota!.slice(1)}` : ''}
                    </span>
                  ) : nota ? (
                    <span className="c-xs c-mute">{nota}</span>
                  ) : null}
                </span>
                <span className={ehMedida(r.ingredientes[k]) ? 'c-b c-tn' : 'c-b'} style={{ textDecoration: on ? 'line-through' : undefined }}>
                  {q}
                </span>
              </button>
            )
          })}
        </div>

        <div className="c-row c-sb c-wrap" style={{ gap: '0 8px', margin: '-2px 0 -12px', paddingTop: 2, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          {esc.personalizado ? (
            <span className="c-custom">
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 20h4L19 9l-4-4L4 16z" />
              </svg>
              Personalizado
            </span>
          ) : (
            <span className="c-xs c-mute">Padrão da receita</span>
          )}
          {marc.length > 0 && (
            <button type="button" className="c-lk" onClick={() => update((d) => limparMarcados(d, r.id))} aria-label={`Desmarcar os ${marc.length} ingredientes separados`}>
              {marc.length} de {n} · desmarcar
            </button>
          )}
          <button type="button" className="c-lk" aria-label={`Voltar ao padrão: ${r.porcoesPadrao} ${r.porcoesPadrao === 1 ? 'porção' : 'porções'}, sem trocas`} style={{ gap: 6, marginLeft: 'auto' }} onClick={padrao}>
            {voltarIco}
            Voltar ao padrão
          </button>
        </div>
      </section>

      {/* modo de preparo: os passos já usam as porções e a troca; atalho pro tamanho do texto */}
      <div className="c-sec">
        <h2 className="c-st">Modo de preparo</h2>
        <Link className="c-lk" href={R.cores} aria-label="Letra maior: tamanho do texto" style={{ gap: 6 }}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2.5 19L8 5l5.5 14M4.6 14h6.8" />
            <path d="M14.5 19l3.5-8.5 3.5 8.5M15.8 16h4.4" />
          </svg>
          Letra maior
        </Link>
      </div>
      <ol className="c-card" aria-label={`Modo de preparo em ${esc.passos.length} passos`} style={{ listStyle: 'none', margin: 0, padding: '14px 16px 4px', gap: 0 }}>
        {esc.passos.map((p, k) => {
          const [forte, meio, mudo] = partesDoPasso(p)
          const ultimo = k === esc.passos.length - 1
          const comTimer = k === timerPasso
          return (
            <li key={k} className="c-row" style={{ alignItems: 'flex-start', gap: 12, position: 'relative', paddingBottom: ultimo ? 10 : 8 }}>
              {!ultimo && <i aria-hidden="true" style={{ position: 'absolute', left: 16, top: 36, bottom: 2, width: 2, borderRadius: 1, background: 'var(--c-line2)' }} />}
              <span className="c-num" style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', border: `2px solid ${comTimer ? 'var(--c-text)' : 'var(--c-line2)'}`, background: 'var(--c-card2)', fontSize: 'calc(19px * var(--c-fs))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{k + 1}</span>
              <div className="c-col c-f1" style={{ gap: 8, paddingTop: 7 }}>
                <p>
                  <b>{forte}</b>
                  {meio}
                  {mudo && <span className="c-mute"> {mudo}</span>}
                </p>
                {comTimer && (
                  <div className="c-row c-wrap" role="group" aria-label="Ligar um timer" style={{ gap: 8 }}>
                    {r.timers.map((t) => {
                      const on = timer?.label === t.label
                      return (
                        <button
                          key={t.label}
                          type="button"
                          className={`c-chip${on ? ' on' : ''}`}
                          aria-pressed={on}
                          aria-label={on ? `Parar o timer ${t.label.toLowerCase()}: faltam ${mmss(restante)}` : `Ligar timer de ${t.min} minutos ${t.label === 'Airfryer' ? 'pra airfryer' : `pro ${t.label.toLowerCase()}`}`}
                          style={{ padding: '0 12px 0 10px', gap: 6 }}
                          onClick={() => {
                            if (on) {
                              setTimer(null)
                              toast(`Timer ${t.label.toLowerCase()} parado`)
                            } else {
                              setTimer({ label: t.label, total: t.min * 60, fim: Date.now() + t.min * 60_000 })
                              setAgora(Date.now())
                            }
                          }}
                        >
                          {relogio()}
                          {on ? <span className="c-tn">{`${t.label} ${mmss(restante)}`}</span> : `${t.label} ${t.min} min`}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      <FizEssa r={r} abrir={() => setFiz(true)} />

      <MandarSheet open={mandar} onClose={() => setMandar(false)} eyebrow={`Receita ${a.da}`} titulo={r.titulo} foto={r.foto} link={R.receita(r.id)} texto={`Bora fazer essa? ${r.titulo}, receita ${a.da} pra ${r.momentoLabel}. Leva ${r.minutos} min.`} />
      <FotoPratoSheet r={r} open={fiz} onClose={() => setFiz(false)} />
    </Screen>
  )
}

/** Fez essa? O pico de jogo da tela (Completo): +15 XP com a foto do prato e o passe (só o próximo grátis). */
function FizEssa({ r, abrir }: { r: Recipe; abrir: () => void }) {
  const { db } = useDB()
  const { completo, zen } = useModoJogo()
  const h = S.habitoDicas(db)
  const hoje = S.hoje(db)
  const feitaHoje = r.feitaEm.filter((x) => diaBR(x) === hoje)
  const xpHoje = db.xpEvents.some((e) => e.personId === db.meId && e.tipo === 'receita' && diaBR(e.em) === hoje)
  const podeXP = !xpHoje && h.receitas < 2
  const me = S.me(db)
  const lp = levelProgress(me.xp)
  const prox = nextFreePrize(db)
  const curto = premioCurto(prox?.rotulo ?? '', prox?.nome ?? '')
  const ganho = podeXP ? XP.receita : 0
  const ultima = r.feitaEm.length ? r.feitaEm[r.feitaEm.length - 1] : null
  return (
    <section className="c-card hi" aria-labelledby="fiz-t" style={{ gap: 12 }}>
      <div className="c-col" style={{ gap: 3 }}>
        <div className="c-row c-sb" style={{ gap: 10 }}>
          <h2 className="c-d c-h2" id="fiz-t" style={{ textWrap: 'balance' } as CSSProperties}>
            {feitaHoje.length ? 'Fez essa hoje!' : 'Fez essa? Mostra o prato'}
          </h2>
          {podeXP && <XPTag xp={XP.receita} />}
        </div>
        <span className="c-sm c-mute">
          {completo ? (
            <>
              Foto do prato · 1 por dia ·{' '}
              <b className="c-tn" style={{ color: 'var(--c-text)' }}>
                {Math.min(2, h.receitas)} de 2
              </b>{' '}
              nesta semana
            </>
          ) : ultima ? (
            `Você fez ${quandoPublicada(db, ultima)}. Fica no seu histórico.`
          ) : (
            'Foto do prato · fica no seu histórico'
          )}
        </span>
        {completo && ultima && (
          <span className="c-xs c-mute">
            Última vez: {quandoPublicada(db, ultima)}
          </span>
        )}
      </div>
      {completo && !zen && prox && (
        <Link
          className="c-row"
          href={R.passe}
          aria-label={`Passe da temporada, nível ${lp.nivel} de 50: ${lp.feito} de ${lp.total} XP, faltam ${lp.faltam} pro ${lp.nivel + 1}.${ganho ? ` Com essa receita, faltam ${Math.max(0, lp.faltam - ganho)}.` : ''} Nível ${prox.nivel}, ${curto.rotulo ? `${curto.rotulo}: ` : ''}${curto.nome}. Ver o passe`}
          style={{ gap: 12, padding: '8px 4px 8px 12px', borderRadius: 'var(--c-r2)', border: 'var(--c-bw) solid var(--c-line2)', color: 'inherit', textDecoration: 'none' }}
        >
          <LevelBadge n={lp.nivel} sm label={`Passe, nível ${lp.nivel}`} />
          <div className="c-col c-f1" style={{ gap: 6 }}>
            <span className="c-row c-sb c-xs" style={{ gap: 8 }}>
              <span className="c-b">Passe · Nível {lp.nivel}</span>
              <span className="c-tn c-mute">
                <b style={{ color: 'var(--c-text)' }}>{lp.feito}</b> / {lp.total} XP
              </span>
            </span>
            <XPBar value={lp.feito} max={lp.total} gain={ganho} />
            <span className="c-col c-xs" style={{ gap: 1 }}>
              <b className="c-ta">{ganho ? (lp.faltam - ganho > 0 ? `Com essa, faltam ${lp.faltam - ganho} pro ${prox.nivel}` : `Com essa, sobe pro ${prox.nivel}!`) : `Faltam ${lp.faltam} pro ${prox.nivel}`}</b>
              <span className="c-mute">
                {prox.marco ? '★ ' : ''}
                {curto.rotulo ? `${curto.rotulo}: ` : ''}
                {curto.nome}
              </span>
            </span>
          </div>
          <svg className="c-chev" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      )}
      <button type="button" className="c-btn" onClick={abrir}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        {feitaHoje.length ? 'Fiz de novo' : 'Fiz essa receita'}
      </button>
    </section>
  )
}

/** A foto do prato: câmera do celular (ou a galeria) e o registro na economia. */
function FotoPratoSheet({ r, open, onClose }: { r: Recipe; open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const { completo } = useModoJogo()
  const [foto, setFoto] = useState<string | null>(null)
  const [noGrupo, setNoGrupo] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const esperando = useRef<{ feitas: number; eventos: number } | null>(null)
  const grupo = S.grupoPrincipal(db)
  useEffect(() => {
    if (open) {
      setFoto(null)
      setNoGrupo(false)
    }
  }, [open])
  // depois do registro: conta o que a economia deu (o XP vem de recipeDone, nunca da tela)
  const eventos = db.xpEvents.filter((e) => e.personId === db.meId && e.tipo === 'receita')
  useEffect(() => {
    const e = esperando.current
    if (!e || r.feitaEm.length <= e.feitas) return
    esperando.current = null
    const novo = eventos.length > e.eventos ? eventos[eventos.length - 1] : null
    const xp = novo && novo.ref === r.id ? novo.xp : 0
    toast(completo && xp ? <>Prato registrado! <b>+{xp} XP</b></> : completo ? 'Prato registrado. Receita vale XP 1 vez por dia e 2 por semana.' : 'Prato registrado. Boa!')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.feitaEm.length])

  const registrar = () => {
    if (!foto) return
    esperando.current = { feitas: r.feitaEm.length, eventos: eventos.length }
    const a = autorDe(db, r.autorId)
    update((d) => {
      recipeDone(d, r.id)
      if (noGrupo && grupo) {
        const p = postToWall(d, grupo.id, `Fiz a receita ${a.da}: ${r.titulo}. Ficou boa!`)
        if (p) {
          p.titulo = r.titulo
          p.foto = r.foto
        }
      }
    })
    onClose()
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={r.titulo}
      title="Mostra o prato"
      footer={
        <button type="button" className="c-btn" disabled={!foto} onClick={registrar}>
          {foto ? `Registrar${completo ? ` · +${XP.receita} XP` : ''}` : 'Tira a foto primeiro'}
        </button>
      }
    >
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) setFoto(URL.createObjectURL(f))
          e.target.value = ''
        }}
      />
      {foto ? (
        <div className="c-photo" style={{ height: 220 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto} alt="Foto do seu prato" />
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="c-col c-ctr" style={{ height: 220, gap: 10, borderRadius: 'var(--c-r)', border: '2px dashed var(--c-line2)', background: 'var(--c-card2)', color: 'var(--c-text)', cursor: 'pointer', font: 'inherit' }}>
          <span className="c-lico a" style={{ width: 56, height: 56 }}>
            <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
          <b>Tirar foto do prato</b>
          <span className="c-xs c-mute">Abre a câmera do celular · ou escolhe da galeria</span>
        </button>
      )}
      <div className="c-row" style={{ gap: 8 }}>
        {foto && (
          <button type="button" className="c-btn sec sm in c-f1" onClick={() => input.current?.click()}>
            Tirar outra
          </button>
        )}
        <button type="button" className="c-btn sec sm in c-f1" onClick={() => setFoto(r.foto)}>
          Usar a foto da receita
        </button>
      </div>
      {grupo && (
        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-sm c-b" id="fiz-grupo">
              Mandar no mural {doGrupo(grupo.nome)}
            </span>
            <span className="c-xs c-mute">Só o grupo vê · 0 XP</span>
          </span>
          <button type="button" className={`c-sw${noGrupo ? ' on' : ''}`} aria-pressed={noGrupo} aria-labelledby="fiz-grupo" onClick={() => setNoGrupo((x) => !x)} />
        </div>
      )}
      <p className="c-xs c-mute">A foto fica só no seu celular. {completo ? `Receita feita vale +${XP.receita} XP: 1 por dia, até 2 por semana. Ler, salvar e mandar no grupo valem 0.` : 'Fica no seu histórico de receitas.'}</p>
    </Sheet>
  )
}

function NaoAchou() {
  const { db } = useDB()
  return (
    <Screen nav={false}>
      <div className="c-row" style={{ gap: 8, minHeight: 44 }}>
        <Link className="c-bk" href={R.dicas} aria-label="Voltar pras dicas">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      </div>
      <h1 className="c-d c-h1">Essa receita não tá aqui</h1>
      <p className="c-mute">{`As receitas ${dosNutris(db)} estão todas em Dicas.`}</p>
      <Link className="c-btn" href={`${R.dicas}?filtro=receitas`}>
        Ver as receitas
      </Link>
    </Screen>
  )
}

