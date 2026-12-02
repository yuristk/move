// PBKDF2-HMAC-SHA256 em JavaScript puro, pra conferir a senha das contas de teste quando o navegador não tem
// crypto.subtle (fora de contexto seguro: o servidor de desenvolvimento aberto pelo IP da rede, em http).
// Na Vercel (https) o app usa crypto.subtle; isto é só a reserva. Mesmo resultado (testado contra o Node).
// Rápido o bastante pra 120 mil iterações (~0,3 s no computador, ~1 s no celular): cada iteração são duas
// compressões do SHA-256, com o começo do HMAC (chave ⊕ ipad/opad) calculado uma vez só.

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])
const IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]

/** Uma compressão do SHA-256: `h` (8 palavras) é atualizado com o bloco em w[0..15] (w tem 64 posições). */
function comprimir(h: Uint32Array, w: Uint32Array) {
  for (let i = 16; i < 64; i++) {
    const x = w[i - 15]
    const y = w[i - 2]
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)
    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
  }
  let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7]
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))
    const ch = (e & f) ^ (~e & g)
    const t1 = (hh + S1 + ch + K[i] + w[i]) | 0
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))
    const maj = (a & b) ^ (a & c) ^ (b & c)
    const t2 = (S0 + maj) | 0
    hh = g
    g = f
    f = e
    e = (d + t1) | 0
    d = c
    c = b
    b = a
    a = (t1 + t2) | 0
  }
  h[0] = (h[0] + a) | 0
  h[1] = (h[1] + b) | 0
  h[2] = (h[2] + c) | 0
  h[3] = (h[3] + d) | 0
  h[4] = (h[4] + e) | 0
  h[5] = (h[5] + f) | 0
  h[6] = (h[6] + g) | 0
  h[7] = (h[7] + hh) | 0
}

/** SHA-256 de `msg`, continuando de um estado `h` que já comprimiu `prefixo` bytes (múltiplo de 64). */
function sha256De(h0: ArrayLike<number>, msg: Uint8Array, prefixo = 0): Uint32Array {
  const h = new Uint32Array(h0)
  const total = prefixo + msg.length
  const n = Math.ceil((msg.length + 9) / 64) * 64
  const buf = new Uint8Array(n)
  buf.set(msg)
  buf[msg.length] = 0x80
  const bits = total * 8
  buf[n - 4] = (bits >>> 24) & 0xff
  buf[n - 3] = (bits >>> 16) & 0xff
  buf[n - 2] = (bits >>> 8) & 0xff
  buf[n - 1] = bits & 0xff
  buf[n - 5] = Math.floor(bits / 2 ** 32) & 0xff
  const w = new Uint32Array(64)
  for (let off = 0; off < n; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = (buf[off + i * 4] << 24) | (buf[off + i * 4 + 1] << 16) | (buf[off + i * 4 + 2] << 8) | buf[off + i * 4 + 3]
    comprimir(h, w)
  }
  return h
}

const paraBytes = (h: Uint32Array) => {
  const out = new Uint8Array(h.length * 4)
  for (let i = 0; i < h.length; i++) {
    out[i * 4] = h[i] >>> 24
    out[i * 4 + 1] = (h[i] >>> 16) & 0xff
    out[i * 4 + 2] = (h[i] >>> 8) & 0xff
    out[i * 4 + 3] = h[i] & 0xff
  }
  return out
}

/** PBKDF2-HMAC-SHA256 com saída de 32 bytes (um bloco). */
export function pbkdf2Sha256(senha: Uint8Array, sal: Uint8Array, iteracoes: number): Uint8Array {
  let chave = senha
  if (chave.length > 64) chave = paraBytes(sha256De(IV, chave))
  const ipad = new Uint8Array(64).fill(0x36)
  const opad = new Uint8Array(64).fill(0x5c)
  for (let i = 0; i < chave.length; i++) {
    ipad[i] ^= chave[i]
    opad[i] ^= chave[i]
  }
  // o começo do HMAC (bloco da chave) uma vez só
  const w = new Uint32Array(64)
  const estadoDe = (bloco: Uint8Array) => {
    const h = new Uint32Array(IV)
    for (let i = 0; i < 16; i++) w[i] = (bloco[i * 4] << 24) | (bloco[i * 4 + 1] << 16) | (bloco[i * 4 + 2] << 8) | bloco[i * 4 + 3]
    comprimir(h, w)
    return h
  }
  const hi = estadoDe(ipad)
  const ho = estadoDe(opad)
  // U1 = HMAC(senha, sal || 00 00 00 01)
  const msg = new Uint8Array(sal.length + 4)
  msg.set(sal)
  msg[sal.length + 3] = 1
  let u = sha256De(ho, paraBytes(sha256De(hi, msg, 64)), 64)
  const t = new Uint32Array(u)
  // as outras: mensagens de 32 bytes, um bloco só com o enchimento fixo (64 + 32 bytes = 768 bits)
  const h = new Uint32Array(8)
  for (let it = 1; it < iteracoes; it++) {
    for (let i = 0; i < 8; i++) w[i] = u[i]
    w[8] = 0x80000000
    for (let i = 9; i < 15; i++) w[i] = 0
    w[15] = 768
    h.set(hi)
    comprimir(h, w)
    for (let i = 0; i < 8; i++) w[i] = h[i]
    w[8] = 0x80000000
    for (let i = 9; i < 15; i++) w[i] = 0
    w[15] = 768
    h.set(ho)
    comprimir(h, w)
    u = h
    for (let i = 0; i < 8; i++) t[i] ^= h[i]
  }
  return paraBytes(t)
}
