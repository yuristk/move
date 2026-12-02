# Varredura do app (390 px)

Gerado em 2026-12-02T15:05:28.968Z · 3082 páginas abertas (242 rotas distintas) em 32 estados · 71.1 min.

Como rodar de novo: `node scripts/varredura.cjs` (matriz completa) ou `node scripts/varredura.cjs --rapido`. Contra o build de produção: `NEXT_DIST_DIR=.next-build npm run build`, `NEXT_DIST_DIR=.next-build npx next start -p 3200` e `TB3_BASE=http://localhost:3200 node scripts/varredura.cjs`. Os estados marcados com `[dev]` vieram de uma passada no servidor de desenvolvimento (avisos do React que só aparecem lá). Os detalhes de cada página estão em `varredura.json` (`paginasComProblema`) e `varredura.paginas.json`.

## Resumo

| tipo | problemas agrupados |
|---|---|
| erro | 6 |
| rolagem | 0 |
| corte | 11 |
| imagem | 0 |
| texto | 0 |
| link | 0 |
| toque | 28 |
| conhecido | 0 |

## erro (6)

> Nota da medição independente (2 dez, 15h25 UTC): os 6 erros abaixo são do mesmo instante, no estado yuri/antes/completo/dourada, quando o processo do servidor de desenvolvimento reiniciou sozinho (14h51; ERR_CONNECTION_RESET/REFUSED e o chunk do HMR). Reabertas depois em Dourada, /personalizar/widgets, /personalizar/widgets/catalogo e /premium respondem 200 sem pageerror, console.error nem requisição falha. Não são defeito do código. tsc --noEmit: 0 erros. NEXT_DIST_DIR=.next-build npm run build: ok (56 páginas).

- **personalizacao** · pageerror: Failed to load chunk /_next/static/chunks/%5Bturbopack%5D_browser_dev_hmr-client_hmr-client_ts_c8c997ce._.js from module [turbopack]/browser/dev/hmr-client/hmr-client.ts [app-client] (ecmascript, async loader)
  - 1 rota(s): `/personalizar/widgets` · 1 estado(s): yuri/antes/completo/dourada
- **personalizacao** · console.error: Failed to load resource: net::ERR_CONNECTION_RESET
  - 1 rota(s): `/personalizar/widgets` · 1 estado(s): yuri/antes/completo/dourada
- **personalizacao** · console.error: Failed to load resource: net::ERR_CONNECTION_REFUSED
  - 1 rota(s): `/personalizar/widgets` · 1 estado(s): yuri/antes/completo/dourada
- **personalizacao** · requisição falhou: falhou net::ERR_CONNECTION_RESET /_next/static/chunks/%5Bturbopack%5D_browser_dev_hmr-client_hmr-client_ts_c8c997ce._.js
  - 1 rota(s): `/personalizar/widgets` · 1 estado(s): yuri/antes/completo/dourada
- **personalizacao** · requisição falhou: falhou net::ERR_CONNECTION_RESET /personalizar/widgets/catalogo
  - 1 rota(s): `/personalizar/widgets/catalogo` · 1 estado(s): yuri/antes/completo/dourada
- **premium** · requisição falhou: falhou net::ERR_CONNECTION_REFUSED /premium
  - 1 rota(s): `/premium` · 1 estado(s): yuri/antes/completo/dourada

## corte (11)

- **conteudo** · cortado pelo contêiner (139…394 visível 139…371) div.c.app-root > main.c-screen.com-barra > section.c-card.ph:nth-of-type(1) > div.c-photo:nth-of-type(1): section.c-card.ph:nth-of-type(1) > div.c-photo:nth-of-type(1) > div.c-row.c-sb:nth-of-type(1) > button.c-tag.ov "CAMINHADA · 8 SEM · 15 A 40 MIN"
  - 7 rota(s): `/rotinas`, `/rotinas?rotina=caminhada-aos-5km`, `/rotinas?rotina=dos-5-aos-10`, `/rotinas?rotina=natacao-do-zero`, `/rotinas?rotina=caminhada-do-zero`, `/rotinas?rotina=academia-primeiro-mes`, `/rotinas?rotina=em-casa-sem-equipamento` · 4 estado(s): iniciante/completo/petroleo; iniciante/leve/petroleo; iniciante/zen/petroleo; iniciante/completo/simply/txt-xg/compacto
- **treinar-depois** · cortado pelo contêiner (47…112 visível 47…108) div.c.app-root > main.c-screen.c-pb > section.c-card:nth-of-type(4) > div.c-photo:nth-of-type(1): main.c-screen.c-pb > section.c-card:nth-of-type(4) > div.c-photo:nth-of-type(1) > span.c-num:nth-of-type(1) "5,0 km"
  - 1 rota(s): `/treinar/resumo` · 2 estado(s): yuri/antes/completo/neon; yuri/depois/completo/neon/txt-xg/compacto
- **treinar-depois** · cortado pelo contêiner (84…112 visível 84…108) div.c.app-root > main.c-screen.c-pb > section.c-card:nth-of-type(4) > div.c-photo:nth-of-type(1): section.c-card:nth-of-type(4) > div.c-photo:nth-of-type(1) > span.c-num:nth-of-type(1) > span "km"
  - 1 rota(s): `/treinar/resumo` · 2 estado(s): yuri/antes/completo/neon; yuri/depois/completo/neon/txt-xg/compacto
- **social** · cortado pelo contêiner (27…124 visível 27…119) div.c.app-root > main.c-screen.c-pb > section.c-card.ph:nth-of-type(1) > div.c-photo:nth-of-type(1): main.c-screen.c-pb > section.c-card.ph:nth-of-type(1) > div.c-photo:nth-of-type(1) > span.c-tag.ov "AO VIVO"
  - 1 rota(s): `/avisos` · 3 estado(s): yuri/antes/completo/petroleo/txt-xg/compacto; yuri/antes/completo/pb/txt-xg/compacto; yuri/antes/completo/dourada/txt-xg/compacto
- **premium** · cortado pelo contêiner (149…256 visível 149…247) section.c-card.hi:nth-of-type(1) > ul.c-g3 > li.c-col:nth-of-type(5) > span:nth-of-type(1): ul.c-g3 > li.c-col:nth-of-type(5) > span:nth-of-type(1) > span.c-tag.ov:nth-of-type(2) "ÁLBUM 8/10"
  - 1 rota(s): `/premium` · 3 estado(s): yuri/antes/completo/petroleo/txt-xg/compacto; yuri/antes/completo/pb/txt-xg/compacto; yuri/antes/completo/dourada/txt-xg/compacto
- **premium** · cortado pelo contêiner (261…368 visível 261…359) section.c-card.hi:nth-of-type(1) > ul.c-g3 > li.c-col:nth-of-type(6) > span:nth-of-type(1): ul.c-g3 > li.c-col:nth-of-type(6) > span:nth-of-type(1) > span.c-tag.ov:nth-of-type(2) "ÁLBUM 8/10"
  - 1 rota(s): `/premium` · 2 estado(s): yuri/depois/completo/neon/txt-xg/compacto; yuri/antes/completo/pb/txt-xg/compacto
- **treinar-depois** · sai da tela (262…393px): main.c-screen.c-pb > div.c-row.c-sb:nth-of-type(3) > div.c-col:nth-of-type(3) > span.c-num:nth-of-type(1) "6:12/km"
  - 1 rota(s): `/treinar/resumo` · 1 estado(s): yuri/depois/completo/neon/txt-xg/compacto
- **treinar-depois** · sai da tela (357…393px): div.c-row.c-sb:nth-of-type(3) > div.c-col:nth-of-type(3) > span.c-num:nth-of-type(1) > span "/km"
  - 1 rota(s): `/treinar/resumo` · 1 estado(s): yuri/depois/completo/neon/txt-xg/compacto
- **treinar-depois** · sai da tela (262…393px): main.c-screen.c-pb > div.c-row.c-sb:nth-of-type(3) > div.c-col:nth-of-type(3) > span.c-xs.c-mute:nth-of-type(2) "Ritmo médio"
  - 1 rota(s): `/treinar/resumo` · 1 estado(s): yuri/depois/completo/neon/txt-xg/compacto
- **treinar-depois** · sai da tela (286…439px): div.c.app-root > main.c-screen.c-pb > div.c-sec:nth-of-type(4) > a.c-tag.g "Trio das 6h · 3 de 3"
  - 1 rota(s): `/treinar/resumo` · 3 estado(s): yuri/depois/completo/neon/txt-xg/compacto; yuri/antes/completo/pb/txt-xg/compacto; yuri/antes/completo/dourada/txt-xg/compacto
- **treinar-depois** · sai da tela (296…429px): main.c-screen.c-pb > div.c-sec:nth-of-type(4) > a.c-tag.g > span "Trio das 6h · 3 de 3"
  - 1 rota(s): `/treinar/resumo` · 3 estado(s): yuri/depois/completo/neon/txt-xg/compacto; yuri/antes/completo/pb/txt-xg/compacto; yuri/antes/completo/dourada/txt-xg/compacto

## toque (28)

- **grupos** · 1 alvos de toque < 44 px (ex.: "TRIO DAS 6H" 109×33)
  - 12 rota(s): `/agenda`, `/agenda?grupo=trio`, `/agenda?grupo=caminhada-ju`, `/agenda?grupo=corrida-praca`, `/agenda?grupo=vila-caminha`, `/agenda?grupo=corre-meriti`, `/agenda?grupo=raia-das-7`, `/agenda?grupo=ferro-cedo` … · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **personalizacao** · 8 alvos de toque < 44 px (ex.: "Petróleo" 30×44; "Simply" 30×44; "Preto e branco" 30×44; "Sóbrio" 30×44)
  - 8 rota(s): `/personalizar/temas/previa`, `/personalizar/temas/previa?tema=petroleo`, `/personalizar/temas/previa?tema=simply`, `/personalizar/temas/previa?tema=pb`, `/personalizar/temas/previa?tema=sobrio`, `/personalizar/temas/previa?tema=neon`, `/personalizar/temas/previa?tema=brasa`, `/personalizar/temas/previa?tema=dourada` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 2 alvos de toque < 44 px (ex.: "CORRIDA · 8 SEM · 3X" 175×26; "Thiago Moura" 81×15)
  - 7 rota(s): `/rotinas`, `/rotinas?rotina=caminhada-aos-5km`, `/rotinas?rotina=dos-5-aos-10`, `/rotinas?rotina=natacao-do-zero`, `/rotinas?rotina=caminhada-do-zero`, `/rotinas?rotina=academia-primeiro-mes`, `/rotinas?rotina=em-casa-sem-equipamento` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-outros** · 1 alvos de toque < 44 px (ex.: "Corrida e caminhada" 133×17)
  - 6 rota(s): `/personalizar/tela-treino`, `/personalizar/tela-treino?mod=corrida`, `/personalizar/tela-treino?mod=caminhada`, `/personalizar/tela-treino?mod=bike`, `/personalizar/tela-treino?mod=academia`, `/personalizar/tela-treino?mod=natacao` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-ao-vivo** · 4 alvos de toque < 44 px (ex.: "OpenStreetMap" 75×12; "Leaflet" 32×12; "Ao vivo · 3 juntos" 142×30; "Só o grupo vê" 120×30)
  - 5 rota(s): `/treinar/ao-vivo`, `/treinar/ao-vivo?sozinho=1`, `/treinar/ao-vivo?sessao=s-trio-1128`, `/treinar/ao-vivo?sessao=s-praca-1205`, `/treinar/ao-vivo?sessao=s-trio-1205` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **inicio** · 1 alvos de toque < 44 px (ex.: "Terça, 18h30" 138×25)
  - 1 rota(s): `/` · 24 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **grupos** · 31 alvos de toque < 44 px (ex.: "1" 43×46; "2" 43×46; "3" 43×46; "4" 43×46)
  - 1 rota(s): `/agenda/mes` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **social** · 1 alvos de toque < 44 px (ex.: "Roger Tô ouvindo! Terça eu compenso." 320×34)
  - 1 rota(s): `/atividades` · 27 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **entrada** · 1 alvos de toque < 44 px (ex.: "Pular" 32×44)
  - 1 rota(s): `/cadastro` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **perfil** · 2 alvos de toque < 44 px (ex.: "Mudar" 41×44; "Editar" 37×44)
  - 1 rota(s): `/config` · 27 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-depois** · 1 alvos de toque < 44 px (ex.: "Ir pro treino" 67×15)
  - 1 rota(s): `/conquista` · 22 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **grupos** · 1 alvos de toque < 44 px (ex.: "1 convite" 56×16)
  - 1 rota(s): `/grupos` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **personalizacao** · 7 alvos de toque < 44 px (ex.: "Nível 37, grátis: Título "Motor da Largada", ganho" 50×42; "12" 50×42; "Nível 39, grátis: Adesivos TB3 para WhatsApp (pacote 4), gan" 50×42; "Nível 40, grátis: Kit Reta Final: Turbo 24 h + medalha "Reta" 50×42)
  - 1 rota(s): `/personalizar/jogo` · 28 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **personalizacao** · 1 alvos de toque < 44 px (ex.: "4 modelos" 60×17)
  - 1 rota(s): `/personalizar/widgets` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-depois** · 1 alvos de toque < 44 px (ex.: "Ir pro treino" 67×15)
  - 1 rota(s): `/treinar/cartao` · 22 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-depois** · 1 alvos de toque < 44 px (ex.: "Ir pro treino" 67×15)
  - 1 rota(s): `/treinar/cartao/editar` · 22 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-outros** · 2 alvos de toque < 44 px (ex.: "Fazer check-in por QR" 150×41; "Fecha a mega Experimente uma modalidade nova" 219×36)
  - 1 rota(s): `/treinar/natacao` · 27 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-depois** · 2 alvos de toque < 44 px (ex.: "Trio das 6h · 3 de 3" 126×26; "Ir pro treino" 67×15)
  - 1 rota(s): `/treinar/resumo` · 28 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 4 alvos de toque < 44 px (ex.: "Ovos 6 unidades" 320×36; "Tomate picado 1 e meio" 320×36; "Cebola picada 1 pequena" 320×36; "Sal, pimenta e cheiro-verde a gosto" 320×36)
  - 1 rota(s): `/receitas/omelete-de-forno` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 3 alvos de toque < 44 px (ex.: "Banana congelada 2 unidades" 320×36; "Morango ou frutas vermelhas 1 xícara" 320×36; "Aveia 2 colheres" 320×36)
  - 1 rota(s): `/receitas/acai-caseiro` · 32 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 5 alvos de toque < 44 px (ex.: "Ovos cozidos 2 unidades" 320×36; "Folhas 1 punhado" 320×36; "Tomate-cereja 6 unidades" 320×36; "Pepino em rodelas ½ unidade" 320×36)
  - 1 rota(s): `/receitas/bowl-ovos` · 5 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 4 alvos de toque < 44 px (ex.: "Ovo 1 unidade" 320×36; "Goma de tapioca 2 colheres" 320×36; "Folhas e tomate 1 punhado" 320×36; "Queijo branco 1 fatia" 320×36)
  - 1 rota(s): `/receitas/crepioca` · 5 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 4 alvos de toque < 44 px (ex.: "Grão-de-bico cozido 1 xícara" 320×36; "Arroz 1 xícara" 320×36; "Legumes picados 2 xícaras" 320×36; "Folhas 1 punhado" 320×36)
  - 1 rota(s): `/receitas/bowl-graos` · 5 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 3 alvos de toque < 44 px (ex.: "Ovos 2 unidades" 320×36; "Salada 1 prato" 320×36; "Pão integral 1 fatia" 320×36)
  - 1 rota(s): `/receitas/omelete-salada` · 5 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **conteudo** · 3 alvos de toque < 44 px (ex.: "Frutas congeladas 1 xícara" 320×36; "Iogurte natural 1 pote" 320×36; "Aveia 1 colher" 320×36)
  - 1 rota(s): `/receitas/smoothie-bowl` · 5 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **grupos** · 2 alvos de toque < 44 px (ex.: "Ana e você" 79×28; "Mandar boa pro recado de Ana" 28×28)
  - 1 rota(s): `/grupos/trio` · 28 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **grupos** · 2 alvos de toque < 44 px (ex.: "ver na agenda" 89×16; "Mandar boa pro recado de Jú" 28×28)
  - 1 rota(s): `/grupos/caminhada-ju` · 28 estado(s): yuri/antes/completo/petroleo; yuri/depois/completo/petroleo; yuri/domingo/completo/petroleo; yuri/fim/completo/petroleo …
- **treinar-outros** · 1 alvos de toque < 44 px (ex.: "Trio das 6h · aviso das 6h02" 194×26)
  - 1 rota(s): `/treinar/surpresa` · 4 estado(s): yuri/depois/leve/petroleo; yuri/depois/zen/petroleo; yuri/depois/completo/neon/txt-xg/compacto; yuri/depois/completo/brasa/livre#F5E663

## Faltando (rotas e desenhos sem tela) (1)

- desenho sem rota no mapa do /demo: CPasseTrilha

## Estados

| estado | páginas | com erro | ms médio |
|---|---|---|---|
| yuri/antes/completo/petroleo | 242 | 0 | 2371 |
| yuri/depois/completo/petroleo | 242 | 0 | 2469 |
| yuri/domingo/completo/petroleo | 242 | 0 | 2571 |
| yuri/fim/completo/petroleo | 242 | 0 | 2543 |
| iniciante/completo/petroleo | 197 | 0 | 2601 |
| yuri/antes/leve/petroleo | 71 | 0 | 2709 |
| yuri/antes/zen/petroleo | 71 | 0 | 2504 |
| yuri/depois/leve/petroleo | 71 | 0 | 2610 |
| yuri/depois/zen/petroleo | 71 | 0 | 2552 |
| yuri/domingo/leve/petroleo | 71 | 0 | 2514 |
| yuri/fim/zen/petroleo | 71 | 0 | 2748 |
| yuri/antes/completo/premium/petroleo | 71 | 0 | 2661 |
| yuri/depois/completo/premium/petroleo | 71 | 0 | 2735 |
| yuri/fim/completo/premium/petroleo | 71 | 0 | 2774 |
| iniciante/leve/petroleo | 71 | 0 | 2620 |
| iniciante/zen/petroleo | 71 | 0 | 2628 |
| yuri/antes/completo/simply | 71 | 0 | 2811 |
| yuri/antes/completo/simply/energia | 71 | 0 | 2888 |
| yuri/antes/completo/pb | 71 | 0 | 3123 |
| yuri/antes/completo/sobrio | 71 | 0 | 3316 |
| yuri/antes/completo/neon | 71 | 0 | 3683 |
| yuri/antes/completo/brasa | 71 | 0 | 3327 |
| yuri/antes/completo/dourada | 71 | 1 | 3599 |
| yuri/antes/completo/petroleo/txt-xg/compacto | 71 | 0 | 2592 |
| yuri/depois/completo/neon/txt-xg/compacto | 71 | 0 | 2334 |
| yuri/antes/completo/pb/txt-xg/compacto | 71 | 0 | 2295 |
| yuri/antes/completo/dourada/txt-xg/compacto | 71 | 0 | 2259 |
| iniciante/completo/simply/txt-xg/compacto | 71 | 0 | 2305 |
| yuri/antes/completo/petroleo/livre#1E2A78 | 71 | 0 | 2251 |
| yuri/antes/completo/simply/livre#F5E663 | 71 | 0 | 2356 |
| yuri/depois/completo/brasa/livre#F5E663 | 71 | 0 | 2478 |
| yuri/antes/completo/sobrio/livre#1E2A78 | 71 | 0 | 2559 |
