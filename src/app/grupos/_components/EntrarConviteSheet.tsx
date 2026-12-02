'use client'
// Entrar com convite: digitar o código, colar o link ou ler o QR com a câmera.
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, Icon, Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import type { Group } from '@/lib/types'
import { capaPos, codigoConvite, doGrupo, entrarNoGrupo, grupoPorCodigo, haQuanto, noGrupo, souMembro } from '../_lib/grupos'
import { Emblema } from './ui'

export function EntrarConviteSheet({ open, onClose, codigoInicial }: { open: boolean; onClose: () => void; codigoInicial?: string }) {
  const { db, update } = useDB()
  const router = useRouter()
  const toast = useToast()
  const [texto, setTexto] = useState(codigoInicial ?? '')
  const [achado, setAchado] = useState<Group | null>(null)
  const [msg, setMsg] = useState('')
  const [camera, setCamera] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const raf = useRef<number>(0)

  const pendentes = S.convitesPendentes(db).filter((i) => i.tipo === 'grupo' && i.grupoId)

  useEffect(() => {
    if (open) {
      setTexto(codigoInicial ?? '')
      setAchado(codigoInicial ? grupoPorCodigo(db, codigoInicial) : null)
      setMsg('')
    } else pararCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => () => pararCamera(), [])

  function procurar(t = texto) {
    const g = grupoPorCodigo(db, t)
    setAchado(g)
    setMsg(g ? '' : 'Não achei esse convite. Confere o código com quem te chamou (ex.: TRIO-4821).')
    return g
  }

  function pararCamera() {
    cancelAnimationFrame(raf.current)
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setCamera(false)
  }

  async function lerQR() {
    setMsg('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setMsg('Esse aparelho não deixa usar a câmera aqui. Digita o código do convite.')
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      stream.current = s
      setCamera(true)
      const { default: jsQR } = await import('jsqr')
      const v = video.current
      if (!v) return
      v.srcObject = s
      await v.play()
      const c = document.createElement('canvas')
      const ctx = c.getContext('2d', { willReadFrequently: true })
      const tick = () => {
        if (!stream.current || !ctx) return
        if (v.readyState >= 2 && v.videoWidth) {
          c.width = v.videoWidth
          c.height = v.videoHeight
          ctx.drawImage(v, 0, 0)
          const img = ctx.getImageData(0, 0, c.width, c.height)
          const r = jsQR(img.data, img.width, img.height)
          if (r?.data) {
            pararCamera()
            setTexto(r.data)
            const g = procurar(r.data)
            if (g) toast(`QR lido: ${g.nome}`)
            return
          }
        }
        raf.current = requestAnimationFrame(tick)
      }
      raf.current = requestAnimationFrame(tick)
    } catch {
      pararCamera()
      setMsg('A câmera não abriu (permissão negada ou sem câmera). Dá pra digitar o código do convite.')
    }
  }

  function entrar(g: Group) {
    if (souMembro(db, g.id)) {
      onClose()
      router.push(R.grupo(g.id))
      return
    }
    update((d) => entrarNoGrupo(d, g.id))
    onClose()
    toast(
      <>
        Você entrou {noGrupo(g).split(' ')[0]} <b>{g.nome}</b>
      </>,
    )
    router.push(R.grupo(g.id))
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow="Montar a turma" title="Entrar com convite">
      <form
        className="c-field"
        onSubmit={(e) => {
          e.preventDefault()
          procurar()
        }}
      >
        <label className="c-lbl" htmlFor="conv-cod">
          Código ou link do convite
        </label>
        <div className="c-row" style={{ gap: 8 }}>
          <input id="conv-cod" className="c-in c-f1" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: TRIO-4821" autoCapitalize="characters" autoComplete="off" style={{ minWidth: 0 }} />
          <button type="submit" className="c-add" aria-label="Procurar convite" style={{ width: 52, height: 52 }}>
            <Icon name="avancar" size={20} />
          </button>
        </div>
        {msg && (
          <p className="c-xs" role="alert" style={{ color: 'var(--c-fire-t)' }}>
            {msg}
          </p>
        )}
      </form>

      <div className="c-col" style={{ gap: 8, display: camera ? 'flex' : 'none' }}>
        <div style={{ position: 'relative', borderRadius: 'var(--c-r)', overflow: 'hidden', background: '#000', aspectRatio: '1' }}>
          <video ref={video} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} aria-label="Câmera lendo o QR do convite" />
          <span aria-hidden="true" style={{ position: 'absolute', inset: '18%', border: '3px solid #FFFFFF', borderRadius: 18, boxShadow: '0 0 0 999px rgba(0,0,0,.35)' }} />
        </div>
        <button type="button" className="c-btn sec sm in" onClick={pararCamera}>
          Fechar a câmera
        </button>
      </div>
      {!camera && (
        <button type="button" className="c-btn sec sm in" onClick={lerQR} style={{ gap: 8 }}>
          <Icon name="qr" size={20} color="var(--c-grp-t)" />
          Ler o QR com a câmera
        </button>
      )}

      {achado && (
        <section className="c-card hi ph" aria-label={`Convite ${doGrupo(achado)}`}>
          <div className="c-photo" style={{ minHeight: 110, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '10px 12px 12px 14px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={achado.capa} alt="" style={{ objectPosition: capaPos(achado.capa) }} />
            <div className="c-row" style={{ gap: 12, alignItems: 'flex-end' }}>
              <Emblema g={achado} size={44} />
              <span className="c-col c-f1" style={{ gap: 2, color: '#FFFFFF' }}>
                <span className="c-d c-h2">{achado.nome}</span>
                <span className="c-xs">
                  <b>{achado.totalPessoas} pessoas</b> · {achado.agenda}
                </span>
              </span>
            </div>
          </div>
          <div className="c-col" style={{ padding: '12px 14px 14px', gap: 10 }}>
            <span className="c-xs c-mute">Código {codigoConvite(achado)} · {achado.descricao}</span>
            <button type="button" className="c-btn" onClick={() => entrar(achado)} style={{ gap: 8 }}>
              <Icon name="check" size={18} strokeWidth={2.8} />
              {souMembro(db, achado.id) ? 'Abrir o grupo' : 'Entrar no grupo'}
            </button>
          </div>
        </section>
      )}

      {pendentes.length > 0 && (
        <section className="c-col" aria-label="Convites esperando você" style={{ gap: 6 }}>
          <span className="c-lbl">Convites esperando você</span>
          <div className="c-list">
            {pendentes.map((i) => {
              const g = S.grupo(db, i.grupoId!)
              if (!g) return null
              return (
                <div key={i.id} className="c-li" style={{ cursor: 'default' }}>
                  <Avatar person={i.deId} size="md" decorative />
                  <span className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
                    <span className="c-b">{g.nome}</span>
                    <span className="c-xs c-mute">
                      {S.pessoa(db, i.deId)?.nome} te chamou · {haQuanto(db, i.em)}
                    </span>
                  </span>
                  <button type="button" className="c-btn sm" onClick={() => entrar(g)} aria-label={`Entrar ${noGrupo(g)}`}>
                    Entrar
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </Sheet>
  )
}
