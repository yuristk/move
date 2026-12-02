'use client'
// Gera a imagem do cartão (ou do story) com html-to-image e manda pro compartilhar do celular
// (navigator.share com arquivo). Sem compartilhar de arquivo, baixa a imagem.
import { toBlob } from 'html-to-image'

export type ResultadoImagem = 'compartilhou' | 'baixou' | 'cancelou' | 'erro'

/** Só exporta o que não tem data-fora-da-imagem (ex.: o nível do passe na retrospectiva). */
const filtro = (n: HTMLElement) => !(n instanceof HTMLElement && n.dataset && n.dataset.foraDaImagem !== undefined)

// As fontes do app (Google Fonts, só o subconjunto latin) embutidas uma vez, pra imagem sair com
// Barlow Condensed e Inter sem o html-to-image tentar ler a folha de estilo de outro domínio.
let fontes: Promise<string> | null = null
function blobParaDataURL(b: Blob): Promise<string> {
  return new Promise((ok, erro) => {
    const fr = new FileReader()
    fr.onload = () => ok(String(fr.result))
    fr.onerror = () => erro(fr.error)
    fr.readAsDataURL(b)
  })
}
function cssDasFontes(): Promise<string> {
  if (!fontes)
    fontes = (async () => {
      const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]')
      if (!link) return ''
      const css = await (await fetch(link.href)).text()
      const blocos = Array.from(css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)).filter((m) => m[1] === 'latin').map((m) => m[2])
      const cache = new Map<string, Promise<string>>()
      const saida = await Promise.all(
        blocos.map(async (b) => {
          const url = b.match(/url\(([^)]+)\)/)?.[1]?.replace(/["']/g, '')
          if (!url) return ''
          if (!cache.has(url)) cache.set(url, fetch(url).then((r) => r.blob()).then(blobParaDataURL))
          return b.replace(/url\([^)]+\)/, `url(${await cache.get(url)})`)
        }),
      )
      return saida.join('\n')
    })().catch(() => '')
  return fontes
}

/** html-to-image copia o estilo calculado de cada elemento, mas não dos filhos de um <svg>:
 *  aqui as cores dos SVGs (que vêm das variáveis do tema) viram valores fixos enquanto a imagem é gerada. */
function fixarCoresSVG(el: HTMLElement) {
  const restaurar: [Element, string | null][] = []
  el.querySelectorAll('svg *').forEach((n) => {
    if (!(n instanceof SVGElement)) return
    const cs = getComputedStyle(n)
    restaurar.push([n, n.getAttribute('style')])
    n.style.fill = cs.fill
    n.style.stroke = cs.stroke
    n.style.opacity = cs.opacity
    if (n.tagName.toLowerCase() === 'stop') n.style.stopColor = cs.stopColor
  })
  el.querySelectorAll('svg').forEach((s) => {
    restaurar.push([s, s.getAttribute('style')])
    ;(s as SVGElement).style.color = getComputedStyle(s).color
  })
  return () => restaurar.forEach(([n, s]) => (s === null ? n.removeAttribute('style') : n.setAttribute('style', s)))
}

/** PNG do elemento, em 2x (ou 3x em telas densas), com o fundo do tema. */
export async function gerarPNG(el: HTMLElement): Promise<Blob | null> {
  const fundo = getComputedStyle(el).backgroundColor
  const bg = fundo && fundo !== 'rgba(0, 0, 0, 0)' ? fundo : getComputedStyle(document.querySelector('.app-root') ?? document.body).backgroundColor
  const ratio = Math.min(3, Math.max(2, window.devicePixelRatio || 1))
  const fontEmbedCSS = await cssDasFontes()
  const opts = { pixelRatio: ratio, cacheBust: false, backgroundColor: bg, filter: filtro, fontEmbedCSS, style: { transform: 'none', margin: '0' } }
  const voltar = fixarCoresSVG(el)
  try {
    return await toBlob(el, opts)
  } catch {
    try {
      return await toBlob(el, { ...opts, fontEmbedCSS: '', skipFonts: true })
    } catch {
      return null
    }
  } finally {
    voltar()
  }
}

/** Baixa um blob como arquivo. */
export function baixarBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Gera e baixa a imagem. */
export async function baixarImagem(el: HTMLElement | null, nome: string): Promise<ResultadoImagem> {
  if (!el) return 'erro'
  const blob = await gerarPNG(el)
  if (!blob) return 'erro'
  baixarBlob(blob, nome)
  return 'baixou'
}

/** Gera e compartilha (stories, WhatsApp...). Sem compartilhar de arquivo no aparelho, baixa. */
export async function compartilharImagem(el: HTMLElement | null, nome: string, texto: string): Promise<ResultadoImagem> {
  if (!el) return 'erro'
  const blob = await gerarPNG(el)
  if (!blob) return 'erro'
  const file = new File([blob], nome, { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'TB3 Move Junto', text: texto })
      return 'compartilhou'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelou'
    }
  }
  baixarBlob(blob, nome)
  return 'baixou'
}

/** Começa a baixar as fontes da imagem antes do toque (o compartilhar do celular tem pressa). */
export function prepararImagem() {
  if (typeof window !== 'undefined') void cssDasFontes()
}
