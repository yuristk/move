'use client'
// Cabeçalho do fluxo de primeiro uso (CCadastro e CPermissoes): voltar, "Passo N de 3" e o progresso.
// O passo 1 é a tela de boas-vindas.
import { BackButton } from '@/components'

export function PassosHeader({ passo, total = 3, voltar, voltarLabel = 'Voltar' }: { passo: number; total?: number; voltar: string; voltarLabel?: string }) {
  return (
    <div className="c-hd">
      <BackButton href={voltar} label={voltarLabel} />
      <span className="c-lbl c-f1">
        Passo {passo} de {total}
      </span>
      <div className="c-row" role="img" aria-label={`Passo ${passo} de ${total}`} style={{ gap: 5 }}>
        {Array.from({ length: total }, (_, i) => {
          const feito = i < passo
          const atual = i === passo - 1
          return (
            <i
              key={i}
              style={{
                display: 'block',
                width: 30,
                height: 6,
                borderRadius: 3,
                background: feito ? 'var(--c-sel)' : 'var(--c-card2)',
                boxShadow: atual ? '0 0 calc(10px * var(--c-glow)) var(--c-sel-line)' : feito ? undefined : 'inset 0 0 0 1px var(--c-line2)',
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
