'use client'
// Mapa ao vivo da CAoVivo: Leaflet (carregado só no cliente, import dinâmico) com tiles do
// OpenStreetMap. Desenha a volta (pontilhado), o que já foi feito (cor do grupo), cada pessoa da
// sala com a foto e, se a pessoa ligar, o ponto real do GPS.
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type * as Leaflet from 'leaflet'
import type { LatLng } from '@/lib/types'
import st from './mapa.module.css'

export interface PinoMapa {
  id: string
  pos: LatLng
  foto: string
  eu?: boolean
}

export interface MapaProps {
  volta: LatLng[]
  feito: LatLng[]
  pinos: PinoMapa[]
  /** quem a câmera do mapa segue (você, ou o seu GPS) */
  centro: LatLng
  seguir: boolean
  /** a pessoa arrastou o mapa (para de seguir) */
  onSoltar: () => void
  gps: { pos: LatLng; precisao: number } | null
  trilhaGps: LatLng[]
  /** muda pra centralizar de novo */
  centrar: number
  label: string
  /** onde o centro aparece no mapa, como no desenho: `x` em fração da largura e `base` em px a partir de baixo */
  foco?: { x: number; base: number }
}

const PINO_OUTRO =
  '<svg aria-hidden="true" width="14" height="18" viewBox="0 0 14 18"><path d="M1 0 L13 0 L7 7 Z" style="fill: var(--c-grp)"></path><circle cx="7" cy="12" r="5" style="fill: var(--c-grp); stroke: var(--c-bg)" stroke-width="2"></circle></svg>'

export function Mapa({ volta, feito, pinos, centro, seguir, onSoltar, gps, trilhaGps, centrar, label, foco }: MapaProps) {
  const div = useRef<HTMLDivElement>(null)
  const L = useRef<typeof Leaflet | null>(null)
  const map = useRef<Leaflet.Map | null>(null)
  const camadas = useRef<{ volta?: Leaflet.Polyline; glow?: Leaflet.Polyline; feito?: Leaflet.Polyline; trilha?: Leaflet.Polyline; gps?: Leaflet.Marker; precisao?: Leaflet.Circle; pinos: Map<string, { m: Leaflet.Marker; foto: string }> }>({ pinos: new Map() })
  const [pronto, setPronto] = useState(false)
  const soltar = useRef(onSoltar)
  soltar.current = onSoltar
  const centroInicial = useRef(centro)
  const focoRef = useRef(foco)
  focoRef.current = foco

  /** O centro do mapa que deixa `c` no ponto do foco (e não no meio). */
  const alvo = (m: Leaflet.Map, lf: typeof Leaflet, c: LatLng, z: number) => {
    const f = focoRef.current
    const ll = lf.latLng(c[0], c[1])
    if (!f) return ll
    const t = m.getSize()
    if (!t.x || !t.y) return ll
    const dx = t.x * f.x - t.x / 2
    const dy = t.y - f.base - t.y / 2
    return m.unproject(m.project(ll, z).subtract(lf.point(dx, dy)), z)
  }

  // cria o mapa uma vez (o Leaflet mexe em window: só no cliente)
  useEffect(() => {
    let cancelado = false
    import('leaflet').then((mod) => {
      if (cancelado || !div.current || map.current) return
      const lf = ((mod as unknown as { default?: typeof Leaflet }).default ?? mod) as typeof Leaflet
      L.current = lf
      const m = lf.map(div.current, { zoomControl: false, attributionControl: false, scrollWheelZoom: false, zoomSnap: 0.25, keyboard: false }).setView(centroInicial.current, 17.25)
      lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, minZoom: 13 }).addTo(m)
      m.on('dragstart', () => soltar.current())
      map.current = m
      m.setView(alvo(m, lf, centroInicial.current, 17.25), 17.25, { animate: false })
      setTimeout(() => {
        m.invalidateSize()
        m.setView(alvo(m, lf, centroInicial.current, m.getZoom()), m.getZoom(), { animate: false })
      }, 0)
      setPronto(true)
    })
    const camadasAtuais = camadas.current
    return () => {
      cancelado = true
      map.current?.remove()
      map.current = null
      camadasAtuais.pinos.clear()
      camadas.current = { pinos: new Map() }
      setPronto(false)
    }
  }, [])

  // rota
  useEffect(() => {
    const lf = L.current
    const m = map.current
    if (!pronto || !lf || !m) return
    const c = camadas.current
    if (!c.volta) c.volta = lf.polyline(volta, { className: st.rota, interactive: false }).addTo(m)
    else c.volta.setLatLngs(volta)
  }, [pronto, volta])

  useEffect(() => {
    const lf = L.current
    const m = map.current
    if (!pronto || !lf || !m) return
    const c = camadas.current
    if (!c.glow) c.glow = lf.polyline(feito, { className: st.feitoGlow, interactive: false }).addTo(m)
    else c.glow.setLatLngs(feito)
    if (!c.feito) c.feito = lf.polyline(feito, { className: st.feito, interactive: false }).addTo(m)
    else c.feito.setLatLngs(feito)
  }, [pronto, feito])

  // pessoas
  useEffect(() => {
    const lf = L.current
    const m = map.current
    if (!pronto || !lf || !m) return
    const c = camadas.current
    const vistos = new Set<string>()
    for (const p of pinos) {
      vistos.add(p.id)
      const atual = c.pinos.get(p.id)
      if (atual && atual.foto === p.foto) {
        atual.m.setLatLng(p.pos)
        continue
      }
      atual?.m.remove()
      const html = p.eu
        ? `<div class="${st.eu}"><img class="c-av me" src="${p.foto}" alt="" /><span class="c-xs c-bb ${st.voce}">Você</span></div>`
        : `<div class="${st.outro}"><img class="c-av g" src="${p.foto}" alt="" />${PINO_OUTRO}</div>`
      const icon = lf.divIcon({ html, className: st.pino, iconSize: p.eu ? [56, 56] : [44, 62], iconAnchor: p.eu ? [28, 28] : [22, 60] })
      const mk = lf.marker(p.pos, { icon, interactive: false, keyboard: false, zIndexOffset: p.eu ? 1000 : 0 }).addTo(m)
      c.pinos.set(p.id, { m: mk, foto: p.foto })
    }
    for (const [id, v] of Array.from(c.pinos.entries())) {
      if (!vistos.has(id)) {
        v.m.remove()
        c.pinos.delete(id)
      }
    }
  }, [pronto, pinos])

  // GPS de verdade
  useEffect(() => {
    const lf = L.current
    const m = map.current
    if (!pronto || !lf || !m) return
    const c = camadas.current
    if (!gps) {
      c.gps?.remove()
      c.precisao?.remove()
      c.trilha?.remove()
      c.gps = undefined
      c.precisao = undefined
      c.trilha = undefined
      return
    }
    if (!c.precisao) c.precisao = lf.circle(gps.pos, { radius: Math.min(gps.precisao, 300), className: st.precisao, interactive: false }).addTo(m)
    else c.precisao.setLatLng(gps.pos).setRadius(Math.min(gps.precisao, 300))
    if (!c.trilha) c.trilha = lf.polyline(trilhaGps, { className: st.trilha, interactive: false }).addTo(m)
    else c.trilha.setLatLngs(trilhaGps)
    if (!c.gps) {
      const icon = lf.divIcon({ html: `<div class="${st.gps}"></div><span class="c-xs c-bb ${st.gpsRotulo}">Você · GPS</span>`, className: st.pino, iconSize: [20, 20], iconAnchor: [10, 10] })
      c.gps = lf.marker(gps.pos, { icon, interactive: false, keyboard: false, zIndexOffset: 2000 }).addTo(m)
    } else c.gps.setLatLng(gps.pos)
  }, [pronto, gps, trilhaGps])

  // seguir você
  useEffect(() => {
    const m = map.current
    const lf = L.current
    if (!pronto || !m || !lf || !seguir) return
    m.panTo(alvo(m, lf, centro, m.getZoom()), { animate: true, duration: 0.9, easeLinearity: 0.5 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto, centro, seguir])

  useEffect(() => {
    const m = map.current
    const lf = L.current
    if (!pronto || !m || !lf || !centrar) return
    const z = Math.max(m.getZoom(), 16.75)
    m.setView(alvo(m, lf, centro, z), z, { animate: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto, centrar])

  return (
    <>
      <FiltroTema />
      <div ref={div} className={st.mapa} role="img" aria-label={label} style={{ '--mapa-filtro': `url(#${FILTRO_ID})` } as CSSProperties} />
    </>
  )
}

const FILTRO_ID = 'tb3-mapa-tema'

/**
 * Pinta os tiles do OpenStreetMap com as cores do tema, como no desenho ("ruas = texto misturado no
 * fundo"): o fundo do mapa vira texto 3% no fundo, quadras e prédios 6%, as ruas 12% e os nomes
 * ficam na cor apagada do tema. Lê o canal vermelho do tile (ruas brancas e amarelas ≈ 1, fundo
 * ≈ 0,95, prédios ≈ 0,85, nomes escuros), então funciona em qualquer tema, claro ou escuro.
 */
function FiltroTema() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <filter id={FILTRO_ID} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -8 0 0 0 7.44" result="area" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  30 0 0 0 -28.6" result="rua" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3 0 0 0 1.5" result="letra" />
        <feFlood style={{ floodColor: 'color-mix(in srgb, var(--c-text) 3%, var(--c-bg))' }} result="cBase" />
        <feFlood style={{ floodColor: 'color-mix(in srgb, var(--c-text) 6%, var(--c-bg))' }} result="cArea" />
        <feFlood style={{ floodColor: 'color-mix(in srgb, var(--c-text) 12%, var(--c-bg))' }} result="cRua" />
        <feFlood style={{ floodColor: 'var(--c-mute)', floodOpacity: 0.8 }} result="cLetra" />
        <feComposite in="cArea" in2="area" operator="in" result="a" />
        <feComposite in="cRua" in2="rua" operator="in" result="r" />
        <feComposite in="cLetra" in2="letra" operator="in" result="l" />
        <feMerge result="m">
          <feMergeNode in="cBase" />
          <feMergeNode in="a" />
          <feMergeNode in="r" />
          <feMergeNode in="l" />
        </feMerge>
        <feComposite in="m" in2="SourceAlpha" operator="in" />
      </filter>
    </svg>
  )
}

export default Mapa
