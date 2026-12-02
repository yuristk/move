'use client'
// Tela de "não achei": aparece quando o endereço não existe (ou a tela ainda não foi feita).
import Link from 'next/link'
import { R } from '@/lib/routes'
import { Icon, Screen } from '@/components'

export default function NaoAchei() {
  return (
    <Screen nav="inicio" padTop={52}>
      <div className="c-col c-ctr" style={{ gap: 14, marginTop: 40, textAlign: 'center' }}>
        <span className="c-lico" style={{ width: 72, height: 72 }} aria-hidden="true">
          <Icon name="local" size={34} />
        </span>
        <h1 className="c-d c-h1">Essa tela sumiu do mapa</h1>
        <p className="c-mute" style={{ maxWidth: 300 }}>
          O endereço não existe ou essa parte do app ainda não ficou pronta. Volta pro Início ou escolhe outra tela no mapa da demonstração.
        </p>
      </div>
      <Link className="c-btn" href={R.inicio} style={{ marginTop: 8 }}>
        Voltar pro Início
      </Link>
      <Link className="c-btn sec in" href={R.demo}>
        Ver o mapa das telas
      </Link>
    </Screen>
  )
}
