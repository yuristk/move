// Gera, a partir do seed em código (as duas personas) e dos hashes das contas (supabase/contas.bcrypt.json):
// - supabase/setup.sql: pra colar no SQL Editor do Supabase e rodar de uma vez;
// - supabase/migrations/<data>_*.sql: o mesmo conteúdo, como migração (a integração do Supabase com o GitHub
//   aplica as migrações novas ao dar push na main; veja no fim deste arquivo quando ele cria uma nova).
//   Os dois podem rodar mais de uma vez e um depois do outro.
// Uso: npm run gen:sql   (ou: npx tsx scripts/gen-sql.ts [--reescrever-inicial])
// Conteúdo: uma tabela por coleção (colunas em snake_case; listas e objetos em jsonb), coluna `persona`
// ('yuri' ou 'iniciante') e `_ordem` (a ordem do seed). RLS ligado: leitura para anon nas tabelas
// de conteúdo; viewer_state com select, insert e update para anon (modo visitante). A tabela meta guarda a versão.
// Contas (Yuri, Roger e Ana): contas, sessoes, estados e perfis, com RLS e sem policy de escrita pra anon;
// tudo passa pelas funções security definer entrar, sair, carregar_estado, salvar_estado e salvar_perfil.
// As senhas não ficam aqui: só o bcrypt (scripts/gen-contas.mjs).
import fs from 'node:fs'
import path from 'node:path'
import { seedDB, SEED_VERSION } from '../src/data/seed'
import { LIST_COLLECTIONS, OBJECT_COLLECTIONS, type DB, type PersonaId, type Purchase } from '../src/lib/types'
import { CHAVE, snake, tabela } from '../src/lib/supabase'
import { CONTAS_HASH } from '../src/data/contas'

const PERSONAS: PersonaId[] = ['yuri', 'iniciante']
const dbs = PERSONAS.map((p) => seedDB(p))

/** Exemplos só para tipar as colunas de coleções que começam vazias. */
const EXEMPLOS: Record<string, Record<string, unknown>[]> = {
  purchases: [
    { id: 'compra-0', plano: 'passe', nome: 'Passe Premium T1 · Largada', preco: 49.9, em: '2026-11-28T06:00:00-03:00', valeAte: '2026-12-27T23:59:00-03:00', renova: false, status: 'ativa', fisicosAPartirDe: '2026-12-06T00:00:00-03:00', liberados: [] } satisfies Purchase,
  ],
}

type Tipo = 'text' | 'bigint' | 'double precision' | 'boolean' | 'jsonb'

function tipoDe(valores: unknown[]): Tipo {
  const v = valores.filter((x) => x !== null && x !== undefined)
  if (!v.length) return 'text'
  if (v.some((x) => typeof x === 'object')) return 'jsonb'
  const tipos = new Set(v.map((x) => typeof x))
  if (tipos.size > 1) return 'jsonb'
  if (tipos.has('boolean')) return 'boolean'
  if (tipos.has('number')) return v.every((x) => Number.isInteger(x)) ? 'bigint' : 'double precision'
  return 'text'
}

const id = (s: string) => `"${s.replace(/"/g, '""')}"`
const txt = (s: string) => `'${s.replace(/'/g, "''")}'`

function literal(v: unknown, tipo: Tipo): string {
  if (v === null || v === undefined) return 'null'
  if (tipo === 'jsonb') return `${txt(JSON.stringify(v))}::jsonb`
  if (tipo === 'boolean') return v ? 'true' : 'false'
  if (tipo === 'bigint' || tipo === 'double precision') {
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`número inválido: ${String(v)}`)
    return String(v)
  }
  return txt(String(v))
}

const out: string[] = []
const linhaTotal: Record<string, number> = {}
out.push(`-- TB3 Move Junto · banco da demonstração (gerado por scripts/gen-sql.ts; não edite à mão).`)
out.push(`-- Versão do seed: ${SEED_VERSION}. Personas: ${PERSONAS.join(', ')}.`)
out.push(`-- Como usar: Supabase > SQL Editor > New query > cole este arquivo inteiro > Run.`)
out.push(`-- Pode rodar de novo: recria as tabelas do seed e mantém a viewer_state (o estado de cada aparelho) e as contas, sessoes, estados e perfis.`)
out.push('')
out.push('begin;')
out.push('')

for (const c of LIST_COLLECTIONS) {
  const t = tabela(c)
  const chave = CHAVE[c] ?? 'id'
  const linhas: Record<string, unknown>[] = []
  dbs.forEach((db, i) => {
    const arr = db[c] as Record<string, unknown>[]
    arr.forEach((o, ordem) => linhas.push({ __persona: PERSONAS[i], __ordem: ordem, ...o }))
  })
  const amostra = linhas.length ? linhas : (EXEMPLOS[c] ?? [{ id: 'exemplo' }])
  // colunas na ordem em que aparecem (chave primeiro)
  const chaves: string[] = [chave]
  for (const o of amostra) for (const k of Object.keys(o)) if (!k.startsWith('__') && !chaves.includes(k)) chaves.push(k)
  const tipos: Record<string, Tipo> = {}
  for (const k of chaves) tipos[k] = tipoDe(amostra.map((o) => o[k]))
  const dup = new Set<string>()
  for (const o of linhas) {
    const pk = `${String(o.__persona)}|${String(o[chave])}`
    if (dup.has(pk)) throw new Error(`chave repetida em ${c}: ${pk}`)
    dup.add(pk)
  }
  const cols = chaves.map((k) => `  ${id(snake(k))} ${tipos[k]}${k === chave ? ' not null' : ''}`)
  out.push(`-- ${c}`)
  out.push(`drop table if exists ${id(t)} cascade;`)
  out.push(`create table ${id(t)} (\n  "persona" text not null,\n  "_ordem" integer not null,\n${cols.join(',\n')},\n  primary key ("persona", ${id(snake(chave))})\n);`)
  out.push(`alter table ${id(t)} enable row level security;`)
  out.push(`create policy "leitura publica" on ${id(t)} for select to anon, authenticated using (true);`)
  out.push(`grant select on ${id(t)} to anon, authenticated;`)
  const colSql = ['persona', '_ordem', ...chaves.map(snake)].map(id).join(', ')
  for (let i = 0; i < linhas.length; i += 100) {
    const lote = linhas.slice(i, i + 100)
    const valores = lote.map((o) => `(${[txt(String(o.__persona)), String(o.__ordem), ...chaves.map((k) => literal(o[k], tipos[k]))].join(', ')})`)
    out.push(`insert into ${id(t)} (${colSql}) values\n${valores.join(',\n')};`)
  }
  linhaTotal[t] = linhas.length
  out.push('')
}

// objetos (uma linha por coleção-objeto e persona)
out.push('-- objetos: settings, inventory, health e homeLayouts de cada persona')
out.push('drop table if exists "objetos" cascade;')
out.push('create table "objetos" (\n  "persona" text not null,\n  "nome" text not null,\n  "data" jsonb not null,\n  primary key ("persona", "nome")\n);')
out.push('alter table "objetos" enable row level security;')
out.push('create policy "leitura publica" on "objetos" for select to anon, authenticated using (true);')
out.push('grant select on "objetos" to anon, authenticated;')
const objs: string[] = []
dbs.forEach((db, i) => {
  for (const nome of OBJECT_COLLECTIONS) {
    if (nome === 'meta') continue
    objs.push(`(${txt(PERSONAS[i])}, ${txt(nome)}, ${literal((db as DB)[nome], 'jsonb')})`)
  }
})
out.push(`insert into "objetos" ("persona", "nome", "data") values\n${objs.join(',\n')};`)
out.push('')

// meta: versão do seed, quem está com o celular e o relógio
out.push('-- meta: versão do seed, quem está com o celular e o relógio da simulação')
out.push('drop table if exists "meta" cascade;')
out.push('create table "meta" (\n  "persona" text primary key,\n  "seed_version" text not null,\n  "version" text not null,\n  "me_id" text not null,\n  "clock" text not null,\n  "data" jsonb not null,\n  "gerado_em" timestamptz not null default now()\n);')
out.push('alter table "meta" enable row level security;')
out.push('create policy "leitura publica" on "meta" for select to anon, authenticated using (true);')
out.push('grant select on "meta" to anon, authenticated;')
out.push(`insert into "meta" ("persona", "seed_version", "version", "me_id", "clock", "data") values\n${dbs.map((db, i) => `(${txt(PERSONAS[i])}, ${txt(SEED_VERSION)}, ${txt(db.version)}, ${txt(db.meId)}, ${txt(db.clock)}, ${literal(db.meta, 'jsonb')})`).join(',\n')};`)
out.push('')

// viewer_state: o estado salvo de cada aparelho (não é apagada quando o arquivo roda de novo)
out.push('-- viewer_state: o estado salvo de cada aparelho (viewer_id vem do cookie/localStorage do navegador)')
out.push('create table if not exists "viewer_state" (\n  "viewer_id" text primary key,\n  "persona" text not null,\n  "seed_version" text not null,\n  "data" jsonb not null,\n  "updated_at" timestamptz not null default now()\n);')
out.push('alter table "viewer_state" enable row level security;')
out.push('drop policy if exists "aparelho le" on "viewer_state";')
out.push('drop policy if exists "aparelho cria" on "viewer_state";')
out.push('drop policy if exists "aparelho atualiza" on "viewer_state";')
out.push('create policy "aparelho le" on "viewer_state" for select to anon, authenticated using (true);')
out.push('create policy "aparelho cria" on "viewer_state" for insert to anon, authenticated with check (true);')
out.push('create policy "aparelho atualiza" on "viewer_state" for update to anon, authenticated using (true) with check (true);')
out.push('grant select, insert, update on "viewer_state" to anon, authenticated;')
out.push('-- um limite de tamanho por linha (a chave anon é pública: ninguém enche o banco com um estado gigante)')
out.push('alter table "viewer_state" drop constraint if exists "viewer_state_tamanho";')
out.push(`alter table "viewer_state" add constraint "viewer_state_tamanho" check (length("viewer_id") <= 80 and octet_length("data"::text) <= 3000000) not valid;`)
out.push('')

// contas da demonstração: Yuri, Roger e Ana (cada um com o seu estado e o seu perfil)
const bcryptArq = path.resolve(__dirname, '../supabase/contas.bcrypt.json')
const bcrypt = JSON.parse(fs.readFileSync(bcryptArq, 'utf8')) as Record<string, string>
for (const c of CONTAS_HASH) if (!/^\$2[aby]\$\d\d\$/.test(bcrypt[c.id] ?? '')) throw new Error(`sem bcrypt para ${c.id} (rode scripts/gen-contas.mjs)`)
out.push(`-- ───────────── contas da demonstração (Yuri, Roger e Ana) ─────────────
-- Cada conta tem o seu estado (tabela estados, por persona) e o seu perfil público (tabela perfis).
-- RLS ligado e nenhuma policy de escrita: anon e authenticated só chegam nas tabelas pelas funções
-- security definer abaixo (e leem perfis). As senhas são conferidas com bcrypt (pgcrypto).
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.contas (
  id text primary key,
  usuario text not null unique,
  senha_hash text not null,
  criado timestamptz not null default now()
);
create table if not exists public.sessoes (
  token uuid primary key default gen_random_uuid(),
  conta text not null references public.contas (id) on delete cascade,
  criado timestamptz not null default now(),
  ultimo_uso timestamptz not null default now()
);
create index if not exists sessoes_conta_idx on public.sessoes (conta);
-- tentativas erradas de entrar (limite: 20 em 10 minutos por usuário)
create table if not exists public.tentativas (
  usuario text not null,
  em timestamptz not null default now()
);
create index if not exists tentativas_usuario_idx on public.tentativas (usuario, em);
create table if not exists public.estados (
  conta text not null references public.contas (id) on delete cascade,
  persona text not null,
  seed_version text not null,
  data jsonb not null,
  atualizado timestamptz not null default now(),
  primary key (conta, persona)
);
create table if not exists public.perfis (
  conta text primary key references public.contas (id) on delete cascade,
  nome text not null,
  sobrenome text,
  apelido text,
  foto text,
  capa text,
  bio text,
  bairro text,
  cidade text,
  genero text,
  atualizado timestamptz not null default now()
);
alter table public.contas enable row level security;
alter table public.sessoes enable row level security;
alter table public.estados enable row level security;
alter table public.perfis enable row level security;
alter table public.tentativas enable row level security;
revoke all on table public.contas, public.sessoes, public.estados, public.perfis, public.tentativas from anon, authenticated;
grant select on table public.perfis to anon, authenticated;
drop policy if exists "perfis leitura publica" on public.perfis;
create policy "perfis leitura publica" on public.perfis for select to anon, authenticated using (true);

insert into public.contas (id, usuario, senha_hash) values
${CONTAS_HASH.map((c) => `(${txt(c.id)}, ${txt(c.usuario)}, ${txt(bcrypt[c.id])})`).join(',\n')}
on conflict do nothing;

-- a conta dona de um token (e marca o último uso). Só as outras funções chamam.
-- A sessão vence depois de 60 dias sem uso.
create or replace function public._conta_da_sessao(p_token uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_conta text;
begin
  update public.sessoes s set ultimo_uso = now() where s.token = p_token and s.ultimo_uso > now() - interval '60 days' returning s.conta into v_conta;
  if v_conta is null then
    raise exception 'sessao invalida' using errcode = '28000';
  end if;
  return v_conta;
end;
$fn$;
revoke all on function public._conta_da_sessao(uuid) from public, anon, authenticated;

-- entrar(usuario, senha) → { token, conta, nome } ou null (usuário ou senha não conferem).
-- Usuário que não existe leva o mesmo tempo (um bcrypt de mentira). Depois de 20 tentativas erradas em
-- 10 minutos, o usuário fica bloqueado por um tempo (erro 'muitas tentativas').
create or replace function public.entrar(usuario text, senha text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
#variable_conflict use_column
declare
  v_usuario text := left(lower(btrim(coalesce(entrar.usuario, ''))), 40);
  v_conta public.contas%rowtype;
  v_token uuid;
  v_nome text;
begin
  delete from public.tentativas t where t.em < now() - interval '1 day';
  if (select count(*) from public.tentativas t where t.usuario = v_usuario and t.em > now() - interval '10 minutes') >= 20 then
    raise exception 'muitas tentativas' using errcode = 'P0001';
  end if;
  select * into v_conta from public.contas c where c.usuario = v_usuario;
  if not found then
    perform extensions.crypt(coalesce(entrar.senha, ''), extensions.gen_salt('bf', 10));
    insert into public.tentativas (usuario) values (v_usuario);
    return null;
  end if;
  if v_conta.senha_hash is distinct from extensions.crypt(coalesce(entrar.senha, ''), v_conta.senha_hash) then
    insert into public.tentativas (usuario) values (v_usuario);
    return null;
  end if;
  delete from public.tentativas t where t.usuario = v_usuario;
  delete from public.sessoes s where s.conta = v_conta.id and s.ultimo_uso < now() - interval '60 days';
  insert into public.sessoes (conta) values (v_conta.id) returning token into v_token;
  select p.nome into v_nome from public.perfis p where p.conta = v_conta.id;
  return jsonb_build_object('token', v_token, 'conta', v_conta.id, 'nome', coalesce(v_nome, initcap(v_conta.id)));
end;
$fn$;

-- sair(token): encerra a sessão
create or replace function public.sair(token uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
#variable_conflict use_column
begin
  delete from public.sessoes s where s.token = sair.token;
end;
$fn$;

-- carregar_estado(token, persona) → { seed_version, data, atualizado } ou null (nada salvo ainda)
create or replace function public.carregar_estado(token uuid, persona text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
#variable_conflict use_column
declare
  v_conta text;
  v_estado public.estados%rowtype;
begin
  v_conta := public._conta_da_sessao(carregar_estado.token);
  select * into v_estado from public.estados e where e.conta = v_conta and e.persona = carregar_estado.persona;
  if not found then
    return null;
  end if;
  return jsonb_build_object('seed_version', v_estado.seed_version, 'data', v_estado.data, 'atualizado', v_estado.atualizado);
end;
$fn$;

-- salvar_estado(token, persona, seed_version, data, base) → { atualizado } ou { conflito: true, atualizado }.
-- base: o "atualizado" da versão do banco em que a cópia do aparelho se baseia. Se outro aparelho gravou
-- depois (ou o aparelho nunca viu a versão que está no banco), não grava: devolve conflito e o app abre a do banco.
drop function if exists public.salvar_estado(uuid, text, text, jsonb);
create or replace function public.salvar_estado(token uuid, persona text, seed_version text, data jsonb, base text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
#variable_conflict use_column
declare
  v_conta text;
  v_quando timestamptz := clock_timestamp();
  v_atual public.estados%rowtype;
begin
  v_conta := public._conta_da_sessao(salvar_estado.token);
  if salvar_estado.persona is null or salvar_estado.persona not in ('yuri', 'iniciante') then
    raise exception 'persona invalida' using errcode = '22023';
  end if;
  if salvar_estado.data is null or jsonb_typeof(salvar_estado.data) <> 'object' then
    raise exception 'estado invalido' using errcode = '22023';
  end if;
  if pg_column_size(salvar_estado.data) > 8000000 then
    raise exception 'estado grande demais' using errcode = '54000';
  end if;
  select * into v_atual from public.estados e where e.conta = v_conta and e.persona = salvar_estado.persona for update;
  if found and v_atual.seed_version = coalesce(salvar_estado.seed_version, '')
     and (nullif(salvar_estado.base, '') is null or v_atual.atualizado is distinct from nullif(salvar_estado.base, '')::timestamptz) then
    return jsonb_build_object('conflito', true, 'atualizado', v_atual.atualizado);
  end if;
  insert into public.estados as e (conta, persona, seed_version, data, atualizado)
  values (v_conta, salvar_estado.persona, coalesce(salvar_estado.seed_version, ''), salvar_estado.data, v_quando)
  on conflict on constraint estados_pkey do update
    set seed_version = excluded.seed_version, data = excluded.data, atualizado = excluded.atualizado;
  return jsonb_build_object('atualizado', v_quando);
end;
$fn$;

-- salvar_perfil(token, perfil): o perfil público da conta (os colegas veem no Trio deles).
-- Campo que não vem no perfil fica como está; campo que vem vazio apaga (foto, capa, bairro, cidade).
-- Foto e capa: um caminho de /fotos do app ou uma imagem JPEG/PNG/WebP em data URL (base64 inteiro, sem nada
-- depois), até 400 mil (foto) e 600 mil (capa) caracteres. Fora disso, erro 22023 (nada é gravado).
create or replace function public.salvar_perfil(token uuid, perfil jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
#variable_conflict use_column
declare
  v_conta text;
  v_foto text := nullif(btrim(salvar_perfil.perfil ->> 'foto'), '');
  v_capa text := nullif(btrim(salvar_perfil.perfil ->> 'capa'), '');
  v_quando timestamptz := clock_timestamp();
begin
  v_conta := public._conta_da_sessao(salvar_perfil.token);
  if salvar_perfil.perfil is null or jsonb_typeof(salvar_perfil.perfil) <> 'object' then
    raise exception 'perfil invalido' using errcode = '22023';
  end if;
  if v_foto is not null and not ((v_foto ~ '^/fotos/[A-Za-z0-9._-]+$') or (length(v_foto) <= 400000 and v_foto ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$')) then
    raise exception 'foto invalida' using errcode = '22023';
  end if;
  if v_capa is not null and not ((v_capa ~ '^/fotos/[A-Za-z0-9._-]+$') or (length(v_capa) <= 600000 and v_capa ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$')) then
    raise exception 'capa invalida' using errcode = '22023';
  end if;
  insert into public.perfis as p (conta, nome, sobrenome, apelido, foto, capa, bio, bairro, cidade, genero, atualizado)
  values (
    v_conta,
    coalesce(left(nullif(btrim(salvar_perfil.perfil ->> 'nome'), ''), 40), initcap(v_conta)),
    left(nullif(btrim(salvar_perfil.perfil ->> 'sobrenome'), ''), 60),
    left(nullif(btrim(salvar_perfil.perfil ->> 'apelido'), ''), 40),
    v_foto,
    v_capa,
    left(coalesce(salvar_perfil.perfil ->> 'bio', ''), 200),
    left(nullif(btrim(salvar_perfil.perfil ->> 'bairro'), ''), 60),
    left(nullif(btrim(salvar_perfil.perfil ->> 'cidade'), ''), 60),
    case when salvar_perfil.perfil ->> 'genero' in ('m', 'f') then salvar_perfil.perfil ->> 'genero' end,
    v_quando
  )
  on conflict on constraint perfis_pkey do update set
    nome = excluded.nome,
    sobrenome = excluded.sobrenome,
    apelido = excluded.apelido,
    foto = case when salvar_perfil.perfil ? 'foto' then excluded.foto else p.foto end,
    capa = case when salvar_perfil.perfil ? 'capa' then excluded.capa else p.capa end,
    bio = case when salvar_perfil.perfil ? 'bio' then excluded.bio else p.bio end,
    bairro = case when salvar_perfil.perfil ? 'bairro' then excluded.bairro else p.bairro end,
    cidade = case when salvar_perfil.perfil ? 'cidade' then excluded.cidade else p.cidade end,
    genero = coalesce(excluded.genero, p.genero),
    atualizado = excluded.atualizado;
  return jsonb_build_object('atualizado', v_quando);
end;
$fn$;

revoke all on function public.entrar(text, text) from public;
revoke all on function public.sair(uuid) from public;
revoke all on function public.carregar_estado(uuid, text) from public;
revoke all on function public.salvar_estado(uuid, text, text, jsonb, text) from public;
revoke all on function public.salvar_perfil(uuid, jsonb) from public;
grant execute on function public.entrar(text, text) to anon, authenticated;
grant execute on function public.sair(uuid) to anon, authenticated;
grant execute on function public.carregar_estado(uuid, text) to anon, authenticated;
grant execute on function public.salvar_estado(uuid, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.salvar_perfil(uuid, jsonb) to anon, authenticated;`)
out.push('')
const corpo = out.slice()
out.push('commit;')
out.push('')
out.push('-- Conferência rápida (rode depois, se quiser):')
out.push(`-- select persona, seed_version, me_id, clock from meta;`)
out.push(`-- select count(*) from activities where persona = 'yuri';  -- ${dbs[0].activities.length}`)
out.push(`-- select id, usuario from contas;  -- yuri, roger, ana`)

const destino = path.resolve(__dirname, '../supabase/setup.sql')
fs.mkdirSync(path.dirname(destino), { recursive: true })
fs.writeFileSync(destino, out.join('\n') + '\n')
const kb = Math.round(fs.statSync(destino).size / 1024)
console.log(`supabase/setup.sql: ${LIST_COLLECTIONS.length + 3} tabelas do seed + 4 das contas, ${Object.values(linhaTotal).reduce((s, n) => s + n, 0)} linhas, ${kb} KB`)

// A migração: o mesmo conteúdo, sem o begin/commit (quem aplica a migração já abre a transação).
// A integração do Supabase com o GitHub aplica só migrações NOVAS (nunca de novo uma que já rodou). Então:
// - sem nenhuma migração, cria supabase/migrations/20261202160000_tb3_inicial.sql;
// - se a mais nova já tem este conteúdo, não faz nada;
// - se mudou (seed, contas, funções), cria uma migração nova com a data e hora de agora (UTC). Tudo nela pode
//   rodar de novo por cima do que já existe (drop/create das tabelas do seed, create if not exists nas contas,
//   create or replace nas funções), então um banco novo roda todas em ordem e chega no mesmo lugar.
// - `--reescrever-inicial`: regrava a inicial em vez de criar outra (só antes de ela ter ido pro GitHub).
const pastaMig = path.resolve(__dirname, '../supabase/migrations')
const INICIAL = '20261202160000_tb3_inicial.sql'
fs.mkdirSync(pastaMig, { recursive: true })
const semTransacao = corpo.filter((l) => l !== 'begin;')
semTransacao[0] = `-- TB3 Move Junto · migração (gerada por scripts/gen-sql.ts; não edite à mão). Mesmo conteúdo do supabase/setup.sql.`
semTransacao[2] = `-- Aplicada pela integração do Supabase com o GitHub (push na main) ou por "supabase db push". Pode rodar num banco onde o setup.sql já foi colado.`
const conteudoMig = semTransacao.join('\n') + '\n'
const existentes = fs.readdirSync(pastaMig).filter((f) => /^\d{14}_.+\.sql$/.test(f)).sort()
const maisNova = existentes[existentes.length - 1]
const igual = (f: string) => fs.readFileSync(path.join(pastaMig, f), 'utf8') === conteudoMig
if (!existentes.length || process.argv.includes('--reescrever-inicial')) {
  fs.writeFileSync(path.join(pastaMig, INICIAL), conteudoMig)
  console.log(`supabase/migrations/${INICIAL}: ${Math.round(Buffer.byteLength(conteudoMig) / 1024)} KB`)
} else if (igual(maisNova)) {
  console.log(`supabase/migrations/${maisNova}: já está atualizada`)
} else {
  const agora = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  const nome = `${agora}_tb3_seed_v${SEED_VERSION}.sql`
  fs.writeFileSync(path.join(pastaMig, nome), conteudoMig)
  console.log(`supabase/migrations/${nome}: migração nova (${Math.round(Buffer.byteLength(conteudoMig) / 1024)} KB). Suba pro GitHub: a integração aplica na próxima vez que a main mudar.`)
}

// config mínimo do Supabase CLI (a integração com o GitHub precisa da pasta supabase/ com ele)
const config = path.resolve(__dirname, '../supabase/config.toml')
if (!fs.existsSync(config)) fs.writeFileSync(config, '# Config mínimo do Supabase CLI: a integração com o GitHub aplica supabase/migrations ao dar push na main.\nproject_id = "move"\n')
