'use client'
// Atalhos de leitura do store para a camada de jogo (tabela "Modos de jogo" do DESIGN-C.md).
import { useDB } from '@/lib/store'
import type { ModoJogo } from '@/lib/types'

export interface ModoInfo {
  modo: ModoJogo
  /** Completo: XP, nível, .c-xptag, .c-lvl, .c-xp, pódio */
  completo: boolean
  /** Leve: passe sem números de XP, figurinhas, sequência; sem pódio */
  leve: boolean
  /** Zen: nenhum elemento de jogo */
  zen: boolean
  /** tem passe da temporada (Leve ou Completo) */
  passe: boolean
  /** pode mostrar número de XP e nível */
  xp: boolean
}

export function useModoJogo(): ModoInfo {
  const { db } = useDB()
  const modo = db.settings.modoJogo
  return { modo, completo: modo === 'completo', leve: modo === 'leve', zen: modo === 'zen', passe: modo !== 'zen', xp: modo === 'completo' }
}
