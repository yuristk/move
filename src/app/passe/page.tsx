'use client'
// /passe: o Passe da temporada. Completo = CPasse; Leve = CPasseLeve; Zen = mensagem curta e o atalho pro modo.
import { useDB } from '@/lib/store'
import { ScreenSkeleton } from '@/components'
import { PasseCompleto } from './nivel/_components/PasseCompleto'
import { PasseLeve } from './nivel/_components/PasseLeve'
import { ZenAviso } from './nivel/_components/pecas'

export default function PassePage() {
  const { db, ready } = useDB()
  if (!ready) return <ScreenSkeleton nav="inicio" padTop={28} header="interna" />
  const modo = db.settings.modoJogo
  if (modo === 'zen') return <ZenAviso titulo="Passe da temporada" />
  if (modo === 'leve') return <PasseLeve />
  return <PasseCompleto lembrar />
}
