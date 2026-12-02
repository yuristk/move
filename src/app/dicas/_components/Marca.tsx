// O "marca-texto" dos desenhos: um trecho do texto com o fundo da cor de destaque embaixo.
// Em cartão invertido usa --c-inv-acc; fora dele, --c-sel-soft (CProfissional).
import type { ReactNode } from 'react'
import { partesDestaque } from '../_lib/dicas'

export function Marca({ texto, inv = true, termos, corte = 56 }: { texto: string; inv?: boolean; termos?: string[]; corte?: number }): ReactNode {
  const p = partesDestaque(texto, termos)
  if (!p) return texto
  const bg = inv ? `linear-gradient(180deg, transparent ${corte}%, color-mix(in srgb, var(--c-inv-acc) 26%, transparent) ${corte}%)` : `linear-gradient(180deg, transparent ${corte}%, var(--c-sel-soft) ${corte}%)`
  return (
    <>
      {p[0]}
      <span style={{ background: bg }}>{p[1]}</span>
      {p[2]}
    </>
  )
}
