'use client'
// Busca nas Dicas: dicas, receitas e rotinas (café da manhã, sono, pré-treino...).
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Sheet } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { buscar, dicasSalvas, receitasSalvas } from '../_lib/dicas'

const SUGESTOES = ['Café da manhã', 'Sono', 'Pré-treino', 'Água', 'Marmita', 'Ovo']

export function BuscaSheet({ open, onClose, onSalvas }: { open: boolean; onClose: () => void; onSalvas?: () => void }) {
  const { db } = useDB()
  const nSalvas = dicasSalvas(db).length + receitasSalvas(db).length
  const [q, setQ] = useState('')
  useEffect(() => {
    if (!open) setQ('')
  }, [open])
  const res = buscar(db, q)
  const href = (r: (typeof res)[number]) => (r.tipo === 'dica' ? R.dica(r.id) : r.tipo === 'receita' ? R.receita(r.id) : `${R.rotinas}?rotina=${encodeURIComponent(r.id)}`)
  return (
    <Sheet open={open} onClose={onClose} title="Buscar nas dicas" maxHeight="calc(100% - 40px)">
      <div style={{ position: 'relative' }}>
        <label htmlFor="busca-dicas" style={{ position: 'absolute', width: 1, height: 1, clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>
          Buscar dicas, receitas e rotinas
        </label>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" style={{ position: 'absolute', left: 16, top: 16, color: 'var(--c-mute)' }}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input id="busca-dicas" className="c-in" type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Café da manhã, sono, pré-treino" style={{ paddingLeft: 46 }} />
      </div>
      {!q.trim() && (
        <div className="c-row c-wrap" style={{ gap: 8 }} role="group" aria-label="Sugestões">
          {SUGESTOES.map((s) => (
            <button key={s} type="button" className="c-chip" onClick={() => setQ(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {!q.trim() && onSalvas && (
        <button
          type="button"
          className="c-li"
          onClick={() => {
            onClose()
            onSalvas()
          }}
          style={{ background: 'transparent', border: 0, borderTop: 'var(--c-bw) solid var(--c-div)', cursor: 'pointer', textAlign: 'left', color: 'var(--c-text)' }}
        >
          <span className="c-lico" style={{ width: 44, height: 44, borderRadius: 'var(--c-r2)' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 3h12v18l-6-4.5L6 21z" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">O que você salvou</span>
            <span className="c-xs c-mute">{nSalvas ? `${nSalvas} ${nSalvas === 1 ? 'item' : 'itens'} · só você vê` : 'Nada salvo ainda · só você vê'}</span>
          </span>
          <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      )}
      {q.trim() && (
        <p className="c-xs c-mute" aria-live="polite">
          {res.length ? `${res.length} ${res.length === 1 ? 'resultado' : 'resultados'}` : 'Nada com isso ainda. Tenta outra palavra.'}
        </p>
      )}
      {res.length > 0 && (
        <div className="c-list" style={{ boxShadow: 'none' }}>
          {res.map((r) => (
            <Link key={`${r.tipo}-${r.id}`} className="c-li" href={href(r)} onClick={onClose}>
              {r.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.foto} alt="" style={{ width: 44, height: 44, flex: 'none', borderRadius: 'var(--c-r2)', objectFit: 'cover' }} />
              ) : (
                <span className="c-lico" style={{ width: 44, height: 44, borderRadius: 'var(--c-r2)' }}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z" />
                  </svg>
                </span>
              )}
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-b">{r.titulo}</span>
                <span className="c-xs c-mute">{r.sub}</span>
              </span>
              <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          ))}
        </div>
      )}
    </Sheet>
  )
}
