'use client'
// Folha "Seus números": a pessoa escolhe quais números aparecem (até 6), na ordem em que tocou.
import { useEffect, useState } from 'react'
import { Sheet } from '@/components'
import { MAX_NUMEROS, NUMEROS, NUMEROS_PADRAO, type NumeroId } from '../_lib/evolucao'

export function EditarNumeros({ open, onClose, atuais, zen, onSalvar }: { open: boolean; onClose: () => void; atuais: NumeroId[]; zen: boolean; onSalvar: (ids: NumeroId[]) => void }) {
  const [sel, setSel] = useState<NumeroId[]>(atuais)
  useEffect(() => {
    if (open) setSel(atuais)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const lista = NUMEROS.filter((n) => !(zen && n.jogo))
  const cheio = sel.length >= MAX_NUMEROS
  const alternar = (id: NumeroId) => setSel((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : s.length < MAX_NUMEROS ? [...s, id] : s))
  const igualPadrao = sel.length === NUMEROS_PADRAO.length && sel.every((x, i) => x === NUMEROS_PADRAO[i])
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Só você vê"
      title="Seus números"
      footer={
        <div className="c-g2" style={{ gap: 8 }}>
          <button type="button" className="c-btn sec" disabled={igualPadrao} onClick={() => setSel(NUMEROS_PADRAO)}>
            Voltar ao padrão
          </button>
          <button
            type="button"
            className="c-btn"
            onClick={() => {
              onSalvar(sel)
              onClose()
            }}
          >
            Salvar
          </button>
        </div>
      }
    >
      <p className="c-sm c-mute" style={{ marginBottom: 10 }}>
        Escolha até {MAX_NUMEROS}. Eles aparecem na ordem em que você marcar. {sel.length} de {MAX_NUMEROS}.
      </p>
      <div className="c-col" style={{ gap: 8 }} role="group" aria-label="Números que aparecem na sua evolução">
        {lista.map((n) => {
          const on = sel.includes(n.id)
          const ordem = sel.indexOf(n.id) + 1
          return (
            <button
              key={n.id}
              type="button"
              className={`c-opt${on ? ' on' : ''}`}
              aria-pressed={on}
              disabled={!on && cheio}
              onClick={() => alternar(n.id)}
              style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '8px 14px', gap: 12, opacity: !on && cheio ? 0.55 : 1 }}
            >
              <span className={`c-ck${on ? ' on' : ''}`} aria-hidden="true" style={{ flex: 'none' }}>
                {on ? <b className="c-xs">{ordem}</b> : null}
              </span>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{n.nome}</span>
                <span className="c-xs c-mute">{n.desc}</span>
              </span>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
