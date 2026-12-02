// Painel de demonstração: pular entre os momentos da história do Yuri e ligar/desligar o Premium.
// Tudo é feito com as funções da economia (src/data/momentos.ts), nunca com números soltos.
import type { DB } from './types'
import { seedDB } from '@/data/seed'
import { passosDepois, passosDomingo, passosFim } from '@/data/momentos'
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
 * pra trás (ou vindo da persona iniciante), recomeça do seed do Yuri e roda até lá.
 * O visual escolhido (tema, paleta, modo, texto, densidade) é mantido.
 */
export function applyMoment(draft: DB, id: MomentId) {
  const atual = (draft.meta?.momento ?? 'antes') as MomentId
  let i = ORDEM.indexOf(atual)
  const alvo = ORDEM.indexOf(id)
  if (draft.persona !== 'yuri' || i < 0 || alvo <= i) {
    const visual = { ...draft.settings }
    const premium = draft.persona === 'yuri' && !!temPremium(draft)
    const novo = seedDB('yuri')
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
  for (let k = i + 1; k <= alvo; k++) PASSOS[ORDEM[k] as Exclude<MomentId, 'antes'>](draft)
  draft.meta.momento = id
  return MOMENTS[alvo]
}

/** Liga (compra simulada do Passe da Temporada) ou desliga (estorno) o Premium. */
export function setPremium(draft: DB, on: boolean, plano: 'passe' | 'anual' | 'digital' = 'passe') {
  if (on) return temPremium(draft) ? null : buyPremium(draft, plano)
  cancelPremium(draft, 'estornada')
  return null
}

export function momentoAtual(db: DB): Moment {
  return MOMENTS.find((m) => m.id === db.meta?.momento) ?? MOMENTS[0]
}
