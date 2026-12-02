// Lógica das rotinas guiadas (CRotinas e o player de passos): a trilha de fases, os treinos da
// semana, o treino de hoje com quem vai, o plano (dias e lembrete), as outras rotinas e os passos
// do player com o cronômetro. Treino de rotina só vira XP pela economia (finishWorkout).
import * as S from '@/lib/selectors'
import { addDias, diaBR, diaSemana, horaCurta, ms, DIAS_CURTOS } from '@/lib/economy'
import type { Activity, DB, Modalidade, Person, Routine, RoutineTreino, Session } from '@/lib/types'

// ─────────────────────────── dias da semana ───────────────────────────
/** Os dias do plano na ordem da tela (Seg a Dom), com as siglas do seed ('seg', 'sab'...). */
export const DIAS_PLANO = [
  { id: 'seg', curto: 'Seg', nome: 'Segunda', ds: 1 },
  { id: 'ter', curto: 'Ter', nome: 'Terça', ds: 2 },
  { id: 'qua', curto: 'Qua', nome: 'Quarta', ds: 3 },
  { id: 'qui', curto: 'Qui', nome: 'Quinta', ds: 4 },
  { id: 'sex', curto: 'Sex', nome: 'Sexta', ds: 5 },
  { id: 'sab', curto: 'Sáb', nome: 'Sábado', ds: 6 },
  { id: 'dom', curto: 'Dom', nome: 'Domingo', ds: 0 },
] as const
export type DiaId = (typeof DIAS_PLANO)[number]['id']

/** 'sab' a partir do dia da semana (0 = domingo). */
export const diaIdDe = (ds: number): DiaId => DIAS_PLANO.find((d) => d.ds === ds)!.id
export const nomeDoDia = (id: string) => DIAS_PLANO.find((d) => d.id === id)?.nome ?? id
export const curtoDoDia = (id: string) => DIAS_PLANO.find((d) => d.id === id)?.curto ?? id
/** Ordena as siglas na ordem da semana (seg → dom). */
export const ordenarDias = (dias: string[]): string[] => DIAS_PLANO.map((d) => d.id as string).filter((id) => dias.includes(id))

/** "seg, qua e sex" (minúsculo) ou "terça, quinta e sábado" (nomes longos). */
export function listaDias(dias: string[], longo = false) {
  const nomes = ordenarDias(dias).map((id) => (longo ? nomeDoDia(id).toLowerCase() : curtoDoDia(id).toLowerCase()))
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}

/** "05:30" → "5h30"; "07:00" → "7h". */
export function horaBonita(h: string) {
  const [hh, mm] = h.split(':').map(Number)
  return mm ? `${hh}h${String(mm).padStart(2, '0')}` : `${hh}h`
}
/** Soma minutos a "05:30" (gira no dia). */
export function somarHora(h: string, min: number) {
  const [hh, mm] = h.split(':').map(Number)
  const t = (((hh * 60 + mm + min) % 1440) + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

// ─────────────────────────── a rotina atual ───────────────────────────
export interface Feito {
  n: number
  dia: string // 'Qua'
  emGrupo: boolean
  com: Person[]
  activity: Activity | null
}

export interface RotinaAtual {
  rotina: Routine
  semana: number
  fase: number // 1..n
  faseNome: string
  fases: number
  feitos: Feito[]
  treinosDaSemana: RoutineTreino[]
  proximo: RoutineTreino | null
  /** a semana inteira foi feita (só na última semana da rotina) */
  terminou: boolean
}

export function rotinaAtual(db: DB): RotinaAtual | null {
  const m = S.minhaRotina(db)
  if (!m) return null
  const r = m.rotina
  const feitos: Feito[] = m.feitos
    .slice()
    .sort((a, b) => a.treino - b.treino)
    .map((f) => {
      const act = f.activityId ? db.activities.find((a) => a.id === f.activityId) ?? null : null
      const quando = f.em ?? act?.inicio ?? null
      return { n: f.treino, dia: quando ? DIAS_PLANO.find((d) => d.ds === diaSemana(diaBR(quando)))!.curto : '', emGrupo: f.emGrupo, com: act ? S.pessoas(db, act.comIds.filter((x) => x !== db.meId)) : [], activity: act }
    })
  const fim = m.semana >= r.semanas && !m.proximo && m.treinosDaSemana.length > 0
  return { rotina: r, semana: m.semana, fase: m.fase, faseNome: m.faseNome, fases: m.fases, feitos, treinosDaSemana: m.treinosDaSemana, proximo: m.proximo, terminou: fim }
}

/** Já treinou hoje (treino validado do dia)? */
export function treinouHoje(db: DB) {
  const hj = S.hoje(db)
  return db.activities.some((a) => a.personId === db.meId && a.validado && diaBR(a.inicio) === hj)
}

/** O dia do próximo treino da rotina: hoje (se ainda não treinou) ou o próximo dia do plano. */
export function diaDoProximo(db: DB, r: Routine): { dia: string; hoje: boolean; label: string; nome: string } {
  const hj = S.hoje(db)
  if (!treinouHoje(db)) return { dia: hj, hoje: true, label: 'hoje', nome: 'hoje' }
  const dias = r.dias.length ? r.dias : r.diasSugeridos
  for (let i = 1; i <= 7; i++) {
    const d = addDias(hj, i)
    if (dias.includes(diaIdDe(diaSemana(d)))) {
      const curto = DIAS_CURTOS[diaSemana(d)]
      return { dia: d, hoje: false, label: i === 1 ? 'amanhã' : curto, nome: i === 1 ? 'amanhã' : nomeDoDia(diaIdDe(diaSemana(d))).toLowerCase() }
    }
  }
  const d = addDias(hj, 1)
  return { dia: d, hoje: false, label: 'amanhã', nome: 'amanhã' }
}

// ─────────────────────────── blocos e passos ───────────────────────────
export type BlocoTipo = RoutineTreino['blocos'][number]['tipo']
export const NOME_BLOCO: Record<BlocoTipo, string> = { aquece: 'Aquece', corre: 'Corre', anda: 'Anda', nada: 'Nada', forca: 'Força', solta: 'Solta' }
export const FALA_BLOCO: Record<BlocoTipo, string> = { aquece: 'aquece andando', corre: 'agora corre', anda: 'agora anda', nada: 'agora nada', forca: 'agora a força', solta: 'agora solta, devagar' }

export interface Passo {
  i: number
  tipo: BlocoTipo
  min: number
  /** "Corre 3 min" */
  nome: string
  /** a repetição: 2 de 5 */
  rep: number | null
  reps: number | null
}

/** Os passos na ordem do treino: aquece, depois corre/anda intercalados (N vezes), e o resto. */
export function passosDo(t: RoutineTreino): Passo[] {
  const lista: Omit<Passo, 'i'>[] = []
  const bl = t.blocos
  let k = 0
  while (k < bl.length) {
    const b = bl[k]
    const prox = bl[k + 1]
    if (b.vezes && prox && prox.vezes === b.vezes) {
      for (let v = 1; v <= b.vezes; v++) {
        lista.push({ tipo: b.tipo, min: b.min, nome: `${NOME_BLOCO[b.tipo]} ${b.min} min`, rep: v, reps: b.vezes })
        lista.push({ tipo: prox.tipo, min: prox.min, nome: `${NOME_BLOCO[prox.tipo]} ${prox.min} min`, rep: v, reps: b.vezes })
      }
      k += 2
      continue
    }
    const vezes = b.vezes ?? 1
    for (let v = 1; v <= vezes; v++) lista.push({ tipo: b.tipo, min: b.min, nome: `${NOME_BLOCO[b.tipo]} ${b.min} min`, rep: vezes > 1 ? v : null, reps: vezes > 1 ? vezes : null })
    k += 1
  }
  return lista.map((p, i) => ({ ...p, i }))
}

/** "corre 3, anda 2" (o resumo curto do lembrete). */
export function resumoCurto(t: RoutineTreino) {
  const principais = t.blocos.filter((b) => b.tipo !== 'aquece' && b.tipo !== 'solta')
  const usar = principais.length ? principais : t.blocos
  return usar.map((b) => `${NOME_BLOCO[b.tipo].toLowerCase()} ${b.min}${usar.length === 1 ? ' min' : ''}`).join(', ')
}

/** Rótulo de leitor de tela dos blocos: "Aquece 3 minutos, depois 5 vezes: corre 3 minutos e anda 2 minutos". */
export function blocosFalados(t: RoutineTreino) {
  const partes: string[] = []
  const bl = t.blocos
  let k = 0
  while (k < bl.length) {
    const b = bl[k]
    const prox = bl[k + 1]
    if (b.vezes && prox && prox.vezes === b.vezes) {
      partes.push(`${b.vezes} vezes: ${NOME_BLOCO[b.tipo].toLowerCase()} ${b.min} minutos e ${NOME_BLOCO[prox.tipo].toLowerCase()} ${prox.min} minutos`)
      k += 2
      continue
    }
    partes.push(`${b.vezes ? `${b.vezes} vezes: ` : ''}${NOME_BLOCO[b.tipo].toLowerCase()} ${b.min} minutos`)
    k += 1
  }
  const [p0, ...resto] = partes
  const cap = p0 ? p0[0].toUpperCase() + p0.slice(1) : ''
  return resto.length ? `${cap}, depois ${resto.join(', depois ')}` : cap
}

/** As barrinhas do gráfico de intervalos (altura pelo esforço), na ordem dos passos. */
export const ALTURA_BLOCO: Record<BlocoTipo, number> = { aquece: 10, solta: 10, anda: 18, corre: 34, nada: 34, forca: 34 }
export const TOM_BLOCO: Record<BlocoTipo, number> = { aquece: 14, solta: 14, anda: 30, corre: 62, nada: 62, forca: 62 }

/** Legenda dos blocos do treino (sem repetir tipo). */
export function legendaDo(t: RoutineTreino) {
  const vistos = new Map<BlocoTipo, number>()
  for (const b of t.blocos) if (!vistos.has(b.tipo)) vistos.set(b.tipo, b.min)
  const ordem: BlocoTipo[] = ['corre', 'nada', 'forca', 'anda', 'aquece', 'solta']
  return ordem.filter((x) => vistos.has(x)).map((x) => ({ tipo: x, texto: x === 'aquece' || x === 'solta' ? NOME_BLOCO[x].toLowerCase() : `${NOME_BLOCO[x].toLowerCase()} ${vistos.get(x)} min` }))
}

// ─────────────────────────── com o grupo ───────────────────────────
export interface ComGrupo {
  session: Session
  hoje: boolean
  quem: Person[]
  /** "às 6h15" ou "quinta, 6h15" */
  quando: string
  lugar: string
  /** "Praça" (o curto do lembrete) */
  lugarCurto: string
  euVou: boolean
}

/** A próxima sessão de grupo (ou com amigos) da modalidade da rotina, de hoje em diante. */
export function sessaoDoGrupo(db: DB, r: Routine): ComGrupo | null {
  const lista = S.proximasSessoes(db, 8).filter((x) => x.session.modalidade === r.modalidade && x.session.criadorId !== db.meId && x.participantes.length > 0 && !db.activities.some((a) => a.sessionId === x.session.id && a.personId === db.meId))
  const x = lista[0]
  if (!x) return null
  const quem = x.participantes.filter((p) => p.presente || p.rsvp === 'vou' || p.statusTipo).map((p) => p.person)
  const todos = quem.length ? quem : x.participantes.filter((p) => p.rsvp !== 'nao').map((p) => p.person)
  const hoje = diaBR(x.session.inicio) === S.hoje(db)
  const dd = Math.round((ms(diaBR(x.session.inicio) + 'T12:00:00-03:00') - ms(S.hoje(db) + 'T12:00:00-03:00')) / 86400000)
  const nomeDia = dd === 1 ? 'amanhã' : nomeDoDia(diaIdDe(diaSemana(diaBR(x.session.inicio)))).toLowerCase()
  const place = x.session.placeId ? db.places.find((p) => p.id === x.session.placeId) : undefined
  const lugar = place?.nome ?? x.session.localTexto
  return {
    session: x.session,
    hoje,
    quem: todos,
    quando: hoje ? `às ${horaCurta(x.session.inicio)}` : `${nomeDia}, ${horaCurta(x.session.inicio)}`,
    lugar,
    lugarCurto: lugar.split(' do ')[0].split(' da ')[0].split(' de ')[0],
    euVou: x.eu?.rsvp === 'vou' || !!x.eu?.presente,
  }
}

/** "Roger e Ana" / "Roger, Ana e Jú". */
export function nomes(ps: Person[]) {
  const n = ps.map((p) => p.nome)
  if (n.length <= 1) return n[0] ?? ''
  return `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`
}

/** O "do Trio" / "com o Roger" que acompanha o nome do dia no plano. */
export function deQuemEhASessao(db: DB, s: Session) {
  if (s.grupoId) {
    const g = S.grupo(db, s.grupoId)
    if (!g) return ''
    return g.nome.startsWith('Trio') ? 'do Trio' : `do grupo ${g.nome}`
  }
  const p = S.pessoa(db, s.criadorId)
  return p ? `com ${p.id === 'ana' || p.nome.endsWith('a') ? 'a' : 'o'} ${p.nome}` : ''
}

/** Nome da modalidade em minúsculo ("corrida", "caminhada"). */
export const NOME_MOD: Record<Modalidade, string> = { corrida: 'corrida', caminhada: 'caminhada', academia: 'academia', natacao: 'natação', funcional: 'funcional', 'em-casa': 'treino em casa' }

// ─────────────────────────── outras rotinas ───────────────────────────
export type FiltroRotina = 'todas' | Routine['categoria']
export const FILTROS_ROTINA: { id: FiltroRotina; nome: string }[] = [
  { id: 'todas', nome: 'Todas' },
  { id: 'do-zero', nome: 'Do zero' },
  { id: 'corrida', nome: 'Corrida' },
  { id: 'natacao', nome: 'Natação' },
  { id: 'academia', nome: 'Academia' },
  { id: 'em-casa', nome: 'Em casa' },
]

/** O passo natural depois de cada rotina ("Seu próximo passo"). */
const PROXIMA: Record<string, string> = { 'caminhada-do-zero': 'caminhada-aos-5km', 'caminhada-aos-5km': 'dos-5-aos-10' }
/** A frase curta de cada rotina no cartão. */
const FRASE: Record<string, string> = {
  'caminhada-aos-5km': 'Do andar firme aos 5 km',
  'dos-5-aos-10': 'Um longão por semana',
  'caminhada-do-zero': 'Pra quem tá parado',
  'academia-primeiro-mes': 'Corpo inteiro',
  'em-casa-sem-equipamento': 'Só o peso do corpo · fora da meta',
  'natacao-do-zero': 'Na parte rasa',
}
/** Enquadramento da foto de cada rotina. */
export const POS_FOTO_ROTINA: Record<string, string> = { '/fotos/grupo.jpg': '45% 50%', '/fotos/caminhada.jpg': '62% 50%', '/fotos/academia.jpg': '58% 50%', '/fotos/rua.jpg': '55% 40%', '/fotos/hero.jpg': '50% 6%' }

export function categoriaDa(r: Routine): Exclude<FiltroRotina, 'todas'>[] {
  const c: Exclude<FiltroRotina, 'todas'>[] = [r.categoria]
  // a corrida que começa andando também é "do zero"
  if (r.categoria === 'corrida' && r.fases[0]?.nome.toLowerCase().startsWith('andar')) c.push('do-zero')
  return c
}

export function outrasRotinas(db: DB, f: FiltroRotina): Routine[] {
  const minha = S.minhaRotina(db)?.rotina.id
  return db.routines.filter((r) => r.id !== minha && (f === 'todas' || categoriaDa(r).includes(f)))
}

export function fraseDa(db: DB, r: Routine) {
  const minha = S.minhaRotina(db)?.rotina.id
  if (minha && PROXIMA[minha] === r.id) return 'Seu próximo passo'
  return FRASE[r.id] ?? r.descricao
}

/** "10 sem · 3x" (o resumo sem a modalidade). */
export const etiquetaDa = (r: Routine) => r.resumo.split(' · ').slice(1).join(' · ') || r.resumo

/** Quem faz (as fotos e o texto do cartão): "Duda fez essa", "Marcos e Lucas". */
export function quemFazDa(db: DB, r: Routine) {
  const ps = S.pessoas(db, r.quemFaz.map((q) => q.personId))
  const texto = r.quemFaz.length > 1 ? nomes(ps) : r.quemFaz[0]?.texto ?? ''
  return { pessoas: ps, texto }
}

/** "com a prof. Carla" (natação) */
export function profDa(db: DB, r: Routine) {
  const p = r.responsavel.profissionalId ? db.professionals.find((x) => x.id === r.responsavel.profissionalId) : undefined
  const primeiro = r.responsavel.nome.split(' ')[0]
  const fem = primeiro.endsWith('a')
  return { pro: p ?? null, texto: `com ${fem ? 'a prof.' : 'o prof.'}`, nome: primeiro }
}

// ─────────────────────────── começar / trocar de rotina ───────────────────────────
type Pausadas = Record<string, { progresso: NonNullable<Routine['progresso']>; dias: string[] }>
/** Rotinas pausadas (a troca não apaga o progresso: dá pra voltar de onde parou). */
export function pausadas(db: DB): Pausadas {
  const x = db.settings['rotinasPausadas']
  return x && typeof x === 'object' ? (x as Pausadas) : {}
}

/** Começa (ou retoma) outra rotina; a atual fica pausada de onde parou. */
export function comecarRotina(d: DB, id: string) {
  const guardadas = { ...pausadas(d) }
  for (const r of d.routines) {
    if (r.id !== id && r.progresso) {
      guardadas[r.id] = { progresso: JSON.parse(JSON.stringify(r.progresso)), dias: [...r.dias] }
      r.progresso = null
    }
  }
  const alvo = d.routines.find((r) => r.id === id)
  if (alvo) {
    const volta = guardadas[id]
    alvo.progresso = volta ? volta.progresso : { semanaAtual: 1, feitos: [] }
    alvo.dias = volta ? volta.dias : [...alvo.diasSugeridos]
    delete guardadas[id]
    d.settings.lembreteRotina = { ...d.settings.lembreteRotina, dias: [...alvo.dias], hora: volta ? d.settings.lembreteRotina.hora : alvo.horaSugerida }
  }
  d.settings['rotinasPausadas'] = guardadas
}

/** Fotografia da rotina atual pra desfazer a troca. */
export function retratoRotinas(db: DB) {
  return {
    rotinas: db.routines.map((r) => ({ id: r.id, progresso: r.progresso ? (JSON.parse(JSON.stringify(r.progresso)) as Routine['progresso']) : null, dias: [...r.dias] })),
    lembrete: { ...db.settings.lembreteRotina, dias: [...db.settings.lembreteRotina.dias] },
    pausadas: JSON.parse(JSON.stringify(pausadas(db))) as Pausadas,
  }
}
export function voltarRetrato(d: DB, x: ReturnType<typeof retratoRotinas>) {
  for (const s of x.rotinas) {
    const r = d.routines.find((y) => y.id === s.id)
    if (r) {
      r.progresso = s.progresso
      r.dias = s.dias
    }
  }
  d.settings.lembreteRotina = x.lembrete
  d.settings['rotinasPausadas'] = x.pausadas
}

// ─────────────────────────── estimativas do player ───────────────────────────
/** Minutos por km de cada passo no áudio guiado (sem GPS: estimativa pelo tipo do passo). */
const MIN_POR_KM: Partial<Record<BlocoTipo, number>> = { corre: 6.75, anda: 11, aquece: 11, solta: 11 }

/** Distância estimada pelos passos feitos (corrida e caminhada). */
export function kmEstimado(passos: Passo[], segPorPasso: number[]) {
  let km = 0
  passos.forEach((p, i) => {
    const mpk = MIN_POR_KM[p.tipo]
    if (mpk) km += segPorPasso[i] / 60 / mpk
  })
  return Math.round(km * 100) / 100
}

/** Onde o treino conta (natação e academia precisam do lugar da lista TB3). */
export function lugarDoTreino(db: DB, r: Routine): string | null {
  if (r.modalidade === 'natacao') return db.professionals.find((p) => p.id === r.responsavel.profissionalId)?.placeId ?? 'raia-mansa'
  if (r.modalidade === 'academia') return 'academia-bairro'
  if (r.modalidade === 'corrida' || r.modalidade === 'caminhada') return 'pacificador'
  return null
}

/** Treino da rotina por semana e número (pra abrir o player de qualquer treino). */
export function treinoDa(r: Routine, semana?: number, n?: number) {
  if (semana && n) return r.treinos.find((t) => t.semana === semana && t.n === n) ?? null
  const m = r.progresso
  if (m) {
    const daSemana = r.treinos.filter((t) => t.semana === m.semanaAtual)
    return daSemana.find((t) => !m.feitos.some((f) => f.treino === t.n)) ?? daSemana[0] ?? r.treinos[0] ?? null
  }
  return r.treinos[0] ?? null
}

/** Semanas da trilha (1..N) com o estado de cada uma. */
export function trilhaDa(r: Routine, semanaAtual: number) {
  return Array.from({ length: r.semanas }, (_, i) => {
    const s = i + 1
    return { s, estado: s < semanaAtual ? ('feita' as const) : s === semanaAtual ? ('agora' as const) : ('futura' as const), meta: s === r.semanas }
  })
}

/** Ano/semana: o dia da semana de hoje como sigla do plano. */
export const hojeId = (db: DB) => diaIdDe(diaSemana(S.hoje(db)))

/** Link do player de passos (sozinho com áudio guiado). */
export const linkPlayer = (id: string, semana?: number, n?: number) => `/rotinas/treino?rotina=${encodeURIComponent(id)}${semana && n ? `&semana=${semana}&n=${n}` : ''}`

/** O XP da missão que a rotina vale (o número vem do texto da missão: "(+150 XP)"). */
export function xpDaMissao(r: Routine): number | null {
  const m = r.missao?.match(/\+(\d+)\s*XP/)
  return m ? Number(m[1]) : null
}
