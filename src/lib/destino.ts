// Destino depois de entrar (/acesso?volta=...): só caminhos do próprio app (sem redirecionamento aberto).
import { R } from './routes'

/**
 * Só caminhos do próprio app. O navegador normaliza '/\\outro-site', '/<TAB>/outro-site' e parecidos para
 * '//outro-site' (outro domínio): por isso o destino é lido como URL e só vale se continuar neste site.
 */
export function destinoSeguro(volta: string | null, origem = typeof window !== 'undefined' ? window.location.origin : 'http://localhost') {
  if (!volta || volta[0] !== '/' || /[\\\u0000-\u001f\u007f]/.test(volta)) return R.inicio
  try {
    const u = new URL(volta, origem)
    if (u.origin !== origem || u.pathname.startsWith('//') || u.pathname === '/acesso' || u.pathname.startsWith('/acesso/')) return R.inicio
    return u.pathname + u.search + u.hash
  } catch {
    return R.inicio
  }
}
