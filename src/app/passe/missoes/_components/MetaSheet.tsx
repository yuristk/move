'use client'
// Folha "Sua meta da semana": quantos dias por semana (mínimo 2). Vale a partir da próxima segunda
// (economia: setWeeklyGoal). É a meta da missão "Bata sua meta".
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useDB } from '@/lib/store'
import { setWeeklyGoal } from '@/lib/economy'
import { R } from '@/lib/routes'
import { Sheet, useToast } from '@/components'

export function MetaSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const leve = db.settings.modoJogo === 'leve'
  const atual = db.settings.metaSemanaProxima ?? db.settings.metaSemana
  const [escolha, setEscolha] = useState(atual)
  useEffect(() => {
    if (open) setEscolha(db.settings.metaSemanaProxima ?? db.settings.metaSemana)
  }, [open, db.settings.metaSemana, db.settings.metaSemanaProxima])
  const xpMeta = db.missions.find((m) => m.personId === db.meId && m.regra === 'meta-semana')?.xp ?? 80

  const salvar = () => {
    const antes = { meta: db.settings.metaSemana, prox: db.settings.metaSemanaProxima }
    update((d) => {
      setWeeklyGoal(d, escolha)
    })
    onClose()
    toast(escolha === db.settings.metaSemana ? <>Meta mantida: <b>{escolha} dias</b> por semana</> : <>Meta de <b>{escolha} dias</b> a partir da próxima segunda</>, {
      undo: () =>
        update((d) => {
          setWeeklyGoal(d, antes.prox ?? antes.meta)
          d.settings.metaSemanaProxima = antes.prox
        }),
    })
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Missões da semana"
      title="Sua meta da semana"
      footer={
        <div className="c-row" style={{ gap: 10 }}>
          <button type="button" className="c-btn" onClick={salvar} style={{ flex: 1.45 }}>
            Salvar
          </button>
          <button type="button" className="c-btn sec" onClick={onClose} style={{ flex: 1 }}>
            Cancelar
          </button>
        </div>
      }
    >
      <p className="c-sm c-mute">
        Quantos dias por semana você quer treinar? É a missão “Bata sua meta”{leve ? '' : `, que vale +${xpMeta} XP`}. O mínimo é 2, e a mudança vale a partir da próxima segunda.
      </p>
      <div className="c-row" role="radiogroup" aria-label="Dias por semana" style={{ gap: 6 }}>
        {[2, 3, 4, 5, 6].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={escolha === n} className={['c-opt', escolha === n ? 'on' : ''].filter(Boolean).join(' ')} onClick={() => setEscolha(n)} style={{ flex: 1, minWidth: 0, flexDirection: 'column', gap: 2, padding: '6px 0' }}>
            <b className="c-num" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>
              {n}
            </b>
            <span className="c-xs">dias</span>
          </button>
        ))}
      </div>
      <p className="c-xs c-mute">
        Hoje: <b style={{ color: 'var(--c-text)' }}>{db.settings.metaSemana} dias</b>
        {db.settings.metaSemanaProxima ? ` · a partir de segunda: ${db.settings.metaSemanaProxima} dias` : ''}. Sem culpa: dá pra mudar toda semana.
      </p>
      <Link className="c-lk" href={R.config} style={{ alignSelf: 'flex-start' }}>
        Mais ajustes do seu jogo
      </Link>
    </Sheet>
  )
}

export default MetaSheet
