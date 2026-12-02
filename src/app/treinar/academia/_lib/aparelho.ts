// Recursos do aparelho usados na academia, na natação e no treino surpresa:
// tela sempre acesa (Wake Lock), foto reduzida pra guardar no aparelho, voz e vibração.

type Sentinela = { release: () => Promise<void>; released?: boolean }
type ComWakeLock = Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinela> } }

/** Mantém a tela acesa enquanto `ligado`. Devolve uma função pra soltar. */
export function manterAcesa(): () => void {
  let s: Sentinela | null = null
  let vivo = true
  const pedir = async () => {
    try {
      const n = navigator as ComWakeLock
      if (!vivo || !n.wakeLock || document.visibilityState !== 'visible') return
      s = await n.wakeLock.request('screen')
    } catch {
      // aparelho sem suporte ou bateria baixa: segue sem travar a tela
    }
  }
  const voltou = () => {
    if (document.visibilityState === 'visible' && (!s || s.released)) void pedir()
  }
  void pedir()
  document.addEventListener('visibilitychange', voltou)
  return () => {
    vivo = false
    document.removeEventListener('visibilitychange', voltou)
    s?.release().catch(() => undefined)
    s = null
  }
}

/** Reduz a foto (lado maior = max px) e devolve um data URL JPEG pra guardar no aparelho. */
export function reduzirFoto(f: File, max = 900): Promise<string> {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.max(1, Math.round(img.width * k))
      cv.height = Math.max(1, Math.round(img.height * k))
      const ctx = cv.getContext('2d')
      URL.revokeObjectURL(url)
      if (!ctx) return erro(new Error('sem canvas'))
      ctx.drawImage(img, 0, 0, cv.width, cv.height)
      ok(cv.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      erro(new Error('foto inválida'))
    }
    img.src = url
  })
}

const FEM = /(luciana|francisca|maria|ana|vit[oó]ria|camila|fernanda|helo|female|feminina|google português)/i
const MASC = /(daniel|ant[oô]nio|felipe|ricardo|male|masculin)/i

export const temVoz = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** Fala com a voz da Ana (feminina) ou do Roger (masculina). false = o aparelho não fala. */
export function falar(texto: string, quem: 'ana' | 'roger' | 'nenhuma', volume = 70) {
  if (quem === 'nenhuma' || !temVoz()) return false
  try {
    const u = new SpeechSynthesisUtterance(texto)
    u.lang = 'pt-BR'
    u.volume = Math.max(0, Math.min(1, volume / 100))
    u.rate = 1.02
    const vs = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('pt'))
    const escolha = vs.find((v) => (quem === 'ana' ? FEM : MASC).test(v.name)) ?? vs[0]
    if (escolha) u.voice = escolha
    u.pitch = quem === 'ana' ? 1.12 : 0.88
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
    return true
  } catch {
    return false
  }
}

export function calar() {
  try {
    if (temVoz()) window.speechSynthesis.cancel()
  } catch {
    // nada
  }
}

/** Vibração curta (quando o aparelho deixa e a pessoa não desligou). */
export function vibrar(ligado: boolean, padrao: number | number[] = 30) {
  try {
    if (ligado && 'vibrate' in navigator) navigator.vibrate(padrao)
  } catch {
    // nada
  }
}
