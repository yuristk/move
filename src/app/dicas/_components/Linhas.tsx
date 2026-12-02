'use client'
// Linhas das listas de conteúdo (dica e receita), com o salvar ao lado (0 XP) e o desfazer no aviso.
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { diaBR } from '@/lib/economy'
import * as S from '@/lib/selectors'
import type { Recipe, Tip } from '@/lib/types'
import { MOMENTO_CURTO, autorDe, dicasAplicadas, fotoDa, formatoCurto, quandoPublicada } from '../_lib/dicas'

const ICONE_CAT: Record<Tip['categoria'], ReactNode> = {
  alimentacao: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2.5-3 6s1 4 3 4v8" />,
  hidratacao: <path d="M12 3c3 4 6 7.2 6 11a6 6 0 0 1-12 0c0-3.8 3-7 6-11z" />,
  sono: <path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z" />,
  treino: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />,
}

export function Thumb({ src, categoria, size = 48, pos }: { src: string | null; categoria: Tip['categoria']; size?: number; pos?: string }) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" style={{ width: size, height: size, flex: 'none', borderRadius: 'var(--c-r2)', objectFit: 'cover', objectPosition: pos }} />
  return (
    <span className="c-lico" style={{ width: size, height: size, borderRadius: 'var(--c-r2)' }}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {ICONE_CAT[categoria]}
      </svg>
    </span>
  )
}

export function BotaoSalvar({ salva, nome, onClick, style }: { salva: boolean; nome: string; onClick: () => void; style?: CSSProperties }) {
  return (
    <button type="button" className="c-icobtn sm" aria-pressed={salva} aria-label={salva ? `Tirar ${nome} das salvas` : `Salvar ${nome}`} onClick={onClick} style={{ background: 'transparent', borderColor: 'transparent', color: salva ? 'var(--c-sel-t)' : 'var(--c-mute)', ...style }}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={salva ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
        <path d="M6 3h12v18l-6-4.5L6 21z" />
      </svg>
    </button>
  )
}

/** Alterna "salva" numa dica ou receita, com desfazer. */
export function useSalvar() {
  const { update } = useDB()
  const toast = useToast()
  return (tipo: 'dica' | 'receita', id: string, nome: string, salvaAgora: boolean) => {
    const set = (v: boolean) =>
      update((d) => {
        const x = tipo === 'dica' ? d.tips.find((t) => t.id === id) : d.recipes.find((r) => r.id === id)
        if (x) x.salva = v
      })
    set(!salvaAgora)
    toast(salvaAgora ? <>Tirou <b>{nome}</b> das salvas</> : <>Salvou <b>{nome}</b></>, { undo: () => set(salvaAgora) })
  }
}

export function DicaLinha({ t }: { t: Tip }) {
  const { db } = useDB()
  const salvar = useSalvar()
  const a = autorDe(db, t.autorId)
  const nova = diaBR(t.publicadaEm) === S.hoje(db) && !t.lidaEm
  const aplicando = !!dicasAplicadas(db)[t.id]
  return (
    <div className="c-li" style={{ gap: 6, paddingRight: 0 }}>
      <Link href={R.dica(t.id)} className="c-row c-f1" style={{ gap: 12, minWidth: 0, minHeight: 48, color: 'inherit', textDecoration: 'none' }}>
        <Thumb src={fotoDa(t)} categoria={t.categoria} />
        <span className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-b" style={{ lineHeight: 1.25 }}>{t.titulo}</span>
          <span className="c-xs c-mute">
            {a.nome} · {formatoCurto(t)} · {quandoPublicada(db, t.publicadaEm)}
            {nova && (
              <>
                {' · '}
                <b className="c-tsel">nova</b>
              </>
            )}
            {aplicando && (
              <>
                {' · '}
                <b className="c-tg">aplicando</b>
              </>
            )}
          </span>
        </span>
      </Link>
      <BotaoSalvar salva={t.salva} nome={t.titulo} onClick={() => salvar('dica', t.id, t.titulo, t.salva)} />
    </div>
  )
}

export function ReceitaLinha({ r }: { r: Recipe }) {
  const { db } = useDB()
  const salvar = useSalvar()
  const a = autorDe(db, r.autorId)
  const ultima = r.feitaEm.length ? r.feitaEm[r.feitaEm.length - 1] : null
  return (
    <div className="c-li" style={{ gap: 6, paddingRight: 0 }}>
      <Link href={R.receita(r.id)} className="c-row c-f1" style={{ gap: 12, minWidth: 0, minHeight: 48, color: 'inherit', textDecoration: 'none' }}>
        <Thumb src={r.foto} categoria="alimentacao" />
        <span className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-b" style={{ lineHeight: 1.25 }}>{r.titulo}</span>
          <span className="c-xs c-mute">
            {a.nome} · {r.minutos} min · {MOMENTO_CURTO[r.momento]}
            {ultima && (
              <>
                {' · '}
                <b className="c-tg">você fez {quandoPublicada(db, ultima).split(',')[0]}</b>
              </>
            )}
          </span>
        </span>
      </Link>
      <BotaoSalvar salva={r.salva} nome={r.titulo} onClick={() => salvar('receita', r.id, r.titulo, r.salva)} />
    </div>
  )
}
