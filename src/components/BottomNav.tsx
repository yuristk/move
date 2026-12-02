'use client'
// Barra inferior (DESIGN-C, "Barra inferior"). Início e Treinar são fixos; as posições 2, 4 e 5
// vêm de db.settings.barra (ex.: ['grupos', 'dicas', 'perfil']), que o CPersonalizar troca.
// Treinar não é aba: é o botão de ação com forma própria e nunca fica marcado como ativo.
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import type { Settings } from '@/lib/types'
import { Icon, type IconName } from './Icon'

export type NavKey = 'inicio' | 'grupos' | 'treinar' | 'dicas' | 'perfil' | 'agenda' | 'evolucao' | 'desafios' | 'atividades'

export const NAV_ITEMS: Record<NavKey, { label: string; href: string; icon: IconName }> = {
  inicio: { label: 'Início', href: R.inicio, icon: 'inicio' },
  grupos: { label: 'Grupos', href: R.grupos, icon: 'grupos' },
  treinar: { label: 'Treinar', href: R.treinar, icon: 'treinar' },
  dicas: { label: 'Dicas', href: R.dicas, icon: 'dicas' },
  perfil: { label: 'Perfil', href: R.perfil, icon: 'perfil' },
  agenda: { label: 'Agenda', href: R.agenda, icon: 'agenda' },
  evolucao: { label: 'Evolução', href: R.evolucao, icon: 'evolucao' },
  desafios: { label: 'Desafios', href: R.desafios, icon: 'desafios' },
  atividades: { label: 'Atividades', href: R.atividades, icon: 'atividades' },
}

/** Abas que o usuário pode pôr nas posições 2, 4 e 5. */
export const NAV_TROCAVEIS: NavKey[] = ['grupos', 'dicas', 'perfil', 'agenda', 'evolucao', 'desafios', 'atividades']
export const BARRA_PADRAO: [NavKey, NavKey, NavKey] = ['grupos', 'dicas', 'perfil']

/** Lê db.settings.barra (3 abas: posições 2, 4 e 5). Valor inválido volta ao padrão. */
export function barraDe(s: Settings): [NavKey, NavKey, NavKey] {
  const b = s.barra
  if (Array.isArray(b) && b.length === 3 && b.every((k) => NAV_TROCAVEIS.includes(k as NavKey)) && new Set(b).size === 3) {
    return b as [NavKey, NavKey, NavKey]
  }
  return BARRA_PADRAO
}

/** Aba ativa a partir do caminho (quando a tela não diz). */
export function navFromPath(p: string): NavKey | undefined {
  if (p === '/' || p === '/comeco') return 'inicio'
  const first = '/' + (p.split('/')[1] ?? '')
  const map: Record<string, NavKey> = {
    '/grupos': 'grupos',
    '/desafios': 'grupos',
    '/dicas': 'dicas',
    '/receitas': 'dicas',
    '/rotinas': 'dicas',
    '/profissionais': 'dicas',
    '/perfil': 'perfil',
    '/agenda': 'agenda',
    '/evolucao': 'evolucao',
    '/atividades': 'atividades',
    '/passe': 'inicio',
  }
  return map[first]
}

export interface BottomNavProps {
  /** aba ativa; sem ela, a barra deduz pelo caminho */
  active?: NavKey
}

export function BottomNav({ active }: BottomNavProps) {
  const { db } = useDB()
  const pathname = usePathname() ?? '/'
  const [p2, p4, p5] = barraDe(db.settings)
  const on = active ?? navFromPath(pathname)
  const naBarra: NavKey[] = ['inicio', p2, p4, p5]
  // aba fora da barra: marca a "mãe", como nos desenhos (Desafios e Agenda → Grupos; Atividades e Evolução → Início)
  let ativo: NavKey | undefined = on && naBarra.includes(on) ? on : undefined
  if (!ativo && on) {
    const mae: Partial<Record<NavKey, NavKey>> = { desafios: 'grupos', agenda: 'grupos', atividades: 'inicio', evolucao: 'inicio' }
    const m = mae[on]
    if (m && naBarra.includes(m)) ativo = m
  }

  const aba = (k: NavKey) => {
    const it = NAV_ITEMS[k]
    const isOn = ativo === k
    return (
      <Link key={k} href={it.href} className={isOn ? 'on' : undefined} aria-current={isOn ? 'page' : undefined}>
        <Icon name={it.icon} size={22} strokeWidth={2} />
        {it.label}
      </Link>
    )
  }

  return (
    <nav className="c-nav" aria-label="Navegação principal">
      {aba('inicio')}
      {aba(p2)}
      <Link className="go" href={R.treinar} aria-label="Treinar">
        <span>
          <Icon name="treinar" size={24} strokeWidth={2.3} />
        </span>
        Treinar
      </Link>
      {aba(p4)}
      {aba(p5)}
    </nav>
  )
}

export default BottomNav
