# Nomes e gênero nas telas (src/app) · para a 2ª etapa das contas

Gerado em 2026-12-02 pela etapa "núcleo das contas". Desde as contas, quem está com o celular
pode ser o **Yuri, o Roger ou a Ana** (src/data/mundo.ts troca os papéis no estado inteiro), e qualquer um pode mudar o
nome, o apelido, a foto e o gênero no perfil. Então as telas **não podem**:

- usar o id `'yuri'` no lugar de `db.meId` (ou de `S.me(db)`);
- escrever "Yuri", "Roger" ou "Ana" fixos (o nome vem de `db.people`, que tem o perfil editado; o artigo vem de `src/lib/pessoa.ts`);
- adivinhar artigo e gênero pelo nome ou pelo id (`p.id === 'ana' ? 'da' : 'do'`, `nome.endsWith('a')`, listas de nomes femininos);
- falar com o usuário no masculino fixo ("Treinar sozinho", "pronto", "bem-vindo"...).

Ajudantes (src/lib/pessoa.ts): `oNome(p)` "o Yuri"/"a Ana", `doNome(p)`, `noNome(p)`, `proNome(p)`, `comNome(p)`,
`ele(p)`, `dele(p)`, `art(p)`, `deArt(p)`, `emArt(p)`, `praArt(p)`, `g(p, 'sozinho', 'sozinha')`,
`gEu(db, 'pronto', 'pronta')` (concorda com quem está com o celular), `listaNomes`, `listaComArtigo`, `listaDo`, `generoDe(p)`.
Pra conferir: entre como **ana** (ou `window.__tb3.entrar('ana', ...)`) e veja a tela; o Yuri aparece como colega.

**Já corrigido nesta etapa (src/lib, src/data, src/components):** pódio "Você tá empatado/empatada com o/a ..." e
"Mais 1 treino e você empata com o/a ..." (selectors.podio), rótulo "sozinho/sozinha" da vitrine (selectors.vitrine),
missão "Vá a 1 encontro TB3 · Domingo, 7h, com ..." (economy.gerarMissoes, sem a própria pessoa), textos do seed
(src/data/mundo.ts troca nomes com artigo e concordância), "Caminhada sozinho/sozinha" do seed e o "você chega cansado/cansada"
da receita. Também nesta etapa: /acesso, /demo (conta, persona e momentos com os nomes do mundo) e o "Sair" do /config.

Observação: as falas de nutricionista (Roger e Ana como autores de dicas e receitas, a voz do treino, anfitriões dos
encontros) continuam sendo deles em todos os mundos (identidade). Ali os ids `'roger'`/`'ana'` estão certos; só
o **nome, a foto e o artigo** precisam vir de `db.people` (`S.pessoa(db, 'ana')`) e de `pessoa.ts`, porque a Ana
pode mudar o nome e a foto, e na conta da Ana ela é quem está com o celular (a tela pode preferir "Sua dica" ou "você").


## A. Id 'yuri' fixo (use db.meId) (10)

| Onde | Trecho |
|---|---|
| `src/app/demo/componentes/page.tsx:35` | `<Avatar person="yuri" size="l" />` |
| `src/app/demo/componentes/page.tsx:40` | `<AvatarStack people={['yuri', 'roger', 'ana', 'ju', 'duda', 'marcos']} size="s" ring="grupo" max={4} l…` |
| `src/app/demo/page.tsx:19` | `{ id: 'yuri', nome: 'Ativo', sobre: 'Padrão. Treina com o Trio das 6h, passe no nível …` |
| `src/app/demo/page.tsx:38` | `const pessoaDaConta = db.people.find((x) => x.id === (conta ?? 'yuri'))` |
| `src/app/demo/page.tsx:52` | `const rostos = pessoaDaConta ? { ...rostosSeed, yuri: { nome: nomeCurto(pessoaDaConta), foto: pessoaDaConta.foto } } : rostosSee…` |
| `src/app/demo/page.tsx:55` | `return p.id === 'yuri' ? '${nomeCurto(pessoaDaConta) \|\| n \|\| 'Yuri'} · ativo' : n ? '${n} · come…` |
| `src/app/demo/page.tsx:60` | `const momento = db.persona === 'yuri' ? momentoAtual(db) : undefined` |
| `src/app/treinar/ao-vivo/_lib/sala.ts:217` | `const corrida: Record<string, number> = { yuri: 372, roger: 364, ana: 371, ju: 395, duda: 378, marcos: 384, lucas: 366, le…` |
| `src/app/treinar/ao-vivo/_lib/sala.ts:218` | `const caminhada: Record<string, number> = { yuri: 670, roger: 650, ana: 662, ju: 690, marcos: 700, lucas: 680, leo: 760, dud…` |
| `src/app/treinar/resumo/_lib/treino.ts:380` | `const preview = !novo && db.persona === 'yuri'` |

## B. Nome fixo ou heurística de artigo/gênero pelo nome (use db.people + src/lib/pessoa.ts) (102)

| Onde | Trecho | Tipo |
|---|---|---|
| `src/app/(inicio)/_components/Header.tsx:27` | `…Name="c-av me" src={me?.foto \|\| '/fotos/av1.jpg'} alt={'Foto ${me?.id === 'ana' ? 'da' : 'do'} ${nome}'} style={{ width: 52, height: 52 }} />` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/(inicio)/_components/w/Proximo.tsx:172` | `const rotulo = convite && de && eu === null ? 'Convite ${de.id === 'ana' ? 'da' : 'do'} ${de.nome}' : 'Próximo treino${info.grupo ? ' ${doGrupo…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/(inicio)/_components/w/Sequencia.tsx:246` | `{g && de ? 'Ver o convite ${de.id === 'ana' ? 'da' : 'do'} ${de.nome} pro ${g.nome}' : 'Achar um grupo'}` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/(inicio)/_lib/inicio.ts:50` | `const fem = ['ana', 'ju', 'duda', 'bia', 'carla', 'patricia', 'renata', 'luciana…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/(inicio)/_lib/inicio.ts:51` | `return '${fem.includes(p.id) \|\| /a$/.test(p.nome) ? 'a' : 'o'} ${p.nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/(inicio)/_lib/inicio.ts:57` | `return '${fem ? 'da' : 'do'} ${g.nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/agenda/page.tsx:302` | `{me.nome} chamou {g ? '${doGrupo(g).startsWith('da') ? 'a' : 'o'} ${g.nome}' : extras.length ? S.juntarNomes(db, extras) : 'pra trein…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/atividades/_components/Folhas.tsx:39` | `const FEM = ['Ana', 'Jú', 'Duda', 'Bia', 'Carla', 'Thaís', 'Thais']` | nome fixo |
| `src/app/atividades/_components/Folhas.tsx:44` | `…ps[0].id === meId ? 'Seu treino' : 'Treino ${FEM.includes(ps[0].nome) ? 'da' : 'do'} ${ps[0].nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/atividades/_components/Folhas.tsx:134` | `const art = (n: string) => (['Ana', 'Jú', 'Duda', 'Bia'].includes(n) ? 'a' : 'o')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/atividades/_components/Folhas.tsx:206` | `…pen={open} onClose={onClose} eyebrow={'Post ${art(autor.nome) === 'a' ? 'da' : 'do'} ${autor.nome}'} title="Opções do post">` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/atividades/_components/PostCard.tsx:159` | `…Opções do post ${['Ana', 'Jú', 'Duda', 'Bia'].includes(it.autor.nome) ? 'da' : 'do'} ${it.autor.nome}: silenciar ${['Ana', 'Jú', 'Duda', 'Bia'].includ…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/atividades/_components/PostCard.tsx:160` | `…mentar no post ${['Ana', 'Jú', 'Duda', 'Bia'].includes(it.autor.nome) ? 'da' : 'do'} ${it.autor.nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/atividades/_components/PostCard.tsx:446` | `…rEu ? 'sua' : '${['Ana', 'Jú', 'Duda', 'Bia'].includes(it.autor.nome) ? 'da' : 'do'} ${it.autor.nome}'}'} />}` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/atividades/_lib/feed.ts:201` | `const art = (p: Person) => (['Ana', 'Jú', 'Duda', 'Bia', 'Carla', 'Thaís', 'Thais'].includes(p.nome) ? 'pra' :…` | nome fixo |
| `src/app/avisos/_components/Cartoes.tsx:221` | `… art = (nome: string) => (['Ana', 'Jú', 'Duda', 'Bia'].includes(nome) ? 'a' : 'o')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/avisos/_components/Cartoes.tsx:317` | `…}</b></> : <>Avisamos {['Ana', 'Jú', 'Duda', 'Bia'].includes(de.nome) ? 'a' : 'o'} {de.nome} que não dá</>, { action: { label: 'Ver agenda', onClick: …` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/avisos/_components/Cartoes.tsx:320` | `…aria-label={'Convite ${['Ana', 'Jú', 'Duda', 'Bia'].includes(de.nome) ? 'da' : 'do'} ${de.nome} pra ${mod.toLowerCase()}, ${s.quando.toLowerCase()}'}>` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/avisos/_components/Cartoes.tsx:665` | `aria: 'Dica nova ${quem ? '${quem === 'Ana' ? 'da' : 'do'} ${quem}' : ''}, ${quandoDia(db, n.em)}: ${n.titulo.repl…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/boas-vindas/_components/ConviteBanner.tsx:28` | `…className="c-card hi" aria-label={'Convite d${/a$/i.test(pessoa.nome) ? 'a' : 'o'} ${pessoa.nome}'} style={{ flexDirection: 'row', alignItems: 'center…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/cadastro/_lib/entrada.ts:8` | `const FEM = new Set(['ana', 'ju', 'duda', 'bia', 'carla', 'carol', 'patricia', 'renata…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/cadastro/_lib/entrada.ts:12` | `export const comArtigo = (p: Person) => '${ele(p) === 'Ela' ? 'a' : 'o'} ${p.nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/comeco/_components/Cartoes.tsx:226` | `const artigo = (p: Person) => (ele(p) === 'Ela' ? 'a' : 'o')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/comeco/_components/Cartoes.tsx:401` | `…'${primeira ? 'Primeira dica' : 'Dica do dia'}${autor ? ' d${autor.id === 'ana' \|\| /a$/.test(autor.nome) ? 'a' : 'o'} ${autor.nome}' : ''}'} style={{ …` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/comeco/_components/Folhas.tsx:12` | `const artigo = (p: Person) => (ele(p) === 'Ela' ? 'a' : 'o')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/comeco/_lib/comeco.ts:36` | `const FEM = new Set(['ana', 'ju', 'duda', 'bia', 'carla', 'carol', 'patricia', 'renata…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/comeco/page.tsx:125` | `…img className="c-av me" src={eu.foto} alt={'Foto d${ele(eu) === 'Ela' ? 'a' : 'o'} ${c.nome}'} style={{ width: 52, height: 52 }} />` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/config/page.tsx:249` | `<img className="c-av m" src={me.foto} alt={'Foto ${me.nome === 'Yuri' ? 'do' : 'de'} ${me.nome}'} style={{ borderColor: '#FFFFFF' }} /…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/demo/page.tsx:55` | `return p.id === 'yuri' ? '${nomeCurto(pessoaDaConta) \|\| n \|\| 'Yuri'} · ativo' : n ? '${n} · começando' : p.nome` | nome fixo |
| `src/app/demo/page.tsx:135` | `…e igual em qualquer aparelho' : 'Salva neste aparelho') : 'O mundo do Yuri, salvo só neste aparelho'}</span>` | nome fixo |
| `src/app/demo/page.tsx:170` | `<span className="c-d c-h2">{nomeCurto(me) \|\| 'Yuri'}</span>` | nome fixo |
| `src/app/demo/page.tsx:229` | `…span className="c-xs c-mute">a história {doNome(pessoaDaConta) \|\| 'do Yuri'}</span>` | nome fixo |
| `src/app/dicas/[id]/page.tsx:404` | `const quizDe = a.ids.length > 1 ? 'Quiz do Roger e da Ana' : 'Quiz ${a.da}'` | nome fixo |
| `src/app/dicas/[id]/page.tsx:700` | `{ id: 'roger', nome: 'Roger', fotos: [roger] },` | nome fixo |
| `src/app/dicas/[id]/page.tsx:701` | `{ id: 'ana', nome: 'Ana', fotos: [ana] },` | nome fixo |
| `src/app/dicas/_components/MandarSheet.tsx:27` | `export const doGrupo = (nome: string) => '${feminino(nome) ? 'da' : 'do'} ${nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/dicas/_components/MandarSheet.tsx:79` | `Mandado no mural {feminino(g.nome) ? 'da' : 'do'} <b>{g.nome}</b>` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/dicas/_lib/dicas.ts:62` | `da: string // "da Ana", "do Roger", "do Roger e da Ana"` | nome fixo |
| `src/app/dicas/page.tsx:270` | `<img className="c-av s" src={roger?.foto ?? '/fotos/av8.jpg'} alt="Roger" style={{ borderColor: 'var(--c-inv-line)' }} />` | nome fixo |
| `src/app/dicas/page.tsx:280` | `<img className="c-av s" src={ana?.foto ?? '/fotos/ana.jpg'} alt="Ana" style={{ borderColor: 'var(--c-inv-line)' }} />` | nome fixo |
| `src/app/evolucao/page.tsx:306` | `<Avatar person={me} size={44} ring="eu" alt={'Foto ${me.nome === 'Ana' ? 'da' : 'do'} ${me.nome}'} />` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/grupos/_lib/grupos.ts:69` | `…rt const comArtigo = (p: Person \| undefined) => (p ? '${ehFeminino(p) ? 'a' : 'o'} ${p.nome}' : '')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/grupos/_lib/grupos.ts:71` | `…ort const deArtigo = (p: Person \| undefined) => (p ? '${ehFeminino(p) ? 'da' : 'do'} ${p.nome}' : '')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/grupos/_lib/grupos.ts:145` | `const GRUPO_FEM = new Set(['caminhada', 'caminha', 'corrida', 'raia', 'turma', 'galera', 'na…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/grupos/_lib/grupos.ts:147` | `…Group, 'nome'>) => (GRUPO_FEM.has(g.nome.split(' ')[0].toLowerCase()) ? 'a' : 'o')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/grupos/_lib/grupos.ts:149` | `…const doGrupo = (g: Pick<Group, 'nome'>) => '${artigoGrupo(g) === 'a' ? 'da' : 'do'} ${g.nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/grupos/_lib/grupos.ts:153` | `… doGrupoCurto = (g: Pick<Group, 'nome'>) => '${artigoGrupo(g) === 'a' ? 'da' : 'do'} ${nomeCurto(g)}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/passe/fim/page.tsx:170` | `<img src="/fotos/hero.jpg" alt="Roger, Ana e Yuri correndo juntos ao amanhecer" style={{ objectPosition: '50% 36…` | nome fixo |
| `src/app/passe/nivel/_components/PasseLeve.tsx:262` | `…inicio)}, ' : ''}no encontro do <b style={{ color: 'var(--c-text)' }}>Roger e da Ana</b> ou num parceiro. Leve documento com foto.` | nome fixo |
| `src/app/passe/nivel/_components/pecas.tsx:268` | `…cumento com foto no encontro do <b style={{ color: 'var(--c-text)' }}>Roger e da Ana</b> ou num parceiro. Sem correio.` | nome fixo |
| `src/app/perfil/_components/VitrinePreview.tsx:39` | `…to} size={lado} anel={5} aro="var(--c-card)" aroW={3} alt={'Foto ${me.nome === 'Yuri' ? 'do' : 'de'} ${me.nome}${moldura ? ' com a moldura ${moldura.n…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/perfil/_lib/perfil.ts:120` | `const fem = ['Ana', 'Jú', 'Duda', 'Bia', 'Carla', 'Patrícia', 'Renata', 'Luciana…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/perfil/_lib/perfil.ts:121` | `return '${fem.includes(nome) \|\| nome.endsWith('a') ? 'a' : 'o'} ${nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/perfil/page.tsx:194` | `….foto} size={104} anel={4} aro="var(--c-bg)" aroW={4} alt={'Foto ${me.nome === 'Yuri' ? 'do' : 'de'} ${me.nome}${v.moldura ? ' com a moldura ${v.moldu…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/perfil/page.tsx:789` | `return '${/a$/.test(p) ? 'da' : 'do'} ${p}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/personalizar/cores/page.tsx:126` | `…&& ['Sua cor', 'Maré', 'Noite na Praça', 'Noite Dourada'].includes(n) ? 'da' : 'do'} ${n ?? ''}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/personalizar/inicio/page.tsx:502` | `return 'Ana ou Roger'` | nome fixo |
| `src/app/personalizar/page.tsx:171` | `const voz = tt.voz === 'nenhuma' ? 'sem voz' : 'voz ${tt.voz === 'ana' ? 'da Ana' : 'do Roger'}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/personalizar/tela-treino/page.tsx:103` | `const vozNome = tt.voz === 'ana' ? 'da Ana' : tt.voz === 'roger' ? 'do Roger' : null` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/personalizar/tela-treino/page.tsx:107` | `const vozPessoa = tt.voz === 'ana' ? ana : tt.voz === 'roger' ? roger : null` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/personalizar/tela-treino/page.tsx:215` | `… tt.volume)) toast('Esse aparelho não fala pelo navegador. A ${tt.voz === 'ana' ? 'Ana' : 'voz do Roger'} diria: “${fala.texto}”')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/personalizar/tela-treino/page.tsx:522` | `const p = v === 'ana' ? ana : v === 'roger' ? roger : null` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/personalizar/tela-treino/page.tsx:524` | `…oz: v }, { campo: null, texto: v === 'nenhuma' ? 'Sem voz' : 'Voz ${v === 'ana' ? 'da Ana' : 'do Roger'}' })}>` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/premium/page.tsx:319` | `<span className="c-stk" role="img" aria-label="Roda de conversa com Roger e Ana e seus dados" style={{ display: 'flex', flexDirection: 'column' }}>` | nome fixo |
| `src/app/premium/page.tsx:324` | `…d style={{ padding: '6px 8px 6px 0', verticalAlign: 'top' }}>Roda com Roger e Ana e histórico completo</td>` | nome fixo |
| `src/app/profissionais/[id]/page.tsx:142` | `toast(antes ? <>Tirou {ela ? 'a' : 'o'} <b>{nome}</b> dos seus profissionais</> : <>Salvou {ela ? 'a' : 'o'…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/profissionais/[id]/page.tsx:198` | `…m" aria-pressed={p.salvo} aria-label={p.salvo ? '${nome} tá salv${ela ? 'a' : 'o'}. Tirar dos seus profissionais' : 'Salvar ${ela ? 'a' : 'o'} ${nome}…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/profissionais/[id]/page.tsx:342` | `…: turmaOutro && outroPro ? 'Sua aula tá marcada com ${ehEla(outroPro) ? 'a' : 'o'} ${primeiroNome(outroPro)}. Escolhe aqui pra trocar' : 'Escolhe a tu…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/profissionais/[id]/page.tsx:358` | `{amigo ? ' · ${amigo.id === 'ana' \|\| amigo.nome.endsWith('a') \|\| amigo.id === 'ju' ? 'a' : 'o'} ${amigo.…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/profissionais/[id]/page.tsx:399` | `…me="c-card" aria-label={'Como ${nutri ? 'marcar' : 'contratar'} ${ela ? 'a' : 'o'} ${nome} em 3 passos'} style={{ gap: 14 }}>` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/profissionais/[id]/page.tsx:560` | `…a ?? 0)} de 5 · ${p.avaliacoes} avaliações'} title={'Avaliações ${ela ? 'da' : 'do'} ${nome}'}>` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/profissionais/page.tsx:78` | `<img className="c-av s" src={roger?.foto ?? '/fotos/av8.jpg'} alt="Roger" />` | nome fixo |
| `src/app/profissionais/page.tsx:80` | `<img className="c-av s" src={ana?.foto ?? '/fotos/ana.jpg'} alt="Ana" />` | nome fixo |
| `src/app/profissionais/page.tsx:406` | `…ce aqui sem preço, desconto ou cupom. Entra por critério público, sem Roger e sem Ana.` | nome fixo |
| `src/app/rotinas/_lib/rotinas.ts:237` | `return p ? 'com ${p.id === 'ana' \|\| p.nome.endsWith('a') ? 'a' : 'o'} ${p.nome}' : ''` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/rotinas/_lib/rotinas.ts:300` | `const fem = primeiro.endsWith('a')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/rotinas/page.tsx:454` | `…ncipal.min} min!”.{criador && criador.id !== db.meId ? ' ${criador.id === 'ana' \|\| criador.nome.endsWith('a') ? 'A' : 'O'} ${criador.nome} segue ${met…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/_lib/aparelho.ts:71` | `const escolha = vs.find((v) => (quem === 'ana' ? FEM : MASC).test(v.name)) ?? vs[0]` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/_lib/aparelho.ts:73` | `u.pitch = quem === 'ana' ? 1.12 : 0.88` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/_lib/texto.ts:7` | `return /a$/.test(n) && !/(luca\|joshua\|nikita)$/.test(n)` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/_lib/texto.ts:12` | `export const oa = (nome: string) => '${feminino(nome) ? 'a' : 'o'} ${nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/_lib/texto.ts:14` | `…> '${/^(caminhada\|corrida\|turma\|galera\|natação\|academia)/i.test(nome) ? 'da' : 'do'} ${nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/page.tsx:83` | `if (r.deId === me.id \|\| r.deId === 'sistema' \|\| r.deId === 'ana' && r.tipo === 'sistema') continue` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/page.tsx:311` | `<span>{sistema.deId === 'ana' \|\| sistema.deId === 'roger' ? 'Voz ${sistema.deId === 'ana' ? 'da Ana'…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/academia/page.tsx:369` | `…c sm in" aria-label={'Chamar ${praChamar.person.nome.match(/(a\|ú)$/i) ? 'a' : 'o'} ${praChamar.person.nome} pro treino'} style={{ padding: '0 14px', g…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/ao-vivo/_components/SalaSheets.tsx:189` | `{ id: 'ana', t: 'Ana', foto: S.pessoa(db, 'ana')?.foto },` | nome fixo |
| `src/app/treinar/ao-vivo/_components/SalaSheets.tsx:190` | `{ id: 'roger', t: 'Roger', foto: S.pessoa(db, 'roger')?.foto },` | nome fixo |
| `src/app/treinar/ao-vivo/_lib/sala.ts:107` | `export const artigo = (nome: string) => (/^\S*a\b/i.test(nome.trim()) ? 'a' : 'o')` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/ao-vivo/_lib/voz.ts:25` | `const escolha = vs.find((v) => (quem === 'ana' ? FEM : MASC).test(v.name)) ?? vs[0]` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/ao-vivo/_lib/voz.ts:27` | `u.pitch = quem === 'ana' ? 1.12 : 0.88` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/ao-vivo/page.tsx:515` | `{recado.tipo === 'voz' ? 'Voz ${recado.deId === 'ana' ? 'da Ana' : 'do Roger'}' : nomeDe(recado.deId)} · agora` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/ao-vivo/page.tsx:863` | `const p = r.deId === 'ana' \|\| r.deId === 'roger' \|\| r.deId === db.meId \|\| c.outros.some((o) => o.…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/ao-vivo/page.tsx:870` | `{r.tipo === 'voz' ? 'Voz ${r.deId === 'ana' ? 'da Ana' : 'do Roger'}' : nomeDe(r.deId)} · {fmtTempo(r.em)}` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/entrar/page.tsx:139` | `const vozNome = tt.voz === 'ana' ? 'voz da Ana' : tt.voz === 'roger' ? 'voz do Roger' : 'sem voz'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/resumo/_lib/treino.ts:62` | `const fem = ['ana', 'ju', 'duda', 'bia', 'carla', 'patricia', 'renata', 'luciana…` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/resumo/_lib/treino.ts:63` | `return '${fem ? 'a' : 'o'} ${p.nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/resumo/_lib/treino.ts:68` | `const fem = /a$/.test(p1) && !['tema', 'dia', 'programa'].includes(p1)` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/resumo/_lib/treino.ts:69` | `return '${fem ? 'da' : 'do'} ${nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/resumo/_lib/treino.ts:301` | `const art = /a$/.test(p1) && !masc.has(p1) ? 'a' : 'o'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/surpresa/_lib/surpresa.ts:51` | `…'${/^(caminhada\|corrida\|turma\|galera\|natação\|academia)/i.test(g.nome) ? 'da' : 'do'} ${g.nome}'` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/surpresa/page.tsx:256` | `…ck={() => setVer(r)} aria={'Registro ${r.person.nome.match(/(a\|ú)$/i) ? 'da' : 'do'} ${r.person.nome} às ${horaCurta(r.em)}${r.texto ? ': ${r.texto}' …` | `heurística de artigo/gênero pelo nome ou id` |
| `src/app/treinar/surpresa/page.tsx:361` | `…r ? (eu ? 'Seu registro' : 'Registro ${r.person.nome.match(/(a\|ú)$/i) ? 'da' : 'do'} ${r.person.nome}') : ''}` | `heurística de artigo/gênero pelo nome ou id` |

## C. Roger e Ana como nutricionistas (identidade: o id está certo; nome, foto e artigo devem vir de db.people e pessoa.ts) (38)

| Onde | Trecho |
|---|---|
| `src/app/(inicio)/_components/w/Dica.tsx:15` | `…w${p.size === 'P' ? ' sm' : ''}'} href={R.dicas} aria-label="Dicas do Roger e da Ana. Ver dicas">` |
| `src/app/(inicio)/_components/w/Dica.tsx:17` | `<span className="c-b">As dicas do Roger e da Ana ficam em Dicas.</span>` |
| `src/app/(inicio)/_components/w/Dica.tsx:23` | `const nomeAutor = autor ? autor.nome : 'Roger e Ana'` |
| `src/app/(inicio)/_components/w/Dica.tsx:27` | `<AvatarStack people={['roger', 'ana']} size="s" label="Roger e Ana, nutricionistas" />` |
| `src/app/avisos/_components/Cartoes.tsx:653` | `const quem = tip ? (tip.autorId === 'ambos' ? 'Roger e Ana' : autor?.nome ?? '') : ''` |
| `src/app/config/_components/Folhas.tsx:331` | `['Dicas de alimentação', 'Orientação geral, não substitui consulta. Roger e Ana são nutricionistas e sócios do TB3: não conduzem treino.'],` |
| `src/app/config/page.tsx:191` | `{ k: 'dicas', titulo: 'Dicas novas', sub: 'Ana e Roger', label: 'Dicas novas da Ana e do Roger, depois do treino' },` |
| `src/app/dicas/[id]/page.tsx:75` | `const comArtigo = (a: Autor) => (a.ids.length > 1 ? 'O Roger e a Ana' : a.ids[0] === 'roger' ? 'O ${a.nome}' : 'A ${a.nome}')` |
| `src/app/dicas/[id]/page.tsx:220` | `<span className="c-d c-h2">{a.ids.length > 1 ? 'Roger e Ana' : 'Dica ${a.da}'}</span>` |
| `src/app/dicas/[id]/page.tsx:232` | `<Bolha quem="Roger" foto={S.pessoa(db, 'roger')?.foto ?? '/fotos/av8.jpg'} texto={t.eleDisse.…` |
| `src/app/dicas/[id]/page.tsx:233` | `<Bolha quem="Ana" foto={S.pessoa(db, 'ana')?.foto ?? '/fotos/ana.jpg'} texto={t.eleDisse.ana}…` |
| `src/app/dicas/[id]/page.tsx:862` | `<p className="c-mute">Pode ter saído da lista. As do Roger e da Ana estão todas em Dicas.</p>` |
| `src/app/dicas/_components/ColecaoSheet.tsx:18` | `<Sheet open={open} onClose={onClose} eyebrow="Dicas do Roger e da Ana" title="Coleção de cartas">` |
| `src/app/dicas/_lib/dicas.ts:72` | `if (autorId === 'ambos') return { nome: 'Roger e Ana', da: 'do Roger e da Ana', foto: ana?.foto ?? '/fotos/ana.jpg', foto…` |
| `src/app/dicas/_lib/dicas.ts:74` | `const nome = p?.nome ?? (autorId === 'roger' ? 'Roger' : 'Ana')` |
| `src/app/dicas/page.tsx:100` | `…uemNovas = autoresNovas.has('roger') && autoresNovas.has('ana') ? 'do Roger e da Ana' : autoresNovas.has('roger') ? 'do Roger' : 'da Ana'` |
| `src/app/dicas/page.tsx:138` | `<section className="c-list" aria-label="Receitas do Roger e da Ana">` |
| `src/app/dicas/page.tsx:156` | `…. Põe mais um tema aqui embaixo.' : 'Ainda não tem dica desse tema. O Roger e a Ana soltam uma nova a cada treino.'}` |
| `src/app/dicas/page.tsx:202` | `<img className="c-av m" src={roger?.foto ?? '/fotos/av8.jpg'} alt="Roger, nutricionista" />` |
| `src/app/dicas/page.tsx:204` | `<img className="c-av m" src={ana?.foto ?? '/fotos/ana.jpg'} alt="Ana, nutricionista" />` |
| `src/app/dicas/page.tsx:216` | `<span className="c-mute">Do Roger e da Ana, nutricionistas</span>` |
| `src/app/dicas/page.tsx:272` | `<b>Roger:</b> {minuscula(eleDisse.eleDisse.roger)}` |
| `src/app/dicas/page.tsx:277` | `<b>Ana:</b> {minuscula(eleDisse.eleDisse.ana)}` |
| `src/app/layout.tsx:11` | `…por QR code, mapa ao vivo, cartão do treino e dicas de alimentação do Roger e da Ana. Demonstração para o time.',` |
| `src/app/passe/resgate/page.tsx:375` | `…'ana')?.foto ?? '/fotos/ana.jpg'} alt={'${dica.autorId === 'roger' ? 'Roger' : 'Ana'}, nutricionista'} />` |
| `src/app/passe/resgate/page.tsx:378` | `{dica.autorId === 'roger' ? 'Roger' : 'Ana'}: {dica.titulo.charAt(0).toLowerCase() + dica.titulo.slice(1)}` |
| `src/app/perfil/_components/Folhas.tsx:419` | `const autor = (id: string) => (id === 'ambos' ? 'Roger e Ana' : S.pessoa(db, id)?.nome ?? '')` |
| `src/app/personalizar/inicio/_components/Previa.tsx:95` | `{autor?.nome ?? 'Roger e Ana'} · orientação geral` |
| `src/app/personalizar/tela-treino/page.tsx:258` | `? 'Voltar ao padrão: 5 dados, grande, com mapa e a voz do Roger. Seus treinos não mudam.'` |
| `src/app/personalizar/widgets/_lib/modelos.ts:39` | `…-m', nome: 'Dica do dia', tamanho: 'Médio', sobre: 'Uma dica curta do Roger ou da Ana, sempre com "Orientação geral, não substitui consulta".', img: M…` |
| `src/app/personalizar/widgets/_lib/modelos.ts:53` | `{ id: 'dica', nome: 'Dica do dia', tamanho: '4×2', sobre: 'Dica do Roger ou da Ana, com "Orientação geral, não substitui consulta".', img: M('andro…` |
| `src/app/personalizar/widgets/page.tsx:36` | `…modeloIos: 'dica-m', modeloAndroid: 'dica', sobre: 'Uma dica curta do Roger ou da Ana, sempre com “Orientação geral, não substitui consulta”. Toque ab…` |
| `src/app/personalizar/widgets/page.tsx:70` | `const autorDica = dica ? (dica.autorId === 'ambos' ? 'Roger e Ana' : S.pessoa(db, dica.autorId)?.nome ?? '') : ''` |
| `src/app/profissionais/[id]/page.tsx:552` | `… 'ela' : 'ele'}.' : 'Aula paga é direto com ${ela ? 'ela' : 'ele'}.'} Roger e Ana são sócios da TB3. A TB3 cobra uma taxa fixa mensal dos profissionai…` |
| `src/app/profissionais/page.tsx:83` | `Roger e Ana são sócios da TB3. A TB3 cobra uma taxa fixa mensal dos profissionai…` |
| `src/app/receitas/[id]/page.tsx:676` | `<p className="c-mute">As receitas do Roger e da Ana estão todas em Dicas.</p>` |
| `src/app/treinar/resumo/_components/DicaTreino.tsx:18` | `const AUTOR = { ana: { nome: 'da Ana', foto: '/fotos/ana.jpg', alt: 'Ana, nutricionista' }, roger: { nome: 'do Ro…` |
| `src/app/treinar/resumo/_lib/ajustes.ts:30` | `{ id: 'dica', nome: 'Dica depois do treino', texto: 'Do Roger ou da Ana' },` |

## D. Texto que fala com o usuário no masculino (use gEu(db, m, f) ou g(pessoa, m, f); confira cada um: alguns falam de outra pessoa) (59)

| Onde | Trecho | Palavra |
|---|---|---|
| `src/app/(inicio)/_components/w/TreinarJunto.tsx:54` | Treinar sozinho | sozinho |
| `src/app/(inicio)/_lib/inicio.ts:169` | `if (d.tipo === 'sozinho') return '${base}: treino sozinho'` | sozinho |
| `src/app/(inicio)/_lib/inicio.ts:174` | `if (d.tipo === 'sozinho') return '${nome}, ${d.numero}: treino sozinho'` | sozinho |
| `src/app/(inicio)/_lib/inicio.ts:231` | `frase = dif === 0 ? 'Você tá empatado com ${comArtigo(acima.person)}.' : 'Mais ${dif} ${dif === 1 ? 'treino' …` | empatado |
| `src/app/(inicio)/_lib/inicio.ts:232` | `…ase = linhas[1] && linhas[1].treinos === linhas[0].treinos ? 'Você tá empatado com ${comArtigo(linhas[1].person)}.' : 'Você é quem mais apareceu no mê…` | empatado |
| `src/app/agenda/_lib/agenda.ts:88` | `if (i.sozinho) return 'você sozinho'` | sozinho |
| `src/app/agenda/mes/page.tsx:100` | `const desc = [mk.grupo && 'treino do grupo', mk.sozinho && 'treino sozinho', mk.evento && 'evento TB3', mk.dobro && 'fim de sema…` | sozinho |
| `src/app/agenda/page.tsx:386` | `… && i.event.cidade !== 'online' ? ', em ${i.event.cidade}' : ''}' : i.sozinho ? 'você tem ${nomeModalidade(i.session!.modalidade).toLowerCase()} sozin…` | sozinho |
| `src/app/atividades/_components/Folhas.tsx:116` | `…ta.length && <p className="c-sm c-mute">Ninguém comentou ainda. Manda o primeiro: só o pessoal do treino e do grupo vê.</p>}` | o primeiro |
| `src/app/boas-vindas/page.tsx:136` | `Ninguém começa <span className="c-ta">sozinho.</span>` | sozinho |
| `src/app/config/_components/Folhas.tsx:177` | `['m', 'Ele · sozinho'],` | sozinho |
| `src/app/config/page.tsx:197` | `{ k: 'passe', titulo: 'Passe', sub: 'prêmio pronto', label: 'Quando um prêmio do passe fica pronto', so: 'passe' },` | pronto |
| `src/app/evolucao/_lib/evolucao.ts:264` | `…{n}'}, ${plural(x.length, 'treino', 'treinos')} (${g} em grupo, ${so} sozinho)${hoje ? ' e o treino de hoje marcado' : ''}',` | sozinho |
| `src/app/evolucao/_lib/evolucao.ts:299` | `…- 1]}: ${plural(x.length, 'treino', 'treinos')} (${g} em grupo, ${so} sozinho)',` | sozinho |
| `src/app/evolucao/_lib/evolucao.ts:354` | `…os'} em grupo${grupo.length ? ' (dias ${nomesDias(grupo)})' : ''} e ${sozinho.length} sozinho${sozinho.length ? ' (dias ${nomesDias(sozinho)})' : ''}.…` | sozinho |
| `src/app/evolucao/_lib/evolucao.ts:366` | `'em-casa': { src: '/fotos/tenis.jpg', alt: 'Tênis pronto pra treinar em casa', pos: 'center 50%' },` | pronto |
| `src/app/grupos/_components/GrupoSecoes.tsx:415` | `<span className="c-xs c-mute">convidado, ainda não entrou</span>` | convidado |
| `src/app/grupos/_components/GrupoSecoes.tsx:544` | `…gth === 0 && <p className="c-sm c-mute">Ninguém escreveu ainda. Manda o primeiro recado.</p>}` | o primeiro |
| `src/app/passe/abrir/_components/Restante.tsx:23` | `cupom: 'Turma escolhida · cupom pronto',` | pronto |
| `src/app/passe/abrir/_components/Restante.tsx:78` | `: 'Quando você chegar num nível novo, o prêmio aparece aqui, pronto pra abrir.'}` | pronto |
| `src/app/passe/abrir/page.tsx:302` | `…{total}: ${prox.item ? nomeItem(prox.item) : nomePremio(db, prox.r)}, pronto pra abrir'} style={{ flexDirection: 'row', alignItems: 'center', gap: 12,…` | pronto |
| `src/app/passe/lista/page.tsx:378` | `…? 'falta escolher a turma' : e === 'ativar' ? 'falta ativar' : e === 'pronto' ? 'pronto pra abrir' : e === 'cupom' ? 'turma escolhida' : ''` | pronto |
| `src/app/passe/missoes/page.tsx:233` | `Esqueceu? Domingo, 23h59, o app resgata sozinho.` | sozinho |
| `src/app/passe/missoes/page.tsx:237` | `…issão aberta fica pronta, ela cai aqui. Domingo, 23h59, o app resgata sozinho.</p>` | sozinho |
| `src/app/passe/nivel/_components/PasseLeve.tsx:227` | `<>Cada treino conta, sozinho ou com o grupo. Os 6 primeiros contam em dobro.</>` | sozinho |
| `src/app/passe/nivel/_components/Trilha.tsx:68` | `return 'pronto pra abrir'` | pronto |
| `src/app/passe/nivel/_components/pecas.tsx:196` | `{prontos.length} {prontos.length === 1 ? 'prêmio pronto' : 'prêmios prontos'} pra abrir` | pronto |
| `src/app/passe/resgate/_components/Ingresso.tsx:237` | `….filter(Boolean).length} em grupo e ${trava.filter((g) => !g).length} sozinho'} style={{ gap: 4 }}>` | sozinho |
| `src/app/passe/resgate/page.tsx:554` | `…lock) ? 'retira a partir de ${diaSemanaCurto(r.retirarAPartirDe)}' : 'pronto pra retirar'}` | pronto |
| `src/app/perfil/_components/VitrinePreview.tsx:104` | `…== 'emGrupo' ? <i className="c-dot" aria-hidden="true" /> : n.id === 'sozinho' ? <i className="c-dot s" aria-hidden="true" /> : null}` | sozinho |
| `src/app/perfil/page.tsx:273` | `{n.id === 'emGrupo' ? <i className="c-dot" /> : n.id === 'sozinho' ? <i className="c-dot s" /> : null}` | sozinho |
| `src/app/perfil/page.tsx:280` | `…diaPorExtenso(temp.desde)}: ${temp.emGrupo} treinos em grupo e ${temp.sozinho} sozinho'} style={{ gap: 3 }}>` | sozinho |
| `src/app/personalizar/inicio/_components/Previa.tsx:79` | Treinar sozinho | sozinho |
| `src/app/personalizar/jogo/page.tsx:163` | `…ion.modalidade] ?? 'Treino'} de hoje vale' : prev.total > 0 ? 'Treino sozinho hoje vale' : ''` | sozinho |
| `src/app/personalizar/temas/_components/TemaCard.tsx:44` | `… 'Pronto pra abrir', tagCls: 'a', sub: 'abre no passe', aria: 'ganho, pronto pra abrir no passe' }` | pronto |
| `src/app/personalizar/temas/previa/page.tsx:91` | `{agora?.session.titulo ?? 'Treino sozinho'}` | sozinho |
| `src/app/personalizar/widgets/_lib/modelos.ts:35` | `… nome: 'Sua semana', tamanho: 'Médio', sobre: 'Os 7 dias, com grupo e sozinho, km e tempo da semana.', img: M('ios', 'semana-m'), alt: 'Widget médio S…` | sozinho |
| `src/app/personalizar/widgets/_lib/modelos.ts:50` | `…a', nome: 'Sua semana', tamanho: '4×2', sobre: 'Os 7 dias com grupo e sozinho, km e tempo.', img: M('android', 'semana'), alt: 'Widget Sua semana em c…` | sozinho |
| `src/app/personalizar/widgets/page.tsx:37` | `…na', sobre: 'Os treinos da semana, km e tempo, com os dias em grupo e sozinho.' },` | sozinho |
| `src/app/personalizar/widgets/page.tsx:94` | `const titulo = sessao?.titulo ?? 'Treino sozinho'` | sozinho |
| `src/app/premium/liberado/page.tsx:74` | `while (d.rewards.find((x) => x.id === id)?.estado === 'pronto' && guarda++ < 4) openReward(d, id)` | pronto |
| `src/app/receitas/[id]/page.tsx:440` | `toast('Timer ${t.label.toLowerCase()} parado')` | parado |
| `src/app/retrospectiva/_components/Poster.tsx:62` | `…{plural(r.treinos, 'treino', 'treinos')}, ${r.emGrupo} em grupo e ${r.sozinho} sozinho, ${fmtKm(r.km)} km.'` | sozinho |
| `src/app/retrospectiva/_components/Poster.tsx:75` | `…{plural(r.treinos, 'treino', 'treinos')}, ${r.emGrupo} em grupo e ${r.sozinho} sozinho, ${fmtKm(r.km)} km${r.encontros ? ' e ${plural(r.encontros, 'en…` | sozinho |
| `src/app/retrospectiva/_components/Poster.tsx:379` | `<span className="c-xs">treinos sozinho</span>` | sozinho |
| `src/app/rotinas/_lib/rotinas.ts:260` | `'caminhada-do-zero': 'Pra quem tá parado',` | parado |
| `src/app/treinar/academia/_components/SheetEncerrar.tsx:80` | `{p.juntos > 1 ? '${p.juntos} treinando juntos' : 'treino sozinho'} · previsto {p.dur} min` | sozinho |
| `src/app/treinar/academia/_components/comum.tsx:135` | `Treinar agora sozinho` | sozinho |
| `src/app/treinar/academia/page.tsx:384` | `<span className="c-sm c-f1">Treinando sozinho. Quer chamar alguém? Abre uma sala com QR.</span>` | sozinho |
| `src/app/treinar/ao-vivo/_components/SalaSheets.tsx:103` | `…esente ? 'já tá na sala' : part?.rsvp === 'vou' ? 'confirmou' : ja ? 'convidado agora' : grupo && db.groupMembers.some((m) => m.grupoId === grupo.id &…` | convidado |
| `src/app/treinar/ao-vivo/_components/SalaSheets.tsx:115` | `aria-label={ja ? '${p.nome} já foi convidado' : dentro ? '${p.nome} já está na sala' : 'Convidar ${p.nome}'}` | convidado |
| `src/app/treinar/ao-vivo/page.tsx:477` | `{sozinho ? 'Ao vivo · sozinho' : 'Ao vivo · ${juntos} juntos'}` | sozinho |
| `src/app/treinar/ao-vivo/page.tsx:803` | `<p className="c-sm c-mute">{sozinho ? 'Treinando sozinho, ninguém vê sua posição. No feed aparece só o resum…` | sozinho |
| `src/app/treinar/ao-vivo/page.tsx:1140` | `Treinar sozinho agora` | sozinho |
| `src/app/treinar/cartao/page.tsx:36` | `…xto="Depois do treino, o cartão sai com a foto do grupo e os números, pronto pros stories. XP e nível ficam só com você." />` | pronto |
| `src/app/treinar/entrar/page.tsx:271` | `<b style={{ color: 'var(--c-text)' }}>Chegou atrasado?</b> Dá pra entrar com a sessão já rolando. Seu treino conta a partir d…` | atrasado |
| `src/app/treinar/natacao/page.tsx:514` | `…madoPendente ? 'Chamou ${oa(chamadoPendente.person.nome)}' : 'Nadando sozinho'}</span>` | sozinho |
| `src/app/treinar/page.tsx:575` | Treinar sozinho | sozinho |
| `src/app/treinar/page.tsx:762` | Treinar sozinho | sozinho |
