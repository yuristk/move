'use client'
// Folha "Foto de perfil": tirar com a câmera (frontal), escolher da galeria ou voltar à foto de antes.
// A foto vira um quadrado de 256 px e fica guardada no aparelho junto com o perfil.
import { useRef, useState } from 'react'
import { Sheet } from '@/components'
import { fotoQuadrada } from '../_lib/cadastro'

export function FotoSheet({ open, onClose, foto, original, onFoto }: { open: boolean; onClose: () => void; foto: string | null; original: string | null; onFoto: (f: string | null) => void }) {
  const camera = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [lendo, setLendo] = useState(false)

  const escolheu = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    setErro(null)
    setLendo(true)
    try {
      onFoto(await fotoQuadrada(f))
      onClose()
    } catch {
      setErro('Não deu pra abrir essa foto. Tenta outra.')
    } finally {
      setLendo(false)
      if (camera.current) camera.current.value = ''
      if (galeria.current) galeria.current.value = ''
    }
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow="Seu perfil" title="Foto de perfil">
      <p className="c-sm c-mute">Com foto, o grupo te acha rapidinho na sessão e no mapa do treino.</p>
      <div className="c-row" style={{ gap: 14 }}>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="c-av me" src={foto} alt="Sua foto agora" style={{ width: 64, height: 64 }} />
        ) : (
          <span className="c-av" aria-hidden="true" style={{ width: 64, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', color: 'var(--c-mute)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
            </svg>
          </span>
        )}
        <span className="c-sm c-f1">{foto ? 'Essa é a foto que o grupo vê.' : 'Ainda sem foto.'}</span>
      </div>
      <button type="button" className="c-btn" disabled={lendo} onClick={() => camera.current?.click()}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8.5h3l2-3h6l2 3h3V19H4z" />
          <circle cx="12" cy="13" r="3.3" />
        </svg>
        Tirar foto
      </button>
      <button type="button" className="c-btn sec" disabled={lendo} onClick={() => galeria.current?.click()}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <circle cx="9" cy="10" r="1.8" />
          <path d="M20.5 16l-5-5-8.5 8.5" />
        </svg>
        Escolher da galeria
      </button>
      {foto !== original && (
        <button
          type="button"
          className="c-lk"
          onClick={() => {
            onFoto(original)
            onClose()
          }}
          style={{ alignSelf: 'center', border: 0, background: 'transparent', cursor: 'pointer' }}
        >
          {original ? 'Voltar à foto de antes' : 'Ficar sem foto'}
        </button>
      )}
      {lendo && (
        <p className="c-xs c-mute" role="status">
          Ajeitando a foto…
        </p>
      )}
      {erro && (
        <p className="c-sm c-b" role="alert" style={{ color: 'var(--c-acc-t)' }}>
          {erro}
        </p>
      )}
      <input ref={camera} type="file" accept="image/*" capture="user" hidden onChange={(e) => escolheu(e.target.files)} />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={(e) => escolheu(e.target.files)} />
    </Sheet>
  )
}
