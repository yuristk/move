'use client'
// CPremiumConfirmar · /premium/confirmar?plano=passe|anual|digital — o resumo antes de pagar (plano, preço total como o
// maior número, data e renovação), o que libera agora, quando chegam os físicos e o que limita direitos.
// "Continuar na loja" abre a loja simulada (Simulação: nenhuma cobrança) e chama buyPremium; "Agora não" do mesmo tamanho.
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState, type CSSProperties } from 'react'
import { Screen, ScreenSkeleton, TopBar, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { PRECOS, addDias, buyPremium, diaBR, premiumAgoraNao } from '@/lib/economy'
import type { DB, Reward } from '@/lib/types'
import { ModoGate, TemporadaEncerrada } from '../_components/Gate'
import { ComoCancelarSheet, LojaSheet, RegulamentoSheet } from '../_components/Folhas'
import { ArteTile } from '../_components/Tiles'
import { SvgBone, SvgCadeado, SvgPulseiraDourada } from '../_components/arte'
import { dataCurta, diaSemanaCurto, figurinhaDoPremio, ref } from '../_lib/premio'

type Plano = 'passe' | 'anual' | 'digital'
const reais = (v: number) => v.toFixed(2).replace('.', ',')

/** "8 figurinhas Ouro, 2 molduras, título, ícone e paleta, adesivos animados e cartão do treino" */
function fraseDigitais(lista: Reward[]) {
  const n = (t: string) => lista.filter((r) => r.tipo === t).length
  const partes: string[] = []
  if (n('figurinha-ouro')) partes.push(`${n('figurinha-ouro')} ${n('figurinha-ouro') === 1 ? 'figurinha Ouro' : 'figurinhas Ouro'}`)
  if (n('moldura')) partes.push(n('moldura') === 1 ? 'moldura' : `${n('moldura')} molduras`)
  if (n('titulo')) partes.push('título')
  if (n('icone')) partes.push('ícone e paleta')
  if (n('tema')) partes.push(n('tema') === 1 ? 'tema' : `${n('tema')} temas`)
  if (n('adesivos')) partes.push('adesivos animados')
  if (n('cartao')) partes.push('cartão do treino')
  return partes.length <= 1 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`
}

/** A arte de 42 px de cada marco alcançado, como no desenho (pulseira, tema, boné, academia). */
function ArteMarco({ db, r }: { db: DB; r: Reward }) {
  const fundo: CSSProperties = { flex: 1, height: 42, display: 'flex', borderRadius: 10, background: 'radial-gradient(80% 85% at 50% 55%, var(--c-card2) 0%, var(--c-frame) 100%)' }
  if (r.tipo === 'fisico')
    return (
      <span className="c-scope t-brasa a-laranja c-ctr" style={fundo}>
        {r.refs.includes('fisico:bone') ? <SvgBone w={54} h={35} mt={5} /> : <SvgPulseiraDourada w={56} h={37} mt={7} />}
      </span>
    )
  if (r.tipo === 'tema') {
    const t = ref(r, 'theme') ?? 'brasa'
    const pal = db.themes.find((x) => x.id === t)?.paletaPadrao ?? (t === 'brasa' ? 'rosa' : 'laranja')
    return (
      <span className={`c-scope t-${t} a-${pal}`} style={{ flex: 1, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, border: '1px solid var(--c-line2)' }}>
        <span className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz))' }}>
          Aa
        </span>
        <i style={{ display: 'block', width: 20, height: 10, borderRadius: 'calc(var(--c-br) * .4)', background: 'linear-gradient(180deg, var(--c-acc2), var(--c-acc3))' }} />
      </span>
    )
  }
  if (r.tipo === 'servico')
    return (
      <span className="c-photo c-scope t-brasa a-laranja" style={{ flex: 1, height: 42, display: 'block', borderRadius: 10, border: '2px solid var(--c-grp)', background: 'var(--c-card2)', ['--c-photo-ov' as string]: 'linear-gradient(180deg, transparent 25%, rgba(5,13,18,.85) 100%)' } as CSSProperties}>
        <img src="/fotos/academia.jpg" alt="" style={{ objectPosition: '60% 45%' }} />
        <span style={{ position: 'absolute', left: 6, bottom: 4, color: '#FFFFFF', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>1 mês</span>
      </span>
    )
  return (
    <span style={{ position: 'relative', flex: 1, height: 42, borderRadius: 10, overflow: 'hidden' }}>
      <ArteTile db={db} grupo={[r]} h={42} />
    </span>
  )
}

function Confirmar() {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const router = useRouter()
  const params = useSearchParams()
  const q = params.get('plano')
  const plano: Plano = q === 'anual' || q === 'digital' ? q : 'passe'
  const [folha, setFolha] = useState<null | 'loja' | 'regulamento' | 'cancelar'>(null)

  const p = S.passe(db)
  const T = p.temporada
  const compra = p.premium

  if (!modo.completo) {
    return <ModoGate label={`Premium · Temporada ${T.numero}`} titulo="Confirmar compra" voltar={R.passe} voltarLabel="Voltar pro Passe" texto="O Premium aparece só no modo Completo. No Leve e no Zen, nada de compra por aqui." />
  }

  if (compra) {
    return (
      <Screen nav={false} padTop={28}>
        <TopBar label={`Premium · Temporada ${T.numero}`} title="Você já tem o Premium" back={R.premium} backLabel="Voltar pro Premium" titleStyle={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }} />
        <section className="c-card" style={{ gap: 6 }}>
          <span className="c-lbl">Seu plano</span>
          <b className="c-lg">{compra.nome}</b>
          <span className="c-sm">{compra.renova ? `Renova em ${dataCurta(db, compra.valeAte)}, com aviso antes` : `Vale até ${diaSemanaCurto(compra.valeAte)} · não renova`}</span>
          <span className="c-xs c-mute">Nada a comprar de novo. Simulação: nenhuma cobrança.</span>
        </section>
        <div className="c-col" style={{ gap: 10 }}>
          <Link className="c-btn" href={R.premiumLiberado}>
            Ver o que liberou
          </Link>
          <Link className="c-btn sec" href={R.passe}>
            Voltar pro Passe
          </Link>
        </div>
      </Screen>
    )
  }

  if (S.temporadaAgora(db).terminou) return <TemporadaEncerrada titulo="Confirmar compra" />

  const alc = S.jaTeria(db).lista.filter((r) => plano !== 'digital' || r.digital)
  const fortes = alc.filter((r) => r.marco && (r.tipo === 'fisico' || r.tipo === 'servico' || r.tipo === 'tema'))
  const marcos = [...fortes, ...alc.filter((r) => r.marco && !fortes.includes(r))].slice(0, 4).sort((a, b) => a.nivel - b.nivel)
  const resto = alc.filter((r) => !marcos.includes(r))
  const restoDigital = resto.every((r) => r.digital)
  const futuros = S.premiumFuturos(db).filter((f) => plano !== 'digital' || f.reward.digital)
  const fisicos = alc.filter((r) => r.tipo === 'fisico')
  const hoje = diaBR(db.clock)
  const retira = addDias(hoje, 8)
  const dias = Array.from({ length: 7 }, (_, i) => addDias(hoje, i + 1))
  const dia = (d: string) => Number(d.slice(8))
  const temVale = plano !== 'digital' && !db.coupons.some((c) => c.tipo === 'vale')
  const nomePlano = plano === 'passe' ? `Passe da Temporada ${T.numero} · ${T.nome}` : plano === 'anual' ? 'Premium Anual · 4 temporadas' : 'Premium Digital'
  const validade = plano === 'passe' ? `Vale até ${dataCurta(db, T.fim)} · faltam ${p.faltamDias} dias` : plano === 'anual' ? `Vale até ${dataCurta(db, addDias(hoje, 365))} · renova com aviso` : `Renova todo mês · próxima em ${dataCurta(db, addDias(hoje, 30))}`
  const nomesFisicos = fisicos.map((r) => (r.refs.includes('fisico:bone') ? 'boné' : 'pulseira'))
  const fisicosTxt = nomesFisicos.length ? `${nomesFisicos.join(' e ').replace(/^./, (c) => c.toUpperCase())} a partir de ${diaSemanaCurto(retira)}` : ''
  const cobranca =
    plano === 'passe'
      ? [
          { t: 'Pagamento único', ico: 'pagamento' },
          { t: 'Não renova', ico: 'naoRenova' },
        ]
      : plano === 'anual'
        ? [
            { t: 'Por ano', ico: 'pagamento' },
            { t: 'Renova com aviso', ico: 'renova' },
          ]
        : [
            { t: 'Por mês', ico: 'pagamento' },
            { t: 'Renova todo mês', ico: 'renova' },
          ]

  const comprar = () => {
    update((d) => {
      buyPremium(d, plano)
    })
    setFolha(null)
    router.push(R.premiumLiberado)
  }

  return (
    <Screen nav={false} padTop={28}>
      {/* cabeçalho: voltar leva à escolha do plano; sair do fluxo é o "Agora não", lá embaixo */}
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <Link className="c-bk" href={R.premium} aria-label="Voltar pra escolha do plano">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Premium · Temporada {T.numero}</span>
          <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
            Confirmar compra
          </h1>
        </div>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Nada é cobrado aqui: a loja do celular confirma antes.
      </p>

      {/* 1. o resumo: plano, preço total como o maior número da tela, a data logo abaixo, renovação */}
      <section className="c-card hi" aria-labelledby="resumo-t" style={{ gap: 10 }}>
        <div className="c-row" style={{ gap: 14, alignItems: 'center' }}>
          <span aria-hidden="true" className="c-scope t-dourada a-ouro" style={{ position: 'relative', display: 'block', width: 64, height: 88, flex: 'none', borderRadius: 12, overflow: 'hidden', border: '2px solid var(--c-acc)', boxShadow: '0 8px 18px rgba(0,0,0,.35)', transform: 'rotate(calc(-4deg * var(--c-tilt)))' }}>
            <img src="/fotos/hero.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '42% 30%', display: 'block' }} />
            <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,13,18,.05) 0%, rgba(5,13,18,.35) 45%, rgba(5,13,18,.9) 100%)' }} />
            <i style={{ position: 'absolute', left: 6, right: 6, top: '54%', borderTop: '1.5px dashed rgba(255,255,255,.55)' }} />
            <span className="c-col c-ctr" style={{ position: 'absolute', left: 0, right: 0, bottom: 6, gap: 2, color: '#FFFFFF', textAlign: 'center' }}>
              <b className="c-d" style={{ fontSize: 'calc(28px * var(--c-dz))', lineHeight: 0.9, color: 'var(--c-acc)' }}>
                {plano === 'digital' ? 'D' : `T${T.numero}`}
              </b>
              <span style={{ font: '700 11px/1 var(--c-font)', letterSpacing: 0.8, textTransform: 'uppercase' }}>{plano === 'digital' ? 'Digital' : T.nome}</span>
            </span>
          </span>
          <div className="c-col c-f1" style={{ gap: 3 }}>
            <span className="c-lbl">Você vai comprar</span>
            <h2 id="resumo-t" className="c-d c-h3">
              {nomePlano}
            </h2>
            <p className="c-num" style={{ fontSize: 'calc(52px * var(--c-dz) * var(--c-fs))', marginTop: 2 }}>
              <span style={{ fontSize: '.45em' }}>R$ </span>
              {reais(PRECOS[plano])}
              {plano !== 'passe' && <span className="c-sm" style={{ fontWeight: 400, marginLeft: 6 }}>{plano === 'anual' ? 'por ano' : 'por mês'}</span>}
            </p>
          </div>
        </div>

        <p className="c-row c-bb" style={{ gap: 10, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', fontSize: 'calc(15px * var(--c-fs))', lineHeight: 1.25 }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--c-acc-t)', flex: 'none' }}>
            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
          </svg>
          <span>{validade}</span>
        </p>

        <ul className="c-g3" aria-label="Como funciona a cobrança" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 0, textAlign: 'center' }}>
          {cobranca.map((c, i) => (
            <li key={c.t} className="c-col" style={{ alignItems: 'center', gap: 5, padding: '0 4px', borderLeft: i ? 'var(--c-bw) solid var(--c-div)' : undefined }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--c-mute)' }}>
                {c.ico === 'pagamento' ? (
                  <>
                    <rect x="3" y="6" width="18" height="12" rx="2.5" />
                    <circle cx="12" cy="12" r="2.4" />
                    <path d="M6.5 9.5v5M17.5 9.5v5" />
                  </>
                ) : c.ico === 'naoRenova' ? (
                  <>
                    <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" />
                    <path d="M4 4v4h4" />
                    <path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" />
                    <path d="M3 21L21 3" />
                  </>
                ) : (
                  <>
                    <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" />
                    <path d="M4 4v4h4" />
                    <path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" />
                    <path d="M20 20v-4h-4" />
                  </>
                )}
              </svg>
              <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
                {c.t}
              </span>
            </li>
          ))}
          <li className="c-col" style={{ alignItems: 'center', gap: 5, padding: '0 4px', borderLeft: 'var(--c-bw) solid var(--c-div)' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--c-acc-t)' }}>
              <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />
            </svg>
            <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
              XP igual pra todo mundo
            </span>
          </li>
        </ul>

        {temVale && (
          <div className="c-row" style={{ gap: 12, padding: '9px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-acc-soft)', border: '1.5px dashed var(--c-acc-line)' }}>
            <span className="c-col c-ctr" style={{ gap: 0, flex: 'none', minWidth: 54 }}>
              <span className="c-lbl" style={{ color: 'var(--c-text)' }}>
                Vale
              </span>
              <b className="c-num c-ta" style={{ fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))' }}>
                R$ 30
              </b>
            </span>
            <span className="c-col c-f1" style={{ gap: 2, paddingLeft: 12, borderLeft: '1.5px dashed var(--c-acc-line)' }}>
              <b className="c-sm">Vale Profissional, na 1ª compra</b>
              <span className="c-xs" style={{ lineHeight: 1.35 }}>
                Pra 1ª aula com professor parceiro, com registro verificado.
              </span>
            </span>
          </div>
        )}
      </section>

      {/* 2. o que libera agora: os marcos Premium alcançados (régua, "Alcançado", cadeado pequeno), sem prêmio de sorte */}
      {alc.length > 0 && (
        <>
          <div className="c-sec">
            <h2 className="c-st">
              Libera agora {alc.length} {alc.length === 1 ? 'prêmio' : 'prêmios'}
            </h2>
            <span className="c-row c-xs c-mute" style={{ gap: 6, flex: 'none', whiteSpace: 'nowrap' }}>
              <img className="c-av xs me" src={S.me(db).foto} alt="" />
              níveis 1 a {p.nivel}
            </span>
          </div>
          {marcos.length > 0 && (
            <section className="c-col" aria-label={`Os ${marcos.length} marcos Premium que você já alcançou e que liberam com a compra`} style={{ gap: 0 }}>
              <div aria-hidden="true" style={{ position: 'relative', height: 38 }}>
                <i style={{ position: 'absolute', left: 0, right: 0, top: 17, height: 4, borderRadius: 2, background: 'var(--c-acc)' }} />
                <div style={{ position: 'relative', height: '100%', display: 'grid', gridTemplateColumns: `repeat(${Math.max(marcos.length, 1)}, minmax(0, 1fr))`, gap: 6, alignItems: 'center', justifyItems: 'center' }}>
                  {marcos.map((r) => (
                    <span key={r.id} className="c-lvl sm" style={{ ['--s' as string]: '30px' } as CSSProperties}>
                      <b style={{ fontSize: 'calc(14px * var(--c-fs))' }}>{r.nivel}</b>
                    </span>
                  ))}
                </div>
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: `repeat(${Math.max(marcos.length, 1)}, minmax(0, 1fr))`, gap: 6 }}>
                {marcos.map((r) => {
                  const nome = r.tipo === 'fisico' ? (r.refs.includes('fisico:bone') ? 'Boné TB3' : 'Pulseira dourada') : r.tipo === 'servico' ? 'Academia' : r.tipo === 'tema' ? `Tema ${db.themes.find((t) => r.refs.includes(`theme:${t.id}`))?.nome ?? ''}` : r.rotulo
                  const quando = r.tipo === 'fisico' ? `retira ${dataCurta(db, retira)}` : 'na hora'
                  const trava = r.travaTreinos ? S.premio(db, r.id)?.trava : null
                  return (
                    <li key={r.id} className="c-col" aria-label={`Nível ${r.nivel}, marco. ${r.nome}. ${r.tipo === 'fisico' ? `Físico: retira a partir de ${diaSemanaCurto(retira)}.${trava ? ` Você já tem ${trava.feitos} de ${trava.precisa} treinos validados fora de casa` : ''}` : r.tipo === 'servico' ? 'O cupom chega na hora' : 'Digital: libera na hora'}`} style={{ alignItems: 'center', gap: 4, padding: '0 0 8px', borderRadius: 'var(--c-r2)', background: 'var(--c-card-bg)', border: 'var(--c-bw) solid var(--c-line)', boxShadow: 'var(--c-card-sh)', overflow: 'hidden', textAlign: 'center', minWidth: 0 }}>
                      <span className="c-ctr" style={{ display: 'flex', alignSelf: 'stretch', height: 20, marginBottom: 2, background: 'var(--c-card2)', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>
                        Alcançado
                      </span>
                      <span style={{ position: 'relative', display: 'flex', alignSelf: 'stretch', margin: '0 6px' }}>
                        <ArteMarco db={db} r={r} />
                        <span aria-hidden="true" style={{ position: 'absolute', right: -4, bottom: -5, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
                          <SvgCadeado size={11} />
                        </span>
                      </span>
                      <span className="c-xs c-b" style={{ lineHeight: 1.15, padding: '2px 4px 0' }}>
                        {nome}
                      </span>
                      <span className="c-xs c-mute c-mta" style={{ lineHeight: 1.2, padding: '0 4px' }}>
                        {quando}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <div className="c-list" style={{ padding: '2px 14px', marginTop: 'calc(var(--c-gap) * -.3)' }}>
            {resto.length > 0 && (
              <div className="c-li" style={{ minHeight: 0, padding: '10px 0', cursor: 'default' }}>
                <span className="c-scope t-brasa a-laranja" aria-hidden="true" style={{ position: 'relative', width: 52, height: 40, flex: 'none', background: 'none' }}>
                  {(() => {
                    const ouro = resto.filter((r) => r.tipo === 'figurinha-ouro').map((r) => figurinhaDoPremio(db, r)?.numero ?? 0)
                    const nums = ouro.length >= 3 ? [ouro[0], ouro[1], ouro[ouro.length - 1]] : ouro.length ? ouro : [1, 2, 3]
                    const pos = [
                      { left: 0, top: 8, s: 26, rot: -12 },
                      { left: 13, top: 4, s: 28, rot: 3 },
                      { left: 26, top: 9, s: 26, rot: 14 },
                    ].slice(3 - Math.min(3, nums.length))
                    return nums.slice(0, 3).map((n, i) => (
                      <span key={i} className="c-fig g" style={{ position: 'absolute', left: pos[i].left, top: pos[i].top, width: pos[i].s, height: pos[i].s, borderWidth: 2, borderRadius: 8, padding: i < pos.length - 1 ? '0 0 0 3px' : 0, alignItems: i < pos.length - 1 ? 'flex-start' : undefined, transform: `rotate(${pos[i].rot}deg)` }}>
                        <span className="c-num" style={{ fontSize: 12 }}>
                          {n}
                        </span>
                      </span>
                    ))
                  })()}
                </span>
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <b className="c-sm">
                    {marcos.length ? 'E mais ' : ''}{resto.length} {restoDigital ? (resto.length === 1 ? 'digital' : 'digitais') : resto.length === 1 ? 'prêmio' : 'prêmios'}, na hora
                  </b>
                  <span className="c-xs c-mute" style={{ lineHeight: 1.35 }}>
                    {fraseDigitais(resto)}
                  </span>
                </span>
              </div>
            )}
            {futuros.length > 0 && (
              <div className="c-li" style={{ minHeight: 0, padding: '8px 0', cursor: 'default' }}>
                <span aria-hidden="true" style={{ width: 52, flex: 'none', display: 'flex', justifyContent: 'center', color: 'var(--c-acc-t)' }}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 21V4" />
                    <path d="M5 4h11l-2 4 2 4H5" />
                  </svg>
                </span>
                <span className="c-xs c-f1" style={{ lineHeight: 1.3 }}>
                  <b>Depois, mais {futuros.length}</b> até o nível 50, no seu ritmo
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {/* 3. quando chega: digital e cupons na hora; físicos a partir do 8º dia, depois dos 7 de arrependimento pela loja */}
      {fisicos.length > 0 && (
        <section className="c-card flat" aria-labelledby="quando-t" style={{ gap: 10, padding: '12px 14px' }}>
          <div className="c-col" style={{ gap: 2 }}>
            <h2 id="quando-t" className="c-sm c-b">
              {fisicosTxt}
            </h2>
            <p className="c-xs c-mute" style={{ lineHeight: 1.35 }}>
              Com documento com foto, no encontro TB3 ou num parceiro da Baixada. Nada vai pelo correio.
            </p>
          </div>
          <div role="img" aria-label={`Hoje, ${diaSemanaCurto(hoje)}, você compra. De ${dataCurta(db, dias[0])} a ${dataCurta(db, dias[6])} são os 7 dias pra desistir pela loja. A partir de ${diaSemanaCurto(retira)}, o 8º dia, você retira os físicos.`} style={{ display: 'grid', gridTemplateColumns: '44px repeat(7, minmax(0, 1fr)) 44px', columnGap: 4, rowGap: 5, alignItems: 'center', textAlign: 'center' }}>
            <span className="c-ctr c-num" style={{ display: 'flex', height: 30, borderRadius: 15, border: '2px dashed var(--c-text)', fontSize: 'calc(17px * var(--c-fs))' }}>
              {dia(hoje)}
            </span>
            {dias.map((d) => (
              <span key={d} className="c-ctr c-xs c-tn" style={{ display: 'flex', height: 26, borderRadius: 8, background: 'var(--c-card2)', color: 'var(--c-mute)' }}>
                {dia(d)}
              </span>
            ))}
            <span className="c-ctr c-num" style={{ display: 'flex', height: 30, borderRadius: 15, background: 'var(--c-inv)', color: 'var(--c-inv-text)', fontSize: 'calc(17px * var(--c-fs))' }}>
              {dia(retira)}
            </span>
            <span className="c-xs c-b">hoje</span>
            <span className="c-xs" style={{ gridColumn: '2 / 9', paddingTop: 4, borderTop: '1.5px dashed var(--c-line2)', lineHeight: 1.2 }}>
              7 dias pra desistir pela loja
            </span>
            <span className="c-xs c-b">retira</span>
          </div>
        </section>
      )}

      {/* 4. o que limita direitos, em destaque antes de pagar, e onde ler tudo */}
      <section className="c-col" aria-label="Antes de confirmar" style={{ gap: 6 }}>
        <p className="c-row c-sm" style={{ gap: 10, alignItems: 'flex-start' }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, color: 'var(--c-mute)', flex: 'none' }}>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
          </svg>
          <span>{plano === 'digital' ? 'Os digitais ficam na conta. Se a loja estornar, o Premium sai e eles voltam pra Alcançado.' : 'Físico e cupom valem 12 meses. Se a loja estornar, o Premium sai e o que você não retirou volta.'}</span>
        </p>
        <p className="c-row c-sm" style={{ gap: 10, alignItems: 'flex-start' }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, color: 'var(--c-mute)', flex: 'none' }}>
            <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <span>Só pra maiores de 18. A TB3 não vê o seu cartão.</span>
        </p>
        <div className="c-row" style={{ gap: 20, margin: '-8px 0 -10px' }}>
          <button type="button" className="c-lk" style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }} onClick={() => setFolha('regulamento')} aria-haspopup="dialog">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 3h7l5 5v13H7z" />
              <path d="M14 3v5h5M10 13h6M10 17h5" />
            </svg>
            Regulamento da T{T.numero}
          </button>
          <button type="button" className="c-lk" style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }} onClick={() => setFolha('cancelar')} aria-haspopup="dialog">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.5v.4M12 16.9h.01" />
            </svg>
            Como cancelar
          </button>
        </div>
      </section>

      {/* 5. ação: "Continuar na loja" (abre a loja simulada) e "Agora não" do mesmo tamanho; sem contagem regressiva */}
      <div className="c-col c-mta" style={{ gap: 10 }}>
        <button type="button" className="c-btn" onClick={() => setFolha('loja')} aria-haspopup="dialog" aria-label={`Continuar na loja: ${nomePlano}, ${reais(PRECOS[plano]).replace(',', ' reais e ')} centavos, ${plano === 'passe' ? 'pagamento único, não renova' : plano === 'anual' ? 'por ano, renova com aviso' : 'por mês, renova todo mês'}. A loja pede a sua confirmação antes de cobrar`}>
          Continuar na loja
        </button>
        <button
          type="button"
          className="c-btn sec"
          onClick={() => {
            update((d) => premiumAgoraNao(d))
            router.push(R.passe)
          }}
        >
          Agora não
        </button>
      </div>

      <LojaSheet open={folha === 'loja'} onClose={() => setFolha(null)} plano={plano} onConfirmar={comprar} />
      <RegulamentoSheet open={folha === 'regulamento'} onClose={() => setFolha(null)} />
      <ComoCancelarSheet open={folha === 'cancelar'} onClose={() => setFolha(null)} />
    </Screen>
  )
}

export default function PremiumConfirmarPage() {
  return (
    <Suspense fallback={<ScreenSkeleton nav={false} header="interna" />}>
      <Confirmar />
    </Suspense>
  )
}
