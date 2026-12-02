// O mundo de cada conta (Yuri, Roger e Ana): o mesmo app completo do seed, com a pessoa da conta no centro.
//
// mundoDe('yuri') é o seed de sempre. mundoDe('roger') e mundoDe('ana') trocam os PAPÉIS do Yuri e da conta
// no estado inteiro (trocar): quem está com o celular passa a ser a conta, com todo o histórico, prêmios,
// ajustes e momentos da demonstração; o Yuri vira o colega do Trio no lugar dela. A IDENTIDADE segue a
// pessoa real (nome, foto, capa, bio, bairro, nutricionista e sócio, CRN, gênero...): o id 'roger' é sempre
// o Roger de verdade. O que é dele como nutricionista (dicas, receitas, voz do treino, anfitrião dos
// encontros) não troca. Os textos do seed que citam as duas pessoas trocam os nomes com artigo e
// concordância ("do Yuri" ↔ "da Ana", "o Yuri" ↔ "a Ana", "pro" ↔ "pra"...).
//
// trocar(db, a, b) é a sua própria inversa: o /demo leva o estado de uma conta ao mundo do Yuri, roda os
// passos dos momentos (src/data/momentos.ts) e volta.
import type { DB, Genero, Person, PersonaId } from '@/lib/types'
import { PEOPLE } from './pessoas'
import { seedDB } from './seed'

export type ContaId = 'yuri' | 'roger' | 'ana'
export const CONTA_IDS: ContaId[] = ['yuri', 'roger', 'ana']
export const ehConta = (x: unknown): x is ContaId => x === 'yuri' || x === 'roger' || x === 'ana'

// ───────────────────────────── identidade ─────────────────────────────
/** Atributos que seguem a pessoa real (o resto da Person é atividade e segue o papel). */
export const IDENTIDADE = ['nome', 'sobrenome', 'apelido', 'foto', 'capa', 'bio', 'bairro', 'cidade', 'nascimento', 'crn', 'socio', 'genero'] as const

/** O perfil público de uma conta (tabela perfis do Supabase; no aparelho, 'tb3-perfis'). */
export interface Perfil {
  nome: string
  sobrenome?: string | null
  apelido?: string | null
  foto: string
  capa: string
  bio: string
  bairro: string
  cidade: string
  genero: Genero
}
export const PERFIL_CAMPOS = ['nome', 'sobrenome', 'apelido', 'foto', 'capa', 'bio', 'bairro', 'cidade', 'genero'] as const

/** Perfil (identidade pública) de uma pessoa do mundo. */
export function perfilDe(p: Person): Perfil {
  return {
    nome: p.nome,
    sobrenome: p.sobrenome ?? null,
    apelido: p.apelido ?? null,
    foto: p.foto,
    capa: p.capa,
    bio: p.bio ?? '',
    bairro: p.bairro,
    cidade: p.cidade,
    genero: p.genero === 'f' ? 'f' : 'm',
  }
}

const vazio = (v: unknown) => v === undefined || v === null || v === ''

/** Põe um perfil numa pessoa. Devolve true se mudou alguma coisa. */
export function aplicarPerfil(p: Person, perfil: Partial<Perfil> | null | undefined): boolean {
  if (!perfil) return false
  let mudou = false
  for (const k of PERFIL_CAMPOS) {
    if (!(k in perfil)) continue
    let v = perfil[k] as unknown
    if (k === 'nome' || k === 'foto' || k === 'capa' || k === 'bairro' || k === 'cidade') {
      if (typeof v !== 'string' || !v.trim()) continue // sem nome/foto o perfil não vale
    }
    if (k === 'genero' && v !== 'm' && v !== 'f') continue
    if ((k === 'sobrenome' || k === 'apelido') && vazio(v)) v = undefined
    if (k === 'bio' && vazio(v)) v = ''
    if ((p as Record<string, unknown>)[k] !== v) {
      if (v === undefined) delete (p as Record<string, unknown>)[k]
      else (p as Record<string, unknown>)[k] = v
      mudou = true
    }
  }
  return mudou
}

/**
 * Aplica os perfis das contas nas pessoas do mundo (o perfil real dos colegas).
 * `pular`: a conta de quem está com o celular (a identidade dela vem do próprio estado).
 * Se o nome mudou, os textos do estado que citam a pessoa passam a usar o nome novo.
 */
export function aplicarPerfis(db: DB, perfis: Partial<Record<string, Partial<Perfil>>>, pular?: string | null): boolean {
  let mudou = false
  for (const [conta, perfil] of Object.entries(perfis)) {
    if (!ehConta(conta) || conta === pular || !perfil) continue
    const p = db.people.find((x) => x.id === conta)
    if (!p) continue
    const antes = { nome: p.nome, genero: generoDaPessoa(p) }
    if (aplicarPerfil(p, perfil)) {
      mudou = true
      if (p.nome !== antes.nome || generoDaPessoa(p) !== antes.genero) renomearNosTextos(db, [antes.nome, nomeDoSeed(conta)], p.nome, { de: antes.genero, para: generoDaPessoa(p) })
    }
  }
  return mudou
}

/** Copia a identidade (o perfil editado, o nascimento...) das contas de um mundo pro outro, pelo id. */
export function preservarIdentidades(de: Pick<DB, 'people'>, para: DB) {
  for (const id of CONTA_IDS) {
    const a = de.people.find((p) => p.id === id)
    const b = para.people.find((p) => p.id === id)
    if (!a || !b) continue
    for (const k of IDENTIDADE) {
      const v = (a as Record<string, unknown>)[k]
      if (v === undefined) delete (b as Record<string, unknown>)[k]
      else (b as Record<string, unknown>)[k] = v
    }
  }
  normalizarPapeis(para)
  nomesAtuaisNosTextos(para)
}

// ───────────────────────────── o perfil editado e a personalização ─────────────────────────────
/** Da pessoa (além da identidade): o que a pessoa escolheu no perfil. Fica ao reiniciar e ao trocar de momento. */
const PERFIL_PESSOA = ['modalidades', 'metaSemana', 'quemVeVitrine'] as const
/** Dos ajustes: a meta da semana e a privacidade. Ficam ao reiniciar e ao trocar de momento. */
const PERFIL_AJUSTES = ['metaSemana', 'metaSemanaProxima', 'privacidade'] as const
/** A vitrine (o que é ganho no passe só fica se a pessoa já tem no momento de destino). */
const VITRINE = ['numerosVitrine', 'vitrineExtras', 'titulo', 'moldura', 'figurinhasDestaque'] as const
/** A personalização dos ajustes: fica ao trocar de momento (o "Reiniciar a demonstração" volta ao começo). */
const AJUSTES_PERSONALIZACAO = ['telaTreino', 'cronometro', 'notificacoes', 'sons', 'vibracao', 'mostrarNoPodio', 'dicas', 'feed', 'pouparBateria', 'poucoDado', 'ocultarPreviasPremium', 'lembreteRotina', 'resumoTreino', 'gruposFixados', 'avisosPorGrupo'] as const

const copia = <T,>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T))

/**
 * Leva o perfil editado (e, ao trocar de momento, a personalização) de quem está com o celular de um estado
 * pro outro. Só vale na mesma persona (o mesmo "eu").
 * - 'reiniciar': o que se escolhe no perfil (modalidades, meta da semana, quem vê a vitrine, privacidade);
 * - 'momento': isso, a vitrine (moldura, figurinhas, título e números) e os ajustes (tela de treino, avisos,
 *   sons, dicas, feed, lembrete...). O visual (tema, cores, ícone, Início, barra) o /demo já mantém.
 */
export function preservarPerfil(de: Pick<DB, 'people' | 'settings' | 'meId'>, para: DB, quando: 'reiniciar' | 'momento') {
  if (de.meId !== para.meId) return
  const a = de.people.find((p) => p.id === de.meId) as Record<string, unknown> | undefined
  const b = para.people.find((p) => p.id === para.meId) as Record<string, unknown> | undefined
  const sa = de.settings as Record<string, unknown>
  const sb = para.settings as Record<string, unknown>
  if (a && b) for (const k of PERFIL_PESSOA) if (a[k] !== undefined) b[k] = copia(a[k])
  for (const k of PERFIL_AJUSTES) if (sa[k] !== undefined) sb[k] = copia(sa[k])
  if (quando !== 'momento') return
  for (const k of AJUSTES_PERSONALIZACAO) if (sa[k] !== undefined) sb[k] = copia(sa[k])
  if (!a || !b) return
  const inv = para.inventory
  const figurinhas = new Set(para.userStickers.filter((u) => u.personId === para.meId).map((u) => u.stickerId))
  for (const k of VITRINE) {
    const v = a[k]
    if (v === undefined) continue
    if (k === 'titulo' && v !== null && !inv.titulos.includes(v as string)) continue
    if (k === 'moldura' && v !== null && !inv.molduras.includes(v as string)) continue
    if (k === 'figurinhasDestaque') {
      const ok = (v as string[]).filter((id) => figurinhas.has(id))
      if (ok.length) b[k] = ok
      continue
    }
    b[k] = copia(v)
  }
}

// ───────────────────────────── nome editado nos textos ─────────────────────────────
/** O nome de uma conta no seed ("Ana"). */
export const nomeDoSeed = (id: string) => PEOPLE.find((p) => p.id === id)?.nome ?? ''

/** Coleções com texto livre que pode citar as pessoas (avisos, posts, recados, legendas, comentários...). */
function colecoesDeTexto(db: DB) {
  return Object.keys(db).filter((k) => !IGUAIS.has(k))
}

/**
 * Troca, nos textos livres do estado, os nomes antigos de uma pessoa pelo atual ("Ana" → "Ana Clara"): os
 * avisos e posts do seed citam os colegas pelo nome. Não mexe em ids, caminhos de foto nem nos campos de
 * identidade das pessoas. Se o nome novo começa com o antigo ("Ana Clara"), o que já está trocado fica.
 * `genero`: se mudou, o artigo antes do nome acompanha ("do Roger" → "da Rogéria").
 */
export function renomearNosTextos(db: DB, antigos: (string | null | undefined)[], novo: string, genero?: { de: Genero; para: Genero }): boolean {
  const mudaGenero = !!genero && genero.de !== genero.para
  const velhos = [...new Set(antigos.filter((x): x is string => !!x && (x !== novo || mudaGenero) && x.length >= 2 && /^\p{Lu}/u.test(x)))].sort((x, y) => y.length - x.length)
  if (mudaGenero && novo && !velhos.includes(novo)) velhos.push(novo)
  if (!velhos.length || !novo) return false
  const res = velhos.map((v) => {
    const resto = v !== novo && novo.startsWith(v) ? novo.slice(v.length) : ''
    const nome = `${escapar(v)}(?![\\p{L}\\p{N}])${resto ? `(?!${escapar(resto)}(?![\\p{L}\\p{N}]))` : ''}`
    // com troca de gênero, pega o artigo junto; o próprio nome novo só muda se vier com artigo
    const art = mudaGenero ? `(?:(${ARTIGO_RE})(\\s+))${v === novo ? '' : '?'}` : '()()'
    return { v, re: new RegExp(`(?<![\\p{L}\\p{N}])${art}${nome}`, 'gu') }
  })
  let mudou = false
  const troca = (s: string) => {
    if (s.startsWith('data:') || s.startsWith('/') || /^https?:/.test(s)) return s
    let t = s
    for (const { v, re } of res) {
      if (!t.includes(v)) continue
      t = t.replace(re, (_m, a: string | undefined, esp: string | undefined) => (a && genero ? `${trocaArtigo(a, genero.de, genero.para)}${esp}${novo}` : `${a ?? ''}${esp ?? ''}${novo}`))
    }
    if (t !== s) mudou = true
    return t
  }
  // ids, caminhos e o que a própria pessoa escreveu no perfil (bio, bairro...) não mudam
  const PULAR = new Set(['id', 'nome', 'sobrenome', 'apelido', 'foto', 'capa', 'selfie', 'href', 'bio', 'bairro', 'cidade', 'crn'])
  const andar = (o: Record<string, unknown> | unknown[]) => {
    const ents: [string | number, unknown][] = Array.isArray(o) ? o.map((v, i) => [i, v]) : Object.entries(o)
    for (const [k, v] of ents) {
      if (typeof k === 'string' && (PULAR.has(k) || /Ids?$/.test(k))) continue
      if (typeof v === 'string') {
        const t = troca(v)
        if (t !== v) (o as Record<string | number, unknown>)[k] = t
      } else if (v && typeof v === 'object') andar(v as Record<string, unknown>)
    }
  }
  for (const c of colecoesDeTexto(db)) {
    const v = (db as unknown as Record<string, unknown>)[c]
    if (v && typeof v === 'object') andar(v as Record<string, unknown>)
  }
  return mudou
}

/** Depois de montar um mundo do seed (ou rodar os passos de um momento): os textos com o nome atual das contas. */
export function nomesAtuaisNosTextos(db: DB) {
  for (const id of CONTA_IDS) {
    const p = db.people.find((x) => x.id === id)
    const seed = PEOPLE.find((x) => x.id === id)
    if (p && seed && p.nome && (p.nome !== seed.nome || generoDaPessoa(p) !== generoDaPessoa(seed))) renomearNosTextos(db, [seed.nome], p.nome, { de: generoDaPessoa(seed), para: generoDaPessoa(p) })
  }
}

/** 'm' ou 'f' (sem o campo: 'm'). */
export const generoDaPessoa = (p: Pick<Person, 'genero'>): Genero => (p.genero === 'f' ? 'f' : 'm')

/** papel: 'nutricionista' segue a pessoa real; 'usuario' é só quem está com o celular; quem era usuário vira amigo. */
export function normalizarPapeis(db: DB) {
  for (const p of db.people) {
    if (p.crn) p.papel = 'nutricionista'
    else if (p.id === db.meId) p.papel = 'usuario'
    else if (p.papel === 'usuario') p.papel = 'amigo'
  }
}

// ───────────────────────────── textos ─────────────────────────────
const ARTIGOS_M = ['o', 'do', 'no', 'ao', 'pelo', 'pro']
const ARTIGOS_F = ['a', 'da', 'na', 'à', 'pela', 'pra']
const ARTIGO_RE = [...ARTIGOS_M, ...ARTIGOS_F].map((a) => `${a}|${a.charAt(0).toUpperCase()}${a.slice(1)}`).join('|')

function trocaArtigo(art: string, de: Genero, para: Genero) {
  if (de === para) return art
  const min = art.toLowerCase()
  const i = (de === 'm' ? ARTIGOS_M : ARTIGOS_F).indexOf(min)
  if (i < 0) return art
  const novo = (para === 'm' ? ARTIGOS_M : ARTIGOS_F)[i]
  return art.charAt(0) === min.charAt(0) ? novo : novo.charAt(0).toUpperCase() + novo.slice(1)
}

/**
 * Textos do seed (e dos passos da demonstração) que citam as duas pessoas e que a troca genérica de nomes
 * não acerta: concordância com quem está com o celular e falas sobre os anfitriões (identidade).
 * Cada par vale nos dois sentidos [texto no mundo do Yuri, texto no mundo da conta].
 */
const SOB_MEDIDA: Record<string, [string, string][]> = {
  'yuri|ana': [
    ['Caminhada sozinho', 'Caminhada sozinha'],
    ['Tamo junto, parceiro!', 'Tamo junto, parceira!'],
    ['“Tamo junto, parceiro!” · quarta', '“Tamo junto, parceira!” · quarta'],
    ['Mega 2 · domingo, 7h, com Roger e Ana', 'Mega 2 · domingo, 7h, com o Roger'],
    ['Domingo, 7h, com Roger e Ana', 'Domingo, 7h, com o Roger'],
    // a dica é da Ana nutricionista (identidade): não troca
    ['Ana · orientação geral, não substitui consulta.', 'Ana · orientação geral, não substitui consulta.'],
  ],
  'yuri|roger': [
    ['Mega 2 · domingo, 7h, com Roger e Ana', 'Mega 2 · domingo, 7h, com a Ana'],
    ['Domingo, 7h, com Roger e Ana', 'Domingo, 7h, com a Ana'],
    ['Roger · orientação geral, não substitui consulta.', 'Roger · orientação geral, não substitui consulta.'],
  ],
}

/** Conteúdo fixo que fala com quem lê ("você chega cansado"): concorda com quem está com o celular. */
const LEITORA: [string, string][] = [['quando você chega cansado.', 'quando você chega cansada.']]

interface Nomeado {
  id: string
  nomes: string[] // nomes que aparecem nos textos (o do seed e o atual)
  genero: Genero
}

function escapar(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Troca os nomes de A e B num texto livre, ajustando artigo e contração ("do Yuri" ↔ "da Ana"). */
export function trocarNomes(texto: string, A: Nomeado, B: Nomeado): string {
  const pares = new Map<string, { para: string; de: Genero; dest: Genero }>()
  // o nome atual (perfil editado) de um vai pro nome atual do outro; o do seed também vai pro atual. Assim a troca
  // continua sendo a própria inversa quando só um dos dois mudou de nome ("Yuri Santos" ↔ "Ana" ↔ "Yuri Santos").
  const atualA = A.nomes[A.nomes.length - 1]
  const atualB = B.nomes[B.nomes.length - 1]
  const por = (de: string | undefined, para: string | undefined, gDe: Genero, gPara: Genero) => {
    if (de && para && de.length >= 2 && para.length >= 2 && !pares.has(de)) pares.set(de, { para, de: gDe, dest: gPara })
  }
  por(atualA, atualB, A.genero, B.genero)
  por(atualB, atualA, B.genero, A.genero)
  for (const n of A.nomes) por(n, atualB, A.genero, B.genero)
  for (const n of B.nomes) por(n, atualA, B.genero, A.genero)
  if (!pares.size) return texto
  const nomes = [...pares.keys()].sort((x, y) => y.length - x.length).map(escapar)
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:(${ARTIGO_RE})(\\s+))?(${nomes.join('|')})(?![\\p{L}\\p{N}])`, 'gu')
  return texto.replace(re, (_m, art: string | undefined, esp: string | undefined, nome: string) => {
    const t = pares.get(nome)!
    return art ? `${trocaArtigo(art, t.de, t.dest)}${esp}${t.para}` : t.para
  })
}

// ───────────────────────────── a troca ─────────────────────────────
/** Coleções de catálogo: iguais em todos os mundos. */
const IGUAIS = new Set(['seasons', 'passLevels', 'stickers', 'themes', 'palettes', 'icons', 'titles', 'frames', 'homeWidgets', 'homeLayouts', 'cardTemplates', 'cardBackgrounds', 'cardStickers', 'patentes', 'xpRules', 'places', 'version', 'persona', 'clock', 'meta'])

function nomeado(db: DB, id: string): Nomeado {
  const atual = db.people.find((p) => p.id === id)
  const seed = PEOPLE.find((p) => p.id === id)
  const nomes: string[] = []
  for (const n of [seed?.nome, atual?.nome]) if (n && /^\p{Lu}/u.test(n) && !nomes.includes(n)) nomes.push(n)
  return { id, nomes, genero: (atual?.genero ?? seed?.genero) === 'f' ? 'f' : 'm' }
}

/**
 * Troca os papéis de `a` e `b` no estado inteiro (devolve um estado novo; o de entrada não muda).
 * É a própria inversa: trocar(trocar(db, a, b), a, b) volta ao mesmo estado.
 */
export function trocar(db: DB, a: string, b: string): DB {
  if (a === b) return JSON.parse(JSON.stringify(db)) as DB
  const A = nomeado(db, a)
  const B = nomeado(db, b)
  const tokRe = new RegExp(`(?<![a-z0-9])(${escapar(a)}|${escapar(b)})(?![a-z0-9])`, 'g')
  const chave = [a, b].sort((x, y) => (x === 'yuri' ? -1 : y === 'yuri' ? 1 : x.localeCompare(y))).join('|')
  const sob = new Map<string, string>()
  for (const [x, y] of SOB_MEDIDA[chave] ?? []) {
    sob.set(x, y)
    sob.set(y, x)
  }
  const pa = db.people.find((p) => p.id === a)
  const pb = db.people.find((p) => p.id === b)
  const seedA = PEOPLE.find((p) => p.id === a)
  const seedB = PEOPLE.find((p) => p.id === b)
  // selfies dos registros da surpresa: o rosto segue a pessoa
  const fotos = new Map<string, string>()
  for (const [x, y] of [
    [seedA?.foto, seedB?.foto],
    [pa?.foto, pb?.foto],
  ]) {
    if (x && y && x !== y) {
      if (!fotos.has(x)) fotos.set(x, y)
      if (!fotos.has(y)) fotos.set(y, x)
    }
  }

  // nome editado (perfil): os textos sob medida são do seed, então compara com os nomes do seed e devolve com os atuais
  const renomeados = CONTA_IDS.map((x) => ({ seed: nomeDoSeed(x), atual: db.people.find((p) => p.id === x)?.nome ?? '' })).filter((x) => x.seed && x.atual && x.atual !== x.seed)
  const paraSeed = (s: string) => renomeados.reduce((t, x) => t.split(x.atual).join(x.seed), s)
  const doSeed = (s: string) => renomeados.reduce((t, x) => t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapar(x.seed)}(?![\\p{L}\\p{N}])`, 'gu'), x.atual), s)

  const id = (s: string) => (s === a ? b : s === b ? a : s.replace(tokRe, (t) => (t === a ? b : a)))
  const str = (s: string, k?: string): string => {
    if (s.startsWith('data:')) return s
    if (k === 'selfie') return fotos.get(s) ?? s
    if (s.startsWith('/fotos/')) return s
    if (sob.has(s)) return sob.get(s)!
    if (renomeados.length) {
      const n = paraSeed(s)
      if (n !== s && sob.has(n)) return doSeed(sob.get(n)!)
    }
    const semEspaco = !/\s/.test(s)
    let t = semEspaco ? id(s) : s
    if (/\p{Lu}/u.test(t)) t = trocarNomes(t, A, B)
    return t
  }
  const mapa = (v: unknown, k?: string): unknown => {
    if (typeof v === 'string') return str(v, k)
    if (Array.isArray(v)) return v.map((x) => mapa(x, k))
    if (v && typeof v === 'object') {
      const o: Record<string, unknown> = {}
      for (const [kk, vv] of Object.entries(v as Record<string, unknown>)) o[id(kk)] = mapa(vv, kk)
      return o
    }
    return v
  }

  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(db)) {
    if (IGUAIS.has(k)) out[k] = JSON.parse(JSON.stringify(v ?? null))
    else if (k === 'tips') out[k] = (v as DB['tips']).map((t) => ({ ...JSON.parse(JSON.stringify(t)), viramIds: (t.viramIds ?? []).map(id) }))
    else if (k === 'recipes') out[k] = (v as DB['recipes']).map((r) => ({ ...JSON.parse(JSON.stringify(r)), fizeramIds: (r.fizeramIds ?? []).map(id) }))
    else if (k === 'events') out[k] = (v as DB['events']).map((e) => ({ ...JSON.parse(JSON.stringify(e)), inscritosIds: (e.inscritosIds ?? []).map(id) }))
    else if (k === 'professionals')
      out[k] = (v as DB['professionals']).map((p) => ({ ...JSON.parse(JSON.stringify(p)), avaliacoesLista: (p.avaliacoesLista ?? []).map((x) => ({ ...x, personId: id(x.personId) })) }))
    else out[k] = mapa(v, k)
  }
  const novo = out as unknown as DB

  // o que é do nutricionista (identidade) não troca: a voz do treino, de quem são as dicas, a voz da sessão
  novo.sessions.forEach((s, i) => {
    s.vozAviso = db.sessions[i]?.vozAviso ?? s.vozAviso
  })
  if (db.settings?.telaTreino && novo.settings?.telaTreino) novo.settings.telaTreino.voz = db.settings.telaTreino.voz
  if (db.settings?.dicas && novo.settings?.dicas) novo.settings.dicas.deQuem = db.settings.dicas.deQuem

  // a identidade segue a pessoa real (o id): cada uma das duas fica com a identidade que tinha no estado de entrada
  for (const [pid, orig] of [
    [a, pa],
    [b, pb],
  ] as const) {
    const alvo = novo.people.find((p) => p.id === pid)
    if (!alvo || !orig) continue
    for (const k of [...IDENTIDADE, 'papel'] as const) {
      const v = (orig as Record<string, unknown>)[k]
      if (v === undefined) delete (alvo as Record<string, unknown>)[k]
      else (alvo as Record<string, unknown>)[k] = JSON.parse(JSON.stringify(v))
    }
  }
  normalizarPapeis(novo)
  return novo
}

/** Conteúdo fixo que fala com quem lê, no gênero de quem está com o celular. */
export function ajustarLeitor(db: DB) {
  const eu = db.people.find((p) => p.id === db.meId)
  const fem = eu?.genero === 'f'
  for (const r of db.recipes) {
    for (const [m, f] of LEITORA) {
      if (fem && r.porQue.includes(m)) r.porQue = r.porQue.replace(m, f)
      if (!fem && r.porQue.includes(f)) r.porQue = r.porQue.replace(f, m)
    }
  }
}

/**
 * O mundo de uma conta numa persona:
 * - 'yuri' (a persona ativa): o seed do Yuri, com a conta no centro (papéis trocados se não for o Yuri);
 * - 'iniciante': o mundo do Léo (igual pra todas as contas; o estado fica separado por conta).
 * Sem conta (visitante): o mundo do Yuri de sempre.
 */
export function mundoDe(conta: ContaId | null | undefined, persona: PersonaId = 'yuri'): DB {
  const base = seedDB(persona)
  let db = base
  if (persona === 'yuri' && conta && conta !== 'yuri') db = trocar(base, 'yuri', conta)
  if (conta) db.meta = { ...db.meta, conta }
  normalizarPapeis(db)
  ajustarLeitor(db)
  return db
}

/** Leva o estado de uma conta (persona ativa) ao mundo do Yuri, roda `fn` lá e volta. */
export function noMundoDoYuri(db: DB, conta: string | null | undefined, fn: (d: DB) => void): DB {
  if (!conta || conta === 'yuri' || db.persona !== 'yuri') {
    fn(db)
    return db
  }
  const y = trocar(db, 'yuri', conta)
  fn(y)
  const volta = trocar(y, 'yuri', conta)
  ajustarLeitor(volta)
  return volta
}

/** Texto do mundo do Yuri (ex.: a descrição de um momento) no mundo da conta. */
export function textoDaConta(texto: string, db: Pick<DB, 'people'>, conta: string | null | undefined): string {
  if (!conta || conta === 'yuri') return texto
  const chave = `yuri|${conta}`
  for (const [x, y] of SOB_MEDIDA[chave] ?? []) if (texto === x) return y
  const fake = { people: db.people } as DB
  return trocarNomes(texto, nomeado(fake, 'yuri'), nomeado(fake, conta))
}
