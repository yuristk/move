// Apresentação da receita: quantidades por extenso ("1 e meio", "1 pequena", "6 unidades"),
// o negrito do começo de cada passo e os ingredientes marcados (separados) de quem está cozinhando.
// As porções e as trocas vêm do seletor receitaEscalada (src/lib/selectors.ts).
import type { DB, Ingrediente } from '@/lib/types'

/** Unidades que são adjetivo (não dá pra ter "meia pequena"): arredonda pra inteiro. */
const ADJETIVO = ['pequena', 'pequeno', 'média', 'médio', 'grande']
const PLURAL: Record<string, string> = { unidade: 'unidades', colher: 'colheres', fatia: 'fatias', punhado: 'punhados', pote: 'potes', prato: 'pratos', 'pacote de 100 g': 'pacotes de 100 g', pequena: 'pequenas', pequeno: 'pequenos', média: 'médias', médio: 'médios', grande: 'grandes' }
const SINGULAR: Record<string, string> = Object.fromEntries(Object.entries(PLURAL).map(([s, p]) => [p, s]))

/** A quantidade é medida (número com unidade) e usa algarismos tabulares? "1 pequena" e "a gosto" não. */
export function ehMedida(i: Ingrediente) {
  return !i.texto && !ADJETIVO.includes(i.unidade) && !ADJETIVO.includes(SINGULAR[i.unidade] ?? '')
}

export function quantidade(i: Ingrediente, fator: number): string {
  if (i.texto) return i.texto
  const bruto = i.qtd * fator
  if (ADJETIVO.includes(i.unidade) || ADJETIVO.includes(SINGULAR[i.unidade] ?? '')) {
    const n = Math.max(1, Math.floor(bruto + 0.25))
    const base = SINGULAR[i.unidade] ?? i.unidade
    return `${n} ${n > 1 ? (PLURAL[base] ?? base) : base}`
  }
  const v = Math.max(0.5, Math.round(bruto * 2) / 2)
  const inteiro = Math.floor(v)
  const meio = v % 1 !== 0
  const semUnidade = !i.unidade
  const num = meio ? (inteiro ? `${inteiro} e ${semUnidade ? 'meio' : '½'}` : semUnidade ? 'meio' : '½') : String(v)
  if (semUnidade) return num
  let u = i.unidade
  if (v < 2 && SINGULAR[u]) u = SINGULAR[u]
  if (v >= 2 && PLURAL[u]) u = PLURAL[u]
  return `${num} ${u}`
}

const PARADAS = new Set(['com', 'e', 'ou', 'até', 'por', 'no', 'na', 'sem', 'só', 'pra', 'untada'])
/** Divide o passo em [negrito, resto, mudo]: o começo (até o 1º conector), o resto da 1ª frase e as outras frases. */
export function partesDoPasso(p: string): [string, string, string] {
  const frases = p.split(/(?<=[.!?])\s+/)
  const primeira = frases[0]
  const resto = frases.slice(1).join(' ')
  const palavras = primeira.split(' ')
  let n = 0
  for (let i = 0; i < palavras.length && i < 5; i++) {
    const w = palavras[i].toLowerCase().replace(/[.,!?]/g, '')
    if (i > 0 && PARADAS.has(w)) break
    n = i + 1
    if (/[,.!?]$/.test(palavras[i])) break
  }
  const forte = palavras.slice(0, n).join(' ')
  const meio = palavras.slice(n).join(' ')
  return [forte, meio ? ` ${meio}` : '', resto]
}

/** Ingredientes já separados (marcados) de cada receita, guardados no aparelho. */
export function marcados(db: DB, id: string): string[] {
  const x = db.settings['receitasMarcadas'] as Record<string, string[]> | undefined
  return x && Array.isArray(x[id]) ? x[id] : []
}
export function alternarMarcado(d: DB, id: string, nome: string) {
  const todos = { ...((d.settings['receitasMarcadas'] as Record<string, string[]> | undefined) ?? {}) }
  const lista = new Set(todos[id] ?? [])
  if (lista.has(nome)) lista.delete(nome)
  else lista.add(nome)
  todos[id] = [...lista]
  d.settings['receitasMarcadas'] = todos
}
export function limparMarcados(d: DB, id: string) {
  const todos = { ...((d.settings['receitasMarcadas'] as Record<string, string[]> | undefined) ?? {}) }
  delete todos[id]
  d.settings['receitasMarcadas'] = todos
}

/** O próximo prêmio grátis com nome curto: "★ Reta Final: Turbo 24 h e medalha". */
export function premioCurto(rotulo: string, nome: string): { rotulo: string; nome: string } {
  let r = rotulo
  let n = nome
  const kit = n.match(/^Kit ([^:]+):\s*(.*)$/)
  if (kit) {
    r = kit[1]
    n = kit[2]
  } else {
    const dois = n.match(/^([^:]+):\s*(.*)$/)
    if (dois && dois[1].toLowerCase().startsWith(rotulo.toLowerCase())) {
      r = dois[1]
      n = dois[2].split(',')[0]
    }
  }
  n = n
    .replace(/ \+ /g, ' e ')
    .replace(/(medalha) "[^"]*"/i, '$1')
    .replace(/ \(\d+\/\d+[^)]*\)/, '')
    .replace(/(\d) h\b/, '$1 h')
  if (n.toLowerCase().startsWith(r.toLowerCase())) return { rotulo: '', nome: n }
  return { rotulo: r, nome: n }
}
