'use client'
// CPasseAbrir · /passe/abrir — o ritual de abrir os prêmios "pronto pra abrir", um por um (contador como stories),
// com a escolha do turbo (ativar ou guardar), o próximo do monte e a minifaixa grátis. Sem nada pra abrir: estado vazio honesto.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { Screen, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { XP, fmtNum, levelProgress, treinosParaXP } from '@/lib/economy'
import type { DB, Reward, RewardItem } from '@/lib/types'
import { ArteGrande, ArteMini, SvgEstrela, SvgMedalha, SvgRaio } from '@/app/premium/_components/arte'
import { CelulaFaixa } from '@/app/premium/_components/Faixa'
import { ModoGate } from '@/app/premium/_components/Gate'
import { abrirItem, comoChegou, detalhePremio, ehMedalha, faltamTreinosTxt, nomeItem, nomePremio, proximoDobro, simular, temUso, turboRodando, diaSemanaCurto } from '@/app/premium/_lib/premio'
import { horaCurta } from '@/lib/economy'
import { Restante } from './_components/Restante'

type Passo = { r: Reward; item: RewardItem | null }

/** A fila: cada item ainda fechado de cada prêmio pronto (o kit do 40 vira 2 passos). */
function filaDe(db: DB): Passo[] {
  return S.prontosPraAbrir(db).flatMap((r) => {
    const pend = r.itens.filter((i) => !i.aberto)
    return (pend.length ? pend : [null]).map((item) => ({ r, item }))
  })
}

const IcoRelogio = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
)
const IcoCalendario = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </svg>
)
const IcoEscudo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
)

/** As 3 linhas curtas do "como funciona" de cada tipo. */
function explicacao(db: DB, r: Reward, item: RewardItem | null, xp: boolean): { ico: ReactNode; b: string; t: string }[] {
  const dobro = proximoDobro(db)
  if (item?.tipo === 'turbo' || (!item && r.tipo === 'turbo')) {
    const base = XP.treino + XP.junto
    const rodando = turboRodando(db)
    return [
      { ico: <span className="c-num" style={{ fontSize: 'calc(17px * var(--c-fs))', lineHeight: 1.1 }}>×2</span>, b: 'Dobra treino e junto', t: xp ? ` por 24 h: +${base} vira +${base * 2}` : ' por 24 h' },
      rodando
        ? { ico: <IcoRelogio />, b: 'Já tem um turbo rodando', t: ` até ${diaSemanaCurto(rodando)}, ${horaCurta(rodando)}: esse fica guardado` }
        : { ico: <IcoRelogio />, b: 'Ativa quando quiser', t: ': fica guardado no Passe' },
      dobro
        ? { ico: <IcoCalendario />, b: 'Não soma', t: dobro.hoje ? ' com o dobro de hoje: o máximo é o dobro' : ` com o dobro de ${dobro.texto}` }
        : { ico: <IcoCalendario />, b: 'O máximo é o dobro', t: ': não soma com outro dobro' },
    ]
  }
  if (ehMedalha(item)) {
    return [
      { ico: <SvgEstrela size={16} />, b: 'Vai pro seu Perfil', t: ', na vitrine, se você quiser mostrar' },
      { ico: <IcoRelogio />, b: 'Fica pra sempre', t: ': nunca zera, nem na T2' },
      { ico: <IcoEscudo />, b: `Todo mundo no ${r.nivel} ganha`, t: ', é presença, não velocidade' },
    ]
  }
  switch (r.tipo) {
    case 'figurinha':
    case 'figurinha-ouro':
      return [
        { ico: <SvgEstrela size={16} />, b: detalhePremio(db, r), t: '' },
        { ico: <IcoRelogio />, b: 'Fica no álbum pra sempre', t: ': aparece no seu Perfil' },
        { ico: <IcoEscudo />, b: 'Sem sorte', t: ': sai pelo nível, todo mundo ganha a mesma' },
      ]
    case 'fisico':
      return [
        { ico: <IcoEscudo />, b: 'Retira com documento com foto', t: ': RG ou CNH, só maiores de 18' },
        { ico: <IcoCalendario />, b: 'No encontro TB3 ou num parceiro', t: ': nada vai pelo correio' },
        { ico: <IcoRelogio />, b: 'O vale dura 12 meses', t: ': QR e código de 8 letras' },
      ]
    case 'servico':
      return [
        { ico: <IcoCalendario />, b: r.refs.includes('servico:aula-aberta') ? 'Você escolhe a turma' : 'Os dias começam quando você ativar', t: r.refs.includes('servico:aula-aberta') ? ': natação, corrida ou funcional' : ': nada corre antes' },
        { ico: <IcoEscudo />, b: 'Professor com registro verificado', t: '' },
        { ico: <IcoRelogio />, b: 'Cupom com QR, uso único', t: ': vale 12 meses' },
      ]
    case 'escudo':
      return [
        { ico: <IcoEscudo />, b: 'Segura a sua parte', t: ' da sequência numa semana difícil' },
        { ico: <IcoCalendario />, b: '1 por grupo a cada 4 semanas', t: '' },
        { ico: <IcoRelogio />, b: 'Fica guardado no Passe', t: ' até você precisar' },
      ]
    default:
      return [
        { ico: <SvgEstrela size={16} />, b: detalhePremio(db, r) || nomePremio(db, r), t: '' },
        temUso(r) ? { ico: <IcoRelogio />, b: 'Usa agora ou depois', t: ': troca quando quiser em Personalizar' } : { ico: <IcoRelogio />, b: 'Fica guardado', t: ' no seu Perfil' },
        { ico: <IcoEscudo />, b: 'É seu pra sempre', t: ': não some na T2' },
      ]
  }
}

export default function AbrirPremiosPage() {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const toast = useToast()
  const router = useRouter()
  const [abertos, setAbertos] = useState<{ chave: string; r: Reward; item: RewardItem | null; nome: string; msg: string | null }[]>([])

  if (modo.zen) {
    return (
      <ModoGate label="Passe da temporada" titulo="Abrir prêmios" texto="No Zen o passe fica escondido e nenhum prêmio aparece. O XP continua contando por trás, e o que você ganhou fica guardado pra quando quiser ver." voltar={R.inicio} voltarLabel="Voltar pro Início" />
    )
  }

  const fila = filaDe(db)
  const atual = fila[0]
  const lp = levelProgress(S.me(db).xp)

  if (!atual) return <Restante abertos={abertos} />

  const { r, item } = atual
  const total = abertos.length + fila.length
  const pos = abertos.length + 1
  const titulo = item && r.itens.length > 1 ? nomeItem(item) : nomePremio(db, r)
  const ehTurbo = item?.tipo === 'turbo' || (!item && r.tipo === 'turbo')
  const rodando = turboRodando(db)
  const como = comoChegou(db, r)
  const rotuloTopo = r.itens.length > 1 ? nomePremio(db, r) : r.faixa === 'premium' ? 'Premium' : r.rotulo
  const prox = fila[1] ?? null

  const fazer = (acao: 'guardar' | 'ativar' | 'usar', depois?: () => void) => {
    const res = simular(db, (d) => abrirItem(d, r.id, acao))
    update((d) => {
      abrirItem(d, r.id, acao)
    })
    // onde o prêmio guardado foi parar, dito do jeito certo (medalha no Perfil, figurinha no álbum)
    const onde = ehMedalha(item) ? 'Guardada no Perfil' : r.tipo === 'figurinha' || r.tipo === 'figurinha-ouro' ? 'Colada no álbum' : r.tipo === 'fisico' || r.tipo === 'servico' ? 'Esperando no Resgate' : 'Guardado no Passe'
    setAbertos((a) => [...a, { chave: `${r.id}-${item?.id ?? 'x'}`, r, item, nome: titulo, msg: res.ok ? (res.msg ?? onde) : null }])
    if (navigator.vibrate && db.settings.vibracao) navigator.vibrate(12)
    if (!res.ok) toast(res.msg)
    else if (res.msg) toast(res.msg)
    else toast(<><b>{titulo}</b>: {onde.charAt(0).toLowerCase() + onde.slice(1)}</>)
    depois?.()
  }

  // botões da escolha (dois do mesmo tamanho, um embaixo do outro)
  let principal: ReactNode
  let secundario: ReactNode = (
    <button type="button" className="c-btn sec" onClick={() => fazer('guardar')}>
      Guardar pra depois
    </button>
  )
  if (ehTurbo) {
    principal = (
      <button type="button" className="c-btn" disabled={!!rodando} aria-describedby={rodando ? 'turbo-rodando' : undefined} onClick={() => fazer('ativar')}>
        <SvgRaio size={20} />
        Ativar agora
      </button>
    )
  } else if (r.tipo === 'fisico' || r.tipo === 'servico') {
    const lbl = r.tipo === 'fisico' ? 'Abrir e ver a retirada' : r.refs.includes('servico:aula-aberta') ? 'Abrir e escolher a turma' : 'Abrir e ativar'
    principal = (
      <button type="button" className="c-btn" onClick={() => fazer('guardar', () => router.push(R.resgate(r.id)))}>
        {lbl}
      </button>
    )
  } else if (!item || item.tipo !== 'turbo') {
    if (temUso(r) && (r.itens.filter((i) => !i.aberto).length <= 1)) {
      principal = (
        <button type="button" className="c-btn" onClick={() => fazer('usar')}>
          Usar agora
        </button>
      )
    } else {
      const lbl = r.tipo === 'figurinha' || r.tipo === 'figurinha-ouro' ? 'Colar no álbum' : ehMedalha(item) ? 'Guardar no Perfil' : 'Guardar'
      principal = (
        <button type="button" className="c-btn" onClick={() => fazer('guardar')}>
          {lbl}
        </button>
      )
      secundario = (
        <Link className="c-btn sec" href={R.perfil}>
          Ver no Perfil
        </Link>
      )
    }
  }

  // minifaixa: 2 níveis antes, o atual, 2 depois (só a faixa grátis)
  const n = lp.nivel
  const janela = [n - 2, n - 1, n, n + 1, n + 2]

  return (
    <Screen nav={false} padTop={28}>
      {/* topo: de qual marco vêm os prêmios, contador "1 de 2" em segmentos e fechar */}
      <div className="c-row" style={{ gap: 12 }}>
        <div className="c-col c-f1" style={{ gap: 8 }}>
          <div className="c-row c-sb" style={{ gap: 8 }}>
            <span className="c-lbl c-row" style={{ gap: 5, color: 'var(--c-acc-t)', minWidth: 0 }}>
              <SvgEstrela size={12} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{modo.completo ? `Nível ${r.nivel} · ${rotuloTopo}` : rotuloTopo}</span>
            </span>
            <span className="c-xs c-b c-tn" style={{ flex: 'none' }}>
              {pos} de {total}
            </span>
          </div>
          <div role="img" aria-label={`Prêmio ${pos} de ${total}${modo.completo ? ` do nível ${r.nivel}` : ''}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`, gap: 4 }}>
            {Array.from({ length: total }, (_, i) => (
              <i key={i} style={{ display: 'block', height: 4, borderRadius: 2, background: i < pos ? 'var(--c-acc)' : 'var(--c-card2)' }} />
            ))}
          </div>
        </div>
        <Link className="c-icobtn sm" href={R.passe} aria-label="Fechar e voltar pro Passe">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </div>

      {/* 1. o pico: o prêmio aberto, arte grande; o próximo espera atrás, no monte */}
      <section className="c-col c-ctr" aria-labelledby="abrir-t" style={{ gap: 3, position: 'relative' }}>
        <div style={{ position: 'relative', width: '100%', height: 132, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: 290, height: 290, margin: '-145px 0 0 -145px', borderRadius: '50%', background: 'repeating-conic-gradient(from 4deg, color-mix(in srgb, var(--c-acc) 22%, transparent) 0deg 7deg, transparent 7deg 22.5deg)', WebkitMaskImage: 'radial-gradient(closest-side, var(--c-text) 25%, transparent 100%)', maskImage: 'radial-gradient(closest-side, var(--c-text) 25%, transparent 100%)', opacity: 'calc(.4 + .6 * var(--c-glow))' }} />
          <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: 220, height: 220, margin: '-110px 0 0 -110px', borderRadius: '50%', background: 'radial-gradient(closest-side, color-mix(in srgb, var(--c-acc) calc(42% * var(--c-glow)), transparent) 0%, transparent 100%)' }} />
          <svg aria-hidden="true" width="354" height="132" viewBox="0 0 354 146" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', maxWidth: '100%' }}>
            <rect x="52" y="18" width="8" height="15" rx="2" transform="rotate(-24 56 25)" style={{ fill: 'var(--c-fire)' }} />
            <rect x="26" y="90" width="6" height="12" rx="2" transform="rotate(50 29 96)" style={{ fill: 'var(--c-grp)' }} />
            <rect x="76" y="118" width="6" height="11" rx="2" transform="rotate(32 79 123)" style={{ fill: 'var(--c-acc)' }} />
            <rect x="292" y="14" width="8" height="15" rx="2" transform="rotate(18 296 21)" style={{ fill: 'var(--c-acc)' }} />
            <rect x="320" y="86" width="6" height="13" rx="2" transform="rotate(-40 323 92)" style={{ fill: 'var(--c-fire)' }} />
            <rect x="272" y="120" width="5" height="10" rx="2" transform="rotate(-15 274 125)" style={{ fill: 'var(--c-grp)' }} />
            <circle cx="86" cy="52" r="3" style={{ fill: 'var(--c-grp)' }} />
            <circle cx="22" cy="44" r="2.5" style={{ fill: 'var(--c-text)' }} />
            <circle cx="332" cy="50" r="3" style={{ fill: 'var(--c-grp)' }} />
            <circle cx="262" cy="64" r="2.5" style={{ fill: 'var(--c-acc)' }} />
            <path d="M44 60c.5 4 2.5 6 6.5 6.5-4 .5-6 2.5-6.5 6.5-.5-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5z" style={{ fill: 'var(--c-text)' }} />
            <path d="M312 110c.5 4 2.5 6 6.5 6.5-4 .5-6 2.5-6.5 6.5-.5-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5z" style={{ fill: 'var(--c-text)' }} />
          </svg>
          <span role="img" aria-label={`Arte de ${titulo}${prox ? `. Atrás, ${prox.item ? nomeItem(prox.item) : nomePremio(db, prox.r)} esperando` : ''}`} style={{ position: 'relative', width: prox ? 166 : 118, height: 118, display: 'block' }}>
            {prox && (
              <span aria-hidden="true" style={{ position: 'absolute', zIndex: 1, right: 0, top: 12, width: 94, height: 94, borderRadius: 'calc(var(--c-r) + 8px)', background: 'var(--c-card-bg), var(--c-card)', border: 'var(--c-bw) solid var(--c-line2)', boxShadow: 'var(--c-card-sh)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8, transform: 'rotate(calc(10deg * var(--c-tilt) + 4deg))' }}>
                {ehMedalha(prox.item) ? <SvgMedalha w={30} h={36} /> : <span style={{ display: 'flex', transform: 'scale(.8)', transformOrigin: 'right center' }}><ArteMini db={db} r={prox.r} /></span>}
              </span>
            )}
            <ArteGrande db={db} r={r} item={item} xp={modo.completo} />
          </span>
        </div>
        <h1 id="abrir-t" className="c-d c-x" style={{ position: 'relative', marginTop: 4, textAlign: 'center' }}>
          {titulo}
        </h1>
        <p className="c-row c-sm c-mute" style={{ position: 'relative', gap: 8, justifyContent: 'center', flexWrap: 'wrap', textAlign: 'center' }}>
          {r.faixa === 'premium' ? (
            <span>Liberado pelo Premium{modo.completo ? ` · nível ${r.nivel}` : ''}</span>
          ) : como && como.pessoas.length ? (
            <>
              <span className="c-stk">
                {como.pessoas.slice(0, 3).map((p) => (
                  <img key={p.id} className="c-av xs g" src={p.foto} alt={p.nome} />
                ))}
              </span>
              <span>
                Chegou {modo.completo ? `no ${r.nivel} ` : ''}
                {como.texto} com <b style={{ color: 'var(--c-text)' }}>{S.juntarNomes(db, como.pessoas.map((p) => p.id), false)}</b>
              </span>
            </>
          ) : (
            <span>
              Chegou{modo.completo ? ` no ${r.nivel}` : ''} {como?.texto ?? ''}
            </span>
          )}
        </p>
      </section>

      {/* 2. explicação curta: o que faz, quando vale, o limite */}
      <ul className="c-card" aria-label={`Como funciona: ${titulo}`} style={{ listStyle: 'none', margin: 0, gap: 8, padding: '11px 16px' }}>
        {explicacao(db, r, item, modo.completo).map((l, i) => (
          <li key={i} id={ehTurbo && i === 1 && rodando ? 'turbo-rodando' : undefined} className="c-row" style={{ gap: 10, alignItems: 'flex-start' }}>
            <span className="c-ta" aria-hidden="true" style={{ width: 22, flex: 'none', display: 'flex', justifyContent: 'center' }}>
              {l.ico}
            </span>
            <span className="c-sm">
              <b>{l.b}</b>
              {l.t}
            </span>
          </li>
        ))}
      </ul>

      {/* 3. a escolha: dois botões do mesmo tamanho */}
      <div className="c-col" style={{ gap: 8 }}>
        {principal}
        {secundario}
      </div>

      {/* 4. o próximo do monte */}
      {prox && (
        <section className="c-card" aria-label={`Próximo prêmio, ${pos + 1} de ${total}: ${prox.item ? nomeItem(prox.item) : nomePremio(db, prox.r)}, pronto pra abrir`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '10px 12px' }}>
          <span aria-hidden="true" style={{ width: 48, height: 48, flex: 'none', borderRadius: 14, background: 'var(--c-acc-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {ehMedalha(prox.item) ? <SvgMedalha w={32} h={38} /> : <ArteMini db={db} r={prox.r} />}
          </span>
          <span className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
            <span className="c-lbl">{ehMedalha(prox.item) ? 'Medalha' : prox.r.faixa === 'premium' ? 'Premium' : prox.r.rotulo}</span>
            <span className="c-d c-h3" style={{ overflowWrap: 'anywhere' }}>
              {ehMedalha(prox.item) ? (prox.item!.nome.match(/"([^"]+)"/)?.[1] ?? nomeItem(prox.item!)) : prox.item && prox.r.itens.length > 1 ? nomeItem(prox.item) : nomePremio(db, prox.r)}
            </span>
            <span className="c-xs c-b c-tsel">{fila.length > 2 ? `Pronto pra abrir · e mais ${fila.length - 2}` : ehMedalha(prox.item) ? 'Pronta pra abrir' : 'Pronto pra abrir'}</span>
          </span>
          <button type="button" className="c-btn sec sm" onClick={() => fazer('guardar')}>
            Abrir o próximo
          </button>
        </section>
      )}

      {/* 5. a minifaixa (só a faixa grátis e a régua, nada de Premium) */}
      <section className="c-col" aria-labelledby="faixa-t" style={{ gap: 4 }}>
        <div className="c-row c-sb" style={{ gap: 8 }}>
          <h2 id="faixa-t" className="c-lbl">
            Sua trilha
          </h2>
          {n < 50 && (
            <span className="c-xs c-tn">
              {modo.completo ? (
                <>
                  <b>{fmtNum(lp.feito)}</b>
                  <span className="c-mute">
                    {' '}
                    / {fmtNum(lp.total)} XP · faltam {fmtNum(lp.faltam)} pro {n + 1}
                  </span>
                </>
              ) : (
                <span className="c-mute">{faltamTreinosTxt(treinosParaXP(db, lp.faltam))} pro próximo</span>
              )}
            </span>
          )}
        </div>
        <Link
          href={R.passe}
          aria-label={`Ver no Passe. ${modo.completo ? `Nível ${n} de 50. ` : ''}${modo.completo && n < 50 ? `${lp.feito} de ${lp.total} XP, faltam ${lp.faltam} pro ${n + 1}` : ''}`}
          style={{ display: 'block', margin: '0 -18px', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(90deg, transparent 0, var(--c-text) 34px, var(--c-text) calc(100% - 34px), transparent 100%)', maskImage: 'linear-gradient(90deg, transparent 0, var(--c-text) 34px, var(--c-text) calc(100% - 34px), transparent 100%)', textDecoration: 'none', color: 'inherit' }}
        >
          <span aria-hidden="true" style={{ display: 'flex' }}>
            {janela.map((k, i) =>
              k < 1 || k > 50 ? (
                <span key={`v${i}`} style={{ flex: 'none', width: 90, marginLeft: i === 0 ? -49 : undefined }} />
              ) : (
                <CelulaFaixa key={k} db={db} n={k} width={k === n ? 128 : 90} xp={modo.completo} atual={k === n} style={i === 0 ? { marginLeft: -49 } : undefined} />
              ),
            )}
          </span>
        </Link>
      </section>
    </Screen>
  )
}
