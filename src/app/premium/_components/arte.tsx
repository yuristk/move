'use client'
// Artes dos prêmios do passe (Abrir prêmios, Resgate, Fim da temporada e telas do Premium).
// Tudo com as cores do tema (var(--c-...)); o dourado do Premium vem do escopo .c-scope.t-brasa, como nos desenhos.
import type { CSSProperties, ReactNode } from 'react'
import type { DB, Reward, RewardItem, Sticker } from '@/lib/types'
import { ehMedalha, figurinhaDoPremio, ref } from '../_lib/premio'

const ESTRELA = 'M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z'
const RAIO = 'M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z'

export function SvgEstrela({ size = 12, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={style}>
      <path d={ESTRELA} />
    </svg>
  )
}

export function SvgRaio({ size = 20, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={style}>
      <path d={RAIO} />
    </svg>
  )
}

export function SvgCheck({ size = 11, sw = 3 }: { size?: number; sw?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12l5 5 9-10" />
    </svg>
  )
}

/** Cadeado pequeno: fechado, aberto (alça solta) ou abrindo (a alça subindo, como no CPremiumLiberado). */
export function SvgCadeado({ size = 10, aberto, abrindo, sw = 3 }: { size?: number; aberto?: boolean; abrindo?: boolean; sw?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {abrindo ? <rect x="5" y="13" width="14" height="8.5" rx="2" /> : <rect x="5" y="11" width="14" height="10" rx="2" />}
      <path d={abrindo ? 'M8 8.6V6a4 4 0 0 1 8 0v2.6' : aberto ? 'M8 11V7a4 4 0 0 1 7.7-1.6' : 'M8 11V7a4 4 0 0 1 8 0v4'} />
    </svg>
  )
}

export function SvgBandeira({ size = 18, sw = 2.4 }: { size?: number; sw?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 21V4" />
      <path d="M5 4h12l-2.5 4L17 12H5" />
    </svg>
  )
}

/** Medalha "Reta Final" (hexágono com fitas), do desenho CPasseAbrir. */
export function SvgMedalha({ w = 32, h = 38 }: { w?: number; h?: number }) {
  return (
    <svg aria-hidden="true" width={w} height={h} viewBox="0 0 92 108">
      <polygon points="20,0 37,0 50,44 33,44" style={{ fill: 'var(--c-grp)' }} />
      <polygon points="55,0 72,0 59,44 42,44" style={{ fill: 'var(--c-grp3)' }} />
      <polygon points="55,0 72,0 59,44 42,44" style={{ fill: 'var(--c-frame)', opacity: 0.22 }} />
      <polygon points="48,41 76.6,57.5 76.6,90.5 48,107 19.4,90.5 19.4,57.5" style={{ fill: 'var(--c-frame)', opacity: 0.45 }} />
      <polygon points="46,38 74.6,54.5 74.6,87.5 46,104 17.4,87.5 17.4,54.5" style={{ fill: 'var(--c-acc2)' }} />
      <polygon points="74.6,71 74.6,87.5 46,104 17.4,87.5 17.4,71" style={{ fill: 'var(--c-acc3)' }} />
      <polygon points="46,38 74.6,54.5 74.6,87.5 46,104 17.4,87.5 17.4,54.5" style={{ fill: 'none', stroke: 'var(--c-frame)', strokeOpacity: 0.55, strokeWidth: 3 }} />
      <polygon points="46,46 67.7,58.5 67.7,83.5 46,96 24.3,83.5 24.3,58.5" style={{ fill: 'none', stroke: 'var(--c-acc-ink)', strokeOpacity: 0.3, strokeWidth: 2 }} />
      <path d="M46 55.5l2.7 5.3 5.9.4-4.4 4 1.4 5.8L46 68l-5.6 3 1.4-5.8-4.4-4 5.9-.4z" style={{ fill: 'var(--c-acc-ink)' }} />
      <g style={{ fill: 'var(--c-acc-ink)', opacity: 0.62 }}>
        <rect x="34" y="76" width="4" height="4" />
        <rect x="42" y="76" width="4" height="4" />
        <rect x="50" y="76" width="4" height="4" />
        <rect x="38" y="80" width="4" height="4" />
        <rect x="46" y="80" width="4" height="4" />
        <rect x="54" y="80" width="4" height="4" />
      </g>
    </svg>
  )
}

/** Pulseira de silicone em perspectiva (dourada no escopo t-brasa). */
export function SvgPulseiraDourada({ w = 70, h = 46, mt = 14 }: { w?: number; h?: number; mt?: number }) {
  return (
    <svg aria-hidden="true" width={w} height={h} viewBox="0 0 78 52" style={{ marginTop: mt }}>
      <path d="M7 20A32 13 0 0 1 71 20L71 30A32 13 0 0 0 7 30Z" fill="var(--c-grp3)" opacity=".55" />
      <path d="M7 20A32 13 0 0 0 71 20L71 30A32 13 0 0 1 7 30Z" fill="var(--c-grp)" />
      <path d="M9 29A30 11.5 0 0 0 69 29" fill="none" stroke="var(--c-grp2)" strokeWidth="1.6" opacity=".9" />
      <ellipse cx="39" cy="20" rx="32" ry="13" fill="none" stroke="var(--c-grp2)" strokeWidth="1.6" />
      <text x="39" y="40" textAnchor="middle" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="700" fontSize="10" letterSpacing="1" fill="var(--c-grp-ink)">
        TB3
      </text>
    </svg>
  )
}

/** Boné TB3 (dourado no escopo t-brasa). */
export function SvgBone({ w = 70, h = 46, mt = 14 }: { w?: number; h?: number; mt?: number }) {
  return (
    <svg aria-hidden="true" width={w} height={h} viewBox="0 0 80 52" style={{ marginTop: mt }}>
      <path d="M10 38C10 19 22 8 38 8S64 19 64 38Z" fill="var(--c-grp)" />
      <path d="M37 8.5C31 14 29 26 30 38" fill="none" stroke="var(--c-grp3)" strokeWidth="1.8" />
      <path d="M52 12C56 19 57 29 56 38" fill="none" stroke="var(--c-grp3)" strokeWidth="1.6" opacity=".8" />
      <path d="M8 38H64C72 38 78 40 78 43C70 46 46 45.5 8 43Z" fill="var(--c-grp3)" />
      <circle cx="38" cy="8.5" r="2.4" fill="var(--c-grp3)" />
      <text x="17" y="31" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="700" fontSize="10" letterSpacing="1" fill="var(--c-grp-ink)">
        TB3
      </text>
    </svg>
  )
}

/** Logo do app (três bolinhas subindo num rastro), pro ícone do app. */
export function SvgLogoApp({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none">
      <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" stroke="var(--c-text)" strokeWidth="6" strokeLinecap="round" opacity="0.3" />
      <circle cx="12" cy="34" r="6" fill="var(--c-grp2)" />
      <circle cx="24.5" cy="24" r="6" fill="var(--c-acc2)" />
      <circle cx="37" cy="13.5" r="6.5" fill="var(--c-text)" />
    </svg>
  )
}

const ICONES_LINHA: Record<string, ReactNode> = {
  adesivos: (
    <>
      <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V13l-6 6H7.5A2.5 2.5 0 0 1 5 16.5z" />
      <path d="M19 13h-3.5a2.5 2.5 0 0 0-2.5 2.5V19" />
      <path d="M9 12.2c.9.9 2.4 1 3.4.3" />
      <path d="M9.2 9h.01M14.2 9h.01" />
    </>
  ),
  cartao: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      <path d="M9.5 15.5l2-2.5 1.5 1.5 2-3" />
      <path d="M9.5 7h5" />
    </>
  ),
  titulo: (
    <>
      <rect x="2.5" y="7" width="19" height="10" rx="3" />
      <path d="M7 12h10" />
    </>
  ),
  escudo: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  pulseira: (
    <>
      <ellipse cx="12" cy="12" rx="9" ry="5.6" />
      <ellipse cx="12" cy="11.4" rx="5.6" ry="2.6" />
      <path d="M9.5 16.6h5" />
    </>
  ),
  bone: (
    <>
      <path d="M4.5 15.5a7.5 7.5 0 0 1 15 0z" />
      <path d="M19.5 15.5h2.8" />
      <path d="M12 8v-1.6" />
    </>
  ),
  halter: <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />,
  aula: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
      <circle cx="17" cy="9" r="2.5" />
    </>
  ),
  medalha: (
    <>
      <path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" />
      <path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3L12 14.4l-2.6 1.4.5-3-2.2-2.1 3-.4z" />
    </>
  ),
  bandeira: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h12l-2.5 4L17 12H5" />
    </>
  ),
}

export function IconeLinha({ nome, size = 20, sw = 2 }: { nome: keyof typeof ICONES_LINHA | string; size?: number; sw?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {ICONES_LINHA[nome] ?? ICONES_LINHA.medalha}
    </svg>
  )
}

/** Ícone da figurinha pelo nome sugerido no catálogo (cai no número se não tiver). */
export function IconeFigurinha({ s, size = 30 }: { s: Sticker; size?: number }) {
  const p: Record<string, ReactNode> = {
    estrela: <path d={ESTRELA} />,
    sol: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
      </>
    ),
    chama: <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />,
    bandeira: (
      <>
        <path d="M5 21V4" />
        <path d="M5 4h12l-2.5 4L17 12H5" />
      </>
    ),
    trofeu: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8" />,
    gota: <path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z" />,
    grupo: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
      </>
    ),
    montanha: <path d="M3 20l6.5-11 4 6 2.5-3.5L21 20z" />,
    vento: <path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" />,
  }
  const d = p[s.icone]
  if (!d) return <span className="c-num" style={{ fontSize: size * 0.6 }}>{s.numero}</span>
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      {d}
    </svg>
  )
}

const corFig = (s: Sticker | null) => (!s ? 'g' : s.cor === 'grp' ? 'g' : s.cor === 'solo' ? 's' : s.cor === 'acc' ? 'a' : s.cor === 'ouro' ? 'g' : '')

/** Ícone pequeno (34 px) de um prêmio da faixa grátis, como nas minifaixas do CPasseAbrir e do CPasseFim. */
export function ArteMini({ db, r, estreito }: { db: DB; r: Reward; estreito?: boolean }) {
  const caixa = (conteudo: ReactNode, bg = 'var(--c-sel-soft)', color = 'var(--c-sel-t)', w = 34) => (
    <span style={{ width: w, height: 34, flex: 'none', borderRadius: 10, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>{conteudo}</span>
  )
  switch (r.tipo) {
    case 'figurinha':
    case 'figurinha-ouro': {
      const f = figurinhaDoPremio(db, r)
      const fig = (
        <span className="c-fig g" style={{ width: 34, height: 34, borderWidth: 2.5, borderRadius: 10, padding: 0, gap: 0 }}>
          <span className="c-num" style={{ fontSize: 15 }}>{f?.numero ?? r.nivel}</span>
        </span>
      )
      return r.tipo === 'figurinha-ouro' ? <span className="c-scope t-brasa a-laranja" style={{ display: 'flex', background: 'none' }}>{fig}</span> : fig
    }
    case 'turbo':
      if (r.itens.length > 1 && estreito) return caixa(<IconeLinha nome="medalha" size={22} />, 'var(--c-acc-soft)', 'var(--c-acc-t)')
      if (r.itens.length > 1)
        return caixa(
          <>
            <IconeLinha nome="medalha" size={22} />
            <SvgRaio size={16} />
          </>,
          'var(--c-acc-soft)',
          'var(--c-acc-t)',
          106,
        )
      return caixa(<SvgRaio size={20} />, 'var(--c-acc-soft)', 'var(--c-acc-t)')
    case 'moldura':
      return (
        <span style={{ display: 'flex', padding: 4 }}>
          <img src={db.people.find((p) => p.id === db.meId)?.foto ?? '/fotos/av4.jpg'} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', display: 'block', boxShadow: '0 0 0 3px var(--c-acc), 0 0 0 5px var(--c-card2)' }} />
        </span>
      )
    case 'icone':
      return (
        <span className="c-appic c-scope t-petroleo a-laranja" style={{ width: 32, height: 32, borderRadius: 9 }}>
          <SvgLogoApp size={26} />
        </span>
      )
    case 'tema': {
      const t = ref(r, 'theme') ?? 'sobrio'
      const th = db.themes.find((x) => x.id === t)
      return (
        <span className={`c-scope t-${t} a-${th?.paletaPadrao ?? 'laranja'}`} style={{ width: 34, height: 34, flex: 'none', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--c-line2)' }}>
          <span className="c-d" style={{ fontSize: 'calc(16px * var(--c-dz))' }}>Aa</span>
        </span>
      )
    }
    case 'paleta': {
      const p = db.palettes.find((x) => x.id === ref(r, 'palette'))
      return caixa(<i style={{ display: 'block', width: 20, height: 20, borderRadius: '50%', background: p?.cor ?? 'var(--c-acc)', boxShadow: '0 0 0 2px var(--c-card)' }} />, 'var(--c-card2)')
    }
    case 'fisico':
      return caixa(<IconeLinha nome={r.refs.includes('fisico:bone') ? 'bone' : 'pulseira'} size={20} sw={2.2} />, 'var(--c-grp-soft)', 'var(--c-grp-t)')
    case 'servico':
      return caixa(<IconeLinha nome={r.refs.includes('servico:aula-aberta') ? 'aula' : 'halter'} size={20} sw={2.2} />, 'var(--c-grp-soft)', 'var(--c-grp-t)')
    case 'fechamento':
      if (estreito) return caixa(<IconeLinha nome="bandeira" size={20} sw={2.2} />, 'var(--c-acc-soft)', 'var(--c-acc-t)')
      return (
        <span className="c-photo" style={{ width: 100, height: 34, display: 'block', borderRadius: 10, border: 0, background: 'var(--c-card2)', ['--c-photo-ov' as string]: 'linear-gradient(180deg, rgba(0,0,0,.1) 20%, rgba(0,0,0,.62) 100%)' }}>
          <img src="/fotos/selfie.jpg" alt="" style={{ objectPosition: '50% 30%' }} />
          <span style={{ position: 'absolute', left: 6, bottom: 4, display: 'flex', alignItems: 'center', gap: 4, color: '#FFFFFF', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>
            <SvgBandeira size={13} />
            16/16
          </span>
        </span>
      )
    case 'adesivos':
    case 'cartao':
    case 'titulo':
    case 'escudo':
      return caixa(<IconeLinha nome={r.tipo} size={20} />)
    default:
      return caixa(<SvgEstrela size={18} />)
  }
}

/**
 * Arte grande do prêmio aberto (o pico do CPasseAbrir): 118 px, com o item na frente.
 * `item` é o item do kit que está abrindo (turbo ou medalha); sem ele, o prêmio inteiro.
 */
export function ArteGrande({ db, r, item, xp }: { db: DB; r: Reward; item?: RewardItem | null; xp: boolean }) {
  const quadrado = (conteudo: ReactNode, extra?: ReactNode) => (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        zIndex: 2,
        left: 0,
        top: 0,
        width: 118,
        height: 118,
        borderRadius: 'calc(var(--c-r) + 12px)',
        background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))',
        color: 'var(--c-acc-ink)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'var(--c-bevel), 0 0 0 6px var(--c-acc-soft), 0 14px 40px color-mix(in srgb, var(--c-acc) calc(50% * var(--c-glow)), transparent)',
        transform: 'rotate(calc(-5deg * var(--c-tilt)))',
      }}
    >
      {conteudo}
      {extra}
    </span>
  )
  if (ehMedalha(item)) {
    return quadrado(<SvgMedalha w={62} h={74} />)
  }
  if (item?.tipo === 'turbo' || (!item && r.tipo === 'turbo')) {
    return quadrado(
      <>
        <SvgRaio size={50} />
        <b className="c-num" style={{ fontSize: 'calc(28px * var(--c-dz))', marginTop: -2 }}>24 h</b>
      </>,
      xp ? <span className="c-xptag" style={{ position: 'absolute', top: -10, right: -18 }}>×2 XP</span> : null,
    )
  }
  switch (r.tipo) {
    case 'figurinha':
    case 'figurinha-ouro':
    case 'fechamento': {
      const f = figurinhaDoPremio(db, r)
      const ouro = r.tipo === 'figurinha-ouro'
      const fig = (
        <span className={`c-fig ${corFig(f)}`} style={{ width: 110, height: 110, borderRadius: 28, gap: 4 }}>
          {f ? <IconeFigurinha s={f} size={40} /> : <SvgBandeira size={40} />}
          <span className="c-ft">{ouro ? `Ouro #${f?.numero ?? ''}` : `#${f?.numero ?? 16}`}</span>
        </span>
      )
      return (
        <span aria-hidden="true" className={ouro ? 'c-scope t-brasa a-laranja' : undefined} style={{ position: 'absolute', zIndex: 2, left: 4, top: 4, display: 'flex', background: 'none' }}>
          {fig}
        </span>
      )
    }
    case 'tema': {
      const t = ref(r, 'theme') ?? 'sobrio'
      const th = db.themes.find((x) => x.id === t)
      return (
        <span aria-hidden="true" className={`c-tprev c-scope t-${t} a-${th?.paletaPadrao ?? 'laranja'}`} style={{ position: 'absolute', zIndex: 2, left: 0, top: 0, width: 118, height: 118, borderRadius: 'calc(var(--c-r) + 8px)', padding: 12, justifyContent: 'flex-end', boxShadow: '0 0 0 6px var(--c-acc-soft), 0 14px 40px rgba(0,0,0,.35)', transform: 'rotate(calc(-5deg * var(--c-tilt)))' }}>
          <span className="c-d" style={{ fontSize: 34 }}>Aa</span>
          <span className="c-tcard">
            <i className="c-tbtn" />
          </span>
        </span>
      )
    }
    case 'moldura': {
      const eu = db.people.find((p) => p.id === db.meId)
      return quadrado(<img src={eu?.foto ?? '/fotos/av4.jpg'} alt="" style={{ width: 70, height: 70, borderRadius: '50%', objectFit: 'cover', display: 'block', boxShadow: '0 0 0 4px var(--c-acc-ink), 0 0 0 7px var(--c-fire)' }} />)
    }
    case 'icone':
      return quadrado(
        <span className="c-appic c-scope t-petroleo a-laranja" style={{ width: 70, height: 70, borderRadius: 18 }}>
          <SvgLogoApp size={56} />
        </span>,
      )
    case 'paleta': {
      const p = db.palettes.find((x) => x.id === ref(r, 'palette'))
      return quadrado(<i style={{ display: 'block', width: 64, height: 64, borderRadius: '50%', background: p?.cor ?? 'var(--c-acc)', boxShadow: '0 0 0 5px var(--c-acc-ink)' }} />)
    }
    case 'fisico':
      return quadrado(<IconeLinha nome={r.refs.includes('fisico:bone') ? 'bone' : 'pulseira'} size={62} sw={2} />)
    case 'servico':
      return quadrado(<IconeLinha nome={r.refs.includes('servico:aula-aberta') ? 'aula' : 'halter'} size={56} sw={2} />)
    default:
      return quadrado(<IconeLinha nome={r.tipo} size={54} sw={1.8} />)
  }
}

/** Arte dourada (escopo t-brasa) de um prêmio Premium, numa caixa da altura pedida (células e cartões). */
export function ArteDourada({ db, r, h = 40, fig = 30, destaque }: { db: DB; r: Reward; h?: number; fig?: number; destaque?: boolean }) {
  const base: CSSProperties = { position: 'relative', flex: 1, minWidth: 0, height: h, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--c-card2)', color: 'var(--c-grp)', border: destaque ? '2px solid var(--c-grp)' : '1px solid var(--c-line2)' }
  const eu = db.people.find((p) => p.id === db.meId)
  switch (r.tipo) {
    case 'moldura':
      return (
        <span className="c-scope t-brasa a-laranja" style={base}>
          <span style={{ position: 'relative', display: 'flex' }}>
            {/* como no desenho: 26 px na moldura simples, 24 px na Chama Dourada (que leva a chama no canto) */}
            <img src={eu?.foto ?? '/fotos/av4.jpg'} alt="" style={{ width: Math.round(h * (r.refs.includes('frame:chama-dourada') ? 0.6 : 0.65)), height: Math.round(h * (r.refs.includes('frame:chama-dourada') ? 0.6 : 0.65)), borderRadius: '50%', objectFit: 'cover', display: 'block', boxShadow: '0 0 0 2.5px var(--c-grp), 0 0 0 4px var(--c-card2)' }} />
            {r.refs.includes('frame:chama-dourada') && (
              <span style={{ position: 'absolute', right: -10, top: -7, display: 'flex', color: 'var(--c-fire)' }}>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                </svg>
              </span>
            )}
          </span>
        </span>
      )
    case 'figurinha-ouro':
    case 'figurinha': {
      const f = figurinhaDoPremio(db, r)
      return (
        <span className="c-scope t-brasa a-laranja" style={base}>
          <span className="c-fig g" style={{ width: fig, height: fig, borderWidth: 2, borderRadius: 9, padding: 0, gap: 0 }}>
            <span className="c-num" style={{ fontSize: 13 }}>{f?.numero ?? ''}</span>
          </span>
        </span>
      )
    }
    case 'titulo':
      return (
        <span className="c-scope t-brasa a-laranja" style={base}>
          <IconeLinha nome="titulo" size={24} />
        </span>
      )
    case 'icone':
      return (
        <span className="c-scope t-brasa a-laranja" style={base}>
          <span className="c-appic" style={{ width: 28, height: 28, borderRadius: 8 }}>
            <SvgLogoApp size={22} />
          </span>
        </span>
      )
    case 'fisico':
      return (
        <span className="c-scope t-brasa a-laranja" style={base}>
          <IconeLinha nome={r.refs.includes('fisico:bone') ? 'bone' : 'pulseira'} size={28} sw={2.4} />
        </span>
      )
    case 'adesivos':
      return (
        <span className="c-scope t-brasa a-laranja" style={base}>
          <IconeLinha nome="adesivos" size={22} />
        </span>
      )
    case 'tema': {
      const t = ref(r, 'theme') ?? 'brasa'
      return (
        <span className={`c-scope t-${t} a-${t === 'brasa' ? 'rosa' : t === 'dourada' ? 'ouro' : 'laranja'}`} style={{ ...base, background: undefined, color: undefined, gap: 4 }}>
          <span className="c-d" style={{ fontSize: 'calc(18px * var(--c-dz))' }}>Aa</span>
          <i style={{ display: 'block', width: 14, height: 8, borderRadius: 'calc(var(--c-br) * .4)', background: 'linear-gradient(180deg, var(--c-acc2), var(--c-acc3))' }} />
        </span>
      )
    }
    case 'cartao':
    case 'fechamento':
      return (
        <span className="c-photo c-scope t-brasa a-laranja" style={{ ...base, display: 'block', border: '2px solid var(--c-grp)' }}>
          <img src={r.tipo === 'fechamento' ? '/fotos/grupo.jpg' : '/fotos/hero.jpg'} alt="" style={{ objectPosition: '50% 35%' }} />
        </span>
      )
    case 'servico':
      return (
        <span className="c-photo c-scope t-brasa a-laranja" style={{ ...base, display: 'block', border: '2px solid var(--c-grp)', ['--c-photo-ov' as string]: 'linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.8) 100%)' }}>
          <img src="/fotos/academia.jpg" alt="" style={{ objectPosition: '60% 45%' }} />
          {h > 48 && <span style={{ position: 'absolute', left: 0, right: 0, bottom: 6, textAlign: 'center', color: '#FFFFFF', font: '700 14px/1 var(--c-font)' }}>{r.refs.includes('servico:academia-mes') ? '1 mês' : '1 semana'}</span>}
        </span>
      )
    default:
      return (
        <span className="c-scope t-brasa a-laranja" style={base}>
          <SvgEstrela size={20} />
        </span>
      )
  }
}
