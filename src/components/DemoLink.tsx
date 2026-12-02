// Botão discreto que leva ao painel de demonstração (/demo). Vai no fim do Início e do Perfil.
// <DemoLink />
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { R } from '@/lib/routes'

export function DemoLink({ style, label = 'Painel da demonstração' }: { style?: CSSProperties; label?: string }) {
  return (
    <Link
      href={R.demo}
      className="c-lk"
      style={{ alignSelf: 'center', color: 'var(--c-mute)', fontWeight: 500, gap: 6, ...style }}
      aria-label="Abrir o painel da demonstração: trocar pessoa, momento, Premium e ver o mapa das telas"
    >
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </svg>
      {label}
    </Link>
  )
}

export default DemoLink
