'use client'
// Ícone de cada linha de XP (treino, junto, desafio, sequência...), como nos desenhos.
import type { LinhaXP } from '../_lib/treino'

const CHAMA = (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="var(--c-fire)">
    <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
  </svg>
)

/** Ícone de cada linha de XP (como no desenho). */
export function IconeXP({ tipo }: { tipo: LinhaXP['tipo'] }) {
  if (tipo === 'semana') return CHAMA
  if (tipo === 'junto')
    return (
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.3" strokeLinecap="round">
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
      </svg>
    )
  if (tipo === 'desafio')
    return (
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
        <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4" />
      </svg>
    )
  if (tipo === 'treino')
    return (
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="14" cy="5" r="2" />
        <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
      </svg>
    )
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="var(--c-acc-t)">
      <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />
    </svg>
  )
}

