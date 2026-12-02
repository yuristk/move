'use client'
// Quem chegou por um link de convite (/boas-vindas?convite=<pessoa>&grupo=<grupo>, gerado no Perfil e em
// Grupos) vê quem chamou. "Criar conta" leva o convite junto pro cadastro.
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { deArt } from '@/lib/pessoa'

export function useConviteDoLink() {
  const { db } = useDB()
  const q = useSearchParams()
  const de = q.get('convite')
  const g = q.get('grupo')
  const pessoa = de ? S.pessoa(db, de) : undefined
  const grupo = g ? S.grupo(db, g) : undefined
  if (!pessoa || pessoa.id === db.meId) return null
  return { pessoa, grupo: grupo ?? null }
}

export function ConviteBanner() {
  const c = useConviteDoLink()
  if (!c) return null
  const { pessoa, grupo } = c
  const no = grupo ? (/^\S+a\b/i.test(grupo.nome) ? 'na' : 'no') : ''
  return (
    <section className="c-card hi" aria-label={`Convite ${deArt(pessoa)} ${pessoa.nome}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '12px 14px' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="c-av g" src={pessoa.foto} alt="" style={{ width: 44, height: 44 }} />
      <span className="c-col c-f1" style={{ gap: 2 }}>
        <span className="c-sm">
          <b>{pessoa.nome}</b> te chamou{grupo ? (
            <>
              {' '}
              pra treinar {no} <b className="c-tg">{grupo.nome}</b>
            </>
          ) : (
            ' pra treinar junto'
          )}
        </span>
        <span className="c-xs c-mute">Cria a conta e {grupo ? 'já entra no grupo' : 'vocês treinam juntos'}.</span>
      </span>
    </section>
  )
}

/**
 * "Criar conta": quem veio por convite guarda quem chamou e o grupo do link (o cadastro e as permissões
 * mostram quem te espera; "Entrar no app" já põe a pessoa no grupo, como o convite promete).
 */
export function CriarConta({ children }: { children: ReactNode }) {
  const { update } = useDB()
  const c = useConviteDoLink()
  return (
    <Link
      className="c-btn xl"
      href={R.cadastro}
      onClick={() => {
        if (!c) return
        update((d) => {
          const eu = d.people.find((p) => p.id === d.meId)
          if (!eu) return
          eu.convidadoPor = c.pessoa.id
          eu.grupoDoConvite = c.grupo?.id ?? null
        })
      }}
    >
      {children}
    </Link>
  )
}
