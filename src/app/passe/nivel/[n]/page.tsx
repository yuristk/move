'use client'
// /passe/nivel/[n]: a folha de detalhe de qualquer nível (1 a 50) por cima do Passe escurecido.
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { ScreenSkeleton, Sheet } from '@/components'
import { PasseCompleto } from '../_components/PasseCompleto'
import { PasseLeve } from '../_components/PasseLeve'
import { NivelSheet } from '../_components/NivelSheet'
import { ZenAviso } from '../_components/pecas'
import { lembrarVoltaDaTrilha, origemDoNivel } from '../_components/Trilha'

export default function NivelPage() {
  const params = useParams<{ n: string }>()
  const n = Number(params?.n)
  const valido = Number.isInteger(n) && n >= 1 && n <= 50
  const { db, ready } = useDB()
  const router = useRouter()
  const [aberto, setAberto] = useState(true)
  const [origem, setOrigem] = useState<string | null>(null)

  useEffect(() => {
    setOrigem(origemDoNivel())
  }, [])

  const fechar = () => {
    setAberto(false)
    lembrarVoltaDaTrilha()
    // espera a folha descer e volta pra quem abriu (o Passe ou a lista)
    origemDoNivel(true)
    window.setTimeout(() => {
      if (origem && window.history.length > 1) router.back()
      else router.push(R.passe, { scroll: false })
    }, 180)
  }

  if (!ready) return <ScreenSkeleton nav="inicio" padTop={28} header="interna" />
  const modo = db.settings.modoJogo
  if (modo === 'zen') return <ZenAviso titulo="Passe da temporada" back={R.passe} backLabel="Voltar pro Passe" />

  return (
    <>
      <div inert aria-hidden="true">
        {modo === 'leve' ? <PasseLeve /> : <PasseCompleto foco={valido ? n : undefined} fundo />}
      </div>
      {valido ? (
        <NivelSheet n={n} open={aberto} onClose={fechar} />
      ) : (
        <Sheet
          open={aberto}
          onClose={fechar}
          eyebrow="Passe da temporada"
          title="Esse nível não existe"
          footer={
            <Link className="c-btn" href={R.passe}>
              Ver o passe
            </Link>
          }
        >
          <p className="c-sm c-mute">A trilha da Temporada 1 vai do nível 1 ao 50. Depois do 50, cada 600 XP vira uma estrela da trilha extra.</p>
        </Sheet>
      )}
    </>
  )
}
