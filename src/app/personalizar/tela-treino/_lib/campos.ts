// Campos da tela do treino (CTelaTreino), por modalidade, e leitura segura dos ajustes.
// Corrida e caminhada usam settings.telaTreino (contrato); natação e academia guardam os campos
// em settings.telaNatacao e settings.telaAcademia; a tela sempre acesa em settings.telaSempreAcesa.
// Só este pacote escreve essas três chaves (o /treinar/ao-vivo lê a telaTreino e pode ler a telaSempreAcesa).
import type { DB, Settings, TelaTreinoAjustes, TreinoDado } from '@/lib/types'

export type ModTela = 'corrida' | 'natacao' | 'academia'
export type CampoNatacao = 'metros' | 'voltas' | 'ritmo100' | 'serie' | 'horario' | 'calorias' | 'batimentos'
export type CampoAcademia = 'comecou' | 'faltam' | 'horario' | 'juntos' | 'calorias' | 'batimentos'
export type Campo = TreinoDado | CampoNatacao | CampoAcademia

export const NOME_MOD_TELA: Record<ModTela, string> = { corrida: 'Corrida e caminhada', natacao: 'Natação', academia: 'Academia' }

/** O padrão do app (o "Voltar ao padrão"): 5 dados, grande, com mapa e a voz do Roger. */
export const PADRAO_TELA: TelaTreinoAjustes = {
  dados: ['distancia', 'tempo', 'ritmoAgora', 'quem', 'xp'],
  layout: 'grande',
  mapa: true,
  voz: 'roger',
  volume: 70,
  frequenciaVoz: 'km',
  avisarXP: true,
}
export const PADRAO_NATACAO: CampoNatacao[] = ['metros', 'voltas', 'ritmo100']
export const PADRAO_ACADEMIA: CampoAcademia[] = ['comecou', 'faltam']

/** Quantos campos cabem em cada tela. */
export const LIMITES: Record<ModTela, { min: number; max: number }> = {
  corrida: { min: 3, max: 6 },
  natacao: { min: 2, max: 3 },
  academia: { min: 1, max: 2 },
}

/** Todos os campos de cada tela, na ordem da lista "pra colocar". */
export const CAMPOS: Record<ModTela, Campo[]> = {
  corrida: ['distancia', 'tempo', 'ritmoAgora', 'ritmoMedio', 'quem', 'xp', 'passos', 'calorias', 'horario', 'batimentos'],
  natacao: ['metros', 'voltas', 'ritmo100', 'serie', 'horario', 'calorias', 'batimentos'],
  academia: ['comecou', 'faltam', 'horario', 'juntos', 'calorias', 'batimentos'],
}

export const NOME_CAMPO: Record<Campo, string> = {
  distancia: 'Distância',
  tempo: 'Tempo',
  ritmoAgora: 'Ritmo agora',
  ritmoMedio: 'Ritmo médio',
  quem: 'Quem tá com você',
  xp: 'XP rolando',
  meta: 'Meta do treino',
  horario: 'Horário',
  passos: 'Passos',
  calorias: 'Calorias',
  batimentos: 'Batimentos',
  metros: 'Metros',
  voltas: 'Voltas',
  ritmo100: 'Ritmo por 100 m',
  serie: 'Série',
  comecou: 'Começou',
  faltam: 'Faltam',
  juntos: 'Juntos',
}

/** Campos que mostram número de XP (só no modo Completo). */
export const SO_COMPLETO: Campo[] = ['xp']
/** Campos que precisam da Saúde do celular. */
export const PRECISA_SAUDE: Campo[] = ['batimentos']

const ehDado = (x: unknown): x is TreinoDado => typeof x === 'string' && (CAMPOS.corrida as string[]).includes(x)
const ehNat = (x: unknown): x is CampoNatacao => typeof x === 'string' && (CAMPOS.natacao as string[]).includes(x)
const ehAcad = (x: unknown): x is CampoAcademia => typeof x === 'string' && (CAMPOS.academia as string[]).includes(x)

/** Os ajustes da corrida, sempre completos (estado salvo antigo ganha o que faltar do padrão). */
export function telaCorrida(s: Settings): TelaTreinoAjustes {
  const t = (s.telaTreino ?? {}) as Partial<TelaTreinoAjustes>
  const dados = Array.isArray(t.dados) ? t.dados.filter(ehDado) : PADRAO_TELA.dados
  return { ...PADRAO_TELA, ...t, dados: dados.length >= LIMITES.corrida.min ? dados.slice(0, LIMITES.corrida.max) : PADRAO_TELA.dados }
}
export function camposNatacao(s: Settings): CampoNatacao[] {
  const v = s.telaNatacao
  const lista = Array.isArray(v) ? v.filter(ehNat) : []
  return lista.length >= LIMITES.natacao.min ? lista.slice(0, LIMITES.natacao.max) : PADRAO_NATACAO
}
export function camposAcademia(s: Settings): CampoAcademia[] {
  const v = s.telaAcademia
  const lista = Array.isArray(v) ? v.filter(ehAcad) : []
  return lista.length >= LIMITES.academia.min ? lista.slice(0, LIMITES.academia.max) : PADRAO_ACADEMIA
}
/** A tela fica acesa durante o treino? (padrão: sim) */
export const telaSempreAcesa = (s: Settings) => s.telaSempreAcesa !== false

/** O rascunho do editor (Cancelar descarta, Salvar grava em settings). */
export interface Rascunho {
  corrida: TelaTreinoAjustes
  natacao: CampoNatacao[]
  academia: CampoAcademia[]
  cronometro: 'circular' | 'grande'
  acesa: boolean
}

export function rascunhoDe(db: DB): Rascunho {
  const s = db.settings
  return { corrida: telaCorrida(s), natacao: camposNatacao(s), academia: camposAcademia(s), cronometro: s.cronometro === 'grande' ? 'grande' : 'circular', acesa: telaSempreAcesa(s) }
}

/** Grava o rascunho nos ajustes (use dentro de update). */
export function gravarRascunho(d: DB, r: Rascunho) {
  d.settings.telaTreino = { ...r.corrida, dados: [...r.corrida.dados] }
  d.settings.telaNatacao = [...r.natacao]
  d.settings.telaAcademia = [...r.academia]
  d.settings.cronometro = r.cronometro
  d.settings.telaSempreAcesa = r.acesa
}

export const iguais = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** A lista de campos escolhidos de uma tela. */
export function escolhidos(r: Rascunho, mod: ModTela): Campo[] {
  return mod === 'corrida' ? r.corrida.dados : mod === 'natacao' ? r.natacao : r.academia
}

/** Troca a lista de campos de uma tela (devolve um rascunho novo). */
export function comCampos(r: Rascunho, mod: ModTela, lista: Campo[]): Rascunho {
  if (mod === 'corrida') return { ...r, corrida: { ...r.corrida, dados: lista as TreinoDado[] } }
  if (mod === 'natacao') return { ...r, natacao: lista as CampoNatacao[] }
  return { ...r, academia: lista as CampoAcademia[] }
}

/** O padrão de uma tela (o que o "Voltar ao padrão" põe). */
export function padraoDe(r: Rascunho, mod: ModTela): Rascunho {
  if (mod === 'corrida') return { ...r, corrida: { ...PADRAO_TELA, dados: [...PADRAO_TELA.dados] }, acesa: true }
  if (mod === 'natacao') return { ...r, natacao: [...PADRAO_NATACAO], acesa: true }
  return { ...r, academia: [...PADRAO_ACADEMIA], cronometro: 'circular', acesa: true }
}

export function ehPadrao(r: Rascunho, mod: ModTela) {
  return iguais(padraoDe(r, mod), r)
}

export function modDaUrl(v: string | null): ModTela {
  if (v === 'natacao' || v === 'academia') return v
  return 'corrida'
}
