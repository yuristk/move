// Pequenos ajudantes de texto (português do Brasil falado): "pro Roger", "pra Ana", "o Roger", "a Jú".
import type { Genero, Person } from '@/lib/types'
import { generoDe } from '@/lib/pessoa'

/** Uma pessoa (o gênero vem da Person, src/lib/pessoa.ts) ou uma palavra ("trio", "grupo"). */
type Alguem = string | (Pick<Person, 'id' | 'nome'> & { genero?: Genero | null })
const nomeDe = (x: Alguem) => (typeof x === 'string' ? x : x.nome)

/** Pessoa: pelo gênero (Person.genero), nunca pelo nome. Palavra solta: pela terminação. */
export function feminino(x: Alguem) {
  if (typeof x !== 'string') return generoDe(x) === 'f'
  return /a$/.test(x.trim().toLowerCase())
}
/** "pro Roger" / "pra Ana" */
export const pro = (x: Alguem) => `${feminino(x) ? 'pra' : 'pro'} ${nomeDe(x)}`
/** "o Roger" / "a Ana" */
export const oa = (x: Alguem) => `${feminino(x) ? 'a' : 'o'} ${nomeDe(x)}`
/** "do Trio das 6h" / "da Caminhada com a Jú" */
export const doGrupo = (nome: string) => `${/^(caminhada|corrida|turma|galera|natação|academia)/i.test(nome) ? 'da' : 'do'} ${nome}`

export const TITULO_FOCO: Record<string, string> = {
  Pernas: 'Dia de perna',
  'Costas e braço': 'Treino de costas e braço',
  'Peito e ombro': 'Treino de peito e ombro',
  'Corpo todo': 'Treino de corpo todo',
  'Core e alongamento': 'Core e alongamento',
}
