'use client'
// "Eu vou" / "Não dá" num treino do grupo, pela economia (rsvp: +10 no Eu vou, 1 por dia e 3 por
// semana). O aviso mostra o que aconteceu; "Desfazer" volta a resposta (o XP nunca diminui).
import { useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { rsvp } from '@/lib/economy'
import type { RSVP } from '@/lib/types'

export function useRsvp() {
  const { db, update } = useDB()
  const toast = useToast()
  const { xp: mostraXP } = useModoJogo()
  return (sessionId: string, resposta: RSVP, nome?: string) => {
    const antes = db.sessionParticipants.find((p) => p.sessionId === sessionId && p.personId === db.meId)?.rsvp ?? null
    let r: ReturnType<typeof rsvp> | undefined
    update((d) => {
      r = rsvp(d, sessionId, resposta)
    })
    const desfazer = () =>
      update((d) => {
        const p = d.sessionParticipants.find((x) => x.sessionId === sessionId && x.personId === d.meId)
        if (p) {
          p.rsvp = antes
          p.rsvpEm = antes ? p.rsvpEm : null
        }
      })
    if (resposta === 'vou') {
      const ganhou = r?.ok && r.xp > 0
      toast(
        <>
          Presença confirmada{nome ? ` ${nome}` : ''}
          {ganhou && mostraXP ? (
            <>
              {' · '}
              <b className="c-ta">+{r!.xp} XP</b>
            </>
          ) : null}
          {!ganhou && r?.motivo && mostraXP ? <> · {r.motivo}</> : null}
        </>,
        { undo: desfazer },
      )
    } else if (resposta === 'nao') {
      toast(<>Tudo certo. O grupo fica sabendo que dessa vez não dá.</>, { undo: desfazer })
    } else {
      toast(<>Marcado como talvez.</>, { undo: desfazer })
    }
    return r
  }
}
