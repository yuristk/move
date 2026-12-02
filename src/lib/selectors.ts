// SELETORES: funções puras que as telas usam para ler o DB (nunca mudam nada).
// Tudo respeita o relógio da simulação (db.clock): o que está no futuro não aparece.
// XP e nível vêm da economia (src/lib/economy.ts); aqui só se lê.
import type { Activity, Challenge, DB, Group, Invite, Modalidade, Notification, Person, Post, Reward, Session, Sticker, Tema, Tip, WidgetId } from './types'
import {
  addDias,
  diaBR,
  diaSemana,
  difDias,
  fmtKm,
  horaBR,
  horaCurta,
  inicioDaSemana,
  levelForXP,
  levelProgress,
  mediaSemanal,
  meDe,
  mesDe,
  ms,
  nextFreePrize,
  nextMilestone,
  passLevel,
  patenteForXP,
  previsaoXP,
  progressoDesafio,
  projecaoFim,
  segundaDe,
  semanaDaTemporada,
  sequenciaDoGrupo,
  temPremium,
  treinosForaDeCasa,
  treinosParaXP,
  DIAS_LETRA,
  DIAS_CURTOS,
  MESES,
} from './economy'
import { pontoNaRota, rotaVolta, hash } from '@/data/geo'

export { levelProgress, nextFreePrize, nextMilestone, patenteForXP, previsaoXP, progressoDesafio, projecaoFim, temPremium, treinosParaXP }

const agoraMs = (db: DB) => ms(db.clock)
const jaAconteceu = (db: DB, iso: string) => ms(iso) <= agoraMs(db)
const nomes = (ps: (Person | undefined)[]) => {
  const n = ps.filter(Boolean).map((p) => (p as Person).nome)
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`
}

// ─────────────────────────── básico ───────────────────────────
/** Quem está com o celular. */
export const me = (db: DB): Person => meDe(db)
/** Pessoa pelo id. */
export const pessoa = (db: DB, id: string) => db.people.find((p) => p.id === id)
/** Várias pessoas pelos ids, na ordem. */
export const pessoas = (db: DB, ids: string[]) => ids.map((id) => pessoa(db, id)).filter(Boolean) as Person[]
/** "Roger, Ana e Jú" (o usuário vira "você" se pedir). */
export function juntarNomes(db: DB, ids: string[], voce = true) {
  const ps = ids.map((id) => (voce && id === db.meId ? ({ nome: 'você' } as Person) : pessoa(db, id)))
  return nomes(ps)
}
/** Data de hoje (YYYY-MM-DD) na simulação. */
export const hoje = (db: DB) => diaBR(db.clock)
/** Modo de jogo atual. */
export const modo = (db: DB) => db.settings.modoJogo
/** Mostra números de XP, nível e etiqueta de XP? (só no Completo) */
export const mostraXP = (db: DB) => db.settings.modoJogo === 'completo'
/** Mostra camada de jogo (sequência, figurinhas, passe)? (Leve e Completo) */
export const mostraJogo = (db: DB) => db.settings.modoJogo !== 'zen'
/** Mostra o pódio de presença? (só no Completo e se a pessoa quer aparecer) */
export const mostraPodio = (db: DB) => db.settings.modoJogo === 'completo'
/** Semana da temporada (1 a 12) e dia (1 a 84) no relógio. */
export function temporadaAgora(db: DB) {
  const t = db.seasons.find((s) => s.status === 'ativa') ?? db.seasons[0]
  const dia = diaBR(db.clock)
  return { temporada: t, semana: semanaDaTemporada(dia, t.inicio), dia: difDias(t.inicio, dia) + 1, dias: difDias(t.inicio, t.fim) + 1, faltamDias: Math.max(0, difDias(dia, t.fim)), terminou: dia > t.fim }
}

// ─────────────────────────── grupos ───────────────────────────
/** Meus grupos ativos (fixados primeiro). */
export function meusGrupos(db: DB): Group[] {
  const ids = db.groupMembers.filter((m) => m.personId === db.meId && m.status === 'ativo').map((m) => m.grupoId)
  const fix = db.settings.gruposFixados ?? []
  return db.groups.filter((g) => ids.includes(g.id)).sort((a, b) => Number(fix.includes(b.id)) - Number(fix.includes(a.id)))
}
/** O grupo principal (o primeiro fixado; o Trio das 6h no seed). */
export const grupoPrincipal = (db: DB): Group | undefined => meusGrupos(db)[0]
/** Grupo pelo id. */
export const grupo = (db: DB, id: string) => db.groups.find((g) => g.id === id)
/** Membros ativos de um grupo. */
export function membros(db: DB, grupoId: string): Person[] {
  return pessoas(db, db.groupMembers.filter((m) => m.grupoId === grupoId && m.status === 'ativo').map((m) => m.personId))
}
/** Convites pendentes pra mim (grupo e treino), que já chegaram. */
export function convitesPendentes(db: DB): Invite[] {
  return db.invites.filter((i) => i.paraId === db.meId && i.status === 'pendente' && jaAconteceu(db, i.em)).sort((a, b) => ms(b.em) - ms(a.em))
}
/** Sequência do grupo: semanas seguidas, recorde, semana de agora e se fecha hoje. */
export function sequencia(db: DB, grupoId: string) {
  const g = grupo(db, grupoId)
  if (!g) return { semanas: 0, recorde: 0, aberta: false, fechaHoje: false, vira: 1, historico: [] as Group['semanas'] }
  const n = sequenciaDoGrupo(g)
  const sem = semanaDaTemporada(db.clock)
  const linha = g.semanas.find((s) => s.semana === sem)
  const d = desafioDaSemana(db, grupoId)
  const prev = d ? previsaoXP(db, treinoDeAgora(db)?.session.id ?? null) : null
  return { semanas: n, recorde: g.recorde, aberta: linha?.status === 'aberta', fechaHoje: !!prev?.fechaSemana, vira: n + 1, bateRecorde: n + 1 > g.recorde, historico: g.semanas }
}
/** Meta coletiva de minutos da semana (Caminhada com a Jú: 90 de 120). */
export function metaSemanaGrupo(db: DB, grupoId: string) {
  const g = grupo(db, grupoId)
  if (!g?.metaSemanaMin) return null
  const seg = segundaDe(db.clock)
  const ids = membros(db, grupoId).map((p) => p.id)
  const feito = db.activities.filter((a) => ids.includes(a.personId) && a.validado && a.modalidade === 'caminhada' && diaBR(a.inicio) >= seg && jaAconteceu(db, a.inicio)).reduce((s, a) => s + a.duracaoMin, 0)
  return { feito, meta: g.metaSemanaMin, pct: Math.min(100, Math.round((feito / g.metaSemanaMin) * 100)) }
}

// ─────────────────────────── desafios ───────────────────────────
/** Desafio semanal ativo do grupo (meta do app), com o meu progresso dia a dia. */
export function desafioDaSemana(db: DB, grupoId: string) {
  const sem = semanaDaTemporada(db.clock)
  const ch = db.challenges.find((c) => c.grupoId === grupoId && c.tipo === 'treinos-semana' && c.porPessoa && c.semana === sem)
  if (!ch) return null
  const prog = progressoDesafio(db, ch)
  const meus = db.activities.filter((a) => a.personId === db.meId && a.validado && a.modalidade !== 'em-casa' && ms(a.inicio) >= ms(ch.inicio) && ms(a.inicio) <= Math.min(ms(ch.fim), agoraMs(db))).sort((a, b) => ms(a.inicio) - ms(b.inicio))
  return {
    challenge: ch,
    meta: ch.meta,
    meus: prog.porPessoa[db.meId] ?? 0,
    porPessoa: prog.porPessoa,
    faltam: Math.max(0, ch.meta - (prog.porPessoa[db.meId] ?? 0)),
    fechou: ch.estado === 'concluido',
    dias: meus.map((a) => ({ dia: diaBR(a.inicio), sigla: DIAS_CURTOS[diaSemana(a.inicio)], emGrupo: a.emGrupo, modalidade: a.modalidade, comIds: a.comIds, activityId: a.id })),
    todosEm: Math.min(...ch.participantes.map((id) => prog.porPessoa[id] ?? 0)),
  }
}
/** Desafios ativos (de um grupo ou de todos os meus). */
export function desafiosAtivos(db: DB, grupoId?: string): Challenge[] {
  const meus = meusGrupos(db).map((g) => g.id)
  const sem = semanaDaTemporada(db.clock)
  return db.challenges.filter((c) => c.estado === 'ativo' && (grupoId ? c.grupoId === grupoId : meus.includes(c.grupoId)) && jaAconteceu(db, c.inicio) && (c.semana === null || c.semana === sem))
}
/** Desafios concluídos, do mais recente pro mais antigo. */
export function desafiosConcluidos(db: DB, grupoId?: string): Challenge[] {
  const meus = meusGrupos(db).map((g) => g.id)
  return db.challenges.filter((c) => c.estado === 'concluido' && (grupoId ? c.grupoId === grupoId : meus.includes(c.grupoId)) && c.concluidoEm && jaAconteceu(db, c.concluidoEm)).sort((a, b) => ms(b.concluidoEm!) - ms(a.concluidoEm!))
}

// ─────────────────────────── treinos e presença ───────────────────────────
/** Treinos validados de alguém que já aconteceram (opcional: entre duas datas YYYY-MM-DD). */
export function treinosDe(db: DB, personId = db.meId, de?: string, ate?: string): Activity[] {
  return db.activities
    .filter((a) => a.personId === personId && a.validado && a.modalidade !== 'em-casa' && jaAconteceu(db, a.inicio) && (!de || diaBR(a.inicio) >= de) && (!ate || diaBR(a.inicio) <= ate))
    .sort((a, b) => ms(b.inicio) - ms(a.inicio))
}
/** Últimos treinos (inclui os que não validaram, com o motivo). */
export function ultimosTreinos(db: DB, n = 5, personId = db.meId) {
  return db.activities.filter((a) => a.personId === personId && jaAconteceu(db, a.inicio)).sort((a, b) => ms(b.inicio) - ms(a.inicio)).slice(0, n)
}
/** Treino pelo id, com sessão, grupo e companhia. */
export function treino(db: DB, id: string) {
  const a = db.activities.find((x) => x.id === id)
  if (!a) return null
  return { ...a, session: a.sessionId ? db.sessions.find((s) => s.id === a.sessionId) ?? null : null, grupo: a.grupoId ? grupo(db, a.grupoId) ?? null : null, com: pessoas(db, a.comIds), ritmo: a.km && a.tempoSeg ? a.tempoSeg / a.km : null }
}
/** O último treino do usuário (para CResumoTreino, CCartao, CConquista). */
export const ultimoTreino = (db: DB) => {
  const a = ultimosTreinos(db, 1)[0]
  return a ? treino(db, a.id) : null
}
/** Os treinos da mesma sessão (quem treinou junto, com o ritmo de cada um: só o grupo vê). */
export function treinosDaSessao(db: DB, sessionId: string) {
  return db.activities.filter((a) => a.sessionId === sessionId).map((a) => ({ ...a, person: pessoa(db, a.personId)!, ritmo: a.km && a.tempoSeg ? a.tempoSeg / a.km : null }))
}

/** Presença do mês (pódio): treinos validados por pessoa, com as semanas. Roger 13 · Ana 12 · Yuri 11 · Jú 8 · Duda 7 · Marcos 5. */
export function presencaMes(db: DB, ids?: string[]) {
  const { de, ate, mes } = mesDe(db.clock)
  const lista = ids ?? db.people.filter((p) => p.amigo || p.id === db.meId).map((p) => p.id)
  const semanas: string[] = []
  for (let d = segundaDe(de); d <= ate && d <= hoje(db); d = addDias(d, 7)) if (d >= de || d === segundaDe(de) && addDias(d, 6) >= de && addDias(d, 3) >= de) semanas.push(d)
  const linhas = lista.map((id) => {
    const ts = treinosDe(db, id, de, ate)
    return { person: pessoa(db, id)!, treinos: ts.length, porSemana: semanas.map((s) => ts.filter((a) => diaBR(a.inicio) >= s && diaBR(a.inicio) <= addDias(s, 6)).length) }
  })
  linhas.sort((a, b) => b.treinos - a.treinos || (a.person.id === db.meId ? 1 : b.person.id === db.meId ? -1 : 0))
  return { mes: MESES[mes - 1], linhas }
}
/** Pódio de presença (só no Completo): top 3, quem vem depois e a frase "Mais 1 treino e você empata com a Ana". */
export function podio(db: DB, grupoId?: string) {
  const ids = grupoId ? membros(db, grupoId).map((p) => p.id) : undefined
  const { mes, linhas } = presencaMes(db, ids)
  const top = linhas.slice(0, 3)
  const resto = linhas.slice(3).filter((l) => l.treinos > 0)
  const eu = linhas.findIndex((l) => l.person.id === db.meId)
  let frase = ''
  if (eu > 0) {
    const acima = linhas[eu - 1]
    const dif = acima.treinos - linhas[eu].treinos
    frase = dif === 0 ? `Você tá empatado com ${acima.person.nome === 'Ana' ? 'a Ana' : acima.person.nome}.` : `Mais ${dif} ${dif === 1 ? 'treino' : 'treinos'} e você empata com ${acima.person.nome === 'Ana' || acima.person.nome === 'Jú' || acima.person.nome === 'Duda' || acima.person.nome === 'Bia' ? 'a' : 'o'} ${acima.person.nome}.`
  } else if (eu === 0) frase = 'Você é quem mais apareceu no mês.'
  return { mes, top, resto, frase, total: linhas.reduce((s, l) => s + l.treinos, 0), posicaoEu: eu + 1 }
}

export type DiaTipo = 'grupo' | 'sozinho' | 'hoje' | 'futuro' | 'nada'
/** Os 7 dias da semana atual (seg a dom), com grupo/sozinho/hoje/futuro. */
export function semanaAtual(db: DB, personId = db.meId) {
  const seg = segundaDe(db.clock)
  const hj = hoje(db)
  return Array.from({ length: 7 }, (_, i) => {
    const dia = addDias(seg, i)
    const ts = treinosDe(db, personId, dia, dia)
    const sessaoHoje = dia === hj ? proximasSessoes(db).find((s) => diaBR(s.session.inicio) === hj)?.session ?? null : null
    const tipo: DiaTipo = ts.length ? (ts.some((a) => a.emGrupo) ? 'grupo' : 'sozinho') : dia === hj ? 'hoje' : dia > hj ? 'futuro' : 'nada'
    return { dia, letra: DIAS_LETRA[(i + 1) % 7], sigla: DIAS_CURTOS[(i + 1) % 7], numero: Number(dia.slice(8)), tipo, ehHoje: dia === hj, treinos: ts, sessaoHoje }
  })
}
/** Sua semana: treinos, km, minutos e dias (widget Sua semana; 23 a 29 nov: 3 treinos, 8,6 km... no seed). */
export function resumoSemana(db: DB, personId = db.meId) {
  const seg = segundaDe(db.clock)
  const ts = treinosDe(db, personId, seg, addDias(seg, 6))
  return { de: seg, ate: addDias(seg, 6), treinos: ts.length, emGrupo: ts.filter((a) => a.emGrupo).length, km: Math.round(ts.reduce((s, a) => s + (a.km ?? 0), 0) * 10) / 10, minutos: ts.reduce((s, a) => s + a.duracaoMin, 0), dias: semanaAtual(db, personId) }
}
/** Meta pessoal da semana (3/3) e semanas com a meta batida na temporada (7 de 8). */
export function metaPessoal(db: DB) {
  const meta = db.settings.metaSemana
  const sem = semanaDaTemporada(db.clock)
  const semanas = Array.from({ length: Math.max(0, sem) }, (_, i) => {
    const s = i + 1
    const ini = inicioDaSemana(s)
    const dias = new Set(treinosDe(db, db.meId, ini, addDias(ini, 6)).map((a) => diaBR(a.inicio))).size
    return { semana: s, dias, batida: dias >= meta, atual: s === sem }
  })
  const atual = semanas[semanas.length - 1]
  return { meta, feitos: atual?.dias ?? 0, batida: !!atual?.batida, semanas, batidas: semanas.filter((s) => s.batida).length, total: semanas.length, proxima: db.settings.metaSemanaProxima }
}

/** Resumo do mês (CEvolucao): treinos, grupo/sozinho, km, minutos, semanas, calendário, modalidades, com quem, recordes. */
export function resumoMes(db: DB, personId = db.meId, quando: string = db.clock) {
  const { de, ate, mes } = mesDe(quando)
  const ts = treinosDe(db, personId, de, ate)
  const semanas: { label: string; de: string; treinos: number; grupo: number; sozinho: number; atual: boolean }[] = []
  for (let s = segundaDe(de), i = 1; s <= ate; s = addDias(s, 7), i++) {
    const x = ts.filter((a) => diaBR(a.inicio) >= s && diaBR(a.inicio) <= addDias(s, 6))
    if ((s < de && !x.length) || s > hoje(db)) {
      i--
      continue
    }
    const atual = hoje(db) >= s && hoje(db) <= addDias(s, 6)
    semanas.push({ label: atual ? 'Esta' : `Sem ${i}`, de: s, treinos: x.length, grupo: x.filter((a) => a.emGrupo).length, sozinho: x.filter((a) => !a.emGrupo).length, atual })
  }
  const ultimo = Number(ate.slice(8))
  const calendario = Array.from({ length: ultimo }, (_, i) => {
    const dia = `${de.slice(0, 8)}${String(i + 1).padStart(2, '0')}`
    const x = ts.filter((a) => diaBR(a.inicio) === dia)
    return { dia, n: i + 1, semana: diaSemana(dia), tipo: (x.length ? (x.some((a) => a.emGrupo) ? 'grupo' : 'sozinho') : dia === hoje(db) ? 'hoje' : dia > hoje(db) ? 'futuro' : 'nada') as DiaTipo }
  })
  const mods = Array.from(new Set(ts.map((a) => a.modalidade)))
  const porModalidade = mods
    .map((m) => {
      const x = ts.filter((a) => a.modalidade === m)
      const km = x.reduce((s, a) => s + (a.km ?? 0), 0)
      const seg = x.reduce((s, a) => s + (a.km && a.tempoSeg ? a.tempoSeg : 0), 0)
      return { modalidade: m, treinos: x.length, km: Math.round(km * 10) / 10, ritmo: km && seg ? seg / x.filter((a) => a.km && a.tempoSeg).reduce((s, a) => s + (a.km ?? 0), 0) : null, minutos: x.reduce((s, a) => s + a.duracaoMin, 0), mediaMin: Math.round(x.reduce((s, a) => s + a.duracaoMin, 0) / x.length), metros: x.reduce((s, a) => s + (a.metros ?? 0), 0) }
    })
    .sort((a, b) => b.treinos - a.treinos)
  const juntos: Record<string, number> = {}
  for (const a of ts) for (const id of a.comIds) juntos[id] = (juntos[id] ?? 0) + 1
  const comQuem = Object.entries(juntos)
    .map(([id, n]) => ({ person: pessoa(db, id)!, juntos: n, grupo: meusGrupos(db).find((g) => membros(db, g.id).some((p) => p.id === id)) ?? null }))
    .sort((a, b) => b.juntos - a.juntos)
  const horas: Record<string, number> = {}
  for (const a of ts) horas[horaBR(a.inicio)] = (horas[horaBR(a.inicio)] ?? 0) + 1
  const horarioFavorito = Object.entries(horas).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  return {
    mes: MESES[Number(de.slice(5, 7)) - 1],
    mesNumero: mes,
    treinos: ts.length,
    emGrupo: ts.filter((a) => a.emGrupo).length,
    sozinho: ts.filter((a) => !a.emGrupo).length,
    km: Math.round(ts.reduce((s, a) => s + (a.km ?? 0), 0) * 10) / 10,
    minutos: ts.reduce((s, a) => s + a.duracaoMin, 0),
    semanas,
    calendario,
    porModalidade,
    comQuem,
    horarioFavorito: horarioFavorito ? horaCurta(`${de}T${horarioFavorito}:00-03:00`) : null,
  }
}
/** Recordes pessoais (só seus, nunca comparados): maior corrida, melhor km, maior sequência. */
export function recordes(db: DB, personId = db.meId) {
  const corridas = treinosDe(db, personId).filter((a) => a.modalidade === 'corrida' && a.km)
  const maior = corridas.reduce((m, a) => Math.max(m, a.km ?? 0), 0)
  const melhorKm = Math.min(...corridas.flatMap((a) => a.splits ?? []), Infinity)
  const seq = Math.max(0, ...meusGrupos(db).map((g) => g.recorde))
  return { maiorCorrida: maior || null, melhorKm: Number.isFinite(melhorKm) ? melhorKm : null, maiorSequencia: seq }
}
/** A temporada em números (Perfil, Vitrine, fim da temporada). */
export function resumoTemporada(db: DB, personId = db.meId) {
  const t = db.seasons.find((s) => s.id === db.meta.temporadaAtual) ?? db.seasons[0]
  const ts = treinosDe(db, personId, t.inicio, t.fim)
  const p = pessoa(db, personId)!
  return {
    desde: p.desde > t.inicio ? p.desde : t.inicio,
    treinos: ts.length,
    emGrupo: ts.filter((a) => a.emGrupo).length,
    sozinho: ts.filter((a) => !a.emGrupo).length,
    pctGalera: ts.length ? Math.round((ts.filter((a) => a.emGrupo).length / ts.length) * 100) : 0,
    km: Math.round(ts.reduce((s, a) => s + (a.km ?? 0), 0) * 10) / 10,
    encontros: db.events.filter((e) => e.tipo === 'encontro' && e.checkinEm && jaAconteceu(db, e.checkinEm)).length,
    foraDeCasa: treinosForaDeCasa(db, personId),
  }
}

// ─────────────────────────── hoje e próximos ───────────────────────────
export interface SessaoInfo {
  session: Session
  grupo: Group | null
  participantes: { person: Person; rsvp: string | null; presente: boolean; status: string | null; statusTipo: string | null }[]
  eu: { rsvp: string | null; presente: boolean; xpEuVou: boolean } | null
  minutos: number // minutos até começar (negativo = já começou)
  quando: string // 'em 25 min', 'Hoje, 6h15', 'Terça, 18h30'
}
function infoSessao(db: DB, s: Session): SessaoInfo {
  const ps = db.sessionParticipants.filter((p) => p.sessionId === s.id)
  const eu = ps.find((p) => p.personId === db.meId)
  const min = Math.round((ms(s.inicio) - agoraMs(db)) / 60000)
  const dia = diaBR(s.inicio)
  const dd = difDias(hoje(db), dia)
  const nomeDia = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][diaSemana(dia)]
  const quando = min > 0 && min <= 90 ? `em ${min} min` : dd === 0 ? `Hoje, ${horaCurta(s.inicio)}` : dd === 1 ? `Amanhã, ${horaCurta(s.inicio)}` : `${nomeDia}, ${horaCurta(s.inicio)}`
  return {
    session: s,
    grupo: s.grupoId ? grupo(db, s.grupoId) ?? null : null,
    participantes: ps.filter((p) => p.personId !== db.meId).map((p) => ({ person: pessoa(db, p.personId)!, rsvp: p.rsvp, presente: p.presente, status: p.status, statusTipo: p.statusTipo })).filter((x) => x.person),
    eu: eu ? { rsvp: eu.rsvp, presente: eu.presente, xpEuVou: eu.xpEuVou } : null,
    minutos: min,
    quando,
  }
}
/** Sessões que vêm (ou que estão rolando) dos meus grupos ou em que estou, em ordem. */
export function proximasSessoes(db: DB, dias = 8): SessaoInfo[] {
  const grupos = meusGrupos(db).map((g) => g.id)
  const limite = agoraMs(db) + dias * 86400_000
  return db.sessions
    .filter((s) => s.status !== 'encerrada' && s.status !== 'cancelada' && ms(s.inicio) + s.duracaoMin * 60000 >= agoraMs(db) && ms(s.inicio) <= limite && ((s.grupoId && grupos.includes(s.grupoId)) || db.sessionParticipants.some((p) => p.sessionId === s.id && p.personId === db.meId)))
    .sort((a, b) => ms(a.inicio) - ms(b.inicio))
    .map((s) => infoSessao(db, s))
}
/** O treino de agora (hoje, ainda não acabou): a "Corrida das 6h15 em 25 min". */
export function treinoDeAgora(db: DB): SessaoInfo | null {
  return proximasSessoes(db, 1).find((s) => diaBR(s.session.inicio) === hoje(db) && !db.activities.some((a) => a.sessionId === s.session.id && a.personId === db.meId)) ?? null
}
/** O próximo treino marcado depois do de agora (widget Próximo treino: "Academia · Terça, 18h30"). */
export function proximoTreino(db: DB): SessaoInfo | null {
  const agora = treinoDeAgora(db)
  return proximasSessoes(db).find((s) => s.session.id !== agora?.session.id && s.session.grupoId && s.session.criadorId !== db.meId) ?? proximasSessoes(db).find((s) => s.session.id !== agora?.session.id) ?? null
}
/** Status que o grupo marcou ("trio agora"): Roger: “cheguei na praça” · Ana: “tô indo”. Nunca GPS. */
export function trioAgora(db: DB, sessionId?: string) {
  const s = sessionId ? db.sessions.find((x) => x.id === sessionId) : treinoDeAgora(db)?.session
  if (!s) return { itens: [], frase: '' }
  const itens = db.sessionParticipants
    .filter((p) => p.sessionId === s.id && p.personId !== db.meId && p.status)
    .map((p) => ({ person: pessoa(db, p.personId)!, status: p.status!, tipo: p.statusTipo }))
  return { itens, frase: itens.map((i) => `${i.person.nome}: “${i.status}”`).join(' · ') }
}
/** Sessões abertas dos amigos agora (CEntrar: "2 abertas agora"); só o lugar marcado, nunca GPS. */
export function sessoesAbertas(db: DB) {
  const amigos = new Set(db.people.filter((p) => p.amigo).map((p) => p.id))
  return db.sessions
    .filter((s) => (s.status === 'aberta' || s.status === 'ao-vivo') && jaAconteceu(db, s.abertaEm ?? s.inicio) && (amigos.has(s.criadorId) || s.criadorId === db.meId))
    .map((s) => ({ ...infoSessao(db, s), rolandoHa: Math.max(0, Math.round((agoraMs(db) - ms(s.inicio)) / 60000)), naSala: db.sessionParticipants.filter((p) => p.sessionId === s.id && p.presente).length }))
}
/** Agenda dos próximos dias: sessões e eventos por dia, com o pontinho grupo/sozinho (CAgenda). */
export function agendaDias(db: DB, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const dia = addDias(hoje(db), i)
    const sessoes = db.sessions.filter((s) => diaBR(s.inicio) === dia && s.status !== 'cancelada' && db.sessionParticipants.some((p) => p.sessionId === s.id && p.personId === db.meId))
    const eventos = db.events.filter((e) => diaBR(e.inicio) === dia && e.tipo !== 'xp-dobro')
    return { dia, sigla: DIAS_CURTOS[diaSemana(dia)], numero: Number(dia.slice(8)), sessoes, eventos, tipo: sessoes.some((s) => s.grupoId) || eventos.length ? 'grupo' : sessoes.length ? 'sozinho' : null }
  })
}
/** Próximos eventos TB3 (encontros, aulas abertas, roda de conversa). */
export function eventosProximos(db: DB, tipo?: string) {
  return db.events.filter((e) => ms(e.fim) >= agoraMs(db) && (!tipo || e.tipo === tipo)).sort((a, b) => ms(a.inicio) - ms(b.inicio))
}
/** Sessão pelo id, com participantes. */
export const sessao = (db: DB, id: string) => {
  const s = db.sessions.find((x) => x.id === id)
  return s ? infoSessao(db, s) : null
}

// ─────────────────────────── feed e social ───────────────────────────
/** Quem mandou "Boa!" num post (ou num treino), se eu mandei, e a frase "Ana e Jú mandaram boa". */
export function reacoes(db: DB, postId: string) {
  const rs = db.reactions.filter((r) => r.postId === postId && jaAconteceu(db, r.em)).sort((a, b) => ms(a.em) - ms(b.em))
  const ps = pessoas(db, rs.map((r) => r.personId))
  const euMandei = rs.some((r) => r.personId === db.meId)
  const outros = ps.filter((p) => p.id !== db.meId)
  const lista = euMandei ? ['Você', ...outros.map((p) => p.nome)] : outros.map((p) => p.nome)
  // "Ana mandou boa" · "Você e Roger mandaram boa" · "Você, Roger e mais 1 mandaram boa"
  const frase = !lista.length ? '' : lista.length === 1 ? `${lista[0]} mandou boa` : lista.length === 2 ? `${lista.join(' e ')} mandaram boa` : `${lista.slice(0, 2).join(', ')} e mais ${lista.length - 2} mandaram boa`
  return { pessoas: ps, euMandei, frase, textos: rs.filter((r) => r.texto).map((r) => ({ person: pessoa(db, r.personId)!, texto: r.texto! })) }
}
/** Comentários de um post, do mais antigo pro mais novo. */
export const comentarios = (db: DB, postId: string) =>
  db.comments.filter((c) => c.postId === postId && jaAconteceu(db, c.em)).sort((a, b) => ms(a.em) - ms(b.em)).map((c) => ({ ...c, person: pessoa(db, c.personId)! }))

export interface FeedItem {
  post: Post
  autor: Person
  com: Person[]
  activity: Activity | null
  grupo: Group | null
  reacoes: ReturnType<typeof reacoes>
  comentarios: number
  meu: boolean
}
/** Feed (CFeed): filtro 'todos' | 'grupos' | 'eu' | id de filtro salvo; sem silenciados, sem futuro, sem recados de mural. */
export function feed(db: DB, filtro = db.settings.feed.filtro): FeedItem[] {
  const grupos = meusGrupos(db).map((g) => g.id)
  const visiveis = new Set([db.meId, ...db.people.filter((p) => p.amigo).map((p) => p.id), ...grupos.flatMap((g) => membros(db, g).map((p) => p.id))])
  const salvo = db.settings.feed.filtrosSalvos.find((f) => f.id === filtro)
  const silenciados = new Set(db.settings.feed.silenciados)
  return db.posts
    .filter((p) => p.tipo !== 'recado' && jaAconteceu(db, p.em))
    .filter((p) => [p.autorId, ...p.comIds].some((id) => visiveis.has(id)))
    .filter((p) => !silenciados.has(p.autorId) || p.comIds.includes(db.meId))
    .filter((p) => {
      const dentro = [p.autorId, ...p.comIds]
      const a = p.activityId ? db.activities.find((x) => x.id === p.activityId) : null
      if (filtro === 'eu') return dentro.includes(db.meId)
      if (filtro === 'grupos') return !!p.grupoId && grupos.includes(p.grupoId)
      if (salvo?.grupoId) return p.grupoId === salvo.grupoId
      if (salvo?.modalidade) return a?.modalidade === salvo.modalidade
      return true
    })
    .sort((a, b) => ms(b.em) - ms(a.em))
    .map((p) => ({ post: p, autor: pessoa(db, p.autorId)!, com: pessoas(db, p.comIds), activity: p.activityId ? db.activities.find((x) => x.id === p.activityId) ?? null : null, grupo: p.grupoId ? grupo(db, p.grupoId) ?? null : null, reacoes: reacoes(db, p.id), comentarios: comentarios(db, p.id).length, meu: p.autorId === db.meId || p.comIds.includes(db.meId) }))
}
/** Quem dos meus grupos treinou essa semana e quantos treinos somados (CFeed: "14 treinos somados"). */
export function quemTreinouSemana(db: DB) {
  const seg = segundaDe(db.clock)
  const ids = Array.from(new Set([db.meId, ...meusGrupos(db).flatMap((g) => membros(db, g.id).map((p) => p.id))]))
  const linhas = ids.map((id) => ({ person: pessoa(db, id)!, treinos: treinosDe(db, id, seg, addDias(seg, 6)).length })).filter((l) => l.treinos > 0)
  return { pessoas: linhas.map((l) => l.person), total: linhas.reduce((s, l) => s + l.treinos, 0) }
}
/** Recados do mural do grupo (só o grupo vê). */
export const mural = (db: DB, grupoId: string) =>
  db.posts.filter((p) => p.tipo === 'recado' && p.grupoId === grupoId && jaAconteceu(db, p.em)).sort((a, b) => ms(a.em) - ms(b.em)).map((p) => ({ ...p, autor: pessoa(db, p.autorId)! }))
/** Atividade do grupo no Início (modo Leve): os últimos treinos dos outros, com "Boa!"/"Mandou". */
export function atividadeDoGrupo(db: DB, n = 2) {
  return feed(db, 'grupos').filter((f) => f.post.tipo === 'treino' && f.post.autorId !== db.meId).slice(0, n)
}

// ─────────────────────────── avisos ───────────────────────────
/** Avisos que já chegaram, do mais novo pro mais velho, separados em agora / pra responder / semana / antes. */
export function avisos(db: DB) {
  const lista = db.notifications.filter((n) => jaAconteceu(db, n.em)).sort((a, b) => ms(b.em) - ms(a.em))
  const seg = segundaDe(db.clock)
  const responder = lista.filter((n) => (n.tipo === 'convite-grupo' || n.tipo === 'convite-treino') && !n.respondido)
  const agora = lista.filter((n) => !responder.includes(n) && !n.lido && agoraMs(db) - ms(n.em) < 3 * 3600_000)
  const semana = lista.filter((n) => !responder.includes(n) && !agora.includes(n) && diaBR(n.em) >= addDias(seg, -1))
  const antes = lista.filter((n) => !responder.includes(n) && !agora.includes(n) && !semana.includes(n))
  return { todos: lista, agora, responder, semana, antes, naoLidos: lista.filter((n) => !n.lido).length }
}
/** Quantos avisos novos (o número do sino). */
export const avisosNaoLidos = (db: DB) => db.notifications.filter((n) => !n.lido && jaAconteceu(db, n.em)).length
/** O aviso de treino surpresa aberto agora (se houver) e quem já registrou. */
export function surpresaAberta(db: DB, grupoId?: string) {
  const s = db.surprises.find((x) => (!grupoId || x.grupoId === grupoId) && jaAconteceu(db, x.avisoEm) && agoraMs(db) <= ms(x.ate))
  if (!s) return null
  const registros = s.registros.filter((r) => jaAconteceu(db, r.em)).map((r) => ({ ...r, person: pessoa(db, r.personId)! }))
  const total = membros(db, s.grupoId).length
  return { surprise: s, grupo: grupo(db, s.grupoId)!, registros, total, euRegistrei: registros.some((r) => r.personId === db.meId) }
}

// ─────────────────────────── passe ───────────────────────────
/** Tudo do passe numa chamada (CPasse e afins). */
export function passe(db: DB) {
  const eu = me(db)
  const lp = levelProgress(eu.xp)
  const t = temporadaAgora(db)
  const gratis = db.rewards.filter((r) => r.faixa === 'gratis')
  const premium = db.rewards.filter((r) => r.faixa === 'premium')
  const marcos = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]
  return {
    xp: eu.xp,
    nivel: lp.nivel,
    progresso: lp,
    temporada: t.temporada,
    semana: t.semana,
    faltamDias: t.faltamDias,
    proximoGratis: nextFreePrize(db),
    proximoMarco: nextMilestone(db),
    projecao: projecaoFim(db),
    media: mediaSemanal(db),
    gratisGanhos: gratis.filter((r) => r.estado !== 'bloqueado').length,
    premiumAlcancados: premium.filter((r) => r.estado === 'alcancado').length,
    premiumTotal: premium.length,
    esperando: esperandoPorVoce(db),
    prontos: prontosPraAbrir(db),
    premium: temPremium(db),
    estrelas: lp.estrelas,
    marcosAlcancados: marcos.filter((m) => lp.nivel >= m).length,
    proximoMarcoNumero: marcos.find((m) => m > lp.nivel) ?? null,
  }
}
/** A trilha (1 a 50): por nível, o prêmio grátis, o Premium, se é o atual e quanto falta. */
export function trilha(db: DB) {
  const xp = me(db).xp
  const atual = levelForXP(xp)
  return db.passLevels.map((l) => ({
    nivel: l.nivel,
    xpAcumulado: l.xpAcumulado,
    marco: l.marco,
    gratis: db.rewards.find((r) => r.nivel === l.nivel && r.faixa === 'gratis') as Reward,
    premium: db.rewards.find((r) => r.nivel === l.nivel && r.faixa === 'premium') ?? null,
    atual: l.nivel === atual,
    alcancado: l.nivel <= atual,
    faltam: Math.max(0, l.xpAcumulado - xp),
  }))
}
/** Trilha extra (depois do 50): estrelas a cada 600 XP. */
export function trilhaExtra(db: DB, n = 5) {
  const xp = me(db).xp
  return Array.from({ length: n }, (_, i) => ({ estrela: i + 1, xp: 9000 + (i + 1) * 600, ganha: xp >= 9000 + (i + 1) * 600, titulo: i + 1 === 5 ? 'Estrela do Bonde' : null }))
}
/** Prêmios de verdade esperando (retirar, escolher turma, ativar): pulseira, aula aberta, academia. */
export const esperandoPorVoce = (db: DB) => db.rewards.filter((r) => ['retirar', 'escolher', 'ativar', 'cupom'].includes(r.estado)).sort((a, b) => a.nivel - b.nivel || (a.faixa === 'gratis' ? -1 : 1))
/** Prêmios "pronto pra abrir". */
export const prontosPraAbrir = (db: DB) => db.rewards.filter((r) => r.estado === 'pronto').sort((a, b) => a.nivel - b.nivel)
/** 'Moldura de avatar dourada "Largada"' → 'moldura de avatar dourada “Largada”'; corta a explicação depois de ':' ou '('. */
function nomeCurtoPremio(nome: string) {
  const n = (nome.split(/\s*[:(]/)[0].trim() || nome).replace(/"([^"]*)"/g, '\u201c$1\u201d')
  return n.charAt(0).toLowerCase() + n.slice(1)
}
/** "No Premium você já teria": os Premium alcançados e a frase que começa pelo que tem valor. */
export function jaTeria(db: DB) {
  const lista = db.rewards.filter((r) => r.faixa === 'premium' && r.estado === 'alcancado')
  const valor = lista.filter((r) => r.tipo === 'fisico' || r.tipo === 'servico')
  const curtos = valor.map((r) => (r.refs.includes('fisico:pulseira-dourada') ? 'pulseira dourada' : r.refs.includes('fisico:bone') ? 'boné' : '1 mês na academia'))
  // sem físico nem serviço alcançado (o Léo no começo), a frase nomeia os 2 primeiros prêmios, nunca só "e mais N"
  const nomes = curtos.length ? curtos : lista.slice(0, 2).map((r) => nomeCurtoPremio(r.nome))
  const resto = lista.length - nomes.length
  const frase = !lista.length ? '' : resto ? `${nomes.join(', ')} e mais ${resto}` : nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0]
  return { lista, total: lista.length, frase, porTipo: lista.reduce<Record<string, number>>((a, r) => ((a[r.tipo] = (a[r.tipo] ?? 0) + 1), a), {}) }
}
/** Premium que ainda vem até o fim (CPremium: "mais 5, no seu ritmo"). */
export function premiumFuturos(db: DB) {
  const xp = me(db).xp
  return db.rewards.filter((r) => r.faixa === 'premium' && r.estado === 'bloqueado').map((r) => ({ reward: r, faltam: passLevel(r.nivel).xpAcumulado - xp }))
}
/** Prêmio pelo id, com o nível e o cupom. */
export function premio(db: DB, id: string) {
  const r = db.rewards.find((x) => x.id === id)
  if (!r) return null
  const coupon = r.couponId ? db.coupons.find((c) => c.id === r.couponId) ?? null : null
  const trava = r.travaTreinos ? { feitos: Math.min(r.travaTreinos, treinosForaDeCasa(db)), precisa: r.travaTreinos } : null
  return { reward: r, level: passLevel(r.nivel), coupon, trava, evento: coupon?.eventId ? db.events.find((e) => e.id === coupon.eventId) ?? null : null }
}
/** Estrelas da temporada no Perfil: marcos alcançados (7 de 10 no seed) e o próximo. */
export function estrelasDosMarcos(db: DB) {
  const n = levelForXP(me(db).xp)
  const marcos = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]
  return { feitos: marcos.filter((m) => n >= m).length, total: 10, proximo: marcos.find((m) => m > n) ?? null, proximoNome: (() => { const p = marcos.find((m) => m > n); return p ? passLevel(p).gratis.rotulo ?? '' : '' })() }
}

// ─────────────────────────── missões ───────────────────────────
/** Missões: prontas (com o XP somado), abertas do dia, da semana e mega, e as futuras. */
export function missoes(db: DB) {
  const minhas = db.missions.filter((m) => m.personId === db.meId)
  const prontas = minhas.filter((m) => m.estado === 'pronta')
  const ordem = { dia: 0, semana: 1, mega: 2 } as const
  return {
    prontas,
    xpProntas: prontas.reduce((s, m) => s + m.xp, 0),
    abertas: minhas.filter((m) => m.estado === 'aberta' && (m.tipo !== 'dia' || m.dia === hoje(db))).sort((a, b) => ordem[a.tipo] - ordem[b.tipo]),
    futuras: minhas.filter((m) => m.estado === 'futura'),
    resgatadas: minhas.filter((m) => m.estado === 'resgatada'),
    doDiaProntas: prontas.filter((m) => m.tipo === 'dia').length,
  }
}

// ─────────────────────────── figurinhas ───────────────────────────
/** Álbum (T1 de 16 ou Ouro de 10): figurinhas com "tenho", data, e a próxima quase ganha. */
export function album(db: DB, qual: 'T1' | 'ouro' = 'T1') {
  const meus = new Map(db.userStickers.filter((u) => u.personId === db.meId).map((u) => [u.stickerId, u.ganhoEm]))
  const lista = db.stickers.filter((s) => s.album === qual).map((s) => ({ ...s, tenho: meus.has(s.id), ganhoEm: meus.get(s.id) ?? null }))
  const xp = me(db).xp
  const proxima = lista.find((s) => !s.tenho) ?? null
  return { lista, total: lista.length, ganhas: lista.filter((s) => s.tenho).length, proxima: proxima ? { ...proxima, faltam: Math.max(0, passLevel(proxima.nivel).xpAcumulado - xp) } : null, faltamNiveis: lista.filter((s) => !s.tenho).map((s) => s.nivel) }
}
/** Figurinha pelo id. */
export const figurinha = (db: DB, id: string): Sticker | undefined => db.stickers.find((s) => s.id === id)

// ─────────────────────────── perfil e personalização ───────────────────────────
/** Patente (só o nome, só no Perfil) e a próxima. */
export const patente = (db: DB) => patenteForXP(me(db).xpVida)
/** O que pode ser usado de cada catálogo: 'em-uso' | 'ganho' | 'gratis' | 'alcancado' (Premium sem Premium) | 'bloqueado' (com o nível). */
export type ItemEstado = 'em-uso' | 'ganho' | 'gratis' | 'alcancado' | 'premium' | 'bloqueado'
function estadoItem(db: DB, origem: string, nivel: number | null, tem: boolean, emUso: boolean): ItemEstado {
  if (emUso) return 'em-uso'
  if (tem) return origem === 'gratis' || origem === 'tema' || origem === 'sistema' ? 'gratis' : 'ganho'
  if (origem === 'premium') return nivel !== null && levelForXP(me(db).xp) >= nivel ? 'alcancado' : 'premium'
  return 'bloqueado'
}
/** Temas com origem e estado (Grátis, Ganho, Passe N, Premium/Alcançado). */
export function temasDisponiveis(db: DB) {
  return db.themes.map((t) => ({ ...t, estado: estadoItem(db, t.origem, t.nivel, db.inventory.temas.includes(t.id), db.settings.tema === t.id), liberado: db.inventory.temas.includes(t.id) }))
}
/** Paletas do tema (as do tema, as ganhas na trilha e Sua cor). */
export function paletasDoTema(db: DB, tema: Tema = db.settings.tema) {
  return db.palettes.filter((p) => p.temas.includes(tema)).map((p) => ({ ...p, liberada: db.inventory.paletas.includes(p.id), estado: estadoItem(db, p.origem, p.nivel, db.inventory.paletas.includes(p.id), db.settings.paletaPasse ? db.settings.paletaPasse === p.id : db.settings.paleta === p.paleta && (p.paleta !== 'livre' || p.id === 'livre')) }))
}
/** Ícones do app com estado. */
export const iconesDisponiveis = (db: DB) => db.icons.map((i) => ({ ...i, liberado: db.inventory.icones.includes(i.id), estado: estadoItem(db, i.origem, i.nivel, db.inventory.icones.includes(i.id), db.settings.icone === i.id) }))
/** Títulos ganhos e os que ainda saem no passe. */
export const titulosDisponiveis = (db: DB) => db.titles.map((t) => ({ ...t, liberado: db.inventory.titulos.includes(t.id), estado: estadoItem(db, t.origem, t.nivel, db.inventory.titulos.includes(t.id), me(db).titulo === t.id) }))
/** Molduras de avatar com estado. */
export const moldurasDisponiveis = (db: DB) => db.frames.map((f) => ({ ...f, liberada: db.inventory.molduras.includes(f.id), estado: estadoItem(db, f.origem, f.nivel, db.inventory.molduras.includes(f.id), me(db).moldura === f.id) }))
/** Fundos do cartão de postar (do tema e os cartões de story do passe). */
export const fundosDoCartao = (db: DB) => db.cardBackgrounds.map((c) => ({ ...c, liberado: db.inventory.cartoes.includes(c.id), estado: estadoItem(db, c.origem, c.nivel, db.inventory.cartoes.includes(c.id), db.settings.cartao.fundo === c.id) }))
/** Adesivos do cartão (pacotes TB3, medalhas e figurinhas ganhas). */
export function adesivosDoCartao(db: DB) {
  const fig = new Set(db.userStickers.filter((u) => u.personId === db.meId).map((u) => u.stickerId))
  return db.cardStickers.map((a) => ({ ...a, liberado: a.origem === 'gratis' || (a.id === 'reta-final' ? db.inventory.medalhas.includes('reta-final') : a.stickerId ? fig.has(a.stickerId) : db.inventory.adesivos.length > 0), noCartao: db.settings.cartao.adesivos.includes(a.id) }))
}
/** Vitrine de alguém: números escolhidos já calculados. */
export function vitrine(db: DB, personId = db.meId) {
  const p = pessoa(db, personId)!
  const t = resumoTemporada(db, personId)
  const valores: Record<string, { valor: string; label: string }> = {
    treinos: { valor: String(t.treinos), label: 'treinos' },
    emGrupo: { valor: String(t.emGrupo), label: 'em grupo' },
    sozinho: { valor: String(t.sozinho), label: 'sozinho' },
    pctGalera: { valor: `${t.pctGalera}%`, label: 'com a galera' },
    nivelPasse: { valor: String(levelForXP(p.xp)), label: 'nível no passe' },
    kmMes: { valor: fmtKm(resumoMes(db, personId).km), label: `km em ${resumoMes(db, personId).mes}` },
  }
  return { person: p, numeros: p.numerosVitrine.map((k) => ({ id: k, ...valores[k] })), todos: valores, figurinhas: p.figurinhasDestaque.map((id) => figurinha(db, id)).filter(Boolean) as Sticker[], titulo: db.titles.find((t) => t.id === p.titulo) ?? null, moldura: db.frames.find((f) => f.id === p.moldura) ?? null, patente: patenteForXP(p.xpVida).atual.nome, grupos: meusGrupos(db) }
}
/** Widgets do Início na ordem, já filtrados pelo modo (o que não vale no modo some). */
export function inicio(db: DB) {
  const m = db.settings.modoJogo
  return db.settings.inicio.map((s) => ({ ...s, def: db.homeWidgets.find((w) => w.id === s.id)!, vale: !!db.homeWidgets.find((w) => w.id === s.id)?.modos.includes(m) })).filter((s) => s.def)
}
/** Widgets da galeria (os que ainda não estão no Início). */
export const galeriaWidgets = (db: DB) => db.homeWidgets.filter((w) => !db.settings.inicio.some((s) => s.id === w.id)).map((w) => ({ ...w, travado: w.precisa === 'saude' && !db.settings.privacidade.saudeCelular, foraDoModo: !w.modos.includes(db.settings.modoJogo) }))
/** Saber se um widget está visível no Início. */
export const widgetVisivel = (db: DB, id: WidgetId) => !!db.settings.inicio.find((s) => s.id === id && s.visivel)

// ─────────────────────────── dicas, receitas, rotinas ───────────────────────────
/** Dicas publicadas até agora, das mais novas pras mais antigas. */
export const dicas = (db: DB) => db.tips.filter((t) => jaAconteceu(db, t.publicadaEm)).sort((a, b) => ms(b.publicadaEm) - ms(a.publicadaEm))
/**
 * A dica do dia (Início, Dicas, widget). É a dica marcada (destaqueDoDia) até a pessoa ler essa; depois disso,
 * a carta mais nova publicada depois dela vira a do dia: a carta 07 abre às 06h50 de sábado e passa a ser a
 * dica do dia depois da corrida, no domingo e até sair outra carta. Sem marcada, a mais nova.
 */
export function dicaDoDia(db: DB): Tip | undefined {
  const ds = dicas(db)
  const marcada = ds.find((t) => t.destaqueDoDia)
  const lida = !!marcada?.lidaEm && jaAconteceu(db, marcada.lidaEm)
  const novaCarta = ds.find((t) => t.carta != null && t !== marcada && (!marcada || ms(t.publicadaEm) > ms(marcada.publicadaEm)))
  if (marcada && (!lida || !novaCarta)) return marcada
  return novaCarta ?? marcada ?? ds[0]
}
/** Dicas novas hoje (o cabeçalho de Dicas: "2 novas do Roger e da Ana hoje"). */
export const dicasNovasHoje = (db: DB) => dicas(db).filter((t) => diaBR(t.publicadaEm) === hoje(db))
/** "Pra você": dicas dos temas e de quem você escolheu, no formato preferido primeiro. */
export function dicasPraVoce(db: DB) {
  const p = db.settings.dicas
  return dicas(db)
    .filter((t) => p.deQuem === 'os-dois' || t.autorId === p.deQuem || t.autorId === 'ambos')
    .filter((t) => t.temas.some((x) => p.temas.includes(x)) || t.formato === 'ele-disse')
    .sort((a, b) => Number(b.formato === p.formato) - Number(a.formato === p.formato))
}
/** Sequência de leitura de dicas (0 XP): dias seguidos lendo e a semana seg a dom. */
export function habitoDicas(db: DB) {
  const lidos = new Set(db.tips.filter((t) => t.lidaEm && jaAconteceu(db, t.lidaEm)).map((t) => diaBR(t.lidaEm!)))
  let n = 0
  let d = lidos.has(hoje(db)) ? hoje(db) : addDias(hoje(db), -1)
  while (lidos.has(d)) {
    n++
    d = addDias(d, -1)
  }
  const seg = segundaDe(db.clock)
  const sem = semanaDaTemporada(db.clock)
  const evs = db.xpEvents.filter((e) => e.personId === db.meId && e.semana === sem)
  return { dias: n, leuHoje: lidos.has(hoje(db)), semana: Array.from({ length: 7 }, (_, i) => ({ dia: addDias(seg, i), leu: lidos.has(addDias(seg, i)), futuro: addDias(seg, i) > hoje(db) })), quizzes: evs.filter((e) => e.tipo === 'quiz').length, receitas: evs.filter((e) => e.tipo === 'receita').length }
}
/** Receita com porções e trocas aplicadas (ingredientes e passos prontos pra mostrar). */
export function receitaEscalada(db: DB, id: string, porcoes?: number) {
  const r = db.recipes.find((x) => x.id === id)
  if (!r) return null
  const n = porcoes ?? r.porcoes
  const f = n / r.porcoesPadrao
  const fmt = (q: number) => {
    const v = Math.round(q * f * 2) / 2
    const inteiro = Math.floor(v)
    return v % 1 ? (inteiro ? `${inteiro} e ½` : '½') : String(v)
  }
  const ingredientes = r.ingredientes.map((i) => {
    const trocado = r.trocas.semLactose && i.lactose && i.trocaSemLactose
    return { ...i, nome: trocado ? i.trocaSemLactose! : i.nome, quantidade: i.texto ?? `${fmt(i.qtd)}${i.unidade ? ' ' + i.unidade : ''}`, trocado: !!trocado }
  })
  const ovos = r.ingredientes.find((i) => i.nome === 'Ovos')
  const passos = r.passos.map((p) => p.replace('{Ovos}', ovos ? fmt(ovos.qtd) : '').replace('{queijo}', r.trocas.semLactose ? 'queijo sem lactose' : 'queijo').replace('{iogurte}', r.trocas.semLactose ? 'iogurte sem lactose' : 'iogurte'))
  return { recipe: r, porcoes: n, ingredientes, passos, personalizado: n !== r.porcoesPadrao || r.trocas.semLactose || r.trocas.vegetariana, fizeram: pessoas(db, r.fizeramIds) }
}
/** Minha rotina atual (a que tem progresso) com o treino da semana. */
export function minhaRotina(db: DB) {
  const r = db.routines.find((x) => x.progresso)
  if (!r || !r.progresso) return null
  const sem = r.progresso.semanaAtual
  const fase = r.fases.findIndex((f) => f.semanas.includes(sem))
  const treinos = r.treinos.filter((t) => t.semana === sem)
  const feitos = r.progresso.feitos
  return { rotina: r, semana: sem, fase: fase + 1, faseNome: r.fases[fase]?.nome ?? '', fases: r.fases.length, feitos, proximo: treinos.find((t) => !feitos.some((f) => f.treino === t.n)) ?? null, treinosDaSemana: treinos }
}

// ─────────────────────────── profissionais e cupons ───────────────────────────
/** Profissionais com filtros (tipo, cidade, aceita Vale). Roger e Ana nunca aparecem aqui. */
export function profissionais(db: DB, f: { tipo?: string; cidade?: string; vale?: boolean; busca?: string } = {}) {
  const b = f.busca?.toLowerCase().trim()
  return db.professionals.filter((p) => (!f.tipo || f.tipo === 'todos' || p.tipo === f.tipo || (f.tipo === 'corrida' && p.tipo === 'personal')) && (!f.cidade || f.cidade === 'Baixada' || p.cidade === f.cidade) && (!f.vale || p.aceitaVale) && (!b || `${p.nome} ${p.profissao} ${p.especialidades.join(' ')} ${p.bairro} ${p.cidade}`.toLowerCase().includes(b)))
}
/** Cupons ativos (QR + código de 8 caracteres). */
export const cupons = (db: DB) => db.coupons.filter((c) => !c.usado && ms(c.validoAte) >= agoraMs(db))

// ─────────────────────────── saúde ───────────────────────────
/** Saúde do dia (só a pessoa vê): minutos, passos e copos. */
export const saudeHoje = (db: DB) => ({ minutos: db.health.minutosHoje, passos: db.health.passosHoje, copos: db.health.copos[hoje(db)] ?? 0, permitido: db.settings.privacidade.saudeCelular })

// ─────────────────────────── ao vivo (simulado) ───────────────────────────
/**
 * Retrato do treino ao vivo depois de `segundos` (o mapa e os números da CAoVivo).
 * Simulação determinística: cada um anda no seu ritmo; posição só pra quem está na sessão.
 */
export function aoVivo(db: DB, sessionId: string, segundos: number) {
  const s = db.sessions.find((x) => x.id === sessionId)
  if (!s) return null
  const place = db.places.find((p) => p.id === s.placeId)
  const meta = s.metaKm ?? 5
  const rota = rotaVolta(place?.pos ?? [-22.786, -43.311], meta, hash(sessionId))
  const parts = db.sessionParticipants.filter((p) => p.sessionId === sessionId && (p.presente || p.rsvp === 'vou'))
  const ritmos: Record<string, number> = { yuri: 372, roger: 364, ana: 371, ju: 690, marcos: 700, lucas: 680 }
  const pessoasNaRota = parts.map((p) => {
    const ritmo = ritmos[p.personId] ?? 400
    const km = Math.min(meta, segundos / ritmo)
    return { person: pessoa(db, p.personId)!, km: Math.round(km * 100) / 100, pos: pontoNaRota(rota, km), ritmo }
  })
  const eu = pessoasNaRota.find((p) => p.person?.id === db.meId) ?? pessoasNaRota[0]
  const km = eu?.km ?? 0
  const prev = previsaoXP(db, sessionId)
  return {
    session: s,
    rota,
    pessoas: pessoasNaRota.map((p) => ({ ...p, distM: Math.round(Math.abs(p.km - km) * 1000), esperando: p.km >= meta })),
    km,
    tempoSeg: segundos,
    ritmoAgora: eu ? eu.ritmo - 2 : 0,
    ritmoMedio: km ? segundos / km : 0,
    metaKm: meta,
    faltamKm: Math.max(0, Math.round((meta - km) * 10) / 10),
    pct: Math.min(100, Math.round((km / meta) * 100)),
    xpGarantido: prev.garantido,
    xpNoFim: prev.noFim,
    previsao: prev,
  }
}

// ─────────────────────────── retrospectiva e fim de temporada ───────────────────────────
/** A retrospectiva do mês (CRetro): treinos, grupo/sozinho, km, encontros, dupla, horário, sequência, figurinhas, patente, nível. */
export function retrospectiva(db: DB, quando: string = db.clock) {
  const r = resumoMes(db, db.meId, quando)
  const { de, ate } = mesDe(quando)
  const figs = db.userStickers.filter((u) => u.personId === db.meId && diaBR(u.ganhoEm) >= de && diaBR(u.ganhoEm) <= ate && jaAconteceu(db, u.ganhoEm))
  const encontros = db.events.filter((e) => e.tipo === 'encontro' && e.checkinEm && diaBR(e.checkinEm) >= de && diaBR(e.checkinEm) <= ate && jaAconteceu(db, e.checkinEm)).length
  const g = grupoPrincipal(db)
  const ultimaPatente = db.notifications.filter((n) => n.tipo === 'patente' && jaAconteceu(db, n.em)).sort((a, b) => ms(b.em) - ms(a.em))[0]
  return {
    ...r,
    encontros,
    dupla: r.comQuem[0] ?? null,
    sequencia: g ? sequencia(db, g.id) : null,
    grupo: g ?? null,
    figurinhas: figs.map((u) => figurinha(db, u.stickerId)!).filter(Boolean),
    album: album(db),
    patente: patente(db).atual.nome,
    subiuDePatente: ultimaPatente && diaBR(ultimaPatente.em) >= de ? { nome: patente(db).atual.nome, em: ultimaPatente.em } : null,
    nivel: levelForXP(me(db).xp),
  }
}
/** O fim da temporada (CPasseFim): números, trilha fechada, estrelas, o que fica pra sempre e a prévia da T2. */
export function fimDaTemporada(db: DB) {
  const t = db.seasons.find((s) => s.id === 'T1')!
  const r = resumoTemporada(db)
  const lp = levelProgress(me(db).xp)
  const evs = [...db.xpEvents].filter((e) => e.personId === db.meId).sort((a, b) => ms(a.em) - ms(b.em))
  let acc = 0
  let nivel50: string | null = null
  const estrelas: string[] = []
  for (const e of evs) {
    acc += e.xp
    if (!nivel50 && acc >= 9000) nivel50 = e.em
    while (acc >= 9000 + (estrelas.length + 1) * 600) estrelas.push(e.em)
  }
  const g = grupoPrincipal(db)
  const gratis = db.rewards.filter((x) => x.faixa === 'gratis' && x.estado !== 'bloqueado')
  return {
    temporada: t,
    proxima: db.seasons.find((s) => s.id === 'T2') ?? null,
    ...r,
    xp: me(db).xp,
    nivel: lp.nivel,
    estrelas: lp.estrelas,
    nivel50Em: nivel50,
    diasAntesDoFim: nivel50 ? difDias(diaBR(nivel50), t.fim) : null,
    estrelasEm: estrelas,
    sequencia: g ? sequencia(db, g.id).semanas : 0,
    grupo: g ?? null,
    premiosGratis: gratis.length,
    titulos: db.inventory.titulos.filter((x) => db.titles.find((tt) => tt.id === x)?.origem === 'passe').length,
    temas: db.inventory.temas.filter((x) => ['sobrio', 'neon'].includes(x)),
    paletasPasse: db.inventory.paletas.filter((x) => db.palettes.find((p) => p.id === x)?.origem === 'passe'),
    album: album(db),
    patente: patente(db).atual.nome,
    turbosDados: db.inventory.turbosPresenteDados.map((x) => ({ ...x, person: pessoa(db, x.paraId)! })),
    foraDoApp: db.rewards.filter((x) => x.faixa === 'gratis' && (x.tipo === 'fisico' || x.tipo === 'servico') && x.estado !== 'bloqueado'),
  }
}

// ─────────────────────────── começo (persona iniciante) ───────────────────────────
/** O plano da 1ª semana de quem começa (CComeco): caminhadas de 25 min, 3 na semana, e o próximo prêmio de verdade. */
export function planoComeco(db: DB) {
  const seg = segundaDe(db.clock)
  const ts = treinosDe(db, db.meId, seg, addDias(seg, 6)).sort((a, b) => ms(a.inicio) - ms(b.inicio))
  const meta = db.settings.metaSemana
  const rot = minhaRotina(db)
  const pulseira = db.rewards.find((r) => r.id === 'g15')
  const fora = treinosForaDeCasa(db)
  return {
    meta,
    feitas: ts.length,
    minutosPorTreino: rot?.treinosDaSemana[0]?.totalMin ?? 25,
    minutos: ts.reduce((s, a) => s + a.duracaoMin, 0),
    metaMinutos: meta * (rot?.treinosDaSemana[0]?.totalMin ?? 25),
    caminhadas: Array.from({ length: meta }, (_, i) => ({ n: i + 1, treino: ts[i] ?? null })),
    rotina: rot,
    premiosGanhos: db.rewards.filter((r) => r.faixa === 'gratis' && r.estado !== 'bloqueado').length,
    pulseira: pulseira ? { treinosFeitos: fora, treinosPrecisa: pulseira.travaTreinos ?? 6, faltamTreinos: Math.max(treinosParaXP(db, Math.max(0, passLevel(15).xpAcumulado - me(db).xp)), (pulseira.travaTreinos ?? 6) - fora) } : null,
    convite: convitesPendentes(db).find((i) => i.tipo === 'treino') ?? null,
  }
}

export type { Notification, Modalidade }
