# TB3 Move Junto · demonstração

App web do **TB3 Move Junto** para o time ver no celular como o app vai ficar, antes de ir para as lojas.

É uma **simulação completa e preenchida**:

- os três sócios (**Yuri, Roger e Ana**) entram com a própria conta e cada um vê o app completo com ele no centro, com o seu perfil e a sua personalização; o resto do time usa "Só olhar, sem conta";
- o app tem outras pessoas fictícias da Baixada Fluminense (Roger, Ana, Jú, Duda, Marcos e mais umas 20), com treinos, posts, grupos e presença;
- os botões funcionam e mudam o estado, que fica salvo no aparelho;
- nada pede pagamento de verdade: a compra do Premium é simulada e libera na hora.

O app foi feito para a tela do celular (360 a 430 px). No computador ele aparece num quadro de celular de 390×844, com um QR code ao lado para abrir no telefone.

## Como rodar

Precisa do Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

Depois abra `http://localhost:3000`. Para ver no celular na mesma rede Wi-Fi, abra `http://<ip-do-computador>:3000`.

Outros comandos:

| Comando | O que faz |
| --- | --- |
| `npm run build` | gera a versão de produção (o que a Vercel roda) |
| `npm start` | serve a versão de produção gerada pelo build |
| `npm run lint` | confere o código (não trava o build) |
| `npx tsc --noEmit -p .` | confere os tipos |

## Como entrar

O app abre na tela **`/acesso`** (qualquer endereço sem sessão leva pra lá e, depois de entrar, volta pro endereço pedido).

- **Yuri, Roger e Ana:** usuário `yuri`, `roger` ou `ana`, com a senha de teste que cada um recebeu do Yuri (as senhas não ficam no repositório: só os hashes). Cada conta tem o próprio estado: perfil (foto do celular ou da câmera, capa, nome, apelido, bio, bairro, cidade, nascimento, modalidades, meta), tema, cores, ícone, Início, modo de jogo, vitrine, treinos e prêmios. Os outros dois aparecem como colegas do Trio das 6h, com o perfil real deles.
- **Resto do time:** "Só olhar, sem conta". Abre o mundo do Yuri, salvo só naquele aparelho (como o app sempre foi).
- A sessão fica no aparelho até **Sair** (em Ajustes, no fim da tela, ou no `/demo`). Sair e entrar com outra conta no mesmo aparelho não mistura nada.
- Editar o perfil: toque na sua foto no Perfil, ou Ajustes › Sua conta › Editar. Capa e bio: Perfil › Editar vitrine. Meta: Perfil › Mudar meta.

Sem o Supabase, cada conta fica salva só no aparelho em que foi usada. Com o Supabase ligado (abaixo), a conta acompanha a pessoa em qualquer aparelho e o perfil de cada um aparece pros outros dois.

Bom saber:

- No mesmo aparelho cabem as três contas, as duas pessoas de cada uma e o visitante: os estados das contas ficam comprimidos e as fotos guardadas uma vez só. Nada de uma conta é apagado pra caber outra.
- Trocar de momento ou de pessoa no `/demo` mantém o seu perfil e a sua personalização (foto, nome, bio, modalidades, meta, vitrine, tela de treino, avisos, tema). "Reiniciar a demonstração" volta os treinos, o passe e o visual ao começo, mas mantém o perfil (identidade, modalidades, meta e privacidade).
- Com o banco ligado: se ele estiver fora do ar na hora de entrar, o app entra assim mesmo (o `/demo` avisa); o que você mudar fica guardado no aparelho e sobe sozinho quando o banco voltar (ou quando você sair e entrar de novo). Se dois aparelhos da mesma conta mexerem ao mesmo tempo, vale o que chegou primeiro no banco e o outro aparelho abre essa versão (nada é sobrescrito com uma cópia velha). Ao voltar pro app (foco ou aba de novo visível), ele relê o banco.
- Entrar pelo IP da rede (`http://<ip>:3000`, sem https) funciona: a senha é conferida em JavaScript quando o navegador não oferece `crypto.subtle`.
- As contas são de teste e vão ser descartadas: os hashes das senhas estão no código público do site e no repositório. Não reaproveite essas senhas.

Trocar as senhas de teste (gera só os hashes):

```bash
TB3_SENHA_YURI=... TB3_SENHA_ROGER=... TB3_SENHA_ANA=... DATABASE_URL=postgres://... node scripts/gen-contas.mjs
npm run gen:sql
```

`DATABASE_URL` é qualquer Postgres com pgcrypto no schema `extensions` (calcula o bcrypt). Num banco que já tem as contas, a migração não troca as senhas (`on conflict do nothing`): atualize a coluna `senha_hash` da tabela `contas` com os hashes novos de `supabase/contas.bcrypt.json`.

## Painel de demonstração (`/demo`)

Uma tela só para o time, que **não existe no app de verdade**. Ela serve para:

- ver **com que conta você entrou** e **sair ou trocar de conta**;
- ver **quem você é agora** (persona, momento da simulação, Premium ligado ou não);
- **trocar de pessoa**: você, ativo (padrão), ou alguém que está começando (o Léo; cada conta tem o seu);
- **escolher o momento**: antes da corrida, depois da corrida, domingo depois do encontro ou fim da temporada;
- **ligar e desligar o Premium**;
- **trocar tema, paleta e modo de jogo** (Zen, Leve, Completo) na hora;
- **reiniciar a demonstração** (volta tudo ao começo);
- abrir qualquer tela pelo **mapa do app**, com todas as rotas agrupadas por fluxo.

Como chegar no painel:

- pelo botão discreto "Painel da demonstração" no fim do Início e do Perfil;
- no computador, pelo link ao lado do quadro do celular;
- atalho escondido: **5 toques seguidos no cabeçalho** de qualquer tela, ou **toque longo na marca** TB3.

## Supabase (opcional)

Sem configuração nenhuma, todo o conteúdo vem do seed em código (`src/data/`), cada conta e o visitante ficam salvos no `localStorage` do aparelho e a senha é conferida no próprio aparelho.

Com o Supabase, as contas entram pelo banco e o estado de cada uma fica nele (abre igual em qualquer aparelho), o perfil de cada um aparece pros outros e o visitante continua salvo por aparelho (tabela `viewer_state`). As telas não sabem qual dos dois está ativo: elas só usam o store (`src/lib/store.tsx`).

**1. Criar as tabelas e as funções** (um dos dois):

- **Integração com o GitHub (recomendado):** no Supabase, **Project Settings → Integrations → GitHub**, ligue ao repositório, ponha **Working directory** = `.` (a pasta que contém `supabase/`), ligue **Deploy to production** na branch `main`. No push seguinte, ela aplica as migrações de `supabase/migrations/` que o banco ainda não tem (a primeira é `20261202160000_tb3_inicial.sql`).
- **Ou colar o SQL:** **SQL Editor → New query**, cole o arquivo `supabase/setup.sql` inteiro e clique em **Run**.

Os dois têm o mesmo conteúdo e podem rodar de novo, ou um depois do outro: recriam as tabelas do seed e mantêm o que é de cada aparelho e de cada conta. As tabelas das contas (`contas`, `sessoes`, `estados`, `perfis`, `tentativas`) têm RLS ligado e nenhuma escrita direta: o app só usa as funções `entrar`, `sair`, `carregar_estado`, `salvar_estado` e `salvar_perfil` (e lê `perfis`). `entrar` bloqueia o usuário por uns minutos depois de 20 senhas erradas em 10 minutos; a sessão vence depois de 60 dias sem uso; `viewer_state` (visitante) aceita até ~3 MB por aparelho.

**Mudou o seed, as contas ou as funções?** Rode `npm run gen:sql` e suba pro GitHub. A integração **só aplica migrações novas** (uma que já rodou não roda de novo, mesmo se o arquivo mudar). Por isso o `gen:sql` não mexe nas migrações que já existem: se o conteúdo mudou, ele cria outra (`<data>_tb3_seed_v<versão>.sql`) com tudo de novo, e o banco chega no mesmo lugar rodando todas em ordem. Quem cola o SQL à mão cola o `supabase/setup.sql` de novo. Se o seed mudou, suba também `SEED_VERSION` em `src/data/seed.ts`: o app ignora tabelas e estados de outra versão (e não mostra seed velho).

**2. Pôr as duas variáveis** (na Vercel: **Settings → Environment Variables**, para Production e Preview; no computador, num `.env.local`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<seu-projeto>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<chave anon ou publishable do projeto>
# (ou NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<chave publishable>; vale uma das duas)
```

As duas ficam em **Project Settings → API** (ou **API Keys**) no Supabase. Depois de pôr as variáveis na Vercel, faça um **Redeploy**: elas entram no código na hora do build.

## Publicar na Vercel (com GitHub)

1. Suba este projeto para um repositório no GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório. O `vercel.json` do projeto já diz que é Next.js (`"framework": "nextjs"`): não precisa mudar comando de build nem pasta. Se a importação tiver criado o projeto como **Other** (o link de importação veio com `framework=other` e a publicação falhou depois do build), confira em **Settings → Build and Deployment → Framework Preset** que está **Next.js**, sem comando de build nem pasta de saída escritos à mão, e faça **Redeploy**.
3. Se for usar o Supabase, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) em **Settings → Environment Variables** e crie as tabelas como na seção acima.
4. Clique em **Deploy**. Cada `git push` na branch principal publica de novo; cada pull request ganha um endereço de prévia.
5. Mande o link para o time. O Yuri, o Roger e a Ana entram com a conta deles; o resto do time toca em "Só olhar, sem conta". No celular, dá para usar **Adicionar à tela de início** e abrir como app (tela cheia, com ícone).

A demonstração não aparece em buscadores (`noindex`).

## Como o código está organizado

| Pasta | O que tem |
| --- | --- |
| `src/app/` | as rotas (uma pasta por tela), o `layout` e o painel `/demo` |
| `src/components/` | componentes comuns: `Screen`, `BottomNav`, `TopBar`, `Avatar`, `XPBar`, `Sheet`, `Toast`, `QR`, `Icon` e outros (veja `docs/COMPONENTES.md`) |
| `src/lib/` | o store (estado e contas), a persistência (aparelho, comprimida, e Supabase), as contas (`contas.ts`, com `pbkdf2.ts` de reserva), relógio da simulação, rotas, tipos, a economia do passe e `pessoa.ts` (artigo e concordância: "do Yuri", "da Ana") |
| `src/data/` | o seed: pessoas, grupos, treinos, passe, dicas; `mundo.ts` (o mundo de cada conta) e `contas.ts` (hashes das senhas) |
| `supabase/` | `setup.sql` (colar no SQL Editor), `migrations/` (a integração com o GitHub aplica), `config.toml` e os hashes bcrypt |
| `src/styles/c.css` | o motor de temas (Petróleo, Simply, Preto e branco, Sóbrio, Neon, Brasa, Noite Dourada) |
| `public/fotos/` | as fotos usadas nas telas |
| `public/icons/` e `public/manifest.webmanifest` | ícone do app e dados para instalar no celular |
| `docs/` | briefing do produto, guia visual, economia e os desenhos de cada tela |

Pilha: Next.js 15 (App Router, Turbopack), React 19 e TypeScript, sem Tailwind. Todas as páginas são client components que leem do store.
