// GERADO por scripts/gen-contas.mjs (não edite à mão). Só hashes: as senhas não ficam no repositório.
// PBKDF2-SHA256 (120000 iterações, sal de 16 bytes por conta) para conferir a senha no aparelho quando o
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
  { id: 'yuri', usuario: 'yuri', nome: 'Yuri', sal: 'IaU7ouDUhdR1nhjy/VbmXQ==', iteracoes: 120000, hash: 'vOxcK5OsSJHqhftsz8HPIe8iHcpyK6TvhL7XhucYLHU=' },
  { id: 'roger', usuario: 'roger', nome: 'Roger', sal: 'aQUWvO3o3ksIMsYM61DJTw==', iteracoes: 120000, hash: 'w1V8ivrkwNag4esgG29SUp3VymRCJPPRvFYBvqHM+Ec=' },
  { id: 'ana', usuario: 'ana', nome: 'Ana', sal: 'IEZ/e9gHA/tAyHSQQoNOpA==', iteracoes: 120000, hash: '7hH+9eBTW0qGLMpo72xcnF808q/a/9kNfKzz1l799Jo=' },
]
