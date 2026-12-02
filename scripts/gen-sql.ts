// Gera supabase/setup.sql a partir do seed em código (as duas personas).
// Uso: npm run gen:sql   (ou: npx tsx scripts/gen-sql.ts)
// O dono cola o arquivo no SQL Editor de um projeto novo do Supabase e roda de uma vez.
// Uma tabela por coleção (colunas em snake_case; listas e objetos em jsonb), coluna `persona`
// ('yuri' ou 'iniciante') e `_ordem` (a ordem do seed). RLS ligado: leitura para anon nas tabelas
// de conteúdo; viewer_state com select, insert e update para anon. A tabela meta guarda a versão.
import fs from 'node:fs'
import path from 'node:path'
import { seedDB, SEED_VERSION } from '../src/data/seed'
import { LIST_COLLECTIONS, OBJECT_COLLECTIONS, type DB, type PersonaId, type Purchase } from '../src/lib/types'
import { CHAVE, snake, tabela } from '../src/lib/supabase'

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
out.push(`-- Pode rodar de novo: recria as tabelas do seed e mantém a viewer_state (o estado de cada aparelho).`)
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
out.push('')
out.push('commit;')
out.push('')
out.push('-- Conferência rápida (rode depois, se quiser):')
out.push(`-- select persona, seed_version, me_id, clock from meta;`)
out.push(`-- select count(*) from activities where persona = 'yuri';  -- ${dbs[0].activities.length}`)

const destino = path.resolve(__dirname, '../supabase/setup.sql')
fs.mkdirSync(path.dirname(destino), { recursive: true })
fs.writeFileSync(destino, out.join('\n') + '\n')
const kb = Math.round(fs.statSync(destino).size / 1024)
console.log(`supabase/setup.sql: ${LIST_COLLECTIONS.length + 3} tabelas, ${Object.values(linhaTotal).reduce((s, n) => s + n, 0)} linhas, ${kb} KB`)
