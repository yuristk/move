// Lógica de leitura e ações pequenas do pacote "grupos" (CGrupos, CGrupo, CDesafios, CAgenda).
// Só lê o DB e chama a economia; XP e nível ficam sempre no src/lib/economy.ts.
import type { Challenge, DB, Group, GroupMember, Modalidade, Person, Session, TB3Event } from '@/lib/types'
import * as S from '@/lib/selectors'
import { answerInvite, addDias, diaBR, diaSemana, difDias, horaBR, horaCurta, ms, novoId, segundaDe, DIAS_CURTOS, MESES_CURTOS } from '@/lib/economy'
import { distKm, hash } from '@/data/geo'

// ───────────────────────── cara do grupo ─────────────────────────
/** A cor livre do grupo (o nome que o criador escolheu → a cor de referência; o tema corrige o contraste). */
export const CORES_GRUPO: { id: string; nome: string; hex: string }[] = [
  { id: 'azul', nome: 'azul', hex: '#3D7BFF' },
  { id: 'violeta', nome: 'violeta', hex: '#9B5CF6' },
  { id: 'amarela', nome: 'amarela', hex: '#F2B705' },
  { id: 'verde', nome: 'verde', hex: '#1FB36B' },
  { id: 'laranja', nome: 'laranja', hex: '#FF7A1A' },
  { id: 'rosa', nome: 'rosa', hex: '#F0469B' },
  { id: 'ciano', nome: 'ciano', hex: '#16B8C9' },
  { id: 'vermelha', nome: 'vermelha', hex: '#E5484D' },
]
export function corHex(g: Pick<Group, 'cor'>): string {
  if (g.cor?.startsWith('#')) return g.cor
  return CORES_GRUPO.find((c) => c.id === g.cor)?.hex ?? '#3D7BFF'
}

export type EmblemaId = Group['emblema']
export const EMBLEMAS: { id: EmblemaId; nome: string; d: string; dMini?: string; join?: boolean }[] = [
  // dMini: o desenho simplificado pro emblema pequenininho (o selo da capa no "Personalizar grupo")
  { id: 'sol', nome: 'sol nascendo', d: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 6V3M5.6 9.6L3.5 7.5M18.4 9.6l2.1-2.1M8 21h8', dMini: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 6V3' },
  { id: 'folha', nome: 'folha', d: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15zM5 19l8-8' },
  { id: 'estrela', nome: 'estrela', d: 'M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.3l-5.4 2.9 1.3-6-4.5-4 6-.6z', join: true },
  { id: 'raio', nome: 'raio', d: 'M13 3L5 14h6l-1 7 8-11h-6z', join: true },
  { id: 'chama', nome: 'chama', d: 'M12 3c1 3.5 4.5 5.5 4.5 10a4.5 4.5 0 0 1-9 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3.5-.8-5.5.5-9z' },
  { id: 'onda', nome: 'onda', d: 'M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0' },
]
export const emblemaDe = (id: string) => EMBLEMAS.find((e) => e.id === id) ?? EMBLEMAS[0]

/** Capas que quem cria pode escolher (as fotos do app). */
export const CAPAS: { src: string; alt: string; pos: string }[] = [
  { src: '/fotos/hero.jpg', alt: 'três amigos correndo ao amanhecer', pos: 'center 28%' },
  { src: '/fotos/caminhada.jpg', alt: 'duas pessoas caminhando num parque', pos: '60% 58%' },
  { src: '/fotos/grupo.jpg', alt: 'a galera correndo junta na areia', pos: '46% 60%' },
  { src: '/fotos/academia.jpg', alt: 'homem e mulher treinando na academia', pos: '53% 18%' },
  { src: '/fotos/amigos.jpg', alt: 'amigos depois do treino', pos: 'center 40%' },
  { src: '/fotos/amigas.jpg', alt: 'amigas treinando juntas', pos: 'center 40%' },
  { src: '/fotos/rua.jpg', alt: 'corrida na rua', pos: 'center 50%' },
  { src: '/fotos/casal.jpg', alt: 'casal treinando junto', pos: 'center 35%' },
]
export function capaPos(src: string) {
  return CAPAS.find((c) => c.src === src)?.pos ?? 'center 35%'
}
export function capaAlt(g: Group) {
  const c = CAPAS.find((x) => x.src === g.capa)
  return `Capa ${doGrupo(g)}${c ? `: ${c.alt}` : ''}`
}

export const MODALIDADES: { id: Modalidade; nome: string }[] = [
  { id: 'caminhada', nome: 'Caminhada' },
  { id: 'corrida', nome: 'Corrida' },
  { id: 'academia', nome: 'Academia' },
  { id: 'natacao', nome: 'Natação' },
]
export const nomeModalidade = (m: Modalidade) =>
  ({ corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Treino em casa' })[m] ?? m

// ───────────────────────── nomes e datas ─────────────────────────
const FEMININOS = new Set(['ana', 'ju', 'duda', 'bia', 'thais', 'carol', 'priscila', 'jessica', 'leticia', 'vanessa', 'kelly', 'aline', 'carla', 'patricia', 'renata', 'luciana'])
export const ehFeminino = (p: Pick<Person, 'id'> | undefined) => !!p && FEMININOS.has(p.id)
/** "a Ana", "o Roger" */
export const comArtigo = (p: Person | undefined) => (p ? `${ehFeminino(p) ? 'a' : 'o'} ${p.nome}` : '')
/** "da Jú", "do Roger" */
export const deArtigo = (p: Person | undefined) => (p ? `${ehFeminino(p) ? 'da' : 'do'} ${p.nome}` : '')

/** "Roger, Ana e você" (os outros primeiro, você no fim). */
export function nomesComVoce(db: DB, ids: string[]) {
  const outros = ids.filter((id) => id !== db.meId)
  const ordem = ids.includes(db.meId) ? [...outros, db.meId] : outros
  return S.juntarNomes(db, ordem)
}

export const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
/** 'SÁB' */
export const siglaDia = (dia: string) => DIAS_CURTOS[diaSemana(dia)].toUpperCase()
/** '1º dez' / '5 dez' */
export function diaMes(dia: string) {
  const [, m, d] = dia.split('-').map(Number)
  return `${d === 1 ? '1º' : d} ${MESES_CURTOS[m - 1]}`
}
/** "Hoje", "Amanhã", "Terça" */
export function nomeDiaRel(db: DB, dia: string) {
  const dd = difDias(S.hoje(db), dia)
  if (dd === 0) return 'Hoje'
  if (dd === 1) return 'Amanhã'
  if (dd === -1) return 'Ontem'
  return DIAS_LONGOS[diaSemana(dia)]
}
/** "Amanhã, 7h" · "Terça, 18h30" · "Hoje, 6h15" */
export function quandoCurto(db: DB, iso: string) {
  return `${nomeDiaRel(db, diaBR(iso))}, ${horaCurta(iso)}`
}
/** Para recados e convites: "ontem, 20h" · "hoje, 5h10" · "qua, 19h" · "12 nov" */
export function haQuanto(db: DB, iso: string) {
  const dd = difDias(diaBR(iso), S.hoje(db))
  const min = Math.round((ms(db.clock) - ms(iso)) / 60000)
  if (dd === 0 && min < 60) return min <= 1 ? 'agora' : `há ${min} min`
  if (dd === 0) return `hoje, ${horaCurta(iso)}`
  if (dd === 1) return `ontem, ${horaCurta(iso)}`
  if (dd < 7) return `${DIAS_CURTOS[diaSemana(diaBR(iso))]}, ${horaCurta(iso)}`
  return diaMes(diaBR(iso)).replace('º', '')
}
/** "em 25 min" · "agora" · "Hoje, 18h30" */
export function emQuanto(db: DB, iso: string) {
  const min = Math.round((ms(iso) - ms(db.clock)) / 60000)
  if (min > 0 && min <= 90) return `em ${min} min`
  if (min <= 0 && min > -60) return 'rolando agora'
  return quandoCurto(db, iso)
}

/** Lugar curto ("na praça", "na academia") para a linha de baixo. */
export function lugarCurto(db: DB, s: Pick<Session, 'placeId' | 'localTexto'>) {
  const p = s.placeId ? db.places.find((x) => x.id === s.placeId) : undefined
  if (!p) return s.localTexto ? `em ${s.localTexto}` : ''
  return { praca: 'na praça', piscina: 'na piscina', academia: 'na academia', retirada: `na ${p.nome}`, parque: 'no parque', pista: 'na pista' }[p.tipo] ?? `em ${p.nome}`
}

// ───────────────────────── grupos ─────────────────────────
export const meuVinculo = (db: DB, grupoId: string): GroupMember | undefined => db.groupMembers.find((m) => m.grupoId === grupoId && m.personId === db.meId)
export const souMembro = (db: DB, grupoId: string) => meuVinculo(db, grupoId)?.status === 'ativo'
export const criador = (db: DB, g: Group) => S.pessoa(db, g.criadorId)
/** Membros ativos com você por último. */
export function membrosOrdem(db: DB, grupoId: string): Person[] {
  const ms_ = S.membros(db, grupoId)
  return [...ms_.filter((p) => p.id !== db.meId), ...ms_.filter((p) => p.id === db.meId)]
}
/** Quantas pessoas o grupo tem (o total do grupo, nunca menos que os membros que o app conhece). */
export const totalDoGrupo = (db: DB, g: Group) => Math.max(g.totalPessoas, S.membros(db, g.id).length)
/** "Roger, Ana e você" para o grupo; grupo grande: "Marcos, Duda, Bia, você e mais 11" (amigos primeiro). */
export function quemNoGrupo(db: DB, grupoId: string, max = 4) {
  const ms_ = S.membros(db, grupoId)
  const outros = ms_.filter((p) => p.id !== db.meId).sort((a, b) => Number(!!b.amigo) - Number(!!a.amigo))
  const eu = ms_.some((p) => p.id === db.meId)
  if (outros.length <= max) return nomesComVoce(db, ms_.map((p) => p.id))
  const vis = outros.slice(0, 3).map((p) => p.nome)
  return `${vis.join(', ')}${eu ? ', você' : ''} e mais ${outros.length - 3}`
}
const GRUPO_FEM = new Set(['caminhada', 'caminha', 'corrida', 'raia', 'turma', 'galera', 'natação', 'academia', 'pelada', 'dupla', 'equipe', 'tropa', 'família', 'trupe', 'resenha', 'pedalada', 'volta'])
/** "o" / "a" para o nome do grupo ("a Caminhada com a Jú", "o Trio das 6h"). */
export const artigoGrupo = (g: Pick<Group, 'nome'>) => (GRUPO_FEM.has(g.nome.split(' ')[0].toLowerCase()) ? 'a' : 'o')
/** "do Trio das 6h" / "da Caminhada com a Jú" */
export const doGrupo = (g: Pick<Group, 'nome'>) => `${artigoGrupo(g) === 'a' ? 'da' : 'do'} ${g.nome}`
/** O nome curto do grupo, sem o horário do fim ("Trio das 6h" → "Trio"), como nos desenhos ("recorde do Trio"). */
export const nomeCurto = (g: Pick<Group, 'nome'>) => g.nome.replace(/\s+(das|dos|às|as)\s+\d{1,2}h(\d{2})?$/i, '') || g.nome
/** "do Trio" / "da Caminhada com a Jú" */
export const doGrupoCurto = (g: Pick<Group, 'nome'>) => `${artigoGrupo(g) === 'a' ? 'da' : 'do'} ${nomeCurto(g)}`
/** "no Trio das 6h" / "na Caminhada com a Jú" */
export const noGrupo = (g: Pick<Group, 'nome'>) => `${artigoGrupo(g) === 'a' ? 'na' : 'no'} ${g.nome}`
/** "pro Trio das 6h" / "pra Caminhada com a Jú" */
export const proGrupo = (g: Pick<Group, 'nome'>) => `${artigoGrupo(g) === 'a' ? 'pra' : 'pro'} ${g.nome}`
/** "Seu trio", "Sua dupla", "Sua turma" */
export function apelidoTurma(n: number) {
  return n === 2 ? 'Sua dupla' : n === 3 ? 'Seu trio' : 'Sua turma'
}
/** Convite de grupo pendente pra mim (se houver). */
export const conviteDoGrupo = (db: DB, grupoId: string) => S.convitesPendentes(db).find((i) => i.tipo === 'grupo' && i.grupoId === grupoId)

/** Sessões de um grupo que ainda não acabaram (da mais cedo pra mais tarde). */
export function sessoesDoGrupo(db: DB, grupoId: string, dias = 14): Session[] {
  const agora = ms(db.clock)
  return db.sessions
    .filter((s) => s.grupoId === grupoId && s.status !== 'cancelada' && s.status !== 'encerrada' && ms(s.inicio) + s.duracaoMin * 60000 >= agora && ms(s.inicio) <= agora + dias * 86400_000)
    .sort((a, b) => ms(a.inicio) - ms(b.inicio))
}
/** O treino de hoje do grupo que eu ainda não fiz (o "HOJE 6h15"). */
export function treinoDeHojeDoGrupo(db: DB, grupoId: string) {
  const hj = S.hoje(db)
  const s = sessoesDoGrupo(db, grupoId, 1).find((x) => diaBR(x.inicio) === hj && !db.activities.some((a) => a.sessionId === x.id && a.personId === db.meId))
  return s ? S.sessao(db, s.id) : null
}
/** O treino do grupo que eu já fiz hoje (depois da corrida). */
export function treinoFeitoHoje(db: DB, grupoId: string) {
  const hj = S.hoje(db)
  return db.activities.find((a) => a.personId === db.meId && a.grupoId === grupoId && diaBR(a.inicio) === hj && ms(a.inicio) <= ms(db.clock)) ?? null
}
/** Meu RSVP numa sessão. */
export const meuRsvp = (db: DB, sessionId: string) => db.sessionParticipants.find((p) => p.sessionId === sessionId && p.personId === db.meId)?.rsvp ?? null
/** Quem confirmou (sem você). */
export function quemVai(db: DB, sessionId: string): Person[] {
  const s = db.sessions.find((x) => x.id === sessionId)
  const ordem = s?.grupoId ? db.groupMembers.filter((m) => m.grupoId === s.grupoId).map((m) => m.personId) : []
  const pos = (id: string) => (ordem.includes(id) ? ordem.indexOf(id) : 99)
  return db.sessionParticipants
    .filter((p) => p.sessionId === sessionId && p.personId !== db.meId && p.rsvp === 'vou')
    .sort((a, b) => pos(a.personId) - pos(b.personId))
    .map((p) => S.pessoa(db, p.personId))
    .filter(Boolean) as Person[]
}

/** "Roger e Ana vão" · "Roger vai" · "ninguém confirmou ainda" */
export function fraseQuemVai(db: DB, sessionId: string) {
  const vai = quemVai(db, sessionId)
  if (!vai.length) return 'ninguém confirmou ainda'
  return `${S.juntarNomes(db, vai.map((p) => p.id))} ${vai.length === 1 ? 'vai' : 'vão'}`
}

/** O próximo encontro TB3 (domingo) desta semana, se houver. */
export function encontroDaSemana(db: DB): TB3Event | null {
  const fimSemana = addDias(segundaDe(db.clock), 6)
  return S.eventosProximos(db, 'encontro').find((e) => diaBR(e.inicio) <= fimSemana) ?? null
}

/** Minutos de um evento. */
export const duracaoEvento = (e: TB3Event) => Math.round((ms(e.fim) - ms(e.inicio)) / 60000)

// ───────────────────────── convite (link e QR) ─────────────────────────
/** Código do convite do grupo, fixo pra cada grupo (ex.: TRIO-4821). */
export function codigoConvite(g: Pick<Group, 'id' | 'nome'>) {
  const palavra =
    g.nome
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .split(/\s+/)
      .find((w) => w.length >= 3 && !['com', 'das', 'dos', 'the'].includes(w.toLowerCase())) ?? 'TB3'
  return `${palavra.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase()}-${1000 + (hash(g.id) % 9000)}`
}
export function linkConvite(g: Pick<Group, 'id' | 'nome'>) {
  const origem = typeof window !== 'undefined' ? window.location.origin : 'https://tb3.app'
  return `${origem}/grupos/${encodeURIComponent(g.id)}?convite=${codigoConvite(g)}`
}
/** Acha o grupo pelo código digitado, pelo link colado ou pelo QR lido. */
export function grupoPorCodigo(db: DB, texto: string): Group | null {
  const t = texto.trim()
  if (!t) return null
  const doLink = t.match(/grupos\/([^/?#\s]+)/)
  if (doLink) {
    const g = db.groups.find((x) => x.id === decodeURIComponent(doLink[1]))
    if (g) return g
  }
  const cod = (t.match(/convite=([A-Za-z0-9-]+)/)?.[1] ?? t).toUpperCase().replace(/\s+/g, '')
  return db.groups.find((g) => codigoConvite(g) === cod || codigoConvite(g).replace('-', '') === cod.replace('-', '')) ?? null
}

/** Compartilha com o menu do celular; sem ele, copia o link. */
export async function compartilhar(o: { title: string; text: string; url: string }): Promise<'share' | 'copy' | 'cancel' | 'fail'> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share(o)
      return 'share'
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'cancel'
  }
  try {
    await navigator.clipboard.writeText(`${o.text} ${o.url}`)
    return 'copy'
  } catch {
    return 'fail'
  }
}
export const whatsappLink = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`

// ───────────────────────── ações (dentro de update) ─────────────────────────
/** Entra num grupo: responde o convite (se houver) ou entra direto no grupo aberto. */
export function entrarNoGrupo(d: DB, grupoId: string) {
  const inv = d.invites.find((i) => i.tipo === 'grupo' && i.grupoId === grupoId && i.paraId === d.meId && i.status === 'pendente')
  if (inv) {
    const eraConvidado = d.groupMembers.some((x) => x.grupoId === grupoId && x.personId === d.meId && x.status === 'convidado')
    answerInvite(d, inv.id, true)
    const g = d.groups.find((x) => x.id === grupoId)
    if (g && eraConvidado) g.totalPessoas += 1
  } else {
    const m = d.groupMembers.find((x) => x.grupoId === grupoId && x.personId === d.meId)
    const g = d.groups.find((x) => x.id === grupoId)
    if (m) m.status = 'ativo'
    else {
      d.groupMembers.push({ id: `gm-${grupoId}-${d.meId}`, grupoId, personId: d.meId, papel: 'membro', desde: diaBR(d.clock), status: 'ativo', metaPessoal: d.settings.metaSemana })
      if (g) g.totalPessoas += 1
    }
  }
  // as sessões que vêm do grupo passam a me incluir (sem resposta: nada pré-marcado)
  for (const s of d.sessions.filter((x) => x.grupoId === grupoId && ms(x.inicio) > ms(d.clock) && x.status === 'agendada')) {
    if (!d.sessionParticipants.some((p) => p.sessionId === s.id && p.personId === d.meId)) {
      d.sessionParticipants.push({ id: `sp-${s.id}-${d.meId}`, sessionId: s.id, personId: d.meId, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null })
    }
  }
  if (d.settings.avisosPorGrupo[grupoId] === undefined) d.settings.avisosPorGrupo[grupoId] = true
}

/** Sai do grupo (o histórico fica; dá pra voltar pelo convite ou pela lista de grupos perto). */
export function sairDoGrupo(d: DB, grupoId: string) {
  const m = d.groupMembers.find((x) => x.grupoId === grupoId && x.personId === d.meId)
  const g = d.groups.find((x) => x.id === grupoId)
  if (m) {
    d.groupMembers.splice(d.groupMembers.indexOf(m), 1)
    if (g) g.totalPessoas = Math.max(0, g.totalPessoas - 1)
  }
  d.settings.gruposFixados = d.settings.gruposFixados.filter((id) => id !== grupoId)
}

/** Recusa o convite do grupo ("Agora não"). */
export function recusarConvite(d: DB, inviteId: string) {
  answerInvite(d, inviteId, false)
}
/** Desfaz o "Agora não": o convite volta a esperar. */
export function desfazerRecusa(d: DB, inviteId: string) {
  const inv = d.invites.find((i) => i.id === inviteId)
  if (!inv) return
  inv.status = 'pendente'
  if (inv.grupoId && !d.groupMembers.some((m) => m.grupoId === inv.grupoId && m.personId === d.meId)) {
    d.groupMembers.push({ id: `gm-${inv.grupoId}-${d.meId}`, grupoId: inv.grupoId, personId: d.meId, papel: 'membro', desde: diaBR(d.clock), status: 'convidado', metaPessoal: d.settings.metaSemana })
  }
  for (const n of d.notifications.filter((n) => n.refs.inviteId === inviteId)) n.respondido = false
}

/** "Chamar" alguém do grupo pro próximo treino: vira um convite de treino de verdade (0 XP). */
export function chamarPessoa(d: DB, personId: string, sessionId: string | null, grupoId: string | null, texto: string) {
  d.invites.push({ id: novoId(d, 'inv'), tipo: 'treino', grupoId, sessionId, deId: d.meId, paraId: personId, em: d.clock, status: 'pendente', texto: texto.trim() || null })
  if (sessionId && !d.sessionParticipants.some((p) => p.sessionId === sessionId && p.personId === personId)) {
    d.sessionParticipants.push({ id: `sp-${sessionId}-${personId}`, sessionId, personId, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null })
  }
}
/** Já chamei essa pessoa pra essa sessão? */
export const jaChamei = (db: DB, personId: string, sessionId: string | null) =>
  db.invites.some((i) => i.deId === db.meId && i.paraId === personId && i.tipo === 'treino' && i.sessionId === sessionId && i.status === 'pendente')

/** Já chamei essa pessoa pra algum treino que vem do grupo (o "Chamado" do pódio)? */
export function jaChameiNoGrupo(db: DB, personId: string, grupoId: string) {
  const prox = new Set(sessoesDoGrupo(db, grupoId, 14).map((s) => s.id))
  return db.invites.some((i) => i.deId === db.meId && i.paraId === personId && i.tipo === 'treino' && i.status === 'pendente' && i.grupoId === grupoId && (!i.sessionId || prox.has(i.sessionId)))
}
/** "Boa!" (chama) num recado do mural: alterna (0 XP). */
export function alternarBoa(d: DB, postId: string) {
  const i = d.reactions.findIndex((r) => r.postId === postId && r.personId === d.meId)
  if (i >= 0) d.reactions.splice(i, 1)
  else d.reactions.push({ id: novoId(d, 'r'), postId, personId: d.meId, tipo: 'boa', em: d.clock, texto: null })
}

// ───────────────────────── grupos perto ─────────────────────────
export function pontoDoGrupo(db: DB, g: Group): [number, number] | null {
  const pid = (g.placeId as string | undefined) ?? db.sessions.find((s) => s.grupoId === g.id && s.placeId)?.placeId ?? null
  return pid ? db.places.find((p) => p.id === pid)?.pos ?? null : null
}
/** Grupos abertos que não são meus, do mais perto pro mais longe (referência: meu GPS ou a praça do meu grupo). */
export function gruposPerto(db: DB, ref?: [number, number] | null) {
  const meus = new Set(db.groupMembers.filter((m) => m.personId === db.meId && m.status === 'ativo').map((m) => m.grupoId))
  const convidado = new Set(S.convitesPendentes(db).filter((i) => i.tipo === 'grupo').map((i) => i.grupoId))
  const base: [number, number] = ref ?? db.places.find((p) => p.id === 'pacificador')?.pos ?? [-22.78588, -43.31172]
  return db.groups
    .filter((g) => !meus.has(g.id) && !convidado.has(g.id) && g.aberto === true)
    .map((g) => {
      const pt = pontoDoGrupo(db, g)
      return { grupo: g, km: pt ? distKm(base, pt) : null }
    })
    .sort((a, b) => (a.km ?? 99) - (b.km ?? 99))
}

// ───────────────────────── desafios ─────────────────────────
export function unidadeDesafio(ch: Pick<Challenge, 'tipo'>) {
  return ch.tipo === 'km' ? 'km' : ch.tipo === 'minutos' ? 'min' : ch.tipo === 'dias-sem-faltar' ? 'dias' : 'treinos'
}
export function fmtValor(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',')
}
/** "até domingo" · "até segunda, 30 nov" · "acabou" */
export function ateQuando(db: DB, iso: string) {
  const dia = diaBR(iso)
  const dd = difDias(S.hoje(db), dia)
  if (dd < 0) return 'acabou'
  if (dd === 0) return 'até hoje'
  if (dd < 7 && dia <= addDias(segundaDe(db.clock), 6)) return `até ${DIAS_LONGOS[diaSemana(dia)].toLowerCase()}`
  return `até ${DIAS_LONGOS[diaSemana(dia)].toLowerCase()}, ${diaMes(dia)}`
}
/** Desafios criados pelo grupo que ainda vão começar (o criado no sábado começa na segunda). */
export function desafiosAgendados(db: DB, grupoId: string): Challenge[] {
  const agora = ms(db.clock)
  return db.challenges.filter((c) => c.estado === 'ativo' && c.grupoId === grupoId && c.semana === null && ms(c.inicio) > agora).sort((a, b) => ms(a.inicio) - ms(b.inicio))
}
/** "começa segunda, 30 nov" (ou null se já começou). */
export function comecaQuando(db: DB, ch: Pick<Challenge, 'inicio'>) {
  if (ms(ch.inicio) <= ms(db.clock)) return null
  const dia = diaBR(ch.inicio)
  const dd = difDias(S.hoje(db), dia)
  return dd === 1 ? 'começa amanhã' : `começa ${DIAS_LONGOS[diaSemana(dia)].toLowerCase()}, ${diaMes(dia)}`
}
/** "26 out a 1 nov" */
export function periodo(ch: Pick<Challenge, 'inicio' | 'fim'>) {
  return `${diaMes(diaBR(ch.inicio)).replace('º', '')} a ${diaMes(diaBR(ch.fim)).replace('º', '')}`
}
/** Treinos de alguém dentro do período do desafio (para "13 treinos"). */
export function treinosNoPeriodo(db: DB, personId: string, ch: Pick<Challenge, 'inicio' | 'fim' | 'modalidades'>) {
  // só as modalidades que contam no desafio (o de minutos da Caminhada conta só caminhada)
  return S.treinosDe(db, personId, diaBR(ch.inicio), diaBR(ch.fim)).filter((a) => !ch.modalidades || ch.modalidades.includes(a.modalidade)).length
}

/** Arte do selo que o grupo escolheu (guardada nos ajustes; o padrão segue o tipo). */
export type SeloArte = 'relogio' | 'chama' | 'tenis' | 'trofeu' | 'rota'
export function seloArte(db: DB, ch: Challenge): SeloArte {
  const salvo = (db.settings.selosArte as Record<string, SeloArte> | undefined)?.[ch.id]
  if (salvo) return salvo
  return ch.tipo === 'km' ? 'rota' : ch.tipo === 'minutos' ? 'relogio' : ch.tipo === 'dias-sem-faltar' ? 'chama' : 'trofeu'
}

// ───────────────────────── horário favorito do grupo ─────────────────────────
/** Quem do grupo costuma treinar nessa hora (pelos treinos do mês). */
export function quemTreinaNessaHora(db: DB, ids: string[], hora: string) {
  const h = Number(hora.split(':')[0])
  return ids.filter((id) => {
    const ts = S.treinosDe(db, id).slice(0, 20)
    return ts.filter((a) => Math.abs(Number(horaBR(a.inicio).slice(0, 2)) - h) <= 0).length >= 2
  })
}
