// ECONOMIA do TB3 Move Junto: o único lugar com regra de XP, nível, passe, missões, prêmios e Premium.
// Fonte: docs/RECOMPENSAS.md (seções 2 a 6) e docs/passe.json. As telas chamam estas funções
// dentro de update(d => ...) e nunca recalculam XP sozinhas.
import type {
  Activity,
  Challenge,
  Coupon,
  DB,
  ISO,
  LatLng,
  MissionRegra,
  Modalidade,
  Notification,
  PassLevel,
  Patente,
  Person,
  PresencaStatusTipo,
  Post,
  Purchase,
  Reward,
  RSVP,
  Session,
  SessionParticipant,
  XPEvent,
  XPTipo,
} from './types'
import { PASS_LEVELS } from '@/data/passe'
import { PATENTES } from '@/data/catalogo'
import { addDias, addMin, diaBR, diaSemana, difDias, horaBR, inicioDaSemana, iso, isoDe, ms, segundaDe, semanaDaTemporada, DIA_MS, T1_FIM, T1_INICIO } from '@/data/tempo'
import { comNome, listaNomes } from './pessoa'

export * from '@/data/tempo'

// ───────────────────────────── CONSTANTES ─────────────────────────────
export const XP = {
  treino: 100,
  junto: 50,
  euVou: 10,
  semana: 40,
  desafio: 80,
  encontro: 100,
  surpresa: 30,
  emCasa: 60,
  grupoInteiro: 30,
  quiz: 10,
  receita: 15,
  convite: 60,
  contaNova: 50,
  folego: 50,
  reforco: 50,
} as const

export const TETO_DIARIO = 350
export const XP_ESTRELA = 600
export const XP_NIVEL_50 = 9000
/** Ficam fora do teto: encontro, a parte dobrada de turbo e evento, semana fechada, desafio e missões. */
export const FORA_DO_TETO = new Set<XPTipo>(['encontro', 'semana', 'desafio', 'missao', 'mega', 'turbo', 'evento'])
export const PRECOS = { passe: 49.9, anual: 169.9, digital: 14.9 } as const
export const NOMES_PLANO = { passe: 'Passe da Temporada', anual: 'Anual', digital: 'Premium Digital' } as const
/** Códigos de cupom (8 caracteres, uso único), entregues em ordem. */
export const CODIGOS_CUPOM = ['TB3-7K2Q', 'TB3-9MRD', 'TB3-3PXW', 'TB3-H8LN', 'TB3-Q4TZ', 'TB3-C6VB', 'TB3-W2JK', 'TB3-R7FY', 'TB3-N5GA', 'TB3-D8UE']

/** Os primeiros treinos da Largada (fora de casa) que valem 300 XP e destravam os prêmios com trava (6). */
export const LARGADA_TREINOS = 6

// ───────────────────────────── NÍVEL, PROGRESSO, PATENTE ─────────────────────────────
export interface LevelProgress {
  xp: number
  nivel: number // 1 a 50
  estrelas: number // trilha extra (depois do 50)
  inicio: number // XP acumulado onde o nível começa
  fim: number // XP acumulado do próximo nível (ou da próxima estrela)
  feito: number // XP dentro do nível
  total: number // XP do nível
  faltam: number
  pct: number // 0 a 100
  proximo: number | null // próximo nível (null no 50: aí o próximo é estrela)
  naTrilhaExtra: boolean
}

/** XP acumulado para chegar ao nível n (1 e 2 = 0). */
export function xpDoNivel(n: number): number {
  const l = PASS_LEVELS[Math.max(1, Math.min(50, n)) - 1]
  return l.xpAcumulado
}

/** Nível do passe para um XP da temporada (1 a 50; os níveis 1 e 2 vêm de presente). */
export function levelForXP(xp: number): number {
  let n = 1
  for (const l of PASS_LEVELS) if (xp >= l.xpAcumulado) n = l.nivel
  return n
}

/** Estrelas da trilha extra (1 a cada 600 XP depois dos 9.000). */
export function estrelasForXP(xp: number): number {
  return xp < XP_NIVEL_50 ? 0 : Math.floor((xp - XP_NIVEL_50) / XP_ESTRELA)
}

/** Início, fim, feito, faltam e % do nível atual. Ex.: 6.620 → nível 39, 110/190, faltam 80, 58%. */
export function levelProgress(xp: number): LevelProgress {
  const nivel = levelForXP(xp)
  if (nivel >= 50) {
    const estrelas = estrelasForXP(xp)
    const inicio = XP_NIVEL_50 + estrelas * XP_ESTRELA
    const fim = inicio + XP_ESTRELA
    const feito = xp - inicio
    return { xp, nivel: 50, estrelas, inicio, fim, feito, total: XP_ESTRELA, faltam: fim - xp, pct: Math.round((feito / XP_ESTRELA) * 100), proximo: null, naTrilhaExtra: true }
  }
  const inicio = xpDoNivel(nivel)
  const fim = xpDoNivel(nivel + 1)
  const total = fim - inicio
  const feito = xp - inicio
  return { xp, nivel, estrelas: 0, inicio, fim, feito, total, faltam: fim - xp, pct: total ? Math.round((feito / total) * 100) : 100, proximo: nivel + 1, naTrilhaExtra: false }
}

/** Nível depois de somar `ganho` (para mostrar o tracejado "o que hoje rende"). */
export function previewGanho(xp: number, ganho: number) {
  const antes = levelProgress(xp)
  const depois = levelProgress(xp + ganho)
  return { antes, depois, sobe: depois.nivel > antes.nivel || depois.estrelas > antes.estrelas, pctDepois: depois.nivel > antes.nivel ? 100 : Math.min(100, Math.round(((antes.feito + ganho) / antes.total) * 100)) }
}

export function passLevel(n: number): PassLevel {
  return PASS_LEVELS[Math.max(1, Math.min(50, n)) - 1]
}

/** Patente da vida (só pelo nome, só no Perfil). Depois do Hall da Fama TB3: II, III... a cada +6.000. */
export function patenteForXP(xp: number): { atual: Patente; proxima: Patente; faltam: number } {
  const lista = [...PATENTES]
  let ultimo = lista[lista.length - 1]
  let k = 2
  while (ultimo.xp <= xp + 6000) {
    const romano = ['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][k] ?? String(k)
    ultimo = { n: ultimo.n + 1, nome: `Hall da Fama ${romano}`, xp: ultimo.xp + 6000 }
    lista.push(ultimo)
    k++
  }
  let atual = lista[0]
  for (const p of lista) if (xp >= p.xp) atual = p
  const proxima = lista[lista.indexOf(atual) + 1]
  return { atual, proxima, faltam: proxima.xp - xp }
}

// ───────────────────────────── AJUDANTES ─────────────────────────────
export function meDe(db: DB): Person {
  return db.people.find((p) => p.id === db.meId) as Person
}

export function pessoa(db: DB, id: string): Person | undefined {
  return db.people.find((p) => p.id === id)
}

/** Id novo e determinístico (contador em meta). */
export function novoId(d: DB, prefixo: string): string {
  d.meta.proximoId += 1
  return `${prefixo}-${d.meta.proximoId}`
}

function novoCupom(d: DB): string {
  const c = CODIGOS_CUPOM[d.meta.proximoCupom % CODIGOS_CUPOM.length]
  d.meta.proximoCupom += 1
  return c
}

/** Código de sessão de 6 dígitos, determinístico. */
export function codigoSessao(semente: string): string {
  let h = 7
  for (let i = 0; i < semente.length; i++) h = (h * 31 + semente.charCodeAt(i)) % 1_000_000
  return String(100000 + (h % 900000))
}

export function temPremium(db: DB, em: ISO = db.clock): Purchase | null {
  return db.purchases.find((p) => p.status === 'ativa' && ms(p.valeAte) >= ms(em) && ms(p.em) <= ms(em)) ?? null
}

/** O plano cobre esse prêmio Premium? (Digital: só os digitais.) */
export function premiumCobre(db: DB, r: Reward): boolean {
  const p = temPremium(db)
  if (!p) return false
  return p.plano === 'digital' ? r.digital : true
}

function semanaAtual(db: DB) {
  return semanaDaTemporada(db.clock)
}

function eventosDoDia(db: DB, dia: string, personId = db.meId) {
  return db.xpEvents.filter((e) => e.personId === personId && diaBR(e.em) === dia)
}

function emEventoDobro(db: DB, em: ISO) {
  const dia = diaBR(em)
  return db.seasons.some((s) => s.eventosDobro.some((e) => dia >= e.de && dia <= e.ate))
}

function turboAtivo(db: DB, em: ISO) {
  return !!db.inventory.turboAtivoAte && ms(db.inventory.turboAtivoAte) > ms(em) && db.inventory.turbos.some((t) => t.estado === 'ativo' && t.ativadoEm && ms(t.ativadoEm) <= ms(em))
}

function notificar(d: DB, n: Omit<Notification, 'id' | 'lido' | 'respondido' | 'refs' | 'href' | 'xp'> & Partial<Notification>) {
  d.notifications.unshift({ id: novoId(d, 'n'), lido: false, respondido: false, refs: {}, href: null, xp: null, ...n })
}

// ───────────────────────────── XP ─────────────────────────────
export interface AwardOpts {
  tipo: XPTipo
  xp: number
  label: string
  ref?: string | null
  em?: ISO
  personId?: string
  /** true: turbo e evento não dobram (treino surpresa, Largada). */
  semDobro?: boolean
  foraDoTeto?: boolean
}

export interface AwardResult {
  xp: number // total que entrou (com a parte dobrada)
  cortado: number // o que o teto de 350 cortou
  dobro: number // parte dobrada (turbo ou evento)
  de: number
  para: number
  subiu: boolean
  niveis: number[] // níveis novos
  premios: Reward[] // prêmios liberados (grátis prontos e Premium alcançados ou prontos)
  estrelas: number[] // estrelas novas da trilha extra
  patente: string | null // nome da patente nova
}

function vazio(xp: number): AwardResult {
  return { xp: 0, cortado: 0, dobro: 0, de: xp, para: xp, subiu: false, niveis: [], premios: [], estrelas: [], patente: null }
}

export function somar(a: AwardResult, b: AwardResult): AwardResult {
  return {
    xp: a.xp + b.xp,
    cortado: a.cortado + b.cortado,
    dobro: a.dobro + b.dobro,
    de: a.de,
    para: b.para,
    subiu: a.subiu || b.subiu,
    niveis: [...a.niveis, ...b.niveis],
    premios: [...a.premios, ...b.premios],
    estrelas: [...a.estrelas, ...b.estrelas],
    patente: b.patente ?? a.patente,
  }
}

/** Libera um prêmio que acabou de ser alcançado. */
function liberarPremio(d: DB, r: Reward, em: ISO) {
  if (r.estado !== 'bloqueado') return false
  r.ganhoEm = em
  if (r.faixa === 'gratis' || premiumCobre(d, r)) {
    r.estado = 'pronto'
    if (r.faixa === 'premium' && r.tipo === 'fisico') {
      const p = temPremium(d)
      r.retirarAPartirDe = p?.fisicosAPartirDe ?? null
    }
  } else r.estado = 'alcancado'
  return true
}

/**
 * Soma XP pra quem está com o celular: registra o evento, respeita o teto de 350 por dia
 * (fora dele: encontro, semana fechada, desafio, missões e a parte dobrada), aplica o turbo
 * ativo ou o fim de semana em dobro (o máximo é o dobro), sobe nível, libera prêmios, cria aviso.
 * Para outra pessoa (personId ≠ meId) só soma o número no perfil dela.
 */
export function awardXP(d: DB, o: AwardOpts): AwardResult {
  const personId = o.personId ?? d.meId
  const p = pessoa(d, personId)
  if (!p) return vazio(0)
  if (personId !== d.meId) {
    const ganho = Math.max(0, o.xp)
    p.xp += ganho
    p.xpVida += ganho
    return { ...vazio(p.xp - ganho), xp: ganho, para: p.xp }
  }
  const em = o.em ?? d.clock
  const semana = semanaDaTemporada(em)
  const fora = o.foraDoTeto ?? FORA_DO_TETO.has(o.tipo)
  let ganho = Math.max(0, o.xp)
  let cortado = 0
  if (!fora) {
    const usado = eventosDoDia(d, diaBR(em)).filter((e) => !e.foraDoTeto).reduce((s, e) => s + e.xp, 0)
    const pode = Math.max(0, TETO_DIARIO - usado)
    cortado = Math.max(0, ganho - pode)
    ganho = Math.min(ganho, pode)
  }
  const evs: XPEvent[] = []
  if (ganho > 0 || cortado > 0) evs.push({ id: novoId(d, 'xp'), personId, em, tipo: o.tipo, xp: ganho, label: o.label, ref: o.ref ?? null, semana, foraDoTeto: fora, cortado })
  let dobro = 0
  if (!o.semDobro && ganho > 0 && (o.tipo === 'treino' || o.tipo === 'junto')) {
    const evento = emEventoDobro(d, em)
    const turbo = turboAtivo(d, em)
    if (evento || turbo) {
      dobro = ganho
      evs.push({ id: novoId(d, 'xp'), personId, em, tipo: evento ? 'evento' : 'turbo', xp: dobro, label: evento ? `Fim de semana em dobro · ${o.label}` : `Turbo 24 h · ${o.label}`, ref: o.ref ?? null, semana, foraDoTeto: true, cortado: 0 })
    }
  }
  d.xpEvents.push(...evs)
  const total = ganho + dobro
  return { ...aplicarXP(d, p, total, em), cortado, dobro }
}

/** Soma XP no perfil e cuida de nível, prêmios, estrelas e patente. */
function aplicarXP(d: DB, p: Person, total: number, em: ISO): AwardResult {
  const de = p.xp
  const nivelAntes = levelForXP(de)
  const estrelasAntes = estrelasForXP(de)
  const patenteAntes = patenteForXP(p.xpVida).atual.nome
  p.xp += total
  p.xpVida += total
  const para = p.xp
  const nivelDepois = levelForXP(para)
  const niveis: number[] = []
  const premios: Reward[] = []
  for (let n = nivelAntes + 1; n <= nivelDepois; n++) {
    niveis.push(n)
    for (const r of d.rewards.filter((x) => x.nivel === n)) if (liberarPremio(d, r, em)) premios.push(r)
    const g = d.rewards.find((x) => x.nivel === n && x.faixa === 'gratis')
    if (g && d.settings.notificacoes.passe) {
      notificar(d, { tipo: 'passe', em, titulo: `Nível ${n}: prêmio liberado`, texto: `${g.nome}. Todo mundo no ${n} ganha.`, href: '/passe', refs: { rewardId: g.id } })
    }
  }
  const estrelas: number[] = []
  const estrelasDepois = estrelasForXP(para)
  for (let s = estrelasAntes + 1; s <= estrelasDepois; s++) {
    estrelas.push(s)
    d.inventory.estrelas = s
    d.inventory.turbos.push({ id: `presente-${s}`, origem: `estrela-${s}`, estado: 'guardado', ativadoEm: null, ate: null })
    if (s === 5 && !d.inventory.titulos.includes('estrela-do-bonde')) d.inventory.titulos.push('estrela-do-bonde')
    notificar(d, { tipo: 'passe', em, titulo: `Trilha extra: estrela ${s}`, texto: 'Virou 1 Turbo de presente pra dar a alguém do grupo.', href: '/passe' })
  }
  const patenteDepois = patenteForXP(p.xpVida).atual.nome
  let patente: string | null = null
  if (patenteDepois !== patenteAntes) {
    patente = patenteDepois
    notificar(d, { tipo: 'patente', em, titulo: `Patente nova: ${patenteDepois}`, texto: 'Aparece no seu Perfil. Patente nunca zera.', href: '/perfil' })
  }
  return { xp: total, cortado: 0, dobro: 0, de, para, subiu: nivelDepois > nivelAntes, niveis, premios, estrelas, patente }
}

// ───────────────────────────── PRÓXIMO PRÊMIO, MARCO, PROJEÇÃO ─────────────────────────────
export interface ProximoPremio {
  nivel: number
  nome: string
  rotulo: string
  tipo: Reward['tipo']
  marco: boolean
  faltam: number
  reward: Reward | null
}

/** Próximo prêmio GRÁTIS (é o único que aparece no Início, nos widgets e na celebração). */
export function nextFreePrize(db: DB): ProximoPremio | null {
  const xp = meDe(db).xp
  const nivel = levelForXP(xp)
  if (nivel >= 50) return null
  const l = passLevel(nivel + 1)
  const reward = db.rewards.find((r) => r.nivel === l.nivel && r.faixa === 'gratis') ?? null
  return { nivel: l.nivel, nome: l.gratis.nome ?? '', rotulo: l.gratis.rotulo ?? '', tipo: l.gratis.tipo, marco: l.marco, faltam: l.xpAcumulado - xp, reward }
}

/** Próximo marco (a cada 5 níveis), com o grátis e o Premium daquele nível. */
export function nextMilestone(db: DB) {
  const xp = meDe(db).xp
  const nivel = levelForXP(xp)
  const alvo = Math.min(50, (Math.floor(nivel / 5) + 1) * 5)
  if (nivel >= 50) return null
  const l = passLevel(alvo)
  return { nivel: alvo, faltam: l.xpAcumulado - xp, gratis: l.gratis, premium: l.premium, rotulo: l.gratis.rotulo ?? '' }
}

/** Média de XP por semana nas últimas 4 semanas fechadas (Yuri: 755). */
export function mediaSemanal(db: DB, personId = db.meId) {
  const atual = semanaAtual(db)
  const semanas = [atual - 4, atual - 3, atual - 2, atual - 1].filter((s) => s >= 1)
  if (!semanas.length) return { xp: 0, treinos: 0, semanas: 0 }
  const xp = db.xpEvents.filter((e) => e.personId === personId && semanas.includes(e.semana)).reduce((s, e) => s + e.xp, 0)
  const treinos = db.activities.filter((a) => a.personId === personId && a.validado && a.modalidade !== 'em-casa' && semanas.includes(a.semana)).length
  return { xp: Math.round(xp / semanas.length), treinos: treinos / semanas.length, semanas: semanas.length }
}

/** Quanto XP rende, em média, um treino seu (para o modo Leve falar em treinos). */
export function xpPorTreino(db: DB) {
  const m = mediaSemanal(db)
  if (m.treinos > 0) return m.xp / m.treinos
  const me = meDe(db)
  const feitos = db.activities.filter((a) => a.personId === me.id && a.validado).length
  return feitos < LARGADA_TREINOS ? 300 : 160
}

/** "Faltam uns N treinos" (modo Leve). */
export function treinosParaXP(db: DB, xp: number) {
  return Math.max(1, Math.ceil(xp / xpPorTreino(db)))
}

/** Projeção honesta: quando fecha a trilha (nível 50) no ritmo das últimas 4 semanas. */
export function projecaoFim(db: DB) {
  const xp = meDe(db).xp
  const m = mediaSemanal(db)
  const faltam = Math.max(0, XP_NIVEL_50 - xp)
  if (!faltam) return { data: null as string | null, mediaSemana: m.xp, faltam, fecha: true, nivelNoFim: 50 }
  const hoje = diaBR(db.clock)
  const porDia = m.xp / 7
  if (porDia <= 0) return { data: null, mediaSemana: m.xp, faltam, fecha: false, nivelNoFim: levelForXP(xp) }
  const dias = Math.ceil(faltam / porDia)
  const data = addDias(hoje, dias)
  const fim = db.seasons.find((s) => s.status === 'ativa')?.fim ?? T1_FIM
  const fecha = data <= fim
  const nivelNoFim = fecha ? 50 : levelForXP(xp + porDia * difDias(hoje, fim))
  return { data, mediaSemana: m.xp, faltam, fecha, nivelNoFim }
}

// ───────────────────────────── PRÊMIOS ─────────────────────────────
function aplicarRef(d: DB, ref: string, em: ISO) {
  const [k, v] = ref.includes(':') ? ref.split(':') : [ref, '']
  const inv = d.inventory
  const push = <T,>(arr: T[], x: T) => {
    if (!arr.includes(x)) arr.push(x)
  }
  if (/^[fo]\d\d$/.test(ref)) {
    if (!d.userStickers.some((u) => u.personId === d.meId && u.stickerId === ref)) d.userStickers.push({ id: `us-${d.meId}-${ref}`, personId: d.meId, stickerId: ref, ganhoEm: em })
    if (ref === 'f16') push(inv.molduras, 'album-completo')
    return
  }
  switch (k) {
    case 'frame':
      push(inv.molduras, v)
      break
    case 'title':
      push(inv.titulos, v)
      break
    case 'card':
      push(inv.cartoes, v)
      break
    case 'palette':
      push(inv.paletas, v)
      break
    case 'theme':
      push(inv.temas, v as never)
      break
    case 'icon':
      push(inv.icones, v)
      if (v === 'neon') push(inv.icones, 'neon')
      break
    case 'adesivo':
      push(inv.adesivos, v)
      break
    case 'medalha':
      push(inv.medalhas, v)
      break
  }
}

/** Estado final de um prêmio depois de aberto. */
function estadoAberto(r: Reward): Reward['estado'] {
  if (r.tipo === 'fisico') return 'retirar'
  if (r.tipo === 'servico') return r.refs.includes('servico:aula-aberta') ? 'escolher' : 'ativar'
  if (r.tipo === 'escudo') return 'guardado'
  if (r.tipo === 'turbo') return 'guardado'
  return 'ganho'
}

/**
 * Abre um prêmio "pronto pra abrir". Kits (nível 40: turbo + medalha) abrem um item por vez:
 * chame de novo para o próximo. Devolve o item aberto e se ainda falta algum.
 */
export function openReward(d: DB, rewardId: string) {
  syncTempo(d)
  const r = d.rewards.find((x) => x.id === rewardId)
  if (!r || r.estado !== 'pronto') return { ok: false as const, motivo: 'Esse prêmio não está pronto pra abrir.' }
  const em = d.clock
  const item = r.itens.find((i) => !i.aberto)
  if (item) {
    item.aberto = true
    if (item.tipo === 'turbo') d.inventory.turbos.push({ id: `turbo-${r.id}`, origem: r.id, estado: 'guardado', ativadoEm: null, ate: null })
    else if (item.tipo === 'escudo') d.inventory.escudos.push({ id: `escudo-${r.id}`, origem: r.id, estado: 'guardado', usadoEm: null, grupoId: null, semana: null })
  }
  const faltam = r.itens.filter((i) => !i.aberto).length
  if (!faltam) {
    for (const ref of r.refs) aplicarRef(d, ref, em)
    r.abertoEm = em
    r.estado = estadoAberto(r)
    if (r.tipo === 'fisico' && !r.retirarAPartirDe) r.retirarAPartirDe = em
  }
  return { ok: true as const, reward: r, item: item ?? null, faltam }
}

/** Abre todos os prontos (o "Resgatar tudo" do Premium liberado abre um por um, a cada 250 ms, na tela). */
export function openAllRewards(d: DB, faixa?: 'gratis' | 'premium') {
  const abertos: Reward[] = []
  for (const r of d.rewards.filter((x) => x.estado === 'pronto' && (!faixa || x.faixa === faixa))) {
    while (r.estado === 'pronto') {
      const res = openReward(d, r.id)
      if (!res.ok) break
    }
    abertos.push(r)
  }
  return abertos
}

/** Treinos validados fora de casa na temporada (trava dos físicos: pulseira 6, boné 10, camisa 24). */
export function treinosForaDeCasa(db: DB, personId = db.meId) {
  return db.activities.filter((a) => a.personId === personId && a.validado && a.foraDeCasa).length
}

/**
 * Resgata um prêmio de verdade e devolve o cupom com QR:
 * aula aberta (escolhe a turma: opts.eventId), academia (ativa os 7 dias ou o mês),
 * físico (vale de retirada; opts.placeId = onde retirar).
 */
export function redeemReward(d: DB, rewardId: string, opts: { eventId?: string; profissionalId?: string; placeId?: string } = {}) {
  syncTempo(d)
  const r = d.rewards.find((x) => x.id === rewardId)
  if (!r) return { ok: false as const, motivo: 'Prêmio não encontrado.' }
  const em = d.clock
  const ate = isoDe(ms(em) + 365 * DIA_MS)
  let c = r.couponId ? d.coupons.find((x) => x.id === r.couponId) : undefined
  const criar = (tipo: Coupon['tipo'], titulo: string, extra: Partial<Coupon> = {}): Coupon => {
    const codigo = novoCupom(d)
    const novo: Coupon = { id: novoId(d, 'cupom'), codigo, tipo, titulo, rewardId: r.id, qr: `TB3|${tipo}|${codigo}|${d.meId}`, criadoEm: em, validoAte: ate, usoUnico: true, usado: false, usadoEm: null, profissionalId: null, eventId: null, placeIds: [], retirarAPartirDe: null, valor: null, ...extra }
    d.coupons.push(novo)
    r.couponId = novo.id
    return novo
  }
  if (r.refs.includes('servico:aula-aberta')) {
    if (r.estado !== 'escolher' && r.estado !== 'cupom') return { ok: false as const, motivo: 'A aula aberta já foi usada.' }
    const ev = d.events.find((e) => e.id === opts.eventId)
    if (!ev) return { ok: false as const, motivo: 'Escolha uma turma.' }
    if (c) {
      const antigo = d.events.find((e) => e.id === c!.eventId)
      if (antigo) antigo.inscritosIds = antigo.inscritosIds.filter((x) => x !== d.meId)
      c.eventId = ev.id
      c.profissionalId = ev.profissionalId
      c.placeIds = ev.placeId ? [ev.placeId] : []
    } else c = criar('aula-aberta', 'Aula aberta em grupo', { eventId: ev.id, profissionalId: ev.profissionalId, placeIds: ev.placeId ? [ev.placeId] : [] })
    if (!ev.inscritosIds.includes(d.meId)) ev.inscritosIds.push(d.meId)
    r.estado = 'cupom'
    return { ok: true as const, coupon: c, reward: r }
  }
  if (r.tipo === 'servico') {
    if (r.estado !== 'ativar') return { ok: false as const, motivo: 'Já está ativado.' }
    const dias = r.faixa === 'premium' ? 30 : 7
    c = c ?? criar('academia', r.faixa === 'premium' ? '1 mês na academia parceira' : '1 semana na academia parceira', { placeIds: [opts.placeId ?? 'academia-bairro'] })
    r.estado = 'ativado'
    r.ativoAte = isoDe(ms(em) + dias * DIA_MS)
    // o mês Premium substitui a semana grátis ainda não usada
    if (r.faixa === 'premium') {
      const g = d.rewards.find((x) => x.nivel === r.nivel && x.faixa === 'gratis')
      if (g && g.estado === 'ativar') {
        g.estado = 'ativado'
        g.ativoAte = r.ativoAte
      }
    }
    return { ok: true as const, coupon: c, reward: r }
  }
  if (r.tipo === 'fisico') {
    if (r.estado !== 'retirar') return { ok: false as const, motivo: r.estado === 'retirado' ? 'Já retirado.' : 'Ainda não dá pra retirar.' }
    c = c ?? criar('retirada', r.nome, { retirarAPartirDe: r.retirarAPartirDe })
    if (opts.placeId) c.placeIds = [opts.placeId]
    return { ok: true as const, coupon: c, reward: r }
  }
  return { ok: false as const, motivo: 'Esse prêmio não precisa de resgate.' }
}

/** Retirada confirmada no encontro ou no ponto parceiro (documento com foto). */
export function markPickedUp(d: DB, rewardId: string) {
  const r = d.rewards.find((x) => x.id === rewardId)
  if (!r || r.estado !== 'retirar') return false
  if (r.retirarAPartirDe && ms(r.retirarAPartirDe) > ms(d.clock)) return false
  r.estado = 'retirado'
  r.retiradoEm = d.clock
  const c = d.coupons.find((x) => x.id === r.couponId)
  if (c) {
    c.usado = true
    c.usadoEm = d.clock
  }
  return true
}

/** Liga um Turbo 24 h guardado: treino e junto valem em dobro por 24 h (não soma com o evento). */
export function activateTurbo(d: DB, turboId?: string) {
  syncTempo(d)
  if (d.inventory.turboAtivoAte && ms(d.inventory.turboAtivoAte) > ms(d.clock)) return { ok: false as const, motivo: 'Já tem um turbo rodando.' }
  const t = d.inventory.turbos.find((x) => x.estado === 'guardado' && (!turboId || x.id === turboId))
  if (!t) return { ok: false as const, motivo: 'Nenhum turbo guardado.' }
  t.estado = 'ativo'
  t.ativadoEm = d.clock
  t.ate = isoDe(ms(d.clock) + DIA_MS)
  d.inventory.turboAtivoAte = t.ate
  const r = d.rewards.find((x) => x.id === t.origem)
  if (r) {
    r.estado = 'ativo'
    r.usadoEm = d.clock
    r.ativoAte = t.ate
  }
  return { ok: true as const, turbo: t, evento: emEventoDobro(d, d.clock) }
}

/** Dá um Turbo de presente (trilha extra) pra alguém do grupo. */
export function giftTurbo(d: DB, paraId: string) {
  const t = d.inventory.turbos.find((x) => x.estado === 'guardado' && x.origem.startsWith('estrela-'))
  if (!t) return { ok: false as const, motivo: 'Nenhum Turbo de presente guardado.' }
  if (d.inventory.turbosPresenteDados.filter((x) => x.paraId === paraId).length >= 2) return { ok: false as const, motivo: 'Cada pessoa recebe no máximo 2 por temporada.' }
  t.estado = 'usado'
  t.ativadoEm = d.clock
  d.inventory.turbosPresenteDados.push({ id: t.id, paraId, em: d.clock })
  return { ok: true as const }
}

/**
 * Usa um escudo da sequência no grupo: protege só a sua parte (você conta como "treinou" na semana).
 * No máximo 1 escudo em uso por grupo a cada 4 semanas. Nunca é vendido.
 */
export function useShield(d: DB, grupoId: string) {
  const sem = semanaAtual(d)
  const g = d.groups.find((x) => x.id === grupoId)
  if (!g) return { ok: false as const, motivo: 'Grupo não encontrado.' }
  const usadoPerto = g.semanas.some((s) => s.escudos?.length && Math.abs(s.semana - sem) < 4)
  if (usadoPerto) return { ok: false as const, motivo: 'Esse grupo já usou um escudo nas últimas 4 semanas.' }
  const e = d.inventory.escudos.find((x) => x.estado === 'guardado')
  if (!e) return { ok: false as const, motivo: 'Nenhum escudo guardado.' }
  e.estado = 'usado'
  e.usadoEm = d.clock
  e.grupoId = grupoId
  e.semana = sem
  const linha = g.semanas.find((s) => s.semana === sem)
  if (linha) linha.escudos = [...(linha.escudos ?? []), d.meId]
  const r = d.rewards.find((x) => x.id === e.origem)
  if (r) {
    r.estado = 'usado'
    r.usadoEm = d.clock
  }
  return { ok: true as const }
}

// ───────────────────────────── PREMIUM (simulado) ─────────────────────────────
/**
 * Compra simulada (nada é cobrado). Libera na hora, de forma retroativa, os prêmios Premium dos
 * níveis já alcançados: digitais "pronto pra abrir"; físicos "retirar" a partir do 8º dia
 * (7 dias de arrependimento antes); serviço (mês na academia) "ativar". Passe e Anual trazem o
 * Vale Profissional de R$ 30 na 1ª compra. O Premium não mexe em XP.
 */
export function buyPremium(d: DB, plano: 'passe' | 'anual' | 'digital') {
  syncTempo(d)
  if (temPremium(d)) return { ok: false as const, motivo: 'Você já tem o Premium.' }
  const em = d.clock
  const hoje = diaBR(em)
  const temporada = d.seasons.find((s) => s.status === 'ativa')
  const valeAte = plano === 'passe' ? iso(temporada?.fim ?? T1_FIM, '23:59') : plano === 'anual' ? iso(addDias(hoje, 365), '23:59') : iso(addDias(hoje, 30), '23:59')
  const fisicos = plano === 'digital' ? null : iso(addDias(hoje, 8), '00:00')
  const compra: Purchase = { id: novoId(d, 'compra'), plano, nome: plano === 'passe' ? `Passe Premium ${temporada?.id ?? 'T1'} · ${temporada?.nome ?? 'Largada'}` : NOMES_PLANO[plano], preco: PRECOS[plano], em, valeAte, renova: plano !== 'passe', status: 'ativa', fisicosAPartirDe: fisicos, liberados: [] }
  d.purchases.push(compra)
  const liberados: Reward[] = []
  for (const r of d.rewards.filter((x) => x.faixa === 'premium' && x.estado === 'alcancado')) {
    if (plano === 'digital' && !r.digital) continue
    if (r.tipo === 'fisico') {
      r.estado = 'retirar'
      r.retirarAPartirDe = fisicos
    } else if (r.tipo === 'servico') r.estado = 'ativar'
    else r.estado = 'pronto'
    liberados.push(r)
    compra.liberados.push(r.id)
  }
  let vale: Coupon | null = null
  const primeira = d.purchases.filter((p) => p.plano !== 'digital').length === 1
  if (plano !== 'digital' && primeira && !d.coupons.some((c) => c.tipo === 'vale')) {
    const codigo = novoCupom(d)
    vale = { id: novoId(d, 'cupom'), codigo, tipo: 'vale', titulo: 'Vale Profissional', rewardId: null, qr: `TB3|vale|${codigo}|${d.meId}`, criadoEm: em, validoAte: isoDe(ms(em) + 365 * DIA_MS), usoUnico: true, usado: false, usadoEm: null, profissionalId: null, eventId: null, placeIds: [], retirarAPartirDe: null, valor: 'R$ 30' }
    d.coupons.push(vale)
  }
  const digitais = liberados.filter((r) => r.estado === 'pronto').length
  return { ok: true as const, purchase: compra, liberados, digitais, fisicos: liberados.filter((r) => r.tipo === 'fisico').length, servicos: liberados.filter((r) => r.tipo === 'servico').length, vale }
}

/** Estorno ou cancelamento: o Premium sai e o que não foi retirado volta a "alcançado". */
export function cancelPremium(d: DB, motivo: 'estornada' | 'cancelada' = 'estornada') {
  const p = temPremium(d)
  if (!p) return false
  p.status = motivo
  for (const r of d.rewards.filter((x) => x.faixa === 'premium')) {
    if (r.estado === 'bloqueado' || r.estado === 'retirado') continue
    if (levelForXP(meDe(d).xp) >= r.nivel) {
      r.estado = 'alcancado'
      r.retirarAPartirDe = null
    }
  }
  return true
}

/** "Agora não" na tela Premium (depois de 2, a faixa Premium do Passe encolhe pra uma linha). */
export function premiumAgoraNao(d: DB) {
  d.settings.premiumAgoraNao = (d.settings.premiumAgoraNao ?? 0) + 1
}

// ───────────────────────────── VALIDAÇÃO DE TREINO ─────────────────────────────
export interface ValidacaoInput {
  modalidade: Modalidade
  duracaoMin: number
  km?: number | null
  tempoSeg?: number | null
  metros?: number | null
  placeId?: string | null
  rotinaId?: string | null
  cadencia?: number | null
  guiado?: boolean // aula com professor (funcional)
}

/** Regras por modalidade (RECOMPENSAS, seção 3). Devolve null quando valida ou o motivo, sem culpa. */
export function validarTreino(db: DB, t: ValidacaoInput): string | null {
  const place = t.placeId ? db.places.find((p) => p.id === t.placeId) : undefined
  const min = t.tempoSeg ? t.tempoSeg / 60 : t.duracaoMin
  switch (t.modalidade) {
    case 'corrida': {
      if (min < 15) return 'Corrida conta com 15 min ou mais.'
      if ((t.km ?? 0) < 2) return 'Corrida conta com 2 km ou mais.'
      const ritmo = (min * 60) / (t.km ?? 1)
      if (ritmo < 180 || ritmo > 540) return 'O ritmo ficou fora de 3 a 9 min/km (ônibus, bike ou parada longa?).'
      if (t.cadencia != null && t.cadencia < 140) return 'A cadência ficou abaixo de 140 passos por minuto.'
      return null
    }
    case 'caminhada': {
      if (min < 25) return 'Caminhada conta com 25 min ou mais.'
      if ((t.km ?? 0) < 2) return 'Caminhada conta com 2 km ou mais.'
      const vel = (t.km ?? 0) / (min / 60)
      if (vel < 3 || vel > 7.5) return 'A velocidade ficou fora de 3 a 7,5 km/h.'
      if (t.cadencia != null && t.cadencia < 90) return 'A cadência ficou abaixo de 90 passos por minuto.'
      return null
    }
    case 'academia':
      if (!place || place.tipo !== 'academia' || !place.listaTB3) return 'Academia só conta nas academias da lista TB3.'
      if (t.duracaoMin < 30) return 'Academia conta com 30 min ou mais no local.'
      return null
    case 'natacao':
      if (!place || place.tipo !== 'piscina' || !place.listaTB3 || !place.guardaVidas) return 'Natação só conta em piscina da lista TB3, com guarda-vidas ou professor.'
      if (t.duracaoMin < 20) return 'Natação conta com 20 min ou mais.'
      if (!t.metros) return 'Registre os metros nadados.'
      return null
    case 'funcional':
      if (t.duracaoMin < 30) return 'Funcional conta com 30 min ou mais.'
      if (!t.guiado && !(place && place.listaTB3)) return 'Funcional conta em aula com professor ou num lugar da lista TB3.'
      return null
    case 'em-casa': {
      const rot = t.rotinaId ? db.routines.find((r) => r.id === t.rotinaId) : undefined
      if (!rot || !rot.emCasa) return 'Treino em casa conta com uma rotina guiada até o fim.'
      if (t.duracaoMin < 15) return 'A rotina em casa conta com 15 min ou mais.'
      return null
    }
  }
}

// ───────────────────────────── TREINO ─────────────────────────────
export interface WorkoutInput {
  modalidade: Modalidade
  sessionId?: string | null
  inicio?: ISO
  fim?: ISO // padrão: inicio + duração; o relógio avança até aqui
  duracaoMin: number
  km?: number | null
  tempoSeg?: number | null
  metros?: number | null
  voltas?: number | null
  passos?: number | null
  splits?: number[] | null
  subidaM?: number | null
  paradas?: number | null
  rota?: LatLng[] | null
  comIds?: string[]
  placeId?: string | null
  localTexto?: string
  foto?: string | null
  titulo?: string | null
  nota?: string | null
  esforco?: Activity['esforco']
  rotinaId?: string | null
  cadencia?: number | null
  /** Treinos das outras pessoas da mesma sessão (o app delas também finaliza). */
  outros?: { personId: string; km?: number | null; tempoSeg?: number | null; duracaoMin?: number; splits?: number[] | null }[]
  semPost?: boolean
}

export interface WorkoutLinha {
  tipo: XPTipo
  label: string
  xp: number
}

export interface WorkoutResult {
  ok: boolean
  motivo: string | null
  activity: Activity
  xp: number
  linhas: WorkoutLinha[]
  cortado: number
  award: AwardResult
  sequencia: { grupoId: string; de: number; para: number } | null
  desafio: { challengeId: string; feitos: number; meta: number; fechou: boolean } | null
  missoesProntas: string[]
}

function semanaDeAtividades(db: DB, personId: string, semana: number) {
  return db.activities.filter((a) => a.personId === personId && a.validado && a.modalidade !== 'em-casa' && a.semana === semana)
}

/**
 * Finaliza um treino: valida pela regra da modalidade, cria o treino, soma +100 treino,
 * +50 junto, Largada (6 primeiros em dobro), conta nova, reforço de ritmo, desafio (+80) e
 * semana fechada (+40) quando o treino fecha o desafio do grupo, e atualiza sequência,
 * missões, rotina e feed. A corrida de sábado do Yuri dá exatamente +270 (nível 39 → 40).
 */
export function finishWorkout(d: DB, w: WorkoutInput): WorkoutResult {
  syncTempo(d)
  const me = meDe(d)
  const sess = w.sessionId ? d.sessions.find((s) => s.id === w.sessionId) : undefined
  const inicio = w.inicio ?? sess?.inicio ?? addMin(d.clock, -w.duracaoMin)
  const fim = w.fim ?? addMin(inicio, w.duracaoMin)
  const placeId = w.placeId ?? sess?.placeId ?? null
  const place = placeId ? d.places.find((p) => p.id === placeId) : undefined
  const comIds = w.comIds ?? (sess ? d.sessionParticipants.filter((p) => p.sessionId === sess.id && p.presente && p.personId !== me.id).map((p) => p.personId) : [])
  const motivo = validarTreino(d, { modalidade: w.modalidade, duracaoMin: w.duracaoMin, km: w.km, tempoSeg: w.tempoSeg, metros: w.metros, placeId, rotinaId: w.rotinaId, cadencia: w.cadencia, guiado: !!sess?.responsavel })
  const semana = semanaDaTemporada(inicio)
  const emCasa = w.modalidade === 'em-casa'
  const anteriores = d.activities.filter((a) => a.personId === me.id && a.validado && a.modalidade !== 'em-casa')
  const largada = !motivo && !emCasa && anteriores.length < LARGADA_TREINOS
  const act: Activity = {
    id: novoId(d, 'a'),
    personId: me.id,
    modalidade: w.modalidade,
    inicio,
    duracaoMin: w.duracaoMin,
    km: w.km ?? null,
    tempoSeg: w.tempoSeg ?? null,
    metros: w.metros ?? null,
    voltas: w.voltas ?? null,
    passos: w.passos ?? null,
    splits: w.splits ?? null,
    subidaM: w.subidaM ?? null,
    paradas: w.paradas ?? null,
    rota: w.rota ?? null,
    sessionId: sess?.id ?? null,
    grupoId: sess?.grupoId ?? null,
    comIds,
    emGrupo: comIds.length > 0,
    placeId,
    localTexto: w.localTexto ?? sess?.localTexto ?? place?.nome ?? '',
    validado: !motivo,
    motivo,
    contestado: false,
    foraDeCasa: !emCasa,
    largada,
    rotinaId: w.rotinaId ?? null,
    titulo: w.titulo ?? null,
    foto: w.foto ?? null,
    nota: w.nota ?? null,
    esforco: w.esforco ?? null,
    xp: 0,
    semana,
  }
  d.activities.push(act)
  if (ms(fim) > ms(d.clock)) d.clock = fim
  const linhas: WorkoutLinha[] = []
  let award = vazio(me.xp)
  const add = (o: AwardOpts) => {
    const r = awardXP(d, { em: fim, ref: act.id, ...o })
    award = somar(award, r)
    if (r.xp || r.cortado) linhas.push({ tipo: o.tipo, label: o.label, xp: r.xp })
    return r
  }
  let sequencia: WorkoutResult['sequencia'] = null
  let desafio: WorkoutResult['desafio'] = null
  if (motivo) {
    return { ok: false, motivo, activity: act, xp: 0, linhas, cortado: 0, award, sequencia, desafio, missoesProntas: [] }
  }
  const hoje = diaBR(fim)
  const meus = d.xpEvents.filter((e) => e.personId === me.id)
  if (emCasa) {
    const jaSemana = meus.some((e) => e.tipo === 'em-casa' && e.semana === semana)
    if (!jaSemana) add({ tipo: 'em-casa', xp: XP.emCasa, label: 'Treino em casa', semDobro: true })
  } else {
    const treinosHoje = meus.filter((e) => e.tipo === 'treino' && diaBR(e.em) === hoje).length
    const treinosSemana = meus.filter((e) => e.tipo === 'treino' && e.semana === semana).length
    const juntoHoje = meus.filter((e) => e.tipo === 'junto' && diaBR(e.em) === hoje).length
    const juntoSemana = meus.filter((e) => e.tipo === 'junto' && e.semana === semana).length
    const contaNova = !meus.some((e) => e.tipo === 'conta-nova')
    if (contaNova) add({ tipo: 'conta-nova', xp: XP.contaNova, label: 'Conta nova', semDobro: true })
    if (treinosHoje < 1 && treinosSemana < 6) add({ tipo: 'treino', xp: XP.treino, label: 'treino feito', semDobro: largada })
    if (act.emGrupo && juntoHoje < 1 && juntoSemana < 6) add({ tipo: 'junto', xp: XP.junto, label: 'junto', semDobro: largada })
    if (largada) {
      if (treinosHoje < 1) add({ tipo: 'largada', xp: XP.treino, label: 'Largada: treino em dobro', semDobro: true })
      if (act.emGrupo && juntoHoje < 1) add({ tipo: 'largada', xp: XP.junto, label: 'Largada: junto em dobro', semDobro: true })
    } else {
      // Fôlego guardado (voltou depois de semana inteira parado) ou reforço de ritmo (atrasado na temporada)
      const ultimo = anteriores.sort((a, b) => ms(b.inicio) - ms(a.inicio))[0]
      const desde = me.desde > T1_INICIO ? me.desde : T1_INICIO
      const semanasPassadas = Math.floor(difDias(desde, hoje) / 7)
      if (ultimo && difDias(diaBR(ultimo.inicio), hoje) > 7) add({ tipo: 'folego', xp: XP.folego, label: 'Fôlego guardado: que bom te ver de volta', semDobro: true })
      else if (semanasPassadas > 0 && me.xp < 750 * semanasPassadas) add({ tipo: 'reforco', xp: XP.reforco, label: 'Reforço de ritmo', semDobro: true })
    }
  }
  // sessão e participantes
  if (sess) {
    const part = participante(d, sess.id, me.id)
    part.presente = true
    part.entrouEm = part.entrouEm ?? inicio
    for (const o of w.outros ?? []) {
      const pp = participante(d, sess.id, o.personId)
      pp.presente = true
      if (!d.activities.some((a) => a.personId === o.personId && a.sessionId === sess.id)) {
        const outro: Activity = { ...act, id: novoId(d, 'a'), personId: o.personId, km: o.km ?? act.km, tempoSeg: o.tempoSeg ?? act.tempoSeg, duracaoMin: o.duracaoMin ?? act.duracaoMin, splits: o.splits ?? null, nota: null, esforco: null, largada: false, rotinaId: null, comIds: [me.id, ...comIds.filter((x) => x !== o.personId)], xp: 150 }
        d.activities.push(outro)
        awardXP(d, { tipo: 'treino', xp: 150, label: 'treino', personId: o.personId })
      }
    }
    if (d.sessionParticipants.filter((p) => p.sessionId === sess.id && p.presente).every((p) => d.activities.some((a) => a.sessionId === sess.id && a.personId === p.personId))) {
      sess.status = 'encerrada'
      sess.encerradaEm = fim
    }
  }
  // desafios e sequência
  for (const ch of d.challenges.filter((c) => c.estado === 'ativo' && c.participantes.includes(me.id) && ms(c.inicio) <= ms(inicio) && ms(inicio) <= ms(c.fim))) {
    const prog = progressoDesafio(d, ch)
    if (ch.tipo === 'treinos-semana' && ch.porPessoa) {
      const fechou = ch.participantes.every((id) => (prog.porPessoa[id] ?? 0) >= ch.meta)
      desafio = { challengeId: ch.id, feitos: prog.porPessoa[me.id] ?? 0, meta: ch.meta, fechou }
      if (fechou) {
        ch.estado = 'concluido'
        ch.concluidoEm = fim
        add({ tipo: 'desafio', xp: ch.premio.xp, label: `desafio ${ch.meta}/${ch.meta}` })
        for (const id of ch.participantes.filter((x) => x !== me.id)) awardXP(d, { tipo: 'desafio', xp: ch.premio.xp, label: 'desafio', personId: id })
        const g = d.groups.find((x) => x.id === ch.grupoId)
        const linha = g?.semanas.find((s) => s.semana === semana)
        if (g && linha && linha.status === 'aberta') {
          const de = sequenciaDoGrupo(g)
          linha.status = 'fechada'
          const para = sequenciaDoGrupo(g)
          g.recorde = Math.max(g.recorde, para)
          sequencia = { grupoId: g.id, de, para }
          add({ tipo: 'semana', xp: XP.semana, label: 'sequência' })
          for (const id of ch.participantes.filter((x) => x !== me.id)) awardXP(d, { tipo: 'semana', xp: XP.semana, label: 'semana fechada', personId: id })
          criarPost(d, { autorId: g.criadorId, comIds: ch.participantes.filter((x) => x !== g.criadorId), em: addMin(fim, 1), tipo: 'desafio', grupoId: g.id, titulo: 'Desafio fechado', texto: `${ch.meta} treinos cada`, xp: ch.premio.xp, activityId: null })
        }
      }
    } else if (!ch.porPessoa && prog.total >= ch.meta) {
      ch.estado = 'concluido'
      ch.concluidoEm = fim
      const g = d.groups.find((x) => x.id === ch.grupoId)
      if (g && ch.premio.selo && !g.selos.includes(ch.premio.selo)) g.selos.push(ch.premio.selo)
    }
  }
  act.xp = linhas.reduce((s, l) => s + l.xp, 0)
  // rotina
  if (w.rotinaId) {
    const rot = d.routines.find((r) => r.id === w.rotinaId)
    if (rot?.progresso) {
      const daSemana = rot.treinos.filter((t) => t.semana === rot.progresso!.semanaAtual)
      // semana sem treinos escritos: conta o que foi feito nela (não trava a rotina)
      const n = (daSemana.length ? rot.progresso.feitos.filter((f) => daSemana.some((t) => t.n === f.treino)).length : rot.progresso.feitos.length) + 1
      rot.progresso.feitos.push({ treino: n, activityId: act.id, em: fim, emGrupo: act.emGrupo })
      if (n >= rot.vezesSemana && rot.progresso.semanaAtual < rot.semanas) {
        rot.progresso.semanaAtual += 1
        rot.progresso.feitos = []
      }
    }
  }
  // feed
  if (!w.semPost) {
    const existente = sess ? d.posts.find((p) => p.tipo === 'treino' && d.activities.find((a) => a.id === p.activityId)?.sessionId === sess.id) : undefined
    const lv = award.subiu ? levelProgress(me.xp) : null
    const passe = lv ? { nivel: lv.nivel, nome: passLevel(lv.nivel).gratis.rotulo ?? '', liberou: passLevel(lv.nivel).gratis.nome ?? '' } : null
    if (existente) existente.passe = passe
    else criarPost(d, { autorId: me.id, comIds, em: fim, tipo: 'treino', activityId: act.id, grupoId: act.grupoId, titulo: w.titulo ?? null, texto: null, foto: w.foto ?? null, xp: act.xp, passe })
  }
  d.settings.modalidadeLembrada = w.modalidade
  const prontas = atualizarMissoes(d)
  return { ok: true, motivo: null, activity: act, xp: act.xp, linhas, cortado: award.cortado, award, sequencia, desafio, missoesProntas: prontas }
}

/** Contestar um treino que não validou (resposta em até 5 dias). */
export function contestWorkout(d: DB, activityId: string) {
  const a = d.activities.find((x) => x.id === activityId)
  if (!a || a.validado) return false
  a.contestado = true
  notificar(d, { tipo: 'sistema', em: d.clock, titulo: 'Recebemos sua contestação', texto: 'Uma pessoa da equipe olha e responde em até 5 dias. Sem punição automática.', href: '/evolucao' })
  return true
}

function participante(d: DB, sessionId: string, personId: string): SessionParticipant {
  let p = d.sessionParticipants.find((x) => x.sessionId === sessionId && x.personId === personId)
  if (!p) {
    p = { id: `sp-${sessionId}-${personId}`, sessionId, personId, rsvp: null, rsvpEm: null, xpEuVou: false, presente: false, entrouEm: null, status: null, statusTipo: null }
    d.sessionParticipants.push(p)
  }
  return p
}

function criarPost(d: DB, p: Partial<Post> & Pick<Post, 'autorId' | 'em' | 'tipo'>) {
  const post: Post = { id: novoId(d, 'post'), comIds: [], activityId: null, grupoId: null, titulo: null, texto: null, foto: null, xp: null, passe: null, visibilidade: 'grupo', escondido: { mapa: false, foto: false, numeros: false }, ...p }
  d.posts.unshift(post)
  return post
}

/** Semanas seguidas fechadas, contando para trás a partir da última semana já decidida. */
export function sequenciaDoGrupo(g: { semanas: { semana: number; status: string }[] }) {
  const decididas = g.semanas.filter((s) => s.status === 'fechada' || s.status === 'quebrou').sort((a, b) => b.semana - a.semana)
  let n = 0
  for (const s of decididas) {
    if (s.status !== 'fechada') break
    n++
  }
  return n
}

// ───────────────────────────── DESAFIOS ─────────────────────────────
/** Progresso de um desafio, calculado dos treinos (+ base de quem não está no seed). */
export function progressoDesafio(db: DB, ch: Challenge) {
  const porPessoa: Record<string, number> = {}
  for (const id of ch.participantes) porPessoa[id] = ch.base[id] ?? 0
  const acts = db.activities.filter((a) => a.validado && ch.participantes.includes(a.personId) && ms(a.inicio) >= ms(ch.inicio) && ms(a.inicio) <= ms(ch.fim) && ms(a.inicio) <= ms(db.clock) && (!ch.modalidades || ch.modalidades.includes(a.modalidade)))
  for (const a of acts) {
    if (ch.tipo === 'treinos-semana') {
      if (a.modalidade !== 'em-casa') porPessoa[a.personId] += 1
    } else if (ch.tipo === 'km') porPessoa[a.personId] += a.km ?? 0
    else if (ch.tipo === 'minutos') porPessoa[a.personId] += a.duracaoMin
  }
  if (ch.tipo === 'dias-sem-faltar') {
    for (const id of ch.participantes) porPessoa[id] = new Set(acts.filter((a) => a.personId === id).map((a) => diaBR(a.inicio))).size + (ch.base[id] ?? 0)
  }
  for (const k of Object.keys(porPessoa)) porPessoa[k] = Math.round(porPessoa[k] * 10) / 10
  const total = Math.round(Object.values(porPessoa).reduce((s, x) => s + x, 0) * 10) / 10
  const feitos = ch.porPessoa ? Math.min(...ch.participantes.map((id) => porPessoa[id] ?? 0)) : total
  return { porPessoa, total, feitos, pct: Math.min(100, Math.round(((ch.porPessoa ? (porPessoa[db.meId] ?? 0) : total) / ch.meta) * 100)), faltam: Math.max(0, Math.round((ch.meta - (ch.porPessoa ? (porPessoa[db.meId] ?? 0) : total)) * 10) / 10) }
}

/** Meta do app para o desafio semanal: mediana das metas pessoais do grupo + 1, entre 3 e 5. */
export function metaDoApp(db: DB, grupoId: string) {
  const metas = db.groupMembers.filter((m) => m.grupoId === grupoId && m.status === 'ativo').map((m) => m.metaPessoal).sort((a, b) => a - b)
  if (!metas.length) return 3
  const meio = Math.floor(metas.length / 2)
  const mediana = metas.length % 2 ? metas[meio] : Math.round((metas[meio - 1] + metas[meio]) / 2)
  return Math.max(3, Math.min(5, mediana + 1))
}

/** Cria um desafio do grupo (sem XP: o +80 é só do desafio da semana, com meta do app). */
export function createChallenge(d: DB, o: { grupoId: string; tipo: Challenge['tipo']; meta: number; dias: number; participantes: string[]; selo: string; titulo?: string }) {
  const inicio = iso(diaBR(d.clock), '00:00')
  const fim = iso(addDias(diaBR(d.clock), o.dias - 1), '23:59')
  const nomes: Record<Challenge['tipo'], string> = { 'treinos-semana': `${o.meta} treinos`, minutos: `${o.meta} min somados`, km: `${o.meta} km somando o grupo`, 'dias-sem-faltar': `${o.meta} dias sem faltar` }
  const ch: Challenge = {
    id: novoId(d, 'des'),
    grupoId: o.grupoId,
    titulo: o.titulo ?? nomes[o.tipo],
    subtitulo: o.tipo === 'minutos' || o.tipo === 'km' ? `soma de ${o.participantes.length} · vale sozinho` : 'cada um · vale sozinho',
    tipo: o.tipo,
    meta: o.meta,
    porPessoa: o.tipo === 'treinos-semana' || o.tipo === 'dias-sem-faltar',
    modalidades: null,
    participantes: Array.from(new Set([d.meId, ...o.participantes])),
    inicio,
    fim,
    criadoPor: d.meId,
    metaDoApp: null,
    premio: { xp: 0, selo: o.selo, figurinha: null },
    estado: 'ativo',
    concluidoEm: null,
    semana: null,
    base: {},
  }
  d.challenges.push(ch)
  for (const id of ch.participantes.filter((x) => x !== d.meId)) {
    notificar(d, { tipo: 'desafio', em: d.clock, titulo: 'Desafio novo no grupo', texto: `${ch.titulo} · você chamou ${pessoa(d, id)?.nome ?? ''}`, href: '/desafios', refs: { challengeId: ch.id }, lido: true })
  }
  return ch
}

// ───────────────────────────── PRESENÇA ("Eu vou") ─────────────────────────────
/** "Eu vou" (+10, 1 por dia e 3 por semana), "Talvez" ou "Não dá" num treino marcado do grupo. */
export function rsvp(d: DB, sessionId: string, resposta: RSVP) {
  syncTempo(d)
  const s = d.sessions.find((x) => x.id === sessionId)
  if (!s) return { ok: false as const, xp: 0, motivo: 'Treino não encontrado.' }
  const p = participante(d, sessionId, d.meId)
  p.rsvp = resposta
  p.rsvpEm = d.clock
  let xp = 0
  let motivo: string | null = null
  if (resposta === 'vou' && !p.xpEuVou && s.grupoId) {
    const meus = d.xpEvents.filter((e) => e.personId === d.meId && e.tipo === 'eu-vou')
    const hoje = diaBR(d.clock)
    const sem = semanaAtual(d)
    if (meus.some((e) => diaBR(e.em) === hoje)) motivo = 'O +10 do "Eu vou" vale 1 por dia.'
    else if (meus.filter((e) => e.semana === sem).length >= 3) motivo = 'O +10 do "Eu vou" vale 3 por semana.'
    else {
      const r = awardXP(d, { tipo: 'eu-vou', xp: XP.euVou, label: `Eu vou · ${s.titulo}`, ref: s.id })
      xp = r.xp
      p.xpEuVou = true
    }
  }
  // responde o convite, se houver
  const conv = d.invites.find((i) => i.sessionId === sessionId && i.paraId === d.meId && i.status === 'pendente')
  if (conv) conv.status = resposta === 'nao' ? 'recusado' : 'aceito'
  for (const n of d.notifications.filter((n) => n.refs.sessionId === sessionId && n.tipo === 'convite-treino')) {
    n.respondido = true
    n.lido = true
  }
  atualizarMissoes(d)
  return { ok: true as const, xp, motivo }
}

// ───────────────────────────── OUTRAS FONTES DE XP ─────────────────────────────
/** Treino surpresa: +30 fixo (turbo e evento não dobram), foto até 23h59, 1 por semana por grupo, no máximo 2. */
export function surpriseWorkout(d: DB, o: { grupoId: string; foto: string; selfie?: string; texto?: string }) {
  syncTempo(d)
  const agora = d.clock
  const h = Number(horaBR(agora).slice(0, 2))
  if (h >= 22 || h < 6) return { ok: false as const, xp: 0, motivo: 'Treino surpresa nunca entre 22h e 6h.' }
  const s = d.surprises.find((x) => x.grupoId === o.grupoId && ms(x.avisoEm) <= ms(agora) && ms(agora) <= ms(x.ate))
  if (!s) return { ok: false as const, xp: 0, motivo: 'Não tem treino surpresa aberto nesse grupo agora.' }
  if (s.registros.some((r) => r.personId === d.meId)) return { ok: false as const, xp: 0, motivo: 'Você já registrou essa.' }
  const sem = semanaAtual(d)
  const naSemana = d.xpEvents.filter((e) => e.personId === d.meId && e.tipo === 'surpresa' && e.semana === sem).length
  s.registros.push({ personId: d.meId, em: agora, foto: o.foto, selfie: o.selfie ?? meDe(d).foto, texto: o.texto ?? '' })
  if (naSemana >= 2) return { ok: true as const, xp: 0, motivo: 'No máximo 2 treinos surpresa valem XP por semana.' }
  const r = awardXP(d, { tipo: 'surpresa', xp: XP.surpresa, label: 'Treino surpresa', ref: s.id, semDobro: true })
  criarPost(d, { autorId: d.meId, em: agora, tipo: 'surpresa', grupoId: o.grupoId, foto: o.foto, texto: o.texto ?? 'Treino surpresa', xp: r.xp })
  return { ok: true as const, xp: r.xp, motivo: null, award: r }
}

/** Check-in no encontro TB3 (QR do encontro): +100, 1 por semana. O treino do encontro conta à parte. */
export function checkInEncontro(d: DB, eventId: string) {
  syncTempo(d)
  const ev = d.events.find((e) => e.id === eventId)
  if (!ev) return { ok: false as const, xp: 0, motivo: 'Encontro não encontrado.' }
  if (ev.checkinEm) return { ok: false as const, xp: 0, motivo: 'Check-in já feito.' }
  ev.checkinEm = d.clock
  if (!ev.inscritosIds.includes(d.meId)) ev.inscritosIds.push(d.meId)
  const sem = semanaAtual(d)
  if (d.xpEvents.some((e) => e.personId === d.meId && e.tipo === 'encontro' && e.semana === sem)) return { ok: true as const, xp: 0, motivo: 'O encontro vale XP 1 vez por semana.' }
  const r = awardXP(d, { tipo: 'encontro', xp: XP.encontro, label: 'Encontro TB3', ref: ev.id })
  const prontas = atualizarMissoes(d)
  return { ok: true as const, xp: r.xp, motivo: null, award: r, missoesProntas: prontas }
}

/** Quiz da dica: +10 acertando ou não (1 por dia, 3 por semana). */
export function answerQuiz(d: DB, tipId: string, opcao: number) {
  syncTempo(d)
  const t = d.tips.find((x) => x.id === tipId)
  if (!t || !t.quiz) return { ok: false as const, xp: 0, certo: false, motivo: 'Essa dica não tem quiz.' }
  if (t.quizEm) return { ok: false as const, xp: 0, certo: t.quizResposta === t.quiz.correta, motivo: 'Você já respondeu.' }
  t.quizResposta = opcao
  t.quizEm = d.clock
  t.lidaEm = t.lidaEm ?? d.clock
  const certo = opcao === t.quiz.correta
  const meus = d.xpEvents.filter((e) => e.personId === d.meId && e.tipo === 'quiz')
  let xp = 0
  let motivo: string | null = null
  if (meus.some((e) => diaBR(e.em) === diaBR(d.clock))) motivo = 'O quiz vale XP 1 vez por dia.'
  else if (meus.filter((e) => e.semana === semanaAtual(d)).length >= 3) motivo = 'O quiz vale XP 3 vezes por semana.'
  else xp = awardXP(d, { tipo: 'quiz', xp: XP.quiz, label: `Quiz: ${t.titulo}`, ref: t.id }).xp
  atualizarMissoes(d)
  return { ok: true as const, xp, certo, motivo }
}

/** Receita feita com foto do prato: +15 (1 por dia, 2 por semana). Ler, salvar e mandar valem 0. */
export function recipeDone(d: DB, recipeId: string) {
  syncTempo(d)
  const r = d.recipes.find((x) => x.id === recipeId)
  if (!r) return { ok: false as const, xp: 0, motivo: 'Receita não encontrada.' }
  r.feitaEm.push(d.clock)
  const meus = d.xpEvents.filter((e) => e.personId === d.meId && e.tipo === 'receita')
  if (meus.some((e) => diaBR(e.em) === diaBR(d.clock))) return { ok: true as const, xp: 0, motivo: 'Receita vale XP 1 vez por dia.' }
  if (meus.filter((e) => e.semana === semanaAtual(d)).length >= 2) return { ok: true as const, xp: 0, motivo: 'Receita vale XP 2 vezes por semana.' }
  if (!r.fizeramIds.includes(d.meId)) r.fizeramIds.push(d.meId)
  const a = awardXP(d, { tipo: 'receita', xp: XP.receita, label: `Receita: ${r.titulo}`, ref: r.id })
  return { ok: true as const, xp: a.xp, motivo: null, award: a }
}

// ───────────────────────────── MISSÕES ─────────────────────────────
const TITULOS_DIA: { regra: MissionRegra; titulo: string; detalhe: string }[] = [
  { regra: 'treino-junto-hoje', titulo: 'Treine com alguém hoje', detalhe: 'Qualquer treino em grupo conta' },
  { regra: 'marcar-treino', titulo: 'Marque o treino de amanhã no grupo', detalhe: 'Um "Eu vou" ou um treino novo na agenda' },
  { regra: 'quiz', titulo: 'Responda o quiz da dica', detalhe: 'Acertando ou não' },
  { regra: 'boa', titulo: 'Mande um "Boa!" pra quem treinou hoje', detalhe: 'No feed ou no Início' },
  { regra: 'alongamento', titulo: 'Dia de descanso: alongamento guiado de 5 min', detalhe: 'Em Rotinas' },
]

/** Recalcula o progresso das missões abertas e marca as que ficaram prontas. Devolve os ids novos prontos. */
export function atualizarMissoes(d: DB): string[] {
  const meId = d.meId
  const prontas: string[] = []
  const acts = d.activities.filter((a) => a.personId === meId && a.validado && ms(a.inicio) <= ms(d.clock))
  for (const m of d.missions.filter((x) => x.personId === meId && x.estado === 'aberta')) {
    let p = m.progresso
    const naSemana = (iso: ISO) => semanaDaTemporada(iso) === m.semana
    const noDia = (iso: ISO) => m.dia !== null && diaBR(iso) === m.dia
    switch (m.regra) {
      case 'treino-junto-hoje':
        p = acts.some((a) => noDia(a.inicio) && a.emGrupo) ? 1 : 0
        break
      case 'treino-hoje':
        p = acts.some((a) => noDia(a.inicio)) ? 1 : 0
        break
      case 'boa':
        p = d.reactions.some((r) => r.personId === meId && noDia(r.em)) ? 1 : 0
        break
      case 'quiz':
        p = d.tips.some((t) => t.quizEm && noDia(t.quizEm)) ? 1 : 0
        break
      case 'marcar-treino':
        p = d.sessionParticipants.some((s) => s.personId === meId && s.rsvp === 'vou' && s.rsvpEm && noDia(s.rsvpEm)) || d.sessions.some((s) => s.criadorId === meId && m.dia !== null && diaBR(s.inicio) === addDias(m.dia, 1)) ? 1 : 0
        break
      case 'meta-semana':
        p = new Set(acts.filter((a) => naSemana(a.inicio) && a.modalidade !== 'em-casa').map((a) => diaBR(a.inicio))).size
        break
      case 'junto-semana':
        p = acts.filter((a) => naSemana(a.inicio) && a.emGrupo).length
        break
      case 'quizzes-semana':
        p = d.tips.filter((t) => t.quizEm && naSemana(t.quizEm)).length
        break
      case 'encontro':
        p = d.events.some((e) => e.checkinEm && (m.tipo === 'mega' ? semanaDaTemporada(e.checkinEm) >= (m.abreSemana ?? 1) : naSemana(e.checkinEm))) ? 1 : 0
        break
      case 'outra-modalidade': {
        const usuais = new Set(acts.filter((a) => semanaDaTemporada(a.inicio) < m.semana).map((a) => a.modalidade))
        p = acts.some((a) => naSemana(a.inicio) && (a.modalidade === 'natacao' || !usuais.has(a.modalidade) || d.sessions.find((s) => s.id === a.sessionId)?.tipo === 'aula-aberta')) ? 1 : 0
        break
      }
      case 'modalidade-nova': {
        const abre = m.abreSemana ?? 1
        const antes = new Set(acts.filter((a) => semanaDaTemporada(a.inicio) < abre).map((a) => a.modalidade))
        p = acts.some((a) => semanaDaTemporada(a.inicio) >= abre && !antes.has(a.modalidade)) ? 1 : 0
        break
      }
      case 'treinos-total':
        p = acts.filter((a) => a.modalidade !== 'em-casa').length
        break
      case 'pessoas-diferentes': {
        const abre = m.abreSemana ?? 1
        p = new Set(acts.filter((a) => semanaDaTemporada(a.inicio) >= abre).flatMap((a) => a.comIds)).size
        break
      }
      case 'sequencia': {
        const abre = m.abreSemana ?? 1
        const meus = d.groupMembers.filter((g) => g.personId === meId).map((g) => g.grupoId)
        p = Math.max(0, ...d.groups.filter((g) => meus.includes(g.id)).map((g) => g.semanas.filter((s) => s.semana >= abre && s.status === 'fechada').length))
        break
      }
      case 'alongamento':
        break
    }
    m.progresso = Math.min(m.meta, p)
    if (m.progresso >= m.meta) {
      m.estado = 'pronta'
      m.prontaEm = d.clock
      prontas.push(m.id)
    }
  }
  return prontas
}

/** Marca o alongamento guiado do dia de descanso como feito. */
export function completeStretch(d: DB) {
  const m = d.missions.find((x) => x.personId === d.meId && x.estado === 'aberta' && x.regra === 'alongamento' && x.dia === diaBR(d.clock))
  if (!m) return false
  m.progresso = 1
  m.estado = 'pronta'
  m.prontaEm = d.clock
  return true
}

/** "Resgatar tudo" (ou só as ids): o XP das missões cai aqui, fora do teto. */
export function claimMissions(d: DB, ids?: string[]) {
  syncTempo(d)
  atualizarMissoes(d)
  const lista = d.missions.filter((m) => m.personId === d.meId && m.estado === 'pronta' && (!ids || ids.includes(m.id)))
  let award = vazio(meDe(d).xp)
  for (const m of lista) {
    const r = awardXP(d, { tipo: m.tipo === 'mega' ? 'mega' : 'missao', xp: m.xp, label: m.titulo, ref: m.id })
    award = somar(award, r)
    m.estado = 'resgatada'
    m.resgatadaEm = d.clock
  }
  return { ok: lista.length > 0, missoes: lista.length, xp: award.xp, award, ids: lista.map((m) => m.id) }
}

/** "com Roger e Ana" (os sócios anfitriões do encontro); pra quem é um deles, só o outro: "com a Ana". */
function anfitrioesDoEncontro(d: DB) {
  const anf = d.people.filter((p) => (p.socio || p.crn) && p.id !== d.meId)
  return anf.length === 1 ? comNome(anf[0]) : `com ${listaNomes(anf)}`
}

/** Cria as missões da semana (3) e a do dia, se ainda não existem. */
export function gerarMissoes(d: DB) {
  const meId = d.meId
  const sem = semanaAtual(d)
  if (sem < 1 || sem > 12) return
  const hoje = diaBR(d.clock)
  const temSemana = d.missions.some((m) => m.personId === meId && m.tipo === 'semana' && m.semana === sem)
  if (!temSemana) {
    const meta = d.settings.metaSemana
    const rot: { regra: MissionRegra; titulo: string; detalhe: string }[] = [
      { regra: 'encontro', titulo: 'Vá a 1 encontro TB3', detalhe: `Domingo, 7h, ${anfitrioesDoEncontro(d)}` },
      { regra: 'quizzes-semana', titulo: 'Faça 2 quizzes', detalhe: 'Nas dicas' },
      { regra: 'outra-modalidade', titulo: 'Experimente outra modalidade', detalhe: 'Natação só em piscina da lista TB3 ou aula com professor' },
    ]
    const r = rot[sem % 3]
    const base = { personId: meId, semana: sem, dia: null, abreSemana: null, prontaEm: null, resgatadaEm: null, progresso: 0, estado: 'aberta' as const }
    d.missions.push(
      { ...base, id: `m-s${sem}-meta`, tipo: 'semana', titulo: `Bata sua meta: ${meta} dias`, detalhe: 'A meta que você escolheu (mínimo 2)', xp: 80, meta, regra: 'meta-semana', rotativa: false },
      { ...base, id: `m-s${sem}-junto`, tipo: 'semana', titulo: 'Treine junto 2 vezes', detalhe: 'Sessão com 2 pessoas ou mais', xp: 30, meta: 2, regra: 'junto-semana', rotativa: false },
      { ...base, id: `m-s${sem}-rot`, tipo: 'semana', titulo: r.titulo, detalhe: r.detalhe, xp: 20, meta: r.regra === 'quizzes-semana' ? 2 : 1, regra: r.regra, rotativa: true },
    )
  }
  if (!d.missions.some((m) => m.personId === meId && m.tipo === 'dia' && m.dia === hoje)) {
    const ds = diaSemana(hoje)
    const temTreinoHoje = d.sessions.some((s) => diaBR(s.inicio) === hoje && d.sessionParticipants.some((p) => p.sessionId === s.id && p.personId === meId && p.rsvp === 'vou'))
    const t = temTreinoHoje ? TITULOS_DIA[0] : ds === 0 ? TITULOS_DIA[4] : TITULOS_DIA[(ds + sem) % 4]
    d.missions.push({ id: `m-d-${hoje}`, personId: meId, tipo: 'dia', titulo: t.titulo, detalhe: t.detalhe, xp: 10, meta: 1, progresso: 0, estado: 'aberta', regra: t.regra, semana: sem, dia: hoje, abreSemana: null, prontaEm: null, resgatadaEm: null, rotativa: false })
  }
  for (const m of d.missions.filter((x) => x.personId === meId && x.tipo === 'mega' && x.estado === 'futura')) {
    if ((m.abreSemana ?? 99) <= sem) {
      m.estado = 'aberta'
      m.semana = sem
    }
  }
}

/**
 * Acerta o que depende do relógio: turbo que venceu, mega missão que abriu, missões da semana e do dia,
 * missões não feitas de semanas passadas. Chame no começo de cada ação (as ações daqui já chamam).
 */
export function syncTempo(d: DB) {
  const agora = ms(d.clock)
  for (const t of d.inventory.turbos.filter((x) => x.estado === 'ativo' && x.ate && ms(x.ate) <= agora)) {
    t.estado = 'usado'
    const r = d.rewards.find((x) => x.id === t.origem)
    if (r && r.estado === 'ativo') r.estado = 'usado'
  }
  if (d.inventory.turboAtivoAte && ms(d.inventory.turboAtivoAte) <= agora) d.inventory.turboAtivoAte = null
  const sem = semanaAtual(d)
  for (const m of d.missions.filter((x) => x.personId === d.meId && x.estado === 'aberta' && x.tipo !== 'mega' && x.semana < sem)) m.estado = 'expirada'
  if (d.settings.onboardingConcluido) gerarMissoes(d)
}

/**
 * Fecha uma semana do grupo (domingo, 23h59): a semana fecha se todo mundo treinou 2 vezes
 * (o escudo conta a parte de quem usou) → +40 e a sequência sobe; grupo de 3+ com todo mundo
 * em 2 ou mais → +30 "Grupo inteiro". Se não, a sequência quebra. Também resgata sozinho as
 * missões prontas e dá a vez da nova meta da semana.
 */
export function closeWeek(d: DB, semana = semanaAtual(d)) {
  const em = iso(addDias(inicioDaSemana(semana), 6), '23:59')
  const meusGrupos = d.groupMembers.filter((m) => m.personId === d.meId && m.status === 'ativo').map((m) => m.grupoId)
  let award = vazio(meDe(d).xp)
  const relogio = d.clock
  if (ms(em) > ms(d.clock)) d.clock = em
  // o app resgata sozinho as missões prontas (domingo, 23h59)
  atualizarMissoes(d)
  award = somar(award, claimMissions(d).award)
  for (const g of d.groups.filter((x) => meusGrupos.includes(x.id))) {
    const linha = g.semanas.find((s) => s.semana === semana)
    if (!linha) continue
    const membros = d.groupMembers.filter((m) => m.grupoId === g.id && m.status === 'ativo').map((m) => m.personId)
    const conta = (id: string) => semanaDeAtividades(d, id, semana).length
    const minutos = membros.reduce((s, id) => s + semanaDeAtividades(d, id, semana).filter((a) => a.modalidade === 'caminhada').reduce((t, a) => t + a.duracaoMin, 0), 0)
    const fecha = g.metaSemanaMin ? minutos >= g.metaSemanaMin || membros.every((id) => conta(id) >= 2 || linha.escudos?.includes(id)) : membros.every((id) => conta(id) >= 2 || linha.escudos?.includes(id))
    if (linha.status === 'aberta') {
      if (fecha) {
        linha.status = 'fechada'
        g.recorde = Math.max(g.recorde, sequenciaDoGrupo(g))
        // +40 vale 1 vez por semana (mesmo com 2 grupos fechando)
        if (!d.xpEvents.some((e) => e.personId === d.meId && e.tipo === 'semana' && e.semana === semana)) award = somar(award, awardXP(d, { tipo: 'semana', xp: XP.semana, label: `Semana fechada · ${g.nome}`, ref: g.id, em }))
      } else linha.status = 'quebrou'
    }
    if (membros.length >= 3 && membros.every((id) => conta(id) >= 2) && !d.xpEvents.some((e) => e.personId === d.meId && e.tipo === 'grupo-inteiro' && e.semana === semana)) {
      award = somar(award, awardXP(d, { tipo: 'grupo-inteiro', xp: XP.grupoInteiro, label: `Grupo inteiro · ${g.nome}`, ref: g.id, em }))
    }
    const prox = g.semanas.find((s) => s.semana === semana + 1)
    if (prox && prox.status === 'futura') prox.status = 'aberta'
    // desafio da semana seguinte, com a meta do app (grupos de 3 ou mais)
    if (prox && membros.length >= 3 && !d.challenges.some((c) => c.grupoId === g.id && c.tipo === 'treinos-semana' && c.semana === semana + 1)) {
      const meta = metaDoApp(d, g.id)
      const seg = inicioDaSemana(semana + 1)
      d.challenges.push({ id: `des-${g.id}-s${semana + 1}`, grupoId: g.id, titulo: `${meta} treinos na semana`, subtitulo: `cada um faz ${meta} · vale sozinho`, tipo: 'treinos-semana', meta, porPessoa: true, modalidades: null, participantes: membros, inicio: iso(seg, '00:00'), fim: iso(addDias(seg, 6), '23:59'), criadoPor: 'app', metaDoApp: `mediana do ${g.nome.split(' ')[0]} + 1`, premio: { xp: XP.desafio, selo: null, figurinha: null }, estado: semana + 1 <= 12 ? 'ativo' : 'futuro', concluidoEm: null, semana: semana + 1, base: {} })
    }
  }
  for (const ch of d.challenges.filter((c) => c.estado === 'ativo' && ms(c.fim) <= ms(em))) ch.estado = ch.porPessoa || progressoDesafio(d, ch).total < ch.meta ? 'nao-fechou' : 'concluido'
  if (d.settings.metaSemanaProxima) {
    d.settings.metaSemana = d.settings.metaSemanaProxima
    d.settings.metaSemanaProxima = null
  }
  if (ms(relogio) > ms(d.clock)) d.clock = relogio
  return award
}

/** Muda a meta da semana: vale a partir da próxima segunda. */
export function setWeeklyGoal(d: DB, dias: number) {
  const n = Math.max(2, Math.min(7, Math.round(dias)))
  d.settings.metaSemanaProxima = n === d.settings.metaSemana ? null : n
  const eu = d.groupMembers.filter((m) => m.personId === d.meId)
  for (const m of eu) m.metaPessoal = n
  return n
}

// ───────────────────────────── AÇÕES SEM XP (carinho não é moeda) ─────────────────────────────
/** "Boa!" num post (0 XP). Manda de novo = desfaz. */
export function sendBoa(d: DB, postId: string, texto: string | null = null) {
  const ja = d.reactions.find((r) => r.postId === postId && r.personId === d.meId)
  if (ja) return { ok: false as const, mandou: true }
  d.reactions.push({ id: novoId(d, 'r'), postId, personId: d.meId, tipo: 'boa', em: d.clock, texto })
  atualizarMissoes(d)
  return { ok: true as const, mandou: true }
}

export function addComment(d: DB, postId: string, texto: string) {
  const t = texto.trim()
  if (!t) return null
  const c = { id: novoId(d, 'c'), postId, personId: d.meId, em: d.clock, texto: t }
  d.comments.push(c)
  return c
}

export function markNotificationsRead(d: DB, ids?: string[]) {
  for (const n of d.notifications) if (!ids || ids.includes(n.id)) n.lido = true
}

/** Status marcado que o grupo vê ("cheguei na praça", "tô indo"). Nunca GPS. */
export function setPresenceStatus(d: DB, texto: string | null, tipo: PresencaStatusTipo = 'eai') {
  const me = meDe(d)
  me.status = texto ? { texto, tipo, em: d.clock } : null
  const hoje = diaBR(d.clock)
  for (const p of d.sessionParticipants.filter((x) => x.personId === me.id)) {
    const s = d.sessions.find((x) => x.id === p.sessionId)
    if (s && diaBR(s.inicio) === hoje && s.status !== 'encerrada') {
      p.status = texto
      p.statusTipo = texto ? tipo : null
    }
  }
}

/** Marca um treino na agenda do grupo e manda o convite (CAgenda). */
export function createSession(d: DB, o: { grupoId: string | null; modalidade: Modalidade; titulo?: string; dia: string; hora: string; placeId?: string | null; localTexto?: string; metaKm?: number | null; duracaoMin?: number; repetir?: 'nao' | 'semanal'; convidados?: string[] }) {
  const inicio = iso(o.dia, o.hora)
  const id = novoId(d, 's')
  const place = o.placeId ? d.places.find((p) => p.id === o.placeId) : undefined
  const nomes: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Treino em casa' }
  const s: Session = {
    id,
    grupoId: o.grupoId,
    criadorId: d.meId,
    modalidade: o.modalidade,
    titulo: o.titulo ?? `${nomes[o.modalidade]} das ${o.hora.replace(':00', 'h').replace(':', 'h')}`,
    tipo: 'treino',
    inicio,
    duracaoMin: o.duracaoMin ?? 50,
    placeId: o.placeId ?? null,
    localTexto: o.localTexto ?? place?.nome ?? '',
    metaKm: o.metaKm ?? null,
    codigo: codigoSessao(id + inicio),
    status: 'agendada',
    abertaEm: null,
    encerradaEm: null,
    responsavel: null,
    repetir: o.repetir ?? 'nao',
    quemVe: 'grupo',
    vozAviso: d.settings.telaTreino.voz,
    semana: semanaDaTemporada(inicio),
  }
  d.sessions.push(s)
  const eu = participante(d, id, d.meId)
  eu.rsvp = 'vou'
  eu.rsvpEm = d.clock
  const membros = o.grupoId ? d.groupMembers.filter((m) => m.grupoId === o.grupoId && m.personId !== d.meId && m.status === 'ativo').map((m) => m.personId) : []
  for (const pid of Array.from(new Set([...membros, ...(o.convidados ?? [])]))) {
    participante(d, id, pid)
    d.invites.push({ id: novoId(d, 'inv'), tipo: 'treino', grupoId: o.grupoId, sessionId: id, deId: d.meId, paraId: pid, em: d.clock, status: 'pendente', texto: null })
  }
  atualizarMissoes(d)
  return s
}

/** Abre a sala (QR + código) de um treino marcado, ou uma sala nova na hora. */
export function openSession(d: DB, o: { sessionId?: string; modalidade?: Modalidade; grupoId?: string | null; placeId?: string | null; metaKm?: number | null }) {
  let s = o.sessionId ? d.sessions.find((x) => x.id === o.sessionId) : undefined
  if (!s) {
    const hoje = diaBR(d.clock)
    s = createSession(d, { grupoId: o.grupoId ?? null, modalidade: o.modalidade ?? d.settings.modalidadeLembrada, dia: hoje, hora: horaBR(d.clock), placeId: o.placeId ?? null, metaKm: o.metaKm ?? null })
  }
  if (s.status === 'agendada') {
    s.status = 'aberta'
    s.abertaEm = d.clock
  }
  const eu = participante(d, s.id, d.meId)
  eu.presente = true
  eu.entrouEm = eu.entrouEm ?? d.clock
  return s
}

/** Entra numa sessão pelo código de 6 dígitos (ou pelo id lido no QR). */
export function joinSession(d: DB, codigoOuId: string) {
  const c = codigoOuId.replace(/\D/g, '')
  const s = d.sessions.find((x) => x.id === codigoOuId || (c.length === 6 && x.codigo === c && x.status !== 'encerrada'))
  if (!s) return { ok: false as const, motivo: 'Código não encontrado. Confere com quem abriu a sala.' }
  if (s.status === 'agendada') {
    s.status = 'aberta'
    s.abertaEm = d.clock
  }
  const p = participante(d, s.id, d.meId)
  p.presente = true
  p.entrouEm = d.clock
  p.status = 'entrou agora'
  p.statusTipo = 'pronto'
  return { ok: true as const, session: s }
}

/** Começa a sessão pra todo mundo da sala (vira "ao vivo"). */
export function startSession(d: DB, sessionId: string) {
  const s = d.sessions.find((x) => x.id === sessionId)
  if (!s) return false
  s.status = 'ao-vivo'
  if (ms(s.inicio) > ms(d.clock)) s.inicio = d.clock
  return true
}

/** Aceita ou recusa um convite de grupo ou de treino. */
export function answerInvite(d: DB, inviteId: string, aceitar: boolean) {
  const inv = d.invites.find((i) => i.id === inviteId)
  if (!inv || inv.status !== 'pendente') return false
  inv.status = aceitar ? 'aceito' : 'recusado'
  if (inv.tipo === 'grupo' && inv.grupoId) {
    const m = d.groupMembers.find((x) => x.grupoId === inv.grupoId && x.personId === d.meId)
    if (aceitar) {
      if (m) m.status = 'ativo'
      else d.groupMembers.push({ id: `gm-${inv.grupoId}-${d.meId}`, grupoId: inv.grupoId, personId: d.meId, papel: 'membro', desde: diaBR(d.clock), status: 'ativo', metaPessoal: d.settings.metaSemana })
      const g = d.groups.find((x) => x.id === inv.grupoId)
      if (g && !m) g.totalPessoas += 1
    } else if (m && m.status === 'convidado') d.groupMembers.splice(d.groupMembers.indexOf(m), 1)
  }
  if (inv.tipo === 'treino' && inv.sessionId) rsvp(d, inv.sessionId, aceitar ? 'vou' : 'nao')
  for (const n of d.notifications.filter((n) => n.refs.inviteId === inviteId)) {
    n.respondido = true
    n.lido = true
  }
  return true
}

/** Cria um grupo (quem cria escolhe capa, cor e emblema; todo mundo vê igual). */
export function createGroup(d: DB, o: { nome: string; descricao?: string; capa?: string; cor?: string; emblema?: 'sol' | 'folha' | 'estrela' | 'raio' | 'chama' | 'onda'; convidados?: string[] }) {
  const id = novoId(d, 'g')
  const sem = semanaAtual(d)
  d.groups.push({
    id,
    nome: o.nome,
    descricao: o.descricao ?? 'Treino junto',
    criadorId: d.meId,
    capa: o.capa ?? '/fotos/amigos.jpg',
    cor: o.cor ?? 'azul',
    emblema: o.emblema ?? 'raio',
    emblemaLabel: `${o.emblema ?? 'raio'}, ${o.cor ?? 'azul'}`,
    desde: diaBR(d.clock),
    agenda: 'a combinar',
    totalPessoas: 1,
    metaSemanaMin: null,
    semanas: Array.from({ length: Math.max(0, 12 - sem + 1) }, (_, i) => ({ semana: sem + i, status: i === 0 ? ('aberta' as const) : ('futura' as const) })),
    recorde: 0,
    selos: [],
    regras: 'Desafio da semana: cada um faz N treinos (mediana das metas + 1, entre 3 e 5). Vale sozinho.',
  })
  d.groupMembers.push({ id: `gm-${id}-${d.meId}`, grupoId: id, personId: d.meId, papel: 'criador', desde: diaBR(d.clock), status: 'ativo', metaPessoal: d.settings.metaSemana })
  for (const pid of o.convidados ?? []) {
    d.groupMembers.push({ id: `gm-${id}-${pid}`, grupoId: id, personId: pid, papel: 'membro', desde: diaBR(d.clock), status: 'convidado', metaPessoal: 3 })
    d.invites.push({ id: novoId(d, 'inv'), tipo: 'grupo', grupoId: id, sessionId: null, deId: d.meId, paraId: pid, em: d.clock, status: 'pendente', texto: null })
  }
  return id
}

/** Recado no mural do grupo (só o grupo vê). */
export function postToWall(d: DB, grupoId: string, texto: string) {
  const t = texto.trim()
  if (!t) return null
  return criarPost(d, { autorId: d.meId, em: d.clock, tipo: 'recado', grupoId, texto: t })
}

/** Lê uma dica (0 XP: ler e aplicar não valem XP). */
export function readTip(d: DB, tipId: string) {
  const t = d.tips.find((x) => x.id === tipId)
  if (t && !t.lidaEm) t.lidaEm = d.clock
}

/** Marca um copo d'água (widget Água, sem meta imposta). */
export function addWater(d: DB, n = 1) {
  const hoje = diaBR(d.clock)
  d.health.copos[hoje] = Math.max(0, (d.health.copos[hoje] ?? 0) + n)
  d.health.coposHoje = d.health.copos[hoje]
}

/** Primeiro uso: conclui o cadastro (CCadastro + CPermissoes). */
export function completeOnboarding(d: DB, o: { nome?: string; foto?: string; nascimento?: string; modalidades?: Modalidade[]; metaSemana?: number; momento?: Person['momento'] } = {}) {
  const me = meDe(d)
  if (o.nome) me.nome = o.nome
  if (o.foto) me.foto = o.foto
  if (o.nascimento) me.nascimento = o.nascimento
  if (o.modalidades?.length) me.modalidades = o.modalidades
  if (o.metaSemana) {
    me.metaSemana = o.metaSemana
    d.settings.metaSemana = o.metaSemana
  }
  if (o.momento) me.momento = o.momento
  d.settings.onboardingConcluido = true
  syncTempo(d)
}

/** Idade (anos completos) na data do relógio. O app é só para maiores de 18. */
export function idade(nascimento: string, hoje: string) {
  const [a, m, dd] = nascimento.split('-').map(Number)
  const [ha, hm, hd] = hoje.split('-').map(Number)
  return ha - a - (hm < m || (hm === m && hd < dd) ? 1 : 0)
}

/** Dica: segunda-feira (YYYY-MM-DD) da semana do relógio. */
export function segundaDaSemana(db: DB) {
  return segundaDe(db.clock)
}

// ───────────────────────────── PREVISÃO (o que um treino pode render) ─────────────────────────────
export interface PrevisaoXP {
  total: number
  linhas: WorkoutLinha[]
  garantido: number // treino + junto (+ dobros): o que já está garantido durante o treino
  noFim: number // desafio e sequência, que entram quando o treino termina
  fechaDesafio: boolean
  fechaSemana: boolean
  sobeNivel: boolean
  nivelDepois: number
}

/**
 * Quanto um treino pode render agora, sem mudar nada: +100 treino, +50 junto (se a sessão tem
 * mais gente), Largada ou turbo/evento em dobro, +80 desafio e +40 sequência se o treino fecha
 * o desafio da semana do grupo. A corrida das 6h15 do Yuri dá 270; "Treinar sozinho", +100.
 */
export function previsaoXP(db: DB, sessionId: string | null = null, sozinho = false): PrevisaoXP {
  const me = meDe(db)
  const hoje = diaBR(db.clock)
  const sem = semanaAtual(db)
  const meus = db.xpEvents.filter((e) => e.personId === me.id)
  const linhas: WorkoutLinha[] = []
  const s = sessionId ? db.sessions.find((x) => x.id === sessionId) : undefined
  const outros = s && !sozinho ? db.sessionParticipants.filter((p) => p.sessionId === s.id && p.personId !== me.id && (p.presente || p.rsvp === 'vou')).map((p) => p.personId) : []
  const treinoHoje = meus.some((e) => e.tipo === 'treino' && diaBR(e.em) === hoje)
  const juntoHoje = meus.some((e) => e.tipo === 'junto' && diaBR(e.em) === hoje)
  const feitos = db.activities.filter((a) => a.personId === me.id && a.validado && a.modalidade !== 'em-casa').length
  const largada = feitos < LARGADA_TREINOS
  const dobra = !largada && (turboAtivo(db, db.clock) || emEventoDobro(db, db.clock))
  if (!treinoHoje) linhas.push({ tipo: 'treino', xp: XP.treino * (largada || dobra ? 2 : 1), label: 'treino feito' })
  if (outros.length && !juntoHoje) linhas.push({ tipo: 'junto', xp: XP.junto * (largada || dobra ? 2 : 1), label: 'junto' })
  const garantido = linhas.reduce((t, l) => t + l.xp, 0)
  let fechaDesafio = false
  let fechaSemana = false
  for (const ch of db.challenges.filter((c) => c.estado === 'ativo' && c.tipo === 'treinos-semana' && c.porPessoa && c.participantes.includes(me.id) && ms(c.inicio) <= ms(db.clock) && ms(db.clock) <= ms(c.fim))) {
    const prog = progressoDesafio(db, ch)
    const ok = ch.participantes.every((id) => (prog.porPessoa[id] ?? 0) + (id === me.id || outros.includes(id) ? 1 : 0) >= ch.meta)
    if (ok && !meus.some((e) => e.tipo === 'desafio' && e.semana === sem)) {
      fechaDesafio = true
      linhas.push({ tipo: 'desafio', xp: ch.premio.xp, label: `desafio ${ch.meta}/${ch.meta}` })
      const g = db.groups.find((x) => x.id === ch.grupoId)
      if (g?.semanas.find((x) => x.semana === sem)?.status === 'aberta' && !meus.some((e) => e.tipo === 'semana' && e.semana === sem)) {
        fechaSemana = true
        linhas.push({ tipo: 'semana', xp: XP.semana, label: 'sequência' })
      }
      break
    }
  }
  const total = linhas.reduce((t, l) => t + l.xp, 0)
  const nivelDepois = levelForXP(me.xp + total)
  return { total, linhas, garantido, noFim: total - garantido, fechaDesafio, fechaSemana, sobeNivel: nivelDepois > levelForXP(me.xp), nivelDepois }
}
