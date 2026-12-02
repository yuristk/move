// Estado de quem está com o celular: XP (histórico), prêmios do passe, missões, figurinhas,
// inventário, cupons, avisos, ajustes e saúde. Persona "yuri" (padrão) e "iniciante" (Léo).
import type { Coupon, Health, Inventory, Mission, Notification, Reward, Settings, Surprise, UserSticker, XPEvent, XPTipo } from '@/lib/types'
import { PASS_LEVELS } from './passe'
import { DEFAULT_TELA_TREINO, HOME_LAYOUTS } from './catalogo'
import { semanaDaTemporada } from './tempo'

const T = (s: string) => `2026-${s.slice(0, 5)}T${s.slice(6)}:00-03:00`

// ───────────── prêmios do passe ─────────────
export function criarRewards(): Reward[] {
  const out: Reward[] = []
  for (const l of PASS_LEVELS) {
    for (const faixa of ['gratis', 'premium'] as const) {
      const pr = faixa === 'gratis' ? l.gratis : l.premium
      if (pr.tipo === 'vazio' || !pr.nome) continue
      const id = (faixa === 'gratis' ? 'g' : 'p') + l.nivel
      const itens =
        l.nivel === 40 && faixa === 'gratis'
          ? [
              { id: `${id}-turbo`, nome: 'Turbo 24 h', tipo: 'turbo' as const, aberto: false },
              { id: `${id}-medalha`, nome: 'Medalha "Reta Final"', tipo: 'titulo' as const, aberto: false },
            ]
          : [{ id: `${id}-1`, nome: pr.nome, tipo: pr.tipo, aberto: false }]
      out.push({
        id,
        temporada: 'T1',
        nivel: l.nivel,
        faixa,
        nome: pr.nome,
        tipo: pr.tipo,
        rotulo: pr.rotulo ?? '',
        marco: l.marco,
        digital: pr.digital,
        trava: pr.trava ?? null,
        travaTreinos: pr.travaTreinos ?? null,
        estado: 'bloqueado',
        itens,
        ganhoEm: null,
        abertoEm: null,
        usadoEm: null,
        retiradoEm: null,
        ativoAte: null,
        retirarAPartirDe: null,
        couponId: null,
        refs: pr.refs ?? [],
      })
    }
  }
  return out
}

/** Inventário de quem começa: os 3 temas grátis, as paletas e ícones dos temas grátis. */
export function inventarioBase(): Inventory {
  return {
    turbos: [],
    escudos: [],
    turboAtivoAte: null,
    turbosPresenteDados: [],
    medalhas: [],
    titulos: [],
    molduras: ['simples'],
    temas: ['petroleo', 'simply', 'pb'],
    paletas: ['laranja', 'ciano', 'rosa', 'limao', 'violeta', 'grafite', 'energia', 'puro', 'livre'],
    icones: ['petroleo', 'grafite', 'energia', 'pb', 'escuro', 'tingido', 'tematico'],
    adesivos: [],
    cartoes: ['tema', 'invertido', 'grupo'],
    estrelas: 0,
  }
}

/** Aplica no inventário o que um prêmio aberto entrega (mesma regra da economia, sem precisar do DB). */
function entregar(inv: Inventory, stickers: UserSticker[], personId: string, r: Reward, em: string) {
  for (const ref of r.refs) {
    if (/^[fo]\d\d$/.test(ref)) {
      stickers.push({ id: `us-${personId}-${ref}`, personId, stickerId: ref, ganhoEm: em })
      continue
    }
    const [k, v] = ref.split(':')
    const add = (arr: string[]) => {
      if (!arr.includes(v)) arr.push(v)
    }
    if (k === 'frame') add(inv.molduras)
    else if (k === 'title') add(inv.titulos)
    else if (k === 'card') add(inv.cartoes)
    else if (k === 'palette') add(inv.paletas)
    else if (k === 'theme') add(inv.temas as string[])
    else if (k === 'icon') add(inv.icones)
    else if (k === 'adesivo') add(inv.adesivos)
    else if (k === 'medalha') add(inv.medalhas)
  }
  if (r.refs.includes('theme:neon') && !inv.icones.includes('neon')) inv.icones.push('neon')
}

// ───────────── Yuri: o histórico de 5 out a 27 nov (6.620 XP) ─────────────
type Ev = [quando: string, tipo: XPTipo, xp: number, label: string, ref?: string]
const tr = (q: string, ref: string, junto = false, largada = false): Ev[] => {
  const e: Ev[] = [[q, 'treino', 100, 'treino feito', ref]]
  if (junto) e.push([q, 'junto', 50, 'junto', ref])
  if (largada) {
    e.push([q, 'largada', 100, 'Largada: treino em dobro', ref])
    if (junto) e.push([q, 'largada', 50, 'Largada: junto em dobro', ref])
  }
  return e
}
const vou = (q: string, ref: string, titulo = 'Corrida das 6h15'): Ev => [q, 'eu-vou', 10, `Eu vou · ${titulo}`, ref]
const fimSemana = (dia: string, itens: [string, number][]): Ev[] => itens.map(([label, xp]) => [`${dia} 23:59`, label.startsWith('Semana') ? 'semana' : label.startsWith('Grupo') ? 'grupo-inteiro' : 'missao', xp, label, label.startsWith('Semana') || label.startsWith('Grupo') ? 'trio' : undefined])

const HIST: Ev[] = [
  // semana 1 (5 a 11 out): 4 treinos (2 em grupo), Largada e conta nova
  ...tr('10-05 19:40', 'a-yuri-1005', false, true),
  ['10-05 19:40', 'conta-nova', 50, 'Conta nova', 'a-yuri-1005'],
  ['10-05 19:31', 'quiz', 10, 'Quiz: Sem mudar tudo de uma vez', 'primeira-troca'],
  vou('10-05 20:10', 's-trio-1006', 'Academia das 18h30'),
  ...tr('10-06 19:20', 'a-yuri-1006', true, true),
  ...tr('10-08 07:05', 'a-yuri-1008', false, true),
  vou('10-09 20:00', 's-trio-1010'),
  ...tr('10-10 06:55', 'a-yuri-1010', true, true),
  ['10-10 08:00', 'quiz', 10, 'Quiz: Água antes do treino'],
  ...fimSemana('10-11', [['Semana fechada · Trio das 6h', 40], ['Missões do dia (3)', 30], ['Bata sua meta: 3 dias', 80], ['Faça 2 quizzes', 20]]),
  // semana 2 (12 a 18 out): Largada fecha, mega 1, turbo do nível 5, desafio fechado
  vou('10-12 20:00', 's-trio-1013', 'Academia das 18h30'),
  ...tr('10-13 19:20', 'a-yuri-1013', true, true),
  ['10-13 19:30', 'mega', 150, 'Mega 1: faça 5 treinos', 'm-mega-1'],
  vou('10-13 21:00', 's-trio-1014', 'Caminhada das 19h'),
  ...tr('10-14 19:50', 'a-yuri-1014', true, true),
  ['10-16 07:10', 'treino', 100, 'treino feito', 'a-yuri-1016'],
  ['10-16 07:10', 'turbo', 100, 'Turbo 24 h · treino feito', 'a-yuri-1016'],
  ['10-17 09:00', 'quiz', 10, 'Quiz: Café antes do treino'],
  ['10-18 08:55', 'treino', 100, 'treino feito', 'a-yuri-1018'],
  ['10-18 08:55', 'desafio', 80, 'desafio 4/4', 'des-trio-s2'],
  ['10-18 08:55', 'semana', 40, 'sequência', 'trio'],
  ...fimSemana('10-18', [['Missões do dia (4)', 40], ['Bata sua meta: 3 dias', 80], ['Treine junto 2 vezes', 30]]),
  // semana 3 (19 a 25 out): o Roger não treinou, a sequência quebrou
  vou('10-19 20:00', 's-trio-1020', 'Academia das 18h30'),
  ...tr('10-20 19:20', 'a-yuri-1020', true),
  vou('10-21 20:00', 's-trio-1022'),
  ...tr('10-22 06:55', 'a-yuri-1022', true),
  ['10-23 21:00', 'quiz', 10, 'Quiz: Sono antes do treino'],
  ...tr('10-24 07:05', 'a-yuri-1024'),
  ...fimSemana('10-25', [['Missões do dia (3)', 30], ['Bata sua meta: 3 dias', 80], ['Treine junto 2 vezes', 30]]),
  // semana 4 (26 out a 1 nov): turbo do nível 20, desafio fechado, grupo inteiro
  vou('10-26 20:00', 's-trio-1027', 'Academia das 18h30'),
  ['10-27 19:20', 'treino', 100, 'treino feito', 'a-yuri-1027'],
  ['10-27 19:20', 'turbo', 100, 'Turbo 24 h · treino feito', 'a-yuri-1027'],
  ['10-27 19:20', 'junto', 50, 'junto', 'a-yuri-1027'],
  ['10-27 19:20', 'turbo', 50, 'Turbo 24 h · junto', 'a-yuri-1027'],
  ...tr('10-28 19:50', 'a-yuri-1028'),
  vou('10-28 20:30', 's-trio-1029'),
  ...tr('10-29 06:55', 'a-yuri-1029', true),
  ['10-29 21:00', 'quiz', 10, 'Quiz: Lanche da rua'],
  vou('10-30 20:00', 's-trio-1031'),
  ...tr('10-31 07:00', 'a-yuri-1031', true),
  ['10-31 07:00', 'desafio', 80, 'desafio 4/4', 'des-trio-s4'],
  ['10-31 07:00', 'semana', 40, 'sequência', 'trio'],
  ['10-31 10:00', 'quiz', 10, 'Quiz: Proteína no café'],
  ...fimSemana('11-01', [['Grupo inteiro · Trio das 6h', 30], ['Missões do dia (5)', 50], ['Bata sua meta: 3 dias', 80], ['Treine junto 2 vezes', 30]]),
  // semana 5 (2 a 8 nov): mega 3, treino surpresa
  ...tr('11-03 19:50', 'a-yuri-1103'),
  vou('11-03 20:30', 's-trio-1104', 'Academia das 18h30'),
  ...tr('11-04 19:35', 'a-yuri-1104', true),
  ['11-05 18:00', 'surpresa', 30, 'Treino surpresa', 'sur-trio-s5'],
  vou('11-05 20:00', 's-trio-1107'),
  ...tr('11-06 19:55', 'a-yuri-1106', true),
  ['11-06 20:10', 'mega', 150, 'Mega 3: treine junto com 3 pessoas diferentes', 'm-mega-3'],
  ['11-07 10:00', 'quiz', 10, 'Quiz: Açaí depois do treino', 'acai-tamanho'],
  ...fimSemana('11-08', [['Semana fechada · Trio das 6h', 40], ['Grupo inteiro · Trio das 6h', 30], ['Missões do dia (4)', 40], ['Bata sua meta: 3 dias', 80], ['Treine junto 2 vezes', 30]]),
  // semana 6 (9 a 15 nov): 3 em grupo
  vou('11-09 20:00', 's-trio-1110', 'Academia das 18h30'),
  ...tr('11-10 19:40', 'a-yuri-1110', true),
  vou('11-11 20:00', 's-trio-1112'),
  ...tr('11-12 07:05', 'a-yuri-1112', true),
  vou('11-13 20:00', 's-trio-1114'),
  ...tr('11-14 07:15', 'a-yuri-1114', true),
  ...fimSemana('11-15', [['Semana fechada · Trio das 6h', 40], ['Grupo inteiro · Trio das 6h', 30], ['Missões do dia (3)', 30], ['Bata sua meta: 3 dias', 80], ['Treine junto 2 vezes', 30]]),
  // semana 7 (16 a 22 nov): só 2 treinos (meta de fora), treino surpresa
  vou('11-18 20:00', 's-trio-1119'),
  ...tr('11-19 07:00', 'a-yuri-1119', true),
  ['11-19 18:00', 'surpresa', 30, 'Treino surpresa', 'sur-trio-s7'],
  vou('11-20 20:00', 's-trio-1121'),
  ...tr('11-21 07:00', 'a-yuri-1121', true),
  ...fimSemana('11-22', [['Semana fechada · Trio das 6h', 40], ['Missões do dia (2)', 20], ['Treine junto 2 vezes', 30]]),
  // semana 8 (seg a sex): seg em grupo, qua sozinho, qui em grupo; missões prontas sem resgatar
  ...tr('11-23 19:50', 'a-yuri-1123', true),
  ...tr('11-25 19:25', 'a-yuri-1125'),
  vou('11-25 20:30', 's-trio-1126', 'Corrida das 6h20'),
  ...tr('11-26 07:05', 'a-yuri-1126', true),
  vou('11-27 20:30', 's-trio-1128'),
]

const FORA = new Set<XPTipo>(['encontro', 'semana', 'desafio', 'missao', 'mega', 'turbo', 'evento'])

export function historicoYuri(): XPEvent[] {
  const evs = HIST.map(([q, tipo, xp, label, ref], i) => {
    const em = T(q)
    return { id: `xp-h${i + 1}`, personId: 'yuri', em, tipo, xp, label, ref: ref ?? null, semana: semanaDaTemporada(em), foraDoTeto: FORA.has(tipo), cortado: 0 }
  })
  evs.sort((a, b) => Date.parse(a.em) - Date.parse(b.em))
  return evs
}

/** Quando cada nível foi alcançado, a partir do histórico. */
export function datasDosNiveis(evs: XPEvent[]): Record<number, string> {
  const out: Record<number, string> = { 1: evs[0]?.em ?? '2026-10-05T07:00:00-03:00', 2: evs[0]?.em ?? '2026-10-05T07:00:00-03:00' }
  let xp = 0
  for (const e of evs) {
    xp += e.xp
    for (const l of PASS_LEVELS) if (!out[l.nivel] && xp >= l.xpAcumulado) out[l.nivel] = e.em
  }
  return out
}

export interface Viewer {
  xpEvents: XPEvent[]
  rewards: Reward[]
  missions: Mission[]
  userStickers: UserSticker[]
  inventory: Inventory
  coupons: Coupon[]
  notifications: Notification[]
  surprises: Surprise[]
  health: Health
}

export function viewerYuri(): Viewer {
  const xpEvents = historicoYuri()
  const datas = datasDosNiveis(xpEvents)
  const rewards = criarRewards()
  const inventory = inventarioBase()
  const userStickers: UserSticker[] = []
  const nivel = 39
  for (const r of rewards) {
    if (r.nivel > nivel) continue
    const em = datas[r.nivel]
    r.ganhoEm = em
    if (r.faixa === 'premium') {
      r.estado = 'alcancado'
      continue
    }
    r.abertoEm = em
    for (const it of r.itens) it.aberto = true
    entregar(inventory, userStickers, 'yuri', r, em)
    if (r.tipo === 'turbo') {
      r.estado = 'usado'
      r.usadoEm = r.nivel === 5 ? T('10-16 06:00') : T('10-27 06:00')
      r.ativoAte = r.nivel === 5 ? T('10-17 06:00') : T('10-28 06:00')
      inventory.turbos.push({ id: `turbo-${r.id}`, origem: r.id, estado: 'usado', ativadoEm: r.usadoEm, ate: r.ativoAte })
    } else if (r.tipo === 'escudo') {
      r.estado = 'guardado'
      inventory.escudos.push({ id: `escudo-${r.id}`, origem: r.id, estado: 'guardado', usadoEm: null, grupoId: null, semana: null })
    } else if (r.tipo === 'fisico') {
      r.estado = 'retirar'
      r.retirarAPartirDe = em
      r.couponId = 'cupom-pulseira'
    } else if (r.tipo === 'servico') r.estado = r.refs.includes('servico:aula-aberta') ? 'escolher' : 'ativar'
    else r.estado = 'ganho'
  }
  const coupons: Coupon[] = [
    { id: 'cupom-pulseira', codigo: 'TB3-4HXN', tipo: 'retirada', titulo: 'Pulseira TB3 preta', rewardId: 'g15', qr: 'TB3|retirada|TB3-4HXN|yuri', criadoEm: datas[15], validoAte: '2027-10-14T23:59:00-03:00', usoUnico: true, usado: false, usadoEm: null, profissionalId: null, eventId: 'encontro-29nov', placeIds: ['praca-ni', 'arena-esportes'], retirarAPartirDe: datas[15], valor: null },
  ]
  const M = (m: Partial<Mission> & Pick<Mission, 'id' | 'tipo' | 'titulo' | 'xp' | 'regra' | 'semana'>): Mission => ({ personId: 'yuri', detalhe: '', meta: 1, progresso: 0, estado: 'aberta', dia: null, abreSemana: null, prontaEm: null, resgatadaEm: null, rotativa: false, ...m })
  const missions: Mission[] = [
    M({ id: 'm-d-2026-11-23', tipo: 'dia', titulo: 'Treine com alguém hoje', detalhe: 'Qualquer treino em grupo conta', xp: 10, regra: 'treino-junto-hoje', semana: 8, dia: '2026-11-23', progresso: 1, estado: 'pronta', prontaEm: T('11-23 19:50') }),
    M({ id: 'm-d-2026-11-25', tipo: 'dia', titulo: 'Mande um "Boa!" pra quem treinou hoje', detalhe: 'No feed ou no Início', xp: 10, regra: 'boa', semana: 8, dia: '2026-11-25', progresso: 1, estado: 'pronta', prontaEm: T('11-25 20:05') }),
    M({ id: 'm-d-2026-11-26', tipo: 'dia', titulo: 'Treine com alguém hoje', detalhe: 'Qualquer treino em grupo conta', xp: 10, regra: 'treino-junto-hoje', semana: 8, dia: '2026-11-26', progresso: 1, estado: 'pronta', prontaEm: T('11-26 07:05') }),
    M({ id: 'm-d-2026-11-28', tipo: 'dia', titulo: 'Treine com alguém hoje', detalhe: 'A corrida das 6h15 conta', xp: 10, regra: 'treino-junto-hoje', semana: 8, dia: '2026-11-28' }),
    M({ id: 'm-s8-meta', tipo: 'semana', titulo: 'Bata sua meta: 3 dias', detalhe: 'A meta que você escolheu (mínimo 2)', xp: 80, meta: 3, progresso: 3, regra: 'meta-semana', semana: 8, estado: 'pronta', prontaEm: T('11-26 07:05') }),
    M({ id: 'm-s8-junto', tipo: 'semana', titulo: 'Treine junto 2 vezes', detalhe: 'Sessão com 2 pessoas ou mais', xp: 30, meta: 2, progresso: 2, regra: 'junto-semana', semana: 8, estado: 'pronta', prontaEm: T('11-26 07:05') }),
    M({ id: 'm-s8-rot', tipo: 'semana', titulo: 'Experimente outra modalidade', detalhe: 'Natação em piscina da lista ou aula com professor', xp: 20, regra: 'outra-modalidade', semana: 8, rotativa: true }),
    M({ id: 'm-mega-1', tipo: 'mega', titulo: 'Faça 5 treinos', detalhe: 'Mega 1', xp: 150, meta: 5, progresso: 5, regra: 'treinos-total', semana: 2, abreSemana: 1, estado: 'resgatada', prontaEm: T('10-13 19:20'), resgatadaEm: T('10-13 19:30') }),
    M({ id: 'm-mega-2', tipo: 'mega', titulo: 'Vá a 1 encontro TB3', detalhe: 'Mega 2 · domingo, 7h, com Roger e Ana', xp: 150, regra: 'encontro', semana: 3, abreSemana: 3 }),
    M({ id: 'm-mega-3', tipo: 'mega', titulo: 'Treine junto com 3 pessoas diferentes', detalhe: 'Mega 3', xp: 150, meta: 3, progresso: 3, regra: 'pessoas-diferentes', semana: 5, abreSemana: 5, estado: 'resgatada', prontaEm: T('11-06 19:55'), resgatadaEm: T('11-06 20:10') }),
    M({ id: 'm-mega-4', tipo: 'mega', titulo: 'Experimente uma modalidade nova', detalhe: 'Mega 4 · a mesma aula fecha as duas', xp: 150, regra: 'modalidade-nova', semana: 7, abreSemana: 7 }),
    M({ id: 'm-mega-5', tipo: 'mega', titulo: 'Feche 3 semanas de sequência com o grupo', detalhe: 'Mega 5', xp: 150, meta: 3, regra: 'sequencia', semana: 9, abreSemana: 9, estado: 'futura' }),
    M({ id: 'm-mega-6', tipo: 'mega', titulo: 'Chegue a 20 treinos na temporada', detalhe: 'Mega 6', xp: 150, meta: 20, regra: 'treinos-total', semana: 11, abreSemana: 11, estado: 'futura' }),
  ]
  const N = (n: Partial<Notification> & Pick<Notification, 'id' | 'tipo' | 'em' | 'titulo' | 'texto'>): Notification => ({ lido: true, href: null, xp: null, refs: {}, respondido: false, ...n })
  const notifications: Notification[] = [
    N({ id: 'n-surpresa-s8', tipo: 'surpresa', em: T('11-28 06:02'), titulo: 'Surpresa do Trio: uma foto do treino de hoje', texto: 'Sem cronômetro: dá pra registrar até 23h59.', lido: false, href: '/treinar/surpresa', xp: 30, refs: { grupoId: 'trio', personIds: ['roger', 'ana'] } }),
    N({ id: 'n-sessao-1128', tipo: 'sessao', em: T('11-28 05:48'), titulo: 'Roger abriu a sessão', texto: 'Corrida das 6h15 · até +270 XP', lido: false, href: '/treinar/entrar', xp: 270, refs: { sessionId: 's-trio-1128', grupoId: 'trio' } }),
    N({ id: 'n-convite-ana', tipo: 'convite-treino', em: T('11-28 05:10'), titulo: 'Ana te chamou pra treinar', texto: 'Academia · Terça, 18h30 · Roger já vai', lido: false, href: '/agenda', xp: 10, refs: { sessionId: 's-trio-1201', inviteId: 'inv-academia-1dez', grupoId: 'trio' } }),
    N({ id: 'n-encontro-29', tipo: 'encontro', em: T('11-28 05:00'), titulo: 'Amanhã, 7h: encontro TB3', texto: 'Pulseira: leve documento com foto', href: '/passe/resgate?premio=g15', xp: 250, refs: { eventId: 'encontro-29nov', rewardId: 'g15' } }),
    N({ id: 'n-convite-praca', tipo: 'convite-grupo', em: T('11-27 20:00'), titulo: 'Marcos te chamou pro Corrida da Praça', texto: '14 pessoas · sábados, 6h', lido: false, href: '/grupos', refs: { grupoId: 'corrida-praca', inviteId: 'inv-praca', personIds: ['marcos', 'duda', 'lucas'] } }),
    N({ id: 'n-desafio-s8', tipo: 'desafio', em: T('11-27 20:00'), titulo: 'Falta 1 treino pro 4/4', texto: 'Desafio do Trio das 6h · até domingo', href: '/desafios', xp: 80, refs: { challengeId: 'des-trio-s8', grupoId: 'trio' } }),
    N({ id: 'n-dica-cedo', tipo: 'dica', em: T('11-27 07:00'), titulo: 'Dica nova: antes de correr cedo', texto: 'Ana · orientação geral, não substitui consulta.', href: '/dicas/antes-de-correr-cedo', refs: { tipId: 'antes-de-correr-cedo' } }),
    N({ id: 'n-passe-39', tipo: 'passe', em: T('11-26 07:05'), titulo: 'Nível 39: prêmio liberado', texto: 'Adesivos TB3 pra WhatsApp (pacote 4). Todo mundo no 39 ganha.', href: '/passe', refs: { rewardId: 'g39' } }),
    N({ id: 'n-reacao-1125', tipo: 'reacao', em: T('11-25 20:20'), titulo: 'Roger e Ana mandaram boa', texto: '“Tamo junto, parceiro!” · quarta', href: '/atividades', refs: { postId: 'post-a-yuri-1125', personIds: ['roger', 'ana'] } }),
    N({ id: 'n-passe-38', tipo: 'passe', em: T('11-23 19:50'), titulo: 'Nível 38: prêmio liberado', texto: 'Figurinha "Ninguém Fica pra Trás" (12/16). Todo mundo no 38 ganha.', href: '/passe', refs: { rewardId: 'g38' } }),
    N({ id: 'n-conquista-s7', tipo: 'conquista', em: T('11-22 23:59'), titulo: 'Trio: 4 semanas!', texto: 'Domingo · Compartilhar', href: '/treinar/cartao', xp: 40, refs: { grupoId: 'trio' } }),
    N({ id: 'n-surpresa-s7', tipo: 'surpresa', em: T('11-19 06:40'), titulo: 'Surpresa do Trio', texto: 'Você, Roger e Ana registraram. +30 XP', href: '/atividades', xp: 30, refs: { grupoId: 'trio' }, respondido: true }),
  ]
  const surprises: Surprise[] = [
    { id: 'sur-trio-s5', grupoId: 'trio', avisoEm: T('11-05 06:30'), ate: T('11-05 23:59'), semana: 5, registros: [
      { personId: 'roger', em: T('11-05 07:10'), foto: '/fotos/rua.jpg', selfie: '/fotos/av8.jpg', texto: 'Treino na praça' },
      { personId: 'ana', em: T('11-05 12:30'), foto: '/fotos/caminhada.jpg', selfie: '/fotos/ana.jpg', texto: 'Caminhada no almoço' },
      { personId: 'yuri', em: T('11-05 18:00'), foto: '/fotos/movimento.jpg', selfie: '/fotos/av4.jpg', texto: 'Corridinha depois do trampo' },
    ] },
    { id: 'sur-trio-s7', grupoId: 'trio', avisoEm: T('11-19 06:40'), ate: T('11-19 23:59'), semana: 7, registros: [
      { personId: 'ana', em: T('11-19 07:00'), foto: '/fotos/hero.jpg', selfie: '/fotos/ana.jpg', texto: 'Na corrida' },
      { personId: 'roger', em: T('11-19 12:00'), foto: '/fotos/academia.jpg', selfie: '/fotos/av8.jpg', texto: 'Academia no almoço' },
      { personId: 'yuri', em: T('11-19 18:00'), foto: '/fotos/rua.jpg', selfie: '/fotos/av4.jpg', texto: 'Alongando em casa' },
    ] },
    { id: 'sur-trio-s8', grupoId: 'trio', avisoEm: T('11-28 06:02'), ate: T('11-28 23:59'), semana: 8, registros: [
      { personId: 'roger', em: T('11-28 06:02'), foto: '/fotos/rua.jpg', selfie: '/fotos/av8.jpg', texto: 'cheguei na praça' },
      { personId: 'ana', em: T('11-28 06:03'), foto: '/fotos/caminhada.jpg', selfie: '/fotos/ana.jpg', texto: 'tô indo' },
    ] },
  ]
  const health: Health = {
    passosHoje: 940,
    minutosHoje: 8,
    coposHoje: 1,
    copos: { '2026-11-22': 5, '2026-11-23': 6, '2026-11-24': 4, '2026-11-25': 7, '2026-11-26': 6, '2026-11-27': 5, '2026-11-28': 1 },
    passosSemana: { '2026-11-23': 9840, '2026-11-24': 4210, '2026-11-25': 6930, '2026-11-26': 8120, '2026-11-27': 5370, '2026-11-28': 940 },
  }
  return { xpEvents, rewards, missions, userStickers, inventory, coupons, notifications, surprises, health }
}

// ───────────── Léo (persona iniciante): conta feita hoje, 0 XP, níveis 1 e 2 de presente ─────────────
export function viewerLeo(hoje: string): Viewer {
  const rewards = criarRewards()
  const inventory = inventarioBase()
  const userStickers: UserSticker[] = []
  const em = `${hoje}T07:20:00-03:00`
  for (const r of rewards.filter((x) => x.nivel <= 2)) {
    r.ganhoEm = em
    if (r.faixa === 'premium') {
      r.estado = 'alcancado'
      continue
    }
    r.abertoEm = em
    r.itens.forEach((i) => (i.aberto = true))
    r.estado = 'ganho'
    entregar(inventory, userStickers, 'leo', r, em)
  }
  const N = (n: Partial<Notification> & Pick<Notification, 'id' | 'tipo' | 'em' | 'titulo' | 'texto'>): Notification => ({ lido: false, href: null, xp: null, refs: {}, respondido: false, ...n })
  const notifications: Notification[] = [
    N({ id: 'n-leo-convite', tipo: 'convite-treino', em: `${hoje}T07:25:00-03:00`, titulo: 'Roger te chamou pra caminhar', texto: 'Quinta, 19h · Na praça · 25 min. Ele vai no seu ritmo.', href: '/agenda', refs: { sessionId: 's-roger-leo-1203', inviteId: 'inv-leo-caminhada', personIds: ['roger'] } }),
    N({ id: 'n-leo-trio', tipo: 'convite-grupo', em: `${hoje}T07:21:00-03:00`, titulo: 'Roger e Ana te chamaram pro Trio das 6h', texto: 'Sábado, 6h15 · Praça do Pacificador', href: '/grupos', lido: true, refs: { grupoId: 'trio', inviteId: 'inv-leo-trio', personIds: ['roger', 'ana'] } }),
    N({ id: 'n-leo-passe', tipo: 'passe', em, titulo: 'Níveis 1 e 2 já são seus', texto: 'Figurinha Fundador e moldura Largada, já no seu perfil.', href: '/passe', lido: true }),
  ]
  return {
    xpEvents: [],
    rewards,
    missions: [
      { id: 'm-leo-mega-1', personId: 'leo', tipo: 'mega', titulo: 'Faça 5 treinos', detalhe: 'Mega da Largada', xp: 150, meta: 5, progresso: 0, estado: 'aberta', regra: 'treinos-total', semana: 9, dia: null, abreSemana: 9, prontaEm: null, resgatadaEm: null, rotativa: false },
      { id: 'm-leo-mega-5', personId: 'leo', tipo: 'mega', titulo: 'Feche 3 semanas de sequência com o grupo', detalhe: 'Mega 5', xp: 150, meta: 3, progresso: 0, estado: 'aberta', regra: 'sequencia', semana: 9, dia: null, abreSemana: 9, prontaEm: null, resgatadaEm: null, rotativa: false },
      { id: 'm-leo-mega-6', personId: 'leo', tipo: 'mega', titulo: 'Chegue a 20 treinos na temporada', detalhe: 'Mega 6', xp: 150, meta: 20, progresso: 0, estado: 'futura', regra: 'treinos-total', semana: 11, dia: null, abreSemana: 11, prontaEm: null, resgatadaEm: null, rotativa: false },
    ],
    userStickers,
    inventory,
    coupons: [],
    notifications,
    surprises: [],
    health: { passosHoje: 1210, minutosHoje: 4, coposHoje: 0, copos: {}, passosSemana: { [hoje]: 1210 } },
  }
}

// ───────────── ajustes ─────────────
export function settingsYuri(): Settings {
  return {
    tema: 'petroleo',
    paleta: 'laranja',
    corLivre: '#1E2A78',
    modoJogo: 'completo',
    texto: 'normal',
    densidade: 'normal',
    claroEscuro: 'escuro',
    icone: 'petroleo',
    ocultarPreviasPremium: false,
    paletaPasse: null,
    claroDeDia: false,
    inicio: HOME_LAYOUTS.completo.map((s) => ({ ...s })),
    barra: ['grupos', 'dicas', 'perfil'],
    // 4 dados (CPersonalizar "4 dados" e CAoVivo: distância, tempo, ritmo agora e quem; o XP rolando aparece pelo
    // avisarXP). O CEntrar escreve "5 dados" e o CTelaTreino conta o XP rolando como dado: a receita dele põe o 5º.
    telaTreino: { ...DEFAULT_TELA_TREINO, dados: ['distancia', 'tempo', 'ritmoAgora', 'quem'], voz: 'ana' },
    cronometro: 'circular',
    notificacoes: { convites: true, sessao: true, desafio: true, surpresa: true, dicas: true, resumo: false, reacoes: true, passe: true, encontros: true, conquistas: true, silencioDe: '22:00', silencioAte: '06:00', numeroNoIcone: true, atalhosNoIcone: true },
    privacidade: { quemVeTreinos: 'grupos', esconderPontas: true, mapaNoCartao: true, mostrarNivel: true, mostrarStatus: true, muralSeFechar: false, esconderNomesBloqueio: false, saudeNoXP: false, localizacao: true, camera: true, avisosGrupo: true, saudeCelular: false },
    sons: false,
    vibracao: true,
    mostrarNoPodio: true,
    onboardingConcluido: true,
    dicaPersonalizarVista: false,
    metaSemana: 3,
    metaSemanaProxima: null,
    modalidadeLembrada: 'corrida',
    cartao: { modelo: 'foto-grupo', dados: { distancia: true, tempo: true, ritmo: true, sequencia: true, grupo: true }, fundo: 'tema', marca: 'embaixo', adesivos: [], foto: '/fotos/selfie.jpg' },
    dicas: { deQuem: 'os-dois', temas: ['pos-treino', 'agua', 'treino-cedo'], formato: 'video', quando: 'todo-treino' },
    feed: { filtro: 'todos', filtrosSalvos: [{ id: 'f-trio', nome: 'Trio das 6h', grupoId: 'trio' }, { id: 'f-corridas', nome: 'Só corridas', modalidade: 'corrida' }], mostrar: { mapa: true, foto: true, numeros: true }, silenciados: ['lucas', 'avisos-nivel'] },
    pouparBateria: true,
    poucoDado: true,
    premiumAgoraNao: 0,
    avisosPremiumMostrados: [],
    gruposFixados: ['trio'],
    avisosPorGrupo: { trio: true, 'caminhada-ju': true },
    lembreteRotina: { ligado: true, hora: '05:30', dias: ['ter', 'qui', 'sab'] },
  }
}

export function settingsLeo(): Settings {
  const s = settingsYuri()
  return {
    ...s,
    corLivre: '#7C5CFF',
    modoJogo: 'leve',
    inicio: HOME_LAYOUTS.comeco.map((x) => ({ ...x })),
    telaTreino: { ...DEFAULT_TELA_TREINO },
    sons: true,
    onboardingConcluido: false,
    dicaPersonalizarVista: true,
    modalidadeLembrada: 'caminhada',
    cartao: { ...s.cartao, adesivos: [], foto: '/fotos/caminhada.jpg' },
    dicas: { deQuem: 'os-dois', temas: ['agua', 'pos-treino'], formato: 'texto', quando: '1-por-dia' },
    feed: { filtro: 'todos', filtrosSalvos: [], mostrar: { mapa: true, foto: true, numeros: true }, silenciados: [] },
    privacidade: { ...s.privacidade, localizacao: false, camera: false, avisosGrupo: false },
    pouparBateria: false,
    poucoDado: true,
    gruposFixados: [],
    avisosPorGrupo: {},
    lembreteRotina: { ligado: true, hora: '19:00', dias: ['seg', 'qui', 'sab'] },
  }
}
