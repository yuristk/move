// Catálogos fixos: temporadas, figurinhas, temas, paletas, ícones, títulos, molduras,
// widgets do Início, modelos do cartão, patentes e a tabela de XP.
// Fontes: docs/RECOMPENSAS.md (seções 2 a 6) e docs/DESIGN-C.md.
import type {
  CardBackground,
  CardSticker,
  CardTemplate,
  FrameItem,
  HomeSlot,
  HomeWidgetDef,
  IconItem,
  PaletteItem,
  Patente,
  Season,
  Sticker,
  TelaTreinoAjustes,
  ThemeItem,
  TitleItem,
  XPRule,
} from '@/lib/types'

export const SEASONS: Season[] = [
  {
    id: 'T1',
    numero: 1,
    nome: 'Largada',
    inicio: '2026-10-05',
    fim: '2026-12-27',
    semanas: 12,
    niveis: 50,
    status: 'ativa',
    encerramento: '28 dez a 3 jan: retirada de prêmios e Aulão de Ano Novo (dom, 3 jan, aberto a todos)',
    eventosDobro: [
      { de: '2026-11-07', ate: '2026-11-08' },
      { de: '2026-12-12', ate: '2026-12-13' },
    ],
    precoPasse: 49.9,
    precoPasseFechou: null,
    descricao: 'A temporada de abertura do app. Na T1, o XP de vida e o XP da temporada são iguais.',
  },
  {
    id: 'T2',
    numero: 2,
    nome: 'Verão na Baixada',
    inicio: '2027-01-04',
    fim: '2027-03-28',
    semanas: 12,
    niveis: 50,
    status: 'futura',
    encerramento: '29 mar a 4 abr',
    eventosDobro: [],
    precoPasse: 49.9,
    precoPasseFechou: 39.9,
    descricao: 'Começa junto com o ano. Encontros às 7h, por causa do calor. O nível do passe volta pro 1, e o 1 e o 2 já vêm ganhos.',
  },
]

// Álbum da Temporada 1 (16, trilha grátis) e Álbum Ouro (10, trilha Premium).
const T1: [string, number, string, string][] = [
  ['Fundador T1', 1, 'acc', 'estrela'],
  ['Bora Junto', 4, 'grp', 'maos'],
  ['Pé na Praça', 7, 'grp', 'tenis'],
  ['Sol na Nuca', 11, 'fire', 'sol'],
  ['Água Gelada', 14, 'solo', 'gota'],
  ['Tênis Gasto', 18, 'solo', 'tenis'],
  ['Café Depois', 21, 'acc', 'xicara'],
  ['Chuva Não Para', 23, 'solo', 'chuva'],
  ['Fôlego Novo', 26, 'grp', 'vento'],
  ['Ladeira Vencida', 31, 'fire', 'montanha'],
  ['Praça Cheia', 33, 'grp', 'grupo'],
  ['Ninguém Fica pra Trás', 38, 'grp', 'maos'],
  ['Sol de Dezembro', 41, 'fire', 'sol'],
  ['Largada Inteira', 45, 'acc', 'bandeira'],
  ['Quase Lá', 46, 'fire', 'chama'],
  ['Fechei a T1', 50, 'acc', 'trofeu'],
]
const OURO: [string, number][] = [
  ['Nova Iguaçu', 3],
  ['Duque de Caxias', 7],
  ['São João de Meriti', 13],
  ['Belford Roxo', 18],
  ['Nilópolis', 23],
  ['Mesquita', 28],
  ['Queimados', 33],
  ['Japeri', 38],
  ['Magé', 43],
  ['Baixada Inteira', 48],
]

export const STICKERS: Sticker[] = [
  ...T1.map(([nome, nivel, cor, icone], i) => ({
    id: 'f' + String(i + 1).padStart(2, '0'),
    album: 'T1' as const,
    numero: i + 1,
    nome,
    nivel,
    raro: nivel === 45,
    cor,
    icone,
    criterio:
      nivel === 1
        ? 'Presente de toda a T1: vem no nível 1 do passe'
        : nivel === 50
          ? 'Sai no nível 50: fecha o álbum e libera a moldura Álbum completo'
          : `Sai no nível ${nivel} do passe, na trilha grátis`,
  })),
  ...OURO.map(([nome, nivel], i) => ({
    id: 'o' + String(i + 1).padStart(2, '0'),
    album: 'ouro' as const,
    numero: i + 1,
    nome,
    nivel,
    raro: false,
    cor: 'ouro',
    icone: 'cidade',
    criterio: `Trilha Premium, nível ${nivel}${nivel === 48 ? ' (fecha o Álbum Ouro)' : ''}`,
  })),
]

export const THEMES: ThemeItem[] = [
  { id: 'petroleo', nome: 'Petróleo', origem: 'gratis', nivel: null, descricao: 'O padrão. Cartão de vidro sobre o azul-petróleo.', fonte: 'Barlow Condensed', canto: 18, superficie: 'vidro', paletas: ['laranja', 'ciano', 'rosa', 'limao', 'violeta', 'livre'], paletaPadrao: 'laranja' },
  { id: 'simply', nome: 'Simply', origem: 'gratis', nivel: null, descricao: 'Claro e minimalista. Cartão branco, pílula preta.', fonte: 'Inter', canto: 22, superficie: 'cartão branco', paletas: ['grafite', 'energia', 'livre'], paletaPadrao: 'grafite' },
  { id: 'pb', nome: 'Preto e branco', origem: 'gratis', nivel: null, descricao: 'Alto contraste. Contorno de 2 px; o sozinho é listrado.', fonte: 'Inter grossa', canto: 16, superficie: 'contorno de 2 px', paletas: ['puro', 'livre'], paletaPadrao: 'puro' },
  { id: 'sobrio', nome: 'Sóbrio', origem: 'passe', nivel: 10, descricao: 'Chapado, títulos em caixa alta.', fonte: 'Barlow em caixa alta', canto: 20, superficie: 'chapada', paletas: ['laranja', 'ciano', 'rosa', 'limao', 'violeta', 'livre'], paletaPadrao: 'laranja' },
  { id: 'neon', nome: 'Neon', origem: 'passe', nivel: 30, descricao: 'Amanhecer rosa, sombra dura e relevo de fliperama.', fonte: 'Unbounded', canto: 22, superficie: 'sombra dura', paletas: ['limao', 'laranja', 'ciano', 'rosa', 'violeta', 'livre'], paletaPadrao: 'limao' },
  { id: 'brasa', nome: 'Brasa', origem: 'premium', nivel: 20, descricao: 'Vidro quente, brasa no canto. Exclusivo da trilha Premium.', fonte: 'Barlow Condensed', canto: 20, superficie: 'vidro quente', paletas: ['rosa', 'laranja', 'ciano', 'limao', 'violeta', 'livre'], paletaPadrao: 'rosa' },
  { id: 'dourada', nome: 'Noite Dourada', origem: 'premium', nivel: 40, descricao: 'Madrugada azul e ação em ouro. Exclusivo da trilha Premium.', fonte: 'Barlow Condensed em caixa alta', canto: 20, superficie: 'madrugada azul', paletas: ['ouro', 'livre'], paletaPadrao: 'ouro' },
]

export const PALETTES: PaletteItem[] = [
  { id: 'laranja', nome: 'Clássico', descricao: 'Laranja pra agir, ciano pra escolher.', origem: 'tema', nivel: null, temas: ['petroleo', 'sobrio', 'neon', 'brasa'], paleta: 'laranja', cor: '#FF7A2E' },
  { id: 'ciano', nome: 'Ciano', descricao: 'Ciano pra agir e escolher.', origem: 'tema', nivel: null, temas: ['petroleo', 'sobrio', 'neon', 'brasa'], paleta: 'ciano', cor: '#22D8CB' },
  { id: 'rosa', nome: 'Rosa', descricao: 'Rosa forte.', origem: 'tema', nivel: null, temas: ['petroleo', 'sobrio', 'neon', 'brasa'], paleta: 'rosa', cor: '#FF4FA8' },
  { id: 'limao', nome: 'Limão', descricao: 'Verde-limão elétrico.', origem: 'tema', nivel: null, temas: ['petroleo', 'sobrio', 'neon', 'brasa'], paleta: 'limao', cor: '#C6FF33' },
  { id: 'violeta', nome: 'Violeta', descricao: 'Violeta suave.', origem: 'tema', nivel: null, temas: ['petroleo', 'sobrio', 'neon', 'brasa'], paleta: 'violeta', cor: '#A98BFF' },
  { id: 'grafite', nome: 'Grafite', descricao: 'Preto, cinzas e branco.', origem: 'tema', nivel: null, temas: ['simply'], paleta: 'grafite', cor: '#1C1C1E' },
  { id: 'energia', nome: 'Energia', descricao: 'O branco com laranja vivo nos botões e números.', origem: 'tema', nivel: null, temas: ['simply'], paleta: 'energia', cor: '#FC5200' },
  { id: 'puro', nome: 'Puro', descricao: 'Preto no branco.', origem: 'tema', nivel: null, temas: ['pb'], paleta: 'puro', cor: '#FFFFFF' },
  { id: 'ouro-velho', nome: 'Ouro Velho', descricao: 'Dourado antigo.', origem: 'premium', nivel: 10, temas: ['petroleo', 'sobrio', 'neon', 'brasa', 'dourada'], paleta: 'ouro', cor: '#D9A93F' },
  { id: 'sol-das-6h', nome: 'Sol das 6h', descricao: 'Dourado do amanhecer.', origem: 'passe', nivel: 9, temas: ['petroleo', 'simply', 'pb', 'sobrio', 'neon', 'brasa', 'dourada'], paleta: 'livre', cor: '#F2A93B' },
  { id: 'mare', nome: 'Maré', descricao: 'Azul do mar.', origem: 'passe', nivel: 22, temas: ['petroleo', 'simply', 'pb', 'sobrio', 'neon', 'brasa', 'dourada'], paleta: 'livre', cor: '#2F8FD8' },
  { id: 'noite-na-praca', nome: 'Noite na Praça', descricao: 'Coral do letreiro.', origem: 'passe', nivel: 36, temas: ['petroleo', 'simply', 'pb', 'sobrio', 'neon', 'brasa', 'dourada'], paleta: 'livre', cor: '#FF6F61' },
  { id: 'fim-de-ano', nome: 'Fim de Ano', descricao: 'Verde das festas.', origem: 'passe', nivel: 44, temas: ['petroleo', 'simply', 'pb', 'sobrio', 'neon', 'brasa', 'dourada'], paleta: 'livre', cor: '#2FA36B' },
  { id: 'livre', nome: 'Sua cor', descricao: 'Qualquer cor: a gente ajusta o tom pra ficar legível.', origem: 'gratis', nivel: null, temas: ['petroleo', 'simply', 'pb', 'sobrio', 'neon', 'brasa', 'dourada'], paleta: 'livre', cor: '#7C5CFF' },
]

export const ICONS: IconItem[] = [
  { id: 'petroleo', nome: 'Petróleo', legenda: 'o padrão', origem: 'gratis', nivel: null, tema: 'petroleo' },
  { id: 'grafite', nome: 'Grafite', legenda: 'Simply', origem: 'gratis', nivel: null, tema: 'simply' },
  { id: 'energia', nome: 'Energia', legenda: 'Simply', origem: 'gratis', nivel: null, tema: 'simply' },
  { id: 'pb', nome: 'Preto e branco', legenda: 'alto contraste', origem: 'gratis', nivel: null, tema: 'pb' },
  { id: 'escuro', nome: 'Escuro', legenda: 'iOS', origem: 'sistema', nivel: null, tema: null },
  { id: 'tingido', nome: 'Tingido', legenda: 'iOS', origem: 'sistema', nivel: null, tema: null },
  { id: 'tematico', nome: 'Temático', legenda: 'Android', origem: 'sistema', nivel: null, tema: null },
  { id: 'neon', nome: 'Neon', legenda: 'do tema Neon', origem: 'passe', nivel: 30, tema: 'neon' },
  { id: 'chama', nome: 'Chama', legenda: 'nível 34', origem: 'passe', nivel: 34, tema: null },
  { id: 'largada', nome: 'Largada', legenda: 'nível 48', origem: 'passe', nivel: 48, tema: null },
  { id: 'brasa', nome: 'Brasa', legenda: 'do tema Brasa', origem: 'premium', nivel: 20, tema: 'brasa' },
  { id: 'dourado', nome: 'Dourado', legenda: 'com a paleta Ouro Velho', origem: 'premium', nivel: 10, tema: null },
]

export const TITLES: TitleItem[] = [
  { id: 'bonde-da-largada', nome: 'Bonde da Largada', origem: 'passe', nivel: 8 },
  { id: 'constante', nome: 'Constante', origem: 'passe', nivel: 17 },
  { id: 'chama-firme', nome: 'Chama Firme', origem: 'passe', nivel: 27 },
  { id: 'motor-da-largada', nome: 'Motor da Largada', origem: 'passe', nivel: 37 },
  { id: 'inabalavel', nome: 'Inabalável', origem: 'passe', nivel: 47 },
  { id: 'fechou-t1', nome: 'Fechou a T1', origem: 'passe', nivel: 50 },
  { id: 'estrela-do-bonde', nome: 'Estrela do Bonde', origem: 'passe', nivel: null },
  { id: 'largada-de-ouro', nome: 'Largada de Ouro', origem: 'premium', nivel: 8 },
  { id: 'fundador-tb3-dourado', nome: 'Fundador TB3', origem: 'premium', nivel: 45 },
]

export const FRAMES: FrameItem[] = [
  { id: 'simples', nome: 'Simples', origem: 'gratis', nivel: null, animada: false },
  { id: 'largada', nome: 'Largada', origem: 'passe', nivel: 2, animada: false },
  { id: 'chama', nome: 'Chama', origem: 'passe', nivel: 19, animada: false },
  { id: 'onda', nome: 'Onda', origem: 'passe', nivel: 32, animada: false },
  { id: 'medalha', nome: 'Medalha', origem: 'passe', nivel: 42, animada: false },
  { id: 'album-completo', nome: 'Álbum completo', origem: 'passe', nivel: 50, animada: false },
  { id: 'largada-dourada', nome: 'Largada dourada', origem: 'premium', nivel: 1, animada: false },
  { id: 'chama-dourada', nome: 'Chama Dourada', origem: 'premium', nivel: 5, animada: true },
  { id: 'fundador-dourado', nome: 'Fundador dourado', origem: 'premium', nivel: 45, animada: true },
]

export const HOME_WIDGETS: HomeWidgetDef[] = [
  { id: 'sequencia', nome: 'Sequência', descricao: 'Foto e os 7 dias', tamanhos: ['P', 'G'], modos: ['leve', 'completo'], precisa: null, escondidoTexto: 'a sequência continua no grupo', naGaleria: false },
  { id: 'treinarJunto', nome: 'Treinar junto', descricao: 'Treino e atalhos', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: null, escondidoTexto: 'o botão Treinar continua na barra', naGaleria: false },
  { id: 'passe', nome: 'Passe', descricao: 'Nível e prêmio', tamanhos: ['P', 'G'], modos: ['leve', 'completo'], precisa: null, escondidoTexto: 'o passe continua no Perfil', naGaleria: false },
  { id: 'desafio', nome: 'Desafio', descricao: 'Desafio do grupo', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: null, escondidoTexto: 'os desafios continuam em Grupos', naGaleria: false },
  { id: 'proximo', nome: 'Próximo treino', descricao: 'Dia, modalidade e quem vai', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: null, escondidoTexto: 'os treinos marcados continuam na Agenda', naGaleria: false },
  { id: 'dica', nome: 'Dica do dia', descricao: 'Ana ou Roger · orientação geral', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: null, escondidoTexto: 'as dicas continuam em Dicas', naGaleria: false },
  { id: 'atividade', nome: 'Atividade do grupo', descricao: 'No Completo, o pódio de presença', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: null, escondidoTexto: 'o pódio e o feed continuam em Grupos', naGaleria: false },
  { id: 'semana', nome: 'Sua semana', descricao: 'Treinos, km e tempo', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: null, escondidoTexto: 'seus números estão em Evolução', naGaleria: false },
  { id: 'agua', nome: 'Água', descricao: 'Copos que você marca, sem meta imposta', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: null, escondidoTexto: 'some do Início, os copos ficam guardados', naGaleria: true },
  { id: 'missoes', nome: 'Missões', descricao: 'As prontas e o Resgatar tudo', tamanhos: ['P', 'G'], modos: ['completo'], precisa: null, escondidoTexto: 'as missões continuam no Passe', naGaleria: true },
  { id: 'passos', nome: 'Passos', descricao: 'Passos de hoje e da semana. Só você vê.', tamanhos: ['P', 'G'], modos: ['zen', 'leve', 'completo'], precisa: 'saude', escondidoTexto: 'some do Início', naGaleria: true },
]

const S = (id: HomeSlot['id'], tamanho: HomeSlot['tamanho'], visivel = true): HomeSlot => ({ id, tamanho, visivel })

/** Layouts padrão do Início ("Voltar ao padrão" usa o do modo atual). */
export const HOME_LAYOUTS: Record<'completo' | 'leve' | 'zen' | 'comeco', HomeSlot[]> = {
  completo: [S('sequencia', 'G'), S('treinarJunto', 'G'), S('passe', 'G'), S('desafio', 'P'), S('proximo', 'P'), S('dica', 'G'), S('atividade', 'G'), S('semana', 'G', false)],
  leve: [S('sequencia', 'G'), S('treinarJunto', 'G'), S('semana', 'G'), S('proximo', 'P'), S('desafio', 'P'), S('dica', 'G'), S('atividade', 'G'), S('passe', 'G', false)],
  zen: [S('treinarJunto', 'G'), S('proximo', 'P'), S('desafio', 'P'), S('semana', 'G'), S('dica', 'G'), S('atividade', 'G'), S('sequencia', 'G', false), S('passe', 'G', false)],
  comeco: [S('sequencia', 'G'), S('treinarJunto', 'G'), S('proximo', 'G'), S('dica', 'G'), S('semana', 'P'), S('passe', 'P'), S('desafio', 'P', false), S('atividade', 'G', false)],
}

export const DEFAULT_TELA_TREINO: TelaTreinoAjustes = {
  dados: ['distancia', 'tempo', 'ritmoAgora', 'quem', 'xp'],
  layout: 'grande',
  mapa: true,
  voz: 'roger',
  volume: 70,
  frequenciaVoz: 'km',
  avisarXP: true,
}

export const CARD_TEMPLATES: CardTemplate[] = [
  { id: 'foto-grupo', nome: 'Foto do grupo', curto: 'Com foto', descricao: 'A selfie do grupo, os números e quem foi.', origem: 'gratis', nivel: null },
  { id: 'mapa', nome: 'Mapa da rota', curto: 'Só a rota', descricao: 'A rota sem o início e o fim, e os números.', origem: 'gratis', nivel: null },
  { id: 'numeros', nome: 'Números grandes', curto: 'Minimalista', descricao: 'Só os números, sem foto.', origem: 'gratis', nivel: null },
  { id: 'figurinha', nome: 'Figurinha', curto: 'Figurinha', descricao: 'A medalha ou figurinha de hoje grande, com os números embaixo.', origem: 'gratis', nivel: null },
  { id: 'neon', nome: 'Neon', curto: 'Neon', descricao: 'Os números no jeito do tema Neon.', origem: 'passe', nivel: 30 },
]

export const CARD_BACKGROUNDS: CardBackground[] = [
  { id: 'tema', nome: 'Do tema', descricao: 'Segue o seu tema', foto: null, origem: 'gratis', nivel: null },
  { id: 'invertido', nome: 'Invertido', descricao: 'Claro no tema escuro, escuro no tema claro', foto: null, origem: 'gratis', nivel: null },
  { id: 'grupo', nome: 'Cor do grupo', descricao: 'Na cor do grupo', foto: null, origem: 'gratis', nivel: null },
  { id: 'largada', nome: 'Largada', descricao: 'Cartão de story do nível 6', foto: '/fotos/hero.jpg', origem: 'passe', nivel: 6 },
  { id: 'por-do-sol', nome: 'Pôr do Sol na Baixada', descricao: 'Cartão de story do nível 16', foto: '/fotos/amigos.jpg', origem: 'passe', nivel: 16 },
  { id: 'temporada', nome: 'Temporada', descricao: 'Cartão de story do nível 29', foto: '/fotos/grupo.jpg', origem: 'passe', nivel: 29 },
  { id: 'reta-final', nome: 'Reta Final', descricao: 'Cartão de story do nível 43', foto: '/fotos/movimento.jpg', origem: 'passe', nivel: 43 },
  { id: 'fechando-t1', nome: 'Fechando a T1', descricao: 'Cartão de story do nível 49', foto: '/fotos/selfie.jpg', origem: 'passe', nivel: 49 },
  { id: 'dourado', nome: 'Cartão do treino dourado', descricao: 'O story do grupo sai com moldura dourada', foto: '/fotos/hero.jpg', origem: 'premium', nivel: 30 },
  { id: 'fechei-dourado', nome: 'Fechei a T1 dourado', descricao: 'Cartão dourado do nível 50', foto: '/fotos/grupo.jpg', origem: 'premium', nivel: 50 },
]

export const CARD_STICKERS: CardSticker[] = [
  { id: 'reta-final', nome: 'Reta Final', texto: 'Reta Final', origem: 'passe', nivel: 40, stickerId: null },
  { id: 'tamo-junto', nome: 'Tamo junto', texto: 'Tamo junto!', origem: 'passe', nivel: 3, stickerId: null },
  { id: 'bora', nome: 'Bora!', texto: 'Bora!', origem: 'passe', nivel: 3, stickerId: null },
  { id: 'chama', nome: 'Chama', texto: 'semanas', origem: 'gratis', nivel: null, stickerId: null },
  { id: 'fig-praca-cheia', nome: 'Praça Cheia', texto: 'Praça Cheia', origem: 'passe', nivel: 33, stickerId: 'f11' },
  { id: 'fig-ninguem', nome: 'Ninguém Fica pra Trás', texto: 'Ninguém Fica pra Trás', origem: 'passe', nivel: 38, stickerId: 'f12' },
  { id: 'fig-sol-dezembro', nome: 'Sol de Dezembro', texto: 'Sol de Dezembro', origem: 'passe', nivel: 41, stickerId: 'f13' },
  { id: 'fig-fechei', nome: 'Fechei a T1', texto: 'Fechei a T1', origem: 'passe', nivel: 50, stickerId: 'f16' },
]

const PAT: [string, number][] = [
  ['Primeiro Passo', 0],
  ['Tênis Amarrado', 100],
  ['Bora Lá', 250],
  ['Ritmo Bom', 450],
  ['Fôlego em Dia', 700],
  ['Chama Acesa', 1000],
  ['Puxa-Bonde', 1400],
  ['Lenda da Praça', 2000],
  ['Motor do Grupo', 2600],
  ['Orgulho da Baixada', 3300],
  ['Dono das 6h', 4100],
  ['Patrimônio do Grupo', 5000],
  ['Cria da Praça', 6000],
  ['Brilho do Calçadão', 7200],
  ['Coração do Bonde', 8600],
  ['Farol do Grupo', 10200],
  ['Trem Bala da Baixada', 12000],
  ['Sol das 6h', 14000],
  ['Ídolo do Bairro', 16500],
  ['Lenda Viva', 19500],
  ['Pilar do Bonde', 23000],
  ['Raiz da Baixada', 27000],
  ['Constância em Pessoa', 31500],
  ['Monumento do Grupo', 36500],
  ['Hall da Fama TB3', 42000],
]
/** Patentes da vida (nunca zeram). Depois do Hall da Fama TB3, vem Hall da Fama II, III... a cada +6.000. */
export const PATENTES: Patente[] = PAT.map(([nome, xp], i) => ({ n: i + 1, nome, xp }))

export const XP_RULES: XPRule[] = [
  { id: 'treino', acao: 'Treino validado', xp: 100, limite: '1 por dia, 6 por semana', valida: 'Caminhada 25 min e 2 km · corrida 15 min e 2 km · academia 30 min e natação 20 min, na lista TB3' },
  { id: 'junto', acao: 'Treinar junto', xp: 50, limite: '1 por dia, 6 por semana', valida: 'Sessão por QR ou código, 2 pessoas ou mais, no mesmo lugar, juntas em 70% do treino' },
  { id: 'eu-vou', acao: '"Eu vou" num treino marcado do grupo', xp: 10, limite: '1 por dia, 3 por semana', valida: 'Quem confirma e falta 2 vezes no mês sem desmarcar perde os +10 do mês' },
  { id: 'semana', acao: 'Semana fechada (a sequência do grupo sobe)', xp: 40, limite: '1 por semana', valida: 'Automático' },
  { id: 'desafio', acao: 'Desafio semanal do grupo', xp: 80, limite: '1 por semana', valida: 'Fecha quando todo mundo chega à meta do app (mediana + 1, entre 3 e 5)' },
  { id: 'encontro', acao: 'Encontro TB3', xp: 100, limite: '1 por semana', valida: 'QR do encontro e GPS. O treino do encontro conta à parte.' },
  { id: 'surpresa', acao: 'Treino surpresa', xp: 30, limite: '1 por semana por grupo, no máximo 2', valida: 'Foto até 23h59 do mesmo dia. Turbo e evento não dobram.' },
  { id: 'em-casa', acao: 'Treino em casa (rotina guiada até o fim)', xp: 60, limite: '1 por semana', valida: 'Rotina de 15 min ou mais. Fora da meta, das mega missões e das travas.' },
  { id: 'grupo-inteiro', acao: 'Grupo inteiro', xp: 30, limite: '1 por semana', valida: 'Todo mundo do grupo (3 ou mais) treinou 2 vezes ou mais na semana' },
  { id: 'quiz', acao: 'Quiz da dica', xp: 10, limite: '1 por dia, 3 por semana', valida: 'Responder basta' },
  { id: 'receita', acao: 'Receita feita (foto do prato)', xp: 15, limite: '1 por dia, 2 por semana', valida: '"Apliquei hoje" continua com 0 XP' },
  { id: 'convite', acao: 'Amigo fez o 1º treino validado', xp: 60, limite: '3 por temporada', valida: 'Quem chegou ganha +50. Convidar nunca é obrigatório.' },
  { id: 'parceiro', acao: 'Desafio de parceiro', xp: 100, limite: '2 por temporada', valida: 'Só o que dá pra cumprir sem pagar, pelo QR do parceiro' },
  { id: 'conta-nova', acao: 'Conta nova', xp: 50, limite: 'uma vez', valida: 'Entra junto com o 1º treino validado' },
  { id: 'missao', acao: 'Missões do dia e da semana', xp: 10, limite: 'dia +10; semana +80, +30 e +20', valida: 'Caem no Resgatar; domingo 23h59 o app resgata sozinho' },
  { id: 'mega', acao: 'Mega missões', xp: 150, limite: '6 por temporada', valida: 'Uma nova nas semanas 1, 3, 5, 7, 9 e 11' },
  { id: 'largada', acao: 'Largada: 6 primeiros treinos', xp: 0, limite: 'treino e junto em dobro', valida: 'Não conta nas travas dos prêmios físicos' },
  { id: 'turbo', acao: 'Turbo 24 h', xp: 0, limite: 'treino e junto em dobro por 24 h', valida: 'Não soma com o fim de semana em dobro' },
  { id: 'evento', acao: 'Fim de semana do Move Junto', xp: 0, limite: 'treino e junto em dobro', valida: 'T1: 7 e 8 nov, 12 e 13 dez' },
  { id: 'folego', acao: 'Fôlego guardado', xp: 50, limite: '+50 por treino na volta', valida: 'Cada semana inteira sem treino guarda +100, até 300' },
  { id: 'reforco', acao: 'Reforço de ritmo', xp: 50, limite: '+50 por treino validado', valida: 'Enquanto o XP da temporada estiver abaixo de 750 × semanas passadas' },
]
