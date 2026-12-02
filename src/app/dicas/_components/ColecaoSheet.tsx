'use client'
// A coleção de cartas das dicas (01 a 24): as que você já abriu, a nova e as que ainda vêm depois
// de um treino. Não dá XP nem figurinha (o álbum da T1 é só o do passe).
import Link from 'next/link'
import { Sheet } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { ms } from '@/lib/economy'
import { TOTAL_CARTAS, autorDe } from '../_lib/dicas'
import { dosNutris } from '@/lib/pessoa'

export function ColecaoSheet({ open, onClose, atual }: { open: boolean; onClose: () => void; atual?: string }) {
  const { db } = useDB()
  const agora = ms(db.clock)
  const cartas = db.tips.filter((t) => t.carta !== null)
  const porNumero = new Map(cartas.map((t) => [t.carta as number, t]))
  const tenho = cartas.filter((t) => ms(t.publicadaEm) <= agora && t.lidaEm).length
  return (
    <Sheet open={open} onClose={onClose} eyebrow={`Dicas ${dosNutris(db)}`} title="Coleção de cartas">
      <p className="c-sm c-mute">
        <b style={{ color: 'var(--c-text)' }}>
          {tenho} de {TOTAL_CARTAS}
        </b>{' '}
        cartas. Cada carta nova abre depois de um treino. Não vale XP nem figurinha: é pra guardar o que funciona pra você.
      </p>
      <ul className="c-g4" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 8 }}>
        {Array.from({ length: TOTAL_CARTAS }, (_, i) => {
          const n = i + 1
          const t = porNumero.get(n)
          const pub = t && ms(t.publicadaEm) <= agora
          const num = String(n).padStart(2, '0')
          if (t && pub) {
            const a = autorDe(db, t.autorId)
            const nova = !t.lidaEm
            return (
              <li key={n}>
                <Link
                  href={R.dica(t.id)}
                  onClick={onClose}
                  className="c-col"
                  aria-label={`Carta ${num}: ${t.titulo}, dica ${a.da}${nova ? '. Nova' : ''}${t.id === atual ? '. Esta' : ''}`}
                  style={{ gap: 4, minHeight: 92, padding: '8px 8px 8px', borderRadius: 12, background: 'var(--c-inv)', color: 'var(--c-inv-text)', border: `var(--c-bw) solid ${t.id === atual ? 'var(--c-sel)' : 'var(--c-inv-line)'}`, boxShadow: t.id === atual ? '0 0 0 2px var(--c-sel)' : undefined, textDecoration: 'none' }}
                >
                  <span className="c-row c-sb" style={{ gap: 4 }}>
                    <b className="c-xs c-tn" style={{ color: 'var(--c-inv-acc)' }}>
                      {num}
                    </b>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.foto} alt="" style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }} />
                  </span>
                  <span className="c-xs c-b" style={{ lineHeight: 1.2, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                    {t.titulo}
                  </span>
                  {nova && <span className="c-tag A" style={{ height: 20, padding: '0 6px', fontSize: 'calc(10px * var(--c-fs))', alignSelf: 'flex-start', marginTop: 'auto' }}>Nova</span>}
                </Link>
              </li>
            )
          }
          return (
            <li key={n} aria-label={`Carta ${num}: abre depois de um treino`} className="c-col c-ctr" style={{ gap: 4, minHeight: 92, borderRadius: 12, border: '1.5px dashed var(--c-line2)', color: 'var(--c-mute)' }}>
              <b className="c-xs c-tn">{num}</b>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </li>
          )
        })}
      </ul>
      <Link className="c-btn sec in" href={R.dicas} onClick={onClose}>
        Ver todas as dicas
      </Link>
    </Sheet>
  )
}
