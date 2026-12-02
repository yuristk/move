// Ajudantes do Resgate (CResgate): onde retirar, turmas da aula aberta, academias parceiras e o que a tela lembra.
import type { DB, Reward, TB3Event } from '@/lib/types'
import { addDias, diaBR, iso, ms } from '@/lib/economy'

/** O que a tela de resgate guarda em settings.resgate (fica lembrado pros próximos prêmios). */
export interface ResgateAjustes {
  /** onde prefere retirar: 'encontro' ou o id do ponto parceiro */
  onde: string
  /** retiradas combinadas por prêmio */
  combinado: Record<string, { onde: string; eventId: string | null; placeId: string | null; em: string }>
  /** pessoa autorizada a retirar, por prêmio */
  autorizado: Record<string, string>
  /** códigos de QR já salvos no aparelho */
  qrSalvos: string[]
}

export const RESGATE_PADRAO: ResgateAjustes = { onde: 'encontro', combinado: {}, autorizado: {}, qrSalvos: [] }

export function ajustesResgate(db: DB): ResgateAjustes {
  const a = db.settings.resgate as Partial<ResgateAjustes> | undefined
  return { ...RESGATE_PADRAO, ...(a ?? {}), combinado: { ...(a?.combinado ?? {}) }, autorizado: { ...(a?.autorizado ?? {}) }, qrSalvos: [...(a?.qrSalvos ?? [])] }
}

/** Mexe em settings.resgate dentro de um update. */
export function mexerResgate(d: DB, fn: (a: ResgateAjustes) => void) {
  const a = ajustesResgate(d)
  fn(a)
  d.settings.resgate = a
}

/** Próximo encontro TB3 com tenda de retirada, a partir de agora e da data em que o físico libera. */
export function encontroDeRetirada(db: DB, aPartirDe: string | null): TB3Event | null {
  const desde = Math.max(ms(db.clock), aPartirDe ? ms(aPartirDe) : 0)
  return (
    db.events
      .filter((e) => e.tipo === 'encontro' && e.retirada && ms(e.fim) > ms(db.clock) && ms(e.fim) >= desde)
      .sort((a, b) => ms(a.inicio) - ms(b.inicio))[0] ?? null
  )
}

/** XP do encontro: o check-in e a missão do encontro, se ainda estiver aberta. */
export function xpDoEncontro(db: DB, ev: TB3Event) {
  const missao = db.missions.filter((m) => m.personId === db.meId && m.regra === 'encontro' && (m.estado === 'aberta' || m.estado === 'futura')).reduce((s, m) => s + m.xp, 0)
  return ev.xp + missao
}

/** Pontos parceiros de retirada (Arena Esportes). */
export const pontosDeRetirada = (db: DB) => db.places.filter((p) => p.tipo === 'retirada' && p.parceiro)

/** Academias parceiras (pra semana ou o mês). */
export const academiasParceiras = (db: DB) => db.places.filter((p) => p.tipo === 'academia' && p.parceiro)

/** Turmas de aula aberta que ainda vão acontecer, dos profissionais que aceitam o Vale. */
export function turmasAbertas(db: DB) {
  return db.events
    .filter((e) => e.tipo === 'aula-aberta' && ms(e.inicio) > ms(db.clock) && e.profissionalId)
    .map((e) => ({ ev: e, prof: db.professionals.find((p) => p.id === e.profissionalId)!, place: db.places.find((p) => p.id === e.placeId) ?? null, vagas: e.vagas === null ? null : Math.max(0, e.vagas - e.inscritosIds.filter((x) => x !== db.meId).length) }))
    .filter((t) => t.prof && t.prof.aceitaVale)
    .sort((a, b) => ms(a.ev.inicio) - ms(b.ev.inicio))
}

/** Os treinos que contam pra trava do físico (os primeiros N validados fora de casa), em grupo ou sozinho. */
export function treinosDaTrava(db: DB, n: number) {
  return db.activities
    .filter((a) => a.personId === db.meId && a.validado && a.foraDeCasa)
    .sort((a, b) => ms(a.inicio) - ms(b.inicio))
    .slice(0, n)
    .map((a) => a.emGrupo)
}

/** Lembrete da véspera, às 20h (ou hoje às 20h, se a véspera já passou). */
export function quandoLembrar(db: DB, ev: TB3Event | null) {
  const hoje = diaBR(db.clock)
  const vespera = ev ? addDias(diaBR(ev.inicio), -1) : hoje
  const dia = vespera < hoje ? hoje : vespera
  const em = iso(dia, '20:00')
  if (ms(em) <= ms(db.clock)) return null
  return { em, hoje: dia === hoje }
}

export const idLembrete = (r: Reward) => `n-lembrete-${r.id}`

/** Tipo do prêmio esperando, pra escolher o painel. */
export function tipoResgate(r: Reward): 'fisico' | 'aula' | 'academia' | 'outro' {
  if (r.tipo === 'fisico') return 'fisico'
  if (r.refs.includes('servico:aula-aberta')) return 'aula'
  if (r.tipo === 'servico') return 'academia'
  return 'outro'
}

/** Foto de fundo do cartão de cada prêmio. */
export function fotoDoPremio(r: Reward) {
  const t = tipoResgate(r)
  return t === 'fisico' ? { src: '/fotos/movimento.jpg', pos: '50% 62%' } : t === 'aula' ? { src: '/fotos/rua.jpg', pos: '30% 40%' } : t === 'academia' ? { src: '/fotos/academia.jpg', pos: '70% 40%' } : { src: '/fotos/hero.jpg', pos: '50% 30%' }
}
