'use client'
// Os pôsteres dos stories da retrospectiva (o que sai quando posta, menos o nível do passe).
import { forwardRef, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { R } from '@/lib/routes'
import { fmtKm, fmtNum } from '@/lib/economy'
import type { DB } from '@/lib/types'
import { IconeFig } from '@/app/treinar/cartao/_components/Adesivo'
import { estiloFundo } from '@/app/treinar/cartao/_components/Cartao'
import { fundosDisponiveis } from '@/app/treinar/cartao/_lib/cartao'
import { MODALIDADE_NOME, deGrupo } from '@/app/treinar/resumo/_lib/treino'
import type { DadosRetro, RetroStoryAjustes, StoryId } from '../_lib/retro'
import { deArt, gEu } from '@/lib/pessoa'

type Vars = CSSProperties & Record<`--${string}`, string | number>

const LOGO = (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none">
    <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity=".35" />
    <circle cx="12" cy="34" r="6" style={{ fill: 'var(--c-grp2)' }} />
    <circle cx="24.5" cy="24" r="6" style={{ fill: 'var(--c-acc2)' }} />
    <circle cx="37" cy="13.5" r="6.5" fill="#FFFFFF" />
  </svg>
)
const LOGO_TEMA = (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none">
    <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" strokeWidth="6" strokeLinecap="round" opacity=".3" style={{ stroke: 'var(--c-text)' }} />
    <circle cx="12" cy="34" r="6" style={{ fill: 'var(--c-grp2)' }} />
    <circle cx="24.5" cy="24" r="6" style={{ fill: 'var(--c-acc2)' }} />
    <circle cx="37" cy="13.5" r="6.5" style={{ fill: 'var(--c-text)' }} />
  </svg>
)
const CHAMA = (size: number, extra?: CSSProperties) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)', ...extra }}>
    <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
  </svg>
)
const OLHO_OFF = (size: number) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--c-mute)', flex: 'none' }}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
)
const corFig = (cor: string) => (cor === 'grp' ? 'g' : cor === 'solo' ? 's' : cor === 'acc' ? 'a' : '')
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export interface PosterProps {
  id: StoryId
  d: DadosRetro
  db: DB
  aj: RetroStoryAjustes
}

/** Descrição do pôster pra leitor de tela (e pro texto do compartilhar). */
export function descreverPoster(id: StoryId, d: DadosRetro, db: DB) {
  const r = d.r
  const zen = db.settings.modoJogo === 'zen'
  const completo = db.settings.modoJogo === 'completo'
  const nome = d.eu.nome
  switch (id) {
    case 'treinos':
      return `O ${r.mes} ${deArt(d.eu)} ${nome}: ${plural(r.treinos, 'treino', 'treinos')}, ${r.emGrupo} em grupo e ${r.sozinho} ${gEu(db, 'sozinho', 'sozinha')}, ${fmtKm(r.km)} km.`
    case 'dupla':
      return r.dupla ? `Dupla do mês: ${r.dupla.person.nome}, ${plural(r.dupla.juntos, 'treino junto', 'treinos juntos')}.` : ''
    case 'horario':
      return `Horário favorito: ${r.horarioFavorito}${d.horarioDoGrupo && d.g ? `, o horário ${deGrupo(d.g.nome.split(' ')[0])}` : ''}.`
    case 'sequencia':
      return r.sequencia && d.g ? `Sequência ${deGrupo(d.g.nome)}: ${plural(r.sequencia.semanas, 'semana seguida', 'semanas seguidas')}${r.sequencia.semanas >= r.sequencia.recorde ? ', a maior da temporada' : ''}.` : ''
    case 'figurinhas':
      return `${plural(r.figurinhas.length, 'figurinha nova', 'figurinhas novas')} no mês: ${r.figurinhas.map((f) => f.nome).join(', ')}; álbum ${r.album.ganhas} de ${r.album.total}.`
    case 'vazio':
      return `O ${r.mes} ${deArt(d.eu)} ${nome} tá só começando.`
    case 'resumo':
      return [
        `Pôster do ${r.mes} ${deArt(d.eu)} ${nome}: ${plural(r.treinos, 'treino', 'treinos')}, ${r.emGrupo} em grupo e ${r.sozinho} ${gEu(db, 'sozinho', 'sozinha')}, ${fmtKm(r.km)} km${r.encontros ? ` e ${plural(r.encontros, 'encontro TB3', 'encontros TB3')}` : ''}.`,
        r.dupla ? `Dupla do mês: ${r.dupla.person.nome}, ${plural(r.dupla.juntos, 'treino junto', 'treinos juntos')}.` : '',
        r.horarioFavorito ? `Horário favorito: ${r.horarioFavorito}.` : '',
        !zen && r.sequencia && d.g ? `Sequência ${deGrupo(d.g.nome)}: ${plural(r.sequencia.semanas, 'semana seguida', 'semanas seguidas')}.` : '',
        !zen && r.figurinhas.length ? `${plural(r.figurinhas.length, 'figurinha nova', 'figurinhas novas')} no mês; álbum ${r.album.ganhas} de ${r.album.total}.` : '',
        !zen && r.subiuDePatente ? `Subiu de patente: ${r.subiuDePatente.nome}.` : '',
        completo ? `${d.temporada.numero ? `Temporada ${d.temporada.numero} ${d.temporada.nome}` : ''}: nível ${d.nivel} de 50.` : '',
      ]
        .filter(Boolean)
        .join(' ')
  }
}

export const Poster = forwardRef<HTMLElement, PosterProps>(function Poster({ id, d, db, aj }, ref) {
  const r = d.r
  const modo = db.settings.modoJogo
  const completo = modo === 'completo'
  const zen = modo === 'zen'
  const fundos = fundosDisponiveis(db)
  const f = fundos.find((x) => x.id === aj.fundo && x.liberado) ?? fundos[0]
  const fundo = f && f.id !== 'tema' ? estiloFundo(f.id, f.foto) : null
  const mes = r.mes
  const st: Vars = { minHeight: id === 'vazio' ? undefined : 548, isolation: 'isolate', ...(fundo ? fundo.card : null) }

  const topo = (numero: ReactNode, linha: ReactNode, rotulo: string, foto = '/fotos/hero.jpg', altura = 156) =>
    aj.foto ? (
      <div className="c-photo" aria-hidden="true" style={{ height: altura, border: 0, borderRadius: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto} alt="" style={{ objectPosition: '50% 28%' }} />
        <div className="c-row c-sb" style={{ position: 'absolute', top: 10, left: 12, right: 12 }}>
          <span className="c-tag ov">Seu {mes}</span>
          <span className="c-row" style={{ gap: 5, color: '#FFFFFF' }}>
            {LOGO}
            <span className="c-d" style={{ fontSize: 'calc(13px * var(--c-dz))', fontStyle: 'italic', letterSpacing: 'calc(1.3px * var(--c-dz))', whiteSpace: 'nowrap' }}>
              TB3 MOVE JUNTO
            </span>
          </span>
        </div>
        <div className="c-col" style={{ position: 'absolute', left: 14, right: 14, bottom: 10, gap: 2, color: '#FFFFFF' }}>
          <span className="c-xs c-bb" style={{ letterSpacing: 0.4 }}>
            {rotulo}
          </span>
          <div className="c-row" style={{ gap: 10, alignItems: 'flex-end' }}>
            {numero}
            {linha}
          </div>
        </div>
      </div>
    ) : (
      <div className="c-col" aria-hidden="true" style={{ position: 'relative', gap: 8, padding: '12px 14px 4px', ...(fundo ? fundo.baixo : null) }}>
        <div className="c-row c-sb">
          <span className="c-tag" style={{ background: 'var(--c-card2)' }}>
            Seu {mes}
          </span>
          <span className="c-row" style={{ gap: 5 }}>
            {LOGO_TEMA}
            <span className="c-d" style={{ fontSize: 'calc(13px * var(--c-dz))', fontStyle: 'italic', letterSpacing: 'calc(1.3px * var(--c-dz))', whiteSpace: 'nowrap' }}>
              TB3 MOVE <span className="c-ta">JUNTO</span>
            </span>
          </span>
        </div>
        <span className="c-xs c-bb c-mute" style={{ letterSpacing: 0.4 }}>
          {rotulo}
        </span>
        <div className="c-row" style={{ gap: 10, alignItems: 'flex-end' }}>
          {numero}
          {linha}
        </div>
      </div>
    )
  const NUM = (v: ReactNode, size = 76, extra?: CSSProperties) => (
    <span className="c-num" style={{ fontSize: `calc(${size}px * var(--c-dz) * var(--c-fs))`, lineHeight: 0.86, textShadow: aj.foto ? '0 0 calc(28px * var(--c-glow)) color-mix(in srgb, var(--c-grp) 50%, transparent)' : undefined, ...extra }}>
      {v}
    </span>
  )
  const corpo = (children: ReactNode) => (
    <div className="c-col" aria-hidden="true" style={{ gap: 10, padding: '10px 12px 12px', flex: 1, ...(fundo ? fundo.baixo : null) }}>
      {children}
    </div>
  )
  const passos = (
    <div className="c-col" style={{ gap: 6 }}>
      <div className="c-steps" style={{ gap: 3 }}>
        {d.treinos.map((a) => (
          <i key={a.id} className={a.emGrupo ? undefined : 's'} />
        ))}
      </div>
      <div className="c-legend">
        <span>
          <i className="c-dot" />
          {r.emGrupo} em grupo
        </span>
        <span>
          <i className="c-dot s" />
          {r.sozinho}{` ${gEu(db, 'sozinho', 'sozinha')}`}
        </span>
      </div>
    </div>
  )
  const ART = (children: ReactNode) => (
    <article ref={ref} className="c-card hi ph" role="img" aria-label={descreverPoster(id, d, db)} style={st}>
      {children}
    </article>
  )

  if (id === 'vazio')
    return ART(
      <>
        {topo(NUM('0'), <span className="c-d c-h2" style={{ lineHeight: 1, paddingBottom: 4 }}>treinos ainda</span>, `O ${mes} de ${d.eu.nome}`, '/fotos/caminhada.jpg')}
        {corpo(
          <>
            <p className="c-sm">Seu mês tá só começando. Cada treino entra aqui: com quem, o horário favorito e o que você ganhou.</p>
            <Link className="c-btn sm" href={R.treinar} style={{ pointerEvents: 'auto' }}>
              Começar um treino
            </Link>
          </>,
        )}
      </>,
    )

  if (id === 'treinos')
    return ART(
      <>
        {topo(
          NUM(r.treinos),
          <span className="c-col" style={{ gap: 3, paddingBottom: 2 }}>
            <span className="c-d c-h2" style={{ lineHeight: 1 }}>
              {r.treinos === 1 ? 'treino' : 'treinos'}
            </span>
            <span className="c-sm c-b" style={{ lineHeight: 1.2 }}>
              {fmtKm(r.km)} km{r.encontros ? ` · ${plural(r.encontros, 'encontro TB3', 'encontros TB3')}` : ''}
            </span>
          </span>,
          `O ${mes} ${deArt(d.eu)} ${d.eu.nome}`,
          '/fotos/hero.jpg',
          220,
        )}
        {corpo(
          <>
            {passos}
            <div className="c-col" style={{ gap: 6 }}>
              {r.porModalidade.map((m) => (
                <div key={m.modalidade} className="c-row c-sb" style={{ padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                  <span className="c-b">{MODALIDADE_NOME[m.modalidade]}</span>
                  <span className="c-sm c-mute">
                    {plural(m.treinos, 'treino', 'treinos')}
                    {m.km ? ` · ${fmtKm(m.km)} km` : ` · ${m.minutos} min`}
                  </span>
                </div>
              ))}
            </div>
            <p className="c-xs c-mute">
              {Math.round((r.emGrupo / Math.max(1, r.treinos)) * 100)}% com a galera · {Math.floor(r.minutos / 60)}h{String(r.minutos % 60).padStart(2, '0')} em movimento
            </p>
          </>,
        )}
      </>,
    )

  if (id === 'dupla' && r.dupla)
    return ART(
      <>
        {topo(
          // eslint-disable-next-line @next/next/no-img-element
          <img className="c-av g" src={r.dupla.person.foto} alt="" style={{ width: 76, height: 76 }} />,
          <span className="c-col" style={{ gap: 3, paddingBottom: 4 }}>
            <span className="c-d c-h1" style={{ lineHeight: 1 }}>
              {r.dupla.person.nome}
            </span>
            <span className="c-sm c-b">{plural(r.dupla.juntos, 'treino junto', 'treinos juntos')}</span>
          </span>,
          'Dupla do mês',
          '/fotos/caminhada.jpg',
          220,
        )}
        {corpo(
          <>
            <span className="c-xs c-b c-tg">Quem mais treinou com você</span>
            {r.comQuem.slice(0, 4).map((c, i) => (
              <div key={c.person.id} className="c-row" style={{ gap: 10, padding: '6px 10px', borderRadius: 'var(--c-r2)', background: i === 0 ? 'var(--c-grp-soft)' : 'var(--c-card2)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="c-av s g" src={c.person.foto} alt="" />
                <span className="c-b c-f1">{c.person.nome}</span>
                <span className="c-sm c-mute">{plural(c.juntos, 'treino', 'treinos')}</span>
              </div>
            ))}
            <p className="c-xs c-mute">Presença, não ranking: aqui conta quem apareceu junto.</p>
          </>,
        )}
      </>,
    )

  if (id === 'horario') {
    const porHora: Record<string, number> = {}
    for (const a of d.treinos) {
      const h = Number(new Date(Date.parse(a.inicio) - 3 * 3600_000).toISOString().slice(11, 13))
      const faixa = h < 9 ? 'Cedinho (até 9h)' : h < 12 ? 'Manhã' : h < 17 ? 'Tarde' : 'Noite'
      porHora[faixa] = (porHora[faixa] ?? 0) + 1
    }
    const max = Math.max(1, ...Object.values(porHora))
    return ART(
      <>
        {topo(NUM(r.horarioFavorito ?? '—', 76), <span className="c-sm c-b" style={{ paddingBottom: 6 }}>{d.horarioDoGrupo && d.g ? `o horário ${deGrupo(d.g.nome.split(' ')[0])}` : 'o seu horário'}</span>, 'Horário favorito', '/fotos/hero.jpg', 220)}
        {corpo(
          <>
            <span className="c-xs c-b c-mute">Quando você treinou</span>
            {['Cedinho (até 9h)', 'Manhã', 'Tarde', 'Noite'].map((k) => (
              <div key={k} className="c-col" style={{ gap: 4 }}>
                <div className="c-row c-sb c-sm">
                  <span>{k}</span>
                  <b>{porHora[k] ?? 0}</b>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--c-card2)', overflow: 'hidden' }}>
                  <i style={{ display: 'block', height: '100%', width: `${((porHora[k] ?? 0) / max) * 100}%`, borderRadius: 4, background: 'linear-gradient(90deg, var(--c-grp2), var(--c-grp3))' }} />
                </div>
              </div>
            ))}
          </>,
        )}
      </>,
    )
  }

  if (id === 'sequencia' && r.sequencia && d.g) {
    const hist = r.sequencia.historico
    return ART(
      <>
        {topo(NUM(r.sequencia.semanas, 76, { color: aj.foto ? '#FFFFFF' : 'var(--c-fire)' }), <span className="c-col" style={{ gap: 3, paddingBottom: 4 }}><span className="c-row c-d c-h2" style={{ gap: 6, lineHeight: 1 }}>{CHAMA(22)}semanas</span><span className="c-sm c-b">seguidas</span></span>, `Sequência ${deGrupo(d.g.nome)}`, d.g.capa || '/fotos/hero.jpg', 220)}
        {corpo(
          <>
            <span className="c-xs c-b c-tf">{r.sequencia.semanas >= r.sequencia.recorde ? 'A maior da temporada' : `Recorde: ${r.sequencia.recorde} semanas`}</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
              {hist.map((s) => (
                <span key={s.semana} className="c-col c-ctr" style={{ gap: 3, padding: '6px 0', borderRadius: 10, background: s.status === 'fechada' ? 'var(--c-fire-soft)' : 'var(--c-card2)', opacity: s.status === 'futura' ? 0.5 : 1 }}>
                  {s.status === 'fechada' ? CHAMA(16) : <i style={{ width: 16, height: 16, borderRadius: '50%', border: s.status === 'quebrou' ? '2px dashed var(--c-line2)' : '2px solid var(--c-line2)' }} />}
                  <span className="c-xs c-mute">S{s.semana}</span>
                </span>
              ))}
            </div>
            <p className="c-xs c-mute">A semana fecha quando o grupo fecha o desafio. Quebrou? Recomeça junto.</p>
          </>,
        )}
      </>,
    )
  }

  if (id === 'figurinhas')
    return ART(
      <>
        {topo(NUM(`+${r.figurinhas.length}`), <span className="c-col" style={{ gap: 3, paddingBottom: 4 }}><span className="c-d c-h2" style={{ lineHeight: 1 }}>figurinhas</span><span className="c-sm c-b">álbum {r.album.ganhas}/{r.album.total}</span></span>, 'Figurinhas do mês', '/fotos/grupo.jpg', 220)}
        {corpo(
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {r.figurinhas.map((fig, i) => (
              <div key={fig.id} className="c-col c-ctr" style={{ gap: 6, padding: '10px 6px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                <span className={`c-fig flat ${corFig(fig.cor)}`} style={{ width: 54, height: 54, borderWidth: 3, borderRadius: 14, padding: 0, transform: `rotate(calc(${i % 2 ? 5 : -6}deg * var(--c-tilt)))` }}>
                  <IconeFig nome={fig.icone} size={24} />
                </span>
                <span className="c-xs c-b" style={{ textAlign: 'center' }}>
                  {fig.nome}
                </span>
                <span className="c-xs c-mute">{fig.numero}/16</span>
              </div>
            ))}
          </div>,
        )}
      </>,
    )

  // ── o resumo (o pôster do desenho) ──
  const seq = !zen ? r.sequencia : null
  return ART(
    <>
      {topo(
        NUM(r.treinos),
        <span className="c-col" style={{ gap: 3, paddingBottom: 2 }}>
          <span className="c-d c-h2" style={{ lineHeight: 1 }}>
            {r.treinos === 1 ? 'treino' : 'treinos'}
          </span>
          <span className="c-sm c-b" style={{ lineHeight: 1.2 }}>
            {fmtKm(r.km)} km{r.encontros ? ` · ${plural(r.encontros, 'encontro TB3', 'encontros TB3')}` : ''}
          </span>
        </span>,
        `O ${mes} ${deArt(d.eu)} ${d.eu.nome}`,
      )}
      {corpo(
        <>
          {passos}
          <div className="c-g2" style={{ gap: 8 }}>
            {r.dupla ? (
              <div className="c-col" style={{ gap: 5, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-grp-soft)' }}>
                <span className="c-xs c-b c-tg">Dupla do mês</span>
                <div className="c-row" style={{ gap: 8, minHeight: 34 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="c-av g" src={r.dupla.person.foto} alt="" style={{ width: 34, height: 34 }} />
                  <span className="c-d c-h3">{r.dupla.person.nome}</span>
                </div>
                <span className="c-xs">{plural(r.dupla.juntos, 'treino junto', 'treinos juntos')}</span>
              </div>
            ) : (
              <div className="c-col" style={{ gap: 5, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-grp-soft)' }}>
                <span className="c-xs c-b c-tg">No seu ritmo</span>
                <div className="c-row" style={{ minHeight: 34 }}>
                  <span className="c-num" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>{r.sozinho}</span>
                </div>
                <span className="c-xs">{`treinos ${gEu(db, 'sozinho', 'sozinha')}`}</span>
              </div>
            )}
            <div className="c-col" style={{ gap: 5, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
              <span className="c-xs c-b c-mute">Horário favorito</span>
              <div className="c-row" style={{ minHeight: 34 }}>
                <span className="c-num" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>{r.horarioFavorito ?? '—'}</span>
              </div>
              <span className="c-xs">{d.horarioDoGrupo && d.g ? `o horário ${deGrupo(d.g.nome.split(' ')[0])}` : 'o seu horário'}</span>
            </div>
            {seq && d.g ? (
              <div className="c-col" style={{ gap: 5, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-fire-soft)' }}>
                <span className="c-xs c-b c-tf">Sequência do {d.g.nome.split(' ')[0]}</span>
                <div className="c-row" style={{ gap: 6, minHeight: 34, alignItems: 'flex-end' }}>
                  {CHAMA(24, { marginBottom: 3 })}
                  <span className="c-num c-tf" style={{ fontSize: 'calc(36px * var(--c-dz) * var(--c-fs))' }}>
                    {seq.semanas}
                  </span>
                  <span className="c-sm c-b" style={{ paddingBottom: 2 }}>
                    {seq.semanas === 1 ? 'semana' : 'semanas'}
                  </span>
                </div>
                <span className="c-xs">{seq.semanas >= seq.recorde ? 'a maior da temporada' : `recorde: ${seq.recorde}`}</span>
              </div>
            ) : (
              <div className="c-col" style={{ gap: 5, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                <span className="c-xs c-b c-mute">Em movimento</span>
                <div className="c-row" style={{ minHeight: 34 }}>
                  <span className="c-num" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
                    {Math.floor(r.minutos / 60)}h{String(r.minutos % 60).padStart(2, '0')}
                  </span>
                </div>
                <span className="c-xs">no mês</span>
              </div>
            )}
            {!zen && r.figurinhas.length > 0 ? (
              <div className="c-col" style={{ gap: 5, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                <span className="c-xs c-b c-mute">Figurinhas do mês</span>
                <div className="c-row" style={{ gap: 0, minHeight: 34, paddingLeft: 2 }}>
                  {r.figurinhas.slice(0, 5).map((fig, i) => (
                    <span key={fig.id} className={`c-fig flat ${corFig(fig.cor)}`} style={{ width: 32, height: 32, borderWidth: 2.5, borderRadius: 10, padding: 0, marginLeft: i ? -7 : 0, transform: `rotate(calc(${[-8, 5, -4, 9, -3][i]}deg * var(--c-tilt)))` }}>
                      <IconeFig nome={fig.icone} size={16} sw={2.6} />
                    </span>
                  ))}
                </div>
                <span className="c-xs">
                  <b>+{r.figurinhas.length}</b> · álbum {r.album.ganhas}/{r.album.total}
                </span>
              </div>
            ) : (
              <div className="c-col" style={{ gap: 5, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                <span className="c-xs c-b c-mute">Distância</span>
                <div className="c-row" style={{ minHeight: 34 }}>
                  <span className="c-num" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>{fmtKm(r.km)}</span>
                </div>
                <span className="c-xs">km no mês</span>
              </div>
            )}
          </div>

          {!zen && r.subiuDePatente && (
            <div className="c-row" style={{ gap: 12, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-acc-soft)', boxShadow: 'inset 0 0 0 1px var(--c-acc-line)' }}>
              <span style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))', color: 'var(--c-acc-ink)', boxShadow: 'var(--c-bevel)' }}>
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2.5l7.5 3v6c0 4.6-3.2 8.3-7.5 10-4.3-1.7-7.5-5.4-7.5-10v-6z" />
                  <path d="M8.5 9.5l3.5 2.2 3.5-2.2M8.5 13.5l3.5 2.2 3.5-2.2" />
                </svg>
              </span>
              <div className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-lbl" style={{ color: 'var(--c-acc-t)' }}>
                  Subiu de patente
                </span>
                <span className="c-d c-h2">{r.subiuDePatente.nome}</span>
                <span className="c-xs">{d.patenteNoEncontro ? 'veio no encontro TB3 de domingo' : 'veio com os treinos do mês'}</span>
              </div>
            </div>
          )}
          {!zen && (
            <div className="c-row" data-fora-da-imagem="" style={{ gap: 10, marginTop: -2 }}>
              {completo && (
                <div className="c-lvl sm" style={{ '--s': '32px' } as Vars}>
                  <b>{d.nivel}</b>
                </div>
              )}
              <span className="c-sm c-f1">
                <b>
                  Temporada {d.temporada.numero} · {d.temporada.nome}
                </b>
                <span className="c-mute">{completo ? ` · nível ${d.nivel} de 50` : ` · passe com ${fmtNum(S_premios(db))} prêmios grátis`}</span>
              </span>
              {OLHO_OFF(16)}
            </div>
          )}
        </>,
      )}
    </>,
  )
})

function S_premios(db: DB) {
  return db.rewards.filter((x) => x.faixa === 'gratis' && x.estado !== 'bloqueado').length
}
