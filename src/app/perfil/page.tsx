'use client'
// CPerfil · /perfil — a vitrine (o que o grupo vê), o cartão de jogador (patente só pelo nome + temporada
// e estrelas), a semana, o álbum, os últimos treinos e os atalhos. Respeita Zen, Leve e Completo.
import Link from 'next/link'
import { useState, type CSSProperties } from 'react'
import { DemoLink, Screen, ScreenSkeleton, XPBar, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { XP, fmtNum, horaCurta, semanaDaTemporada, treinosParaXP } from '@/lib/economy'
import type { Activity } from '@/lib/types'
import { Figurinha } from './_components/Figurinha'
import { Moldura, SeloSequencia } from './_components/Moldura'
import { AlbumSheet, CompartilharPerfilSheet, ConvidarSheet, MetaSheet, SalvasSheet, TreinoSheet } from './_components/Folhas'
import { ContaSheet } from '@/app/config/_components/Folhas'
import { faltaProNivel, diaCurto, diaMes, diaPorExtenso, intervaloCurto, juntar, nomeDaCapa, emTreinos, nomeDoMarco, posDaCapa, tempoTreino, tituloTreino, unidadeDe, vitrineDe, vitrinePersonalizada } from './_lib/perfil'
import { deArt, gEu } from '@/lib/pessoa'

const fs = (px: number): CSSProperties => ({ fontSize: `calc(${px}px * var(--c-dz) * var(--c-fs))` })
const Estrela = ({ tipo }: { tipo: 'cheia' | 'proxima' | 'vazia' }) => (
  <svg
    aria-hidden="true"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill={tipo === 'cheia' ? 'var(--c-acc)' : tipo === 'proxima' ? 'var(--c-acc-soft)' : 'none'}
    stroke={tipo === 'cheia' ? 'var(--c-acc)' : tipo === 'proxima' ? 'var(--c-acc-t)' : 'var(--c-line2)'}
    strokeWidth={tipo === 'proxima' ? 2 : 1.6}
    strokeLinejoin="round"
  >
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </svg>
)
const IcoGrupo = ({ c = 'var(--c-grp-t)' }: { c?: string }) => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.4" strokeLinecap="round">
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
    <circle cx="17" cy="9" r="2.5" />
  </svg>
)
const IcoSolo = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-solo-t)" strokeWidth="2.4" strokeLinecap="round">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
  </svg>
)
const Chev = () => (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
const IcoModalidade = ({ m }: { m: Activity['modalidade'] }) =>
  m === 'academia' ? (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
    </svg>
  ) : m === 'natacao' ? (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 16c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 20c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 12l3-5 4 2 2-3" />
      <circle cx="17" cy="4" r="1.6" />
    </svg>
  ) : m === 'caminhada' ? (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="13" cy="4.5" r="2" />
      <path d="M10 21l2-6-2-3 1-4 3 3 3 1M11 8l-3 2-1 4M12 15l3 6" />
    </svg>
  ) : (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="14" cy="5" r="2" />
      <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
    </svg>
  )

export default function Perfil() {
  const { db, ready } = useDB()
  const modo = useModoJogo()
  const [folha, setFolha] = useState<null | 'meta' | 'album' | 'convidar' | 'compartilhar' | 'salvas' | 'conta'>(null)
  const [treinoAberto, setTreinoAberto] = useState<Activity | null>(null)
  if (!ready) return <ScreenSkeleton nav="perfil" padTop={52} />

  const me = S.me(db)
  const v = vitrineDe(db)
  const un = unidadeDe(db)
  const pat = S.patente(db)
  const ps = S.passe(db)
  const est = S.estrelasDosMarcos(db)
  const agora = S.treinoDeAgora(db)
  const prev = S.previsaoXP(db, agora?.session.id ?? null)
  const temp = S.resumoTemporada(db)
  const grupos = S.meusGrupos(db)
  const g = grupos[0]
  const seq = g ? S.sequencia(db, g.id) : null
  const des = g ? S.desafioDaSemana(db, g.id) : null
  const meta = S.metaPessoal(db)
  const semana = S.resumoSemana(db)
  const al = S.album(db)
  const ultimos = S.ultimosTreinos(db, 2)
  const temporada = S.temporadaAgora(db)
  const capa = nomeDaCapa(me.capa)
  const personalizado = vitrinePersonalizada(db, me)
  const salvas = db.tips.filter((t) => t.salva).length + db.recipes.filter((r) => r.salva).length
  const temasLiberados = db.inventory.temas.length
  const lp = ps.progresso
  const marcoNome = est.proximo ? nomeDoMarco(db, est.proximo) || est.proximoNome : est.proximoNome

  // os 3 números da vitrine (o nível do passe só aparece no Completo)
  const numeros = v.numeros.filter((n) => n.id !== 'nivelPasse' || modo.completo)
  const tituloNome = modo.passe ? v.titulo?.nome ?? null : null
  const figs = modo.passe ? v.figurinhas : []

  // semana: a meta pessoal x o desafio do grupo
  const semanasDesde = meta.semanas.filter((s) => s.semana >= semanaDaTemporada(me.desde))
  // a semana de agora só entra na conta quando a meta já foi batida
  const contadas = semanasDesde.filter((s) => !s.atual || s.batida)
  const batidas = contadas.filter((s) => s.batida).length
  const passos: { tipo: 'g' | 's' | 'nx'; rotulo: string; sozinho?: boolean; hoje?: boolean }[] = []
  if (des) {
    for (let i = 0; i < des.meta; i++) {
      const d = des.dias[i]
      if (d) passos.push({ tipo: d.emGrupo ? 'g' : 's', rotulo: d.sigla.charAt(0).toUpperCase() + d.sigla.slice(1), sozinho: !d.emGrupo })
      else if (i === des.dias.length && agora && !des.fechou) passos.push({ tipo: 'nx', rotulo: `Hoje, ${horaCurta(agora.session.inicio)}`, hoje: true })
      else passos.push({ tipo: 'nx', rotulo: '' })
    }
  } else {
    const dias = semana.dias.filter((d) => d.treinos.length)
    for (let i = 0; i < Math.max(meta.meta, dias.length); i++) {
      const d = dias[i]
      if (d) passos.push({ tipo: d.tipo === 'grupo' ? 'g' : 's', rotulo: d.sigla.charAt(0).toUpperCase() + d.sigla.slice(1), sozinho: d.tipo !== 'grupo' })
      else if (i === dias.length && agora) passos.push({ tipo: 'nx', rotulo: `Hoje, ${horaCurta(agora.session.inicio)}`, hoje: true })
      else passos.push({ tipo: 'nx', rotulo: '' })
    }
  }
  const passosLabel = passos.length
    ? `Seus treinos da semana: ${passos
        .filter((p) => p.tipo !== 'nx')
        .map((p) => `${p.rotulo.toLowerCase()} ${p.sozinho ? gEu(db, 'sozinho', 'sozinha') : 'em grupo'}`)
        .join(', ') || 'nenhum ainda'}${passos.some((p) => p.hoje) ? '; falta o de hoje' : ''}`
    : ''
  const desTexto = !des
    ? ''
    : des.fechou
      ? 'Fechou! Todo mundo junto'
      : agora && prev.fechaDesafio
        ? `Fecha hoje, ${horaCurta(agora.session.inicio)}`
        : des.faltam > 0
          ? `Falta${des.faltam > 1 ? 'm' : ''} ${des.faltam} ${des.faltam === 1 ? 'treino seu' : 'treinos seus'}`
          : 'Sua parte tá feita'
  const premioDesafio = modo.completo ? `+${des?.challenge.premio.xp ?? XP.desafio} XP` : modo.leve ? 'Figurinha' : null

  // álbum: a última ganha e as 2 próximas (no fim, as 3 últimas)
  const ganhas = al.lista.filter((s) => s.tenho)
  const faltam = al.lista.filter((s) => !s.tenho)
  const tresAlbum = faltam.length ? [...ganhas.slice(-1), ...faltam.slice(0, 3 - Math.min(1, ganhas.length))] : ganhas.slice(-3)

  return (
    <Screen nav="perfil">
      {/* capa escolhida na Vitrine. No topo: personalizar o app, compartilhar e ajustes */}
      <div style={{ position: 'relative', flex: 'none', height: 168, margin: '-52px -18px 0' }}>
        <img
          src={me.capa}
          alt={`Capa escolhida por ${me.nome}: ${capa.nome}`}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: me.capa === '/fotos/grupo.jpg' ? '50% 42%' : posDaCapa(me.capa), WebkitMaskImage: 'linear-gradient(180deg, black 0%, black 50%, transparent 100%)', maskImage: 'linear-gradient(180deg, black 0%, black 50%, transparent 100%)' }}
        />
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.42) 0%, rgba(0,0,0,0) 48%)' }} />
        <div className="c-row" style={{ position: 'absolute', zIndex: 1, top: 38, left: 18, right: 14, gap: 8, justifyContent: 'flex-end' }}>
          <div className="c-row" style={{ gap: 8 }}>
            <Link className="c-icobtn sm" href={R.personalizar} aria-label="Personalizar o app: tema, cores e o que aparece no Início">
              <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H16a5 5 0 0 0 5-5c0-3.9-4-6.7-9-6.7z" />
                <circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" />
                <circle cx="10.5" cy="7.5" r="1.1" fill="currentColor" />
                <circle cx="15" cy="7.8" r="1.1" fill="currentColor" />
              </svg>
            </Link>
            <button type="button" className="c-icobtn sm" aria-label="Compartilhar perfil" onClick={() => setFolha('compartilhar')}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 13v6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6M12 3v12M7 8l5-5 5 5" />
              </svg>
            </button>
            <Link className="c-icobtn sm" href={R.config} aria-label="Privacidade e ajustes">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* a vitrine (o que o grupo vê): foto com a moldura, sequência, 3 figurinhas, nome, título, bio e 3 números */}
      <section className="c-col" aria-labelledby="perfil-nome" style={{ gap: 0, marginTop: -88, position: 'relative', zIndex: 2 }}>
        <div className="c-row" style={{ alignItems: 'flex-end', gap: 10 }}>
          {/* tocar na foto abre "Editar perfil" (foto do celular ou da câmera, nome, como te chamam, cidade, bairro, o que treina) */}
          <button type="button" onClick={() => setFolha('conta')} aria-label="Editar perfil: foto, nome, bairro e o que você treina" style={{ padding: 0, border: 0, background: 'none', color: 'inherit', cursor: 'pointer', display: 'flex', flex: 'none', borderRadius: '50%' }}>
            <Moldura id={me.moldura} variante="perfil" foto={me.foto} size={104} anel={4} aro="var(--c-bg)" aroW={4} alt={`Foto ${deArt(me)} ${me.nome}${v.moldura ? ` com a moldura ${v.moldura.nome}` : ''}`}>
              {modo.passe && seq && seq.semanas > 0 ? <SeloSequencia semanas={seq.semanas} grande label={`Sequência do ${g!.nome}: ${seq.semanas} ${seq.semanas === 1 ? 'semana' : 'semanas'}`} /> : null}
            </Moldura>
          </button>
          {figs.length ? (
            <div className="c-f1" role="group" aria-label={`${figs.length} figurinhas em destaque do Álbum da Temporada: ${juntar(figs.map((f) => f.nome))}`} style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-start', gap: 2 }}>
              {figs.map((f, i) => (
                <div key={f.id} className="c-col c-ctr" style={{ width: 74, gap: 7 }}>
                  <Figurinha s={f} lado={62} giro={i === 1 ? 7 : i === 2 ? -5 : 0} />
                  <span className="c-xs c-b" style={{ lineHeight: 1.2, textAlign: 'center' }}>
                    {f.nome.replace(' T1', '')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <span className="c-f1" />
          )}
        </div>

        <div className="c-row c-wrap" style={{ gap: '6px 10px', marginTop: 20 }}>
          <h1 id="perfil-nome" className="c-d c-x" style={{ lineHeight: 1 }}>
            {me.nome}
          </h1>
          {tituloNome ? (
            <span className="c-tag a" role="img" aria-label={`Título: ${tituloNome}, ganho no passe`} style={{ height: 28, padding: '0 11px 0 8px', fontSize: 'calc(12px * var(--c-fs))', background: 'linear-gradient(var(--c-acc-soft), var(--c-acc-soft)), var(--c-card)' }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="9" r="5" />
                <path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5" />
              </svg>
              <span aria-hidden="true">{tituloNome}</span>
            </span>
          ) : null}
        </div>
        {me.bio ? (
          <p className="c-sm" style={{ marginTop: 8 }}>
            {me.bio}
          </p>
        ) : null}
        <p className="c-row c-xs c-mute" style={{ gap: 5, marginTop: 4 }}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
            <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
          <span>
            {me.vitrineExtras?.cidade !== false ? <b style={{ color: 'var(--c-text)' }}>{`${me.cidade}, RJ`}</b> : null}
            {`${me.vitrineExtras?.cidade !== false ? ' · n' : 'N'}o app desde ${diaPorExtenso(me.desde)}`}
          </span>
        </p>
        {grupos.length ? (
          <nav className="c-row c-wrap" aria-label="Seus grupos" style={{ gap: 8, marginTop: 10 }}>
            {grupos.map((gr) => {
              const outros = S.membros(db, gr.id).filter((p) => p.id !== db.meId).slice(0, 2)
              return (
                <Link key={gr.id} className="c-chip" href={R.grupo(gr.id)} style={{ padding: '0 14px 0 6px' }}>
                  <span className="c-stk" aria-hidden="true">
                    {outros.map((p) => (
                      <img key={p.id} className="c-av xs g" src={p.foto} alt="" />
                    ))}
                  </span>
                  {gr.nome}
                </Link>
              )
            })}
          </nav>
        ) : (
          <Link className="c-chip" href={R.grupos} style={{ marginTop: 10, alignSelf: 'flex-start' }}>
            Entrar num grupo
          </Link>
        )}

        {/* os 3 números da vitrine: presença, nunca velocidade */}
        <div className="c-g3" style={{ gap: 0, marginTop: 12, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          {numeros.map((n, i) => (
            <div key={n.id} className="c-col" style={{ gap: 3, ...(i ? { paddingLeft: 14, borderLeft: 'var(--c-bw) solid var(--c-div)' } : null) }}>
              <span className={`c-num${n.id === 'emGrupo' ? ' c-tg' : n.id === 'sozinho' ? ' c-ts' : ''}`} style={fs(38)}>
                {n.valor}
              </span>
              <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
                {n.id === 'emGrupo' ? <i className="c-dot" /> : n.id === 'sozinho' ? <i className="c-dot s" /> : null}
                {n.label}
              </span>
            </div>
          ))}
        </div>
        <div className="c-row" style={{ gap: 10, marginTop: 8 }}>
          <div className="c-row c-f1" role="img" aria-label={`Desde ${diaPorExtenso(temp.desde)}: ${temp.emGrupo} treinos em grupo e ${temp.sozinho} ${gEu(db, 'sozinho', 'sozinha')}`} style={{ gap: 3 }}>
            {temp.treinos ? (
              <>
                {temp.emGrupo ? (
                  <div className="c-bar" style={{ flex: temp.emGrupo }}>
                    <i style={{ width: '100%' }} />
                  </div>
                ) : null}
                {temp.sozinho ? (
                  <div className="c-bar s" style={{ flex: temp.sozinho }}>
                    <i style={{ width: '100%' }} />
                  </div>
                ) : null}
              </>
            ) : (
              <div className="c-bar" style={{ flex: 1 }}>
                <i style={{ width: '0%' }} />
              </div>
            )}
          </div>
          <span className="c-xs c-mute" style={{ flex: 'none' }}>
            {temp.treinos ? (
              <>
                <b className="c-tg">{`${temp.pctGalera}%`}</b> com a galera
              </>
            ) : (
              'O 1º treino vem aí'
            )}
          </span>
        </div>

        {/* ponto de personalização desta tela: a vitrine é o que o grupo vê */}
        <div className="c-row" style={{ gap: 8, marginTop: 6 }}>
          {personalizado ? (
            <span className="c-custom" style={{ background: 'linear-gradient(var(--c-sel-soft), var(--c-sel-soft)), var(--c-card)' }}>
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 20h4L19 9l-4-4L4 16z" />
              </svg>
              Personalizado
            </span>
          ) : (
            <span className="c-tag" style={{ height: 24 }}>
              Padrão
            </span>
          )}
          <span className="c-xs c-mute c-f1">{me.quemVeVitrine === 'eu' ? 'Só você vê' : me.quemVeVitrine === 'link' ? 'Assim quem tem o link vê' : 'Assim o grupo vê'}</span>
          <Link className="c-lk" href={R.vitrine} aria-label="Editar vitrine: capa, moldura, título, figurinhas e números que o grupo vê">
            Editar vitrine
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </section>

      {/* cartão de jogador: patente da vida (só o nome) + temporada, com os marcos em estrela. Some no Zen */}
      {modo.passe ? (
        <section className="c-card hi" aria-label={`Cartão de jogador: patente ${pat.atual.nome}${modo.completo ? `, Temporada ${ps.temporada.numero} nível ${ps.nivel}` : `, Temporada ${ps.temporada.numero}`}`} style={{ gap: 12 }}>
          <div className="c-row" style={{ gap: 14 }}>
            <span className="c-lico a" aria-hidden="true" style={{ width: 60, height: 60, borderRadius: 18 }}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2.5l7.5 3v5.6c0 4.6-3.2 8.3-7.5 10.4-4.3-2.1-7.5-5.8-7.5-10.4V5.5z" />
                <path d="M8 9.5l4 2.4 4-2.4M8 13.6l4 2.4 4-2.4" />
              </svg>
            </span>
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-lbl">Sua patente · nunca zera</span>
              <span className="c-d c-h1" style={fs(32)}>
                {pat.atual.nome}
              </span>
              <span className="c-xs c-mute">
                A próxima é <b style={{ color: 'var(--c-text)' }}>{pat.proxima.nome}</b>
              </span>
            </div>
          </div>
          <hr className="c-hr" />
          {/* temporada: o nível do passe e as estrelas (os 10 marcos: 5, 10 ... 50) */}
          <div className="c-row" style={{ gap: 14 }}>
            {modo.completo ? (
              <div className="c-lvl" role="img" aria-label={`Nível ${ps.nivel} do passe`}>
                <small>Nível</small>
                <b>{ps.nivel}</b>
              </div>
            ) : null}
            <div className="c-col c-f1" style={{ gap: 5 }}>
              <div className="c-row c-sb c-wrap" style={{ gap: '2px 8px' }}>
                <span className="c-lbl">{`Temporada ${ps.temporada.numero} · ${ps.temporada.nome}`}</span>
                <span className="c-xs c-mute">{temporada.terminou ? 'encerrada' : `até ${diaMes(ps.temporada.fim)}`}</span>
              </div>
              <div
                role="img"
                aria-label={`Estrelas da temporada: ${est.feitos} de ${est.total}${est.proximo ? (modo.completo ? `. A ${est.feitos + 1}ª é no nível ${est.proximo}, ${marcoNome}` : `. A próxima é ${marcoNome}`) : '. Trilha fechada'}`}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: 1, justifyItems: 'center' }}
              >
                {Array.from({ length: est.total }, (_, i) => (
                  <Estrela key={i} tipo={i < est.feitos ? 'cheia' : i === est.feitos ? 'proxima' : 'vazia'} />
                ))}
              </div>
              <span className="c-xs c-mute">
                <b className="c-ta">{`${est.feitos} de ${est.total}`}</b>
                {' estrelas'}
                {est.proximo ? (
                  modo.completo ? (
                    <>
                      {` · a ${est.feitos + 1}ª é no ${est.proximo}, `}
                      <b style={{ color: 'var(--c-text)' }}>{marcoNome}</b>
                    </>
                  ) : (
                    <>
                      {` · a próxima vem ${emTreinos(treinosParaXP(db, faltaProNivel(db, est.proximo)))}, `}
                      <b style={{ color: 'var(--c-text)' }}>{marcoNome}</b>
                    </>
                  )
                ) : (
                  <> · trilha fechada</>
                )}
              </span>
            </div>
          </div>
          {modo.completo ? (
            <div className="c-col" style={{ gap: 6 }}>
              <div className="c-row" style={{ gap: 8 }}>
              <XPBar
                className="c-f1"
                value={lp.feito}
                max={lp.total}
                gain={prev.total}
                label={`${fmtNum(lp.feito)} de ${fmtNum(lp.total)} XP no ${lp.naTrilhaExtra ? 'caminho da próxima estrela' : `nível ${lp.nivel}`}${prev.total ? `. ${agora ? `${agora.session.titulo} pode` : 'Hoje pode'} somar ${prev.total}${prev.sobeNivel ? ` e passar pro nível ${prev.nivelDepois}` : ''}` : ''}`}
              />
              {lp.proximo ? (
                <>
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--c-acc-t)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                  <div className="c-lvl sm" role="img" aria-label={`Nível ${lp.proximo}${nomeDoMarco(db, lp.proximo) ? `, ${nomeDoMarco(db, lp.proximo)}` : ''}`} style={{ '--s': '32px', opacity: 0.55 } as CSSProperties}>
                    <b>{lp.proximo}</b>
                  </div>
                </>
              ) : null}
              </div>
              <div className="c-row c-sb c-xs" style={{ gap: 8 }}>
                <span className="c-tn">
                  <b>{fmtNum(lp.feito)}</b>
                  <span className="c-mute">{` / ${fmtNum(lp.total)} XP · faltam ${fmtNum(lp.faltam)}`}</span>
                </span>
                {prev.total ? (
                  <span className="c-ta c-b" style={{ textAlign: 'right' }}>
                    +{prev.total} hoje{prev.sobeNivel ? ` passa pro ${prev.nivelDepois}` : ''}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
          {/* rodapé: o passe (ganhos e o que está esperando). Premium só aparece dentro do Passe */}
          <Link className="c-row" href={R.passe} style={{ gap: 12, minHeight: 60, margin: '-2px -16px -16px', padding: '8px 16px', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <span className="c-lico a" style={{ width: 36, height: 36 }} aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
                <path d="M14 7v2M14 12v1M14 16v1" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-sm c-b">
                Passe · {ps.gratisGanhos} {ps.gratisGanhos === 1 ? 'prêmio ganho' : 'prêmios ganhos'}
              </span>
              <span className="c-xs c-mute">{textoEsperando(ps.esperando, ps.prontos.length)}</span>
            </span>
            <Chev />
          </Link>
        </section>
      ) : (
        <section className="c-card" aria-label="Modo Zen" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Modo Zen</span>
            <span className="c-xs c-mute">Sem XP, passe e pódio. Seus treinos e seus grupos continuam aqui.</span>
          </span>
          <Link className="c-lk" href={R.jogo}>
            Mudar modo
          </Link>
        </section>
      )}

      {/* sua semana: meta pessoal x desafio do grupo (o calendário mora no Início) */}
      <section className="c-card" aria-label={`Sua semana: meta pessoal${des ? ` e desafio do ${g?.nome}` : ''}`} style={{ gap: 10 }}>
        <div className="c-row c-sb" style={{ minHeight: 44, margin: 'calc(var(--c-pad) * -.75) 0 calc(var(--c-pad) * -.6)' }}>
          <span className="c-lbl">Semana · {intervaloCurto(semana.de, semana.ate)}</span>
          <button type="button" className="c-lk" aria-label="Mudar sua meta da semana" onClick={() => setFolha('meta')}>
            Mudar meta
          </button>
        </div>
        <div className="c-g2" style={{ gap: 0 }}>
          <div className="c-col" style={{ gap: 2, paddingRight: 12 }}>
            <span className="c-sm c-mute">Sua meta</span>
            <span className="c-num" style={fs(40)}>
              {Math.min(meta.feitos, meta.meta)}
              <span className="c-mute" style={{ fontSize: '.5em' }}>
                /{meta.meta}
              </span>
            </span>
            <span className="c-row c-sm c-b" style={{ gap: 5 }}>
              {meta.batida ? (
                <>
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                  Meta batida
                </>
              ) : (
                `Falta${meta.meta - meta.feitos > 1 ? 'm' : ''} ${meta.meta - meta.feitos} ${meta.meta - meta.feitos === 1 ? 'dia' : 'dias'}`
              )}
            </span>
          </div>
          <div className="c-col" style={{ gap: 2, paddingLeft: 14, borderLeft: 'var(--c-bw) solid var(--c-div)' }}>
            {des && g ? (
              <>
                <span className="c-sm c-mute">Desafio {deDo(g.nome)}</span>
                <span className="c-row" style={{ gap: 8 }}>
                  <span className="c-num c-tg" style={fs(40)}>
                    {Math.min(des.meus, des.meta)}
                    <span className="c-mute" style={{ fontSize: '.5em' }}>
                      /{des.meta}
                    </span>
                  </span>
                  {premioDesafio ? (
                    <span className="c-tag a" style={{ height: 24 }}>
                      {premioDesafio}
                    </span>
                  ) : null}
                </span>
                <span className="c-sm c-b">{desTexto}</span>
              </>
            ) : (
              <>
                <span className="c-sm c-mute">Treinos na semana</span>
                <span className="c-num c-tg" style={fs(40)}>
                  {semana.treinos}
                </span>
                <span className="c-sm c-b">{semana.emGrupo ? `${semana.emGrupo} em grupo` : grupos.length ? 'Bora treinar junto' : 'Sem grupo ainda'}</span>
              </>
            )}
          </div>
        </div>
        {passos.length ? (
          <div className="c-col" style={{ gap: 7 }}>
            <div className="c-steps" role="img" aria-label={passosLabel}>
              {passos.map((p, i) => (
                <i key={i} className={p.tipo === 's' ? 's' : p.tipo === 'nx' ? 'nx' : undefined} />
              ))}
            </div>
            <div className="c-xs c-mute" aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${passos.length}, minmax(0, 1fr))`, gap: 6, textAlign: 'center' }}>
              {passos.map((p, i) =>
                p.tipo === 'nx' ? (
                  <span key={i} className="c-b" style={{ color: 'var(--c-text)', whiteSpace: 'nowrap' }}>
                    {p.rotulo}
                  </span>
                ) : (
                  <span key={i} className="c-row c-ctr" style={{ gap: 4 }}>
                    {p.sozinho ? <IcoSolo /> : <IcoGrupo />}
                    {p.rotulo}
                  </span>
                ),
              )}
            </div>
          </div>
        ) : null}
        {contadas.length ? (
          <div className="c-row c-sb" style={{ gap: 10, paddingTop: 8, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <span className="c-xs">
              <b>{`${batidas} de ${contadas.length}`}</b> <span className="c-mute">{contadas.length === 1 ? 'semana com a meta batida' : 'semanas com a meta batida'}</span>
            </span>
            <div
              className="c-row"
              role="img"
              aria-label={`Semanas da temporada: meta batida em ${batidas} de ${contadas.length}${semanasDesde.filter((s) => !s.batida && !s.atual).length ? `, ficou de fora: ${semanasDesde.filter((s) => !s.batida && !s.atual).map((s) => `${s.semana}ª`).join(', ')}` : ''}`}
              style={{ gap: 3, alignItems: 'flex-end' }}
            >
              {semanasDesde.map((s) => (
                <i key={s.semana} style={{ width: 8, height: s.atual ? 22 : 18, borderRadius: 3, ...(s.batida ? { background: 'var(--c-text)' } : { background: 'var(--c-card2)', boxShadow: 'inset 0 0 0 1.5px var(--c-line2)' }) }} />
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* álbum da temporada: 16 figurinhas da trilha grátis (fecha no 50). Some no Zen */}
      {modo.passe ? (
        <section className="c-card" aria-labelledby="album-t" style={{ gap: 10 }}>
          <div className="c-row c-sb" style={{ minHeight: 44, margin: 'calc(var(--c-pad) * -.75) 0 calc(var(--c-pad) * -.6)' }}>
            <h2 id="album-t" className="c-lbl">
              Álbum da temporada
            </h2>
            <button type="button" className="c-lk" aria-expanded={folha === 'album'} onClick={() => setFolha('album')}>
              Ver as {al.total}
            </button>
          </div>
          <div className="c-row" style={{ gap: 12 }}>
            <span className="c-num" style={fs(38)}>
              {al.ganhas}
              <span className="c-mute" style={{ fontSize: '.5em' }}>
                /{al.total}
              </span>
            </span>
            <div className="c-col c-f1" style={{ gap: 6 }}>
              <div className="c-steps" role="img" aria-label={`${al.ganhas} de ${al.total} figurinhas da temporada`} style={{ gap: 3 }}>
                {al.lista.map((s) => (s.tenho ? <i key={s.id} style={{ background: 'var(--c-text)' }} /> : <i key={s.id} className="nx" />))}
              </div>
              <span className="c-xs c-mute">
                {al.ganhas === al.total ? (
                  <>
                    Completo: moldura <b style={{ color: 'var(--c-text)' }}>Álbum completo</b> é sua
                  </>
                ) : (
                  <>
                    {`Fecha ${modo.completo ? 'no 50' : 'no fim da trilha'}: moldura `}
                    <b style={{ color: 'var(--c-text)' }}>Álbum completo</b>
                  </>
                )}
              </span>
            </div>
          </div>
          <div className="c-g3" style={{ gap: 10, alignItems: 'start' }}>
            {tresAlbum.map((s) => {
              const ehProxima = !s.tenho && s.id === al.proxima?.id
              const estado = s.tenho ? 'ganha' : ehProxima ? 'logo' : 'trava'
              const sub = s.tenho
                ? modo.completo
                  ? `ganhou no ${s.nivel}`
                  : 'ganha'
                : modo.completo
                  ? `${s.raro ? 'rara · ' : ''}sai no ${s.nivel}`
                  : ehProxima
                    ? emTreinos(treinosParaXP(db, al.proxima!.faltam))
                    : s.raro
                      ? 'rara · vem no passe'
                      : 'vem no passe'
              return (
                <div key={s.id} className="c-col c-ctr" style={{ gap: 6, textAlign: 'center' }}>
                  <Figurinha
                    s={s}
                    estado={estado}
                    lado={58}
                    etiqueta={String(s.numero)}
                    label={`Figurinha ${s.numero}, ${s.nome}, ${s.tenho ? 'ganha' : `${s.raro ? 'rara, ' : ''}ainda não ganha${modo.completo ? `: sai no nível ${s.nivel}` : ''}`}`}
                  />
                  <span className="c-xs c-b" style={{ lineHeight: 1.2 }}>
                    {s.nome}
                  </span>
                  <span className="c-xs c-mute" style={{ marginTop: -3 }}>
                    {sub}
                  </span>
                </div>
              )
            })}
          </div>
          {faltam.length ? (
            <p className="c-xs c-mute" style={{ marginTop: -2 }}>
              {modo.completo ? (
                <>
                  {`Faltam ${faltam.length}: ${faltam.length === 1 ? 'sai no nível' : 'saem nos níveis'} `}
                  <b style={{ color: 'var(--c-text)' }}>{juntar(faltam.map((s) => String(s.nivel)))}</b> do passe
                </>
              ) : (
                <>Faltam {faltam.length}. Elas vêm no passe, treinando com a galera.</>
              )}
            </p>
          ) : null}
        </section>
      ) : null}

      {/* últimos treinos */}
      <div className="c-sec">
        <h2 className="c-st">Últimos treinos</h2>
        <Link className="c-lk" href={R.atividades}>
          Histórico
        </Link>
      </div>
      {ultimos.length ? (
        <section className="c-list" aria-label="Últimos treinos">
          {ultimos.map((a) => {
            const com = S.pessoas(db, a.comIds)
            return (
              <button
                key={a.id}
                type="button"
                className="c-li"
                onClick={() => setTreinoAberto(a)}
                aria-label={`${tituloTreino(a, un)}, ${diaCurto(a.inicio)}, ${a.emGrupo ? `com ${juntar(com.map((p) => p.nome))}` : gEu(db, 'sozinho', 'sozinha')}. ${tempoTreino(a)}${modo.completo && a.xp ? `. Mais ${a.xp} XP` : ''}. Ver o treino`}
                style={{ minHeight: 56, padding: '6px 0', background: 'none', borderTop: 0, borderLeft: 0, borderRight: 0, textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
              >
                <span className={`c-lico${a.emGrupo ? ' g' : ''}`} style={a.emGrupo ? undefined : { color: 'var(--c-solo-t)', background: 'var(--c-solo-soft)' }}>
                  <IcoModalidade m={a.modalidade} />
                </span>
                <span className="c-col c-f1" style={{ gap: 4 }}>
                  <span className="c-b">{tituloTreino(a, un)}</span>
                  <span className="c-row c-xs c-mute" style={{ gap: 6 }}>
                    {com.length ? (
                      <span className="c-stk">
                        {com.slice(0, 3).map((p) => (
                          <img key={p.id} className="c-av xs g" src={p.foto} alt={p.nome} />
                        ))}
                      </span>
                    ) : null}
                    {diaCurto(a.inicio)} · {a.emGrupo && com.length ? `com ${juntar(com.map((p) => p.nome))}` : gEu(db, 'sozinho', 'sozinha')}
                    {!a.validado ? ' · não validou' : ''}
                  </span>
                </span>
                <span className="c-col" style={{ alignItems: 'flex-end', gap: 3, flex: 'none' }}>
                  <span className="c-num" style={fs(22)}>
                    {tempoTreino(a)}
                  </span>
                  {modo.completo && a.xp ? <span className="c-xs c-b c-ta">+{a.xp} XP</span> : null}
                </span>
              </button>
            )
          })}
        </section>
      ) : (
        <section className="c-card" style={{ gap: 8 }}>
          <span className="c-b">Nenhum treino ainda</span>
          <span className="c-xs c-mute">O primeiro aparece aqui assim que você terminar.</span>
          <Link className="c-btn sm in" href={R.treinar} style={{ alignSelf: 'flex-start' }}>
            Treinar agora
          </Link>
        </section>
      )}

      {/* atalhos: evolução, salvos, chamar amigo e temas */}
      <nav className="c-g4" aria-label="Atalhos" style={{ gap: 8 }}>
        <Link className="c-card" href={R.evolucao} style={{ padding: '9px 4px 8px', gap: 6, alignItems: 'center', textAlign: 'center', borderRadius: 'var(--c-r2)' }}>
          <span className="c-lico g" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
            </svg>
          </span>
          <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
            Sua
            <br />
            evolução
          </span>
        </Link>
        <button type="button" className="c-card" onClick={() => setFolha('salvas')} aria-label={`Dicas e receitas salvas: ${salvas}`} style={{ padding: '9px 4px 8px', gap: 6, alignItems: 'center', textAlign: 'center', borderRadius: 'var(--c-r2)', color: 'var(--c-text)', cursor: 'pointer' }}>
          <span className="c-lico" style={{ position: 'relative' }} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 4h12v17l-6-4-6 4z" />
            </svg>
            {salvas ? (
              <span className="c-ping" aria-hidden="true" style={{ borderColor: 'var(--c-card)' }}>
                {salvas}
              </span>
            ) : null}
          </span>
          <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
            Dicas
            <br />
            salvas
          </span>
        </button>
        <button
          type="button"
          className="c-card"
          onClick={() => setFolha('convidar')}
          aria-label={modo.completo ? `Chamar amigo pro grupo: vale ${XP.convite} XP quando ele fizer o 1º treino` : 'Chamar amigo pro grupo'}
          style={{ padding: '9px 4px 8px', gap: 6, alignItems: 'center', textAlign: 'center', borderRadius: 'var(--c-r2)', color: 'var(--c-text)', cursor: 'pointer', font: 'inherit' }}
        >
          <span className="c-lico a" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5M18 7v6M15 10h6" />
            </svg>
          </span>
          <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
            Chamar
            <br />
            amigo {modo.completo ? <span className="c-ta">{`+${XP.convite}`}</span> : null}
          </span>
        </button>
        <Link className="c-card" href={R.temas} aria-label={`Temas: ${temasLiberados} liberados`} style={{ padding: '9px 4px 8px', gap: 6, alignItems: 'center', textAlign: 'center', borderRadius: 'var(--c-r2)' }}>
          <span aria-hidden="true" style={{ width: 40, height: 40, flex: 'none', borderRadius: 12, background: 'var(--c-card2)', border: 'var(--c-bw) solid var(--c-line2)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="c-d" style={{ fontSize: 'calc(19px * var(--c-dz))', lineHeight: 1 }}>
              Aa
            </span>
            <i style={{ position: 'absolute', right: -4, bottom: -4, width: 14, height: 14, borderRadius: '50%', background: 'linear-gradient(135deg, var(--c-acc) 0 50%, var(--c-sel) 50% 100%)', border: '2px solid var(--c-card)' }} />
          </span>
          <span className="c-xs c-b" style={{ lineHeight: 1.25 }}>
            Temas
            <br />
            <span className="c-mute" style={{ fontWeight: 500 }}>
              {temasLiberados} liberados
            </span>
          </span>
        </Link>
      </nav>

      <DemoLink style={{ marginTop: 4 }} />

      <TreinoSheet a={treinoAberto} onClose={() => setTreinoAberto(null)} />
      <MetaSheet open={folha === 'meta'} onClose={() => setFolha(null)} />
      <AlbumSheet open={folha === 'album'} onClose={() => setFolha(null)} />
      <ConvidarSheet open={folha === 'convidar'} onClose={() => setFolha(null)} />
      <CompartilharPerfilSheet open={folha === 'compartilhar'} onClose={() => setFolha(null)} />
      <SalvasSheet open={folha === 'salvas'} onClose={() => setFolha(null)} />
      <ContaSheet open={folha === 'conta'} onClose={() => setFolha(null)} />
    </Screen>
  )
}

/** "Trio das 6h" → "do Trio"; "Caminhada com a Jú" → "da Caminhada" */
function deDo(nome: string) {
  const p = nome.split(' ')[0]
  return `${/a$/.test(p) ? 'da' : 'do'} ${p}`
}

/** "3 esperando você · pulseira pronta" */
function textoEsperando(esperando: { estado: string; tipo: string; nome: string; refs: string[] }[], prontos: number) {
  const partes: string[] = []
  if (esperando.length) partes.push(`${esperando.length} esperando você`)
  const fisico = esperando.find((r) => r.estado === 'retirar')
  if (fisico) partes.push(`${/pulseira/i.test(fisico.nome) || fisico.refs.some((x) => x.includes('pulseira')) ? 'pulseira' : fisico.nome.toLowerCase()} pronta`)
  if (prontos) partes.push(`${prontos} pra abrir`)
  return partes.length ? partes.join(' · ') : 'Tudo aberto. O próximo vem treinando'
}

