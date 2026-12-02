'use client'
// Widget Dica do dia: cartão invertido, sempre com "Orientação geral, não substitui consulta."
import Link from 'next/link'
import { Avatar, AvatarStack, Icon } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { wattr, type WProps } from './comum'
import { dosNutris, nomesNutris } from '@/lib/pessoa'

export function Dica(p: WProps) {
  const { db } = useDB()
  const t = S.dicaDoDia(db)
  if (!t) {
    return (
      <Link {...wattr(p)} className={`c-card inv c-w${p.size === 'P' ? ' sm' : ''}`} href={R.dicas} aria-label={`Dicas ${dosNutris(db)}. Ver dicas`}>
        <span className="c-lbl">Dica do dia</span>
        <span className="c-b">{`As dicas ${dosNutris(db)} ficam em Dicas.`}</span>
        <span className="c-lk c-mta">Ver dicas</span>
      </Link>
    )
  }
  const autor = t.autorId === 'ambos' ? null : S.pessoa(db, t.autorId)
  const nomeAutor = autor ? autor.nome : nomesNutris(db)
  const foto = autor ? (
    <Avatar person={autor} size="m" alt={`${autor.nome}, nutricionista`} style={{ borderColor: 'var(--c-inv-line)' }} />
  ) : (
    <AvatarStack people={['roger', 'ana']} size="s" label={`${nomesNutris(db)}, nutricionistas`} />
  )

  if (p.size === 'P') {
    return (
      <Link {...wattr(p)} className="c-card inv c-w sm" href={R.dica(t.id)} aria-label={`Dica do dia, ${nomeAutor}: ${t.titulo}. ${t.aviso} Abrir a dica`} style={{ gap: 6, overflow: 'hidden' }}>
        <span className="c-lbl">Dica · {nomeAutor}</span>
        <span className="c-d c-h3">{t.titulo}</span>
        <span className="c-xs c-mute c-mta" style={{ lineHeight: 1.3 }}>
          {t.aviso}
        </span>
      </Link>
    )
  }

  return (
    <section {...wattr(p)} className="c-card inv c-w" aria-label="Dica do dia" style={{ overflow: 'hidden' }}>
      <Icon name="aspas" size={76} color="var(--c-inv-mute)" style={{ position: 'absolute', right: 12, top: 10, opacity: 0.12 }} />
      <Link href={R.dica(t.id)} className="c-col" style={{ gap: 12 }} aria-label={`Dica do dia, ${nomeAutor}: ${t.titulo}. ${t.texto} Abrir a dica`}>
        <div className="c-row" style={{ gap: 12 }}>
          {foto}
          <div className="c-col c-f1">
            <span className="c-lbl">Dica do dia · {nomeAutor}</span>
            <span className="c-d c-h3">{t.titulo}</span>
          </div>
        </div>
        <p className="c-b c-lg" style={{ lineHeight: 1.4 }}>
          {t.texto}
        </p>
      </Link>
      <div className="c-row c-sb" style={{ marginBottom: -12 }}>
        <span className="c-mute c-xs">{t.aviso}</span>
        <Link className="c-lk" href={R.dicas}>
          Mais dicas
        </Link>
      </div>
    </section>
  )
}
