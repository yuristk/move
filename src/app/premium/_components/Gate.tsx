'use client'
// Tela calma pra quando o modo de jogo esconde a função (Zen sem passe; Premium só no Completo).
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Screen, TopBar } from '@/components'
import { R } from '@/lib/routes'
import { useDB } from '@/lib/store'

export function ModoGate({ label, titulo, texto, voltar = R.inicio, voltarLabel = 'Voltar pro Início', children }: { label: string; titulo: string; texto: ReactNode; voltar?: string; voltarLabel?: string; children?: ReactNode }) {
  const { db } = useDB()
  const nomeModo = db.settings.modoJogo === 'zen' ? 'Zen' : db.settings.modoJogo === 'leve' ? 'Leve' : 'Completo'
  return (
    <Screen nav={false} padTop={28}>
      <TopBar label={label} title={titulo} back={voltar} backLabel={voltarLabel} />
      <section className="c-card" style={{ gap: 10 }}>
        <div className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <span className="c-lico" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <circle cx="16" cy="7" r="2.2" />
              <circle cx="10" cy="17" r="2.2" />
            </svg>
          </span>
          <div className="c-col c-f1" style={{ gap: 4 }}>
            <span className="c-lbl">Você está no modo {nomeModo}</span>
            <p className="c-sm">{texto}</p>
          </div>
        </div>
      </section>
      {children}
      <div className="c-col" style={{ gap: 8 }}>
        <Link className="c-btn" href={R.jogo}>
          Ver os modos de jogo
        </Link>
        <Link className="c-btn sec" href={voltar}>
          {voltarLabel}
        </Link>
      </div>
    </Screen>
  )
}

/** Temporada encerrada: o Premium da temporada fechou junto; nada de "você teria" (regra do fim de temporada). */
export function TemporadaEncerrada({ titulo }: { titulo: string }) {
  const { db } = useDB()
  const t = db.seasons.find((x) => x.id === db.meta.temporadaAtual) ?? db.seasons[0]
  const prox = db.seasons.find((x) => x.numero === t.numero + 1) ?? null
  const fechou = db.rewards.some((r) => r.nivel === 50 && r.faixa === 'gratis' && r.estado !== 'bloqueado')
  const m = (d: string) => `${Number(d.slice(8))} ${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(d.slice(5, 7)) - 1]}`
  return (
    <Screen nav={false} padTop={28}>
      <TopBar label={`Temporada ${t.numero} · ${t.nome}`} title={titulo} back={R.passe} backLabel="Voltar pro passe da temporada" />
      <section className="c-card" style={{ gap: 8 }}>
        <span className="c-lbl">Temporada {t.numero} encerrada</span>
        <h2 className="c-d c-h2">O Premium da T{t.numero} fechou com a temporada</h2>
        <p className="c-sm">
          A {t.nome} acabou em {m(t.fim)}. O que você ganhou fica na conta pra sempre.
          {prox ? ` Na T${prox.numero}, ${prox.nome}, a trilha e a faixa Premium recomeçam do nível 1, de ${m(prox.inicio)} a ${m(prox.fim)} ${prox.fim.slice(0, 4)}.` : ''}
        </p>
        {prox?.precoPasseFechou && fechou && <p className="c-xs c-mute">Por fechar a T{t.numero}: Passe da T{prox.numero} por R$ {prox.precoPasseFechou.toFixed(2).replace('.', ',')}, quando ela abrir.</p>}
      </section>
      <div className="c-col" style={{ gap: 8 }}>
        <Link className="c-btn" href={R.passeFim}>
          Ver o resumo da T{t.numero}
        </Link>
        <Link className="c-btn sec" href={R.passe}>
          Voltar pro Passe
        </Link>
      </div>
    </Screen>
  )
}
