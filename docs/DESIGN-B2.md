# Guia do estilo B2 ("azul-petróleo com alma de jogo") · v2

> **AVISO (30 nov 2026): os números de XP, níveis, nomes de nível, prêmios, figurinhas e preços deste guia são OBSOLETOS.** A fonte certa é RECOMPENSAS.md (Anexo A: números do protótipo; Anexo B: o que muda) e passe.json. Resumo: Temporada 1 "Largada" (5 out a 27 dez 2026); antes da corrida Yuri tem 6.620 XP, **Passe nível 39 de 50** (110/190, faltam 80 pro 40); "Nível" só existe no passe; a vida é a **Patente** ("Cria da Praça"), só pelo nome e só no Perfil; a corrida leva ao **nível 40 ★ Reta Final** (Turbo 24 h + medalha), e não a "Lenda da Praça"; não existem mais "Puxa-Bonde 1.840/2.000", "Semana Fechada 13/40", cupom de %, shakeira, whey nem "homologado". Use deste guia só o JEITO visual da camada de jogo (componentes, hierarquia, tom), nunca os números.


## Conceito em três frases
É o estilo B que o dono do produto aprovou (fundo azul-petróleo, cartões translúcidos, Barlow Condensed e Inter, laranja pra agir, ciano pro grupo e pro ao vivo, fotos reais) com uma camada de jogo por cima: XP, nível com nome, passe da temporada, chama da sequência, figurinhas num álbum, pódio de presença e celebração. Quem olha reconhece o B na hora; o jogo aparece em metal dourado, que é a cor de tudo que você GANHA. Uma tela B2 tem só um pico de brilho, e tudo celebra presença e constância do grupo, nunca velocidade, carga ou corpo.

**Regra de ouro: cada tela B2 parte da tela B equivalente (mesmo conteúdo, mesmo layout, mesmas fotos) e acrescenta a camada de jogo.** Não redesenhe a tela. Não vire o Z (nada de limão, rosa, Unbounded, sombra dura).

**Regra de leitura: o grupo vem primeiro, o jogo vem depois.** Nas telas de aba, a ordem de cima pra baixo é sempre: cartão do grupo (foto, chama, 7 dias) → botão de treinar → camada de jogo (nível, XP, passe) → o resto da tela B. O jogo nunca abre a tela e nunca empurra o botão laranja pra fora da primeira dobra (844 px).

Telas de referência prontas (copie o jeito, não o conteúdo), em /tmp/claude-0/-home-user/c1b2db4f-b1a2-5e90-9fa1-61320ca6c0e6/scratchpad/telas/project:
- `B2Painel.dc.html` (1800 px, antes da corrida): cartão-foto do Trio com chama grande e legenda grupo/sozinho, CTA "Entrar na corrida das 6h15" com a única etiqueta presa ("vale +270 XP"), cartão de nível com o gancho "Corre hoje e vira Lenda da Praça" e o prêmio do passe, desafio com prêmio, pódio de presença, "Seu grupo agora", próximo treino, dica do dia com "Apliquei hoje".
- `B2Conquista.dc.html` (844 px, depois da corrida): +270 XP com o detalhe numa linha, "Agora você é Lenda da Praça" com o que liberou no passe, figurinha que o Trio ganhou junto com "Boa!", prévia 9:16 do cartão do story, postar/mandar/salvar, o que vem na semana que vem.
- `B2Perfil.dc.html` (1800 px, depois da corrida): cartão de jogador (só identidade, nível e XP), números desde setembro, passe da temporada com trilha, meta pessoal x desafio do Trio, álbum com bloqueadas em silhueta, últimos treinos com quem treinou e XP ganho, atalhos.
Leia também `BPainel`, `BPerfil`, `BConcluido` e o guia do B (`tools/DESIGN-B.md`): ele continua valendo inteiro.

## Como fazer uma tela B2 (passo a passo)
1. Abra a tela B de origem (tabela "Lista de telas B2" no fim) e copie para `B2<Nome>.dc.html`.
2. No `<head>`, mantenha `./b.css` e acrescente logo depois `<link rel="stylesheet" href="./b2.css">`. Título: `<title>Nome B2</title>`.
3. Troque todo link `B<Tela>.dc.html` por `B2<Tela>.dc.html` (`BConcluido` vira `B2Cartao`). Nada de `href="#..."` morto: use a tabela "Fluxo entre telas"; ação que não muda de tela é `<button type="button">`. A barra inferior usa os links B2 (abaixo).
4. Escolha o ÚNICO pico de brilho da tela (tabela "Orçamento de brilho") e tire os outros halos que a tela B tinha (`.bc.glow` extra, `text-shadow` de luz, `drop-shadow` colorido).
5. Acrescente a camada de jogo indicada pra essa tela (tabela "Onde vai o jogo em cada tela"), respeitando a regra de leitura (grupo primeiro).
6. Confira os números com a "Linha do tempo" (antes ou depois da corrida das 6h15).
7. Rode o preview, abra o PNG, corrija até `issues` vazio. Altura máxima 1800; se não couber, corte repetição (o que já existe em outra tela), nunca a função principal da tela.

Cabeçalho do arquivo:
```html
<head>
<meta charset="utf-8">
<title>Painel B2</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="./b.css">
<link rel="stylesheet" href="./b2.css">
</head>
```
Fontes no `<helmet>` (as mesmas do B, nenhuma a mais):
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600&display=swap">
```
Raiz: `<div class="b" style="height: NNNpx">` (a mesma do B; os tokens de b2.css moram em `.b`).

## Cores e o trabalho de cada uma
| Cor | Hex | Trabalho | Forma | Nunca |
| --- | --- | --- | --- | --- |
| Petróleo (fundo) | gradiente de `.b` | fundo de tudo | | |
| Cartão | `.bc` | superfície translúcida, borda #1E4650 | | borda colorida (exceto o pico) |
| Texto / secundário | #EAF4F5 / #9DB7BD | texto | | secundário em fundo claro |
| **Laranja** | #FF7A2E (botão #FF8A3C > #FF6417) | AÇÃO e energia: botão principal, treino sozinho, a chama | pílula CHAPADA só em botão; fogo; selo escuro com borda laranja (`.g-streak`) | prêmio, XP, selo chapado que parece botão |
| **Ciano** | #22D8CB (texto #3BE8DC) | GRUPO, progresso coletivo, ao vivo: dia em grupo, barra do desafio, link | anel, check, barra fina | XP, nível |
| Verde ao vivo | #2EE06B | bolinha "ao vivo" | ponto | |
| **Dourado** | #FFC83D · luz #FFE7A3 · base #D99A12 · texto #FFD36A | RECOMPENSA: XP, nível, passe, figurinha de desafio, 1º do pódio, "Nova!" | metal: moeda, hexágono, faixa com luz em cima | botão, barra de progresso do grupo, cor de pessoa |
| Prata | #C9DADE | só o 2º do pódio (medalha, borda do avatar, número) | | |
| Bronze | #D4925F | só o 3º do pódio | | |

São os únicos dourados. Nada de "quase ouro" (#E9C66A e afins): rótulo dourado usa `#FFD36A` (`var(--g-goldt)`).

**Por que dourado.** Ciano já é "grupo e ao vivo" e laranja já é "aja agora". A recompensa precisava de uma terceira cor que todo mundo lê como prêmio (medalha, troféu, moeda), vizinha quente do laranja mas separável dele (mais amarela e mais clara: matiz 44° contra 22°) e que salta do azul-petróleo, quase o complemento dela. O limão e o rosa do Z brigariam com o ciano e tirariam a cara do B.

**A forma separa as três cores:** laranja chapado é botão (você FAZ), ciano é anel, check e barra fina (o GRUPO faz), dourado é metal com luz em cima e aresta escura embaixo (você GANHA). Se um elemento dourado parecer botão, está errado. Se um selo laranja chapado aparecer fora de botão, está errado (use `.g-streak`, escuro com borda).

**Grupo e sozinho nunca só pela cor (WCAG 1.4.1).** No calendário, dia em grupo é círculo ciano com ícone de DUAS pessoas; dia sozinho é círculo laranja com ícone de UMA pessoa. Embaixo dos 7 dias vai a legenda `.g-key` com os mesmos ícones.

Contraste: #FFD36A no cartão ≈ 9,8 a 11:1; tinta #0A0F12 sobre o metal ≈ 12:1; o menor texto das referências (laranja grande no cartão) dá 5,3:1. No cartão claro `.bc.wh`, não use texto dourado (use #0B6E68, #0B5F64 ou tinta).

Texto mínimo: 12 px no corpo; 11 px só em rótulo maiúsculo (`.blbl` do B e `.g-prem`) e no número de selo de aviso. Caixa-alta com espaçamento em 12 px (ex.: etiqueta sobre foto). "NÍVEL" dentro da medalha é 12 px (13 px na `.lg`).

## Orçamento de brilho (o mais importante)
Brilho = halo colorido: `.g-peak`, `.g-xp.g-peak`, `.g-xpbig`, `.bc.glow` do B, `text-shadow` ou `drop-shadow` de luz. **No máximo UM por tela.** A sombra padrão do `.bbtn` laranja é do B e não conta. Medalha, figurinha, chama, pódio, prêmio do passe, etiqueta de XP e avatares NÃO brilham (só sombra escura de apoio, que já vem nas classes).

| Tela | O pico |
| --- | --- |
| Painel, Começo | a barra de XP do nível (`.g-xp.g-peak`) |
| Conquista | o `+270 XP` (`.g-xpbig`) |
| Perfil | o cartão de jogador (`.bc.g-peak`) |
| Passe da temporada | o cartão do nível atual (`.bc.g-peak`) |
| Ao vivo, Academia | o número grande do treino (como no B) |
| Resumo do treino | o cartão "XP deste treino" (`.bc.g-peak`) |
| Cartão pra postar | nenhum além do botão (o cartão já é a foto) |
| Grupo, Grupos, Desafios | o cartão do desafio ativo (`.bc.g-peak`) ou a chama do grupo, um só |
| Treino surpresa | o cronômetro (`.g-timer` com halo ciano) |
| Retrospectiva | o número gigante do story ativo |
| Listas, ajustes, dicas, receita, cadastro, permissões, notificações, agenda | nenhum (só o botão laranja) |

Orçamento de etiquetas: **uma etiqueta presa (`.pin`) por tela**, no CTA principal. Os outros valores de XP da tela vão em texto (`.g-gt`, `.g-xpn`) ou nem aparecem (a tela seguinte mostra). Em lista de histórico, a etiqueta chapada `.g-xptag.sm.got` por linha é ok (é registro, não promessa).

## Classes de b2.css (prefixo `g-`)

### Texto, números e acessibilidade
`.g-gt` texto dourado · `.g-xpn` número de XP (Barlow 700, dourado, tabular; tamanho no `style`) · `.g-coin` moedinha 16px (`.lg` 22px) ao lado de XP em listas · `.g-sr` texto só pro leitor de tela.
```html
<span class="g-xpn" style="font-size: 24px">+100</span>
<span class="bs bm">Corre hoje e vira <span class="g-gt">Lenda da Praça</span></span>
<span class="g-sr">1º lugar: Roger, 13 treinos</span>
```
`aria-label` em `<span>` ou `<div>` genérico é ignorado pelo leitor de tela: use `role="img"` + `aria-label` (barras, medalhas, chama) ou `.g-sr` (pódio, listas).

### Etiqueta de XP: contorno = promessa, chapada = ganho
`.g-xptag` (contorno dourado, fundo escuro) = "vale" · `.g-xptag.got` (metal chapado, texto tinta) = "ganhou" · `.sm` menor · `.pin` presa no canto do botão (o botão leva `.g-hasxp`).
```html
<a class="bbtn g-hasxp" href="B2AoVivo.dc.html" style="height: 66px; border-radius: 33px; font-size: 25px">[ícone]Entrar na corrida das 6h15<span class="g-xptag pin">vale +270 XP</span></a>
<span class="g-xptag sm got">+270 XP</span>   <!-- XP ganho numa linha de histórico -->
```
Regras:
- **A etiqueta mostra o total que a ação vale AGORA.** No sábado antes da corrida, QUALQUER treino fecha o desafio (4/4, +80) e a chama (+40), porque a quarta sozinho já contou: treino junto (a corrida das 6h15, ou entrar nela pelo QR) vale **+270**; treino sozinho vale **+220**. Num dia comum (desafio e chama longe de fechar): junto +150, sozinho +100.
- **Só o CTA principal leva etiqueta presa.** "Entrar com QR", "Treinar sozinho", "Eu vou" e outros botões secundários ficam sem etiqueta; o valor aparece na tela seguinte (B2Entrar, B2Sala) ou numa linha de texto.
- **O que já está somado no CTA não ganha outra etiqueta.** Prêmio do desafio e faixa da chama falam em texto: "+80 XP · já conta nos +270 da corrida". Ninguém pode somar 270 + 80 + 40.
- Botão sem XP não leva etiqueta. Nunca duas etiquetas no mesmo botão.

### Barra de XP
`.g-xp > i` metal dourado com faísca na ponta. `> i.ghost` = XP fantasma (tracejado: quanto o próximo treino soma). `.thin` 8px. `.g-peak` brilha (só se for o pico da tela). `.g-xprow` põe a barra e o hexágono do próximo nível (`.g-lvl.xs.next`) lado a lado: o fantasma termina nele.
**Largura = (XP − início do nível) ÷ (início do próximo − início do nível).** Nível 7 com 1.840: (1840−1400)/(2000−1400) = 73,3%. Nível 8 com 2.110: (2110−2000)/(2600−2000) = 18,3%. O texto mostra o total: "1.840 / 2.000 XP". Quando o fantasma passa do fim do nível, ele vai até 100% e para no hexágono do próximo.
```html
<div class="g-xprow">
  <div class="g-xp g-peak" role="img" aria-label="1.840 de 2.000 XP no nível 7. A corrida de hoje soma 270 e passa pro nível 8" style="margin-right: 4px"><i style="width: 73.3%"></i><i class="ghost" style="width: 26.7%"></i></div>
  <div class="g-lvl xs next" aria-hidden="true"><b>8</b></div>
</div>
<div class="g-xp thin" role="img" aria-label="2.110 de 2.600 XP" style="margin-right: 8px"><i style="width: 18.3%"></i></div>
```

### Medalha de nível
`.g-lvl` hexágono de metal 56px com "Nível" (12px) e o número. `.lg` 84px (cartão de jogador; dá pra baixar com `style="--s: 74px"`), `.sm` 38px sem a palavra, `.xs` 26px, `.old` nível que ficou pra trás (cinza, na subida 7 → 8), `.next` próximo nível em contorno (ponta da barra). A medalha cheia aparece UMA vez por tela; `.old`, `.next` e os nós da trilha do passe não contam.
```html
<div class="g-lvl"><small>Nível</small><b>7</b></div>
<div class="g-lvl sm" role="img" aria-label="Seu nível: 7"><b>7</b></div>
<div class="g-lvl sm old" aria-hidden="true"><b>7</b></div>
<div class="g-lvl xs next" aria-hidden="true"><b>8</b></div>
```
**Cartão de nível do Painel** (fica DEPOIS dos botões de treinar): `.g-lvl.sm` + nome do nível (`.bd`, 22px) + "1.840 / 2.000 XP" (`.g-xpn`) + `.g-xprow` com fantasma até o hexágono 8 + linha-link pro B2Passe com o prêmio (`.g-pz.sm`) e o gancho: "Corre hoje e vira **Lenda da Praça**" / "nível 8 · libera o ícone Chama no passe". O nome do próximo nível em dourado é a isca mais forte do jogo; nunca esconda isso atrás de conta ("faltam 160").

### Chama da sequência
`.g-flame` envolve o SVG da chama: fogo laranja com miolo dourado e o número dentro (Barlow 700, tinta #3A1600). Sem contorno, sem sombra dura, sem halo. **O número é o herói: lê antes do rótulo.** Grande 92x106 (número com `font-size="78"`) no cartão-foto do Painel e do Grupo, com o rótulo "semanas seguidas" em 26px; pequena 40x46 em faixas; ícone de 18px (o SVG de chama do B) dentro de texto. Selo `.g-streak` ("5 semanas"): pílula ESCURA com borda e texto laranja (laranja chapado é só botão), no avatar do Perfil e em cartões de grupo.
```html
<span class="g-flame">
  <svg width="92" height="106" viewBox="0 0 128 148" role="img" aria-label="Chama com o número 4">
    <defs>
      <linearGradient id="SUFIXOFl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF5A14"></stop><stop offset=".55" stop-color="#FF7A2E"></stop><stop offset="1" stop-color="#FFB347"></stop></linearGradient>
      <linearGradient id="SUFIXOCo" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFC83D"></stop><stop offset="1" stop-color="#FFF1C4"></stop></linearGradient>
    </defs>
    <path d="M62 6C68 28 90 42 100 64C110 86 106 112 88 128C78 136 70 139 62 139C40 139 20 124 18 100C16 82 24 66 36 54C36 68 42 78 52 82C46 60 48 32 62 6Z" fill="url(#SUFIXOFl)"></path>
    <path d="M65 52C70 70 88 80 88 102C88 121 76 132 62 132C47 132 36 121 36 106C36 93 44 84 50 77C52 88 57 94 63 95C59 80 60 67 65 52Z" fill="url(#SUFIXOCo)"></path>
    <text x="62" y="130" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="700" font-size="78" fill="#3A1600">4</text>
  </svg>
</span>
<span class="g-streak"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#FF7A2E"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"></path></svg>5 semanas</span>
```
Troque SUFIXO por algo único da tela (ids de SVG não podem repetir na mesma tela). Texto ao lado da chama: "semanas seguidas" / "treinando juntos · **3 de 4** nesta semana" / e, quando hoje fecha, o gancho em laranja claro #FFB08A: "Treina hoje e a chama vira 5". Se quebrar: "A chama descansou. Bora acender de novo?" Nunca culpa.

**Calendário dos 7 dias (copie):** dia em grupo `.bck` com ícone de duas pessoas; dia sozinho `.bck.g-ds` com ícone de uma pessoa; hoje tracejado; legenda `.g-key` + link "Trio das 6h ›" embaixo, como no B.
```html
<div class="bck" role="img" aria-label="segunda, treino em grupo" style="width: 34px; height: 34px"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#06141A" stroke-width="2.6" stroke-linecap="round"><circle cx="8.5" cy="8" r="3"></circle><path d="M3 19.5c.5-3.3 2.7-5 5.5-5s5 1.7 5.5 5"></path><circle cx="16.5" cy="9" r="2.5"></circle><path d="M16.5 14.5c2.2.2 3.6 1.7 4 5"></path></svg></div>
<div class="bck g-ds" role="img" aria-label="quarta, treino sozinho" style="width: 34px; height: 34px"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A0F12" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="7.5" r="3.5"></circle><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6"></path></svg></div>
<span class="g-key"><i aria-hidden="true">[ícone de duas pessoas 12px, traço #06141A]</i>em grupo</span>
<span class="g-key"><i class="s" aria-hidden="true">[ícone de uma pessoa 12px, traço #0A0F12]</i>sozinho</span>
```

### Figurinha
`.g-sticker` figurinha 84px: borda branca de adesivo, giro leve, brilho diagonal. Família pela cor: `.grp` grupo (ciano) · `.solo` sozinho (laranja) · `.seq` sequência (fogo) · `.des` desafio (ouro) · `.dica` hábito das dicas (clara com borda ciano) · `.rara` holográfica (só as 4 raras). Tamanhos `.sm` 56, padrão 84 (72 no álbum do Perfil, pelo `style`), `.lg` 120. `.flat` sem giro, `.tilt` giro pro outro lado (alterne num grid). `.g-in` marca a figurinha que vira na celebração. Selo `.g-new` "Nova!" (dourado chapado). Selo `.g-rare` "Rara" (holográfico).

**Ganha:** a arte já tem o nome escrito (`.g-stn`), então a legenda embaixo NÃO repete o nome. Onde a figurinha aparece sozinha (Conquista), o nome vai uma vez, ao lado, e a legenda é o critério curto do catálogo ou quem ganhou junto.

**Bloqueada (`.lock` + família):** tracejada, sem giro, com a SILHUETA da arte a 20% (`svg.g-sil`), o progresso escrito (`.g-stcrit` "8 de 10") e a mini barra neutra (`.g-stbar`). A legenda tem o nome e o critério em palavras inteiras ("10 treinos antes das 7h", nunca "10 antes das 7h"). Progresso sempre em "X de Y"; nunca um número solto que pareça progresso ("2 min").
```html
<div class="g-sticker des" aria-hidden="true">
  <span class="g-stno">#13</span>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"></rect><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"></path></svg>
  <span class="g-stn">Semana<br>Fechada</span>
</div>

<div class="g-sticker lock grp" aria-hidden="true">
  <span class="g-stno">#15</span>
  <svg class="g-sil" width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#EAF4F5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 6V3M5.6 9.6L3.5 7.5M18.4 9.6l2.1-2.1"></path></svg>
  <span class="g-stcrit">8 de 10</span>
  <span class="g-stbar"><i style="width: 80%"></i></span>
</div>
<div class="g-stcap"><b>Bonde das 6h</b><span>10 treinos antes das 7h</span></div>
```
Legenda padrão da #13 em todas as telas: **"cada um fez 4 na semana"** (o desafio é por pessoa, não soma do grupo). Nunca cubra rosto com figurinha.

### Álbum
`.g-album` grade de 3 colunas · `.g-count` "13/40" em dourado (o único dourado do cabeçalho) · `.g-meter` régua neutra de 40 casinhas (NÃO é barra de XP: sem metal, sem faísca; `<i style="--v: 32.5%">`). Cabeçalho: título `.bd .bh2` "Álbum de figurinhas" + `<button type="button" class="blk" aria-expanded="false">Ver as 40</button>` (abre o álbum inteiro ali mesmo; não há tela de álbum). Linha da rara mais perto: `.g-rare` + "Sequência de 12 · você tá em 5 de 12 semanas". Grade: primeira linha com as ganhas (mais nova à esquerda, com "Nova!"), segunda com as 3 bloqueadas de MAIOR progresso (hoje: Bonde das 6h 8/10, Sequência de 8 5/8, Hábito da Ana 3/5).
**Fixar no perfil:** a figurinha fixada aparece ao lado da foto no Perfil, como `<button type="button" class="g-sticker sm des tilt" aria-label="Figurinha fixada no perfil: Semana Fechada. Trocar a figurinha fixada">` de 44px, fora do rosto. É o próprio botão de trocar.

### Prêmio do desafio
`.g-prize` faixa com borda dourada dentro do cartão do desafio: figurinha `.sm` do prêmio + rótulo `.blbl` em #FFD36A "Prêmio pra cada um" + "Figurinha **Semana Fechada**" + linha "**+80 XP** · já conta nos +270 da corrida" (sem etiqueta: o valor já está no CTA).
```html
<div class="g-prize">
  <div class="g-sticker sm des" aria-hidden="true">[ícone]</div>
  <div class="bcol bf" style="gap: 3px">
    <span class="blbl" style="color: #FFD36A">Prêmio pra cada um</span>
    <span style="font-size: 14px; color: #EAF4F5">Figurinha <b>Semana Fechada</b></span>
    <span class="bs bm"><b class="g-gt">+80 XP</b> · já conta nos +270 da corrida</span>
  </div>
</div>
```
Cartão do desafio: título "4 treinos na semana", subtítulo **"cada um, até domingo · vale sozinho"** (a regra explícita: conta todo treino da pessoa, com o Trio, com outro grupo ou sozinho), "3/4" em ciano e a barra em 4 segmentos com as cores grupo/sozinho. Desafio fechado: a mesma faixa com `.g-xptag.got` "+80 XP" e "Roger, Ana e você ganharam".

### Pódio de presença
`<ol class="g-podium">` com os itens na ordem 1º, 2º, 3º (é a ordem que o leitor de tela lê); `.g-p1/.g-p2/.g-p3` põem cada um na coluna certa (2º à esquerda, 1º no meio, 3º à direita). Cada item: `.g-sr` com a frase completa, `.g-pav` (avatar 48 no 1º, 44 nos outros + `.g-medal.m1/.m2/.m3`) e `.g-step.p1/.p2/.p3` com o número de treinos e o nome dentro. Os degraus têm altura fixa (86 / 70 / 56 px) pra ler como pódio. Borda do avatar: ouro, prata; o Yuri mantém a borda branca do B e aparece como "Você". `.g-floor` é o chão.
```html
<ol class="g-podium">
  <li class="g-p1">
    <span class="g-sr">1º lugar: Roger, 13 treinos</span>
    <span class="g-pav" aria-hidden="true"><img class="bav" src="/_blob/5519c29a61b10558c7e03c060d91a088" alt="Roger" style="width: 48px; height: 48px; border-color: #FFC83D"><span class="g-medal m1">1</span></span>
    <div class="g-step p1" aria-hidden="true"><b>13</b><span>Roger</span></div>
  </li>
  <li class="g-p2">...Ana, 12, medalha m2, borda #C9DADE...</li>
  <li class="g-p3">...Você, 11, medalha m3, borda #EAF4F5...</li>
</ol>
<div class="g-floor"></div>
```
Texto: subtítulo fixo "Treinos em novembro · aqui só conta presença"; depois do pódio, o gancho amarrado ao treino de hoje, "Treina hoje e empata com a **Ana**." (qualquer treino conta presença), e "Depois vêm Jú 8 · Duda 7 · Marcos 5 · juntos, **56 treinos**" (a soma da galera fecha no grupo, não em mim).

### Passe da temporada
Decisão do dono (30/11): trilha grátis + trilha Premium, no estilo de passe de batalha, só nas versões com jogo. Classes:
- `.g-pz` miniatura do prêmio (52px; `.sm` 40px; `.xs` 32px). Arte: SVG de traço dentro, ou a amostra pronta `.appicon` (ícone do app), `.sunset` / `.dawn` / `.sober` (amostra de tema, com "Aa" em Barlow). Estados: `.got` ganhou (borda dourada + selo `.g-pzb.ok` com check), `.now` o prêmio do nível que você acabou de alcançar, `.lock` Premium de nível já alcançado, "já teria ganho" (arte apagada + selo `.g-pzb.lk` com cadeado), `.soon` nível que ainda não chegou (tracejado).
- `.g-pass` faixa que rola na horizontal (scroll-snap) com `data-bleed="true"` e máscara nas pontas (mostra que continua dos dois lados). Cada coluna `.g-tier`: Premium em cima, nó do nível `.g-node` no meio, grátis embaixo. `.g-tier.done` (trilho dourado), `.g-tier.now` (nó maior, `aria-current="step"`). Rótulos fixos à esquerda: `.g-prem` "Premium" (coroa), `.blbl` "Nível", `.blbl` "Grátis". Para o leitor de tela, a faixa é `aria-hidden` e um `<ul class="g-sr">` conta o que importa (onde você está, o que ganhou, o que o Premium teria dado).
```html
<div class="g-tier now" aria-current="step">
  <span class="g-pz sm sunset lock" aria-hidden="true"><span class="bd" style="font-size: 15px; color: #EAF4F5">Aa</span><span class="g-pzb lk">[cadeado 11px]</span></span>
  <span class="g-node">8</span>
  <span class="g-pz sm appicon now" aria-hidden="true">[chama 20px]<span class="g-pzb ok">[check 11px]</span></span>
</div>
```
Regras do passe (valem pra toda tela):
- XP é igual pra todos: Premium não ganha mais XP. Nada de sorte, caixa surpresa ou roleta.
- Quem não paga vê a trilha inteira: onde está, o que já ganhou e os prêmios Premium que "já teria ganho", com cadeado. Comprar no meio da temporada libera na hora os Premium dos níveis já alcançados ("Premium libera na hora os +8 que você já teria").
- Sem contagem regressiva falsa, sem "últimas horas", sem culpa. A data de fim da temporada é informação ("até 20 de dezembro"), não pressão.
- **Na celebração (Conquista, Resumo) só aparece o que a pessoa GANHOU** ("Liberou no passe: ícone Chama do app"). Premium com cadeado aparece no Perfil, no B2Passe e no Painel (só a miniatura do próximo grátis), nunca na hora da festa.
- Prêmio físico é retirado no encontro de sábado do Roger e da Ana (Praça do Pacificador) ou num parceiro da Baixada. Nunca pelo correio.
- Tema especial entra na trilha grátis; tema exclusivo, na Premium. Petróleo, Simply e Preto e branco são grátis de saída e não são prêmio.

### Celebração
`.g-celebra` é o topo de celebração: foto do grupo sangrando até as bordas e sumindo no fundo sem emenda (altura no `style`). Dentro, nesta ordem: `.g-bg > img` (a foto; enquadre com `object-position`), `.g-aura`, `.g-confetti`, os controles do topo (posição absoluta, `top: 44px`) e o bloco do pico (posição absoluta, `bottom`). Veja B2Conquista.
```html
<section class="g-celebra" aria-label="XP ganho no treino" style="height: 286px">
  <div class="g-bg"><img src="/_blob/cbd65ec9ed02c80df564df91a8411898" alt="Roger, Ana e Yuri correndo juntos ao amanhecer" style="object-position: 50% 22%"></div>
  <div class="g-aura" aria-hidden="true" data-bleed="true" style="left: 25px; top: 88px; width: 340px; height: 194px"></div>
  <svg class="g-confetti" aria-hidden="true" width="390" height="300" viewBox="0 0 390 300">...</svg>
  ...
  <h1 class="g-xpbig">+270<small>XP</small></h1>
  <p class="bs"><b class="g-gt">+100</b> treino · <b class="g-gt">+50</b> junto · <b class="g-gt">+80</b> desafio · <b class="g-gt">+40</b> sequência</p>
  <span class="bs">[avatares]Com <b>Roger e Ana</b> · 5,0 km em 31:02</span>
</section>
```
Hierarquia da Conquista, de cima pra baixo: (1) +270 XP, detalhe numa linha de texto, com quem (ritmo fica no B2ResumoTreino: perto do XP ele sugere que XP depende de velocidade); (2) "Agora você é **Lenda da Praça**" em 28px, link pro B2Perfil, com `.g-lvl.sm.old` 7 → medalha 8, `.g-lvlup` "Subiu de nível", barra `.thin`, "2.110 / 2.600 XP" em `.g-xpn` dourado, "faltam 490 pro Motor do Grupo" e "Liberou no passe: ícone Chama do app"; (3) bloco da figurinha + prévia do story: `.g-story.mini` 9:16 (86px de largura, a mesma foto e os mesmos dados do B2Cartao, com a chama "5 semanas" e a figurinha colada no canto), figurinha `.sm` com "Nova!", "Figurinha #13 · Semana Fechada · cada um fez 4 na semana", "Roger e Ana também ganharam" com avatares de 32px, botão "Boa!" (0 XP) e link "Álbum 13/40 ›" pro B2Perfil; (4) Postar nos stories / Mandar no Trio / Salvar cartão; (5) uma linha sobre a semana que vem ("Segunda começa desafio novo do Trio. A chama tá em 5.").
Nunca use "Semana fechada" como título da sequência (é o nome da figurinha do desafio). A sequência "sobe", "acende", "vira 5".
`.g-aura` (radial dourado e ciano, estático, `data-bleed="true"`; termine dentro da `.g-celebra`) · `.g-confetti` (SVG estático em ciano, laranja, dourado e branco, com estrelinhas #FFE7A3) · `.g-xpbig` (o pico) · `.g-lvlup` (faixa "Subiu de nível") · `.g-peak` (halo dourado num cartão: use em um só). Nada de `filter: blur`, nada de `backdrop-filter`.

### Treino surpresa e story
`.g-timer` anel ciano de 2 min (`--p` de 0% a 100%, `--sz`), com `<b>1:24</b><span>restam</span>` dentro. `.g-story` pôster 9:16 (foto em cima, `.g-shade` por cima da foto, número grande embaixo) com `.g-mark` "TB3 MOVE <span class="bo2">JUNTO</span>" (itálico, como no cartão do B). `.g-story.mini` é a miniatura (raio 12, giro leve) usada como prévia do B2Cartao: leva `role="img"` com `aria-label` descrevendo o cartão, e o conteúdo dentro fica `aria-hidden`.

### Movimento (o app liga `.g-play` na raiz; o mockup fica parado)
Barra de XP enche em 0,9 s · `+XP` e medalha nova dão um "pop" (`.g-pop`) · figurinha `.g-in` vira no eixo Y · confete cai uma vez · sequência `.g-next` sobe depois do XP · contagem do número de 0 ao total em 0,9 s (no código). Só `transform` e `opacity`. Com "movimento reduzido" tudo aparece pronto (já está em b2.css). Uma celebração grande por tela.

## XP por ação (sempre presença, nunca distância ou ritmo)
| Ação | XP | Onde aparece |
| --- | --- | --- |
| Confirmar presença ("Eu vou") | +10 | em texto: B2Agenda ("Quem confirmar ganha +10 XP") e B2Notificacoes; o botão "Eu vou" NÃO leva etiqueta |
| Treino feito (qualquer modalidade, qualquer duração) | +100 | resumo, conquista, histórico |
| Bônus junto (sessão com 2+ pessoas) | +50 | soma no CTA de treino junto |
| Desafio do grupo fechado | +80 pra cada um | prêmio do desafio (texto), conquista |
| Semana fechada (a chama sobe) | +40 | conquista, resumo |
| Treino surpresa registrado em 2 min | +30 pra cada um | B2Surpresa |
| Chamou alguém e a pessoa fez o 1º treino | +60 | "Chamar amigo", convite pelo WhatsApp |
| "Boa!", comentário, ler dica, aplicar dica, salvar receita | 0 | carinho e cuidado não são moeda ("Apliquei hoje" conta pra figurinha, não pra XP) |
Valor de um treino HOJE (sábado, antes da corrida): junto +270, sozinho +220. Num dia comum: junto +150, sozinho +100. A soma da Conquista sempre bate com o que o Painel prometeu: 100 + 50 + 80 + 40 = +270. Não invente totais de XP do mês ou da vida: use só os números da linha do tempo (as faixas de XP dos níveis não fecham com 27 treinos pela tabela, então "XP do mês" não existe nas telas).

## Níveis (XP acumulado)
1 Primeiro Passo (0) · 2 Tênis Amarrado (100) · 3 Bora Lá (250) · 4 Ritmo Bom (450) · 5 Fôlego em Dia (700) · 6 Chama Acesa (1.000) · 7 Puxa-Bonde (1.400) · 8 Lenda da Praça (2.000) · 9 Motor do Grupo (2.600) · 10 Orgulho da Baixada (3.300) · 11 Dono das 6h (4.100) · 12 Patrimônio do Grupo (5.000).
O nome do nível é o título do jogador. O rótulo é sempre **"Seu nível"** (nunca "Seu título"). Nível aparece uma vez por tela (medalha OU texto), nunca medalha no avatar e no cartão ao mesmo tempo.

## Passe da Temporada 1 (provisório)
**Fonte:** o briefing manda usar `tools/RECOMPENSAS.md` e `tools/passe.json`. Esses arquivos ainda não estão na pasta; enquanto não estiverem, use ESTA trilha, que é a que as referências mostram. Quando chegarem, os números de lá mandam e esta tabela deve ser trocada.
Temporada 1: de setembro a 20 de dezembro. A trilha acompanha os 12 níveis (o nível É a posição no passe; não existe uma segunda barra de XP). Um prêmio grátis e um Premium por nível.
| Nível | Grátis | Premium |
| --- | --- | --- |
| 1 Primeiro Passo | moldura de avatar Petróleo | ícone do app escuro |
| 2 Tênis Amarrado | fundo de cartão Amanhecer | moldura dourada |
| 3 Bora Lá | ícone do app tingido | cupom 10% com profissional homologado |
| 4 Ritmo Bom | tema Neon (especial) | fundo de cartão Baixada |
| 5 Fôlego em Dia | moldura Bonde | tema exclusivo Madrugada |
| 6 Chama Acesa | moldura Chama | shakeira TB3 (retira no encontro) |
| 7 Puxa-Bonde | pulseira TB3 (retira no encontro) | fundo de cartão Bonde das 6h |
| 8 Lenda da Praça | **ícone do app Chama** | tema exclusivo Pôr do Sol |
| 9 Motor do Grupo | tema Sóbrio (especial) | camisa preta TB3 (retira no encontro) |
| 10 Orgulho da Baixada | fundo de cartão Orgulho da Baixada | cupom 20% em loja parceira da Baixada |
| 11 Dono das 6h | ícone do app 6h | tema exclusivo Baía à Noite |
| 12 Patrimônio do Grupo | camisa preta TB3 (retira no encontro) | moldura holográfica |
Antes da corrida, o Yuri tem os 7 primeiros grátis e "já teria" 7 Premium; depois (nível 8), 8 e 8. Preço do Premium vem de RECOMPENSAS.md; sem ele, o botão diz "Ver planos do Premium" e nenhum preço é inventado.

## Linha do tempo (sábado, 28 de novembro)
**A semana do Yuri (23 a 29 nov):** seg 23, academia com a Ana, 50 min (em grupo, +150) · qua 25, corrida sozinho, 3,4 km em 22:10 (+100) · qui 26, corrida com Roger e Ana, 4,0 km em 26:48 (em grupo, +150) · sáb 28, corrida das 6h15 com Roger e Ana, 5,0 km em 31:02, 6:12/km. Confirmou "Eu vou" pra corrida de hoje e pra academia de terça (+10 cada). **Desafio do Trio:** 4 treinos na semana, CADA UM; conta todo treino da pessoa (com o Trio, com outro grupo ou sozinho).
**Antes da corrida das 6h15** (Painel, Grupo, Grupos, Desafios, Sala, Entrar, Notificações, Agenda, Surpresa):
nível 7 Puxa-Bonde, 1.840 / 2.000 XP (barra 73,3%, fantasma 26,7% até o hexágono 8) · treino hoje vale +270 junto, +220 sozinho · sequência do Trio das 6h 4 semanas · desafio 3/4 (seg grupo, qua sozinho, qui grupo) · XP da semana +420 (150 + 100 + 150 + 10 + 10) · álbum 12/40 · passe: 7 grátis ganhos, 7 Premium "já teria", próximo grátis = ícone Chama (nível 8) · novembro 11 treinos, 41,8 km · presença no mês: Roger 13, Ana 12, Yuri 11, Jú 8, Duda 7, Marcos 5 (juntos, 56) · "Seu grupo agora": Roger correu 5,0 km na sexta, 6h20 (Duda e Ana mandaram boa); Ana treinou 50 min na quarta, 19h, academia (o Yuri já mandou boa) · próximo treino marcado: terça, 18h30, academia, Yuri, Roger e Ana confirmados · dica do dia da Ana (banana 30 min antes) com "Apliquei hoje" ainda não tocado, Hábito da Ana 3 de 5.
**Durante** (Ao vivo, Academia): "+150 XP garantidos" (contorno), o resto chega no fim.
**Depois da corrida** (Conquista, Resumo, Cartão, Dica pós-treino, Perfil, Feed, Evolução, Retrospectiva):
+270 XP (+100 treino feito, +50 junto, +80 desafio 4/4, +40 sequência) · nível 8 Lenda da Praça, 2.110 / 2.600 XP (barra 18,3%), faltam 490 pro Motor do Grupo · passe: liberou o ícone Chama do app; 8 grátis, 8 Premium "já teria" · sequência 5 semanas · figurinha #13 Semana Fechada (Roger, Ana e Yuri ganharam), álbum 13/40 · corrida 5,0 km em 31:02, 6:12/km, com Roger e Ana · XP da semana +690 · meta pessoal 4/3, desafio do Trio 4/4 · sua semana: 4 treinos, 12,4 km corridos (3,4 + 4,0 + 5,0), 2h10 em movimento · novembro 12 treinos e 46,8 km (inclui a corrida sozinho de quarta: escreva "12 treinos e 46,8 km em novembro", nunca "com o grupo") · presença: Roger 14, Ana 13, Yuri 12, Jú 8, Duda 7, Marcos 5 (juntos, 59) · desde setembro: 27 treinos, 19 em grupo (70%), 8 sozinho, 96 km · semana que vem: desafio novo do Trio começa segunda, a chama em 5.
Progresso das próximas figurinhas: Bonde das 6h (8 de 10), Sequência de 8 (5 de 8), Hábito da Ana (3 de 5 dicas aplicadas), rara Sequência de 12 (5 de 12). Figurinha fixada no perfil: #13 Semana Fechada.

## Catálogo de figurinhas (álbum de 40)
O Yuri tem as 13 primeiras. Número sempre com dois dígitos (#07). Família define a cor. A coluna "Legenda curta" é o texto que vai embaixo da figurinha quando ela precisa de legenda.
| # | Figurinha | Critério | Legenda curta | Família |
| --- | --- | --- | --- | --- |
| 01 | Primeiro Passo | 1º treino no app | 1º treino | solo |
| 02 | Primeiro Junto | 1º treino em grupo | 1º treino em grupo | grp |
| 03 | Madrugou | 1º treino antes das 6h30 | treinou antes das 6h30 | solo |
| 04 | Tênis Amarrado | 3 treinos na 1ª semana | 3 treinos na 1ª semana | solo |
| 05 | Trio Formado | 1º treino com 3 pessoas | 1º treino a três | grp |
| 06 | Dupla da Caminhada | 5 caminhadas com a mesma pessoa | 5 caminhadas em dupla | grp |
| 07 | Chama Acesa | 1ª semana fechada em grupo | 1ª chama acesa | seq |
| 08 | Sequência de 2 | 2 semanas seguidas | 2 semanas seguidas | seq |
| 09 | Sequência de 4 | 4 semanas seguidas | 4 semanas seguidas | seq |
| 10 | 10 em Grupo | 10 treinos em grupo | 10 treinos em grupo | grp |
| 11 | Trouxe um Amigo | um amigo fez o 1º treino | um amigo começou | grp |
| 12 | Primeira Dica | aplicou 1 dica | 1 dica aplicada | dica |
| 13 | Semana Fechada | desafio do grupo fechado: cada um fez 4 treinos na semana | cada um fez 4 na semana | des |
| 14 | Sequência de 8 | 8 semanas seguidas | 8 semanas seguidas | seq |
| 15 | Bonde das 6h | 10 treinos em grupo antes das 7h | 10 treinos antes das 7h | grp |
| 16 | Pegou no Pulo | registrou um treino surpresa em 2 min | 1 treino surpresa | grp |
| 17 | Hábito da Ana | 5 dicas da Ana aplicadas | 5 dicas da Ana | dica |
| 18 | Papo do Roger | 5 dicas do Roger aplicadas | 5 dicas do Roger | dica |
| 19 | Três Desafios | 3 desafios do grupo fechados | 3 desafios fechados | des |
| 20 | Mês Cheio | 12 treinos no mês | 12 treinos no mês | des |
| 21 | Sábado Sagrado | 4 sábados seguidos com o grupo | 4 sábados seguidos | grp |
| 22 | Puxou a Fila | abriu 5 sessões que tiveram 2+ pessoas | 5 sessões abertas | grp |
| 23 | Trouxe a Galera | chamou 3 amigos que treinaram | 3 amigos chamados | grp |
| 24 | Volta por Cima | voltou depois de 2 semanas parado | voltou com tudo | solo |
| 25 | Fim de Semana Ativo | treinou sábado e domingo | sábado e domingo | solo |
| 26 | Academia em Dupla | 5 treinos de academia com alguém | 5 academias em dupla | grp |
| 27 | Primeira Corrida | 1ª corrida, de qualquer tamanho | 1ª corrida | solo |
| 28 | Caminhada Firme | 10 caminhadas | 10 caminhadas | solo |
| 29 | Corrida da Praça | 1º treino com a Corrida da Praça | 1º treino na Praça | grp |
| 30 | Pegou no Pulo x5 | 5 treinos surpresa | 5 treinos surpresa | grp |
| 31 | Prato Colorido | 3 dicas de refeição aplicadas | 3 dicas de prato | dica |
| 32 | Água em Dia | 7 dias com o lembrete de água marcado | 7 dias de água | dica |
| 33 | Meio do Caminho | semana 4 de uma rotina | metade da rotina | des |
| 34 | Rotina Fechada | terminou uma rotina de 8 semanas | rotina de 8 semanas | des |
| 35 | Anfitrião | recebeu 10 pessoas nas suas sessões | 10 pessoas recebidas | grp |
| 36 | Três Meses | 3 meses com pelo menos 4 treinos | 3 meses de 4+ treinos | des |
| 37 | Sequência de 12 | 12 semanas seguidas | 12 semanas seguidas | rara |
| 38 | Bonde Completo | o grupo todo junto 4 semanas seguidas | grupo todo, 4 semanas | rara |
| 39 | Madrugada de Ouro | 20 treinos antes das 7h | 20 treinos antes das 7h | rara |
| 40 | Patrimônio do Grupo | chegou ao nível 12 | nível 12 | rara |
Nenhuma figurinha por km, pace, tempo, carga ou peso.

## Onde vai o jogo em cada tela
| Tela B2 | Parte de | Barra (aba) | Camada de jogo |
| --- | --- | --- | --- |
| B2Boas | BBoas | não | Sob a promessa, linha com 3 ícones: moedinha "cada treino vale XP", chama "semana junto acende a chama", figurinha "40 figurinhas pra completar". Sem números de XP. |
| B2Cadastro | BCadastro | não | No fim do passo 2, prévia "Você começa no nível 1 · Primeiro Passo" com `.g-lvl.sm`. Campos sem XP. |
| B2Permissoes | BPermissoes | não | Nenhum XP (permissão não é moeda). Só o passo 3 de 3. |
| B2Comeco | BComeco | Início | Ordem do B (convite do Roger primeiro). CTA "Caminhar 15 min com o Roger" com etiqueta presa "vale +150 XP". Depois, cartão de nível 1 "Primeiro Passo 0 / 100 XP" com fantasma até o hexágono 2 e "o 1º treino já te leva pro nível 2 · Tênis Amarrado". Figurinha #01 bloqueada com silhueta. Chama apagada (cinza): "Treina 3x essa semana e acende". |
| B2Painel | BPainel | Início | **Pronta.** "Sua semana" mora no B2Evolucao; "Seu grupo agora" fica com 1 item e "Ver tudo". |
| B2Evolucao | BEvolucao | Início | Tudo do B, mais o bloco "Sua semana" que saiu do Painel (depois da corrida: 4 treinos, 12,4 km corridos, 2h10 em movimento) e a linha "+690 XP na semana". Recordes viram figurinhas ganhas (`.g-sticker.sm`). "Com quem mais treina" vira mini pódio de presença. Gráfico continua de treinos (nunca de XP por km). |
| B2Feed | BFeed | Início | Cada cartão de treino com `.g-xptag.sm.got` do XP da pessoa. Item novo: "Roger e Ana ganharam a figurinha Semana Fechada" com a figurinha `.sm` e "Boa!". Reações valem 0. |
| B2Notificacoes | BNotificacoes | não | Treino surpresa como primeiro aviso, com o cronômetro pequeno. Ganhos com etiqueta chapada (desafio +80, figurinha nova, subiu de nível, "liberou o ícone Chama no passe"); convites em texto ("Eu vou" +10; "Roger abriu a corrida das 6h15 · vale +270 hoje"). |
| B2Sala | BSala | não | "Começar pra todo mundo" com etiqueta presa "+270 XP cada" (hoje fecha desafio e chama; num dia comum, +150). "Convidar pelo WhatsApp" com "+60 XP se ele treinar" em texto. Quem entrou: avatares (sem XP individual). "Treinar sozinho" sai daqui: "vale +220 hoje" em texto. |
| B2Entrar | BEntrar | não | Botão de entrar com etiqueta presa "+270 XP" (a corrida das 6h15). Sessões por perto com o valor em texto. |
| B2AoVivo | BAoVivo | não | Chip de contorno no topo "+150 XP garantidos". Pico continua no número da distância (do B). Nada de XP por km, nada de "na frente/atrás". |
| B2Academia | BAcademia | não | Igual ao ao vivo: "+150 XP garantidos". "Chamar quem faltou" sem XP. |
| B2ResumoTreino | BResumoTreino | não | Cartão "XP deste treino" (`.bc.g-peak`, o pico): 4 linhas com `.g-xptag.sm.got` somando +270, "Agora você é Lenda da Praça" e "Liberou no passe: ícone Chama do app". Faixa "A chama subiu: 5 semanas seguidas". Ritmo e parciais ficam aqui (longe do XP). "Quem treinou junto" sem ranking, como no B. |
| B2Cartao | BConcluido | não | O cartão de story ganha o selo `.g-streak` "5 semanas" e a figurinha Semana Fechada colada num canto (sem cobrir rosto). **O cartão público não mostra XP, nível nem passe**: o post é sobre o grupo. É o mesmo cartão da `.g-story.mini` da Conquista. |
| B2Dica | BDica | não | Progresso "Hábito da Ana 3 de 5" com `.g-sticker.sm.dica` e botão "Apliquei hoje" (0 XP, conta pra figurinha). Desafio concluído com `.g-xptag.got` "+80 XP". Próximo treino com "Eu vou" sem etiqueta. |
| B2Grupos | BGrupos | Grupos | Cada grupo: chama pequena com a sequência e o desafio com o prêmio em texto. Convite "Corrida da Praça" com "vale +150 XP no 1º treino" em texto e a figurinha #29 bloqueada. Pico: o cartão do grupo com sequência mais alta. |
| B2Grupo | BGrupo | Grupos | Cartão-foto com chama grande (92x106) e calendário com ícones grupo/sozinho. Pódio de presença do grupo (4 semanas). Desafio ativo com `.g-prize`. Mural com figurinhas ganhas pelo grupo. "Abrir sessão" com etiqueta presa "+270 XP" (hoje). |
| B2Desafios | BDesafios | Grupos | Cada desafio ativo com `.g-prize` (prêmio em texto) e contribuição de cada um por presença. Regra escrita em cada um ("cada um faz 4 · vale sozinho"). Modelos mostram o prêmio. Concluídos mostram a figurinha ganha com `.g-xptag.got`. |
| B2Agenda | BAgenda | não | "Mandar convite" sem XP; linha "Quem confirmar ganha +10 XP". |
| B2Dicas | BDicas | Dicas | Sem XP. Faixa "Hábito da Ana 3 de 5" e figurinhas da família dica no fim. Aviso de revisão como no B. |
| B2Receita | BReceita | não | Sem XP. No fim, "Fez essa? Conta pra figurinha Prato Colorido (1 de 3)". Aviso obrigatório. |
| B2Rotinas | BRotinas | Dicas | Semana 3 de 8 com figurinhas #33 e #34 como marcos (bloqueadas com silhueta). "Fazer com o grupo" com etiqueta presa "+150 XP". |
| B2Perfil | BPerfil | Perfil | **Pronta.** O calendário da semana fica no Painel; no Perfil a semana vira "Sua meta 4/3" x "Desafio do Trio 4/4". A retrospectiva entra nos atalhos. |
| B2Config | BConfig | não | Seção nova "Jogo": chaves "Mostrar meu nível pro grupo", "Aparecer no pódio de presença", "Receber treino surpresa" (com "nunca entre 22h e 6h"), "Meta da semana" (o "Mudar meta" do Perfil vem pra cá). Sem XP. |
| B2Conquista | (nova, mecânica do ZConquista) | não | **Pronta.** |
| B2Retro | (nova, mecânica do ZRetro) | não | Sequência de stories `.g-story` 9:16 no estilo B: "12 treinos em novembro", "46,8 km no mês", "Quem mais te puxou: Roger", "Figurinha do mês: Semana Fechada", "Subiu pro nível 8 · Lenda da Praça". Indicador de páginas no topo (barrinhas ciano), postar/salvar embaixo. Pico: o número do story ativo. Sem XP nos stories (são públicos). |
| B2Surpresa | (nova, mecânica do ZSurpresa) | não | "Treino surpresa! O Trio tem 2 min pra registrar junto." `.g-timer` com 1:24, selfie de quem já registrou, botão laranja "Registrar agora" com etiqueta presa "+30 XP". Se acabar: "Passou, mas ninguém perdeu nada. Fica pra próxima." No máximo 1 por semana por grupo, nunca entre 22h e 6h. |
| B2Passe | (nova, mecânica do passe) | não | Cabeçalho com voltar, "Temporada 1 · até 20 de dezembro". Cartão do nível atual (o pico): medalha 8, Lenda da Praça, barra 18,3%, "faltam 490 pro Motor do Grupo". A trilha 1 a 12 em `.g-pass` com o nível 8 centralizado, Premium em cima e grátis embaixo. "Você já teria 8 prêmios Premium" com as miniaturas. Faixa dos prêmios físicos (pulseira no 7, shakeira no 6 Premium, camisa no 9 Premium e no 12 grátis) com "retira no encontro de sábado na Praça do Pacificador ou num parceiro da Baixada". "Como ganhar XP" (a tabela de XP, resumida). Premium: XP igual pra todos, libera na hora o que você já teria, cancela quando quiser; botão "Ver planos do Premium" (sem preço inventado). Nada de contagem regressiva, sorte ou caixa surpresa. |

## Tom de voz
O do B (português carioca de grupo de WhatsApp, verbo na frente, número concreto), com vocabulário de jogo leve: "vale", "ganhou", "subiu", "figurinha", "álbum", "fecha", "acende", "libera". No máximo uma gíria por tela.
| Boa | Ruim |
| --- | --- |
| Treina hoje e a chama vira 5 | Não deixe sua sequência morrer! |
| Treina hoje e empata com a Ana | Você está em 3º lugar, se esforce mais |
| Corre hoje e vira Lenda da Praça | Faltam 160 XP pro nível 8 (faz a pessoa fazer conta) |
| Brabo demais, Yuri! Você ganhou +270 XP | PARABÉNS!!! CONQUISTA ÉPICA DESBLOQUEADA |
| Agora você é Lenda da Praça | Você ainda não é Lenda da Praça |
| A chama descansou. Bora acender de novo? | Você perdeu sua sequência |
| Prêmio pra cada um: figurinha Semana Fechada | Recompensa exclusiva para os melhores |
| Premium libera na hora os +8 que você já teria | Últimas horas! Não perca! |
| Passou, mas ninguém perdeu nada | Você falhou no treino surpresa |
| Não vou dessa vez | Hoje não dá (num treino que é outro dia) |

## O que nunca fazer
- Virar o Z: limão, rosa, Unbounded, sombra dura `3px 4px 0`, contorno em chama ou figurinha.
- Abrir uma tela de aba com o jogo (nível, XP, passe) antes do cartão do grupo e do botão de treinar.
- Dourado em botão, em barra de progresso do grupo, em texto corrido longo, em cor de pessoa (exceto a borda do avatar do 1º do pódio). Outro tom de dourado além dos quatro tokens.
- Laranja chapado fora de botão (selo de sequência é escuro com borda).
- Grupo e sozinho diferenciados só pela cor.
- Mais de um pico de brilho por tela; halo em figurinha, medalha, chama ou etiqueta; `filter: blur`, `backdrop-filter`, `box-shadow` animado.
- XP ou figurinha por km, ritmo, tempo, carga ou peso. Ritmo ao lado do XP. Ranking por qualquer coisa que não seja presença. "Último lugar", "atrás de".
- XP em reação, comentário, dica lida ou aplicada, permissão, ajuste. XP, nível ou passe no cartão público de story.
- Etiqueta chapada pra promessa ou de contorno pra ganho. Mais de uma etiqueta presa por tela. Etiqueta em botão secundário. Valor que já está no total do CTA repetido como etiqueta.
- Medalha de nível cheia repetida na mesma tela. Números que não batem com a linha do tempo. Nome de figurinha usado como nome de outra mecânica ("Semana fechada" na chama).
- Passe com sorte, caixa surpresa, contagem regressiva falsa, Premium que ganha mais XP, Premium com cadeado na celebração. Prêmio físico pelo correio.
- `href="#..."` morto. `aria-label` em `<span>`/`<div>` sem `role`.
- Culpa, cobrança, promessa de corpo, prescrição de dieta. Toda dica de alimentação leva "Orientação geral, não substitui consulta."
- Emoji, barra de status falsa, lorem ipsum, classes novas no `<helmet>` (ajuste pontual vai em `style="..."`).

## Barra inferior B2 (copie; mova `class="on"` e `aria-current="page"` para a aba da tela; Treinar mantém `class="go"`)
```html
<nav class="bnav" aria-label="Navegação principal">
  <a class="on" href="B2Painel.dc.html" aria-current="page"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"></path></svg>Início</a>
  <a href="B2Grupos.dc.html"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3"></circle><path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5"></path><circle cx="17" cy="9" r="2.5"></circle></svg>Grupos</a>
  <a class="go" href="B2Sala.dc.html"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="5" r="2"></circle><path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3"></path></svg>Treinar</a>
  <a href="B2Dicas.dc.html"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z"></path></svg>Dicas</a>
  <a href="B2Perfil.dc.html"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c1-4 4-6 8-6s7 2 8 6"></path></svg>Perfil</a>
</nav>
```
A barra é o último filho da raiz. Telas de fluxo (cadastro, permissões, sala, entrar, ao vivo, academia, resumo, cartão, dica pós-treino, receita, agenda, ajustes, notificações, conquista, retrospectiva, treino surpresa, passe) não têm barra.

## Fluxo entre telas
| De | Toque | Vai pra |
| --- | --- | --- |
| B2Painel | Entrar na corrida das 6h15 / Entrar com QR / Treinar sozinho | B2AoVivo / B2Entrar / B2Sala |
| B2Painel | cartão de nível (linha do passe) | B2Passe |
| B2Painel | Trio das 6h › / Ver desafios / Ver todos (pódio) / Ver tudo / Agenda / dica | B2Grupo / B2Desafios / B2Grupos / B2Feed / B2Agenda / B2Dica |
| B2AoVivo | finalizar | B2Conquista |
| B2Conquista | X / cartão de nível / Álbum 13/40 | B2Painel / B2Perfil / B2Perfil |
| B2Conquista | Postar nos stories / Mandar no Trio / Salvar cartão | B2Cartao / B2Grupo / (botão, fica na tela) |
| B2Perfil | compartilhar (topo) / engrenagem / Mudar meta | B2Cartao / B2Config / B2Config |
| B2Perfil | Trio das 6h / Caminhada com a Jú | B2Grupo / B2Grupos |
| B2Perfil | Ver passe / Ver as 40 / figurinha fixada | B2Passe / (botão, abre o álbum ali) / (botão, trocar) |
| B2Perfil | Histórico / um treino da lista | B2Feed / B2ResumoTreino |
| B2Perfil | Sua evolução / Retro de novembro / Dicas e receitas / Chamar amigo | B2Evolucao / B2Retro / B2Dicas / B2Sala |
| B2ResumoTreino | criar cartão | B2Cartao |
| B2Notificacoes | treino surpresa | B2Surpresa |

## Lista de telas B2
| # | Tela | Arquivo | Parte de | Aba |
| --- | --- | --- | --- | --- |
| 1 | Boas-vindas | B2Boas | BBoas | não |
| 2 | Cadastro | B2Cadastro | BCadastro | não |
| 3 | Permissões | B2Permissoes | BPermissoes | não |
| 4 | Começando do zero | B2Comeco | BComeco | Início |
| 5 | Painel inicial | B2Painel (pronta) | BPainel | Início |
| 6 | Evolução | B2Evolucao | BEvolucao | Início |
| 7 | Atividades | B2Feed | BFeed | Início |
| 8 | Notificações | B2Notificacoes | BNotificacoes | não |
| 9 | Sala com QR | B2Sala | BSala | não |
| 10 | Entrar na sessão | B2Entrar | BEntrar | não |
| 11 | Corrida ao vivo | B2AoVivo | BAoVivo | não |
| 12 | Sessão na academia | B2Academia | BAcademia | não |
| 13 | Resumo do treino | B2ResumoTreino | BResumoTreino | não |
| 14 | Cartão pra postar | B2Cartao | BConcluido | não |
| 15 | Dica pós-treino | B2Dica | BDica | não |
| 16 | Meus grupos | B2Grupos | BGrupos | Grupos |
| 17 | Grupo | B2Grupo | BGrupo | Grupos |
| 18 | Desafios | B2Desafios | BDesafios | Grupos |
| 19 | Marcar treino | B2Agenda | BAgenda | não |
| 20 | Dicas | B2Dicas | BDicas | Dicas |
| 21 | Receita | B2Receita | BReceita | não |
| 22 | Rotinas de treino | B2Rotinas | BRotinas | Dicas |
| 23 | Perfil | B2Perfil (pronta) | BPerfil | Perfil |
| 24 | Privacidade e ajustes | B2Config | BConfig | não |
| 25 | Conquista / subiu de nível | B2Conquista (pronta) | nova (ZConquista) | não |
| 26 | Retrospectiva do mês | B2Retro | nova (ZRetro) | não |
| 27 | Treino surpresa | B2Surpresa | nova (ZSurpresa) | não |
| 28 | Passe da temporada | B2Passe | nova (mecânica do passe; cabeçalho e cartões do BDesafios) | não |

## Antes de entregar (checklist)
- [ ] Carrega `./b.css` e depois `./b2.css`; fontes só Barlow Condensed e Inter.
- [ ] Reconheço a tela B de origem na hora (mesmo layout, mesmas fotos). Nas abas, o grupo e o botão laranja vêm antes do jogo.
- [ ] Um pico de brilho só. Uma etiqueta presa só (no CTA). Dourado só em recompensa, e só os quatro tokens.
- [ ] Contorno = vale, chapada = ganhou. Nada somado duas vezes. Nada de XP por km ou ritmo; ritmo longe do XP.
- [ ] Grupo e sozinho com ícone diferente, não só cor; legenda embaixo dos 7 dias.
- [ ] Números batem com a linha do tempo (antes ou depois da corrida), inclusive passe e figurinhas.
- [ ] Links B2 reais (nada de `#...`), barra inferior B2 com a aba certa, `aria-current="page"`. Pódio em `<ol>` com `.g-sr`.
- [ ] Texto ≥ 12 px (11 px só em `.blbl` e `.g-prem`), contraste ≥ 4,5:1.
- [ ] `node /tmp/claude-0/-home-user/c1b2db4f-b1a2-5e90-9fa1-61320ca6c0e6/scratchpad/tools/preview.js B2<Nome>.dc.html` sem `issues`, e o PNG aberto e conferido.
