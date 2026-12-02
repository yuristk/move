'use client'
// QR da sala como no desenho do CSala: módulos quadrados e os três "olhos" (padrões de busca) com
// canto arredondado. Sempre preto no branco, em qualquer tema: é o que a câmera lê.
// (O <QR> comum desenha os olhos quadrados; se ele ganhar uma opção de olho redondo, este some.)
import { useMemo } from 'react'
import QRCode from 'qrcode'

export function QRSala({ value, size = 208, margin = 2, label }: { value: string; size?: number; margin?: number; label: string }) {
  const { n, d } = useMemo(() => {
    try {
      const q = QRCode.create(value, { errorCorrectionLevel: 'M' })
      const n = q.modules.size
      const olho = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7)
      let path = ''
      for (let r = 0; r < n; r++) {
        let c = 0
        while (c < n) {
          if (!q.modules.data[r * n + c] || olho(r, c)) {
            c++
            continue
          }
          // junta os módulos vizinhos da linha num retângulo só (como no desenho: "M11 0h2v1h-2z")
          let w = 1
          while (c + w < n && q.modules.data[r * n + c + w] && !olho(r, c + w)) w++
          path += `M${c} ${r}h${w}v1h-${w}z`
          c += w
        }
      }
      return { n, d: path }
    } catch {
      return { n: 21, d: '' }
    }
  }, [value])
  const lado = n + margin * 2
  // canto do fundo igual ao do desenho (2,9 de 33 unidades num QR de 208 px)
  const rx = (2.9 / 33) * lado
  const olhos: [number, number][] = [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ]
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`${-margin} ${-margin} ${lado} ${lado}`} shapeRendering="crispEdges" style={{ display: 'block' }}>
      <rect x={-margin} y={-margin} width={lado} height={lado} rx={rx} fill="#FFFFFF" shapeRendering="geometricPrecision" />
      <path fill="#000000" d={d} />
      <g shapeRendering="geometricPrecision" fill="#000000">
        {olhos.map(([x, y]) => (
          <rect key={`o${x}-${y}`} x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.6} fill="none" stroke="#000000" strokeWidth={1} />
        ))}
        {olhos.map(([x, y]) => (
          <rect key={`i${x}-${y}`} x={x + 2} y={y + 2} width={3} height={3} rx={0.8} />
        ))}
      </g>
    </svg>
  )
}
