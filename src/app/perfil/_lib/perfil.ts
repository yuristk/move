// Lógica do pacote "perfil" (Perfil, Vitrine, Config e o hub Personalizar). Só leitura e formatação;
// XP, nível e prêmio vêm da economia e dos seletores.
import type { Activity, DB, Modalidade, Person, VitrineNumero } from '@/lib/types'
import { DIAS_CURTOS, MESES, diaBR, diaSemana, fmtKm, fmtTempo, horaCurta } from '@/lib/economy'
import * as S from '@/lib/selectors'

// ───────────────────────────── vitrine ─────────────────────────────
/** Capas prontas da vitrine (fotos do app). */
export const CAPAS: { src: string; nome: string; curto: string; pos: string }[] = [
  { src: '/fotos/grupo.jpg', nome: 'a galera correndo na praia', curto: 'Capa da praia', pos: '45% 60%' },
  { src: '/fotos/hero.jpg', nome: 'três amigos correndo ao amanhecer', curto: 'Capa do amanhecer', pos: '55% 30%' },
  { src: '/fotos/selfie.jpg', nome: 'selfie da galera numa prova', curto: 'Capa da prova', pos: '40% 40%' },
  { src: '/fotos/rua.jpg', nome: 'galera treinando na praça', curto: 'Capa da praça', pos: '50% 40%' },
  { src: '/fotos/noite.jpg', nome: 'rua da cidade à noite', curto: 'Capa da noite', pos: '50% 70%' },
]
const OUTRAS_CAPAS: Record<string, { nome: string; curto: string }> = {
  '/fotos/caminhada.jpg': { nome: 'caminhada no fim de tarde', curto: 'Capa da caminhada' },
  '/fotos/academia.jpg': { nome: 'academia do bairro', curto: 'Capa da academia' },
  '/fotos/amigas.jpg': { nome: 'amigas depois do treino', curto: 'Capa das amigas' },
  '/fotos/amigos.jpg': { nome: 'amigos depois do treino', curto: 'Capa dos amigos' },
}
export const CAPA_PADRAO = '/fotos/hero.jpg'

/** Nome da capa para o texto alternativo e para o resumo ("Capa da praia"). */
export function nomeDaCapa(src: string): { nome: string; curto: string } {
  const c = CAPAS.find((x) => x.src === src)
  if (c) return c
  if (OUTRAS_CAPAS[src]) return OUTRAS_CAPAS[src]
  if (src.startsWith('data:')) return { nome: 'foto que você escolheu', curto: 'Sua foto de capa' }
  return { nome: 'foto de capa', curto: 'Capa' }
}

/** Posição da foto de capa (centro da ação). */
export const posDaCapa = (src: string) => CAPAS.find((x) => x.src === src)?.pos ?? '50% 45%'

export interface VitrineRascunho {
  capa: string
  moldura: string | null
  titulo: string | null
  figurinhasDestaque: string[]
  numerosVitrine: VitrineNumero[]
  vitrineExtras: { cidade: boolean; ultimosTreinos: boolean; metaSemana: boolean }
  quemVeVitrine: 'grupos' | 'link' | 'eu'
  bio: string
}

export function rascunhoDe(p: Person): VitrineRascunho {
  return {
    capa: p.capa,
    moldura: p.moldura,
    titulo: p.titulo,
    figurinhasDestaque: [...p.figurinhasDestaque],
    numerosVitrine: [...p.numerosVitrine],
    vitrineExtras: { cidade: p.vitrineExtras?.cidade ?? true, ultimosTreinos: p.vitrineExtras?.ultimosTreinos ?? true, metaSemana: p.vitrineExtras?.metaSemana ?? false },
    quemVeVitrine: p.quemVeVitrine ?? 'grupos',
    bio: p.bio ?? '',
  }
}

/** XP que falta pra chegar num nível do passe (lido da trilha), pra estimar "em uns N treinos" no Leve. */
export function faltaProNivel(db: DB, nivel: number) {
  const alvo = db.passLevels.find((l) => l.nivel === nivel)?.xpAcumulado ?? 0
  return Math.max(1, alvo - S.me(db).xp)
}

export const NUMEROS_PADRAO: VitrineNumero[] = ['treinos', 'emGrupo', 'sozinho']

/** A vitrine "de fábrica": figurinhas, molduras e títulos ganhos continuam guardados. A bio fica. */
export function vitrinePadrao(db: DB, p: Person): VitrineRascunho {
  const minhas = new Set(db.userStickers.filter((u) => u.personId === p.id).map((u) => u.stickerId))
  const figs = db.stickers.filter((s) => s.album === 'T1' && minhas.has(s.id)).slice(0, 3).map((s) => s.id)
  return {
    capa: CAPA_PADRAO,
    moldura: 'simples',
    titulo: null,
    figurinhasDestaque: figs,
    numerosVitrine: [...NUMEROS_PADRAO],
    vitrineExtras: { cidade: true, ultimosTreinos: true, metaSemana: false },
    quemVeVitrine: 'grupos',
    bio: p.bio ?? '',
  }
}

/** A vitrine foi mexida (aparece o selo "Personalizado")? */
export function vitrinePersonalizada(db: DB, p: Person) {
  const v = rascunhoDe(p)
  const d = vitrinePadrao(db, p)
  // compara com a de fábrica (voltar ao padrão e salvar tira o selo). A moldura Largada vem de presente
  // no nível 2 (todo mundo tem): só conta como escolha as outras
  const ex = (k: keyof VitrineRascunho['vitrineExtras']) => v.vitrineExtras[k] !== d.vitrineExtras[k]
  return (
    // a capa conta quando a pessoa já mexeu na vitrine (a do cadastro não é escolha)
    (!!db.settings.vitrineEditadaEm && v.capa !== d.capa) ||
    !['simples', 'largada'].includes(v.moldura ?? 'simples') ||
    !!v.titulo ||
    v.figurinhasDestaque.join() !== d.figurinhasDestaque.join() ||
    v.numerosVitrine.join() !== d.numerosVitrine.join() ||
    v.quemVeVitrine !== d.quemVeVitrine ||
    ex('cidade') ||
    ex('ultimosTreinos') ||
    ex('metaSemana')
  )
}

/** Quem vê a vitrine: as pessoas dos meus grupos (sem mim). */
export function quemVeMeusGrupos(db: DB): Person[] {
  const meus = db.groupMembers.filter((m) => m.personId === db.meId && m.status === 'ativo').map((m) => m.grupoId)
  const ids = Array.from(new Set(db.groupMembers.filter((m) => meus.includes(m.grupoId) && m.status === 'ativo' && m.personId !== db.meId).map((m) => m.personId)))
  return ids.map((id) => db.people.find((p) => p.id === id)).filter(Boolean) as Person[]
}

/** Amigos no app (sem mim). */
export const amigosNoApp = (db: DB) => db.people.filter((p) => p.amigo && p.id !== db.meId)

// ───────────────────────────── textos ─────────────────────────────
export const NOME_MODALIDADE: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Em casa' }

/** "Ana" → "a Ana"; "Roger" → "o Roger". */
export function comArtigo(nome: string) {
  const fem = ['Ana', 'Jú', 'Duda', 'Bia', 'Carla', 'Patrícia', 'Renata', 'Luciana', 'Mari', 'Lu', 'Dani', 'Gabi', 'Rafa', 'Tati', 'Vivi', 'Nanda']
  return `${fem.includes(nome) || nome.endsWith('a') ? 'a' : 'o'} ${nome}`
}

/** "Roger, Ana e Jú" */
export function juntar(nomes: string[]) {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}

/** "Qui, 26" */
export function diaCurto(iso: string) {
  const d = DIAS_CURTOS[diaSemana(iso)]
  return `${d.charAt(0).toUpperCase()}${d.slice(1)}, ${Number(diaBR(iso).slice(8))}`
}

/** "5 de outubro" */
export function diaPorExtenso(dia: string) {
  const [, m, d] = dia.split('-').map(Number)
  return `${d} de ${MESES[m - 1]}`
}

/** "23 a 29 nov" */
export function intervaloCurto(de: string, ate: string) {
  const MC = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const [, m1, d1] = de.split('-').map(Number)
  const [, m2, d2] = ate.split('-').map(Number)
  return m1 === m2 ? `${d1} a ${d2} ${MC[m2 - 1]}` : `${d1} ${MC[m1 - 1]} a ${d2} ${MC[m2 - 1]}`
}

/** "27 dez" a partir de 'YYYY-MM-DD' */
export function diaMes(dia: string) {
  const MC = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const [, m, d] = dia.split('-').map(Number)
  return `${d} ${MC[m - 1]}`
}

/** Título curto do treino: "Corrida · 4,0 km", "Academia · 50 min", "Natação · 800 m". */
export function tituloTreino(a: Activity, un: Unidade = 'km') {
  const nome = NOME_MODALIDADE[a.modalidade]
  if (a.km) return `${nome} · ${distTxt(a.km, un)}`
  if (a.metros) return `${nome} · ${a.metros} m`
  return `${nome} · ${a.duracaoMin} min`
}

/** Número grande do treino: o tempo de corrida/caminhada, senão a duração. */
export function tempoTreino(a: Activity) {
  if (a.tempoSeg) return fmtTempo(a.tempoSeg)
  return `${a.duracaoMin} min`
}

export const horaDo = horaCurta

// ───────────────────────────── aparelho: baixar, compartilhar, foto ─────────────────────────────
/** Baixa um JSON como arquivo. */
export function baixarJSON(nome: string, dados: unknown) {
  const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Tudo o que é seu, num arquivo só (LGPD: direito de acesso e portabilidade). */
export function meusDados(db: DB) {
  const eu = db.people.find((p) => p.id === db.meId)
  const meusPosts = db.posts.filter((p) => p.autorId === db.meId || p.comIds.includes(db.meId))
  return {
    sobre: 'TB3 Move Junto · seus dados (cópia gerada no aparelho). Dados de saúde não são vendidos nem usados em propaganda.',
    geradoEm: db.clock,
    perfil: eu,
    ajustes: db.settings,
    grupos: db.groupMembers.filter((m) => m.personId === db.meId).map((m) => ({ ...m, grupo: db.groups.find((g) => g.id === m.grupoId)?.nome ?? m.grupoId })),
    treinos: db.activities.filter((a) => a.personId === db.meId),
    presencas: db.sessionParticipants.filter((p) => p.personId === db.meId),
    xp: db.xpEvents.filter((e) => e.personId === db.meId),
    passe: db.rewards.map((r) => ({ id: r.id, nivel: r.nivel, faixa: r.faixa, nome: r.nome, estado: r.estado })),
    missoes: db.missions.filter((m) => m.personId === db.meId),
    figurinhas: db.userStickers.filter((u) => u.personId === db.meId),
    cupons: db.coupons,
    compras: db.purchases,
    inventario: db.inventory,
    saude: db.health,
    posts: meusPosts,
    comentarios: db.comments.filter((c) => c.personId === db.meId),
    reacoes: db.reactions.filter((r) => r.personId === db.meId),
    avisos: db.notifications,
    dicasSalvas: db.tips.filter((t) => t.salva).map((t) => ({ id: t.id, titulo: t.titulo })),
    receitasSalvas: db.recipes.filter((r) => r.salva).map((r) => ({ id: r.id, titulo: r.titulo })),
  }
}

export type ResultadoShare = 'ok' | 'copy' | 'cancel' | 'fail'
/** Compartilhar do celular (navigator.share); sem ele, copia o link. */
export async function compartilhar(d: { title: string; text: string; url: string }): Promise<ResultadoShare> {
  const nav = navigator as Navigator & { share?: (x: ShareData) => Promise<void> }
  if (nav.share) {
    try {
      await nav.share(d)
      return 'ok'
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'cancel'
    }
  }
  try {
    await navigator.clipboard.writeText(`${d.text} ${d.url}`.trim())
    return 'copy'
  } catch {
    return 'fail'
  }
}

/** Lê uma foto do celular e reduz (máx. `lado` px) para caber no aparelho. */
export function lerFoto(arquivo: File, lado = 900): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader()
    r.onerror = () => erro(new Error('leitura'))
    r.onload = () => {
      const img = new Image()
      img.onerror = () => erro(new Error('imagem'))
      img.onload = () => {
        const f = Math.min(1, lado / Math.max(img.width, img.height))
        const w = Math.round(img.width * f)
        const h = Math.round(img.height * f)
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const ctx = c.getContext('2d')
        if (!ctx) return ok(String(r.result))
        ctx.drawImage(img, 0, 0, w, h)
        ok(c.toDataURL('image/jpeg', 0.82))
      }
      img.src = String(r.result)
    }
    r.readAsDataURL(arquivo)
  })
}

// ───────────────────────────── unidades ─────────────────────────────
export type Unidade = 'km' | 'mi'
export const unidadeDe = (db: DB): Unidade => (db.settings.unidades as { distancia?: Unidade } | undefined)?.distancia ?? 'km'

// ───────────────────────────── passe ─────────────────────────────
/** Nome curto do prêmio grátis de um nível, com a grafia do nome completo ("Reta final" → "Reta Final"). */
export function nomeDoMarco(db: DB, nivel: number): string {
  const l = db.passLevels.find((x) => x.nivel === nivel)
  const rot = l?.gratis.rotulo ?? ''
  const nome = l?.gratis.nome ?? ''
  // o nome próprio entre aspas ("Reta Final", "Largada Inteira", "Fechei a T1") quando existe
  const aspas = nome.match(/"([^"]+)"/)
  if (aspas) return aspas[1]
  if (!rot) return rot
  const i = nome.toLowerCase().indexOf(rot.toLowerCase())
  if (i < 0) return rot
  const noNome = nome.slice(i, i + rot.length)
  return /^[A-ZÀ-Ý]/.test(noNome) ? noNome : rot
}

/** "no próximo treino" / "em uns 3 treinos" (modo Leve: sem números de XP). */
export const emTreinos = (n: number) => (n <= 1 ? 'no próximo treino' : `em uns ${n} treinos`)

export const KM_MI = 1.609344
/** "4,0 km" ou "2,5 mi" */
export const distTxt = (km: number, un: Unidade) => (un === 'mi' ? `${fmtKm(km / KM_MI)} mi` : `${fmtKm(km)} km`)
/** Ritmo em segundos por km ou por milha. */
export const ritmoNa = (segPorKm: number, un: Unidade) => (un === 'mi' ? segPorKm * KM_MI : segPorKm)

/** A vitrine do seletor com a distância na unidade escolhida (Config → Unidades). */
export function vitrineDe(db: DB) {
  const v = S.vitrine(db)
  if (unidadeDe(db) !== 'mi') return v
  const kmMes = { valor: fmtKm(S.resumoMes(db).km / KM_MI), label: v.todos.kmMes.label.replace(/^km/, 'mi') }
  return { ...v, todos: { ...v.todos, kmMes }, numeros: v.numeros.map((n) => (n.id === 'kmMes' ? { ...n, ...kmMes } : n)) }
}
/** "km em novembro" → { un: 'km', resto: 'em novembro' } */
export function partesDist(label: string) {
  const [un, ...resto] = label.split(' ')
  return { un, resto: resto.join(' ') }
}
