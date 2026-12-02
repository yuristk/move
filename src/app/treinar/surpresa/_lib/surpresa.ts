// Treino surpresa: qual mostrar, quem já registrou, o "Boa!" (0 XP) em cada registro,
// o texto do registro e o rascunho da foto (só neste aparelho, até registrar).
import type { DB, Group, Person, Surprise } from '@/lib/types'
import * as S from '@/lib/selectors'
import { DIAS_CURTOS, MESES_CURTOS, diaBR, diaSemana, horaCurta, ms } from '@/lib/economy'
import { chaveDaSessao } from '@/lib/persist'

export interface Registro {
  personId: string
  em: string
  foto: string
  selfie: string
  texto: string
  person: Person
}

export interface Vista {
  tipo: 'aberta' | 'nenhuma'
  surprise: Surprise | null
  grupo: Group | null
  registros: Registro[]
  total: number
  euRegistrei: boolean
}

/** A surpresa aberta agora (a do grupo pedido, a de um grupo fixado ou a primeira) ou nenhuma. */
export function vistaSurpresa(db: DB, grupoId: string | null): Vista {
  const abertas = db.surprises
    .filter((s) => ms(s.avisoEm) <= ms(db.clock) && ms(db.clock) <= ms(s.ate))
    .filter((s) => S.meusGrupos(db).some((g) => g.id === s.grupoId))
    .sort((a, b) => ms(b.avisoEm) - ms(a.avisoEm))
  const s = (grupoId ? abertas.find((x) => x.grupoId === grupoId) : null) ?? abertas[0]
  if (!s) return { tipo: 'nenhuma', surprise: null, grupo: null, registros: [], total: 0, euRegistrei: false }
  const a = S.surpresaAberta(db, s.grupoId)
  if (!a) return { tipo: 'nenhuma', surprise: null, grupo: null, registros: [], total: 0, euRegistrei: false }
  return { tipo: 'aberta', surprise: a.surprise, grupo: a.grupo, registros: a.registros as Registro[], total: Math.max(a.total, a.registros.length), euRegistrei: a.euRegistrei }
}

/** As surpresas que já passaram nos meus grupos (a mais nova primeiro). */
export function surpresasPassadas(db: DB) {
  const meus = new Set(S.meusGrupos(db).map((g) => g.id))
  return db.surprises
    .filter((s) => meus.has(s.grupoId) && ms(s.ate) < ms(db.clock))
    .sort((a, b) => ms(b.avisoEm) - ms(a.avisoEm))
    .map((s) => ({ s, grupo: S.grupo(db, s.grupoId) ?? null, registros: s.registros.map((r) => ({ ...r, person: S.pessoa(db, r.personId) })).filter((r) => !!r.person) }))
}

/** "do Trio" / "da Caminhada com a Jú" */
export function doGrupoCurto(g: Group | null) {
  if (!g) return 'do grupo'
  if (/^trio/i.test(g.nome)) return 'do Trio'
  return `${/^(caminhada|corrida|turma|galera|natação|academia)/i.test(g.nome) ? 'da' : 'do'} ${g.nome}`
}
/** "Trio" / "grupo" pro "Só o Trio vê" */
export const apelidoGrupo = (g: Group | null) => (g && /^trio/i.test(g.nome) ? 'Trio' : 'grupo')

/** "sáb, 6h04" */
export function diaHora(iso: string) {
  return `${DIAS_CURTOS[diaSemana(diaBR(iso))]}, ${horaCurta(iso)}`
}

/** "qui, 19 nov" */
export function diaData(iso: string) {
  const [, m, d] = diaBR(iso).split('-').map(Number)
  return `${DIAS_CURTOS[diaSemana(diaBR(iso))]}, ${d} ${MESES_CURTOS[m - 1]}`
}

/** O id do "Boa!" de um registro (reação sem XP, como a de pessoa pra pessoa). */
export const idRegistro = (s: Surprise, personId: string) => `${s.id}:${personId}`

/** O texto do meu registro: o treino de hoje, se já teve; senão, o status que marquei. */
export function textoDoMeuRegistro(db: DB) {
  const hoje = diaBR(db.clock)
  const t = db.activities
    .filter((a) => a.personId === db.meId && diaBR(a.inicio) === hoje && ms(a.inicio) <= ms(db.clock))
    .sort((a, b) => ms(b.inicio) - ms(a.inicio))[0]
  if (t) {
    const nomes: Record<string, string> = { corrida: 'corrida', caminhada: 'caminhada', academia: 'academia', natacao: 'natação', funcional: 'funcional', 'em-casa': 'treino em casa' }
    const km = t.km ? ` de ${t.km.toFixed(1).replace('.', ',')} km` : t.metros ? ` de ${t.metros} m` : ''
    return `${nomes[t.modalidade] ?? 'treino'}${km}${t.emGrupo ? ' junto' : ''}`
  }
  return S.me(db).status?.texto ?? 'treino de hoje'
}

// ───────────────────────────── rascunho da foto (só neste aparelho) ─────────────────────────────
export interface Rascunho {
  surpriseId: string
  meId: string
  foto: string | null
  selfie: string | null
  em: string | null // hora da simulação em que tirou a foto
  trocado: boolean
}
// por sessão (conta ou visitante): o rascunho de uma conta não aparece pra outra no mesmo aparelho
const CHAVE = () => chaveDaSessao('tb3:surpresa-rascunho:v1')
export function lerRascunho(surpriseId: string, meId: string): Rascunho | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(CHAVE()) ?? 'null') as Rascunho | null
    return r && r.surpriseId === surpriseId && r.meId === meId ? r : null
  } catch {
    return null
  }
}
export function salvarRascunho(r: Rascunho | null) {
  try {
    if (r) sessionStorage.setItem(CHAVE(), JSON.stringify(r))
    else sessionStorage.removeItem(CHAVE())
  } catch {
    // sem espaço: segue só na memória
  }
}
