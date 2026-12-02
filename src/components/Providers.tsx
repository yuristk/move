'use client'
// Tudo que envolve as páginas: estado (DBProvider), casca do computador, raiz do tema, avisos e o ícone
// escolhido (favicon, número de avisos no ícone e atalhos do toque longo valem no app inteiro).
import type { ReactNode } from 'react'
import { DBProvider } from '@/lib/store'
import { IconeDaPagina } from '@/lib/icone'
import { AppShell } from './AppShell'
import { ThemeRoot } from './ThemeRoot'
import { ToastProvider } from './Toast'

export function Providers({ children }: { children?: ReactNode }) {
  return (
    <DBProvider>
      <IconeDaPagina />
      <AppShell>
        <ThemeRoot>
          <ToastProvider>{children}</ToastProvider>
        </ThemeRoot>
      </AppShell>
    </DBProvider>
  )
}

export default Providers
