// Os números da prévia da tela do treino, tirados do estado (não do desenho): o seu ritmo das últimas
// corridas, a meta e o horário do próximo treino do grupo, quem treina com você e o XP que ele rende.
import type { DB, Person } from '@/lib/types'
import * as S from '@/lib/selectors'
import { addMin, fmtNum, fmtRitmo, fmtTempo, horaCurta, levelForXP, ms, previsaoXP } from '@/lib/economy'
import type { Campo, ModTela } from './campos'

export interface Amostra {
  km: number
  meta: number
  pct: number
  tempoSeg: number
  ritmo: number // s/km
  horario: string
  passos: number
  calorias: number
  bpm: number
  quem: Person[]
  apelido: string // 'trio', 'grupo'
  garantido: number
  total: number
  nivel: number
  // natação
  voltas: number
  voltasTotal: number
  metros: number
  ritmo100: string
  serie: string
  natSeg: number
  // academia
  comecou: string
  durAcad: number
  acadSeg: number
}

const fmtKm1 = (km: number) => km.toFixed(1).replace('.', ',')

export function amostra(db: DB): Amostra {
  const me = S.me(db)
  const todas = db.activities.filter((a) => a.personId === me.id && a.validado && (a.modalidade === 'corrida' || a.modalidade === 'caminhada') && a.km && a.tempoSeg).sort((a, b) => ms(b.inicio) - ms(a.inicio))
  const daMod = todas.filter((a) => a.modalidade === (db.settings.modalidadeLembrada === 'caminhada' ? 'caminhada' : 'corrida'))
  const corridas = (daMod.length ? daMod : todas).slice(0, 3)
  const kmT = corridas.reduce((s, a) => s + (a.km ?? 0), 0)
  const segT = corridas.reduce((s, a) => s + (a.tempoSeg ?? 0), 0)
  // sem corrida ainda: o ritmo de quem está começando (caminhada leve), só pra prévia
  const ritmo = kmT > 0 ? Math.round(segT / kmT) : db.settings.modalidadeLembrada === 'corrida' ? 420 : 660
  const agora = S.treinoDeAgora(db)?.session
  const prox = S.proximasSessoes(db).map((x) => x.session).find((s) => s.modalidade === 'corrida' || s.modalidade === 'caminhada')
  const sess = agora && (agora.modalidade === 'corrida' || agora.modalidade === 'caminhada') ? agora : (prox ?? null)
  const meta = sess?.metaKm ?? 5
  const km = Math.round(meta * 0.64 * 10) / 10
  const tempoSeg = Math.round(km * ritmo)
  const inicio = sess?.inicio ?? db.clock
  const grupo = sess?.grupoId ? S.grupo(db, sess.grupoId) : S.grupoPrincipal(db)
  // em ordem alfabética: quem tá com você aparece sem ranking
  const quem = grupo ? S.membros(db, grupo.id).filter((p) => p.id !== me.id).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')).slice(0, 3) : []
  const prev = previsaoXP(db, sess?.id ?? null, !sess)
  // natação: o plano do dia (16 voltas de 25 m) lá pelo meio
  const nat = db.activities.filter((a) => a.personId === me.id && a.modalidade === 'natacao' && a.metros).sort((a, b) => ms(b.inicio) - ms(a.inicio))[0]
  const seg100 = nat?.metros ? Math.round(((nat.duracaoMin * 60) / nat.metros) * 100) : 200
  const voltas = 11
  const metros = voltas * 25
  // academia: o próximo treino de academia (ou agora), lá pelos 85%
  const acad = S.proximasSessoes(db)
    .map((x) => x.session)
    .find((s) => s.modalidade === 'academia')
  const durAcad = acad?.duracaoMin ?? 50
  return {
    km,
    meta,
    pct: 64,
    tempoSeg,
    ritmo,
    horario: horaCurta(addMin(inicio, tempoSeg / 60)),
    passos: Math.round((km * (db.settings.modalidadeLembrada === 'caminhada' ? 1400 : 1000)) / 10) * 10,
    calorias: Math.round(km * 62),
    bpm: 148,
    quem,
    apelido: grupo && /^trio/i.test(grupo.nome) ? 'trio' : 'grupo',
    garantido: prev.garantido,
    total: prev.total,
    nivel: levelForXP(me.xp),
    voltas,
    voltasTotal: 16,
    metros,
    ritmo100: fmtRitmo(seg100),
    serie: '3 de 4',
    natSeg: Math.round((seg100 * metros) / 100),
    comecou: horaCurta(acad?.inicio ?? db.clock),
    durAcad,
    acadSeg: Math.round(durAcad * 60 * 0.846),
  }
}

/** O valor que cada campo mostra na prévia ("3,2 km", "19:44", "6:10/km"). */
export function valorDe(c: Campo, a: Amostra, saude: boolean): string {
  switch (c) {
    case 'distancia':
      return `${fmtKm1(a.km)} km`
    case 'tempo':
      return fmtTempo(a.tempoSeg)
    case 'ritmoAgora':
    case 'ritmoMedio':
      return `${fmtRitmo(a.ritmo)}/km`
    case 'horario':
      return a.horario
    case 'passos':
      return `${fmtNum(a.passos)} até agora`
    case 'calorias':
      return `${fmtNum(a.calorias)} kcal`
    case 'batimentos':
      return saude ? `${a.bpm} bpm` : 'Ligar a Saúde'
    case 'meta':
      return `${fmtKm1(a.meta)} km juntos`
    case 'metros':
      return `${a.metros} m`
    case 'voltas':
      return `${a.voltas} de ${a.voltasTotal}`
    case 'ritmo100':
      return `${a.ritmo100}/100 m`
    case 'serie':
      return a.serie
    case 'comecou':
      return a.comecou
    case 'faltam':
      return fmtTempo(a.durAcad * 60 - a.acadSeg)
    case 'juntos':
      return `${a.quem.length + 1} juntos`
    case 'quem':
      return a.quem.length ? `${S_nomes(a.quem)}, sem ranking` : 'quem entrar na sala'
    case 'xp':
      return `+${a.garantido} garantidos, o resto no fim`
  }
}

const S_nomes = (ps: Person[]) => (ps.length <= 1 ? (ps[0]?.nome ?? '') : `${ps.slice(0, -1).map((p) => p.nome).join(', ')} e ${ps[ps.length - 1].nome}`)
export const nomesE = S_nomes

/** O número curto que vai na miniatura ("3,2", "19:44"). */
export function numeroCurto(c: Campo, a: Amostra, saude: boolean): string {
  switch (c) {
    case 'distancia':
      return fmtKm1(a.km)
    case 'tempo':
      return fmtTempo(a.tempoSeg)
    case 'ritmoAgora':
    case 'ritmoMedio':
      return fmtRitmo(a.ritmo)
    case 'horario':
      return a.horario
    case 'passos':
      return fmtNum(a.passos)
    case 'calorias':
      return fmtNum(a.calorias)
    case 'batimentos':
      return saude ? String(a.bpm) : '–'
    case 'metros':
      return String(a.metros)
    case 'voltas':
      return String(a.voltas)
    case 'ritmo100':
      return a.ritmo100
    case 'serie':
      return '3/4'
    case 'comecou':
      return a.comecou
    case 'faltam':
      return fmtTempo(a.durAcad * 60 - a.acadSeg)
    case 'juntos':
      return String(a.quem.length + 1)
    default:
      return ''
  }
}

/** Frase da voz no km 3 (sem comparar ninguém). */
export function falaExemplo(mod: ModTela, a: Amostra, quem: 'ana' | 'roger' | 'nenhuma') {
  if (mod === 'natacao') return { quando: 'No fim da série 2 · sem comparar ninguém', texto: `Série 2 feita: ${8 * 25} metros. Agora, crawl. Descansa 30 segundos.` }
  if (mod === 'academia') return { quando: 'Aos 30 min · sem comparar ninguém', texto: `Trinta minutos de treino. Faltam ${Math.max(0, a.durAcad - 30)}. O ${a.apelido} tá junto, bora!` }
  const km3 = Math.min(3, Math.floor(a.meta))
  const falta = Math.max(0, Math.round((a.meta - km3) * 10) / 10)
  void quem
  return {
    quando: `No km ${km3} · sem comparar ninguém`,
    texto: `Km ${km3} em ${fmtTempo(km3 * a.ritmo)}, ritmo ${fmtRitmo(a.ritmo)}. O ${a.apelido} tá junto: ${falta > 0 ? `faltam ${String(falta).replace('.', ',')} km pra meta` : 'meta batida'}.`,
  }
}
