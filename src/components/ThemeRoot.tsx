'use client'
// Raiz do app: o único elemento .c, com as classes do tema tiradas de db.settings
// (t-<tema> a-<paleta> [compacto] [txt-g|txt-xg] e --pick da cor livre). Também troca a
// theme-color do navegador junto e guarda o lugar das folhas e avisos (#tb3-overlays).
import { useEffect, useState, type ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { now } from '@/lib/clock'
import { THEME_BG, effectiveTema, themeClasses, themeStyle } from './theme'

function brHour(iso: string): number {
  const d = now({ clock: iso })
  return new Date(d.getTime() - 3 * 3600_000).getUTCHours()
}

export function ThemeRoot({ children }: { children?: ReactNode }) {
  const { db } = useDB()
  const s = db.settings
  const [prefersLight, setPrefersLight] = useState(false)

  // "Automático: segue o celular" só escuta o sistema quando escolhido
  useEffect(() => {
    if (s.claroEscuro !== 'auto' || typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const on = () => setPrefersLight(mq.matches)
    on()
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [s.claroEscuro])

  const opts = { prefersLight: s.claroEscuro === 'auto' && prefersLight, hour: brHour(db.clock) }
  const tema = effectiveTema(s, opts)
  const cls = themeClasses(s, opts)
  const bg = THEME_BG[tema] ?? THEME_BG.petroleo

  // cor da barra do navegador e fundo da página (fora do app, ao puxar a tela)
  useEffect(() => {
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg))
    document.documentElement.style.setProperty('--tb3-page-bg', bg)
    document.documentElement.dataset.tema = tema
    document.documentElement.style.colorScheme = tema === 'simply' ? 'light' : 'dark'
  }, [bg, tema])

  return (
    <div className={`c app-root ${cls}`} style={themeStyle(s)} data-tema={tema}>
      {children}
      <div id="tb3-overlays" />
    </div>
  )
}

export default ThemeRoot
