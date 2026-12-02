'use client'
// "Trocar foto": as fotos do treino (galeria do treino e do grupo), tirar uma agora com a câmera
// ou escolher do aparelho. A foto do aparelho é reduzida (até 1080 px) e fica salva no cartão.
import { useRef, useState } from 'react'
import { Sheet } from '@/components'
import type { DB } from '@/lib/types'
import { diaBR } from '@/lib/economy'
import { deGrupo, type TreinoResumo } from '@/app/treinar/resumo/_lib/treino'

export function fotosDoTreino(db: DB, r: TreinoResumo): { src: string; alt: string }[] {
  const lista: { src: string; alt: string }[] = []
  const add = (src: string | null | undefined, alt: string) => {
    if (src && !lista.some((f) => f.src === src)) lista.push({ src, alt })
  }
  add(r.act.foto, 'Foto do treino')
  const dia = diaBR(r.act.inicio)
  for (const p of db.posts) if (p.foto && (p.activityId === r.act.id || (r.act.sessionId && db.activities.find((a) => a.id === p.activityId)?.sessionId === r.act.sessionId))) add(p.foto, 'Foto do post do treino')
  for (const s of db.surprises)
    if (s.grupoId === r.act.grupoId)
      for (const reg of s.registros)
        if (diaBR(reg.em) === dia) {
          const quem = reg.personId === db.meId ? 'sua' : `de ${db.people.find((p) => p.id === reg.personId)?.nome ?? 'alguém do grupo'}`
          add(reg.foto, `Foto ${quem} no treino surpresa`)
          add(reg.selfie, `Selfie ${quem} no treino surpresa`)
        }
  add(r.grupo?.capa, `Capa ${deGrupo(r.grupo?.nome ?? 'grupo')}`)
  for (const [src, alt] of [
    ['/fotos/selfie.jpg', 'Selfie na chegada'],
    ['/fotos/hero.jpg', 'Correndo juntos ao amanhecer'],
    ['/fotos/grupo.jpg', 'O grupo reunido'],
    ['/fotos/amigos.jpg', 'Amigos depois do treino'],
    ['/fotos/movimento.jpg', 'Em movimento'],
    ['/fotos/rua.jpg', 'Na rua'],
    ['/fotos/caminhada.jpg', 'Caminhada'],
  ] as const)
    add(src, alt)
  return lista
}

/** Lê a imagem do aparelho e reduz pra caber no cartão (JPEG até 1080 px). */
export function lerImagem(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    fr.onerror = () => reject(fr.error)
    fr.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('imagem'))
      img.onload = () => {
        const k = Math.min(1, 1080 / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k)
        c.height = Math.round(img.height * k)
        const ctx = c.getContext('2d')
        if (!ctx) return resolve(String(fr.result))
        ctx.drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/jpeg', 0.82))
      }
      img.src = String(fr.result)
    }
    fr.readAsDataURL(file)
  })
}

export function FotoSheet({ open, onClose, db, r, atual, onEscolher }: { open: boolean; onClose: () => void; db: DB; r: TreinoResumo; atual: string; onEscolher: (src: string, alt: string) => void }) {
  const camera = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState<string | null>(null)
  const fotos = fotosDoTreino(db, r)
  const doAparelho = atual.startsWith('data:')
  const onArquivo = async (f: File | undefined) => {
    if (!f) return
    setErro(null)
    try {
      onEscolher(await lerImagem(f), 'Foto do aparelho')
      onClose()
    } catch {
      setErro('Não deu pra abrir essa foto. Tenta outra?')
    }
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Foto do cartão"
      title="Trocar foto"
      footer={
        <div className="c-g2">
          <button type="button" className="c-btn sec sm" onClick={() => camera.current?.click()} style={{ gap: 8 }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="6" width="18" height="14" rx="3" />
              <circle cx="12" cy="13" r="3.5" />
              <path d="M8.5 6l1.5-2.5h4L15.5 6" />
            </svg>
            Tirar foto
          </button>
          <button type="button" className="c-btn sm" onClick={() => galeria.current?.click()} style={{ gap: 8 }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="3" width="16" height="18" rx="3" />
              <circle cx="9.5" cy="8.5" r="1.8" />
              <path d="M4 16l4.5-4 3.5 3 2.5-2 5.5 4.5" />
            </svg>
            Do aparelho
          </button>
        </div>
      }
    >
      <p className="c-sm c-mute">Só sai quem topou aparecer. A foto fica no cartão deste treino.</p>
      {doAparelho && (
        <div className="c-row" style={{ gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={atual} alt="Foto do aparelho, em uso" style={{ width: 56, height: 56, borderRadius: 12, objectFit: 'cover', boxShadow: '0 0 0 2px var(--c-sel)' }} />
          <span className="c-sm c-b">Foto do aparelho · em uso</span>
        </div>
      )}
      <div className="c-sec" style={{ marginTop: 2 }}>
        <h3 className="c-st">Galeria do treino</h3>
        <span className="c-xs c-mute">{fotos.length} fotos</span>
      </div>
      <div role="radiogroup" aria-label="Fotos do treino" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {fotos.map((f) => {
          const on = f.src === atual
          return (
            <button
              key={f.src}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${f.alt}${on ? ', em uso' : ''}`}
              onClick={() => {
                onEscolher(f.src, f.alt)
                onClose()
              }}
              style={{ position: 'relative', aspectRatio: '3 / 4', border: 0, padding: 0, borderRadius: 'var(--c-r2)', overflow: 'hidden', cursor: 'pointer', background: 'var(--c-card2)', boxShadow: on ? '0 0 0 3px var(--c-sel)' : 'inset 0 0 0 var(--c-bw) var(--c-line2)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              {on && (
                <span aria-hidden="true" style={{ position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
              )}
            </button>
          )
        })}
      </div>
      {erro && (
        <p className="c-sm c-tf" role="alert">
          {erro}
        </p>
      )}
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onArquivo(e.target.files?.[0])} />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={(e) => onArquivo(e.target.files?.[0])} />
    </Sheet>
  )
}
