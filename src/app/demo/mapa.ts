// Mapa do app: todas as rotas do BRIEF-APP.md, agrupadas por fluxo. Ids de detalhe vêm do estado.
import { R } from '@/lib/routes'
import type { DB } from '@/lib/types'
import type { IconName } from '@/components/Icon'

export interface Rota {
  nome: string
  href: string
  desenho: string
}
export interface Fluxo {
  id: string
  nome: string
  icone: IconName
  rotas: Rota[]
}

function primeiro<T extends { id: string }>(lista: T[] | undefined, preferido: string, fallback: string): string {
  const xs = Array.isArray(lista) ? lista : []
  return (xs.find((x) => x.id === preferido) ?? xs[0])?.id ?? fallback
}

export function mapaDoApp(db: DB): Fluxo[] {
  const grupo = primeiro(db.groups, 'trio', 'trio')
  const dica = primeiro(db.tips, '', 'banana-antes')
  const receita = primeiro(db.recipes, '', 'omelete-de-forno')
  const prof = primeiro(db.professionals, '', 'carla')
  const nomeGrupo = (Array.isArray(db.groups) ? db.groups.find((g) => g.id === grupo)?.nome : undefined) ?? 'Trio das 6h'
  return [
    {
      id: 'entrada',
      nome: 'Entrada',
      icone: 'avancar',
      rotas: [
        { nome: 'Boas-vindas', href: R.boas, desenho: 'CBoas' },
        { nome: 'Cadastro', href: R.cadastro, desenho: 'CCadastro' },
        { nome: 'Permissões', href: R.permissoes, desenho: 'CPermissoes' },
        { nome: 'Começo (quem está começando)', href: R.comeco, desenho: 'CComeco' },
      ],
    },
    {
      id: 'inicio',
      nome: 'Início',
      icone: 'inicio',
      rotas: [
        { nome: 'Início', href: R.inicio, desenho: 'CPainel' },
        { nome: 'Evolução', href: R.evolucao, desenho: 'CEvolucao' },
        { nome: 'Atividades do grupo', href: R.atividades, desenho: 'CFeed' },
        { nome: 'Avisos', href: R.avisos, desenho: 'CNotificacoes' },
        { nome: 'Retrospectiva', href: R.retro, desenho: 'CRetro' },
      ],
    },
    {
      id: 'treinar',
      nome: 'Treinar',
      icone: 'treinar',
      rotas: [
        { nome: 'Sala do treino', href: R.treinar, desenho: 'CSala' },
        { nome: 'Entrar com QR ou código', href: R.entrar, desenho: 'CEntrar' },
        { nome: 'Corrida ao vivo', href: R.aoVivo, desenho: 'CAoVivo' },
        { nome: 'Academia', href: R.academia, desenho: 'CAcademia' },
        { nome: 'Natação', href: R.natacao, desenho: 'CNatacao' },
        { nome: 'Treino surpresa', href: R.surpresa, desenho: 'CSurpresa' },
        { nome: 'Resumo do treino', href: R.resumo, desenho: 'CResumoTreino' },
        { nome: 'Cartão do treino', href: R.cartao, desenho: 'CCartao' },
        { nome: 'Editor do cartão', href: R.cartaoEditor, desenho: 'CCartaoEditor' },
        { nome: 'Conquista', href: R.conquista, desenho: 'CConquista' },
      ],
    },
    {
      id: 'grupos',
      nome: 'Grupos',
      icone: 'grupos',
      rotas: [
        { nome: 'Meus grupos', href: R.grupos, desenho: 'CGrupos' },
        { nome: nomeGrupo, href: R.grupo(grupo), desenho: 'CGrupo' },
        { nome: 'Desafios', href: R.desafios, desenho: 'CDesafios' },
        { nome: 'Agenda', href: R.agenda, desenho: 'CAgenda' },
      ],
    },
    {
      id: 'conteudo',
      nome: 'Conteúdo',
      icone: 'dicas',
      rotas: [
        { nome: 'Dicas', href: R.dicas, desenho: 'CDicas' },
        { nome: 'Uma dica', href: R.dica(dica), desenho: 'CDica' },
        { nome: 'Uma receita', href: R.receita(receita), desenho: 'CReceita' },
        { nome: 'Rotinas de treino', href: R.rotinas, desenho: 'CRotinas' },
      ],
    },
    {
      id: 'perfil',
      nome: 'Perfil e personalização',
      icone: 'perfil',
      rotas: [
        { nome: 'Perfil', href: R.perfil, desenho: 'CPerfil' },
        { nome: 'Vitrine', href: R.vitrine, desenho: 'CVitrine' },
        { nome: 'Privacidade e ajustes', href: R.config, desenho: 'CConfig' },
        { nome: 'Personalizar', href: R.personalizar, desenho: 'CPersonalizar' },
        { nome: 'Editar o Início', href: R.editarInicio, desenho: 'CEditarPainel' },
        { nome: 'Temas', href: R.temas, desenho: 'CTemas' },
        { nome: 'Cores, texto e densidade', href: R.cores, desenho: 'CTemaCores' },
        { nome: 'Ícone do app', href: R.icone, desenho: 'CIcones' },
        { nome: 'Na tela do celular (widgets)', href: R.widgets, desenho: 'CWidgets' },
        { nome: 'Modo de jogo', href: R.jogo, desenho: 'CJogo' },
        { nome: 'Tela do treino', href: R.telaTreino, desenho: 'CTelaTreino' },
      ],
    },
    {
      id: 'passe',
      nome: 'Passe e Premium',
      icone: 'ingresso',
      rotas: [
        { nome: 'Passe da temporada', href: R.passe, desenho: 'CPasse' },
        { nome: 'Nível 40 · Reta Final', href: R.passeNivel(40), desenho: 'CPasseNivel' },
        { nome: 'Passe em lista', href: R.passeLista, desenho: 'CPasseLista' },
        { nome: 'Abrir prêmio', href: R.passeAbrir, desenho: 'CPasseAbrir' },
        { nome: 'Missões', href: R.missoes, desenho: 'CMissoes' },
        { nome: 'Resgate de prêmio', href: R.resgate(), desenho: 'CResgate' },
        { nome: 'Fim da temporada', href: R.passeFim, desenho: 'CPasseFim' },
        { nome: 'Premium', href: R.premium, desenho: 'CPremium' },
        { nome: 'Confirmar Premium', href: R.premiumConfirmar, desenho: 'CPremiumConfirmar' },
        { nome: 'Premium liberado', href: R.premiumLiberado, desenho: 'CPremiumLiberado' },
      ],
    },
    {
      id: 'profissionais',
      nome: 'Profissionais',
      icone: 'escudo',
      rotas: [
        { nome: 'Profissionais', href: R.profissionais, desenho: 'CProfissionais' },
        { nome: 'Um profissional', href: R.profissional(prof), desenho: 'CProfissional' },
      ],
    },
  ]
}
