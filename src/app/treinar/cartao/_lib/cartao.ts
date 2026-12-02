'use client'
// O cartão de postar (CCartao e CCartaoEditor): o que sai no story é sobre o GRUPO.
// XP e nível nunca saem no cartão. Os ajustes ficam em db.settings.cartao (o cartão do treino atual),
// com o padrão salvo em db.settings.cartaoPadrao e as posições dos adesivos em db.settings.cartaoPos.
import * as S from '@/lib/selectors'
import type { CartaoAjustes, DB, LatLng, Person, Settings } from '@/lib/types'
import { distKm } from '@/data/geo'
import { fmtKm, fmtRitmo } from '@/lib/economy'
import type { TreinoResumo } from '@/app/treinar/resumo/_lib/treino'
import { deGrupo, diaCurto, diaMes, nomesE, tempoDo } from '@/app/treinar/resumo/_lib/treino'

export interface PosAdesivo {
  x: number // % da largura do cartão (centro)
  y: number // % da altura do cartão (centro)
  rot: number // graus
}
export interface CartaoExtra {
  cartaoPadrao?: CartaoAjustes
  cartaoTreino?: string
  cartaoPos?: Record<string, PosAdesivo>
}
export type SettingsCartao = Settings & CartaoExtra
export const extra = (s: Settings) => s as SettingsCartao

export const CARTAO_APP: CartaoAjustes = {
  modelo: 'foto-grupo',
  dados: { distancia: true, tempo: true, ritmo: true, sequencia: true, grupo: true },
  fundo: 'tema',
  marca: 'embaixo',
  adesivos: [],
  foto: '/fotos/selfie.jpg',
}

/** Foto de quando o treino não tem foto nem grupo. */
export const FOTO_MODALIDADE: Record<string, string> = { corrida: '/fotos/rua.jpg', caminhada: '/fotos/caminhada.jpg', academia: '/fotos/academia.jpg', natacao: '/fotos/movimento.jpg', funcional: '/fotos/movimento.jpg', 'em-casa': '/fotos/tenis.jpg' }

/** Posição padrão de cada adesivo no cartão (longe dos rostos, no canto da foto). */
export const POS_PADRAO: Record<string, PosAdesivo> = {
  'reta-final': { x: 82.1, y: 50.7, rot: 0 },
  'tamo-junto': { x: 73, y: 34.5, rot: 5 },
  bora: { x: 25, y: 22, rot: -6 },
  chama: { x: 84, y: 18, rot: 8 },
  'fig-praca-cheia': { x: 20, y: 40, rot: -8 },
  'fig-ninguem': { x: 50, y: 22, rot: 6 },
  'fig-sol-dezembro': { x: 84, y: 38, rot: -4 },
  'fig-fechei': { x: 30, y: 30, rot: 4 },
}
/** Sem foto (mapa, números, figurinha, neon) o número grande fica embaixo: os adesivos vão pra cima. */
export const POS_SEM_FOTO: Record<string, PosAdesivo> = {
  'reta-final': { x: 80, y: 24, rot: 6 },
  'tamo-junto': { x: 34, y: 25, rot: -5 },
  bora: { x: 62, y: 38, rot: 5 },
  chama: { x: 18, y: 38, rot: -8 },
  'fig-praca-cheia': { x: 50, y: 24, rot: -6 },
  'fig-ninguem': { x: 82, y: 42, rot: 6 },
  'fig-sol-dezembro': { x: 20, y: 24, rot: -4 },
  'fig-fechei': { x: 50, y: 40, rot: 4 },
}
export const posPadrao = (modelo: string, id: string): PosAdesivo => (modelo === 'foto-grupo' ? POS_PADRAO[id] : POS_SEM_FOTO[id]) ?? { x: 70, y: 30, rot: 0 }
export const posDe = (s: Settings, id: string): PosAdesivo => extra(s).cartaoPos?.[id] ?? posPadrao(s.cartao.modelo, id)

/** O padrão de quem usa (salvo) ou o do app. */
export function padraoDo(s: Settings): CartaoAjustes {
  return extra(s).cartaoPadrao ?? CARTAO_APP
}

/** O cartão novo de um treino: o padrão, a foto do treino e a medalha que o treino liberou. */
export function cartaoInicial(s: Settings, r: TreinoResumo): CartaoAjustes {
  const p = padraoDo(s)
  const adesivos = r.medalhaHoje ? [r.medalhaHoje, ...p.adesivos.filter((a) => a !== r.medalhaHoje)] : [...p.adesivos]
  return { ...p, dados: { ...p.dados }, adesivos, foto: r.act.foto ?? r.grupo?.capa ?? FOTO_MODALIDADE[r.act.modalidade] ?? CARTAO_APP.foto }
}

/** O cartão do treino que a tela mostra (o salvo, se for deste treino; senão o inicial). */
export function cartaoDe(s: Settings, r: TreinoResumo): CartaoAjustes {
  return extra(s).cartaoTreino === r.act.id ? s.cartao : cartaoInicial(s, r)
}

/** Para guardar como padrão: tira o que é só deste treino (a medalha de hoje e a foto do treino). */
export function paraPadrao(c: CartaoAjustes, r: TreinoResumo): CartaoAjustes {
  return { ...c, dados: { ...c.dados }, adesivos: c.adesivos.filter((a) => a !== r.medalhaHoje) }
}

export function iguais(a: CartaoAjustes, b: CartaoAjustes) {
  return JSON.stringify({ ...a, adesivos: [...a.adesivos].sort() }) === JSON.stringify({ ...b, adesivos: [...b.adesivos].sort() })
}

// ───────────────────────────── catálogos ─────────────────────────────
export interface AdesivoInfo {
  id: string
  nome: string
  texto: string
  liberado: boolean
  stickerId: string | null
  /** cor da figurinha do álbum ('fire' | 'grp' | 'solo' | 'acc') */
  cor: string | null
  icone: string | null
  numero: number | null
  jogo: boolean // some no modo Zen (medalha, figurinha, chama)
  hoje: boolean
}

export function adesivosDisponiveis(db: DB, r: TreinoResumo | null): AdesivoInfo[] {
  return S.adesivosDoCartao(db).map((a) => {
    const fig = a.stickerId ? S.figurinha(db, a.stickerId) : undefined
    const hoje = !!r && r.medalhaHoje === a.id
    return { id: a.id, nome: a.nome, texto: a.texto, liberado: a.liberado || hoje, stickerId: a.stickerId, cor: fig?.cor ?? null, icone: fig?.icone ?? null, numero: fig?.numero ?? null, jogo: a.id === 'reta-final' || a.id === 'chama' || !!a.stickerId, hoje }
  })
}

export interface FundoInfo {
  id: string
  nome: string
  foto: string | null
  liberado: boolean
  nivel: number | null
  origem: string
}
/** Fundos: os do tema, os cartões de story ganhos na trilha grátis e o próximo (pra ver como fica). Nada de Premium aqui. */
export function fundosDisponiveis(db: DB): FundoInfo[] {
  const lista = S.fundosDoCartao(db).filter((f) => f.origem !== 'premium')
  const ganhos = lista.filter((f) => f.liberado)
  const proximo = lista.filter((f) => !f.liberado).sort((a, b) => (a.nivel ?? 99) - (b.nivel ?? 99))[0]
  return [...ganhos, ...(proximo ? [proximo] : [])].map((f) => ({ id: f.id, nome: f.nome, foto: f.foto, liberado: f.liberado, nivel: f.nivel, origem: f.origem }))
}

// ───────────────────────────── os dados que saem no cartão ─────────────────────────────
export interface DadosCartao {
  foto: string
  modalidade: string
  hora: string
  diaMes: string
  dia: string
  grupoNome: string | null
  principal: { valor: string; unidade: string; sufixo: string }
  tempo: string
  ritmo: string | null
  ritmoUnidade: string
  sequencia: number | null
  pessoas: Person[]
  nomes: string
  rota: LatLng[] | null
  /** a rota saiu sem o início e o fim (privacidade): o cartão mostra as pontas em pontilhado */
  pontasCortadas: boolean
  emGrupo: boolean
  descricao: string
}

/** Corta ~300 m do começo e do fim da rota (ninguém vê de onde vocês saíram). */
export function cortarPontas(rota: LatLng[], m = 0.3): LatLng[] {
  if (rota.length < 4) return rota
  const total = rota.slice(1).reduce((s, p, i) => s + distKm(rota[i], p), 0)
  if (total < m * 3) return rota
  let t = 0
  const out: LatLng[] = []
  for (let i = 1; i < rota.length; i++) {
    t += distKm(rota[i - 1], rota[i])
    if (t >= m && t <= total - m) out.push(rota[i])
  }
  return out.length > 2 ? out : rota
}

export function dadosDoCartao(db: DB, r: TreinoResumo, c: CartaoAjustes): DadosCartao {
  const eu = S.me(db)
  const pessoas = [...r.com, eu]
  const nomes = nomesE(pessoas.map((p) => p.nome))
  const km = r.km
  const principal = km
    ? { valor: fmtKm(km), unidade: 'km', sufixo: r.emGrupo ? 'juntos' : 'hoje' }
    : r.act.metros
      ? { valor: String(r.act.metros), unidade: 'm', sufixo: r.emGrupo ? 'juntos' : 'na piscina' }
      : { valor: String(r.act.duracaoMin), unidade: 'min', sufixo: r.emGrupo ? 'juntos' : 'de treino' }
  const rotaBase = r.act.rota && db.settings.privacidade.mapaNoCartao ? r.act.rota : null
  const rota = rotaBase ? (db.settings.privacidade.esconderPontas ? cortarPontas(rotaBase) : rotaBase) : null
  const seq = r.sequencia?.semanas ?? null
  const partes = [`modelo ${db.cardTemplates.find((t) => t.id === c.modelo)?.nome ?? c.modelo}`]
  if (c.dados.distancia) partes.push(`${principal.valor} ${principal.unidade} ${principal.sufixo}`)
  if (c.dados.tempo) partes.push(`em ${tempoDo(r)}`)
  if (c.dados.ritmo && r.ritmo) partes.push(`ritmo médio de ${fmtRitmo(r.ritmo)} por km`)
  if (c.dados.sequencia && seq) partes.push(`${seq} semanas seguidas`)
  if (c.dados.grupo) partes.push(nomes)
  return {
    foto: c.foto || r.act.foto || CARTAO_APP.foto,
    modalidade: r.modalidade,
    hora: r.hora,
    diaMes: diaMes(r.act.inicio),
    dia: diaCurto(r.act.inicio),
    grupoNome: r.grupo?.nome ?? null,
    principal,
    tempo: tempoDo(r),
    ritmo: r.ritmo ? fmtRitmo(r.ritmo) : null,
    ritmoUnidade: '/km',
    sequencia: seq && seq > 0 ? seq : null,
    pessoas,
    nomes,
    rota,
    pontasCortadas: !!rota && rota !== rotaBase,
    emGrupo: r.emGrupo,
    descricao: `Cartão no ${partes.join(', ')}`,
  }
}

/** Nome do arquivo da imagem: tb3-corrida-28-nov.png */
export function nomeArquivo(r: TreinoResumo) {
  return `tb3-${r.modalidade.toLowerCase().replace(/[^a-z]+/g, '-')}-${diaMes(r.act.inicio).replace(' ', '-')}.png`
}

/** Texto do recado no mural do grupo: "Corrida do Trio: 5,0 km em 31:02 · 5 semanas seguidas!" */
export function recadoDoCartao(r: TreinoResumo, c: CartaoAjustes, zen: boolean) {
  const nome = r.grupo ? `${r.modalidade} ${deGrupo(r.grupo.nome.split(' ')[0])}` : r.modalidade
  const partes: string[] = []
  if (c.dados.distancia) partes.push(`${r.principal.valor} ${r.principal.unidade}`)
  if (c.dados.tempo) partes.push(`em ${tempoDo(r)}`)
  const seq = !zen && c.dados.sequencia && r.sequencia?.semanas ? ` · ${r.sequencia.semanas} semanas seguidas` : ''
  return `${nome}: ${partes.join(' ') || 'treino feito'}${seq}! #MoveJunto`
}
