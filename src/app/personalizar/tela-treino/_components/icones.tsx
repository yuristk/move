// Ícones de traço dos dados da tela do treino (os do desenho CTelaTreino e os da natação e academia).
import type { ReactNode } from 'react'
import type { Campo } from '../_lib/campos'

const Svg = ({ children, sw = 2.2 }: { children: ReactNode; sw?: number }) => (
  <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

export const ICONE: Record<Campo, ReactNode> = {
  distancia: (
    <Svg>
      <circle cx="5.5" cy="18.5" r="2.2" />
      <circle cx="18.5" cy="5.5" r="2.2" />
      <path d="M7.5 17c3.5-1 2-5.5 5-6.5s4-2.5 4.5-3.5" />
    </Svg>
  ),
  tempo: (
    <Svg>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 10v3.5l2.5 1.5M10 2.5h4M12 2.5V6" />
    </Svg>
  ),
  ritmoAgora: (
    <Svg>
      <path d="M3.5 17.5a8.5 8.5 0 1 1 17 0" />
      <path d="M12 17.5l4-5" />
      <circle cx="12" cy="17.5" r="1.2" fill="currentColor" />
    </Svg>
  ),
  ritmoMedio: (
    <Svg>
      <path d="M3 18l5-6 4 3 8-9" />
      <path d="M3 11.5h18" strokeDasharray="2 3" />
    </Svg>
  ),
  quem: (
    <Svg>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
    </Svg>
  ),
  juntos: (
    <Svg>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
    </Svg>
  ),
  xp: (
    <Svg>
      <path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" />
    </Svg>
  ),
  meta: (
    <Svg>
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </Svg>
  ),
  horario: (
    <Svg sw={2}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  ),
  passos: (
    <Svg sw={2}>
      <path d="M8.5 3c-1.9 0-3 2.2-3 5s1 4.5 2.8 4.5 2.4-1.8 2.4-4.2S10.3 3 8.5 3zM6 15.5h4.6v1.8a2.3 2.3 0 0 1-4.6 0zM15.5 7c1.9 0 3 2.2 3 5s-1 4.5-2.8 4.5-2.4-1.8-2.4-4.2.4-5.3 2.2-5.3zM13.4 19.5H18v.3a2.3 2.3 0 0 1-4.6 0z" />
    </Svg>
  ),
  calorias: (
    <Svg sw={2}>
      <path d="M13 2.5L4.5 14H11l-1 7.5L18.5 10H12z" />
    </Svg>
  ),
  batimentos: (
    <Svg sw={2}>
      <path d="M20.4 5.6a5 5 0 0 0-7.1 0L12 6.9l-1.3-1.3a5 5 0 0 0-7.1 7.1L12 21l8.4-8.3a5 5 0 0 0 0-7.1z" />
      <path d="M3.5 12h4l1.5-2.5 2.5 5 1.5-2.5h2" />
    </Svg>
  ),
  metros: (
    <Svg>
      <path d="M2.5 15c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 3-1.5" />
      <path d="M2.5 19.5c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 3-1.5" />
      <circle cx="15" cy="6" r="2" />
      <path d="M5 11l4.5-4.5 3 2.5" />
    </Svg>
  ),
  voltas: (
    <Svg>
      <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" />
      <path d="M18 3v4h-4M6 21v-4h4" />
    </Svg>
  ),
  ritmo100: (
    <Svg>
      <path d="M3.5 17.5a8.5 8.5 0 1 1 17 0" />
      <path d="M12 17.5l4-5" />
      <circle cx="12" cy="17.5" r="1.2" fill="currentColor" />
    </Svg>
  ),
  serie: (
    <Svg>
      <path d="M4 6h10M4 12h10M4 18h10" />
      <path d="M17 5l2 2 3-3" />
    </Svg>
  ),
  comecou: (
    <Svg>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M10 8.5v7l5.5-3.5z" />
    </Svg>
  ),
  faltam: (
    <Svg>
      <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9" />
    </Svg>
  ),
}
