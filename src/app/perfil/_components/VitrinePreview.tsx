'use client'
// A vitrine como o grupo vê (prévia ao vivo da CVitrine e a tela cheia). Usa o rascunho, não o salvo.
import type { CSSProperties, ReactNode } from 'react'
import { useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { horaCurta } from '@/lib/economy'
import type { Sticker } from '@/lib/types'
import { Figurinha } from './Figurinha'
import { Moldura, SeloSequencia } from './Moldura'
import { diaCurto, juntar, nomeDaCapa, partesDist, posDaCapa, tempoTreino, tituloTreino, unidadeDe, vitrineDe, type VitrineRascunho } from '../_lib/perfil'
import { deArt, gEu } from '@/lib/pessoa'

const fs = (px: number): CSSProperties => ({ fontSize: `calc(${px}px * var(--c-dz) * var(--c-fs))` })

export function VitrinePreview({ r, topo, grande }: { r: VitrineRascunho; topo?: ReactNode; grande?: boolean }) {
  const { db } = useDB()
  const modo = useModoJogo()
  const me = S.me(db)
  const v = vitrineDe(db)
  const g = S.grupoPrincipal(db)
  const seq = g ? S.sequencia(db, g.id) : null
  const pat = S.patente(db)
  const figs = modo.passe ? (r.figurinhasDestaque.map((id) => S.figurinha(db, id)).filter(Boolean) as Sticker[]) : []
  const titulo = modo.passe && r.titulo ? db.titles.find((t) => t.id === r.titulo)?.nome ?? null : null
  const numeros = r.numerosVitrine.filter((n) => n !== 'nivelPasse' || modo.completo).map((id) => ({ id, ...v.todos[id] }))
  const ultimos = S.ultimosTreinos(db, 2).filter((a) => a.validado)
  const meta = S.metaPessoal(db)
  const agora = S.treinoDeAgora(db)
  const moldura = db.frames.find((f) => f.id === r.moldura)
  const lado = grande ? 104 : 92
  return (
    <>
      <div className="c-photo" style={{ height: grande ? 140 : 92, border: 0, borderRadius: 0 }}>
        <img src={r.capa} alt={`Capa: ${nomeDaCapa(r.capa).nome}`} style={{ objectPosition: r.capa === '/fotos/grupo.jpg' ? '50% 56%' : posDaCapa(r.capa) }} />
        {topo}
      </div>
      <div className="c-col" style={{ position: 'relative', padding: '0 16px 14px', gap: 0 }}>
        <div className="c-row" style={{ marginTop: grande ? -56 : -50, alignItems: 'flex-end', gap: 8 }}>
          <Moldura id={r.moldura} foto={me.foto} size={lado} anel={5} aro="var(--c-card)" aroW={3} alt={`Foto ${deArt(me)} ${me.nome}${moldura ? ` com a moldura ${moldura.nome}` : ''}`}>
            {modo.passe && seq && seq.semanas > 0 ? <SeloSequencia semanas={seq.semanas} label={`Sequência do ${g!.nome}: ${seq.semanas} semanas`} /> : null}
          </Moldura>
          {figs.length ? (
            <div className="c-row c-f1" role="img" aria-label={`Figurinhas em destaque: ${juntar(figs.map((f) => f.nome))}`} style={{ justifyContent: 'flex-end', gap: 2, paddingBottom: 2 }}>
              {figs.map((f, i) => (
                <Figurinha key={f.id} s={f} sm giro={i === 1 ? 8 : i === 2 ? -5 : 0} />
              ))}
            </div>
          ) : null}
        </div>
        <div className="c-row c-wrap" style={{ gap: '6px 10px', marginTop: 17 }}>
          <h2 className="c-d c-x" style={{ lineHeight: 1 }}>
            {me.nome}
          </h2>
          {titulo ? (
            <span className="c-tag" role="img" aria-label={`Título: ${titulo}`} style={{ height: 28, padding: '0 11px 0 8px', fontSize: 'calc(12px * var(--c-fs))' }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="9" r="5" />
                <path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5" />
              </svg>
              <span aria-hidden="true">{titulo}</span>
            </span>
          ) : null}
        </div>
        <p className="c-row c-wrap c-sm" style={{ gap: '4px 12px', marginTop: 6 }}>
          {modo.passe ? (
            <span className="c-row" style={{ gap: 5 }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
                <path d="M9 10.5l3 2 3-2M9 14.5l3 2 3-2" />
              </svg>
              <b>{pat.atual.nome}</b>
            </span>
          ) : null}
          {r.vitrineExtras.cidade ? (
            <span className="c-row c-mute" style={{ gap: 5 }}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
              {me.cidade}, RJ
            </span>
          ) : null}
        </p>
        {r.bio.trim() ? (
          <p className="c-sm" style={{ marginTop: 4 }}>
            {r.bio}
          </p>
        ) : null}
        {numeros.length ? (
          <div className="c-g3" role="img" aria-label={numeros.map((n) => `${n.valor} ${n.label}`).join(', ')} style={{ gap: 0, marginTop: 9, paddingTop: 9, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            {numeros.map((n, i) => (
              <div key={n.id} className="c-col" style={{ gap: 3, ...(i ? { paddingLeft: 14, borderLeft: 'var(--c-bw) solid var(--c-div)' } : null) }}>
                <span className={`c-num${n.id === 'emGrupo' ? ' c-tg' : n.id === 'sozinho' ? ' c-ts' : ''}`} style={fs(32)}>
                  {n.id === 'kmMes' ? (
                    <>
                      {n.valor}
                      <span style={{ fontSize: '.5em' }}> {partesDist(n.label).un}</span>
                    </>
                  ) : (
                    n.valor
                  )}
                </span>
                <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
                  {n.id === 'emGrupo' ? <i className="c-dot" aria-hidden="true" /> : n.id === 'sozinho' ? <i className="c-dot s" aria-hidden="true" /> : null}
                  {n.id === 'kmMes' ? partesDist(n.label).resto : n.label}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {grande && r.vitrineExtras.metaSemana ? (
          <p className="c-row c-sm" style={{ gap: 8, marginTop: 12, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <b>Meta da semana</b>
            <span className="c-mute">
              {meta.feitos} de {meta.meta} dias{meta.batida ? ' · batida' : agora ? ` · próximo hoje, ${horaCurta(agora.session.inicio)}` : ''}
            </span>
          </p>
        ) : null}
        {grande && r.vitrineExtras.ultimosTreinos && ultimos.length ? (
          <div className="c-col" style={{ gap: 6, marginTop: 12, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <span className="c-lbl">Últimos treinos</span>
            {ultimos.map((a) => (
              <span key={a.id} className="c-row c-sm" style={{ gap: 8 }}>
                <i className={`c-dot${a.emGrupo ? '' : ' s'}`} aria-hidden="true" />
                <b className="c-f1">{tituloTreino(a, unidadeDe(db))}</b>
                <span className="c-xs c-mute">
                  {diaCurto(a.inicio)} · {a.emGrupo ? 'em grupo' : gEu(db, 'sozinho', 'sozinha')} · {tempoTreino(a)}
                </span>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </>
  )
}
