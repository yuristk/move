'use client'
// Folha "Escolher o que aparece no resumo": até 3 números e os blocos da tela. A camada de jogo
// (XP e passe) segue o modo de jogo, que tem o atalho aqui.
import Link from 'next/link'
import { Sheet } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { BLOCOS, NUMEROS, RESUMO_PADRAO, ajustesResumo, type AjustesResumo, type NumeroResumo } from '../_lib/ajustes'
import { doUmNutri } from '@/lib/pessoa'

const NOME_MODO = { completo: 'Completo', leve: 'Leve', zen: 'Zen' } as const

export function AjustesSheet({ open, onClose, disponiveis }: { open: boolean; onClose: () => void; disponiveis: NumeroResumo[] }) {
  const { db, update } = useDB()
  const a = ajustesResumo(db.settings)
  const salvar = (novo: AjustesResumo) =>
    update((d) => {
      d.settings.resumoTreino = novo
    })
  const toggleNumero = (id: NumeroResumo) => {
    const tem = a.numeros.includes(id)
    if (tem && a.numeros.length <= 1) return
    const lista = tem ? a.numeros.filter((x) => x !== id) : [...a.numeros, id].slice(-3)
    salvar({ ...a, numeros: lista })
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Ajuste desta tela"
      title="O que aparece no resumo"
      footer={
        <div className="c-g2">
          <button type="button" className="c-btn sec sm" onClick={() => salvar(RESUMO_PADRAO)}>
            Voltar ao padrão
          </button>
          <button type="button" className="c-btn sm" onClick={onClose}>
            Pronto
          </button>
        </div>
      }
    >
      <div className="c-sec" style={{ marginTop: 2 }}>
        <h3 className="c-st">Números</h3>
        <span className="c-xs c-mute">até 3 · {a.numeros.length} de 3</span>
      </div>
      <div className="c-row c-wrap" role="group" aria-label="Números do resumo" style={{ gap: 8 }}>
        {NUMEROS.map((n) => {
          const on = a.numeros.includes(n.id)
          const tem = disponiveis.includes(n.id)
          return (
            <button key={n.id} type="button" className={`c-opt sm${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggleNumero(n.id)} style={{ opacity: tem || on ? 1 : 0.6 }}>
              {n.nome}
              {!tem && <span className="c-xs c-mute">&nbsp;· sem dado</span>}
            </button>
          )
        })}
      </div>
      <div className="c-sec" style={{ marginTop: 6 }}>
        <h3 className="c-st">Blocos</h3>
      </div>
      <div className="c-list">
        {BLOCOS.map((b) => {
          const on = a.blocos[b.id]
          return (
            <div key={b.id} className="c-li" style={{ cursor: 'default', minHeight: 56 }}>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{b.nome}</span>
                <span className="c-xs c-mute">{b.id === 'dica' ? doUmNutri(db, true) : b.texto}</span>
              </span>
              <button type="button" className={`c-sw${on ? ' on' : ''}`} aria-pressed={on} aria-label={`${b.nome}: ${on ? 'aparece' : 'escondido'}`} onClick={() => salvar({ ...a, blocos: { ...a.blocos, [b.id]: !on } })} />
            </div>
          )
        })}
      </div>
      <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start' }}>
        <span>
          XP e passe seguem o modo de jogo (agora: <b style={{ color: 'var(--c-text)' }}>{NOME_MODO[db.settings.modoJogo]}</b>).{' '}
          <Link className="c-tsel c-b" href={R.jogo} style={{ textDecoration: 'none' }}>
            Trocar o modo
          </Link>
        </span>
      </p>
    </Sheet>
  )
}
