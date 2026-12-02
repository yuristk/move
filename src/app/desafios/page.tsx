'use client'
// CDesafios · os desafios de um grupo (?grupo=<id>; sem ele, o grupo principal): ativos e
// concluídos (filtro), o desafio da semana em destaque com o progresso de cada um e o prêmio
// (+80 XP só no Completo), os de soma do grupo, criar um desafio e o último concluído.
import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { BackButton, Icon, Screen, ScreenSkeleton, TopBar } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { ConcluidoCard, SemanalCard, SomaCard } from './_components/Cartoes'
import { CriarDesafio } from './_components/CriarDesafio'
import { desafiosAgendados, diaMes } from '@/app/grupos/_lib/grupos'

export default function DesafiosPage() {
  return (
    <Suspense fallback={<ScreenSkeleton nav="desafios" padTop={28} header="interna" />}>
      <Desafios />
    </Suspense>
  )
}

function Desafios() {
  const { db, ready } = useDB()
  const busca = useSearchParams()
  const meus = S.meusGrupos(db)
  const pedido = busca?.get('grupo')
  const g = (pedido ? S.grupo(db, pedido) : undefined) ?? meus[0]
  const [aba, setAba] = useState<'ativos' | 'concluidos'>(busca?.get('aba') === 'concluidos' ? 'concluidos' : 'ativos')

  useEffect(() => {
    const a = busca?.get('aba')
    if (a === 'concluidos' || a === 'ativos') setAba(a)
  }, [busca])

  // o 1º render é o seed: o grupo pedido (criado ou recém-aceito) só aparece depois de carregar
  if (!ready && pedido && !S.grupo(db, pedido)) return <ScreenSkeleton nav="desafios" padTop={28} header="interna" />
  if (!g) {
    return (
      <Screen nav="desafios" padTop={28}>
        <TopBar title="Desafios" back={R.grupos} backLabel="Voltar pra Meus grupos" />
        <section className="c-card hi" style={{ gap: 8 }}>
          <span className="c-lbl">Desafio é coisa de grupo</span>
          <h2 className="c-d c-h2">Entra num grupo pra ver os desafios</h2>
          <p className="c-sm c-mute">Toda semana o app propõe um desafio pro grupo, com meta de quem treina junto. Aceita um convite ou monta sua turma.</p>
          <Link className="c-btn" href={R.grupos}>
            Ver grupos
          </Link>
        </section>
      </Screen>
    )
  }

  const semanal = S.desafioDaSemana(db, g.id)
  // ativos + os criados pelo grupo que começam na segunda (aparecem já, com "começa segunda")
  const outros = [...S.desafiosAtivos(db, g.id).filter((c) => c.id !== semanal?.challenge.id), ...desafiosAgendados(db, g.id)]
  const nAtivos = outros.length + (semanal ? 1 : 0)
  const concluidos = S.desafiosConcluidos(db, g.id)
  const ultimo = concluidos.find((c) => c.id !== semanal?.challenge.id) ?? concluidos[0]

  // sem desafio ativo: a temporada acabou (volta na próxima) ou o da semana chega na segunda
  function semDesafioTxt() {
    const t = S.temporadaAgora(db)
    const prox = db.seasons.filter((x) => x.inicio > S.hoje(db)).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
    if (t.terminou) return `A temporada ${t.temporada.id} ${t.temporada.nome} acabou. ${prox ? `O desafio da semana volta com a ${prox.id} ${prox.nome}, em ${diaMes(prox.inicio)}` : 'O desafio da semana volta na próxima temporada'}. Enquanto isso, cria um pro grupo aí embaixo.`
    return 'O desafio da semana chega na segunda. Enquanto isso, cria um pro grupo aí embaixo.'
  }
  function irCriar() {
    setAba('ativos')
    setTimeout(() => document.getElementById('criar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }
  function verConcluidos() {
    setAba('concluidos')
    setTimeout(() => document.getElementById('abas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  return (
    <Screen nav="desafios" padTop={28}>
      {/* cabeçalho: voltar pro grupo, título e atalho pro criador (aberto lá embaixo) */}
      <div className="c-hd">
        <BackButton href={R.grupo(g.id)} label={`Voltar pro grupo ${g.nome}`} />
        <h1 className="c-d c-h1">Desafios</h1>
        <a
          className="c-icobtn"
          href="#criar"
          aria-label="Criar desafio"
          onClick={(e) => {
            e.preventDefault()
            irCriar()
          }}
        >
          <Icon name="mais" size={22} strokeWidth={2.4} />
        </a>
      </div>

      {/* filtro: ativos / concluídos */}
      <div className="c-seg" role="tablist" aria-label="Filtrar desafios" id="abas" style={{ scrollMarginTop: 16 }}>
        <button type="button" className={aba === 'ativos' ? 'on' : undefined} id="aba-ativos" role="tab" aria-selected={aba === 'ativos'} aria-controls="painel-desafios" aria-label={`Ativos: ${nAtivos}`} onClick={() => setAba('ativos')}>
          Ativos
          <Contador n={nAtivos} on={aba === 'ativos'} />
        </button>
        <button type="button" className={aba === 'concluidos' ? 'on' : undefined} id="aba-concluidos" role="tab" aria-selected={aba === 'concluidos'} aria-controls="painel-desafios" aria-label={`Concluídos: ${concluidos.length}`} onClick={() => setAba('concluidos')}>
          Concluídos
          <Contador n={concluidos.length} on={aba === 'concluidos'} />
        </button>
      </div>

      {aba === 'ativos' ? (
        <>
          <div id="painel-desafios" role="tabpanel" aria-labelledby="aba-ativos" className="c-col" style={{ gap: 'var(--c-gap)' }}>
            {semanal && <SemanalCard g={g} />}
            {outros.map((ch) => (
              <SomaCard key={ch.id} g={g} ch={ch} />
            ))}
            {nAtivos === 0 && (
              <section className="c-card" style={{ gap: 6 }}>
                <h2 className="c-d c-h3">Nenhum desafio rolando agora</h2>
                <p className="c-sm c-mute">{semDesafioTxt()}</p>
              </section>
            )}
          </div>

          {/* criador aberto: os parâmetros que o grupo escolhe */}
          <div className="c-sec" id="criar" style={{ scrollMarginTop: 16 }}>
            <h2 className="c-st">Criar um desafio</h2>
            <span className="c-xs c-mute">pro seu grupo</span>
          </div>
          <CriarDesafio
            g={g}
            onCriado={() => {
              setTimeout(() => document.getElementById('abas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
            }}
          />

          {/* último concluído, com o que cada um ganhou */}
          {ultimo && (
            <>
              <div className="c-sec" style={{ marginTop: 0 }}>
                <h2 className="c-st">Último concluído</h2>
                <a
                  className="c-lk"
                  href="#aba-concluidos"
                  onClick={(e) => {
                    e.preventDefault()
                    verConcluidos()
                  }}
                >
                  Ver {concluidos.length === 1 ? 'o 1' : `os ${concluidos.length}`}
                </a>
              </div>
              <ConcluidoCard g={g} ch={ultimo} />
            </>
          )}
        </>
      ) : (
        <div id="painel-desafios" role="tabpanel" aria-labelledby="aba-concluidos" className="c-col" style={{ gap: 'var(--c-gap)' }}>
          {concluidos.length === 0 ? (
            <section className="c-card" style={{ gap: 6 }}>
              <h2 className="c-d c-h3">Nenhum concluído ainda</h2>
              <p className="c-sm c-mute">Quando o grupo fechar um desafio, ele fica guardado aqui, com o que cada um ganhou.</p>
            </section>
          ) : (
            concluidos.map((ch) => <ConcluidoCard key={ch.id} g={g} ch={ch} />)
          )}
          <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
            Semana que não fechou não aparece aqui. Sem culpa: a próxima começa segunda.
          </p>
        </div>
      )}

    </Screen>
  )
}

function Contador({ n, on }: { n: number; on: boolean }) {
  return (
    <span
      className="c-tn"
      style={{
        minWidth: 22,
        height: 22,
        padding: '0 6px',
        borderRadius: 11,
        background: on ? 'var(--c-raise-t)' : 'var(--c-card)',
        color: on ? 'var(--c-raise)' : 'var(--c-text)',
        fontSize: 'calc(12px * var(--c-fs))',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {n}
    </span>
  )
}
