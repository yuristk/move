'use client'
// Gera o PNG do cartão do fim da temporada com as fontes do app embutidas (Barlow Condensed e Inter),
// sem o html-to-image tentar ler a folha de estilo do Google Fonts (outro domínio). Sem as fontes,
// a imagem sai com a fonte do sistema e o título estoura a linha.
import { toPng } from 'html-to-image'

let fontes: Promise<string> | null = null

function blobParaDataURL(b: Blob): Promise<string> {
  return new Promise((ok, erro) => {
    const fr = new FileReader()
    fr.onload = () => ok(String(fr.result))
    fr.onerror = () => erro(fr.error)
    fr.readAsDataURL(b)
  })
}

/** As @font-face do subconjunto latin, com os arquivos já em data URL (feito uma vez). */
function cssDasFontes(): Promise<string> {
  if (!fontes)
    fontes = (async () => {
      const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]')
      if (!link) return ''
      const css = await (await fetch(link.href)).text()
      const blocos = Array.from(css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g))
        .filter((m) => m[1] === 'latin')
        .map((m) => m[2])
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

/** html-to-image não copia o estilo calculado dos filhos de um <svg>: fixa as cores do tema enquanto gera. */
function fixarCoresSVG(el: HTMLElement) {
  const restaurar: [Element, string | null][] = []
  el.querySelectorAll('svg, svg *').forEach((n) => {
    if (!(n instanceof SVGElement)) return
    const cs = getComputedStyle(n)
    restaurar.push([n, n.getAttribute('style')])
    n.style.color = cs.color
    if (n.tagName.toLowerCase() !== 'svg') {
      n.style.fill = cs.fill
      n.style.stroke = cs.stroke
    }
  })
  return () => restaurar.forEach(([n, s]) => (s === null ? n.removeAttribute('style') : n.setAttribute('style', s)))
}

/** PNG (data URL) do cartão, em 2x, com as fontes do app. */
export async function cartaoPNG(el: HTMLElement): Promise<string> {
  const fontEmbedCSS = await cssDasFontes()
  const voltar = fixarCoresSVG(el)
  try {
    return await toPng(el, { pixelRatio: 2, cacheBust: true, fontEmbedCSS })
  } catch {
    return await toPng(el, { pixelRatio: 2, cacheBust: true, skipFonts: true })
  } finally {
    voltar()
  }
}
