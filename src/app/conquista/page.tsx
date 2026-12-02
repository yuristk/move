'use client'
// CConquista: a comemoração depois do treino. Só o que a pessoa GANHOU (nada de Premium):
// o XP com o detalhe e com quem, o que mudou no passe (trilha grátis), a sequência e as missões.
// Zen: "Treino feito. Boa, Yuri." · Leve: o prêmio e a figurinha, sem número de XP nem de nível.
import Link from 'next/link'
import { useRef, type CSSProperties, type ReactNode } from 'react'
import { Screen, ScreenSkeleton, XPBar } from '@/components'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtKm, fmtNum, fmtRitmo, levelProgress } from '@/lib/economy'
import { deGrupo, emTreinos, itensDoPremio, missoesProntas, nomeDoNivel, nomesE, tempoDo, useTreinoAtual } from '@/app/treinar/resumo/_lib/treino'
import { NotaPrevia, SemTreino } from '@/app/treinar/resumo/_components/SemTreino'
import { Cartao } from '@/app/treinar/cartao/_components/Cartao'
import { adesivosDisponiveis, cartaoDe, dadosDoCartao, fundosDisponiveis, posDe } from '@/app/treinar/cartao/_lib/cartao'
import { apelidoGrupo, grupoDoCartao, useAcoesCartao } from '@/app/treinar/cartao/_lib/acoes'

type Vars = CSSProperties & Record<`--${string}`, string | number>

const CONFETE = (
  <svg aria-hidden="true" width="390" height="84" viewBox="0 0 390 84" style={{ position: 'absolute', left: -18, top: -14, pointerEvents: 'none' }}>
    <rect x="38" y="18" width="8" height="15" rx="2" transform="rotate(-24 42 25)" style={{ fill: 'var(--c-fire)' }} />
    <rect x="12" y="56" width="6" height="12" rx="2" transform="rotate(50 15 62)" style={{ fill: 'var(--c-grp)' }} />
    <rect x="54" y="48" width="6" height="11" rx="2" transform="rotate(32 57 53)" style={{ fill: 'var(--c-acc)' }} />
    <rect x="334" y="10" width="8" height="15" rx="2" transform="rotate(18 338 17)" style={{ fill: 'var(--c-acc)' }} />
    <rect x="364" y="50" width="6" height="13" rx="2" transform="rotate(-40 367 56)" style={{ fill: 'var(--c-fire)' }} />
    <rect x="338" y="62" width="5" height="10" rx="2" transform="rotate(-15 340 67)" style={{ fill: 'var(--c-grp)' }} />
    <circle cx="66" cy="22" r="3" style={{ fill: 'var(--c-grp)' }} />
    <circle cx="16" cy="28" r="2.5" style={{ fill: 'var(--c-text)' }} />
    <circle cx="356" cy="34" r="3" style={{ fill: 'var(--c-grp)' }} />
    <circle cx="380" cy="78" r="2.5" style={{ fill: 'var(--c-acc)' }} />
    <path d="M34 62c.5 4 2.5 6 6.5 6.5-4 .5-6 2.5-6.5 6.5-.5-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5z" style={{ fill: 'var(--c-text)' }} />
    <path d="M372 6c.5 4 2.5 6 6.5 6.5-4 .5-6 2.5-6.5 6.5-.5-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5z" style={{ fill: 'var(--c-text)' }} />
  </svg>
)
const CHEV14 = (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
const ESTRELA = (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="var(--c-acc-t)">
    <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z" />
  </svg>
)
const MEDALHA = (size: number) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" />
    <path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3L12 14.4l-2.6 1.4.5-3-2.2-2.1 3-.4z" />
  </svg>
)
const RAIO = (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M13 2.5L5 13.5h6l-1 8 8.5-11.5h-6z" />
  </svg>
)
const ICONE_ITEM: Record<string, (s: number) => ReactNode> = {
  medalha: MEDALHA,
  turbo: () => RAIO,
}

export default function ConquistaPage() {
  const t = useTreinoAtual()
  const { ready, view: db, preview, r } = t
  const cardRef = useRef<HTMLElement>(null)
  const cartao = r ? cartaoDe(db.settings, r) : null
  const acoes = useAcoesCartao(t, cartao)

  if (!ready) return <ScreenSkeleton header={false} cards={[130, 160, 210, 120]} />
  if (!r || !cartao) return <SemTreino titulo="Treino concluído" texto="A comemoração aparece quando você termina um treino: o que entrou no passe, a sequência do grupo e as missões." />

  const modo = db.settings.modoJogo
  const completo = modo === 'completo'
  const zen = modo === 'zen'
  const eu = S.me(db)
  const lp = levelProgress(eu.xp)
  const mp = missoesProntas(db)
  const prox = S.passe(db).proximoGratis
  const g = grupoDoCartao(db, r)
  const ap = apelidoGrupo(g)
  const fotoTopo = r.grupo?.capa ?? r.act.foto ?? '/fotos/hero.jpg'
  const altTopo = r.emGrupo ? `${nomesE(r.todos.map((p) => p.nome))} treinando juntos` : `${eu.nome} depois do treino`
  const itens = r.premios.flatMap(itensDoPremio)
  const prontos = r.premios.filter((p) => p.estado === 'pronto')
  const resumoComQuem = (
    <p className="c-row c-sm c-mute" style={{ position: 'relative', gap: 8, marginTop: 4 }}>
      {r.com.length > 0 && (
        <span className="c-stk">
          {r.com.slice(0, 3).map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.id} className="c-av xs g" src={p.foto} alt={p.nome} />
          ))}
        </span>
      )}
      <span>
        {r.com.length ? (
          <>
            Com <b style={{ color: 'var(--c-text)' }}>{nomesE(r.com.map((p) => p.nome))}</b> ·{' '}
          </>
        ) : (
          <>Sozinho · </>
        )}
        {r.km ? `${fmtKm(r.km)} km em ${tempoDo(r)}` : `${r.act.duracaoMin} min de ${r.modalidade.toLowerCase()}`}
      </span>
    </p>
  )
  const semXP = completo && r.xp === 0
  const picoXP = completo && r.xp > 0
  const frase = zen ? `Treino feito. Boa, ${eu.nome}.` : semXP ? `Mais um treino na conta, ${eu.nome}!` : `Brabo demais, ${eu.nome}! ${completo ? 'Você ganhou' : 'Olha o que entrou'}`
  const dadosCartao = dadosDoCartao(db, r, cartao)

  return (
    <Screen nav={false} label="Treino concluído">
      {/* foto do grupo sangrando no topo e sumindo no fundo do tema; texto branco só onde a foto está escurecida */}
      <div className="c-hero" style={{ height: 130, WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)', maskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fotoTopo} alt={altTopo} style={{ objectPosition: '50% 34%' }} />
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 1, background: 'linear-gradient(180deg, rgba(0,0,0,.4) 0%, rgba(0,0,0,.2) 50%, rgba(0,0,0,0) 70%)' }} />
        <div className="c-row c-sb" style={{ position: 'absolute', zIndex: 2, top: 14, left: 18, right: 10 }}>
          <span className="c-tag ov" style={{ height: 30, padding: '0 12px 0 9px', gap: 6 }}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
            Treino concluído · {r.dia.split(',')[0]}, {r.hora}
          </span>
          <Link href={R.inicio} aria-label="Fechar e voltar pro Início" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', background: 'rgba(0,0,0,.45)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Link>
        </div>
        <p className="c-b c-lg" style={{ position: 'absolute', zIndex: 2, left: 18, right: 18, top: 62, textAlign: 'center', color: '#FFFFFF', textShadow: '0 1px 8px rgba(0,0,0,.7)' }}>
          {frase}
        </p>
      </div>

      {/* 1. o pico da tela */}
      {picoXP && (
        <section className="c-col c-ctr" aria-label="XP ganho no treino" style={{ position: 'relative', gap: 6, marginTop: -30 }}>
          {CONFETE}
          <h1 className="c-row" style={{ position: 'relative', gap: 6, alignItems: 'baseline', color: 'var(--c-acc-t)' }}>
            <span className="c-num" style={{ fontSize: 'calc(84px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9, textShadow: '0 0 calc(30px * var(--c-glow)) color-mix(in srgb, var(--c-acc) 55%, transparent)' }}>+{fmtNum(r.xp)}</span>
            <span className="c-d" style={{ fontSize: 'calc(34px * var(--c-dz) * var(--c-fs))' }}>
              XP
            </span>
          </h1>
          {r.linhas.length > 0 && (
            <div className="c-g4" style={{ position: 'relative', width: '100%', gap: 0, marginTop: 4, gridTemplateColumns: `repeat(${Math.min(4, r.linhas.length)}, minmax(0, 1fr))` }}>
              {r.linhas.map((l, i) => (
                <div key={l.tipo} className="c-col c-ctr" style={{ gap: 2, borderLeft: i % 4 ? 'var(--c-bw) solid var(--c-div)' : undefined }}>
                  <span className="c-num" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>+{l.xp}</span>
                  <span className="c-xs c-mute">{l.label}</span>
                </div>
              ))}
            </div>
          )}
          {resumoComQuem}
        </section>
      )}
      {!picoXP && (
        <section className="c-col c-ctr" aria-label={zen || semXP ? 'O treino de hoje' : 'O que você ganhou'} style={{ position: 'relative', gap: 8, marginTop: -30 }}>
          {!zen && CONFETE}
          {zen || semXP ? (
            <div className="c-row" style={{ position: 'relative', gap: 22, alignItems: 'flex-end', justifyContent: 'center', width: '100%' }}>
              <span className="c-col c-ctr" style={{ gap: 2 }}>
                <span className="c-num" style={{ fontSize: 'calc(56px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9 }}>
                  {r.principal.valor}
                  <span style={{ fontSize: '.42em' }}> {r.principal.unidade}</span>
                </span>
                <span className="c-xs c-mute">{r.principal.rotulo}</span>
              </span>
              <span className="c-col c-ctr" style={{ gap: 2 }}>
                <span className="c-num" style={{ fontSize: 'calc(40px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9 }}>{tempoDo(r)}</span>
                <span className="c-xs c-mute">Tempo</span>
              </span>
              {r.ritmo && (
                <span className="c-col c-ctr" style={{ gap: 2 }}>
                  <span className="c-num" style={{ fontSize: 'calc(40px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9 }}>
                    {fmtRitmo(r.ritmo)}
                    <span style={{ fontSize: '.42em' }}>/km</span>
                  </span>
                  <span className="c-xs c-mute">Ritmo</span>
                </span>
              )}
            </div>
          ) : r.subiu ? (
            <div className="c-col c-ctr" style={{ position: 'relative', gap: 6 }}>
              <span className="c-fig a" style={{ width: 84, height: 84, borderRadius: 22, transform: 'rotate(calc(-6deg * var(--c-tilt)))' }}>
                {MEDALHA(34)}
              </span>
              <span className="c-lbl" style={{ color: 'var(--c-acc-t)' }}>
                Subiu no passe
              </span>
              <h1 className="c-d c-h1" style={{ textAlign: 'center' }}>
                {r.nomeNivel}
              </h1>
            </div>
          ) : (
            <div className="c-col c-ctr" style={{ position: 'relative', gap: 4 }}>
              <span className="c-row" style={{ gap: 6, alignItems: 'flex-end' }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)', marginBottom: 6 }}>
                  <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                </svg>
                <span className="c-num c-tf" style={{ fontSize: 'calc(76px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9 }}>{S.treinosDe(db).length}</span>
              </span>
              <span className="c-sm c-b">treinos na temporada</span>
            </div>
          )}
          {resumoComQuem}
          {semXP && (
            <p className="c-xs c-mute" style={{ position: 'relative', textAlign: 'center' }}>
              O XP de treino conta uma vez por dia: esse entrou na sua semana e no grupo.
            </p>
          )}
        </section>
      )}

      {/* 2. o que mudou no passe: só o que a pessoa ganhou na trilha grátis */}
      {!zen && r.subiu && (
        <section className="c-card hi" aria-label={`Passe da temporada: subiu pro ${completo ? `nível ${r.nivelDepois}, ` : ''}${r.nomeNivel}`}>
          {completo && (
            <div className="c-row" style={{ gap: 12 }}>
              <div className="c-row" style={{ gap: 4 }} aria-hidden="true">
                <div className="c-lvl sm" style={{ '--s': '30px', opacity: 0.45 } as Vars}>
                  <b>{r.nivelAntes}</b>
                </div>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </div>
              <div className="c-lvl" role="img" aria-label={`Nível ${r.nivelDepois} do passe`} style={{ '--s': '56px' } as Vars}>
                <small>Nível</small>
                <b>{r.nivelDepois}</b>
              </div>
              <div className="c-col c-f1" style={{ gap: 3 }}>
                <span className="c-lbl" style={{ color: 'var(--c-acc-t)' }}>
                  Subiu no passe
                </span>
                <span className="c-row c-d c-h2" style={{ gap: 6 }}>
                  {ESTRELA}
                  {r.nomeNivel}
                </span>
                <span className="c-xs c-mute">{r.marco ? `Marco do nível ${r.nivelDepois} de 50` : `Nível ${r.nivelDepois} de 50`}</span>
              </div>
            </div>
          )}
          {itens.length > 0 && (
            <div className="c-g2" role="list" aria-label={`Prêmios liberados${completo ? ` no nível ${r.nivelDepois}` : ''}`}>
              {itens.slice(0, 4).map((it, i) => (
                <div key={i} className="c-row" role="listitem" style={{ gap: 10, padding: '6px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                  <span className="c-lico a" style={{ width: 36, height: 36 }}>
                    {(ICONE_ITEM[it.tipo] ?? MEDALHA)(22)}
                  </span>
                  <span className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
                    <span className="c-sm c-b">{it.titulo}</span>
                    <span className="c-xs c-mute">{it.sub}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="c-col" style={{ gap: 4 }}>
            {completo && (
              <XPBar
                value={lp.feito}
                max={lp.total}
                gain={mp.xp}
                next={lp.proximo ?? undefined}
                label={`${lp.feito} de ${lp.total} XP no nível ${lp.nivel}.${mp.xp ? ` As missões prontas somam ${mp.xp}${mp.sobe ? ` e passam pro nível ${mp.nivel}` : ''}` : ''}`}
              />
            )}
            <div className="c-row c-sb c-xs" style={{ marginBottom: -12, gap: 8 }}>
              {completo && lp.nivel !== r.nivelDepois ? (
                // o treino já passou e o passe andou depois dele: a barra é a de agora, e diz isso
                <span className="c-tn">
                  <span className="c-mute">Agora no </span>
                  <b>nível {lp.nivel}</b>
                  <span className="c-mute">
                    {' '}
                    · faltam {fmtNum(lp.faltam)} {lp.proximo ? `pro ${lp.proximo}` : 'pra estrela'}
                  </span>
                </span>
              ) : completo ? (
                <span className="c-tn">
                  <b>{fmtNum(lp.feito)}</b>
                  <span className="c-mute">
                    {' '}
                    / {fmtNum(lp.total)} XP · faltam {fmtNum(lp.faltam)} {lp.proximo ? `pro ${lp.proximo}` : 'pra estrela'}
                  </span>
                </span>
              ) : (
                <span className="c-mute">{prox ? `Próximo: ${nomeDoNivel(prox.nivel)} · ${emTreinos(db, prox.faltam)}` : 'Trilha grátis completa'}</span>
              )}
              {prontos.length ? (
                <Link className="c-lk" href={R.passeAbrir} aria-label={`Abrir ${prontos.reduce((s, p) => s + p.itens.filter((x) => !x.aberto).length, 0)} prêmios${completo ? ` do nível ${r.nivelDepois}` : ''}`}>
                  Abrir prêmios
                  {CHEV14}
                </Link>
              ) : (
                <Link className="c-lk" href={R.passe}>
                  Ver no passe
                  {CHEV14}
                </Link>
              )}
            </div>
          </div>
        </section>
      )}
      {!zen && !r.subiu && (
        <Link className="c-card hi" href={R.passe} aria-label="Passe da temporada: ver o próximo prêmio grátis" style={{ gap: 8 }}>
          <span className="c-lbl" style={{ color: 'var(--c-acc-t)' }}>
            Passe da temporada
          </span>
          <span className="c-row" style={{ gap: 12 }}>
            {completo && (
              <span className="c-lvl" aria-hidden="true" style={{ '--s': '52px' } as Vars}>
                <small>Nível</small>
                <b>{lp.nivel}</b>
              </span>
            )}
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-d c-h2">{prox ? `Próximo: ${nomeDoNivel(prox.nivel)}` : 'Trilha grátis completa'}</span>
              <span className="c-xs c-mute">{prox ? (completo ? `faltam ${fmtNum(prox.faltam)} XP` : emTreinos(db, prox.faltam)) : 'Agora é a trilha extra'}</span>
            </span>
          </span>
          {completo && <XPBar value={lp.feito} max={lp.total} gain={mp.xp} label={`${lp.feito} de ${lp.total} XP no nível ${lp.nivel}`} />}
        </Link>
      )}

      {/* 3. sequência e missões prontas */}
      {!zen && (
        <div className="c-g2">
          {r.sequencia && r.sequencia.semanas > 0 && g ? (
            <Link className="c-card" href={R.grupo(g.id)} aria-label={`Sequência ${deGrupo(g.nome)}: ${r.sequencia.semanas} semanas seguidas${r.sequencia.subiu ? `, era ${r.sequencia.era}` : ''}. Ver o grupo`} style={{ gap: 4, padding: '12px 14px' }}>
              <span className="c-lbl">Sequência</span>
              <span className="c-row" style={{ gap: 6, alignItems: 'flex-end' }}>
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)', marginBottom: 4 }}>
                  <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                </svg>
                <span className="c-num c-tf" style={{ fontSize: 'calc(44px * var(--c-dz) * var(--c-fs))' }}>
                  {r.sequencia.semanas}
                </span>
                <span className="c-col" style={{ gap: 0, paddingBottom: 1 }}>
                  <span className="c-sm c-b">{r.sequencia.semanas === 1 ? 'semana' : 'semanas'}</span>
                  <span className="c-xs c-mute">seguidas</span>
                </span>
              </span>
              <span className="c-xs c-mute">
                {g.nome}
                <br />
                {r.sequencia.subiu ? `era ${r.sequencia.era} · subiu hoje` : r.desafio ? `desafio ${r.desafio.feitos}/${r.desafio.meta}` : 'segue contando'}
              </span>
            </Link>
          ) : (
            <Link className="c-card" href={R.evolucao} aria-label="Sua temporada em treinos. Ver a evolução" style={{ gap: 4, padding: '12px 14px' }}>
              <span className="c-lbl">Temporada</span>
              <span className="c-num c-tf" style={{ fontSize: 'calc(44px * var(--c-dz) * var(--c-fs))' }}>
                {S.resumoTemporada(db).treinos}
              </span>
              <span className="c-xs c-mute">treinos · ver a evolução</span>
            </Link>
          )}
          {mp.quantas > 0 ? (
            <Link className="c-card" href={R.missoes} aria-label={`Missões prontas${completo ? `: mais ${mp.xp} XP pra resgatar` : ''}.${mp.figurinhas.length ? ` Resgatar leva à figurinha ${mp.figurinhas.join(' e ')}, ${mp.album.ganhas} de ${mp.album.total} no álbum.` : ''} Ver missões`} style={{ gap: 4, padding: '12px 14px' }}>
              <span className="c-lbl">Missões prontas</span>
              <span className="c-row" style={{ gap: 10 }}>
                <span className="c-fig sm soon" aria-hidden="true" style={{ width: 46, height: 46, borderRadius: 13 }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
                  </svg>
                  <span className="c-pin" style={{ width: 18, height: 18 }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                  </span>
                </span>
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  {completo ? (
                    <>
                      <span className="c-num c-ta" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>+{mp.xp}</span>
                      <span className="c-xs c-mute">{mp.sobe ? `leva ao ${mp.nivel}` : 'pra resgatar'}</span>
                    </>
                  ) : (
                    <>
                      <span className="c-num c-ta" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>{mp.quantas}</span>
                      <span className="c-xs c-mute">pra resgatar</span>
                    </>
                  )}
                </span>
              </span>
              <span className="c-xs c-mute">
                {mp.figurinhas.length ? (
                  <>
                    <b style={{ color: 'var(--c-text)' }}>{mp.figurinhas[0]}</b>
                    <br />
                    figurinha · álbum {mp.album.ganhas}/{mp.album.total}
                  </>
                ) : (
                  <>
                    Resgate no passe
                    <br />
                    álbum {mp.album.ganhas}/{mp.album.total}
                  </>
                )}
              </span>
            </Link>
          ) : (
            <Link className="c-card" href={R.perfil} aria-label={`Álbum da temporada: ${S.album(db).ganhas} de ${S.album(db).total} figurinhas. Ver o álbum`} style={{ gap: 4, padding: '12px 14px' }}>
              <span className="c-lbl">Álbum</span>
              <span className="c-row" style={{ gap: 6, alignItems: 'flex-end' }}>
                <span className="c-num c-ta" style={{ fontSize: 'calc(44px * var(--c-dz) * var(--c-fs))' }}>{S.album(db).ganhas}</span>
                <span className="c-sm c-b" style={{ paddingBottom: 4 }}>
                  de {S.album(db).total}
                </span>
              </span>
              <span className="c-xs c-mute">{S.album(db).proxima ? `Próxima: ${S.album(db).proxima!.nome}` : 'Álbum completo'}</span>
            </Link>
          )}
        </div>
      )}

      {/* 4. postar e mandar: o cartão do story não mostra XP nem nível */}
      <div className="c-col c-mta" style={{ gap: 10 }}>
        <Link className="c-btn" href={R.cartao}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" strokeDasharray="4 2.5" />
            <path d="M12 8.5v7M8.5 12h7" />
          </svg>
          Postar nos stories
        </Link>
        <div className="c-g2">
          <button type="button" className="c-btn sec sm" onClick={acoes.mandar} style={{ padding: '0 10px', gap: 8 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5h16v11H9l-5 4z" />
            </svg>
            Mandar {ap.no}
          </button>
          <button type="button" className="c-btn sec sm" onClick={() => acoes.salvar(cardRef.current)} disabled={!!acoes.ocupado} aria-busy={acoes.ocupado === 'salvar'} style={{ padding: '0 10px', gap: 8 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
            </svg>
            {acoes.ocupado === 'salvar' ? 'Salvando…' : 'Salvar cartão'}
          </button>
        </div>
        <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
          O cartão sai com {r.emGrupo ? `a foto ${ap.no.replace(/^n/, 'd')}` : 'a sua foto'}
          {zen ? '' : ' · XP e nível ficam só com você'}
        </p>
        {preview && <NotaPrevia />}
      </div>

      {/* o cartão que sai na imagem (fora da tela, só pra gerar o PNG) */}
      <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <Cartao ref={cardRef} dados={dadosCartao} ajustes={cartao} adesivos={adesivosDisponiveis(db, r)} pos={(id) => posDe(db.settings, id)} zen={zen} fundos={fundosDisponiveis(db)} />
      </div>
    </Screen>
  )
}
