'use client'
// Portão das contas: sem sessão no aparelho, qualquer tela leva pro /acesso?volta=<tela> (e, depois de
// entrar, volta pra ela). Enquanto lê a sessão e abre o estado da conta, mostra só o fundo do tema (sem o
// mundo de outra pessoa piscando na tela).
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { useConta, useDB } from '@/lib/store'
import { Screen } from './Screen'

export const ROTA_ACESSO = '/acesso'

export function Portao({ children }: { children?: ReactNode }) {
  const { sessao, checada, saiu } = useConta()
  const { ready } = useDB()
  const pathname = usePathname() ?? '/'
  const router = useRouter()
  const livre = pathname === ROTA_ACESSO

  useEffect(() => {
    if (livre || !checada || sessao) return
    const aqui = window.location.pathname + window.location.search + window.location.hash
    router.replace(saiu || aqui === '/' ? ROTA_ACESSO : `${ROTA_ACESSO}?volta=${encodeURIComponent(aqui)}`)
  }, [livre, checada, sessao, saiu, router])

  if (livre || (sessao && ready)) return <>{children}</>
  return (
    <Screen nav={false} label="Carregando">
      <span className="tb3-sr" aria-busy="true" aria-live="polite">
        Carregando…
      </span>
    </Screen>
  )
}

export default Portao
