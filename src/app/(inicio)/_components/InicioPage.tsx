'use client'
// O Início (CPainel; CPainelClaro é o mesmo Início no Simply e no modo Leve).
// Widgets na ordem, tamanho e visibilidade de db.settings.inicio. Tocar e segurar um widget abre o editor.
// Quem ainda não terminou o primeiro uso (persona iniciante) vai pro /comeco.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect } from 'react'
import { DemoLink, Icon, Screen, ScreenSkeleton } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { InicioHeader } from './Header'
import { InicioWidgets } from './Widgets'
import { useLongPressWidgets } from '../_lib/useLongPress'
import { layoutEfetivo } from '../_lib/inicio'

export default function InicioPage() {
  const { db, ready } = useDB()
  const router = useRouter()
  const onb = db.settings.onboardingConcluido
  useEffect(() => {
    if (ready && !onb) router.replace(R.comeco)
  }, [ready, onb, router])
  const editar = useCallback(() => router.push(R.editarInicio), [router])
  useLongPressWidgets(editar, ready && onb)

  if (!ready || !onb) return <ScreenSkeleton nav="inicio" />
  return (
    <Screen nav="inicio" padTop={34} label="Início">
      <InicioHeader />
      <InicioWidgets slots={layoutEfetivo(db)} />
      <div className="c-col c-ctr" style={{ gap: 0, marginTop: 2 }}>
        <Link className="c-lk" href={R.editarInicio} style={{ gap: 6 }}>
          <Icon name="lapis" size={16} />
          Personalizar meu início
        </Link>
        <span className="c-xs c-mute">Muda a ordem e o que aparece. Dá pra desfazer.</span>
      </div>
      <DemoLink style={{ marginTop: -6, marginBottom: 6 }} />
    </Screen>
  )
}
