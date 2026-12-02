# Dados do TB3 Move Junto: coleções, seletores e economia

Guia para quem constrói as telas. Leia junto com `docs/BRIEF-APP.md` (contrato do estado) e `docs/RECOMPENSAS.md` (regras).

## Regras de uso

As telas só fazem três coisas com os dados:

- **Ler** com os seletores de `src/lib/selectors.ts`. Todos são funções puras e não mudam nada.
- **Mudar** com as ações de `src/lib/economy.ts`, sempre dentro de `update(d => acao(d, ...))`.
- **Formatar** com os ajudantes de data e número. A economia os reexporta: `fmtKm`, `fmtRitmo`, `fmtTempo`, `fmtNum`, `fmtHoras`, `fmtReais`, `horaCurta`, `diaMesCurto` e `semanaDaTemporada`.

Regras que valem para toda tela:

- **Nunca calcule XP, nível ou prêmio na tela.** A economia é o único lugar com essas regras.
- **Nunca use `new Date()` para a data do app.** O relógio é `db.clock`, e os seletores já escondem o que está no futuro (posts, avisos, dicas, reações).
- **O estado é um objeto só (`DB`)**, salvo no aparelho. Cada conta (Yuri, Roger, Ana) tem o seu estado; o visitante tem o do aparelho. Quando o Supabase está configurado, o estado das contas fica na tabela `estados` (e o do visitante, na `viewer_state`). Veja "Contas".
- **Quem está com o celular é `db.meId`**, nunca o id `'yuri'` fixo. Nome, foto e gênero vêm de `db.people`; artigo e concordância, de `src/lib/pessoa.ts` (`oNome`, `doNome`, `proNome`, `g(p, 'sozinho', 'sozinha')`, `gEu(db, ...)`).

```ts
import { useDB, useMe } from '@/lib/store'
import * as S from '@/lib/selectors'
import { finishWorkout, rsvp, claimMissions, openReward } from '@/lib/economy'

const { db, update } = useDB()
const p = S.passe(db) // nível, barra, próximo prêmio grátis...

update((d) => {
  rsvp(d, 's-trio-1201', 'vou') // +10 "Eu vou"
})
```

Resultados das ações: as ações devolvem o que aconteceu.

- Exemplos: `{ xp, linhas, award: { subiu, niveis, premios, patente } }` e `{ ok:false, motivo }`.
- Para usar o resultado depois do `update`, guarde-o numa variável de fora:

```ts
let r
update((d) => {
  r = finishWorkout(d, {...})
})
```

## Personas e momentos

**`seedDB('yuri')`**, o padrão.

- Sábado, 28 nov 2026, 05h50, antes da corrida das 6h15. São exatamente os números do Anexo A:
  - 6.620 XP, passe nível 39 (110/190);
  - 39 prêmios grátis ganhos e 18 Premium alcançados;
  - álbum 12/16;
  - 26 treinos (18 em grupo), 11 em novembro, 41,8 km;
  - sequência do Trio em 4 semanas e desafio 3/4;
  - 5 missões prontas (+140);
  - presença do mês: Roger 13, Ana 12, Yuri 11, Jú 8, Duda 7 e Marcos 5.
- Na semana atual: segunda em grupo, quarta sozinho e quinta em grupo.

**`seedDB('iniciante')`**: o mesmo mundo dois dias depois.

- Segunda, 30 nov, 07h30, visto pelo **Léo**: 0 XP, nível 2 (os níveis 1 e 2 vêm de presente), sem treinos.
- Foi convidado pelo Roger para o Trio e para uma caminhada na quinta, às 19h.
- Está no modo Leve, com `settings.onboardingConcluido = false`. O fluxo de primeiro uso termina com `completeOnboarding(d, {...})`.

**`src/lib/demo.ts`**: momentos da história. Todos são feitos com as funções da economia.

| Momento | Quando | Estado |
|---|---|---|
| `antes` | sáb, 05h50 | o seed |
| `depois` | sáb, 06h50 | corrida de 5,0 km em 31:02 (ritmo 6:12) com Roger e Ana. +270 XP (100+50+80+40), nível 40 com 190/230, sequência em 5, desafio 4/4, missões prontas +150. A rotina passa pra semana 4 e o Yuri lê a carta 07 (abre às 06h50), que vira a Dica do dia |
| `domingo` | dom, 29 nov, 08h | "Resgatar tudo" (7.040, nível 41, Sol de Dezembro), encontro TB3 (+100), mega 2 (+150). Fica com 7.290 XP, nível 42 e patente Brilho do Calçadão. Pulseira retirada |
| `fim` | seg, 28 dez | 9.780 XP, nível 50 em 21 dez, ★1 em 26 dez (Turbo de presente pra Jú), 41 treinos, 29 em grupo, 3 encontros, sequência de 9 semanas, álbum 16/16 e patente Coração do Bonde. As 6 corridas de dezembro contam na rotina: "Da caminhada aos 5 km" chega à semana 6 (fase Correr mais) |

Funções do painel `/demo`:

- `applyMoment(draft, id)` vai para a frente ou volta. Para voltar, recomeça do mundo da conta e mantém o visual escolhido e a identidade das contas. Nas contas do Roger e da Ana, os passos rodam no mundo do Yuri e o estado volta trocado (veja "Contas").
- `setPremium(draft, on, plano?)` faz a compra simulada ou o estorno.
- `MOMENTS` traz título, quando, descrição e a rota que deve ser aberta; `momentosDe(db)` dá as descrições com os nomes do mundo da conta ("Yuri já chegou na praça" na conta do Roger).

Teste: `npm run check:economy` confere 99 números do Anexo A e das telas.

## Coleções do `DB` (src/lib/types.ts)

**Datas.** Toda data é uma string ISO com `-03:00`, como `2026-11-28T06:15:00-03:00`. Os dias são `YYYY-MM-DD`.

**Fotos.** Os caminhos são `/fotos/<arquivo>`. As principais:

| Quem | Foto |
|---|---|
| Yuri | `av4.jpg` |
| Roger | `av8.jpg` |
| Ana | `ana.jpg` |
| Jú | `av6.jpg` |
| Duda | `av5.jpg` |
| Marcos | `av9.jpg` |
| Lucas | `av10.jpg` |
| Bia | `av2.jpg` |
| Carla | `av3.jpg` |
| Léo | `av1.jpg` |

### Mundo

**`people`.** Os principais campos de cada pessoa:

- identificação: `id`, `nome`, `foto`, `cidade`, `bairro`, `bio`, `desde`;
- XP: `xp` (o da temporada) e `xpVida` (decide a patente);
- papel: `papel` vale `usuario`, `amigo`, `nutricionista` ou `pessoa`. Roger e Ana são `nutricionista`, com `crn`, e nunca conduzem treino;
- `amigo`: a pessoa está no círculo de quem usa o app;
- vitrine: `capa`, `titulo`, `moldura`, `figurinhasDestaque` (3), `numerosVitrine` (3), `vitrineExtras` e `quemVeVitrine`;
- `status`: o que a pessoa marcou, como `{texto:'cheguei na praça', tipo:'cheguei'}`. Nunca é GPS;
- outros: `metaSemana`, `modalidades`, `momento`, `deMolho`, `convidadoPor`.

**`groups`.** Os principais campos de cada grupo:

- `nome`, `descricao` e `criadorId` (só o criador personaliza);
- visual: `capa`, `cor`, `emblema`, `emblemaLabel`;
- `agenda` e `totalPessoas` (a Corrida da Praça tem 14);
- `metaSemanaMin`: a Caminhada com a Jú tem 120;
- `semanas`: uma linha por semana da temporada, com `status`, que vale `fechada`, `quebrou`, `aberta` ou `futura`, e com `escudos`;
- `recorde`, `selos` e `regras`.

Os três grupos do seed:

| Id | Nome | Sequência |
|---|---|---|
| `trio` | Trio das 6h | 4 semanas |
| `caminhada-ju` | Caminhada com a Jú | 2 semanas |
| `corrida-praca` | Corrida da Praça | 7 semanas. É um convite pendente do Marcos |

**`groupMembers`.** Campos: `grupoId`, `personId`, `papel` (`criador` ou `membro`), `status` (`ativo`, `convidado` ou `de-molho`) e `metaPessoal`. No Trio, as metas são 4 (Roger), 3 e 3, o que dá meta do app 4.

**`invites`.** Campos: `tipo` (`grupo` ou `treino`), `grupoId`, `sessionId`, `deId`, `paraId`, `em` e `status`. Os convites do seed:

- `inv-praca`: do Marcos, para a Corrida da Praça;
- `inv-academia-1dez`: da Ana, para a academia de terça, às 18h30.

**`sessions`.** São os treinos marcados ou ao vivo. Campos:

- `titulo`, `modalidade` e `tipo` (`treino`, `encontro` ou `aula-aberta`);
- `inicio`, `duracaoMin`, `placeId`, `localTexto` e `metaKm`;
- `codigo`: 6 dígitos;
- `status`: `agendada`, `aberta`, `ao-vivo`, `encerrada` ou `cancelada`;
- `responsavel`: `{nome, cref}` quando o treino é guiado;
- `repetir`, `quemVe`, `vozAviso` e `semana`.

Sessões de hoje e das próximas semanas no seed:

| Id | O que é |
|---|---|
| `s-trio-1128` | Corrida das 6h15, aberta pelo Roger, código **482615** |
| `s-marcos-1128` | Caminhada do Marcos, ao vivo desde 5h42, na Vila Olímpica, com Jú e Lucas |
| `s-trio-1201` | Academia de terça, 18h30 |
| `s-trio-1205` | Corrida do Trio de sábado, 5 dez (a quinta, 3 dez, não tem corrida do Trio: CGrupo e CAgenda) |
| `s-yuri-1203` | Caminhada do Yuri sozinho, quinta |
| `s-praca-1205` | Corrida da Praça |

**`sessionParticipants`.** Campos:

- `rsvp`: `vou`, `talvez`, `nao` ou `null`. **Nada vem pré-marcado.** A terça está `null` para o Yuri;
- `xpEuVou`: o +10 já foi ganho;
- `presente`, `entrouEm`, `status` e `statusTipo`.

**`activities`.** São os treinos de verdade. Campos:

- `personId`, `modalidade`, `inicio` e `duracaoMin`;
- `duracaoMin` é o tempo total do treino. "Em movimento" soma esse campo: novembro do Yuri dá 560 min, ou 9h20;
- números: `km`, `tempoSeg` (o ritmo é `tempoSeg / km`), `metros`, `voltas`, `passos`, `splits` (segundos por km), `subidaM` e `paradas`;
- `rota`: lista de `[lat, lng]` na Baixada (Praça do Pacificador etc.). É `null` na academia e na natação;
- grupo: `sessionId`, `grupoId`, `comIds` e `emGrupo`;
- local: `placeId` e `localTexto`;
- validação: `validado` e `motivo` (quando não valida, sem culpa, com o botão "Contestar"), `contestado`, `foraDeCasa` e `largada`;
- outros: `rotinaId`, `titulo`, `foto`, `nota` e `esforco`;
- `xp` (o que o treino rendeu) e `semana`.

**`posts`.** Campos:

- `tipo`: `treino`, `desafio`, `recado` (mural do grupo), `surpresa` ou `conquista`;
- `autorId` e `comIds`. Uma sessão em grupo tem um post só;
- `activityId`, `grupoId`, `titulo`, `texto`, `foto` e `xp`;
- `passe`: `{nivel, nome, liberou}`. Só aparece no post do dono e não sai no cartão;
- `escondido`: `{mapa, foto, numeros}`.

**`reactions`.** O "Boa!", que vale 0 XP. O `postId` pode ser o **id de um post** ou o **id de um treino**. O id do treino serve para o "Boa!" de pessoa para pessoa no CResumoTreino. Também guarda `texto`, por exemplo "Tamo junto, parceiro!".

**`comments`.** Campos: `postId`, `personId`, `em` e `texto`.

**`surprises`.** O treino surpresa do grupo. Campos: `avisoEm`, `ate` (23h59) e `registros` (foto, selfie e texto). O de sábado chega às 6h02.

### Conteúdo

**`tips`.** As dicas do Roger e da Ana. Campos:

- `titulo`, `texto`, `itens`, `extra`, `categoria` e `temas`;
- `formato`: `video`, `texto` ou `ele-disse`;
- `video`: `{titulo, duracao, foto}`;
- `eleDisse`: `{roger, ana}`;
- `aviso`: sempre "Orientação geral, não substitui consulta.";
- `carta`: o número da carta da coleção (07/24);
- `quiz`: `{pergunta, opcoes, correta}`;
- `publicadaEm`. A carta 07, "Bota proteína no prato", abre sáb às 06h50, depois da corrida;
- Dica do dia (`dicaDoDia`): a marcada com `destaqueDoDia` até a pessoa ler; depois, a carta mais nova publicada depois dela (a 07, a partir do momento `depois`);
- estado de quem usa: `lidaEm`, `salva`, `quizResposta`, `quizEm`, `destaqueDoDia` e `troca` (`{de, para}`).

**`recipes`.** As receitas. Campos:

- `porcoesPadrao` e `porcoes` (a escolha atual: 3 na omelete do Yuri);
- `trocas`: `{semLactose, vegetariana}`;
- `ingredientes`: com `qtd` para as porções padrão e `trocaSemLactose`;
- `passos`, com marcadores que `receitaEscalada()` preenche;
- `timers`, `porQue`, `extra`, `revisadaEm`, `aviso`, `fizeramIds`, `salva` e `feitaEm`. A omelete de forno não vem salva (CReceita: "Salvar"); o Yuri tem 7 dicas e receitas salvas (CPerfil).

**`routines`.** As rotinas guiadas. Toda rotina tem `responsavel` com CREF. Campos:

- `fases`, `treinos` (blocos de corre e anda), `quemFaz`, `novo`, `missao` e `aviso`;
- `progresso`: `{semanaAtual, feitos}`. Só existe na rotina de quem usa:
  - Yuri: "Da caminhada aos 5 km", semana 3, 2 de 3 feitos (os treinos estão escritos da semana 3 à 8; a história leva até a semana 6 no `fim`);
  - Léo: "Caminhada do zero", semana 1;
- `dias`.

**`events`.** A agenda TB3. Campos:

- `tipo`: `encontro`, `aula-aberta`, `aulao`, `roda` ou `xp-dobro`;
- `inicio`, `fim`, `placeId`, `localTexto` e `cidade`;
- `responsavel`: o CREF de quem conduz;
- `anfitrioes`: Roger e Ana, que nunca conduzem;
- `profissionalId`, `xp`, `vagas` e `inscritosIds`;
- `retirada`: a tenda das 6h30 às 9h30;
- `checkinEm`.

Eventos principais:

| Id | O que é |
|---|---|
| `encontro-29nov` | Domingo, 7h, em Nova Iguaçu |
| `aula-carla-5dez` | Aula aberta de natação |
| `aula-thiago-1dez` | Aula aberta de corrida |
| `roda-dez` | Roda de conversa com Roger e Ana |
| `xp-dobro-dez` | Fim de semana em dobro, 12 e 13 dez |
| `aulao-3jan` | Aulão de Ano Novo |

**`places`.** Campos: `tipo` (`praca`, `piscina`, `academia`, `retirada`, `parque` ou `pista`), `pos` (`[lat, lng]`), `listaTB3` (na lista, o treino conta), `guardaVidas`, `piscinaM`, `parceiro` e `horarios`. Os lugares do seed:

- Praça do Pacificador;
- Academia do bairro;
- Clube Raia Mansa: 25 m, com guarda-vidas;
- Vila Olímpica;
- praça em Nova Iguaçu;
- Arena Esportes: ponto de retirada.

**`professionals`.** Os profissionais têm selo "Registro verificado" (**nunca "homologado"**). Campos:

- `registro`, como `'CREF1 012345-G'`;
- `especialidades`, `publicoTags`, `horarios`, `horariosAula` (com `lotada`) e `aulaAberta`;
- `aceitaVale`;
- `preco`: é `null` para nutricionista, que não tem preço nem cupom;
- `nota`, `avaliacoesLista`, `mensagem` (o texto do WhatsApp) e `salvo`.

Os profissionais do seed:

| Nome | Atividade | Registro |
|---|---|---|
| Thiago Moura | personal e corrida | CREF1 034567-G |
| Carla Duarte | natação | CREF1 012345-G |
| Patrícia Rocha | nutrição | CRN-4 21100417 |
| Fábio Nunes | corrida | CREF1 045678-G |
| Renata Lima | personal | CREF1 056789-G |
| Luciana Prado | fisioterapia | CREFITO-2 |

Roger e Ana não estão nesta lista.

**`challenges`.** Campos:

- `tipo`: `treinos-semana`, `minutos`, `km` ou `dias-sem-faltar`;
- `meta` e `porPessoa`;
- `modalidades`: `null` quer dizer todas;
- `participantes`, `inicio`, `fim`, `criadoPor` (`app` ou id) e `metaDoApp`;
- `premio`: `{xp, selo}`. Só o desafio semanal dá XP (+80);
- `estado` e `semana`;
- `base`: o progresso que não vem de treinos do seed.

Desafios principais:

| Id | O que é | Progresso no seed |
|---|---|---|
| `des-trio-s8` | 4 treinos na semana | 3/3/3 |
| `des-trio-km-nov` | 120 km | Roger 48, Ana 22,2, Yuri 41,8 = 112 |
| `des-cj-nov` | 600 min | 540 |

### Catálogos

Os catálogos são fixos:

- `seasons`: a T1 Largada vai de 5 out a 27 dez 2026 e tem eventos em dobro em 7 e 8 nov e em 12 e 13 dez. A T2 Verão na Baixada vai de 4 jan a 28 mar 2027;
- `passLevels`: os 50 níveis do `passe.json`. Cada prêmio tem `tipo`, `rotulo`, `trava`, `digital` e `refs`, que dizem o que o prêmio entrega;
- `stickers`: `f01` a `f16` são o Álbum da T1 e `o01` a `o10` são o Álbum Ouro. Cada uma tem nível, cor e ícone;
- `themes`: cada tema tem `origem` (`gratis`, `passe` ou `premium`) e `nivel`. Sóbrio sai no 10, Neon no 30, Brasa no 20 (Premium) e Noite Dourada no 40 (Premium);
- `palettes`: as do tema, as da trilha e "Sua cor". As da trilha são aplicadas com `paleta: 'livre'` + `cor`: Sol das 6h no 9, Maré no 22, Noite na Praça no 36 e Fim de Ano no 44. Ouro Velho é Premium, no nível 10;
- `icons`: inclui Escuro, Tingido e Temático do sistema. Chama sai no 34, Largada no 48 e Dourado é Premium;
- `titles` e `frames`: títulos e molduras;
- `homeWidgets` e `homeLayouts`: o padrão do Início por modo (`completo`, `leve`, `zen`, `comeco`);
- `cardTemplates`: Foto do grupo, Mapa da rota, Números grandes, Figurinha e Neon;
- `cardBackgrounds` e `cardStickers`;
- `patentes`: de Primeiro Passo a Hall da Fama TB3;
- `xpRules`: a tabela "Quanto vale cada coisa".

### Estado de quem usa o app

**`xpEvents`.** É o histórico do XP: `em`, `tipo`, `xp`, `label`, `ref`, `semana`, `foraDoTeto` e `cortado`.

- O Yuri tem os eventos de 5 out a 27 nov. Eles reproduzem semana a semana a tabela "Como o Yuri chegou a 6.620".
- Os tipos de XP são estes:

| Grupo | Tipos |
|---|---|
| treino | `treino`, `junto`, `eu-vou` |
| grupo e encontro | `semana`, `desafio`, `encontro`, `surpresa`, `grupo-inteiro` |
| em casa e dicas | `em-casa`, `quiz`, `receita` |
| convites e parceiros | `convite`, `parceiro`, `conta-nova` |
| missões | `missao`, `mega` |
| dobros e recuperação | `largada`, `turbo`, `evento`, `folego`, `reforco` |

**`rewards`.** É um registro por prêmio do passe e por faixa: `g15` é o grátis do nível 15 e `p15` é o Premium. Campos:

- `nivel`, `faixa`, `nome`, `tipo`, `rotulo`, `marco`, `digital`, `trava` e `travaTreinos`;
- `estado` (tabela abaixo);
- `itens`: o Kit Reta Final abre em 2 (turbo e medalha);
- `couponId`, `retirarAPartirDe`, `ativoAte` e `refs`.

| Estado | Significado na tela |
|---|---|
| `bloqueado` | nível ainda não alcançado ("faltam X XP") |
| `alcancado` | **Premium sem Premium**: arte inteira, cadeado pequeno, "Alcançado · disponível no Premium" |
| `pronto` | pronto pra abrir (abre com `openReward`) |
| `ganho` | aberto e guardado |
| `guardado` / `ativo` / `usado` | turbo ou escudo |
| `retirar` / `retirado` | físico (pulseira, boné). `retirarAPartirDe` vale para o Premium: 8º dia depois da compra |
| `escolher` / `cupom` | aula aberta: falta escolher a turma / turma escolhida, cupom gerado |
| `ativar` / `ativado` | semana ou mês na academia parceira |

Estados do Yuri no seed:

- os grátis de 1 a 39 estão abertos, menos os casos abaixo;
- `g15` (pulseira) está em `retirar`, com o cupom `TB3-4HXN`;
- `g25` (aula aberta) está em `escolher`;
- `g35` (academia) está em `ativar`;
- `g5` e `g20` (turbos) estão em `usado`;
- `g12` e `g28` (escudos) estão em `guardado`;
- os 18 Premium até o 39 estão em `alcancado`.

**`missions`.** Campos:

- `tipo`: `dia`, `semana` ou `mega`;
- `titulo`, `detalhe`, `xp`, `meta` e `progresso`;
- `estado`: `futura`, `aberta`, `pronta`, `resgatada` ou `expirada`;
- `regra`: o que faz a missão andar sozinha;
- `semana`, `dia`, `abreSemana` e `rotativa`.

As missões do Yuri no seed:

- **prontas:** as do dia de seg, qua e qui (+30), "Bata sua meta" (+80) e "Treine junto 2 vezes" (+30);
- **abertas:** a do dia de sábado, a rotativa (+20), a mega 2 e a mega 4.

**`userStickers`** registra as figurinhas que a pessoa tem. **`notifications`** são os avisos:

- tipos: `surpresa`, `sessao`, `convite-treino`, `convite-grupo`, `desafio`, `passe`, `encontro`, `conquista`, `dica`, `reacao`, `patente` e `sistema`;
- campos: `lido`, `respondido`, `href`, `xp` e `refs`.

**`coupons`** são os cupons com QR e código de 8 caracteres:

- O primeiro cupom gerado é o **TB3-7K2Q**. Pode ser o da aula aberta ou o do Vale Profissional, o que vier primeiro.
- A pulseira usa **TB3-4HXN**.
- Campos: `tipo` (`retirada`, `aula-aberta`, `vale` ou `academia`), `qr`, `validoAte` (12 meses), `usado`, `eventId`, `profissionalId` e `valor`.

As outras coleções desta parte:

- **`purchases`** é o Premium simulado: `plano`, `preco`, `valeAte`, `renova`, `status`, `fisicosAPartirDe` e `liberados`.
- **`inventory`** guarda turbos, escudos, `turboAtivoAte`, turbos de presente dados, medalhas, títulos, molduras, temas, paletas, ícones, adesivos, cartões e estrelas.
- **`health`** é a saúde do dia, que só a pessoa vê: passos, minutos e copos por dia.
- **`meta`** guarda a versão do seed, a persona, o contador de ids e cupons, o momento da demo e `aoVivoHoje` (1.284).

### `settings`

O contrato da tela continua igual. A estes campos se somam:

- **Início e navegação:**
  - `inicio`: a ordem, o tamanho (P ou G) e o que está visível (`HomeSlot[]`);
  - `barra`: as posições 2, 4 e 5 da barra de baixo.
- **Treino:**
  - `telaTreino`: de 3 a 6 dados, layout, mapa, voz (Ana, Roger ou nenhuma), volume, frequência e avisar XP. O Yuri usa 4: distância, tempo, ritmo agora e quem tá com você (CPersonalizar e CAoVivo; o XP rolando aparece pelo avisar XP). O CEntrar escreve "5 dados" e o CTelaTreino conta o XP rolando como dado;
  - `cronometro`: circular ou grande.
- **Avisos:** `notificacoes` tem um campo por tipo, o horário de silêncio, o número no ícone e os atalhos.
- **Privacidade e consentimentos (LGPD):** `privacidade` guarda quem vê, as pontas da rota, o mapa no cartão, o nível, o status, o Mural, os nomes na tela de bloqueio, a saúde no XP, a localização, a câmera, os avisos do grupo e a saúde do celular.
- **Jogo:**
  - `sons`, `vibracao` e `mostrarNoPodio`;
  - `onboardingConcluido` e `dicaPersonalizarVista` (o balão do Início);
  - `metaSemana` e `metaSemanaProxima` (a mudança vale na segunda seguinte).
- **Conteúdo e lembranças:**
  - `cartao`: modelo, dados, fundo, marca, adesivos e foto;
  - `dicas`: de quem, temas, formato e quando;
  - `feed`: filtro, filtros salvos, o que mostrar e silenciados;
  - `modalidadeLembrada`, `lembreteRotina` e `paletaPasse`.
- **Aparelho e Premium:**
  - `pouparBateria` e `poucoDado`;
  - `premiumAgoraNao` (depois de 2, a faixa Premium encolhe) e `avisosPremiumMostrados` (no máximo 2 por temporada);
  - `gruposFixados` e `avisosPorGrupo`.

Os ajustes de tela simples (tema, chaves, ordem do Início) as telas mudam direto em `d.settings`, dentro de `update`.

## Seletores (src/lib/selectors.ts)

### Básico e grupos

| Seletor | Para quê |
|---|---|
| `me(db)`, `pessoa(db,id)`, `pessoas(db,ids)`, `juntarNomes(db,ids)` | pessoas; "Roger, Ana e você" |
| `hoje(db)`, `temporadaAgora(db)` | dia da simulação; semana 8 de 12, dia 55, faltam 29 dias |
| `modo`, `mostraXP`, `mostraJogo`, `mostraPodio` | o que o modo de jogo deixa aparecer |
| `meusGrupos`, `grupoPrincipal`, `grupo`, `membros` | grupos (fixados primeiro) |
| `convitesPendentes(db)` | convites de grupo e de treino pra responder |
| `sequencia(db, grupoId)` | `{semanas, recorde, fechaHoje, vira, bateRecorde, historico}` |
| `metaSemanaGrupo(db, grupoId)` | meta coletiva de minutos (90 de 120) |
| `desafioDaSemana(db, grupoId)` | meta do app, `meus`, `porPessoa`, `faltam`, os dias (grupo ou sozinho), `fechou` |
| `desafiosAtivos`, `desafiosConcluidos` | listas de desafios (2 ativos e 5 concluídos no Trio) |

### Treinos e presença

| Seletor | Para quê |
|---|---|
| `treinosDe(db, id?, de?, ate?)`, `ultimosTreinos`, `treino(db,id)`, `ultimoTreino` | treinos validados (com sessão, grupo, companhia e ritmo) |
| `treinosDaSessao(db, sessionId)` | quem treinou junto e o ritmo de cada um (só o grupo vê) |
| `presencaMes(db, ids?)`, `podio(db, grupoId?)` | presença do mês, top 3, "Depois vêm..." e "Mais 1 treino e você empata com a Ana." |
| `semanaAtual(db)` | os 7 dias com `grupo`, `sozinho`, `hoje`, `futuro` ou `nada` |
| `resumoSemana`, `metaPessoal` | semana (treinos, km, minutos); meta 3/3 e 7 de 8 semanas batidas |
| `resumoMes(db)` | CEvolucao: 11 treinos, 9 em grupo, 41,8 km, 560 min, semanas, calendário, modalidades, com quem, horário favorito |
| `recordes(db)` | 7,2 km, 5:48/km, 4 semanas |
| `resumoTemporada(db)` | 26 treinos, 18 em grupo, 8 sozinho, 69%, encontros, fora de casa |

### Hoje, agenda e social

| Seletor | Para quê |
|---|---|
| `treinoDeAgora(db)` | "Corrida das 6h15 em 25 min" (`SessaoInfo` com participantes, `eu`, `quando`) |
| `proximoTreino(db)` | "Academia · Terça, 18h30" |
| `proximasSessoes(db)`, `sessao(db,id)` | agenda de sessões |
| `trioAgora(db)` | Roger: “cheguei na praça” · Ana: “tô indo” |
| `sessoesAbertas(db)` | sessões de amigos abertas agora, só com o lugar marcado |
| `agendaDias(db)`, `eventosProximos(db, tipo?)` | CAgenda (dias com pontinho) e eventos TB3 |
| `feed(db, filtro?)` | CFeed: itens com autor, quem foi, treino, grupo, reações, número de comentários |
| `reacoes(db, postOuTreinoId)`, `comentarios(db, postId)` | "Ana e Jú mandaram boa", se eu já mandei |
| `quemTreinouSemana(db)`, `atividadeDoGrupo(db)`, `mural(db, grupoId)` | 14 treinos somados; Atividade do grupo no Leve; recados |
| `avisos(db)`, `avisosNaoLidos(db)` | avisos em `agora`, `responder`, `semana` e `antes`; o número do sino (3) |
| `surpresaAberta(db)` | o treino surpresa aberto e quem já registrou |

### Passe, missões e figurinhas

| Seletor | Para quê |
|---|---|
| `passe(db)` | tudo do passe: nível, progresso, próximo grátis, próximo marco, projeção, ganhos, alcançados, esperando, prontos, Premium |
| `trilha(db)`, `trilhaExtra(db)` | os 50 níveis com o grátis e o Premium; as estrelas |
| `esperandoPorVoce`, `prontosPraAbrir`, `premio(db,id)` | prêmios de verdade, prontos pra abrir, detalhe com cupom e trava (6/6 treinos) |
| `jaTeria(db)`, `premiumFuturos(db)` | "No Premium você já teria 18 prêmios: pulseira dourada, boné, 1 mês na academia e mais 15"; os 5 que ainda vêm |
| `estrelasDosMarcos(db)` | 7 de 10 estrelas, a 8ª no 40 |
| `missoes(db)` | `prontas`, `xpProntas` (+140), `abertas`, `futuras` |
| `album(db,'T1'\|'ouro')`, `figurinha(db,id)` | 12/16, a próxima (Sol de Dezembro no 41) e quanto falta |

### Perfil, personalização e conteúdo

| Seletor | Para quê |
|---|---|
| `patente(db)`, `vitrine(db, id?)` | patente só pelo nome; números e figurinhas da vitrine já calculados |
| `temasDisponiveis`, `paletasDoTema`, `iconesDisponiveis`, `titulosDisponiveis`, `moldurasDisponiveis`, `fundosDoCartao`, `adesivosDoCartao` | catálogo com `estado` (veja abaixo) |
| `inicio(db)`, `galeriaWidgets(db)`, `widgetVisivel` | widgets do Início (com `vale` pelo modo) e galeria (`travado` sem a Saúde) |
| `dicas`, `dicaDoDia`, `dicasNovasHoje`, `dicasPraVoce`, `habitoDicas` | dicas, "2 novas hoje", 5 dias seguidos lendo, quizzes 0 de 3, receitas 0 de 2 |
| `receitaEscalada(db, id, porcoes?)`, `minhaRotina(db)` | ingredientes e passos com porções e trocas; rotina atual, fase e próximo treino |
| `profissionais(db, filtros)`, `cupons(db)`, `saudeHoje(db)` | diretório, cupons ativos, saúde do dia |

O `estado` dos catálogos vale `em-uso`, `ganho`, `gratis`, `alcancado` (Premium sem Premium), `premium` ou `bloqueado`.

### Ao vivo e fechamentos

| Seletor | Para quê |
|---|---|
| `aoVivo(db, sessionId, segundos)` | simulação da CAoVivo: rota, posição de cada um (só na sessão), km, ritmo, meta, faltam, XP garantido e XP no fim |
| `retrospectiva(db)` | CRetro: treinos do mês, dupla, horário favorito, sequência, figurinhas do mês, patente nova, nível |
| `fimDaTemporada(db)` | CPasseFim: números, nível 50 em, estrelas, o que fica pra sempre, T2 |
| `planoComeco(db)` | CComeco: caminhadas da semana, minutos, rotina, prêmios ganhos, pulseira em treinos, convite |

## Economia (src/lib/economy.ts)

### Leitura

Estas funções só leem, e os seletores reexportam várias delas:

- **Nível e patente:**
  - `levelForXP(xp)` e `levelProgress(xp)`. O progresso traz `{nivel, inicio, fim, feito, total, faltam, pct, estrelas}`;
  - `previewGanho(xp, ganho)`: o tracejado do que hoje rende;
  - `patenteForXP(xp)`.
- **Prêmios e marcos:**
  - `nextFreePrize(db)`: o próximo **grátis**. É o único que aparece no Início e nos widgets;
  - `nextMilestone(db)`.
- **Ritmo e projeção:**
  - `projecaoFim(db)`: "fecha por volta de 21 dez";
  - `mediaSemanal(db)`: 755;
  - `treinosParaXP(db, xp)`: "faltam uns 10 treinos", no modo Leve.
- **Previsão do treino:** `previsaoXP(db, sessionId?, sozinho?)` traz `{total, linhas, garantido, noFim, fechaDesafio, fechaSemana, sobeNivel}`. A corrida das 6h15 dá 270; sozinho, 100.
- **Validação:** `validarTreino(db, {...})` devolve o motivo quando o treino não valida.
- **Outras leituras:**
  - `temPremium(db)` e `progressoDesafio(db, ch)`;
  - `metaDoApp(db, grupoId)`: a mediana + 1, entre 3 e 5;
  - `treinosForaDeCasa(db)`.

### Ações

Todas as ações recebem o `draft`. As regras são as do RECOMPENSAS, seções 3 a 6.

**Base de todo XP**

- `awardXP(d, {tipo, xp, label, ref?, semDobro?, foraDoTeto?, personId?})` é a base. Ela:
  - registra o `xpEvent`;
  - respeita o **teto de 350 por dia**. Ficam fora dele o encontro, a semana fechada, o desafio, as missões e a parte dobrada;
  - dobra treino e junto com turbo ativo ou no fim de semana em dobro (o máximo é o dobro);
  - sobe o nível e libera os prêmios. O grátis fica `pronto`; o Premium fica `alcancado` sem Premium ou `pronto` com Premium;
  - cria os avisos de nível e de patente.

**Treinar**

- `finishWorkout(d, {modalidade, sessionId?, duracaoMin, km?, tempoSeg?, ...})` faz todo o fechamento do treino:
  - valida pela regra da modalidade;
  - soma +100 de treino, +50 de junto, Largada (os 6 primeiros em dobro), conta nova, fôlego ou reforço;
  - soma +80 de desafio e +40 de sequência quando fecha o desafio da semana;
  - atualiza missões, rotina e feed, e avança o relógio.
- `contestWorkout(d, activityId)` contesta um treino que não validou.

**Prêmios**

- `openReward(d, id)`: um item por vez (kit 1 de 2). `openAllRewards(d, faixa?)` abre todos.
- `redeemReward(d, id, {eventId?, placeId?})`: aula aberta (cupom TB3-7K2Q), academia (ativa 7 dias, ou 30 no Premium) e físico (vale de retirada).
- `markPickedUp(d, id)`: retirada com documento.
- `activateTurbo(d)`, `giftTurbo(d, paraId)` e `useShield(d, grupoId)`. O escudo vale 1 por grupo a cada 4 semanas e protege só a parte de quem usa.

**Premium**

- `buyPremium(d, 'passe'|'anual'|'digital')` libera retroativo:
  - 18 prêmios: 15 digitais prontos, 2 físicos a partir do 8º dia e 1 serviço para ativar;
  - o Vale de R$ 30 na 1ª compra do Passe ou do Anual;
  - o XP não muda.
- `cancelPremium(d)`: estorno.
- `premiumAgoraNao(d)`.

**Outras fontes de XP**

- `rsvp(d, sessionId, 'vou'|'talvez'|'nao')`: +10 no "Eu vou", até 1 por dia e 3 por semana, só em treino de grupo.
- `surpriseWorkout(d, {grupoId, foto})`: +30 fixo, sem dobro, até 23h59, nunca entre 22h e 6h.
- `checkInEncontro(d, eventId)`: +100.
- `answerQuiz(d, tipId, opcao)`: +10 acertando ou não, 1 por dia e 3 por semana.
- `recipeDone(d, recipeId)`: +15 com foto do prato, 1 por dia e 2 por semana.

**Missões e semana**

- `claimMissions(d, ids?)`: "Resgatar tudo".
- `completeStretch(d)` e `atualizarMissoes(d)`.
- `gerarMissoes(d)` e `syncTempo(d)`. As ações já chamam essas duas.
- `closeWeek(d, semana?)`: o domingo às 23h59.
  - Resgata sozinho as missões prontas.
  - Fecha ou quebra a sequência: com todo mundo em 2 treinos ou mais, ou com escudo; na Caminhada com a Jú, também pela meta de minutos.
  - Dá +40 (1 por semana) e +30 de "Grupo inteiro", e cria o desafio da semana seguinte.
- `setWeeklyGoal(d, dias)`: vale a partir da próxima segunda.

**Sem XP (carinho não é moeda)**

- Social: `sendBoa(d, postOuTreinoId, texto?)`, `addComment`, `markNotificationsRead` e `setPresenceStatus(d, texto, tipo)`.
- Treinos e grupos:
  - `createSession` (CAgenda), `openSession` (sala com QR e código), `joinSession(d, codigoOuId)` e `startSession`;
  - `answerInvite(d, inviteId, aceitar)`, `createGroup`, `createChallenge` (só selo no mural, sem XP) e `postToWall`.
- Conteúdo e primeiro uso: `readTip`, `addWater` e `completeOnboarding(d, {...})`.

## Contas: Yuri, Roger e Ana

Cada sócio tem o seu acesso (tela `/acesso`, usuário e senha de teste) e vê o app completo com **ele no centro**.
Quem não tem conta usa "Só olhar, sem conta" (visitante): o mundo do Yuri salvo só no aparelho, como sempre foi.
Sem sessão, qualquer rota leva para `/acesso?volta=<rota>` (`src/components/Portao.tsx`); a sessão fica no aparelho
até "Sair" (`/config` ou `/demo`).

**O mundo de cada conta** (`src/data/mundo.ts`):

- `mundoDe(conta, persona)`: na persona ativa (`'yuri'`), é o seed do Yuri com os **papéis trocados** entre o Yuri e a conta (`trocar(db, 'yuri', conta)`) no estado inteiro: ids em valores e em chaves (`db.meId` vira a conta), ids compostos (`post-a-yuri-1125` ↔ `post-a-ana-1125`), selfies. O Roger da conta do Roger tem os 6.620 XP, o histórico, os prêmios, as missões e os ajustes; o Yuri vira o colega do Trio no lugar dele (8.240 XP, "cheguei na praça").
- **Identidade segue a pessoa real** (o id): `nome`, `sobrenome`, `apelido`, `foto`, `capa`, `bio`, `bairro`, `cidade`, `nascimento`, `crn`, `socio`, `genero` e o `papel` de nutricionista. O resto da `Person` (xp, modalidades, meta, vitrine, status...) é atividade e segue o papel.
- Dados básicos das três contas no seed: nome, foto, capa, bio, bairro, cidade, modalidades, meta e nascimento (Yuri 14/03/1996, Roger 21/08/1989, Ana 09/05/1992: todos 18+); Roger e Ana com CRN, sócios e nutricionistas que treinam como colegas.
- **Nome editado nos textos.** Os textos livres do estado que citam uma conta pelo nome (avisos, posts, recados, legendas, comentários) passam a usar o nome atual quando ele muda (`renomearNosTextos`): ao aplicar o perfil de um colega, ao salvar o próprio perfil, ao montar um mundo (`preservarIdentidades`) e depois dos passos de um momento (`nomesAtuaisNosTextos`). Não mexe em ids, caminhos de foto nem no que a pessoa escreveu no perfil (bio, bairro). Os textos fixos das telas usam os ajudantes de `src/lib/pessoa.ts` (`nomesNutris`, `semNutris`, `doUmNutri`...). Nos textos, o nome de uma pessoa é sempre o `nome` do perfil (`nomeCurto`); o apelido ("Como te chamam") fica pro "Fala, ..." de quem está com o celular.
- O que é do Roger e da Ana **como nutricionistas** não troca: autores de dicas e receitas, `eleDisse`, voz do treino (`settings.telaTreino.voz`, `session.vozAviso`), `settings.dicas.deQuem`, anfitriões dos eventos.
- Os textos do seed que citam os dois trocam os nomes com artigo e contração (`trocarNomes`: "do Yuri" ↔ "da Ana", "o Yuri" ↔ "a Ana", "pro" ↔ "pra", "ao" ↔ "à"). Os casos que pedem concordância ficam em `SOB_MEDIDA` ("Caminhada sozinho/sozinha", "Tamo junto, parceiro/parceira!", "Mega 2 · domingo, 7h, com o Roger"). O conteúdo que fala com quem lê concorda com quem está com o celular (`ajustarLeitor`: "você chega cansado/cansada").
- `papel`: `'nutricionista'` para quem tem CRN (mesmo com o celular na mão), `'usuario'` só para `db.meId`, `'amigo'` para quem era usuário (`normalizarPapeis`).
- `trocar` é a própria inversa. Os momentos do `/demo` levam o estado da conta ao mundo do Yuri, rodam os passos de `momentos.ts` e voltam (`noMundoDoYuri`); `momentosDe(db)` dá as descrições com os nomes do mundo da conta.
- A persona `'iniciante'` (Léo) é o mesmo mundo do Léo em todas as contas, com o estado separado por conta.
- `db.meta.conta` diz a conta (ausente no visitante).

**Perfis.** O perfil público de cada conta (`Perfil`: nome, sobrenome, apelido, foto, capa, bio, bairro, cidade, gênero)
vai sozinho para os colegas: `persist` publica quando a identidade de quem está com o celular muda (no aparelho em
`tb3-perfis` e, com Supabase, pela função `salvar_perfil`). Ao abrir e ao voltar o foco pro app (no máximo a cada 15 s),
o store lê os perfis e aplica nos colegas (`aplicarPerfis`). "Recomeçar", trocar de momento e de persona mantêm a
identidade das contas (`preservarIdentidades`). Trocar de momento mantém também o perfil editado e a personalização de
quem está com o celular (`preservarPerfil(..., 'momento')`: modalidades, meta e meta da próxima semana, quem vê a
vitrine, privacidade, números e extras da vitrine, título, moldura e figurinhas quando já são da pessoa naquele
momento, tela de treino, cronômetro, avisos, sons, dicas, feed, lembrete, resumo do treino); "Recomeçar" mantém só o
perfil (`'reiniciar'`: modalidades, meta, quem vê a vitrine e privacidade) e volta o visual ao começo.
Num mundo recém-montado (nada salvo no aparelho), o perfil que a própria conta publicou também vale pra ela.

**Senhas.** Nunca em texto no repositório. `scripts/gen-contas.mjs` lê as senhas de variáveis de ambiente e grava só
hashes: PBKDF2-SHA256 com sal por conta em `src/data/contas.ts` (o app confere no aparelho, com `crypto.subtle`, quando
não há Supabase; fora de contexto seguro, como `http://<ip>:3000`, com `src/lib/pbkdf2.ts`, em JavaScript) e bcrypt
(pgcrypto) em `supabase/contas.bcrypt.json`, que o `gen:sql` põe na tabela `contas`. As contas são de teste: os hashes
PBKDF2 vão no JavaScript público (precisam ir, pro modo sem banco) e as senhas no formato palavra-número dão pra
quebrar offline; sem Supabase, quem mexe no localStorage do aparelho entra em qualquer conta. Não reaproveite as senhas.

**Onde fica salvo** (`src/lib/persist.ts`):

| Quem | No aparelho (localStorage) | Com Supabase |
|---|---|---|
| sessão | `tb3-sessao` (`{ conta, token, nome, offline? }`) | tabela `sessoes` (token) |
| conta, por persona | `tb3-estado:<conta>:<persona>` + `tb3-sync:<conta>:<persona>` (`remotoEm`, `pendente`); a última persona em `tb3-conta:<conta>` | tabela `estados` (conta + persona), só pelas funções |
| perfis | `tb3-perfis`, `tb3-perfil-pub:<conta>` (`{ h: hash, pendente }`) | tabela `perfis` (leitura pública) + `salvar_perfil` |
| visitante | `tb3-demo` | `viewer_state` |
| fotos (data URL) | `tb3-img:<hash>`, uma vez só pra todos os estados e perfis | dentro do estado e do perfil |
| treino ao vivo, player da rotina, rascunho da surpresa | `tb3:ao-vivo:v1@<conta ou visitante>` e parecidos (`chaveDaSessao`) | — |

- **Formato no aparelho.** O do visitante (`tb3-demo`) continua em JSON puro, como sempre foi (as ferramentas de medição semeiam e leem essa chave). Os das contas ficam comprimidos: `gz2|<SEED_VERSION>|<fotos>|<gzip + base64>` (uns 90 mil caracteres em vez de 700 mil); `js2|...|<json>` quando o navegador não tem `CompressionStream` ou na gravação de emergência ao esconder a página (volta a ser comprimido 2 s depois, se a página continuar). As fotos grandes ficam em `tb3-img:<hash>` e o estado guarda `tb3img:<hash>`. O formato antigo (JSON puro, `gz1|`) ainda abre. Com as 3 contas, as 2 personas de cada uma e o visitante, com foto e capa, dá ~1,3 milhão de caracteres (o navegador aceita ~5 milhões).
- **Falta de espaço.** `gravar` só abre espaço com o que dá pra recuperar: fotos sem uso, estados de outro `SEED_VERSION`, estados de outras contas que já estão no banco (Supabase ligado, sem pendência; a próxima abertura pega do banco) e, por último, o do visitante. O estado de uma conta que só existe no aparelho nunca sai pra caber outro.
- **Na memória.** O estado mais novo de cada chave fica em memória (`memo`); a gravação no aparelho é em segundo plano. `update` calcula o estado novo na hora (um `sair()` ou `flush()` logo depois já vê a mudança). O efeito de gravar só grava o estado da sessão que o renderizou, e `persist(db, sessao)` confere `db.meta.conta` com a sessão: um mundo nunca vai pra chave de outra sessão (nem pro visitante).

- O aparelho manda primeiro: a tela abre com a cópia do aparelho (ou o mundo da conta) e o banco chega em segundo plano; vale quando mudou em outro aparelho (`atualizado` diferente do `remotoEm`) e não há nada pendente aqui. A cópia do aparelho e o `remotoEm` só mudam quando a tela aceita o estado do banco (`chegouDoBanco`). Na entrada pelo `/acesso`, o app espera até 4 s pelo banco antes de abrir (sem token, não espera). Ao voltar pro app (foco ou aba visível, no máximo a cada 4 s), relê o banco do mesmo jeito.
- Gravação no banco ~1,5 s depois da última mudança, na hora ao esconder a página (`visibilitychange`/`pagehide`), ao sair, trocar de conta ou de persona, e de novo quando a rede volta. Uma gravação de cada vez, cada uma com tempo limite (`salvar_estado` 20 s; o fetch do cliente corta em 25 s) e cortada ao trocar de sessão ou quando a rede volta: um pedido pendurado não prende a fila. Se falhar, a cópia do aparelho fica `pendente` e é mandada depois (5 s, 10 s, 20 s... até 1 min, e na próxima abertura). O pendente é por conta e persona: trocar de conta ou de persona com um envio no ar não marca nada como enviado sem ter ido.
- **Conflito.** `salvar_estado` recebe `base` (o `remotoEm` da cópia). Se o banco tem uma versão mais nova (outro aparelho gravou depois) ou o aparelho nunca viu a versão do banco (mundo recém-montado), o banco não grava e devolve `{ conflito: true }`: o app abre o estado do banco e o perfil publicado volta a ser o desse estado. Uma cópia velha nunca passa por cima de uma nova. Limite conhecido: o que foi feito num aparelho novo enquanto o banco estava fora do ar, com a conta já tendo estado no banco, perde pro banco.
- Token que não vale mais (`28000 sessao invalida`, ou `22P02` de um token que nem é uuid): o app volta pro `/acesso` com "Sua sessão terminou. Entre de novo." O estado da conta continua no aparelho (pendente, sobe na próxima entrada).
- Sem as funções no banco (setup antigo, 404) ou com a chave recusada, a senha é conferida no aparelho e a conta fica só no aparelho. Banco fora do ar ou sem responder em 8 s na hora de entrar: confere no aparelho e entra "sem banco" (`sessao.offline`, o `/demo` avisa); o que mudar fica pendente e, enquanto a página estiver aberta, o app tenta o banco de novo a cada 20 s (e quando a rede volta) com a senha que ficou só na memória; com o token, sobe o pendente. Depois de recarregar, sobe ao sair e entrar de novo.
- Fechar a aba menos de 1,5 s depois de mexer: o navegador corta o envio (o estado tem ~480 KB, acima do limite de 64 KB do `keepalive`). A mudança fica pendente no aparelho e sobe quando o app abrir de novo nele.
- Ferramentas de medição (Playwright: varredura, botoes, comparar, fidelidade) entram como visitante sozinhas; para testar o `/acesso` no Playwright, grave antes `localStorage['tb3-testar-acesso'] = '1'`.

Atalho de teste: `window.__tb3.entrar(usuario, senha)`, `window.__tb3.visitante()`, `window.__tb3.sair()` e `window.__tb3.sessao`.

## Supabase (opcional)

**Configuração.** Defina `NEXT_PUBLIC_SUPABASE_URL` e a chave pública em `NEXT_PUBLIC_SUPABASE_ANON_KEY` ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (na Vercel e no `.env.local`).

**Gerar o SQL.** Rode `npm run gen:sql`. Ele gera `supabase/setup.sql` (pra colar no SQL Editor) e a migração `supabase/migrations/20261202160000_tb3_inicial.sql` (o mesmo conteúdo, sem `begin`/`commit`), e cria o `supabase/config.toml` mínimo (`project_id = "move"`) se ele não existir. Os dois arquivos têm:

- uma tabela por coleção, em snake_case: `people`, `group_members`, `xp_events`...;
- as colunas `persona` e `_ordem` em toda tabela;
- `objetos`, com settings, inventory, health e homeLayouts;
- `meta`, com a versão do seed, `me_id` e `clock`;
- `viewer_state`, com o estado de cada aparelho (visitante);
- as contas: `contas` (id, usuario único, senha_hash bcrypt, criado), `sessoes` (token uuid, conta, criado, ultimo_uso), `estados` (conta, persona, seed_version, data jsonb, atualizado; chave conta + persona), `perfis` (conta, nome, sobrenome, apelido, foto, capa, bio, bairro, cidade, genero, atualizado) e `tentativas` (senhas erradas por usuário);
- as funções `entrar(usuario, senha)` → `{ token, conta, nome }` ou null, `sair(token)`, `carregar_estado(token, persona)` → `{ seed_version, data, atualizado }` ou null, `salvar_estado(token, persona, seed_version, data, base)` → `{ atualizado }` ou `{ conflito: true, atualizado }` e `salvar_perfil(token, perfil jsonb)`. Todas `security definer` com `set search_path = public, pg_temp`, `execute` para `anon` e `authenticated`; o ajudante `_conta_da_sessao` não é executável por eles. pgcrypto no schema `extensions` (`extensions.crypt`). A migração apaga a versão antiga de `salvar_estado` (sem `base`); o app ainda grava sem `base` num banco que só tem a antiga.
- `entrar`: usuário que não existe leva o mesmo tempo (um bcrypt à toa); depois de 20 senhas erradas em 10 minutos, o usuário fica bloqueado uns minutos (erro "muitas tentativas"; o `/acesso` avisa). Sessões vencem depois de 60 dias sem uso.
- `salvar_perfil`: campo ausente fica como está, campo vazio apaga (foto, capa, bairro, cidade). Foto e capa só como caminho `/fotos/...` ou data URL JPEG/PNG/WebP com base64 inteiro (nada depois), até 400 mil (foto) e 600 mil (capa) caracteres; fora disso, erro `22023` e nada é gravado (o app não fica tentando de novo).
- `viewer_state` tem um limite de ~3 MB por linha e de 80 caracteres no `viewer_id`.

As tabelas têm RLS ligado:

- as de conteúdo são só leitura para `anon`;
- a `viewer_state` aceita leitura, criação e atualização para `anon`;
- `contas`, `sessoes` e `estados` não têm policy nem grant para `anon`/`authenticated` (só as funções chegam nelas); `perfis` só tem leitura pública.

**Instalar.** Um destes:

- integração do Supabase com o GitHub (Project Settings → Integrations → GitHub, Working directory `.`, "Deploy to production" na branch `main`): cada push na main aplica as migrações **novas** de `supabase/migrations` (uma que já rodou nunca roda de novo, mesmo mudando o arquivo);
- ou cole o `supabase/setup.sql` no SQL Editor e rode.

Por isso o `gen:sql` nunca reescreve uma migração que já existe: se o conteúdo mudou, cria outra (`<data UTC>_tb3_seed_v<SEED_VERSION>.sql`) com o conteúdo inteiro; um banco novo roda todas em ordem e chega no mesmo lugar. `npm run gen:sql -- --reescrever-inicial` regrava a inicial (só antes de ela ir pro GitHub).

Os dois podem rodar de novo e um depois do outro: recriam o seed e mantêm a `viewer_state` e as contas (`create ... if not exists`, `on conflict do nothing` nas contas, `create or replace` nas funções).

O SQL foi testado num Postgres 16 local, com os papéis `anon`, `authenticated` e `service_role` e o schema `extensions` como no Supabase:

- a migração rodou duas vezes seguidas, depois o `setup.sql` por cima e a migração de novo, sem erro; e por cima da migração antiga (seed 2, `salvar_estado` sem `base`);
- os dados das tabelas voltam iguais ao seed em código, nas duas personas;
- como `anon`: entrar com senha certa (devolve token) e errada (null), salvar e carregar estado (e persona inválida recusada), conflito com `base` velha ou ausente, salvar perfil e ler `perfis`, foto inválida/grande/svg recusada (`22023`), apagar bairro e capa, token inválido recusado (`28000`; texto que não é uuid, `22P02`), `sair` invalida o token, limite de tentativas, limite de tamanho da `viewer_state`; `select` em `contas`, `sessoes`, `estados` e `tentativas`, escrita em `perfis` e o ajudante dão "permission denied".

**Como o app usa** (`src/lib/persist.ts`):

- Contas: veja "Contas" acima (tabela `estados` pelas funções, perfis pela tabela `perfis`).
- Visitante: `loadInitial` abre a cópia do aparelho (ou o seed em código) sem esperar a rede; em segundo plano, `buscarRemoto` lê a `viewer_state` deste aparelho (o `viewer_id` fica em cookie e no localStorage) e, sem estado salvo, monta o seed a partir das tabelas. Se a versão não bater ou qualquer busca falhar, fica o seed em código.
- `persist` grava no localStorage em 150 ms e no Supabase em 1,5 s (só o que mudou depois de abrir).

**Mudou o seed?** Suba `SEED_VERSION` em `src/data/seed.ts`, rode `npm run gen:sql` (cria a migração nova) e suba pro GitHub, ou cole o novo `setup.sql`. Os aparelhos e os estados do banco com versão antiga recomeçam do seed novo (o aparelho apaga os estados de outra versão ao abrir).

**Versão 3 do seed** (contas): o campo `genero` em todas as pessoas, as bios do Roger e da Ana, o nascimento do Roger (21/08/1989) e da Ana (09/05/1992). Sobe a versão pra que um banco com o seed 2 (o `setup.sql` antigo) não mostre o seed velho ao visitante.

**Versão 2 do seed** (integração com os desenhos):

- a omelete de forno não vem mais salva (`salva: false`): o CReceita mostra "Salvar" e o CPerfil, 7 salvas;
- o post da academia da Ana (`post-a-ana-1125`) tem o "Boa!" só do Yuri e do Roger ("Você e Roger mandaram boa", CPainelClaro); a Duda saiu;
- saiu a corrida do Trio de quinta, 3 dez (`s-trio-1203`), que nenhum desenho mostra (CGrupo, CAgenda);
- o nascimento do Yuri é 14/03/1996 (CCadastro);
- o rótulo do prêmio do nível 40 é "Reta Final" (com F maiúsculo, como o nome do marco), em `docs/passe.json` e `src/data/passe.ts`;
- a rotina "Da caminhada aos 5 km" tem os treinos das semanas 4 a 8;
- momentos: no `depois` o Yuri lê a carta 07; no `fim` as corridas de dezembro contam na rotina (semana 6).

## Arquivos do seed (src/data/)

| Arquivo | O que tem |
|---|---|
| `seed.ts` | `seedDB(persona)`, `SEED_VERSION`, os desafios e a montagem das duas personas |
| `passe.ts` | gerado de `docs/passe.json` por `npm run gen:passe` |
| `catalogo.ts` | temporadas, figurinhas, temas, paletas, ícones, títulos, molduras, widgets, layouts, cartões, patentes, tabela de XP |
| `conteudo.ts` | lugares, profissionais, eventos, dicas, receitas, rotinas |
| `pessoas.ts` | pessoas (Yuri, Roger, Ana, Jú, Duda, Marcos, Lucas, Bia e mais 15 da Baixada, cada uma com `genero`; Roger e Ana com `crn` e `socio`), Léo, grupos, membros, convites |
| `mundo.ts` | `mundoDe(conta, persona)`, `trocar`, identidade e perfis das contas (veja "Contas") |
| `contas.ts` | gerado por `scripts/gen-contas.mjs`: as 3 contas de teste com o hash PBKDF2 da senha |
| `treinos.ts` | sessões, participantes e treinos até sáb 05h50 (rotas na Baixada), posts, reações, comentários, mural |
| `viewer.ts` | histórico de XP do Yuri, prêmios, missões, inventário, cupons, avisos, ajustes; o estado do Léo |
| `momentos.ts` | os passos dos momentos da demo, só com funções da economia |
| `tempo.ts` / `geo.ts` | datas no fuso -03:00 e rotas determinísticas (sem `Math.random`) |

### Onde os desenhos não batem entre si

Quando duas telas mostram números diferentes, o seed segue o Anexo A e a maioria das telas. Os casos:

- **Quarta, 25:** academia sozinho, 50 min (BRIEF e CPainel). O CPerfil e o CDesafios mostram "corrida sozinho 3,4 km".
- **Quinta, 26:** corrida do Trio, 4,0 km em 26:48 para o Yuri (CPerfil) e 5,0 km para o Roger (CPainelClaro).
- **Segunda, 23:** caminhada em grupo com Ana e Jú (CGrupo: "segunda com a Ana"; widgets: 4,1 km).
- **"Por modalidade" em novembro:** corrida 6 (ritmo 6:18), academia 3 e caminhada 2. O desenho diz "Academia 5 sessões", o que não cabe com 41,8 km em 11 treinos.
- **Convite da Corrida da Praça:** é do Marcos (CGrupos). O CNotificacoes mostra o Roger.
- **Treino surpresa de sábado:** chega às 6h02, porque nunca sai antes das 6h. Às 05h50 ele ainda não aparece; no momento `depois`, sim.
- **Terça, 1 dez (academia do Trio):** o Yuri ainda não respondeu (CPainel e CAgenda: "Eu vou"). O CGrupo e o CPainelClaro mostram "Confirmado": as receitas de fidelidade marcam a presença.
- **Academia de quarta, 25, da Ana:** sozinha às 19h (CPainelClaro). O CFeed mostra "Ana e você, 18h30, em grupo".
- **4ª aba da barra:** Dicas (21 desenhos). O CPainelClaro, o CPasseLeve e o CPersonalizar desenham Agenda.
- **Dados da tela do treino:** 4 (CPersonalizar, CAoVivo). O CEntrar diz 5 e o CTelaTreino desenha o XP rolando como 5º dado (a receita de fidelidade põe o 5º). Com 5 no seed o CEntrar chega mais perto, mas o CPersonalizar se afasta: ficou 4.
- **Avisos de dica e resumo:** dicas ligado e resumo desligado (o CNotificacoes mostra o aviso de dica nova). O CConfig desenha o contrário.
- **Sessão de natação da Caminhada com a Jú (CNatacao):** não está no seed. Qualquer dia nos próximos 8 dias muda o CAgenda e as listas de próximos treinos; a receita cria a sessão.
