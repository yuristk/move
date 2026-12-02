'use client'
// O botão principal da prévia de um tema: Usar (é seu), Abrir no passe (ganhou, falta abrir),
// ou o caminho honesto pro que ainda não é seu (passe ou Premium), sem comprar nada aqui.
import Link from 'next/link'
import { R } from '@/lib/routes'
import type { DB, ModoJogo } from '@/lib/types'
import { faltamTexto, type TemaInfo } from '../_lib/visual'
import { Cadeado, Ingresso } from './TemaCard'

export function BotaoTema({ db, t, modo, onUsar, usarLabel }: { db: DB; t: TemaInfo; modo: ModoJogo; onUsar: () => void; usarLabel?: string }) {
  const n = t.nivel ?? 0
  const completo = modo === 'completo'
  if (t.estado === 'em-uso')
    return (
      <button type="button" className="c-btn off" disabled>
        {t.nome} em uso
      </button>
    )
  if (t.estado === 'seu')
    return (
      <button type="button" className="c-btn" onClick={onUsar}>
        {usarLabel ?? `Usar o ${t.nome}`}
      </button>
    )
  if (t.estado === 'pronto')
    return (
      <Link className="c-btn" href={R.passeAbrir}>
        Abrir no passe
      </Link>
    )
  if (t.estado === 'alcancado' || t.estado === 'premium')
    return (
      <Link className="c-btn sec in" href={modo === 'zen' ? R.jogo : R.passeNivel(n)} style={{ gap: 8, whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.2 }}>
        <Cadeado px={16} />
        {t.estado === 'alcancado' ? 'Disponível no Premium · Ver no passe' : 'Faixa Premium · Ver no passe'}
      </Link>
    )
  const f = faltamTexto(db, t.faltamXP, modo)
  return (
    <Link className="c-btn sec in" href={modo === 'zen' ? R.jogo : R.passeNivel(n)} style={{ gap: 8, whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.2 }}>
      <Ingresso px={16} />
      {completo ? `Sai no nível ${n} do passe` : 'Sai na trilha do passe'}
      {f ? ` · ${f}` : ''}
    </Link>
  )
}
