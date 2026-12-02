'use client'
// Folha "Encerrar treino" da academia: o foco do treino (vira o título no feed), a academia da lista
// TB3, o que já valida (30 min no local) e o XP que entra (só no modo Completo). Encerrar chama a
// economia (finishWorkout) e leva pro resumo.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Sheet } from '@/components'
import { R } from '@/lib/routes'
import { fmtTempo } from '@/lib/economy'
import type { DB } from '@/lib/types'
import { FOCOS } from '../_lib/treino'
import { TITULO_FOCO } from '../_lib/texto'

export interface SheetEncerrarProps {
  open: boolean
  onClose: () => void
  db: DB
  seg: number
  dur: number
  focoInicial: string
  placeIdInicial: string | null
  juntos: number
  nomeGrupo: string | null
  /** XP que entra no fim (0 = não mostra número: Leve e Zen) */
  xpFim: number
  motivoDe: (placeId: string | null, seg: number) => string | null
  onEncerrar: (completar: boolean, foco: string, placeId: string | null) => void
  onFoco: (f: string) => void
}

export function SheetEncerrar(p: SheetEncerrarProps) {
  const [foco, setFoco] = useState(p.focoInicial)
  const [placeId, setPlaceId] = useState(p.placeIdInicial)
  useEffect(() => {
    if (p.open) {
      setFoco(p.focoInicial)
      setPlaceId(p.placeIdInicial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.open])
  const academias = p.db.places.filter((x) => x.tipo === 'academia')
  const motivo = p.motivoDe(placeId, p.seg)
  const curto = !!motivo && p.seg < 30 * 60 && !!placeId && p.db.places.find((x) => x.id === placeId)?.listaTB3
  const escolherFoco = (f: string) => {
    setFoco(f)
    p.onFoco(f)
  }
  return (
    <Sheet
      open={p.open}
      onClose={p.onClose}
      eyebrow="Encerrar treino"
      title={`${fmtTempo(p.seg)} de academia`}
      footer={
        <div className="c-col" style={{ gap: 8 }}>
          {curto ? (
            <>
              <button type="button" className="c-btn" onClick={p.onClose}>
                Continuar treinando
              </button>
              <button type="button" className="c-btn sec" onClick={() => p.onEncerrar(false, foco, placeId)}>
                Encerrar mesmo assim
              </button>
            </>
          ) : (
            <>
              <button type="button" className="c-btn" onClick={() => p.onEncerrar(false, foco, placeId)}>
                Encerrar e ver o resumo
              </button>
              <button type="button" className="c-btn sec" onClick={p.onClose}>
                Continuar treinando
              </button>
            </>
          )}
        </div>
      }
    >
      <p className="c-sm c-mute">
        {p.nomeGrupo ? `${p.nomeGrupo} · ` : ''}
        {p.juntos > 1 ? `${p.juntos} treinando juntos` : 'treino sozinho'} · previsto {p.dur} min
      </p>

      <div className="c-col" style={{ gap: 8 }}>
        <span className="c-lbl">Foco do treino</span>
        <div className="c-row c-wrap" role="radiogroup" aria-label="Foco do treino" style={{ gap: 8 }}>
          {FOCOS.map((f) => (
            <button key={f} type="button" role="radio" aria-checked={foco === f} className={foco === f ? 'c-chip on' : 'c-chip'} onClick={() => escolherFoco(f)}>
              {f}
            </button>
          ))}
        </div>
        <span className="c-xs c-mute">No feed do grupo vira “{TITULO_FOCO[foco] ?? foco}”.</span>
      </div>

      <div className="c-col" style={{ gap: 8 }}>
        <span className="c-lbl">Onde</span>
        <div className="c-col" role="radiogroup" aria-label="Academia" style={{ gap: 8 }}>
          {academias.map((a) => (
            <button key={a.id} type="button" role="radio" aria-checked={placeId === a.id} className={placeId === a.id ? 'c-opt on' : 'c-opt'} onClick={() => setPlaceId(a.id)} style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '8px 12px', gap: 10 }}>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{a.nome}</span>
                <span className="c-xs c-mute">
                  {a.bairro} · {a.listaTB3 ? 'lista TB3' : 'fora da lista TB3'}
                </span>
              </span>
              <span className={placeId === a.id ? 'c-ck on' : 'c-ck'}>
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      </div>

      {motivo ? (
        <section className="c-card" style={{ gap: 6, padding: '12px 14px' }}>
          <span className="c-b">Ainda não valida</span>
          <span className="c-sm c-mute">{motivo} Sem culpa: dá pra continuar ou encerrar e contestar depois.</span>
          {curto && (
            <button type="button" className="c-lk" style={{ alignSelf: 'flex-start' }} onClick={() => p.onEncerrar(true, foco, placeId)}>
              Demonstração: completar os {p.dur} min e encerrar
            </button>
          )}
        </section>
      ) : (
        <section className="c-card" style={{ gap: 4, padding: '12px 14px' }}>
          <span className="c-b">Treino válido</span>
          <span className="c-sm c-mute">
            30 min ou mais numa academia da lista TB3.
            {p.xpFim > 0 ? ` Entram +${p.xpFim} XP no fim.` : ''}
          </span>
        </section>
      )}
      <Link className="c-lk" href={`${R.telaTreino}?mod=academia`} style={{ alignSelf: 'center' }}>
        Mudar o que aparece na tela do treino
      </Link>
    </Sheet>
  )
}
