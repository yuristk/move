'use client'
// A dica do Roger ou da Ana depois do treino (sempre com "Orientação geral, não substitui consulta").
import Link from 'next/link'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { diaBR } from '@/lib/economy'
import type { DB, Tip } from '@/lib/types'
import type { TreinoResumo } from '../_lib/treino'
import { autorDe } from '@/app/dicas/_lib/dicas'

/** A dica que combina com o treino: pós-treino publicada no dia; senão a do dia. */
export function dicaDoTreino(db: DB, r: TreinoResumo): Tip | null {
  const todas = S.dicas(db)
  const dia = diaBR(r.act.inicio)
  const pos = todas.filter((t) => t.temas.includes('pos-treino'))
  return pos.find((t) => diaBR(t.publicadaEm) === dia) ?? pos.find((t) => t.categoria === 'alimentacao') ?? S.dicaDoDia(db) ?? null
}

/** Quem assina a dica: sempre o Roger, a Ana ou os dois (nutricionistas); nome, foto e artigo vêm do estado. */
function autorDaDica(db: DB, autorId: Tip['autorId']) {
  const a = autorDe(db, autorId)
  return { nome: a.da, foto: a.foto, alt: `${a.nome}, ${a.papel.toLowerCase()}` }
}

export function DicaTreino({ db, r, tituloDaDica = false, style }: { db: DB; r: TreinoResumo; tituloDaDica?: boolean; style?: React.CSSProperties }) {
  const t = dicaDoTreino(db, r)
  if (!t) return null
  const a = autorDaDica(db, t.autorId)
  return (
    <Link className="c-card inv" href={R.dica(t.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '12px 12px 12px 14px', ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="c-av m" src={a.foto} alt={a.alt} style={{ borderColor: 'var(--c-inv-line)' }} />
      <span className="c-col c-f1" style={{ gap: 2 }}>
        <span className="c-lbl">
          Dica {a.nome} · pós-{r.modalidade.toLowerCase()}
        </span>
        <span className="c-d c-h3">{tituloDaDica ? t.titulo : 'Ver a dica deste treino'}</span>
        <span className="c-xs c-mute">{t.aviso || 'Orientação geral, não substitui consulta.'}</span>
      </span>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  )
}
