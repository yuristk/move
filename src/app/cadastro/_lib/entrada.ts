// Leituras do fluxo de primeiro uso (boas-vindas, cadastro, permissões e começo).
// Quase tudo só lê o DB (XP e nível vêm da economia; aqui só se escolhe o que mostrar e como dizer).
// A única ação é entrarNoGrupoDoConvite, que usa o answerInvite da economia.
import type { DB, Group, Modalidade, Person, Session } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addDias, answerInvite, diaBR, diaSemana, horaCurta, LARGADA_TREINOS, levelForXP, meDe, ms, passLevel } from '@/lib/economy'

const FEM = new Set(['ana', 'ju', 'duda', 'bia', 'carla', 'carol', 'patricia', 'renata', 'luciana'])
/** "Ele" ou "Ela" (os nomes do seed; o resto pelo final do nome). */
export const ele = (p: Person) => (FEM.has(p.id) || /a$/i.test(p.nome) ? 'Ela' : 'Ele')
/** "o Roger" ou "a Ana". */
export const comArtigo = (p: Person) => `${ele(p) === 'Ela' ? 'a' : 'o'} ${p.nome}`
/** "Roger", "Roger e Ana", "Jú, Lucas e Bia". */
export function juntar(nomes: string[]) {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}
/** Nome de quem está com o celular (apelido primeiro). */
export const nomeDe = (p: Person | undefined) => (p ? p.apelido || p.nome : '')

const DIA_NOME = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
/** "Hoje, 6h15", "Amanhã, 19h", "Sábado, 6h15" (sem passar de uma semana). */
export function quando(db: DB, inicio: string) {
  const dia = diaBR(inicio)
  const hj = S.hoje(db)
  if (dia === hj) return `Hoje, ${horaCurta(inicio)}`
  if (dia === addDias(hj, 1)) return `Amanhã, ${horaCurta(inicio)}`
  return `${DIA_NOME[diaSemana(dia)]}, ${horaCurta(inicio)}`
}
export const nomeDoDia = (dia: string) => DIA_NOME[diaSemana(dia)]

export const NOME_MODALIDADE: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Em casa' }
/** "caminhada", "corrida", "treino de academia" (pra frases). */
export const modalidadeFrase: Record<Modalidade, string> = { corrida: 'corrida', caminhada: 'caminhada', academia: 'academia', natacao: 'natação', funcional: 'funcional', 'em-casa': 'treino em casa' }
/** "caminhar", "correr" (pra verbos de botão). */
export const verbo: Record<Modalidade, string> = { corrida: 'correr', caminhada: 'caminhar', academia: 'treinar', natacao: 'nadar', funcional: 'treinar', 'em-casa': 'treinar' }

/** Próxima sessão marcada de um grupo (depois de agora), opcionalmente só as que uma pessoa marcou. */
export function proximaDoGrupo(db: DB, grupoId: string, criadorId?: string): Session | null {
  const agora = ms(db.clock)
  return (
    db.sessions
      .filter((s) => s.grupoId === grupoId && (!criadorId || s.criadorId === criadorId) && s.status !== 'encerrada' && s.status !== 'cancelada' && ms(s.inicio) + s.duracaoMin * 60_000 >= agora)
      .sort((a, b) => ms(a.inicio) - ms(b.inicio))[0] ?? null
  )
}

/**
 * Quem está te esperando: o convite de grupo pendente (Roger chamou o Léo pro Trio) ou, pra quem já
 * está num grupo, o grupo principal. Devolve o grupo, as pessoas (quem chamou primeiro) e o próximo treino.
 */
export function quemTeEspera(db: DB): { grupo: Group; pessoas: Person[]; convite: boolean; proxima: Session | null } | null {
  const eu = S.me(db)
  const ativos = (gid: string) => db.groupMembers.filter((m) => m.grupoId === gid && m.status === 'ativo' && m.personId !== db.meId).map((m) => m.personId)
  // quem chegou pelo link de convite (/boas-vindas?convite=<pessoa>&grupo=<grupo>): o grupo do link, quem chamou primeiro
  const doLink = grupoDoConvite(db)
  if (doLink) {
    const de = eu.convidadoPor ?? null
    const ids = ativos(doLink.id)
    const ordem = de ? [de, ...ids.filter((id) => id !== de)] : ids
    return { grupo: doLink, pessoas: S.pessoas(db, ordem).slice(0, 2), convite: true, proxima: (de ? proximaDoGrupo(db, doLink.id, de) : null) ?? proximaDoGrupo(db, doLink.id) }
  }
  const convites = S.convitesPendentes(db).filter((i) => i.tipo === 'grupo' && i.grupoId)
  // quem chegou por convite: o grupo de quem chamou; quem já tem grupo: o principal; senão, qualquer convite
  const inv = (eu.convidadoPor ? convites.find((i) => i.deId === eu.convidadoPor) : undefined) ?? (S.grupoPrincipal(db) ? undefined : convites[0])
  const g = inv?.grupoId ? S.grupo(db, inv.grupoId) : S.grupoPrincipal(db)
  if (!g) return null
  const ids = db.groupMembers.filter((m) => m.grupoId === g.id && m.status === 'ativo' && m.personId !== db.meId).map((m) => m.personId)
  const ordem = inv ? [inv.deId, ...ids.filter((id) => id !== inv.deId)] : ids
  const pessoas = S.pessoas(db, ordem).slice(0, 2)
  // o próximo treino do grupo; quem chegou por convite vê primeiro o próximo que quem chamou marcou
  const doConvite = inv ? proximaDoGrupo(db, g.id, inv.deId) : null
  return { grupo: g, pessoas, convite: !!inv, proxima: doConvite ?? proximaDoGrupo(db, g.id) }
}

/**
 * O grupo do link de convite (guardado no "Criar conta" das boas-vindas), enquanto a pessoa ainda não
 * está nele. Depois que entra, vale o grupo principal de novo.
 */
export function grupoDoConvite(db: DB): Group | null {
  const eu = S.me(db)
  const gid = typeof eu.grupoDoConvite === 'string' ? eu.grupoDoConvite : null
  if (!gid) return null
  const g = S.grupo(db, gid)
  if (!g) return null
  const jaEsta = db.groupMembers.some((m) => m.grupoId === gid && m.personId === db.meId && m.status === 'ativo')
  return jaEsta ? null : g
}

/**
 * "Entrar no app" de quem veio por link de convite com grupo: aceita o convite (o do seed, se houver,
 * ou um novo de quem chamou) e a pessoa já entra no grupo, como o cartão das boas-vindas promete.
 * Devolve o grupo em que entrou (ou null).
 */
export function entrarNoGrupoDoConvite(d: DB): Group | null {
  const g = grupoDoConvite(d)
  const eu = meDe(d)
  if (!g) {
    if (eu.grupoDoConvite) eu.grupoDoConvite = null
    return null
  }
  let inv = d.invites.find((i) => i.tipo === 'grupo' && i.grupoId === g.id && i.paraId === d.meId && i.status === 'pendente')
  if (!inv) {
    inv = { id: `inv-link-${g.id}-${d.meId}`, tipo: 'grupo', grupoId: g.id, sessionId: null, deId: eu.convidadoPor ?? g.criadorId, paraId: d.meId, em: d.clock, status: 'pendente', texto: null }
    d.invites = d.invites.filter((i) => i.id !== inv!.id)
    d.invites.push(inv)
  }
  answerInvite(d, inv.id, true)
  eu.grupoDoConvite = null
  return g
}

/** "no Trio das 6h", "na Corrida da Praça", "na Caminhada com a Jú". */
export function noGrupo(g: Group) {
  const primeira = g.nome.split(/\s+/)[0] ?? ''
  return `${/a$/i.test(primeira) ? 'na' : 'no'} ${g.nome}`
}

/** O nível em que toda conta começa a temporada (os níveis com 0 XP vêm de presente: 1 e 2). */
export const nivelInicial = () => levelForXP(0)

/** Os presentes de toda temporada (níveis com 0 XP): figurinha Fundador e moldura Largada. */
export function presentesIniciais(db: DB) {
  const n = nivelInicial()
  const itens = Array.from({ length: n }, (_, i) => passLevel(i + 1).gratis)
  let figurinhaId = 'f01'
  let moldura = 'Largada'
  for (const g of itens) {
    const fig = (g.refs ?? []).find((r) => /^f\d+$/.test(r))
    if (fig) figurinhaId = fig
    const mol = (g.refs ?? []).find((r) => r.startsWith('frame:'))
    if (mol) moldura = db.frames.find((f) => f.id === mol.slice(6))?.nome ?? moldura
  }
  const completo = S.figurinha(db, figurinhaId)?.nome ?? 'Fundador T1'
  // "Fundador T1" → "Fundador" (o texto curto do desenho)
  return { nivel: n, figurinha: completo.replace(/\s+T\d+$/, ''), figurinhaCompleta: completo, moldura, figurinhaId }
}

/** Quantos treinos da Largada valem em dobro (os 6 primeiros: vem da regra da Largada da economia). */
export const TREINOS_LARGADA = LARGADA_TREINOS

/**
 * As 5 caras de "quem treinou junto hoje": quem treinou hoje em grupo e quem está numa sessão agora,
 * completadas por quem treinou nos últimos dias. Na pilha, quem é de hoje fica no meio (o destaque)
 * e quem é da semana vai nas pontas: Bia · Marcos, Jú, Lucas · Duda no sábado de manhã.
 */
export function quemTreinouHoje(db: DB, n = 5): Person[] {
  const hj = S.hoje(db)
  const agora = ms(db.clock)
  const nutris = new Set(db.people.filter((p) => p.papel === 'nutricionista').map((p) => p.id))
  const vistos: string[] = []
  const add = (id: string) => {
    if (id !== db.meId && !nutris.has(id) && !vistos.includes(id)) vistos.push(id)
  }
  const recentes = db.activities.filter((a) => a.validado && ms(a.inicio) <= agora).sort((a, b) => ms(b.inicio) - ms(a.inicio))
  for (const a of recentes) if (diaBR(a.inicio) === hj && a.emGrupo) add(a.personId)
  for (const p of db.sessionParticipants) {
    const s = db.sessions.find((x) => x.id === p.sessionId)
    if (p.presente && s && (s.status === 'ao-vivo' || s.status === 'aberta') && ms(s.inicio) <= agora) add(p.personId)
  }
  const deHoje = vistos.slice(0, n)
  const amigos = new Set(db.people.filter((p) => p.amigo).map((p) => p.id))
  const semana = recentes.filter((a) => diaBR(a.inicio) >= addDias(hj, -6))
  for (const a of semana) if (amigos.has(a.personId)) add(a.personId)
  for (const a of semana) if (a.emGrupo) add(a.personId)
  for (const a of semana) add(a.personId)
  const daSemana = vistos.slice(deHoje.length, n)
  const antes = Math.floor(daSemana.length / 2)
  return S.pessoas(db, [...daSemana.slice(0, antes), ...deHoje, ...daSemana.slice(antes)])
}

/**
 * Gente que treina junto (pra mostrar no "O grupo te chama"): primeiro quem está treinando junto agora
 * (a caminhada do Marcos com a Jú e o Lucas, no sábado de manhã), depois quem mais treinou em grupo
 * nas duas últimas semanas.
 */
export function genteQueTreinaJunto(db: DB, n = 3): Person[] {
  const hj = S.hoje(db)
  const agora = ms(db.clock)
  const nutris = new Set(db.people.filter((p) => p.papel === 'nutricionista').map((p) => p.id))
  const ids: string[] = []
  const add = (id: string) => {
    if (id !== db.meId && !nutris.has(id) && !ids.includes(id)) ids.push(id)
  }
  for (const s of db.sessions) {
    if ((s.status !== 'ao-vivo' && s.status !== 'aberta') || ms(s.inicio) > agora) continue
    const juntos = db.sessionParticipants.filter((p) => p.sessionId === s.id && p.presente)
    if (juntos.length >= 2) juntos.forEach((p) => add(p.personId))
  }
  const conta = new Map<string, number>()
  for (const a of db.activities) {
    if (!a.validado || !a.emGrupo || a.personId === db.meId || ms(a.inicio) > agora || diaBR(a.inicio) < addDias(hj, -13)) continue
    conta.set(a.personId, (conta.get(a.personId) ?? 0) + 1)
  }
  ;[...conta.entries()].sort((a, b) => b[1] - a[1]).forEach(([id]) => add(id))
  return S.pessoas(db, ids).slice(0, n)
}

/** Amigos no app (sem as nutris, que já aparecem nos convites e nas dicas). */
export function amigosNoApp(db: DB, n = 3): Person[] {
  return db.people.filter((p) => p.amigo && p.id !== db.meId && p.papel !== 'nutricionista').slice(0, n)
}

/** O que cada momento quer dizer, pra frase do cabeçalho ("começando do zero"). */
export const MOMENTOS: Record<Person['momento'], { titulo: string; sub: string; curto: string }> = {
  zero: { titulo: 'Tô começando do zero', sub: 'Começa pela caminhada, sem pressa', curto: 'começando do zero' },
  para: { titulo: 'Treino, mas paro', sub: 'Falta companhia pra ter constância', curto: 'voltando com companhia' },
  firme: { titulo: 'Já treino firme', sub: 'Quero puxar meu grupo junto', curto: 'puxando o grupo' },
}
