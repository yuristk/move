'use client'
// Aviso de ajuste solto com Desfazer (.c-toast), some em 6 s. Fica 16px acima do fim da tela
// (ou acima da barra inferior), por cima das folhas abertas. Use pelo hook:
//   const toast = useToast()
//   toast('Treino salvo')
//   toast(<>Ícone <b>Escuro</b> aplicado</>, { undo: () => voltar() })
//   toast.hide()
// Telas sem barra com botões presos embaixo (Pausar, Encerrar): <Screen toastAcima={88}> (ou useToastAcima(88))
// sobe o aviso. Sem isso, o aviso sobe sozinho quando cobriria um botão preso (fixo, grudado, numa folha
// aberta ou numa tela que não rola).
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon } from './Icon'

export interface ToastOpts {
  /** mostra "Desfazer" e chama isto ao tocar */
  undo?: () => void
  /** botão de ação no lugar do Desfazer, ex.: { label: 'Ver', onClick } */
  action?: { label: string; onClick: () => void }
  /** em ms (padrão 6000) */
  duration?: number
}

type ToastFn = ((message: ReactNode, opts?: ToastOpts) => void) & {
  show: (message: ReactNode, opts?: ToastOpts) => void
  hide: () => void
}

const ToastCtx = createContext<ToastFn | null>(null)
const AcimaCtx = createContext<((px: number | null) => void) | null>(null)

const CONTROLE = 'button,a[href],input,select,textarea,[role="button"],[role="switch"],[role="tab"]'

/**
 * O controle fica parado na tela enquanto a pessoa rola? Devolve o que o aviso não pode cobrir: o rodapé da
 * folha aberta, a faixa presa (fixa ou grudada, mais baixa que 40% da tela) que contém o controle, ou o próprio
 * controle numa tela que não rola. null = o controle rola com a página (o aviso pode ficar por cima um instante).
 */
function presoEm(el: Element): Element | null {
  const foot = el.closest('.tb3-sheet-foot')
  if (foot) return foot
  const alto = window.innerHeight * 0.4
  for (let e: Element | null = el; e && !e.classList.contains('app-root'); e = e.parentElement) {
    const pos = getComputedStyle(e).position
    if (pos === 'fixed' || pos === 'sticky') return e.getBoundingClientRect().height <= alto ? e : el
  }
  const root = el.closest<HTMLElement>('.app-root')
  const rolaRaiz = !!root && root.scrollHeight > root.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(root).overflowY)
  const doc = document.scrollingElement
  const rolaPagina = !!doc && doc.scrollHeight > window.innerHeight + 1
  return !rolaRaiz && !rolaPagina ? el : null
}

/** Quanto o aviso precisa subir (px a partir do fim) para não cobrir um controle preso; null = fica onde está. */
function alturaLivre(host: HTMLElement): number | null {
  const r = host.getBoundingClientRect() // o host não anima (só o aviso dentro): é a posição final
  if (!r.height) return null
  const folha = document.querySelector('.tb3-sheet-wrap')
  const presos = new Set<Element>()
  for (const fx of [0.06, 0.5, 0.94]) {
    for (const fy of [0.12, 0.88]) {
      for (const el of document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * fy)) {
        if (host.contains(el) || (folha && !folha.contains(el))) continue
        const alvo = el.closest(CONTROLE)
        const p = alvo && !alvo.closest('.c-nav') ? presoEm(alvo) : null
        if (p) presos.add(p)
      }
    }
  }
  if (!presos.size) return null
  const topo = Math.min(...Array.from(presos, (e) => e.getBoundingClientRect().top))
  const sobe = r.bottom - (topo - 12)
  if (sobe <= 0) return null
  return Math.round((parseFloat(getComputedStyle(host).bottom) || 0) + sobe)
}

/** Sobe o aviso solto em `px` (acima de botões presos embaixo) enquanto o componente estiver na tela. */
export function useToastAcima(px?: number | null) {
  const set = useContext(AcimaCtx)
  useEffect(() => {
    if (!set || px == null) return
    set(px)
    return () => set(null)
  }, [set, px])
}

export interface ToastProps {
  children?: ReactNode
  onUndo?: () => void
  action?: { label: string; onClick: () => void }
  className?: string
  style?: CSSProperties
}

/** O aviso em si (marcação do desenho CWidgets). Para usar solto numa tela, sem o provider. */
export function Toast({ children, onUndo, action, className, style }: ToastProps) {
  return (
    <div className={['c-toast', className].filter(Boolean).join(' ')} role="status" style={style}>
      <span>{children}</span>
      {onUndo && (
        <button type="button" onClick={onUndo}>
          <Icon name="desfazer" size={16} strokeWidth={2.4} />
          Desfazer
        </button>
      )}
      {action && (
        <button type="button" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  )
}

interface Item {
  id: number
  message: ReactNode
  opts: ToastOpts
}

export function ToastProvider({ children }: { children?: ReactNode }) {
  const [item, setItem] = useState<Item | null>(null)
  const [acima, setAcima] = useState<number | null>(null)
  const [auto, setAuto] = useState<number | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const seq = useRef(0)

  // sem posição pedida pela tela: confere, antes de pintar, se o aviso cobriria um botão preso embaixo
  useLayoutEffect(() => {
    setAuto(null)
    if (!item || acima != null || !host.current) return
    const h = host.current
    const px = alturaLivre(h)
    if (px != null) setAuto(px)
  }, [item, acima])

  const hide = useCallback(() => {
    clearTimeout(timer.current)
    setItem(null)
  }, [])

  const show = useCallback(
    (message: ReactNode, opts: ToastOpts = {}) => {
      clearTimeout(timer.current)
      const id = ++seq.current
      setItem({ id, message, opts })
      timer.current = setTimeout(() => setItem((x) => (x?.id === id ? null : x)), opts.duration ?? 6000)
    },
    [],
  )

  useEffect(() => () => clearTimeout(timer.current), [])

  const api = useMemo(() => Object.assign((m: ReactNode, o?: ToastOpts) => show(m, o), { show, hide }) as ToastFn, [show, hide])

  // atalho de teste (como o window.__tb3): window.__tb3toast('Aviso', { undo: () => {} })
  useEffect(() => {
    ;(window as unknown as { __tb3toast?: ToastFn }).__tb3toast = api
  }, [api])

  return (
    <ToastCtx.Provider value={api}>
      <AcimaCtx.Provider value={setAcima}>{children}</AcimaCtx.Provider>
      <div
        ref={host}
        className="tb3-toast-host"
        aria-live="polite"
        data-acima={acima != null ? '' : undefined}
        style={acima != null ? ({ '--tb3-toast-acima': `${acima}px` } as CSSProperties) : auto != null ? { bottom: auto } : undefined}
      >
        {item && (
          <Toast
            key={item.id}
            className="tb3-toast-in"
            onUndo={
              item.opts.undo
                ? () => {
                    hide()
                    item.opts.undo?.()
                  }
                : undefined
            }
            action={
              item.opts.action
                ? {
                    label: item.opts.action.label,
                    onClick: () => {
                      hide()
                      item.opts.action?.onClick()
                    },
                  }
                : undefined
            }
          >
            {item.message}
          </Toast>
        )}
      </div>
    </ToastCtx.Provider>
  )
}

const NOOP = Object.assign(() => {}, { show: () => {}, hide: () => {} }) as ToastFn

/** toast(msg, { undo }) · toast.show(msg) · toast.hide() */
export function useToast(): ToastFn {
  return useContext(ToastCtx) ?? NOOP
}

export default Toast
