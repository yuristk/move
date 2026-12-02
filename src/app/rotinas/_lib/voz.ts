// Áudio guiado da rotina: a síntese de voz do aparelho, em português ("agora corre, 3 min!").
// Sem voz no aparelho, o player mostra o aviso na tela e vibra (quando pode).

export function temVoz() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function falar(texto: string, volume = 80) {
  if (!temVoz()) return false
  try {
    const u = new SpeechSynthesisUtterance(texto)
    u.lang = 'pt-BR'
    u.volume = Math.max(0, Math.min(1, volume / 100))
    u.rate = 1.02
    const v = window.speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith('pt'))
    if (v) u.voice = v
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

export function vibrar(ms: number | number[] = 120) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms)
  } catch {
    // nada
  }
}
