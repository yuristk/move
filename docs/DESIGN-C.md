# Guia do estilo C ("Do seu jeito"): um app só, com temas

> **AVISO (30 nov 2026): os números de XP, níveis, nomes de nível, prêmios, figurinhas e preços deste guia são OBSOLETOS.** A fonte certa é RECOMPENSAS.md (Anexo A: números do protótipo; Anexo B: o que muda) e passe.json. Resumo: Temporada 1 "Largada" (5 out a 27 dez 2026); antes da corrida Yuri tem 6.620 XP, **Passe nível 39 de 50** (110/190, faltam 80 pro 40); "Nível" só existe no passe; a vida é a **Patente** ("Cria da Praça"), só pelo nome e só no Perfil; a corrida leva ao **nível 40 ★ Reta Final** (Turbo 24 h + medalha), e não a "Lenda da Praça"; não existem mais "Puxa-Bonde 1.840/2.000", "Semana Fechada 13/40", cupom de %, shakeira, whey nem "homologado". Use deste guia só o JEITO visual da camada de jogo (componentes, hierarquia, tom), nunca os números.


## Conceito em três frases
Uma estrutura de telas só, e o visual vem do **tema**: Petróleo (o estilo B, padrão), Simply (claro e minimalista), Preto e branco, Sóbrio (o estilo A), Neon (o estilo Z), Brasa e Noite Dourada (os dois exclusivos Premium). O tema troca só tokens (cores, raio, borda, superfície, fonte de título, brilho, forma do botão de Treinar); a **paleta** dá a cor de ação e de escolha, com uma **cor livre** que o CSS corrige sozinho pra continuar legível; o **modo de jogo** (Zen, Leve, Completo) decide quanto de jogo aparece. O padrão de apresentação é **Petróleo + paleta Clássico + modo Completo**; personalizar é opcional, tem prévia ao vivo, desfazer e "voltar ao padrão", e nunca muda o que o grupo vê (só a Vitrine e o Cartão, que avisam).

Telas de referência (copie o jeito, não o conteúdo), em /tmp/claude-0/-home-user/c1b2db4f-b1a2-5e90-9fa1-61320ca6c0e6/scratchpad/telas/project:
- **CPainel.dc.html**: o Início do Yuri no padrão de apresentação (Petróleo · Clássico · Completo). Balão de primeira vez no ícone de personalizar, "trio agora", etiqueta de XP, Nível e XP com o tracejado do que hoje rende e o passe no rodapé, figurinha "quase ganha", dois widgets pequenos, pódio de presença, Treinar como botão de ação na barra.
- **CPersonalizar.dc.html**: a central. Prévia ao vivo (mini de 150px + tela cheia), 6 temas com a origem de cada um (Grátis, Ganho, Passe 12, Premium), paleta do tema + "Sua cor" com antes/depois da correção, "Claro de dia", as 7 partes do app, barra de baixo com Início e Treinar travados.
- **CEditarPainel.dc.html**: o Início em modo edição. Contador de desfazer (um caminho só), tamanho P/G de 44px com ícone, a mesma barra em duas linhas nos pequenos, widget arrastado deslocado sobre o espaço de soltar, escondidos, galeria com Água, Passe e Passos (bloqueado por permissão).
- **CPainelClaro.dc.html**: o MESMO Início com `t-simply a-grafite`, modo **Leve**, outra ordem, pequenos lado a lado, presença confirmada, "Boa!" e "Mandou", Agenda no lugar de Dicas. A marcação do cabeçalho, do trio agora, do CTA, da dica e da barra é a do CPainel (só sem o balão e com Agenda na barra).
- **CWidgets.dc.html**: "Na tela do celular". Widgets do sistema, tela de bloqueio durante o treino (Atividade ao Vivo, Ilha Dinâmica, notificação contínua do Android), 8 ícones do app e o aviso de ajuste solto com desfazer.
- **previews/T_all.png**: o CPainel, sem mudar a marcação, em 10 combinações (6 temas, Simply nas duas paletas, duas "Sua cor" difíceis, compacto com texto 125%).

Folha: `./c.css` (comentada; leia inteira antes de começar). Não use b.css nem z.css nas telas C.

## Raiz e fontes
```html
<div class="c t-petroleo a-laranja" style="height: NNNpx">
```
- Tema: `t-petroleo` · `t-simply` · `t-pb` · `t-sobrio` · `t-neon` · `t-brasa` · `t-dourada` (Noite Dourada: madrugada azul, ação em ouro com a paleta `a-ouro` "Ouro Velho", grupo em ciano de luar, títulos em caixa alta espaçada, cantos 20/14)
- Paleta: `a-laranja` (Clássico) · `a-ciano` · `a-rosa` · `a-limao` · `a-violeta` · `a-grafite` · `a-energia` · `a-puro` · `a-livre` + `style="--pick: #RRGGBB"`
- Densidade: `compacto` · Texto: `txt-g` (112%) ou `txt-xg` (125%). Telas sem barra levam `c-pb`.
- Altura: 844 numa dobra; telas que rolam até 1800 (raiz e `$preview.height` iguais).
- Sempre passe tema E paleta na raiz. Combinação de apresentação de cada tema: Petróleo `a-laranja`, Simply `a-grafite` (ou `a-energia`), Preto e branco `a-puro`, Sóbrio `a-laranja`, Neon `a-limao`, Brasa `a-rosa`, Noite Dourada `a-ouro`.

Fontes no `<helmet>` (sempre esta linha; acrescente `&family=Unbounded:wght@800` quando a tela mostrar o Neon, numa amostra ou na raiz, e `;800` no Inter quando mostrar o Preto e branco):
```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600;700&display=swap">
```
Títulos e números usam `var(--c-dfont)`. Nunca escreva `font-family`, `text-transform` ou `border-radius` de título, botão ou cartão na mão: use `.c-d`, `.c-num`, `.c-h1/.c-h2/.c-h3`, `.c-st`, `.c-btn`, `.c-card`. É isso que deixa o Sóbrio em caixa alta, o Simply em Inter e o Neon em Unbounded com a mesma marcação.

## Como o tema funciona (leia antes de escrever qualquer cor)
1. **Componente só lê variável.** Toda classe `c-` pinta com `var(--c-...)`. No `style="..."` também: `var(--c-grp-t)`, nunca `#22D8CB`. Exceções: `#FFFFFF` em texto sobre foto, o branco da borda de figurinha, o `--pick` da cor livre e as cores do sistema (Ilha Dinâmica preta, ícone genérico de outro app).
2. **Papéis de cor fixos.**

| Papel | Variável | Vem de | Pinta |
| --- | --- | --- | --- |
| **Ação** | `--c-acc` (+ `-ink`, `-t`, `-soft`, `-line`, `2`, `3`) | paleta | botão principal `.c-btn`, botão Treinar da barra, `.c-add`, XP, selo de nível, `.c-xptag`, `.c-tag.a/.A`, degrau "Você" do pódio |
| **Escolha** | `--c-sel` (+ `-ink`, `-t`, `-soft`, `-line`) | paleta | link `.c-lk`, chip e opção escolhidos, `.c-ck`, chave ligada, traço da aba ativa, `.c-ping`, controle deslizante, tamanho P/G escolhido, alça arrastada, espaço de soltar, `.c-custom`, `.c-conf`, foco do teclado |
| **Grupo** | `--c-grp` | tema | dia em grupo, progresso coletivo, anel de quem é do grupo, número do desafio |
| **Sozinho** | `--c-solo` (+ `--c-solo-pat`) | tema | dia sozinho, segmento sozinho |
| **Sequência** | `--c-fire` | tema | chama, número da sequência, figurinha da semana |
| **Ao vivo** | `--c-live` | tema | chip "ao vivo", status "cheguei" |

   Na paleta **Clássico** (`a-laranja`), Escolha = Grupo (ciano no Petróleo), exatamente como o B: o laranja fica só na ação, e o dia "sozinho" (laranja do tema) nunca se confunde com link ou botão escolhido. Nas outras paletas, Escolha = Ação.
3. **Texto colorido sempre pela variante `-t`** (`--c-acc-t`, `--c-sel-t`, `--c-grp-t`, `--c-solo-t`, `--c-fire-t`, `--c-live-t`; classes `.c-ta`, `.c-tsel`, `.c-tg`, `.c-ts`, `.c-tf`, `.c-tl`). Ela tem 4,5:1 no fundo, no cartão, no rebaixado e no fundo tingido de cada tema.
4. **Texto sobre cor chapada usa a tinta do par:** `--c-acc-ink`, `--c-sel-ink`, `--c-grp-ink`, `--c-solo-ink`. Dentro do cartão invertido, link é `--c-inv-sel` (já aplicado em `.c-card.inv .c-lk` e no `.c-toast`).
5. **Escopo aninhado (prévias):** qualquer elemento com `c-scope` + `t-*` (+ `a-*`) vira um mini app com outro tema. É assim que funcionam a amostra de tema, o celular em miniatura, o antes/depois da cor livre e os ícones do app.
6. **Por dentro:** o tema liga `--c-dk`/`--c-lt` (escuro/claro) e a paleta define a versão pra fundo escuro (`--accD*`) e pra fundo claro (`--accL*`) e se a escolha segue a ação ou o grupo (`--selA-off`/`--selG-off`). Você nunca mexe nisso.

## Os temas (só tokens)
| Token | Petróleo | Simply | Preto e branco | Sóbrio | Neon | Brasa |
| --- | --- | --- | --- | --- | --- | --- |
| Origem | Grátis · padrão | Grátis | Grátis | Passe, trilha grátis (nível 6) | Passe, trilha grátis (nível 12) | Trilha Premium (nível 20) |
| `--c-bg` | #06121A + brilho petróleo | #F2F2F3 liso | #000000 | #0E1113 liso | #120A16 + amanhecer rosa | #120A08 + brasa no canto |
| Superfície | vidro (degradê translúcido) | branca, borda #E6E6E9, sombra leve | contorno 2px | chapada, sem borda | degradê ameixa + sombra dura | vidro quente |
| `--c-text` / `--c-mute` | #EAF4F5 / #9DB7BD | #111111 / #5C5C64 | #FFFFFF / #D6D6D6 | #F3F5F6 / #A3B0B8 | #FBF6FF / #C7BCD6 | #FFF3EC / #D4B8AC |
| `--c-grp` | #22D8CB | #14A38F | #FFFFFF | #3FD0C9 | #C6FF33 | #FFC24B |
| `--c-solo` | #FF7A2E | #6B7BFF | #9A9A9A listrado | #FF7A3D | #4FD8FF | #7CC8FF |
| `--c-fire` | #FF7A2E | #F2541B | #FFFFFF | #FF7A3D | #FF4FA8 | #FF5A36 |
| `--c-inv` (dica) | #F4F8F9 claro | #111111 escuro | #FFFFFF | #F3F5F6 | #FBF6FF | #FFF3EC |
| Fonte de título (`--c-dfont`, `--c-dz`, `--c-dtt`) | Barlow Condensed 700 · 1 · normal | Inter 600 · .8 · normal | Inter 800 · .8 · normal | Barlow Condensed 700 · .92 · CAIXA ALTA | Unbounded 800 · .72 · normal | Barlow Condensed 700 · 1 · normal |
| Rótulo `.c-lbl` | caixa alta 11 | frase 13, com alça de 6 pontos (`--c-grips`) | caixa alta 11 | caixa alta 11 | caixa alta 11 | caixa alta 11 |
| `--c-r` / `--c-bw` / `--c-br` (botão) | 18 / 1 / pílula | 22 / 1 / pílula | 16 / 2 / 14 | 20 / 1 / 16 | 22 / 1 / pílula | 20 / 1 / pílula |
| Brilho (`--c-glow`) e giro (`--c-tilt`) | sim · .5 | não · 0 | não · 0 | não · 0 | sim (só o CTA) · 1 | sim · .5 |
| Treinar na barra (`--c-go-*`) | círculo 52 elevado | pílula 60×40 na barra | quadrado 52 elevado | pílula 72×38 na barra | círculo 56 elevado + relevo | círculo 52 elevado |
| Extras | | ícones de traço 1,6 | links sublinhados, sozinho listrado | | relevo de fliperama (`--c-bevel`), sombra dura | |

Outros tokens de cada tema: `--c-card`, `--c-card-bg`, `--c-card2` (trilho, rebaixado), `--c-ctl` (fundo de controle), `--c-raise` (item ligado do `.c-seg`), `--c-line`/`--c-line2`/`--c-div`, `--c-hi-*` (cartão em destaque), `--c-nav-*`, `--c-frame` (moldura do mini), `--c-photo-end`, `--c-xp-ff` (fonte da etiqueta de XP). **Tema novo = copiar um bloco da seção 2 do c.css e trocar valores; todo tema define todos os tokens** (senão o escopo aninhado herda do tema de fora). Depois rode `node tools/contraste.js --todos`.

## Paletas e a cor livre
| Paleta | Classe | Tema escuro (botão / texto) | Tema claro (botão / texto) | Escolha | Onde é oferecida |
| --- | --- | --- | --- | --- | --- |
| Clássico | `a-laranja` | #FF7A2E, tinta #0A0F12 / #FFA066 | #FF7A2E, tinta #1A0A00 / #9A3C07 | = grupo | Petróleo, Sóbrio, Neon, Brasa |
| Ciano | `a-ciano` | #22D8CB / #3BE8DC | #0E7490 branca / #0A5F76 | = ação | Petróleo, Sóbrio, Neon, Brasa |
| Rosa | `a-rosa` | #FF4FA8 / #FF94CC | #CC1D63 branca / #AD1553 | = ação | Petróleo, Sóbrio, Neon, Brasa (padrão) |
| Limão | `a-limao` | #C6FF33 / #C6FF33 | #B5EB24 / #456000 | = ação | Petróleo, Sóbrio, Neon (padrão), Brasa |
| Violeta | `a-violeta` | #A98BFF / #C4B2FF | #6A42E0 branca / #5530C4 | = ação | Petróleo, Sóbrio, Neon, Brasa |
| Grafite | `a-grafite` | #ECECEE tinta #111 / #FFFFFF | #1C1C1E branca / #111111 | = ação | Simply (padrão) |
| Energia | `a-energia` | #FC5200 tinta #140600 / #FF8A4D | #FC5200 tinta #140600 / #B03600 | = ação | Simply |
| Puro | `a-puro` | #FFFFFF tinta preta / #FFFFFF | #000000 branca / #000000 | = ação | Preto e branco |
| **Sua cor** | `a-livre` + `--pick` | calculada | calculada | = ação | todos os temas |

**Sua cor (correção automática, de verdade no CSS):** o usuário escolhe qualquer cor; `a-livre` usa `oklch(from var(--pick) ...)` pra manter o matiz e: em tema escuro, clarear o botão até L .72 (tinta escura) e o texto até L .82; em tema claro, escurecer o botão até L .50 (tinta branca) e o texto até L .46; e limitar a saturação pra cor caber na tela sem estourar. Azul-escuro #1E2A78 vira um azul claro no Petróleo; amarelo-claro #F5E663 vira mostarda no Simply. Testado em 216 cores (12 matizes × 3 claridades × 6 temas) e em branco, preto, verde e vermelho puros: tudo acima de 4,5:1. Na tela, mostre o antes/depois com `.c-fix` (exemplo no CPersonalizar) e a frase "A gente ajusta o tom pra ficar legível".

## Densidade e tamanho do texto
- `compacto`: `--c-gap` 14 → 10, `--c-pad` 16 → 12, linha de lista 62 → 52, botão 54 → 48, botão grande 64 → 56. Alvos de toque continuam com 44px.
- `txt-g` / `txt-xg`: tudo que é texto multiplica por `--c-fs` (1,12 / 1,25). Use as classes de tamanho ou `calc(Npx * var(--c-fs))` no inline (título: `calc(Npx * var(--c-dz) * var(--c-fs))`). Tamanho fixo em px não cresce. Não use `white-space: nowrap` em frase: no texto grande ela vaza.
- Mínimos (no tamanho padrão): corpo 14, secundário 13 (`.c-sm`), meta 12 (`.c-xs`), caixa-alta 11 (`.c-lbl`, selos, barra inferior). Nunca menos.

## Classes de c.css

### Layout e tipografia
`.c-row` · `.c-col` · `.c-sb` · `.c-f1` · `.c-ctr` · `.c-wrap` · `.c-mta` · `.c-g2/.c-g3/.c-g4/.c-g5/.c-g7` · `.c-hr`.
`.c-d` · `.c-xx` 60 · `.c-x` 44 · `.c-h1` 36 · `.c-h2` 24 · `.c-h3` 19 (× `--c-dz` × `--c-fs`) · `.c-num` · `.c-lg` 16 · `.c-sm` 13 · `.c-xs` 12 · `.c-b` · `.c-bb` · `.c-tn` · `.c-mute` · `.c-ta` ação · `.c-tsel` escolha · `.c-tg` grupo · `.c-ts` sozinho · `.c-tf` sequência · `.c-tl` ao vivo · `.c-lbl` rótulo.

### Cabeçalhos
Aba principal: avatar do Yuri (`img.c-av.me` 52px → CPerfil), data `.c-xs .c-mute`, `.c-d .c-h1`, ícone de **paleta** `.c-icobtn.sm` (só no Início e no Perfil → CPersonalizar; sem bolinha) e sino `.c-icobtn` + `.c-ping`. Veja CPainel.
**Balão de primeira vez** `.c-tip` (`role="note"`, botão fechar de 44px): uma vez só, depois da atualização que trouxe os temas, dentro de um `<div style="position: relative">` em volta do ícone (`top: calc(100% + 8px); right: -60px; --tip-x: 75px; width: 176px`). Texto: "**Novo:** deixa o app do seu jeito". Nunca banner.
Tela interna: `.c-hd` + `.c-bk` (veja CPersonalizar). Seção: `.c-sec` com `.c-st` + `.c-lk`.

### Cartões e widgets
`.c-card` · `.c-card.hi` (um por tela) · `.c-card.inv` (dica de nutricionista) · `.c-card.ph` (foto sangrando) · `.c-card.flat` · `.c-card.tight` · `.c-w` (widget) · `.c-w.sm` (pequeno, mín. 150) · `.c-wh` (cabeçalho do widget: `.c-lbl` + `.c-lk`; no Simply ganha a alça de 6 pontos sozinho) · `.c-wgrid` (dois pequenos lado a lado) · `.c-stat` · `.c-photo` + `img` (+ `.c-cap`; o degradê é `--c-photo-ov`, dá pra escurecer mais trocando a variável no inline) · `.c-hero`.

### Botões e reações
`.c-btn` (pílula da ação, uma cheia por dobra) · `.xl` 64 · `.sm` 44 · `.sec` · `.ln` · `.in` (Inter) · `.ico` · `[disabled]`.
`.c-undo` (+ `<b>` contador, `[disabled]`) · `.c-icobtn` (`.sm`) + `.c-ping` · `.c-cancel` ("Cancelar" do modo edição: 44px, cresce com o texto).
`.c-react` **"Boa!"** (44px) · `.c-react.sent` **"Mandou"** com check, apagado, sem borda (use `<span role="status">`). Sempre com a prova social ao lado: pilha de `.c-av.xs` + "Ana e Jú mandaram boa".
`.c-conf` **presença confirmada**: `<span class="c-conf"><i>✓svg</i>Confirmado</span>` + `.c-lk` "Mudar" pequeno. Antes de confirmar, "Eu vou" e "Não dá" são os dois `.c-btn.sec` neutros (nada pré-marcado).
`.c-xptag` etiqueta de XP (só no Completo): fica **na linha de informação do cartão, à direita** (ex.: ao lado de "Praça do Pacificador · 5 km"), nunca em cima do botão. Gira e ganha sombra dura só onde o tema pede (Neon); no Simply e no Sóbrio fica reta.

### Chips, opções, controle segmentado
`.c-chip` / `.on` (escolha chapada) / `.fix` (fixo, tracejado) · `.c-opt` / `.on` / `.sm` / `.col` · `.c-ck` · `.c-seg` (item ligado `.on` usa `--c-raise`).

### Avatares e status
`img.c-av` 40 · `.xs` 22 · `.s` 28 · `.m` 46 · `.l` 58 · `.xl` 84 · `.me` (só o Yuri) · `.g` (do grupo) · `.a` (moldura da Vitrine) · `.c-stk` · `.c-more` · `.c-badge`.
`.c-st-dot` (`.go`): bolinha de **status que a pessoa marcou** no canto do avatar (pai `position: relative`): ao vivo = "cheguei", sequência = "tô indo". É o "trio agora": `Roger: "cheguei na praça" · Ana: "tô indo"`. Nunca GPS, nunca distância.

### Barras, XP, nível
`.c-bar > i` (grupo; `.a` ação, `.s` sozinho, `.f` sequência) · `.c-steps > i / i.s / i.nx` · `.c-xp > i + u`: barra listrada da ação **sem bolinha** (não é controle); o `<u>` tracejado é o que o treino de hoje pode render e vai até o fim quando passa do nível; ao lado, `›` e um `.c-lvl.sm` do próximo nível a 55% de opacidade · `.c-lvl` (`<small>Nível</small><b>7</b>`; `.sm` sem a palavra).
```html
<div class="c-row" style="gap: 8px"><div class="c-xp c-f1" role="img" aria-label="1.840 de 2.000 XP. A corrida de hoje pode somar 270"><i style="width: 92%"></i><u></u></div>›<div class="c-lvl sm" style="--s: 30px; opacity: .55"><b>8</b></div></div>
```

### Figurinhas e pódio de presença
`.c-fig` (padrão = sequência; `.g`, `.s`, `.a`; `.sm` 56; `.flat`; `.lock` vaga do álbum) + `.c-ft`. **`.c-fig.soon`** = quase ganha: a arte aparece meio transparente, borda tracejada e `<span class="c-pin">cadeado</span>` no canto. Sempre com o critério e "álbum 12/40".
`.c-pod` com três colunas (2º, 1º, 3º): avatar `.c-av.m` + `.c-badge` + nome + `.c-step.p2/.p1/.p3` (degraus de 90/108/76px que crescem com o texto; as fotos ficam em cima de cada degrau). `.c-step.me` (coluna do Yuri) leva a cor da ação e o nome "Você" em `.c-ta`. O número de treinos é o dado grande; a posição é só o selo. Embaixo: "Mais 1 treino e você empata com a Ana." + "Depois vêm Jú 8 · Duda 7 · Marcos 5".

### Lista, campo, chave
`.c-list` + `.c-li` + `.c-lico` (`.g`, `.a`, `.f`) + `.c-chev` · `.c-field` + `label.c-lbl` + `.c-in` · `.c-sw` / `.on` (`aria-pressed` + `aria-label`).

### Calendário
`.c-dayck` (`.g`, `.s`, `.hj`, `.fut`; **`.xs`** 18px pra widget pequeno), com `role="img"` e `aria-label`. `.c-day` quadrado do mês. `.c-legend` + `.c-dot` / `.c-dot.s`. No Preto e branco o sozinho é cinza listrado (`--c-solo-pat`), pra distinguir sem cor.

### Etiquetas, selo, ao vivo
`.c-tag` (neutra; modalidade é sempre neutra) · `.a` · `.sel` · `.g` · `.s` · `.f` · `.A` · **`.lock`** (Premium, contorno) · `.ov` (sobre foto) · `.c-live` · `.c-custom` "Personalizado" · `.c-custom.dot` "mudou agora" (só dentro de editor, com legenda).

### Barra inferior (copie; mova `class="on"` e `aria-current`)
```html
<nav class="c-nav" aria-label="Navegação principal">
  <a class="on" href="CPainel.dc.html" aria-current="page"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"></path></svg>Início</a>
  <a href="CGrupos.dc.html"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3"></circle><path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5"></path><circle cx="17" cy="9" r="2.5"></circle></svg>Grupos</a>
  <a class="go" href="CSala.dc.html" aria-label="Treinar"><span><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="5" r="2"></circle><path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3"></path></svg></span>Treinar</a>
  <a href="CDicas.dc.html"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z"></path></svg>Dicas</a>
  <a href="CPerfil.dc.html"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c1-4 4-6 8-6s7 2 8 6"></path></svg>Perfil</a>
</nav>
```
Último filho da raiz. **Um estado ativo só:** a aba da tela tem texto forte e o traço da escolha em cima. **Treinar não é aba:** é o botão de ação com forma própria (círculo elevado, ou pílula na barra no Simply e no Sóbrio), nunca marcado como ativo. Início e Treinar são fixos; as posições 2, 4 e 5 o usuário troca (Grupos, Dicas, Perfil, Agenda → CAgenda, Evolução → CEvolucao, Desafios → CDesafios, Atividades → CFeed). Ícones: Agenda = calendário, Evolução = gráfico subindo, Desafios = troféu, Atividades = lista. Telas de fluxo e de personalização não têm barra.

### Componentes de personalização
| Classe | Faz | Exemplo |
| --- | --- | --- |
| `.c-editbar` + `.c-cancel` | barra do modo edição: Cancelar · título · Salvar (`.c-btn.sm`, o único cheio da dobra) e `.c-seg` "Editar / Ver como fica" | CEditarPainel |
| `.c-grip` | alça de arrastar (44px, 6 pontos). `aria-label="Mover X. Arraste ou use as setas"` | |
| `.c-eye` / `.off` | olho mostrar/esconder, `aria-pressed` | |
| `.c-size` | tamanho: dois botões de 44px com ícone (meia largura / largura toda), `role="radio"`, `aria-label` "Pequeno, meia largura"/"Grande, largura toda"; o escolhido na cor da escolha | |
| `.c-w.edit` + `.c-wbar` + `.c-wprev` | widget em edição: borda tracejada, barra (alça, nome + `<small>` posição, tamanho, olho) e o conteúdo real sem clique. Dentro da prévia o botão cheio vira tingido sozinho | |
| `.c-wbar.sm` | a MESMA barra no widget pequeno, em duas linhas (alça + nome/posição; tamanho + olho) | |
| `.c-w.lift` | sendo arrastado: borda da escolha, sombra, sobe 12px e vai 6px pra direita, giro de 1,2° | |
| `.c-w.off` | escondido: só a barra, nome apagado, olho riscado, "Escondido · onde continua" | |
| `.c-slot` | espaço de soltar ("Solte aqui pra virar o 3º"), texto embaixo, fora da sombra | |
| `.c-gal` + `.c-gi` (`.in`, `.lock`) + `.c-gprev` + `.c-add` | galeria de widgets; `.lock` sempre diz o motivo e o atalho ("Precisa ligar a Saúde do celular · Ligar a Saúde") | |
| `.c-theme` (`.on`, `.lk`) > `.c-tprev.c-scope.t-*.a-*` (`.c-d` "Aa" + `.c-tbtn` + `.c-tcard`) | amostra de tema com a fonte, o raio, a forma do botão e as cores reais; `.lk` = ainda não liberado (abre a prévia, não aplica) | CPersonalizar |
| `.c-color.a-*` (`.duo`, `.on`) | bolinha de paleta 48px; `.duo` mostra ação + escolha (Clássico) | CPersonalizar |
| `.c-pick` | "Sua cor": anel arco-íris com conta-gotas, `aria-label="Escolher outra cor"` | CPersonalizar |
| `.c-fix` (`style="--pick: ..."`) > `i` + `.c-scope.t-*.a-livre` | antes/depois da correção da cor livre | CPersonalizar |
| `input.c-range` + `.c-ticks` | controle deslizante de verdade, com `label` | CTema |
| `.c-mini` (`.sm`) > `.c-scope.t-*` + `.c-sk` | celular em miniatura (150px). Desenhe com `.c-sk` e inclua um "Aa" na fonte do tema dentro de um cartão com `border-radius: var(--c-r)` | CPersonalizar |
| `.c-toast` | aviso de ajuste solto com Desfazer (some em 6 s), último da tela com `c-mta` | CWidgets |
| `.c-custom` / `.dot` | selo "Personalizado" na linha da área / bolinha "mudou agora" dentro do editor | |
| `.c-tip` | balão de primeira vez | CPainel |

### Fora do app (CWidgets)
`.c-wall` + `img` (fundo de tela do celular, foto escura; texto em cima `.c-onph`) · `.c-os` (`.s` quadrado, `.m` largo): widget do sistema com a superfície do tema · `.c-lockact`: Atividade ao Vivo / notificação contínua (sempre escura, como o sistema; `.c-mute` dentro já ajusta) · `.c-island`: Ilha Dinâmica · `.c-appic` (`.round` no Android) dentro de `.c-icopt` (`.on`, `+ .c-pin` cadeado ou ingresso) · marca do ícone: três bolinhas subindo num rastro (grupo, ação, texto), veja o SVG no CWidgets.

## Padrões de personalização (valem pra toda tela C)
1. **Prévia ao vivo sempre.** O card de prévia gruda no topo do CPersonalizar enquanto rola (mini de 150px com "Aa" e cartão de raio real). "Ver em tela cheia" e tocar num tema abrem o CTemaPrevia (o Início real naquele tema, deslizando entre os temas, com "Usar este" e "Voltar"). Mudança local mostra o próprio componente em tamanho real.
2. **Desfazer: um caminho só.** Ajuste solto (uma escolha: tema, paleta, ícone, atalho da barra) aplica na hora e mostra `.c-toast` "Ícone Escuro aplicado · Desfazer" por 6 s. Modo edição (Início, tela do treino, vitrine, cartão) usa só o `.c-undo` com contador; nada de aviso flutuante junto. Nunca modal de "Tem certeza?".
3. **Voltar ao padrão em todo lugar**, com seta circular, e com desfazer. Explique o que fica: "Treinos, grupos, figurinhas e temas ganhos não mudam."
4. **Marque o que mudou, sem enigma.** Linha de área personalizada leva `.c-custom` "Personalizado". A bolinha `.c-custom.dot` só existe dentro de um editor, com legenda ("A bolinha marca o que você mudou agora"). O ícone do cabeçalho não ganha bolinha.
5. **Esconder nunca apaga.** Widget escondido continua na lista, com o olho riscado e onde ele ainda existe.
6. **Arrastar tem alternativa** (setas do teclado; no toque longo, "Mover pra cima / pra baixo"). Tudo com `aria-label`, `aria-pressed` ou `role="radio"`.
7. **Personalizar é discreto.** No Início, só o ícone de paleta (e o balão uma vez). Dentro de uma tela, o atalho é um `.c-lk`.
8. **O grupo vê igual.** Só a Vitrine e o Cartão mudam o que os outros veem, e a prévia diz "Assim o grupo vê".
9. **Tema se ganha treinando, sem sorte.** Cada amostra diz de onde vem: "Grátis", "Ganho" (check), "Passe 12" (ingresso: trilha grátis do passe) ou "Premium" (cadeado). Tema bloqueado abre a prévia em tela cheia com "Sai no nível 12 do passe · Ver passe"; nunca caixa surpresa.

## Onde cada tela oferece personalização
| Tela C | Barra | Personalização oferecida (atalho) |
| --- | --- | --- |
| CPainel / CPainelClaro / CPainelNeon | Início | ícone de paleta no cabeçalho → CPersonalizar; tocar e segurar um widget → CEditarPainel |
| CComeco | Início | o mesmo esquema de widgets (padrão de quem começa: Treinar junto, Sua semana em minutos, Dica do dia), modo Leve |
| CEvolucao | Início | `.c-seg` semana/mês/ano; "Escolher números" |
| CFeed | Início | filtros salvos (chips) |
| CGrupos / CGrupo / CDesafios | Grupos | nada de tema; no CGrupo, "Avisos deste grupo" (chave) |
| CSala / CEntrar | não | modalidade lembrada; "Dados na tela" → CTelaTreino |
| CAoVivo | não | os dados escolhidos no CTelaTreino; ícone de ajuste no canto → CTelaTreino |
| CAcademia | não | cronômetro grande/compacto |
| CResumoTreino / CCartao | não | "Trocar modelo" → CCartaoEditor |
| CDica / CDicas / CReceita / CRotinas | Dicas | nada (o conteúdo é dos nutricionistas); tamanho do texto vale aqui |
| CPerfil | Perfil | Vitrine; "Editar vitrine" → CVitrine; "Personalizar o app" → CPersonalizar |
| CConfig | não | "Aparência e personalização" → CPersonalizar |
| CPasse | não | temas e figurinhas que saem em cada nível (trilha grátis e Premium) |
| CNotificacoes, CBoas, CCadastro, CPermissoes, CAgenda | não | nada; no CCadastro, último passo opcional "Escolha seu tema" (3 grátis em `.c-theme`) e "Pular" |

## Telas exclusivas do estilo C
| Tela | O que tem |
| --- | --- |
| **CPersonalizar** (pronta) | prévia ao vivo grudada no topo, 6 temas com origem, paleta do tema + Sua cor, "Claro de dia" (Simply até as 18h, segue o celular), link "Texto e densidade" → CTema, 7 partes do app, barra de baixo, voltar tudo ao padrão |
| **CTemaPrevia** | o Início real em tela cheia no tema tocado (deslize pros lados entre os 6), nome, origem e paletas embaixo; "Usar este" (`.c-btn`) e "Voltar"; tema bloqueado troca o botão por "Sai no nível 12 do passe · Ver passe" (`.c-btn.sec`) |
| **CTema** | tamanho do texto (`.c-range` com Padrão/Grande/Maior e uma frase que cresce), densidade (`.c-seg` Confortável/Compacto com duas `.c-mini.sm`), horário do "Claro de dia" |
| **CEditarPainel** (pronta) | o Início em modo edição |
| **CTelaTreino** | prévia do ao vivo em `.c-mini`; "Escolha de 3 a 6 dados" (`.c-opt` + `.c-ck` + `.c-grip`, contador "4 de 6"): Distância, Tempo, Ritmo agora, Ritmo médio, Meta do treino (km juntos), Quem tá com você, Horário, Batimentos (só com a Saúde do celular); layout Grande/Compacto; Mapa (`.c-sw`); **Voz a cada km**: `.c-seg` Ana / Roger / Sem voz, botão "Ouvir exemplo" (`.c-btn.sec.sm` com play) e volume (`.c-range`); frequência (a cada km / 500 m). Nunca "à frente/atrás" de alguém |
| **CJogo** | três `.c-opt` grandes: Zen, Leve, **Completo (padrão)**, cada um com `.c-mini` e a lista do que aparece; "Trocar não apaga nada: XP e figurinhas ficam guardados"; sons e vibração das conquistas (`.c-sw`). A troca de modo também abre como folha de baixo a partir do `.c-gi.lock` da galeria |
| **CVitrine** | prévia "Assim o grupo vê"; capa, moldura, 3 figurinhas em destaque (álbum 12/40), título, números visíveis, quem vê |
| **CCartaoEditor** | prévia 9:16; modelos (Foto do grupo, Mapa da rota, Números grandes, Neon); o que entra; foto; Postar / Mandar no grupo / Salvar |
| **CWidgets** (pronta) | "Na tela do celular": widgets, tela de bloqueio durante o treino, privacidade, ícone do app |
| **CPainelClaro** (pronta) | o mesmo Início em `t-simply a-grafite`, modo Leve |
| **CPainelNeon** | o mesmo Início em `t-neon a-limao`, modo Completo, `compacto`, ordem própria (Nível e XP no topo). Carregue Unbounded. Só o CTA brilha |
| **CPasse / CMissoes / CPremium / CResgate** | jogo da temporada (use RECOMPENSAS.md e passe.json). No C, os temas Sóbrio (nível 6) e Neon (nível 12) estão na trilha grátis e o Brasa (nível 20) na Premium |

## Modos de jogo
| | Zen | Leve | **Completo (padrão de apresentação)** |
| --- | --- | --- | --- |
| XP, nível, `.c-xptag`, `.c-lvl`, `.c-xp` | não | não | sim |
| Passe da temporada | não | sim (trilha e prêmios, sem XP na tela) | sim, com o rodapé no widget Nível e XP |
| Sequência do grupo | some do Início (o grupo continua contando) | sim | sim |
| Figurinhas (`.c-fig`, `.c-fig.soon`) | não | sim (prêmio do desafio) | sim |
| Pódio de presença (`.c-pod`) | não | não | sim, no widget Atividade do grupo |
| Desafio do grupo | aparece, sem prêmio | prêmio = figurinha | prêmio = +80 XP e figurinha |
| Dica do modo Completo | não | uma linha no Treinar junto: "No modo Completo, essa corrida valia +270 XP · Ver modos" | não |
| Fim do treino | "Treino feito. Boa, Yuri." | figurinha nova | +XP, nível e figurinha |
XP (igual ao Z e igual pra quem paga e quem não paga): treino feito +100, junto +50, desafio +80, semana fechada +40, confirmar presença +10. Nunca por km ou ritmo.

## Widgets do Início
| Widget | Pequeno (meia largura) | Grande (largura toda) |
| --- | --- | --- |
| Sequência | chama + número + 7 `.c-dayck.xs` + "Fecha hoje e vira 5 semanas" | foto, número, 7 dias com grupo/sozinho, legenda, figurinha da semana (`.c-fig.soon`) |
| Treinar junto | botão "Entrar" + "em 25 min" | treino de agora, trio agora, `.c-xptag` (Completo), CTA `.xl`, Entrar com QR, Treinar sozinho |
| Sua semana | treinos + km · tempo + barrinhas dos dias | 3 `.c-stat` |
| Próximo treino | dia, modalidade, "Eu vou" / "Não dá" neutros (ou `.c-conf`) | foto, quem vai, "Eu vou" / "Hoje não dá" neutros ou "Confirmado" + "Mudar" |
| Desafio | 3/4 + `.c-steps` + prêmio do modo | ícone, meta, segmentos com os dias, prêmio do modo |
| Dica do dia | título + autor + o aviso | `.c-card.inv` completo com o aviso |
| Atividade do grupo | último treino + "Boa!" | 2 treinos com "Boa!"/"Mandou" e quem mandou; **no Completo vira o pódio de presença** (as reações ficam no feed) |
| Nível e XP (só Completo) | `.c-lvl.sm` + `.c-xp` | selo, título, barra com o tracejado de hoje e o próximo nível, quanto cada coisa rende, rodapé do passe (nível e próximo prêmio grátis → CPasse) |
| Passe da temporada (Leve e Completo) | nível do passe + barra + próximo prêmio grátis | a trilha grátis e a Premium (cadeados), com os números do passe.json |
| Água | copos de hoje + "Marcar 1 copo" | copos do dia e da semana; sem meta imposta |
| Passos | passos de hoje | gráfico da semana; só com a Saúde do celular (senão `.c-gi.lock` "Ligar a Saúde") |
Padrão do Completo (CPainel): Sequência G, Treinar junto G, Nível e XP G, [Desafio P + Próximo treino P], Dica do dia G, Atividade do grupo G (pódio); Sua semana escondida. Padrão do Leve: Sequência, Treinar junto, Sua semana, Próximo treino, Desafio, Dica do dia, Atividade do grupo. Dois pequenos sempre lado a lado em `.c-wgrid`.

## Na tela do celular (widgets do sistema e ícone)
| Peça | iPhone | Android | Conteúdo |
| --- | --- | --- | --- |
| Sequência + próximo treino | médio | 4×2 | chama, semanas, 7 dias; próximo treino com botão "Entrar" |
| Passe | pequeno | 2×2 | nível do passe, barra, próximo prêmio grátis |
| Trio agora | pequeno | 2×2 | status que cada um marcou (cheguei / tô indo / e aí?) |
| Saúde do dia | pequeno | 2×2 | minutos se mexendo, passos, copos d'água; "Só você vê" |
| Durante o treino | Atividade ao Vivo na tela de bloqueio + Ilha Dinâmica | notificação contínua com Pausar / Finalizar | km juntos, tempo, ritmo, meta do grupo, quem está junto. **Nunca mapa nem localização.** Chave "Esconder nomes na tela de bloqueio" |
| Ícone | 5 dos temas: Petróleo, Simply, Preto e branco, Neon e Brasa (bloqueados com ingresso ou cadeado), **Escuro** e **Tingido** do iOS | **Temático** (redondo, tom do papel de parede) | marca: três bolinhas subindo num rastro |
Os widgets herdam o tema e a paleta do app. Trocar o ícone é ajuste solto: `.c-toast` com Desfazer.

## Tom de voz
Português carioca de grupo de WhatsApp, frases curtas, verbo na frente, número concreto. Na personalização, fale de controle e leveza:
| Boa | Ruim |
| --- | --- |
| Do seu jeito, Yuri | Configurações de personalização |
| Muda na hora, dá pra desfazer e o grupo vê tudo igual | As alterações serão aplicadas após reiniciar |
| Novo: deixa o app do seu jeito | Personalize seu app agora! |
| A gente ajusta o tom pra ficar legível | Cor inválida |
| Passe 12 · sai no nível 12 do passe | Desbloqueie já! |
| Escondido · o pódio e o feed continuam em Grupos | Widget removido |
| Voltar tudo ao padrão | Restaurar configurações de fábrica |
| Treinos, grupos, figurinhas e temas ganhos não mudam | Atenção: esta ação não pode ser desfeita |
| Ícone Escuro aplicado · Desfazer | Alteração salva com sucesso! |
| Fecha hoje e vira 5 semanas | Não perca sua sequência! |
| Mais 1 treino e você empata com a Ana | Você está em 3º lugar |
| Roger: "cheguei na praça" · Ana: "tô indo" | Roger está a 200 m de você |

## O que nunca fazer
- Hex de cor no inline (use `var(--c-...)`), fora as exceções do item 1 do "Como o tema funciona". Cor de ação ou escolha como texto: use a variante `-t`.
- Ação ou escolha no calendário, na chama ou em cor de pessoa. Grupo e sozinho com a mesma cor (no P&B a diferença é o listrado).
- Dois estados ativos na barra (Treinar nunca é aba ativa). Mais de um `.c-card.hi` por tela; mais de um `.c-btn` cheio por dobra (o segundo vira `.sec`; na prévia de edição ele já vira tingido).
- "Eu vou" pré-marcado sem o usuário ter confirmado. Dois "Boa!" em estados diferentes sem dizer qual já foi mandado.
- XP, nível ou pódio fora do Completo. Ranking por velocidade, km, carga ou peso. "À frente/atrás" no ao vivo. Localização fora da sessão (o trio agora é status marcado, não GPS).
- Tema ou prêmio por sorte, caixa surpresa ou contagem regressiva falsa. Premium com mais XP.
- Personalização sem prévia, sem desfazer ou sem "voltar ao padrão"; desfazer duplicado (aviso + contador); modal de confirmação pra desfazer; bolinha sem legenda.
- Texto abaixo dos mínimos; tamanho fixo em px que não cresce; `nowrap` em frase. Alvo de toque abaixo de 44px (barra inferior: 50px).
- Emoji, barra de status falsa, lorem ipsum, `filter: blur`, `backdrop-filter`, sombra animada, nome ou marca de outro app.
- Classe nova no `<helmet>` pro que c.css já tem; ajuste pontual vai em `style="..."` lendo variável.
- Culpa, cobrança, promessa de corpo, prescrição de dieta. Dica de alimentação sempre com "Orientação geral, não substitui consulta."

## Contraste e ferramentas (4,5:1 em tudo)
As 5 telas prontas passam em **67 combinações** cada (6 temas × todas as paletas, 6 "Sua cor" difíceis por tema, compacto com texto 112% e 125%). Mínimo geral 4,61. A cor livre passa em 216 cores varridas.
```
node tools/preview.js <Tela>.dc.html                         # PNG + issues
node tools/contraste.js <Tela>.dc.html                       # a tela como está
node tools/contraste.js <Tela>.dc.html --root "t-neon a-limao compacto"   # outra raiz, sem copiar arquivo
node tools/contraste.js <Tela>.dc.html --todos               # as 67 combinações
node tools/contraste.js --todos                              # folha de prova com todos os componentes de texto
node tools/contraste.js --livre                              # varredura da cor livre
node tools/temas.js <Tela>.dc.html [saida.png] [--v "t-simply a-energia" ...]  # a tela lado a lado em vários temas
```
O contraste.js compõe os fundos de verdade (degradês, fundos tingidos, cores oklch da cor livre, opacidade). Texto sobre foto (`.c-photo`, `.c-hero`, `.c-wall`) fica fora da conta: garanta o degradê escuro e texto `#FFFFFF`.

Números do passe nas telas C (nível 9, prêmio grátis no 10 = figurinha Madrugador, Sóbrio no 6, Neon no 12, Brasa no 20 Premium) são provisórios: RECOMPENSAS.md e passe.json não estavam na pasta tools quando estas telas foram feitas. Troque pelos de lá.
