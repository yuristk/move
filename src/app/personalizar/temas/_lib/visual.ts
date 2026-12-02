// Personalização: o que vale pra temas, paletas e ícones (pacote "personalizacao").
// Só lê o DB e escreve em d.settings (ajustes de tela simples, como diz o DADOS.md).
// Nível e XP vêm da economia; aqui só se decide o que mostrar.
import type { DB, IconItem, ModoJogo, Paleta, PaletteItem, Reward, Settings, Tema, ThemeItem } from '@/lib/types'
import { fmtNum, levelForXP, passLevel, temPremium, treinosParaXP } from '@/lib/economy'

// ─────────────────────────── estado de um item do catálogo ───────────────────────────
/**
 * em-uso: é o que está valendo · seu: dá pra usar · pronto: ganhou, falta abrir no passe ·
 * alcancado: Premium sem Premium (nível alcançado) · premium: Premium, nível ainda não chegou ·
 * bloqueado: sai num nível do passe que ainda não chegou
 */
export type EstadoItem = 'em-uso' | 'seu' | 'pronto' | 'alcancado' | 'premium' | 'bloqueado'

export interface InfoItem {
  estado: EstadoItem
  liberado: boolean
  emUso: boolean
  origem: string
  nivel: number | null
  reward: Reward | null
  faltamXP: number
  /** Premium que a pessoa pediu pra esconder (Ocultar prévias Premium) */
  oculto: boolean
}

const eu = (db: DB) => db.people.find((p) => p.id === db.meId)

/** Nível do passe de quem está com o celular. */
export const nivelAtual = (db: DB) => levelForXP(eu(db)?.xp ?? 0)

/** Prêmio do passe que entrega esse ref ('theme:neon', 'icon:chama', 'palette:mare'). */
export function rewardDoRef(db: DB, ref: string): Reward | null {
  return db.rewards.find((r) => r.refs.includes(ref)) ?? null
}

export function infoItem(db: DB, o: { origem: string; nivel: number | null; ref: string | null; tem: boolean; emUso: boolean }): InfoItem {
  const reward = o.ref ? rewardDoRef(db, o.ref) : null
  const lvl = nivelAtual(db)
  const premium = !!temPremium(db)
  let estado: EstadoItem
  if (o.emUso) estado = 'em-uso'
  else if (o.tem) estado = 'seu'
  else if (reward && reward.estado === 'pronto') estado = 'pronto'
  else if (o.origem === 'premium') estado = o.nivel !== null && lvl >= o.nivel ? 'alcancado' : 'premium'
  else estado = 'bloqueado'
  const faltamXP = o.nivel ? Math.max(0, passLevel(o.nivel).xpAcumulado - (eu(db)?.xp ?? 0)) : 0
  const oculto = o.origem === 'premium' && !o.tem && !premium && !!db.settings.ocultarPreviasPremium && estado !== 'pronto'
  return { estado, liberado: o.tem, emUso: o.emUso, origem: o.origem, nivel: o.nivel, reward, faltamXP, oculto }
}

/** "faltam 1.920 XP" (Completo) · "faltam uns 9 treinos" (Leve) · "" (Zen). */
export function faltamTexto(db: DB, faltamXP: number, modo: ModoJogo = db.settings.modoJogo): string {
  if (faltamXP <= 0 || modo === 'zen') return ''
  if (modo === 'leve') {
    const n = treinosParaXP(db, faltamXP)
    return n === 1 ? 'falta só 1 treino' : `faltam uns ${n} treinos`
  }
  return `faltam ${fmtNum(faltamXP)} XP`
}

// ─────────────────────────── visual: guardar e voltar ───────────────────────────
export const VISUAL_KEYS = ['tema', 'paleta', 'corLivre', 'paletaPasse', 'claroEscuro', 'claroDeDia', 'texto', 'densidade', 'icone', 'minhaCor'] as const
export type VisualSnap = Partial<Record<(typeof VISUAL_KEYS)[number], unknown>>

export function visualDe(s: Settings): VisualSnap {
  const o: VisualSnap = {}
  for (const k of VISUAL_KEYS) o[k] = s[k]
  return o
}
export function restaurarVisual(d: DB, snap: VisualSnap) {
  for (const k of VISUAL_KEYS) {
    if (snap[k] === undefined) delete (d.settings as Record<string, unknown>)[k]
    else (d.settings as Record<string, unknown>)[k] = snap[k]
  }
}

/** O padrão do app (Petróleo · Clássico, escuro, texto e densidade normais, ícone Petróleo). */
export const PADRAO_VISUAL = {
  tema: 'petroleo' as Tema,
  paleta: 'laranja' as Paleta,
  paletaPasse: null as string | null,
  claroEscuro: 'escuro' as Settings['claroEscuro'],
  claroDeDia: false,
  texto: 'normal' as Settings['texto'],
  densidade: 'normal' as Settings['densidade'],
  icone: 'petroleo',
}

/** A cor que a pessoa escolheu em "Sua cor" (fica guardada mesmo usando uma paleta da trilha). */
export function minhaCorDe(s: Settings, db?: DB): string {
  if (typeof s.minhaCor === 'string' && /^#[0-9a-f]{6}$/i.test(s.minhaCor)) return s.minhaCor
  if (!s.paletaPasse && /^#[0-9a-f]{6}$/i.test(s.corLivre)) return s.corLivre
  return db?.palettes.find((p) => p.id === 'livre')?.cor ?? s.corLivre
}

// ─────────────────────────── temas ───────────────────────────
export interface TemaInfo extends Omit<ThemeItem, 'origem'>, InfoItem {
  /** "Barlow · 18 px" */
  fonteCurta: string
}

export const fonteCurta = (t: ThemeItem) => `${t.fonte.split(' ')[0]} · ${t.canto} px`

export function temasInfo(db: DB): TemaInfo[] {
  return db.themes.map((t) => ({
    ...t,
    ...infoItem(db, { origem: t.origem, nivel: t.nivel, ref: `theme:${t.id}`, tem: db.inventory.temas.includes(t.id), emUso: db.settings.tema === t.id }),
    fonteCurta: fonteCurta(t),
  }))
}

/**
 * Paleta com que um tema aparece pra pessoa: o tema em uso, com a paleta dela; os outros, com a paleta
 * padrão de cada um (Neon com Limão, Brasa com Rosa...). "Sua cor" e as paletas da trilha valem em todos.
 */
export function paletaNoTema(t: Pick<ThemeItem, 'id' | 'paletas' | 'paletaPadrao'>, s: Pick<Settings, 'tema' | 'paleta' | 'paletaPasse' | 'corLivre'>): { paleta: Paleta; pick: string | null } {
  if (s.paletaPasse || s.paleta === 'livre') return { paleta: 'livre', pick: s.corLivre }
  if (s.tema === t.id && t.paletas.includes(s.paleta)) return { paleta: s.paleta, pick: null }
  return { paleta: t.paletaPadrao, pick: null }
}

/** Usa um tema (ajuste solto): vem com a paleta padrão dele (Sua cor e as da trilha continuam) e sai do "claro" forçado. */
export function aplicarTema(d: DB, id: Tema) {
  const t = d.themes.find((x) => x.id === id)
  if (!t) return
  const s = d.settings
  if (s.tema !== id && s.paleta !== 'livre') {
    s.paleta = t.paletaPadrao
    s.paletaPasse = null
  }
  s.tema = id
  if (s.claroEscuro === 'claro' && id !== 'simply') s.claroEscuro = 'escuro'
}

// ─────────────────────────── paletas ───────────────────────────
export interface PaletaInfo extends Omit<PaletteItem, 'origem'>, InfoItem {
  doTema: boolean
}

/** Paletas de um tema: as do tema (grátis), as da trilha do passe (e Premium) e a "Sua cor". */
export function paletasInfo(db: DB, tema: Tema, sel?: { paleta: Paleta; paletaPasse: string | null }) {
  const t = db.themes.find((x) => x.id === tema)
  const s = sel ?? { paleta: db.settings.paleta, paletaPasse: db.settings.paletaPasse }
  const emUso = (p: PaletteItem) => (s.paletaPasse ? s.paletaPasse === p.id : p.paleta === 'livre' ? p.id === 'livre' && s.paleta === 'livre' : s.paleta === p.paleta)
  const doTema = (p: PaletteItem) => p.origem === 'tema' || (!!t && t.paletaPadrao === p.paleta && p.paleta !== 'livre')
  const lista = db.palettes
    .filter((p) => p.temas.includes(tema))
    .map((p): PaletaInfo => {
      const dt = doTema(p)
      const tem = dt || p.origem === 'gratis' || db.inventory.paletas.includes(p.id)
      return { ...p, ...infoItem(db, { origem: dt ? 'tema' : p.origem, nivel: dt ? null : p.nivel, ref: `palette:${p.id}`, tem, emUso: emUso(p) }), doTema: dt }
    })
  return {
    tema: lista.filter((p) => p.doTema),
    trilha: lista.filter((p) => !p.doTema && p.id !== 'livre'),
    livre: lista.find((p) => p.id === 'livre') ?? null,
  }
}

/** Nome da paleta em uso: "Clássico", "Sol das 6h", "Sua cor". */
export function nomePaleta(db: DB, s: Pick<Settings, 'paleta' | 'paletaPasse'> = db.settings): string {
  if (s.paletaPasse) return db.palettes.find((p) => p.id === s.paletaPasse)?.nome ?? 'Sua cor'
  if (s.paleta === 'livre') return 'Sua cor'
  return db.palettes.find((p) => p.paleta === s.paleta && p.origem !== 'passe')?.nome ?? s.paleta
}

/** Bolinhas da paleta na amostra (como no desenho: Clássico mostra ação + escolha). */
export function bolinhas(t: Pick<ThemeItem, 'id' | 'paletas'>): { cls: string; duo: boolean; livre: boolean; grp?: boolean }[] {
  return t.paletas.map((p) => ({ cls: `a-${p}`, duo: p === 'laranja', livre: p === 'livre', grp: p === 'ouro' && t.id === 'dourada' }))
}

// ─────────────────────────── ícones ───────────────────────────
export interface IconeInfo extends Omit<IconItem, 'origem'>, InfoItem {}

/** O ícone Neon vem com o tema Neon; o Brasa, com o tema Brasa. */
export function iconesInfo(db: DB): IconeInfo[] {
  return db.icons.map((i) => {
    const doTema = !!i.tema && (i.origem === 'passe' || i.origem === 'premium')
    const tem = db.inventory.icones.includes(i.id) || i.origem === 'gratis' || i.origem === 'sistema' || (doTema && db.inventory.temas.includes(i.tema as Tema))
    const ref = doTema ? `theme:${i.tema}` : `icon:${i.id}`
    return { ...i, ...infoItem(db, { origem: i.origem, nivel: i.nivel, ref, tem, emUso: db.settings.icone === i.id }) }
  })
}

/** Rótulo curto da origem: "Grátis", "Ganho", "Premium"... */
export function origemCurta(i: InfoItem): string {
  if (i.estado === 'pronto') return 'Pronto pra abrir'
  if (i.liberado) return i.origem === 'passe' || i.origem === 'premium' ? 'Ganho' : 'Grátis'
  if (i.estado === 'alcancado') return 'Alcançado'
  if (i.origem === 'premium') return 'Premium'
  return 'Passe'
}
