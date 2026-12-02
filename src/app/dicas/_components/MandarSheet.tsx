'use client'
// "Mandar no grupo" (receita, dica ou profissional): vira um recado no mural do grupo escolhido
// (postToWall, 0 XP: carinho não é moeda). Também dá pra compartilhar fora do app (link).
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AvatarStack, Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { postToWall } from '@/lib/economy'
import { R } from '@/lib/routes'

export interface MandarProps {
  open: boolean
  onClose: () => void
  /** o que vai (ex.: "Receita do Roger") */
  eyebrow: string
  titulo: string
  /** a mensagem pronta (dá pra editar antes de mandar) */
  texto: string
  foto?: string | null
  /** caminho no app (pra compartilhar fora) */
  link: string
}

/** "do Trio das 6h" / "da Caminhada com a Jú" (pelo gênero da 1ª palavra do nome do grupo). */
const feminino = (nome: string) => /a$/i.test(nome.split(' ')[0])
export const doGrupo = (nome: string) => `${feminino(nome) ? 'da' : 'do'} ${nome}`
export const proGrupo = (nome: string) => `${feminino(nome) ? 'pra' : 'pro'} ${nome}`

export async function compartilharFora(titulo: string, texto: string, link: string): Promise<'share' | 'copiado' | 'erro'> {
  const url = typeof window !== 'undefined' ? `${window.location.origin}${link}` : link
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title: titulo, text: texto, url })
      return 'share'
    }
    await navigator.clipboard.writeText(`${texto} ${url}`)
    return 'copiado'
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'share'
    try {
      await navigator.clipboard.writeText(`${texto} ${url}`)
      return 'copiado'
    } catch {
      return 'erro'
    }
  }
}

export function MandarSheet({ open, onClose, eyebrow, titulo, texto, foto, link }: MandarProps) {
  const { db, update } = useDB()
  const toast = useToast()
  const router = useRouter()
  const grupos = S.meusGrupos(db)
  const [gid, setGid] = useState<string | null>(null)
  const [msg, setMsg] = useState(texto)
  useEffect(() => {
    if (open) {
      setMsg(texto)
      setGid(grupos.length === 1 ? grupos[0].id : null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, texto])

  const mandar = () => {
    const g = grupos.find((x) => x.id === gid)
    if (!g || !msg.trim()) return
    update((d) => {
      const p = postToWall(d, g.id, msg.trim())
      if (p) {
        p.titulo = titulo
        p.foto = foto ?? null
        p['link'] = link
      }
    })
    onClose()
    toast(
      <>
        Mandado no mural {feminino(g.nome) ? 'da' : 'do'} <b>{g.nome}</b>
      </>,
      { action: { label: 'Ver', onClick: () => router.push(R.grupo(g.id)) } },
    )
  }

  const fora = async () => {
    const r = await compartilharFora(titulo, msg.trim() || texto, link)
    if (r === 'copiado') toast('Link copiado. Cola onde quiser.')
    else if (r === 'erro') toast('Não deu pra compartilhar agora.')
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={eyebrow}
      title="Mandar no grupo"
      footer={
        <div className="c-col" style={{ gap: 8 }}>
          <button type="button" className="c-btn" disabled={!gid || !msg.trim()} onClick={mandar}>
            {gid ? `Mandar ${proGrupo(grupos.find((g) => g.id === gid)?.nome ?? 'grupo')}` : 'Escolha um grupo'}
          </button>
          <button type="button" className="c-btn sec in" onClick={fora} style={{ gap: 8 }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 15V4M8 8l4-4 4 4" />
              <path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" />
            </svg>
            Compartilhar fora do app
          </button>
        </div>
      }
    >
      <div className="c-row" style={{ gap: 12, padding: 10, borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" style={{ width: 56, height: 56, flex: 'none', borderRadius: 12, objectFit: 'cover' }} />
        ) : null}
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <b className="c-sm">{titulo}</b>
          <span className="c-xs c-mute">Vai como recado no mural · só o grupo vê · 0 XP</span>
        </span>
      </div>
      {grupos.length ? (
        <div className="c-col" role="radiogroup" aria-label="Escolha o grupo" style={{ gap: 8 }}>
          {grupos.map((g) => {
            const on = gid === g.id
            const ms = S.membros(db, g.id)
            return (
              <button key={g.id} type="button" role="radio" aria-checked={on} className={`c-opt${on ? ' on' : ''}`} onClick={() => setGid(g.id)} style={{ justifyContent: 'flex-start', gap: 12, padding: '8px 12px', textAlign: 'left' }}>
                <AvatarStack people={ms.slice(0, 3)} size="xs" />
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <b className="c-sm">{g.nome}</b>
                  <span className="c-xs c-mute">{ms.length} {ms.length === 1 ? 'pessoa' : 'pessoas'}</span>
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="c-sm c-mute">Você ainda não está num grupo. Compartilha o link com quem treina com você.</p>
      )}
      <label className="c-col" style={{ gap: 6 }}>
        <span className="c-lbl">Mensagem</span>
        <textarea className="c-in" value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} style={{ height: 'auto', minHeight: 88, padding: '12px 14px', resize: 'vertical', lineHeight: 1.4 }} />
      </label>
    </Sheet>
  )
}
