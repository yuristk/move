'use client'
// Quando ainda não tem treino (persona iniciante antes do 1º treino): a tela explica e leva pro Treinar.
import Link from 'next/link'
import { Screen, TopBar } from '@/components'
import { R } from '@/lib/routes'
import { useMe } from '@/lib/store'

export function SemTreino({ titulo, texto }: { titulo: string; texto: string }) {
  const me = useMe()
  return (
    <Screen nav={false}>
      <TopBar title={titulo} back={R.inicio} backLabel="Voltar pro Início" />
      <section className="c-card hi" style={{ gap: 12, alignItems: 'flex-start' }}>
        <span className="c-lico a" aria-hidden="true" style={{ width: 52, height: 52 }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="14" cy="5" r="2" />
            <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
          </svg>
        </span>
        <h2 className="c-d c-h2">Seu primeiro treino aparece aqui, {me.nome}</h2>
        <p className="c-sm c-mute">{texto}</p>
        <Link className="c-btn" href={R.treinar} style={{ alignSelf: 'stretch' }}>
          Começar um treino
        </Link>
        <Link className="c-lk" href={R.agenda}>
          Ver os treinos marcados
        </Link>
      </section>
    </Screen>
  )
}

/** Aviso discreto no fim da prévia (antes da corrida das 6h15 acontecer). */
export function NotaPrevia() {
  return (
    <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', padding: '0 2px' }}>
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', marginTop: 1 }}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      <span>
        Prévia da corrida das 6h15: o resumo de verdade aparece quando o treino terminar.{' '}
        <Link className="c-tsel c-b" href={R.treinar} style={{ textDecoration: 'none' }}>
          Ir pro treino
        </Link>
      </span>
    </p>
  )
}
