// Leituras do CComeco (o Início de quem começa do zero). Só leem o DB: XP, nível e prêmio vêm da
// economia e dos seletores; aqui só se escolhe o que mostrar e como dizer.
import type { DB, HomeSlot, Invite, Modalidade, Notification, Person, PassLevel, Reward, Session } from '@/lib/types'
import * as S from '@/lib/selectors'
import { diaBR, diaSemana, levelForXP, ms, passLevel, treinosForaDeCasa, treinosParaXP } from '@/lib/economy'
import { MOMENTOS, amigosNoApp } from '../../cadastro/_lib/entrada'

// ─────────────────────────── palavras ───────────────────────────
const NUM_F = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete']
const NUM_M = ['nenhum', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete']
/** "uma", "duas" (caminhada, corrida, natação) ou "um", "dois" (treino). */
export const porExtenso = (n: number, fem = true) => (fem ? NUM_F : NUM_M)[n] ?? String(n)
const DIA_NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** "Segunda" */
export const diaNome = (dia: string) => cap(DIA_NOME[diaSemana(dia)])
/** "na segunda", "no sábado" */
export const naDia = (dia: string) => {
  const sem = diaSemana(dia)
  return `${sem === 0 || sem === 6 ? 'no' : 'na'} ${DIA_NOME[sem]}`
}

/** O treino do plano, como substantivo e como verbo. */
export const PALAVRA: Record<Modalidade, { nome: string; plural: string; fem: boolean; verbo: string }> = {
  caminhada: { nome: 'caminhada', plural: 'caminhadas', fem: true, verbo: 'caminhar' },
  corrida: { nome: 'corrida', plural: 'corridas', fem: true, verbo: 'correr' },
  academia: { nome: 'treino', plural: 'treinos', fem: false, verbo: 'treinar' },
  natacao: { nome: 'treino', plural: 'treinos', fem: false, verbo: 'nadar' },
  funcional: { nome: 'treino', plural: 'treinos', fem: false, verbo: 'treinar' },
  'em-casa': { nome: 'treino', plural: 'treinos', fem: false, verbo: 'treinar' },
}
/** "minutos de caminhada", "minutos de academia" */
export const MINUTOS_DE: Record<Modalidade, string> = { caminhada: 'caminhada', corrida: 'corrida', academia: 'academia', natacao: 'natação', funcional: 'funcional', 'em-casa': 'treino em casa' }

/** "Ele"/"Ela" pelo nome (os nomes do seed; o resto pela última letra). */
const FEM = new Set(['ana', 'ju', 'duda', 'bia', 'carla', 'carol', 'patricia', 'renata', 'luciana'])
export const ele = (p: Person) => (FEM.has(p.id) || /a$/i.test(p.nome) ? 'Ela' : 'Ele')

// ─────────────────────────── cabeçalho ───────────────────────────
/** "Fala, Léo · começando do zero" e a rotina (semana 1 de 8). */
export function cabecalho(db: DB) {
  const eu = S.me(db)
  const rot = S.minhaRotina(db)
  return {
    nome: eu.apelido || eu.nome,
    momento: MOMENTOS[eu.momento]?.curto ?? '',
    rotina: rot ? { titulo: rot.rotina.titulo, semana: rot.semana, total: rot.rotina.semanas, modalidade: rot.rotina.modalidade } : null,
    avisos: S.avisosNaoLidos(db),
  }
}

// ─────────────────────────── plano da semana ───────────────────────────
/** O plano da semana com o dia e o jeito (grupo/sozinho) de cada treino feito. */
export function plano(db: DB) {
  const p = S.planoComeco(db)
  const modalidade: Modalidade = p.rotina?.rotina.modalidade ?? db.settings.modalidadeLembrada ?? 'caminhada'
  const hoje = S.hoje(db)
  const domingo = diaSemana(hoje) === 0
  const itens = p.caminhadas.map((c) => ({
    n: c.n,
    feito: !!c.treino,
    dia: c.treino ? diaBR(c.treino.inicio) : null,
    junto: !!c.treino?.emGrupo,
    modalidade: c.treino?.modalidade ?? modalidade,
  }))
  const feitas = Math.min(p.feitas, p.meta)
  return { ...p, feitas, modalidade, itens, ate: domingo ? 'até hoje' : 'até domingo', fechou: p.feitas >= p.meta && p.meta > 0 }
}

/** A frase de baixo do plano: "Uma feita na segunda. Faltam duas até domingo." */
export function frasePlano(pl: ReturnType<typeof plano>) {
  const w = PALAVRA[pl.modalidade]
  const faltam = Math.max(0, pl.meta - pl.feitas)
  const ate = pl.ate
  if (pl.fechou) return { texto: `${cap(porExtenso(pl.meta, w.fem))} de ${pl.meta}: semana feita no seu ritmo.`, forte: 'Boa demais.' }
  const forte = pl.modalidade === 'caminhada' ? 'Não precisa correr.' : 'No seu ritmo.'
  if (pl.feitas === 0) return { texto: `${pl.meta === 1 ? `${w.fem ? 'Uma' : 'Um'} ${w.nome}` : `${cap(porExtenso(pl.meta, w.fem))} ${w.plural}`} ${ate}, a primeira quando der.`, forte }
  const ultimo = pl.itens.filter((i) => i.feito).pop()
  const primeira = pl.feitas === 1 && ultimo?.dia ? `${cap(porExtenso(1, w.fem))} ${w.fem ? 'feita' : 'feito'} ${naDia(ultimo.dia)}.` : `${cap(porExtenso(pl.feitas, w.fem))} ${w.fem ? 'feitas' : 'feitos'}.`
  return { texto: `${primeira} ${faltam === 1 ? 'Falta' : 'Faltam'} ${porExtenso(faltam, w.fem)} ${ate}.`, forte }
}

// ─────────────────────────── figurinhas ───────────────────────────
/**
 * A próxima figurinha do álbum que ainda vem: a primeira acima do nível de agora (as de níveis já
 * alcançados já são suas, mesmo que o prêmio ainda esteja pra abrir no passe).
 */
export function proximaFigurinha(db: DB) {
  const a = S.album(db, 'T1')
  const xp = S.me(db).xp
  const nivel = levelForXP(xp)
  const prox = a.lista.find((s) => !s.tenho && s.nivel > nivel)
  if (!prox) return null
  const faltam = Math.max(0, passLevel(prox.nivel).xpAcumulado - xp)
  return { ...prox, faltam, total: a.total, treinos: treinosParaXP(db, faltam) }
}

/**
 * Quanto uma sessão rende, pela economia, na hora dela (um treino marcado pra quinta conta o treino
 * de quinta, mesmo que hoje já tenha treinado). Só lê: é a mesma previsão com o relógio na hora da sessão.
 */
export function previsaoNaHora(db: DB, sessionId: string) {
  const s = db.sessions.find((x) => x.id === sessionId)
  const clock = s && ms(s.inicio) > ms(db.clock) ? s.inicio : db.clock
  return S.previsaoXP(clock === db.clock ? db : { ...db, clock }, sessionId)
}

/** A figurinha que um treino (a sessão do convite) já entrega, pela previsão da economia. */
export function figurinhaDoTreino(db: DB, sessionId: string) {
  const prev = previsaoNaHora(db, sessionId)
  const nivelAgora = levelForXP(S.me(db).xp)
  const a = S.album(db, 'T1')
  const vem = a.lista.filter((s) => !s.tenho && s.nivel > nivelAgora && s.nivel <= prev.nivelDepois)
  return { previsao: prev, figurinha: vem.length ? vem[vem.length - 1] : null, proxima: proximaFigurinha(db) }
}

// ─────────────────────────── treinar junto ───────────────────────────
/** Quem também está no app (sem as nutris) e quanto um treino junto vale agora (só pra mostrar no Completo ou como dica no Leve). */
export function treinarJunto(db: DB, sessionId: string | null) {
  const amigos = amigosNoApp(db, 3)
  // a sessão que serve de exemplo de "junto": a do convite, a de agora ou a próxima com mais gente
  const sid = sessionId ?? S.treinoDeAgora(db)?.session.id ?? S.proximoTreino(db)?.session.id ?? null
  const prev = sid ? previsaoNaHora(db, sid) : null
  const junto = prev ? prev.linhas.filter((l) => l.tipo === 'treino' || l.tipo === 'junto').reduce((t, l) => t + l.xp, 0) : 0
  return { amigos, xpJunto: prev?.linhas.some((l) => l.tipo === 'junto') ? junto : 0 }
}

// ─────────────────────────── convite / próximo treino ───────────────────────────
export interface CartaoTreino {
  tipo: 'convite' | 'confirmado' | 'sugerido'
  session: Session
  invite: Invite | null
  de: Person | null
  novo: boolean
  quem: Person[]
}
/** O convite de treino pendente; senão, o próximo treino que você confirmou ou sugeriu. */
export function cartaoTreino(db: DB): CartaoTreino | null {
  // convite de treino que ainda vale (a sessão não passou nem foi cancelada)
  const valeAinda = (id: string | null) => db.sessions.some((s) => s.id === id && s.status !== 'encerrada' && s.status !== 'cancelada' && ms(s.inicio) + s.duracaoMin * 60_000 >= ms(db.clock))
  const inv = S.convitesPendentes(db).find((i) => i.tipo === 'treino' && i.sessionId && valeAinda(i.sessionId))
  if (inv) {
    const session = db.sessions.find((s) => s.id === inv.sessionId)!
    const n = db.notifications.find((x: Notification) => x.refs.inviteId === inv.id)
    return { tipo: 'convite', session, invite: inv, de: S.pessoa(db, inv.deId) ?? null, novo: !!n && !n.lido, quem: [] }
  }
  const prox = S.proximasSessoes(db, 14).find((x) => x.eu?.rsvp === 'vou' && x.session.status !== 'encerrada')
  if (!prox) return null
  const s = prox.session
  const meu = s.criadorId === db.meId
  const outros = prox.participantes.map((p) => p.person)
  const vao = prox.participantes.filter((p) => p.rsvp === 'vou').map((p) => p.person)
  return {
    tipo: meu && vao.length === 0 && outros.length > 0 ? 'sugerido' : 'confirmado',
    session: s,
    invite: null,
    de: meu ? (outros[0] ?? null) : (S.pessoa(db, s.criadorId) ?? null),
    novo: false,
    quem: meu ? outros : vao,
  }
}

/** Os dias/horários pra sugerir "Outro dia" (os próximos 6 dias, no horário do convite e no da rotina). */
export function opcoesOutroDia(db: DB, s: Session) {
  const hoje = S.hoje(db)
  const diaDoConvite = diaBR(s.inicio)
  const dias: string[] = []
  for (let i = 0; i < 7 && dias.length < 6; i++) {
    const [a, m, d] = hoje.split('-').map(Number)
    const dt = new Date(Date.UTC(a, m - 1, d + i))
    const dia = dt.toISOString().slice(0, 10)
    if (dia !== diaDoConvite) dias.push(dia)
  }
  const h = s.inicio.slice(11, 16)
  const horas = Array.from(new Set([h, '06:30', '07:00', '18:30', '19:00', '19:30'])).sort()
  return { dias, horas, horaPadrao: h }
}

// ─────────────────────────── passe (Leve: marcos de verdade, sem XP) ───────────────────────────
/** O próximo prêmio de verdade da trilha grátis (físico, serviço ou o Fechei a T1), dito em treinos. */
export function proximoPremioReal(db: DB) {
  const xp = S.me(db).xp
  const nivel = levelForXP(xp)
  const l = db.passLevels.find((x) => x.nivel > nivel && ['fisico', 'servico', 'fechamento'].includes(x.gratis.tipo))
  if (!l) return null
  const reward = db.rewards.find((r) => r.nivel === l.nivel && r.faixa === 'gratis') ?? null
  const faltamXP = Math.max(0, passLevel(l.nivel).xpAcumulado - xp)
  const fora = treinosForaDeCasa(db)
  const trava = reward?.travaTreinos ?? null
  const treinos = Math.max(treinosParaXP(db, faltamXP), trava ? trava - fora : 0)
  // a barra: os treinos que contam pra trava (pulseira: 6 fora de casa); sem trava, o XP até o nível
  const pct = trava ? Math.min(1, fora / trava) : Math.min(1, xp / Math.max(1, passLevel(l.nivel).xpAcumulado))
  return { level: l, reward, treinos, pct, curto: premioCurto(l, reward), desc: l.gratis.rotulo ?? '' }
}
function premioCurto(l: PassLevel, r: Reward | null) {
  const refs = r?.refs ?? l.gratis.refs ?? []
  if (refs.some((x) => x.includes('pulseira'))) return 'Pulseira TB3'
  if (refs.some((x) => x.includes('bone'))) return 'Boné TB3'
  if (l.gratis.tipo === 'servico') return (l.gratis.rotulo ?? 'Prêmio').split(/[(:·]/)[0].trim()
  if (l.gratis.tipo === 'fechamento') return 'Fechei a T1'
  return (l.gratis.rotulo ?? 'Prêmio').split(/[(:·]/)[0].trim()
}

// ─────────────────────────── layout ───────────────────────────
/** Os widgets que este Início desenha (o resto vem do Início comum). */
export const NATIVOS = ['sequencia', 'treinarJunto', 'proximo', 'dica', 'semana', 'passe'] as const

/** A ordem do começo: quem é iniciante usa o que salvou (o editor do Início muda aqui também); o resto vê o padrão do começo. */
export function layoutComeco(db: DB): HomeSlot[] {
  return db.persona === 'iniciante' ? db.settings.inicio : db.homeLayouts.comeco
}

/** Agrupa os visíveis em linhas: grande sozinho, dois pequenos lado a lado. */
export function linhas(slots: HomeSlot[]) {
  const out: ({ tipo: 'G'; item: HomeSlot } | { tipo: 'P'; itens: HomeSlot[] })[] = []
  for (const s of slots) {
    if (s.tamanho === 'G') out.push({ tipo: 'G', item: s })
    else {
      const ult = out[out.length - 1]
      if (ult && ult.tipo === 'P' && ult.itens.length < 2) ult.itens.push(s)
      else out.push({ tipo: 'P', itens: [s] })
    }
  }
  return out
}
