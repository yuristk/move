'use client'
// CPasseFim · /passe/fim — o resumo da temporada: a figurinha que fecha o álbum, a presença em números,
// o passe fechado (e a trilha extra), o que fica pra sempre, o Mural (se quiser) e a prévia da T2.
// Antes do fim, a mesma tela mostra "sua T1 até aqui", com os dados do estado. Nada de Premium no resumo.
import Link from 'next/link'
import { useRef, useState, type CSSProperties } from 'react'
import { Screen, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { diaBR, fmtNum, levelProgress, passLevel, treinosParaXP, MESES_CURTOS } from '@/lib/economy'
import { CelulaFaixa } from '@/app/premium/_components/Faixa'
import { SvgBandeira, SvgEstrela } from '@/app/premium/_components/arte'
import { dataCurta, diaSemanaCurto, diasAte, faltamTreinosTxt } from '@/app/premium/_lib/premio'
import { CartaoFim } from './_components/CartaoFim'
import { cartaoPNG } from './_lib/imagem'
import { listaNomes } from '@/lib/pessoa'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "4 jan a 28 mar 2027" */
function periodo(de: string, ate: string) {
  const [, m1, d1] = de.split('-').map(Number)
  const [a2, m2, d2] = ate.split('-').map(Number)
  return `${d1} ${MESES_CURTOS[m1 - 1]} a ${d2} ${MESES_CURTOS[m2 - 1]} ${a2}`
}

export default function PasseFimPage() {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const toast = useToast()
  const cartao = useRef<HTMLDivElement>(null)
  const [gerando, setGerando] = useState(false)

  const eu = S.me(db)
  const f = S.fimDaTemporada(db)
  const t = S.temporadaAgora(db)
  const T1 = f.temporada
  const hoje = diaBR(db.clock)
  const acabou = hoje > T1.fim
  const fechou = f.nivel >= 50
  const lp = levelProgress(eu.xp)
  const proj = S.projecaoFim(db)
  const mural = db.settings.privacidade.muralSeFechar
  const aulao = db.events.find((e) => e.tipo === 'aulao' && f.proxima && diaBR(e.inicio) < f.proxima.inicio && diaBR(e.inicio) >= hoje)
  const diasDesdeFim = acabou ? diasAte(db, T1.fim) * -1 : 0
  const titulos = db.inventory.titulos.filter((x) => db.titles.find((tt) => tt.id === x)?.origem === 'passe')
  const medalha = db.inventory.medalhas.includes('reta-final')
  const temasPasse = db.themes.filter((th) => th.origem === 'passe' && db.inventory.temas.includes(th.id))
  const paletasPasse = db.palettes.filter((p) => p.origem === 'passe' && db.inventory.paletas.includes(p.id))
  const figs = f.album.lista.filter((s) => s.tenho).slice(-3)
  const albumTxt = `${f.album.ganhas}/${f.album.total}`
  const foraNomes = f.foraDoApp.map((r) => (r.tipo === 'fisico' ? 'Pulseira' : r.refs.includes('servico:aula-aberta') ? 'aula' : 'academia'))

  const numeros = [
    { n: f.treinos, t: 'treinos', cls: '' },
    { n: f.emGrupo, t: 'em grupo', cls: 'c-tg' },
    { n: f.encontros, t: f.encontros === 1 ? 'encontro' : 'encontros', cls: '' },
    { n: f.sequencia, t: f.sequencia === 1 ? 'semana' : 'semanas', cls: 'c-tf', chama: true },
  ]

  // no Leve não aparece número de nível nem XP: fala em trilha e em prêmios
  const linhaPico = fechou
    ? f.nivel50Em
      ? `${modo.completo ? 'Nível 50' : 'Trilha fechada'} em ${dataCurta(db, f.nivel50Em)}${f.diasAntesDoFim ? `, ${f.diasAntesDoFim} dias antes do fim` : ''}. Brabo, ${eu.nome}!`
      : `Trilha fechada. Brabo, ${eu.nome}!`
    : acabou
      ? `${modo.completo ? `Você chegou no nível ${f.nivel}. ` : ''}${f.premiosGratis} prêmios grátis ficam com você.`
      : modo.completo
        ? `Nível ${f.nivel} de 50. ${proj.fecha && proj.data ? `No seu ritmo, fecha por volta de ${dataCurta(db, proj.data)}.` : proj.nivelNoFim > f.nivel ? `No seu ritmo, chega perto do ${proj.nivelNoFim}.` : 'Cada treino conta: o ritmo aparece depois das primeiras semanas.'}`
        : `${f.premiosGratis} prêmios grátis até aqui. ${faltamTreinosTxt(treinosParaXP(db, Math.max(0, passLevel(50).xpAcumulado - eu.xp))).replace(/^./, (c) => c.toUpperCase())} pra fechar a trilha.`

  const compartilhar = async () => {
    if (!cartao.current || gerando) return
    setGerando(true)
    try {
      const url = await cartaoPNG(cartao.current)
      const blob = await (await fetch(url)).blob()
      const file = new File([blob], fechou ? 'fechei-a-t1.png' : 'minha-t1.png', { type: 'image/png' })
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean }
      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: fechou ? 'Fechei a T1' : 'Minha T1', text: `${f.treinos} treinos, ${f.emGrupo} em grupo. TB3 Move Junto` })
      } else {
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        document.body.appendChild(a)
        a.click()
        a.remove()
        toast('Cartão salvo no aparelho. É só postar.')
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast('Não deu pra gerar o cartão agora. Tenta de novo.')
    } finally {
      setGerando(false)
    }
  }

  // ─── faixa do fim: 48, 49, 50 e a trilha extra (ou, antes de fechar, os níveis em volta de onde você está)
  const larguraCel = 84
  const celulas = fechou ? (
    <>
      {[48, 49].map((n, i) => (
        <CelulaFaixa key={n} db={db} n={n} width={larguraCel} altura={92} xp={modo.completo} style={i === 0 ? { marginLeft: -46 } : undefined} />
      ))}
      <CelulaFaixa db={db} n={50} width={116} altura={92} xp={modo.completo} hexMarco={modo.completo} atual={f.estrelas === 0} />
      {Array.from({ length: f.estrelas + 1 }, (_, i) => i + 1)
        .slice(-2)
        .map((s) => {
          const ganha = s <= f.estrelas
          const ultima = s === f.estrelas
          const dado = f.turbosDados[s - 1]
          return (
            <span key={`e${s}`} style={{ flex: 'none', width: ganha ? 100 : 84, display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 2, textAlign: 'center', ...(ultima ? { background: 'var(--c-acc-soft)', borderRadius: 18 } : null) }}>
              <span className="c-ctr" style={{ height: 'calc(22px * var(--c-fs))', display: 'flex', whiteSpace: 'nowrap' }}>
                {ultima && (
                  <span className="c-tag A" style={{ height: 22 }}>
                    Até aqui
                  </span>
                )}
              </span>
              <span className="c-col c-ctr" style={{ gap: 4, margin: '0 3px', padding: '6px 4px', borderRadius: 'var(--c-r2)', height: 'calc(92px * var(--c-fs))', ...(ganha ? { background: 'linear-gradient(var(--c-fire-soft), var(--c-fire-soft)), var(--c-card)', border: 'var(--c-bw) solid var(--c-line)' } : { border: 'var(--c-bw) dashed var(--c-line2)' }) }}>
                {ganha ? (
                  <span className="c-row" style={{ gap: 4 }}>
                    <span className="c-tf" style={{ display: 'flex' }}>
                      <SvgEstrela size={24} />
                    </span>
                    {dado && <img className="c-av xs g" src={dado.person.foto} alt="" />}
                  </span>
                ) : (
                  <span className="c-mute" style={{ display: 'flex' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                      <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z" />
                    </svg>
                  </span>
                )}
                <span className={`c-xs ${ganha ? 'c-b' : 'c-mute'}`} style={{ lineHeight: 1.15 }}>
                  Estrela {s}
                </span>
                {ganha && (
                  <span className="c-xs c-mute" style={{ lineHeight: 1.15 }}>
                    {dado ? `Turbo pra ${dado.person.nome}` : 'Turbo de presente'}
                  </span>
                )}
              </span>
              <span className="c-ctr" style={{ position: 'relative', height: 40, display: 'flex' }}>
                <i style={{ position: 'absolute', left: 0, width: '100%', top: 18, height: 4, background: ganha && !ultima ? 'var(--c-acc)' : 'var(--c-card2)' }} />
                {(ultima || ganha) && <i style={{ position: 'absolute', left: 0, width: ultima ? '50%' : '100%', top: 18, height: 4, background: 'var(--c-acc)' }} />}
                {ultima && (
                  <span style={{ position: 'relative', display: 'flex', zIndex: 1 }}>
                    <img className="c-av a" src={eu.foto} alt="" style={{ width: 36, height: 36, borderWidth: 3 }} />
                  </span>
                )}
              </span>
            </span>
          )
        })}
    </>
  ) : (
    [f.nivel - 2, f.nivel - 1, f.nivel, f.nivel + 1, f.nivel + 2].map((n, i) =>
      n < 1 || n > 50 ? <span key={`v${i}`} style={{ flex: 'none', width: larguraCel, marginLeft: i === 0 ? -46 : undefined }} /> : <CelulaFaixa key={n} db={db} n={n} width={n === f.nivel ? 116 : larguraCel} altura={92} xp={modo.completo} atual={n === f.nivel} style={i === 0 ? { marginLeft: -46 } : undefined} />,
    )
  )

  const hero: CSSProperties = { height: 152, WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)', maskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)' }

  // o Trio da foto: os outros dois e, no fim, quem está com o celular ("Roger, Ana e Yuri" no mundo do Yuri)
  const trio = S.membros(db, 'trio')
  const altTrio = listaNomes([...trio.filter((x) => x.id !== db.meId), ...trio.filter((x) => x.id === db.meId)]) || 'O Trio das 6h'

  return (
    <Screen nav={false}>
      {/* foto do trio sangrando no topo e sumindo no fundo do tema; texto branco só onde a foto está escurecida */}
      <div className="c-hero" style={hero}>
        <img src="/fotos/hero.jpg" alt={`${altTrio} correndo juntos ao amanhecer`} style={{ objectPosition: '50% 36%' }} />
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 1, background: 'linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.22) 50%, rgba(0,0,0,0) 75%)' }} />
        <div className="c-row c-sb" style={{ position: 'absolute', zIndex: 2, top: 14, left: 18, right: 10 }}>
          <span className="c-tag ov" style={{ height: 30, padding: '0 12px 0 9px', gap: 6 }}>
            <SvgEstrela size={13} />
            Temporada {T1.numero} · {acabou ? 'encerrada' : 'até aqui'}
          </span>
          <Link href={R.inicio} aria-label="Fechar e voltar pro Início" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', background: 'rgba(0,0,0,.45)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Link>
        </div>
        <p className="c-b" style={{ position: 'absolute', zIndex: 2, left: 18, right: 18, top: 56, textAlign: 'center', color: '#FFFFFF', textShadow: '0 1px 8px rgba(0,0,0,.7)' }}>
          {cap(diaSemanaCurto(db.clock))} · {acabou ? (diasDesdeFim === 1 ? `a ${T1.nome} acabou ontem` : `a ${T1.nome} acabou em ${dataCurta(db, T1.fim)}`) : `faltam ${t.faltamDias} dias pro fim`}
        </p>
      </div>

      {/* 1. o pico: a figurinha que fecha o álbum e o "Fechei a T1" */}
      <section className="c-col c-ctr" aria-labelledby="fim-t" style={{ position: 'relative', gap: 8, marginTop: -66 }}>
        <svg aria-hidden="true" width="390" height="120" viewBox="0 0 390 120" style={{ position: 'absolute', left: -18, top: -6, pointerEvents: 'none', maxWidth: 'calc(100% + 36px)' }}>
          <rect x="70" y="30" width="8" height="15" rx="2" transform="rotate(-24 74 37)" style={{ fill: 'var(--c-fire)' }} />
          <rect x="40" y="78" width="6" height="12" rx="2" transform="rotate(50 43 84)" style={{ fill: 'var(--c-grp)' }} />
          <rect x="104" y="72" width="6" height="11" rx="2" transform="rotate(32 107 77)" style={{ fill: 'var(--c-acc)' }} />
          <rect x="300" y="26" width="8" height="15" rx="2" transform="rotate(18 304 33)" style={{ fill: 'var(--c-acc)' }} />
          <rect x="336" y="70" width="6" height="13" rx="2" transform="rotate(-40 339 76)" style={{ fill: 'var(--c-fire)' }} />
          <rect x="284" y="86" width="5" height="10" rx="2" transform="rotate(-15 286 91)" style={{ fill: 'var(--c-grp)' }} />
          <circle cx="96" cy="44" r="3" style={{ fill: 'var(--c-grp)' }} />
          <circle cx="30" cy="50" r="2.5" style={{ fill: 'var(--c-text)' }} />
          <circle cx="326" cy="48" r="3" style={{ fill: 'var(--c-grp)' }} />
          <circle cx="362" cy="100" r="2.5" style={{ fill: 'var(--c-acc)' }} />
          <path d="M64 88c.5 4 2.5 6 6.5 6.5-4 .5-6 2.5-6.5 6.5-.5-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5z" style={{ fill: 'var(--c-text)' }} />
          <path d="M354 20c.5 4 2.5 6 6.5 6.5-4 .5-6 2.5-6.5 6.5-.5-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5z" style={{ fill: 'var(--c-text)' }} />
        </svg>
        {modo.zen ? (
          <span className="c-lico g" aria-hidden="true" style={{ width: 94, height: 94, marginTop: 4 }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
              <circle cx="17" cy="9" r="2.5" />
              <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
            </svg>
          </span>
        ) : (
          <div className="c-fig g" role="img" aria-label={fechou ? 'Figurinha Fechei a T1, a 16 de 16: fecha o Álbum da Temporada' : `Álbum da temporada: ${f.album.ganhas} de ${f.album.total} figurinhas`} style={{ width: 94, height: 94, borderRadius: 24, gap: 4, marginTop: 4 }}>
            <SvgBandeira size={34} sw={2.2} />
            <span className="c-ft">{fechou ? '#16' : albumTxt}</span>
          </div>
        )}
        <h1 id="fim-t" className="c-d c-xx" style={{ position: 'relative', marginTop: 6, textAlign: 'center' }}>
          {modo.zen ? (
            acabou ? (
              `A ${T1.nome} acabou`
            ) : (
              `Sua ${T1.nome}`
            )
          ) : fechou ? (
            <>
              Fechei a <span className="c-ta">T1</span>
            </>
          ) : acabou ? (
            <>
              A <span className="c-ta">T1</span> acabou
            </>
          ) : (
            <>
              Sua <span className="c-ta">T1</span> até aqui
            </>
          )}
        </h1>
        <p className="c-sm c-mute" style={{ position: 'relative', textAlign: 'center', marginTop: -2 }}>
          {modo.zen ? `${f.treinos} treinos desde ${dataCurta(db, f.desde)}, ${f.pctGalera}% com a galera.` : linhaPico}
        </p>
      </section>

      {/* 2. a temporada em números: presença, nunca velocidade */}
      <div className="c-g4" role="list" aria-label={`Sua Temporada ${T1.numero} em números: ${f.treinos} treinos validados, ${f.emGrupo} em grupo, ${f.encontros} encontros TB3 e ${f.sequencia} semanas seguidas de sequência${f.grupo ? ` com o ${f.grupo.nome}` : ''}`} style={{ gap: 0 }}>
        {numeros.map((x, i) => (
          <div key={x.t} className="c-col c-ctr" role="listitem" style={{ gap: 3, borderLeft: i ? 'var(--c-bw) solid var(--c-div)' : undefined }}>
            <span className={`c-row c-num ${x.cls}`} style={{ gap: 3, fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
              {x.chama && (
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)' }}>
                  <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                </svg>
              )}
              {x.n}
            </span>
            <span className="c-xs c-mute">{x.t}</span>
          </div>
        ))}
      </div>

      {/* 3. o passe: nível e a ponta da faixa (grátis em cima, régua embaixo) */}
      {!modo.zen && (
        <section className="c-card hi" aria-labelledby="passe-t" style={{ gap: 10 }}>
          <div className="c-row" style={{ gap: 14 }}>
            {modo.completo ? (
              <div className="c-lvl" role="img" aria-label={`Nível ${f.nivel} de 50 no passe`} style={{ ['--s' as string]: '56px' } as CSSProperties}>
                <small>Nível</small>
                <b>{f.nivel}</b>
              </div>
            ) : (
              <span className="c-lico a" aria-hidden="true" style={{ width: 56, height: 56 }}>
                <SvgBandeira size={26} />
              </span>
            )}
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-lbl">Passe · Temporada {T1.numero}</span>
              <h2 id="passe-t" className="c-d c-h2">
                {fechou ? 'Trilha fechada' : acabou ? (modo.completo ? `Até o nível ${f.nivel}` : `Trilha da T${T1.numero}`) : 'Trilha em andamento'}
              </h2>
              <span className="c-xs c-mute c-tn">
                {modo.completo ? (
                  <>
                    <b style={{ color: 'var(--c-text)' }}>{fmtNum(f.xp)} XP</b> · {Math.min(50, f.nivel)} de 50
                    {f.estrelas > 0 && (
                      <b className="c-tf" style={{ whiteSpace: 'nowrap' }}>
                        {' '}
                        + <SvgEstrela size={11} style={{ verticalAlign: -1 }} /> {f.estrelas} estrela{f.estrelas > 1 ? 's' : ''} extra
                      </b>
                    )}
                  </>
                ) : fechou ? (
                  `Todos os prêmios grátis${f.estrelas ? ` + ${f.estrelas} estrela${f.estrelas > 1 ? 's' : ''} extra` : ''}`
                ) : (
                  `${f.premiosGratis} prêmios grátis ganhos`
                )}
              </span>
            </div>
          </div>

          <Link
            href={R.passe}
            aria-label={`Ver a trilha inteira no Passe.${fechou ? ` ${modo.completo ? 'Níveis 48, 49 e 50, todos ganhos' : 'Os últimos prêmios da trilha, todos ganhos'}${f.estrelas ? `, e ${f.estrelas} estrela${f.estrelas > 1 ? 's' : ''} da trilha extra` : ''}.` : modo.completo ? ` Você está no nível ${f.nivel}.` : ''}`}
            style={{ display: 'block', margin: '0 calc(var(--c-pad) * -1)', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(90deg, transparent 0, var(--c-text) 26px, var(--c-text) calc(100% - 22px), transparent 100%)', maskImage: 'linear-gradient(90deg, transparent 0, var(--c-text) 26px, var(--c-text) calc(100% - 22px), transparent 100%)', textDecoration: 'none', color: 'inherit' }}
          >
            <span aria-hidden="true" style={{ display: 'flex' }}>
              {celulas}
            </span>
          </Link>

          <div className="c-row c-sb" style={{ gap: 8, margin: '-8px 0 -12px' }}>
            <span className="c-xs c-mute">
              {fechou
                ? f.estrelasEm.length
                  ? `Trilha extra: ${f.estrelasEm.map((e, i) => `★${i + 1} em ${dataCurta(db, e)}`).join(' · ')}`
                  : `${modo.completo ? 'Nível 50' : 'Trilha fechada'} em ${f.nivel50Em ? dataCurta(db, f.nivel50Em) : ''}`
                : modo.completo
                  ? `${fmtNum(lp.feito)} / ${fmtNum(lp.total)} XP · faltam ${fmtNum(lp.faltam)} pro ${f.nivel + 1}`
                  : `${faltamTreinosTxt(treinosParaXP(db, lp.faltam))} pro próximo`}
            </span>
            <Link className="c-lk" href={R.passe} aria-label="Ver a trilha inteira no Passe">
              Ver a trilha
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </section>
      )}

      {/* 4. o que fica pra sempre: só o que a pessoa ganhou (nada de Premium no resumo) */}
      {!modo.zen && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Fica pra sempre</h2>
            <span className="c-xs c-mute">
              {f.premiosGratis} prêmios grátis{acabou ? '' : ' até aqui'}
            </span>
          </div>
          <div className="c-g2" role="list" aria-label={`O que você ${acabou ? 'levou' : 'já leva'} da Temporada ${T1.numero}`}>
            <Link className="c-card" role="listitem" href={R.perfil} aria-label={`Álbum: ${f.album.ganhas} de ${f.album.total} figurinhas. Ver no Perfil`} style={{ padding: 12, gap: 6, textDecoration: 'none', color: 'inherit' }}>
              <span className="c-row" aria-hidden="true" style={{ gap: 0, height: 36 }}>
                {figs.map((s, i) => (
                  <span key={s.id} className={`c-fig sm flat${i ? ' g' : ''}`} style={{ width: i === figs.length - 1 ? 38 : 34, height: i === figs.length - 1 ? 38 : 34, borderWidth: 2.5, borderRadius: 10, padding: 0, boxShadow: i === figs.length - 1 ? undefined : 'none', marginLeft: i ? -8 : 0, transform: i === figs.length - 1 ? 'rotate(calc(-8deg * var(--c-tilt)))' : undefined }}>
                    {s.id === 'f16' ? <SvgBandeira size={18} /> : <span className="c-num" style={{ fontSize: 14 }}>{s.numero}</span>}
                  </span>
                ))}
              </span>
              <span className="c-col" style={{ gap: 1 }}>
                <b className="c-sm">{f.album.ganhas === f.album.total ? 'Álbum completo' : `Álbum ${albumTxt}`}</b>
                <span className="c-xs c-mute">{f.album.ganhas === f.album.total ? `${f.album.total} de ${f.album.total} + a moldura` : `${f.album.total - f.album.ganhas} ainda na trilha`}</span>
              </span>
            </Link>
            {titulos.length > 0 && <Link className="c-card" role="listitem" href={R.vitrine} aria-label={`${titulos.length} títulos${medalha ? ' e a medalha Reta Final' : ''}. Ver na vitrine`} style={{ padding: 12, gap: 6, textDecoration: 'none', color: 'inherit' }}>
              <span className="c-row" aria-hidden="true" style={{ gap: 6, height: 36 }}>
                <span className="c-tag a" style={{ gap: 4 }}>
                  <SvgEstrela size={11} />
                  {db.titles.find((x) => x.id === (titulos.includes('fechou-t1') ? 'fechou-t1' : titulos[titulos.length - 1]))?.nome ?? 'Títulos'}
                </span>
              </span>
              <span className="c-col" style={{ gap: 1 }}>
                <b className="c-sm">
                  {titulos.length} {titulos.length === 1 ? 'título' : 'títulos'}
                </b>
                <span className="c-xs c-mute">{medalha ? '+ medalha Reta Final' : 'pra usar no Perfil'}</span>
              </span>
            </Link>}
            {temasPasse.length + paletasPasse.length > 0 && <Link className="c-card" role="listitem" href={R.personalizar} aria-label={`${temasPasse.length} temas e ${paletasPasse.length} paletas: ${[...temasPasse.map((x) => `tema ${x.nome}`), ...paletasPasse.map((p) => `paleta ${p.nome}`)].join(', ')}. Usar no app`} style={{ padding: 12, gap: 6, textDecoration: 'none', color: 'inherit' }}>
              <span className="c-row" aria-hidden="true" style={{ gap: 0, height: 36 }}>
                {temasPasse.slice(0, 2).map((th, i) => (
                  <span key={th.id} style={i ? { marginLeft: -6, display: 'flex', borderRadius: 11, boxShadow: '0 0 0 2px var(--c-card)' } : { display: 'flex' }}>
                    <span className={`c-scope t-${th.id} a-${th.paletaPadrao}`} style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--c-line2)' }}>
                      <span className="c-d" style={{ fontSize: 'calc(16px * var(--c-dz))' }}>Aa</span>
                    </span>
                  </span>
                ))}
                <span className="c-tsel" style={{ marginLeft: 'auto', display: 'flex' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </span>
              </span>
              <span className="c-col" style={{ gap: 1 }}>
                <b className="c-sm">
                  {temasPasse.length} {temasPasse.length === 1 ? 'tema' : 'temas'} e {paletasPasse.length} {paletasPasse.length === 1 ? 'paleta' : 'paletas'}
                </b>
                <span className="c-xs c-mute">{temasPasse.length ? `${temasPasse.map((x) => x.nome).join(' e ')} na conta` : 'na conta'}</span>
              </span>
            </Link>}
            {f.foraDoApp.length > 0 && <Link className="c-card" role="listitem" href={R.resgate()} aria-label={`${f.foraDoApp.length} prêmios fora do app: ${foraNomes.join(', ')}`} style={{ padding: 12, gap: 6, textDecoration: 'none', color: 'inherit' }}>
              <span className="c-row" aria-hidden="true" style={{ gap: 6, height: 36 }}>
                {f.foraDoApp.slice(0, 3).map((r) => (
                  <span key={r.id} className="c-lico g" style={{ width: 34, height: 34 }}>
                    {r.tipo === 'fisico' ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <ellipse cx="12" cy="12" rx="8" ry="5.5" />
                        <ellipse cx="12" cy="12" rx="5" ry="2.8" />
                      </svg>
                    ) : r.refs.includes('servico:aula-aberta') ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <circle cx="9" cy="8" r="3" />
                        <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
                        <circle cx="17" cy="9" r="2.5" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
                      </svg>
                    )}
                  </span>
                ))}
              </span>
              <span className="c-col" style={{ gap: 1 }}>
                <b className="c-sm">{f.foraDoApp.length} fora do app</b>
                <span className="c-xs c-mute">{cap(foraNomes.join(', '))}</span>
              </span>
            </Link>}
          </div>
          <p className="c-row c-sm" style={{ gap: 10, marginTop: -4 }}>
            <span className="c-lico a" aria-hidden="true" style={{ width: 34, height: 34 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
                <path d="M8.5 11l3.5 3 3.5-3" />
              </svg>
            </span>
            <span className="c-f1">
              <span className="c-mute">Patente</span> <b>{f.patente}</b> <span className="c-mute">· nunca zera</span>
            </span>
          </p>
        </>
      )}

      {/* 5. Mural da Temporada: só entra quem quiser (nada pré-marcado), e só quem fechou */}
      {fechou && (
        <div className="c-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '10px 8px 10px 14px' }}>
          <span className="c-lico f" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
              <path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <b id="mural-t" className="c-sm">
              Nome no Mural da Temporada
            </b>
            <span className="c-xs c-mute">{mural ? 'Seu nome tá na lista. Dá pra tirar quando quiser.' : 'A lista de quem fechou. Se quiser.'}</span>
          </span>
          <button
            type="button"
            className={`c-sw${mural ? ' on' : ''}`}
            aria-pressed={mural}
            aria-labelledby="mural-t"
            onClick={() => {
              update((d) => {
                d.settings.privacidade.muralSeFechar = !d.settings.privacidade.muralSeFechar
              })
              toast(mural ? 'Seu nome saiu do Mural' : <>Seu nome entrou no <b>Mural da Temporada</b></>)
            }}
          />
        </div>
      )}

      {/* 6. prévia da T2, com o que recomeça e o benefício de quem fechou em linha discreta */}
      {f.proxima && (
        <section className="c-card ph" aria-labelledby="t2-t">
          <div className="c-photo" style={{ height: 128, border: 0, borderRadius: 0 }}>
            <img src="/fotos/grupo.jpg" alt="Grupo de seis amigos correndo juntos na areia" style={{ objectPosition: '50% 42%' }} />
            <div className="c-cap c-col" style={{ gap: 4 }}>
              <span className="c-tag ov" style={{ alignSelf: 'flex-start' }}>
                Próxima · Temporada {f.proxima.numero}
              </span>
              <h2 id="t2-t" className="c-d c-h1" style={{ color: '#FFFFFF' }}>
                {f.proxima.nome}
              </h2>
              <span className="c-sm c-b" style={{ color: '#FFFFFF' }}>
                {periodo(f.proxima.inicio, f.proxima.fim)} · {f.proxima.semanas} semanas
              </span>
            </div>
          </div>
          <div className="c-col" style={{ gap: 10, padding: '14px 16px 14px' }}>
            {!modo.zen && (
              <p className="c-row c-sm" style={{ gap: 10, alignItems: 'flex-start' }}>
                <span className="c-tsel" aria-hidden="true" style={{ display: 'flex', marginTop: 1 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12a8 8 0 0 1 14-5.3L20 9" />
                    <path d="M20 4v5h-5" />
                    <path d="M20 12a8 8 0 0 1-14 5.3L4 15" />
                    <path d="M4 20v-5h5" />
                  </svg>
                </span>
                <span className="c-f1">
                  <b>Recomeça {diaSemanaCurto(f.proxima.inicio)}:</b> {modo.completo ? 'o nível do passe volta pro 1, e o 1 e o 2 já vêm ganhos.' : 'o passe começa de novo, e os 2 primeiros prêmios já vêm ganhos.'}
                </span>
              </p>
            )}
            <p className="c-row c-sm" style={{ gap: 10, alignItems: 'flex-start' }}>
              <span className="c-tf" aria-hidden="true" style={{ display: 'flex', marginTop: 1 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
                </svg>
              </span>
              <span className="c-f1">
                <b>Encontros às 7h</b>, por causa do calor.{aulao ? ` Antes, ${diaSemanaCurto(aulao.inicio)}: ${aulao.titulo}, aberto a todos.` : ''}
              </span>
            </p>
            {modo.completo && f.proxima.precoPasseFechou && (
              <>
                <hr className="c-hr" />
                <p className="c-row c-xs c-mute" style={{ gap: 10, alignItems: 'flex-start' }}>
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
                    <path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" />
                    <path d="M14 7v10" strokeDasharray="2 2" />
                  </svg>
                  <span className="c-f1">
                    {fechou ? 'Por fechar a T1' : 'Quem fechar a T1 leva'}: Passe da T2 por R$ {f.proxima.precoPasseFechou.toFixed(2).replace('.', ',')} e o direito de comprar a camisa Fecha-Trilha.
                  </span>
                </p>
              </>
            )}
          </div>
        </section>
      )}

      {/* 7. compartilhar (o único botão cheio) e ver a T2 */}
      <div className="c-col c-mta" style={{ gap: 8 }}>
        <div className="c-row" style={{ gap: 10 }}>
          <button type="button" className="c-btn" onClick={compartilhar} disabled={gerando} style={{ flex: 1, minWidth: 0, padding: '0 16px', gap: 8 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12M7.5 7.5L12 3l4.5 4.5" />
              <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
            </svg>
            {gerando ? 'Gerando…' : 'Compartilhar'}
          </button>
          {modo.zen ? (
            <Link className="c-btn sec" href={R.inicio} style={{ padding: '0 22px' }}>
              Início
            </Link>
          ) : (
            <Link className="c-btn sec" href={R.passe} aria-label={acabou && f.proxima ? `Ver a Temporada ${f.proxima.numero}, ${f.proxima.nome}` : 'Ver o Passe'} style={{ padding: '0 22px' }}>
              {acabou && f.proxima ? `Ver a T${f.proxima.numero}` : 'Ver o Passe'}
            </Link>
          )}
        </div>
        <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
          O cartão sai com a foto do {f.grupo?.nome.replace(/ das? .*$/, '') ?? 'grupo'} e {modo.zen ? 'os seus treinos' : `a figurinha ${fechou ? '16/16' : albumTxt}`}
        </p>
      </div>

      <CartaoFim
        ref={cartao}
        fechou={fechou && !modo.zen}
        titulo={acabou ? `A ${T1.nome} acabou` : `Minha ${T1.nome}`}
        linha={modo.zen ? `${f.treinos} treinos · ${f.pctGalera}% com a galera` : linhaPico}
        numeros={numeros.map((x) => ({ n: x.n, t: x.t }))}
        album={fechou ? '#16' : albumTxt}
        foto="/fotos/hero.jpg"
      />
    </Screen>
  )
}
