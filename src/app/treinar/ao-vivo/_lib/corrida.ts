// O treino ao vivo em andamento: simulação por tempo (você e quem está na sala andando na rota),
// recados, fotos e a voz a cada km. Fica guardado no aparelho (localStorage) pra continuar
// rodando se você minimizar e voltar. A economia só entra no fim, com finishWorkout.
import type { Modalidade } from '@/lib/types'
import { fmtKm, fmtTempo } from '@/lib/economy'
import { chaveDaSessao } from '@/lib/persist'

export interface Corredor {
  id: string
  nome: string
  km: number
  seg: number
  ritmo: number
  chegou: boolean
}

export type RecadoTipo = 'msg' | 'boa' | 'espera' | 'audio' | 'foto' | 'voz' | 'sistema'

export interface Recado {
  id: string
  deId: string
  texto: string
  /** segundos do treino em que aparece */
  em: number
  tipo: RecadoTipo
}

export interface FotoTreino {
  id: string
  deId: string
  src: string
  km: number
}

export interface Corrida {
  v: 1
  meId: string
  persona: string
  sessionId: string | null
  sozinho: boolean
  modalidade: Modalidade
  placeId: string | null
  metaKm: number | null
  /** hora da simulação em que o treino começou */
  inicioSim: string
  /** db.clock quando começou (se o estado voltar no tempo, a corrida é descartada) */
  clockBase: string
  ultimoTick: number
  pausado: boolean
  pausas: number
  /** segundos em movimento */
  seg: number
  /** segundos desde o começo, com pausas */
  segTotal: number
  km: number
  ritmo: number
  splits: number[]
  outros: Corredor[]
  /** até quando (segTotal) o grupo segura o ritmo pra te esperar */
  esperaAte: number
  recados: Recado[]
  fotos: FotoTreino[]
  feitos: string[]
  proximoAviso: number
  n: number
  vozId: 'ana' | 'roger' | 'nenhuma'
  passoVoz: number
}

// por sessão (conta ou visitante): o treino em andamento de uma conta não aparece pra outra no mesmo aparelho
const CHAVE_BASE = 'tb3:ao-vivo:v1'
const chave = () => chaveDaSessao(CHAVE_BASE)

export function lerCorrida(): Corrida | null {
  try {
    const raw = localStorage.getItem(chave())
    if (!raw) return null
    const c = JSON.parse(raw) as Corrida
    return c && c.v === 1 ? c : null
  } catch {
    return null
  }
}

export function salvarCorrida(c: Corrida | null) {
  try {
    if (!c) localStorage.removeItem(chave())
    else localStorage.setItem(chave(), JSON.stringify(c))
  } catch {
    // aparelho sem espaço: segue só na memória
  }
}

/** Ritmo do momento: o base com uma variação suave (ninguém corre em ritmo de relógio) e
 *  começando mais solto, terminando mais forte (uns 4% acima no começo, 6% abaixo no km 5). */
export function ritmoAgora(base: number, seg: number, km = 2) {
  return base * (1.04 - 0.02 * Math.min(km, 5)) + 7 * Math.sin(seg / 41) + 4 * Math.sin(seg / 9.3)
}

export function novaCorrida(o: {
  meId: string
  persona: string
  sessionId: string | null
  sozinho: boolean
  modalidade: Modalidade
  placeId: string | null
  metaKm: number | null
  inicioSim: string
  clockBase: string
  ritmo: number
  outros: { id: string; nome: string; ritmo: number; km?: number; seg?: number }[]
  vozId: 'ana' | 'roger' | 'nenhuma'
  passoVoz: number
  agora: number
}): Corrida {
  return {
    v: 1,
    meId: o.meId,
    persona: o.persona,
    sessionId: o.sessionId,
    sozinho: o.sozinho,
    modalidade: o.modalidade,
    placeId: o.placeId,
    metaKm: o.metaKm,
    inicioSim: o.inicioSim,
    clockBase: o.clockBase,
    ultimoTick: o.agora,
    pausado: false,
    pausas: 0,
    seg: 0,
    segTotal: 0,
    km: 0,
    ritmo: o.ritmo,
    splits: [],
    outros: o.outros.map((x) => ({ id: x.id, nome: x.nome, ritmo: x.ritmo, km: x.km ?? 0, seg: x.seg ?? 0, chegou: false })),
    esperaAte: 0,
    recados: [],
    fotos: [],
    feitos: [],
    proximoAviso: o.passoVoz,
    n: 0,
    vozId: o.vozId,
    passoVoz: o.passoVoz,
  }
}

function id(c: Corrida, p: string) {
  c.n += 1
  return `${p}${c.n}`
}

export function addRecado(c: Corrida, r: Omit<Recado, 'id'>) {
  c.recados.push({ ...r, id: id(c, 'r') })
  if (c.recados.length > 60) c.recados.splice(0, c.recados.length - 60)
}

export function addFoto(c: Corrida, f: Omit<FotoTreino, 'id'>) {
  c.fotos.push({ ...f, id: id(c, 'f') })
  if (c.fotos.length > 6) c.fotos.splice(0, c.fotos.length - 6)
}

/** O que acontece sozinho durante o treino (recados, a foto do km 1, a voz a cada km). */
export interface Evento {
  voz?: string
}

/**
 * Anda o treino até `agora` (ms reais). Você anda se não estiver pausado; o grupo anda sempre
 * (e segura o ritmo depois do "Me espera"). Devolve as falas de voz que tocaram.
 */
export function avancar(c: Corrida, agora: number, meNome: string): Evento[] {
  const dt = Math.max(0, Math.min((agora - c.ultimoTick) / 1000, 6 * 3600))
  c.ultimoTick = agora
  if (dt <= 0) return []
  const eventos: Evento[] = []
  let resto = dt
  while (resto > 0) {
    const passo = Math.min(1, resto)
    resto -= passo
    c.segTotal += passo
    if (!c.pausado) {
      const antes = c.km
      c.km += passo / ritmoAgora(c.ritmo, c.seg, c.km)
      c.seg += passo
      if (Math.floor(c.km) > Math.floor(antes)) c.splits.push(Math.round(c.seg - c.splits.reduce((s, x) => s + x, 0)))
    }
    for (const o of c.outros) {
      if (o.chegou) continue
      const segurando = c.segTotal < c.esperaAte && o.km > c.km + 0.015
      if (!segurando) {
        o.km += passo / o.ritmo
        o.seg += passo
      }
      if (c.metaKm && o.km >= c.metaKm) {
        o.km = c.metaKm
        o.chegou = true
      }
    }
    roteiro(c, meNome, eventos)
  }
  return eventos
}

function uma(c: Corrida, chave: string) {
  if (c.feitos.includes(chave)) return false
  c.feitos.push(chave)
  return true
}

const perto = (c: Corrida) => [...c.outros].sort((a, b) => Math.abs(a.km - c.km) - Math.abs(b.km - c.km))[0]
const longe = (c: Corrida) => [...c.outros].sort((a, b) => Math.abs(b.km - c.km) - Math.abs(a.km - c.km))[0]

function roteiro(c: Corrida, meNome: string, eventos: Evento[]) {
  const t = c.segTotal
  if (c.outros.length) {
    if (t >= 12 && uma(c, 'oi')) {
      const p = perto(c)
      addRecado(c, { deId: p.id, texto: `Bora, ${meNome}! Tô logo ali.`, em: t, tipo: 'msg' })
    }
    const lider = [...c.outros].sort((a, b) => b.km - a.km)[0]
    if (lider.km >= 1 && uma(c, 'foto-km1')) {
      addFoto(c, { deId: lider.id, src: '/fotos/hero.jpg', km: 1 })
      addRecado(c, { deId: lider.id, texto: 'Tirei uma foto no km 1. Vai pro cartão!', em: t, tipo: 'foto' })
    }
    if (c.metaKm && c.metaKm >= 2 && c.km >= c.metaKm / 2 && uma(c, 'metade')) {
      const p = c.outros[c.outros.length > 1 ? 1 : 0]
      addRecado(c, { deId: p.id, texto: 'Metade já! Tamo junto.', em: t, tipo: 'msg' })
    }
    if (c.metaKm && c.metaKm > 1.5 && c.metaKm - c.km <= 1 && c.km < c.metaKm && uma(c, 'ultimo')) {
      const p = longe(c)
      addRecado(c, { deId: p.id, texto: 'Último km, bora junto!', em: t, tipo: 'msg' })
    }
    for (const o of c.outros) {
      if (o.chegou && uma(c, `chegou-${o.id}`)) addRecado(c, { deId: o.id, texto: 'Cheguei! Tô te esperando aqui.', em: t, tipo: 'msg' })
    }
  }
  if (c.metaKm && c.km >= c.metaKm && uma(c, 'meta')) {
    addRecado(c, { deId: 'sistema', texto: c.sozinho ? `Meta batida: ${fmtKm(c.metaKm)} km!` : `Meta batida: ${fmtKm(c.metaKm)} km juntos!`, em: t, tipo: 'sistema' })
  }
  if (c.passoVoz > 0 && c.km >= c.proximoAviso) {
    const km = c.proximoAviso
    c.proximoAviso = Math.round((c.proximoAviso + c.passoVoz) * 10) / 10
    if (c.vozId !== 'nenhuma') {
      const kmTxt = Number.isInteger(km) ? String(km) : fmtKm(km)
      const fala = `${kmTxt} ${km === 1 ? 'quilômetro' : 'quilômetros'}${c.sozinho ? '' : ' juntos'}. Tempo: ${falaTempo(c.seg)}.`
      addRecado(c, { deId: c.vozId, texto: `${kmTxt} km${c.sozinho ? '' : ' juntos'} · ${fmtTempo(c.seg)}`, em: t, tipo: 'voz' })
      eventos.push({ voz: fala })
    }
  }
}

/** 1934 s → "32 minutos e 14 segundos" */
export function falaTempo(seg: number) {
  const s = Math.round(seg)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const partes: string[] = []
  if (h) partes.push(`${h} ${h === 1 ? 'hora' : 'horas'}`)
  if (m) partes.push(`${m} ${m === 1 ? 'minuto' : 'minutos'}`)
  if (r || !partes.length) partes.push(`${r} ${r === 1 ? 'segundo' : 'segundos'}`)
  return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}` : partes[0]
}

/** Pula pro fim da meta (demonstração): você e o grupo andam até a meta no seu ritmo. */
export function completarMeta(c: Corrida, agora: number, meNome: string) {
  if (!c.metaKm || c.km >= c.metaKm) return
  c.pausado = false
  const falta = (c.metaKm - c.km) * c.ritmo * 1.02
  c.ultimoTick = agora - falta * 1000
  avancar(c, agora, meNome)
  if (c.km < c.metaKm) c.km = c.metaKm
}

/** Recado visível agora (o último que já chegou, por até 9 s). */
export function recadoAgora(c: Corrida) {
  for (let i = c.recados.length - 1; i >= 0; i--) {
    const r = c.recados[i]
    if (r.em <= c.segTotal) return c.segTotal - r.em <= 9 ? r : null
  }
  return null
}
