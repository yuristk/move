// Lógica de leitura das telas de conteúdo (Dicas, Dica, Receita): filtros, destaque, autores,
// preferências do "Pra você" e o hábito de aplicar dica. Nada aqui dá XP: quiz e receita passam
// pela economia (answerQuiz, recipeDone); ler, salvar, aplicar e mandar no grupo valem 0.
import * as S from '@/lib/selectors'
import { addDias, diaBR, diaSemana, difDias, horaCurta, ms, DIAS_CURTOS, MESES_CURTOS } from '@/lib/economy'
import type { DB, DicasAjustes, Person, Recipe, Routine, Tip } from '@/lib/types'
import { art, deArt, dosNutris, fotoNutri, nomesNutris, nutri, osNutris } from '@/lib/pessoa'

// ─────────────────────────── temas, filtros e padrão ───────────────────────────
export const TEMAS_DICA = ['pos-treino', 'agua', 'treino-cedo', 'lanche-da-rua', 'marmita', 'sono'] as const
export const TEMA_LABEL: Record<string, string> = {
  'pos-treino': 'Pós-treino',
  agua: 'Água',
  'treino-cedo': 'Treino cedo',
  'lanche-da-rua': 'Lanche da rua',
  marmita: 'Marmita',
  sono: 'Sono',
  'pre-treino': 'Pré-treino',
}

/** O padrão do app pro "Pra você" (o que "Voltar ao padrão" põe de volta). */
export const DICAS_PADRAO: DicasAjustes = { deQuem: 'os-dois', temas: ['pos-treino', 'agua'], formato: 'texto', quando: '1-por-dia' }

export function ehPadraoDicas(p: DicasAjustes) {
  return p.deQuem === DICAS_PADRAO.deQuem && p.formato === DICAS_PADRAO.formato && p.quando === DICAS_PADRAO.quando && p.temas.length === DICAS_PADRAO.temas.length && DICAS_PADRAO.temas.every((t) => p.temas.includes(t))
}

export type Filtro = 'pra-voce' | 'alimentacao' | 'treino' | 'sono' | 'receitas'
export const FILTROS: { id: Filtro; nome: string }[] = [
  { id: 'pra-voce', nome: 'Pra você' },
  { id: 'alimentacao', nome: 'Alimentação' },
  { id: 'treino', nome: 'Treino' },
  { id: 'sono', nome: 'Sono' },
  { id: 'receitas', nome: 'Receitas' },
]

/** Dicas publicadas que entram em cada filtro (a ordem: as do formato preferido primeiro, depois as mais novas). */
export function dicasDoFiltro(db: DB, f: Filtro): Tip[] {
  if (f === 'pra-voce') return S.dicasPraVoce(db)
  const todas = S.dicas(db)
  if (f === 'alimentacao') return todas.filter((t) => t.categoria === 'alimentacao' || t.categoria === 'hidratacao')
  if (f === 'treino') return todas.filter((t) => t.categoria === 'treino' || t.temas.some((x) => x === 'treino-cedo' || x === 'pre-treino' || x === 'pos-treino'))
  if (f === 'sono') return todas.filter((t) => t.categoria === 'sono' || t.temas.includes('sono'))
  return []
}

/** A dica em destaque (a foto grande): a dica do dia se ela couber no filtro, senão a primeira com vídeo ou foto. */
export function destaqueDoFiltro(db: DB, f: Filtro): Tip | null {
  const lista = dicasDoFiltro(db, f).filter((t) => t.formato !== 'ele-disse' && (t.video || t.foto))
  if (!lista.length) return null
  const dia = S.dicaDoDia(db)
  if (dia && lista.some((t) => t.id === dia.id) && (f !== 'pra-voce' || db.settings.dicas.formato !== 'texto' || dia.formato === 'texto')) return dia
  const pref = f === 'pra-voce' ? db.settings.dicas.formato : 'video'
  return lista.find((t) => t.formato === pref) ?? lista.find((t) => t.video) ?? lista[0]
}

/** "Ele disse, ela disse" mais recente (sai toda sexta). */
export const eleDisseAtual = (db: DB) => S.dicas(db).find((t) => t.formato === 'ele-disse' && t.eleDisse) ?? null

// ─────────────────────────── autores e nomes ───────────────────────────
export interface Autor {
  nome: string
  da: string // "da Ana", "do Roger", "do Roger e da Ana"
  o: string // "a Ana", "o Roger", "o Roger e a Ana"
  foto: string
  fotos: string[]
  papel: string // "Nutricionista" / "Nutricionistas"
  ids: string[]
}

export function autorDe(db: DB, autorId: Tip['autorId'] | Recipe['autorId']): Autor {
  // Roger e Ana são sempre os autores (identidade); o nome, a foto e o artigo vêm do estado
  if (autorId === 'ambos') return { nome: nomesNutris(db), da: dosNutris(db), o: osNutris(db), foto: fotoNutri(db, 'ana'), fotos: [fotoNutri(db, 'roger'), fotoNutri(db, 'ana')], papel: 'Nutricionistas', ids: ['roger', 'ana'] }
  const p = nutri(db, autorId)
  const foto = fotoNutri(db, autorId)
  return { nome: p.nome, da: `${deArt(p)} ${p.nome}`, o: `${art(p)} ${p.nome}`, foto, fotos: [foto], papel: 'Nutricionista', ids: [autorId] }
}

/** "Jú e Marcos", "Você, Jú e Marcos" (quem viu, quem fez). */
export function nomesDe(db: DB, ids: string[], voce = true): { texto: string; pessoas: Person[] } {
  const eu = ids.includes(db.meId)
  const outros = S.pessoas(db, ids.filter((i) => i !== db.meId))
  const nomes = [...(eu && voce ? ['Você'] : []), ...outros.map((p) => p.nome)]
  const texto = nomes.length <= 1 ? (nomes[0] ?? '') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
  const pessoas = [...(eu ? S.pessoas(db, [db.meId]) : []), ...outros]
  return { texto, pessoas }
}

/** "Ana · nutricionista" com artigo certo. */
export const quemDiz = (a: Autor) => `${a.nome} · ${a.papel.toLowerCase()}`

// ─────────────────────────── formato, tempo de leitura, mídia ───────────────────────────
/** "1:20" → "1 minuto e 20"; "0:40" → "40 segundos". */
export function duracaoFalada(d: string) {
  const [m, s] = d.split(':').map(Number)
  if (!m) return `${s} segundos`
  return s ? `${m} minuto${m > 1 ? 's' : ''} e ${s}` : `${m} minuto${m > 1 ? 's' : ''}`
}
/** "0:40" → 40 (segundos). */
export const duracaoSeg = (d: string) => {
  const [m, s] = d.split(':').map(Number)
  return (m || 0) * 60 + (s || 0)
}
/** Leitura em minutos (pelo tamanho do texto). */
export function leituraMin(t: Tip) {
  const palavras = [t.texto, t.extra ?? '', t.itens.join(' '), t.eleDisse ? `${t.eleDisse.roger} ${t.eleDisse.ana}` : ''].join(' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(palavras / 60))
}
export const fotoDa = (t: Tip) => t.video?.foto ?? t.foto
export function formatoCurto(t: Tip) {
  if (t.formato === 'video' && t.video) return `vídeo ${t.video.duracao}`
  if (t.formato === 'ele-disse') return 'ele disse, ela disse'
  return `leitura de ${leituraMin(t)} min`
}

/** "Carta 07/24" */
export const nomeCarta = (n: number) => `Carta ${String(n).padStart(2, '0')}/24`
export const TOTAL_CARTAS = 24

/** Rótulo da categoria (tag quando a dica não tem contexto). */
export const CATEGORIA_LABEL: Record<Tip['categoria'], string> = { alimentacao: 'Alimentação', treino: 'Treino', sono: 'Sono', hidratacao: 'Água' }

/** Dia e hora de publicação, curto: "hoje, 5h", "sexta, 27 nov". */
export function quandoPublicada(db: DB, iso: string) {
  const dia = diaBR(iso)
  const dd = difDias(dia, S.hoje(db))
  if (dd === 0) return `hoje, ${horaCurta(iso)}`
  if (dd === 1) return `ontem, ${horaCurta(iso)}`
  const nome = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][diaSemana(dia)]
  return dd < 7 ? `${nome}, ${Number(dia.slice(8))} ${MESES_CURTOS[Number(dia.slice(5, 7)) - 1]}` : `${Number(dia.slice(8))} ${MESES_CURTOS[Number(dia.slice(5, 7)) - 1]}`
}

// ─────────────────────────── destaque no texto (o marca-texto do desenho) ───────────────────────────
const TERMOS = ['fonte de proteína', 'proteína do ovo', 'uma banana', 'antes de ter sede', 'mesmo horário', 'longe da cama', 'uma troca', 'o pequeno', 'o que sustenta', 'uma proteína', 'prato de verdade', 'come algo leve', 'trava na água']

/** Divide o texto no trecho a destacar (um só por texto). */
export function partesDestaque(texto: string, termos: string[] = TERMOS): [string, string, string] | null {
  const baixo = texto.toLowerCase()
  for (const t of termos) {
    const i = baixo.indexOf(t)
    if (i >= 0) return [texto.slice(0, i), texto.slice(i, i + t.length), texto.slice(i + t.length)]
  }
  return null
}

// ─────────────────────────── salvar, aplicar e preferências ───────────────────────────
/** Dicas que a pessoa decidiu aplicar no dia a dia (0 XP), guardadas no aparelho: { tipId: desde }. */
export function dicasAplicadas(db: DB): Record<string, string> {
  const x = db.settings['dicasAplicadas']
  return x && typeof x === 'object' ? (x as Record<string, string>) : {}
}
export function alternarAplicar(d: DB, tipId: string) {
  const atual = { ...dicasAplicadas(d) }
  if (atual[tipId]) delete atual[tipId]
  else atual[tipId] = d.clock
  d.settings['dicasAplicadas'] = atual
  const t = d.tips.find((x) => x.id === tipId)
  if (t && !t.lidaEm) t.lidaEm = d.clock
}

/** Quem chega em cada dica: dicas e receitas salvas. */
export const dicasSalvas = (db: DB) => S.dicas(db).filter((t) => t.salva)
export const receitasSalvas = (db: DB) => db.recipes.filter((r) => r.salva)

/** Quando chega a próxima dica, pelo "Quando" escolhido: "terça, pós-academia". */
export function proximaEntrega(db: DB): string {
  const p = db.settings.dicas
  const hj = S.hoje(db)
  const nomeDia = (dia: string) => {
    const dd = difDias(hj, dia)
    if (dd === 0) return 'hoje'
    if (dd === 1) return 'amanhã'
    return ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][diaSemana(dia)]
  }
  if (p.quando === 'todo-treino') {
    const prox = S.proximasSessoes(db, 10).find((s) => ms(s.session.inicio) > ms(db.clock))
    if (!prox) return 'depois do seu próximo treino'
    const mod = { corrida: 'corrida', caminhada: 'caminhada', academia: 'academia', natacao: 'natação', funcional: 'funcional', 'em-casa': 'treino em casa' }[prox.session.modalidade]
    return `${nomeDia(diaBR(prox.session.inicio))}, pós-${mod}`
  }
  if (p.quando === '1-por-dia') {
    const jaHoje = S.dicasNovasHoje(db).length > 0
    return jaHoje ? 'amanhã, 7h' : 'hoje, 7h'
  }
  // 3 na semana: segunda, quarta e sexta às 7h
  for (let i = 0; i < 8; i++) {
    const dia = addDias(hj, i)
    const ds = diaSemana(dia)
    if ([1, 3, 5].includes(ds) && (i > 0 || Number(db.clock.slice(11, 13)) < 7)) return `${nomeDia(dia)}, 7h`
  }
  return 'segunda, 7h'
}

// ─────────────────────────── receitas ───────────────────────────
/** Rótulo curto do momento da receita, como nos cartões ("pós-treino", "pré-treino", "no café"). */
export const MOMENTO_CURTO: Record<Recipe['momento'], string> = { 'pos-treino': 'pós-treino', 'pre-treino': 'pré-treino', cafe: 'no café' }
/** Ordem da faixa "Refeições rápidas" (curadoria do Roger e da Ana); as outras vêm depois, das mais rápidas. */
const ORDEM_RAPIDAS = ['acai-caseiro', 'bowl-ovos', 'omelete-de-forno', 'crepioca']
export function receitasRapidas(db: DB): Recipe[] {
  const pos = (r: Recipe) => {
    const i = ORDEM_RAPIDAS.indexOf(r.id)
    return i < 0 ? 100 + r.minutos : i
  }
  return [...db.recipes].sort((a, b) => pos(a) - pos(b))
}
/** A receita pra "Fez uma receita?": a que você salvou e ainda não fez esta semana, senão a mais rápida. */
export function receitaSugerida(db: DB): Recipe | undefined {
  const semana = addDias(S.hoje(db), -6)
  const naoFeita = (r: Recipe) => !r.feitaEm.some((x) => diaBR(x) >= semana)
  return receitasRapidas(db).find((r) => r.salva && naoFeita(r)) ?? receitasRapidas(db).find(naoFeita) ?? receitasRapidas(db)[0]
}

// ─────────────────────────── quiz e hábito ───────────────────────────
/** O próximo quiz pra responder (publicado, sem resposta). */
export const quizPendente = (db: DB) => S.dicas(db).find((t) => t.quiz && !t.quizEm) ?? null

// ─────────────────────────── rotinas pra começar ───────────────────────────
/** Rotinas de quem tá começando (do zero e a corrida que começa andando). */
export function rotinasPraComecar(db: DB): Routine[] {
  const comecam = db.routines.filter((r) => r.categoria === 'do-zero' || (r.modalidade === 'corrida' && r.fases[0]?.nome.toLowerCase().startsWith('andar')))
  return comecam.sort((a, b) => Number(b.categoria === 'do-zero') - Number(a.categoria === 'do-zero'))
}
/** "Jú tá na semana 3" → "Jú tá na 3ª de 8". */
export function quemFazCurto(db: DB, r: Routine) {
  const q = r.quemFaz[0]
  if (!q) return null
  const m = q.texto.match(/tá na semana (\d+)/)
  return { person: S.pessoa(db, q.personId), texto: m ? `${q.texto.slice(0, m.index)}tá na ${m[1]}ª de ${r.semanas}` : q.texto }
}

// ─────────────────────────── busca ───────────────────────────
export interface Resultado {
  tipo: 'dica' | 'receita' | 'rotina'
  id: string
  titulo: string
  sub: string
  foto: string | null
}
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export function buscar(db: DB, q: string): Resultado[] {
  const termos = norm(q).split(/\s+/).filter(Boolean)
  if (!termos.length) return []
  const bate = (txt: string) => {
    const n = norm(txt)
    return termos.every((t) => n.includes(t))
  }
  const sinonimos = (t: Tip) => [t.temas.map((x) => TEMA_LABEL[x] ?? x).join(' '), t.temas.includes('treino-cedo') || t.temas.includes('pre-treino') ? 'cafe da manha pre-treino antes' : '', t.temas.includes('pos-treino') ? 'depois pos-treino' : ''].join(' ')
  const dicas = S.dicas(db)
    .filter((t) => bate([t.titulo, t.texto, t.extra ?? '', t.itens.join(' '), CATEGORIA_LABEL[t.categoria], sinonimos(t), t.video?.titulo ?? ''].join(' ')))
    .map<Resultado>((t) => ({ tipo: 'dica', id: t.id, titulo: t.titulo, sub: `Dica ${autorDe(db, t.autorId).da} · ${formatoCurto(t)}`, foto: fotoDa(t) }))
  const receitas = db.recipes
    .filter((r) => bate([r.titulo, r.porQue, r.momentoLabel, MOMENTO_CURTO[r.momento], r.momento === 'cafe' ? 'cafe da manha' : '', r.ingredientes.map((i) => i.nome).join(' ')].join(' ')))
    .map<Resultado>((r) => ({ tipo: 'receita', id: r.id, titulo: r.titulo, sub: `Receita ${autorDe(db, r.autorId).da} · ${r.minutos} min`, foto: r.foto }))
  const rotinas = db.routines
    .filter((r) => bate([r.titulo, r.descricao, r.resumo, r.responsavel.nome].join(' ')))
    .map<Resultado>((r) => ({ tipo: 'rotina', id: r.id, titulo: r.titulo, sub: `Rotina · ${r.resumo}`, foto: r.foto }))
  return [...dicas, ...receitas, ...rotinas]
}

/** Dias da semana do hábito (S T Q Q S S D), com o rótulo de leitor de tela. */
export function semanaLeitura(db: DB) {
  const h = S.habitoDicas(db)
  const nomes = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
  const hj = S.hoje(db)
  const lidos = h.semana.filter((d) => d.leu).map((d) => nomes[(diaSemana(d.dia) + 6) % 7])
  const partes: string[] = []
  partes.push(lidos.length ? `Leu ${lidos.length === 1 ? 'na' : 'em'} ${lidos.length > 1 ? `${lidos.slice(0, -1).join(', ')} e ${lidos[lidos.length - 1]}` : lidos[0]}` : 'Ainda não leu nesta semana')
  if (!h.leuHoje) partes.push(`Hoje, ${nomes[(diaSemana(hj) + 6) % 7]}, ainda não`)
  const futuros = h.semana.filter((d) => d.futuro)
  if (futuros.length) partes.push(`${futuros.map((d) => nomes[(diaSemana(d.dia) + 6) % 7]).join(', ')} ainda não chegou`)
  return { ...h, aria: partes.join('. '), letras: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], hoje: hj }
}

export const SIGLA_DIA = (dia: string) => DIAS_CURTOS[diaSemana(dia)]
