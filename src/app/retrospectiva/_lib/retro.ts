// A retrospectiva do mês (CRetro) em stories: treinos, dupla, horário, sequência, figurinhas e o resumo.
// Só lê o estado (seletores); o modo de jogo decide o que aparece (Zen sem jogo; Leve sem nível).
import * as S from '@/lib/selectors'
import { diaBR, horaCurta, ms, levelForXP } from '@/lib/economy'
import type { DB, Settings } from '@/lib/types'
import { diaCurto } from '@/app/treinar/resumo/_lib/treino'

export type StoryId = 'treinos' | 'dupla' | 'horario' | 'sequencia' | 'figurinhas' | 'resumo' | 'vazio'
export const NOME_STORY: Record<StoryId, string> = {
  treinos: 'os treinos do mês',
  dupla: 'a dupla do mês',
  horario: 'o horário favorito',
  sequencia: 'a sequência do grupo',
  figurinhas: 'as figurinhas do mês',
  resumo: 'o resumo do mês',
  vazio: 'o seu mês',
}

export interface RetroStoryAjustes {
  foto: boolean
  fundo: string // 'tema' | 'invertido' | 'grupo' | id de cartão de story ganho
}
export const RETRO_PADRAO: RetroStoryAjustes = { foto: true, fundo: 'tema' }
export const retroAjustes = (s: Settings): RetroStoryAjustes => ({ ...RETRO_PADRAO, ...((s.retroStory as Partial<RetroStoryAjustes> | undefined) ?? {}) })

export function dadosRetro(db: DB) {
  const r = S.retrospectiva(db)
  const eu = S.me(db)
  const { de, ate } = (() => {
    const dia = diaBR(db.clock)
    const [a, m] = dia.split('-').map(Number)
    const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate()
    return { de: `${a}-${String(m).padStart(2, '0')}-01`, ate: `${a}-${String(m).padStart(2, '0')}-${String(ultimo).padStart(2, '0')}` }
  })()
  const treinos = S.treinosDe(db, db.meId, de, ate).sort((a, b) => ms(a.inicio) - ms(b.inicio))
  const g = r.grupo
  const horarioDoGrupo = !!(g && r.horarioFavorito && db.sessions.some((s) => s.grupoId === g.id && horaCurta(s.inicio) === r.horarioFavorito))
  const encontroDia = db.events.find((e) => e.tipo === 'encontro' && e.checkinEm && diaBR(e.checkinEm) >= de && diaBR(e.checkinEm) <= ate)
  const patenteNoEncontro = !!(r.subiuDePatente && encontroDia?.checkinEm && diaBR(encontroDia.checkinEm) === diaBR(r.subiuDePatente.em))
  const temporada = db.seasons.find((s) => s.id === db.meta.temporadaAtual) ?? db.seasons[0]
  const modo = db.settings.modoJogo
  const zen = modo === 'zen'
  const stories: StoryId[] = r.treinos
    ? (['treinos', r.dupla ? 'dupla' : null, r.horarioFavorito ? 'horario' : null, !zen && r.sequencia && r.sequencia.semanas > 0 ? 'sequencia' : null, !zen && r.figurinhas.length ? 'figurinhas' : null, 'resumo'].filter(Boolean) as StoryId[])
    : ['vazio']
  const ateTexto = `Até ${diaCurto(db.clock)}${r.encontros ? ` · com ${r.encontros === 1 ? 'o encontro' : 'os encontros'} TB3` : ''}`
  return {
    r,
    eu,
    treinos,
    g,
    horarioDoGrupo,
    patenteNoEncontro,
    temporada,
    nivel: levelForXP(eu.xp),
    stories,
    ateTexto,
    titulo: `Retrospectiva de ${r.mes}`,
    album: S.album(db),
  }
}
export type DadosRetro = ReturnType<typeof dadosRetro>
