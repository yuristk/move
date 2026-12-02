# TB3 Move Junto · demonstração

App web do **TB3 Move Junto** para o time ver no celular como o app vai ficar, antes de ir para as lojas.

É uma **simulação completa e preenchida**:

- quem abre já entra como **Yuri**, uma pessoa ativa, sem login;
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

## Painel de demonstração (`/demo`)

Uma tela só para o time, que **não existe no app de verdade**. Ela serve para:

- ver **quem você é agora** (persona, momento da simulação, Premium ligado ou não);
- **trocar de pessoa**: Yuri, ativo (padrão), ou alguém que está começando;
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

Sem configuração nenhuma, todo o conteúdo vem do seed em código (`src/data/`) e o estado de cada aparelho fica no `localStorage` do navegador.

Para usar o Supabase, crie um arquivo `.env.local` (ou configure na Vercel) com:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<seu-projeto>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<chave anon/publishable do projeto>
```

Com as duas variáveis, o conteúdo vem das tabelas do Supabase e o estado de cada aparelho é salvo na tabela `viewer_state`. As telas não sabem qual dos dois está ativo: elas só usam o store (`src/lib/store.tsx`).

## Publicar na Vercel (com GitHub)

1. Suba este projeto para um repositório no GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório. A Vercel reconhece o Next.js sozinha: não precisa mudar comando de build nem pasta.
3. Se for usar o Supabase, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` em **Settings → Environment Variables**.
4. Clique em **Deploy**. Cada `git push` na branch principal publica de novo; cada pull request ganha um endereço de prévia.
5. Mande o link para o time. No celular, dá para usar **Adicionar à tela de início** e abrir como app (tela cheia, com ícone).

A demonstração não aparece em buscadores (`noindex`).

## Como o código está organizado

| Pasta | O que tem |
| --- | --- |
| `src/app/` | as rotas (uma pasta por tela), o `layout` e o painel `/demo` |
| `src/components/` | componentes comuns: `Screen`, `BottomNav`, `TopBar`, `Avatar`, `XPBar`, `Sheet`, `Toast`, `QR`, `Icon` e outros (veja `docs/COMPONENTES.md`) |
| `src/lib/` | o store (estado), relógio da simulação, rotas, tipos e a economia do passe |
| `src/data/` | o seed: pessoas, grupos, treinos, passe, dicas |
| `src/styles/c.css` | o motor de temas (Petróleo, Simply, Preto e branco, Sóbrio, Neon, Brasa, Noite Dourada) |
| `public/fotos/` | as fotos usadas nas telas |
| `public/icons/` e `public/manifest.webmanifest` | ícone do app e dados para instalar no celular |
| `docs/` | briefing do produto, guia visual, economia e os desenhos de cada tela |

Pilha: Next.js 15 (App Router, Turbopack), React 19 e TypeScript, sem Tailwind. Todas as páginas são client components que leem do store.
