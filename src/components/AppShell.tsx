'use client'
// Casca: no celular, tela cheia. No computador (> 600px), o app aparece no tamanho real de um
// celular (390 de largura, altura da janela), sem moldura nem painel ao lado, com rolagem interna.
// Atalhos escondidos pro time: toque longo na marca, ou 5 toques seguidos no cabeçalho → /demo.
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { QR } from './QR'
import { Logo } from './Logo'

const INTERATIVO = 'a,button,input,select,textarea,label,[role="button"],[role="radio"],[role="switch"],[role="tab"]'
const MARCA = '[data-tb3-logo],[role="img"][aria-label="TB3 Move Junto"]'

function useDemoShortcut(shellRef: RefObject<HTMLDivElement | null>, phoneRef: RefObject<HTMLDivElement | null>) {
  const router = useRouter()
  useEffect(() => {
    const el = shellRef.current
    const phone = phoneRef.current
    if (!el || !phone) return
    let taps: number[] = []
    let press: ReturnType<typeof setTimeout> | undefined
    let startXY: [number, number] | null = null

    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      // toque longo na marca
      if (t.closest(MARCA)) {
        startXY = [e.clientX, e.clientY]
        press = setTimeout(() => router.push('/demo'), 650)
      }
    }
    const move = (e: PointerEvent) => {
      if (startXY && Math.hypot(e.clientX - startXY[0], e.clientY - startXY[1]) > 12) {
        clearTimeout(press)
        startXY = null
      }
    }
    const up = (e: PointerEvent) => {
      clearTimeout(press)
      startXY = null
      const t = e.target as HTMLElement
      if (!phone.contains(t) || t.closest(INTERATIVO) || t.closest('#tb3-overlays')) return
      // 5 toques no cabeçalho (a faixa de cima da tela visível)
      const box = phone.getBoundingClientRect()
      if (e.clientY - Math.max(0, box.top) > 110) return
      const agora = Date.now()
      taps = taps.filter((x) => agora - x < 2500)
      taps.push(agora)
      if (taps.length >= 5) {
        taps = []
        router.push('/demo')
      }
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', () => clearTimeout(press))
    return () => {
      clearTimeout(press)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
    }
  }, [shellRef, phoneRef, router])
}

export function AppShell({ children }: { children?: ReactNode }) {
  const pathname = usePathname()
  const shell = useRef<HTMLDivElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const [url, setUrl] = useState('')
  useDemoShortcut(shell, phone)

  // QR com o endereço da tela atual
  useEffect(() => {
    setUrl(window.location.origin + (pathname ?? '/'))
  }, [pathname])

  // no quadro do computador a rolagem é interna: volta pro topo ao trocar de tela, ou vai até a âncora
  // do endereço (/config#avisos) quando ela existe (espera a tela montar por até ~1,5 s)
  useEffect(() => {
    const root = phone.current?.querySelector<HTMLElement>('.app-root')
    const id = typeof window !== 'undefined' ? decodeURIComponent(window.location.hash.slice(1)) : ''
    if (!id) {
      if (root && root.scrollHeight > root.clientHeight) root.scrollTop = 0
      return
    }
    let n = 0
    let t: ReturnType<typeof setTimeout> | undefined
    const ir = () => {
      const alvo = document.getElementById(id)
      if (alvo) alvo.scrollIntoView({ block: 'start' })
      else if (++n < 15) t = setTimeout(ir, 100)
    }
    ir()
    return () => clearTimeout(t)
  }, [pathname])

  return (
    <div className="tb3-shell" ref={shell}>
      <div className="tb3-phone" ref={phone}>
        {children}
      </div>
      <aside className="tb3-side" aria-label="Sobre esta demonstração">
        <Logo size={52} withName style={{ color: '#14181C' }} />
        <p className="tb3-side-sub">Protótipo navegável para o time ver como o app vai ficar. Tudo aqui é simulado.</p>
        <div className="tb3-side-qr">
          {url ? <QR value={url} size={176} label={`QR code para abrir ${url} no celular`} /> : <span style={{ width: 176, height: 176, display: 'block' }} />}
        </div>
        <b className="tb3-side-h">Abra no celular</b>
        <p className="tb3-side-p">Aponte a câmera pro código. O app foi feito pra tela do celular; aqui ele aparece no tamanho de um.</p>
        <span className="tb3-side-url">{url.replace(/^https?:\/\//, '')}</span>
        <Link className="tb3-side-btn" href="/demo">
          Painel da demonstração
        </Link>
        <p className="tb3-side-fine">Ninguém paga nada: a compra do Premium é simulada. Yuri, Roger e Ana entram com a própria conta; quem só olha fica salvo neste aparelho.</p>
      </aside>
    </div>
  )
}

export default AppShell
