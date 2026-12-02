'use client'
// "Tocar e segurar um widget → editar o Início" (DESIGN-C). Escuta na página inteira os elementos
// com [data-w] e chama onLong depois de 0,65 s parado. O clique que vem depois do toque longo é engolido,
// pra não abrir o link do widget junto.
import { useEffect, useRef } from 'react'

export function useLongPressWidgets(onLong: (id: string) => void, ativo = true) {
  const cb = useRef(onLong)
  cb.current = onLong
  useEffect(() => {
    if (!ativo) return
    let timer: number | null = null
    let start: { x: number; y: number } | null = null
    let disparou = false
    const cancelar = () => {
      if (timer) window.clearTimeout(timer)
      timer = null
      start = null
    }
    const down = (e: PointerEvent) => {
      if (e.button > 0) return
      const el = (e.target as Element | null)?.closest?.('[data-w]') as HTMLElement | null
      if (!el) return
      disparou = false
      start = { x: e.clientX, y: e.clientY }
      const id = el.dataset.w ?? ''
      timer = window.setTimeout(() => {
        timer = null
        disparou = true
        try {
          navigator.vibrate?.(12)
        } catch {
          /* sem vibração */
        }
        cb.current(id)
      }, 650)
    }
    const move = (e: PointerEvent) => {
      if (timer && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancelar()
    }
    const click = (e: MouseEvent) => {
      if (!disparou) return
      disparou = false
      e.preventDefault()
      e.stopPropagation()
    }
    const menu = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.('[data-w]')
      if (el && (timer || disparou)) e.preventDefault()
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', cancelar)
    document.addEventListener('pointercancel', cancelar)
    document.addEventListener('scroll', cancelar, true)
    document.addEventListener('click', click, true)
    document.addEventListener('contextmenu', menu)
    return () => {
      cancelar()
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', cancelar)
      document.removeEventListener('pointercancel', cancelar)
      document.removeEventListener('scroll', cancelar, true)
      document.removeEventListener('click', click, true)
      document.removeEventListener('contextmenu', menu)
    }
  }, [ativo])
}
