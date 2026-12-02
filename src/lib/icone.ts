'use client'
// Ícone do app na página: troca o favicon e o apple-touch-icon na hora (arquivos em /widgets/icones/),
// põe o número de avisos no ícone do app instalado (Badging API), quando o celular deixa, e liga ou
// desliga os atalhos do toque longo no ícone (manifest com ou sem "shortcuts").
// <IconeDaPagina/> fica montado uma vez no Providers: vale no app inteiro.
import { useEffect } from 'react'
import { useDB } from '@/lib/store'
import { avisosNaoLidos } from '@/lib/selectors'

export const ICONES_ARQUIVO = ['petroleo', 'grafite', 'energia', 'pb', 'escuro', 'tingido', 'tematico', 'neon', 'chama', 'largada', 'brasa', 'dourado']

export const arquivoIcone = (id: string, tipo: 'svg' | '180' | '32' | '192') => {
  const x = ICONES_ARQUIVO.includes(id) ? id : 'petroleo'
  return tipo === 'svg' ? `/widgets/icones/${x}.svg` : `/widgets/icones/${x}-${tipo}.png`
}

function trocarLink(rel: string, id: string, criar: boolean) {
  const links = Array.from(document.head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`))
  if (!links.length) {
    if (!criar) return
    const l = document.createElement('link')
    l.rel = rel
    if (rel === 'apple-touch-icon') {
      l.setAttribute('sizes', '180x180')
      l.href = arquivoIcone(id, '180')
    } else {
      l.type = 'image/svg+xml'
      l.href = arquivoIcone(id, 'svg')
    }
    document.head.appendChild(l)
    return
  }
  for (const l of links) {
    const tipo = l.getAttribute('type') ?? ''
    const sizes = l.getAttribute('sizes') ?? ''
    if (rel === 'apple-touch-icon') l.href = arquivoIcone(id, '180')
    else if (tipo.includes('svg')) l.href = arquivoIcone(id, 'svg')
    else if (sizes.startsWith('192')) l.href = arquivoIcone(id, '192')
    else l.href = arquivoIcone(id, '32')
  }
}

/** Troca o ícone da aba e o da tela inicial (quem adicionar o app depois já leva o novo). */
export function aplicarIconeNaPagina(id: string) {
  if (typeof document === 'undefined') return
  trocarLink('icon', id, true)
  trocarLink('shortcut icon', id, false)
  trocarLink('apple-touch-icon', id, true)
}

/** O número no ícone do app instalado (só quando a pessoa deixou "Número de avisos" ligado). */
export function aplicarNumeroNoIcone(n: number, ligado: boolean) {
  if (typeof navigator === 'undefined') return
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> }
  try {
    if (ligado && n > 0) nav.setAppBadge?.(n)?.catch(() => {})
    else nav.clearAppBadge?.()?.catch(() => {})
  } catch {}
}

/** Manifest com os atalhos do toque longo (Treinar, Entrar com QR) ou sem eles ("Atalhos no ícone" desligado). */
export const MANIFEST_COM_ATALHOS = '/manifest.webmanifest'
export const MANIFEST_SEM_ATALHOS = '/manifest-sem-atalhos.webmanifest'

export function aplicarAtalhosNoIcone(ligado: boolean) {
  if (typeof document === 'undefined') return
  const href = ligado ? MANIFEST_COM_ATALHOS : MANIFEST_SEM_ATALHOS
  // o Next pode pôr os metadados no <body> (streaming): procura no documento todo
  const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="manifest"]'))
  if (!links.length) {
    const l = document.createElement('link')
    l.rel = 'manifest'
    l.href = href
    document.head.appendChild(l)
    return
  }
  for (const l of links) if (l.getAttribute('href') !== href) l.setAttribute('href', href)
}

/** Mantém o favicon, o número do ícone e os atalhos iguais ao que está em db.settings. */
export function useIconeDaPagina() {
  const { db } = useDB()
  const id = db.settings.icone
  const n = avisosNaoLidos(db)
  const ligado = db.settings.notificacoes?.numeroNoIcone !== false
  const atalhos = db.settings.notificacoes?.atalhosNoIcone !== false
  useEffect(() => {
    aplicarIconeNaPagina(id)
    // o Next põe de novo os <link rel="icon"> do layout quando navega: troca esses também
    if (typeof MutationObserver === 'undefined') return
    const fora = (l: Element) => l.tagName === 'LINK' && /icon/.test((l as HTMLLinkElement).rel) && !(l as HTMLLinkElement).href.includes(`/widgets/icones/${ICONES_ARQUIVO.includes(id) ? id : 'petroleo'}`)
    const mo = new MutationObserver((ms) => {
      if (ms.some((m) => Array.from(m.addedNodes).some((n) => n instanceof Element && fora(n)) || (m.type === 'attributes' && m.target instanceof Element && fora(m.target)))) aplicarIconeNaPagina(id)
    })
    mo.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] })
    return () => mo.disconnect()
  }, [id])
  useEffect(() => {
    aplicarNumeroNoIcone(n, ligado)
  }, [n, ligado])
  useEffect(() => {
    aplicarAtalhosNoIcone(atalhos)
    // o Next volta a pôr o <link rel="manifest"> do layout quando navega: troca esse também
    if (typeof MutationObserver === 'undefined') return
    const certo = atalhos ? MANIFEST_COM_ATALHOS : MANIFEST_SEM_ATALHOS
    const errado = (n: Node) => n instanceof HTMLLinkElement && n.rel === 'manifest' && n.getAttribute('href') !== certo
    const mo = new MutationObserver((ms) => {
      if (ms.some((m) => Array.from(m.addedNodes).some(errado) || (m.type === 'attributes' && errado(m.target)))) aplicarAtalhosNoIcone(atalhos)
    })
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] })
    return () => mo.disconnect()
  }, [atalhos])
}

/** Componente sem marcação, montado uma vez no Providers (vale no app inteiro). */
export function IconeDaPagina() {
  useIconeDaPagina()
  return null
}
