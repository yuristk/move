'use client'
// Folhas do cartão de treino do começo: "Outro dia" (sugere um dia e hora pra quem chamou: o convite
// vira "não dá" e sai um convite seu, que aparece na agenda) e "Mudar" (troca a resposta ou desmarca).
import { useState } from 'react'
import { useDB } from '@/lib/store'
import { answerInvite, createSession, rsvp } from '@/lib/economy'
import { Sheet, useToast } from '@/components'
import type { Modalidade, Person } from '@/lib/types'
import { diaNome, ele, opcoesOutroDia, type CartaoTreino } from '../_lib/comeco'
import { art, gEu } from '@/lib/pessoa'

const NOME_MOD: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Treino em casa' }
const artigo = (p: Person) => art(p)
/** '19:00' → '19h', '06:30' → '6h30' */
const hora = (h: string) => {
  const [hh, mm] = h.split(':').map(Number)
  return mm ? `${hh}h${String(mm).padStart(2, '0')}` : `${hh}h`
}

export function OutroDiaSheet({ open, onClose, card }: { open: boolean; onClose: () => void; card: CartaoTreino }) {
  const { db, update } = useDB()
  const toast = useToast()
  const s = card.session
  const op = opcoesOutroDia(db, s)
  const [dia, setDia] = useState(op.dias[0] ?? '')
  const [h, setH] = useState(op.horaPadrao)
  const de = card.de
  const com = de ? `${artigo(de)} ${de.nome}` : 'o grupo'
  const diaEf = op.dias.includes(dia) ? dia : op.dias[0]

  const sugerir = () => {
    if (!diaEf) return
    update((d) => {
      // a resposta pro que estava marcado: "não dá" (o convite fica respondido)
      if (card.invite) answerInvite(d, card.invite.id, false)
      else if (card.tipo === 'sugerido') {
        const x = d.sessions.find((y) => y.id === s.id)
        if (x) x.status = 'cancelada'
      } else rsvp(d, s.id, 'nao')
      // o seu convite com o novo dia (quem chamou recebe; você já vai)
      createSession(d, {
        grupoId: s.grupoId,
        modalidade: s.modalidade,
        titulo: `${NOME_MOD[s.modalidade]} com ${de ? de.nome : 'o grupo'}`,
        dia: diaEf,
        hora: h,
        placeId: s.placeId,
        localTexto: s.localTexto,
        duracaoMin: s.duracaoMin,
        convidados: de ? [de.id] : [],
      })
    })
    onClose()
    toast(
      <>
        Você sugeriu <b>{diaNome(diaEf).toLowerCase()}, {hora(h)}</b>. {de ? `${artigo(de).toUpperCase()} ${de.nome} recebe o convite.` : 'O grupo recebe o convite.'}
      </>,
    )
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={card.invite && de ? `Convite d${artigo(de)} ${de.nome}` : 'Próximo treino'}
      title="Sugerir outro dia"
      footer={
        <button type="button" className="c-btn" onClick={sugerir} disabled={!diaEf}>
          Sugerir {diaEf ? `${diaNome(diaEf).toLowerCase()}, ${hora(h)}` : ''}
        </button>
      }
    >
      <p className="c-sm c-mute">
        {de ? `${ele(de)} recebe o convite com o dia novo.` : 'O grupo recebe o convite com o dia novo.'}{` Sem cobrança: se não der, a semana continua valendo ${gEu(db, 'sozinho', 'sozinha')}.`}
      </p>
      <span className="c-lbl">Dia</span>
      <div className="c-row c-wrap" role="radiogroup" aria-label="Dia" style={{ gap: 8 }}>
        {op.dias.map((x) => (
          <button key={x} type="button" className={`c-chip${x === diaEf ? ' on' : ''}`} role="radio" aria-checked={x === diaEf} onClick={() => setDia(x)}>
            {diaNome(x)} {Number(x.slice(8))}
          </button>
        ))}
      </div>
      <span className="c-lbl">Hora</span>
      <div className="c-row c-wrap" role="radiogroup" aria-label="Hora" style={{ gap: 8 }}>
        {op.horas.map((x) => (
          <button key={x} type="button" className={`c-chip${x === h ? ' on' : ''}`} role="radio" aria-checked={x === h} onClick={() => setH(x)}>
            {hora(x)}
          </button>
        ))}
      </div>
      <p className="c-xs c-mute">
        {NOME_MOD[s.modalidade]} de {s.duracaoMin} min{s.localTexto ? ` · ${s.localTexto}` : ''}, com {com}.
      </p>
    </Sheet>
  )
}

export function MudarSheet({ open, onClose, card, onOutroDia }: { open: boolean; onClose: () => void; card: CartaoTreino; onOutroDia: () => void }) {
  const { update } = useDB()
  const toast = useToast()
  const s = card.session
  const meu = card.tipo === 'sugerido'
  const responder = (r: 'vou' | 'talvez' | 'nao') => {
    update((d) => void rsvp(d, s.id, r))
    onClose()
    toast(r === 'vou' ? 'Confirmado: você vai' : r === 'talvez' ? 'Marcado como talvez' : 'Tudo bem: fica pra próxima', {
      undo: () => update((d) => void rsvp(d, s.id, 'vou')),
    })
  }
  const desmarcar = () => {
    update((d) => {
      const x = d.sessions.find((y) => y.id === s.id)
      if (x) x.status = 'cancelada'
    })
    onClose()
    toast('Treino desmarcado', {
      undo: () =>
        update((d) => {
          const x = d.sessions.find((y) => y.id === s.id)
          if (x) x.status = 'agendada'
        }),
    })
  }
  return (
    <Sheet open={open} onClose={onClose} eyebrow={s.titulo} title="Mudar resposta">
      <div className="c-col" style={{ gap: 8 }}>
        {meu ? (
          <button type="button" className="c-btn sec" onClick={desmarcar}>
            Desmarcar esse treino
          </button>
        ) : (
          <>
            <button type="button" className="c-btn sec" onClick={() => responder('talvez')}>
              Talvez
            </button>
            <button type="button" className="c-btn sec" onClick={() => responder('nao')}>
              Não vou dessa vez
            </button>
          </>
        )}
        <button
          type="button"
          className="c-btn sec"
          onClick={() => {
            onClose()
            onOutroDia()
          }}
        >
          Sugerir outro dia
        </button>
      </div>
    </Sheet>
  )
}
