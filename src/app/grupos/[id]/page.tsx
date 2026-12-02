'use client'
// CGrupo · a página do grupo (o Trio das 6h no desenho; funciona pra qualquer id): capa, chama,
// o treino de hoje, desafio da semana, pódio de presença, próximos treinos com Eu vou, mural,
// personalizar e avisos. Quem ainda não está no grupo vê a cara do grupo e o botão de entrar.
import Link from 'next/link'
import { Suspense, useEffect, useState, type CSSProperties } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { Avatar, BackButton, Icon, Screen, ScreenSkeleton, TopBar, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { diaBR, diaMesCurto, fmtKm, fmtTempo, previsaoXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Person } from '@/lib/types'
import {
  apelidoTurma,
  capaAlt,
  capaPos,
  codigoConvite,
  comArtigo,
  conviteDoGrupo,
  deArtigo,
  desfazerRecusa,
  doGrupo,
  emQuanto,
  encontroDaSemana,
  entrarNoGrupo,
  meuVinculo,
  noGrupo,
  quandoCurto,
  quemNoGrupo,
  sairDoGrupo,
  sessoesDoGrupo,
  souMembro,
  totalDoGrupo,
  treinoDeHojeDoGrupo,
  treinoFeitoHoje,
  nomeModalidade,
} from '../_lib/grupos'
import { Chama, Emblema } from '../_components/ui'
import { DesafioSemanaCard, MembrosCard, MetaEDesafiosCard, MuralCard, PodioCard, ProximosCard } from '../_components/GrupoSecoes'
import { ChamarSheet, MuralSheet, OpcoesSheet, PersonalizarSheet } from '../_components/GrupoSheets'
import { ConvidarSheet } from '../_components/ConvidarSheet'

export default function GrupoPage() {
  return (
    <Suspense fallback={<ScreenSkeleton nav="grupos" padTop={52} header="interna" />}>
      <Grupo />
    </Suspense>
  )
}

function Grupo() {
  const params = useParams<{ id: string }>()
  const busca = useSearchParams()
  const gid = decodeURIComponent(String(params?.id ?? ''))
  const { db, update, ready } = useDB()
  const toast = useToast()
  const { completo } = useModoJogo()
  const [sheet, setSheet] = useState<null | 'opcoes' | 'personalizar' | 'convidar' | 'chamar' | 'mural'>(null)
  const [chamado, setChamado] = useState<Person | null>(null)
  const g = S.grupo(db, gid)
  const viaConvite = busca?.get('convite') ?? null

  useEffect(() => {
    if (g) document.title = `${g.nome} · TB3 Move Junto`
  }, [g])

  if (!g) {
    // o 1º render é o seed: um grupo criado no aparelho só aparece depois de carregar
    if (!ready) return <ScreenSkeleton nav="grupos" padTop={52} header="interna" />
    return (
      <Screen nav="grupos">
        <TopBar title="Grupo" back={R.grupos} backLabel="Voltar pra Meus grupos" />
        <section className="c-card" style={{ gap: 8 }}>
          <h2 className="c-d c-h2">Esse grupo não existe mais</h2>
          <p className="c-sm c-mute">Pode ter mudado de nome ou o link do convite está incompleto. Confere com quem te chamou.</p>
          <Link className="c-btn" href={R.grupos}>
            Ver meus grupos
          </Link>
        </section>
      </Screen>
    )
  }

  const grupo = g
  const membro = souMembro(db, g.id)
  const membros = S.membros(db, g.id)
  const outros = membros.filter((p) => p.id !== db.meId)
  const seq = S.sequencia(db, g.id)
  const hoje = membro ? treinoDeHojeDoGrupo(db, g.id) : null
  const feito = membro ? treinoFeitoHoje(db, g.id) : null
  const prev = hoje ? previsaoXP(db, hoje.session.id) : null
  const conv = conviteDoGrupo(db, g.id)
  const turma = apelidoTurma(membros.length).split(' ')[1]
  const avisos = db.settings.avisosPorGrupo[g.id] !== false
  const dono = S.pessoa(db, g.criadorId)
  const souDono = g.criadorId === db.meId
  const vinculo = meuVinculo(db, g.id)

  function chamar(p: Person) {
    setChamado(p)
    setSheet('chamar')
  }
  function entrar() {
    update((d) => entrarNoGrupo(d, grupo.id))
    toast(
      <>
        Você entrou {noGrupo(grupo).split(' ')[0]} <b>{grupo.nome}</b>
      </>,
      {
        undo: () =>
          update((d) => {
            sairDoGrupo(d, grupo.id)
            if (conv) desfazerRecusa(d, conv.id)
          }),
      },
    )
  }
  function agoraNao() {
    if (!conv) return
    update((d) => {
      const i = d.invites.find((x) => x.id === conv.id)
      if (i) i.status = 'recusado'
      const m = d.groupMembers.findIndex((x) => x.grupoId === grupo.id && x.personId === d.meId && x.status === 'convidado')
      if (m >= 0) d.groupMembers.splice(m, 1)
    })
    toast(<>Convite guardado. Dá pra entrar depois pelo código {codigoConvite(grupo)}.</>, { undo: () => update((d) => desfazerRecusa(d, conv.id)) })
  }
  function alternarAvisos() {
    update((d) => void (d.settings.avisosPorGrupo[grupo.id] = !avisos))
    toast(
      <>
        Avisos {doGrupo(grupo)} {avisos ? 'desligados' : 'ligados'}
      </>,
      { undo: () => update((d) => void (d.settings.avisosPorGrupo[grupo.id] = avisos)) },
    )
  }

  const chamaFrase = hoje && seq.fechaHoje ? (
    <>
      Hoje a chama vira {seq.vira}
      {seq.bateRecorde ? (
        <>
          {' '}
          e <b className="c-tf">bate o recorde do {turma}</b>
        </>
      ) : null}
      .
    </>
  ) : null

  const fotoOv = 'linear-gradient(180deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,.06) 28%, rgba(0,0,0,.4) 56%, rgba(0,0,0,.86) 100%)'
  const proxima = membro && !hoje ? sessoesDoGrupo(db, g.id, 14).find((s) => !db.activities.some((a) => a.sessionId === s.id && a.personId === db.meId)) : undefined
  // sem treino do grupo marcado: o encontro TB3 da semana (o mesmo do cartão em Meus grupos)
  const enc = membro && !hoje && !feito && !proxima ? encontroDaSemana(db) : null

  return (
    <Screen nav="grupos">
      {/* capa do grupo: foto, emblema e cor que o grupo escolheu (o grupo todo vê igual) */}
      <header className="c-photo" style={{ margin: '-52px -18px 0', minHeight: 204, border: 0, borderRadius: '0 0 var(--c-r) var(--c-r)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6, padding: '34px 10px 14px', ['--c-photo-ov' as string]: fotoOv } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={g.capa} alt={capaAlt(g)} style={{ objectPosition: capaPos(g.capa) === 'center 28%' ? 'center 24%' : capaPos(g.capa) }} />
        <div className="c-row c-sb">
          <BackButton href={R.grupos} label="Voltar pra Meus grupos" onPhoto />
          {membro && (
            <button
              type="button"
              aria-label="Mais opções do grupo: personalizar, avisos, sair do grupo"
              onClick={() => setSheet('opcoes')}
              style={{ width: 44, height: 44, padding: 0, cursor: 'pointer', borderRadius: '50%', background: 'rgba(0,0,0,.42)', border: '1px solid rgba(255,255,255,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M5 12h.01M12 12h.01M19 12h.01" />
              </svg>
            </button>
          )}
        </div>
        <div className="c-col" style={{ padding: '0 6px 0 8px', gap: 10, color: '#FFFFFF' }}>
          <div className="c-row" style={{ gap: 12, alignItems: 'flex-end' }}>
            <Emblema g={g} size={54} icon={30} />
            <div className="c-col c-f1" style={{ gap: 4, paddingBottom: 2, minWidth: 0 }}>
              <h1 className="c-d c-h1" style={g.nome.length > 13 ? { fontSize: `calc(${g.nome.length > 20 ? 22 : 26}px * var(--c-dz) * var(--c-fs))` } : undefined}>
                {g.nome}
              </h1>
              <span className="c-xs c-b">{g.descricao}</span>
            </div>
            <div className="c-col" role="img" aria-label={`Sequência ${doGrupo(g)}: ${seq.semanas} ${seq.semanas === 1 ? 'semana seguida' : 'semanas seguidas'}${seq.semanas >= seq.recorde && seq.semanas > 0 ? ', o recorde do grupo' : ''}`} style={{ flex: 'none', alignItems: 'center', gap: 2 }}>
              <span className="c-row" style={{ gap: 2, alignItems: 'flex-end' }}>
                <Chama size={24} style={{ marginBottom: 5 }} />
                <span className="c-num" style={{ fontSize: 'calc(58px * var(--c-dz) * var(--c-fs))', lineHeight: 0.9, color: 'var(--c-fire)', textShadow: '0 0 calc(22px * var(--c-glow)) color-mix(in srgb, var(--c-fire) 55%, transparent)' }}>
                  {seq.semanas}
                </span>
              </span>
              <span className="c-xs c-b">{seq.semanas === 1 ? 'semana' : 'semanas'}</span>
            </div>
          </div>
          <div className="c-row c-xs" style={{ gap: 8 }}>
            <span className="c-stk">
              {outros.slice(0, 3).map((p) => (
                <Avatar key={p.id} person={p} size="xs" ring="grupo" decorative />
              ))}
              {membro && <Avatar person={db.meId} size="xs" ring="nenhum" decorative style={{ borderColor: '#FFFFFF' }} />}
            </span>
            <span className="c-f1" style={{ minWidth: 0 }}>
              {membro ? (membros.length === 1 ? 'Só você por enquanto' : quemNoGrupo(db, g.id)) : `${totalDoGrupo(db, g)} pessoas`} · desde {diaMesCurto(g.desde)}
            </span>
            <span className="c-row" style={{ gap: 4, flex: 'none' }}>
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8" />
              </svg>
              recorde <b>{g.recorde}</b>
            </span>
          </div>
        </div>
      </header>

      {/* hoje: o treino do grupo, o que ele vale e o gancho da sequência (o único cartão em destaque) */}
      {!membro ? (
        <section className="c-card hi" aria-labelledby="entrar-t" style={{ gap: 10 }}>
          <span className="c-lbl" style={{ color: 'var(--c-acc-t)' }}>
            {conv ? `${S.pessoa(db, conv.deId)?.nome} te chamou` : viaConvite ? 'Você recebeu um convite' : vinculo?.status === 'convidado' ? 'Convite esperando você' : 'Grupo aberto'}
          </span>
          <h2 id="entrar-t" className="c-d c-h2">
            {conv?.texto ? `“${conv.texto}”` : `Treina ${g.agenda}. Bora junto?`}
          </h2>
          <p className="c-sm c-mute">
            {g.descricao}. {totalDoGrupo(db, g)} pessoas, {seq.semanas ? `chama de ${seq.semanas} ${seq.semanas === 1 ? 'semana' : 'semanas'}` : 'começando agora'}. Capa e emblema {deArtigo(dono)}.
          </p>
          <div className="c-row c-wrap" style={{ gap: 10 }}>
            <button type="button" className="c-btn" onClick={entrar} style={{ flex: '1.35 1 auto', padding: '0 14px', gap: 8 }}>
              <Icon name="check" size={18} strokeWidth={2.8} />
              Entrar no grupo
            </button>
            {conv && (
              <button type="button" className="c-btn sec" onClick={agoraNao} style={{ flex: '1 1 auto', padding: '0 14px' }}>
                Agora não
              </button>
            )}
          </div>
        </section>
      ) : hoje ? (
        <section className="c-card hi" aria-labelledby="hoje-t">
          <div className="c-col" style={{ gap: 4 }}>
            <div className="c-row c-wrap" style={{ gap: 8 }}>
              <h2 id="hoje-t" className="c-d c-h2">
                {hoje.session.titulo}
              </h2>
              <span className="c-tag g">{emQuanto(db, hoje.session.inicio)}</span>
            </div>
            <div className="c-row c-sb">
              <span className="c-mute c-sm">
                {hoje.session.localTexto}
                {hoje.session.metaKm ? ` · ${hoje.session.metaKm} km` : ''}
              </span>
              {completo && prev && <span className="c-xptag">+{prev.total} XP</span>}
            </div>
          </div>
          {/* texto grande ou fonte larga (Neon): o botão cresce e quebra a linha em vez de cortar */}
          <Link className="c-btn xl" href={R.treinar} style={{ height: 'auto', minHeight: 'var(--c-bxl)', whiteSpace: 'normal', textAlign: 'center', padding: '8px 20px' }}>
            <Icon name="juntos" size={26} />
            Abrir sessão do {turma}
          </Link>
          {chamaFrase && (
            <p className="c-row c-sm" style={{ gap: 8, marginTop: -2 }}>
              <Chama size={18} />
              <span>{chamaFrase}</span>
            </p>
          )}
        </section>
      ) : feito ? (
        <section className="c-card hi" aria-labelledby="hoje-t">
          <div className="c-col" style={{ gap: 4 }}>
            <div className="c-row c-wrap" style={{ gap: 8 }}>
              <h2 id="hoje-t" className="c-d c-h2">
                {feito.titulo ?? `${nomeModalidade(feito.modalidade)} de hoje`}
              </h2>
              <span className="c-tag g">
                <Icon name="check" size={13} />
                feito
              </span>
            </div>
            <span className="c-mute c-sm">
              {feito.km ? `${fmtKm(feito.km)} km` : `${feito.duracaoMin} min`}
              {feito.tempoSeg ? ` em ${fmtTempo(feito.tempoSeg)}` : ''}
              {feito.comIds.length ? ` com ${S.juntarNomes(db, feito.comIds)}` : ''}
            </span>
          </div>
          <Link className="c-btn sec" href={R.resumo} style={{ gap: 8 }}>
            Ver o resumo do treino
          </Link>
          <p className="c-row c-sm" style={{ gap: 8, marginTop: -2 }}>
            <Chama size={18} />
            <span>
              A chama {doGrupo(g).split(' ')[0] === 'da' ? 'da turma' : `do ${turma}`} tá em <b className="c-tf">{seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}</b>
              {seq.semanas >= g.recorde && seq.semanas > 0 ? ', o recorde' : ''}.
            </span>
          </p>
        </section>
      ) : (
        <section className="c-card hi" aria-labelledby="hoje-t">
          <div className="c-col" style={{ gap: 4 }}>
            <span className="c-lbl">{proxima ? 'Próximo treino' : enc ? 'Próximo encontro' : 'Hoje'}</span>
            <h2 id="hoje-t" className="c-d c-h2">
              {proxima ? `${nomeModalidade(proxima.modalidade)} · ${quandoCurto(db, proxima.inicio)}` : enc ? `${enc.titulo} · ${quandoCurto(db, enc.inicio)}` : 'Nada marcado por enquanto'}
            </h2>
            <span className="c-mute c-sm">
              {proxima ? (
                proxima.localTexto
              ) : enc ? (
                <>
                  {enc.localTexto}. Nada marcado no grupo:{' '}
                  <Link className="c-lk" href={`${R.agenda}/mes?dia=${diaBR(enc.inicio)}`} style={{ display: 'inline', minHeight: 0 }}>
                    ver na agenda
                  </Link>
                </>
              ) : (
                `Marca o próximo e chama ${membros.length === 2 ? 'a dupla' : 'a turma'}.`
              )}
            </span>
          </div>
          <Link className="c-btn xl" href={`${R.agenda}?grupo=${g.id}`} style={{ height: 'auto', minHeight: 'var(--c-bxl)', whiteSpace: 'normal', textAlign: 'center', padding: '8px 20px' }}>
            <Icon name="agenda" size={24} />
            Marcar treino
          </Link>
          <Link className="c-btn sec sm in" href={R.treinar} style={{ gap: 8 }}>
            <Icon name="treinar" size={20} />
            Treinar agora
          </Link>
        </section>
      )}

      {/* desafio da semana com o prêmio do modo; meta de minutos e desafios do grupo */}
      {membro && <DesafioSemanaCard g={g} />}
      {membro && <MetaEDesafiosCard g={g} />}

      {/* quem faz parte = pódio de presença do mês (modo Completo); sem pódio no Leve e no Zen */}
      {membro && completo && membros.length >= 2 ? <PodioCard g={g} onChamar={chamar} onConvidar={() => setSheet('convidar')} /> : <MembrosCard g={g} onChamar={chamar} onConvidar={() => setSheet('convidar')} podeChamar={membro} />}

      {/* próximos treinos: confirmado com check + Mudar; o resto com Eu vou / Não dá neutros */}
      <ProximosCard g={g} membro={membro} />

      {/* mural: recados que só o grupo vê */}
      {membro ? (
        <MuralCard g={g} onVerTodos={() => setSheet('mural')} />
      ) : (
        <section className="c-card" aria-label="Mural" style={{ gap: 6 }}>
          <div className="c-row" style={{ gap: 10 }}>
            <Icon name="cadeado" size={18} color="var(--c-mute)" />
            <span className="c-b">O mural só o grupo vê</span>
          </div>
          <p className="c-xs c-mute">Entrando, você vê os recados e pode mandar o seu.</p>
        </section>
      )}

      {/* personalizar: a cara do grupo é do criador; os avisos são seus */}
      {membro && (
        <div className="c-list">
          <button
            type="button"
            className="c-li"
            aria-label={souDono ? 'Personalizar grupo: capa, cor, emblema, nome e regras do desafio. Você criou o grupo' : `Personalizar grupo: capa, cor, emblema, nome e regras do desafio. Só ${comArtigo(dono)}, que criou o grupo, muda. Toque pra ver e sugerir`}
            onClick={() => setSheet('personalizar')}
            style={{ minHeight: 58, background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}
          >
            <span aria-hidden="true" style={{ position: 'relative', width: 44, height: 44, flex: 'none', borderRadius: 12, overflow: 'hidden', background: 'var(--c-card2)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.capa} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: capaPos(g.capa) }} />
              <Emblema g={g} size={20} icon={12} radius={6} label={false} style={{ position: 'absolute', left: 3, bottom: 3, border: '1.5px solid #FFFFFF' }} />
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Personalizar grupo</span>
              <span className="c-xs c-mute">Capa, cor, emblema, nome e regras do desafio</span>
            </span>
            <span className="c-row c-xs c-mute" style={{ gap: 4, flex: 'none' }}>
              {souDono ? (
                'Você criou'
              ) : (
                <>
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  Só {comArtigo(dono)}
                </>
              )}
            </span>
          </button>
          <div className="c-li" style={{ minHeight: 58, cursor: 'default' }}>
            <span className="c-lico g" aria-hidden="true" style={{ width: 44, height: 44 }}>
              <Icon name="sino" size={20} strokeWidth={2} />
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Avisos deste grupo</span>
              <span className="c-xs c-mute">Treino, recado e quem chegou</span>
            </span>
            <button type="button" className={`c-sw${avisos ? ' on' : ''}`} aria-pressed={avisos} aria-label={avisos ? 'Avisos deste grupo ligados' : 'Avisos deste grupo desligados'} onClick={alternarAvisos} />
          </div>
        </div>
      )}

      <OpcoesSheet g={g} open={sheet === 'opcoes'} onClose={() => setSheet(null)} onPersonalizar={() => setSheet('personalizar')} onConvidar={() => setSheet('convidar')} />
      <PersonalizarSheet g={g} open={sheet === 'personalizar'} onClose={() => setSheet(null)} />
      <ConvidarSheet grupoId={g.id} open={sheet === 'convidar'} onClose={() => setSheet(null)} />
      <ChamarSheet g={g} pessoa={chamado} open={sheet === 'chamar'} onClose={() => setSheet(null)} />
      <MuralSheet g={g} open={sheet === 'mural'} onClose={() => setSheet(null)} />
    </Screen>
  )
}
