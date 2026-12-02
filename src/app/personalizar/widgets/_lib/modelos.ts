// Catálogo dos widgets do TB3 fora do app (iPhone e Android), com as imagens de public/widgets/
// (tiradas de docs/widgets-png, em WebP leve) e o passo a passo pra pôr cada um.

import type { DB } from '@/lib/types'
import { doUmNutri, gEu } from '@/lib/pessoa'

export type SO = 'ios' | 'android'

/** Os textos dos modelos com o nome dos nutricionistas do estado ("do Roger ou da Ana") e a concordância
 *  com quem está com o celular ("com grupo e sozinho/sozinha"). */
export function sobreDaConta(db: Pick<DB, 'people' | 'meId'>, texto: string) {
  return texto.replace(/do Roger ou da Ana/g, doUmNutri(db)).replace(/\bsozinho\b/g, gEu(db, 'sozinho', 'sozinha'))
}

export interface Modelo {
  id: string
  nome: string
  tamanho: string
  sobre: string
  img: string
  alt: string
}

export interface Tela {
  id: string
  nome: string
  sobre: string
  img: string
  mini: string
  alt: string
  deitada?: boolean
}

const M = (so: SO, arq: string) => `/widgets/modelos/${so}-${arq}.webp`
const T = (arq: string) => ({ img: `/widgets/telas/${arq}.webp`, mini: `/widgets/telas/${arq}-mini.webp` })

export const MODELOS: Record<SO, Modelo[]> = {
  ios: [
    { id: 'pequenos-1', nome: 'Sequência do grupo e Bora junto', tamanho: 'Pequenos', sobre: 'As semanas seguidas do grupo e o que falta pra virar a próxima; ao lado, a foto do grupo com o botão que abre a sala.', img: M('ios', 'pequenos-1'), alt: 'Widgets pequenos Sequência do grupo e Bora junto nos temas Petróleo, Neon, Simply e Preto e branco' },
    { id: 'pequenos-2', nome: 'Próximo treino e Passe da temporada', tamanho: 'Pequenos', sobre: 'Hora, lugar e quem já confirmou, com o "Eu vou"; e o nível do passe com o próximo prêmio grátis.', img: M('ios', 'pequenos-2'), alt: 'Widgets pequenos Próximo treino e Passe da temporada em cada tema' },
    { id: 'pequenos-3', nome: 'Saúde do dia e Último treino', tamanho: 'Pequenos', sobre: 'Minutos se mexendo e passos de hoje (só você vê); e a foto do último treino com km e tempo.', img: M('ios', 'pequenos-3'), alt: 'Widgets pequenos Saúde do dia e Último treino em cada tema' },
    { id: 'proximo-m', nome: 'Próximo treino', tamanho: 'Médio', sobre: 'O treino de hoje, quem vai e o que vem depois, com o "Eu vou" que confirma sem abrir o app.', img: M('ios', 'proximo-m'), alt: 'Widget médio Próximo treino em cada tema' },
    { id: 'passe-m', nome: 'Passe da temporada', tamanho: 'Médio', sobre: 'O nível, a barra e o próximo prêmio grátis. Prêmio de verdade esperando aparece embaixo.', img: M('ios', 'passe-m'), alt: 'Widget médio Passe da temporada em cada tema' },
    { id: 'semana-m', nome: 'Sua semana', tamanho: 'Médio', sobre: 'Os 7 dias, com grupo e sozinho, km e tempo da semana.', img: M('ios', 'semana-m'), alt: 'Widget médio Sua semana em cada tema' },
    { id: 'squad-m', nome: 'Squad agora', tamanho: 'Médio', sobre: 'Quem confirmou, quem está treinando e o "Mandar salve". É o status que cada um marcou, nunca GPS.', img: M('ios', 'squad-m'), alt: 'Widget médio Squad agora em cada tema' },
    { id: 'saude-m', nome: 'Saúde do dia', tamanho: 'Médio', sobre: 'Minutos, passos e o próximo treino, lidos com a sua permissão. Sem peso e sem caloria.', img: M('ios', 'saude-m'), alt: 'Widget médio Saúde do dia em cada tema' },
    { id: 'ultimo-m', nome: 'Último treino', tamanho: 'Médio', sobre: 'Foto, km, tempo e os rostos de quem foi, com atalho pro cartão.', img: M('ios', 'ultimo-m'), alt: 'Widget médio Último treino em cada tema' },
    { id: 'dica-m', nome: 'Dica do dia', tamanho: 'Médio', sobre: 'Uma dica curta do Roger ou da Ana, sempre com "Orientação geral, não substitui consulta".', img: M('ios', 'dica-m'), alt: 'Widget médio Dica do dia em cada tema' },
    { id: 'painel-g', nome: 'Painel', tamanho: 'Grande', sobre: 'O nível, o próximo treino com o "Eu vou", a sequência e o desafio, tudo junto.', img: M('ios', 'painel-g'), alt: 'Widget grande Painel em cada tema' },
    { id: 'bloqueio', nome: 'Tela de bloqueio e corrida ao vivo', tamanho: 'Bloqueio', sobre: 'Na tela de bloqueio: sequência e próximo treino. Durante o treino: a atividade ao vivo com km juntos, tempo e ritmo. Mapa e localização, nunca.', img: M('ios', 'bloqueio'), alt: 'Tela de bloqueio do iPhone com os widgets do TB3 e a corrida ao vivo' },
  ],
  android: [
    { id: 'principais', nome: 'Os principais em cada tema', tamanho: 'Visão geral', sobre: 'Sequência, Bora junto e Próximo treino em Petróleo, Neon, Simply, Preto e branco e no Material You.', img: M('android', 'principais'), alt: 'Tela inicial do Android com os widgets principais em cada tema' },
    { id: 'sequencia', nome: 'Sequência do grupo', tamanho: '2×2 e 4×1', sobre: 'Semanas seguidas em tracinhos e o que falta pra virar a próxima. Toque abre o grupo.', img: M('android', 'sequencia'), alt: 'Widget Sequência do grupo em cada tema do Android' },
    { id: 'treinar-junto', nome: 'Treinar junto', tamanho: '2×1 e 1×1', sobre: 'O atalho mais rápido: Bora junto abre a sessão num toque; o QR entra na sessão de alguém.', img: M('android', 'treinar-junto'), alt: 'Widget Treinar junto em cada tema do Android' },
    { id: 'proximo', nome: 'Próximo treino', tamanho: '4×2', sobre: 'Hora, lugar, foto do grupo e o "Eu vou" / "Não dá" que respondem sem abrir o app.', img: M('android', 'proximo'), alt: 'Widget Próximo treino em cada tema do Android' },
    { id: 'squad', nome: 'Squad agora', tamanho: '4×2', sobre: 'Quem confirmou, quem treina agora e o "Mandar salve". Status marcado, nunca GPS.', img: M('android', 'squad'), alt: 'Widget Squad agora em cada tema do Android' },
    { id: 'passe', nome: 'Passe da temporada', tamanho: '2×2 e 4×2', sobre: 'Nível, barra e o próximo prêmio grátis; o prêmio de verdade esperando por você.', img: M('android', 'passe'), alt: 'Widget Passe da temporada em cada tema do Android' },
    { id: 'semana', nome: 'Sua semana', tamanho: '4×2', sobre: 'Os 7 dias com grupo e sozinho, km e tempo.', img: M('android', 'semana'), alt: 'Widget Sua semana em cada tema do Android' },
    { id: 'saude', nome: 'Saúde do dia', tamanho: '2×2 e 4×1', sobre: 'Minutos se mexendo e passos, lidos com a sua permissão. Só você vê.', img: M('android', 'saude'), alt: 'Widget Saúde do dia em cada tema do Android' },
    { id: 'ultimo', nome: 'Último treino', tamanho: '4×2', sobre: 'Foto do treino com km, tempo e quem foi.', img: M('android', 'ultimo'), alt: 'Widget Último treino em cada tema do Android' },
    { id: 'dica', nome: 'Dica do dia', tamanho: '4×2', sobre: 'Dica do Roger ou da Ana, com "Orientação geral, não substitui consulta".', img: M('android', 'dica'), alt: 'Widget Dica do dia em cada tema do Android' },
    { id: 'painel', nome: 'Painel', tamanho: '4×4', sobre: 'Nível, próximo treino, sequência e desafio num widget só.', img: M('android', 'painel'), alt: 'Widget Painel em cada tema do Android' },
    { id: 'sem-cartao', nome: 'Sem cartão', tamanho: 'Transparente', sobre: 'Só a chama e o número, direto no papel de parede.', img: M('android', 'sem-cartao'), alt: 'Widgets transparentes sobre papéis de parede claros e escuros' },
    { id: 'sua-cor', nome: 'Sua cor dentro do tema', tamanho: 'Todos', sobre: 'O widget usa a mesma cor que você escolheu no app, ajustada pra ficar legível.', img: M('android', 'sua-cor'), alt: 'Widgets com a cor escolhida pela pessoa em cada tema' },
  ],
}

export const TELAS: Record<SO, Tela[]> = {
  ios: [
    { id: 'inicio', nome: 'Tela inicial', sobre: 'Sequência, saúde do dia, próximo treino e squad agora.', alt: 'Tela inicial do iPhone com quatro widgets do TB3', ...T('ios-inicio') },
    { id: 'editar', nome: 'Escolher o widget', sobre: 'A galeria de widgets do iPhone, com os tamanhos do TB3.', alt: 'Galeria de widgets do iPhone mostrando o TB3 Move Junto', ...T('ios-editar') },
    { id: 'bloqueio', nome: 'Tela de bloqueio', sobre: 'Sequência e próximo treino em cima do relógio.', alt: 'Tela de bloqueio do iPhone com os widgets do TB3', ...T('ios-bloqueio') },
    { id: 'ilha', nome: 'Treino ao vivo', sobre: 'A Ilha Dinâmica e a atividade ao vivo durante a corrida.', alt: 'Ilha Dinâmica e atividade ao vivo do TB3 durante a corrida', ...T('ios-ilha') },
    { id: 'standby', nome: 'StandBy', sobre: 'Celular deitado carregando: o treino ao vivo em tela cheia.', alt: 'Modo StandBy do iPhone com o treino ao vivo do TB3', deitada: true, ...T('ios-standby') },
  ],
  android: [
    { id: 'inicio', nome: 'Tela inicial', sobre: 'Sequência, saúde do dia, próximo treino e squad agora.', alt: 'Tela inicial do Android com os widgets do TB3', ...T('android-inicio') },
    { id: 'bloqueio', nome: 'Tela de bloqueio', sobre: 'Os avisos do grupo e o próximo treino.', alt: 'Tela de bloqueio do Android com avisos do TB3', ...T('android-bloqueio') },
    { id: 'aovivo', nome: 'Treino ao vivo', sobre: 'A notificação contínua com Pausar e Finalizar.', alt: 'Notificação contínua do treino ao vivo no Android', ...T('android-aovivo') },
    { id: 'aovivo-inicio', nome: 'Ao vivo na tela inicial', sobre: 'Os widgets mudam sozinhos enquanto o treino rola.', alt: 'Tela inicial do Android durante o treino ao vivo', ...T('android-aovivo-inicio') },
    { id: 'you', nome: 'Material You', sobre: 'Os widgets pegam a cor do seu papel de parede.', alt: 'Widgets do TB3 com as cores do papel de parede no Android', ...T('android-you') },
  ],
}

export const COMO_POR: Record<SO, { titulo: string; passos: string[] }[]> = {
  ios: [
    {
      titulo: 'Na tela inicial',
      passos: ['Segure um espaço vazio da tela inicial até os apps tremerem.', 'Toque em Editar e depois em Adicionar widget (ou no + do canto).', 'Procure “TB3 Move Junto”.', 'Deslize pra escolher o modelo e o tamanho e toque em Adicionar widget.', 'Pra trocar o grupo do widget, segure ele e toque em Editar widget.'],
    },
    {
      titulo: 'Na tela de bloqueio',
      passos: ['Com o celular desbloqueado, segure a tela de bloqueio.', 'Toque em Personalizar e escolha a tela de bloqueio.', 'Toque na área dos widgets, embaixo do relógio, e escolha o TB3.'],
    },
    {
      titulo: 'Durante o treino',
      passos: ['A atividade ao vivo aparece sozinha quando o treino começa.', 'Se não aparecer: Ajustes › TB3 Move Junto › Atividades ao Vivo, e ligue.', 'Com o celular deitado carregando, o StandBy mostra o treino em tela cheia.'],
    },
  ],
  android: [
    {
      titulo: 'Na tela inicial',
      passos: ['Segure um espaço vazio da tela inicial.', 'Toque em Widgets.', 'Procure “TB3 Move Junto” e toque no app pra ver os modelos.', 'Segure o modelo e arraste pra tela. Dá pra esticar pros tamanhos maiores.', 'Pra trocar o grupo do widget, toque e segure nele e escolha Configurar.'],
    },
    {
      titulo: 'Durante o treino',
      passos: ['A notificação contínua aparece quando o treino começa, com Pausar e Finalizar.', 'Na tela de bloqueio ela fica em cima; os nomes podem ser escondidos aqui no app.'],
    },
    {
      titulo: 'Com as cores do papel de parede',
      passos: ['Escolha o tema Material You no widget (Configurar › Tema).', 'O widget pega as cores do seu papel de parede e troca junto.'],
    },
  ],
}
