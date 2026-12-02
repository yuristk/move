// Permissões do primeiro uso (CPermissoes): cada chave grava em db.settings e, quando o navegador tem a
// permissão de verdade (localização, notificação, câmera), pede na hora em que a pessoa liga.
// A Saúde do celular não existe no navegador: a chave só vale pro app (e mostra o widget Passos no Início).
import type { DB, HomeSlot } from '@/lib/types'

export type Chave = 'localizacao' | 'avisosGrupo' | 'saudeCelular' | 'camera'

/** O que o navegador respondeu. */
export type Resposta = 'ok' | 'negado' | 'dispensado' | 'sem-suporte' | 'sem-aparelho'

/** Estado da permissão no navegador agora (sem pedir nada), quando dá pra saber. */
export type EstadoNavegador = 'granted' | 'denied' | 'prompt' | 'desconhecido'

export const NOME: Record<Chave, string> = {
  localizacao: 'Localização no treino',
  avisosGrupo: 'Avisos do grupo',
  saudeCelular: 'Saúde do celular',
  camera: 'Câmera',
}

/** Pede a localização (só pra o navegador perguntar; o app não guarda a posição). */
export function pedirLocalizacao(): Promise<Resposta> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return Promise.resolve('sem-suporte')
  return new Promise((ok) => {
    try {
      navigator.geolocation.getCurrentPosition(
        () => ok('ok'),
        // 1 = negou; 2 e 3 = deixou, mas o GPS não respondeu agora (vale do mesmo jeito)
        (e) => ok(e.code === 1 ? 'negado' : 'ok'),
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60_000 },
      )
    } catch {
      ok('sem-suporte')
    }
  })
}

/** Pede as notificações do navegador (os avisos também aparecem dentro do app). */
export async function pedirNotificacao(): Promise<Resposta> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'sem-suporte'
  try {
    if (Notification.permission === 'granted') return 'ok'
    if (Notification.permission === 'denied') return 'negado'
    const r = await Notification.requestPermission()
    return r === 'granted' ? 'ok' : r === 'denied' ? 'negado' : 'dispensado'
  } catch {
    return 'sem-suporte'
  }
}

/** Pede a câmera e solta na hora (só pra o navegador perguntar; nada é gravado). */
export async function pedirCamera(): Promise<Resposta> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return 'sem-suporte'
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
    s.getTracks().forEach((t) => t.stop())
    return 'ok'
  } catch (e) {
    const n = (e as DOMException)?.name ?? ''
    if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') return 'negado'
    if (n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'NotReadableError' || n === 'DevicesNotFoundError') return 'sem-aparelho'
    return 'sem-suporte'
  }
}

/** Pede a permissão do navegador que corresponde a cada chave (a Saúde não tem no navegador). */
export function pedir(ch: Chave): Promise<Resposta> {
  if (ch === 'localizacao') return pedirLocalizacao()
  if (ch === 'avisosGrupo') return pedirNotificacao()
  if (ch === 'camera') return pedirCamera()
  return Promise.resolve('sem-suporte')
}

/** Lê o estado da permissão no navegador sem pedir (Permissions API, quando existe). */
export async function estadoNavegador(ch: Chave): Promise<EstadoNavegador> {
  if (ch === 'saudeCelular') return 'desconhecido'
  try {
    if (ch === 'avisosGrupo') {
      if (typeof window === 'undefined' || !('Notification' in window)) return 'desconhecido'
      const p = Notification.permission
      return p === 'default' ? 'prompt' : p
    }
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return 'desconhecido'
    const name = (ch === 'localizacao' ? 'geolocation' : 'camera') as PermissionName
    const r = await navigator.permissions.query({ name })
    return r.state
  } catch {
    return 'desconhecido'
  }
}

/**
 * Grava a chave em db.settings. A Saúde do celular ligada mostra o widget Passos no Início
 * (entra no fim, pequeno); desligada, o widget some de novo.
 */
export function gravar(d: DB, ch: Chave, on: boolean) {
  d.settings.privacidade[ch] = on
  if (ch === 'avisosGrupo') {
    // os avisos de grupo que o CConfig também mostra: convites e sessão aberta
    d.settings.notificacoes.convites = on
    d.settings.notificacoes.sessao = on
  }
  if (ch === 'saudeCelular') {
    const slot = d.settings.inicio.find((s) => s.id === 'passos')
    if (on) {
      if (slot) slot.visivel = true
      else d.settings.inicio.push({ id: 'passos', tamanho: 'P', visivel: true } satisfies HomeSlot)
    } else if (slot) slot.visivel = false
  }
}

/** O texto do aviso depois de pedir, quando o navegador não deixou ou não tem o recurso. */
export function avisoDaResposta(ch: Chave, r: Resposta): { texto: string; manter: boolean } | null {
  if (r === 'ok') return null
  if (ch === 'localizacao') {
    if (r === 'negado') return { texto: 'O navegador não deixou usar a localização. Libera nos ajustes do navegador e liga de novo.', manter: false }
    return { texto: 'Este navegador não dá a localização. No celular, o mapa aparece com a sessão aberta.', manter: true }
  }
  if (ch === 'camera') {
    if (r === 'negado') return { texto: 'O navegador não deixou usar a câmera. Libera nos ajustes do navegador e liga de novo.', manter: false }
    if (r === 'sem-aparelho') return { texto: 'Não achei câmera neste aparelho. No celular, ela abre na hora de ler o QR.', manter: true }
    return { texto: 'Este navegador não abre a câmera. Dá pra digitar o código da sala e escolher a foto da galeria.', manter: true }
  }
  if (ch === 'avisosGrupo') {
    if (r === 'negado') return { texto: 'Os avisos aparecem aqui no app. Pra tocar no celular, libera as notificações nos ajustes do navegador.', manter: true }
    if (r === 'dispensado') return { texto: 'Os avisos aparecem aqui no app. Pra tocar no celular, permite as notificações quando o navegador perguntar.', manter: true }
    return { texto: 'Os avisos aparecem aqui no app (este navegador não manda notificação).', manter: true }
  }
  return null
}
