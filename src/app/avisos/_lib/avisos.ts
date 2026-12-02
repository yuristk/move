// Lógica da tela Avisos (CNotificacoes): agrupa (agora, pra responder, esta semana, antes), decide a tela
// certa de cada aviso, os textos que dependem do relógio e o ajuste por tipo (silenciar e horário de silêncio).
import type { DB, Notification, NotificacoesAjustes, NotificationTipo } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addDias, diaBR, diaSemana, horaCurta, ms, segundaDe, MESES_CURTOS } from '@/lib/economy'
import { R } from '@/lib/routes'

type ChaveAviso = Exclude<keyof NotificacoesAjustes, 'silencioDe' | 'silencioAte' | 'numeroNoIcone' | 'atalhosNoIcone'>

/** Ajuste de cada tipo: a chave em settings.notificacoes e o nome no menu ⋯. */
export const TIPO_AJUSTE: Record<NotificationTipo, { chave: ChaveAviso | null; nome: string; silenciar: string }> = {
  surpresa: { chave: 'surpresa', nome: 'treino surpresa', silenciar: 'Silenciar treino surpresa' },
  sessao: { chave: 'sessao', nome: 'sessão ao vivo', silenciar: 'Silenciar sessões ao vivo' },
  'convite-treino': { chave: 'convites', nome: 'convite pra treino', silenciar: 'Silenciar convites' },
  'convite-grupo': { chave: 'convites', nome: 'convite pra grupo', silenciar: 'Silenciar convites' },
  desafio: { chave: 'desafio', nome: 'lembrete do desafio', silenciar: 'Silenciar lembretes do desafio' },
  passe: { chave: 'passe', nome: 'passe', silenciar: 'Silenciar avisos do passe' },
  encontro: { chave: 'encontros', nome: 'encontro e prêmio pra retirar', silenciar: 'Silenciar encontros' },
  conquista: { chave: 'conquistas', nome: 'conquista', silenciar: 'Silenciar conquistas' },
  patente: { chave: 'conquistas', nome: 'patente', silenciar: 'Silenciar conquistas' },
  dica: { chave: 'dicas', nome: 'dica nova', silenciar: 'Silenciar dicas novas' },
  reacao: { chave: 'reacoes', nome: 'reação', silenciar: 'Silenciar reações' },
  sistema: { chave: null, nome: 'aviso do app', silenciar: '' },
}

export const silenciado = (db: DB, tipo: NotificationTipo) => {
  const k = TIPO_AJUSTE[tipo].chave
  return !!k && db.settings.notificacoes?.[k] === false
}

/** "22h às 6h". */
export function horarioSilencio(db: DB) {
  const n = db.settings.notificacoes
  const h = (x: string) => {
    const [hh, mm] = (x || '00:00').split(':').map(Number)
    return mm ? `${hh}h${String(mm).padStart(2, '0')}` : `${hh}h`
  }
  return `${h(n?.silencioDe ?? '22:00')} às ${h(n?.silencioAte ?? '06:00')}`
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** "há 2 min", "6h02", "ontem", "ontem, 20h", "quinta", "26 nov". */
export function quando(db: DB, iso: string, comHora = false) {
  const min = Math.round((ms(db.clock) - ms(iso)) / 60000)
  const dia = diaBR(iso)
  const hj = S.hoje(db)
  if (min >= 0 && min < 60) return min < 1 ? 'agora' : `há ${min} min`
  if (dia === hj) return horaCurta(iso)
  if (dia === addDias(hj, -1)) return comHora ? `ontem, ${horaCurta(iso)}` : 'ontem'
  if (dia >= addDias(hj, -6)) return DIAS[diaSemana(dia)]
  const [, m, d] = dia.split('-').map(Number)
  return `${d} ${MESES_CURTOS[m - 1]}`
}
export const Quando = (db: DB, iso: string, comHora = false) => cap(quando(db, iso, comHora))
/** Nas linhas da lista, o dia vem pelo nome ("sexta", "quarta"), como no desenho; hoje continua "há 5 min" / "6h02". */
export function quandoDia(db: DB, iso: string) {
  const dia = diaBR(iso)
  const hj = S.hoje(db)
  if (dia < hj && dia >= addDias(hj, -6)) return DIAS[diaSemana(dia)]
  return quando(db, iso)
}
export const QuandoDia = (db: DB, iso: string) => cap(quandoDia(db, iso))

// ─────────────────────────── estado de cada aviso ───────────────────────────
export function sessaoDoAviso(db: DB, n: Notification) {
  return n.refs.sessionId ? S.sessao(db, n.refs.sessionId) : null
}
export const sessaoAoVivo = (db: DB, n: Notification) => {
  const s = sessaoDoAviso(db, n)
  return !!s && (s.session.status === 'aberta' || s.session.status === 'ao-vivo')
}
export const fizTreinoDaSessao = (db: DB, sessionId: string) => db.activities.some((a) => a.sessionId === sessionId && a.personId === db.meId)

export function conviteDoAviso(db: DB, n: Notification) {
  return n.refs.inviteId ? db.invites.find((i) => i.id === n.refs.inviteId) ?? null : null
}
/** Convite que ainda dá pra responder (pendente e, se for treino, ainda não passou). */
export function conviteAberto(db: DB, n: Notification) {
  if (n.tipo !== 'convite-treino' && n.tipo !== 'convite-grupo') return false
  if (n.respondido) return false
  const inv = conviteDoAviso(db, n)
  if (inv && inv.status !== 'pendente') return false
  if (n.tipo === 'convite-treino') {
    const s = sessaoDoAviso(db, n)
    if (s && ms(s.session.inicio) < ms(db.clock)) return false
  }
  return true
}

export function surpresaDoAviso(db: DB, n: Notification) {
  if (n.tipo !== 'surpresa') return null
  const s = S.surpresaAberta(db, n.refs.grupoId)
  return s && ms(s.surprise.avisoEm) <= ms(n.em) + 60_000 && ms(n.em) <= ms(s.surprise.ate) ? s : null
}

/** A tela certa pra cada aviso. */
export function destino(db: DB, n: Notification): string {
  switch (n.tipo) {
    case 'surpresa':
      return surpresaDoAviso(db, n) ? R.surpresa : R.atividades
    case 'sessao': {
      if (sessaoAoVivo(db, n)) return R.entrar
      if (n.refs.sessionId && fizTreinoDaSessao(db, n.refs.sessionId)) return R.resumo
      return R.agenda
    }
    case 'convite-treino':
      return R.agenda
    case 'convite-grupo': {
      const g = n.refs.grupoId
      const sou = g && db.groupMembers.some((m) => m.grupoId === g && m.personId === db.meId && m.status === 'ativo')
      return sou && g ? R.grupo(g) : R.grupos
    }
    case 'desafio':
      return R.desafios
    case 'passe': {
      const r = n.refs.rewardId ? db.rewards.find((x) => x.id === n.refs.rewardId) : null
      return r ? R.passeNivel(r.nivel) : R.passe
    }
    case 'encontro': {
      // no Zen não tem prêmio do passe: o encontro leva pra agenda
      const r = n.refs.rewardId && db.settings.modoJogo !== 'zen' ? db.rewards.find((x) => x.id === n.refs.rewardId) : null
      return r && (r.estado === 'retirar' || r.estado === 'retirado') ? R.resgate(r.id) : R.agenda
    }
    case 'conquista':
      return R.cartao
    case 'dica':
      return n.refs.tipId ? R.dica(n.refs.tipId) : R.dicas
    case 'reacao':
      return n.refs.postId ? `${R.atividades}#${n.refs.postId}` : R.atividades
    case 'patente':
      return R.perfil
    default:
      return n.href ?? R.inicio
  }
}

// ─────────────────────────── grupos ───────────────────────────
export interface Agrupados {
  agora: Notification[]
  responder: Notification[]
  semana: Notification[]
  antes: Notification[]
  naoLidos: number
  /** o aviso do passe mais novo (ganha o cartão com o próximo prêmio grátis) */
  passeId: string | null
}

/** No modo Zen não aparece nada de jogo: passe, patente e a conquista da sequência. */
const JOGO: NotificationTipo[] = ['passe', 'patente', 'conquista']
/** Fora o que está ao vivo, só sobe pro topo o que acabou de acontecer (prêmio, patente, conquista). */
const RECENTES: NotificationTipo[] = ['passe', 'patente', 'conquista', 'sistema']

export function agrupar(db: DB): Agrupados {
  const zen = db.settings.modoJogo === 'zen'
  const todos = S.avisos(db).todos.filter((n) => !(zen && JOGO.includes(n.tipo)))
  const agoraMs = ms(db.clock)
  const seg = segundaDe(db.clock)
  const responder = todos.filter((n) => conviteAberto(db, n))
  const vivo = (n: Notification) => (n.tipo === 'surpresa' && !!surpresaDoAviso(db, n) && !surpresaDoAviso(db, n)!.euRegistrei) || (n.tipo === 'sessao' && sessaoAoVivo(db, n))
  const agora = todos
    .filter((n) => !responder.includes(n) && (vivo(n) || (RECENTES.includes(n.tipo) && agoraMs - ms(n.em) < 3600_000)))
    .sort((a, b) => peso(db, a) - peso(db, b) || ms(b.em) - ms(a.em))
  const semana = todos
    .filter((n) => !responder.includes(n) && !agora.includes(n) && diaBR(n.em) >= addDias(seg, -1))
    .sort((a, b) => (PRIO_SEMANA[a.tipo] ?? 9) - (PRIO_SEMANA[b.tipo] ?? 9) || ms(b.em) - ms(a.em))
  const antes = todos.filter((n) => !responder.includes(n) && !agora.includes(n) && !semana.includes(n))
  const passe = todos.find((n) => n.tipo === 'passe' && n.refs.rewardId)
  return { agora, responder, semana, antes, naoLidos: todos.filter((n) => !n.lido).length, passeId: passe?.id ?? null }
}

/** Na lista da semana: primeiro o que pede ação (encontro, prêmio pra retirar), depois conquistas, dicas e reações. */
const PRIO_SEMANA: Partial<Record<NotificationTipo, number>> = { desafio: 0, encontro: 1, conquista: 2, patente: 2, dica: 3, reacao: 4 }

/** No "agora", o treino surpresa vem primeiro (é o destaque), depois a sessão ao vivo. */
function peso(db: DB, n: Notification) {
  if (n.tipo === 'surpresa' && surpresaDoAviso(db, n)) return 0
  if (n.tipo === 'sessao') return sessaoAoVivo(db, n) ? 1 : 3
  return 2
}

// ─────────────────────────── ações (use dentro de update) ───────────────────────────
export function silenciarTipo(d: DB, tipo: NotificationTipo, silenciar: boolean) {
  const k = TIPO_AJUSTE[tipo].chave
  if (!k) return
  d.settings.notificacoes = { ...d.settings.notificacoes, [k]: !silenciar }
}

/** Prêmio de nome longo (o kit do nível 50) vira um resumo: os 2 primeiros itens, sem parênteses e sem preço. */
export function resumoPremio(nome: string) {
  if (nome.length <= 70) return nome
  const semPar = nome.replace(/\s*\([^)]*\)/g, '')
  const [cab, ...resto] = semPar.split(': ')
  const itens = resto.join(': ').split(', ').filter((x) => !/R\$|comprar/.test(x))
  return itens.length ? `${cab}: ${itens.slice(0, 2).join(', ')}${itens.length > 2 ? ' e mais' : ''}` : cab
}

/** Nome curto em negrito do prêmio: "Adesivos TB3 pra WhatsApp" e o resto "(pacote 4)". */
export function partesNome(nome: string) {
  const n = aspas(resumoPremio(nome).replace(/ para /g, ' pra '))
  const i = n.indexOf(' (')
  // "(pacote 4)" não quebra no meio
  return i > 0 ? { forte: n.slice(0, i), resto: n.slice(i + 1).replace(/ (?=[^()]*\))/g, '\u00a0') } : { forte: n, resto: '' }
}
export function nomeCurtoPremio(nome: string) {
  let n = resumoPremio(nome).replace(/^Kit\s+/, '')
  if (n.includes(':')) n = n.replace(/\s+"[^"]*"\s*$/, '')
  return aspas(n)
}
/** Aspas tipográficas: "Sol de Dezembro" → “Sol de Dezembro”. */
export const aspas = (t: string) => t.replace(/"([^"]*)"/g, '\u201c$1\u201d')
