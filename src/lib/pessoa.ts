// Como o app fala de uma pessoa: artigo, contrações e concordância pelo gênero (Person.genero).
// Use em vez de adivinhar pelo nome:
//   oNome(p) → "o Yuri" / "a Ana"      doNome(p) → "do Yuri" / "da Ana"     proNome(p) → "pro Yuri" / "pra Ana"
//   noNome(p) → "no Yuri" / "na Ana"   comNome(p) → "com o Yuri" / "com a Ana"
//   ele(p) → "ele" / "ela"             dele(p) → "dele" / "dela"            g(p, 'sozinho', 'sozinha')
//   gEu(db, 'pronto', 'pronta') → concorda com quem está com o celular
import type { DB, Genero, Person } from './types'

type Quem = Pick<Person, 'id' | 'nome'> & { genero?: Genero | null; apelido?: string } & Record<string, unknown>

/** Gênero de quem não tem o campo (estado salvo antes do campo existir). */
const GENERO_PADRAO: Record<string, Genero> = {
  yuri: 'm', roger: 'm', ana: 'f', ju: 'f', duda: 'f', marcos: 'm', lucas: 'm', bia: 'f', thais: 'f', diego: 'm', carol: 'f', rafa: 'm',
  priscila: 'f', wesley: 'm', jessica: 'f', bruno: 'm', leticia: 'f', caio: 'm', vanessa: 'f', renan: 'm', kelly: 'f', aline: 'f', joao: 'm', leo: 'm',
}

/** 'm' ou 'f'. Sem o campo: a lista do seed; depois, o nome terminado em "a" (Carla, Renata). */
export function generoDe(p: Quem | null | undefined): Genero {
  if (!p) return 'm'
  if (p.genero === 'f' || p.genero === 'm') return p.genero
  if (GENERO_PADRAO[p.id]) return GENERO_PADRAO[p.id]
  return /a$/i.test((p.nome ?? '').trim()) ? 'f' : 'm'
}

const fem = (p: Quem | null | undefined) => generoDe(p) === 'f'
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * O nome de uma pessoa nos textos do app ("o Yuri", "Roger, Ana e Jú"): sempre o `nome` do perfil, igual em
 * todas as telas. O apelido ("Como te chamam") fica pro "Fala, ..." de quem está com o celular.
 */
export const nomeCurto = (p: Quem | null | undefined) => (p ? p.nome : '')

/** Concordância: g(p, 'sozinho', 'sozinha'). */
export const g = (p: Quem | null | undefined, masc: string, femi: string) => (fem(p) ? femi : masc)
/** Concordância com quem está com o celular: gEu(db, 'pronto', 'pronta'). */
export function gEu(db: Pick<DB, 'people' | 'meId'>, masc: string, femi: string) {
  return g(db.people.find((p) => p.id === db.meId), masc, femi)
}

/** "o" / "a" */
export const art = (p: Quem | null | undefined) => g(p, 'o', 'a')
/** "do" / "da" */
export const deArt = (p: Quem | null | undefined) => g(p, 'do', 'da')
/** "no" / "na" */
export const emArt = (p: Quem | null | undefined) => g(p, 'no', 'na')
/** "pro" / "pra" */
export const praArt = (p: Quem | null | undefined) => g(p, 'pro', 'pra')
/** "pelo" / "pela" */
export const porArt = (p: Quem | null | undefined) => g(p, 'pelo', 'pela')
/** "ao" / "à" */
export const aArt = (p: Quem | null | undefined) => g(p, 'ao', 'à')
/** "ele" / "ela" */
export const ele = (p: Quem | null | undefined) => g(p, 'ele', 'ela')
/** "dele" / "dela" */
export const dele = (p: Quem | null | undefined) => g(p, 'dele', 'dela')
/** "um" / "uma" */
export const umArt = (p: Quem | null | undefined) => g(p, 'um', 'uma')

/** "o Yuri" / "a Ana" (Cap = "O Yuri" / "A Ana"). */
export const oNome = (p: Quem | null | undefined, maiuscula = false) => (p ? `${maiuscula ? cap(art(p)) : art(p)} ${nomeCurto(p)}` : '')
/** "do Yuri" / "da Ana" */
export const doNome = (p: Quem | null | undefined, maiuscula = false) => (p ? `${maiuscula ? cap(deArt(p)) : deArt(p)} ${nomeCurto(p)}` : '')
/** "no Yuri" / "na Ana" */
export const noNome = (p: Quem | null | undefined) => (p ? `${emArt(p)} ${nomeCurto(p)}` : '')
/** "pro Yuri" / "pra Ana" */
export const proNome = (p: Quem | null | undefined) => (p ? `${praArt(p)} ${nomeCurto(p)}` : '')
/** "pelo Yuri" / "pela Ana" */
export const peloNome = (p: Quem | null | undefined) => (p ? `${porArt(p)} ${nomeCurto(p)}` : '')
/** "ao Yuri" / "à Ana" */
export const aoNome = (p: Quem | null | undefined) => (p ? `${aArt(p)} ${nomeCurto(p)}` : '')
/** "com o Yuri" / "com a Ana" */
export const comNome = (p: Quem | null | undefined) => (p ? `com ${oNome(p)}` : '')

/** "Roger, Ana e Jú" (sem artigo). */
export function listaNomes(ps: (Quem | null | undefined)[]) {
  const n = ps.filter(Boolean).map((p) => nomeCurto(p))
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`
}
/** "o Roger e a Ana" (com artigo em cada um). */
export function listaComArtigo(ps: (Quem | null | undefined)[]) {
  const n = ps.filter(Boolean).map((p) => oNome(p))
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`
}
/** "do Roger e da Ana" */
export function listaDo(ps: (Quem | null | undefined)[]) {
  const n = ps.filter(Boolean).map((p) => doNome(p))
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`
}
/** Plural que concorda: "eles" (algum homem) ou "elas" (todas mulheres). */
export const eles = (ps: (Quem | null | undefined)[]) => (ps.filter(Boolean).every((p) => fem(p)) && ps.some(Boolean) ? 'elas' : 'eles')

// ─────────── Roger e Ana como nutricionistas ───────────
// As dicas, as receitas, a voz do treino e os encontros são sempre deles (identidade), em qualquer conta.
// O nome, a foto e o artigo vêm do estado (a Ana pode mudar o nome e a foto no perfil dela). Como no resto
// das telas, o nome é o `nome` da pessoa (o apelido fica pro "Fala, ...").
// Textos fixos das telas que citam os dois ("Roger e Ana são sócios") usam estes ajudantes, nunca o nome escrito.
export const NUTRIS = ['roger', 'ana'] as const
const NUTRI_RESERVA: Record<string, Quem> = { roger: { id: 'roger', nome: 'Roger', genero: 'm', foto: '/fotos/av8.jpg' }, ana: { id: 'ana', nome: 'Ana', genero: 'f', foto: '/fotos/ana.jpg' } }
/** As pessoas dos nutricionistas no estado, na ordem pedida (padrão: Roger, Ana). */
export function nutris(db: Pick<DB, 'people'>, ordem: readonly string[] = NUTRIS): Quem[] {
  return ordem.map((id) => (db.people.find((p) => p.id === id) as Quem | undefined) ?? NUTRI_RESERVA[id]).filter(Boolean)
}
/** Um dos nutricionistas (com reserva, se o estado não tiver a pessoa). */
export const nutri = (db: Pick<DB, 'people'>, id: string): Quem => nutris(db, [id])[0] ?? { id, nome: id, genero: 'm' }
/** Foto de um nutricionista. */
export const fotoNutri = (db: Pick<DB, 'people'>, id: string) => String(nutri(db, id).foto ?? NUTRI_RESERVA[id]?.foto ?? '')
const juntarE = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`)
/** "sem Roger e sem Ana" */
export const semNutris = (db: Pick<DB, 'people'>, ordem?: readonly string[]) => nutris(db, ordem).map((p) => `sem ${p.nome}`).join(' e ')
/** "Roger e Ana" */
export const nomesNutris = (db: Pick<DB, 'people'>, ordem?: readonly string[]) => juntarE(nutris(db, ordem).map((p) => p.nome))
/** "o Roger e a Ana" (Cap = "O Roger e a Ana") */
export const osNutris = (db: Pick<DB, 'people'>, maiuscula = false, ordem?: readonly string[]) => {
  const s = juntarE(nutris(db, ordem).map((p) => `${art(p)} ${p.nome}`))
  return maiuscula ? cap(s) : s
}
/** "do Roger e da Ana" (Cap = "Do Roger e da Ana") */
export const dosNutris = (db: Pick<DB, 'people'>, maiuscula = false, ordem?: readonly string[]) => {
  const s = juntarE(nutris(db, ordem).map((p) => `${deArt(p)} ${p.nome}`))
  return maiuscula ? cap(s) : s
}
/** "do Roger ou da Ana" */
export const doUmNutri = (db: Pick<DB, 'people'>, maiuscula = false, ordem?: readonly string[]) => {
  const s = nutris(db, ordem).map((p) => `${deArt(p)} ${p.nome}`).join(' ou ')
  return maiuscula ? cap(s) : s
}
/** "Roger ou Ana" / "Ana ou Roger" */
export const umNutri = (db: Pick<DB, 'people'>, ordem?: readonly string[]) => nutris(db, ordem).map((p) => p.nome).join(' ou ')
/** "da Ana" / "do Roger" (nome do estado) */
export const doNutri = (db: Pick<DB, 'people'>, id: string) => { const p = nutri(db, id); return `${deArt(p)} ${p.nome}` }
