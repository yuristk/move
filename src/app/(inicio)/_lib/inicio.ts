// Lógica de leitura do Início (pacote "inicio"). Só lê o estado: XP, nível e prêmio vêm da economia
// e dos seletores; aqui só se escolhe O QUE mostrar em cada widget e com que frase.
import { produce } from 'immer'
import type { DB, Group, HomeSlot, Modalidade, ModoJogo, PassLevel, Person, Tamanho, WidgetId } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addDias, diaBR, diaSemana, horaCurta, levelForXP, ms, passLevel, treinosForaDeCasa, treinosParaXP } from '@/lib/economy'
import { art, gEu } from '@/lib/pessoa'

// ─────────────────────────── nomes e fotos ───────────────────────────
export const NOME_MODALIDADE: Record<Modalidade, string> = {
  corrida: 'Corrida',
  caminhada: 'Caminhada',
  academia: 'Academia',
  natacao: 'Natação',
  funcional: 'Funcional',
  'em-casa': 'Em casa',
}
/** "a corrida", "a caminhada", "o treino" */
export const ARTIGO_MODALIDADE: Record<Modalidade, string> = {
  corrida: 'a corrida',
  caminhada: 'a caminhada',
  academia: 'o treino',
  natacao: 'a natação',
  funcional: 'o funcional',
  'em-casa': 'o treino',
}
/** botão principal do treino de agora */
export const ENTRAR_MODALIDADE: Record<Modalidade, string> = {
  corrida: 'Entrar na corrida',
  caminhada: 'Entrar na caminhada',
  academia: 'Entrar no treino',
  natacao: 'Entrar na natação',
  funcional: 'Entrar no treino',
  'em-casa': 'Entrar no treino',
}
export const FOTO_MODALIDADE: Record<Modalidade, { src: string; alt: string; pos: string }> = {
  corrida: { src: '/fotos/rua.jpg', alt: 'Corrida na rua de manhã cedo', pos: 'center' },
  caminhada: { src: '/fotos/caminhada.jpg', alt: 'Duas pessoas caminhando num parque', pos: 'center' },
  academia: { src: '/fotos/academia.jpg', alt: 'Treino de academia em dupla', pos: '40% center' },
  natacao: { src: '/fotos/movimento.jpg', alt: 'Treino em movimento', pos: 'center' },
  funcional: { src: '/fotos/grupo.jpg', alt: 'Grupo treinando junto', pos: 'center' },
  'em-casa': { src: '/fotos/movimento.jpg', alt: 'Treino em movimento', pos: 'center' },
}
export const MODO_NOME: Record<ModoJogo, string> = { zen: 'Zen', leve: 'Leve', completo: 'Completo' }
const DIA_NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const DIA_NOME_CAP = DIA_NOME.map((d) => d[0].toUpperCase() + d.slice(1))

/** Nome de outra pessoa nos textos: o nome do perfil (o apelido fica pro "Fala, ..." de quem está com o celular). */
export const nomeDe = (p: Person | undefined | null) => p?.nome || ''
/** "a Ana", "o Roger": artigo pelo gênero da pessoa (src/lib/pessoa.ts). */
export function comArtigo(p: Person) {
  return `${art(p)} ${p.nome}`
}
/** "do Trio", "da Caminhada com a Jú" — o grupo dito curto no rótulo. */
export function doGrupo(g: Group) {
  if (/^Trio/i.test(g.nome)) return 'do Trio'
  const fem = /^(Caminhada|Corrida|Turma|Galera|Natação|Academia)/i.test(g.nome)
  return `${fem ? 'da' : 'do'} ${g.nome}`
}
/** "Roger, Ana e Jú" */
export function juntar(nomes: string[]) {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}
export const ordinal = (n: number) => `${n}º`
export const diaNome = (iso: string) => DIA_NOME[diaSemana(iso)]
export const diaNomeCap = (iso: string) => DIA_NOME_CAP[diaSemana(iso)]

// ─────────────────────────── prêmios do passe (só o GRÁTIS no Início) ───────────────────────────
/** nome curto do prêmio grátis de um nível: "Reta Final", "Sol de Dezembro", "Turbo". */
export function premioCurto(l: PassLevel) {
  const q = l.gratis.nome?.match(/"([^"]+)"/)
  if (q) return q[1]
  if (l.gratis.tipo === 'fisico') return 'Pulseira TB3'
  if (l.gratis.tipo === 'servico') return l.gratis.rotulo === 'Aula' ? 'Aula aberta' : 'Semana na academia'
  return l.gratis.rotulo ?? l.gratis.nome ?? ''
}
/** o que o prêmio grátis entrega, curto: "Turbo 24 h + medalha", "Figurinha · álbum 13/16". */
export function premioDesc(l: PassLevel) {
  const g = l.gratis
  if (g.tipo === 'fechamento') return 'Figurinha 16/16 e o título “Fechou a T1”'
  let s = g.nome ?? ''
  s = s.replace(/^Kit [^:]+:\s*/, '')
  s = s.replace(/\s*"[^"]*"/g, '').replace(/\s*\((\d+\/\d+)\)/, ' · álbum $1')
  s = s.replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim()
  return s
}
/** "a medalha Reta Final", "a figurinha Sol de Dezembro", "a pulseira TB3". */
export function premioComArtigo(l: PassLevel): string {
  const g = l.gratis
  const nome = premioCurto(l)
  if (/medalha/i.test(g.nome ?? '')) return `a medalha ${nome}`
  switch (g.tipo) {
    case 'figurinha':
    case 'figurinha-ouro':
      return `a figurinha ${nome}`
    case 'moldura':
      return `a moldura ${nome}`
    case 'cartao':
      return `o cartão ${nome}`
    case 'paleta':
      return `a paleta ${nome}`
    case 'titulo':
      return `o título ${nome}`
    case 'adesivos':
      return 'novos adesivos'
    case 'icone':
      return `o ícone ${nome}`
    case 'tema':
      return `o tema ${nome}`
    case 'escudo':
      return 'um escudo da sequência'
    case 'turbo':
      return 'um Turbo 24 h'
    case 'fisico':
      return 'a pulseira TB3'
    case 'servico':
      return g.rotulo === 'Aula' ? 'a aula aberta' : 'a semana na academia'
    case 'fechamento':
      return 'o Fechei a T1'
    default:
      return nome
  }
}
/** O próximo prêmio grátis (nível seguinte), com o nível do passe. */
export function proximoGratis(db: DB) {
  const p = S.nextFreePrize(db)
  if (!p) return null
  const l = passLevel(p.nivel)
  return { ...p, level: l, curto: premioCurto(l), desc: premioDesc(l), comArtigo: premioComArtigo(l) }
}
/** Modo Leve: o próximo prêmio de verdade (físico, serviço ou o Fechei a T1), dito em treinos. */
export function proximoPremioReal(db: DB) {
  const xp = S.me(db).xp
  const nivel = levelForXP(xp)
  const l = db.passLevels.find((x) => x.nivel > nivel && ['fisico', 'servico', 'fechamento'].includes(x.gratis.tipo))
  if (!l) return null
  const faltamXP = Math.max(0, l.xpAcumulado - xp)
  const reward = db.rewards.find((r) => r.nivel === l.nivel && r.faixa === 'gratis') ?? null
  let treinos = treinosParaXP(db, faltamXP)
  if (reward?.travaTreinos) treinos = Math.max(treinos, reward.travaTreinos - treinosForaDeCasa(db))
  return { level: l, faltamXP, treinos, reward, curto: premioCurto(l), desc: premioDesc(l) }
}
/** Quantos prêmios grátis já são seus (os de boas-vindas contam). */
export const premiosGratisGanhos = (db: DB) => db.rewards.filter((r) => r.faixa === 'gratis' && r.estado !== 'bloqueado').length

// ─────────────────────────── sequência ───────────────────────────
export type SeqCaso = 'fecha-hoje' | 'fechada' | 'aberta' | 'quebrou' | 'terminou'
export function estadoSequencia(db: DB) {
  const g = S.grupoPrincipal(db)
  if (!g) return null
  const seq = S.sequencia(db, g.id)
  const t = S.temporadaAgora(db)
  const linha = g.semanas.find((s) => s.semana === t.semana)
  const des = S.desafioDaSemana(db, g.id)
  const agora = S.treinoDeAgora(db)
  const prev = S.previsaoXP(db, agora?.session.id ?? null)
  const caso: SeqCaso = t.terminou ? 'terminou' : seq.fechaHoje ? 'fecha-hoje' : linha?.status === 'fechada' ? 'fechada' : linha?.status === 'quebrou' ? 'quebrou' : 'aberta'
  const dias = S.semanaAtual(db)
  const membros = S.membros(db, g.id)
  return { grupo: g, seq, caso, des, agora, prev, dias, membros, temporada: t, prox: proximoGratis(db) }
}

/** aria-label de um dia da semana do widget: "Segunda, 23: treino em grupo". `sozinho`: "sozinho" ou "sozinha"
 *  (concorda com quem está com o celular: gEu(db, 'sozinho', 'sozinha')). */
export function rotuloDia(d: ReturnType<typeof S.semanaAtual>[number], sozinho = 'sozinho') {
  const nome = DIA_NOME_CAP[diaSemana(d.dia)]
  if (d.ehHoje) {
    const base = `Hoje, ${DIA_NOME[diaSemana(d.dia)]} ${d.numero}`
    if (d.tipo === 'grupo') return `${base}: treino em grupo`
    if (d.tipo === 'sozinho') return `${base}: treino ${sozinho}`
    const s = d.sessaoHoje
    return s ? `${base}: ${s.titulo.toLowerCase().startsWith(NOME_MODALIDADE[s.modalidade].toLowerCase()) ? `${NOME_MODALIDADE[s.modalidade].toLowerCase()} às ${horaCurta(s.inicio)}` : `${s.titulo} às ${horaCurta(s.inicio)}`}` : `${base}: ainda sem treino`
  }
  if (d.tipo === 'grupo') return `${nome}, ${d.numero}: treino em grupo`
  if (d.tipo === 'sozinho') return `${nome}, ${d.numero}: treino ${sozinho}`
  if (d.tipo === 'futuro') return `${nome}, ${d.numero}: ainda não chegou`
  return `${nome}, ${d.numero}: sem treino`
}

// ─────────────────────────── treinar junto ───────────────────────────
export function estadoTreinar(db: DB) {
  const agora = S.treinoDeAgora(db)
  const sur = S.surpresaAberta(db)
  const hoje = S.hoje(db)
  const feitoHoje = S.treinosDe(db, db.meId, hoje, hoje)[0] ?? null
  const prox = S.proximoTreino(db)
  const prev = S.previsaoXP(db, agora?.session.id ?? null)
  const trio = agora ? S.trioAgora(db, agora.session.id) : null
  return { agora, surpresa: sur && !sur.euRegistrei ? sur : null, feitoHoje: feitoHoje ? S.treino(db, feitoHoje.id) : null, prox, prev, trio }
}
/** "Seu trio agora: Roger já chegou, Ana está saindo de casa" */
export function rotuloTrio(itens: { person: Person; status: string; tipo: string | null }[], titulo: string) {
  const partes = itens.map((i) => (i.tipo === 'cheguei' ? `${i.person.nome} já chegou` : i.tipo === 'indo' ? `${i.person.nome} está saindo de casa` : `${i.person.nome}: ${i.status}`))
  return `${titulo}: ${juntar(partes)}`
}

// ─────────────────────────── atividade do grupo ───────────────────────────
/** "Roger correu 5,0 km", "Ana treinou 50 min" */
export function fraseTreino(nome: string, a: { modalidade: Modalidade; km: number | null; duracaoMin: number; metros: number | null }) {
  const km = a.km ? a.km.toFixed(1).replace('.', ',') : null
  switch (a.modalidade) {
    case 'corrida':
      return km ? `${nome} correu ${km} km` : `${nome} correu ${a.duracaoMin} min`
    case 'caminhada':
      return km ? `${nome} caminhou ${km} km` : `${nome} caminhou ${a.duracaoMin} min`
    case 'natacao':
      return a.metros ? `${nome} nadou ${a.metros.toLocaleString('pt-BR')} m` : `${nome} nadou ${a.duracaoMin} min`
    default:
      return `${nome} treinou ${a.duracaoMin} min`
  }
}
/** "Quinta, 6h20 · Trio das 6h" */
export function metaTreino(db: DB, a: { inicio: string; grupoId: string | null; modalidade: Modalidade }) {
  const dia = diaBR(a.inicio)
  const hj = S.hoje(db)
  const quando = dia === hj ? `Hoje, ${horaCurta(a.inicio)}` : dia === addDias(hj, -1) ? `Ontem, ${horaCurta(a.inicio)}` : `${diaNomeCap(a.inicio)}, ${horaCurta(a.inicio)}`
  const g = a.grupoId ? S.grupo(db, a.grupoId) : null
  return `${quando} · ${g ? (/^Trio/.test(g.nome) ? 'com o Trio' : g.nome) : NOME_MODALIDADE[a.modalidade].toLowerCase()}`
}

/** Pódio de presença do Início (só no Completo). Respeita "Aparecer no pódio" (settings.mostrarNoPodio). */
export function podioInicio(db: DB) {
  const ids = db.people.filter((p) => p.amigo || (p.id === db.meId && db.settings.mostrarNoPodio !== false)).map((p) => p.id)
  const { mes, linhas } = S.presencaMes(db, ids)
  const top = linhas.slice(0, 3)
  const resto = linhas.slice(3).filter((l) => l.treinos > 0)
  const eu = linhas.findIndex((l) => l.person.id === db.meId)
  let frase = ''
  if (eu > 0) {
    const acima = linhas[eu - 1]
    const dif = acima.treinos - linhas[eu].treinos
    frase = dif === 0 ? `Você tá ${gEu(db, 'empatado', 'empatada')} com ${comArtigo(acima.person)}.` : `Mais ${dif} ${dif === 1 ? 'treino' : 'treinos'} e você empata com ${comArtigo(acima.person)}.`
  } else if (eu === 0) frase = linhas[1] && linhas[1].treinos === linhas[0].treinos ? `Você tá ${gEu(db, 'empatado', 'empatada')} com ${comArtigo(linhas[1].person)}.` : 'Você é quem mais apareceu no mês.'
  return { mes, top, resto, frase, euNoPodio: eu >= 0 && eu < 3 }
}

// ─────────────────────────── layout ───────────────────────────
/** o padrão do Início pra pessoa e o modo (o "Voltar ao padrão"). */
export function layoutPadrao(db: DB): HomeSlot[] {
  const chave = db.persona === 'iniciante' ? 'comeco' : db.settings.modoJogo
  return (db.homeLayouts[chave] ?? db.homeLayouts.completo).map((s) => ({ ...s }))
}
/** o widget vale no modo de jogo atual? */
export function valeNoModo(db: DB, id: WidgetId) {
  return !!db.homeWidgets.find((w) => w.id === id)?.modos.includes(db.settings.modoJogo)
}
export type Linha<T extends { tamanho: Tamanho }> = { tipo: 'G'; item: T } | { tipo: 'P'; itens: T[] }
/** junta os pequenos lado a lado (dois por linha); grande ocupa a linha toda. */
export function agrupar<T extends { tamanho: Tamanho }>(itens: T[]): Linha<T>[] {
  const linhas: Linha<T>[] = []
  for (const it of itens) {
    const ult = linhas[linhas.length - 1]
    if (it.tamanho === 'P') {
      if (ult && ult.tipo === 'P' && ult.itens.length < 2) ult.itens.push(it)
      else linhas.push({ tipo: 'P', itens: [it] })
    } else linhas.push({ tipo: 'G', item: it })
  }
  return linhas
}

/** dias desde hoje até um ISO (pra "em 3 dias"). */
export const minutosAte = (db: DB, iso: string) => Math.round((ms(iso) - ms(db.clock)) / 60000)

/**
 * Roda uma ação da economia num rascunho descartável só pra saber o resultado (XP, subiu de nível...).
 * O update() do store aplica a ação de verdade depois; o resultado é o mesmo porque tudo é determinístico.
 */
export function simular<T>(db: DB, fn: (d: DB) => T): T {
  let r: T | undefined
  produce(db, (d) => {
    r = fn(d as DB)
  })
  return r as T
}

const mesmoLayout = (a: HomeSlot[], b: HomeSlot[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.tamanho === b[i].tamanho && x.visivel === b[i].visivel)
/**
 * O layout que o Início mostra. Se a pessoa nunca mexeu (o salvo é o padrão de algum modo), segue o
 * padrão do modo de jogo atual (DESIGN-C: o Leve tem outra ordem). Se personalizou, vale o dela.
 */
export function layoutEfetivo(db: DB): HomeSlot[] {
  const salvo = db.settings.inicio
  if (db.persona === 'iniciante') return salvo
  const padroes = (['completo', 'leve', 'zen'] as const).map((k) => db.homeLayouts[k]).filter(Boolean)
  if (padroes.some((p) => mesmoLayout(p, salvo))) return db.homeLayouts[db.settings.modoJogo] ?? salvo
  return salvo
}

/**
 * "Seu grupo agora" (Atividade do grupo no Leve e no Zen): o último treino junto do grupo principal
 * e o último de outra pessoa do grupo (mesmo sozinha), como no desenho: "Roger correu 5,0 km · com o Trio"
 * e "Ana treinou 50 min · academia". Sem os próprios treinos e sem quem foi silenciado no feed.
 */
export function grupoAgora(db: DB, n = 2) {
  const todos = S.feed(db, 'todos').filter((f) => f.post.tipo === 'treino' && f.post.autorId !== db.meId)
  const g = S.grupoPrincipal(db)
  if (!g) return todos.slice(0, n)
  const ids = S.membros(db, g.id).map((p) => p.id).filter((id) => id !== db.meId)
  const out: typeof todos = []
  const junto = todos.find((f) => f.post.grupoId === g.id)
  if (junto) out.push(junto)
  for (const f of todos) {
    if (out.length >= n) break
    if (!out.includes(f) && ids.includes(f.post.autorId) && !out.some((o) => o.post.autorId === f.post.autorId)) out.push(f)
  }
  for (const f of todos) {
    if (out.length >= n) break
    if (!out.includes(f)) out.push(f)
  }
  return out.slice(0, n)
}
