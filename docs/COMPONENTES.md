# Componentes comuns (`src/components/`)

Importe tudo de `@/components`:

```tsx
import { Screen, TopBar, Avatar, AvatarStack, XPBar, LevelBadge, XPTag, Sheet, useToast, Icon } from '@/components'
```

Os componentes só desenham com as classes do `src/styles/c.css`. Quem decide números (XP, nível, prêmio) é `src/lib/economy.ts`; quem guarda o estado é o store (`useDB`).

## Como o tema chega nas telas

- O `layout` envolve tudo com `Providers`: `DBProvider` → `IconeDaPagina` (`src/lib/icone.ts`: favicon, número de avisos no ícone e atalhos do toque longo, no app inteiro) → `AppShell` (quadro de celular no computador) → `ThemeRoot` → `ToastProvider`.
- O `globals.css` deixa os controles como nos desenhos: `button`, `input`, `select` e `textarea` herdam só a família e o tamanho da fonte (peso 400 e altura de linha `normal`, do navegador); `box-sizing: border-box` vale só nos elementos (os `::before`/`::after` do c.css continuam em `content-box`). Um `<button>` que no desenho é `<span>`/`<a>` pede `lineHeight: 'inherit'`.
- O **`ThemeRoot`** é o único elemento `.c` do app. Ele aplica `t-<tema> a-<paleta> [compacto] [txt-g|txt-xg]` e `--pick` (cor livre) a partir de `db.settings`, e troca a `theme-color` do navegador junto.
  - `claroEscuro: 'claro'` usa o Simply.
  - `'auto'` segue o celular (`prefers-color-scheme`).
  - `claroDeDia: true` usa o Simply das 6h às 18h da simulação.
- O **`Screen`** faz o papel da raiz `.c` do desenho: tem o mesmo `gap`, o `padding: 52px 18px 0`, o fundo do tema e `min-height` da tela.
  - **Não escreva `className="c t-petroleo a-laranja"` nas telas.** O tema já vem de cima.
  - Para mostrar outro tema dentro da tela (prévias), use `c-scope t-* a-*` como no desenho.
- Folhas (`Sheet`) e avisos (`Toast`) são desenhados dentro da raiz, em `#tb3-overlays`. Por isso eles herdam o tema e ficam presos ao quadro do celular no computador.

## Screen

O contêiner de cada página, com a barra inferior incluída.

| Prop | Tipo | Padrão | O que faz |
| --- | --- | --- | --- |
| `nav` | `'inicio' \| 'grupos' \| 'treinar' \| 'dicas' \| 'perfil' \| 'agenda' \| 'evolucao' \| 'desafios' \| 'atividades' \| false` | `false` | aba ativa; `false` = tela de fluxo sem barra (ganha `c-pb` sozinha) |
| `padTop` | `number \| string` | `52` | o `padding-top` da raiz do desenho (ex.: `34` no CPainel, `28` no CPasse) |
| `bg` | `string` | fundo do tema | CSS `background` da tela |
| `className` | `string` | | classes extras na raiz |
| `style` | `CSSProperties` | | estilo extra na raiz (ex.: o `gap` que o desenho muda) |
| `label` | `string` | | `aria-label` do `<main>` |
| `toastAcima` | `boolean \| number` | | telas sem barra com botões presos embaixo (Pausar, Encerrar): o aviso solto sobe pra ficar acima deles (`true` = 88 px do fim) |

```tsx
// desenho: <div class="c t-petroleo a-laranja" style="height: 1800px; padding-top: 34px"> ... <nav class="c-nav">
<Screen nav="inicio" padTop={34}>
  <div className="c-row" style={{ gap: 12 }}>...</div>
  <section className="c-card hi">...</section>
</Screen>

// desenho sem barra: <div class="c t-petroleo a-laranja c-pb" style="height: 844px; gap: 12px">
<Screen nav={false} style={{ gap: 12 }}>...</Screen>
```

A altura fixa do desenho (844, 1800 px) é só referência: a tela cresce com o conteúdo e tem no mínimo a altura do celular. A barra inferior fica presa embaixo enquanto a tela rola. `.c-hero` e capas com `margin: -52px -18px 0` funcionam como no desenho quando `padTop` é 52.

## BottomNav

A barra inferior. Já vem dentro do `Screen` (use `nav=`); só use direto em casos especiais.

| Prop | Tipo | O que faz |
| --- | --- | --- |
| `active` | `NavKey` | aba ativa (`aria-current="page"` e traço da escolha). Sem ela, deduz pelo caminho |

- Início e Treinar são fixos. As posições 2, 4 e 5 vêm de `db.settings.barra` (ex.: `['grupos', 'agenda', 'perfil']`), que o CPersonalizar troca.
- Treinar nunca fica ativo.
- Uma aba que não está na barra marca a aba "mãe", como nos desenhos:
  - Desafios e Agenda marcam Grupos;
  - Atividades e Evolução marcam Início.
- Utilitários exportados:
  - `NAV_ITEMS`: rótulo, rota e ícone de cada aba;
  - `NAV_TROCAVEIS` e `BARRA_PADRAO`;
  - `barraDe(settings)`, que lê a barra com segurança;
  - `navFromPath(path)`.

```tsx
<BottomNav active="grupos" />
```

## BackButton

O `.c-bk` dos desenhos: a seta de voltar, num alvo de toque de 44 px.

| Prop | Tipo | O que faz |
| --- | --- | --- |
| `href` | `string` | para onde volta (use `R.xxx`). Sem `href`, volta no histórico (ou vai pro Início) |
| `label` | `string` | `aria-label` (padrão "Voltar"), ex.: "Voltar pro Início" |
| `onPhoto` | `boolean` | botão redondo escuro sobre foto (capa do CGrupo, CProfissional) |
| `onClick`, `className`, `style` | | |

```tsx
<BackButton href={R.grupos} label="Voltar pra Meus grupos" onPhoto />
```

## TopBar

O cabeçalho de tela interna (`.c-hd` + `.c-bk` + rótulo + título), como no CPersonalizar, CPasseLista e CPremium.

| Prop | Tipo | Padrão | O que faz |
| --- | --- | --- | --- |
| `title` | `ReactNode` | | o `h1.c-d.c-h1` |
| `label` | `ReactNode` | | rótulo `.c-lbl` em cima do título (alinha o cabeçalho por baixo) |
| `back` | `string \| boolean` | `true` | rota do voltar; `true` volta no histórico; `false` sem botão |
| `backLabel` | `string` | "Voltar" | `aria-label` do voltar |
| `right` | `ReactNode` | | o que fica à direita |
| `titleStyle`, `labelStyle`, `className`, `style` | | | ajustes pontuais |

```tsx
<TopBar
  label="Temporada 1 · Largada"
  title="Passe em lista"
  back={R.passe}
  backLabel="Voltar pro Passe"
  titleStyle={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}
/>
```

## Avatar e AvatarStack

`img.c-av` com tamanho, anel e status marcado pela pessoa.

| Prop (Avatar) | Tipo | Padrão | O que faz |
| --- | --- | --- | --- |
| `person` | `Person \| string` | | a pessoa ou o id dela em `db.people` |
| `size` | `'xs' \| 's' \| 'md' \| 'm' \| 'l' \| 'xl' \| number` | `'md'` (40) | xs 22 · s 28 · md 40 · m 46 · l 58 · xl 84 · número em px |
| `ring` | `'auto' \| 'grupo' \| 'eu' \| 'acao' \| 'sozinho' \| 'aoVivo' \| 'nenhum'` | `'auto'` | ver os valores abaixo da tabela |
| `status` | `'cheguei' \| 'indo'` | | bolinha no canto: `cheguei` = ao vivo, `indo` = sequência. É o status que a pessoa marcou, **nunca GPS** |
| `alt` / `decorative` | `string` / `boolean` | nome | texto alternativo; `decorative` quando o nome já está escrito ao lado |
| `href` | `string` | | vira link (ex.: foto do Yuri → `R.perfil`) |

Valores de `ring`:

- `grupo` → `.g`;
- `eu` → `.me`;
- `acao` → `.a` (moldura da Vitrine);
- `auto` → `eu` se for o usuário, senão neutro.

| Prop (AvatarStack) | Tipo | O que faz |
| --- | --- | --- |
| `people` | `(Person \| string)[]` | quem aparece |
| `size` | `'xs' \| 's' \| 'md' \| 'm'` | padrão `'s'` |
| `ring` | `AvatarRing` | anel de todos |
| `max` | `number` | mostra só N e um `+resto` (`.c-more`) |
| `label` | `string` | rótulo da pilha (ex.: "Roger e Ana confirmaram") |

```tsx
<Avatar person="roger" size="s" ring="grupo" status="cheguei" />
<Avatar person={me} size={52} href={R.perfil} alt="Seu perfil" />
<AvatarStack people={['yuri', 'roger', 'ana']} size="s" ring="grupo" label="Trio das 6h: Yuri, Roger e Ana" />
```

## XPBar

A barra de XP `.c-xp`: listrada, sem bolinha, com o **fantasma tracejado** do que o treino de hoje pode render. Quando o ganho passa do nível, o fantasma vai até o fim.

| Prop | Tipo | O que faz |
| --- | --- | --- |
| `value` / `max` | `number` | XP feito no nível / XP do nível (de `levelProgress`) |
| `gain` | `number` | ganho possível hoje (o tracejado). `0` = sem fantasma |
| `next` | `number` | mostra "›" e o selo do próximo nível apagado no fim |
| `nextSize` | `number` | tamanho do selo do próximo nível (padrão 30 px, como no CPainel; o CEvolucao usa 28) |
| `label` | `string` | `aria-label` (padrão "110 de 190 XP. Hoje pode somar 270") |

```tsx
<XPBar value={110} max={190} gain={270} next={40}
  label="110 de 190 XP no nível 39 do passe. A corrida de hoje pode somar 270 e passar pro nível 40" />
```

Só aparece no modo Completo. Confira com `useModoJogo().xp` antes de mostrar.

## LevelBadge

O hexágono de nível do passe (`.c-lvl`). "Nível" só existe no passe.

| Prop | Tipo | Padrão | O que faz |
| --- | --- | --- | --- |
| `n` | `number` | | o nível |
| `size` | `number` | 60 | lado em px (abaixo de 44 vira pequeno, sem a palavra) |
| `sm` | `boolean` | | versão de 44 px, sem "Nível" |
| `ghost` | `boolean` | | apagado (próximo nível) |
| `label` | `string` | "Passe, nível N" | `aria-label` |

```tsx
<LevelBadge n={39} />
<LevelBadge n={39} size={46} />
<LevelBadge n={40} size={30} ghost />
```

## XPTag

A etiqueta `.c-xptag` ("+50 XP junto"). **Some sozinha fora do modo Completo**; use `always` para mostrar mesmo assim, por exemplo numa prévia do modo.

| Prop | Tipo | O que faz |
| --- | --- | --- |
| `xp` | `number` | vira "+N XP" |
| `label` | `string` | texto depois, ex.: "junto" |
| `children` | `ReactNode` | texto livre no lugar |
| `always` | `boolean` | mostra em qualquer modo |

```tsx
<div className="c-row c-sb"><span className="c-mute c-sm">Praça do Pacificador · 5 km</span><XPTag xp={50} label="junto" /></div>
```

## Sheet

A folha de baixo, como a do CPasseNivel. Tem:

- fundo escurecido;
- alça;
- corpo que rola por dentro (o fim esmaece 14 px, como no desenho);
- rodapé preso embaixo, sem linha em cima.

Espaçamento do desenho CPasseNivel, em todas as folhas: alça a 8 px do topo, 8 px até o rótulo, 10 px até o corpo e o rodapé com 6 px em cima. O painel recebe o foco ao abrir sem mostrar o anel (o anel fica nos controles).

Acessibilidade: `role="dialog"` + `aria-modal`, foco preso dentro, e o foco volta para quem abriu. Para fechar:

- **Esc**;
- toque no fundo;
- arrastar pra baixo pela alça ou pelo título;
- X invisível que aparece no foco do teclado.

| Prop | Tipo | O que faz |
| --- | --- | --- |
| `open` / `onClose` | `boolean` / `() => void` | controle |
| `title` | `ReactNode` | título `h2.c-d.c-h2` (também nomeia o diálogo) |
| `eyebrow` | `ReactNode` | rótulo `.c-lbl` em cima do título |
| `label` | `string` | nome do diálogo quando não há título |
| `footer` | `ReactNode` | botões presos embaixo |
| `showClose` | `boolean` | mostra o X sempre |
| `maxHeight` | `string` | padrão: tela menos 64 px |

```tsx
const [aberto, setAberto] = useState(false)
<Sheet open={aberto} onClose={() => setAberto(false)} eyebrow="Marco · próximo prêmio grátis" title="Nível 40 · Reta Final"
  footer={<Link className="c-btn" href={R.passe}>Ver o passe</Link>}>
  <section className="c-card hi">...</section>
</Sheet>
```

## Toast e useToast

O aviso de ajuste solto (`.c-toast`) com **Desfazer**:

- some em 6 s;
- fica acima da barra inferior e por cima das folhas abertas (um Desfazer chamado de dentro de uma folha aparece e responde);
- um de cada vez;
- nunca cobre um botão preso: sobe sozinho acima do rodapé de uma folha aberta, de uma faixa fixa ou grudada embaixo, ou dos botões de uma tela que não rola. Para fixar a altura, use `<Screen toastAcima>` (ou `useToastAcima(88)`).

Atalho de teste: `window.__tb3toast('Aviso', { undo: () => {} })`.

Regra do guia: o modo edição usa o contador `.c-undo`, nunca aviso e contador juntos.

```tsx
const toast = useToast()
toast('Presença confirmada')
toast(<>Ícone <b>Escuro</b> aplicado</>, { undo: () => update((d) => { d.settings.icone = anterior }) })
toast('Cupom guardado', { action: { label: 'Ver', onClick: () => router.push(R.perfil) }, duration: 4000 })
toast.hide()
```

`<Toast onUndo={...}>texto</Toast>` desenha o aviso solto, sem o provider (para prévias).

## LiveDot

O sinal de ao vivo. Pulsa devagar mudando só a opacidade, e para quando o celular pede menos movimento.

```tsx
<LiveDot />                                  // bolinha .c-dot.live
<LiveDot chip>Ao vivo · 3 juntos</LiveDot>   // chip .c-live
```

| Prop | Tipo | Padrão |
| --- | --- | --- |
| `chip` | `boolean` | `false` |
| `size` | `number` | 8 |
| `pulse` | `boolean` | `true` |

## PhotoImg e PhotoCaption

Foto `.c-photo` com o degradê escuro do tema. O texto vai por cima, como `children`, sempre em `#FFFFFF`.

| Prop | Tipo | O que faz |
| --- | --- | --- |
| `src` / `alt` | `string` | foto (`/fotos/...`) e texto alternativo |
| `height` | `number \| string` | altura |
| `position` | `string` | `object-position`, ex.: `"center 30%"` |
| `bleed` | `boolean` | sangra até a borda da tela (`margin: -52px -18px 0`, sem borda, sem canto) |
| `flush` | `boolean` | sem borda e sem canto (dentro de `.c-card.ph`) |
| `overlay` / `noOverlay` | `string` / `boolean` | troca o degradê (`--c-photo-ov`) ou tira |
| `priority` | `boolean` | carrega já (foto do topo) |
| `imgStyle` | `CSSProperties` | estilo da `<img>` |

```tsx
<section className="c-card hi ph c-w">
  <PhotoImg src="/fotos/hero.jpg" alt="Três amigos correndo juntos ao amanhecer" height={128} position="center 30%" flush priority>
    <div className="c-col" style={{ position: 'absolute', left: 16, right: 16, bottom: 10 }}>...</div>
  </PhotoImg>
</section>
<PhotoImg src="/fotos/rua.jpg" alt="" height={200}><PhotoCaption><b>Legenda</b></PhotoCaption></PhotoImg>
```

Sobre os filhos da foto:

- o `c.css` deixa todo filho da `.c-photo` com `position: relative`;
- para posicionar por cima, ponha `position: 'absolute'` no `style`;
- o `PhotoCaption` já faz isso.

## QR

QR code em SVG, calculado na hora com a lib `qrcode`, sem rede. Fundo branco e módulos escuros, o que a câmera lê melhor.

| Prop | Tipo | Padrão |
| --- | --- | --- |
| `value` | `string` | |
| `size` | `number` | 168 |
| `fg` / `bg` | `string` | `#0A0F12` / `#FFFFFF` (`'transparent'` = sem fundo) |
| `margin` | `number` | 2 módulos |
| `radius` | `number` | 12 |
| `label` | `string` | "QR code" |

```tsx
<QR value={`${location.origin}/treinar/entrar?sala=TRIO6`} size={200} label="QR da sala do Trio das 6h" />
```

## Icon

Os ícones de traço dos desenhos (viewBox 24, `aria-hidden`). A espessura padrão é a do desenho. `size` padrão: 22. Se faltar um ícone, use o SVG inline do desenho.

| Prop | Tipo | O que faz |
| --- | --- | --- |
| `name` | `IconName` | o nome do ícone (lista abaixo) |
| `size` | `number` | lado em px |
| `strokeWidth` | `number` | espessura do traço |
| `color` | `string` | cor, ex.: `var(--c-grp-t)` |
| `title` | `string` | vira `role="img"` com esse nome |

```tsx
<Icon name="qr" size={20} color="var(--c-grp-t)" />
<Icon name="chama" size={18} color="var(--c-fire)" />
```

Nomes (`ICON_NAMES`), por grupo:

- **Navegação:** `inicio`, `grupos`, `juntos`, `treinar`, `dicas`, `perfil`, `agenda`, `evolucao`, `desafios`, `atividades`.
- **Setas e marcas:** `check`, `seta-dir`, `voltar`, `seta-baixo`, `seta-cima`, `avancar`, `fechar`, `mais`, `menos`, `mais-opcoes`.
- **Jogo e passe:** `chama`, `chama-linha`, `estrela`, `raio`, `raio-linha`, `cadeado`, `cadeado-aberto`, `ingresso`, `medalha`, `figurinha`, `trofeu`, `coroa`, `bandeira`, `presente`.
- **Pessoas e interação:** `sino`, `paleta`, `qr`, `chat`, `aspas`, `coracao`, `escudo`, `olho`, `olho-off`, `alca`.
- **Ações:** `desfazer`, `voltar-padrao`, `lapis`, `ajustes`, `config`, `busca`, `salvar`, `baixar`, `compartilhar`, `camera`, `play`, `pausa`, `parar`.
- **Tempo, lugar e modalidades:** `relogio`, `cronometro`, `calendario`, `local`, `lua`, `sol`, `halter`, `nadar`, `caminhar`, `agua`, `celular`, `link`, `info`.

## ScreenSkeleton

Esqueleto de carregamento com a mesma casca da tela. Pulsa só na opacidade.

| Prop | Tipo | Padrão | O que faz |
| --- | --- | --- | --- |
| `nav` | `NavKey \| false` | `false` | aba ativa |
| `padTop` | `number` | 34 | padding de cima |
| `header` | `'aba' \| 'interna' \| false` | `'aba'` | cabeçalho com avatar ou com voltar |
| `cards` | `number[]` | `[210, 170, 150, 120]` | alturas dos cartões |

```tsx
const { ready } = useDB()
if (!ready) return <ScreenSkeleton nav="grupos" />
```

## Outros

- **`useModoJogo()`** devolve `{ modo, completo, leve, zen, passe, xp }`, para seguir a tabela "Modos de jogo" do DESIGN-C.

  ```tsx
  const { completo, passe } = useModoJogo()
  {completo && <XPBar ... />}
  ```

- **`DemoLink`** é o botão discreto "Painel da demonstração", que leva ao `/demo`. Vai no fim do Início e do Perfil.

  ```tsx
  <DemoLink />
  ```

- **`Logo` / `LogoMark`** desenham a marca: três bolinhas subindo num rastro.
  - `variant="laranja"` é o quadrado do ícone do app; `variant="tema"` usa as cores do tema.
  - O toque longo na marca abre o `/demo`.

  ```tsx
  <Logo size={46} withName />
  ```

- **`theme.ts`** tem os temas e paletas:
  - `TEMAS` e `PALETAS`, com nome e paleta padrão de cada tema;
  - `THEME_BG`, a cor de fundo de cada tema;
  - `themeClasses(settings)` e `themeStyle(settings)`, para montar prévias `c-scope` iguais à raiz.
- **`Providers`, `AppShell`, `ThemeRoot`, `ToastProvider`, `Portao`** já estão no `layout`. Não use nas telas.
  - O **`Portao`** é o portão das contas: sem sessão no aparelho, qualquer rota vai para `/acesso?volta=<rota>`; enquanto abre o estado da conta, mostra só o fundo do tema (sem o mundo de outra pessoa piscando). A única rota livre é o `/acesso`.
- **Nome e gênero de uma pessoa** (`src/lib/pessoa.ts`, não é componente mas toda tela usa): `oNome(p)` "o Yuri"/"a Ana", `doNome(p)`, `noNome(p)`, `proNome(p)`, `comNome(p)`, `ele(p)`, `dele(p)`, `g(p, 'sozinho', 'sozinha')` e `gEu(db, 'pronto', 'pronta')` (concorda com quem está com o celular). Quem está com o celular pode ser o Yuri, o Roger ou a Ana: nunca adivinhe o gênero pelo nome.
- **Fotos escolhidas pela pessoa** (`src/lib/foto.ts`): `fotoDePerfil(arquivo)` recorta quadrada e reduz para 256 px; `fotoDeCapa(arquivo)` reduz para até 1080 px de largura e ~80 KB. Use com `<input type="file" accept="image/*">` (com `capture="user"` ou `"environment"` para abrir a câmera).

## Atalhos para o time

O `AppShell` abre o painel `/demo` de três jeitos:

- 5 toques seguidos no cabeçalho, nos 110 px de cima da tela, fora de botões e links;
- toque longo (0,65 s) na marca (`[data-tb3-logo]` ou `role="img"` com `aria-label="TB3 Move Junto"`);
- no computador, pelo link ao lado do quadro do celular.
