// Lógica de leitura da tela Sua evolução (CEvolucao). Só lê o DB: nada aqui muda o estado.
// Períodos (semana, mês, ano), colunas do gráfico, números escolhidos e comparação com o período anterior.
import type { Activity, DB, Modalidade, Person } from '@/lib/types'
import * as S from '@/lib/selectors'
import { resumoPremio } from '../../avisos/_lib/avisos'
import { addDias, diaBR, diaSemana, difDias, fmtHoras, fmtKm, fmtRitmo, horaCurta, mesDe, segundaDe, MESES, MESES_CURTOS } from '@/lib/economy'
import { gEu } from '@/lib/pessoa'

export type Periodo = 'semana' | 'mes' | 'ano'
export type Grafico = 'barras' | 'linha'
export type NumeroId = 'km' | 'tempo' | 'grupo' | 'sequencia' | 'treinos' | 'ritmo' | 'dias' | 'horario' | 'meta'

export interface EvolucaoAjustes {
  periodo: Periodo
  grafico: Grafico
  numeros: NumeroId[]
}

export const NUMEROS_PADRAO: NumeroId[] = ['km', 'tempo', 'grupo', 'sequencia']
export const AJUSTES_PADRAO: EvolucaoAjustes = { periodo: 'mes', grafico: 'barras', numeros: NUMEROS_PADRAO }

/** Catálogo dos números que a pessoa pode escolher (ordem do Editar). `jogo`: some no modo Zen. */
export const NUMEROS: { id: NumeroId; nome: string; desc: string; jogo?: boolean }[] = [
  { id: 'km', nome: 'Distância', desc: 'km somados no período' },
  { id: 'tempo', nome: 'Tempo em movimento', desc: 'a soma do tempo dos treinos' },
  { id: 'grupo', nome: 'Treinos em grupo', desc: 'quantos foram com alguém' },
  { id: 'sequencia', nome: 'Sequência do grupo', desc: 'semanas seguidas do seu grupo', jogo: true },
  { id: 'treinos', nome: 'Treinos', desc: 'quantos treinos no período' },
  { id: 'ritmo', nome: 'Ritmo médio na corrida', desc: 'min/km, só seu' },
  { id: 'dias', nome: 'Dias com treino', desc: 'dias diferentes em que você se mexeu' },
  { id: 'horario', nome: 'Horário favorito', desc: 'a hora em que você mais treina' },
  { id: 'meta', nome: 'Semanas com a meta', desc: 'na temporada, a sua meta de dias' },
]
export const MAX_NUMEROS = 6

const PERIODOS: Periodo[] = ['semana', 'mes', 'ano']
const GRAFICOS: Grafico[] = ['barras', 'linha']

/** Ajustes da tela salvos em db.settings.evolucao (com padrão seguro para estado antigo). */
export function ajustesEvolucao(db: DB): EvolucaoAjustes {
  const x = (db.settings.evolucao ?? {}) as Partial<EvolucaoAjustes>
  const ids = new Set(NUMEROS.map((n) => n.id))
  const numeros = Array.isArray(x.numeros) ? x.numeros.filter((n): n is NumeroId => ids.has(n as NumeroId)).slice(0, MAX_NUMEROS) : NUMEROS_PADRAO
  return {
    periodo: PERIODOS.includes(x.periodo as Periodo) ? (x.periodo as Periodo) : AJUSTES_PADRAO.periodo,
    grafico: GRAFICOS.includes(x.grafico as Grafico) ? (x.grafico as Grafico) : AJUSTES_PADRAO.grafico,
    numeros: numeros.length ? numeros : NUMEROS_PADRAO,
  }
}

/** Grava um pedaço dos ajustes (use dentro de update). */
export function salvarAjustes(d: DB, parte: Partial<EvolucaoAjustes>) {
  d.settings.evolucao = { ...ajustesEvolucao(d), ...parte }
}

// ─────────────────────────── intervalos ───────────────────────────
export interface Intervalo {
  de: string
  ate: string
  periodo: Periodo
}

export function intervalo(db: DB, periodo: Periodo, quando: string = db.clock): Intervalo {
  if (periodo === 'semana') {
    const de = segundaDe(quando)
    return { de, ate: addDias(de, 6), periodo }
  }
  if (periodo === 'mes') {
    const m = mesDe(quando)
    return { de: m.de, ate: m.ate, periodo }
  }
  const ano = diaBR(quando).slice(0, 4)
  return { de: `${ano}-01-01`, ate: `${ano}-12-31`, periodo }
}

export function anterior(i: Intervalo): Intervalo {
  if (i.periodo === 'semana') return { de: addDias(i.de, -7), ate: addDias(i.de, -1), periodo: 'semana' }
  if (i.periodo === 'mes') {
    const m = mesDe(addDias(i.de, -1))
    return { de: m.de, ate: m.ate, periodo: 'mes' }
  }
  const ano = Number(i.de.slice(0, 4)) - 1
  return { de: `${ano}-01-01`, ate: `${ano}-12-31`, periodo: 'ano' }
}

const nomeMes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1]
const Cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** "Novembro", "Semana · 23 a 29 nov", "2026". */
export function rotuloPeriodo(i: Intervalo) {
  if (i.periodo === 'mes') return Cap(nomeMes(i.de))
  if (i.periodo === 'ano') return i.de.slice(0, 4)
  const [, m1, d1] = i.de.split('-').map(Number)
  const [, m2, d2] = i.ate.split('-').map(Number)
  return m1 === m2 ? `Semana · ${d1} a ${d2} ${MESES_CURTOS[m2 - 1]}` : `Semana · ${d1} ${MESES_CURTOS[m1 - 1]} a ${d2} ${MESES_CURTOS[m2 - 1]}`
}
/** "no mês", "na semana", "no ano". */
export const noPeriodo = (p: Periodo) => (p === 'semana' ? 'na semana' : p === 'mes' ? 'no mês' : 'no ano')
/** "outubro", "a semana passada", "2025". */
export function nomeAnterior(i: Intervalo) {
  const a = anterior(i)
  if (i.periodo === 'mes') return nomeMes(a.de)
  if (i.periodo === 'semana') return 'a semana passada'
  return a.de.slice(0, 4)
}

// ─────────────────────────── resumo do período ───────────────────────────
export interface ModalidadeResumo {
  modalidade: Modalidade
  treinos: number
  km: number
  minutos: number
  mediaMin: number
  ritmo: number | null
  metros: number
}

export interface ResumoPeriodo {
  intervalo: Intervalo
  treinos: Activity[]
  total: number
  emGrupo: number
  sozinho: number
  km: number
  minutos: number
  dias: number
  ritmoCorrida: number | null
  horarioFavorito: string | null
  porModalidade: ModalidadeResumo[]
  comQuem: { person: Person; juntos: number; grupoId: string | null; grupoNome: string | null }[]
}

function ritmoDe(ts: Activity[]) {
  const ok = ts.filter((a) => a.km && a.tempoSeg)
  const km = ok.reduce((s, a) => s + (a.km ?? 0), 0)
  const seg = ok.reduce((s, a) => s + (a.tempoSeg ?? 0), 0)
  return km > 0 ? seg / km : null
}

export function resumoPeriodo(db: DB, i: Intervalo): ResumoPeriodo {
  const ts = S.treinosDe(db, db.meId, i.de, i.ate)
  const mods = Array.from(new Set(ts.map((a) => a.modalidade)))
  const porModalidade = mods
    .map((m) => {
      const x = ts.filter((a) => a.modalidade === m)
      const minutos = x.reduce((s, a) => s + a.duracaoMin, 0)
      return { modalidade: m, treinos: x.length, km: Math.round(x.reduce((s, a) => s + (a.km ?? 0), 0) * 10) / 10, minutos, mediaMin: Math.round(minutos / x.length), ritmo: ritmoDe(x), metros: x.reduce((s, a) => s + (a.metros ?? 0), 0) }
    })
    .sort((a, b) => b.treinos - a.treinos || b.minutos - a.minutos)
  const juntos: Record<string, number> = {}
  for (const a of ts) for (const id of a.comIds) if (id !== db.meId) juntos[id] = (juntos[id] ?? 0) + 1
  const grupos = S.meusGrupos(db)
  const comQuem = Object.entries(juntos)
    .map(([id, n]) => {
      const g = grupos.find((x) => S.membros(db, x.id).some((p) => p.id === id)) ?? null
      return { person: S.pessoa(db, id) as Person, juntos: n, grupoId: g?.id ?? null, grupoNome: g?.nome ?? null }
    })
    .filter((x) => x.person)
    .sort((a, b) => b.juntos - a.juntos)
  const horas: Record<string, number> = {}
  for (const a of ts) {
    const h = horaCurta(a.inicio)
    horas[h] = (horas[h] ?? 0) + 1
  }
  const fav = Object.entries(horas).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  return {
    intervalo: i,
    treinos: ts,
    total: ts.length,
    emGrupo: ts.filter((a) => a.emGrupo).length,
    sozinho: ts.filter((a) => !a.emGrupo).length,
    km: Math.round(ts.reduce((s, a) => s + (a.km ?? 0), 0) * 10) / 10,
    minutos: ts.reduce((s, a) => s + a.duracaoMin, 0),
    dias: new Set(ts.map((a) => diaBR(a.inicio))).size,
    ritmoCorrida: ritmoDe(ts.filter((a) => a.modalidade === 'corrida')),
    horarioFavorito: fav,
    porModalidade,
    comQuem,
  }
}

// ─────────────────────────── colunas do gráfico ───────────────────────────
export interface Coluna {
  key: string
  label: string
  sub: string
  grupo: number
  sozinho: number
  /** o treino de hoje que ainda vai acontecer (bloco tracejado) */
  hoje: boolean
  atual: boolean
  futuro: boolean
  /** meta batida nessa coluna (semanas do mês); null quando não se aplica */
  meta: boolean | null
  aria: string
}

const DIAS_NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const DIAS_COL = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Tem treino de grupo marcado pra hoje que ainda não foi feito? (bloco "hoje" tracejado) */
export function treinoMarcadoHoje(db: DB) {
  const t = S.treinoDeAgora(db)
  return t && diaBR(t.session.inicio) === S.hoje(db) ? t : null
}

export function colunas(db: DB, i: Intervalo): Coluna[] {
  const hj = S.hoje(db)
  const tm = treinoMarcadoHoje(db)
  const marcado = !!tm
  const meta = db.settings.metaSemana
  const desde = S.me(db).desde
  const ts = S.treinosDe(db, db.meId, i.de, i.ate)
  const entre = (a: string, b: string) => ts.filter((x) => diaBR(x.inicio) >= a && diaBR(x.inicio) <= b)
  if (i.periodo === 'semana') {
    return Array.from({ length: 7 }, (_, k) => {
      const dia = addDias(i.de, k)
      const x = entre(dia, dia)
      const g = x.filter((a) => a.emGrupo).length
      const s = x.length - g
      const atual = dia === hj
      const hoje = atual && marcado
      const futuro = dia > hj
      const ds = diaSemana(dia)
      return {
        key: dia,
        label: atual ? 'Hoje' : DIAS_COL[ds],
        // no dia de hoje com treino marcado, a hora dele (6h15); cabe na coluna estreita
        sub: x.length ? plural(x.length, 'treino', 'treinos') : hoje && tm ? horaCurta(tm.session.inicio) : futuro ? '' : '—',
        grupo: g,
        sozinho: s,
        hoje,
        atual,
        futuro,
        meta: null,
        aria: `${DIAS_NOME[ds]}, ${Number(dia.slice(8))}: ${x.length ? `${plural(x.length, 'treino', 'treinos')} (${g} em grupo, ${s} ${gEu(db, 'sozinho', 'sozinha')})` : 'sem treino'}${hoje ? ', com treino marcado hoje' : ''}`,
      }
    })
  }
  if (i.periodo === 'mes') {
    const out: Coluna[] = []
    let n = 0
    for (let s = segundaDe(i.de); s <= i.ate; s = addDias(s, 7)) {
      const fim = addDias(s, 6)
      const x = entre(s, fim)
      if ((s < i.de && !x.length) || s > hj || (fim < desde && !x.length)) continue
      n++
      const atual = hj >= s && hj <= fim
      const g = x.filter((a) => a.emGrupo).length
      const so = x.length - g
      // a meta olha a semana inteira (mesmo quando a semana atravessa o mês)
      const dias = new Set(S.treinosDe(db, db.meId, s, fim).map((a) => diaBR(a.inicio))).size
      const hoje = atual && marcado
      out.push({
        key: s,
        label: atual ? 'Esta' : `Sem ${n}`,
        sub: `${hoje ? `${x.length} + hoje` : plural(x.length, 'treino', 'treinos')}`,
        grupo: g,
        sozinho: so,
        hoje,
        atual,
        futuro: false,
        meta: dias >= meta ? true : atual ? null : false,
        aria: `${atual ? 'esta semana' : `semana ${n}`}, ${plural(x.length, 'treino', 'treinos')} (${g} em grupo, ${so} ${gEu(db, 'sozinho', 'sozinha')})${hoje ? ' e o treino de hoje marcado' : ''}`,
      })
    }
    return out
  }
  // ano: meses com treino (ou da temporada) até o fim da temporada
  const t = db.seasons.find((x) => x.status === 'ativa') ?? db.seasons[0]
  const ano = i.de.slice(0, 4)
  const primeiro = ts.length ? ts.map((a) => diaBR(a.inicio)).sort()[0] : hj
  let ini = Math.min(Number(primeiro.slice(5, 7)), t.inicio.startsWith(ano) ? Number(t.inicio.slice(5, 7)) : 12, Number(hj.slice(5, 7)))
  let fimM = Math.max(Number(hj.slice(5, 7)), t.fim.startsWith(ano) ? Number(t.fim.slice(5, 7)) : 1)
  if (fimM - ini < 2) {
    ini = Math.max(1, Math.min(ini, fimM - 2))
    fimM = Math.min(12, Math.max(fimM, ini + 2))
  }
  const out: Coluna[] = []
  for (let m = ini; m <= fimM; m++) {
    const mm = String(m).padStart(2, '0')
    const de = `${ano}-${mm}-01`
    const md = mesDe(de)
    const x = entre(md.de, md.ate)
    const g = x.filter((a) => a.emGrupo).length
    const so = x.length - g
    const atual = hj >= md.de && hj <= md.ate
    const futuro = md.de > hj
    out.push({
      key: de,
      label: Cap(MESES_CURTOS[m - 1]),
      sub: futuro ? '' : plural(x.length, 'treino', 'treinos'),
      grupo: g,
      sozinho: so,
      hoje: atual && marcado,
      atual,
      futuro,
      meta: null,
      aria: `${MESES[m - 1]}: ${plural(x.length, 'treino', 'treinos')} (${g} em grupo, ${so} ${gEu(db, 'sozinho', 'sozinha')})`,
    })
  }
  return out
}

/** Linha de baixo do cartão: meta batida no período. */
export function linhaMeta(db: DB, i: Intervalo, cols: Coluna[]) {
  const meta = db.settings.metaSemana
  if (i.periodo === 'mes') {
    // a semana de agora só entra na conta quando a meta já foi batida
    const com = cols.filter((c) => c.meta !== null)
    const batidas = com.filter((c) => c.meta).length
    if (!com.length) return { forte: `Meta de ${meta} dias por semana.`, leve: 'O primeiro treino já conta.' }
    return { forte: `Meta batida em ${batidas} de ${com.length} ${com.length === 1 ? 'semana' : 'semanas'}.`, leve: batidas ? 'Boa!' : 'Bora, uma semana de cada vez.' }
  }
  if (i.periodo === 'semana') {
    const dias = new Set(S.treinosDe(db, db.meId, i.de, i.ate).map((a) => diaBR(a.inicio))).size
    if (dias >= meta) return { forte: `Meta da semana batida: ${dias} de ${meta} dias.`, leve: 'Boa!' }
    const falta = meta - dias
    return { forte: `${dias} de ${meta} dias na semana.`, leve: `Falta${falta > 1 ? 'm' : ''} ${falta} pra meta.` }
  }
  const mp = S.metaPessoal(db)
  return { forte: `Meta batida em ${mp.batidas} de ${mp.total} semanas da temporada.`, leve: mp.batidas ? 'Boa!' : 'Bora, uma semana de cada vez.' }
}

// ─────────────────────────── calendário ───────────────────────────
export function calendario(db: DB, quando: string) {
  const r = S.resumoMes(db, db.meId, quando)
  const de = mesDe(quando).de
  const vazios = diaSemana(de)
  const hj = S.hoje(db)
  const marcado = treinoMarcadoHoje(db)
  const grupo = r.calendario.filter((c) => c.tipo === 'grupo')
  const sozinho = r.calendario.filter((c) => c.tipo === 'sozinho')
  // dia de grupo favorito (conta o treino marcado hoje; empate fica com o dia de hoje)
  const porDia: Record<number, number[]> = {}
  for (const c of grupo) (porDia[c.semana] ??= []).push(c.n)
  const hojeNoMes = hj >= de && hj <= mesDe(quando).ate
  const hojeGrupo = hojeNoMes && !!marcado?.grupo && !grupo.some((c) => c.dia === hj)
  if (hojeGrupo) (porDia[diaSemana(hj)] ??= []).push(-1)
  const fav = Object.entries(porDia).sort((a, b) => b[1].length - a[1].length || (Number(b[0]) === diaSemana(hj) ? 1 : 0) - (Number(a[0]) === diaSemana(hj) ? 1 : 0))[0]
  let frase: { forte: string; leve: string } | null = null
  if (fav && fav[1].length >= 2) {
    const nome = Cap(DIAS_NOME[Number(fav[0])])
    const dias = fav[1].map((n) => (n === -1 || (hojeNoMes && n === Number(hj.slice(8))) ? 'hoje' : String(n)))
    const lista = dias.length === 1 ? dias[0] : `${dias.slice(0, -1).join(', ')} e ${dias[dias.length - 1]}`
    frase = { forte: `${nome} é dia de grupo:`, leve: lista }
  } else if (!grupo.length && !sozinho.length) {
    frase = { forte: 'Nenhum treino ainda.', leve: 'O primeiro aparece aqui.' }
  }
  const nomesDias = (lista: typeof grupo) => {
    const ns = lista.map((c) => c.n)
    return ns.length === 1 ? String(ns[0]) : `${ns.slice(0, -1).join(', ')} e ${ns[ns.length - 1]}`
  }
  const aria = `${Cap(r.mes)}: ${grupo.length} ${grupo.length === 1 ? 'treino' : 'treinos'} em grupo${grupo.length ? ` (dias ${nomesDias(grupo)})` : ''} e ${sozinho.length} ${gEu(db, 'sozinho', 'sozinha')}${sozinho.length ? ` (dias ${nomesDias(sozinho)})` : ''}.${hojeNoMes ? ` Hoje é ${DIAS_NOME[diaSemana(hj)]}, ${Number(hj.slice(8))}${marcado ? `, com ${marcado.session.titulo.toLowerCase()}` : ''}.` : ''}`
  return { mes: Cap(r.mes), vazios, dias: r.calendario, grupo: grupo.length, sozinho: sozinho.length, frase, aria }
}

// ─────────────────────────── comparação por modalidade ───────────────────────────
export const NOME_MODALIDADE: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Em casa' }
export const FOTO_MODALIDADE: Record<Modalidade, { src: string; alt: string; pos: string }> = {
  corrida: { src: '/fotos/casal.jpg', alt: 'Casal correndo lado a lado sob um viaduto', pos: 'center 20%' },
  academia: { src: '/fotos/academia.jpg', alt: 'Dupla virando pneu na academia', pos: '45% center' },
  caminhada: { src: '/fotos/caminhada.jpg', alt: 'Amigas caminhando juntas na rua', pos: 'center 35%' },
  natacao: { src: '/fotos/noite.jpg', alt: 'Treino à noite, depois da piscina', pos: 'center 40%' },
  funcional: { src: '/fotos/movimento.jpg', alt: 'Treino funcional ao ar livre', pos: 'center 50%' },
  'em-casa': { src: '/fotos/tenis.jpg', alt: 'Tênis pronto pra treinar em casa', pos: 'center 50%' },
}

export interface ModalidadeLinha {
  modalidade: Modalidade
  titulo: string
  linha: string
  comparacao: { texto: string; dir: 'up' | 'down' | 'eq' | 'new' } | null
}

export function linhasModalidade(atual: ResumoPeriodo, antes: ResumoPeriodo, nomeAntes: string): ModalidadeLinha[] {
  return atual.porModalidade.map((m) => {
    const prev = antes.porModalidade.find((x) => x.modalidade === m.modalidade)
    let linha = ''
    if (m.modalidade === 'corrida' || m.modalidade === 'caminhada') {
      linha = `${plural(m.treinos, 'treino', 'treinos')}${m.ritmo ? ` · ritmo ${fmtRitmo(m.ritmo)}` : m.km ? ` · ${fmtKm(m.km)} km` : ''}`
    } else if (m.modalidade === 'natacao') {
      linha = `${plural(m.treinos, 'treino', 'treinos')}${m.metros ? ` · ${(m.metros / 1000).toFixed(1).replace('.', ',')} km` : ''}`
    } else linha = `${plural(m.treinos, 'sessão', 'sessões')} de ${m.mediaMin} min`
    let comparacao: ModalidadeLinha['comparacao'] = null
    if (!prev) comparacao = antes.total ? { texto: 'primeira vez', dir: 'new' } : null
    else if (m.ritmo && prev.ritmo && (m.modalidade === 'corrida' || m.modalidade === 'caminhada')) {
      const dif = Math.round(prev.ritmo - m.ritmo)
      comparacao = dif === 0 ? { texto: 'mesmo ritmo', dir: 'eq' } : dif > 0 ? { texto: `${dif} s mais rápido`, dir: 'up' } : { texto: `${-dif} s a mais por km`, dir: 'down' }
    } else {
      const dif = m.treinos - prev.treinos
      // curto, numa linha só (como "12 s mais rápido"): "1 sessão a menos", "2 treinos a mais"
      const un = (k: number) => (m.modalidade === 'corrida' || m.modalidade === 'caminhada' || m.modalidade === 'natacao' ? plural(k, 'treino', 'treinos') : plural(k, 'sessão', 'sessões'))
      comparacao = dif === 0 ? { texto: nomeAntes.startsWith('a ') ? `igual à ${nomeAntes.slice(2)}` : `igual a ${nomeAntes}`, dir: 'eq' } : dif > 0 ? { texto: `${un(dif)} a mais`, dir: 'up' } : { texto: `${un(-dif)} a menos`, dir: 'down' }
    }
    return { modalidade: m.modalidade, titulo: NOME_MODALIDADE[m.modalidade], linha, comparacao }
  })
}

// ─────────────────────────── números ───────────────────────────
export const fmt = { km: fmtKm, horas: fmtHoras, ritmo: fmtRitmo }

/** "Fecha a trilha por volta de 21 dez" e afins (modo Completo). */
export function fraseProjecao(db: DB) {
  const p = S.projecaoFim(db)
  const nivel = S.passe(db).nivel
  if (nivel >= 50) return { pre: 'Trilha fechada.', forte: 'Agora é a trilha extra' }
  if (!p.data) return { pre: 'No seu ritmo, a projeção aparece', forte: 'depois do 1º treino' }
  const [, m, d] = p.data.split('-').map(Number)
  if (p.fecha) return { pre: 'Fecha a trilha por volta de', forte: `${d} ${MESES_CURTOS[m - 1]}` }
  return { pre: 'No seu ritmo, chega ao', forte: `nível ${p.nivelNoFim} até o fim` }
}

/** XP somado na semana da temporada de agora (+420 XP na semana). */
export function xpDaSemana(db: DB) {
  const sem = S.temporadaAgora(db).semana
  return db.xpEvents.filter((e) => e.personId === db.meId && e.semana === sem).reduce((s, e) => s + e.xp, 0)
}

/** Nome curto do prêmio: 'Kit Reta Final: Turbo 24 h + medalha "Reta Final"' → 'Reta Final: Turbo 24 h + medalha'. */
export function nomeCurtoPremio(nome: string) {
  let n = resumoPremio(nome).replace(/^Kit\s+/, '')
  if (n.includes(':')) n = n.replace(/\s+"[^"]*"\s*$/, '')
  // aspas tipográficas: "Sol de Dezembro" → “Sol de Dezembro”
  return n.replace(/"([^"]*)"/g, '\u201c$1\u201d')
}

export const diasDesde = (db: DB, dia: string) => difDias(dia, S.hoje(db))

/** "falta 1 treino" / "faltam uns 3 treinos" (modo Leve: o passe em treinos, sem XP). */
export function faltamTreinos(n: number) {
  return n <= 1 ? 'falta 1 treino' : `faltam uns ${n} treinos`
}
