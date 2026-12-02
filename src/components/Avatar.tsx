'use client'
// Avatar (img.c-av) e pilha de avatares (.c-stk) dos desenhos.
// <Avatar person="roger" size="s" ring="grupo" status="cheguei" />  ·  <AvatarStack people={['roger','ana']} size="xs" ring="grupo" />
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import type { Person } from '@/lib/types'

export type AvatarSize = 'xs' | 's' | 'md' | 'm' | 'l' | 'xl' | number
/** anel: grupo = cor do grupo (.g), eu = borda do texto (.me), acao = moldura da Vitrine (.a),
 *  sozinho / aoVivo = cor do papel, nenhum = linha neutra. "auto" = eu se for o usuário, senão neutro */
export type AvatarRing = 'auto' | 'grupo' | 'eu' | 'acao' | 'sozinho' | 'aoVivo' | 'nenhum'
/** status que a pessoa MARCOU (nunca GPS): cheguei = bolinha ao vivo; indo = bolinha da sequência */
export type AvatarStatus = 'cheguei' | 'indo' | null | undefined

const SIZE_CLASS: Record<string, string> = { xs: 'xs', s: 's', md: '', m: 'm', l: 'l', xl: 'xl' }

function usePerson(p: Person | string | undefined): { person?: Person; meId: string } {
  const { db } = useDB()
  if (!p) return { meId: db.meId }
  if (typeof p === 'string') return { person: db.people.find((x) => x.id === p), meId: db.meId }
  return { person: p, meId: db.meId }
}

export interface AvatarProps {
  /** a pessoa (objeto) ou o id dela em db.people */
  person: Person | string
  /** xs 22 · s 28 · md 40 (padrão) · m 46 · l 58 · xl 84 · ou número em px */
  size?: AvatarSize
  ring?: AvatarRing
  status?: AvatarStatus
  /** texto alternativo (padrão: nome). Use decorative quando o nome já está escrito ao lado */
  alt?: string
  decorative?: boolean
  /** vira link (ex.: R.perfil) com aria-label = alt */
  href?: string
  className?: string
  style?: CSSProperties
}

export function Avatar({ person, size = 'md', ring = 'auto', status, alt, decorative, href, className, style }: AvatarProps) {
  const { person: p, meId } = usePerson(person)
  const nome = p?.nome || 'Pessoa' // o nome do perfil (o apelido fica pro "Fala, ...")
  const src = p?.foto || '/fotos/av1.jpg'
  const r = ring === 'auto' ? (p?.id === meId ? 'eu' : 'nenhum') : ring
  const cls = ['c-av', typeof size === 'string' ? SIZE_CLASS[size] : '', r === 'grupo' ? 'g' : r === 'eu' ? 'me' : r === 'acao' ? 'a' : '', className]
    .filter(Boolean)
    .join(' ')
  const st: CSSProperties = { ...style }
  if (typeof size === 'number') {
    st.width = size
    st.height = size
  }
  if (r === 'sozinho') st.borderColor = 'var(--c-solo)'
  if (r === 'aoVivo') st.borderColor = 'var(--c-live)'
  const altTxt = decorative ? '' : (alt ?? nome)
  // eslint-disable-next-line @next/next/no-img-element
  let el = <img className={cls} src={src} alt={href ? '' : altTxt} style={st} loading="lazy" decoding="async" />
  if (status) {
    el = (
      <span style={{ position: 'relative', display: 'flex', flex: 'none' }}>
        {el}
        <i className={status === 'indo' ? 'c-st-dot go' : 'c-st-dot'} aria-hidden="true" />
      </span>
    )
  }
  if (href) {
    return (
      <Link href={href} aria-label={alt ?? nome} style={{ flex: 'none', display: 'flex', borderRadius: '50%' }}>
        {el}
      </Link>
    )
  }
  return el
}

export interface AvatarStackProps {
  /** pessoas (objetos ou ids) na ordem de cima pra baixo */
  people: (Person | string)[]
  size?: 'xs' | 's' | 'md' | 'm'
  ring?: AvatarRing
  /** quantos mostrar antes do "+N" (padrão: todos) */
  max?: number
  /** rótulo da pilha (ex.: "Roger e Ana confirmaram"); sem ele as fotos são decorativas */
  label?: string
  className?: string
  style?: CSSProperties
}

export function AvatarStack({ people, size = 's', ring = 'auto', max, label, className, style }: AvatarStackProps) {
  const shown = max && people.length > max ? people.slice(0, max) : people
  const extra = people.length - shown.length
  return (
    <span className={['c-stk', className].filter(Boolean).join(' ')} style={style} role={label ? 'img' : undefined} aria-label={label}>
      {shown.map((p, i) => (
        <Avatar key={typeof p === 'string' ? p : p.id + i} person={p} size={size} ring={ring} decorative />
      ))}
      {extra > 0 && (
        <span className="c-more" aria-hidden={label ? true : undefined}>
          +{extra}
        </span>
      )}
    </span>
  )
}

export default Avatar
