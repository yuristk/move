'use client'
// Lógica do pacote "treinar-depois" (resumo, conquista, cartão e retrospectiva).
// Só LÊ o estado com os seletores e a economia; quem muda é a tela, via update(d => ...).
// Regra do dono: as telas mostram o ÚLTIMO treino real; antes de qualquer treino novo do Yuri
// (momento "antes"), mostram a corrida de sábado como no desenho (uma prévia calculada pela
// própria economia, sem mexer no estado de verdade).
import { useCallback, useMemo, useRef } from 'react'
import { produce } from 'immer'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { applyMoment } from '@/lib/demo'
import { seedDB } from '@/data/seed'
import { DIAS_CURTOS, MESES_CURTOS, diaBR, diaSemana, fmtKm, fmtNum, fmtRitmo, fmtTempo, horaCurta, levelForXP, levelProgress, passLevel, sendBoa } from '@/lib/economy'
import type { Activity, DB, Group, Modalidade, Person, Reward, XPTipo } from '@/lib/types'

// ───────────────────────────── nomes e textos ─────────────────────────────
export const MODALIDADE_NOME: Record<Modalidade, string> = {
  corrida: 'Corrida',
  caminhada: 'Caminhada',
  academia: 'Academia',
  natacao: 'Natação',
  funcional: 'Funcional',
  'em-casa': 'Treino em casa',
}
const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** "Sábado, 28 nov" */
export function diaLongo(iso: string) {
  const dia = diaBR(iso)
  const [, m, d] = dia.split('-').map(Number)
  return `${DIAS_LONGOS[diaSemana(dia)]}, ${d} ${MESES_CURTOS[m - 1]}`
}
/** "sáb, 28 nov" */
export function diaCurto(iso: string) {
  const dia = diaBR(iso)
  const [, m, d] = dia.split('-').map(Number)
  return `${DIAS_CURTOS[diaSemana(dia)]}, ${d} ${MESES_CURTOS[m - 1]}`
}
/** "28 nov" */
export function diaMes(iso: string) {
  const [, m, d] = diaBR(iso).split('-').map(Number)
  return `${d} ${MESES_CURTOS[m - 1]}`
}

/** Tira o texto entre aspas: 'Kit Reta Final: Turbo 24 h + medalha "Reta Final"' → 'Reta Final'. */
export function entreAspas(nome: string | null | undefined): string | null {
  const m = (nome ?? '').match(/["“]([^"”]+)["”]/)
  return m ? m[1] : null
}
/** "Reta final" → "Reta Final" (só a 1ª letra de cada palavra grande). */
export function titulo(s: string) {
  return s.replace(/(^|\s)(\p{L})(\p{L}{2,})/gu, (_, a: string, b: string, c: string) => `${a}${b.toUpperCase()}${c}`)
}
/** Nome do que o nível dá, como aparece na celebração: "Reta Final", "Sol de Dezembro", "Turbo 24 h". */
export function nomeDoNivel(n: number) {
  const l = passLevel(n)
  return entreAspas(l.gratis.nome) ?? titulo(l.gratis.rotulo ?? l.gratis.nome ?? `Nível ${n}`)
}
/** "Ana" → "a Ana"; "Roger" → "o Roger"; "você" → "você". */
export function comArtigo(p: Person | { id: string; nome: string }, meId: string) {
  if (p.id === meId) return 'você'
  const fem = ['ana', 'ju', 'duda', 'bia', 'carla', 'patricia', 'renata', 'luciana'].includes(p.id) || /a$/.test(p.nome)
  return `${fem ? 'a' : 'o'} ${p.nome}`
}
/** "do Trio das 6h", "da Caminhada com a Jú" (o artigo segue a 1ª palavra do nome do grupo). */
export function deGrupo(nome: string) {
  const p1 = nome.split(' ')[0].toLowerCase()
  const fem = /a$/.test(p1) && !['tema', 'dia', 'programa'].includes(p1)
  return `${fem ? 'da' : 'do'} ${nome}`
}
/** "Roger, Ana e Yuri" */
export function nomesE(ns: string[]) {
  return ns.length <= 1 ? (ns[0] ?? '') : `${ns.slice(0, -1).join(', ')} e ${ns[ns.length - 1]}`
}

// ───────────────────────────── XP do treino ─────────────────────────────
export interface LinhaXP {
  tipo: XPTipo
  xp: number
  label: string
}
const LABEL_XP: Partial<Record<XPTipo, string>> = {
  treino: 'treino feito',
  junto: 'junto',
  semana: 'sequência',
  largada: 'Largada',
  turbo: 'turbo',
  evento: 'em dobro',
  folego: 'fôlego',
  reforco: 'reforço',
  'conta-nova': 'conta nova',
  'em-casa': 'em casa',
  surpresa: 'surpresa',
}
const ORDEM_XP: XPTipo[] = ['treino', 'junto', 'desafio', 'semana', 'largada', 'turbo', 'evento', 'folego', 'reforco', 'conta-nova', 'em-casa']

/** Linhas de XP que o treino rendeu (agrupadas por tipo, na ordem do desenho). */
function linhasDoTreino(db: DB, actId: string): { linhas: LinhaXP[]; antes: number; total: number } {
  const meus = db.xpEvents.filter((e) => e.personId === db.meId)
  const idx = meus.findIndex((e) => e.ref === actId)
  if (idx < 0) return { linhas: [], antes: S.me(db).xp, total: 0 }
  const antes = meus.slice(0, idx).reduce((s, e) => s + e.xp, 0)
  const dele = meus.filter((e) => e.ref === actId && e.xp > 0)
  const porTipo = new Map<XPTipo, LinhaXP>()
  for (const e of dele) {
    const l = porTipo.get(e.tipo)
    if (l) l.xp += e.xp
    else porTipo.set(e.tipo, { tipo: e.tipo, xp: e.xp, label: e.tipo === 'desafio' ? e.label : (LABEL_XP[e.tipo] ?? e.label) })
  }
  const linhas = Array.from(porTipo.values()).sort((a, b) => ORDEM_XP.indexOf(a.tipo) - ORDEM_XP.indexOf(b.tipo))
  return { linhas, antes, total: linhas.reduce((s, l) => s + l.xp, 0) }
}

// ───────────────────────────── o resumo de um treino ─────────────────────────────
export type TreinoInfo = NonNullable<ReturnType<typeof S.treino>>

export interface Companheiro {
  person: Person
  activityId: string
  ritmo: number | null
  nota: string
  eu: boolean
  boa: { euMandei: boolean; deles: Person[] }
}

export interface TreinoResumo {
  act: TreinoInfo
  grupo: Group | null
  com: Person[]
  todos: Person[] // eu primeiro? não: a ordem do cartão (os outros, depois eu)
  modalidade: string
  emGrupo: boolean
  quando: string // "Sábado, 28 nov · 6h15"
  hora: string
  dia: string // "sáb, 28 nov"
  // números
  km: number | null
  tempoSeg: number | null
  ritmo: number | null
  principal: { valor: string; unidade: string; rotulo: string }
  // XP e passe
  linhas: LinhaXP[]
  xp: number
  xpAntes: number
  xpDepois: number
  nivelAntes: number
  nivelDepois: number
  subiu: boolean
  marco: boolean
  nomeNivel: string
  premios: Reward[] // grátis liberados por este treino
  medalhaHoje: string | null // id do adesivo de medalha que este treino liberou
  // grupo
  sequencia: { semanas: number; era: number; subiu: boolean; recorde: number } | null
  desafio: { feitos: number; meta: number; fechou: boolean } | null
  companheiros: Companheiro[]
}

/** Sequência do grupo no fim da semana do treino (e se este treino fechou a semana). */
function sequenciaNoTreino(db: DB, g: Group | null, act: Activity, fechouAqui: boolean) {
  if (!g) return null
  const ate = fechouAqui ? act.semana : act.semana - 1
  const linhas = [...g.semanas].sort((a, b) => b.semana - a.semana).filter((s) => s.semana <= ate)
  let n = 0
  for (const s of linhas) {
    if (s.status === 'fechada') n++
    else break
  }
  return { semanas: n, era: fechouAqui ? Math.max(0, n - 1) : n, subiu: fechouAqui, recorde: g.recorde }
}

function desafioNoTreino(db: DB, act: Activity, linhas: LinhaXP[]) {
  if (!act.grupoId) return null
  const ch = db.challenges.find((c) => c.grupoId === act.grupoId && c.tipo === 'treinos-semana' && c.porPessoa && c.semana === act.semana)
  if (!ch) return null
  const meus = db.activities.filter((a) => a.personId === db.meId && a.validado && a.modalidade !== 'em-casa' && Date.parse(a.inicio) >= Date.parse(ch.inicio) && Date.parse(a.inicio) <= Date.parse(act.inicio)).length
  const fechouAqui = linhas.some((l) => l.tipo === 'desafio')
  return { feitos: Math.min(ch.meta, meus + (ch.base[db.meId] ?? 0)), meta: ch.meta, fechou: fechouAqui || (ch.estado === 'concluido' && !!ch.concluidoEm && Date.parse(ch.concluidoEm) <= Date.parse(act.inicio) + act.duracaoMin * 60000) }
}

function notasDoRitmo(db: DB, lista: { personId: string; tempoSeg: number | null; person: Person }[]) {
  const out: Record<string, string> = {}
  const comTempo = lista.filter((x) => x.tempoSeg)
  const ordenados = [...comTempo].sort((a, b) => (a.tempoSeg ?? 0) - (b.tempoSeg ?? 0))
  for (const x of comTempo) {
    const par = comTempo.filter((y) => y.personId !== x.personId && Math.abs((y.tempoSeg ?? 0) - (x.tempoSeg ?? 0)) <= 15)
    if (par.length) out[x.personId] = `chegou com ${par.map((p) => comArtigo(p.person, db.meId)).join(' e ')}`
    else if (ordenados[0]?.personId === x.personId && comTempo.length > 1) out[x.personId] = comTempo.length === 3 ? 'esperou o trio' : 'esperou a turma'
    else out[x.personId] = 'no seu ritmo'
  }
  for (const x of lista) if (!out[x.personId]) out[x.personId] = 'treinou junto'
  return out
}

export function resumoDoTreino(db: DB, actId: string): TreinoResumo | null {
  const act = S.treino(db, actId)
  if (!act) return null
  const { linhas, antes, total } = linhasDoTreino(db, actId)
  const depois = antes + total
  const nivelAntes = levelForXP(antes)
  const nivelDepois = levelForXP(depois)
  const subiu = nivelDepois > nivelAntes
  const premios = subiu ? db.rewards.filter((r) => r.faixa === 'gratis' && r.nivel > nivelAntes && r.nivel <= nivelDepois).sort((a, b) => a.nivel - b.nivel) : []
  const medalha = premios.flatMap((r) => r.refs).find((ref) => ref.startsWith('medalha:'))
  const medalhaHoje = medalha ? (db.cardStickers.find((c) => c.id === medalha.slice(8))?.id ?? null) : null
  const grupo = act.grupo
  const com = act.com
  const eu = S.me(db)
  const todos = [...com, eu]
  const km = act.km
  const tempoSeg = act.tempoSeg
  const ritmo = act.ritmo
  const principal = km
    ? { valor: fmtKm(km), unidade: 'km', rotulo: 'Distância' }
    : act.metros
      ? { valor: fmtNum(act.metros), unidade: 'm', rotulo: 'Metros' }
      : { valor: String(act.duracaoMin), unidade: 'min', rotulo: 'Duração' }
  const fechouSemana = linhas.some((l) => l.tipo === 'semana')
  const sessao = act.sessionId ? S.treinosDaSessao(db, act.sessionId).filter((a) => a.validado || a.personId === db.meId) : []
  const lista = sessao.length ? sessao : [{ ...act, person: eu, ritmo }]
  const notas = notasDoRitmo(db, lista.map((a) => ({ personId: a.personId, tempoSeg: a.tempoSeg, person: a.person })))
  const companheiros: Companheiro[] = lista
    .map((a) => {
      const r = S.reacoes(db, a.id)
      return { person: a.person, activityId: a.id, ritmo: a.ritmo, nota: notas[a.personId], eu: a.personId === db.meId, boa: { euMandei: r.euMandei, deles: r.pessoas.filter((p) => p.id !== db.meId) } }
    })
    .sort((a, b) => {
      if (a.eu !== b.eu) return Number(b.eu) - Number(a.eu)
      // quem chegou mais perto de você aparece primeiro (presença, não ranking)
      const meu = lista.find((x) => x.personId === db.meId)?.tempoSeg ?? 0
      const ta = lista.find((x) => x.id === a.activityId)?.tempoSeg ?? 0
      const tb = lista.find((x) => x.id === b.activityId)?.tempoSeg ?? 0
      return Math.abs(ta - meu) - Math.abs(tb - meu)
    })
  return {
    act,
    grupo,
    com,
    todos,
    modalidade: MODALIDADE_NOME[act.modalidade],
    emGrupo: act.emGrupo,
    quando: `${diaLongo(act.inicio)} · ${horaCurta(act.inicio)}`,
    hora: horaCurta(act.inicio),
    dia: diaCurto(act.inicio),
    km,
    tempoSeg,
    ritmo,
    principal,
    linhas,
    xp: total,
    xpAntes: antes,
    xpDepois: depois,
    nivelAntes,
    nivelDepois,
    subiu,
    marco: passLevel(nivelDepois).marco,
    nomeNivel: nomeDoNivel(nivelDepois),
    premios,
    medalhaHoje,
    sequencia: sequenciaNoTreino(db, grupo, act, fechouSemana),
    desafio: desafioNoTreino(db, act, linhas),
    companheiros,
  }
}

// ───────────────────────────── itens de um prêmio ─────────────────────────────
export interface ItemPremio {
  titulo: string
  sub: string
  tipo: string
}
const SUB_TIPO: Record<string, string> = { turbo: 'fica guardado', escudo: 'fica guardado', figurinha: 'figurinha nova', moldura: 'moldura de avatar', cartao: 'cartão de story', titulo: 'título novo', paleta: 'paleta nova', tema: 'tema novo', icone: 'ícone do app', adesivos: 'pacote de adesivos', fisico: 'pra retirar', servico: 'pra usar' }
/** Os itens de um prêmio, como aparecem nos quadrinhos: "Medalha · Reta Final", "Turbo 24 h · fica guardado". */
export function itensDoPremio(r: Reward): ItemPremio[] {
  const ordem = (t: string) => (t === 'medalha' || t === 'figurinha' ? 0 : 1)
  return itensBrutos(r).sort((a, b) => ordem(a.tipo) - ordem(b.tipo))
}
function itensBrutos(r: Reward): ItemPremio[] {
  return r.itens.map((i) => {
    const q = entreAspas(i.nome)
    if (q) {
      const antes = i.nome.split(/["“]/)[0].trim().replace(/[:,]$/, '')
      const t = antes.split(' ')[0] || antes
      return { titulo: t.charAt(0).toUpperCase() + t.slice(1), sub: q, tipo: i.nome.toLowerCase().startsWith('medalha') ? 'medalha' : i.tipo }
    }
    return { titulo: i.nome.length > 18 ? titulo(r.rotulo || i.nome) : i.nome, sub: SUB_TIPO[i.tipo] ?? 'liberado', tipo: i.tipo }
  })
}
/** "Turbo 24 h + medalha" (o que liberou, curto). */
export function liberouCurto(premios: Reward[]) {
  const its = premios.flatMap(itensBrutos)
  return its.map((i, k) => (k === 0 ? (i.tipo === 'medalha' || i.tipo === 'figurinha' ? `${i.titulo} ${i.sub}` : i.titulo) : i.titulo.toLowerCase())).join(' + ')
}
/** "o Turbo 24 h e a medalha" (o que liberou, com artigo, pra frase "Liberou ..."). */
export function liberouComArtigo(premios: Reward[]) {
  const its = premios.flatMap(itensBrutos)
  const masc = new Set(['tema', 'dia', 'mapa', 'programa'])
  const partes = its.map((i, k) => {
    const nome = k === 0 ? (its.length === 1 && (i.tipo === 'medalha' || i.tipo === 'figurinha') ? `${i.titulo} ${i.sub}` : i.titulo) : i.titulo.toLowerCase()
    const p1 = nome.split(' ')[0].toLowerCase()
    const art = /a$/.test(p1) && !masc.has(p1) ? 'a' : 'o'
    return `${art} ${nome}`
  })
  return nomesE(partes)
}

// ───────────────────────────── missões prontas ─────────────────────────────
/** O que o "Resgatar tudo" das missões prontas leva: nível e figurinha. */
export function missoesProntas(db: DB) {
  const m = S.missoes(db)
  const xp = S.me(db).xp
  const de = levelForXP(xp)
  const para = levelForXP(xp + m.xpProntas)
  const figs = []
  for (let n = de + 1; n <= para; n++) {
    const l = passLevel(n)
    if (l.gratis.tipo === 'figurinha') figs.push(entreAspas(l.gratis.nome) ?? l.gratis.rotulo ?? '')
  }
  const album = S.album(db)
  return { xp: m.xpProntas, quantas: m.prontas.length, abertas: m.abertas.length, nivel: para, sobe: para > de, figurinhas: figs.filter(Boolean), album: { ganhas: album.ganhas + figs.length, total: album.total } }
}

// ───────────────────────────── a prévia de sábado e o treino atual ─────────────────────────────
const idsDoSeedCache = new Map<string, Set<string>>()
function idsDoSeed(persona: DB['persona']) {
  let s = idsDoSeedCache.get(persona)
  if (!s) {
    s = new Set(seedDB(persona).activities.map((a) => a.id))
    idsDoSeedCache.set(persona, s)
  }
  return s
}

export interface TreinoAtual {
  ready: boolean
  /** o estado que a tela mostra (o de verdade, ou a prévia de sábado) */
  view: DB
  /** true: ainda não teve treino novo; mostra a corrida de sábado calculada pela economia */
  preview: boolean
  r: TreinoResumo | null
  /** muda o treino: no estado de verdade, ou (na prévia) guarda o que a pessoa fez em settings.previaTreino */
  write: (fn: (d: DB) => void) => void
  /** muda ajustes (sempre no estado de verdade) */
  update: (fn: (d: DB) => void) => void
}

/** O que a pessoa fez na prévia de sábado (esforço, anotação, Boa!, contestação, story postado).
 *  Fica salvo no aparelho (settings.previaTreino) e é reaplicado na prévia toda vez que a tela abre,
 *  sem mexer nas coleções de verdade (a corrida ainda não aconteceu no estado). */
export interface PreviaTreino {
  esforco?: Activity['esforco']
  nota?: string | null
  contestado?: boolean
  storyEm?: string | null
  /** ids das pessoas da mesma sessão que receberam "Boa!" */
  boas?: string[]
}
type SettingsPrevia = DB['settings'] & { previaTreino?: PreviaTreino }
export const previaDe = (s: DB['settings']) => (s as SettingsPrevia).previaTreino

function aplicarPrevia(d: DB, pv: PreviaTreino | undefined) {
  if (!pv) return
  const u = S.ultimoTreino(d)
  const a = u ? d.activities.find((x) => x.id === u.id) : undefined
  if (!a) return
  if (pv.esforco !== undefined) a.esforco = pv.esforco
  if (pv.nota !== undefined) a.nota = pv.nota
  if (pv.contestado) a.contestado = true
  if (pv.storyEm) a.storyEm = pv.storyEm
  for (const pid of pv.boas ?? []) {
    const alvo = a.sessionId ? d.activities.find((x) => x.sessionId === a.sessionId && x.personId === pid && x.id !== a.id) : undefined
    if (alvo && !d.reactions.some((r) => r.postId === alvo.id && r.personId === d.meId)) sendBoa(d, alvo.id)
  }
}

export function useTreinoAtual(): TreinoAtual {
  const { db, update, ready } = useDB()
  const ult = S.ultimoTreino(db)
  const novo = !!ult && !idsDoSeed(db.persona).has(ult.id)
  const preview = !novo && db.persona === 'yuri'
  const view = useMemo(() => {
    if (!preview) return db
    try {
      return produce(db, (d) => {
        applyMoment(d as DB, 'depois')
        aplicarPrevia(d as DB, previaDe(db.settings))
      })
    } catch {
      return db
    }
  }, [db, preview])
  const viewRef = useRef(view)
  viewRef.current = view
  const write = useCallback(
    (fn: (d: DB) => void) => {
      if (!preview) {
        update(fn)
        return
      }
      // na prévia: aplica numa cópia (a mais recente) e guarda só o que a pessoa fez com o treino de sábado
      const view = viewRef.current
      const id = S.ultimoTreino(view)?.id
      if (!id) return
      const depois = produce(view, (d) => {
        fn(d as DB)
      })
      const a = depois.activities.find((x) => x.id === id)
      const a0 = view.activities.find((x) => x.id === id)
      if (!a || !a0) return
      const boasDe = (db2: DB) =>
        db2.reactions
          .filter((rc) => rc.personId === db2.meId)
          .map((rc) => db2.activities.find((x) => x.id === rc.postId && x.id !== id && !!a.sessionId && x.sessionId === a.sessionId)?.personId)
          .filter((x): x is string => !!x)
      const antes = new Set(boasDe(view))
      const novas = boasDe(depois).filter((p) => !antes.has(p))
      // só o que mudou agora; o update junta com o que já estava guardado (vários toques seguidos não se perdem)
      const mud: PreviaTreino = {}
      if (a.esforco !== a0.esforco) mud.esforco = a.esforco
      if (a.nota !== a0.nota) mud.nota = a.nota
      if (a.contestado && !a0.contestado) mud.contestado = true
      if (a.storyEm !== a0.storyEm && typeof a.storyEm === 'string') mud.storyEm = a.storyEm
      if (!Object.keys(mud).length && !novas.length) return
      update((d) => {
        const s = d.settings as SettingsPrevia
        const ant = s.previaTreino ?? {}
        s.previaTreino = { ...ant, ...mud, boas: Array.from(new Set([...(ant.boas ?? []), ...novas])) }
      })
    },
    [preview, update],
  )
  const u = preview || novo ? S.ultimoTreino(view) : null
  const r = useMemo(() => (u ? resumoDoTreino(view, u.id) : null), [view, u?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return { ready, view, preview, r, write, update }
}

// ───────────────────────────── formatação usada nas telas ─────────────────────────────
export const fmt = { km: fmtKm, num: fmtNum, ritmo: fmtRitmo, tempo: fmtTempo, hora: horaCurta }
export function tempoDo(r: TreinoResumo) {
  return r.tempoSeg ? fmtTempo(r.tempoSeg) : fmtTempo(r.act.duracaoMin * 60)
}
export function progressoAgora(db: DB) {
  return levelProgress(S.me(db).xp)
}
/** XP somado na semana de agora (todos os tipos). */
export function xpDaSemana(db: DB) {
  const sem = S.temporadaAgora(db).semana
  return db.xpEvents.filter((e) => e.personId === db.meId && e.semana === sem).reduce((s, e) => s + e.xp, 0)
}

/** "mais 1 treino" / "uns 10 treinos" (o modo Leve fala em treinos, não em XP). */
export function emTreinos(db: DB, xp: number) {
  const n = Math.max(1, S.treinosParaXP(db, xp))
  return n === 1 ? 'mais 1 treino' : `uns ${n} treinos`
}
