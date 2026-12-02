# TB3 Move Junto · app de demonstração (web, 100% celular)

Leia este arquivo inteiro antes de começar. Ele é o contrato comum de todos os agentes que constroem o app.

## O que é

O app TB3 Move Junto funcionando de verdade, publicado na Vercel para o time ver no celular antes das lojas. É uma **simulação completa e preenchida**:
- quem abre cai na tela **`/acesso`**: os três sócios (**Yuri, Roger e Ana**) entram com usuário e senha de teste e cada um vê o app completo **com ele no centro** (o mesmo mundo do Yuri, com os papéis trocados: veja "Contas" no `docs/DADOS.md`), com o próprio perfil e personalização; o resto do time usa "Só olhar, sem conta" (o mundo do Yuri, salvo só no aparelho);
- existem outras pessoas fictícias (Roger, Ana, Jú, Duda, Marcos e mais umas 20 da Baixada Fluminense) com treinos, posts, grupos e presença;
- **todas as funções das telas desenhadas funcionam**: botões fazem o que dizem e mudam o estado, que fica salvo no aparelho;
- nada pede pagamento de verdade: a compra do Premium é simulada e libera na hora.

Produto, público, regras e tom: `docs/BRIEF.md`. Economia (XP, passe, Premium, regras éticas e legais): `docs/RECOMPENSAS.md`, com os números do protótipo no Anexo A. Os 50 níveis estão em `docs/passe.json`. Sistema visual e temas: `docs/DESIGN-C.md`. Português do Brasil em tudo.

## As telas são a especificação

Cada tela do app já foi desenhada e revisada. Os desenhos ficam em `docs/telas/C*.html`, com as fotos já apontando para `/fotos/...`, e as imagens de referência em `docs/telas-png/C*.png` (390 px de largura).

Para portar uma tela:
- copie a marcação e as classes do `c.css` quase literalmente para JSX: `class` vira `className`, `style="a: b"` vira `style={{a: 'b'}}`, `for` vira `htmlFor` e SVG com `stroke-width` vira `strokeWidth`;
- troque números e nomes fixos por dados do estado (`useDB`);
- ligue cada botão e link à ação ou rota certa.

O resultado tem de ficar **igual à referência**, com os mesmos espaçamentos, a mesma hierarquia e a mesma foto.

## Regra número 1: 100% completo (pedido explícito do dono)

O software tem de estar 100%: nada faltando, nada de fora.

- **Todo botão, link, chave, chip e campo de todo desenho funciona.** Cada um faz uma destas coisas:
  - navega para a rota certa;
  - muda o estado (e a mudança aparece nas outras telas);
  - abre uma Sheet com o conteúdo real;
  - usa um recurso do aparelho (câmera, compartilhar, GPS, baixar).
- Não pode existir:
  - botão morto, `href="#"` ou `onClick` vazio;
  - "em breve" ou "TODO";
  - dado fixo que deveria vir do estado;
  - tela que só funciona com os números de sábado.
- Se o desenho mostra uma função, ela existe. Se uma função precisa de uma tela que não foi desenhada, crie a tela no mesmo estilo.
  - Exemplos: Sheet de comentários, criar grupo, escolher turma, regulamento da T1, termos, editar perfil.

## Regra número 2: os temas funcionam em tudo

Os 7 temas (Petróleo, Simply, Preto e branco, Sóbrio, Neon, Brasa, Noite Dourada), as paletas, a cor livre, o claro e escuro, o tamanho do texto e o modo compacto funcionam em **todas** as telas, ao vivo, sem recarregar.

- Nenhuma cor fixa em hexadecimal no JSX, exceto branco ou preto sobre foto escurecida. Use as variáveis e classes do `c.css`.
- Toda tela tem de ficar certa e legível em todos os temas. Teste cada tela pelo menos em Petróleo, Simply, Neon e Preto e branco.
- O modo de jogo (Zen, Leve, Completo) também muda as telas conforme a tabela do `DESIGN-C.md`.

## Regra número 3: o máximo de detalhes iguais aos desenhos, em cada tema

O dono quer o app idêntico aos desenhos em todos os detalhes, em cada um dos 7 temas: cores, cantos, bordas, brilhos, sombras, fontes, caixa alta, espaçamentos, tamanhos, ícones, fotos e quebras de linha.

A ferramenta `scripts/comparar.cjs` põe o desenho e a tela do app lado a lado, no mesmo tema, com um mapa das diferenças:

```
node scripts/comparar.cjs --tela CPainel --rota / --tema neon
```

- Temas aceitos: `petroleo`, `simply`, `pb`, `sobrio`, `neon`, `brasa` e `dourada`. A paleta padrão do tema entra sozinha; para outra, use `--paleta energia`.
- Opções: `--momento depois`, `--persona iniciante` e `--premium`.
- Ela imprime a % de pixels diferentes e o caminho do PNG com três colunas: desenho, app e diferenças em vermelho.
- O desenho é renderizado com o mesmo `c.css` e o tema trocado na raiz. Por isso, **qualquer desenho serve de referência em qualquer tema.**
- O Início também tem desenhos próprios por tema: `CPainelNeon`, `CPainelSimply`, `CPainelEnergia`, `CPainelPB`, `CPainelSobrio`, `CPainelBrasa` e `CPainelDourada`.

**A meta é diferença perto de 0%** no estado do desenho (sábado, antes da corrida, persona Yuri), ou no momento do desenho quando ele é de depois da corrida.

Diferença que sobra precisa ter motivo, por exemplo um dado que mudou de verdade pela regra do estado. Uma diferença de visual sem motivo é defeito: corrija.

## Contas (pedido do dono)

- **Yuri, Roger e Ana** têm cada um o seu acesso (`/acesso`, usuário e senha de teste, guardados só como hash) e o seu estado: personalização, perfil (nome, apelido, foto, capa, bio, bairro, cidade, nascimento, modalidades, meta), histórico, prêmios, momentos da demonstração. Com o Supabase ligado, o estado acompanha a pessoa em qualquer aparelho.
- No mundo de cada conta, os outros dois aparecem como colegas do Trio com o **perfil real** deles (a foto nova que a Ana pôs aparece no Trio do Yuri e do Roger).
- Roger e Ana continuam nutricionistas e sócios (CRN) também quando são eles com o celular: as dicas e receitas são deles, e no Trio treinam como colegas (nunca conduzem treino).
- Sem sessão, qualquer rota leva para `/acesso?volta=<rota>` (só caminhos do próprio app: `src/lib/destino.ts`). "Sair" fica no `/config` ("Sair do modo visitante" no visitante) e no `/demo`.
- Trocar de momento ou de pessoa no `/demo` mantém o perfil e a personalização da conta; "Reiniciar a demonstração" mantém o perfil (identidade, modalidades, meta, privacidade) e volta o resto ao começo.
- O que fica no aparelho e é de quem está usando (treino ao vivo em andamento, player da rotina, rascunho da surpresa) usa `chaveDaSessao('tb3:...')` de `src/lib/persist.ts`: nunca uma chave só do aparelho.
- Textos fixos que citam o Roger e a Ana usam os ajudantes de `src/lib/pessoa.ts` (`nomesNutris`, `semNutris`, `doUmNutri`): o nome que a pessoa pôs no perfil aparece em tudo. O nome de outra pessoa nos textos é o `nome` (o apelido é só do "Fala, ...").
- **Nas telas, quem está com o celular é `db.meId`**, nunca o id `'yuri'`. Nomes vêm de `db.people`; artigo e concordância, de `src/lib/pessoa.ts` (`oNome`, `doNome`, `proNome`, `g(p, 'sozinho', 'sozinha')`, `gEu(db, 'pronto', 'pronta')`). Nada de adivinhar o gênero pelo nome. A lista do que ainda falta nas telas está em `docs/relatorios/NOMES.md`.

## Pilha

Next.js 15 (App Router, TypeScript, Turbopack), React 19, sem Tailwind. O CSS é o `src/styles/c.css` (motor de temas), importado globalmente.

- **Todas as páginas são client components** (`'use client'`) que leem do store. O app é estático e todo o estado vive no navegador.
- **Supabase é opcional.** Com `NEXT_PUBLIC_SUPABASE_URL` e a chave pública (`NEXT_PUBLIC_SUPABASE_ANON_KEY` ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) definidos, as contas entram e salvam pelo banco (tabelas `contas`, `sessoes`, `estados`, `perfis`, só por funções; `salvar_estado` recusa uma cópia velha), o visitante salva na `viewer_state` e o conteúdo pode vir das tabelas. Sem as variáveis (ou sem as funções no banco), tudo vem do seed em código (`src/data/`) e do `localStorage` (estados comprimidos, fotos uma vez só), e a senha é conferida no aparelho. Detalhes em "Contas" e "Supabase" no `docs/DADOS.md`.
- **Vercel:** o `vercel.json` fixa o preset Next.js (`"framework": "nextjs"`).
- **As telas não sabem qual backend está ativo.** Elas só usam o store.
- Bibliotecas disponíveis: `@supabase/supabase-js`, `immer`, `qrcode` (gerar QR), `leaflet` (mapa com tiles do OpenStreetMap, com atribuição), `html-to-image` (gerar o cartão para postar), `jsqr` (ler QR pela câmera). **Não instale outras sem necessidade real.**

## Contrato do estado (src/lib/store.tsx) — NÃO mude as assinaturas

```ts
import { useDB, useMe } from '@/lib/store'
const { db, update, reset, setPersona } = useDB()
// db: DB (src/lib/types.ts) — todas as coleções
// update(fn): aplica fn(draft) com immer, salva no aparelho (e no Supabase, se configurado)
// reset(): volta tudo ao começo da persona atual (na conta, mantém o perfil editado)
// setPersona('yuri' | 'iniciante')  — 'yuri' é a persona ativa: a pessoa da conta (Yuri, Roger ou Ana)
const me = useMe() // Person do usuário atual (db.people.find(p => p.id === db.meId))

import { useConta } from '@/lib/store'
const { sessao, conta, entrar, entrarComoVisitante, sair } = useConta() // conta: 'yuri' | 'roger' | 'ana' | null (visitante)
```

- `db.clock` é a hora da simulação, uma string ISO. Ela começa no **sábado, 28 nov 2026, 05h50** (fuso -03:00), antes da corrida das 6h15.
  - **Nunca use `new Date()` para a data do app.** Use `now(db)` de `src/lib/clock.ts`.
  - As ações avançam o relógio quando faz sentido. Exemplo: terminar a corrida põe 06h50.
- `db.settings`: tema, paleta, cor livre, modo de jogo, texto, densidade, ícone, layout do Início etc. O `ThemeRoot` aplica a classe na raiz: `c t-<tema> a-<paleta> [compacto] [txt-g|txt-xg]`.
- Lógica da economia em `src/lib/economy.ts`, que é o único lugar com regra de XP e nível:
  - `awardXP(draft, {...})`
  - `levelForXP(xp)` e `levelProgress(xp)`
  - `nextFreePrize(db)`
  - `openReward` e `claimMissions`, entre outras.
  - Use essas funções; não recalcule XP na tela.

## Rotas (tela desenhada → rota)

| Desenho | Rota | | Desenho | Rota |
|---|---|---|---|---|
| CPainel (+ CPainelClaro: o mesmo em Simply e modo Leve) | `/` | | CPerfil | `/perfil` |
| CBoas | `/boas-vindas` | | CVitrine | `/perfil/vitrine` |
| (contas: entrar ou só olhar) | `/acesso` | | | |
| CCadastro | `/cadastro` | | CConfig | `/config` |
| CPermissoes | `/permissoes` | | CPersonalizar | `/personalizar` |
| CComeco | `/comeco` | | CEditarPainel | `/personalizar/inicio` |
| CEvolucao | `/evolucao` | | CTemas | `/personalizar/temas` |
| CFeed | `/atividades` | | CTemaCores | `/personalizar/cores` |
| CNotificacoes | `/avisos` | | CIcones | `/personalizar/icone` |
| CSala | `/treinar` | | CWidgets | `/personalizar/widgets` |
| CEntrar | `/treinar/entrar` | | CJogo | `/personalizar/jogo` |
| CAoVivo | `/treinar/ao-vivo` | | CTelaTreino | `/personalizar/tela-treino` |
| CAcademia | `/treinar/academia` | | CPasse (+ CPasseLeve quando o modo é Leve) | `/passe` |
| CNatacao | `/treinar/natacao` | | CPasseNivel | `/passe/nivel/[n]` |
| CSurpresa | `/treinar/surpresa` | | CPasseLista | `/passe/lista` |
| CResumoTreino | `/treinar/resumo` | | CPasseAbrir | `/passe/abrir` |
| CCartao | `/treinar/cartao` | | CMissoes | `/passe/missoes` |
| CCartaoEditor | `/treinar/cartao/editar` | | CResgate | `/passe/resgate` (`?premio=<id>`) |
| CConquista | `/conquista` | | CPasseFim | `/passe/fim` |
| CRetro | `/retrospectiva` | | CPremium | `/premium` |
| CDicas | `/dicas` | | CPremiumConfirmar | `/premium/confirmar` |
| CDica | `/dicas/[id]` | | CPremiumLiberado | `/premium/liberado` |
| CReceita | `/receitas/[id]` | | CProfissionais | `/profissionais` |
| CRotinas | `/rotinas` | | CProfissional | `/profissionais/[id]` |
| CGrupos | `/grupos` | | Painel de demonstração e mapa de telas | `/demo` |
| CGrupo | `/grupos/[id]` | | | |
| CDesafios | `/desafios` | | | |
| CAgenda | `/agenda` | | | |

Um link `CXxx.dc.html` no desenho vira `<Link href="/rota">` (`next/link`). Rota de detalhe recebe o id real do dado. Use `src/lib/routes.ts` (`R.passe`, `R.grupo(id)` etc.) em vez de escrever o caminho à mão.

## Componentes comuns (src/components/) — use, não duplique

- **`<Screen>`:** o contêiner de cada página, com raiz `.c`, rolagem e espaço da barra.
  - Props: `nav="inicio|grupos|treinar|dicas|perfil"`, ou `nav={false}` quando o desenho não tem barra inferior.
  - Também aceita `bg` e `padTop`.
- **`<BottomNav active=...>`:** a barra inferior, já incluída pelo `<Screen>`.
- **Botões e cabeçalho:** `<BackButton>`, `<TopBar title back>`.
- **Pessoa e grupo:** `<Avatar person size ring>`, `<AvatarStack>`.
- **XP e nível:** `<XPBar>`, `<LevelBadge>`, `<XPTag>`.
- **Sobreposições:** `<Sheet>` (folha de baixo) e `<Toast>` (via `useToast()`).
- **Sinais:** `<LiveDot>`.
- **`<PhotoImg>`:** foto com degradê.
- **`<QR value>`:** gera o QR.
- **`<Icon name>`:** os ícones SVG mais usados. Se faltar algum, use o SVG inline do desenho.

Se precisar de um componente novo que só a sua tela usa, crie dentro da pasta da sua rota (`src/app/<rota>/_components/`). **Não edite arquivos de `src/components/` nem de `src/lib/` que outro agente criou.** Se faltar algo lá, escreva no retorno o que faltou.

## Regras do produto que valem em toda tela

- "Nível" só existe no passe. A vida é Patente, mostrada só pelo nome e só no Perfil.
- O XP é igual para quem paga e quem não paga: treino +100, junto +50, desafio +80, semana fechada +40, Eu vou +10, treino surpresa +30 fixo. Teto de 350 por dia. Nunca XP por km ou ritmo.
- **A celebração depois do treino mostra só o que a pessoa ganhou**, nada de Premium.
- O Início e os widgets mostram só o **próximo prêmio grátis**.
- Premium:
  - no máximo 2 avisos por temporada, e só dentro do Passe;
  - "Agora não" do mesmo tamanho do botão de comprar;
  - nada de contagem regressiva falsa.
- **Sem ranking de velocidade.** O pódio é de presença.
- Roger e Ana são nutricionistas, sócios e anfitriões: **não conduzem treino** nem aparecem como profissionais para contratar. Treino guiado tem responsável com CREF.
- Dica de alimentação sempre com "Orientação geral, não substitui consulta".
- Profissional: selo "Registro verificado", **nunca "homologado"**.
- Proibidos:
  - sorteio, caixa surpresa, cupom de porcentagem, whey, shakeira e desconto com nutricionista;
  - os nomes Apple e Strava no app.
- Só maiores de 18 anos.
- Modos de jogo:
  - **Completo:** mostra tudo de jogo.
  - **Leve:** sem números de XP e sem pódio.
  - **Zen:** nenhum elemento de jogo.
  - Cada tela respeita `db.settings.modoJogo` conforme a tabela "Modos de jogo" do `DESIGN-C.md`.

## Celular primeiro

- O app é feito para 360 a 430 px de largura. Nada de rolagem horizontal da página, exceto as faixas de carrossel desenhadas.
- Alvos de toque com 44 px ou mais.
- No computador, o `layout` mostra o app num quadro de celular de 390×844 centralizado, com um QR "abra no celular".
- O `<Screen>` usa `min-height: 100dvh`; a altura fixa do desenho (844, 1800 px) é só referência.

## Como testar a sua parte

Um servidor de desenvolvimento já está rodando em `http://localhost:3000`. **Não inicie outro e não o reinicie.**

Teste com Playwright no tamanho do celular:

```js
const { chromium } = require('playwright')
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
await p.goto('http://localhost:3000/rota')
await p.screenshot({ path: '/tmp/claude-0/-home-user/c1b2db4f-b1a2-5e90-9fa1-61320ca6c0e6/scratchpad/app-shots/<nome>.png', fullPage: true })
```

Abra o PNG, compare com `docs/telas-png/<Desenho>.png`, clique nos botões e confira se o estado muda.

### Atalho de teste no navegador

Use estas chamadas dentro de `page.evaluate`, depois que a página carregar:

- `window.__tb3.update(d => { d.settings.tema = 'neon'; d.settings.paleta = 'limao' })`: troca o tema.
  - Combinações de tema e paleta: `petroleo`/`laranja`, `simply`/`grafite`, `simply`/`energia`, `pb`/`puro`, `sobrio`/`laranja`, `neon`/`limao`, `brasa`/`rosa` e `dourada`/`ouro`.
  - Também dá para mudar `d.settings.modoJogo` (`'zen'`, `'leve'` ou `'completo'`), `d.settings.texto` (`'xg'`) e `d.settings.densidade` (`'compacto'`).
- `window.__tb3.moment('depois')`: muda o momento da história. Os momentos são `antes`, `depois`, `domingo` e `fim`.
- `window.__tb3.premium(true)`: liga o Premium.
- `window.__tb3.setPersona('iniciante')`: troca para a persona iniciante.
- `window.__tb3.reset()`: volta tudo ao seed.
- `window.__tb3.db`: o estado atual, só para leitura.
- `window.__tb3.entrar('roger', senha)`, `window.__tb3.visitante()`, `window.__tb3.sair()` e `window.__tb3.sessao`: contas.

No Playwright, o app entra sozinho como visitante (as ferramentas de medição continuam iguais). Para testar o `/acesso`, grave antes `localStorage.setItem('tb3-testar-acesso', '1')` num `addInitScript`.

Para comparar com o desenho, use uma janela alta, por exemplo 390×1800, sem `fullPage`, porque a barra inferior é *sticky*.

Para checar tipos, rode `npx tsc --noEmit -p .` na raiz do projeto. Rode só no fim, porque é pesado.

**Não rode `next build`**: a integração final faz isso.
