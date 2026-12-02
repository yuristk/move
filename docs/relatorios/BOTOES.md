# Botões mortos (detector de clique)

Gerado em 2026-12-02T11:50:50.239Z · 16.13 min · estados: yuri/antes/completo/petroleo, yuri/depois/completo/petroleo, iniciante/completo/petroleo.

191 rotas, 3779 elementos interativos visíveis, 1341 clicados um por um (itens repetidos de lista e links iguais da barra testados uma vez).

Efeito = em até 1,5 s mudou a URL (ou o roteador começou a navegar), o DOM (fora do que já muda sozinho, como cronômetros e o mapa), o estado salvo, a rolagem da tela, o foco (campo de texto ou seção), ou houve download, compartilhar/copiar, nova aba, seletor de arquivo ou de cor, câmera/GPS, wake lock, voz ou diálogo. Recursos do aparelho são simulados (stubs) e registrados.

Como rodar de novo: `node scripts/botoes.cjs` (ou `TB3_BASE=http://localhost:3200 node scripts/botoes.cjs` contra o build de produção); `--reteste` reabre só os "sem efeito"; `--relatorio` refaz este arquivo a partir do botoes.json.

| resultado | quantos |
|---|---|
| sem efeito | 17 |
| provável ok (já selecionado) | 124 |
| coberto por outro elemento | 3 |
| erro de página ao clicar | 0 |

## Sem efeito (5 agrupados)

- **conteudo** `/rotinas/treino` · button "Aquece 3 min, agora. Ir pra esse passo" · `div.c.app-root > main.c-screen.c-pb > section.c-list:nth-of-type(3) > button.c-li:nth-of-type(1)` · yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; iniciante/completo/petroleo
- **conteudo** `/rotinas/treino` · button "Anda 25 min, agora. Ir pra esse passo" · `div.c.app-root > main.c-screen.c-pb > section.c-list:nth-of-type(3) > button.c-li` · iniciante/completo/petroleo
- **grupos** `/agenda/mes` · button "SÁB 28 Corrida das 6h15 6h15 · Trio das 6h Vou" · `div.c.app-root > main.c-screen.c-pb > div.c-list:nth-of-type(4) > button.c-li:nth-of-type(1)` · yuri/antes/completo/petroleo; yuri/depois/completo/petroleo
- **inicio** `/personalizar/inicio` · button "Voltar ao padrão do modo Completo" · `div.c.app-root > main.c-screen.c-pb > div.c-row.c-sb:nth-of-type(2) > button.c-lk:nth-of-type(2)` · yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; iniciante/completo/petroleo
- **treinar-ao-vivo** `/treinar/ao-vivo` · button "Centralizar o mapa em você" · `div.c.app-root > main.c-screen.c-pb > div:nth-of-type(1) > button.c-icobtn.sm:nth-of-type(2)` · yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; iniciante/completo/petroleo

## Linha de lista com cursor de mão e sem ação (a classe .c-li do c.css põe cursor:pointer em toda linha) (11)

- **social** `/evolucao` "Ana Trio das 6h 7 juntos"
- **social** `/evolucao` "Roger Trio das 6h 6 juntos"
- **social** `/evolucao` "Mais 1 treino e você empata com a Ana Presença no mês: Roger 13 · Ana "
- **treinar-outros** `/treinar/surpresa` "Trio das 6h qui, 19 nov · 3 registros · você foi +30 XP"
- **treinar-outros** `/treinar/surpresa` "Trio das 6h qui, 5 nov · 3 registros · você foi +30 XP"
- **social** `/evolucao` "Treine com alguém e aparece aqui Junto vale mais e é mais gostoso."

## Coberto por outro elemento (o clique de verdade cai em outro) (3)

- **inicio** `/` "Ver o Trio das 6h: Yuri, Roger e Ana" · `section.c-card.ph:nth-of-type(1) > div.c-photo:nth-of-type(1) > div.c-row.c-sb:nth-of-type(1) > a.c-row` coberto por `/div`
- **treinar-ao-vivo** `/treinar/ao-vivo` "OpenStreetMap" · `main.c-screen.c-pb > div:nth-of-type(1) > span.c-xs:nth-of-type(2) > a:nth-of-type(1)` coberto por `/div`
- **treinar-ao-vivo** `/treinar/ao-vivo` "Leaflet" · `main.c-screen.c-pb > div:nth-of-type(1) > span.c-xs:nth-of-type(2) > a:nth-of-type(2)` coberto por `/div`

## Provável ok (124)

- `/` "Início" (já estava selecionado)
- `/agenda` "Academia" (já estava selecionado)
- `/agenda` "Terça, 1º de dezembro" (já estava selecionado)
- `/agenda` "18h30" (já estava selecionado)
- `/agenda/mes` "Hoje, Sábado, 28: treino do grupo" (já estava selecionado)
- `/config` "Meus grupos" (já estava selecionado)
- `/config` "Quilômetros" (já estava selecionado)
- `/config` "Esconder início e fim da rota Corta 300 m de cada ponta, pra não mostr" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/config` "Mapa no cartão postado Só o desenho, sem nome de rua" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/config` "Saúde do celular no XP Treinos de relógio e outros apps" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/config` "Saúde do celular Passos e batimentos no Início. Só você vê." (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/config` "Localização no treino Só durante o treino, pro mapa e pra validar" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/config` "Câmera Ler o QR da sala e as fotos do treino" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/config` "Avisos do grupo Treino surpresa e recados do mural" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/desafios` "Ativos: 2" (já estava selecionado)
- `/desafios` "Minutos somados" (já estava selecionado)
- `/desafios` "14 dias" (já estava selecionado)
- `/desafios` "Selo Relógio, escolhido" (já estava selecionado)
- `/dicas` "Pra você" (já estava selecionado)
- `/demo` "Yuri · ativo Padrão. Treina com o Trio das 6h, passe no nível 39" (já estava selecionado)
- `/perfil/vitrine` "Capa: a galera correndo na praia. Em uso" (já estava selecionado)
- `/perfil/vitrine` "Moldura Chama, ganha no nível 19 do passe. Em uso" (já estava selecionado)
- `/personalizar` "Petróleo, grátis, o padrão. Em uso" (já estava selecionado)
- `/personalizar` "Clássico: Laranja pra agir, ciano pra escolher" (já estava selecionado)
- `/personalizar/icone` "Ver na prévia: claro, o jeito normal" (já estava selecionado)
- `/personalizar/icone` "Ícone Petróleo, o padrão, grátis. Em uso" (já estava selecionado)
- `/personalizar/cores` "Clássico: laranja pra agir, ciano pra escolher. O padrão do tema, salv" (já estava selecionado)
- `/personalizar/jogo` "Completo, o padrão: XP, passe e pódio de presença. Em uso" (já estava selecionado)
- `/personalizar/inicio` "Editar" (já estava selecionado)
- `/personalizar/inicio` "Grande, largura toda" (já estava selecionado)
- `/personalizar/temas` "Petróleo, Em uso. Cantos de 18 px, títulos em Barlow Condensed, vidro." (já estava selecionado)
- `/personalizar/temas/previa` "Petróleo" (já estava selecionado)
- `/personalizar/tela-treino` "Distância 1º · número grande · 3,2 km" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/personalizar/tela-treino` "Tempo 2º · número grande · 20:13" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/personalizar/tela-treino` "Ritmo agora 3º · número grande · 6:19/km" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/personalizar/tela-treino` "Quem tá com você Ana e Roger, sem ranking" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/premium` "Passe da Temporada, 49 reais e 90 centavos, pagamento único, não renov" (já estava selecionado)
- `/rotinas` "Todas" (já estava selecionado)
- `/treinar` "Corrida" (já estava selecionado)
- `/treinar/academia` "Circular" (já estava selecionado)
- `/treinar/cartao` "Foto do grupo, o seu modelo. Em uso" (já estava selecionado)
- `/treinar/cartao/editar` "Com foto, o seu modelo. Em uso" (já estava selecionado)
- `/treinar/cartao/editar` "Do tema: segue o seu tema. Em uso" (já estava selecionado)
- `/treinar/cartao/editar` "Embaixo" (já estava selecionado)
- `/agenda/mes` "Hoje, Segunda, 30" (já estava selecionado)
- `/perfil/vitrine` "Capa: caminhada no fim de tarde. Em uso" (já estava selecionado)
- `/personalizar/tela-treino` "Tempo 2º · número grande · 35:12" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/personalizar/tela-treino` "Ritmo agora 3º · número grande · 11:00/km" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/personalizar/tela-treino` "Quem tá com você quem entrar na sala" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/personalizar/tela-treino` "2 XP rolando Completo +300 garantidos, o resto no fim" (linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte)
- `/treinar` "Só quem tiver o código" (já estava selecionado)
- `/treinar` "Praça do Pacificador" (já estava selecionado)
- `/treinar` "3 km" (já estava selecionado)
