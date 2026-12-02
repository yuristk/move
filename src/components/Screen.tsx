'use client'
// Contêiner de cada página: faz o papel da raiz .c dos desenhos (gap, padding 52/18, fundo do tema)
// e inclui a barra inferior. O tema (t-*, a-*, compacto, txt-*) já vem da raiz do app (ThemeRoot).
// Uso: <Screen nav="inicio" padTop={34}>...</Screen>   ·   <Screen nav={false}>...</Screen> (tela de fluxo, sem barra)
//      <Screen nav={false} toastAcima>...</Screen> (sem barra, com Pausar/Encerrar presos embaixo: o aviso sobe)
import type { CSSProperties, ReactNode } from 'react'
import { BottomNav, type NavKey } from './BottomNav'
import { useToastAcima } from './Toast'

export interface ScreenProps {
  /** aba ativa da barra inferior, ou false quando o desenho não tem barra (padrão: false) */
  nav?: NavKey | false
  /** fundo da tela (CSS background). Padrão: o fundo do tema (var(--c-bg-img), var(--c-bg)) */
  bg?: string
  /** padding de cima, como o `padding-top` da raiz do desenho (padrão 52). Número = px */
  padTop?: number | string
  /** classes extras na raiz (ex.: "c-pb"; telas sem barra já ganham c-pb) */
  className?: string
  /** estilo extra na raiz (ex.: { gap: 12 } quando o desenho muda o gap) */
  style?: CSSProperties
  /** rótulo do <main> para leitor de tela (opcional) */
  label?: string
  /**
   * Telas sem barra com botões presos embaixo (Pausar, Encerrar): sobe o aviso solto (toast) pra ficar
   * acima deles. true = 88 px do fim; número = px do fim. (Sem isso o aviso já sobe sozinho quando cobriria
   * um botão preso; use a prop quando a posição tiver de ser fixa.)
   */
  toastAcima?: boolean | number
  children?: ReactNode
}

export function Screen({ nav = false, bg, padTop, className, style, label, toastAcima, children }: ScreenProps) {
  useToastAcima(toastAcima === true ? 88 : typeof toastAcima === 'number' ? toastAcima : null)
  const pt = padTop === undefined ? undefined : typeof padTop === 'number' ? `${padTop}px` : padTop
  const st: CSSProperties & Record<string, string | number | undefined> = { ...style }
  if (pt !== undefined) st['--pt'] = pt
  if (bg) st.background = bg
  const cls = ['c-screen', nav === false ? 'c-pb sem-barra' : 'com-barra', className].filter(Boolean).join(' ')
  return (
    <main className={cls} style={st} aria-label={label}>
      {children}
      {nav !== false && <BottomNav active={nav} />}
    </main>
  )
}

export default Screen
