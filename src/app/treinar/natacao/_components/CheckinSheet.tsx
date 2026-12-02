'use client'
// Check-in por QR na piscina: câmera de verdade (getUserMedia + jsQR) lendo o QR da recepção.
// Sem câmera (ou sem permissão), a pessoa escolhe a piscina da lista TB3 e mostra o app na recepção.
import { useEffect, useRef, useState } from 'react'
import { Sheet } from '@/components'
import type { DB, Place } from '@/lib/types'
import { piscinaDoQR, piscinaValida, piscinasDaLista } from '../_lib/natacao'

type Estado = 'parado' | 'abrindo' | 'lendo' | 'sem-camera' | 'negado'

export function CheckinSheet({ open, onClose, db, atual, onCheckin }: { open: boolean; onClose: () => void; db: DB; atual: string | null; onCheckin: (p: Place, comoQR: boolean) => void }) {
  const [estado, setEstado] = useState<Estado>('parado')
  const [aviso, setAviso] = useState<string | null>(null)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const timer = useRef<number | null>(null)
  const onCheckinRef = useRef(onCheckin)
  onCheckinRef.current = onCheckin
  const dbRef = useRef(db)
  dbRef.current = db
  const piscinas = piscinasDaLista(db)
  const outras = db.places.filter((p) => p.tipo === 'piscina' && !piscinaValida(p))

  const parar = () => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = null
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }

  useEffect(() => {
    if (!open) {
      parar()
      setEstado('parado')
      setAviso(null)
    }
    return parar
  }, [open])

  const abrir = async () => {
    setAviso(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setEstado('sem-camera')
      return
    }
    setEstado('abrindo')
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      stream.current = st
      setEstado('lendo')
      const v = video.current
      if (v) {
        v.srcObject = st
        await v.play().catch(() => undefined)
      }
      const { default: jsQR } = await import('jsqr')
      const cv = document.createElement('canvas')
      const ler = () => {
        const vv = video.current
        if (!stream.current || !vv) return
        if (vv.videoWidth) {
          cv.width = vv.videoWidth
          cv.height = vv.videoHeight
          const ctx = cv.getContext('2d', { willReadFrequently: true })
          if (ctx) {
            ctx.drawImage(vv, 0, 0)
            const img = ctx.getImageData(0, 0, cv.width, cv.height)
            const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })
            if (r?.data) {
              const p = piscinaDoQR(dbRef.current, r.data)
              if (p && piscinaValida(p)) {
                parar()
                setEstado('parado')
                onCheckinRef.current(p, true)
                return
              }
              setAviso(p ? `${p.nome} não tá na lista TB3 com guarda-vidas. Lá a natação não conta.` : 'Esse QR não é de uma piscina da lista TB3.')
            }
          }
        }
        timer.current = window.setTimeout(ler, 280)
      }
      ler()
    } catch (e) {
      const nome = (e as Error)?.name
      setEstado(nome === 'NotAllowedError' || nome === 'SecurityError' ? 'negado' : 'sem-camera')
    }
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow="Natação · lista TB3" title="Check-in na piscina">
      <p className="c-sm c-mute">A natação conta numa piscina da lista TB3, com guarda-vidas de plantão. Leia o QR da recepção ou escolha a piscina e mostre o app lá.</p>

      <div className="c-photo" style={{ height: 210, background: 'var(--c-card2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {estado === 'lendo' || estado === 'abrindo' ? (
          <video ref={video} muted playsInline aria-label="Câmera lendo o QR da recepção" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div className="c-col c-ctr" style={{ gap: 10, padding: 16, textAlign: 'center' }}>
            <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
              <path d="M14 17l2 2 4-4" />
            </svg>
            <span className="c-sm">
              {estado === 'negado' ? 'Sem permissão de câmera. Libera nos ajustes do navegador ou escolha a piscina abaixo.' : estado === 'sem-camera' ? 'Esse aparelho não abriu a câmera. Escolha a piscina abaixo.' : 'Aponte pro QR na recepção da piscina.'}
            </span>
            <button type="button" className="c-btn sec sm in" onClick={() => void abrir()} style={{ padding: '0 16px' }}>
              {estado === 'parado' ? 'Abrir a câmera' : 'Tentar de novo'}
            </button>
          </div>
        )}
        {(estado === 'lendo' || estado === 'abrindo') && (
          <span aria-hidden="true" style={{ position: 'absolute', inset: '30px 25%', border: '3px solid #FFFFFF', borderRadius: 18, boxShadow: '0 0 0 999px rgba(0,0,0,.35)' }} />
        )}
      </div>
      {aviso && (
        <p role="status" className="c-sm" style={{ color: 'var(--c-fire-t)' }}>
          {aviso}
        </p>
      )}

      <div className="c-col" style={{ gap: 8 }}>
        <span className="c-lbl">Piscinas da lista TB3</span>
        {piscinas.map((p) => (
          <button key={p.id} type="button" className={atual === p.id ? 'c-opt on' : 'c-opt'} onClick={() => onCheckin(p, false)} style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '8px 12px', gap: 10 }}>
            <span className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-b">{p.nome}</span>
              <span className="c-xs c-mute">
                {p.bairro} · {p.piscinaM ?? 25} m · guarda-vidas
                {p.horarios ? ` · ${p.horarios}` : ''}
              </span>
            </span>
            <span className="c-xs c-b c-tsel" style={{ flex: 'none' }}>
              Check-in
            </span>
          </button>
        ))}
        {outras.length > 0 && <span className="c-xs c-mute">Fora da lista (não conta): {outras.map((p) => p.nome).join(', ')}.</span>}
      </div>
    </Sheet>
  )
}
