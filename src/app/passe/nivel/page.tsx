'use client'
// /passe/nivel sem número: abre a folha do próximo nível (ou do 50, depois de fechar a trilha).
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useDB } from '@/lib/store'
import { levelForXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import { ScreenSkeleton } from '@/components'

export default function NivelSemNumero() {
  const { db, ready } = useDB()
  const router = useRouter()
  useEffect(() => {
    if (!ready) return
    const eu = db.people.find((p) => p.id === db.meId)
    router.replace(R.passeNivel(Math.min(50, levelForXP(eu?.xp ?? 0) + 1)))
  }, [ready, db, router])
  return <ScreenSkeleton nav="inicio" padTop={28} header="interna" />
}
