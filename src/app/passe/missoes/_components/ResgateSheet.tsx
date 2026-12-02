'use client'
// Folha depois do "Resgatar tudo": quanto entrou, se subiu de nível e o que liberou.
// Mostra só o que a pessoa ganhou (prêmios grátis), nada de Premium.
import Link from 'next/link'
import { useDB } from '@/lib/store'
import { fmtNum, levelForXP, levelProgress } from '@/lib/economy'
import type { PremioTipo } from '@/lib/types'
import { R } from '@/lib/routes'
import { LevelBadge, Sheet } from '@/components'
import { nomeLongo, nomeMarco, type PremioVista } from '../../nivel/_lib/passe'
import { PrizeArt, TagEstado } from '../../nivel/_components/art'

export interface Resgate {
  ok: boolean
  missoes: number
  xp: number
  de: number
  para: number
  niveis: number[]
  premios: { id: string; nivel: number; tipo: PremioTipo; refs: string[]; nome: string }[]
  estrelas: number[]
}

export function ResgateSheet({ resgate, onClose }: { resgate: Resgate | null; onClose: () => void }) {
  const { db } = useDB()
  const leve = db.settings.modoJogo === 'leve'
  const r = resgate
  const subiu = !!r && r.niveis.length > 0
  const nivelNovo = r ? levelForXP(r.para) : 0
  const lp = r ? levelProgress(r.para) : null
  const titulo = !r ? '' : leve ? `${r.missoes} ${r.missoes === 1 ? 'missão resgatada' : 'missões resgatadas'}` : `+${fmtNum(r.xp)} XP resgatados`
  const premios: PremioVista[] = (r?.premios ?? []).map((p) => ({ ...p, faixa: 'gratis', reward: db.rewards.find((x) => x.id === p.id) ?? null }))

  return (
    <Sheet
      open={!!r}
      onClose={onClose}
      eyebrow={r ? (leve ? 'Missões' : `${r.missoes} ${r.missoes === 1 ? 'missão' : 'missões'}`) : ''}
      title={titulo}
      footer={
        premios.length ? (
          <div className="c-row" style={{ gap: 10 }}>
            <Link className="c-btn" href={R.passeAbrir} style={{ flex: 1.45 }}>
              Abrir {premios.length === 1 ? 'o prêmio' : 'os prêmios'}
            </Link>
            <button type="button" className="c-btn sec" onClick={onClose} style={{ flex: 1 }}>
              Depois
            </button>
          </div>
        ) : (
          <div className="c-row" style={{ gap: 10 }}>
            <Link className="c-btn" href={R.passe} style={{ flex: 1.45 }}>
              Ver o passe
            </Link>
            <button type="button" className="c-btn sec" onClick={onClose} style={{ flex: 1 }}>
              Fechar
            </button>
          </div>
        )
      }
    >
      {r && (
        <>
          {subiu ? (
            <section className="c-card hi c-row" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              {!leve && <LevelBadge n={nivelNovo} size={54} label={`Nível ${nivelNovo} do passe`} />}
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-lbl">{leve ? 'Chegou num prêmio' : 'Subiu de nível'}</span>
                <span className="c-d c-h2">{leve ? (premios.length === 1 ? nomeLongo(premios[0]) : `${premios.length} prêmios novos`) : `Nível ${nivelNovo}${[5, 10, 15, 20, 25, 30, 35, 40, 45, 50].includes(nivelNovo) ? ` · ${nomeMarco(nivelNovo)}` : ''}`}</span>
                {!leve && lp && !lp.naTrilhaExtra && (
                  <span className="c-xs c-mute">
                    {fmtNum(lp.feito)} / {fmtNum(lp.total)} XP · faltam {fmtNum(lp.faltam)} pro {lp.proximo}
                  </span>
                )}
              </span>
            </section>
          ) : (
            <p className="c-sm c-mute">{leve ? 'Contou pro passe. O próximo prêmio aparece quando você chegar nele.' : lp && !lp.naTrilhaExtra ? `Agora faltam ${fmtNum(lp.faltam)} XP pro nível ${lp.proximo}.` : 'Contou pras estrelas da trilha extra.'}</p>
          )}
          {premios.length > 0 && (
            <div className="c-col" style={{ gap: 6 }}>
              <h3 className="c-lbl">O que liberou</h3>
              <div className="c-list">
                {premios.map((p) => (
                  <Link key={`g${p.nivel}`} className="c-li" href={R.passeNivel(p.nivel)}>
                    <span className="c-ctr" aria-hidden="true" style={{ width: 56, display: 'flex', flex: 'none' }}>
                      <PrizeArt db={db} p={p} size="lista" wide={['servico', 'fechamento', 'fisico'].includes(p.tipo) || p.refs.some((x) => x.startsWith('medalha:'))} />
                    </span>
                    <span className="c-col c-f1" style={{ gap: 3 }}>
                      <span className="c-sm c-b">{nomeLongo(p)}</span>
                      <span className="c-xs c-mute">{leve ? 'Grátis · todo mundo que chega ganha' : `Nível ${p.nivel} · grátis`}</span>
                    </span>
                    <TagEstado cls="A" texto="Abrir" />
                  </Link>
                ))}
              </div>
            </div>
          )}
          {!leve && r.estrelas.length > 0 && <p className="c-sm">Estrela {r.estrelas.join(', ')} da trilha extra: virou Turbo de presente pra alguém do grupo.</p>}
        </>
      )}
    </Sheet>
  )
}

export default ResgateSheet
