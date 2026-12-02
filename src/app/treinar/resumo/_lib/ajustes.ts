// O que aparece no resumo do treino (folha "Escolher o que aparece no resumo").
// Fica em db.settings.resumoTreino (campo extra dos ajustes).
import type { Settings } from '@/lib/types'

export type NumeroResumo = 'distancia' | 'tempo' | 'ritmo' | 'duracao' | 'passos' | 'subida' | 'metros'
export type BlocoResumo = 'mapa' | 'parciais' | 'juntos' | 'comoFoi' | 'cartao' | 'dica'
export interface AjustesResumo {
  numeros: NumeroResumo[]
  blocos: Record<BlocoResumo, boolean>
}
export const RESUMO_PADRAO: AjustesResumo = {
  numeros: ['distancia', 'tempo', 'ritmo'],
  blocos: { mapa: true, parciais: true, juntos: true, comoFoi: true, cartao: true, dica: true },
}
export const NUMEROS: { id: NumeroResumo; nome: string }[] = [
  { id: 'distancia', nome: 'Distância' },
  { id: 'tempo', nome: 'Tempo' },
  { id: 'ritmo', nome: 'Ritmo médio' },
  { id: 'duracao', nome: 'Duração total' },
  { id: 'passos', nome: 'Passos' },
  { id: 'subida', nome: 'Subida' },
  { id: 'metros', nome: 'Metros (natação)' },
]
export const BLOCOS: { id: BlocoResumo; nome: string; texto: string }[] = [
  { id: 'mapa', nome: 'Mapa da rota', texto: 'Só o grupo vê' },
  { id: 'parciais', nome: 'Parciais por km', texto: 'Ritmo de cada km' },
  { id: 'juntos', nome: 'Quem treinou junto', texto: 'Presença em destaque, sem ranking' },
  { id: 'comoFoi', nome: 'Como foi pra você', texto: 'Esforço e anotação, só você vê' },
  { id: 'cartao', nome: 'Cartão pra postar', texto: 'O atalho pro story' },
  // a folha mostra os nomes atuais (doUmNutri: "Do Roger ou da Ana", com o nome do perfil)
  { id: 'dica', nome: 'Dica depois do treino', texto: 'De um dos nutricionistas' },
]

export function ajustesResumo(s: Settings): AjustesResumo {
  const a = s.resumoTreino as Partial<AjustesResumo> | undefined
  return { numeros: a?.numeros?.length ? a.numeros : RESUMO_PADRAO.numeros, blocos: { ...RESUMO_PADRAO.blocos, ...(a?.blocos ?? {}) } }
}
