// Régua da trilha do CIcones: os níveis dos ícones, o "Você" e o 50 numa linha de 0 a 92%.
// Como no desenho, um trecho longo sem nada no meio (do 10 ao 34) vira pontilhado com "níveis 11 a 33",
// e o resto se divide por igual. Tudo sai dos níveis de verdade, então a régua anda com o passe.

export interface Trecho {
  de: number // %
  ate: number // %
  pontilhado: boolean
  cheio: boolean // já passou por ele
}

export interface Regua {
  /** posição (%) de um nível que está na régua (marcos, Você, 50) */
  x: (nivel: number) => number
  /** trechos já juntados (os cheios seguidos viram um só, como no desenho) */
  trechos: Trecho[]
  /** "níveis 11 a 33" em cima do pontilhado */
  rotulos: { de: number; largura: number; texto: string }[]
  fim: number
}

const FIM = 92
const ANTES = 15 // do começo até o primeiro marco
const PULO = 15 // mais que isso sem nada no meio vira pontilhado
const GAP = 42 // largura do trecho pontilhado (com as pontas lisas)
const RABO = 5.5

export function regua(niveis: number[], voce: number): Regua {
  const pts = Array.from(new Set([...niveis, voce, 50].filter((n) => n > 0 && n <= 50))).sort((a, b) => a - b)
  const segs = pts.slice(1).map((b, k) => ({ a: pts[k], b, pulo: b - pts[k] > PULO, fixo: 0 }))
  // o pedacinho do último marco até o 50 tem largura fixa (no desenho, 48 → 50 ocupa 5,5%)
  const ult = segs[segs.length - 1]
  if (ult && !ult.pulo && ult.b === 50 && segs.length > 1) ult.fixo = Math.min(RABO, (ult.b - ult.a) * 2.75)
  const nPulos = segs.filter((s) => s.pulo).length
  const normais = segs.filter((s) => !s.pulo && !s.fixo).reduce((t, s) => t + (s.b - s.a), 0)
  const antes = Math.min(ANTES, pts[0] * 1.5)
  const resto = FIM - antes - segs.reduce((t, s) => t + s.fixo, 0)
  let gw = nPulos ? Math.min(GAP, ((FIM - antes) * 0.55) / nPulos, resto / nPulos) : 0
  if (nPulos && !normais) gw = resto / nPulos
  const passo = normais ? (resto - nPulos * gw) / normais : 0

  const pos = new Map<number, number>()
  pos.set(pts[0], antes)
  let x = antes
  for (const s of segs) {
    x += s.pulo ? gw : s.fixo || (s.b - s.a) * passo
    pos.set(s.b, x)
  }
  const xDe = (n: number) => pos.get(n) ?? (n / 50) * FIM

  const brutos: Trecho[] = [{ de: 0, ate: antes, pontilhado: false, cheio: voce >= pts[0] }]
  const rotulos: Regua['rotulos'] = []
  for (const s of segs) {
    const a = xDe(s.a)
    const b = xDe(s.b)
    const cheio = voce >= s.b
    if (!s.pulo) {
      brutos.push({ de: a, ate: b, pontilhado: false, cheio })
      continue
    }
    const p1 = a + (gw * 7) / GAP
    const p2 = a + (gw * 32) / GAP
    brutos.push({ de: a, ate: p1, pontilhado: false, cheio }, { de: p1, ate: p2, pontilhado: true, cheio }, { de: p2, ate: b, pontilhado: false, cheio })
    rotulos.push({ de: p1, largura: p2 - p1, texto: `níveis ${s.a + 1} a ${s.b - 1}` })
  }
  // junta os trechos lisos e cheios seguidos (no desenho é uma barra só)
  const trechos: Trecho[] = []
  for (const t of brutos) {
    const ult = trechos[trechos.length - 1]
    if (ult && !ult.pontilhado && !t.pontilhado && ult.cheio === t.cheio && Math.abs(ult.ate - t.de) < 0.01) ult.ate = t.ate
    else trechos.push({ ...t })
  }
  return { x: xDe, trechos, rotulos, fim: FIM }
}
