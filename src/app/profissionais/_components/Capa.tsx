// Capa do perfil do profissional, desenhada com os tokens do tema (não há foto do lugar):
// natação = a raia (água, boias e a marcação do fundo); corrida e personal = a pista;
// os outros = pontilhado suave. Some por baixo com degradê.

const MASK = { WebkitMaskImage: 'linear-gradient(180deg, black 45%, transparent 100%)', maskImage: 'linear-gradient(180deg, black 45%, transparent 100%)' }

export function Capa({ tipo }: { tipo: string }) {
  if (tipo === 'natacao') {
    return (
      <svg aria-hidden="true" width="390" height="220" viewBox="0 0 390 220" preserveAspectRatio="xMidYMin slice" style={{ position: 'absolute', left: 0, top: 0, width: '100%', ...MASK }}>
        <rect width="390" height="220" style={{ fill: 'var(--c-grp)', opacity: 0.08 }} />
        <g style={{ fill: 'var(--c-text)', opacity: 0.07 }}>
          <rect x="150" y="136" width="240" height="8" rx="4" />
          <rect x="146" y="126" width="8" height="28" rx="4" />
        </g>
        <path d="M0 46c40-8 80 8 120 0s80-8 120 0 80 8 150 0M0 168c40-8 80 8 120 0s80-8 120 0 80 8 150 0" fill="none" strokeWidth="2" style={{ stroke: 'var(--c-text)', opacity: 0.06 }} />
        <path d="M0 16H390M0 81H390M0 199H390" fill="none" strokeWidth="7" strokeDasharray="5 2.5" style={{ stroke: 'var(--c-grp)', opacity: 0.42 }} />
        <path d="M45 16h75M255 16h75M0 81h45M165 81h75M330 81h60M45 199h75M255 199h75" fill="none" strokeWidth="7" strokeDasharray="5 2.5" style={{ stroke: 'var(--c-text)', opacity: 0.3 }} />
      </svg>
    )
  }
  if (tipo === 'corrida' || tipo === 'personal') {
    // a pista: raias curvas com a marcação da largada
    return (
      <svg aria-hidden="true" width="390" height="220" viewBox="0 0 390 220" preserveAspectRatio="xMidYMin slice" style={{ position: 'absolute', left: 0, top: 0, width: '100%', ...MASK }}>
        <rect width="390" height="220" style={{ fill: 'var(--c-acc)', opacity: 0.07 }} />
        <path d="M-10 40C120 20 260 20 400 60M-10 80C120 60 260 60 400 100M-10 120C120 100 260 100 400 140M-10 160C120 140 260 140 400 180" fill="none" strokeWidth="2.5" style={{ stroke: 'var(--c-text)', opacity: 0.12 }} />
        <path d="M300 38v30M306 46v30M312 54v30" fill="none" strokeWidth="5" strokeDasharray="4 4" style={{ stroke: 'var(--c-text)', opacity: 0.18 }} />
        <path d="M-10 100C120 80 260 80 400 120" fill="none" strokeWidth="6" strokeDasharray="10 14" strokeLinecap="round" style={{ stroke: 'var(--c-acc2)', opacity: 0.22 }} />
      </svg>
    )
  }
  return (
    <svg aria-hidden="true" width="390" height="220" viewBox="0 0 390 220" preserveAspectRatio="xMidYMin slice" style={{ position: 'absolute', left: 0, top: 0, width: '100%', ...MASK }}>
      <defs>
        <pattern id="capa-pontos" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.6" style={{ fill: 'var(--c-text)', opacity: 0.12 }} />
        </pattern>
      </defs>
      <rect width="390" height="220" style={{ fill: 'var(--c-grp)', opacity: 0.06 }} />
      <rect width="390" height="220" fill="url(#capa-pontos)" />
      <circle cx="330" cy="60" r="70" fill="none" strokeWidth="2" style={{ stroke: 'var(--c-text)', opacity: 0.08 }} />
      <circle cx="330" cy="60" r="44" fill="none" strokeWidth="2" style={{ stroke: 'var(--c-text)', opacity: 0.08 }} />
    </svg>
  )
}

/** Ícone da profissão no rótulo (nadar, correr, halter, prato, mão). */
export function IconeProfissao({ tipo }: { tipo: string }) {
  const comum = { 'aria-hidden': true, width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  if (tipo === 'natacao')
    return (
      <svg {...comum}>
        <circle cx="16.5" cy="6.5" r="2" />
        <path d="M3 13.5l5-3.2 3.2 2.2 4.3-3.3" />
        <path d="M2 18.5c1.7 0 2.3-1.3 4-1.3s2.3 1.3 4 1.3 2.3-1.3 4-1.3 2.3 1.3 4 1.3 2.3-1.3 4-1.3" />
      </svg>
    )
  if (tipo === 'corrida' || tipo === 'personal')
    return (
      <svg {...comum}>
        <circle cx="14" cy="5" r="2" />
        <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
      </svg>
    )
  if (tipo === 'nutricao')
    return (
      <svg {...comum}>
        <circle cx="12" cy="13" r="7" />
        <circle cx="12" cy="13" r="3.5" />
        <path d="M4 3v5M2.5 3v3.5a1.5 1.5 0 0 0 3 0V3M20 3c-1.5 1-2 3-2 5h2V3z" />
      </svg>
    )
  return (
    <svg {...comum}>
      <path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z" />
      <path d="M9 12h2l1-2 1.5 4 1-2H16" />
    </svg>
  )
}

/** Boia (curso de salvamento) ou cruz (primeiros socorros / outros cursos). */
export function IconeCurso({ curso }: { curso: string }) {
  if (/salvamento/i.test(curso))
    return (
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="3.8" />
        <path d="M6 6l3.3 3.3M14.7 14.7L18 18M18 6l-3.3 3.3M9.3 14.7L6 18" />
      </svg>
    )
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  )
}

/** A miniatura do lugar (raia da piscina, ou o pino). */
export function MiniLugar({ piscina }: { piscina: boolean }) {
  return (
    <span aria-hidden="true" style={{ width: 48, height: 48, flex: 'none', borderRadius: 'var(--c-r2)', overflow: 'hidden', background: `color-mix(in srgb, var(--c-${piscina ? 'grp' : 'acc'}) 16%, var(--c-card2))`, position: 'relative', display: 'block' }}>
      {piscina ? (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ position: 'absolute', inset: 0 }}>
          <path d="M0 16H48M0 32H48" strokeWidth="4" strokeDasharray="3 1.6" style={{ stroke: 'var(--c-grp)' }} />
          <path d="M8 8h32M8 24h32M8 40h32" strokeWidth="2.5" strokeLinecap="round" style={{ stroke: 'var(--c-text)', opacity: 0.2 }} />
        </svg>
      ) : (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ position: 'absolute', inset: 0 }}>
          <path d="M0 34C14 28 34 28 48 34M0 42C14 36 34 36 48 42" strokeWidth="2.5" style={{ stroke: 'var(--c-text)', opacity: 0.18 }} />
          <path d="M24 34s-8-7-8-13a8 8 0 0 1 16 0c0 6-8 13-8 13z" strokeWidth="2.6" strokeLinejoin="round" style={{ stroke: 'var(--c-text)' }} />
          <circle cx="24" cy="21" r="3" style={{ fill: 'var(--c-text)' }} />
        </svg>
      )}
    </span>
  )
}
