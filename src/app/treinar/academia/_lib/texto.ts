// Pequenos ajudantes de texto (português do Brasil falado): "pro Roger", "pra Ana", "o Roger", "a Jú".
const FEMININOS = new Set(['jú', 'ju', 'bia', 'carol', 'thais', 'raquel', 'kelly', 'isabel', 'beatriz', 'raissa', 'raíssa', 'ester', 'ruth', 'iris', 'íris', 'nicole', 'agnes', 'ingrid', 'liz', 'lis'])

export function feminino(nome: string) {
  const n = nome.trim().toLowerCase()
  if (FEMININOS.has(n)) return true
  return /a$/.test(n) && !/(luca|joshua|nikita)$/.test(n)
}
/** "pro Roger" / "pra Ana" */
export const pro = (nome: string) => `${feminino(nome) ? 'pra' : 'pro'} ${nome}`
/** "o Roger" / "a Ana" */
export const oa = (nome: string) => `${feminino(nome) ? 'a' : 'o'} ${nome}`
/** "do Trio das 6h" / "da Caminhada com a Jú" */
export const doGrupo = (nome: string) => `${/^(caminhada|corrida|turma|galera|natação|academia)/i.test(nome) ? 'da' : 'do'} ${nome}`

export const TITULO_FOCO: Record<string, string> = {
  Pernas: 'Dia de perna',
  'Costas e braço': 'Treino de costas e braço',
  'Peito e ombro': 'Treino de peito e ombro',
  'Corpo todo': 'Treino de corpo todo',
  'Core e alongamento': 'Core e alongamento',
}
