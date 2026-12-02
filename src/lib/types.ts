// Tipos do app TB3 Move Junto.
// Os campos marcados como CONTRATO não mudam de nome nem de tipo (podem ganhar irmãos).
// Tudo o mais foi completado pelo agente de DADOS: veja docs/DADOS.md.

// ───────────────────────────── CONTRATO ─────────────────────────────
export type PersonaId = 'yuri' | 'iniciante'
export type Tema = 'petroleo' | 'simply' | 'pb' | 'sobrio' | 'neon' | 'brasa' | 'dourada'
export type Paleta = 'laranja' | 'ciano' | 'rosa' | 'limao' | 'violeta' | 'grafite' | 'energia' | 'puro' | 'ouro' | 'livre'
export type ModoJogo = 'zen' | 'leve' | 'completo'

// ───────────────────────────── BÁSICOS ─────────────────────────────
/** Data e hora ISO com fuso -03:00, ex.: '2026-11-28T06:15:00-03:00'. */
export type ISO = string
/** Só a data, ex.: '2026-11-28'. */
export type DateStr = string
/** [latitude, longitude] */
export type LatLng = [number, number]

export type Modalidade = 'corrida' | 'caminhada' | 'academia' | 'natacao' | 'funcional' | 'em-casa'
export type Tamanho = 'P' | 'G'

export type WidgetId =
  | 'sequencia'
  | 'treinarJunto'
  | 'passe'
  | 'desafio'
  | 'proximo'
  | 'dica'
  | 'atividade'
  | 'semana'
  | 'agua'
  | 'missoes'
  | 'passos'

/** Itens que podem ocupar as posições 2, 4 e 5 da barra de baixo (Início e Treinar são fixos). */
export type NavItem = 'grupos' | 'dicas' | 'perfil' | 'agenda' | 'evolucao' | 'desafios' | 'atividades'

/** Dados que podem aparecer na tela do treino ao vivo (CTelaTreino). */
export type TreinoDado =
  | 'distancia'
  | 'tempo'
  | 'ritmoAgora'
  | 'ritmoMedio'
  | 'quem'
  | 'xp'
  | 'meta'
  | 'horario'
  | 'passos'
  | 'calorias'
  | 'batimentos'

// ───────────────────────────── AJUSTES ─────────────────────────────
export interface HomeSlot {
  id: WidgetId
  tamanho: Tamanho
  visivel: boolean
}

export interface TelaTreinoAjustes {
  dados: TreinoDado[] // de 3 a 6, na ordem
  layout: 'grande' | 'compacto'
  mapa: boolean
  voz: 'ana' | 'roger' | 'nenhuma'
  volume: number // 0 a 100
  frequenciaVoz: 'km' | '500m'
  avisarXP: boolean
}

export interface NotificacoesAjustes {
  convites: boolean
  sessao: boolean
  desafio: boolean
  surpresa: boolean
  dicas: boolean
  resumo: boolean
  reacoes: boolean
  passe: boolean
  encontros: boolean
  conquistas: boolean
  silencioDe: string // '22:00'
  silencioAte: string // '06:00'
  numeroNoIcone: boolean
  atalhosNoIcone: boolean
}

export interface PrivacidadeAjustes {
  quemVeTreinos: 'grupos' | 'amigos' | 'eu'
  esconderPontas: boolean // corta 300 m do início e do fim da rota
  mapaNoCartao: boolean
  mostrarNivel: boolean // o grupo vê o nível do passe
  mostrarStatus: boolean // "cheguei", "tô indo"
  muralSeFechar: boolean // nome no Mural da Temporada (nunca pré-marcado)
  esconderNomesBloqueio: boolean
  saudeNoXP: boolean // consentimento LGPD (a)
  localizacao: boolean // consentimento LGPD (b)
  camera: boolean
  avisosGrupo: boolean
  saudeCelular: boolean // permissão da Saúde do celular (widget Passos, batimentos)
}

export interface CartaoAjustes {
  modelo: string // id de CardTemplate
  dados: { distancia: boolean; tempo: boolean; ritmo: boolean; sequencia: boolean; grupo: boolean }
  fundo: string // id de CardBackground
  marca: 'embaixo' | 'em-cima' | 'discreta'
  adesivos: string[] // ids de CardSticker
  foto: string
}

export interface DicasAjustes {
  deQuem: 'roger' | 'ana' | 'os-dois'
  temas: string[] // ids de tema de dica: 'pos-treino', 'agua', 'treino-cedo', 'sono', 'marmita', 'lanche-da-rua'
  formato: 'video' | 'texto' | 'receita'
  quando: 'todo-treino' | '1-por-dia' | '3-na-semana'
}

export interface FeedAjustes {
  filtro: string // 'todos' | 'grupos' | 'eu' | id de filtro salvo
  filtrosSalvos: { id: string; nome: string; grupoId?: string; modalidade?: Modalidade }[]
  mostrar: { mapa: boolean; foto: boolean; numeros: boolean }
  silenciados: string[] // ids de pessoa ou 'avisos-nivel'
}

export interface Settings {
  // CONTRATO
  tema: Tema
  paleta: Paleta
  corLivre: string // #RRGGBB, usada quando paleta = 'livre'
  modoJogo: ModoJogo
  texto: 'normal' | 'g' | 'xg'
  densidade: 'normal' | 'compacto'
  claroEscuro: 'auto' | 'claro' | 'escuro'
  icone: string
  ocultarPreviasPremium: boolean
  // completado pelo agente de DADOS
  paletaPasse: string | null // id de PaletteItem da trilha (Sol das 6h, Maré...) aplicada via 'livre'
  claroDeDia: boolean // Simply até as 18h
  inicio: HomeSlot[] // ordem, tamanho e visibilidade dos widgets do Início
  barra: [NavItem, NavItem, NavItem] // posições 2, 4 e 5 da barra
  telaTreino: TelaTreinoAjustes
  cronometro: 'circular' | 'grande'
  notificacoes: NotificacoesAjustes
  privacidade: PrivacidadeAjustes
  sons: boolean
  vibracao: boolean
  mostrarNoPodio: boolean
  onboardingConcluido: boolean
  dicaPersonalizarVista: boolean // balão "Novo: deixa o app do seu jeito"
  metaSemana: number // dias por semana (mínimo 2); a mudança vale na próxima segunda
  metaSemanaProxima: number | null
  modalidadeLembrada: Modalidade
  cartao: CartaoAjustes
  dicas: DicasAjustes
  feed: FeedAjustes
  pouparBateria: boolean
  poucoDado: boolean
  premiumAgoraNao: number // quantas vezes tocou "Agora não" (depois de 2, a faixa encolhe)
  avisosPremiumMostrados: string[] // ids dos 2 avisos de Premium já mostrados na temporada
  gruposFixados: string[]
  avisosPorGrupo: Record<string, boolean>
  lembreteRotina: { ligado: boolean; hora: string; dias: string[] }
  [k: string]: unknown
}

// ───────────────────────────── PESSOAS ─────────────────────────────
export type PresencaStatusTipo = 'cheguei' | 'indo' | 'eai' | 'pronto' | 'treinando'

export interface Person {
  // CONTRATO
  id: string
  nome: string
  apelido?: string
  foto: string // caminho em /public, ex.: /fotos/av4.jpg
  // completado
  sobrenome?: string
  cidade: string // 'Duque de Caxias'
  bairro: string
  bio: string
  desde: DateStr // no app desde
  xp: number // XP da temporada atual (na T1, igual ao XP de vida)
  xpVida: number // XP de vida (decide a patente)
  papel: 'usuario' | 'amigo' | 'nutricionista' | 'pessoa' // 'nutricionista' segue a pessoa real (Roger e Ana), mesmo quando é ela que está com o celular
  crn?: string // só Roger e Ana: 'CRN-4 …' (nunca conduzem treino)
  socio?: boolean // só Roger e Ana: sócios da TB3 (anfitriões, treinam como colegas)
  /** Como o app fala da pessoa: "o Yuri", "a Ana", "sozinho/sozinha" (src/lib/pessoa.ts). */
  genero?: Genero
  amigo: boolean // está no círculo do usuário (aparece no pódio e no feed)
  modalidades: Modalidade[]
  metaSemana: number
  momento: 'zero' | 'para' | 'firme'
  capa: string // foto de capa da vitrine
  titulo: string | null // id de TitleItem
  moldura: string | null // id de FrameItem
  figurinhasDestaque: string[] // ids de Sticker (até 3, na ordem)
  numerosVitrine: VitrineNumero[] // até 3
  vitrineExtras: { cidade: boolean; ultimosTreinos: boolean; metaSemana: boolean }
  quemVeVitrine: 'grupos' | 'link' | 'eu'
  status: { texto: string; tipo: PresencaStatusTipo; em: ISO } | null // "cheguei na praça" (status marcado, nunca GPS)
  deMolho: boolean
  nascimento?: DateStr
  convidadoPor?: string | null
  [k: string]: unknown
}

export type Genero = 'm' | 'f'

export type VitrineNumero = 'treinos' | 'emGrupo' | 'sozinho' | 'pctGalera' | 'nivelPasse' | 'kmMes'

// ───────────────────────────── GRUPOS ─────────────────────────────
export type SemanaStatus = 'fechada' | 'quebrou' | 'aberta' | 'futura'

export interface Group {
  id: string
  nome: string
  descricao: string // 'Corrida e academia'
  criadorId: string
  capa: string
  cor: string // nome da cor do grupo: 'azul', 'violeta', 'amarela' (tingida pelo tema)
  emblema: 'sol' | 'folha' | 'estrela' | 'raio' | 'chama' | 'onda'
  emblemaLabel: string // 'sol nascendo, azul'
  desde: DateStr
  agenda: string // 'sábados, 6h'
  totalPessoas: number // inclui quem não está no seed (Corrida da Praça: 14)
  metaSemanaMin: number | null // meta coletiva de minutos (Caminhada com a Jú: 120)
  /** Histórico da sequência, uma linha por semana da temporada (1 a 12). */
  semanas: { semana: number; status: SemanaStatus; escudos?: string[]; motivo?: string }[]
  recorde: number
  selos: string[] // selos do mural ganhos em desafios ('120 km')
  regras: string // regra do desafio semanal
  [k: string]: unknown
}

export interface GroupMember {
  id: string
  grupoId: string
  personId: string
  papel: 'criador' | 'membro'
  desde: DateStr
  status: 'ativo' | 'convidado' | 'de-molho'
  metaPessoal: number
}

export interface Invite {
  id: string
  tipo: 'grupo' | 'treino'
  grupoId: string | null
  sessionId: string | null
  deId: string
  paraId: string
  em: ISO
  status: 'pendente' | 'aceito' | 'recusado'
  texto?: string | null
}

// ───────────────────────────── TREINOS ─────────────────────────────
export type SessionStatus = 'agendada' | 'aberta' | 'ao-vivo' | 'encerrada' | 'cancelada'

export interface Responsavel {
  nome: string
  cref: string // 'CREF1 034567-G'
  profissionalId?: string
}

export interface Session {
  id: string
  grupoId: string | null
  criadorId: string
  modalidade: Modalidade
  titulo: string // 'Corrida das 6h15'
  tipo: 'treino' | 'encontro' | 'aula-aberta'
  inicio: ISO
  duracaoMin: number // prevista
  placeId: string | null
  localTexto: string // 'Praça do Pacificador'
  metaKm: number | null // meta do treino (km juntos)
  codigo: string // 6 dígitos
  status: SessionStatus
  abertaEm: ISO | null
  encerradaEm: ISO | null
  responsavel: Responsavel | null // treino guiado: profissional com CREF
  repetir: 'nao' | 'semanal'
  quemVe: 'grupo' | 'amigos'
  vozAviso: 'ana' | 'roger' | 'nenhuma'
  semana: number // semana da temporada
  [k: string]: unknown
}

export type RSVP = 'vou' | 'talvez' | 'nao'

export interface SessionParticipant {
  id: string
  sessionId: string
  personId: string
  rsvp: RSVP | null
  rsvpEm: ISO | null
  xpEuVou: boolean // já ganhou o +10 dessa sessão
  presente: boolean
  entrouEm: ISO | null
  status: string | null // 'cheguei na praça', 'tô indo', 'pronto', 'entrou agora'
  statusTipo: PresencaStatusTipo | null
}

export interface Activity {
  id: string
  personId: string
  modalidade: Modalidade
  inicio: ISO
  duracaoMin: number // tempo total do treino ("em movimento" soma isso)
  km: number | null
  tempoSeg: number | null // tempo de corrida/caminhada (ritmo = tempoSeg / km)
  metros: number | null // natação
  voltas: number | null
  passos: number | null
  splits: number[] | null // segundos por km
  subidaM: number | null
  paradas: number | null
  rota: LatLng[] | null // sem mapa na natação e na academia
  sessionId: string | null
  grupoId: string | null
  comIds: string[] // quem treinou junto
  emGrupo: boolean
  placeId: string | null
  localTexto: string
  validado: boolean
  motivo: string | null // quando não valida: "não deu pra validar" (sem culpa) + Contestar
  contestado: boolean
  foraDeCasa: boolean // conta para as travas dos prêmios físicos
  largada: boolean // um dos 6 primeiros treinos (dobro)
  rotinaId: string | null
  titulo: string | null // 'Dia de perna'
  foto: string | null
  nota: string | null // anotação, só a pessoa vê
  esforco: 'leve' | 'moderado' | 'puxado' | null
  xp: number // XP que esse treino rendeu para a pessoa
  semana: number
  [k: string]: unknown
}

export type XPTipo =
  | 'treino'
  | 'junto'
  | 'eu-vou'
  | 'semana'
  | 'desafio'
  | 'encontro'
  | 'surpresa'
  | 'em-casa'
  | 'grupo-inteiro'
  | 'quiz'
  | 'receita'
  | 'convite'
  | 'parceiro'
  | 'conta-nova'
  | 'missao'
  | 'mega'
  | 'largada'
  | 'turbo'
  | 'evento'
  | 'folego'
  | 'reforco'

export interface XPEvent {
  id: string
  personId: string
  em: ISO
  tipo: XPTipo
  xp: number
  label: string
  ref: string | null
  semana: number
  foraDoTeto: boolean
  cortado: number // quanto o teto de 350 cortou
}

// ───────────────────────────── PASSE ─────────────────────────────
export type PremioTipo =
  | 'figurinha'
  | 'figurinha-ouro'
  | 'moldura'
  | 'adesivos'
  | 'turbo'
  | 'cartao'
  | 'titulo'
  | 'paleta'
  | 'tema'
  | 'icone'
  | 'escudo'
  | 'fisico'
  | 'servico'
  | 'fechamento'
  | 'vazio'

export interface PassPrize {
  nome: string | null
  tipo: PremioTipo
  rotulo?: string
  trava?: string
  travaTreinos?: number
  digital: boolean
  refs?: string[] // ids do que o prêmio entrega (figurinha, tema, título...)
}

export interface PassLevel {
  nivel: number
  xpAcumulado: number
  marco: boolean
  gratis: PassPrize
  premium: PassPrize
}

export type RewardEstado =
  | 'bloqueado' // nível ainda não alcançado
  | 'alcancado' // Premium alcançado sem Premium: "Alcançado · disponível no Premium"
  | 'pronto' // pronto pra abrir
  | 'ganho' // aberto e guardado (digital)
  | 'guardado' // turbo ou escudo guardado
  | 'ativo' // turbo rodando (até inventory.turboAtivoAte)
  | 'usado' // turbo ou escudo usado; cupom de aula usado
  | 'retirar' // físico pronto pra retirar (ver retirarAPartirDe)
  | 'retirado'
  | 'escolher' // aula aberta: falta escolher a turma
  | 'cupom' // turma escolhida, cupom gerado
  | 'ativar' // academia: falta ativar
  | 'ativado' // academia ativada (ver ativoAte)

export interface RewardItem {
  id: string
  nome: string
  tipo: PremioTipo
  aberto: boolean
}

export interface Reward {
  id: string // 'g15' (grátis) ou 'p15' (Premium)
  temporada: string // 'T1'
  nivel: number
  faixa: 'gratis' | 'premium'
  nome: string
  tipo: PremioTipo
  rotulo: string
  marco: boolean
  digital: boolean
  trava: string | null
  travaTreinos: number | null
  estado: RewardEstado
  itens: RewardItem[] // o Kit Reta Final tem 2 (turbo e medalha); os outros, 1
  ganhoEm: ISO | null
  abertoEm: ISO | null
  usadoEm: ISO | null
  retiradoEm: ISO | null
  ativoAte: ISO | null
  retirarAPartirDe: ISO | null
  couponId: string | null
  refs: string[]
  [k: string]: unknown
}

export type MissionTipo = 'dia' | 'semana' | 'mega'
export type MissionRegra =
  | 'treino-junto-hoje'
  | 'marcar-treino'
  | 'quiz'
  | 'alongamento'
  | 'boa'
  | 'treino-hoje'
  | 'meta-semana'
  | 'junto-semana'
  | 'encontro'
  | 'quizzes-semana'
  | 'outra-modalidade'
  | 'treinos-total'
  | 'pessoas-diferentes'
  | 'modalidade-nova'
  | 'sequencia'

export interface Mission {
  id: string
  personId: string
  tipo: MissionTipo
  titulo: string
  detalhe: string
  xp: number
  meta: number
  progresso: number
  estado: 'futura' | 'aberta' | 'pronta' | 'resgatada' | 'expirada'
  regra: MissionRegra
  semana: number
  dia: DateStr | null // missão do dia
  abreSemana: number | null // mega: semana em que abre
  prontaEm: ISO | null
  resgatadaEm: ISO | null
  rotativa: boolean
}

export interface Challenge {
  id: string
  grupoId: string
  titulo: string // '4 treinos na semana'
  subtitulo: string // 'cada um faz 4 · vale sozinho'
  tipo: 'treinos-semana' | 'minutos' | 'km' | 'dias-sem-faltar'
  meta: number
  porPessoa: boolean // true: cada um faz N; false: soma do grupo
  modalidades: Modalidade[] | null // null = todas que valem
  participantes: string[]
  inicio: ISO
  fim: ISO
  criadoPor: 'app' | string
  metaDoApp: string | null // 'mediana do Trio + 1'
  premio: { xp: number; selo: string | null; figurinha: string | null }
  estado: 'ativo' | 'concluido' | 'nao-fechou' | 'futuro'
  concluidoEm: ISO | null
  semana: number | null
  base: Record<string, number> // progresso que não vem de treino do seed (ex.: quem não está no seed)
}

export interface Sticker {
  id: string // 'f01'…'f16' (Álbum da T1) e 'o01'…'o10' (Álbum Ouro)
  album: 'T1' | 'ouro'
  numero: number
  nome: string
  nivel: number // nível do passe que entrega
  raro: boolean
  cor: string // papel de cor: 'fire' | 'grp' | 'solo' | 'acc' | 'ouro'
  icone: string // nome de ícone sugerido
  criterio: string
}

export interface UserSticker {
  id: string
  personId: string
  stickerId: string
  ganhoEm: ISO
}

// ───────────────────────────── SOCIAL ─────────────────────────────
export interface Post {
  id: string
  autorId: string
  comIds: string[]
  em: ISO
  tipo: 'treino' | 'desafio' | 'recado' | 'surpresa' | 'conquista'
  activityId: string | null
  grupoId: string | null
  titulo: string | null
  texto: string | null
  foto: string | null
  xp: number | null
  passe: { nivel: number; nome: string; liberou: string } | null // só no post do dono
  visibilidade: 'grupo' | 'amigos' | 'eu'
  escondido: { mapa: boolean; foto: boolean; numeros: boolean }
  [k: string]: unknown
}

export interface Reaction {
  id: string
  postId: string
  personId: string
  tipo: 'boa'
  em: ISO
  texto: string | null
}

export interface Comment {
  id: string
  postId: string
  personId: string
  em: ISO
  texto: string
}

export type NotificationTipo =
  | 'surpresa'
  | 'sessao'
  | 'convite-treino'
  | 'convite-grupo'
  | 'desafio'
  | 'passe'
  | 'encontro'
  | 'conquista'
  | 'dica'
  | 'reacao'
  | 'patente'
  | 'sistema'

export interface Notification {
  id: string
  tipo: NotificationTipo
  em: ISO
  titulo: string
  texto: string
  lido: boolean
  href: string | null
  xp: number | null
  refs: { sessionId?: string; grupoId?: string; inviteId?: string; rewardId?: string; tipId?: string; postId?: string; eventId?: string; challengeId?: string; personIds?: string[] }
  respondido: boolean
}

// ───────────────────────────── CONTEÚDO ─────────────────────────────
export interface Tip {
  id: string
  autorId: 'ana' | 'roger' | 'ambos'
  titulo: string
  texto: string
  itens: string[] // 'Ovo', 'Frango', 'Feijão'
  extra: string | null
  categoria: 'alimentacao' | 'treino' | 'sono' | 'hidratacao'
  temas: string[] // 'pos-treino', 'agua', 'treino-cedo', 'sono', 'marmita', 'lanche-da-rua'
  formato: 'video' | 'texto' | 'ele-disse'
  video: { titulo: string; duracao: string; foto: string } | null
  foto: string | null
  contexto: string | null // 'Porque você corre cedo', 'pós-corrida'
  eleDisse: { roger: string; ana: string } | null
  aviso: string // sempre 'Orientação geral, não substitui consulta.'
  carta: number | null // 7 → 'Carta 07/24'
  quiz: { pergunta: string; opcoes: string[]; correta: number } | null
  publicadaEm: ISO
  viramIds: string[]
  lidaEm: ISO | null
  salva: boolean
  quizResposta: number | null
  quizEm: ISO | null
  destaqueDoDia: boolean
  troca: { de: string; para: string } | null // 'Refrigerante' → 'Água'
}

export interface Ingrediente {
  nome: string
  qtd: number // para porcoesPadrao
  unidade: string // 'unidades', 'xícara', 'colheres', 'a gosto'
  texto?: string // como aparece quando não é número ('1 e meio')
  nota?: string // 'Outro legume? O que tiver em casa.'
  lactose?: boolean
  trocaSemLactose?: string
  animal?: boolean
}

export interface Recipe {
  id: string
  autorId: 'ana' | 'roger'
  titulo: string
  foto: string
  fotoAlt: string
  minutos: number
  dificuldade: 'Fácil' | 'Média'
  utensilio: string // 'uma assadeira'
  momento: 'pos-treino' | 'pre-treino' | 'cafe'
  momentoLabel: string // 'depois do treino'
  porcoesPadrao: number
  vegetariana: boolean
  semLactosePossivel: boolean
  ingredientes: Ingrediente[]
  passos: string[]
  timers: { label: string; min: number }[]
  porQue: string
  extra: string
  revisadaEm: string // 'nov 2026'
  aviso: string
  fizeramIds: string[]
  salva: boolean
  feitaEm: ISO[]
  porcoes: number // escolha atual
  trocas: { semLactose: boolean; vegetariana: boolean }
}

export interface RoutineFase {
  nome: string
  semanas: number[]
}

export interface RoutineTreino {
  semana: number
  n: number
  titulo: string // '5 vezes: corre 3, anda 2 · aquece 3'
  blocos: { tipo: 'aquece' | 'corre' | 'anda' | 'nada' | 'forca' | 'solta'; min: number; vezes?: number }[]
  totalMin: number
}

export interface Routine {
  id: string
  titulo: string
  modalidade: Modalidade
  categoria: 'do-zero' | 'corrida' | 'natacao' | 'academia' | 'em-casa'
  semanas: number
  vezesSemana: number
  resumo: string // 'Corrida · 8 sem · 3x'
  descricao: string
  foto: string
  responsavel: Responsavel
  fases: RoutineFase[]
  treinos: RoutineTreino[]
  quemFaz: { personId: string; texto: string }[]
  novo: boolean
  missao: string | null
  emCasa: boolean
  aviso: string | null
  diasSugeridos: string[]
  horaSugerida: string
  // progresso do usuário (null = não começou)
  progresso: { semanaAtual: number; feitos: { treino: number; activityId: string | null; em: ISO | null; emGrupo: boolean }[] } | null
  dias: string[] // dias escolhidos pelo usuário
}

export interface TB3Event {
  id: string
  tipo: 'encontro' | 'aula-aberta' | 'aulao' | 'roda' | 'xp-dobro'
  titulo: string
  inicio: ISO
  fim: ISO
  placeId: string | null
  localTexto: string
  cidade: string
  responsavel: Responsavel | null
  anfitrioes: string[] // ids (Roger e Ana: anfitriões, nunca conduzem)
  profissionalId: string | null
  modalidade: Modalidade | null
  xp: number
  descricao: string
  vagas: number | null
  inscritosIds: string[]
  retirada: { de: string; ate: string } | null // tenda de retirada de prêmios
  checkinEm: ISO | null // check-in do usuário (QR do encontro)
}

export interface Place {
  id: string
  nome: string
  tipo: 'praca' | 'piscina' | 'academia' | 'retirada' | 'parque' | 'pista'
  cidade: string
  bairro: string
  pos: LatLng
  listaTB3: boolean // na lista TB3 o treino conta
  guardaVidas: boolean
  piscinaM: number | null
  coberta: boolean
  parceiro: boolean
  horarios: string | null
  descricao: string
}

export interface Professional {
  id: string
  nome: string
  foto: string
  profissao: string // 'Professora de natação'
  tipo: 'natacao' | 'corrida' | 'personal' | 'nutricao' | 'fisioterapia'
  conselho: 'CREF' | 'CRN' | 'CREFITO'
  registro: string // 'CREF1 012345-G'
  verificadoEm: DateStr
  cursos: string[]
  cidade: string
  bairro: string
  locais: string
  placeId: string | null
  online: boolean
  especialidades: string[]
  publico: string
  publicoTags: string[]
  horarios: string
  horariosAula: { label: string; lotada: boolean }[]
  aulaAberta: { texto: string; eventIds: string[] } | null
  aceitaVale: boolean
  preco: string | null // nunca para nutricionista
  anos: number | null
  nota: number | null
  avaliacoes: number
  avaliacoesLista: { personId: string; contexto: string; estrelas: number; texto: string }[]
  mensagem: string // texto pronto do WhatsApp
  salvo: boolean
}

export interface Coupon {
  id: string
  codigo: string // 'TB3-7K2Q'
  tipo: 'retirada' | 'aula-aberta' | 'vale' | 'academia'
  titulo: string
  rewardId: string | null
  qr: string // conteúdo do QR
  criadoEm: ISO
  validoAte: ISO
  usoUnico: boolean
  usado: boolean
  usadoEm: ISO | null
  profissionalId: string | null
  eventId: string | null
  placeIds: string[]
  retirarAPartirDe: ISO | null
  valor: string | null // 'R$ 30'
}

export interface Purchase {
  id: string
  plano: 'passe' | 'anual' | 'digital'
  nome: string
  preco: number
  em: ISO
  valeAte: ISO
  renova: boolean
  status: 'ativa' | 'estornada' | 'cancelada'
  fisicosAPartirDe: ISO | null
  liberados: string[] // ids de Reward liberados na compra
}

export interface TurboItem {
  id: string
  origem: string // 'g5', 'g20', 'g40', 'presente-…'
  estado: 'guardado' | 'ativo' | 'usado'
  ativadoEm: ISO | null
  ate: ISO | null
}

export interface EscudoItem {
  id: string
  origem: string
  estado: 'guardado' | 'usado'
  usadoEm: ISO | null
  grupoId: string | null
  semana: number | null
}

export interface Inventory {
  turbos: TurboItem[]
  escudos: EscudoItem[]
  turboAtivoAte: ISO | null
  turbosPresenteDados: { id: string; paraId: string; em: ISO }[]
  medalhas: string[]
  titulos: string[] // ids de TitleItem
  molduras: string[] // ids de FrameItem
  temas: Tema[]
  paletas: string[] // ids de PaletteItem
  icones: string[] // ids de IconItem
  adesivos: string[] // ids de pacotes de adesivo
  cartoes: string[] // ids de CardBackground
  estrelas: number // trilha extra
}

// ───────────────────────────── CATÁLOGOS ─────────────────────────────
export type Origem = 'gratis' | 'passe' | 'premium' | 'sistema'

export interface ThemeItem {
  id: Tema
  nome: string
  origem: Origem
  nivel: number | null
  descricao: string
  fonte: string
  canto: number
  superficie: string
  paletas: Paleta[]
  paletaPadrao: Paleta
}

export interface PaletteItem {
  id: string
  nome: string
  descricao: string
  origem: Origem | 'tema'
  nivel: number | null
  temas: Tema[] // em quais temas é oferecida
  paleta: Paleta // classe aplicada ('livre' para as da trilha, com cor)
  cor: string // cor de referência (#RRGGBB)
}

export interface IconItem {
  id: string
  nome: string
  legenda: string
  origem: Origem
  nivel: number | null
  tema: Tema | null
}

export interface TitleItem {
  id: string
  nome: string
  origem: Origem
  nivel: number | null
}

export interface FrameItem {
  id: string
  nome: string
  origem: Origem
  nivel: number | null
  animada: boolean
}

export interface HomeWidgetDef {
  id: WidgetId
  nome: string
  descricao: string
  tamanhos: Tamanho[]
  modos: ModoJogo[]
  precisa: 'saude' | null
  escondidoTexto: string // 'o pódio e o feed continuam em Grupos'
  naGaleria: boolean
}

export interface CardTemplate {
  id: string
  nome: string // 'Foto do grupo'
  curto: string // 'Com foto'
  descricao: string
  origem: Origem
  nivel: number | null
}

export interface CardBackground {
  id: string
  nome: string
  descricao: string
  foto: string | null
  origem: Origem
  nivel: number | null
}

export interface CardSticker {
  id: string
  nome: string
  texto: string
  origem: Origem
  nivel: number | null
  stickerId: string | null
}

export interface Patente {
  n: number
  nome: string
  xp: number
}

export interface XPRule {
  id: XPTipo
  acao: string
  xp: number
  limite: string
  valida: string
}

export interface Season {
  id: 'T1' | 'T2'
  numero: number
  nome: string
  inicio: DateStr
  fim: DateStr
  semanas: number
  niveis: number
  status: 'ativa' | 'futura' | 'encerrada'
  encerramento: string
  eventosDobro: { de: DateStr; ate: DateStr }[]
  precoPasse: number
  precoPasseFechou: number | null
  descricao: string
}

export interface Surprise {
  id: string
  grupoId: string
  avisoEm: ISO
  ate: ISO
  semana: number
  registros: { personId: string; em: ISO; foto: string; selfie: string; texto: string }[]
}

export interface Health {
  passosHoje: number
  minutosHoje: number
  coposHoje: number
  copos: Record<DateStr, number>
  passosSemana: Record<DateStr, number>
}

export interface Meta {
  seedVersion: string
  persona: PersonaId
  temporadaAtual: 'T1' | 'T2'
  proximoId: number // contador de ids novos (determinístico)
  proximoCupom: number
  momento: string // id do momento da demo
  premiumAvisos: number
  aoVivoHoje: number // "1.284 ao vivo: pessoas da Baixada treinaram juntas hoje" (CBoas)
  /** Conta de quem está usando (yuri, roger ou ana); ausente no modo visitante (o mundo do Yuri). */
  conta?: string
}

// ───────────────────────────── O BANCO ─────────────────────────────
export interface DB {
  // CONTRATO
  version: string
  persona: PersonaId
  meId: string
  clock: string // ISO com -03:00. Use now(db) de src/lib/clock.ts
  settings: Settings
  people: Person[]
  // conteúdo e mundo
  groups: Group[]
  groupMembers: GroupMember[]
  invites: Invite[]
  sessions: Session[]
  sessionParticipants: SessionParticipant[]
  activities: Activity[]
  posts: Post[]
  reactions: Reaction[]
  comments: Comment[]
  tips: Tip[]
  recipes: Recipe[]
  routines: Routine[]
  events: TB3Event[]
  places: Place[]
  professionals: Professional[]
  challenges: Challenge[]
  surprises: Surprise[]
  // catálogos
  seasons: Season[]
  passLevels: PassLevel[]
  stickers: Sticker[]
  themes: ThemeItem[]
  palettes: PaletteItem[]
  icons: IconItem[]
  titles: TitleItem[]
  frames: FrameItem[]
  homeWidgets: HomeWidgetDef[]
  homeLayouts: Record<'completo' | 'leve' | 'zen' | 'comeco', HomeSlot[]>
  cardTemplates: CardTemplate[]
  cardBackgrounds: CardBackground[]
  cardStickers: CardSticker[]
  patentes: Patente[]
  xpRules: XPRule[]
  // estado do usuário (quem está com o celular)
  xpEvents: XPEvent[]
  rewards: Reward[]
  missions: Mission[]
  userStickers: UserSticker[]
  notifications: Notification[]
  coupons: Coupon[]
  purchases: Purchase[]
  inventory: Inventory
  health: Health
  meta: Meta
  [collection: string]: unknown
}

/** Nomes das coleções em lista (uma tabela por coleção no Supabase). */
export const LIST_COLLECTIONS = [
  'people',
  'groups',
  'groupMembers',
  'invites',
  'sessions',
  'sessionParticipants',
  'activities',
  'posts',
  'reactions',
  'comments',
  'tips',
  'recipes',
  'routines',
  'events',
  'places',
  'professionals',
  'challenges',
  'surprises',
  'seasons',
  'passLevels',
  'stickers',
  'themes',
  'palettes',
  'icons',
  'titles',
  'frames',
  'homeWidgets',
  'cardTemplates',
  'cardBackgrounds',
  'cardStickers',
  'patentes',
  'xpRules',
  'xpEvents',
  'rewards',
  'missions',
  'userStickers',
  'notifications',
  'coupons',
  'purchases',
] as const
export type ListCollection = (typeof LIST_COLLECTIONS)[number]

/** Coleções que são um objeto só (uma linha no Supabase). */
export const OBJECT_COLLECTIONS = ['settings', 'inventory', 'health', 'meta', 'homeLayouts'] as const
export type ObjectCollection = (typeof OBJECT_COLLECTIONS)[number]
