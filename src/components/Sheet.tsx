'use client'
// Folha de baixo (como a do CPasseNivel): fundo escurecido, alça, corpo que rola por dentro e
// rodapé preso. Acessível: role="dialog" + aria-modal, foco preso dentro, Esc fecha, toque no fundo
// fecha, arrastar pra baixo fecha, e o foco volta pra quem abriu.
// <Sheet open={aberto} onClose={() => setAberto(false)} title="Nível 40 · Reta Final" footer={<button className="c-btn">Ver o passe</button>}>...</Sheet>
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface SheetProps {
  open: boolean
  onClose: () => void
  /** título (h2 .c-d .c-h2); também nomeia o diálogo */
  title?: ReactNode
  /** rótulo pequeno em cima do título (.c-lbl) */
  eyebrow?: ReactNode
  /** nome do diálogo pra leitor de tela quando não há título */
  label?: string
  /** botões presos embaixo (ficam fora da rolagem) */
  footer?: ReactNode
  /** mostra o X de fechar no canto (padrão: só aparece no foco do teclado) */
  showClose?: boolean
  /** altura máxima (CSS). Padrão: tela menos 64px */
  maxHeight?: string
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

const FOCAVEL = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

function lockScroll(on: boolean) {
  if (typeof document === 'undefined') return
  const root = document.querySelector<HTMLElement>('.app-root')
  document.documentElement.style.overflow = on ? 'hidden' : ''
  if (root) root.style.overflowY = on ? 'hidden' : ''
}

export function Sheet({ open, onClose, title, eyebrow, label, footer, showClose, maxHeight, className, style, children }: SheetProps) {
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [drag, setDrag] = useState(0)
  const panel = useRef<HTMLElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const start = useRef<{ y: number; t: number } | null>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    setHost(document.getElementById('tb3-overlays'))
  }, [])

  // abre e fecha com animação curta
  useEffect(() => {
    if (open) {
      opener.current = (document.activeElement as HTMLElement) ?? null
      setMounted(true)
      setClosing(false)
      setDrag(0)
      return
    }
    if (!mounted) return
    setClosing(true)
    const t = setTimeout(() => {
      setMounted(false)
      setClosing(false)
      opener.current?.focus?.()
    }, 200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // trava a rolagem de trás e põe o foco dentro
  useEffect(() => {
    if (!mounted) return
    lockScroll(true)
    const t = setTimeout(() => {
      const el = panel.current
      if (!el) return
      const first = el.querySelector<HTMLElement>('[autofocus]') ?? el
      first.focus({ preventScroll: true })
    }, 30)
    return () => {
      clearTimeout(t)
      lockScroll(false)
    }
  }, [mounted])

  const onKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeRef.current()
      return
    }
    if (e.key !== 'Tab' || !panel.current) return
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCAVEL)).filter((x) => x.offsetParent !== null || x === document.activeElement)
    if (!items.length) {
      e.preventDefault()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }, [])

  // arrastar pela alça/cabeçalho
  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button,a,input,select,textarea')) return
    start.current = { y: e.clientY, t: Date.now() }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (!start.current) return
    setDrag(Math.max(0, e.clientY - start.current.y))
  }
  const onUp = (e: PointerEvent) => {
    if (!start.current) return
    const dy = e.clientY - start.current.y
    const v = dy / Math.max(1, Date.now() - start.current.t)
    start.current = null
    if (dy > 110 || (dy > 40 && v > 0.6)) closeRef.current()
    else setDrag(0)
  }

  if (!mounted) return null
  const named = title ? { 'aria-labelledby': titleId } : { 'aria-label': label ?? 'Detalhes' }
  const sheet = (
    <div className={['tb3-sheet-wrap', closing ? 'is-closing' : ''].filter(Boolean).join(' ')}>
      <div className="tb3-sheet-bg" aria-hidden="true" onClick={() => closeRef.current()} />
      <section
        ref={panel}
        role="dialog"
        aria-modal="true"
        {...named}
        tabIndex={-1}
        className={['tb3-sheet', className].filter(Boolean).join(' ')}
        style={{ maxHeight, transform: drag ? `translateY(${drag}px)` : undefined, transition: drag ? 'none' : undefined, ...style }}
        onKeyDown={onKey}
      >
        <div className="tb3-sheet-grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span className="tb3-sheet-handle" aria-hidden="true" />
          {(title || eyebrow) && (
            <div className="c-col" style={{ gap: 3 }}>
              {eyebrow && <span className="c-lbl">{eyebrow}</span>}
              {title && (
                <h2 id={titleId} className="c-d c-h2">
                  {title}
                </h2>
              )}
            </div>
          )}
        </div>
        <button type="button" className={['tb3-sheet-x', showClose ? 'is-on' : ''].filter(Boolean).join(' ')} aria-label="Fechar" onClick={() => closeRef.current()}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className="tb3-sheet-body">{children}</div>
        {footer && <div className="tb3-sheet-foot">{footer}</div>}
      </section>
    </div>
  )
  return host ? createPortal(sheet, host) : sheet
}

export default Sheet
