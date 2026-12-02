'use client'
// QR code em SVG (lib qrcode, calculado na hora, sem rede). Fundo branco e módulos escuros por
// padrão, que é o que as câmeras leem melhor; dá pra pintar com as cores do tema.
// <QR value="https://.../treinar/entrar?sala=TRIO6" size={180} label="QR da sala do Trio das 6h" />
import { useMemo, type CSSProperties } from 'react'
import QRCode from 'qrcode'

export interface QRProps {
  /** texto ou URL que o QR carrega */
  value: string
  /** lado em px (padrão 168) */
  size?: number
  /** cor dos módulos (padrão #0A0F12) */
  fg?: string
  /** cor do fundo (padrão #FFFFFF; "transparent" pra sem fundo) */
  bg?: string
  /** margem em módulos (padrão 2) */
  margin?: number
  /** aria-label (padrão "QR code") */
  label?: string
  /** canto arredondado do fundo, px (padrão 12) */
  radius?: number
  className?: string
  style?: CSSProperties
}

export function QR({ value, size = 168, fg = '#0A0F12', bg = '#FFFFFF', margin = 2, label, radius = 12, className, style }: QRProps) {
  const { n, d } = useMemo(() => {
    if (!value) return { n: 21 + margin * 2, d: '' }
    try {
      const q = QRCode.create(value, { errorCorrectionLevel: 'M' })
      const size = q.modules.size
      const data = q.modules.data
      let path = ''
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (data[r * size + c]) path += `M${c + margin} ${r + margin}h1v1h-1z`
        }
      }
      return { n: size + margin * 2, d: path }
    } catch {
      return { n: 21 + margin * 2, d: '' }
    }
  }, [value, margin])
  return (
    <svg
      className={className}
      style={{ display: 'block', ...style }}
      width={size}
      height={size}
      viewBox={`0 0 ${n} ${n}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label ?? 'QR code'}
    >
      {bg !== 'transparent' && <rect width={n} height={n} rx={(radius * n) / size} fill={bg} />}
      <path d={d} fill={fg} />
    </svg>
  )
}

export default QR
