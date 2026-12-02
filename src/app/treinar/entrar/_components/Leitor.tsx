'use client'
// Leitor de QR do CEntrar: câmera de verdade (getUserMedia) + jsQR. Sem câmera (ou sem permissão),
// mostra o desenho parado e uma mensagem clara pra digitar o código.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'

type Estado = 'parado' | 'abrindo' | 'lendo' | 'sem-camera' | 'negado'

export interface LeitorProps {
  /** liga a câmera sozinho ao abrir (a pessoa já deu permissão de câmera no app) */
  autoAbrir: boolean
  /** foto de quem aparece no QR do desenho (quem abriu a sessão) */
  fotoQR: string
  /** recebe o texto lido; devolve true se era um QR da sala (aí a câmera fecha) */
  onLido: (texto: string) => boolean
  /** a pessoa tocou pra abrir a câmera (consentimento) */
  onConsentir?: () => void
  onAviso?: (texto: string) => void
}

const QR_DESENHO =
  'M11 0h2v1h-2zM15 0h1v1h-1zM19 0h1v1h-1zM10 1h1v1h-1zM12 1h1v1h-1zM14 1h2v1h-2zM9 2h3v1h-3zM14 2h3v1h-3zM18 2h2v1h-2zM10 3h1v1h-1zM13 3h3v1h-3zM17 3h2v1h-2zM20 3h1v1h-1zM8 4h2v1h-2zM12 4h1v1h-1zM16 4h2v1h-2zM19 4h2v1h-2zM10 5h1v1h-1zM13 5h4v1h-4zM18 5h2v1h-2zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM8 7h3v1h-3zM13 7h1v1h-1zM16 7h5v1h-5zM2 8h2v1h-2zM6 8h3v1h-3zM10 8h1v1h-1zM13 8h4v1h-4zM19 8h4v1h-4zM24 8h1v1h-1zM2 9h2v1h-2zM8 9h5v1h-5zM16 9h1v1h-1zM18 9h2v1h-2zM22 9h1v1h-1zM24 9h1v1h-1zM28 9h1v1h-1zM0 10h3v1h-3zM4 10h4v1h-4zM9 10h1v1h-1zM11 10h1v1h-1zM14 10h2v1h-2zM17 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h2v1h-2zM0 11h1v1h-1zM2 11h1v1h-1zM7 11h2v1h-2zM10 11h1v1h-1zM20 11h1v1h-1zM23 11h2v1h-2zM28 11h1v1h-1zM0 12h1v1h-1zM3 12h1v1h-1zM5 12h3v1h-3zM9 12h2v1h-2zM18 12h1v1h-1zM21 12h1v1h-1zM23 12h1v1h-1zM25 12h4v1h-4zM0 13h1v1h-1zM2 13h1v1h-1zM7 13h1v1h-1zM10 13h1v1h-1zM18 13h2v1h-2zM22 13h2v1h-2zM25 13h4v1h-4zM0 14h3v1h-3zM4 14h3v1h-3zM19 14h1v1h-1zM21 14h5v1h-5zM27 14h2v1h-2zM1 15h3v1h-3zM8 15h3v1h-3zM18 15h1v1h-1zM20 15h2v1h-2zM24 15h2v1h-2zM0 16h1v1h-1zM2 16h1v1h-1zM5 16h2v1h-2zM10 16h1v1h-1zM18 16h1v1h-1zM23 16h3v1h-3zM2 17h1v1h-1zM9 17h1v1h-1zM18 17h1v1h-1zM21 17h1v1h-1zM25 17h1v1h-1zM0 18h1v1h-1zM3 18h1v1h-1zM6 18h1v1h-1zM8 18h2v1h-2zM11 18h1v1h-1zM13 18h2v1h-2zM18 18h1v1h-1zM22 18h2v1h-2zM4 19h2v1h-2zM8 19h1v1h-1zM10 19h2v1h-2zM16 19h1v1h-1zM18 19h6v1h-6zM26 19h1v1h-1zM1 20h2v1h-2zM5 20h6v1h-6zM13 20h2v1h-2zM17 20h10v1h-10zM8 21h1v1h-1zM11 21h3v1h-3zM19 21h2v1h-2zM24 21h2v1h-2zM27 21h2v1h-2zM8 22h2v1h-2zM14 22h2v1h-2zM17 22h1v1h-1zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h1v1h-1zM26 22h2v1h-2zM9 23h2v1h-2zM12 23h2v1h-2zM16 23h1v1h-1zM18 23h1v1h-1zM20 23h1v1h-1zM24 23h1v1h-1zM13 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM20 24h7v1h-7zM28 24h1v1h-1zM8 25h1v1h-1zM11 25h1v1h-1zM13 25h1v1h-1zM15 25h1v1h-1zM17 25h1v1h-1zM19 25h1v1h-1zM24 25h2v1h-2zM27 25h1v1h-1zM8 26h2v1h-2zM15 26h2v1h-2zM20 26h1v1h-1zM23 26h1v1h-1zM26 26h1v1h-1zM28 26h1v1h-1zM9 27h4v1h-4zM14 27h1v1h-1zM16 27h2v1h-2zM19 27h4v1h-4zM24 27h2v1h-2zM27 27h1v1h-1zM10 28h1v1h-1zM12 28h5v1h-5zM18 28h1v1h-1zM20 28h1v1h-1zM23 28h1v1h-1zM25 28h1v1h-1zM27 28h1v1h-1z'

export function Leitor({ autoAbrir, fotoQR, onLido, onConsentir, onAviso }: LeitorProps) {
  const [estado, setEstado] = useState<Estado>('parado')
  const [lanterna, setLanterna] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const onLidoRef = useRef(onLido)
  onLidoRef.current = onLido
  const vivo = useRef(true)

  const parar = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setLanterna(false)
  }, [])

  const abrir = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setEstado('sem-camera')
      return
    }
    setEstado('abrindo')
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      if (!vivo.current) {
        st.getTracks().forEach((t) => t.stop())
        return
      }
      stream.current = st
      setEstado('lendo')
    } catch (e) {
      const nome = (e as Error)?.name
      setEstado(nome === 'NotAllowedError' || nome === 'SecurityError' ? 'negado' : 'sem-camera')
    }
  }, [])

  // liga o vídeo e lê um quadro a cada 150 ms
  useEffect(() => {
    if (estado !== 'lendo' || !video.current || !stream.current) return
    const v = video.current
    v.srcObject = stream.current
    v.play().catch(() => undefined)
    let jsQR: typeof import('jsqr').default | null = null
    import('jsqr').then((m) => (jsQR = m.default))
    const ler = () => {
      if (!vivo.current) return
      if (jsQR && v.readyState >= 2 && v.videoWidth) {
        const w = 400
        const h = Math.round((v.videoHeight / v.videoWidth) * w)
        const cv = canvas.current ?? (canvas.current = document.createElement('canvas'))
        cv.width = w
        cv.height = h
        const ctx = cv.getContext('2d', { willReadFrequently: true })
        if (ctx) {
          ctx.drawImage(v, 0, 0, w, h)
          const img = ctx.getImageData(0, 0, w, h)
          const r = jsQR(img.data, w, h, { inversionAttempts: 'attemptBoth' })
          if (r?.data && onLidoRef.current(r.data)) {
            parar()
            setEstado('parado')
            return
          }
        }
      }
      timer.current = setTimeout(ler, 150)
    }
    ler()
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [estado, parar])

  useEffect(() => {
    vivo.current = true
    if (autoAbrir) abrir()
    return () => {
      vivo.current = false
      parar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const alternarLanterna = async () => {
    const track = stream.current?.getVideoTracks()[0]
    if (!track) {
      onAviso?.('Abrindo a câmera primeiro')
      onConsentir?.()
      abrir()
      return
    }
    const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean }
    if (!caps.torch) {
      onAviso?.('Esse aparelho não deixa ligar a lanterna pela câmera do navegador')
      return
    }
    try {
      await track.applyConstraints({ advanced: [{ torch: !lanterna } as MediaTrackConstraintSet] })
      setLanterna(!lanterna)
    } catch {
      onAviso?.('Não deu pra ligar a lanterna')
    }
  }

  const lendo = estado === 'lendo'
  const falhou = estado === 'sem-camera' || estado === 'negado'
  const chip = lendo ? 'Câmera aberta' : estado === 'abrindo' ? 'Abrindo a câmera' : falhou ? 'Sem câmera' : 'Câmera desligada'
  const legenda = falhou
    ? estado === 'negado'
      ? 'Câmera não liberada. Libera no navegador ou digita o código aqui embaixo.'
      : 'Sem câmera aqui. Digita o código de 6 números aqui embaixo.'
    : estado === 'parado'
      ? 'Toque pra abrir a câmera e apontar pro QR code'
      : 'Aponta pro QR code de quem abriu a sessão'
  const ov = lendo
    ? 'radial-gradient(75% 62% at 50% 44%, rgba(0, 0, 0, .05) 0%, rgba(0, 0, 0, .3) 60%, rgba(0, 0, 0, .75) 100%)'
    : 'radial-gradient(75% 62% at 50% 44%, rgba(0, 0, 0, .42) 0%, rgba(0, 0, 0, .62) 55%, rgba(0, 0, 0, .9) 100%)'

  return (
    <section className="c-photo" aria-label="Câmera lendo o QR code" style={{ height: 'calc(296px + (var(--c-fs) - 1) * 220px)', '--c-photo-ov': ov } as CSSProperties}>
      {lendo ? (
        <video ref={video} muted playsInline autoPlay aria-label="Imagem da câmera" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }} />
      ) : (
        <img src="/fotos/rua.jpg" alt="" style={{ objectPosition: '50% 40%', transform: 'scale(1.06)' }} />
      )}

      {/* toque na área inteira pra abrir a câmera (quando ela está desligada) */}
      {!lendo && estado !== 'abrindo' && (
        <button
          type="button"
          aria-label={falhou ? 'Tentar abrir a câmera de novo' : 'Abrir a câmera pra ler o QR code'}
          onClick={() => {
            onConsentir?.()
            abrir()
          }}
          style={{ position: 'absolute', inset: 0, zIndex: 1, border: 0, padding: 0, background: 'transparent', cursor: 'pointer' }}
        />
      )}

      <span className="c-tag ov" role="status" style={{ position: 'absolute', top: 14, left: 14, gap: 7, zIndex: 2, pointerEvents: 'none' }}>
        <i className={lendo ? 'c-dot live' : 'c-dot'} style={{ width: 8, height: 8, background: lendo ? undefined : falhou ? 'var(--c-fire)' : 'rgba(255,255,255,.6)' }} />
        {chip}
      </span>
      <button
        type="button"
        aria-label={lanterna ? 'Desligar lanterna' : 'Ligar lanterna'}
        aria-pressed={lanterna}
        onClick={alternarLanterna}
        style={{ position: 'absolute', top: 4, right: 4, width: 48, height: 48, padding: 0, border: 0, background: 'transparent', color: 'var(--c-on-photo)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 2 }}
      >
        <span style={{ width: 38, height: 38, borderRadius: '50%', background: lanterna ? 'rgba(255, 255, 255, .92)' : 'rgba(0, 0, 0, .55)', color: lanterna ? '#000000' : undefined, boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, .3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 3h10v4l-2 4v10H9V11L7 7z" />
            <path d="M7 7h10M12 14v2" />
          </svg>
        </span>
      </button>

      {/* moldura + linha de leitura; parado, o desenho mostra o QR do celular de quem abriu */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: 40, width: 180, height: 180, marginLeft: -90, zIndex: 1, pointerEvents: 'none' }}>
        {!lendo && (
          <div style={{ position: 'absolute', left: 24, top: 24, width: 132, height: 132, borderRadius: 16, background: 'var(--c-on-photo)', padding: 10, transform: 'rotate(-5deg)', boxShadow: '0 12px 30px rgba(0, 0, 0, .55)', opacity: falhou ? 0.5 : 1 }}>
            <svg width="112" height="112" viewBox="0 0 29 29" shapeRendering="crispEdges" style={{ display: 'block' }}>
              <path fill="#000000" d={QR_DESENHO} />
              <g shapeRendering="geometricPrecision" fill="#000000">
                <rect x="0.5" y="0.5" width="6" height="6" rx="1.6" fill="none" stroke="#000000" strokeWidth="1" />
                <rect x="22.5" y="0.5" width="6" height="6" rx="1.6" fill="none" stroke="#000000" strokeWidth="1" />
                <rect x="0.5" y="22.5" width="6" height="6" rx="1.6" fill="none" stroke="#000000" strokeWidth="1" />
                <rect x="2" y="2" width="3" height="3" rx="0.8" />
                <rect x="24" y="2" width="3" height="3" rx="0.8" />
                <rect x="2" y="24" width="3" height="3" rx="0.8" />
              </g>
            </svg>
            <img className="c-av" src={fotoQR} alt="" style={{ position: 'absolute', left: '50%', top: '50%', width: 34, height: 34, margin: '-17px 0 0 -17px', border: '3px solid var(--c-on-photo)', boxShadow: '0 0 0 2px var(--c-grp)' }} />
          </div>
        )}
        <svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', inset: 0 }}>
          <path d="M3 42V19A16 16 0 0 1 19 3h23M138 3h23a16 16 0 0 1 16 16v23M177 138v23a16 16 0 0 1-16 16h-23M42 177H19A16 16 0 0 1 3 161v-23" />
        </svg>
        {!falhou && (
          <>
            <div className={lendo ? 'tb3-pulse' : undefined} style={{ position: 'absolute', left: 14, right: 14, top: 62, height: 46, background: 'linear-gradient(180deg, color-mix(in srgb, var(--c-grp) 0%, transparent), color-mix(in srgb, var(--c-grp) 30%, transparent))' }} />
            <div style={{ position: 'absolute', left: 10, right: 10, top: 107, height: 3, borderRadius: 2, background: 'var(--c-grp)', boxShadow: '0 0 calc(12px * var(--c-glow)) calc(2px * var(--c-glow)) color-mix(in srgb, var(--c-grp) 80%, transparent)' }} />
          </>
        )}
      </div>

      <p className="c-cap c-b" aria-live="polite" style={{ position: 'absolute', textAlign: 'center', padding: '0 12px 16px', fontSize: 'calc(15px * var(--c-fs))', textShadow: '0 1px 8px rgba(0, 0, 0, .8)', zIndex: 2, pointerEvents: 'none' }}>
        {legenda}
      </p>
    </section>
  )
}
