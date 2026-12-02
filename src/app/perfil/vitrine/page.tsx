'use client'
// CVitrine · /perfil/vitrine — editar o que o grupo vê: capa, moldura (só as ganhas; Premium alcançada com
// cadeado), 3 figurinhas em destaque, título, bio, os 3 números, o que mais entra e quem vê.
// Modo edição: Cancelar · Salvar, o contador Desfazer e "Voltar ao padrão". Salvar grava em people e settings.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Screen, ScreenSkeleton, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { levelForXP, temPremium } from '@/lib/economy'
import type { FrameItem, Sticker, VitrineNumero } from '@/lib/types'
import { Figurinha } from '../_components/Figurinha'
import { Moldura } from '../_components/Moldura'
import { VitrinePreview } from '../_components/VitrinePreview'
import { Grudada } from '../_components/Grudada'
import { AlbumSheet } from '../_components/Folhas'
import { CAPAS, amigosNoApp, partesDist, vitrineDe, juntar, nomeDaCapa, quemVeMeusGrupos, rascunhoDe, vitrinePadrao, type VitrineRascunho } from '../_lib/perfil'
import { fotoDeCapa } from '@/lib/foto'

const fs = (px: number): CSSProperties => ({ fontSize: `calc(${px}px * var(--c-dz) * var(--c-fs))` })
const Check = ({ s = 12, w = 3.6 }: { s?: number; w?: number }) => (
  <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const Cadeado = ({ s = 11 }: { s?: number }) => (
  <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)
const Ponto = ({ style }: { style?: CSSProperties }) => <span className="c-custom dot" aria-hidden="true" style={{ position: 'absolute', width: 9, height: 9, ...style }} />

const NUMS: VitrineNumero[] = ['treinos', 'emGrupo', 'sozinho', 'pctGalera', 'nivelPasse', 'kmMes']

export default function Vitrine() {
  const { db, update, ready } = useDB()
  const router = useRouter()
  const toast = useToast()
  const modo = useModoJogo()
  const [r, setR] = useState<VitrineRascunho | null>(null)
  const [hist, setHist] = useState<VitrineRascunho[]>([])
  const [tela, setTela] = useState(false)
  const [album, setAlbum] = useState(false)
  const [todas, setTodas] = useState(false)
  const [premiumVer, setPremiumVer] = useState<FrameItem | null>(null)
  const [aviso, setAviso] = useState<'' | 'figs' | 'nums'>('')
  const foto = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const [origemCapa, setOrigemCapa] = useState(false)
  const [lendoCapa, setLendoCapa] = useState(false)
  const bioSnap = useRef<VitrineRascunho | null>(null)
  const previa = useRef<HTMLElement>(null)

  useEffect(() => {
    if (ready && !r) setR(rascunhoDe(S.me(db)))
  }, [ready, r, db])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  if (!ready || !r) return <ScreenSkeleton nav={false} header="interna" />

  const me = S.me(db)
  const base = rascunhoDe(me)
  const nivel = levelForXP(me.xp)
  const premium = !!temPremium(db)
  const v = vitrineDe(db)

  const mudar = (fn: (x: VitrineRascunho) => VitrineRascunho) => {
    setHist((h) => [...h, r])
    setR(fn(r))
  }
  const desfazer = () => {
    if (!hist.length) return
    setR(hist[hist.length - 1])
    setHist((h) => h.slice(0, -1))
  }
  const padrao = () => mudar(() => vitrinePadrao(db, me))
  const salvar = () => {
    const fim = { ...r, bio: r.bio.trim().slice(0, 60) }
    update((d) => {
      const p = d.people.find((x) => x.id === d.meId)
      if (!p) return
      p.capa = fim.capa
      p.moldura = fim.moldura
      p.titulo = fim.titulo
      p.figurinhasDestaque = fim.figurinhasDestaque.slice(0, 3)
      p.numerosVitrine = fim.numerosVitrine.slice(0, 3)
      p.vitrineExtras = { ...fim.vitrineExtras }
      p.quemVeVitrine = fim.quemVeVitrine
      p.bio = fim.bio
      d.settings.vitrineEditadaEm = d.clock
    })
    toast('Vitrine salva. É assim que o grupo vê.')
    router.push(R.perfil)
  }

  // ─── capa
  const capas = [...CAPAS.map((c) => c.src), ...(CAPAS.some((c) => c.src === r.capa) ? [] : [r.capa]), ...(CAPAS.some((c) => c.src === base.capa) || base.capa === r.capa ? [] : [base.capa])]
  async function escolherFoto(f: File | undefined) {
    if (!f) return
    setLendoCapa(true)
    try {
      const url = await fotoDeCapa(f)
      mudar((x) => ({ ...x, capa: url }))
    } catch {
      toast('Não deu pra usar essa foto. Tenta outra.')
    } finally {
      setLendoCapa(false)
    }
  }
  // a capa vem do celular ou da câmera, como a foto do perfil (Ajustes > Editar perfil)
  const abrirOrigem = (qual: 'celular' | 'camera') => {
    setOrigemCapa(false)
    ;(qual === 'camera' ? camera : foto).current?.click()
  }

  // ─── molduras: só as ganhas; as Premium já alcançadas aparecem com cadeado (sem Premium)
  // no Zen (sem jogo) só aparecem as que já são suas, sem as prévias do Premium
  const molduras = db.frames.filter((f) => db.inventory.molduras.includes(f.id) || (modo.passe && !db.settings.ocultarPreviasPremium && f.origem === 'premium' && f.nivel !== null && nivel >= f.nivel))
  const travadas = molduras.filter((f) => !db.inventory.molduras.includes(f.id))
  const subMoldura = (f: FrameItem) => (f.origem === 'gratis' ? 'Grátis' : f.origem === 'premium' ? 'Premium' : modo.completo && f.nivel ? `Nível ${f.nivel}` : modo.passe ? 'Do passe' : 'Sua')

  // ─── figurinhas
  const minhas = new Set(db.userStickers.filter((u) => u.personId === db.meId).map((u) => u.stickerId))
  const al = S.album(db)
  const ganhas = db.stickers.filter((s) => minhas.has(s.id))
  const escolhidas = r.figurinhasDestaque.map((id) => S.figurinha(db, id)).filter(Boolean) as Sticker[]
  const outras = ganhas.filter((s) => !r.figurinhasDestaque.includes(s.id)).sort((a, b) => (a.album === b.album ? b.numero - a.numero : a.album === 'T1' ? -1 : 1))
  const visiveis = todas ? outras : outras.slice(0, 4)
  const proxima = al.proxima
  const tocarFig = (s: Sticker) => {
    if (r.figurinhasDestaque.includes(s.id)) mudar((x) => ({ ...x, figurinhasDestaque: x.figurinhasDestaque.filter((i) => i !== s.id) }))
    else if (r.figurinhasDestaque.length >= 3) setAviso('figs')
    else mudar((x) => ({ ...x, figurinhasDestaque: [...x.figurinhasDestaque, s.id] }))
  }

  // ─── títulos
  const titulos = db.titles.filter((t) => db.inventory.titulos.includes(t.id))
  const proxTitulo = db.titles.filter((t) => t.origem === 'passe' && t.nivel !== null && !db.inventory.titulos.includes(t.id) && t.nivel > nivel).sort((a, b) => (a.nivel ?? 0) - (b.nivel ?? 0))[0]

  // ─── números
  const opcoesNum = NUMS.filter((n) => n !== 'nivelPasse' || modo.completo)
  const nums = r.numerosVitrine.filter((n) => opcoesNum.includes(n))
  const tocarNum = (n: VitrineNumero) => {
    if (r.numerosVitrine.includes(n)) mudar((x) => ({ ...x, numerosVitrine: x.numerosVitrine.filter((i) => i !== n) }))
    else if (nums.length >= 3) setAviso('nums')
    else mudar((x) => ({ ...x, numerosVitrine: [...x.numerosVitrine.filter((i) => opcoesNum.includes(i)), n] }))
  }

  // ─── quem vê
  const veem = r.quemVeVitrine === 'grupos' ? quemVeMeusGrupos(db) : r.quemVeVitrine === 'link' ? amigosNoApp(db).slice(0, 3) : []
  const mudou = {
    capa: r.capa !== base.capa,
    moldura: r.moldura !== base.moldura,
    titulo: r.titulo !== base.titulo,
    bio: r.bio !== base.bio,
    quem: r.quemVeVitrine !== base.quemVeVitrine,
  }

  return (
    <Screen nav={false} padTop={52}>
      {/* barra de edição: Cancelar · título · Salvar (o único botão cheio da tela) */}
      <div className="c-editbar">
        <div className="c-row c-sb" style={{ gap: 12 }}>
          <Link className="c-cancel" href={R.perfil}>
            Cancelar
          </Link>
          <h1 className="c-d c-h2" style={{ flex: 1, textAlign: 'center' }}>
            Editar vitrine
          </h1>
          <button type="button" className="c-btn sm" style={{ padding: '0 18px' }} onClick={salvar}>
            Salvar
          </button>
        </div>
      </div>

      {/* desfazer: um caminho só (o contador) + voltar ao padrão */}
      <div className="c-row c-sb" style={{ marginTop: 2 }}>
        <button type="button" className="c-undo" disabled={!hist.length} onClick={desfazer} aria-label={hist.length ? `Desfazer a última mudança. ${hist.length} ${hist.length === 1 ? 'mudança' : 'mudanças'} até agora` : 'Nada pra desfazer ainda'}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
          </svg>
          Desfazer{hist.length ? <b>{hist.length}</b> : null}
        </button>
        <button type="button" className="c-lk" aria-label="Voltar a vitrine ao padrão. Figurinhas, molduras e títulos ganhos continuam guardados" style={{ color: 'var(--c-text)', gap: 6 }} onClick={padrao}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          Voltar ao padrão
        </button>
      </div>
      <p className="c-row c-sm c-mute" style={{ marginTop: -8, gap: 8 }}>
        <span className="c-custom dot" role="img" aria-label="Marca de mudança" />A bolinha marca o que você mudou agora.
      </p>

      {/* prévia ao vivo: assim o grupo vê. O único cartão em destaque */}
      <section ref={previa} className="c-card hi ph" aria-label="Prévia ao vivo: assim o grupo vê o seu perfil">
        <VitrinePreview
          r={r}
          topo={
            <div className="c-row c-sb" style={{ position: 'absolute', top: 6, left: 12, right: 6 }}>
              <span className="c-tag ov">
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                {r.quemVeVitrine === 'eu' ? 'Só você vê' : r.quemVeVitrine === 'link' ? 'Assim quem tem o link vê' : 'Assim o grupo vê'}
              </span>
              <button type="button" aria-label="Ver a vitrine em tela cheia" onClick={() => setTela(true)} style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: 0, background: 'rgba(5,13,18,.62)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
              </button>
            </div>
          }
        />
      </section>

      {/* no app a prévia gruda no topo enquanto rola: quando a grande sai da tela, fica esta faixa (com o Salvar) */}
      <Grudada alvo={previa}>
        <div className="c-card hi" role="group" aria-label="Prévia ao vivo da vitrine" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: '8px 8px 8px 10px' }}>
          <Moldura id={r.moldura} foto={me.foto} size={48} anel={3} aroW={2} />
          <span className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
            <span className="c-row" style={{ gap: 6, minWidth: 0 }}>
              <b className="c-d c-h3" style={{ lineHeight: 1 }}>
                {me.nome}
              </b>
              {modo.passe && r.titulo ? (
                <span className="c-xs c-mute" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {db.titles.find((t) => t.id === r.titulo)?.nome}
                </span>
              ) : null}
            </span>
            <span className="c-row c-xs c-mute" style={{ gap: 6 }}>
              {modo.passe
                ? escolhidas.map((s) => <Figurinha key={s.id} s={s} lado={22} flat etiqueta={null} iconSize={13} style={{ borderWidth: 1.5, borderRadius: 7 }} />)
                : null}
              {r.quemVeVitrine === 'eu' ? 'Só você vê' : r.quemVeVitrine === 'link' ? 'Quem tem o link vê' : 'Assim o grupo vê'}
            </span>
          </span>
          <button type="button" className="c-btn sm" style={{ padding: '0 16px', flex: 'none' }} onClick={salvar}>
            Salvar
          </button>
        </div>
      </Grudada>

      {/* capa (fotos) e moldura da foto (ganhas no passe; Premium alcançado com cadeado) */}
      <div className="c-sec">
        <h2 className="c-st">Capa e moldura</h2>
        {modo.passe ? (
          <Link className="c-lk" href={R.passe} aria-label="Como ganhar molduras no passe">
            Como ganhar
          </Link>
        ) : null}
      </div>
      <div role="radiogroup" aria-label="Capa do perfil" style={{ display: 'grid', gridTemplateColumns: `repeat(${capas.length + 1}, minmax(0, 1fr))`, gap: capas.length > 5 ? 6 : 8, marginTop: 4 }}>
        {capas.map((src) => {
          const on = r.capa === src
          const c = CAPAS.find((x) => x.src === src)
          return (
            <button
              key={src.slice(0, 80)}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`Capa: ${nomeDaCapa(src).nome}${on ? '. Em uso' : ''}`}
              onClick={() => !on && mudar((x) => ({ ...x, capa: src }))}
              style={{ position: 'relative', aspectRatio: '1', padding: 0, border: 0, borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', cursor: 'pointer', ...(on ? { boxShadow: '0 0 0 2px var(--c-bg), 0 0 0 4px var(--c-sel)' } : null) }}
            >
              <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: c?.pos ?? '50% 45%', borderRadius: 'var(--c-r2)', display: 'block' }} />
              {on ? (
                <span className="c-ck on" aria-hidden="true" style={{ position: 'absolute', top: -7, right: -7, border: '2px solid var(--c-bg)', width: 24, height: 24 }}>
                  <Check />
                </span>
              ) : null}
              {on && mudou.capa ? <Ponto style={{ left: 4, top: 4 }} /> : null}
            </button>
          )
        })}
        <button
          type="button"
          aria-label="Capa: usar uma foto do celular ou da câmera"
          aria-haspopup="dialog"
          aria-busy={lendoCapa}
          onClick={() => setOrigemCapa(true)}
          style={{ aspectRatio: '1', padding: 0, borderRadius: 'var(--c-r2)', border: '1.5px dashed var(--c-line2)', background: 'transparent', color: 'var(--c-text)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 }}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="M21 16l-5-5-8 8" />
          </svg>
          <span className="c-xs c-b" style={{ lineHeight: 'normal' }}>
            Fotos
          </span>
        </button>
        <input
          ref={foto}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void escolherFoto(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            void escolherFoto(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>

      <div className="c-g4" role="radiogroup" aria-label="Moldura da foto" style={{ gap: '6px 8px', marginTop: 0 }}>
        {molduras.map((f) => {
          const travada = travadas.includes(f)
          const on = !travada && (r.moldura ?? 'simples') === f.id
          if (travada)
            return (
              <button
                key={f.id}
                type="button"
                className="c-opt col"
                role="radio"
                aria-checked={false}
                aria-label={`Moldura ${f.nome}${f.animada ? ', animada' : ''}, alcançada no nível ${f.nivel}. ${premium ? 'Abra no passe pra usar' : 'Disponível no Premium'}. Toque pra ver como fica`}
                onClick={() => setPremiumVer(f)}
                style={{ padding: '6px 2px 5px', gap: 2, minHeight: 0, borderStyle: 'dashed' }}
              >
                <Moldura id={f.id} foto={me.foto} size={44} anel={3} aroW={2}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="var(--c-text)" style={{ position: 'absolute', left: -5, top: -4 }}>
                    <path d="M12 1.5l2.4 7.1 7.1 2.4-7.1 2.4L12 20.5l-2.4-7.1L2.5 11l7.1-2.4z" />
                  </svg>
                  <span aria-hidden="true" style={{ position: 'absolute', right: -5, bottom: -3, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-inv)', color: 'var(--c-inv-text)', border: '2px solid var(--c-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Cadeado s={10} />
                  </span>
                </Moldura>
                <span className="c-xs c-b" style={{ marginTop: 2, lineHeight: 1.15 }}>
                  {f.nome}
                </span>
                <span className="c-xs c-mute">Premium</span>
              </button>
            )
          return (
            <button
              key={f.id}
              type="button"
              className={`c-opt col${on ? ' on' : ''}`}
              role="radio"
              aria-checked={on}
              aria-label={`Moldura ${f.nome}, ${f.origem === 'gratis' ? 'grátis' : `ganha ${f.nivel ? `no nível ${f.nivel} ` : ''}${f.origem === 'premium' ? 'no Premium' : 'do passe'}`}${on ? (mudou.moldura ? '. Escolhida agora' : '. Em uso') : ''}`}
              onClick={() => !on && mudar((x) => ({ ...x, moldura: f.id }))}
              style={{ position: 'relative', padding: on ? '8px 2px 7px' : '6px 2px 5px', gap: on ? 3 : 2, minHeight: 0 }}
            >
              {on ? (
                <span className="c-ck" aria-hidden="true" style={{ position: 'absolute', top: -8, right: -8, width: 24, height: 24, border: '2px solid var(--c-bg)' }}>
                  <Check />
                </span>
              ) : null}
              <Moldura id={f.id} foto={me.foto} size={44} anel={3} aroW={2} />
              {on && mudou.moldura ? <Ponto style={{ top: 7, left: 7 }} /> : null}
              <span className="c-xs c-b" style={{ marginTop: 2, ...(on ? { color: 'var(--c-text)' } : null) }}>
                {f.nome}
              </span>
              <span className={`c-xs${on ? '' : ' c-mute'}`} style={on ? { color: 'var(--c-text)' } : undefined}>
                {subMoldura(f)}
              </span>
            </button>
          )
        })}
        {travadas.length ? (
          <div className="c-col" style={{ gridColumn: 'span 2', justifyContent: 'center', alignItems: 'flex-start', gap: 6, padding: '4px 2px 4px 6px' }}>
            <span className="c-tag lock">
              <Cadeado />
              Alcançadas
            </span>
            <p className="c-xs c-mute" style={{ lineHeight: 1.35 }}>
              {premium ? 'Já são suas no Premium. Abra no passe pra usar aqui.' : 'Já chegou nos níveis delas, na trilha Premium do passe. Toque numa pra ver como fica.'}
            </p>
          </div>
        ) : null}
      </div>

      {/* 3 figurinhas em destaque do Álbum da Temporada: a ordem é a do toque. Some no Zen */}
      {modo.passe ? (
        <>
          <div className="c-sec">
            <h2 className="c-st">Figurinhas em destaque</h2>
            <button type="button" className="c-lk" aria-expanded={album} aria-label={`Ver o álbum inteiro: ${al.ganhas} de ${al.total} figurinhas`} onClick={() => setAlbum(true)}>
              Álbum {al.ganhas}/{al.total}
            </button>
          </div>
          <section className="c-card" aria-label="Escolha 3 figurinhas do álbum. Aparecem na ordem do toque" style={{ padding: '2px 14px 8px', gap: 4 }}>
            <div data-bleed="" style={{ margin: '0 -14px', padding: '10px 14px 2px', overflowX: 'auto' }}>
              <div className="c-row" style={{ gap: 6, width: 'max-content', alignItems: 'flex-start' }}>
                {escolhidas.map((s, i) => {
                  const nova = base.figurinhasDestaque[i] !== s.id
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed="true"
                      aria-label={`${s.nome}, figurinha ${s.numero} do álbum, ${i + 1}ª da vitrine.${nova ? ' Mudou agora.' : ''} Toque pra tirar`}
                      onClick={() => tocarFig(s)}
                      style={{ position: 'relative', width: 70, minHeight: 44, border: 0, background: 'none', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: 'var(--c-text)' }}
                    >
                      <Figurinha s={s} sm flat />
                      <span className="c-ck on" aria-hidden="true" style={{ position: 'absolute', top: -7, right: 0, width: 22, height: 22, border: '2px solid var(--c-card)', font: '700 calc(11px * var(--c-fs))/1 var(--c-font)' }}>
                        {i + 1}
                      </span>
                      {nova ? <Ponto style={{ top: -3, left: 3, width: 10, height: 10 }} /> : null}
                      <span className="c-xs c-b" style={{ lineHeight: 1.2, textAlign: 'center' }}>
                        {s.nome.replace(' T1', '')}
                      </span>
                    </button>
                  )
                })}
                {proxima ? (
                  <div role="img" aria-label={`${proxima.nome}, figurinha ${proxima.numero} do álbum, ainda não ganha${modo.completo ? `: sai no nível ${proxima.nivel} do passe` : ''}`} style={{ width: 74, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, paddingLeft: 4, borderLeft: 'var(--c-bw) dashed var(--c-line2)' }}>
                    <Figurinha s={proxima} sm estado="logo" />
                    <span className="c-xs c-b" aria-hidden="true" style={{ lineHeight: 1.2, textAlign: 'center' }}>
                      {proxima.nome}
                    </span>
                    <span className="c-xs c-mute" aria-hidden="true" style={{ marginTop: -4 }}>
                      {modo.completo ? `sai no ${proxima.nivel}` : 'vem no passe'}
                    </span>
                  </div>
                ) : null}
                {visiveis.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed="false"
                    aria-label={`${s.nome}, figurinha ${s.numero} do ${s.album === 'ouro' ? 'Álbum Ouro' : 'álbum'}`}
                    onClick={() => tocarFig(s)}
                    style={{ position: 'relative', width: 70, minHeight: 44, border: 0, background: 'none', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: 'var(--c-text)' }}
                  >
                    <Figurinha s={s} sm flat />
                    <span className="c-ck" aria-hidden="true" style={{ position: 'absolute', top: -7, right: 0, width: 22, height: 22, background: 'var(--c-card)' }} />
                    <span className="c-xs c-mute" style={{ lineHeight: 1.2, textAlign: 'center' }}>
                      {s.nome.replace(' T1', '')}
                    </span>
                  </button>
                ))}
                {outras.length > 4 ? (
                  <button
                    type="button"
                    aria-expanded={todas}
                    aria-label={todas ? 'Mostrar menos figurinhas' : `Ver as outras ${outras.length - 4} figurinhas que você já tem`}
                    onClick={() => setTodas((t) => !t)}
                    style={{ width: 70, height: 56, border: '1.5px dashed var(--c-line2)', borderRadius: 16, background: 'transparent', color: 'var(--c-sel-t)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, font: '700 calc(13px * var(--c-fs))/1.1 var(--c-font)' }}
                  >
                    {todas ? 'Menos' : `+${outras.length - 4}`}
                    <span className="c-xs c-mute" style={{ fontWeight: 500 }}>
                      {todas ? 'recolher' : 'no álbum'}
                    </span>
                  </button>
                ) : null}
              </div>
            </div>
            {aviso === 'figs' || escolhidas.length < 3 ? (
              <p className="c-xs c-mute" aria-live="polite">
                {aviso === 'figs' ? (
                  <b style={{ color: 'var(--c-text)' }}>Já são 3. Toque numa marcada pra tirar e escolher outra.</b>
                ) : outras.length ? (
                  `Escolha mais ${Math.min(3 - escolhidas.length, outras.length)}. Aparecem na ordem do toque.`
                ) : (
                  `${ganhas.length === 1 ? 'Por enquanto é a sua única' : `Você tem ${ganhas.length}`}. As próximas vêm no passe, treinando junto.`
                )}
              </p>
            ) : null}
          </section>
        </>
      ) : null}

      {/* título (ganhos no passe) e bio. A patente aparece só pelo nome, sempre */}
      <div className="c-sec">
        <h2 className="c-st">{modo.passe ? 'Título e bio' : 'Bio'}</h2>
        {modo.passe ? <span className="c-xs c-mute">Títulos saem no passe</span> : null}
      </div>
      <section className="c-card" aria-label={modo.passe ? 'Título e bio' : 'Bio'} style={{ padding: '10px 14px 12px', gap: 7 }}>
        {modo.passe ? (
          <>
            <div data-bleed="" style={{ margin: '0 -14px', padding: '0 14px 2px', overflowX: 'auto' }}>
              <div className="c-row" role="radiogroup" aria-label={`Título do lado do nome. ${titulos.length} ganhos no passe`} style={{ gap: 6, width: 'max-content', alignItems: 'stretch' }}>
                {titulos.map((t) => {
                  const on = r.titulo === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`c-opt col${on ? ' on' : ''}`}
                      role="radio"
                      aria-checked={on}
                      aria-label={`${t.nome}, ganho ${t.nivel && modo.completo ? `no nível ${t.nivel} ` : ''}${t.origem === 'premium' ? 'no Premium' : 'do passe'}${on ? (mudou.titulo ? '. Escolhido agora' : '. Em uso') : ''}`}
                      onClick={() => !on && mudar((x) => ({ ...x, titulo: t.id }))}
                      style={{ position: 'relative', width: 96, flex: 'none', minHeight: 56, padding: '6px 4px', gap: 2 }}
                    >
                      {on && mudou.titulo ? <Ponto style={{ top: 5, left: 5 }} /> : null}
                      <span className="c-xs c-b" style={{ lineHeight: 1.15, ...(on ? { color: 'var(--c-text)' } : null) }}>
                        {t.nome}
                      </span>
                      {modo.completo && t.nivel ? (
                        <span className={`c-xs${on ? '' : ' c-mute'}`} style={on ? { color: 'var(--c-text)' } : undefined}>
                          Nível {t.nivel}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
                <button
                  type="button"
                  className={`c-opt col${r.titulo === null ? ' on' : ''}`}
                  role="radio"
                  aria-checked={r.titulo === null}
                  onClick={() => r.titulo !== null && mudar((x) => ({ ...x, titulo: null }))}
                  style={{ position: 'relative', width: 96, flex: 'none', minHeight: 56, padding: '6px 4px', gap: 2 }}
                >
                  {r.titulo === null && mudou.titulo ? <Ponto style={{ top: 5, left: 5 }} /> : null}
                  <span className="c-xs c-b" style={{ lineHeight: 1.15, ...(r.titulo === null ? { color: 'var(--c-text)' } : null) }}>
                    Sem título
                  </span>
                </button>
                {proxTitulo ? (
                  <div role="img" aria-label={`Título ${proxTitulo.nome}, ainda não ganho${modo.completo ? `: sai no nível ${proxTitulo.nivel} do passe` : ''}`} className="c-opt col" style={{ width: 96, flex: 'none', minHeight: 56, padding: '6px 4px', gap: 2, borderStyle: 'dashed', background: 'transparent', cursor: 'default' }}>
                    <span className="c-row c-xs c-b" style={{ lineHeight: 1.15, gap: 4, color: 'var(--c-mute)' }}>
                      <Cadeado />
                      {proxTitulo.nome}
                    </span>
                    <span className="c-xs c-mute">{modo.completo ? `sai no ${proxTitulo.nivel}` : 'vem no passe'}</span>
                  </div>
                ) : null}
              </div>
            </div>
            <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start' }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
                <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
                <path d="M9 10.5l3 2 3-2M9 14.5l3 2 3-2" />
              </svg>
              <span>
                Sua patente, <b style={{ color: 'var(--c-text)' }}>{v.patente}</b>, sempre aparece.
              </span>
            </p>
          </>
        ) : null}
        <div className="c-field">
          <div className="c-row c-sb">
            <label className="c-lbl c-row" htmlFor="vit-bio" style={{ gap: 6 }}>
              Bio curta{mudou.bio ? <span className="c-custom dot" aria-label="mudou agora" style={{ width: 9, height: 9 }} /> : null}
            </label>
            <span className="c-xs c-mute c-tn">{r.bio.length} de 60</span>
          </div>
          <input
            className="c-in"
            id="vit-bio"
            type="text"
            maxLength={60}
            value={r.bio}
            placeholder="Uma frase sua. Ex.: treino cedo pra ver o sol"
            onFocus={() => {
              bioSnap.current = r
            }}
            onChange={(e) => {
              if (bioSnap.current) {
                const antes = bioSnap.current
                bioSnap.current = null
                setHist((h) => [...h, antes])
              }
              setR({ ...r, bio: e.target.value.slice(0, 60) })
            }}
          />
        </div>
      </section>

      {/* quais números aparecem (3) e o que mais entra */}
      <div className="c-sec">
        <h2 className="c-st">Números na vitrine</h2>
        <span className="c-tag">{nums.length} de 3</span>
      </div>
      <div className="c-g3" role="group" aria-label="Escolha 3 números. Desmarque um pra trocar" style={{ gap: 8 }}>
        {opcoesNum.map((n) => {
          const on = r.numerosVitrine.includes(n)
          const x = v.todos[n]
          const mudouN = on !== base.numerosVitrine.includes(n)
          return (
            <button
              key={n}
              type="button"
              className={`c-opt col${on ? ' on' : ''}`}
              aria-pressed={on}
              aria-label={`${x.valor} ${x.label}, ${on ? 'aparece' : 'escondido'}`}
              onClick={() => tocarNum(n)}
              style={{ position: 'relative', gap: 2, minHeight: 52 }}
            >
              <span className="c-ck" aria-hidden="true" style={{ position: 'absolute', top: 6, right: 6, width: 18, height: 18 }}>
                {on ? <Check s={10} w={4} /> : null}
              </span>
              {mudouN ? <Ponto style={{ top: 6, left: 6 }} /> : null}
              <span className="c-num" style={{ ...fs(28), color: 'var(--c-text)' }}>
                {n === 'kmMes' ? (
                  <>
                    {x.valor}
                    <span style={{ fontSize: '.5em' }}> {partesDist(x.label).un}</span>
                  </>
                ) : (
                  x.valor
                )}
              </span>
              <span className={`c-xs${on ? '' : ' c-mute'}`} style={on ? { color: 'var(--c-text)' } : undefined}>
                {n === 'kmMes' ? partesDist(x.label).resto : x.label}
              </span>
            </button>
          )
        })}
      </div>
      {aviso === 'nums' ? (
        <p className="c-xs c-b" aria-live="polite" style={{ marginTop: -4 }}>
          Já são 3. Desmarque um pra trocar.
        </p>
      ) : null}
      <div className="c-g3" role="group" aria-label="Também na vitrine" style={{ gap: 8 }}>
        {(
          [
            ['cidade', 'Cidade'],
            ['ultimosTreinos', 'Últimos treinos'],
            ['metaSemana', 'Meta da semana'],
          ] as const
        ).map(([k, nome]) => {
          const on = r.vitrineExtras[k]
          return (
            <button
              key={k}
              type="button"
              className={`c-opt${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => mudar((x) => ({ ...x, vitrineExtras: { ...x.vitrineExtras, [k]: !on } }))}
              style={{ position: 'relative', justifyContent: 'flex-start', textAlign: 'left', padding: '0 8px', gap: 7, minHeight: 46 }}
            >
              <span className="c-ck" aria-hidden="true" style={{ width: 18, height: 18 }}>
                {on ? <Check s={10} w={4} /> : null}
              </span>
              {on !== base.vitrineExtras[k] ? <Ponto style={{ top: 4, right: 6 }} /> : null}
              <span className="c-xs c-b" style={{ lineHeight: 1.2, ...(on ? { color: 'var(--c-text)' } : null) }}>
                {nome}
              </span>
            </button>
          )
        })}
      </div>

      {/* quem vê */}
      <div className="c-sec">
        <h2 className="c-st">Quem vê</h2>
        <Link className="c-lk" href={R.config}>
          Privacidade
        </Link>
      </div>
      <div className="c-seg" role="radiogroup" aria-label="Quem vê a sua vitrine">
        {(
          [
            ['grupos', 'Seus grupos'],
            ['link', 'Quem tem o link'],
            ['eu', 'Só você'],
          ] as const
        ).map(([k, nome]) => (
          <button key={k} type="button" className={r.quemVeVitrine === k ? 'on' : undefined} role="radio" aria-checked={r.quemVeVitrine === k} onClick={() => r.quemVeVitrine !== k && mudar((x) => ({ ...x, quemVeVitrine: k }))}>
            {nome}
          </button>
        ))}
      </div>
      <div className="c-row" style={{ gap: 10, marginTop: -2, alignItems: 'flex-start' }}>
        {veem.length ? (
          <div className="c-stk" aria-hidden="true" style={{ marginTop: 1 }}>
            {veem.slice(0, 3).map((p) => (
              <img key={p.id} className="c-av xs g" src={p.foto} alt="" />
            ))}
          </div>
        ) : null}
        <p className="c-xs c-mute c-f1">
          {r.quemVeVitrine === 'grupos'
            ? veem.length
              ? `${juntar(veem.length > 3 ? [...veem.slice(0, 3).map((p) => p.nome), `mais ${veem.length - 3}`] : veem.map((p) => p.nome))} ${veem.length === 1 ? 'vê' : 'veem'}. Sem localização.`
              : 'Quando você entrar num grupo, a galera de lá vê. Sem localização.'
            : r.quemVeVitrine === 'link'
              ? 'Seus grupos e quem tiver o link do perfil veem. Sem localização.'
              : 'Ninguém mais vê: a vitrine fica só pra você.'}
          {mudou.quem ? ' (mudou agora)' : ''}
        </p>
      </div>

      <Sheet open={origemCapa} onClose={() => setOrigemCapa(false)} eyebrow="Capa do perfil" title="Usar uma foto">
        <div className="c-col" style={{ gap: 10 }}>
          <p className="c-sm c-mute">A gente deixa a foto leve (até 1080 px de largura) pra caber no seu perfil.</p>
          <div className="c-g2" style={{ gap: 8 }}>
            <button type="button" className="c-btn sec in" onClick={() => abrirOrigem('celular')}>
              Do celular
            </button>
            <button type="button" className="c-btn sec in" onClick={() => abrirOrigem('camera')}>
              Câmera
            </button>
          </div>
        </div>
      </Sheet>
      <Sheet open={tela} onClose={() => setTela(false)} eyebrow={r.quemVeVitrine === 'eu' ? 'Só você vê' : 'Assim o grupo vê'} title="Sua vitrine" footer={<button type="button" className="c-btn sec in" onClick={() => setTela(false)}>Voltar a editar</button>}>
        <section className="c-card hi ph" aria-label="Vitrine em tela cheia" style={{ padding: 0 }}>
          <VitrinePreview r={r} grande />
        </section>
      </Sheet>
      <AlbumSheet open={album} onClose={() => setAlbum(false)} />
      <Sheet
        open={!!premiumVer}
        onClose={() => setPremiumVer(null)}
        eyebrow={premiumVer ? `Trilha Premium · nível ${premiumVer.nivel}` : ''}
        title={premiumVer ? `Moldura ${premiumVer.nome}` : ''}
        footer={
          <div className="c-g2" style={{ gap: 8 }}>
            <button type="button" className="c-btn sec in" onClick={() => setPremiumVer(null)}>
              Fechar
            </button>
            <Link className="c-btn sec in" href={premium ? R.passeAbrir : R.passe}>
              {premium ? 'Abrir no passe' : 'Ver no passe'}
            </Link>
          </div>
        }
      >
        {premiumVer ? (
          <div className="c-col c-ctr" style={{ gap: 12, textAlign: 'center' }}>
            <Moldura id={premiumVer.id} foto={me.foto} size={132} anel={8} aroW={4} alt={`Como fica a sua foto com a moldura ${premiumVer.nome}`} />
            <span className="c-tag lock">
              <Cadeado />
              Alcançada{modo.completo ? ` no nível ${premiumVer.nivel}` : ''}
            </span>
            <p className="c-sm">{premium ? 'Ela já é sua no Premium. Abra o prêmio no passe e ela aparece aqui pra escolher.' : `Você já chegou no nível dela. Ela faz parte da trilha Premium do passe${premiumVer.animada ? ' e é animada' : ''}.`}</p>
            <p className="c-xs c-mute">As molduras grátis que você ganhou continuam todas aqui.</p>
          </div>
        ) : null}
      </Sheet>
    </Screen>
  )
}
