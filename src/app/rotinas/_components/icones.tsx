// Ícones e artes das telas de rotina (os SVG do desenho, com as cores do tema).

export function Escudo({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </svg>
  )
}

/** Fones (áudio guiado). `solo` pinta com a cor de "sozinho", como no desenho. */
export function FonesIco({ size = 18, solo }: { size?: number; solo?: boolean }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={solo ? undefined : 'currentColor'} strokeWidth={solo ? 2.1 : 2.2} strokeLinecap="round" strokeLinejoin="round" style={solo ? { stroke: 'var(--c-solo-t)' } : undefined}>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="14" width="5" height="7" rx="2" />
      <rect x="16" y="14" width="5" height="7" rx="2" />
    </svg>
  )
}

export function GrupoIco({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
    </svg>
  )
}

/** A raia desenhada (não há foto de piscina): água, boias e quem nada, nas cores do tema. */
export function PoolArte({ height = 70 }: { height?: number }) {
  return (
    <svg aria-hidden="true" width="160" height={height} viewBox="0 9 160 70" preserveAspectRatio="xMidYMid slice" style={{ display: 'block', width: '100%', height }}>
      <rect y="0" width="160" height="88" style={{ fill: 'color-mix(in srgb, var(--c-grp) 16%, var(--c-card2))' }} />
      <path d="M10 15H138M138 9v12M10 73H138M138 67v12" fill="none" strokeWidth="5" strokeLinecap="round" style={{ stroke: 'color-mix(in srgb, var(--c-text) 16%, transparent)' }} />
      <path d="M-2 30H162M-2 58H162" fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 16" style={{ stroke: 'var(--c-grp)' }} />
      <path d="M6 30H162M6 58H162" fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 16" style={{ stroke: 'color-mix(in srgb, var(--c-text) 55%, transparent)' }} />
      <path d="M26 46c5-3 9-3 14 0s9 3 14 0M118 41c4-2.5 8-2.5 12 0s8 2.5 12 0" fill="none" strokeWidth="2" strokeLinecap="round" style={{ stroke: 'color-mix(in srgb, var(--c-text) 30%, transparent)' }} />
      <path d="M62 47H92" fill="none" strokeWidth="6" strokeLinecap="round" style={{ stroke: 'color-mix(in srgb, var(--c-text) 40%, transparent)' }} />
      <path d="M84 48C88 38 100 34 110 39" fill="none" strokeWidth="3.5" strokeLinecap="round" style={{ stroke: 'var(--c-text)' }} />
      <circle cx="97" cy="45" r="5" style={{ fill: 'var(--c-text)' }} />
    </svg>
  )
}

export function SeloVerificado({ size = 14, fundo = '#000000' }: { size?: number; fundo?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 2.5l8 3v6.2c0 4.8-3.4 8.6-8 9.8-4.6-1.2-8-5-8-9.8V5.5z" fill="currentColor" />
      <path d="M8.6 12.2l2.4 2.4 4.5-5" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: fundo }} />
    </svg>
  )
}
