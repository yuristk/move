# Fidelidade aos desenhos

Medição canônica de cada desenho (docs/telas/C*.html) contra a tela do app no **mesmo estado** do desenho (receitas em `docs/FIDELIDADE.json`), em cada tema. Gerado por `node scripts/fidelidade.cjs` em 2026-12-02 14:36 UTC.

- Medições: **423** · acima de 0,30%: **177** · com erro: **0**
- % = pixels com diferença > 40 (no canal mais diferente) na janela 390 × altura do desenho. Imagens com 3 colunas (desenho, app, diferenças) em `/tmp/claude-0/-home-user/c1b2db4f-b1a2-5e90-9fa1-61320ca6c0e6/scratchpad/fidelidade/lote`.
- Valor em **negrito**: acima do limite. "—": o desenho não vale nesse tema (desenhos de tema próprio). "erro": a medição falhou (detalhe no fim).

| Tela | Pacote | Petróleo | Simply | Energia | PB | Sóbrio | Neon | Brasa | Dourada |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| CBoas | entrada | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 |
| CCadastro | entrada | **1,25** | **3,13** | **3,28** | **2,60** | **10,24** | **10,22** | **10,19** | **8,82** |
| CPermissoes | entrada | 0,16 | 0,17 | 0,17 | 0,18 | 0,16 | 0,18 | 0,16 | 0,16 |
| CComeco | entrada | **0,58** | **0,57** | **0,57** | **0,60** | **0,57** | **0,59** | **0,59** | **0,58** |
| CPainel | inicio | 0,00 | 0,03 | 0,03 | 0,05 | 0,01 | 0,09 | 0,04 | 0,03 |
| CPainelClaro | inicio | **0,36** | 0,01 | 0,01 | 0,02 | 0,00 | 0,03 | **0,36** | 0,00 |
| CPainelNeon | inicio | — | — | — | — | — | 0,09 | — | — |
| CPainelSimply | inicio | — | 0,03 | — | — | — | — | — | — |
| CPainelEnergia | inicio | — | — | 0,03 | — | — | — | — | — |
| CPainelPB | inicio | — | — | — | 0,05 | — | — | — | — |
| CPainelSobrio | inicio | — | — | — | — | 0,01 | — | — | — |
| CPainelBrasa | inicio | — | — | — | — | — | — | 0,04 | — |
| CPainelDourada | inicio | — | — | — | — | — | — | — | 0,03 |
| CEditarPainel | inicio | 0,04 | 0,04 | 0,04 | **0,33** | 0,04 | 0,04 | 0,04 | 0,04 |
| CEvolucao | social | 0,11 | 0,13 | 0,13 | 0,15 | 0,12 | 0,13 | 0,13 | 0,13 |
| CFeed | social | **9,88** | **12,03** | **12,08** | **14,93** | **10,08** | **10,97** | **10,06** | **10,21** |
| CNotificacoes | social | **0,56** | **0,53** | **0,52** | **1,10** | **0,45** | **0,54** | **0,57** | **0,31** |
| CPerfil | perfil | 0,22 | **0,72** | 0,30 | 0,27 | 0,21 | **0,72** | 0,22 | **0,53** |
| CVitrine | perfil | 0,00 | **0,69** | 0,02 | 0,01 | 0,01 | **0,65** | 0,00 | 0,00 |
| CConfig | perfil | **0,48** | **0,67** | **0,66** | **2,19** | **0,66** | **0,63** | **0,54** | **15,06** |
| CPersonalizar | perfil | **0,43** | **5,90** | **12,88** | **3,29** | **1,29** | **2,39** | **1,86** | **15,34** |
| CTemas | personalizacao | 0,00 | **0,88** | **1,11** | **0,91** | **0,75** | **3,27** | **3,09** | **0,98** |
| CTemaCores | personalizacao | 0,03 | **16,04** | **16,11** | **20,79** | 0,25 | **0,68** | **0,58** | **7,58** |
| CIcones | personalizacao | 0,12 | **0,79** | **0,79** | **0,36** | **0,34** | 0,14 | 0,13 | 0,13 |
| CWidgets | personalizacao | **0,37** | **0,47** | **0,48** | **0,52** | **0,47** | **0,51** | **0,48** | **0,54** |
| CJogo | personalizacao | 0,13 | 0,14 | 0,13 | 0,14 | 0,13 | 0,14 | 0,14 | 0,14 |
| CSala | treinar-ao-vivo | **2,55** | **2,59** | **2,55** | **2,58** | **2,55** | **2,56** | **2,55** | **2,56** |
| CEntrar | treinar-ao-vivo | **3,51** | **3,45** | **3,44** | **3,60** | **3,45** | **3,68** | **3,54** | **3,46** |
| CAoVivo | treinar-ao-vivo | **6,53** | **7,09** | **7,06** | **7,31** | **6,76** | **6,94** | **6,87** | **6,76** |
| CResumoTreino | treinar-depois | **0,80** | **0,81** | **0,79** | **1,25** | **0,81** | **1,15** | **0,91** | **0,83** |
| CConquista | treinar-depois | 0,01 | 0,02 | 0,02 | 0,03 | 0,06 | 0,02 | 0,02 | 0,02 |
| CCartao | treinar-depois | 0,21 | 0,19 | 0,16 | **0,36** | 0,20 | **0,32** | 0,22 | 0,22 |
| CCartaoEditor | treinar-depois | **2,25** | **2,40** | **2,30** | **2,79** | **2,30** | **2,73** | **2,27** | **2,43** |
| CRetro | treinar-depois | 0,05 | 0,08 | 0,07 | **0,51** | 0,26 | 0,12 | 0,06 | 0,07 |
| CAcademia | treinar-outros | 0,16 | 0,15 | 0,15 | 0,12 | 0,15 | 0,15 | 0,16 | 0,11 |
| CNatacao | treinar-outros | **0,52** | **0,49** | **0,40** | **0,43** | **0,42** | **0,48** | **0,48** | **0,46** |
| CSurpresa | treinar-outros | 0,02 | 0,02 | 0,02 | 0,04 | 0,02 | 0,02 | 0,02 | 0,02 |
| CTelaTreino | treinar-outros | **1,12** | **1,05** | **1,10** | **1,24** | **1,02** | **1,13** | **1,09** | **1,11** |
| CGrupos | grupos | 0,03 | 0,04 | 0,03 | 0,07 | 0,03 | **1,03** | 0,05 | **1,04** |
| CGrupo | grupos | 0,01 | 0,28 | 0,27 | **0,80** | 0,01 | 0,02 | 0,02 | 0,01 |
| CDesafios | grupos | 0,02 | 0,03 | 0,03 | 0,04 | 0,03 | 0,03 | 0,03 | 0,03 |
| CAgenda | grupos | 0,05 | 0,04 | 0,04 | 0,11 | 0,06 | 0,07 | 0,06 | 0,06 |
| CDicas | conteudo | 0,01 | 0,01 | 0,01 | 0,02 | 0,00 | 0,01 | 0,02 | **0,53** |
| CDica | conteudo | **2,84** | **2,96** | **3,06** | **2,93** | **2,89** | **2,82** | **2,71** | **2,73** |
| CReceita | conteudo | 0,00 | 0,01 | 0,01 | 0,01 | 0,00 | 0,00 | 0,01 | 0,00 |
| CRotinas | conteudo | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,01 | **0,54** |
| CProfissionais | conteudo | **2,24** | **2,28** | **2,27** | **2,93** | **2,21** | **2,36** | **2,29** | **2,28** |
| CProfissional | conteudo | **0,41** | **0,41** | **0,41** | **0,67** | **0,41** | **0,42** | **0,41** | **0,41** |
| CPasse | passe | 0,02 | 0,03 | 0,03 | 0,04 | 0,02 | 0,03 | 0,03 | 0,02 |
| CPasseLeve | passe | 0,08 | 0,08 | 0,08 | 0,10 | 0,07 | 0,10 | 0,09 | 0,09 |
| CPasseNivel | passe | 0,01 | 0,02 | 0,01 | 0,04 | 0,01 | 0,02 | 0,04 | 0,02 |
| CPasseLista | passe | 0,01 | 0,02 | 0,01 | 0,02 | 0,01 | 0,01 | 0,01 | 0,01 |
| CMissoes | passe | 0,03 | 0,04 | 0,04 | 0,06 | 0,03 | 0,04 | 0,05 | 0,04 |
| CPasseAbrir | premium | 0,01 | 0,01 | 0,01 | 0,01 | 0,01 | 0,03 | 0,01 | 0,01 |
| CResgate | premium | **0,93** | **0,95** | **0,95** | **1,16** | **0,93** | **0,95** | **0,93** | **0,89** |
| CPasseFim | premium | 0,04 | 0,05 | 0,05 | 0,06 | 0,05 | 0,05 | 0,05 | 0,06 |
| CPremium | premium | 0,01 | 0,01 | 0,01 | 0,02 | 0,02 | 0,01 | 0,03 | 0,03 |
| CPremiumConfirmar | premium | 0,02 | 0,01 | 0,01 | 0,03 | 0,01 | 0,01 | 0,02 | 0,02 |
| CPremiumLiberado | premium | 0,03 | 0,05 | 0,05 | 0,06 | 0,03 | 0,05 | 0,05 | 0,04 |

## Acima de 0,30%

### CCadastro · entrada · `/cadastro`

- Estado: Passo 2 de 3 com o Yuri do seed (o desenho é uma pessoa nova genérica: inicial Y, sem foto, nível 2).
- Medido: Petróleo 1,25% · Simply 3,13% · Energia 3,28% · PB 2,60% · Sóbrio 10,24% · Neon 10,22% · Brasa 10,19% · Dourada 8,82%
- Motivo provável: Dado do seed: o Yuri tem foto, Academia marcada e nível 39; o desenho é uma pessoa nova (Y, nível 2). O nascimento já é o do desenho (14/03/1996).
  - Simply: Mais as paletas do Simply (Grafite e Energia) no lugar das 5 do Petróleo do desenho fixo.
  - Energia: Mais as paletas do Simply no lugar das 5 do Petróleo do desenho fixo.
  - PB: Mais a paleta única do PB (Puro) no lugar das 5 do Petróleo.
  - Sóbrio: Layout: o tema em uso não é grátis e entra como 4ª opção marcada em 'Escolha seu visual', empurrando tudo ~69 px (decisão do dono pendente).
  - Neon: Layout: 4ª opção 'tema em uso' (Neon não é grátis) empurra tudo ~69 px.
  - Brasa: Layout: 4ª opção 'tema em uso' (Brasa não é grátis) empurra tudo ~69 px.
  - Dourada: Layout: 4ª opção 'tema em uso' (Noite Dourada) empurra ~69 px, mais a paleta Ouro Velho.
- Conhecida/aceita: foto, Academia marcada e nível 39 — dados do Yuri no seed (foto av4, faz academia, nível 39); o desenho mostra uma pessoa nova (Y, nível 2). O nascimento já é o do desenho (14/03/1996).
- Conhecida/aceita: paletas no Simply, PB, Dourada e Energia — o app lista as paletas do tema em uso pelo catálogo; o desenho fixo mostra as 5 do Petróleo.
- Conhecida/aceita: Sóbrio, Neon, Brasa e Dourada: 4ª opção "tema em uso" (~69 px) — o tema em uso não é grátis e entra como 4ª opção marcada (decisão do dono pendente).
- Imagens: `CCadastro-petroleo-laranja.png`, `CCadastro-simply-grafite.png`, `CCadastro-simply-energia.png`, `CCadastro-pb-puro.png`, `CCadastro-sobrio-laranja.png`, `CCadastro-neon-limao.png`, `CCadastro-brasa-rosa.png`, `CCadastro-dourada-ouro.png`

### CComeco · entrada · `/comeco`

- Estado: Persona iniciante (Léo, modo Leve) depois da caminhada de segunda feita pelo app (Finalizar + "Demonstração: completar").
- Medido: Petróleo 0,58% · Simply 0,57% · Energia 0,57% · PB 0,60% · Sóbrio 0,57% · Neon 0,59% · Brasa 0,59% · Dourada 0,58%
- Motivo provável: Dado do seed do Léo (persona iniciante): foto e nome do Léo no lugar do Yuri do desenho, 39 min da caminhada de demonstração (desenho 25) e 5 avisos novos.
- Conhecida/aceita: foto e nome do Léo — o desenho usa a foto e o nome do Yuri; o /comeco mostra a pessoa atual (persona iniciante = Léo).
- Conhecida/aceita: 5 avisos novos, 39 min (desenho 25) — dados da caminhada de demonstração e dos avisos do seed do Léo.
- Conhecida/aceita: "faltam uns 6 treinos" (desenho 5) — o app usa a mesma conta do Início (maior entre o XP que falta e a trava de 6 treinos fora de casa).
- Imagens: `CComeco-petroleo-laranja.png`, `CComeco-simply-grafite.png`, `CComeco-simply-energia.png`, `CComeco-pb-puro.png`, `CComeco-sobrio-laranja.png`, `CComeco-neon-limao.png`, `CComeco-brasa-rosa.png`, `CComeco-dourada-ouro.png`

### CPainelClaro · inicio · `/`

- Estado: O mesmo Início em modo Leve: layout do desenho (Treinar junto G, Sequência P, Desafio P, Próximo, Dica, Atividade; Semana e Passe escondidos), barra com Agenda, "Eu vou" na terça e balão de primeira vez já visto.
- Medido: Petróleo 0,36% · Brasa 0,36%
- Motivo provável: Moldura fixa: o conteúdo do desenho passa ~2 px dos 1346 px e empurra a barra de baixo estática; no app a barra fica grudada no fim da tela. O resto bate (a reação da Duda saiu do seed v2).
- Conhecida/aceita: barra de baixo 1 a 2 px mais alta — o conteúdo do desenho passa ~2 px dos 1346 px da moldura e empurra a barra estática; no app a barra é grudada no fim da tela.
- Imagens: `CPainelClaro-petroleo-laranja.png`, `CPainelClaro-brasa-rosa.png`

### CEditarPainel · inicio · `/personalizar/inicio`

- Estado: Modo edição com 2 mudanças (Atividade escondida, Dica subiu um lugar) e a Dica sendo arrastada pro 3º lugar (mouse ainda apertado).
- Medido: PB 0,33%
- Motivo provável: PB: 1 px de altura de fonte no cartão levantado e arredondamento subpixel do cartão girado no arrasto (mais o copo de água do seed).
- Conhecida/aceita: 1 copo de água (desenho 3) — seed às 05h50.
- Conhecida/aceita: subpixel do cartão girado no arrasto; PB 1 px de altura de fonte — arredondamento do transform.
- Imagens: `CEditarPainel-pb-puro.png`

### CFeed · social · `/atividades`

- Estado: Depois da corrida (6h50), filtro "Meus grupos" escolhido.
- Medido: Petróleo 9,88% · Simply 12,03% · Energia 12,08% · PB 14,93% · Sóbrio 10,08% · Neon 10,97% · Brasa 10,06% · Dourada 10,21%
- Motivo provável: Dado do seed: a semana tem mais posts (Jú, Marcos, Trio de quinta, Caminhada com a Jú) que os 4 do desenho, então o feed inteiro desce; mais o traçado da rota real e '17 treinos somados'. PB maior só pelo contraste.
- Conhecida/aceita: mais posts na semana (Jú, Marcos, Trio de quinta, Caminhada com a Jú) — o seed tem mais posts que os 4 escolhidos para o desenho; cortá-los seria mudar os dados, não o estado.
- Conhecida/aceita: traçado da rota e "17 treinos somados" (desenho 14) — rota real do treino e a corrida de hoje já conta no momento depois.
- Imagens: `CFeed-petroleo-laranja.png`, `CFeed-simply-grafite.png`, `CFeed-simply-energia.png`, `CFeed-pb-puro.png`, `CFeed-sobrio-laranja.png`, `CFeed-neon-limao.png`, `CFeed-brasa-rosa.png`, `CFeed-dourada-ouro.png`

### CNotificacoes · social · `/avisos`

- Estado: Sábado 6h04 (o treino surpresa já chegou), avisos de reação silenciados e o ajuste das reações aberto.
- Medido: Petróleo 0,56% · Simply 0,53% · Energia 0,52% · PB 1,10% · Sóbrio 0,45% · Neon 0,54% · Brasa 0,57% · Dourada 0,31%
- Motivo provável: Dado do seed: '4 novos' (convite da Corrida da Praça não lido), Marcos no lugar do Roger no convite e o aviso a mais 'Nível 38' no fim da lista. PB maior pelo contraste.
- Conhecida/aceita: "4 novos" (desenho 3), Marcos no convite (desenho Roger) — seed: o convite da Corrida da Praça vem não lido; convite de grupo do Marcos (registrado no DADOS.md).
- Conhecida/aceita: "há 16 min", "há 54 min", aviso a mais "Nível 38" e a seção "Antes" — horários e avisos reais do seed.
- Imagens: `CNotificacoes-petroleo-laranja.png`, `CNotificacoes-simply-grafite.png`, `CNotificacoes-simply-energia.png`, `CNotificacoes-pb-puro.png`, `CNotificacoes-sobrio-laranja.png`, `CNotificacoes-neon-limao.png`, `CNotificacoes-brasa-rosa.png`, `CNotificacoes-dourada-ouro.png`

### CPerfil · perfil · `/perfil`

- Estado: Sábado 5h50, Yuri.
- Medido: Simply 0,72% · Neon 0,72% · Dourada 0,53%
- Motivo provável: Cor da figurinha #07 Café Depois (catálogo f07 = acc; o desenho usa fogo, o que só aparece fora do Petróleo) e dado do seed: quarta 25 é academia 50 min (desenho 'Corrida 3,4 km').
  - Dourada: Mais a barra de baixo: a fonte da Dourada deixa a página mais alta que os 1750 px do desenho e o círculo do Treinar fica alguns px deslocado (moldura fixa x barra sticky).
- Conhecida/aceita: quarta 25: academia 50 min (desenho "Corrida 3,4 km") — seed (BRIEF/DADOS: quarta sozinho na academia, como o CPainel).
- Conhecida/aceita: cor da figurinha #07 Café Depois fora do Petróleo — catálogo f07 = acc; o desenho usa fogo (decisão pendente).
- Conhecida/aceita: DemoLink no fim — pedido do dono.
- Imagens: `CPerfil-simply-grafite.png`, `CPerfil-neon-limao.png`, `CPerfil-dourada-ouro.png`

### CVitrine · perfil · `/perfil/vitrine`

- Estado: No meio de uma edição com 3 mudanças ("Desfazer 3"): moldura Chama, título Bonde da Largada e a 3ª figurinha Café Depois. A vitrine salva antes era Simples, sem título e 2 figurinhas.
- Medido: Simply 0,69% · Neon 0,65%
- Motivo provável: Cor da figurinha #07 Café Depois: no catálogo é acc (vira grafite no Simply e limão no Neon); o desenho usa a cor fogo. Com o estado do desenho o resto bate (0,00% no Petróleo).
- Conhecida/aceita: ordem das figurinhas fora do destaque (#12, #10, #9, #8 contra #12, #03, #02, #04) — o app lista as que sobram por número; o desenho escolheu outras.
- Conhecida/aceita: cor da #07 — catálogo f07 (mesma questão do CPerfil).
- Imagens: `CVitrine-simply-grafite.png`, `CVitrine-neon-limao.png`

### CConfig · perfil · `/config`

- Estado: Sábado 5h50, Yuri.
- Medido: Petróleo 0,48% · Simply 0,67% · Energia 0,66% · PB 2,19% · Sóbrio 0,66% · Neon 0,63% · Brasa 0,54% · Dourada 15,06%
- Motivo provável: Dado do seed: avisos 'Dicas novas' ligado e 'Resumo' desligado (desenho o contrário).
  - PB: Mais a linha do tema 'Preto e branco · Puro · Completo' mais comprida que a do desenho fixo e o contraste do PB.
  - Dourada: Layout: 'Noite Dourada · Ouro Velho · Completo' quebra em 2 linhas e desce toda a tela ~16 px (precisa caber numa linha, como no desenho).
- Conhecida/aceita: "Dicas novas" e "Resumo" invertidos — seed viewer.ts: dicas ligado, resumo desligado; o desenho mostra o contrário (pendente no seed).
- Conhecida/aceita: linha do tema com o nome real ("Noite Dourada · Ouro Velho · Completo") quebrando em 2 linhas — o desenho é fixo em "Petróleo · Clássico · Completo"; quebra empurra tudo (pendente: caber numa linha).
- Imagens: `CConfig-petroleo-laranja.png`, `CConfig-simply-grafite.png`, `CConfig-simply-energia.png`, `CConfig-pb-puro.png`, `CConfig-sobrio-laranja.png`, `CConfig-neon-limao.png`, `CConfig-brasa-rosa.png`, `CConfig-dourada-ouro.png`

### CPersonalizar · perfil · `/personalizar`

- Estado: Sábado 5h50, Yuri.
- Medido: Petróleo 0,43% · Simply 5,90% · Energia 12,88% · PB 3,29% · Sóbrio 1,29% · Neon 2,39% · Brasa 1,86% · Dourada 15,34%
- Motivo provável: Estado/seed: o selo Personalizado aparece na Vitrine (não no Início) e a 4ª aba da barra é Dicas (desenho Agenda).
  - Simply: O desenho é fixo no Petróleo com 6 paletas; o app mostra a marca, as 2 paletas e a prévia do Simply.
  - Energia: Layout: a descrição real do Energia quebra em 2 linhas e empurra a tela, além das paletas e prévia do tema real.
  - PB: Paleta única do PB e a prévia no PB no lugar das 6 paletas do Petróleo do desenho fixo.
  - Sóbrio: Marca e prévia no tema real (desenho fixo no Petróleo).
  - Neon: Marca e prévia no tema real (desenho fixo no Petróleo).
  - Brasa: Marca e prévia no tema real (desenho fixo no Petróleo).
  - Dourada: Layout: 'Ouro Velho · modo Completo' quebra em 2 linhas e empurra a tela, além das paletas do tema real.
- Conhecida/aceita: marca, paletas e prévia no tema em uso — o desenho é fixo no Petróleo com as 6 paletas dele; o app mostra o tema de verdade (2 paletas no Simply, 1 no PB).
- Conhecida/aceita: descrição do tema quebrando em 2 linhas (Energia, Dourada) — texto real do tema (pendente: caber numa linha).
- Conhecida/aceita: selo Personalizado na Vitrine e Dicas na 4ª aba — seed: vitrine personalizada, Início de fábrica, barra com Dicas.
- Imagens: `CPersonalizar-petroleo-laranja.png`, `CPersonalizar-simply-grafite.png`, `CPersonalizar-simply-energia.png`, `CPersonalizar-pb-puro.png`, `CPersonalizar-sobrio-laranja.png`, `CPersonalizar-neon-limao.png`, `CPersonalizar-brasa-rosa.png`, `CPersonalizar-dourada-ouro.png`

### CTemas · personalizacao · `/personalizar/temas?previa=neon`

- Estado: Galeria com a prévia do Neon aberta (?previa=neon).
- Medido: Simply 0,88% · Energia 1,11% · PB 0,91% · Sóbrio 0,75% · Neon 3,27% · Brasa 3,09% · Dourada 0,98%
- Motivo provável: Estado do comparador: o tema medido fica em uso, então '✓ Em uso' e 'X em uso' mudam de cartão e 'Cores e paletas' mostra as paletas desse tema; no desenho quem está em uso é o Petróleo (0,00% no Petróleo).
  - Neon: Além do 'Em uso' que muda de cartão: com ?previa=neon e o Neon em uso, o botão vira 'Neon em uso' (desligado) no lugar de 'Usar o Neon' e a moldura de prévia some do cartão do Neon. É efeito de medir o Neon com o Neon em uso.
  - Brasa: Além do 'Em uso' que muda de cartão: o cartão da Brasa em uso perde a linha 'disponível no nível…' (a faixa Premium encolhe e a tela sobe) e 'Cores e paletas' diz 'Rosa em uso'. Efeito de medir a Brasa com a Brasa em uso.
- Conhecida/aceita: "✓ Em uso", "X em uso" e as paletas fora do Petróleo — o comparador põe o tema testado em uso; no desenho quem está em uso é o Petróleo.
- Imagens: `CTemas-simply-grafite.png`, `CTemas-simply-energia.png`, `CTemas-pb-puro.png`, `CTemas-sobrio-laranja.png`, `CTemas-neon-limao.png`, `CTemas-brasa-rosa.png`, `CTemas-dourada-ouro.png`

### CTemaCores · personalizacao · `/personalizar/cores`

- Estado: Depois de tocar em "Sua cor" (cor livre #1E2A78 com o aviso de contraste).
- Medido: Simply 16,04% · Energia 16,11% · PB 20,79% · Neon 0,68% · Brasa 0,58% · Dourada 7,58%
- Motivo provável: Cada tema tem as próprias paletas; no Simply e no PB o #1E2A78 já é legível e o aviso 'Ajustamos o tom' não aparece (estrutura diferente do desenho, que é do Petróleo). Nos outros sobra 'em 25 min' (relógio do seed às 5h50, desenho 'em 15 min').
- Conhecida/aceita: Simply, PB (16–21%) e Dourada (7,6%) — cada tema tem as próprias paletas; no Simply e no PB o #1E2A78 já é legível e o aviso "Ajustamos o tom" não aparece.
- Conhecida/aceita: "em 25 min" (desenho "em 15 min") — relógio do seed às 05h50.
- Imagens: `CTemaCores-simply-grafite.png`, `CTemaCores-simply-energia.png`, `CTemaCores-pb-puro.png`, `CTemaCores-neon-limao.png`, `CTemaCores-brasa-rosa.png`, `CTemaCores-dourada-ouro.png`

### CIcones · personalizacao · `/personalizar/icone`

- Estado: Depois de tocar no ícone Chama.
- Medido: Simply 0,79% · Energia 0,79% · PB 0,36% · Sóbrio 0,34%
- Motivo provável: Número do ícone 3 (avisosNaoLidos do seed; desenho 2) e, no Simply/Sóbrio/PB, o widget da miniatura com fundo de cartão (o desenho anota que o transparente era defeito).
- Conhecida/aceita: número do ícone 3 (desenho 2) — avisosNaoLidos do seed é 3.
- Conhecida/aceita: fundo de cartão no widget da miniatura no Simply, Sóbrio e PB — o próprio desenho anota que o fundo transparente nesses temas era defeito.
- Imagens: `CIcones-simply-grafite.png`, `CIcones-simply-energia.png`, `CIcones-pb-puro.png`, `CIcones-sobrio-laranja.png`

### CWidgets · personalizacao · `/personalizar/widgets`

- Estado: Depois de tocar no ícone Escuro.
- Medido: Petróleo 0,37% · Simply 0,47% · Energia 0,48% · PB 0,52% · Sóbrio 0,47% · Neon 0,51% · Brasa 0,48% · Dourada 0,54%
- Motivo provável: Dado do seed: settings.privacidade.saudeCelular desligado, então o widget Saúde mostra 'Ligue a Saúde do celular' em vez de 8 min e 940 passos.
- Conhecida/aceita: widget Saúde "Ligue a Saúde do celular" (desenho 8 min e 940 passos) — seed: settings.privacidade.saudeCelular desligado.
- Imagens: `CWidgets-petroleo-laranja.png`, `CWidgets-simply-grafite.png`, `CWidgets-simply-energia.png`, `CWidgets-pb-puro.png`, `CWidgets-sobrio-laranja.png`, `CWidgets-neon-limao.png`, `CWidgets-brasa-rosa.png`, `CWidgets-dourada-ouro.png`

### CSala · treinar-ao-vivo · `/treinar`

- Estado: Sala do Trio das 6h aberta pelo Yuri ("você abriu"), Roger já sem o status escrito ("pronto"); espera ~9 s para a Ana, que estava "tô indo", entrar ("Ana entrou agora", "3 na sala · trio completo").
- Medido: Petróleo 2,55% · Simply 2,59% · Energia 2,55% · PB 2,58% · Sóbrio 2,55% · Neon 2,56% · Brasa 2,55% · Dourada 2,56%
- Motivo provável: Componente: o QR é gerado de verdade (o do desenho é ilustrativo); o resto bate com o estado do desenho.
- Conhecida/aceita: QR — gerado de verdade (o do desenho é ilustrativo).
- Imagens: `CSala-petroleo-laranja.png`, `CSala-simply-grafite.png`, `CSala-simply-energia.png`, `CSala-pb-puro.png`, `CSala-sobrio-laranja.png`, `CSala-neon-limao.png`, `CSala-brasa-rosa.png`, `CSala-dourada-ouro.png`

### CEntrar · treinar-ao-vivo · `/treinar/entrar`

- Estado: Sábado 6h11 ("Corrida das 6h15 em 4 min"), Roger na praça e Ana "tô indo".
- Medido: Petróleo 3,51% · Simply 3,45% · Energia 3,44% · PB 3,60% · Sóbrio 3,45% · Neon 3,68% · Brasa 3,54% · Dourada 3,46%
- Motivo provável: Estado do navegador sem câmera ('Sem câmera' em vez de 'Câmera aberta' lendo o QR) e dados do seed: 'Na sala: Roger' (Ana ainda fora), Marcos 'rolando há 29 min' (desenho 8) e +150 (desenho +270), '4 dados' (desenho 5; o CPersonalizar e o CAoVivo mostram 4).
- Conhecida/aceita: "Sem câmera" no lugar de "Câmera aberta" lendo o QR — o navegador da medição não tem câmera; o desenho mostra a câmera lendo o QR do Roger.
- Conhecida/aceita: "Na sala: Roger" (desenho "Roger e Ana"), Marcos "rolando há 29 min" (desenho 8) e +150 (desenho +270) — seed: Ana ainda não entrou, a caminhada do Marcos começou 5h42; economia real da caminhada.
- Conhecida/aceita: "4 dados" (desenho 5) — settings.telaTreino do seed: 4 dados, como o CPersonalizar e o CAoVivo (o CEntrar conta o XP rolando como dado).
- Imagens: `CEntrar-petroleo-laranja.png`, `CEntrar-simply-grafite.png`, `CEntrar-simply-energia.png`, `CEntrar-pb-puro.png`, `CEntrar-sobrio-laranja.png`, `CEntrar-neon-limao.png`, `CEntrar-brasa-rosa.png`, `CEntrar-dourada-ouro.png`

### CAoVivo · treinar-ao-vivo · `/treinar/ao-vivo`

- Estado: Corrida do Trio rodando há 19:44 (o relógio da corrida avança 1178 s antes de recarregar; com os ~6 s da preparação dá 19:44).
- Medido: Petróleo 6,53% · Simply 7,09% · Energia 7,06% · PB 7,31% · Sóbrio 6,76% · Neon 6,94% · Brasa 6,87% · Dourada 6,76%
- Motivo provável: Componente: mapa real (tiles do OpenStreetMap, ruas e rota de verdade) e posições dos avatares pela simulação; o recado 'Bora, Yuri!' da Ana não aparece nesse instante; segundos do cronômetro (±3 s).
- Conhecida/aceita: mapa (tiles do OpenStreetMap e rota real), posição dos avatares e segundos — mapa real e simulação por tempo; o desenho é ilustrativo.
- Imagens: `CAoVivo-petroleo-laranja.png`, `CAoVivo-simply-grafite.png`, `CAoVivo-simply-energia.png`, `CAoVivo-pb-puro.png`, `CAoVivo-sobrio-laranja.png`, `CAoVivo-neon-limao.png`, `CAoVivo-brasa-rosa.png`, `CAoVivo-dourada-ouro.png`

### CResumoTreino · treinar-depois · `/treinar/resumo`

- Estado: Depois da corrida (6h50), esforço "Moderado" marcado como no desenho.
- Medido: Petróleo 0,80% · Simply 0,81% · Energia 0,79% · PB 1,25% · Sóbrio 0,81% · Neon 1,15% · Brasa 0,91% · Dourada 0,83%
- Motivo provável: Componente: traçado do mapa vem da rota real do treino (o desenho tem rota estilizada). PB e Neon maiores pelo contraste do traçado.
- Conhecida/aceita: traçado do mapa — rota real do treino (volta lat/lng projetada); o desenho tem rota estilizada.
- Imagens: `CResumoTreino-petroleo-laranja.png`, `CResumoTreino-simply-grafite.png`, `CResumoTreino-simply-energia.png`, `CResumoTreino-pb-puro.png`, `CResumoTreino-sobrio-laranja.png`, `CResumoTreino-neon-limao.png`, `CResumoTreino-brasa-rosa.png`, `CResumoTreino-dourada-ouro.png`

### CCartao · treinar-depois · `/treinar/cartao`

- Estado: Depois da corrida (6h50).
- Medido: PB 0,36% · Neon 0,32%
- Motivo provável: Mini-rota real no cartão e antialias de texto (PB e Neon).
- Conhecida/aceita: mini-rota no cartão — vem da rota de verdade.
- Imagens: `CCartao-pb-puro.png`, `CCartao-neon-limao.png`

### CCartaoEditor · treinar-depois · `/treinar/cartao/editar`

- Estado: Depois da corrida, com as 2 mudanças do desenho: ritmo escondido e adesivo "Tamo junto" colado ("Desfazer 2").
- Medido: Petróleo 2,25% · Simply 2,40% · Energia 2,30% · PB 2,79% · Sóbrio 2,30% · Neon 2,73% · Brasa 2,27% · Dourada 2,43%
- Motivo provável: Os desenhos CCartao e CCartaoEditor divergem no cartão (etiquetas do topo, linha de baixo, medalha); o app usa um cartão só, o do CCartao (decisão do dono). Mais a mini-rota real.
- Conhecida/aceita: etiquetas, linha de baixo e medalha do cartão — os desenhos CCartao e CCartaoEditor divergem no cartão; o app usa um cartão só, o do CCartao (decisão do dono).
- Imagens: `CCartaoEditor-petroleo-laranja.png`, `CCartaoEditor-simply-grafite.png`, `CCartaoEditor-simply-energia.png`, `CCartaoEditor-pb-puro.png`, `CCartaoEditor-sobrio-laranja.png`, `CCartaoEditor-neon-limao.png`, `CCartaoEditor-brasa-rosa.png`, `CCartaoEditor-dourada-ouro.png`

### CRetro · treinar-depois · `/retrospectiva?story=6`

- Estado: Domingo depois do encontro, story 6 (o resumo do mês) tocando.
- Medido: PB 0,51%
- Motivo provável: PB e Sóbrio: o pôster fica 2 px mais alto porque os 6 stories têm a mesma altura mínima (548 px).
- Conhecida/aceita: pôster 2 px mais alto no PB e no Sóbrio — os 6 stories têm a mesma altura mínima (548 px) para não pular.
- Imagens: `CRetro-pb-puro.png`

### CNatacao · treinar-outros · `/treinar/natacao?sessao=s-nat-teste`

- Estado: Natação da Caminhada com a Jú às 19h04 (sessão de teste criada no preparo: o seed não tem), check-in na Raia Mansa, 11 voltas, 16:36.
- Medido: Petróleo 0,52% · Simply 0,49% · Energia 0,40% · PB 0,43% · Sóbrio 0,42% · Neon 0,48% · Brasa 0,48% · Dourada 0,46%
- Motivo provável: Segundos do cronômetro ao vivo e o ritmo médio calculado (6:02/100 m; o 3:20 do desenho não fecha com 16:36 e 275 m).
- Conhecida/aceita: segundos e ritmo médio 6:02/100 m (desenho 3:20) — o app calcula do tempo e metros; o número do desenho não fecha com ele mesmo.
- Conhecida/aceita: sessão de natação criada no preparo — seed sem a sessão de natação da Caminhada com a Jú (pendente no seed).
- Imagens: `CNatacao-petroleo-laranja.png`, `CNatacao-simply-grafite.png`, `CNatacao-simply-energia.png`, `CNatacao-pb-puro.png`, `CNatacao-sobrio-laranja.png`, `CNatacao-neon-limao.png`, `CNatacao-brasa-rosa.png`, `CNatacao-dourada-ouro.png`

### CTelaTreino · treinar-outros · `/personalizar/tela-treino`

- Estado: Editando a tela da corrida: 5 dados com "XP rolando" e "Ritmo médio" recém-colocado (6 dados, "Desfazer 1").
- Medido: Petróleo 1,12% · Simply 1,05% · Energia 1,10% · PB 1,24% · Sóbrio 1,02% · Neon 1,13% · Brasa 1,09% · Dourada 1,11%
- Motivo provável: Dados reais na prévia (20:13 e 6:19 das 3 últimas corridas, contra 19:44 e 6:10; 3.200 passos), a seta ao lado de 'Corrida e caminhada' e o cartão 'Tela sempre acesa' (pedido do dono) no fim.
- Conhecida/aceita: números da prévia (20:13 e 6:19 contra 19:44 e 6:10; 3.200 passos) — tirados das 3 últimas corridas do Yuri.
- Conhecida/aceita: seta ao lado de "Corrida e caminhada" e o cartão "Tela sempre acesa" — troca a tela editada / pedido do dono.
- Imagens: `CTelaTreino-petroleo-laranja.png`, `CTelaTreino-simply-grafite.png`, `CTelaTreino-simply-energia.png`, `CTelaTreino-pb-puro.png`, `CTelaTreino-sobrio-laranja.png`, `CTelaTreino-neon-limao.png`, `CTelaTreino-brasa-rosa.png`, `CTelaTreino-dourada-ouro.png`

### CGrupos · grupos · `/grupos`

- Estado: Sábado 5h50, Yuri.
- Medido: Neon 1,03% · Dourada 1,04%
- Motivo provável: Neon e Dourada: a fonte larga deixa a página mais alta que os 1756 px do desenho; no desenho a barra de baixo é empurrada para fora, no app ela é sticky (efeito da moldura fixa).
- Conhecida/aceita: Neon e Dourada 1,0%: barra de baixo — fonte larga deixa a página mais alta que os 1756 px do desenho; no desenho a barra é empurrada, no app é sticky.
- Imagens: `CGrupos-neon-limao.png`, `CGrupos-dourada-ouro.png`

### CGrupo · grupos · `/grupos/trio`

- Estado: Página do Trio das 6h com a academia de terça confirmada ("Confirmado" + "Mudar").
- Medido: PB 0,80%
- Motivo provável: Moldura fixa (a barra de baixo do desenho é empurrada pelo conteúdo; no app é grudada) e a chama vazada do 'Boa!' no recado da Ana. A corrida de quinta (s-trio-1203) saiu do seed v2.
- Conhecida/aceita: chama vazada do "Boa!" no recado da Ana — mantida de propósito para dar Boa num recado sem reações.
- Conhecida/aceita: barra de baixo alguns px fora no PB e no Simply — moldura fixa: o conteúdo do desenho passa da altura e empurra a barra estática; no app a barra é grudada no fim da tela (não é a barra comum).
- Imagens: `CGrupo-pb-puro.png`

### CDicas · conteudo · `/dicas`

- Estado: Sábado 5h50.
- Medido: Dourada 0,53%
- Motivo provável: Dourada: a barra de baixo (o conteúdo do desenho passa 9 px dos 1800 e a barra estática é empurrada; no app é sticky).
- Conhecida/aceita: Dourada 0,5%: barra de baixo — conteúdo do desenho passa 9 px dos 1800 e a barra estática é empurrada; no app é sticky.
- Imagens: `CDicas-dourada-ouro.png`

### CDica · conteudo · `/dicas/proteina-no-prato`

- Estado: Depois da corrida (a carta 07 abre às 6h50).
- Medido: Petróleo 2,84% · Simply 2,96% · Energia 3,06% · PB 2,93% · Sóbrio 2,89% · Neon 2,82% · Brasa 2,71% · Dourada 2,73%
- Motivo provável: Layout pedido pelo dono: o cartão 'Leva pro seu dia' (Vou aplicar e Salvar) empurra o 'Voltar pro início' para fora da moldura de 1800 px.
- Conhecida/aceita: cartão "Leva pro seu dia" (Vou aplicar e Salvar) empurra o fim da tela — pedido do dono ("aplicar no hábito").
- Imagens: `CDica-petroleo-laranja.png`, `CDica-simply-grafite.png`, `CDica-simply-energia.png`, `CDica-pb-puro.png`, `CDica-sobrio-laranja.png`, `CDica-neon-limao.png`, `CDica-brasa-rosa.png`, `CDica-dourada-ouro.png`

### CRotinas · conteudo · `/rotinas`

- Estado: Sábado 5h50.
- Medido: Dourada 0,54%
- Motivo provável: Dourada: a barra de baixo (moldura fixa de 1800 px do desenho).
- Conhecida/aceita: Dourada 0,5%: barra de baixo — moldura fixa de 1800 px do desenho.
- Imagens: `CRotinas-dourada-ouro.png`

### CProfissionais · conteudo · `/profissionais`

- Estado: Sábado 5h50.
- Medido: Petróleo 2,24% · Simply 2,28% · Energia 2,27% · PB 2,93% · Sóbrio 2,21% · Neon 2,36% · Brasa 2,29% · Dourada 2,28%
- Motivo provável: Dado do seed: 6 profissionais (o desenho mostra 3); Fábio, Renata e Luciana entram antes de 'Como a gente confere'. PB maior pelo contraste.
- Conhecida/aceita: Fábio, Renata e Luciana antes de "Como a gente confere" — o seed tem 6 profissionais; o desenho mostra 3.
- Imagens: `CProfissionais-petroleo-laranja.png`, `CProfissionais-simply-grafite.png`, `CProfissionais-simply-energia.png`, `CProfissionais-pb-puro.png`, `CProfissionais-sobrio-laranja.png`, `CProfissionais-neon-limao.png`, `CProfissionais-brasa-rosa.png`, `CProfissionais-dourada-ouro.png`

### CProfissional · conteudo · `/profissionais/carla`

- Estado: Página da Carla.
- Medido: Petróleo 0,41% · Simply 0,41% · Energia 0,41% · PB 0,67% · Sóbrio 0,41% · Neon 0,42% · Brasa 0,41% · Dourada 0,41%
- Motivo provável: Componente: o QR do cupom é gerado de verdade (no desenho é ilustrativo).
- Conhecida/aceita: QR — gerado de verdade; no desenho é ilustrativo.
- Imagens: `CProfissional-petroleo-laranja.png`, `CProfissional-simply-grafite.png`, `CProfissional-simply-energia.png`, `CProfissional-pb-puro.png`, `CProfissional-sobrio-laranja.png`, `CProfissional-neon-limao.png`, `CProfissional-brasa-rosa.png`, `CProfissional-dourada-ouro.png`

### CResgate · premium · `/passe/resgate?premio=g15`

- Estado: Ingresso da pulseira (g15) depois de escolher a turma da Carla para a aula aberta (g25).
- Medido: Petróleo 0,93% · Simply 0,95% · Energia 0,95% · PB 1,16% · Sóbrio 0,93% · Neon 0,95% · Brasa 0,93% · Dourada 0,89%
- Motivo provável: Componente/dado: o QR codifica o cupom real (o do desenho é decorativo) e os pontos '6/6 treinos fora de casa' seguem a ordem real dos treinos.
- Conhecida/aceita: QR — codifica o cupom real; o do desenho é decorativo.
- Conhecida/aceita: ordem dos pontos "6/6 treinos fora de casa" — ordem real dos 6 primeiros treinos fora de casa.
- Imagens: `CResgate-petroleo-laranja.png`, `CResgate-simply-grafite.png`, `CResgate-simply-energia.png`, `CResgate-pb-puro.png`, `CResgate-sobrio-laranja.png`, `CResgate-neon-limao.png`, `CResgate-brasa-rosa.png`, `CResgate-dourada-ouro.png`

## Sem rota

- **CPasseTrilha** (passe): Quadro largo (7564 × 886) de apresentação da trilha inteira da Temporada 1, desenrolada do nível 1 ao 50. Não é uma tela de celular: no app a trilha é a faixa horizontal que rola no /passe (CPasse) e a lista em /passe/lista (CPasseLista). Não existe rota /passe/trilha (a revisão do perfil sugeriu criar uma visão da trilha desenrolada ligada do Passe/lista). Se for criada, mapear aqui com largura 7564.

## Não comparáveis (widgets do sistema do celular)

- **WiPhoneInicio**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WiPhoneBloqueio**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WiPhoneEditar**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WiPhoneIlha**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WiPhoneStandBy**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WAndroidInicio**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WAndroidBloqueio**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WAndroidYou**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WAndroidAoVivo**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WAndroidAoVivoInicio**: Widget do sistema do celular (tela de início, bloqueio, Ilha Dinâmica, StandBy, Material You ou notificação ao vivo), fora do app web: não tem rota para comparar. No app: /personalizar/widgets mostra o catálogo com as imagens (public/widgets/telas e public/widgets/modelos, tiradas de docs/widgets-png) e as instruções de como adicionar; /personalizar/widgets/catalogo mostra o catálogo inteiro.
- **WCatalogoIOS**: Prancha grande com o catálogo de widgets do sistema (iPhone ou Android), fora do app web. No app: /personalizar/widgets/catalogo (imagens em public/widgets/modelos).
- **WCatalogoAndroid**: Prancha grande com o catálogo de widgets do sistema (iPhone ou Android), fora do app web. No app: /personalizar/widgets/catalogo (imagens em public/widgets/modelos).

## Como rodar

```
node scripts/fidelidade.cjs                    # tudo (8 temas ou o tema próprio), 2 navegadores
node scripts/fidelidade.cjs --tela CFeed,CGrupo --tema neon,simply/energia
node scripts/comparar.cjs --tela CEditarPainel --receita --tema pb   # uma só, com a receita
```
