// Ícones SVG de traço usados nos desenhos (viewBox 24). Copiados dos desenhos em docs/telas.
// Uso: <Icon name="check" />, <Icon name="chama" size={18} color="var(--c-fire)" />
// Sempre aria-hidden (o texto ou o aria-label do botão diz o que é). Se faltar um, use o SVG inline do desenho.
import type { CSSProperties, ReactNode } from 'react'

type Def = {
  /** conteúdo do <svg> */
  d: ReactNode
  /** espessura padrão do traço (desenhos usam 2 a 2.6) */
  sw?: number
  /** ícone cheio (fill = cor) em vez de traço */
  fill?: boolean
  /** só arredonda as pontas (sem linejoin) */
  capOnly?: boolean
  /** só junta os cantos (sem linecap) */
  joinOnly?: boolean
}

const I: Record<string, Def> = {
  // navegação e setas
  inicio: { d: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />, joinOnly: true },
  grupos: { d: <><circle cx="9" cy="8" r="3" /><path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" /><circle cx="17" cy="9" r="2.5" /></>, capOnly: true },
  juntos: { d: <><circle cx="9" cy="8" r="3" /><path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" /></>, sw: 2.2, capOnly: true },
  treinar: { d: <><circle cx="14" cy="5" r="2" /><path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" /></>, sw: 2.3 },
  dicas: { d: <path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z" /> },
  perfil: { d: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>, capOnly: true },
  agenda: { d: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></> },
  evolucao: { d: <><path d="M4 19h16" /><path d="M5 15l4.5-4.5 3 3L19 7" /><path d="M14.5 7H19v4.5" /></> },
  desafios: { d: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8" /> },
  atividades: { d: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />, sw: 2.2 },
  check: { d: <path d="M5 12l5 5 9-10" />, sw: 3 },
  'seta-dir': { d: <path d="M9 6l6 6-6 6" />, sw: 2.4 },
  voltar: { d: <path d="M15 5l-7 7 7 7" />, sw: 2.2 },
  'seta-baixo': { d: <path d="M6 9l6 6 6-6" />, sw: 2.2 },
  'seta-cima': { d: <path d="M6 15l6-6 6 6" />, sw: 2.2 },
  avancar: { d: <path d="M5 12h14M13 6l6 6-6 6" />, sw: 2.4 },
  fechar: { d: <path d="M6 6l12 12M18 6L6 18" />, sw: 2.4, capOnly: true },
  mais: { d: <path d="M12 5v14M5 12h14" />, sw: 2.4, capOnly: true },
  menos: { d: <path d="M5 12h14" />, sw: 2.4, capOnly: true },
  'mais-opcoes': { d: <><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></>, fill: true },
  // jogo e passe
  chama: { d: <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />, fill: true },
  'chama-linha': { d: <path d="M12 2.5c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" /> },
  estrela: { d: <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z" />, fill: true },
  raio: { d: <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />, fill: true },
  'raio-linha': { d: <path d="M13 3L5 14h6l-1 7 8-11h-6z" />, sw: 2.4 },
  cadeado: { d: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></> },
  'cadeado-aberto': { d: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.7-1.6" /></> },
  ingresso: { d: <><path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 7v2M14 12v1M14 16v1" /></> },
  medalha: { d: <><path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" /><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3L12 14.4l-2.6 1.4.5-3-2.2-2.1 3-.4z" /></>, sw: 2.2 },
  figurinha: { d: <><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V13l-6 6H7.5A2.5 2.5 0 0 1 5 16.5z" /><path d="M19 13h-3.5a2.5 2.5 0 0 0-2.5 2.5V19" /><path d="M9 12.2c.9.9 2.4 1 3.4.3" /><path d="M9.2 9h.01M14.2 9h.01" /></> },
  trofeu: { d: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8" />, sw: 2.2 },
  coroa: { d: <path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z" />, sw: 2.2 },
  bandeira: { d: <><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></>, sw: 2.2 },
  presente: { d: <><rect x="4" y="9" width="16" height="11" rx="2" /><path d="M3 9h18M12 9v11M12 9c-1.5-3-5-3.5-5-1.2C7 9 12 9 12 9zM12 9c1.5-3 5-3.5 5-1.2C17 9 12 9 12 9z" /></> },
  // pessoas, status, interação
  sino: { d: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" /> },
  paleta: { d: <><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H16a5 5 0 0 0 5-5c0-3.9-4-6.7-9-6.7z" /><circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" /><circle cx="10.5" cy="7.5" r="1.1" fill="currentColor" /><circle cx="15" cy="7.8" r="1.1" fill="currentColor" /></> },
  qr: { d: <><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" /><path d="M14 14h2v2h-2zM20 14v2M14 20h2M18 18h2v2" /></> },
  chat: { d: <path d="M4 5h16v11H9l-5 4z" />, sw: 2.2 },
  aspas: { d: <path d="M4 17c0-5 2-8 6-10l1 2c-2 1-3 3-3 4h3v6H4zM13 17c0-5 2-8 6-10l1 2c-2 1-3 3-3 4h3v6h-7z" />, fill: true },
  coracao: { d: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />, sw: 2.2 },
  escudo: { d: <><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></> },
  olho: { d: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></> },
  'olho-off': { d: <path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" /> },
  alca: { d: <><circle cx="9" cy="6" r="1.7" /><circle cx="15" cy="6" r="1.7" /><circle cx="9" cy="12" r="1.7" /><circle cx="15" cy="12" r="1.7" /><circle cx="9" cy="18" r="1.7" /><circle cx="15" cy="18" r="1.7" /></>, fill: true },
  // ações
  desfazer: { d: <><path d="M9 14L4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>, sw: 2.2 },
  'voltar-padrao': { d: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>, sw: 2.4 },
  lapis: { d: <path d="M4 20l4.5-1.5L19 8a2.1 2.1 0 0 0-3-3L5.5 15.5z" />, sw: 2.2 },
  ajustes: { d: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>, sw: 2.2, capOnly: true },
  config: { d: <><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /></> },
  busca: { d: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>, sw: 2.2, capOnly: true },
  salvar: { d: <path d="M6 3h12v18l-6-4.5L6 21z" />, sw: 2.2, joinOnly: true },
  baixar: { d: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />, sw: 2.2 },
  compartilhar: { d: <><path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" /></>, sw: 2.2 },
  camera: { d: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>, sw: 2.2 },
  play: { d: <path d="M8 5v14l11-7z" />, fill: true },
  pausa: { d: <path d="M8 5h3v14H8zM13 5h3v14h-3z" />, fill: true },
  parar: { d: <rect x="5" y="5" width="14" height="14" rx="3" />, fill: true },
  // tempo, lugar, modalidades
  relogio: { d: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>, sw: 2.2 },
  cronometro: { d: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M10 2h4" /></>, sw: 2.2 },
  calendario: { d: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>, sw: 2.2 },
  local: { d: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>, sw: 2.2 },
  lua: { d: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />, sw: 2.2 },
  sol: { d: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>, sw: 2.2 },
  halter: { d: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />, sw: 2.4 },
  nadar: { d: <><circle cx="17" cy="6.5" r="2" /><path d="M5 13.5l4.5-4 3 2.5 3.5-2M2 18.5c1.7 0 1.7-1.2 3.3-1.2s1.7 1.2 3.4 1.2 1.6-1.2 3.3-1.2 1.7 1.2 3.3 1.2 1.7-1.2 3.4-1.2 1.6 1.2 3.3 1.2" /></> },
  caminhar: { d: <><circle cx="13" cy="4" r="2" /><path d="M12.5 8L11 14l-3 7M11 14l3 3 1 4M12.5 8L9 10.5 8 13M12.5 8l2.5 3 2.5.5" /></> },
  agua: { d: <path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" />, sw: 2.2 },
  celular: { d: <><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>, sw: 2.2 },
  link: { d: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>, sw: 2.2 },
  info: { d: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5h.01" /></>, sw: 2.2 },
}

export type IconName = keyof typeof I
export const ICON_NAMES = Object.keys(I) as IconName[]

export interface IconProps {
  name: IconName
  /** tamanho em px (padrão 22) */
  size?: number
  /** espessura do traço (padrão: a do desenho) */
  strokeWidth?: number
  /** cor (padrão currentColor). Use var(--c-...) */
  color?: string
  className?: string
  style?: CSSProperties
  /** se o ícone sozinho carrega significado, passe um título (vira role="img") */
  title?: string
}

export function Icon({ name, size = 22, strokeWidth, color, className, style, title }: IconProps) {
  const def = I[name]
  if (!def) return null
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    className,
    style,
    ...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }),
  }
  if (def.fill) {
    return (
      <svg {...common} fill={color ?? 'currentColor'}>
        {def.d}
      </svg>
    )
  }
  return (
    <svg
      {...common}
      fill="none"
      stroke={color ?? 'currentColor'}
      strokeWidth={strokeWidth ?? def.sw ?? 2}
      strokeLinecap={def.joinOnly ? undefined : 'round'}
      strokeLinejoin={def.capOnly ? undefined : 'round'}
    >
      {def.d}
    </svg>
  )
}

export default Icon
