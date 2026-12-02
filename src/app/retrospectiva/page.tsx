'use client'
// CRetro: a retrospectiva do mês em stories. Toque na direita avança, na esquerda volta, segurar pausa
// (setas do teclado e espaço também). As barras do topo mostram o andamento. Compartilhar manda o
// story atual como imagem (o nível do passe não sai na imagem).
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Screen, ScreenSkeleton, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtKm, postToWall } from '@/lib/economy'
import type { DB } from '@/lib/types'
import { baixarImagem, compartilharImagem, prepararImagem } from '@/app/treinar/resumo/_lib/imagem'
import { apelidoGrupo } from '@/app/treinar/cartao/_lib/acoes'
import { deGrupo } from '@/app/treinar/resumo/_lib/treino'
import { dadosRetro, NOME_STORY, retroAjustes, type StoryId } from './_lib/retro'
import { Poster, descreverPoster } from './_components/Poster'
import { ModeloSheet } from './_components/ModeloSheet'
import { deArt } from '@/lib/pessoa'

const DURACAO = 5200
const DURACAO_RESUMO = 9000

export default function RetrospectivaPage() {
  const { db, update, ready } = useDB()
  const toast = useToast()
  const router = useRouter()
  const posterRef = useRef<HTMLElement>(null)
  const [idx, setIdx] = useState(0)
  const [reinicio, setReinicio] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [ocupado, setOcupado] = useState<null | 'postar' | 'salvar'>(null)
  const segurou = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const d = useMemo(() => dadosRetro(db), [db])
  const n = d.stories.length
  const atual = d.stories[Math.min(idx, n - 1)]
  const parado = pausado || sheet || !!ocupado

  const ir = useCallback(
    (passo: number) => {
      setIdx((i) => {
        const j = Math.max(0, Math.min(n - 1, i + passo))
        if (j === i) setReinicio((r) => r + 1) // no 1º story, voltar recomeça
        return j
      })
    },
    [n],
  )
  const fim = useCallback(() => setIdx((i) => Math.min(n - 1, i + 1)), [n])

  useEffect(() => {
    const id = setTimeout(prepararImagem, 1500)
    return () => clearTimeout(id)
  }, [])

  // abre num story específico: /retrospectiva?story=6
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('story')
    const k = q ? Number(q) : NaN
    if (Number.isFinite(k) && k >= 1) setIdx(Math.min(n - 1, k - 1))
  }, [n])

  // teclado: setas e espaço
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sheet) return
      const alvo = e.target as HTMLElement
      if (alvo && /INPUT|TEXTAREA|SELECT/.test(alvo.tagName)) return
      if (e.key === 'ArrowRight') ir(1)
      else if (e.key === 'ArrowLeft') ir(-1)
      else if (e.key === ' ' && alvo?.tagName !== 'BUTTON' && alvo?.tagName !== 'A') {
        e.preventDefault()
        setPausado((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ir, sheet])

  if (!ready) return <ScreenSkeleton header={false} padTop={40} cards={[40, 548, 120]} />

  const aj = retroAjustes(db.settings)
  const zen = db.settings.modoJogo === 'zen'
  const g = d.g ?? S.grupoPrincipal(db) ?? null
  const ap = apelidoGrupo(g)
  const r = d.r
  const anterior = idx > 0 ? d.stories[idx - 1] : null
  const proximo = idx < n - 1 ? d.stories[idx + 1] : null
  const nomeArq = `tb3-retrospectiva-${r.mes}-${atual}.png`

  const segurar = () => {
    segurou.current = false
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      segurou.current = true
      setPausado(true)
    }, 220)
  }
  const soltar = () => {
    if (timer.current) clearTimeout(timer.current)
    if (segurou.current) setPausado(false)
  }
  const tocar = (passo: number) => {
    if (segurou.current) {
      segurou.current = false
      return
    }
    ir(passo)
  }
  const postar = async () => {
    setOcupado('postar')
    const res = await compartilharImagem(posterRef.current, nomeArq, `Meu ${r.mes} no TB3 Move Junto #MoveJunto`)
    setOcupado(null)
    if (res === 'compartilhou') toast('Story postado!')
    else if (res === 'baixou') toast('Imagem baixada: é só postar nos stories pela galeria.')
    else if (res === 'erro') toast('Não deu pra gerar a imagem agora. Tenta de novo?')
  }
  const salvar = async () => {
    setOcupado('salvar')
    const res = await baixarImagem(posterRef.current, nomeArq)
    setOcupado(null)
    toast(res === 'baixou' ? 'Imagem salva no aparelho' : 'Não deu pra salvar a imagem agora. Tenta de novo?')
  }
  const mandar = () => {
    if (!g) {
      router.push(R.grupos)
      return
    }
    const texto = `Meu ${r.mes}: ${r.treinos} ${r.treinos === 1 ? 'treino' : 'treinos'}, ${fmtKm(r.km)} km${r.dupla ? `, ${r.dupla.juntos} com ${r.dupla.person.nome}` : ''}${!zen && r.sequencia?.semanas ? ` e ${r.sequencia.semanas} semanas seguidas ${deGrupo(g.nome.split(' ')[0])}` : ''}. Bora pra mais! #MoveJunto`
    update((dr: DB) => {
      const p = postToWall(dr, g.id, texto)
      if (p) p.foto = '/fotos/hero.jpg'
    })
    toast(`Retrospectiva mandada ${ap.no}`)
    router.push(R.grupo(g.id))
  }

  return (
    <Screen nav={false} padTop={40} style={{ gap: 'calc(var(--c-gap) - 2px)' }} label={d.titulo}>
      {/* brilho do tema atrás do pôster (some nos temas sem brilho) */}
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(220px 260px at 50% 40%, color-mix(in srgb, var(--c-grp) calc(20% * var(--c-glow)), transparent) 0%, transparent 100%), radial-gradient(170px 120px at 78% 72%, color-mix(in srgb, var(--c-fire) calc(16% * var(--c-glow)), transparent) 0%, transparent 100%)' }} />

      {/* barras do story (o relógio fica só nelas: o pôster não redesenha a cada quadro) */}
      <Barras key={`${idx}-${reinicio}`} stories={d.stories} idx={idx} parado={parado || !ready} dur={atual === 'resumo' ? DURACAO_RESUMO : DURACAO} ultimo={idx >= n - 1} onFim={fim} />
      <p className="tb3-sr" aria-live="polite">
        Story {idx + 1} de {n}: {NOME_STORY[atual]}. {parado ? 'Pausado.' : ''}
      </p>

      {/* cabeçalho do story: quem, o quê e fechar */}
      <div className="c-row" style={{ position: 'relative', gap: 10, marginTop: -2 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="c-av me" src={d.eu.foto} alt={`Foto ${deArt(d.eu)} ${d.eu.nome}`} />
        <div className="c-col c-f1" style={{ gap: 1 }}>
          <h1 className="c-bb" style={{ fontSize: 'calc(15px * var(--c-fs))', lineHeight: 1.25 }}>
            {d.titulo}
          </h1>
          <span className="c-xs c-mute">{d.ateTexto}</span>
        </div>
        <button type="button" className="tb3-sr" aria-label={pausado ? 'Continuar os stories' : 'Pausar os stories'} aria-pressed={pausado} onClick={() => setPausado((p) => !p)}>
          {pausado ? (
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5l11 7-11 7z" />
            </svg>
          ) : (
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          )}
        </button>
        <Link className="c-icobtn sm" href={R.inicio} aria-label="Fechar a retrospectiva e voltar pro Início" style={{ background: 'transparent' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </div>

      {/* o pôster do story atual: é o que sai quando posta (menos o nível do passe) */}
      <div style={{ position: 'relative' }}>
        <Poster ref={posterRef} id={atual} d={d} db={db} aj={aj} key={atual} />
        {atual !== 'vazio' && (
          <>
            <button
              type="button"
              aria-label={anterior ? `Voltar pro story anterior: ${NOME_STORY[anterior]}` : 'Recomeçar este story'}
              onPointerDown={segurar}
              onPointerUp={soltar}
              onPointerCancel={soltar}
              onPointerLeave={soltar}
              onContextMenu={(e) => e.preventDefault()}
              onClick={() => tocar(-1)}
              style={{ position: 'absolute', zIndex: 3, left: 0, top: 0, bottom: 0, width: '26%', border: 0, padding: 0, background: 'transparent', cursor: 'pointer', touchAction: 'manipulation', WebkitUserSelect: 'none', userSelect: 'none' }}
            />
            <button
              type="button"
              aria-label={proximo ? `Próximo story: ${NOME_STORY[proximo]}` : 'Último story: a retrospectiva toda já passou'}
              onPointerDown={segurar}
              onPointerUp={soltar}
              onPointerCancel={soltar}
              onPointerLeave={soltar}
              onContextMenu={(e) => e.preventDefault()}
              onClick={() => tocar(1)}
              style={{ position: 'absolute', zIndex: 3, right: 0, top: 0, bottom: 0, width: '74%', border: 0, padding: 0, background: 'transparent', cursor: 'pointer', touchAction: 'manipulation', WebkitUserSelect: 'none', userSelect: 'none' }}
            />
          </>
        )}
      </div>

      {/* compartilhar: a única ação cheia */}
      <div className="c-col c-mta" style={{ gap: 10 }}>
        <button type="button" className="c-btn" onClick={postar} disabled={!!ocupado || atual === 'vazio'} aria-busy={ocupado === 'postar'} aria-label={`Postar nos stories: ${descreverPoster(atual, d, db).slice(0, 120)}`}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" strokeDasharray="4 2.5" />
            <path d="M12 8.5v7M8.5 12h7" />
          </svg>
          {ocupado === 'postar' ? 'Gerando o story…' : 'Postar nos stories'}
        </button>
        <div className="c-g2">
          <button type="button" className="c-btn sec sm" onClick={mandar} disabled={atual === 'vazio'} style={{ padding: '0 10px', gap: 8 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5h16v11H9l-5 4z" />
            </svg>
            Mandar {ap.no}
          </button>
          <button type="button" className="c-btn sec sm" onClick={salvar} disabled={!!ocupado || atual === 'vazio'} aria-busy={ocupado === 'salvar'} style={{ padding: '0 10px', gap: 8 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
            </svg>
            {ocupado === 'salvar' ? 'Salvando…' : 'Salvar imagem'}
          </button>
        </div>
        <div className="c-row c-sb" style={{ gap: 8, margin: '-8px 0 -14px' }}>
          <p className="c-row c-f1 c-xs c-mute" style={{ gap: 6 }}>
            {!zen && (
              <>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                  <path d="M3 3l18 18" />
                  <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
                  <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                </svg>
                O nível do passe não sai no story
              </>
            )}
            {zen && 'Segure o pôster pra pausar'}
          </p>
          <button type="button" className="c-lk" aria-haspopup="dialog" onClick={() => setSheet(true)}>
            Trocar modelo
          </button>
        </div>
      </div>

      <ModeloSheet open={sheet} onClose={() => setSheet(false)} />
    </Screen>
  )
}

/** As barras do topo e o relógio do story atual (pausa segurando, com a folha aberta ou gerando a imagem). */
function Barras({ stories, idx, parado, dur, ultimo, onFim }: { stories: StoryId[]; idx: number; parado: boolean; dur: number; ultimo: boolean; onFim: () => void }) {
  const [prog, setProg] = useState(0)
  const ref = useRef(0)
  useEffect(() => {
    if (parado) return
    let last = performance.now()
    let id = 0
    const tick = (now: number) => {
      const dt = Math.min(100, now - last)
      last = now
      ref.current = Math.min(1, ref.current + dt / dur)
      setProg(ref.current)
      if (ref.current >= 1) {
        if (!ultimo) onFim()
        return
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [parado, dur, ultimo, onFim])
  const n = stories.length
  return (
    <div role="img" aria-label={`Story ${idx + 1} de ${n}: ${NOME_STORY[stories[idx]]}${parado ? ', pausado' : ''}`} style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: 4 }}>
      {stories.map((s, i) => {
        const p = i < idx ? 100 : i === idx ? Math.round(prog * 1000) / 10 : 0
        return <i key={s} style={{ display: 'block', height: 4, borderRadius: 2, background: p >= 100 ? 'var(--c-text)' : p <= 0 ? 'color-mix(in srgb, var(--c-text) 26%, transparent)' : `linear-gradient(90deg, var(--c-text) 0 ${p}%, color-mix(in srgb, var(--c-text) 26%, transparent) ${p}% 100%)` }} />
      })}
    </div>
  )
}
