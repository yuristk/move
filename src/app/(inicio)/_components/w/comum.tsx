'use client'
// Peças comuns dos widgets do Início.
import type { CSSProperties, ReactNode } from 'react'
import { Icon } from '@/components'
import { useDB } from '@/lib/store'
import type { Tamanho, WidgetId } from '@/lib/types'
import type { semanaAtual } from '@/lib/selectors'
import { rotuloDia } from '../../_lib/inicio'
import { gEu } from '@/lib/pessoa'

export interface WProps {
  id: WidgetId
  size: Tamanho
  /** o cartão em destaque da tela (só um por tela) */
  hi?: boolean
  /** dentro do "Ver como fica" do editor: sem toque longo */
  preview?: boolean
}

/** atributos da raiz de todo widget (o toque longo leva ao editor) */
export const wattr = (p: WProps) => (p.preview ? {} : { 'data-w': p.id })

/** dias da semana com check (grupo/sozinho), hoje tracejado e futuro pontilhado */
export function DiasSemana({ dias, xs, size, label }: { dias: ReturnType<typeof semanaAtual>; xs?: boolean; size?: number; label?: boolean }) {
  const { db } = useDB()
  const so = gEu(db, 'sozinho', 'sozinha')
  if (xs) {
    return (
      <div className="c-g7" style={{ gap: 2 }} role="group" aria-label="Esta semana">
        {dias.map((d) => (
          <div key={d.dia} className={`c-dayck xs ${cls(d)}`} role="img" aria-label={rotuloDia(d, so)} />
        ))}
      </div>
    )
  }
  return (
    <div className="c-g7" style={{ gap: 2 }}>
      {dias.map((d) => (
        <div key={d.dia} className="c-col c-ctr" style={{ gap: 5 }}>
          {label !== false && <span className={d.ehHoje ? 'c-xs c-bb' : 'c-xs c-mute'}>{d.ehHoje ? 'hoje' : d.letra}</span>}
          <div className={`c-dayck ${cls(d)}`} role="img" aria-label={rotuloDia(d, so)} style={size ? { width: size, height: size } : undefined}>
            {(d.tipo === 'grupo' || d.tipo === 'sozinho') && !size && <Icon name="check" size={16} strokeWidth={3.5} />}
          </div>
        </div>
      ))}
    </div>
  )
}
function cls(d: ReturnType<typeof semanaAtual>[number]) {
  if (d.tipo === 'grupo') return 'g'
  if (d.tipo === 'sozinho') return 's'
  if (d.ehHoje || d.tipo === 'hoje') return 'hj'
  if (d.tipo === 'futuro') return 'fut'
  return ''
}

/** figurinha/medalha "quase ganha" (arte meio transparente + cadeado) ou ganha */
export function Fig({ soon, label, size = 56, children, style }: { soon?: boolean; label: string; size?: number; children?: ReactNode; style?: CSSProperties }) {
  const st: CSSProperties = size === 56 ? { ...style } : { width: size, height: size, borderRadius: 12, borderWidth: 2, padding: 2, ...style }
  return (
    <div className={`c-fig sm${soon ? ' soon' : ''}`} role="img" aria-label={label} style={st}>
      {children ?? <Icon name="medalha" size={size === 56 ? 24 : 20} strokeWidth={size === 56 ? 2.2 : 2} />}
      {soon && size === 56 && (
        <span className="c-pin">
          <Icon name="cadeado" size={11} strokeWidth={3} />
        </span>
      )}
    </div>
  )
}

/** ícone de "tamanho": meia largura / largura toda (CEditarPainel) */
export function IconeTamanho({ t }: { t: Tamanho }) {
  if (t === 'P')
    return (
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="6" width="8" height="12" rx="2" fill="currentColor" stroke="none" />
        <rect x="13.5" y="6.5" width="7" height="11" rx="2" strokeDasharray="2.2 2" />
      </svg>
    )
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
      <rect x="3" y="6" width="18" height="12" rx="2" fill="currentColor" />
    </svg>
  )
}

/** copo d'água do widget Água (cheio ou vazio) */
export function Copo({ cheio, w = 18, h = 24 }: { cheio: boolean; w?: number; h?: number }) {
  return (
    <svg aria-hidden="true" width={w} height={h} viewBox="0 0 18 24" fill="none">
      <path d="M2 2h14l-1.6 19.2a1 1 0 0 1-1 .8H4.6a1 1 0 0 1-1-.8z" stroke="var(--c-text)" strokeWidth="1.8" strokeLinejoin="round" />
      {cheio && <path d="M3.2 9h11.6l-1.1 12H4.3z" fill="var(--c-grp)" />}
    </svg>
  )
}

/** Texto grande (g ou xg) ligado: aí os botões e chips quebram linha em vez de vazar. No tamanho normal eles
 *  ficam numa linha só, como no desenho (em alguns temas o desenho deixa o texto invadir o respiro do botão). */
export function useTextoGrande() {
  const { db } = useDB()
  return db.settings.texto !== 'normal'
}

/**
 * Linha "rótulo ··· chip" do cabeçalho dos widgets pequenos (c-row c-sb do desenho). O chip fica à direita e,
 * quando não cabe, invade o respiro do cartão como no desenho (ex.: "Próximo · Academia" no Noite Dourada);
 * só desce de linha se nem assim couber, sem nunca passar da borda do cartão.
 */
export function LinhaChip({ children, chip }: { children: ReactNode; chip: ReactNode }) {
  return (
    <div className="c-row c-wrap" style={{ marginRight: 'calc(-1 * var(--c-pad))', rowGap: 4 }}>
      {children}
      <span style={{ flex: '1 1 0', minWidth: 'min-content', display: 'flex', justifyContent: 'flex-end' }}>
        {chip}
        <span aria-hidden="true" style={{ flex: '0 1 var(--c-pad)', minWidth: 0 }} />
      </span>
    </div>
  )
}

/** botão que pode quebrar em duas linhas com texto grande (nada de nowrap em frase: DESIGN-C) */
export const quebra: CSSProperties = { height: 'auto', minHeight: 44, whiteSpace: 'normal', lineHeight: 1, textAlign: 'center', paddingTop: 6, paddingBottom: 6 }
export const quebraXL: CSSProperties = { ...quebra, minHeight: 'var(--c-bxl)' }
