// Painel de demonstração: pular entre os momentos da história do Yuri e ligar/desligar o Premium.
// Tudo é feito com as funções da economia (src/data/momentos.ts), nunca com números soltos.
// Nas contas do Roger e da Ana, a história é a mesma com a pessoa da conta no centro: o estado vai ao mundo
// do Yuri, roda os passos e volta (src/data/mundo.ts). A identidade e o perfil editado das contas ficam.
import type { DB } from './types'
import { passosDepois, passosDomingo, passosFim } from '@/data/momentos'
import { ehConta, mundoDe, noMundoDoYuri, nomesAtuaisNosTextos, preservarIdentidades, preservarPerfil, textoDaConta } from '@/data/mundo'
import { buyPremium, cancelPremium, temPremium } from './economy'

export type MomentId = 'antes' | 'depois' | 'domingo' | 'fim'

export interface Moment {
  id: MomentId
  titulo: string
  quando: string
  descricao: string
  rota: string // tela pra abrir depois de aplicar
}

export const MOMENTS: Moment[] = [
  { id: 'antes', titulo: 'Antes da corrida', quando: 'Sáb, 28 nov · 5h50', descricao: '6.620 XP, passe no nível 39 (110/190), desafio do Trio 3/4, sequência de 4 semanas, 5 missões prontas (+140). Roger já chegou na praça e a Ana tá indo.', rota: '/' },
  { id: 'depois', titulo: 'Depois da corrida', quando: 'Sáb, 28 nov · 6h50', descricao: 'Corrida de 5,0 km em 31:02 com Roger e Ana: +270 XP, nível 40 Reta Final (Turbo 24 h + medalha), desafio 4/4, sequência de 5 semanas. Missões prontas: +150.', rota: '/treinar/resumo' },
  { id: 'domingo', titulo: 'Domingo, depois do encontro', quando: 'Dom, 29 nov · 8h', descricao: 'Resgatou as missões (7.040, nível 41, Sol de Dezembro 13/16), foi ao encontro TB3 (+100) e fechou a mega 2 (+150): 7.290 XP, nível 42, patente Brilho do Calçadão. Pulseira retirada.', rota: '/retrospectiva' },
  { id: 'fim', titulo: 'Fim da temporada', quando: 'Seg, 28 dez', descricao: 'A Largada acabou: 41 treinos, 29 em grupo, 3 encontros, sequência de 9 semanas, nível 50 em 21 dez e a 1ª estrela da trilha extra (Turbo de presente pra Jú). Álbum 16/16.', rota: '/passe/fim' },
]

const ORDEM: MomentId[] = ['antes', 'depois', 'domingo', 'fim']
const PASSOS: Record<Exclude<MomentId, 'antes'>, (d: DB) => unknown> = { depois: passosDepois, domingo: passosDomingo, fim: passosFim }

/**
 * Leva o estado até o momento pedido. Pra frente, roda só os passos que faltam;
 * pra trás (ou vindo da persona iniciante), recomeça do mundo da conta e roda até lá.
 * Ficam: a identidade das contas, o perfil editado e a personalização de quem está com o celular (modalidades,
 * meta, quem vê a vitrine, moldura, figurinhas, tela de treino, avisos...) e o visual (tema, paleta, modo...).
 */
export function applyMoment(draft: DB, id: MomentId) {
  const conta = ehConta(draft.meta?.conta) ? draft.meta.conta : null
  const atual = (draft.meta?.momento ?? 'antes') as MomentId
  let i = ORDEM.indexOf(atual)
  const alvo = ORDEM.indexOf(id)
  if (draft.persona !== 'yuri' || i < 0 || alvo <= i) {
    const visual = { ...draft.settings }
    const premium = draft.persona === 'yuri' && !!temPremium(draft)
    const antes = JSON.parse(JSON.stringify({ meId: draft.meId, people: draft.people, settings: draft.settings })) as Pick<DB, 'meId' | 'people' | 'settings'>
    const novo = mundoDe(conta, 'yuri')
    preservarIdentidades(antes, novo)
    preservarPerfil(antes, novo, 'momento')
    for (const k of Object.keys(draft)) if (!(k in novo)) delete (draft as Record<string, unknown>)[k]
    Object.assign(draft, novo)
    if (draft.persona === 'yuri') {
      const s = draft.settings
      for (const k of ['tema', 'paleta', 'corLivre', 'modoJogo', 'texto', 'densidade', 'claroEscuro', 'icone', 'paletaPasse', 'claroDeDia', 'inicio', 'barra'] as const) {
        if (visual[k] !== undefined && visual.onboardingConcluido) (s as Record<string, unknown>)[k] = visual[k]
      }
    }
    if (premium) setPremium(draft, true)
    i = 0
  }
  if (alvo > i) {
    const passos = (d: DB) => {
      for (let k = i + 1; k <= alvo; k++) PASSOS[ORDEM[k] as Exclude<MomentId, 'antes'>](d)
    }
    if (conta && conta !== 'yuri') {
      // o estado da conta vai ao mundo do Yuri, roda os passos e volta
      const plano = JSON.parse(JSON.stringify(draft)) as DB
      const volta = noMundoDoYuri(plano, conta, passos)
      for (const k of Object.keys(draft)) if (!(k in volta)) delete (draft as Record<string, unknown>)[k]
      Object.assign(draft, volta)
    } else passos(draft)
  }
  // os passos escrevem avisos com os nomes do seed: ficam com o nome atual (perfil editado)
  nomesAtuaisNosTextos(draft)
  draft.meta.momento = id
  return momentosDe(draft)[alvo]
}

/** Liga (compra simulada do Passe da Temporada) ou desliga (estorno) o Premium. */
export function setPremium(draft: DB, on: boolean, plano: 'passe' | 'anual' | 'digital' = 'passe') {
  if (on) return temPremium(draft) ? null : buyPremium(draft, plano)
  cancelPremium(draft, 'estornada')
  return null
}

/** Os momentos com os nomes do mundo de quem está usando ("Roger já chegou na praça" vira "Yuri já chegou..." na conta do Roger). */
export function momentosDe(db: Pick<DB, 'people' | 'meta'>): Moment[] {
  const conta = ehConta(db.meta?.conta) ? db.meta.conta : null
  if (!conta || conta === 'yuri') return MOMENTS
  return MOMENTS.map((m) => ({ ...m, descricao: textoDaConta(m.descricao, db, conta) }))
}

export function momentoAtual(db: DB): Moment {
  const lista = momentosDe(db)
  return lista.find((m) => m.id === db.meta?.momento) ?? lista[0]
}
