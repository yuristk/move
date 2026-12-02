'use client'
// CPremium · /premium — o que você já teria, o que ainda vem no seu ritmo, grátis e Premium lado a lado,
// os 3 planos e "Agora não" do mesmo tamanho do "Continuar". Com o Premium ativo: o plano e "Cancelar Premium (simulação)".
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type CSSProperties } from 'react'
import { Screen, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { PRECOS, XP, addDias, diaBR, fmtNum, fmtReais, premiumAgoraNao } from '@/lib/economy'
import type { Reward } from '@/lib/types'
import { ModoGate, TemporadaEncerrada } from './_components/Gate'
import { CancelarPremiumSheet, RegulamentoSheet } from './_components/Folhas'
import { ArteTile, TilePremium, agruparPremium, fraseResto, linkDoTile, rotuloTile } from './_components/Tiles'
import { dataCurta, diaSemanaCurto, figurinhaDoPremio, liberadosDaCompra } from './_lib/premio'
import { fotoNutri, nomesNutris } from '@/lib/pessoa'

type Plano = 'passe' | 'anual' | 'digital'

const reais = (v: number) => v.toFixed(2).replace('.', ',')
const ckSvg = (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)

export default function PremiumPage() {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const toast = useToast()
  const router = useRouter()
  const [plano, setPlano] = useState<Plano>('passe')
  const [folha, setFolha] = useState<null | 'regulamento' | 'cancelar'>(null)

  const p = S.passe(db)
  const compra = p.premium
  const T = p.temporada

  if (!modo.completo) {
    return (
      <ModoGate
        label={`Temporada ${T.numero} · ${T.nome}`}
        titulo="Premium"
        voltar={R.passe}
        voltarLabel="Voltar pro Passe"
        texto={modo.leve ? 'No Leve, o Passe mostra só os prêmios de verdade da faixa grátis. O Premium e os números de XP aparecem no modo Completo.' : 'No Zen, o passe fica escondido e nenhum prêmio aparece. O Premium aparece só no modo Completo.'}
      >
        {compra && (
          <section className="c-card" style={{ gap: 8 }}>
            <span className="c-lbl">Seu plano</span>
            <b className="c-sm">
              {compra.nome} · {compra.renova ? `renova em ${dataCurta(db, compra.valeAte)}` : `vale até ${diaSemanaCurto(compra.valeAte)}`}
            </b>
            <button type="button" className="c-btn sec" onClick={() => setFolha('cancelar')}>
              Cancelar Premium (simulação)
            </button>
          </section>
        )}
        <CancelarPremiumSheet open={folha === 'cancelar'} onClose={() => setFolha(null)} />
      </ModoGate>
    )
  }

  if (S.temporadaAgora(db).terminou && !compra) return <TemporadaEncerrada titulo="Premium" />

  const ja = S.jaTeria(db)
  const liberados = liberadosDaCompra(db, compra)
  const lista: Reward[] = compra ? liberados : ja.lista
  const { grupos, resto } = agruparPremium(lista)
  const futuros = S.premiumFuturos(db)
  const proj = S.projecaoFim(db)
  const fisicos = lista.filter((r) => r.tipo === 'fisico')
  const fisicosEm = compra?.fisicosAPartirDe ?? `${addDias(diaBR(db.clock), 8)}T00:00:00-03:00`
  const agora = S.treinoDeAgora(db)
  const prevHoje = agora ? S.previsaoXP(db, agora.session.id) : null
  const temVale = db.coupons.some((c) => c.tipo === 'vale')
  const ocultar = !!db.settings.ocultarPreviasPremium

  // os que ainda vêm: os marcos em cartão, o resto (figurinhas Ouro) em linha
  const futMarcos = futuros.filter((f) => f.reward.marco).slice(0, 3)
  const futResto = futuros.filter((f) => !futMarcos.includes(f))
  const ouroResto = futResto.filter((f) => f.reward.tipo === 'figurinha-ouro')

  const tileFuturo = (f: (typeof futuros)[number], i: number) => {
    const r = f.reward
    const nome =
      r.tipo === 'tema'
        ? (db.themes.find((t) => r.refs.includes(`theme:${t.id}`))?.nome ?? r.rotulo)
        : r.tipo === 'moldura'
          ? (db.frames.find((f) => r.refs.includes(`frame:${f.id}`))?.nome ?? r.rotulo)
          : r.tipo === 'fechamento'
            ? 'Fechei a T1 dourado'
            : r.tipo === 'fisico'
              ? r.refs.includes('fisico:bone')
                ? 'Boné TB3'
                : 'Pulseira dourada'
              : r.tipo === 'servico'
                ? 'Academia 1 mês'
                : r.tipo === 'icone'
                  ? 'Ícone e paleta dourados'
                  : r.rotulo
    const ultimo = r.nivel === 50 && proj.fecha && proj.data
    const linha = i === 0 ? `faltam ${fmtNum(f.faltam)} XP` : ultimo ? `perto de ${dataCurta(db, proj.data!)}` : `faltam ${fmtNum(f.faltam)} XP`
    const hojePassa = i === 0 && prevHoje && prevHoje.total >= f.faltam
    return (
      <li key={r.id} className="c-col" style={{ gap: 4 }} aria-label={`Nível ${r.nivel}${r.marco ? ', marco' : ''}: ${r.nome}. ${ultimo ? `Faltam ${fmtNum(f.faltam)} XP; no seu ritmo, ${fmtNum(proj.mediaSemana)} XP por semana, por volta de ${dataCurta(db, proj.data!)}` : `Faltam ${fmtNum(f.faltam)} XP${hojePassa ? ', o treino de hoje já passa' : ''}`}`}>
        <span aria-hidden="true" style={{ position: 'relative', display: 'block', height: 54, borderRadius: 'var(--c-r2)', overflow: 'hidden', border: 'var(--c-bw) solid var(--c-line)' }}>
          <ArteTile db={db} grupo={[r]} />
        </span>
        <span style={{ position: 'relative', display: 'block', height: 0 }} aria-hidden="true">
          <span className="c-lvl sm" aria-hidden="true" style={{ ['--s' as string]: '26px', position: 'absolute', left: 5, top: -50, opacity: i === 0 ? 1 : 0.7 } as CSSProperties}>
            <b style={{ fontSize: 12 }}>{r.nivel}</b>
          </span>
        </span>
        <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
          {nome}
        </span>
        <span className={`c-xs ${i === 0 ? 'c-ta c-b' : 'c-mute'}`} style={{ lineHeight: 1.25 }}>
          {linha}
        </span>
      </li>
    )
  }
  const restaurar = () => {
    const ativa = db.purchases.find((x) => x.status === 'ativa')
    if (ativa && compra) toast(<>Compra restaurada: <b>{compra.nome}</b> ativo</>)
    else toast('Nenhuma compra encontrada nesta conta da loja.')
  }

  const agoraNao = () => {
    update((d) => premiumAgoraNao(d))
    router.push(R.passe)
  }

  const planos: { id: Plano; nome: string; preco: number; por: string; aria: string }[] = [
    { id: 'passe', nome: 'Passe da Temporada', preco: PRECOS.passe, por: 'pagamento único', aria: `Passe da Temporada, ${reais(PRECOS.passe).replace(',', ' reais e ')} centavos, pagamento único, não renova. Vale até ${dataCurta(db, T.fim)}, faltam ${p.faltamDias} dias. Toda a faixa Premium, com físicos e serviço.${temVale ? '' : ' Na primeira compra, Vale Profissional de 30 reais.'}` },
    { id: 'anual', nome: 'Anual', preco: PRECOS.anual, por: 'por ano', aria: `Anual, ${reais(PRECOS.anual).replace(',', ' reais e ')} centavos por ano. 4 passes, este e os 3 próximos, o Vale Profissional na primeira compra e a camisa Fecha-Trilha já na primeira trilha fechada. Renova por ano, com aviso 30 dias antes` },
    { id: 'digital', nome: 'Premium Digital', preco: PRECOS.digital, por: 'por mês', aria: `Premium Digital, ${reais(PRECOS.digital).replace(',', ' reais e ')} centavos por mês. Só os prêmios digitais da faixa Premium, sem físico, serviço nem Vale. Renova todo mês; cancela na loja quando quiser` },
  ]

  return (
    <Screen nav={false} padTop={28}>
      {/* cabeçalho: volta pro Passe ou fecha pro Início */}
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <Link className="c-bk" href={R.passe} aria-label="Voltar pro passe da temporada">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">
            Temporada {T.numero} · {T.nome}
          </span>
          <h1 className="c-d c-h1">Premium</h1>
        </div>
        <Link className="c-icobtn sm" href={R.inicio} aria-label="Fechar e voltar pro Início">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Mesmo XP pra todo mundo. Mais prêmio em cada marco.
      </p>

      {/* 1. o pico: o que você já teria (ou já liberou), arte inteira com cadeado pequeno */}
      {lista.length > 0 && (
        <section className="c-card hi" aria-label={compra ? `Seu Premium liberou ${lista.length} prêmios, dos níveis 1 a ${p.nivel}` : `No Premium você já teria ${lista.length} prêmios, dos níveis 1 a ${p.nivel}`}>
          <div className="c-row" style={{ gap: 12 }}>
            <div className="c-lvl" role="img" aria-label={`Você está no nível ${p.nivel} de 50 do passe`} style={{ ['--s' as string]: '44px' } as CSSProperties}>
              <small>Nível</small>
              <b>{p.nivel}</b>
            </div>
            <div className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-lbl">{compra ? `Seu Premium, até o nível ${p.nivel}` : `No Premium, até o nível ${p.nivel}`}</span>
              <h2 className="c-d c-h2">
                {compra ? 'Liberou ' : 'Você já teria '}
                <span className="c-ta">
                  {lista.length} {lista.length === 1 ? 'prêmio' : 'prêmios'}
                </span>
              </h2>
            </div>
          </div>
          <ul className="c-g3" style={{ listStyle: 'none', margin: 0, padding: 0, gap: '10px 8px' }}>
            {grupos.map((g) => {
              const rt = rotuloTile(db, g)
              const href = linkDoTile(g)
              const figs = g[0].tipo === 'figurinha-ouro' ? g.map((x) => figurinhaDoPremio(db, x)?.nome).join(', ') : ''
              return (
                <TilePremium
                  key={g[0].id}
                  db={db}
                  grupo={g}
                  aberto={!!compra}
                  href={href}
                  nome={rt.nome}
                  aria={`${rt.nome}, ${rt.selo.toLowerCase()}, ${compra ? 'liberado' : 'alcançado'}.${figs ? ` Cidades: ${figs}.` : ''}${href ? ' Toque pra ver como fica no seu app' : ''}`}
                  selo={
                    <span className="c-tag ov" style={{ position: 'absolute', left: 5, top: 5, height: 22, padding: '0 7px' }}>
                      {rt.selo}
                    </span>
                  }
                />
              )
            })}
          </ul>
          {resto.length > 0 && (
            <p className="c-xs c-mute" style={{ marginTop: -2 }}>
              E mais {resto.length}: {fraseResto(db, resto)}.
            </p>
          )}
          <div className="c-row" style={{ gap: 10, alignItems: 'flex-start', padding: '10px 12px', margin: '0 -4px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
            <span className="c-ta" aria-hidden="true" style={{ display: 'flex', marginTop: 1 }}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
              </svg>
            </span>
            <p className="c-col c-f1" style={{ gap: 2 }}>
              <b className="c-sm">{compra ? 'Liberados na hora, inclusive os dos níveis que você já tinha passado.' : 'Liberam na hora, inclusive os dos níveis que você já passou.'}</b>
              {fisicos.length > 0 && compra?.plano !== 'digital' && <span className="c-xs c-mute">Físicos: a partir de {diaSemanaCurto(fisicosEm)}, nos encontros ou num parceiro.</span>}
            </p>
          </div>
        </section>
      )}

      {/* 2. o que ainda vem até o fim da temporada, com a projeção honesta */}
      {futuros.length > 0 && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Até {Number(T.fim.slice(8))} de {['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][Number(T.fim.slice(5, 7)) - 1]}</h2>
            <span className="c-xs c-mute">{proj.fecha ? `mais ${futuros.length}, no seu ritmo` : `mais ${futuros.length} na trilha`}</span>
          </div>
          <section className="c-card" style={{ padding: 12 }} aria-label={`Prêmios Premium que ainda vêm até o fim da temporada: ${futuros.length}. ${proj.fecha && proj.data ? `No seu ritmo você chega ao nível 50 por volta de ${dataCurta(db, proj.data)}` : `No seu ritmo você chega perto do nível ${proj.nivelNoFim}`}`}>
            <ol className="c-g3" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 8 }}>
              {futMarcos.map(tileFuturo)}
            </ol>
            {futResto.length > 0 && proj.fecha && (
              <p className="c-xs c-mute" style={{ marginTop: -4 }}>
                {ouroResto.length === futResto.length
                  ? `E mais ${ouroResto.length} ${ouroResto.length === 1 ? 'figurinha Ouro, no nível' : 'figurinhas Ouro, nos níveis'} ${ouroResto.map((f) => f.reward.nivel).join(' e ').replace(/ e (?=.* e )/g, ', ')}.`
                  : `E mais ${futResto.length}, nos níveis ${futResto.map((f) => f.reward.nivel).join(', ')}.`}
              </p>
            )}
            {!proj.fecha && (
              <p className="c-xs c-mute" style={{ marginTop: -4 }}>
                {futResto.length > 0 ? `E mais ${futResto.length} até o nível 50. ` : ''}
                {proj.nivelNoFim > p.nivel ? `No seu ritmo de agora, você chega perto do nível ${proj.nivelNoFim} até ${dataCurta(db, T.fim)}.` : 'Ainda sem ritmo pra projetar: depois de umas semanas treinando, aparece aqui até onde você chega.'}
              </p>
            )}
          </section>
        </>
      )}

      {/* 3. grátis e Premium: XP igual, e o grátis também ganha prêmio de verdade */}
      <div className="c-sec" style={{ margin: '-9px 0 -17px' }}>
        <h2 className="c-st">Grátis e Premium</h2>
        <button type="button" className="c-lk" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={() => setFolha('regulamento')} aria-haspopup="dialog">
          Regulamento da T{T.numero}
        </button>
      </div>
      <section className="c-card" style={{ gap: 0, paddingTop: 4, paddingBottom: 6 }} aria-label="Comparação entre a faixa grátis e a Premium">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'calc(12.5px * var(--c-fs))', lineHeight: 1.3 }}>
          <thead>
            <tr>
              <td style={{ width: 28 }} />
              <th scope="col" className="c-lbl" style={{ textAlign: 'left', padding: '6px 8px 5px 0' }}>
                Grátis
              </th>
              <th scope="col" className="c-lbl" style={{ textAlign: 'left', padding: '6px 0 5px' }}>
                Premium
              </th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <th scope="row" style={{ padding: '6px 0', verticalAlign: 'top', textAlign: 'left', fontWeight: 400 }}>
                <span className="c-ta" style={{ display: 'flex' }} role="img" aria-label="XP">
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />
                  </svg>
                </span>
              </th>
              <td style={{ padding: '6px 8px 6px 0', verticalAlign: 'top' }}>
                <b>+{XP.treino}</b> treino, <b>+{XP.junto}</b> junto
              </td>
              <td style={{ padding: '6px 0', verticalAlign: 'top' }}>
                <b>Igual</b>, nem 1 XP a mais
              </td>
            </tr>
            <tr style={{ borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <th scope="row" style={{ padding: '6px 0', verticalAlign: 'top', textAlign: 'left', fontWeight: 400 }}>
                <span style={{ display: 'flex', color: 'var(--c-mute)' }} role="img" aria-label="Prêmios físicos e serviços">
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="8" width="18" height="5" rx="1" />
                    <path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z" />
                  </svg>
                </span>
              </th>
              <td style={{ padding: '6px 8px 6px 0', verticalAlign: 'top' }}>Pulseira, aula aberta e semana na academia</td>
              <td style={{ padding: '6px 0', verticalAlign: 'top' }}>Pulseira dourada, boné e mês na academia</td>
            </tr>
            <tr style={{ borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <th scope="row" style={{ padding: '6px 0', verticalAlign: 'top', textAlign: 'left', fontWeight: 400 }}>
                <span style={{ display: 'flex', color: 'var(--c-mute)' }} role="img" aria-label="Temas e figurinhas">
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.6 1.7-1.6H17a4 4 0 0 0 4-4c0-4.5-4-8.1-9-8.1z" />
                    <circle cx="7.5" cy="11" r="1.2" />
                    <circle cx="10" cy="7" r="1.2" />
                    <circle cx="15" cy="7.5" r="1.2" />
                  </svg>
                </span>
              </th>
              <td style={{ padding: '6px 8px 6px 0', verticalAlign: 'top' }}>Sóbrio, Neon e álbum de 16</td>
              <td style={{ padding: '6px 0', verticalAlign: 'top' }}>+ Brasa, Noite Dourada e Álbum Ouro</td>
            </tr>
            <tr style={{ borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <th scope="row" style={{ padding: '6px 0', verticalAlign: 'top', textAlign: 'left', fontWeight: 400 }}>
                <span className="c-stk" role="img" aria-label={`Roda de conversa com ${nomesNutris(db)} e seus dados`} style={{ display: 'flex', flexDirection: 'column' }}>
                  <img className="c-av xs g" src={fotoNutri(db, 'roger')} alt="" />
                  <img className="c-av xs g" src={fotoNutri(db, 'ana')} alt="" style={{ margin: '-9px 0 0 5px' }} />
                </span>
              </th>
              <td style={{ padding: '6px 8px 6px 0', verticalAlign: 'top' }}>{`Roda com ${nomesNutris(db)} e histórico completo`}</td>
              <td style={{ padding: '6px 0', verticalAlign: 'top' }}>Igual, + retrospectiva em vídeo</td>
            </tr>
          </tbody>
        </table>
      </section>

      {compra ? (
        /* 4b. com o Premium ativo: o plano, o que liberou e o cancelar (mesmo destaque) */
        <>
          <div className="c-sec" style={{ margin: '-9px 0 -17px' }}>
            <h2 className="c-st">Seu plano</h2>
            <button type="button" className="c-lk" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={restaurar}>
              Restaurar compra
            </button>
          </div>
          <section className="c-card" style={{ gap: 6 }}>
            <span className="c-row c-sb" style={{ gap: 10 }}>
              <span className="c-lg c-bb">{compra.nome}</span>
              <span className="c-tag sel" style={{ gap: 4 }}>
                {ckSvg}
                Ativo
              </span>
            </span>
            <span className="c-num" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
              <span style={{ fontSize: '.5em' }}>R$ </span>
              {reais(compra.preco)}
            </span>
            <span className="c-sm c-b">{compra.renova ? `Renova em ${dataCurta(db, compra.valeAte)}, com aviso antes` : `Vale até ${diaSemanaCurto(compra.valeAte)} · não renova`}</span>
            <span className="c-xs c-mute">
              Comprado em {dataCurta(db, compra.em)} · liberou {compra.liberados.length} prêmios. Simulação: nenhuma cobrança.
            </span>
          </section>
          <div className="c-col" style={{ gap: 10 }}>
            <Link className="c-btn" href={R.premiumLiberado}>
              Ver o que liberou
            </Link>
            <button type="button" className="c-btn sec" onClick={() => setFolha('cancelar')} aria-haspopup="dialog">
              Cancelar Premium (simulação)
            </button>
          </div>
        </>
      ) : (
        /* 4. planos: o preço total do Passe é o maior número da tela, a data logo embaixo */
        <>
          <div className="c-sec" style={{ margin: '-9px 0 -17px' }}>
            <h2 className="c-st">Escolha o plano</h2>
            <button type="button" className="c-lk" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={restaurar}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12a8 8 0 1 0 2.4-5.7" />
                <path d="M4 4v4h4" />
              </svg>
              Restaurar compra
            </button>
          </div>
          <div className="c-col" role="radiogroup" aria-label="Planos do Premium" style={{ gap: 8 }}>
            {planos.map((pl) => {
              const on = plano === pl.id
              if (pl.id === 'passe')
                return (
                  <button key={pl.id} type="button" className={`c-opt${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={pl.aria} onClick={() => setPlano(pl.id)} style={{ flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', gap: 5, padding: '12px 16px' }}>
                    <span className="c-row c-sb" style={{ gap: 10, color: 'var(--c-text)' }}>
                      <span className="c-row" style={{ gap: 10 }}>
                        <span className="c-ck">{on ? ckSvg : null}</span>
                        <span className="c-lg c-bb">{pl.nome}</span>
                      </span>
                      <span className="c-tag">esta temporada</span>
                    </span>
                    <span className="c-row" style={{ gap: 8, alignItems: 'baseline', color: 'var(--c-text)', paddingLeft: 32 }}>
                      <span className="c-num" style={{ fontSize: 'calc(38px * var(--c-dz) * var(--c-fs))' }}>
                        <span style={{ fontSize: '.5em' }}>R$ </span>
                        {reais(pl.preco)}
                      </span>
                      <span className="c-sm" style={{ fontWeight: 400 }}>
                        {pl.por}
                      </span>
                    </span>
                    <span className="c-sm c-b" style={{ color: 'var(--c-text)', paddingLeft: 32 }}>
                      Vale até {dataCurta(db, T.fim)} · faltam {p.faltamDias} dias · não renova
                    </span>
                    <span className="c-xs" style={{ lineHeight: 1.35, paddingLeft: 32, fontWeight: 400, color: 'var(--c-text)' }}>
                      Os {p.premiumTotal} prêmios Premium, com físicos e serviço.
                    </span>
                    {!temVale && (
                      <span className="c-row c-xs" style={{ gap: 8, paddingLeft: 32, alignItems: 'flex-start', color: 'var(--c-text)' }}>
                        <span className="c-ta" style={{ display: 'flex', marginTop: 1 }}>
                          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" />
                            <path d="M14 7v10" strokeDasharray="2 2.4" />
                          </svg>
                        </span>
                        <span>
                          <b>Vale Profissional de R$ 30</b> na 1ª compra, pra sua 1ª aula com professor parceiro.
                        </span>
                      </span>
                    )}
                  </button>
                )
              return (
                <button key={pl.id} type="button" className={`c-opt${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={pl.aria} onClick={() => setPlano(pl.id)} style={{ flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', gap: 5, padding: '12px 16px' }}>
                  <span className="c-row c-sb" style={{ gap: 10, color: 'var(--c-text)' }}>
                    <span className="c-row" style={{ gap: 10 }}>
                      <span className="c-ck">{on ? ckSvg : null}</span>
                      <span className="c-lg c-bb">{pl.nome}</span>
                    </span>
                    <span className="c-row" style={{ gap: 4, alignItems: 'baseline' }}>
                      <span className="c-num" style={{ fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
                        <span style={{ fontSize: '.55em' }}>R$ </span>
                        {reais(pl.preco)}
                      </span>
                      <span className="c-xs c-mute">{pl.por}</span>
                    </span>
                  </span>
                  <span className="c-xs c-mute" style={{ lineHeight: 1.35 }}>
                    {pl.id === 'anual' ? '4 passes, o Vale e a camisa Fecha-Trilha na 1ª trilha fechada. Renova com aviso 30 dias antes.' : 'Só os digitais, sem físico, serviço nem Vale. Renova todo mês; cancela na loja quando quiser.'}
                  </span>
                </button>
              )
            })}
          </div>

          {/* ação: "Agora não" do mesmo tamanho do "Continuar"; a confirmação com preço e renovação vem depois */}
          <div className="c-g2">
            <button type="button" className="c-btn sec" onClick={agoraNao}>
              Agora não
            </button>
            <Link className="c-btn" href={`${R.premiumConfirmar}?plano=${plano}`} aria-label={`Continuar com ${planos.find((x) => x.id === plano)!.nome}, ${fmtReais(PRECOS[plano])}. Abre a confirmação com preço, período e renovação`}>
              Continuar
            </Link>
          </div>
          <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', marginTop: -4 }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', marginTop: 1, color: 'var(--c-sel-t)' }}>
              <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            <span>Preço igual em qualquer semana. Antes de pagar, você confere período e renovação. Só pra maiores de 18.</span>
          </p>
        </>
      )}

      {/* personalização da tela: esconder as prévias Premium do Passe */}
      <div className="c-row" style={{ gap: 12, paddingTop: 4, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-sm c-b" id="ocultar-t">
            Ocultar prévias Premium
          </span>
          <span className="c-xs c-mute">No Passe, a faixa Premium vira uma linha só.</span>
        </span>
        <button
          type="button"
          className={`c-sw${ocultar ? ' on' : ''}`}
          aria-pressed={ocultar}
          aria-labelledby="ocultar-t"
          onClick={() => {
            update((d) => {
              d.settings.ocultarPreviasPremium = !d.settings.ocultarPreviasPremium
            })
            toast(ocultar ? 'Prévias Premium de volta no Passe' : 'No Passe, a faixa Premium vira uma linha só', { undo: () => update((d) => void (d.settings.ocultarPreviasPremium = ocultar)) })
          }}
        />
      </div>

      <RegulamentoSheet open={folha === 'regulamento'} onClose={() => setFolha(null)} />
      <CancelarPremiumSheet open={folha === 'cancelar'} onClose={() => setFolha(null)} />
    </Screen>
  )
}
