// Regras do modo edição do Início (CEditarPainel): mover, tamanho, mostrar/esconder, adicionar.
// O rascunho é um HomeSlot[]: primeiro os visíveis na ordem, depois os escondidos.
import type { HomeSlot, Tamanho, WidgetId } from '@/lib/types'

export const clone = (s: HomeSlot[]) => s.map((x) => ({ ...x }))
export const visiveis = (s: HomeSlot[]) => s.filter((x) => x.visivel)
export const escondidos = (s: HomeSlot[]) => s.filter((x) => !x.visivel)

/** põe o widget na posição `alvo` entre os visíveis (contando sem ele). */
export function moverPara(s: HomeSlot[], id: WidgetId, alvo: number): HomeSlot[] {
  const item = s.find((x) => x.id === id)
  if (!item) return s
  const vis = visiveis(s).filter((x) => x.id !== id)
  const a = Math.max(0, Math.min(vis.length, alvo))
  vis.splice(a, 0, { ...item, visivel: true })
  return [...vis, ...escondidos(s).filter((x) => x.id !== id)]
}
export const posicao = (s: HomeSlot[], id: WidgetId) => visiveis(s).findIndex((x) => x.id === id)
export function moverUm(s: HomeSlot[], id: WidgetId, d: -1 | 1) {
  const i = posicao(s, id)
  if (i < 0) return s
  return moverPara(s, id, i + d)
}
export function tamanho(s: HomeSlot[], id: WidgetId, t: Tamanho) {
  return s.map((x) => (x.id === id ? { ...x, tamanho: t } : x))
}
/** esconder manda pro fim da lista (some do Início, continua aqui); mostrar volta pro fim dos visíveis */
export function visivel(s: HomeSlot[], id: WidgetId, v: boolean, noTopo = false) {
  const item = s.find((x) => x.id === id)
  if (!item) return s
  if (v) return moverPara(s, id, noTopo ? 0 : visiveis(s).filter((x) => x.id !== id).length)
  return [...visiveis(s).filter((x) => x.id !== id), { ...item, visivel: false }, ...escondidos(s).filter((x) => x.id !== id)]
}
export function adicionar(s: HomeSlot[], id: WidgetId, t: Tamanho = 'P') {
  if (s.some((x) => x.id === id)) return visivel(s, id, true)
  return [...visiveis(s), { id, tamanho: t, visivel: true }, ...escondidos(s)]
}
export const igual = (a: HomeSlot[], b: HomeSlot[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.tamanho === b[i].tamanho && x.visivel === b[i].visivel)

