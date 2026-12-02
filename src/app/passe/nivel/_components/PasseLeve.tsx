'use client'
// CPasseLeve: o MESMO Passe pra quem escolheu o modo Leve. Só os marcos físicos e de serviço,
// falando em treinos: sem XP, sem barra de XP, sem número de nível, sem Premium em destaque.
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { diaMesCurto, fmtReais, levelForXP, passLevel, treinosParaXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import { AvatarStack, Screen, TopBar } from '@/components'
import { emTreinos, linhaTemporada, MARCOS_REAIS, premioDe, projecaoAte, proximoEncontro, diaLongo, horaSimples, rotuloCurto, semanaDoPremio, semQuebra, faltamTreinos, unsTreinos, type PremioVista } from '../_lib/passe'
import { Ic, StickerIcon } from './art'
import { EsperandoGrid, ProntosAbrir, SessaoAgora } from './pecas'
import { deArt, doNutri, nutri } from '@/lib/pessoa'
import { gEu } from '@/lib/pessoa'

const FOTO_MARCO: Record<number, [string, string]> = {
  15: ['/fotos/movimento.jpg', '50% 62%'],
  25: ['/fotos/rua.jpg', '50% 35%'],
  35: ['/fotos/academia.jpg', '40% 45%'],
  50: ['/fotos/grupo.jpg', '50% 40%'],
}
const OV = 'linear-gradient(180deg, transparent 30%, color-mix(in srgb, var(--c-photo-end) 88%, transparent) 100%)'

function tagsDoMarco(db: ReturnType<typeof useDB>['db'], n: number): { icone: ReactNode; texto: string }[] {
  const t2 = db.seasons.find((s) => s.id === 'T2')
  const g = premioDe(db, n, 'gratis')
  const trava = g?.reward?.travaTreinos ?? passLevel(n).gratis.travaTreinos ?? null
  if (n === 50)
    return [
      {
        icone: (
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V13l-6 6H7.5A2.5 2.5 0 0 1 5 16.5z" />
            <path d="M19 13h-3.5a2.5 2.5 0 0 0-2.5 2.5V19" />
          </svg>
        ),
        texto: 'Figurinha 16/16',
      },
      { icone: <Ic.medalhaRedonda />, texto: 'Título “Fechou a T1”' },
      { icone: <Ic.mural />, texto: 'Nome no Mural' },
      { icone: <Ic.camisa />, texto: 'Pode comprar a camisa' },
      { icone: <Ic.ingresso />, texto: `Passe da T2 por ${fmtReais(t2?.precoPasseFechou ?? 39.9)}` },
    ]
  if (n === 15)
    return [
      { icone: <Ic.pulseira size={13} sw={2.2} />, texto: 'Pulseira TB3 preta' },
      { icone: <Ic.mural />, texto: 'Retira com documento' },
      ...(trava ? [{ icone: <Ic.bandeira size={13} sw={2.2} />, texto: `${trava} treinos fora de casa` }] : []),
    ]
  if (n === 25)
    return [
      { icone: <Ic.pessoas size={13} sw={2.2} />, texto: 'Aula aberta em grupo' },
      { icone: <Ic.nadar size={13} sw={2.2} />, texto: 'Natação, corrida ou funcional' },
    ]
  return [
    { icone: <Ic.calendario size={13} sw={2.2} />, texto: '1 semana na academia' },
    { icone: <Ic.relogio size={13} sw={2.2} />, texto: 'Ativa quando quiser' },
  ]
}

export function PasseLeve() {
  const { db } = useDB()
  const eu = S.me(db)
  const nivel = levelForXP(eu.xp)
  const tl = linhaTemporada(db)
  const p = S.passe(db)
  const alvo = MARCOS_REAIS.find((m) => m > nivel) ?? null
  const proj = alvo ? projecaoAte(db, passLevel(alvo).xpAcumulado) : null
  const gAlvo = alvo ? premioDe(db, alvo, 'gratis') : null
  const tags = alvo ? tagsDoMarco(db, alvo) : []
  const esperando = S.esperandoPorVoce(db)
  const retirar = esperando.find((r) => r.tipo === 'fisico' && r.estado === 'retirar')
  const enc = proximoEncontro(db)
  const anfitrioes = db.people.filter((x) => x.papel === 'nutricionista').slice(0, 2)
  const alb = S.album(db, 'T1')
  const ultimas = alb.lista.filter((s) => s.tenho).slice(-3)
  const temas = db.themes.filter((t) => t.origem === 'passe' && db.inventory.temas.includes(t.id))
  const escudos = db.inventory.escudos.filter((e) => e.estado === 'guardado').length
  const grupo = S.grupoPrincipal(db)

  // a trilha simplificada: os marcos já ganhos, você, e os que faltam
  const marcos = MARCOS_REAIS.map((n) => ({ n, g: premioDe(db, n, 'gratis') as PremioVista, alcancado: nivel >= n }))
  const ganhos = marcos.filter((m) => m.alcancado)
  const faltam = marcos.filter((m) => !m.alcancado)
  const nomeMarcoLeve = (m: PremioVista) => (m.tipo === 'servico' && !m.refs.includes('servico:aula-aberta') ? 'Academia' : rotuloCurto(db, m))

  const celula = (m: (typeof marcos)[number], i: number) => {
    const r = m.g.reward
    const e = r?.estado ?? (m.alcancado ? 'ganho' : 'bloqueado')
    const alvoAqui = !m.alcancado && i === 0
    const pj = !m.alcancado ? projecaoAte(db, passLevel(m.n).xpAcumulado) : null
    const topo = m.alcancado ? (semanaDoPremio(r) ? `Semana ${semanaDoPremio(r)}` : 'Ganho') : pj?.data ? diaMesCurto(pj.data) : alvoAqui ? 'Próximo' : ''
    const acao = ['retirar', 'escolher', 'ativar', 'cupom'].includes(e)
    const tag = e === 'retirar' ? 'Retirar' : e === 'escolher' ? 'Escolher' : e === 'ativar' ? 'Ativar' : e === 'cupom' ? 'Cupom' : e === 'retirado' ? 'Retirada' : e === 'ativado' ? 'Ativada' : m.alcancado ? 'Ganho' : null
    const [foto, pos] = FOTO_MARCO[m.n]
    const nome = nomeMarcoLeve(m.g)
    const arte =
      m.g.tipo === 'fisico' ? (
        <span style={{ alignSelf: 'stretch', height: 38, flex: 'none', borderRadius: 10, background: 'var(--c-card2)', color: 'var(--c-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Ic.pulseira size={30} />
        </span>
      ) : (
        <span className="c-photo" style={{ display: 'block', alignSelf: 'stretch', height: 38, border: 0, borderRadius: 10, '--c-photo-ov': m.n === 35 ? OV : 'none' } as CSSProperties}>
          <img src={foto} alt="" style={{ objectPosition: pos }} />
          {m.n === 35 && <span style={{ position: 'absolute', left: 6, bottom: 5, color: '#FFFFFF', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>7 dias</span>}
        </span>
      )
    const aria = m.alcancado
      ? `${m.g.nome.replace(/"/g, '')}, ganha${semanaDoPremio(r) ? ` na semana ${semanaDoPremio(r)}` : ''}. ${acao ? (e === 'retirar' ? 'Pronta pra retirar' : e === 'escolher' ? 'Falta escolher a turma' : e === 'ativar' ? 'Falta ativar' : 'Ver o cupom') : 'Já é sua'}`
      : `${nome}${m.n === 50 ? ', o fim da trilha' : ''}${pj ? `. ${faltamTreinos(pj.treinos).replace(/^f/, 'F')}` : ''}${pj?.data ? `, por volta de ${diaMesCurto(pj.data)}` : ''}. ${m.g.nome.replace(/"/g, '')}`
    return (
      <li key={m.n} style={{ flex: '1 1 0', minWidth: 0 }}>
        <Link href={acao && r ? R.resgate(r.id) : R.passeNivel(m.n)} scroll={false} aria-label={aria} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 4, padding: 0, textAlign: 'center', ...(m.alcancado ? null : { lineHeight: 'normal' }) }}>
          <span className={['c-xs c-b c-ctr', alvoAqui ? 'c-ta' : 'c-mute'].join(' ')} style={{ height: 'calc(20px * var(--c-fs))', display: 'flex', gap: 3, whiteSpace: 'nowrap' }}>
            {alvoAqui && <Ic.estrela size={11} />}
            {topo}
          </span>
          <span
            className="c-col c-ctr"
            style={{
              gap: 5,
              margin: '0 3px',
              padding: '5px 5px 7px',
              justifyContent: 'flex-start',
              borderRadius: 'var(--c-r2)',
              height: 'calc(112px * var(--c-fs))',
              background: 'var(--c-card-bg)',
              ...(alvoAqui ? { border: '1.5px dashed var(--c-acc)', boxShadow: '0 0 0 3px var(--c-acc-soft)' } : m.alcancado ? { border: `var(--c-bw) solid ${acao ? 'var(--c-acc-line)' : 'var(--c-line)'}`, boxShadow: 'var(--c-card-sh)' } : { border: 'var(--c-bw) dashed var(--c-line2)' }),
            }}
          >
            {arte}
            <span className="c-xs c-b" style={{ lineHeight: 1.15 }}>
              {semQuebra(nome)}
            </span>
            {m.n === 50 && !m.alcancado ? (
              <span className="c-tag c-mta" style={{ height: 22, padding: '0 8px', gap: 3 }}>
                <Ic.bandeira size={12} />
                16/16
              </span>
            ) : tag ? (
              <span className={['c-tag c-mta', acao ? 'a' : 'sel'].join(' ')} style={{ height: 22, padding: '0 8px', gap: 3 }}>
                {!acao && <Ic.check />}
                {tag}
              </span>
            ) : (
              <span className="c-xs c-mute c-mta">{unsTreinos(pj?.treinos ?? 0)}</span>
            )}
          </span>
          <span className="c-ctr" aria-hidden="true" style={{ position: 'relative', height: 38, display: 'flex' }}>
            {m.alcancado ? (
              <>
                <i style={{ position: 'absolute', left: 0, right: 0, top: 17, height: 4, background: 'var(--c-acc)' }} />
                <span className="c-ctr" style={{ position: 'relative', display: 'flex', width: 26, height: 26, borderRadius: '50%', background: 'var(--c-acc)', color: 'var(--c-acc-ink)', boxShadow: '0 0 0 3px var(--c-bg)' }}>
                  <Ic.check size={13} sw={3.2} />
                </span>
              </>
            ) : (
              <>
                <i style={{ position: 'absolute', left: 0, width: alvoAqui ? '50%' : '100%', top: 17, height: 4, background: alvoAqui ? 'repeating-linear-gradient(90deg, var(--c-acc) 0 6px, transparent 6px 11px)' : 'var(--c-card2)' }} />
                <span className="c-ctr" style={{ position: 'relative', display: 'flex', width: 28, height: 28, borderRadius: '50%', background: 'var(--c-card)', color: 'var(--c-text)', border: `2px dashed ${alvoAqui ? 'var(--c-acc)' : 'var(--c-line2)'}`, boxShadow: '0 0 0 3px var(--c-bg)' }}>
                  <Ic.bandeira size={13} sw={2.6} />
                </span>
              </>
            )}
          </span>
        </Link>
      </li>
    )
  }

  return (
    <Screen nav="inicio" padTop={28}>
      <TopBar label={tl.label} title="Passe da temporada" back={R.inicio} backLabel="Voltar pro Início" titleStyle={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }} />
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        {tl.texto}
        {tl.acabou && (
          <>
            {' · '}
            <Link className="c-b c-tsel" href={R.passeFim}>
              Ver o fim da temporada
            </Link>
          </>
        )}
      </p>

      {/* 1. o próximo marco, dito em treinos */}
      <section className="c-card hi" aria-labelledby="prox-t">
        {alvo && gAlvo && proj ? (
          <>
            <div className="c-row" style={{ gap: 14, alignItems: 'flex-start' }}>
              <div className="c-col c-f1" style={{ gap: 3 }}>
                <span className="c-lbl">Próximo marco</span>
                <h2 id="prox-t" className="c-d c-h2">
                  {alvo === 50 ? 'Fechei a T1' : nomeMarcoLeve(gAlvo)}
                </h2>
                <p className="c-row" style={{ gap: 7, alignItems: 'baseline', marginTop: 4 }}>
                  <span className="c-sm c-mute">{proj.treinos <= 1 ? 'falta' : 'faltam uns'}</span>
                  <b className="c-num" style={{ fontSize: 'calc(52px * var(--c-dz) * var(--c-fs))' }}>
                    {proj.treinos}
                  </b>
                  <span className="c-lg c-b">{proj.treinos === 1 ? 'treino' : 'treinos'}</span>
                </p>
              </div>
              <span className="c-photo" style={{ width: 88, height: 88, border: 0, '--c-photo-ov': 'linear-gradient(180deg, transparent 40%, color-mix(in srgb, var(--c-photo-end) 85%, transparent) 100%)' } as CSSProperties}>
                <img src={FOTO_MARCO[alvo][0]} alt="" style={{ objectPosition: FOTO_MARCO[alvo][1] }} />
                <span style={{ position: 'absolute', left: 8, bottom: 7, display: 'flex', alignItems: 'center', gap: 4, color: '#FFFFFF', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>
                  {alvo === 50 ? (
                    <>
                      <Ic.bandeira size={14} />
                      16/16
                    </>
                  ) : alvo === 35 ? (
                    '7 dias'
                  ) : alvo === 25 ? (
                    'Em grupo'
                  ) : (
                    'Pulseira'
                  )}
                </span>
              </span>
            </div>
            <p className="c-sm c-mute" style={{ marginTop: -2 }}>
              {proj.data && proj.porSemana > 0 ? (
                <>
                  No seu ritmo, uns {proj.porSemana} {proj.porSemana === 1 ? 'treino' : 'treinos'} por semana, você chega lá por volta de <b style={{ color: 'var(--c-text)' }}>{diaMesCurto(proj.data)}</b>.
                </>
              ) : (
                <>{`Cada treino conta, ${gEu(db, 'sozinho', 'sozinha')} ou com o grupo. Os 6 primeiros contam em dobro.`}</>
              )}
            </p>
            <ul className="c-row c-wrap" aria-label={`O que o marco ${alvo === 50 ? 'Fechei a T1' : nomeMarcoLeve(gAlvo)} dá: ${tags.map((t) => t.texto).join('; ')}`} style={{ gap: 6, margin: 0, padding: 0, listStyle: 'none' }}>
              {tags.map((t) => (
                <li key={t.texto} className="c-tag">
                  {t.icone}
                  {t.texto}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="c-row" style={{ gap: 14 }}>
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-lbl">Trilha fechada</span>
              <h2 id="prox-t" className="c-d c-h2">
                Você fechou a T1
              </h2>
              <p className="c-sm c-mute">Todos os prêmios de verdade da trilha são seus. Depois do fim, cada estrela vira 1 Turbo de presente pra alguém do grupo.</p>
            </div>
          </div>
        )}
        <SessaoAgora db={db} variante="leve" completo={false} style={{ gap: 10, minHeight: 60, margin: '-2px calc(var(--c-pad) * -1) calc(var(--c-pad) * -1)', padding: '8px 12px 10px var(--c-pad)', borderTop: 'var(--c-bw) solid var(--c-div)' }} />
      </section>

      <ProntosAbrir db={db} leve />

      {/* 2. esperando por você */}
      <EsperandoGrid db={db} leve />
      {retirar && (
        <div className="c-row" style={{ gap: 10, alignItems: 'flex-start', marginTop: -4 }}>
          <AvatarStack people={anfitrioes} size="xs" ring="grupo" style={{ paddingTop: 1 }} />
          <p className="c-xs c-mute c-f1">
            {rotuloCurto(db, { nivel: retirar.nivel, faixa: retirar.faixa, tipo: retirar.tipo, refs: retirar.refs, nome: retirar.nome, reward: retirar }).split(' ')[0]}:{' '}
            {enc ? `${diaLongo(enc.inicio)}, ${horaSimples(enc.inicio)}, ` : ''}{`no encontro ${deArt(nutri(db, 'roger'))} `}<b style={{ color: 'var(--c-text)' }}>{`${nutri(db, 'roger').nome} e ${doNutri(db, 'ana')}`}</b> ou num parceiro. Leve documento com foto.
          </p>
        </div>
      )}

      {/* 3. a trilha simplificada: só os marcos de verdade */}
      <section className="c-col" aria-labelledby="trilha-t" style={{ gap: 8 }}>
        <div className="c-sec" style={{ marginBottom: 0 }}>
          <h2 id="trilha-t" className="c-st">
            Prêmios de verdade
          </h2>
          <span className="c-xs c-mute">físicos e serviços</span>
        </div>
        <ol role="list" aria-label={`Trilha da Temporada 1, só os prêmios físicos e de serviço. ${ganhos.length ? `Você está depois ${ganhos.length === 4 ? 'do fim da trilha' : `de ${ganhos.map((m) => nomeMarcoLeve(m.g).toLowerCase()).slice(-1)[0]}`}` : 'Você está no começo'}`} style={{ display: 'flex', alignItems: 'flex-start', margin: '0 -3px', padding: 0, listStyle: 'none' }}>
          {ganhos.map((m, i) => celula(m, i + 10))}
          <li aria-current="step" style={{ flex: 'none', width: 46 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
              <span className="c-ctr" style={{ height: 'calc(20px * var(--c-fs))', display: 'flex', whiteSpace: 'nowrap' }}>
                <span className="c-tag A" style={{ height: 20, padding: '0 7px' }}>
                  Você
                </span>
              </span>
              <span aria-hidden="true" style={{ height: 'calc(112px * var(--c-fs))', width: 0, borderLeft: '2px dashed var(--c-line2)' }} />
              <span className="c-ctr" style={{ position: 'relative', height: 38, width: '100%', display: 'flex' }}>
                <i aria-hidden="true" style={{ position: 'absolute', left: 0, width: '50%', top: 17, height: 4, background: ganhos.length ? 'var(--c-acc)' : 'var(--c-card2)' }} />
                {faltam.length > 0 && <i aria-hidden="true" style={{ position: 'absolute', left: '50%', right: 0, top: 17, height: 4, background: 'repeating-linear-gradient(90deg, var(--c-acc) 0 6px, transparent 6px 11px)' }} />}
                <img className="c-av me" src={eu.foto} alt="Você está aqui" style={{ position: 'relative', width: 38, height: 38, borderWidth: 3, boxShadow: '0 0 0 3px var(--c-bg)' }} />
              </span>
            </div>
          </li>
          {faltam.map((m, i) => celula(m, i))}
        </ol>
        <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start' }}>
          <Ic.info style={{ marginTop: 1 }} />
          <span>
            Você já ganhou {p.gratisGanhos} {p.gratisGanhos === 1 ? 'prêmio grátis' : 'prêmios grátis'} na trilha. Os prêmios Premium ficam no modo Completo.
          </span>
        </p>
      </section>

      {/* 4. álbum da temporada */}
      <section className="c-card" aria-labelledby="album-t" style={{ gap: 10 }}>
        <div className="c-wh">
          <h2 id="album-t" className="c-lbl">
            Álbum da temporada
          </h2>
          <Link className="c-lk" href={R.perfil} aria-label="Ver o álbum da temporada no Perfil">
            Ver álbum
          </Link>
        </div>
        <div className="c-row" style={{ gap: 14 }}>
          <div className="c-row" role="img" aria-label={`As últimas figurinhas: ${ultimas.map((s) => `${s.numero}, ${s.nome}`).join('; ')}.${alb.proxima ? ` A ${alb.proxima.numero}, ${alb.proxima.nome}, ainda não saiu` : ' Álbum completo'}`} style={{ gap: 0, flex: 'none', paddingLeft: 4 }}>
            {ultimas.map((s, i) => (
              <span key={s.id} className={['c-fig sm', i === 1 ? '' : 'g'].filter(Boolean).join(' ')} style={{ marginLeft: i ? -14 : 0, transform: `rotate(calc(${[-8, 5, -4][i] ?? 0}deg * var(--c-tilt)))` }}>
                <StickerIcon icone={s.icone} />
                <span className="c-ft">#{s.numero}</span>
              </span>
            ))}
            {alb.proxima && (
              <span className="c-fig sm soon" style={{ marginLeft: ultimas.length ? 8 : 0, transform: 'none' }}>
                <StickerIcon icone={alb.proxima.icone} />
                <span className="c-pin">
                  <Ic.cadeado />
                </span>
              </span>
            )}
          </div>
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <b className="c-num" style={{ fontSize: 'calc(34px * var(--c-dz) * var(--c-fs))' }}>
              {alb.ganhas}
              <span className="c-mute" style={{ fontSize: '.6em' }}>
                /{alb.total}
              </span>
            </b>
            <span className="c-xs c-mute">figurinhas</span>
          </div>
        </div>
        <span aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${alb.total}, minmax(0, 1fr))`, gap: 3 }}>
          {alb.lista.map((s) => (
            <i key={s.id} style={{ height: 8, borderRadius: 3, ...(s.tenho ? { background: 'var(--c-fire)' } : alb.proxima?.id === s.id ? { border: '1.5px dashed var(--c-fire)' } : { background: 'var(--c-card2)' }) }} />
          ))}
        </span>
        <p className="c-xs c-mute" style={{ marginTop: -4 }}>
          {alb.proxima ? (
            <>
              Próxima: <b style={{ color: 'var(--c-text)' }}>{alb.proxima.nome}</b>, {emTreinos(treinosParaXP(db, alb.proxima.faltam))}
            </>
          ) : (
            'Álbum completo: a moldura “Álbum completo” já é sua.'
          )}
        </p>
      </section>

      {/* 5. também é seu + do seu jeito */}
      <div className="c-list">
        <Link className="c-li" href={temas.length ? R.personalizar : R.temas} aria-label={temas.length ? `Temas ${temas.map((t) => t.nome).join(' e ')}, ganhos na trilha. Usar no app` : 'Ver os temas do app'}>
          <span className="c-row" aria-hidden="true" style={{ gap: 0, flex: 'none' }}>
            {(temas.length ? temas : db.themes.filter((t) => t.origem === 'passe')).slice(0, 2).map((t, i) => (
              <span key={t.id} style={i ? { marginLeft: -8, display: 'flex', borderRadius: 11, boxShadow: '0 0 0 2px var(--c-card)' } : { display: 'flex' }}>
                <span className={`c-scope t-${t.id} a-${t.paletaPadrao}`} style={{ width: 34, height: 34, flex: 'none', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--c-line2)', opacity: temas.length ? 1 : 0.6 }}>
                  <span className="c-d" style={{ fontSize: `calc(${i ? 15 : 16}px * var(--c-dz))` }}>
                    Aa
                  </span>
                </span>
              </span>
            ))}
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{temas.length ? `Tema${temas.length > 1 ? 's' : ''} ${temas.map((t) => t.nome).join(' e ')}` : 'Temas da trilha'}</span>
            <span className="c-xs c-mute">{temas.length ? 'Ganhos na trilha, prontos pra usar' : 'Sóbrio e Neon saem na trilha grátis'}</span>
          </span>
          <span className="c-row c-sm c-b c-tsel" style={{ gap: 2, flex: 'none' }}>
            {temas.length ? 'Usar' : 'Ver'}
            <Ic.dir size={16} />
          </span>
        </Link>
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-lico f">
            <Ic.escudoLinha color="currentColor" />
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{escudos ? `${escudos} ${escudos === 1 ? 'escudo guardado' : 'escudos guardados'}` : 'Nenhum escudo guardado'}</span>
            <span className="c-xs c-mute">{escudos ? `Seguram sua parte da sequência${grupo ? ` do ${grupo.nome.replace(/ das? .*/, '')}` : ''}` : 'Os escudos saem na trilha grátis'}</span>
          </span>
        </div>
        <Link className="c-li" href={R.jogo} aria-label="Mudar o modo de jogo. Você está no modo Leve. Trocar não apaga nada">
          <span className="c-lico">
            <Ic.ajustes />
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Mudar o modo de jogo</span>
            <span className="c-xs c-mute">Você está no Leve · nada se perde</span>
          </span>
          <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
    </Screen>
  )
}

export default PasseLeve
