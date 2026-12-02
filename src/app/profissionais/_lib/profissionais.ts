// Lógica das telas de profissionais (CProfissionais e CProfissional): filtros e atalhos salvos,
// recorte das fotos, a aula aberta do passe (prêmio do nível 25), o pedido pelo WhatsApp e os
// textos de cada profissão. Roger e Ana nunca aparecem aqui (são sócios). Nutricionista: sem preço,
// desconto ou cupom. O selo é sempre "Registro verificado".
import * as S from '@/lib/selectors'
import { CODIGOS_CUPOM, diaBR, diaSemana, horaCurta, isoDe, ms, DIAS_CURTOS, MESES_CURTOS } from '@/lib/economy'
import type { Coupon, DB, Professional, Reward, TB3Event } from '@/lib/types'

// ─────────────────────────── filtros ───────────────────────────
export type TipoFiltro = 'todos' | 'natacao' | 'corrida' | 'personal' | 'nutricao' | 'fisioterapia' | 'salvos'
export const TIPOS: { id: Exclude<TipoFiltro, 'salvos'>; nome: string }[] = [
  { id: 'todos', nome: 'Todos' },
  { id: 'natacao', nome: 'Natação' },
  { id: 'corrida', nome: 'Corrida' },
  { id: 'personal', nome: 'Personal' },
  { id: 'nutricao', nome: 'Nutrição' },
  { id: 'fisioterapia', nome: 'Fisioterapia' },
]
export const CIDADES = ['Baixada', 'Duque de Caxias', 'Nova Iguaçu', 'Nilópolis', 'São João de Meriti'] as const

export interface FiltroPro {
  tipo: Exclude<TipoFiltro, 'salvos'>
  cidade: string // 'Baixada' = todas
  /** bairro dentro da cidade (null = a cidade inteira) */
  bairro?: string | null
  vale: boolean
}
export const FILTRO_PADRAO: FiltroPro = { tipo: 'todos', cidade: 'Baixada', bairro: null, vale: false }
export const ehPadrao = (f: FiltroPro) => f.tipo === 'todos' && f.cidade === 'Baixada' && !f.bairro && !f.vale
export const mesmoFiltro = (a: FiltroPro, b: FiltroPro) => a.tipo === b.tipo && a.cidade === b.cidade && (a.bairro ?? null) === (b.bairro ?? null) && a.vale === b.vale

/** "25 de Agosto, Duque de Caxias" / "Duque de Caxias" / "Baixada" (o lugar do filtro). */
export const ondeDoFiltro = (f: FiltroPro) => (f.bairro ? `${f.bairro}, ${f.cidade}` : f.cidade)

/** Bairros de uma cidade onde tem profissional na lista (pra filtrar por bairro). */
export function bairrosDe(db: DB, cidade: string): string[] {
  if (cidade === 'Baixada') return []
  return Array.from(new Set(db.professionals.filter((p) => p.cidade === cidade).map((p) => p.bairro))).sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

/** "Natação · Duque de Caxias · Vale" (o nome do atalho). */
export function nomeDoFiltro(f: FiltroPro) {
  const partes: string[] = []
  if (f.tipo !== 'todos') partes.push(TIPOS.find((t) => t.id === f.tipo)!.nome)
  if (f.cidade !== 'Baixada') partes.push(f.bairro ? `${f.bairro}, ${f.cidade}` : f.cidade)
  if (f.vale) partes.push('Vale TB3')
  return partes.join(' · ') || 'Todos'
}

/** Atalhos salvos (só neste aparelho, no estado de quem usa). */
export function filtrosSalvos(db: DB): FiltroPro[] {
  const x = db.settings['filtrosProfissionais']
  return Array.isArray(x) ? (x as FiltroPro[]) : []
}

export function filtrar(db: DB, f: FiltroPro, busca: string, salvos = false): Professional[] {
  // "Corrida" também traz o personal que treina corrida (o Thiago), mas não o funcional
  const lista = S.profissionais(db, { tipo: f.tipo, cidade: f.cidade, vale: f.vale, busca }).filter((p) => f.tipo !== 'corrida' || p.tipo === 'corrida' || /corrida/i.test(p.profissao))
  const noBairro = f.bairro ? lista.filter((p) => p.bairro === f.bairro) : lista
  return salvos ? noBairro.filter((p) => p.salvo) : noBairro
}

// ─────────────────────────── fotos (recorte do retrato) ───────────────────────────
/** Recorte quadrado (em px da foto original) pros retratos que vêm de foto de grupo. */
const RECORTE: Record<string, { x: number; y: number; s: number; w: number }> = {
  thiago: { x: 45.5, y: 91, s: 140, w: 700 },
  patricia: { x: 535, y: 105, s: 150, w: 700 },
  luciana: { x: 385, y: 290, s: 170, w: 700 },
}
/** Estilo da <img> dentro de uma caixa quadrada de `lado` px (ou null = object-fit normal). */
export function recorte(p: Professional, lado: number) {
  const r = RECORTE[p.id]
  if (!r) return null
  const k = lado / r.s
  return { width: r.w * k, left: -r.x * k, top: -r.y * k }
}

// ─────────────────────────── textos por profissional ───────────────────────────
export const ehEla = (p: Professional) => /a$/i.test(p.nome.split(' ')[0])
export const primeiroNome = (p: Professional) => p.nome.split(' ')[0]
export const ehNutri = (p: Professional) => p.tipo === 'nutricao'
export const daAula = (p: Professional) => p.conselho === 'CREF'

/** Especialidades numa frase: "Do zero aos 5 km, musculação e treino em dupla". */
export function especialidades(p: Professional) {
  const e = p.especialidades
  if (e.length <= 1) return e[0] ?? ''
  return `${e.slice(0, -1).join(', ')} e ${e[e.length - 1]}`
}

/** "Nova Iguaçu, Centro · praça e academia" (sem repetir o lugar que já é o bairro). */
export function ondeAtende(db: DB, p: Professional) {
  const place = p.placeId ? db.places.find((x) => x.id === p.placeId) : undefined
  let extra: string | null = p.locais
  if (place && p.locais === place.nome) extra = null
  if (p.online && /online/.test(p.locais)) extra = 'e online'
  return `${p.cidade}, ${p.bairro}${extra ? ` · ${extra}` : ''}`
}

/** "4,9 (23) · 9 anos dando aula" */
export function experiencia(p: Professional) {
  if (!p.anos) return ''
  return daAula(p) ? `${p.anos} anos dando aula` : `${p.anos} anos de profissão`
}

/** O curso que a TB3 exige, em duas linhas: ["Salvamento aquático", "e primeiros socorros"]. */
export function cursoEmDuas(c: string): [string, string] {
  const i = c.indexOf(' e ')
  if (i > 0) return [c.slice(0, i), c.slice(i + 1)]
  return [c, 'curso em dia']
}

/** O que dá pra contar na mensagem, por profissão. */
export function oQueContar(p: Professional): { chave: string; label: string; frase: string } | null {
  if (p.tipo === 'natacao') return { chave: 'nadar', label: 'Contar que ainda não sei nadar', frase: 'Ainda não sei nadar.' }
  if (p.tipo === 'corrida' || (p.tipo === 'personal' && /corrida/i.test(p.profissao))) return { chave: 'comecando', label: 'Contar que tô começando a correr', frase: 'Tô começando a correr.' }
  if (p.tipo === 'personal') return { chave: 'voltando', label: 'Contar que tô voltando a treinar', frase: 'Tô voltando a treinar.' }
  if (p.tipo === 'fisioterapia') return { chave: 'dor', label: 'Contar que senti dor no joelho', frase: 'Senti dor no joelho correndo.' }
  if (p.tipo === 'nutricao') return { chave: 'marmita', label: 'Contar que quero ajuda com a marmita', frase: 'Queria ajuda com a marmita da semana.' }
  return null
}

const DIA_LONGO: Record<string, string> = { Seg: 'segunda', Ter: 'terça', Qua: 'quarta', Qui: 'quinta', Sex: 'sexta', Sáb: 'sábado', Dom: 'domingo' }
/** "Ter 19h" → "terça, 19h" */
export const horarioFalado = (label: string) => {
  const [d, h] = label.split(' ')
  return `${DIA_LONGO[d] ?? d}, ${h}`
}

/** O horário que a mensagem pronta já pede ("terça, 19h" → "Ter 19h"), senão o 1º livre. */
export function horarioPadrao(p: Professional) {
  const livres = p.horariosAula.filter((h) => !h.lotada)
  const pedido = livres.find((h) => p.mensagem.includes(horarioFalado(h.label)))
  return pedido?.label ?? livres[0]?.label ?? null
}

export interface Pedido {
  horario: string | null
  contar: boolean
}
export function pedidoDe(db: DB, p: Professional): Pedido {
  const x = (db.settings['pedidosProfissionais'] as Record<string, Pedido> | undefined)?.[p.id]
  return x ?? { horario: horarioPadrao(p), contar: !!oQueContar(p) && (p.tipo === 'natacao' || p.mensagem.includes(oQueContar(p)!.frase)) }
}
export function salvarPedido(d: DB, id: string, pedido: Pedido) {
  const todos = { ...((d.settings['pedidosProfissionais'] as Record<string, Pedido> | undefined) ?? {}) }
  todos[id] = pedido
  d.settings['pedidosProfissionais'] = todos
}

/** As partes da mensagem pro WhatsApp, com o que muda em destaque. */
export function mensagem(p: Professional, pedido: Pedido) {
  const nome = primeiroNome(p)
  const conta = oQueContar(p)
  const partes: { t: string; forte?: boolean }[] = []
  if (pedido.horario) {
    partes.push({ t: `Oi, ${nome}! Dá pra marcar ` }, { t: horarioFalado(pedido.horario), forte: true }, { t: '?' })
  } else {
    partes.push({ t: ehNutri(p) ? `Oi, ${nome}! Vi teu perfil no TB3 Move Junto e queria marcar uma consulta.` : p.mensagem })
  }
  if (pedido.contar && conta) partes.push({ t: ' ' }, { t: conta.frase, forte: true })
  return { partes, texto: partes.map((x) => x.t).join('') }
}

/** Link do WhatsApp com a mensagem pronta (a pessoa escolhe o contato salvo). */
export const linkWhats = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`

// ─────────────────────────── aula aberta do passe (nível 25) ───────────────────────────
export function premioAulaAberta(db: DB): Reward | undefined {
  return db.rewards.find((r) => r.faixa === 'gratis' && r.refs.includes('servico:aula-aberta'))
}

export interface AulaAberta {
  reward: Reward
  estado: 'escolher' | 'cupom'
  coupon: Coupon | null
  /** código: o do cupom ou o próximo da fila (o que sai quando você escolher) */
  codigo: string
  qr: string
  validoAte: string
  /** evento da turma escolhida (de qualquer profissional) */
  evento: TB3Event | null
}

export function aulaAberta(db: DB): AulaAberta | null {
  const r = premioAulaAberta(db)
  if (!r || (r.estado !== 'escolher' && r.estado !== 'cupom')) return null
  const c = r.couponId ? db.coupons.find((x) => x.id === r.couponId) ?? null : null
  const codigo = c?.codigo ?? CODIGOS_CUPOM[db.meta.proximoCupom % CODIGOS_CUPOM.length]
  const validoAte = c?.validoAte ?? isoDe(ms(db.clock) + 365 * 86400000)
  return { reward: r, estado: r.estado === 'cupom' && c ? 'cupom' : 'escolher', coupon: c, codigo, qr: c?.qr ?? `TB3|aula-aberta|${codigo}|${db.meId}`, validoAte, evento: c?.eventId ? db.events.find((e) => e.id === c.eventId) ?? null : null }
}

/** Turmas da aula aberta de um profissional, de hoje em diante. */
export function turmas(db: DB, p: Professional) {
  if (!p.aulaAberta) return []
  return p.aulaAberta.eventIds
    .map((id) => db.events.find((e) => e.id === id))
    .filter((e): e is TB3Event => !!e && ms(e.inicio) > ms(db.clock))
    .sort((a, b) => ms(a.inicio) - ms(b.inicio))
}

/** "Sáb 5 dez" */
export function diaTurma(e: TB3Event) {
  const d = diaBR(e.inicio)
  const ds = DIAS_CURTOS[diaSemana(d)]
  return `${ds[0].toUpperCase()}${ds.slice(1)} ${Number(d.slice(8))} ${MESES_CURTOS[Number(d.slice(5, 7)) - 1]}`
}
/** "sábado, 8h" */
export function quandoTurma(e: TB3Event) {
  const nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  return `${nomes[diaSemana(diaBR(e.inicio))]}, ${horaCurta(e.inicio)}`
}
/** "sábado, 5 dez, 8h" (quando já tem turma marcada: duas turmas podem cair no mesmo dia da semana). */
export function quandoTurmaComData(e: TB3Event) {
  const nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  const d = diaBR(e.inicio)
  return `${nomes[diaSemana(d)]}, ${Number(d.slice(8))} ${MESES_CURTOS[Number(d.slice(5, 7)) - 1]}, ${horaCurta(e.inicio)}`
}
/** Amigo que vai na turma ("a Jú vai"). */
export function amigoNaTurma(db: DB, e: TB3Event) {
  const meus = new Set(S.meusGrupos(db).flatMap((g) => db.groupMembers.filter((m) => m.grupoId === g.id).map((m) => m.personId)))
  const amigos = e.inscritosIds.filter((id) => id !== db.meId && (meus.has(id) || S.pessoa(db, id)?.amigo)).map((id) => S.pessoa(db, id)!).filter(Boolean)
  return amigos[0] ?? null
}

/** "28 nov 2027" */
export function dataLonga(iso: string) {
  const d = iso.slice(0, 10)
  return `${Number(d.slice(8))} ${MESES_CURTOS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`
}

/** Vale TB3 ativo (R$ 30 na 1ª aula com profissional de Educação Física que aceita o Vale). */
export const valeAtivo = (db: DB) => S.cupons(db).find((c) => c.tipo === 'vale') ?? null

/** As avaliações (as mais recentes primeiro: as do seed e as de quem fez aula aberta). */
export function avaliacoesDe(db: DB, p: Professional) {
  return p.avaliacoesLista.map((a) => ({ ...a, pessoa: S.pessoa(db, a.personId) })).filter((a) => a.pessoa && a.personId !== 'roger' && a.personId !== 'ana')
}

export const notaBR = (n: number) => n.toFixed(1).replace('.', ',')
