'use client'
// Botão de voltar (.c-bk dos desenhos). Com href vira <Link>; sem href volta no histórico (ou vai pro Início).
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CSSProperties } from 'react'
import { Icon } from './Icon'

export interface BackButtonProps {
  /** para onde volta (use R.xxx). Sem href: volta no histórico */
  href?: string
  /** aria-label, ex.: "Voltar pro Início" (padrão "Voltar") */
  label?: string
  /** botão redondo escuro sobre foto (capa do grupo, do profissional) */
  onPhoto?: boolean
  /** ação extra antes de navegar */
  onClick?: () => void
  className?: string
  style?: CSSProperties
}

const FOTO: CSSProperties = {
  width: 44,
  height: 44,
  margin: 0,
  borderRadius: '50%',
  background: 'rgba(0,0,0,.42)',
  border: '1px solid rgba(255,255,255,.22)',
  color: '#FFFFFF',
}

export function BackButton({ href, label = 'Voltar', onPhoto, onClick, className, style }: BackButtonProps) {
  const router = useRouter()
  const cls = ['c-bk', className].filter(Boolean).join(' ')
  const st: CSSProperties = { ...(onPhoto ? FOTO : null), ...style }
  const ico = <Icon name="voltar" size={22} strokeWidth={2.2} />
  if (href) {
    return (
      <Link className={cls} href={href} aria-label={label} style={st} onClick={onClick}>
        {ico}
      </Link>
    )
  }
  return (
    <button
      type="button"
      className={cls}
      aria-label={label}
      style={{ padding: 0, cursor: 'pointer', ...(onPhoto ? null : { border: 0, background: 'transparent' }), ...st }}
      onClick={() => {
        onClick?.()
        if (typeof window !== 'undefined' && window.history.length > 1) router.back()
        else router.push('/')
      }}
    >
      {ico}
    </button>
  )
}

export default BackButton
