'use client'
// "Da foto": pega a cor mais viva de uma foto (dos seus treinos, do grupo ou do celular).
import { useRef, useState } from 'react'
import { Sheet } from '@/components'
import { corDaImagem, nomeDaCor } from '../../temas/_lib/cor'

export function DaFoto({ open, onClose, fotos, onCor }: { open: boolean; onClose: () => void; fotos: { src: string; nome: string }[]; onCor: (hex: string, de: string) => void }) {
  const [lendo, setLendo] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const arquivo = useRef<HTMLInputElement>(null)

  const ler = (src: string, nome: string, revogar?: boolean) => {
    setLendo(src)
    setErro(null)
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      const c = corDaImagem(img)
      if (revogar) URL.revokeObjectURL(src)
      setLendo(null)
      if (!c) {
        setErro('Não deu pra ler a cor dessa foto. Tenta outra.')
        return
      }
      onCor(c, nome)
      onClose()
    }
    img.onerror = () => {
      setLendo(null)
      setErro('Não deu pra abrir essa foto. Tenta outra.')
    }
    img.src = src
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow="Sua cor" title="Pegar a cor de uma foto">
      <p className="c-sm c-mute">Toque numa foto: a gente pega a cor mais viva dela. A foto não sai do celular.</p>
      <div className="c-g3" style={{ gap: 8 }}>
        {fotos.map((f) => (
          <button
            key={f.src}
            type="button"
            onClick={() => ler(f.src, f.nome)}
            aria-label={`Usar a cor da foto: ${f.nome}`}
            disabled={!!lendo}
            style={{ position: 'relative', aspectRatio: '1', borderRadius: 'var(--c-r2)', overflow: 'hidden', border: 'var(--c-bw) solid var(--c-line2)', padding: 0, cursor: 'pointer', background: 'var(--c-card2)' }}
          >
            <img src={f.src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: lendo === f.src ? 0.5 : 1 }} />
            <span className="c-xs" style={{ position: 'absolute', left: 6, right: 6, bottom: 5, color: 'var(--c-on-photo)', fontWeight: 600, textShadow: '0 1px 3px rgba(0,0,0,.7)', textAlign: 'left', lineHeight: 1.2 }}>
              {f.nome}
            </span>
          </button>
        ))}
      </div>
      <input
        ref={arquivo}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) ler(URL.createObjectURL(f), 'sua foto', true)
          e.target.value = ''
        }}
      />
      <button type="button" className="c-btn sec in" onClick={() => arquivo.current?.click()} style={{ gap: 8 }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="15" rx="3" />
          <circle cx="9" cy="11" r="2" />
          <path d="M21 17l-5-5-9 8" />
        </svg>
        Escolher do celular
      </button>
      {erro && (
        <p className="c-sm" role="alert" style={{ color: 'var(--c-fire-t)' }}>
          {erro}
        </p>
      )}
      {lendo && <p className="c-xs c-mute" role="status">Lendo a cor…</p>}
      <p className="c-xs c-mute">Depois a gente ajusta o tom pra ficar legível no tema, e o seu código fica guardado.</p>
    </Sheet>
  )
}

export { nomeDaCor }
