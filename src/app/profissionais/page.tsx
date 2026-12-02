'use client'
// CProfissionais · diretório de profissionais com registro verificado (CREF, CRN, CREFITO): o aviso
// fixo de que Roger e Ana são sócios, a aula aberta guardada do passe (nível 25), a busca, os filtros
// (tipo, cidade e "Aceita Vale TB3"), salvar o filtro como atalho, os salvos e "Como a gente confere".
// Nutricionista aparece sem preço, desconto ou cupom. Roger e Ana nunca aparecem pra contratar.
import Link from 'next/link'
import { Suspense, useState } from 'react'
import { BackButton, Screen, ScreenSkeleton, Sheet, XPTag, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { nomesNutris, semNutris } from '@/lib/pessoa'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { XP } from '@/lib/economy'
import type { Professional } from '@/lib/types'
import { FotoPro } from './_components/FotoPro'
import { Alerta, Bilhete, Cartao, Escudinho, Pino, Relogio } from './_components/icones'
import { CIDADES, FILTRO_PADRAO, TIPOS, aulaAberta, bairrosDe, ehNutri, ehPadrao, especialidades, filtrar, filtrosSalvos, mesmoFiltro, nomeDoFiltro, ondeAtende, ondeDoFiltro, quandoTurmaComData, turmas, type FiltroPro } from './_lib/profissionais'

export default function ProfissionaisPage() {
  return (
    <Suspense fallback={<ScreenSkeleton nav="dicas" header="interna" cards={[60, 230, 60, 280, 300]} />}>
      <Profissionais />
    </Suspense>
  )
}

function Profissionais() {
  const { db, update, ready } = useDB()
  const toast = useToast()
  const { zen } = useModoJogo()
  const [f, setF] = useState<FiltroPro>(FILTRO_PADRAO)
  const [soSalvos, setSoSalvos] = useState(false)
  const [busca, setBusca] = useState('')
  const [cidadeAberta, setCidadeAberta] = useState(false)
  const roger = S.pessoa(db, 'roger')
  const ana = S.pessoa(db, 'ana')
  const lista = filtrar(db, f, busca, soSalvos)
  const salvos = filtrosSalvos(db)
  const nSalvos = db.professionals.filter((p) => p.salvo).length
  const jaSalvo = salvos.some((x) => mesmoFiltro(x, f))
  const aula = aulaAberta(db)

  if (!ready) return <ScreenSkeleton nav="dicas" header="interna" cards={[60, 230, 60, 280, 300]} />

  const salvarFiltro = () => {
    if (ehPadrao(f)) {
      toast('Escolhe um tipo, uma cidade ou o Vale e salva como atalho')
      return
    }
    const antes = salvos
    const nome = nomeDoFiltro(f)
    update((d) => {
      const atual = filtrosSalvos(d)
      d.settings['filtrosProfissionais'] = jaSalvo ? atual.filter((x) => !mesmoFiltro(x, f)) : [...atual, { ...f }]
    })
    toast(jaSalvo ? <>Tirou o atalho <b>{nome}</b></> : <>Atalho salvo: <b>{nome}</b></>, {
      undo: () =>
        update((d) => {
          d.settings['filtrosProfissionais'] = antes
        }),
    })
  }

  return (
    <Screen nav="dicas" padTop={34}>
      {/* cabeçalho: tela interna da aba Dicas */}
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.dicas} label="Voltar pras Dicas" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Com registro verificado</span>
          <h1 className="c-d c-h1">Profissionais</h1>
        </div>
      </div>

      {/* aviso fixo (sempre aqui, não fecha) */}
      <aside className="c-row" role="note" aria-label="Quem ganha com esta lista" style={{ gap: 12, alignItems: 'flex-start', marginTop: -4 }}>
        <span className="c-stk" style={{ paddingTop: 2 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av s" src={roger?.foto ?? '/fotos/av8.jpg'} alt={roger?.nome ?? 'Roger'} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av s" src={ana?.foto ?? '/fotos/ana.jpg'} alt={ana?.nome ?? 'Ana'} />
        </span>
        <p className="c-xs c-mute c-f1" style={{ lineHeight: 1.42 }}>
          {nomesNutris(db)} são sócios da TB3. A TB3 cobra uma taxa fixa mensal dos profissionais listados e não cobra por indicação.
        </p>
      </aside>

      {/* camada de jogo: o prêmio do passe que se usa aqui (aula aberta com professor parceiro) */}
      {aula && !zen && (
        <section className="c-card hi ph" aria-labelledby="aula-t">
          <div className="c-photo" data-bleed="" style={{ height: 112, border: 0, borderRadius: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/fotos/grupo.jpg" alt="Turma de seis pessoas correndo juntas na areia da praia" style={{ inset: 'auto', left: -46, top: -61, width: 460, height: 'auto', maxWidth: 'none' }} />
            <span className="c-tag ov" style={{ position: 'absolute', top: 10, left: 12, gap: 6 }}>
              <Bilhete size={13} />
              Prêmio do passe · nível {aula.reward.nivel}
            </span>
            <div className="c-cap" style={{ position: 'absolute', padding: '12px 16px' }}>
              <h2 className="c-d c-h2" id="aula-t">
                {aula.estado === 'cupom' ? 'Sua aula aberta tá marcada' : 'Sua aula aberta tá guardada'}
              </h2>
            </div>
          </div>
          <div className="c-col" style={{ gap: 12, padding: '12px 16px 16px' }}>
            <div className="c-row" style={{ gap: 10 }}>
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-sm c-b">{aula.estado === 'cupom' && aula.evento ? `${aula.evento.titulo}` : 'Natação, corrida ou funcional'}</span>
                <span className="c-xs c-mute">{aula.estado === 'cupom' && aula.evento ? `${quandoTurmaComData(aula.evento)} · cupom ${aula.codigo}` : 'Grátis, em grupo · conta como treino'}</span>
              </span>
              <XPTag xp={XP.treino} />
            </div>
            {aula.estado === 'cupom' && aula.evento?.profissionalId ? (
              <Link className="c-btn" href={R.profissional(aula.evento.profissionalId)}>
                Ver o cupom
              </Link>
            ) : (
              <Link className="c-btn" href={R.resgate(aula.reward.id)}>
                Escolher turma
              </Link>
            )}
          </div>
        </section>
      )}

      {/* busca */}
      <div style={{ position: 'relative' }}>
        <label htmlFor="busca-prof" style={{ position: 'absolute', width: 1, height: 1, clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>
          Buscar profissional
        </label>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" style={{ position: 'absolute', left: 16, top: 16, color: 'var(--c-mute)' }}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input className="c-in" id="busca-prof" type="search" placeholder="Nome, especialidade ou bairro" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ paddingLeft: 46 }} />
      </div>

      {/* filtro por tipo (e os atalhos salvos) */}
      <div className="c-row" role="radiogroup" aria-label="Tipo de profissional" data-bleed="" style={{ gap: 8, marginRight: -18, paddingRight: 18, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {TIPOS.map((t) => {
          const on = !soSalvos && f.tipo === t.id
          return (
            <button
              key={t.id}
              type="button"
              className={`c-chip${on ? ' on' : ''}`}
              role="radio"
              aria-checked={on}
              onClick={() => {
                setSoSalvos(false)
                setF((x) => ({ ...x, tipo: t.id }))
              }}
            >
              {t.nome}
            </button>
          )
        })}
        {nSalvos > 0 && (
          <button type="button" className={`c-chip${soSalvos ? ' on' : ''}`} role="radio" aria-checked={soSalvos} onClick={() => setSoSalvos((x) => !x)} style={{ gap: 6 }}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 3h12v18l-6-4.5L6 21z" />
            </svg>
            Salvos · {nSalvos}
          </button>
        )}
        {salvos.map((x) => {
          const on = !soSalvos && mesmoFiltro(x, f)
          return (
            <button
              key={nomeDoFiltro(x)}
              type="button"
              className={`c-chip${on ? ' on' : ''}`}
              role="radio"
              aria-checked={on}
              aria-label={`Atalho salvo: ${nomeDoFiltro(x)}`}
              onClick={() => {
                setSoSalvos(false)
                setF({ ...x })
              }}
              style={{ gap: 6, borderStyle: on ? undefined : 'dashed' }}
            >
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
              </svg>
              {nomeDoFiltro(x)}
            </button>
          )
        })}
      </div>

      {/* onde, Vale TB3 e salvar este filtro (vira um atalho nos filtros) */}
      <div className="c-row c-wrap" style={{ gap: 6 }}>
        <button type="button" className="c-chip on" aria-haspopup="listbox" aria-label={`${f.cidade === 'Baixada' ? 'Baixada, todas as cidades' : ondeDoFiltro(f)}. Trocar cidade ou bairro`} onClick={() => setCidadeAberta(true)} style={{ padding: '0 10px', gap: 5 }}>
          <Pino size={15} />
          {f.bairro ?? f.cidade}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <button type="button" className={`c-chip${f.vale ? ' on' : ''}`} aria-pressed={f.vale} onClick={() => setF((x) => ({ ...x, vale: !x.vale }))} style={{ padding: '0 12px', gap: 6 }}>
          <Cartao size={15} />
          Aceita Vale TB3
        </button>
        <button type="button" className="c-icobtn sm" aria-pressed={jaSalvo} aria-label={jaSalvo ? `Tirar o atalho: ${nomeDoFiltro(f)}` : `Salvar este filtro: ${TIPOS.find((t) => t.id === f.tipo)!.nome}, ${ondeDoFiltro(f)}${f.vale ? ', aceita Vale TB3' : ''}`} onClick={salvarFiltro} style={{ marginLeft: 'auto' }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill={jaSalvo ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M6 3h12v18l-6-4.5L6 21z" />
            {!jaSalvo && <path d="M12 7.5v6M9 10.5h6" strokeLinecap="round" />}
          </svg>
        </button>
      </div>

      {lista.length ? (
        lista.map((p) => <CartaoPro key={p.id} p={p} />)
      ) : (
        <section className="c-card" style={{ gap: 10 }}>
          <p className="c-sm">{soSalvos ? 'Nenhum profissional salvo com esse filtro.' : busca ? `Ninguém com “${busca}” nesse filtro.` : 'Ninguém com esse filtro por enquanto.'}</p>
          <button
            type="button"
            className="c-btn sec in"
            onClick={() => {
              setF(FILTRO_PADRAO)
              setBusca('')
              setSoSalvos(false)
            }}
          >
            Ver todos da Baixada
          </button>
        </section>
      )}

      {/* como a gente confere */}
      <section className="c-card" aria-labelledby="ver-t" style={{ gap: 10 }}>
        <h2 className="c-d c-h3" id="ver-t">
          Como a gente confere
        </h2>
        <ul className="c-col" style={{ gap: 2, listStyle: 'none', margin: 0, padding: 0 }}>
          <li className="c-row c-sm" style={{ gap: 10 }}>
            <span className="c-lico" style={{ width: 28, height: 28 }}>
              <Escudinho size={15} />
            </span>
            <span className="c-f1">
              <b>Registro</b> no conselho, a cada 12 meses
            </span>
          </li>
          <li className="c-row c-sm" style={{ gap: 10 }}>
            <span className="c-lico" style={{ width: 28, height: 28 }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5h16v11H9l-5 4z" />
              </svg>
            </span>
            <span className="c-f1">
              <b>Entrevista</b> pra quem é de Educação Física
            </span>
          </li>
          <li className="c-row c-sm" style={{ gap: 10 }}>
            <span className="c-lico" style={{ width: 28, height: 28 }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 3h8l4 4v14H7z" />
                <path d="M10 12h6M10 16h4" />
              </svg>
            </span>
            <span className="c-f1">
              <b>Termo de conduta</b> assinado
            </span>
          </li>
          <li className="c-row c-sm" style={{ gap: 10 }}>
            <span className="c-lico" style={{ width: 28, height: 28 }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 0 1 18 0z" />
                <path d="M12 12v6a2 2 0 0 0 4 0" />
              </svg>
            </span>
            <span className="c-f1">
              <b>Seguro</b> de responsabilidade civil
            </span>
          </li>
        </ul>
        <p className="c-xs c-mute">Venceu o registro, sai da lista na hora.</p>
      </section>

      {/* trocar cidade ou bairro */}
      <Sheet open={cidadeAberta} onClose={() => setCidadeAberta(false)} eyebrow="Onde" title="Cidade ou bairro">
        <div className="c-col" role="listbox" aria-label="Cidades e bairros" style={{ gap: 8 }}>
          {CIDADES.map((c) => {
            const n = filtrar(db, { ...f, cidade: c, bairro: null }, busca).length
            const on = f.cidade === c && !f.bairro
            const bairros = bairrosDe(db, c)
            return (
              <div key={c} className="c-col" style={{ gap: 6 }}>
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={`c-opt${on ? ' on' : ''}`}
                  onClick={() => {
                    setF((x) => ({ ...x, cidade: c, bairro: null }))
                    setCidadeAberta(false)
                  }}
                  style={{ justifyContent: 'space-between', padding: '0 16px' }}
                >
                  <span style={{ textAlign: 'left' }}>{c === 'Baixada' ? 'Baixada inteira' : c}</span>
                  <span className="c-xs c-mute c-tn" style={{ whiteSpace: 'nowrap' }}>
                    {n} {n === 1 ? 'profissional' : 'profissionais'}
                  </span>
                </button>
                {bairros.length > 1 && (
                  <div className="c-row c-wrap" style={{ gap: 6, paddingLeft: 12 }}>
                    {bairros.map((bairro) => {
                      const nb = filtrar(db, { ...f, cidade: c, bairro }, busca).length
                      const onB = f.cidade === c && f.bairro === bairro
                      return (
                        <button
                          key={bairro}
                          type="button"
                          role="option"
                          aria-selected={onB}
                          aria-label={`${bairro}, ${c}: ${nb} ${nb === 1 ? 'profissional' : 'profissionais'}`}
                          className={`c-chip${onB ? ' on' : ''}`}
                          onClick={() => {
                            setF((x) => ({ ...x, cidade: c, bairro }))
                            setCidadeAberta(false)
                          }}
                        >
                          {bairro}
                          <span className="c-tn" style={{ opacity: 0.7 }}>
                            {nb}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Sheet>
    </Screen>
  )
}

function CartaoPro({ p }: { p: Professional }) {
  const { db } = useDB()
  const aulaAberta = p.aulaAberta && turmas(db, p).length > 0 ? p.aulaAberta : null
  return (
    <Link className="c-card" href={R.profissional(p.id)} aria-label={`${p.nome}, ${p.profissao}. Registro verificado, ${p.registro}`} style={{ gap: 10, padding: 14, color: 'var(--c-text)', textDecoration: 'none' }}>
      <span className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <FotoPro p={p} lado={80} alt={p.nome} />
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-row" style={{ gap: 6 }}>
            <span className="c-lg c-b c-f1">{p.nome}</span>
            {p.salvo && (
              <svg aria-label="Salvo" role="img" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--c-sel-t)' }}>
                <path d="M6 3h12v18l-6-4.5L6 21z" />
              </svg>
            )}
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </span>
          <span className="c-xs c-mute">{p.profissao}</span>
          <span className="c-row" style={{ gap: 8, marginTop: 4, padding: '5px 11px 5px 8px', alignSelf: 'flex-start', borderRadius: 12, background: 'color-mix(in srgb, var(--c-text) 7%, transparent)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)' }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
              <path d="M12 2.5l8 3v6.2c0 4.8-3.4 8.6-8 9.8-4.6-1.2-8-5-8-9.8V5.5z" fill="currentColor" />
              <path d="M8.6 12.2l2.4 2.4 4.5-5" fill="none" style={{ stroke: 'var(--c-card)' }} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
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
        </span>
      </span>
      <span className="c-sm">{especialidades(p)}</span>
      <span className="c-col c-xs c-mute" style={{ gap: 3 }}>
        <span className="c-row" style={{ gap: 6, alignItems: 'flex-start' }}>
          <Pino size={14} style={{ marginTop: 1 }} />
          <span>{ondeAtende(db, p)}</span>
        </span>
        <span className="c-row" style={{ gap: 6, alignItems: 'flex-start' }}>
          <Relogio size={14} style={{ marginTop: 1 }} />
          <span>{p.horarios}</span>
        </span>
      </span>
      {(aulaAberta || p.aceitaVale) && (
        <span className="c-row c-wrap" style={{ gap: 6 }}>
          {aulaAberta && (
            <span className="c-tag a">
              <Bilhete size={12} simples />
              {aulaAberta.texto}
            </span>
          )}
          {p.aceitaVale && <span className="c-tag">Aceita Vale TB3</span>}
        </span>
      )}
      {p.tipo === 'natacao' && (
        <span className="c-row c-xs" style={{ gap: 8, alignItems: 'flex-start', padding: '8px 10px', borderRadius: 12, background: 'color-mix(in srgb, var(--c-text) 7%, transparent)' }}>
          <Alerta size={15} />
          <span>Aula só em piscina com guarda-vidas. Avise o professor se você não sabe nadar.</span>
        </span>
      )}
      {ehNutri(p) && (
        <span className="c-xs c-mute" style={{ lineHeight: 1.42, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          Nutricionista aparece aqui sem preço, desconto ou cupom. Entra por critério público, {semNutris(db)}.
        </span>
      )}
    </Link>
  )
}
