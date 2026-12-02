'use client'
// O cartão do treino atual: o salvo em db.settings.cartao (se for deste treino) ou o inicial.
// Ao abrir o cartão de um treino novo, ele vira o cartão de trabalho (com a medalha de hoje).
import { useEffect } from 'react'
import type { DB } from '@/lib/types'
import type { TreinoAtual } from '@/app/treinar/resumo/_lib/treino'
import { cartaoDe, cartaoInicial, extra } from './cartao'

export function useCartao(t: TreinoAtual, iniciar = true) {
  const r = t.r
  const s = t.view.settings
  const cartao = r ? cartaoDe(s, r) : null
  const marcado = extra(s).cartaoTreino
  const id = r?.act.id
  useEffect(() => {
    if (!iniciar || !t.ready || !r || marcado === r.act.id) return
    t.update((d: DB) => {
      d.settings.cartao = cartaoInicial(d.settings, r)
      extra(d.settings).cartaoTreino = r.act.id
    })
  }, [iniciar, t.ready, id, marcado]) // eslint-disable-line react-hooks/exhaustive-deps
  return cartao
}
