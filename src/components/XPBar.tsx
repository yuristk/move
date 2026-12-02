// Barra de XP (.c-xp): listrada na cor da ação, sem bolinha (não é controle). O <u> tracejado é o
// "fantasma" do que o treino de hoje pode render; quando passa do nível, vai até o fim.
// Os números vêm de src/lib/economy.ts (levelProgress); aqui só desenha.
// <XPBar value={110} max={190} gain={270} next={40} label="110 de 190 XP no nível 39 do passe..." />
import type { CSSProperties } from 'react'
import { Icon } from './Icon'

export interface XPBarProps {
  /** XP feito dentro do nível */
  value: number
  /** XP do nível inteiro */
  max: number
  /** XP que o treino de hoje pode render (o fantasma tracejado). 0 = sem fantasma */
  gain?: number
  /** número do próximo nível: mostra "›" e o selo pequeno apagado no fim */
  next?: number
  /** tamanho do selo do próximo nível em px (padrão 30, como no CPainel/CPasse/CMissoes; o CEvolucao usa 28) */
  nextSize?: number
  /** aria-label (padrão: "110 de 190 XP. Hoje pode somar 270") */
  label?: string
  className?: string
  style?: CSSProperties
}

export function XPBar({ value, max, gain = 0, next, nextSize = 30, label, className, style }: XPBarProps) {
  const m = Math.max(1, max)
  const pct = Math.max(0, Math.min(100, (value / m) * 100))
  const passa = value + gain >= m
  const ghostPct = Math.max(0, Math.min(100 - pct, (gain / m) * 100))
  const aria = label ?? `${value.toLocaleString('pt-BR')} de ${m.toLocaleString('pt-BR')} XP${gain > 0 ? `. Hoje pode somar ${gain.toLocaleString('pt-BR')}` : ''}`
  const bar = (
    <div className={['c-xp', next !== undefined ? 'c-f1' : '', next === undefined ? className : ''].filter(Boolean).join(' ')} role="img" aria-label={aria} style={next === undefined ? style : undefined}>
      <i style={{ width: `${pct}%` }} />
      {gain > 0 && <u style={passa ? undefined : { flex: 'none', width: `calc(${ghostPct}% + 7px)` }} />}
    </div>
  )
  if (next === undefined) return bar
  return (
    <div className={['c-row', className].filter(Boolean).join(' ')} style={{ gap: 8, ...style }}>
      {bar}
      <Icon name="seta-dir" size={12} strokeWidth={3} color="var(--c-acc-t)" />
      <div className="c-lvl sm" role="img" aria-label={`Nível ${next}`} style={{ '--s': `${nextSize}px`, opacity: 0.55 } as CSSProperties}>
        <b>{next}</b>
      </div>
    </div>
  )
}

export default XPBar
