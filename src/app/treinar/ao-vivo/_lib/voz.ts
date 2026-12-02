// Aviso por voz (síntese de voz do aparelho, em português). "Ana" usa uma voz feminina e
// "Roger" uma masculina quando o aparelho tem as duas; sem voz no aparelho, só aparece o recado.

function vozes(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  return window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('pt'))
}

const FEM = /(luciana|francisca|maria|ana|vit[oó]ria|camila|fernanda|helo|female|feminina|google português)/i
const MASC = /(daniel|ant[oô]nio|felipe|ricardo|male|masculin)/i

export function temVoz() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/** Fala o texto com a voz da Ana ou do Roger. Devolve false quando o aparelho não fala. */
export function falar(texto: string, quem: 'ana' | 'roger' | 'nenhuma', volume = 70) {
  if (quem === 'nenhuma' || !temVoz()) return false
  try {
    const u = new SpeechSynthesisUtterance(texto)
    u.lang = 'pt-BR'
    u.volume = Math.max(0, Math.min(1, volume / 100))
    u.rate = 1.02
    const vs = vozes()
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
