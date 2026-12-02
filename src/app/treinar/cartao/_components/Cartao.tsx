'use client'
// O cartão 9:16 do story (CCartao e CCartaoEditor): é exatamente o que sai no story.
// Segue o tema e o modelo escolhido; XP e nível nunca aparecem aqui.
import { forwardRef, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import type { CartaoAjustes } from '@/lib/types'
import type { AdesivoInfo, DadosCartao, PosAdesivo } from '../_lib/cartao'
import { AdesivoNoCartao } from './Adesivo'
import { caminho, projetar, simplificar } from '@/app/treinar/resumo/_lib/rota'

type Vars = CSSProperties & Record<`--${string}`, string | number>

export interface CartaoEdicao {
  selecionado: string | null
  onSelect: (id: string | null) => void
  onMove: (id: string, pos: PosAdesivo) => void
  onRemove: (id: string) => void
  onRotate: (id: string) => void
}

export interface CartaoProps {
  dados: DadosCartao
  ajustes: CartaoAjustes
  adesivos: AdesivoInfo[]
  pos: (id: string) => PosAdesivo
  largura?: number
  zen?: boolean
  /** fundo só pra ver como fica (prévia de um cartão que ainda não saiu) */
  fundoPrevia?: { id: string; foto: string | null } | null
  fundos: { id: string; foto: string | null }[]
  edicao?: CartaoEdicao
  /** marca o que mudou agora (a bolinha) */
  label?: string
  style?: CSSProperties
}

const LOGO = (size: number, branco = false) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none">
    <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" strokeWidth="6" strokeLinecap="round" opacity={branco ? 0.35 : 0.3} style={{ stroke: branco ? '#FFFFFF' : 'var(--c-text)' }} />
    <circle cx="12" cy="34" r="6" style={{ fill: 'var(--c-grp2)' }} />
    <circle cx="24.5" cy="24" r="6" style={{ fill: 'var(--c-acc2)' }} />
    <circle cx="37" cy="13.5" r="6.5" style={{ fill: branco ? '#FFFFFF' : 'var(--c-text)' }} />
  </svg>
)

const ICONE_MOD: Record<string, ReactNode> = {
  Corrida: (
    <>
      <circle cx="14" cy="5" r="2" />
      <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
    </>
  ),
  Caminhada: (
    <>
      <circle cx="13" cy="4.5" r="2" />
      <path d="M11 8l-2 6 3 2v5M11 8l3 3 3 1M9 14l-2 7" />
    </>
  ),
  Academia: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />,
  Natação: <path d="M3 17c2 0 2-1.5 4.5-1.5S10 17 12 17s2-1.5 4.5-1.5S19 17 21 17M3 13c2 0 2-1.5 4.5-1.5S10 13 12 13M8 9l4-3 3 2" />,
}
const IconeMod = ({ m, size = 13 }: { m: string; size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    {ICONE_MOD[m] ?? ICONE_MOD.Corrida}
  </svg>
)
const CHAMA = (size: number) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)' }}>
    <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
  </svg>
)

/** Os estilos do fundo escolhido (só na área de baixo e no fundo do cartão). */
export function estiloFundo(id: string, foto: string | null): { card: CSSProperties; baixo: Vars; claro: boolean } {
  if (id === 'invertido')
    return {
      card: { background: 'var(--c-inv)' },
      baixo: { '--c-text': 'var(--c-inv-text)', '--c-mute': 'var(--c-inv-mute)', '--c-card2': 'color-mix(in srgb, var(--c-inv-text) 9%, var(--c-inv))', '--c-line2': 'var(--c-inv-line)', color: 'var(--c-inv-text)' },
      claro: false,
    }
  if (id === 'grupo')
    return {
      card: { background: 'linear-gradient(165deg, var(--c-grp2), var(--c-grp3))' },
      baixo: { '--c-text': 'var(--c-grp-ink)', '--c-mute': 'color-mix(in srgb, var(--c-grp-ink) 74%, transparent)', '--c-card2': 'color-mix(in srgb, var(--c-grp-ink) 12%, transparent)', '--c-line2': 'color-mix(in srgb, var(--c-grp-ink) 30%, transparent)', '--c-grp': 'var(--c-grp-ink)', '--c-sel-t': 'var(--c-grp-ink)', '--c-acc-t': 'var(--c-grp-ink)', color: 'var(--c-grp-ink)' },
      claro: false,
    }
  if (foto)
    return {
      card: { background: `linear-gradient(rgba(0,0,0,.56), rgba(0,0,0,.74)), url(${foto}) center / cover` },
      baixo: { '--c-text': '#FFFFFF', '--c-mute': 'rgba(255,255,255,.78)', '--c-card2': 'rgba(0,0,0,.34)', '--c-line2': 'rgba(255,255,255,.32)', '--c-sel-t': '#FFFFFF', color: '#FFFFFF' },
      claro: false,
    }
  return { card: {}, baixo: {}, claro: false }
}

export const Cartao = forwardRef<HTMLElement, CartaoProps>(function Cartao({ dados, ajustes, adesivos, pos, largura = 252, zen = false, fundoPrevia, fundos, edicao, label, style }, ref) {
  const W = largura
  const H = Math.round((W * 16) / 9)
  const k = W / 252
  const fotoH = Math.round(H * (W >= 250 ? 0.62 : 0.577))
  const neon = ajustes.modelo === 'neon'
  const modelo = neon ? 'numeros' : ajustes.modelo
  const fundoId = fundoPrevia?.id ?? ajustes.fundo
  const fundoFoto = fundoPrevia ? fundoPrevia.foto : (fundos.find((f) => f.id === fundoId)?.foto ?? null)
  const fundo = neon ? estiloFundo('tema', null) : estiloFundo(fundoId, fundoFoto)
  const d = ajustes.dados
  const seq = !zen && d.sequencia ? dados.sequencia : null
  const marca = ajustes.marca
  const bigDist = d.distancia
  const bigTempo = !bigDist && d.tempo
  const mostraTempo = d.tempo && !bigTempo
  const mostraRitmo = d.ritmo && !!dados.ritmo
  const rotaPts = dados.rota ? simplificar(dados.rota, 60) : null

  const big = (cor: string) =>
    bigDist || bigTempo ? (
      <span className="c-row" style={{ gap: 7 * k, alignItems: 'flex-end' }}>
        <span className="c-num" style={{ fontSize: `calc(${(bigTempo ? 56 : 72) * k}px * var(--c-dz))`, lineHeight: 0.86, color: cor }}>
          {bigDist ? dados.principal.valor : dados.tempo}
        </span>
        <span className="c-col c-d" style={{ gap: 1, fontSize: `calc(${21 * k}px * var(--c-dz))`, lineHeight: 1, color: cor, paddingBottom: 2 }}>
          <span>{bigDist ? dados.principal.unidade : 'tempo'}</span>
          <span style={{ color: 'var(--c-grp)' }}>{dados.emGrupo ? 'juntos' : dados.principal.sufixo}</span>
        </span>
      </span>
    ) : null

  const tagsTopo = (sobreFoto: boolean) => {
    const cls = sobreFoto ? 'c-tag ov' : 'c-tag'
    const st: CSSProperties = sobreFoto ? {} : { background: 'var(--c-card2)', boxShadow: 'inset 0 0 0 var(--c-bw) var(--c-line2)' }
    return (
      <div className="c-row c-sb" style={{ position: 'absolute', top: marca === 'em-cima' ? 40 * k : 10, left: 10, right: 10 }}>
        <span className={cls} style={{ gap: 5, letterSpacing: 0.6, ...st }}>
          <IconeMod m={dados.modalidade} />
          {dados.modalidade}
        </span>
        {seq ? (
          <span className={cls} style={{ gap: 5, letterSpacing: 0.6, padding: '0 10px 0 8px', ...st }}>
            {CHAMA(14)}
            {seq} {seq === 1 ? 'semana' : 'semanas'}
          </span>
        ) : (
          <span className={cls} style={{ letterSpacing: 0.6, ...st }}>{dados.diaMes}</span>
        )}
      </div>
    )
  }

  const marcaTopo =
    marca === 'em-cima' ? (
      <div className="c-row c-sb" style={{ position: 'absolute', top: 10, left: 12, right: 12, zIndex: 2 }}>
        <span className="c-row" style={{ gap: 6 }}>
          {LOGO(20 * k, modelo === 'foto-grupo')}
          <span className="c-d" style={{ fontSize: `calc(${13 * k}px * var(--c-dz))`, fontStyle: 'italic', letterSpacing: `calc(${1.3 * k}px * var(--c-dz))`, whiteSpace: 'nowrap', color: modelo === 'foto-grupo' ? '#FFFFFF' : undefined }}>
            TB3 MOVE <span className={modelo === 'foto-grupo' ? undefined : 'c-ta'}>JUNTO</span>
          </span>
        </span>
        <span className="c-xs c-bb" style={{ color: modelo === 'foto-grupo' ? '#FFFFFF' : 'var(--c-sel-t)' }}>#MoveJunto</span>
      </div>
    ) : null

  const grupoTag = dados.grupoNome && d.grupo ? (
    <span className="c-tag" style={{ alignSelf: 'flex-start', height: 22, padding: '0 9px', background: 'var(--c-grp)', color: 'var(--c-grp-ink)', fontSize: 'calc(11px * var(--c-fs))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', boxShadow: 'none' }}>
      {dados.grupoNome}
    </span>
  ) : null

  const spark = (w: number, h: number) =>
    rotaPts ? (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', flex: 'none' }} aria-hidden="true">
        {(() => {
          // rota sem o início e o fim: as pontas cortadas aparecem em pontilhado (ninguém vê de onde saíram)
          const ponta = dados.pontasCortadas && w > 60 ? 12 : 0
          const p = projetar(rotaPts, { x: 4 + ponta, y: 4, w: w - 8 - 2 * ponta, h: h - 8 }, 3)
          const fora = (a: number[], b: number[]) => {
            const dx = a[0] - b[0]
            const dy = a[1] - b[1]
            const n = Math.hypot(dx, dy) || 1
            return `M${a[0]} ${a[1]} L${Math.round((a[0] + (dx / n) * ponta) * 10) / 10} ${Math.round((a[1] + (dy / n) * ponta) * 10) / 10}`
          }
          return (
            <>
              {ponta > 0 && p.length > 2 && <path d={`${fora(p[0], p[Math.min(3, p.length - 1)])} ${fora(p[p.length - 1], p[Math.max(0, p.length - 4)])}`} fill="none" strokeWidth={2.4} strokeLinecap="round" strokeDasharray="1 4" style={{ stroke: 'var(--c-mute)' }} />}
              <path d={caminho(p)} fill="none" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: neon ? 'var(--c-fire)' : 'var(--c-grp)' }} />
              <circle cx={p[0][0]} cy={p[0][1]} r={2.6} style={{ fill: 'var(--c-text)' }} />
              <circle cx={p[p.length - 1][0]} cy={p[p.length - 1][1]} r={3.2} strokeWidth={1.5} style={{ fill: neon ? 'var(--c-fire)' : 'var(--c-grp)', stroke: 'var(--c-card)' }} />
            </>
          )
        })()}
      </svg>
    ) : null

  const stats = (grande = false) => {
    // só um número (o ritmo escondido): ele cresce e a rota ocupa o resto, como no CCartaoEditor
    const fs = (grande ? 32 : [mostraTempo, mostraRitmo].filter(Boolean).length < 2 ? 32.3 : 27) * k
    const itens: ReactNode[] = []
    if (mostraTempo)
      itens.push(
        <div key="t" className="c-col" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-num" style={{ fontSize: `calc(${fs}px * var(--c-dz))` }}>{dados.tempo}</span>
          <span className="c-xs c-mute">tempo</span>
        </div>,
      )
    if (mostraRitmo)
      itens.push(
        <div key="r" className="c-col" style={{ gap: 2, minWidth: 0, borderLeft: itens.length ? 'var(--c-bw) solid var(--c-line2)' : undefined, paddingLeft: itens.length ? 9 : 0 }}>
          <span className="c-num" style={{ fontSize: `calc(${fs}px * var(--c-dz))`, whiteSpace: 'nowrap' }}>
            {dados.ritmo}
            <span style={{ fontSize: '.5em' }}>{dados.ritmoUnidade}</span>
          </span>
          <span className="c-xs c-mute" style={{ whiteSpace: 'nowrap' }}>{k < 0.97 ? 'ritmo' : 'ritmo médio'}</span>
        </div>,
      )
    const largo = itens.length < 2
    return itens.length || rotaPts ? (
      <div style={{ display: 'grid', gridTemplateColumns: largo ? `${itens.length ? 'auto' : ''} minmax(0, 1fr)`.trim() : 'minmax(0, 1fr) minmax(0, 1fr) 44px', gap: 8 * k, alignItems: 'center' }}>
        {itens}
        {largo ? <div style={{ height: 38 * k, minWidth: 0 }}>{rotaPts ? spark(Math.round(140 * k), Math.round(38 * k)) : null}</div> : rotaPts ? spark(44, 34) : <span />}
      </div>
    ) : null
  }

  const pessoas = d.grupo ? (
    <div className="c-row" style={{ gap: 9 * k, padding: '7px 10px 7px 8px', borderRadius: 14, background: 'var(--c-card2)' }}>
      <span className="c-stk">
        {dados.pessoas.slice(0, 4).map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} className={`c-av s ${i === dados.pessoas.length - 1 ? 'me' : 'g'}`} src={p.foto} alt="" />
        ))}
      </span>
      <span className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
        <span className="c-xs c-b" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dados.nomes}</span>
        <span className="c-xs c-mute">
          {dados.dia} · {dados.hora}
        </span>
      </span>
    </div>
  ) : null

  const rodape =
    marca === 'em-cima' ? null : (
      <div className="c-row c-sb c-mta" style={{ gap: k < 1 ? 8 : 0, borderTop: 'var(--c-bw) dashed var(--c-line2)', paddingTop: 9 * k }}>
        {marca === 'discreta' ? (
          <>
            <span className="c-xs c-bb c-tsel">#MoveJunto</span>
            {LOGO(16 * k)}
          </>
        ) : (
          <>
            <span className="c-row" style={{ gap: 6 * k, minWidth: 0, overflow: 'hidden' }}>
              {LOGO(22 * k)}
              <span className="c-d" style={{ fontSize: `calc(${(neon ? 10 : k < 1 ? 12 : 13) * k}px * var(--c-dz))`, fontStyle: 'italic', letterSpacing: `calc(${(neon ? 0 : k < 1 ? 0.4 : 1.4) * k}px * var(--c-dz))`, whiteSpace: 'nowrap' }}>
                TB3 MOVE <span className="c-ta">JUNTO</span>
              </span>
            </span>
            <span className="c-xs c-bb c-tsel" style={{ flex: 'none' }}>#MoveJunto</span>
          </>
        )}
      </div>
    )

  // ── a parte de cima, por modelo ──
  let topo: ReactNode
  if (modelo === 'foto-grupo') {
    topo = (
      <div className="c-photo" aria-hidden="true" style={{ height: fotoH, border: 0, borderRadius: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={dados.foto} alt="" style={{ objectPosition: '56% 30%' }} crossOrigin="anonymous" />
        {marcaTopo}
        {tagsTopo(true)}
        <div className="c-col" style={{ position: 'absolute', left: 14, bottom: 7, gap: 4, maxWidth: `calc(100% - ${72 * k}px)` }}>
          {grupoTag}
          {big('#FFFFFF')}
        </div>
      </div>
    )
  } else if (modelo === 'mapa') {
    const p = rotaPts ? projetar(rotaPts, { x: 26, y: 46 * k + 20, w: W - 52, h: fotoH - 46 * k - 80 * k }) : null
    topo = (
      <div aria-hidden="true" style={{ position: 'relative', height: fotoH, flex: 'none', background: 'var(--c-card2)', overflow: 'hidden' }}>
        <svg width={W} height={fotoH} viewBox={`0 0 ${W} ${fotoH}`} style={{ position: 'absolute', inset: 0, display: 'block' }}>
          <path d={`M-10 ${fotoH * 0.3} L${W + 10} ${fotoH * 0.18} M-10 ${fotoH * 0.75} L${W + 10} ${fotoH * 0.64} M${W * 0.2} -10 L${W * 0.28} ${fotoH + 10} M${W * 0.62} -10 L${W * 0.7} ${fotoH + 10}`} fill="none" strokeWidth={9} style={{ stroke: 'var(--c-line)', opacity: 0.8 }} />
          {p ? (
            <>
              <path d={caminho(p)} fill="none" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp)', opacity: 0.22 }} />
              <path d={caminho(p)} fill="none" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp)' }} />
              <circle cx={p[p.length - 1][0]} cy={p[p.length - 1][1]} r={7} strokeWidth={2.5} style={{ fill: 'var(--c-grp)', stroke: 'var(--c-text)' }} />
            </>
          ) : null}
        </svg>
        {marcaTopo}
        {tagsTopo(false)}
        <div className="c-col" style={{ position: 'absolute', left: 14, bottom: 7, gap: 4 }}>
          {grupoTag}
          {big('var(--c-text)')}
        </div>
      </div>
    )
  } else if (modelo === 'figurinha') {
    const destaque = zen ? undefined : (adesivos.find((a) => a.hoje) ?? (seq ? adesivos.find((a) => a.id === 'chama') : undefined) ?? adesivos.find((a) => a.liberado && !!a.stickerId))
    topo = (
      <div aria-hidden="true" style={{ position: 'relative', height: fotoH, flex: 'none', overflow: 'hidden', background: 'radial-gradient(120px 120px at 50% 42%, color-mix(in srgb, var(--c-acc) 26%, transparent), transparent)' }}>
        {marcaTopo}
        {tagsTopo(false)}
        <span style={{ position: 'absolute', left: '50%', top: '42%', transform: 'translate(-50%, -50%) rotate(calc(-8deg * var(--c-tilt)))' }}>
          {destaque ? <AdesivoNoCartao a={destaque} semanas={seq} escala={2 * k} /> : <span className="c-fig" style={{ width: 130 * k, height: 130 * k }}><IconeMod m={dados.modalidade} size={56 * k} /></span>}
        </span>
        <div className="c-col" style={{ position: 'absolute', left: 14, bottom: 7, gap: 4 }}>
          {grupoTag}
          {big('var(--c-text)')}
        </div>
      </div>
    )
  } else {
    // números grandes / minimalista / neon
    topo = (
      <div aria-hidden="true" style={{ position: 'relative', height: fotoH, flex: 'none', overflow: 'hidden' }}>
        {marcaTopo}
        {tagsTopo(false)}
        <div className="c-col" style={{ position: 'absolute', left: 16, right: 16, bottom: 10, gap: 8 }}>
          {grupoTag}
          {bigDist || bigTempo ? (
            <span className="c-row" style={{ gap: 8, alignItems: 'flex-end' }}>
              <span className="c-num" style={{ fontSize: `calc(${(bigTempo ? 62 : neon ? 70 : 92) * k}px * var(--c-dz))`, lineHeight: 0.84, color: neon ? 'var(--c-grp)' : 'var(--c-text)', whiteSpace: 'nowrap' }}>{bigDist ? dados.principal.valor : dados.tempo}</span>
              <span className="c-col c-d" style={{ gap: 1, fontSize: `calc(${24 * k}px * var(--c-dz))`, lineHeight: 1, paddingBottom: 4 }}>
                <span>{bigDist ? dados.principal.unidade : 'tempo'}</span>
                <span style={{ color: neon ? 'var(--c-fire)' : 'var(--c-grp)' }}>{dados.emGrupo ? 'juntos' : dados.principal.sufixo}</span>
              </span>
            </span>
          ) : null}
        </div>
      </div>
    )
  }

  // ── adesivos ──
  // no modelo Figurinha o destaque já está grande no meio: não repete como adesivo
  const destaqueId = modelo === 'figurinha' && !zen ? (adesivos.find((a) => a.hoje) ?? (seq ? adesivos.find((a) => a.id === 'chama') : undefined) ?? adesivos.find((a) => a.liberado && !!a.stickerId))?.id : undefined
  const ativos = ajustes.adesivos.map((id) => adesivos.find((a) => a.id === id)).filter((a): a is AdesivoInfo => !!a && a.liberado && (!zen || !a.jogo) && a.id !== destaqueId)

  const card = (
    <article
      ref={ref}
      className="c-card ph"
      role="img"
      aria-label={label ?? dados.descricao}
      style={{ width: W, height: H, flex: 'none', position: 'relative', backgroundColor: 'var(--c-card)', boxShadow: 'var(--c-lift-sh)', '--c-fs': 1, ...fundo.card, ...style } as Vars}
    >
      {topo}
      <div className="c-col" aria-hidden="true" style={{ flex: 1, gap: 9 * k, padding: `${10 * k}px ${14 * k}px ${12 * k}px`, minHeight: 0, ...fundo.baixo }}>
        {stats(modelo === 'numeros')}
        {pessoas}
        {rodape}
      </div>
      {ativos.length > 0 && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: edicao ? 'none' : 'none', zIndex: 3 }} data-adesivos="">
          {ativos.map((a) => (
            <AdesivoPosto key={a.id} a={a} pos={pos(a.id)} semanas={dados.sequencia} k={k} edicao={edicao} W={W} H={H} />
          ))}
        </div>
      )}
    </article>
  )
  return neon ? (
    <div className="c-scope t-neon a-limao" style={{ background: 'transparent', padding: 0, borderRadius: 'var(--c-r)', display: 'flex', flex: 'none' }}>
      {card}
    </div>
  ) : (
    card
  )
})

/** Um adesivo colado: arrasta pra mover, setas do teclado movem, X tira, a alça gira. */
function AdesivoPosto({ a, pos, semanas, k, edicao, W, H }: { a: AdesivoInfo; pos: PosAdesivo; semanas: number | null; k: number; edicao?: CartaoEdicao; W: number; H: number }) {
  const [vivo, setVivo] = useState<PosAdesivo | null>(null)
  const ini = useRef<{ x: number; y: number; p: PosAdesivo; moveu: boolean } | null>(null)
  const p = vivo ?? pos
  const sel = edicao?.selecionado === a.id
  const st: CSSProperties = { position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, transform: `translate(-50%, -50%) rotate(${p.rot}deg)`, pointerEvents: edicao ? 'auto' : 'none', touchAction: 'none', cursor: edicao ? 'grab' : undefined }
  // os pacotes TB3 (Tamo junto, Bora!) saem com 17 px no cartão do editor (234 px), como no desenho
  const corpo = <AdesivoNoCartao a={a} semanas={semanas} escala={k * (a.id === 'reta-final' ? 1 : a.id === 'tamo-junto' || a.id === 'bora' ? 1.077 : 0.92)} />
  if (!edicao) return <span style={st}>{corpo}</span>
  const down = (e: PointerEvent<HTMLSpanElement>) => {
    if ((e.target as HTMLElement).closest('[data-acao]')) return
    edicao.onSelect(a.id)
    ini.current = { x: e.clientX, y: e.clientY, p: pos, moveu: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    const s = ini.current
    if (!s) return
    const dx = ((e.clientX - s.x) / W) * 100
    const dy = ((e.clientY - s.y) / H) * 100
    if (Math.abs(dx) + Math.abs(dy) > 0.6) s.moveu = true
    setVivo({ ...s.p, x: Math.max(6, Math.min(94, s.p.x + dx)), y: Math.max(5, Math.min(95, s.p.y + dy)) })
  }
  const up = () => {
    const s = ini.current
    ini.current = null
    if (s?.moveu && vivo) edicao.onMove(a.id, vivo)
    setVivo(null)
  }
  const tecla = (e: KeyboardEvent<HTMLSpanElement>) => {
    const passo = e.shiftKey ? 6 : 2
    const m: Record<string, [number, number]> = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] }
    if (m[e.key]) {
      e.preventDefault()
      edicao.onMove(a.id, { ...pos, x: Math.max(6, Math.min(94, pos.x + m[e.key][0])), y: Math.max(5, Math.min(95, pos.y + m[e.key][1])) })
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      edicao.onRemove(a.id)
    } else if (e.key === 'r' || e.key === 'R') edicao.onRotate(a.id)
    else if (e.key === 'Escape') edicao.onSelect(null)
  }
  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`Adesivo ${a.nome}${sel ? ', selecionado: arraste ou use as setas pra mover, Delete tira e R gira' : ''}`}
      aria-pressed={sel}
      style={{ ...st, padding: 4, borderRadius: 14, outline: sel ? '2px dashed var(--c-sel)' : undefined, outlineOffset: 0 }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={tecla}
      onFocus={() => edicao.onSelect(a.id)}
    >
      {corpo}
      {sel && (
        <>
          <button type="button" data-acao="" aria-label={`Tirar o adesivo ${a.nome}`} onClick={() => edicao.onRemove(a.id)} style={{ position: 'absolute', left: -9, top: -9, width: 20, height: 20, border: 0, padding: 0, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,.35)', cursor: 'pointer' }}>
            <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            {/* alvo de toque maior que o desenho do X (20 px) */}
            <i aria-hidden="true" style={{ position: 'absolute', inset: -12, borderRadius: '50%' }} />
          </button>
          <button type="button" data-acao="" aria-label={`Girar o adesivo ${a.nome}`} onClick={() => edicao.onRotate(a.id)} style={{ position: 'absolute', right: -10, bottom: -10, width: 24, height: 24, border: 0, padding: 6, background: 'transparent', cursor: 'pointer' }}>
            <i style={{ display: 'block', width: 12, height: 12, borderRadius: 4, background: 'var(--c-sel)', border: '2px solid var(--c-card)' }} />
          </button>
        </>
      )}
    </span>
  )
}

export { IconeMod, CHAMA, LOGO }
