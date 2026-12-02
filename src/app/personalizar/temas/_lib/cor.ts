// Conta de cor da "Sua cor": hex <-> HSV (o seletor) e OKLCH (o mesmo cálculo do c.css, que
// clareia ou escurece a cor até ficar legível). Nada de cor fixa: só a cor que a pessoa escolheu.

export const HEX_RE = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i

export function normHex(v: string): string | null {
  const m = v.trim().match(HEX_RE)
  if (!m) return null
  let h = m[1]
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  return `#${h.toUpperCase()}`
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = (normHex(hex) ?? '#000000').slice(1)
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (x: number) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase()
}

/** h 0-360, s 0-100, v 0-100 */
export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const R = r / 255
  const G = g / 255
  const B = b / 255
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const d = max - min
  let h = 0
  if (d) {
    if (max === R) h = ((G - B) / d) % 6
    else if (max === G) h = (B - R) / d + 2
    else h = (R - G) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h: Math.round(h), s: Math.round(max ? (d / max) * 100 : 0), v: Math.round(max * 100) }
}

export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const S = s / 100
  const V = v / 100
  const C = V * S
  const X = C * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = V - C
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) [r, g, b] = [C, X, 0]
  else if (h < 120) [r, g, b] = [X, C, 0]
  else if (h < 180) [r, g, b] = [0, C, X]
  else if (h < 240) [r, g, b] = [0, X, C]
  else if (h < 300) [r, g, b] = [X, 0, C]
  else [r, g, b] = [C, 0, X]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

export const hexToHsv = (hex: string) => rgbToHsv(...hexToRgb(hex))
export const hsvToHex = (h: number, s: number, v: number) => rgbToHex(...hsvToRgb(h, s, v))

/** OKLCH (L 0-1, C, h graus) a partir do hex. */
export function hexToOklch(hex: string): { l: number; c: number; h: number } {
  const lin = (u: number) => {
    const x = u / 255
    return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)
  }
  const [r, g, b] = hexToRgb(hex).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const C = Math.sqrt(A * A + B * B)
  let H = (Math.atan2(B, A) * 180) / Math.PI
  if (H < 0) H += 360
  return { l: L, c: C, h: H }
}

/**
 * A cor some no fundo do tema? (mesma regra do .a-livre no c.css: no escuro o botão vai até L .72,
 * no claro até L .50). Com folga, pra só avisar quando a mudança é visível.
 */
export function precisaAjuste(hex: string, claro: boolean): boolean {
  const { l, c } = hexToOklch(hex)
  if (claro) return l > 0.56 || c > 0.22
  return l < 0.66 || c > 0.22
}

/** Nome da cor pra leitor de tela e pro resumo: "azul-escuro", "laranja", "verde-claro". */
export function nomeDaCor(hex: string): string {
  const { h, s, v } = hexToHsv(hex)
  if (s < 12) return v < 20 ? 'preto' : v > 90 ? 'branco' : 'cinza'
  const nomes: [number, string][] = [
    [15, 'vermelho'],
    [40, 'laranja'],
    [65, 'amarelo'],
    [160, 'verde'],
    [195, 'ciano'],
    [255, 'azul'],
    [290, 'violeta'],
    [335, 'rosa'],
    [361, 'vermelho'],
  ]
  const nome = nomes.find(([lim]) => h < lim)?.[1] ?? 'vermelho'
  if (v < 45) return nome === 'azul' && s > 50 ? 'azul-marinho' : `${nome}-escuro`
  if (s < 45 && v > 80) return `${nome}-claro`
  return nome
}

/** Cor mais viva de uma imagem (o "Da foto"): amostra pequena num canvas, pega o tom mais frequente entre os vivos. */
export function corDaImagem(img: HTMLImageElement): string | null {
  try {
    const W = 48
    const H = Math.max(1, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * W))
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, W, H)
    const px = ctx.getImageData(0, 0, W, H).data
    const baldes = new Map<number, { n: number; r: number; g: number; b: number; peso: number }>()
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i]
      const g = px[i + 1]
      const b = px[i + 2]
      const { h, s, v } = rgbToHsv(r, g, b)
      if (s < 30 || v < 25) continue
      const k = Math.floor(h / 20)
      const x = baldes.get(k) ?? { n: 0, r: 0, g: 0, b: 0, peso: 0 }
      x.n++
      x.r += r
      x.g += g
      x.b += b
      x.peso += (s / 100) * (v / 100)
      baldes.set(k, x)
    }
    let melhor: { n: number; r: number; g: number; b: number; peso: number } | null = null
    for (const x of baldes.values()) if (!melhor || x.peso > melhor.peso) melhor = x
    if (!melhor) {
      // foto sem cor viva: a média
      let r = 0
      let g = 0
      let b = 0
      const n = px.length / 4
      for (let i = 0; i < px.length; i += 4) {
        r += px[i]
        g += px[i + 1]
        b += px[i + 2]
      }
      return rgbToHex(r / n, g / n, b / n)
    }
    return rgbToHex(melhor.r / melhor.n, melhor.g / melhor.n, melhor.b / melhor.n)
  } catch {
    return null
  }
}
