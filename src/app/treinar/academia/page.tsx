'use client'
// CAcademia · /treinar/academia — sessão na academia ao vivo: cronômetro rodando (circular ou grande,
// com os campos que a pessoa escolheu dos lados), combo de presença (quem está aqui, o XP garantido no
// modo Completo), chamar quem não veio, reações rápidas, foto pro cartão, pausar e encerrar (economia).
// ?sessao=<id> abre a sessão; sem ela, retoma o treino que está rodando ou começa um sozinho.
import Link from 'next/link'
import { Suspense, useRef, useState } from 'react'
import { ScreenSkeleton, Screen, useModoJogo } from '@/components'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { finishWorkout, fmtTempo, horaCurta, setPresenceStatus, validarTreino } from '@/lib/economy'
import { camposAcademia, type CampoAcademia } from '@/app/personalizar/tela-treino/_lib/campos'
import { useTreinoVivo, type Ctx } from './_lib/useTreino'
import { agoraSim, addRecado, apelido, falaTempo, partesTempo, uma, xpDoTreino, type Junto } from './_lib/treino'
import { calar, falar, reduzirFoto, vibrar } from './_lib/aparelho'
import { TITULO_FOCO, pro } from './_lib/texto'
import { Acabou, Cedo, Check, IcoGrupo } from './_components/comum'
import { SheetEncerrar } from './_components/SheetEncerrar'

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton header={false} padTop={52} cards={[330, 250, 70]} />}>
      <Academia />
    </Suspense>
  )
}

/** O que acontece sozinho na academia: voz a cada 10 min e o aviso de treino completo. */
function roteiroAcademia(c: Ctx) {
  const { t, db, seg, segTotal } = c
  const dur = duracaoDe(c.db, t.sessionId)
  const tt = db.settings.telaTreino
  const dez = Math.floor(seg / 600)
  if (dez >= 1 && uma(t, `voz-${dez}`)) {
    const faltam = Math.max(0, Math.round(dur - seg / 60))
    const fala = `${dez * 10} minutos de treino.${faltam > 0 ? ` Faltam ${faltam} minutos.` : ''}`
    if (tt.voz !== 'nenhuma') {
      addRecado(t, { deId: tt.voz, texto: `${dez * 10} min de treino`, em: segTotal, tipo: 'sistema' })
      falar(fala, tt.voz, tt.volume)
    }
  }
  if (seg >= dur * 60 && uma(t, 'completo')) {
    addRecado(t, { deId: 'sistema', texto: `${dur} min! Treino completo.`, em: segTotal, tipo: 'sistema' })
    vibrar(db.settings.vibracao, [60, 40, 60])
    if (tt.voz !== 'nenhuma') falar(`${dur} minutos. Treino completo. Boa!`, tt.voz, tt.volume)
  }
}

function duracaoDe(db: Ctx['db'], sessionId: string | null) {
  const s = sessionId ? db.sessions.find((x) => x.id === sessionId) : null
  return s?.duracaoMin ?? 50
}

function Academia() {
  const v = useTreinoVivo('academia', roteiroAcademia)
  const { completo } = useModoJogo()
  const [folha, setFolha] = useState<'fim' | null>(null)
  const inputFoto = useRef<HTMLInputElement>(null)
  const { db, t, seg, segTotal, sessao, grupo, juntos, toast, update, router } = v

  if (!v.ready || !v.res) return <ScreenSkeleton header={false} padTop={52} cards={[330, 250, 70]} />
  if (v.res.tipo === 'acabou') return <Acabou mod="academia" sessao={v.res.sessao} />
  if (v.res.tipo === 'cedo') return <Cedo mod="academia" sessao={v.res.sessao} />
  if (!t) return <ScreenSkeleton header={false} padTop={52} cards={[330, 250, 70]} />

  const me = S.me(db)
  const dur = sessao?.duracaoMin ?? 50
  const pausado = !!t.pausadoEm
  const estilo = db.settings.cronometro === 'grande' ? 'grande' : 'circular'
  const campos = camposAcademia(db.settings)
  const aqui = juntos.filter((j) => j.aqui)
  const total = Math.max(juntos.length, 1)
  const nomeGrupo = grupo?.nome ?? null
  const ap = apelido(nomeGrupo)
  const xp = xpDoTreino(db, sessao, aqui.length)
  const restante = dur * 60 - seg
  const p = partesTempo(seg)
  const agoraS = agoraSim(t, Date.now())
  const recado = (() => {
    for (let i = t.recados.length - 1; i >= 0; i--) {
      const r = t.recados[i]
      if (r.em > segTotal) continue
      if (r.deId === me.id || r.deId === 'sistema' || r.deId === 'ana' && r.tipo === 'sistema') continue
      return segTotal - r.em <= 8 ? r : null
    }
    return null
  })()
  const sistema = (() => {
    const r = [...t.recados].reverse().find((x) => x.em <= segTotal && (x.deId === 'sistema' || x.tipo === 'sistema'))
    return r && segTotal - r.em <= 8 ? r : null
  })()

  // até 4 na corrente do combo: eu, quem está aqui, quem foi chamado, quem não veio
  const corrente = juntos.slice(0, 4)
  const faltando = juntos.filter((j) => !j.eu && !j.aqui)
  const praChamar = faltando.find((j) => !j.chamado)
  const comGrupo = !!(sessao?.grupoId || t.grupoId)

  const valor = (c: CampoAcademia) => {
    switch (c) {
      case 'comecou':
        return { rotulo: 'Começou', valor: horaCurta(t.inicioSim), aria: `começou às ${horaCurta(t.inicioSim)}` }
      case 'faltam':
        return restante >= 0 ? { rotulo: 'Faltam', valor: fmtTempo(restante), aria: `faltam ${falaTempo(restante)}` } : { rotulo: 'Passou', valor: `+${fmtTempo(-restante)}`, aria: `passou ${falaTempo(-restante)} do previsto` }
      case 'horario':
        return { rotulo: 'Agora', valor: horaCurta(agoraS), aria: `agora são ${horaCurta(agoraS)}` }
      case 'juntos':
        return { rotulo: 'Juntos', valor: String(aqui.length), aria: `${aqui.length} treinando juntos` }
      case 'calorias':
        return { rotulo: 'Calorias', valor: String(Math.round((seg / 60) * 6.5)), aria: `${Math.round((seg / 60) * 6.5)} quilocalorias, estimativa` }
      case 'batimentos': {
        if (!db.settings.privacidade.saudeCelular) return { rotulo: 'Batimentos', valor: '–', aria: 'batimentos: ligue a Saúde do celular' }
        const bpm = Math.round(118 + 10 * Math.sin(seg / 37) + 4 * Math.sin(seg / 7))
        return { rotulo: 'Batimentos', valor: pausado ? '–' : String(bpm), aria: `${bpm} batimentos por minuto` }
      }
    }
  }
  const esq = campos[0] ? valor(campos[0]) : null
  const dir = campos[1] ? valor(campos[1]) : null

  const mudarEstilo = (e: 'circular' | 'grande') => {
    if (e === estilo) return
    update((d) => {
      d.settings.cronometro = e
    })
  }

  const fotoEscolhida = async (f: File | undefined) => {
    if (!f) return
    try {
      const src = await reduzirFoto(f, 900)
      t.foto = src
      addRecado(t, { deId: me.id, texto: 'Tirei uma foto pro cartão', em: segTotal, tipo: 'foto' })
      v.salvar()
      toast('Foto guardada pro cartão do treino')
    } catch {
      toast('Não deu pra usar essa foto')
    }
  }

  const finalizar = (completar: boolean, foco: string, placeId: string | null) => {
    const x = v.ref.current
    if (!x) return
    if (completar && restante > 0) x.extraSeg += restante + 1
    const agora = Date.now()
    const segFim = Math.max(seg, completar ? dur * 60 : seg)
    const duracaoMin = Math.max(1, Math.round(segFim / 60))
    const presentes = juntos.filter((j) => !j.eu && j.aqui)
    const stFim = completar ? segTotal + Math.max(0, restante) : segTotal
    update((d) => {
      finishWorkout(d, {
        modalidade: 'academia',
        sessionId: x.sessionId,
        inicio: x.inicioSim,
        duracaoMin,
        comIds: presentes.map((j) => j.person.id),
        outros: presentes.map((j) => ({ personId: j.person.id, duracaoMin: Math.max(1, Math.round((stFim - j.desdeSeg) / 60)) })),
        placeId,
        titulo: TITULO_FOCO[foco] ?? foco,
        foto: x.foto,
        paradas: x.pausas,
      })
      setPresenceStatus(d, null)
      for (const j of presentes) {
        const pp = d.people.find((y) => y.id === j.person.id)
        if (pp) pp.status = null
      }
      d.health.minutosHoje += duracaoMin
    })
    void agora
    calar()
    v.encerrarLocal()
    router.push(R.resumo)
  }

  // anel do cronômetro: 2πr com r = 86
  const CIRC = 540.4
  const feito = Math.min(1, seg / (dur * 60))
  const ariaTempo = `Tempo de treino: ${falaTempo(seg)}, de um treino de ${dur} minutos${pausado ? '. Pausado' : ''}`

  const LadoCampo = ({ c, alinhar }: { c: ReturnType<typeof valor> | null; alinhar: 'start' | 'end' }) =>
    c ? (
      <div className="c-col" style={{ gap: 3, alignItems: alinhar === 'end' ? 'flex-end' : 'flex-start', textAlign: alinhar === 'end' ? 'right' : 'left' }} aria-label={c.aria}>
        <span className="c-lbl" style={{ color: 'rgba(255, 255, 255, .86)' }}>
          {c.rotulo}
        </span>
        <span className="c-num" style={{ fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
          {c.valor}
        </span>
      </div>
    ) : (
      <div />
    )

  return (
    <Screen nav={false} label="Academia ao vivo" toastAcima={88} style={{ height: 'var(--app-h, 100dvh)' }}>
      {/* topo: foto da academia escurecida, sempre escura em qualquer tema (texto branco por cima) */}
      <section
        className="c-photo"
        aria-label="Tempo de treino"
        style={
          {
            margin: '-52px -18px 0',
            border: 0,
            borderRadius: '0 0 calc(var(--c-r) + 8px) calc(var(--c-r) + 8px)',
            '--c-photo-ov': 'linear-gradient(180deg, rgba(0, 0, 0, .74) 0%, rgba(0, 0, 0, .5) 34%, rgba(0, 0, 0, .58) 68%, var(--c-photo-end) 100%)',
          } as React.CSSProperties
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fotos/academia.jpg" alt="Academia com gente virando pneu ao fundo" style={{ objectPosition: '55% 40%', filter: 'saturate(.6)' }} />
        <div className="c-col" style={{ padding: 'calc(40px + env(safe-area-inset-top, 0px)) 18px 16px', gap: 6, color: '#FFFFFF' }}>
          <div className="c-row" style={{ minHeight: 44, gap: 8 }}>
            <Link className="c-icobtn sm" href={R.inicio} aria-label="Minimizar, o treino continua rodando">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </Link>
            <h1 className="c-live" style={{ height: 'auto', minHeight: 30, padding: '4px 12px', lineHeight: 1.15, color: '#FFFFFF', background: 'rgba(0, 0, 0, .45)' }}>
              <i style={pausado ? { animation: 'none', opacity: 0.5 } : undefined} />
              {pausado ? 'Academia pausada' : 'Academia ao vivo'}
            </h1>
            <span className="c-row c-sm c-b" style={{ gap: 6, marginLeft: 'auto', minWidth: 0, textAlign: 'right' }}>
              <IcoGrupo />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sessao?.grupoId && nomeGrupo ? nomeGrupo : aqui.length > 1 ? 'Juntos' : 'Sozinho'}</span>
            </span>
          </div>

          {/* cronômetro no estilo que a pessoa escolheu, com os campos dela dos lados */}
          {estilo === 'circular' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)', alignItems: 'center', gap: 4 }}>
              <LadoCampo c={esq} alinhar="start" />
              <div role="timer" aria-label={ariaTempo} style={{ position: 'relative', width: 190, height: 190, borderRadius: '50%', background: 'radial-gradient(closest-side, color-mix(in srgb, var(--c-grp) calc(20% * var(--c-glow)), transparent) 0%, transparent 100%)' }}>
                <svg aria-hidden="true" width="190" height="190" viewBox="0 0 190 190" style={{ position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 calc(9px * var(--c-glow)) color-mix(in srgb, var(--c-grp) 55%, transparent))' }}>
                  <circle cx="95" cy="95" r="86" fill="none" stroke="rgba(255, 255, 255, .17)" strokeWidth="11" />
                  {feito > 0 && <circle cx="95" cy="95" r="86" fill="none" stroke="var(--c-grp)" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(feito * CIRC).toFixed(1)} ${CIRC}`} transform="rotate(-90 95 95)" />}
                </svg>
                <div className="c-col c-ctr" style={{ position: 'absolute', inset: 0, gap: 2, paddingTop: 6 }}>
                  <span className="c-num" style={{ fontSize: `calc(${p.m.length > 2 ? 46 : 60}px * var(--c-dz) * min(var(--c-fs), 1.12))`, textShadow: '0 0 calc(28px * var(--c-glow)) color-mix(in srgb, var(--c-grp) 40%, transparent), 0 3px 14px rgba(0, 0, 0, .5)', opacity: pausado ? 0.7 : 1 }}>
                    {p.m}
                    <span style={{ color: 'var(--c-grp)' }}>:</span>
                    {p.s}
                  </span>
                  <span className="c-lbl" style={{ color: 'rgba(255, 255, 255, .86)', marginTop: 4 }}>
                    {pausado ? 'Pausado' : 'Tempo de treino'}
                  </span>
                  <span className="c-xs" style={{ color: 'rgba(255, 255, 255, .86)' }}>
                    de {dur} min
                  </span>
                </div>
              </div>
              <LadoCampo c={dir} alinhar="end" />
            </div>
          ) : (
            <div className="c-col" style={{ gap: 6, padding: '6px 0 2px' }}>
              <div role="timer" aria-label={ariaTempo} className="c-col c-ctr" style={{ gap: 0 }}>
                <span className="c-lbl" style={{ color: 'rgba(255, 255, 255, .86)' }}>
                  {pausado ? 'Pausado' : `Tempo de treino · de ${dur} min`}
                </span>
                <span className="c-num" style={{ fontSize: `calc(${p.m.length > 2 ? 70 : 96}px * var(--c-dz) * min(var(--c-fs), 1.12))`, lineHeight: 1, marginTop: 4, textShadow: '0 0 calc(40px * var(--c-glow)) color-mix(in srgb, var(--c-grp) 40%, transparent), 0 3px 14px rgba(0, 0, 0, .5)', opacity: pausado ? 0.7 : 1 }}>
                  {p.m}
                  <span style={{ color: 'var(--c-grp)' }}>:</span>
                  {p.s}
                </span>
              </div>
              <div className="c-bar" aria-hidden="true" style={{ height: 6, background: 'rgba(255, 255, 255, .17)' }}>
                <i style={{ width: `${Math.round(feito * 100)}%`, background: 'var(--c-grp)' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                <LadoCampo c={esq} alinhar="start" />
                <LadoCampo c={dir} alinhar="end" />
              </div>
            </div>
          )}

          {/* ajuste solto: estilo do cronômetro (aplica na hora) e atalho pros campos */}
          <div className="c-row c-sb" style={{ gap: 10 }}>
            <div className="c-seg" role="radiogroup" aria-label="Estilo do cronômetro" style={{ background: 'rgba(0, 0, 0, .42)', borderColor: 'rgba(255, 255, 255, .22)' }}>
              <button type="button" className={estilo === 'circular' ? 'on' : undefined} role="radio" aria-checked={estilo === 'circular'} onClick={() => mudarEstilo('circular')} style={estilo === 'circular' ? undefined : { color: 'rgba(255, 255, 255, .86)' }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="8" opacity=".35" />
                  <path d="M12 4a8 8 0 1 1-7.6 5.5" />
                </svg>
                Circular
              </button>
              <button type="button" className={estilo === 'grande' ? 'on' : undefined} role="radio" aria-checked={estilo === 'grande'} onClick={() => mudarEstilo('grande')} style={estilo === 'grande' ? undefined : { color: 'rgba(255, 255, 255, .86)' }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="3" y="6" width="7.5" height="12" rx="3.75" />
                  <rect x="13.5" y="6" width="7.5" height="12" rx="3.75" />
                </svg>
                Grande
              </button>
            </div>
            <Link className="c-lk" href={`${R.telaTreino}?mod=academia`} style={{ color: '#FFFFFF', gap: 6 }}>
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
                <circle cx="15" cy="7" r="2" />
                <circle cx="9" cy="17" r="2" />
              </svg>
              Editar campos
            </Link>
          </div>
        </div>
      </section>

      {/* meio: rola sozinho se o texto estiver grande; Pausar e Encerrar ficam sempre à vista */}
      <div className="c-col" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', gap: 'var(--c-gap)', margin: '0 -18px', padding: '0 18px 2px' }}>
        {sistema && (
          <p role="status" className="c-row c-sm" style={{ flex: 'none', gap: 8, padding: '8px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', border: 'var(--c-bw) solid var(--c-line)' }}>
            <i className="c-dot live" style={{ width: 8, height: 8, flex: 'none' }} />
            <span>{sistema.deId === 'ana' || sistema.deId === 'roger' ? `Voz ${sistema.deId === 'ana' ? 'da Ana' : 'do Roger'}: ${sistema.texto}` : sistema.texto}</span>
          </p>
        )}

        {/* combo de presença: quem está aqui e o XP rolando (Completo) */}
        <section className="c-card" aria-label={completo ? 'Combo de presença' : 'Quem tá aqui'} style={{ gap: 12, flex: 'none' }}>
          <div className="c-row c-sb" style={{ alignItems: 'flex-start', gap: 12 }}>
            <div className="c-col" style={{ gap: 3, minWidth: 0 }}>
              <span className="c-lbl">{completo ? 'Combo de presença' : 'Quem tá aqui'}</span>
              <h2 className="c-d c-h2">{comGrupo ? (aqui.length >= total ? `${ap === 'Trio' ? 'O Trio' : 'Todo mundo'} tá aqui` : `${aqui.length} de ${total} ${ap === 'Trio' ? 'do Trio' : `do ${nomeGrupo ?? 'grupo'}`} aqui`) : 'Só você aqui'}</h2>
            </div>
            {completo && xp.garantido === 0 && (
              <span className="c-xs c-mute" style={{ textAlign: 'right', maxWidth: 130, marginTop: 4 }}>
                O XP de treino de hoje já veio. Esse conta pro grupo.
              </span>
            )}
            {completo && xp.garantido > 0 && (
              <div className="c-col" role="img" aria-label={`${xp.garantido} XP rolando neste treino, garantidos: ${xp.treino} do treino${aqui.length > 1 && xp.junto ? ` e ${xp.junto} por treinar junto` : ''}`} style={{ alignItems: 'flex-end', gap: 3, flex: 'none' }}>
                <span className="c-num c-ta" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
                  +{xp.garantido}
                  <span style={{ fontSize: '.5em' }}> XP</span>
                </span>
                <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
                  <i className="c-dot live" style={{ width: 8, height: 8 }} />
                  rolando
                </span>
              </div>
            )}
          </div>
          {completo && xp.garantido > 0 && (
            <div className="c-row c-wrap" style={{ gap: 6, marginTop: -2 }}>
              {xp.treino > 0 && (
                <span className="c-tag a">
                  <Check size={12} />+{xp.treino} treino
                </span>
              )}
              {xp.junto > 0 && aqui.length > 1 ? (
                <span className="c-tag a">
                  <Check size={12} />+{xp.junto} junto
                </span>
              ) : xp.junto > 0 || (xp.treino > 0 && comGrupo) ? (
                <span className="c-tag lock">
                  +{xp.junto || 50} se alguém vier
                </span>
              ) : null}
              <span className="c-xs c-mute">garantidos</span>
            </div>
          )}

          {/* a corrente do combo: quem está aqui ligado; quem não veio tracejado */}
          <Corrente corrente={corrente} foco={t.foco} segTotal={segTotal} seg={seg} recado={recado} emSessao={!!t.sessionId} />

          <div className="c-row" style={{ gap: 10, margin: '0 calc(var(--c-pad) * -1) calc(var(--c-pad) * -1)', padding: '4px var(--c-pad)', borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            {praChamar ? (
              <>
                <span className="c-sm c-f1">
                  Manda um toque {pro(praChamar.person.nome).split(' ')[0]} <b>{praChamar.person.nome}</b>: {/(a|ú)$/i.test(praChamar.person.nome) ? 'ela' : 'ele'} vê que {aqui.length > 1 ? 'vocês tão' : 'você tá'} aqui.
                </span>
                <button type="button" className="c-btn sec sm in" aria-label={`Chamar ${praChamar.person.nome.match(/(a|ú)$/i) ? 'a' : 'o'} ${praChamar.person.nome} pro treino`} style={{ padding: '0 14px', gap: 7 }} onClick={() => v.chamarPessoa(praChamar.person.id)}>
                  <IcoSino />
                  Chamar
                </button>
              </>
            ) : faltando.length ? (
              <span className="c-sm c-f1 c-mute" style={{ padding: '10px 0' }}>
                Toque enviado. {faltando.map((j) => j.person.nome).join(' e ')} {faltando.length > 1 ? 'veem' : 'vê'} que {aqui.length > 1 ? 'vocês tão' : 'você tá'} aqui.
              </span>
            ) : comGrupo ? (
              <span className="c-sm c-f1" style={{ padding: '10px 0' }}>
                Todo mundo {ap === 'Trio' ? 'do Trio' : 'do grupo'} tá aqui. Bora junto!
              </span>
            ) : (
              <>
                <span className="c-sm c-f1">Treinando sozinho. Quer chamar alguém? Abre uma sala com QR.</span>
                <Link className="c-btn sec sm in" href={R.treinar} style={{ padding: '0 14px' }}>
                  Abrir sala
                </Link>
              </>
            )}
          </div>
        </section>

        {/* reações rápidas pro grupo */}
        <div className="c-g3" role="group" aria-label={`Reações rápidas ${pro(ap === 'Trio' ? 'trio' : 'grupo')}`} style={{ flex: 'none' }}>
          <button
            type="button"
            className="c-opt col"
            aria-label={`Mandar Boa! ${ap === 'Trio' ? 'pro trio' : 'pro grupo'}`}
            style={{ minHeight: 56 }}
            onClick={() => {
              v.mandar('boa', 'Boa!', ['Boa, {eu}! Tamo junto.', 'Valeu! Bora que tá rendendo.', 'Isso aí!'])
              toast(`Boa! enviado ${ap === 'Trio' ? 'pro trio' : 'pro grupo'}`)
            }}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22c4 0 7-2.8 7-7 0-3-1.6-5.4-3.4-7.2-.3 1.8-1.2 3-2.6 3.6.3-3.2-1-6.2-3.5-8.4C9.2 6 5 8.8 5 15c0 4.2 3 7 7 7z" />
            </svg>
            Boa!
          </button>
          <button
            type="button"
            className="c-opt col"
            aria-label={`Mandar Falta pouco ${ap === 'Trio' ? 'pro trio' : 'pro grupo'}`}
            style={{ minHeight: 56 }}
            onClick={() => {
              v.mandar('falta', 'Falta pouco!', ['Bora até o fim!', 'Última série, vai!', 'Segura que já já acaba.'])
              toast(`“Falta pouco!” enviado ${ap === 'Trio' ? 'pro trio' : 'pro grupo'}`)
            }}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
            </svg>
            Falta pouco
          </button>
          <button type="button" className={t.foto ? 'c-opt col on' : 'c-opt col'} aria-label={t.foto ? 'Foto guardada pro cartão do treino. Toque pra tirar outra' : 'Tirar foto pro cartão do treino'} style={{ minHeight: 56 }} onClick={() => inputFoto.current?.click()}>
            {t.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.foto} alt="" style={{ width: 26, height: 22, borderRadius: 5, objectFit: 'cover', border: '1.5px solid currentColor' }} />
            ) : (
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            )}
            {t.foto ? 'Foto guardada' : 'Tirar foto'}
          </button>
          <input
            ref={inputFoto}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              void fotoEscolhida(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>

      <div className="c-row c-mta" style={{ gap: 10 }}>
        <button type="button" className="c-btn sec ico" aria-label={pausado ? 'Continuar o treino' : 'Pausar o treino'} aria-pressed={pausado} onClick={v.pausar}>
          {pausado ? (
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 5v14l12-7z" />
            </svg>
          ) : (
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          )}
        </button>
        <button type="button" className="c-btn" style={{ flex: 1 }} onClick={() => setFolha('fim')}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <rect x="4" y="4" width="16" height="16" rx="3" />
          </svg>
          Encerrar treino
        </button>
      </div>

      <SheetEncerrar
        open={folha === 'fim'}
        onClose={() => setFolha(null)}
        db={db}
        seg={seg}
        dur={dur}
        focoInicial={t.foco}
        placeIdInicial={t.placeId}
        juntos={aqui.length}
        nomeGrupo={sessao?.grupoId ? nomeGrupo : null}
        xpFim={completo ? xp.prev.total : 0}
        motivoDe={(placeId, s) => validarTreino(db, { modalidade: 'academia', duracaoMin: Math.max(1, Math.round(s / 60)), placeId })}
        onEncerrar={finalizar}
        onFoco={(f) => {
          t.foco = f
          v.salvar()
        }}
      />
      {/* recados por voz ficam no histórico do treino; o toque longo não é preciso aqui (sem água) */}
      <span className="tb3-sr" aria-live="polite">
        {recado ? `${S.pessoa(db, recado.deId)?.nome ?? ''}: ${recado.texto}` : ''}
      </span>
    </Screen>
  )
}

/** A corrente do combo: quem está aqui ligado por traço cheio; quem não veio, tracejado e apagado. */
function Corrente({ corrente, foco, segTotal, seg, recado, emSessao }: { corrente: Junto[]; foco: string; segTotal: number; seg: number; recado: { deId: string; texto: string } | null; emSessao: boolean }) {
  const n = corrente.length
  const w = 100 / n
  return (
    <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: 6, alignItems: 'start', marginTop: 14, textAlign: 'center' }}>
      {corrente.slice(1).map((j, i) => {
        const a = corrente[i]
        const cheio = a.aqui && j.aqui
        return cheio ? (
          <i key={`l${j.person.id}`} aria-hidden="true" style={{ position: 'absolute', top: 23, left: `${w * (i + 0.5)}%`, width: `${w}%`, height: 3, borderRadius: 2, background: 'var(--c-grp)' }} />
        ) : (
          <i key={`l${j.person.id}`} aria-hidden="true" style={{ position: 'absolute', top: 24, left: `${w * (i + 0.5)}%`, width: `${w}%`, borderTop: '2px dashed var(--c-line2)' }} />
        )
      })}
      {corrente.map((j, idx) => {
        const ultimo = idx === n - 1 && n > 1
        const min = Math.max(0, Math.floor((j.eu ? seg : segTotal - j.desdeSeg) / 60))
        const sub = j.aqui ? `${foco} · ${min} min` : j.chamado ? (j.chamado.respondeu ? (j.chamado.resposta === 'indo' ? 'tô indo' : 'hoje não dá') : 'chamado agora') : j.status === 'tô indo' ? 'tô indo' : !emSessao ? 'não tá aqui' : seg < 15 * 60 ? 'ainda não chegou' : 'não veio hoje'
        const bolha = recado && recado.deId === j.person.id
        return (
          <div key={j.person.id} className="c-col c-ctr" style={{ gap: 2, position: 'relative', minWidth: 0 }}>
            <div style={{ position: 'relative', zIndex: 1, marginBottom: 4 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={j.eu ? 'c-av me' : j.aqui ? 'c-av g' : 'c-av'} src={j.person.foto} alt={j.eu ? `Você, ${j.person.nome}` : j.person.nome} style={j.aqui ? { width: 48, height: 48 } : { width: 48, height: 48, borderStyle: 'dashed', filter: 'grayscale(1)', opacity: 0.55 }} />
              {j.aqui && (
                <span aria-hidden="true" style={{ position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: '50%', background: 'var(--c-live)', color: 'var(--c-grp-ink)', border: '2px solid var(--c-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={11} w={4} />
                </span>
              )}
            </div>
            <span className={j.aqui ? 'c-sm c-b' : 'c-sm c-b c-mute'} style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {j.eu ? 'Você' : j.person.nome}
            </span>
            <span className="c-xs c-mute" style={{ maxWidth: '100%', textWrap: 'balance' }}>{sub}</span>
            {bolha && (
              <span role="status" aria-label={`${j.person.nome}: ${recado.texto}`} style={{ position: 'absolute', zIndex: 2, top: -20, ...(ultimo ? { right: 'calc(50% + 14px)' } : { left: 'calc(50% + 14px)' }), padding: '5px 10px', borderRadius: ultimo ? '12px 12px 3px 12px' : '12px 12px 12px 3px', background: 'var(--c-inv)', color: 'var(--c-inv-text)', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)', whiteSpace: 'nowrap', boxShadow: '0 6px 14px rgba(0, 0, 0, .25)', maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {recado.texto}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

function IcoSino() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  )
}
