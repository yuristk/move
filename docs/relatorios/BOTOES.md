# Botões mortos (detector de clique)

Gerado em 2026-12-02T15:17:42.676Z · 35.46 min · estados: yuri/antes/completo/petroleo, yuri/depois/completo/petroleo, iniciante/completo/petroleo.

191 rotas, 3730 elementos interativos visíveis, 1290 clicados um por um (itens repetidos de lista e links iguais da barra testados uma vez).

Efeito = em até 1,5 s mudou a URL (ou o roteador começou a navegar), o DOM (fora do que já muda sozinho, como cronômetros e o mapa), o estado salvo, a rolagem da tela, o foco (campo de texto ou seção), ou houve download, compartilhar/copiar, nova aba, seletor de arquivo ou de cor, câmera/GPS, wake lock, voz ou diálogo. Recursos do aparelho são simulados (stubs) e registrados.

Como rodar de novo: `node scripts/botoes.cjs` (ou `TB3_BASE=http://localhost:3200 node scripts/botoes.cjs` contra o build de produção); `--reteste` reabre só os "sem efeito"; `--relatorio` refaz este arquivo a partir do botoes.json.

| resultado | quantos |
|---|---|
| sem efeito | 10 |
| provável ok (já selecionado) | 99 |
| coberto por outro elemento | 3 |
| erro de página ao clicar | 0 |

## Sem efeito (4 agrupados)

- **conteudo** `/rotinas/treino` · button "Aquece 3 min, agora. Ir pra esse passo" · `div.c.app-root > main.c-screen.c-pb > section.c-list:nth-of-type(3) > button.c-li:nth-of-type(1)` · yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; iniciante/completo/petroleo
- **conteudo** `/rotinas/treino` · button "Anda 25 min, agora. Ir pra esse passo" · `div.c.app-root > main.c-screen.c-pb > section.c-list:nth-of-type(3) > button.c-li` · iniciante/completo/petroleo
- **grupos** `/agenda/mes` · button "SÁB 28 Corrida das 6h15 6h15 · Trio das 6h Vou" · `div.c.app-root > main.c-screen.c-pb > div.c-list:nth-of-type(4) > button.c-li:nth-of-type(1)` · yuri/antes/completo/petroleo; yuri/depois/completo/petroleo
- **inicio** `/personalizar/inicio` · button "Voltar ao padrão do modo Completo" · `div.c.app-root > main.c-screen.c-pb > div.c-row.c-sb:nth-of-type(2) > button.c-lk:nth-of-type(2)` · yuri/depois/completo/petroleo; iniciante/completo/petroleo

## Não testados (a tela mudou depois de recarregar) (8)

- `/comeco` (yuri/antes/completo/petroleo) "Outro dia"
- `/passe/nivel` (yuri/antes/completo/petroleo) "Ver missões"
- `/passe/nivel` (yuri/antes/completo/petroleo) "Fechar"
- `/personalizar/inicio` (yuri/antes/completo/petroleo) "Voltar ao padrão do modo Completo"
- `/passe/nivel` (yuri/depois/completo/petroleo) "Fechar"
- `/` (iniciante/completo/petroleo) "Passe da temporada, nível 2. Faltam 100 XP pro 3. Ver o passe"
- `/conquista` (iniciante/completo/petroleo) "Ver os treinos marcados"
- `/dicas` (iniciante/completo/petroleo) "Da caminhada aos 5 km 3x por semana · Carol fez essa"

## Coberto por outro elemento (o clique de verdade cai em outro) (3)

- **inicio** `/` "Ver o Trio das 6h: Yuri, Roger e Ana" · `section.c-card.ph:nth-of-type(1) > div.c-photo:nth-of-type(1) > div.c-row.c-sb:nth-of-type(1) > a.c-row` coberto por `/div`
- **treinar-ao-vivo** `/treinar/ao-vivo` "OpenStreetMap" · `main.c-screen.c-pb > div:nth-of-type(1) > span.c-xs:nth-of-type(2) > a:nth-of-type(1)` coberto por `/div`
- **treinar-ao-vivo** `/treinar/ao-vivo` "Leaflet" · `main.c-screen.c-pb > div:nth-of-type(1) > span.c-xs:nth-of-type(2) > a:nth-of-type(2)` coberto por `/div`

## Provável ok (99)

- `/agenda` "Academia" (já estava selecionado)
- `/agenda` "Terça, 1º de dezembro" (já estava selecionado)
- `/agenda` "18h30" (já estava selecionado)
- `/agenda/mes` "Hoje, Sábado, 28: treino do grupo" (já estava selecionado)
- `/cadastro` "Petróleo, grátis, o padrão. Escolhido" (já estava selecionado)
- `/cadastro` "Clássico: laranja pra agir, ciano pra escolher" (já estava selecionado)
- `/cadastro` "Completo XP, passe e pódio" (já estava selecionado)
- `/config` "Meus grupos" (já estava selecionado)
- `/config` "Quilômetros" (já estava selecionado)
- `/desafios` "Ativos: 2" (já estava selecionado)
- `/desafios` "Minutos somados" (já estava selecionado)
- `/desafios` "14 dias" (já estava selecionado)
- `/desafios` "Selo Relógio, escolhido" (já estava selecionado)
- `/dicas` "Vídeo" (já estava selecionado)
- `/demo` "Yuri · ativo Padrão. Treina com o Trio das 6h, passe no nível 39" (já estava selecionado)
- `/perfil/vitrine` "Capa: a galera correndo na praia. Em uso" (já estava selecionado)
- `/perfil/vitrine` "Moldura Chama, ganha no nível 19 do passe. Em uso" (já estava selecionado)
- `/personalizar` "Petróleo, grátis, o padrão. Em uso" (já estava selecionado)
- `/personalizar` "Clássico: Laranja pra agir, ciano pra escolher" (já estava selecionado)
- `/personalizar/cores` "Clássico: laranja pra agir, ciano pra escolher. O padrão do tema, salv" (já estava selecionado)
- `/personalizar/icone` "Ver na prévia: claro, o jeito normal" (já estava selecionado)
- `/personalizar/icone` "Ícone Petróleo, o padrão, grátis. Em uso" (já estava selecionado)
- `/personalizar/jogo` "Completo, o padrão: XP, passe e pódio de presença. Em uso" (já estava selecionado)
- `/personalizar/inicio` "Editar" (já estava selecionado)
- `/personalizar/inicio` "Grande, largura toda" (já estava selecionado)
- `/personalizar/temas` "Petróleo, Em uso. Cantos de 18 px, títulos em Barlow Condensed, vidro." (já estava selecionado)
- `/personalizar/temas/previa` "Petróleo" (já estava selecionado)
- `/premium` "Passe da Temporada, 49 reais e 90 centavos, pagamento único, não renov" (já estava selecionado)
- `/rotinas` "Todas" (já estava selecionado)
- `/treinar` "Corrida" (já estava selecionado)
- `/treinar/academia` "Circular" (já estava selecionado)
- `/treinar/cartao` "Foto do grupo, o seu modelo. Em uso" (já estava selecionado)
- `/treinar/cartao/editar` "Com foto, o seu modelo. Em uso" (já estava selecionado)
- `/treinar/cartao/editar` "Do tema: segue o seu tema. Em uso" (já estava selecionado)
- `/treinar/cartao/editar` "Embaixo" (já estava selecionado)
- `/dicas/antes-de-correr-cedo` "Todo treino" (já estava selecionado)
- `/receitas/omelete-de-forno` "3 porções" (já estava selecionado)
- `/agenda/mes` "Hoje, Segunda, 30" (já estava selecionado)
- `/perfil/vitrine` "Capa: caminhada no fim de tarde. Em uso" (já estava selecionado)
- `/treinar` "Só quem tiver o código" (já estava selecionado)
- `/treinar` "Praça do Pacificador" (já estava selecionado)
- `/treinar` "3 km" (já estava selecionado)

## Avisos (9)

- `/comeco` (yuri/antes/completo/petroleo): não achei de novo: main.c-screen.com-barra > section.c-card.hi:nth-of-type(3) > div.c-g2:nth-of-type(4) > button.c-btn.sec:nth-of-type(2) "Outro dia" (em /comeco, 19 alvos)
- `/passe/nivel` (yuri/antes/completo/petroleo): não achei de novo: section.tb3-sheet > div.tb3-sheet-foot:nth-of-type(3) > div.c-row > a.c-btn "Ver missões" (em /passe/nivel, 5 alvos)
- `/passe/nivel` (yuri/antes/completo/petroleo): não achei de novo: section.tb3-sheet > div.tb3-sheet-foot:nth-of-type(3) > div.c-row > button.c-btn.sec "Fechar" (em /passe/nivel, 5 alvos)
- `/personalizar/inicio` (yuri/antes/completo/petroleo): não achei de novo: div.c.app-root > main.c-screen.c-pb > div.c-row.c-sb:nth-of-type(2) > button.c-lk:nth-of-type(2) "Voltar ao padrão do modo Completo" (em /personalizar/inicio, 37 alvos)
- `/treinar` (yuri/antes/completo/petroleo): a tela grava o estado sozinha (1× em 1,7 s): o sinal "estado mudou" foi ignorado aqui
- `/passe/nivel` (yuri/depois/completo/petroleo): não achei de novo: section.tb3-sheet > div.tb3-sheet-foot:nth-of-type(3) > div.c-row > button.c-btn.sec "Fechar" (em /passe/nivel, 5 alvos)
- `/` (iniciante/completo/petroleo): não achei de novo: div.c.app-root > main.c-screen.com-barra > div.c-wgrid:nth-of-type(2) > a.c-card.c-w:nth-of-type(2) "Passe da temporada, nível 2. Faltam 100 XP pro 3. Ver o passe" (em /, 5 alvos)
- `/conquista` (iniciante/completo/petroleo): não achei de novo: div.c.app-root > main.c-screen.c-pb > section.c-card.hi > a.c-lk:nth-of-type(2) "Ver os treinos marcados" (em /conquista, 8 alvos)
- `/dicas` (iniciante/completo/petroleo): não achei de novo: div.c.app-root > main.c-screen.com-barra > section.c-list:nth-of-type(1) > a.c-li:nth-of-type(2) "Da caminhada aos 5 km 3x por semana · Carol fez essa" (em /dicas, 33 alvos)
