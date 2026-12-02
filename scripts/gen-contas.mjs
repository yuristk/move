// Gera os hashes das contas de teste da demonstração (Yuri, Roger e Ana). As senhas NUNCA ficam no repositório:
// entram só por variável de ambiente, na hora de rodar, e saem como hash.
//
//   TB3_SENHA_YURI=... TB3_SENHA_ROGER=... TB3_SENHA_ANA=... [DATABASE_URL=postgres://...] node scripts/gen-contas.mjs
//
// Saídas:
// - src/data/contas.ts: PBKDF2-SHA256 com sal por conta (o app confere no aparelho com crypto.subtle quando não
//   há Supabase ou o banco ainda não tem as funções);
// - supabase/contas.bcrypt.json: bcrypt (pgcrypto, gen_salt('bf')) que o scripts/gen-sql.ts põe na tabela contas.
//   O bcrypt é calculado por um Postgres com pgcrypto (psql "$DATABASE_URL"); sem DATABASE_URL, os hashes bcrypt
//   que já existem no arquivo são mantidos.
// Depois rode `npm run gen:sql` para atualizar o supabase/setup.sql e a migração.
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ITERACOES = 120000

const CONTAS = [
  { id: 'yuri', usuario: 'yuri', nome: 'Yuri' },
  { id: 'roger', usuario: 'roger', nome: 'Roger' },
  { id: 'ana', usuario: 'ana', nome: 'Ana' },
]

const destinoTs = path.join(RAIZ, 'src/data/contas.ts')
const destinoBcrypt = path.join(RAIZ, 'supabase/contas.bcrypt.json')
const bcryptAntigo = fs.existsSync(destinoBcrypt) ? JSON.parse(fs.readFileSync(destinoBcrypt, 'utf8')) : {}

function bcryptPeloPostgres(senha) {
  const url = process.env.DATABASE_URL
  if (!url) return null
  // a senha vai pela entrada padrão (não aparece na lista de processos)
  const sql = `select extensions.crypt('${senha.replace(/'/g, "''")}', extensions.gen_salt('bf', 10));`
  const out = execFileSync('psql', [url, '-X', '-A', '-t', '-q', '-v', 'ON_ERROR_STOP=1'], { input: sql, encoding: 'utf8' }).trim()
  if (!/^\$2[aby]\$10\$/.test(out)) throw new Error('resposta inesperada do Postgres')
  return out
}

const linhas = []
const bcrypt = {}
for (const c of CONTAS) {
  const senha = process.env[`TB3_SENHA_${c.id.toUpperCase()}`]
  if (!senha) {
    console.error(`Falta TB3_SENHA_${c.id.toUpperCase()}`)
    process.exit(1)
  }
  const sal = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(senha, sal, ITERACOES, 32, 'sha256')
  linhas.push(`  { id: '${c.id}', usuario: '${c.usuario}', nome: '${c.nome}', sal: '${sal.toString('base64')}', iteracoes: ${ITERACOES}, hash: '${hash.toString('base64')}' },`)
  const b = bcryptPeloPostgres(senha) ?? bcryptAntigo[c.id]
  if (!b) {
    console.error(`Sem bcrypt para ${c.id}: rode com DATABASE_URL apontando para um Postgres com pgcrypto (schema extensions).`)
    process.exit(1)
  }
  bcrypt[c.id] = b
}

fs.writeFileSync(
  destinoTs,
  `// GERADO por scripts/gen-contas.mjs (não edite à mão). Só hashes: as senhas não ficam no repositório.
// PBKDF2-SHA256 (${ITERACOES} iterações, sal de 16 bytes por conta) para conferir a senha no aparelho quando o
// Supabase não está ligado. No banco, a senha é conferida com bcrypt (tabela contas, função entrar).
export interface ContaHash {
  id: 'yuri' | 'roger' | 'ana'
  usuario: string
  nome: string
  sal: string // base64
  iteracoes: number
  hash: string // base64 (32 bytes)
}

export const CONTAS_HASH: ContaHash[] = [
${linhas.join('\n')}
]
`,
)
fs.mkdirSync(path.dirname(destinoBcrypt), { recursive: true })
fs.writeFileSync(destinoBcrypt, JSON.stringify(bcrypt, null, 2) + '\n')
console.log(`src/data/contas.ts e supabase/contas.bcrypt.json: ${CONTAS.length} contas`)
