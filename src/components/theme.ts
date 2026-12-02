// Tema: de db.settings para as classes da raiz .c (c.css). Sem estado; usado pelo ThemeRoot e por prévias.
import type { Paleta, Settings, Tema } from '@/lib/types'

/** Cor de fundo de cada tema (vai pra theme-color do navegador e pro manifest). */
export const THEME_BG: Record<Tema, string> = {
  petroleo: '#06121A',
  simply: '#F2F2F3',
  pb: '#000000',
  sobrio: '#0E1113',
  neon: '#120A16',
  brasa: '#120A08',
  dourada: '#090C18',
}

/** Temas claros (o resto é escuro). */
export const LIGHT_THEMES: Tema[] = ['simply']

export const TEMAS: { id: Tema; nome: string; paleta: Paleta }[] = [
  { id: 'petroleo', nome: 'Petróleo', paleta: 'laranja' },
  { id: 'simply', nome: 'Simply', paleta: 'grafite' },
  { id: 'pb', nome: 'Preto e branco', paleta: 'puro' },
  { id: 'sobrio', nome: 'Sóbrio', paleta: 'laranja' },
  { id: 'neon', nome: 'Neon', paleta: 'limao' },
  { id: 'brasa', nome: 'Brasa', paleta: 'rosa' },
  { id: 'dourada', nome: 'Noite Dourada', paleta: 'ouro' },
]

export const PALETAS: { id: Paleta; nome: string }[] = [
  { id: 'laranja', nome: 'Clássico' },
  { id: 'ciano', nome: 'Ciano' },
  { id: 'rosa', nome: 'Rosa' },
  { id: 'limao', nome: 'Limão' },
  { id: 'violeta', nome: 'Violeta' },
  { id: 'grafite', nome: 'Grafite' },
  { id: 'energia', nome: 'Energia' },
  { id: 'puro', nome: 'Puro' },
  { id: 'ouro', nome: 'Ouro Velho' },
  { id: 'livre', nome: 'Sua cor' },
]

export interface ThemeOpts {
  /** o celular está no modo claro (prefers-color-scheme: light) */
  prefersLight?: boolean
  /** hora da simulação (0-23), para o "Claro de dia" */
  hour?: number
}

/** Tema que vale agora, depois de claro/escuro/automático e do "Claro de dia" (settings.claroDeDia). */
export function effectiveTema(s: Settings, o: ThemeOpts = {}): Tema {
  if (s.claroEscuro === 'claro') return 'simply'
  if (s.claroEscuro === 'auto' && o.prefersLight) return 'simply'
  if (s.claroDeDia === true && typeof o.hour === 'number' && o.hour >= 6 && o.hour < 18) return 'simply'
  return s.tema
}

/** Classes da raiz: "c t-<tema> a-<paleta> [compacto] [txt-g|txt-xg]" (sem o "c"). */
export function themeClasses(s: Settings, o: ThemeOpts = {}): string {
  const tema = effectiveTema(s, o)
  const cls = [`t-${tema}`, `a-${s.paleta}`]
  if (s.densidade === 'compacto') cls.push('compacto')
  if (s.texto === 'g') cls.push('txt-g')
  else if (s.texto === 'xg') cls.push('txt-xg')
  return cls.join(' ')
}

/** Estilo da raiz (só a cor livre, quando a paleta é "Sua cor"). */
export function themeStyle(s: Settings): Record<string, string> {
  return s.paleta === 'livre' && s.corLivre ? { '--pick': s.corLivre } : {}
}
