// Natação: séries do dia, metros e voltas, ritmo por 100 m, quem nada junto (metros somados),
// check-in por QR na piscina da lista TB3 e a mega "Experimente uma modalidade nova".
// Só LÊ o estado; o que muda fica no treino guardado no aparelho (TreinoLocal) ou vai pela economia.
import type { DB, Place } from '@/lib/types'
import { semanaDaTemporada } from '@/lib/economy'
import type { Junto, TreinoLocal } from '@/app/treinar/academia/_lib/treino'

export interface Serie {
  nome: string // 'Aquecer'
  estilo: string // 'crawl'
  voltas: number
  descansoSeg: number
}

/** O plano do dia: 16 voltas na piscina de 25 m (400 m), em 4 séries. Em piscina de 50 m, metade das voltas. */
export function planoDoDia(piscinaM: number): Serie[] {
  const k = piscinaM >= 50 ? 0.5 : 1
  return [
    { nome: 'Aquecer', estilo: 'solto', voltas: Math.max(1, Math.round(4 * k)), descansoSeg: 20 },
    { nome: 'Pernada', estilo: 'pernada', voltas: Math.max(1, Math.round(4 * k)), descansoSeg: 30 },
    { nome: 'Crawl', estilo: 'crawl', voltas: Math.max(1, Math.round(6 * k)), descansoSeg: 30 },
    { nome: 'Solto', estilo: 'solto', voltas: Math.max(1, Math.round(2 * k)), descansoSeg: 0 },
  ]
}

/** Onde a pessoa está no plano: série atual, voltas feitas nela, e se o plano acabou. */
export function ondeNoPlano(plano: Serie[], voltas: number) {
  let resto = voltas
  for (let i = 0; i < plano.length; i++) {
    if (resto < plano[i].voltas) return { i, serie: plano[i], feitasNaSerie: resto, acabou: false }
    resto -= plano[i].voltas
  }
  const ult = plano.length - 1
  return { i: ult, serie: plano[ult], feitasNaSerie: plano[ult].voltas, acabou: true, extra: resto }
}

export const totalVoltas = (plano: Serie[]) => plano.reduce((s, x) => s + x.voltas, 0)

/** "3:20" por 100 m (segundos nadando / metros × 100). */
export function ritmo100(seg: number, metros: number) {
  if (metros < 25 || seg < 1) return null
  const s = Math.round((seg / metros) * 100)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Metros de quem nada junto (o app dela conta as voltas; aqui, uma volta a cada 66 s desde que chegou). */
export function metrosDe(j: Junto, segTotal: number, piscinaM: number, meusMetros: number) {
  if (j.eu) return meusMetros
  if (!j.aqui) return 0
  return Math.floor(Math.max(0, segTotal - j.desdeSeg) / 66) * piscinaM
}

/** A piscina do treino: a do check-in, senão a lembrada (sem check-in ainda). */
export function piscinaDo(db: DB, t: TreinoLocal): Place | null {
  const id = t.checkin?.placeId ?? t.placeId
  return (id && db.places.find((p) => p.id === id)) || null
}

/** Piscinas onde a natação conta: da lista TB3, com guarda-vidas. */
export function piscinasDaLista(db: DB) {
  return db.places.filter((p) => p.tipo === 'piscina' && p.listaTB3 && p.guardaVidas)
}
export const piscinaValida = (p: Place | null | undefined) => !!p && p.tipo === 'piscina' && p.listaTB3 && p.guardaVidas

/** O que um QR lido diz: o id da piscina (aceita "tb3:piscina:<id>" ou um link com ?checkin=<id>). */
export function piscinaDoQR(db: DB, texto: string): Place | null {
  const t = texto.trim()
  let id = ''
  const m = t.match(/^tb3:(?:piscina|lugar):([\w-]+)$/i)
  if (m) id = m[1]
  else {
    try {
      const u = new URL(t)
      id = u.searchParams.get('checkin') ?? u.searchParams.get('lugar') ?? ''
    } catch {
      id = t
    }
  }
  return db.places.find((p) => p.id === id) ?? null
}
export const textoQR = (placeId: string) => `tb3:piscina:${placeId}`

/** A mega "Experimente uma modalidade nova", se nadar hoje fecha ela (nunca nadou antes de ela abrir). */
export function megaQueFecha(db: DB) {
  const m = db.missions.find((x) => x.personId === db.meId && x.tipo === 'mega' && x.regra === 'modalidade-nova' && x.estado === 'aberta')
  if (!m) return null
  const abre = m.abreSemana ?? 1
  const jaNadou = db.activities.some((a) => a.personId === db.meId && a.validado && a.modalidade === 'natacao' && semanaDaTemporada(a.inicio) < abre)
  return jaNadou ? null : m
}

/** "16 minutos e 36 segundos" curto: "16 min 36 s" */
export function minSeg(seg: number) {
  const s = Math.max(0, Math.round(seg))
  const m = Math.floor(s / 60)
  const r = s % 60
  return m ? `${m} min${r ? ` ${r} s` : ''}` : `${r} s`
}
