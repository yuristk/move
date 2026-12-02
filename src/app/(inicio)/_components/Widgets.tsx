'use client'
// Os widgets do Início na ordem, tamanho e visibilidade de db.settings.inicio (ou de um rascunho do editor).
// Widget que não vale no modo de jogo some (ex.: Sequência e Passe no Zen); dois pequenos ficam lado a lado.
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import type { HomeSlot, Tamanho, WidgetId } from '@/lib/types'
import { agrupar } from '../_lib/inicio'
import type { WProps } from './w/comum'
import { Sequencia } from './w/Sequencia'
import { TreinarJunto } from './w/TreinarJunto'
import { Passe } from './w/Passe'
import { Desafio } from './w/Desafio'
import { Proximo } from './w/Proximo'
import { Dica } from './w/Dica'
import { Atividade } from './w/Atividade'
import { Agua, Missoes, Passos, Semana } from './w/Extras'

const MAPA: Record<WidgetId, (p: WProps) => ReactNode> = {
  sequencia: Sequencia,
  treinarJunto: TreinarJunto,
  passe: Passe,
  desafio: Desafio,
  proximo: Proximo,
  dica: Dica,
  atividade: Atividade,
  semana: Semana,
  agua: Agua,
  missoes: Missoes,
  passos: Passos,
}

export function Widget({ id, size, hi, preview }: { id: WidgetId; size: Tamanho; hi?: boolean; preview?: boolean }) {
  const C = MAPA[id]
  return C ? <C id={id} size={size} hi={hi} preview={preview} /> : null
}

/** Os widgets que aparecem no Início, já filtrados pelo modo de jogo. */
export function slotsVisiveis(slots: HomeSlot[], db: ReturnType<typeof useDB>['db']) {
  const modo = db.settings.modoJogo
  return slots.filter((s) => s.visivel && db.homeWidgets.find((w) => w.id === s.id)?.modos.includes(modo))
}

export function InicioWidgets({ slots, preview }: { slots: HomeSlot[]; preview?: boolean }) {
  const { db } = useDB()
  const vis = slotsVisiveis(slots, db)
  const linhas = agrupar(vis)
  // um cartão em destaque por tela: a Sequência grande (como no desenho)
  const hiId = vis.find((s) => s.id === 'sequencia' && s.tamanho === 'G')?.id
  if (!vis.length) {
    return (
      <section className="c-card c-w" aria-label="Início vazio">
        <span className="c-b">Seu Início está vazio</span>
        <span className="c-sm c-mute">Todos os widgets estão escondidos ou não valem no modo de jogo atual.</span>
        <Link className="c-btn sm in" href={R.editarInicio}>
          Editar o Início
        </Link>
      </section>
    )
  }
  return (
    <>
      {linhas.map((l) =>
        l.tipo === 'G' ? (
          <Widget key={l.item.id} id={l.item.id} size="G" hi={l.item.id === hiId} preview={preview} />
        ) : (
          <div key={l.itens.map((x) => x.id).join('+')} className="c-wgrid">
            {l.itens.map((x) => (
              <Widget key={x.id} id={x.id} size="P" preview={preview} />
            ))}
            {l.itens.length === 1 &&
              (preview ? (
                <div aria-hidden="true" />
              ) : (
                <Link
                  href={R.editarInicio}
                  className="c-col c-ctr"
                  style={{ minHeight: 150, borderRadius: 'var(--c-r)', border: 'var(--c-bw) dashed var(--c-line2)', color: 'var(--c-mute)', gap: 6, padding: 12 }}
                  aria-label="Espaço livre. Editar o Início pra pôr outro widget aqui"
                >
                  <span className="c-sm c-b">Espaço livre</span>
                  <span className="c-xs">Ponha outro widget pequeno aqui</span>
                </Link>
              ))}
          </div>
        ),
      )}
    </>
  )
}
