'use client'
// Trecho da trilha do passe em volta do nível atual (CJogo): grátis em cima, régua no meio, Premium embaixo.
// Cada casa leva ao detalhe do nível. Respeita o modo (no Leve, sem números) e o "Ocultar prévias Premium".
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import type { DB, Reward } from '@/lib/types'
import { Icon } from '@/components'
import { AppIcon } from '../../temas/_components/AppIcon'

const casa: CSSProperties = { height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', textDecoration: 'none', color: 'inherit', minWidth: 0 }
const selo = (bg: string, fg: string): CSSProperties => ({ position: 'absolute', right: 3, bottom: 3, width: 15, height: 15, borderRadius: '50%', background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 })

const CheckP = () => (
  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const CadP = () => (
  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

function Glifo({ db, r }: { db: DB; r: Reward }): ReactNode {
  const ref = r.refs[0] ?? ''
  const fig = r.refs.find((x) => /^[fo]\d\d$/.test(x))
  if (fig) {
    const st = db.stickers.find((x) => x.id === fig)
    const f = (
      <span className="c-fig g flat" style={{ width: 26, height: 26, borderWidth: 2, borderRadius: 8, padding: 0, gap: 0, boxShadow: 'none' }}>
        <span className="c-num" style={{ fontSize: 12 }}>
          {st?.numero ?? ''}
        </span>
      </span>
    )
    return r.tipo === 'figurinha-ouro' ? (
      <span className="c-scope t-brasa a-laranja" style={{ background: 'none', display: 'flex' }}>
        {f}
      </span>
    ) : (
      f
    )
  }
  switch (r.tipo) {
    case 'tema': {
      const t = ref.startsWith('theme:') ? ref.slice(6) : 'petroleo'
      // Noite Dourada: como no desenho, o "Aa" dourado sobre a foto da noite (a cara do tema)
      const noite = t === 'dourada'
      const pal = db.themes.find((x) => x.id === t)?.paletaPadrao ?? 'laranja'
      return (
        <span className={`c-scope t-${t} a-${pal}`} style={{ position: 'absolute', inset: 3, borderRadius: 7, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {noite && <img src="/fotos/noite.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.55 }} />}
          <span className="c-d" style={{ position: 'relative', fontSize: 17, lineHeight: 1, color: noite ? 'var(--c-acc)' : 'var(--c-grp)', ...(noite ? { textTransform: 'none', letterSpacing: 0 } : null) }}>
            Aa
          </span>
        </span>
      )
    }
    case 'paleta': {
      const p = db.palettes.find((x) => `palette:${x.id}` === r.refs.find((y) => y.startsWith('palette:')))
      return <span className="c-color a-livre" style={{ width: 28, height: 28, '--pick': p?.cor ?? 'var(--c-acc)' } as CSSProperties} />
    }
    case 'icone': {
      const i = r.refs.find((y) => y.startsWith('icon:'))?.slice(5) ?? 'petroleo'
      return <AppIcon id={i} size={26} style={{ borderRadius: 7 }} />
    }
    case 'titulo':
    case 'cartao':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2.5" y="7" width="19" height="10" rx="3" />
          <path d="M7 12h10" />
        </svg>
      )
    case 'adesivos':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V13l-6 6H7.5A2.5 2.5 0 0 1 5 16.5z" />
          <path d="M19 13h-3.5a2.5 2.5 0 0 0-2.5 2.5V19" />
          <path d="M9 12.2c.9.9 2.4 1 3.4.3" />
          <path d="M9.2 9h.01M14.2 9h.01" />
        </svg>
      )
    case 'turbo':
      return (
        <>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
            <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />
          </svg>
          {r.itens.length > 1 && (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="14" r="6" />
              <path d="M9 3l3 5 3-5" />
            </svg>
          )}
        </>
      )
    case 'moldura':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="10" r="3" />
          <path d="M6.5 18c1.2-2.2 3.2-3.3 5.5-3.3s4.3 1.1 5.5 3.3" />
        </svg>
      )
    case 'escudo':
      return <Icon name="escudo" size={20} />
    case 'fisico':
      return <Icon name="presente" size={20} />
    case 'servico':
      return <Icon name="ingresso" size={20} />
    case 'fechamento':
      return <Icon name="trofeu" size={20} />
    default:
      return <Icon name="estrela" size={18} />
  }
}

export function TrechoPasse({ db, nivel, numeros, premium, comPremium }: { db: DB; nivel: number; numeros: boolean; premium: boolean; comPremium: boolean }) {
  const trilha = S.trilha(db)
  const ini = Math.max(1, Math.min(46, nivel - 2))
  const janela = trilha.filter((l) => l.nivel >= ini && l.nivel < ini + 5)
  const pos = janela.findIndex((l) => l.nivel === nivel)
  const pctAte = pos < 0 ? 0 : ((pos + 0.5) / janela.length) * 100
  const eu = S.me(db)

  const desc = (l: (typeof janela)[number], faixa: 'gratis' | 'premium') => {
    const r = faixa === 'gratis' ? l.gratis : l.premium
    if (!r || r.tipo === 'vazio') return `Nível ${l.nivel}, ${faixa === 'gratis' ? 'grátis' : 'Premium'}: nada`
    const estado = faixa === 'premium' && r.estado === 'alcancado' ? 'alcançado, disponível no Premium' : faixa === 'premium' && r.estado === 'bloqueado' ? 'Premium, mais pra frente' : l.alcancado ? 'ganho' : l.nivel === nivel + 1 ? (numeros ? `faltam ${S.levelProgress(eu.xp).faltam} XP` : 'é o próximo') : 'mais pra frente'
    return `${numeros ? `Nível ${l.nivel}, ` : ''}${faixa === 'gratis' ? 'grátis' : 'Premium'}: ${r.nome}, ${estado}${l.nivel === nivel ? '. Você está aqui' : ''}`
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'calc(50px * var(--c-fs)) repeat(5, minmax(0, 1fr))', gap: 5, alignItems: 'center' }}>
      <span className="c-xs c-b">Grátis</span>
      {janela.map((l) => {
        const r = l.gratis
        const ganho = l.alcancado
        const proximo = l.nivel === nivel + 1
        const st: CSSProperties = ganho
          ? { ...casa, background: 'var(--c-sel-soft)', color: 'var(--c-sel-t)', ...(l.nivel === nivel ? { boxShadow: 'inset 0 0 0 1.5px var(--c-acc-line)' } : null) }
          : proximo
            ? { ...casa, gap: 2, background: 'var(--c-acc-soft)', color: 'var(--c-acc-t)', border: '1.5px dashed var(--c-acc)' }
            : { ...casa, border: '1.5px dashed var(--c-line2)', color: 'var(--c-mute)' }
        return (
          <Link key={l.nivel} href={R.passeNivel(l.nivel)} style={st} aria-label={desc(l, 'gratis')}>
            {r && r.tipo !== 'vazio' ? <Glifo db={db} r={r} /> : <i style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--c-line2)' }} />}
            {ganho && r && r.tipo !== 'vazio' && (
              <i aria-hidden="true" style={selo('var(--c-sel)', 'var(--c-sel-ink)')}>
                <CheckP />
              </i>
            )}
          </Link>
        )
      })}
      <span />
      <span style={{ gridColumn: '2 / -1', position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${janela.length}, minmax(0, 1fr))`, gap: 5, height: 32, alignItems: 'center', justifyItems: 'center' }} aria-hidden="true">
        <i style={{ position: 'absolute', left: 0, right: 0, top: 14, height: 4, borderRadius: 2, background: 'var(--c-card2)' }} />
        <i style={{ position: 'absolute', left: 0, width: `${pctAte}%`, top: 14, height: 4, borderRadius: 2, background: 'var(--c-acc)' }} />
        {pos >= 0 && pos < janela.length - 1 && <i style={{ position: 'absolute', left: `${pctAte}%`, width: `${100 / janela.length}%`, top: 14, height: 4, background: 'repeating-linear-gradient(90deg, var(--c-acc) 0 5px, transparent 5px 9px)' }} />}
        {janela.map((l) =>
          l.nivel === nivel ? (
            <span key={l.nivel} style={{ position: 'relative', zIndex: 1, display: 'flex' }}>
              <img className="c-av a" src={eu.foto} alt="" style={{ width: 30, height: 30, borderWidth: 2.5 }} />
            </span>
          ) : (
            <span
              key={l.nivel}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                zIndex: 1,
                width: l.nivel === nivel + 1 ? 24 : 22,
                height: l.nivel === nivel + 1 ? 24 : 22,
                borderRadius: '50%',
                font: '700 calc(11px * var(--c-fs))/1 var(--c-font)',
                fontVariantNumeric: 'tabular-nums',
                ...(l.alcancado ? { background: 'var(--c-acc)', color: 'var(--c-acc-ink)' } : l.nivel === nivel + 1 ? { background: 'var(--c-card)', border: '1.5px dashed var(--c-acc)', color: 'var(--c-acc-t)' } : { background: 'var(--c-card)', border: '1.5px solid var(--c-line2)', color: 'var(--c-mute)' }),
              }}
            >
              {numeros ? l.nivel : ''}
            </span>
          ),
        )}
      </span>
      {comPremium && (
        <>
          <span className="c-xs c-mute">Premium</span>
          {janela.map((l) => {
            const r = l.premium
            if (!r || r.tipo === 'vazio')
              return (
                <span key={l.nivel} style={{ ...casa, border: '1.5px dashed var(--c-line)' }} aria-label={desc(l, 'premium')} role="img">
                  <i style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--c-line2)' }} />
                </span>
              )
            const aberto = premium && !['alcancado', 'bloqueado'].includes(r.estado)
            const st: CSSProperties = aberto ? { ...casa, background: 'var(--c-sel-soft)', color: 'var(--c-sel-t)' } : r.estado === 'alcancado' ? { ...casa, background: 'var(--c-card2)' } : { ...casa, border: '1.5px dashed var(--c-line2)' }
            return (
              <Link key={l.nivel} href={R.passeNivel(l.nivel)} style={st} aria-label={desc(l, 'premium')}>
                <Glifo db={db} r={r} />
                <i aria-hidden="true" style={aberto ? selo('var(--c-sel)', 'var(--c-sel-ink)') : { ...selo('var(--c-inv)', 'var(--c-inv-text)'), width: 16, height: 16 }}>
                  {aberto ? <CheckP /> : <CadP />}
                </i>
              </Link>
            )
          })}
        </>
      )}
    </div>
  )
}
