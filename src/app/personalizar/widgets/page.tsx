'use client'
// CWidgets · /personalizar/widgets — "Na tela do celular": widgets da tela inicial com os números de
// verdade (toque abre como pôr), a tela de bloqueio durante o treino, esconder nomes e o ícone do app.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtKm, fmtNum, fmtRitmo, fmtTempo, horaCurta } from '@/lib/economy'
import { Screen, Sheet, BackButton, effectiveTema, useModoJogo, useToast } from '@/components'
import { aplicarIconeNaPagina } from '../temas/_lib/icone'
import { faltamTexto, iconesInfo, nomePaleta, type IconeInfo } from '../temas/_lib/visual'
import { AppIcon } from '../temas/_components/AppIcon'
import { Cadeado, Ingresso } from '../temas/_components/TemaCard'
import { COMO_POR, MODELOS, sobreDaConta, type SO } from './_lib/modelos'
import { nomesNutris } from '@/lib/pessoa'

const MOD_NOME: Record<string, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Em casa' }
// ícone genérico de outro app: cor do sistema, igual em todo tema (exceção do DESIGN-C, como a Ilha Dinâmica)
const generico: CSSProperties = { background: 'linear-gradient(160deg, #3B4248, #23282C)', color: '#FFFFFF' }
const os: CSSProperties = { backgroundColor: 'var(--c-card)', textAlign: 'left', cursor: 'pointer', font: 'inherit' }

// fundo dos ícones na grade, como no desenho do CWidgets (Simply sem cartão; escuro e tingido com o fundo do sistema)
const FUNDO_GRADE: Record<string, CSSProperties> = {
  grafite: { background: undefined },
  escuro: { background: 'var(--c-frame)' },
  tingido: { background: 'radial-gradient(80% 80% at 30% 20%, #2A2F33, #121416)' },
}

type Peca = 'sequencia' | 'passe' | 'trio' | 'saude' | 'semana' | 'dica' | 'bloqueio'
const PECAS: Record<Peca, { titulo: string; ios: string; android: string; modeloIos: string; modeloAndroid: string; sobre: string }> = {
  sequencia: { titulo: 'Sequência e próximo treino', ios: 'médio', android: '4×2', modeloIos: 'proximo-m', modeloAndroid: 'sequencia', sobre: 'A chama com as semanas seguidas do grupo, os 7 dias e o próximo treino com o botão Entrar.' },
  passe: { titulo: 'Passe da temporada', ios: 'pequeno', android: '2×2', modeloIos: 'pequenos-2', modeloAndroid: 'passe', sobre: 'O nível do passe, a barra e o próximo prêmio grátis. Nunca mostra Premium nem cadeado.' },
  trio: { titulo: 'Trio agora', ios: 'pequeno', android: '2×2', modeloIos: 'squad-m', modeloAndroid: 'squad', sobre: 'O status que cada um marcou (cheguei, tô indo, e aí?). É o que a pessoa escreveu, nunca GPS.' },
  saude: { titulo: 'Saúde do dia', ios: 'pequeno', android: '2×2', modeloIos: 'pequenos-3', modeloAndroid: 'saude', sobre: 'Minutos se mexendo, passos e copos d’água de hoje, lidos com a sua permissão. Só você vê.' },
  dica: { titulo: 'Dica do dia', ios: 'médio', android: '4×2', modeloIos: 'dica-m', modeloAndroid: 'dica', sobre: 'Uma dica curta do Roger ou da Ana, sempre com “Orientação geral, não substitui consulta”. Toque abre a dica.' },
  semana: { titulo: 'Sua semana', ios: 'médio', android: '4×2', modeloIos: 'semana-m', modeloAndroid: 'semana', sobre: 'Os treinos da semana, km e tempo, com os dias em grupo e sozinho.' },
  bloqueio: { titulo: 'Durante o treino', ios: 'atividade ao vivo', android: 'notificação contínua', modeloIos: 'bloqueio', modeloAndroid: 'principais', sobre: 'Km juntos, tempo, ritmo, a meta do grupo e quem está junto. Mapa e localização, nunca.' },
}

function Fogo({ px = 22 }: { px?: number }) {
  return (
    <svg aria-hidden="true" width={px} height={px} viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)' }}>
      <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
    </svg>
  )
}

export default function Widgets() {
  const { db, update } = useDB()
  const router = useRouter()
  const toast = useToast()
  const { completo, zen, modo } = useModoJogo()
  const s = db.settings
  const [peca, setPeca] = useState<Peca | null>(null)
  const [so, setSo] = useState<SO>(() => (typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent) ? 'android' : 'ios'))

  const eu = S.me(db)
  const g = S.grupoPrincipal(db)
  const seq = g ? S.sequencia(db, g.id) : null
  const dias = S.semanaAtual(db)
  const agora = S.treinoDeAgora(db)
  const prox = agora ?? S.proximoTreino(db)
  const lp = S.levelProgress(eu.xp)
  const premio = S.nextFreePrize(db)
  const trio = S.trioAgora(db)
  const saude = S.saudeHoje(db)
  const semana = S.resumoSemana(db)
  const dica = S.dicaDoDia(db)
  const autorDica = dica ? (dica.autorId === 'ambos' ? nomesNutris(db) : S.pessoa(db, dica.autorId)?.nome ?? '') : ''
  const efetivo = effectiveTema(s, { hour: new Date(Date.parse(db.clock) - 3 * 3600_000).getUTCHours() })
  const nomeTema = db.themes.find((t) => t.id === efetivo)?.nome ?? 'Petróleo'
  const icones = iconesInfo(db)

  // quando é o próximo: "Hoje, 6h15"
  const quando = (() => {
    if (!prox) return ''
    const hj = S.hoje(db)
    const dia = new Date(Date.parse(prox.session.inicio) - 3 * 3600_000).toISOString().slice(0, 10)
    return dia === hj ? `Hoje, ${horaCurta(prox.session.inicio)}` : prox.quando
  })()
  const premioTxt = premio ? `${premio.marco ? '★ ' : ''}${premio.nome.replace(/^Kit /, '').replace(/\s*"[^"]*"\s*$/, '').replace(/\+\s/g, '+ ')}` : ''

  // treino ao vivo de exemplo: 14:54 de corrida (ou caminhada) com quem vai
  const sessao = prox?.session ?? null
  const vivo = sessao ? S.aoVivo(db, sessao.id, 894) : null
  const junto = sessao ? S.pessoas(db, db.sessionParticipants.filter((p) => p.sessionId === sessao.id && p.personId !== db.meId && (p.rsvp === 'vou' || p.presente)).map((p) => p.personId)) : []
  const km = vivo?.km ?? 894 / 372
  const ritmo = Math.floor(vivo?.ritmoMedio || 372) // como no relógio: 6:12,5 é 6:12
  const meta = vivo?.metaKm ?? sessao?.metaKm ?? null
  const pct = meta ? Math.min(100, Math.round((km / meta) * 100)) : 0
  const esconder = !!s.privacidade.esconderNomesBloqueio
  const nomesJunto = junto.length ? (esconder ? `${junto.length} do grupo` : S.juntarNomes(db, junto.map((p) => p.id), false)) : ''
  const titulo = sessao?.titulo ?? 'Treino sozinho'
  const verbo = sessao?.modalidade === 'caminhada' ? 'Caminhando' : sessao?.modalidade === 'corrida' || !sessao ? 'Correndo' : sessao?.modalidade === 'natacao' ? 'Nadando' : 'Treinando'
  const comKm = !sessao || sessao.modalidade === 'corrida' || sessao.modalidade === 'caminhada'
  const destaque = comKm ? `${fmtKm(km)} km` : fmtTempo(894)
  const metaMin = sessao?.duracaoMin ?? 60

  const nomeGrade = (i: IconeInfo) => (i.id === 'grafite' ? 'Simply' : i.nome)
  const usarIcone = (i: IconeInfo) => {
    if (!i.liberado) {
      router.push(`${R.icone}?previa=${i.id}`)
      return
    }
    if (i.id === s.icone) {
      toast(
        <>
          O ícone <b>{nomeGrade(i)}</b> já está na sua tela
        </>,
      )
      return
    }
    const antes = s.icone
    update((d) => {
      d.settings.icone = i.id
    })
    aplicarIconeNaPagina(i.id)
    toast(
      <>
        Ícone <b>{nomeGrade(i)}</b> aplicado
      </>,
      { undo: () => update((d) => void (d.settings.icone = antes)) },
    )
  }

  const esconderNomes = () => {
    const novo = !esconder
    update((d) => {
      d.settings.privacidade.esconderNomesBloqueio = novo
    })
    toast(novo ? 'Nomes escondidos na tela de bloqueio' : 'Nomes aparecem na tela de bloqueio', { undo: () => update((d) => void (d.settings.privacidade.esconderNomesBloqueio = !novo)) })
  }

  const ligarSaude = () => {
    const novo = !s.privacidade.saudeCelular
    update((d) => {
      d.settings.privacidade.saudeCelular = novo
    })
    toast(novo ? 'Saúde do celular ligada: só você vê' : 'Saúde do celular desligada', { undo: () => update((d) => void (d.settings.privacidade.saudeCelular = !novo)) })
  }

  const grade: { id: string; sub: string }[] = [
    { id: 'petroleo', sub: 'do tema' },
    { id: 'escuro', sub: 'iOS' },
    { id: 'tingido', sub: 'iOS' },
    { id: 'tematico', sub: 'Android' },
    { id: 'grafite', sub: 'grátis' },
    { id: 'pb', sub: 'grátis' },
    { id: 'neon', sub: '' },
    { id: 'brasa', sub: '' },
  ]

  const abrirTecla = (p: Peca) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setPeca(p)
    }
  }
  const widgetBtn = (p: Peca, label: string, children: ReactNode, cls: string, extra?: CSSProperties) => (
    // o tamanho do sistema (150 px) é o mínimo: com texto Maior o widget cresce em vez de cortar
    <div role="button" tabIndex={0} className={`c-os ${cls}`} aria-label={`${label}. Toque pra ver como pôr`} onClick={() => setPeca(p)} onKeyDown={abrirTecla(p)} style={{ ...os, height: 'auto', minHeight: 150, ...extra }}>
      {children}
    </div>
  )

  const pecaAtual = peca ? PECAS[peca] : null
  const modelo = pecaAtual ? MODELOS[so].find((m) => m.id === (so === 'ios' ? pecaAtual.modeloIos : pecaAtual.modeloAndroid)) : null

  return (
    <Screen nav={false} style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}>
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.personalizar} label="Voltar pro Personalizar" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Personalizar</span>
          <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
            Na tela do celular
          </h1>
        </div>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Widgets, tela de bloqueio e ícone. Tudo segue o seu tema:{' '}
        <b style={{ color: 'var(--c-text)' }}>
          {nomeTema} · {nomePaleta(db)}
        </b>
        .
      </p>

      {/* widgets da tela inicial (iPhone e Android): prévia em tamanho real; tocar mostra como pôr */}
      <div className="c-sec" style={{ marginTop: 4 }}>
        <h2 className="c-st">Widgets</h2>
        <Link className="c-xs c-mute" href={`${R.widgets}/catalogo`} aria-label="4 modelos de widget: ver todos e como pôr">
          4 modelos
        </Link>
      </div>
      <div className="c-wall" aria-label="Prévia da tela inicial com os widgets do TB3. Toque num widget pra ver como pôr">
        <img src="/fotos/noite.jpg" alt="" />
        {zen || !g
          ? widgetBtn(
              'semana',
              `Sua semana: ${semana.treinos} treinos, ${fmtKm(semana.km)} km${prox ? `. Próximo: ${quando}` : ''}`,
              <>
                <div className="c-col" style={{ flex: 1.1, gap: 6 }}>
                  <span className="c-lbl">Sua semana</span>
                  <span className="c-row" style={{ gap: 6, alignItems: 'baseline' }}>
                    <span className="c-num" style={{ fontSize: 'calc(40px * var(--c-fs))' }}>{semana.treinos}</span>
                    <span className="c-xs c-b">{semana.treinos === 1 ? 'treino' : 'treinos'}</span>
                  </span>
                  <div className="c-row" style={{ gap: 3 }}>
                    {dias.map((d) => (
                      <div key={d.dia} className={`c-dayck xs${d.tipo === 'grupo' ? ' g' : d.tipo === 'sozinho' ? ' s' : d.tipo === 'hoje' ? ' hj' : d.tipo === 'futuro' ? ' fut' : ''}`} style={{ width: 15, height: 15 }} />
                    ))}
                  </div>
                  <span className="c-xs c-mute c-mta">
                    {fmtKm(semana.km)} km · {semana.minutos} min
                  </span>
                </div>
                <ProximoCol prox={prox} quando={quando} />
              </>,
              'm',
              { flexDirection: 'row', gap: 14 },
            )
          : widgetBtn(
              'sequencia',
              `${g?.nome ?? 'Seu grupo'}: ${seq?.semanas ?? 0} semanas seguidas${seq?.fechaHoje ? `, fecha hoje e vira ${seq.vira}` : ''}. Próximo: ${quando || 'nada marcado'}`,
              <>
                <div className="c-col" style={{ flex: 1.1, gap: 6 }}>
                  <span className="c-lbl">{g?.nome ?? 'Seu grupo'}</span>
                  <div className="c-row" style={{ gap: 4, alignItems: 'flex-end' }}>
                    <Fogo />
                    <span className="c-num c-tf" style={{ fontSize: 'calc(40px * var(--c-fs))' }}>
                      {seq?.semanas ?? 0}
                    </span>
                    <span className="c-xs c-b" style={{ paddingBottom: 3 }}>
                      {seq?.semanas === 1 ? 'semana' : 'semanas'}
                    </span>
                  </div>
                  <div className="c-row" style={{ gap: 3 }}>
                    {dias.map((d) => (
                      <div key={d.dia} className={`c-dayck xs${d.tipo === 'grupo' ? ' g' : d.tipo === 'sozinho' ? ' s' : d.tipo === 'hoje' ? ' hj' : d.tipo === 'futuro' ? ' fut' : ''}`} style={{ width: 15, height: 15 }} />
                    ))}
                  </div>
                  <span className="c-xs c-mute c-mta">{seq?.fechaHoje ? `Fecha hoje e vira ${seq.vira}` : seq?.aberta ? 'Semana aberta: bora fechar' : 'Semana fechada'}</span>
                </div>
                <ProximoCol prox={prox} quando={quando} />
              </>,
              'm',
              { flexDirection: 'row', gap: 14 },
            )}
        <div className="c-g2" style={{ gap: 12 }}>
          {zen
            ? widgetBtn(
                'dica',
                dica ? `Dica do dia, ${autorDica}: ${dica.titulo}. Orientação geral, não substitui consulta` : 'Dica do dia',
                <>
                  <span className="c-lbl">Dica do dia</span>
                  <span className="c-b c-sm" style={{ lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {dica?.titulo ?? 'Sem dica nova hoje'}
                  </span>
                  <span className="c-xs c-mute c-mta" style={{ lineHeight: 1.3 }}>
                    {autorDica}
                    <br />
                    Orientação geral
                  </span>
                </>,
                's',
                { width: 'auto' },
              )
            : widgetBtn(
                'passe',
                completo ? `Passe: nível ${lp.nivel}, faltam ${lp.faltam} XP pro ${lp.proximo ?? 50}. Próximo prêmio grátis: ${premioTxt}` : `Passe: próximo prêmio ${premioTxt}, ${premio ? faltamTexto(db, premio.faltam, modo) : ''}`,
                <>
                  <span className="c-lbl">Passe</span>
                  <span className="c-d c-h2">{completo ? `Nível ${lp.nivel}` : premio ? premio.rotulo || 'Próximo prêmio' : 'Trilha completa'}</span>
                  <div className="c-bar a">
                    <i style={{ width: `${lp.pct}%` }} />
                  </div>
                  <span className="c-xs c-mta" style={{ lineHeight: 1.3 }}>
                    {premio ? (
                      <>
                        <b className="c-tn">{completo ? `Faltam ${fmtNum(premio.faltam)} pro ${premio.nivel}` : faltamTexto(db, premio.faltam, modo).replace(/^f/, 'F')}</b>
                        <br />
                        <span className="c-mute">{premioTxt}</span>
                      </>
                    ) : (
                      <b>Você fechou a trilha</b>
                    )}
                  </span>
                </>,
                's',
                { width: 'auto' },
              )}
          {widgetBtn(
            'trio',
            `${g ? `${g.nome} agora` : 'Trio agora'}: ${trio.itens.length ? trio.itens.map((i) => `${i.person.nome}, ${i.status}`).join('; ') : 'ninguém marcou ainda'}`,
            <>
              <span className="c-lbl">{g && g.nome.length <= 12 ? `${g.nome.split(' ')[0]} agora` : 'Trio agora'}</span>
              {trio.itens.slice(0, 2).map((i) => (
                <span key={i.person.id} className="c-row c-xs" style={{ gap: 7, minWidth: 0 }}>
                  <span style={{ position: 'relative', display: 'flex' }}>
                    <img className="c-av xs" src={i.person.foto} alt="" />
                    <i className={`c-st-dot${i.tipo === 'indo' ? ' go' : ''}`} style={{ width: 9, height: 9 }} />
                  </span>
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {i.person.nome}: {i.status.replace(/ na praça$/, '')}
                  </span>
                </span>
              ))}
              {!trio.itens.length && <span className="c-xs c-mute">Ninguém marcou ainda</span>}
              <span className="c-row c-xs c-mute" style={{ gap: 7 }}>
                <img className="c-av xs me" src={eu.foto} alt="" />
                Você: {eu.status?.texto ?? 'e aí?'}
              </span>
            </>,
            's',
            { width: 'auto', gap: 7 },
          )}
          {widgetBtn(
            'saude',
            saude.permitido ? `Saúde hoje: ${saude.minutos} minutos se mexendo, ${saude.passos} passos, ${saude.copos} copos d’água. Só você vê` : `Saúde hoje: ${saude.copos} ${saude.copos === 1 ? 'copo' : 'copos'} d’água; minutos e passos precisam da Saúde do celular`,
            saude.permitido ? (
              <>
                <span className="c-lbl">Saúde hoje</span>
                <span className="c-row" style={{ gap: 6, alignItems: 'baseline' }}>
                  <span className="c-num" style={{ fontSize: 'calc(30px * var(--c-fs))' }}>
                    {saude.minutos}
                  </span>
                  <span className="c-xs c-mute">min se mexendo</span>
                </span>
                <span className="c-xs">
                  <b>{fmtNum(saude.passos)}</b> <span className="c-mute">passos</span>
                </span>
                <span className="c-xs">
                  <b>{saude.copos}</b> <span className="c-mute">{saude.copos === 1 ? 'copo d’água' : 'copos d’água'}</span>
                </span>
                <span className="c-xs c-mute c-mta">Só você vê</span>
              </>
            ) : (
              <>
                <span className="c-lbl">Saúde hoje</span>
                <span className="c-xs" style={{ lineHeight: 1.3 }}>
                  Ligue a Saúde do celular pra ver minutos e passos.
                </span>
                {/* a água é você que marca no app: aparece mesmo sem a Saúde */}
                <span className="c-xs">
                  <b>{saude.copos}</b> <span className="c-mute">{saude.copos === 1 ? 'copo d’água' : 'copos d’água'}</span>
                </span>
                <span className="c-xs c-b c-tsel c-mta">Toque pra ligar</span>
              </>
            ),
            's',
            { width: 'auto', gap: 4, alignSelf: 'start' },
          )}
          <div className="c-g2" style={{ gap: '10px 8px', alignContent: 'center', justifyItems: 'center' }}>
            <Link href={R.icone} className="c-col c-ctr" style={{ gap: 5 }} aria-label={`Ícone do TB3 na tela: ${icones.find((i) => i.id === s.icone)?.nome ?? 'Petróleo'}. Toque pra trocar`}>
              <AppIcon id={s.icone} />
              <span className="c-xs c-onph" style={{ color: 'var(--c-on-photo)' }}>
                TB3
              </span>
            </Link>
            {[
              { n: 'Câmera', i: <><rect x="4" y="7" width="16" height="12" rx="3" /><circle cx="12" cy="13" r="3.2" /><path d="M9 7l1.5-2h3L15 7" /></> },
              { n: 'Mapas', i: <><path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z" /><circle cx="12" cy="11" r="2.2" /></> },
              { n: 'Música', i: <><path d="M9 18V6l10-2v12" /><circle cx="7" cy="18" r="2.2" /><circle cx="17" cy="16" r="2.2" /></> },
            ].map((a) => (
              <span key={a.n} className="c-col c-ctr" style={{ gap: 5 }} aria-hidden="true">
                <span className="c-appic" style={generico}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    {a.i}
                  </svg>
                </span>
                <span className="c-xs c-onph" style={{ color: 'var(--c-on-photo)' }}>
                  {a.n}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="c-xs c-mute" style={{ marginTop: -4 }}>
        Pra pôr: segure a tela inicial, toque em + e procure “TB3 Move Junto”.
      </p>

      {/* tela de bloqueio durante o treino: atividade ao vivo + ilha (iPhone) e notificação contínua (Android) */}
      <div className="c-sec" style={{ marginTop: 4 }}>
        <h2 className="c-st">Durante o treino</h2>
        <span className="c-xs c-mute">tela de bloqueio</span>
      </div>
      <div
        role="button"
        tabIndex={0}
        className="c-wall"
        onClick={() => setPeca('bloqueio')}
        onKeyDown={abrirTecla('bloqueio')}
        aria-label={`Prévia da tela de bloqueio durante ${titulo.toLowerCase()}: ilha com ${destaque}, atividade ao vivo do iPhone e notificação contínua do Android${nomesJunto ? `, com ${nomesJunto}` : ''}. Toque pra ver como ligar`}
        style={{ gap: 10, cursor: 'pointer' }}
      >
        <img src="/fotos/movimento.jpg" alt="" style={{ opacity: 0.55 }} />
        <span className="c-island" aria-hidden="true">
          {!esconder && junto.length > 0 ? (
            <span className="c-stk">
              {junto.slice(0, 2).map((p) => (
                <img key={p.id} className="c-av xs" src={p.foto} alt="" style={{ borderColor: 'var(--c-frame)' }} />
              ))}
            </span>
          ) : (
            <AppIcon id={s.icone} size={22} style={{ borderRadius: 6 }} />
          )}
          <span style={{ width: 74 }} />
          <span className="c-row c-sm c-b" style={{ gap: 6, paddingRight: 8 }}>
            <i className="c-dot live" />
            {destaque}
          </span>
        </span>
        <span className="c-xs c-onph" style={{ alignSelf: 'center', marginTop: -4, color: 'var(--c-on-photo)' }} aria-hidden="true">
          iPhone
        </span>
        <span className="c-lockact" aria-hidden="true">
          <span className="c-row" style={{ gap: 10 }}>
            <AppIcon id={s.icone} size={28} style={{ borderRadius: 7 }} />
            <span className="c-sm c-b c-f1">{titulo}</span>
            <span className="c-live" style={{ height: 24, padding: '0 9px', color: 'var(--c-live)' }}>
              <i />
              ao vivo
            </span>
          </span>
          <span className="c-g3" style={{ gap: 6 }}>
            {comKm ? (
              <span className="c-col">
                <b className="c-num" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
                  {fmtKm(km)}
                </b>
                <span className="c-xs c-mute">{junto.length ? 'km juntos' : 'km'}</span>
              </span>
            ) : (
              <span className="c-col">
                <b className="c-num" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
                  {junto.length + 1}
                </b>
                <span className="c-xs c-mute">{junto.length ? 'juntos' : 'só você'}</span>
              </span>
            )}
            <span className="c-col">
              <b className="c-num" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
                {fmtTempo(894)}
              </b>
              <span className="c-xs c-mute">tempo</span>
            </span>
            <span className="c-col">
              <b className="c-num" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
                {comKm ? fmtRitmo(ritmo) : metaMin}
              </b>
              <span className="c-xs c-mute">{comKm ? 'ritmo /km' : 'min de meta'}</span>
            </span>
          </span>
          {comKm && meta ? (
            <span className="c-bar">
              <i style={{ width: `${pct}%` }} />
            </span>
          ) : null}
          <span className="c-xs c-mute">
            {nomesJunto ? `${nomesJunto} com você` : 'Só você, no seu ritmo'}
            {comKm && meta ? ` · meta ${Number.isInteger(meta) ? meta : fmtKm(meta)} km` : ''}
          </span>
        </span>
        <span className="c-xs c-onph" style={{ alignSelf: 'center', color: 'var(--c-on-photo)' }} aria-hidden="true">
          Android
        </span>
        <span className="c-lockact" aria-hidden="true" style={{ borderRadius: 26, background: 'rgba(30,34,38,.9)', gap: 8 }}>
          <span className="c-row" style={{ gap: 8 }}>
            <AppIcon id={s.icone} size={22} variante="claro" style={{ borderRadius: '50%' }} />
            <span className="c-xs c-mute c-f1">TB3 Move Junto · agora</span>
          </span>
          <span className="c-sm c-b">
            {verbo}
            {nomesJunto ? ` com ${esconder ? 'o grupo' : nomesJunto}` : ''}{comKm ? ` · ${destaque}` : ''}
          </span>
          <span className="c-xs c-mute">
            {comKm ? `${fmtTempo(894)} · ritmo ${fmtRitmo(ritmo)}/km` : `${fmtTempo(894)} de ${metaMin} min`}
          </span>
          <span className="c-row" style={{ gap: 18, marginBottom: -6 }}>
            <span className="c-row c-sm c-b" style={{ minHeight: 40, color: 'var(--c-grp2)' }}>
              Pausar
            </span>
            <span className="c-row c-sm c-b" style={{ minHeight: 40, color: 'var(--c-grp2)' }}>
              Finalizar
            </span>
          </span>
        </span>
      </div>
      <section className="c-card" aria-label="Privacidade na tela de bloqueio" style={{ gap: 6, padding: '12px 14px' }}>
        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-b c-f1">Esconder nomes na tela de bloqueio</span>
          <button type="button" className={`c-sw${esconder ? ' on' : ''}`} aria-pressed={esconder} aria-label="Esconder nomes na tela de bloqueio" onClick={esconderNomes} />
        </div>
        <p className="c-xs c-mute">{esconder ? 'Aparecem só os números e quantas pessoas do grupo estão junto.' : 'Aparecem só números e nomes do grupo.'} Mapa e localização, nunca.</p>
      </section>

      {/* ícone do app: dos temas, escuro e tingido do iOS, temático do Android */}
      <div className="c-sec" style={{ marginTop: -5, marginBottom: 'calc(var(--c-gap) * -.55 - 9px)' }}>
        <h2 className="c-st">Ícone do app</h2>
        <Link className="c-lk" href={R.icone} aria-label="Ver todos os ícones, inclusive os do passe">
          Ver todos
        </Link>
      </div>
      <div className="c-g4" role="radiogroup" aria-label="Ícone do app" style={{ gap: '6px 4px' }}>
        {grade
          .map((x) => ({ x, i: icones.find((i) => i.id === x.id)! }))
          // no Zen o passe some: fica só o que já é seu
          .filter(({ i }) => i && !i.oculto && (!zen || i.liberado))
          .map(({ x, i }) => {
            const on = s.icone === i.id
            const premiumTrav = !i.liberado && (i.estado === 'alcancado' || i.estado === 'premium')
            const sub = x.sub || (i.liberado ? 'ganho' : premiumTrav ? 'Premium' : completo ? `nível ${i.nivel}` : 'no passe')
            return (
              <button
                key={i.id}
                type="button"
                className={`c-icopt${on ? ' on' : ''}`}
                role="radio"
                aria-checked={on}
                aria-label={`Ícone ${nomeGrade(i)}${x.sub === 'iOS' || x.sub === 'Android' ? ` do ${x.sub}` : ''}${i.liberado ? (i.origem === 'passe' ? `, ganho${completo ? ` no nível ${i.nivel}` : ''} do passe` : '') : premiumTrav ? `, do tema exclusivo da trilha Premium${completo ? `, nível ${i.nivel}` : ''}. Toque pra ver como fica` : `, sai ${completo ? `no nível ${i.nivel}` : 'na trilha'} do passe. Toque pra ver como fica`}${on ? '. Em uso' : ''}`}
                onClick={() => usarIcone(i)}
              >
                {!i.liberado && <span className="c-pin">{premiumTrav ? <Cadeado px={12} sw={2.8} /> : <Ingresso px={12} />}</span>}
                <AppIcon id={i.id} apagado={!i.liberado && !premiumTrav} style={FUNDO_GRADE[i.id]} />
                <span className="c-xs c-b" style={{ textAlign: 'center' }}>
                  {nomeGrade(i)}
                </span>
                <span className="c-xs c-mute" style={{ marginTop: -5 }}>
                  {sub}
                </span>
              </button>
            )
          })}
      </div>

      <Sheet
        open={!!pecaAtual}
        onClose={() => setPeca(null)}
        eyebrow={peca === 'bloqueio' ? 'Tela de bloqueio' : 'Widget da tela inicial'}
        title={pecaAtual?.titulo}
        footer={
          <div className="c-g2">
            <Link className="c-btn sec in" href={`${R.widgets}/catalogo?so=${so}`}>
              Todos os modelos
            </Link>
            <button type="button" className="c-btn in" onClick={() => setPeca(null)}>
              Entendi
            </button>
          </div>
        }
      >
        {pecaAtual && (
          <>
            <p className="c-sm">{sobreDaConta(db, pecaAtual.sobre)}</p>
            <div className="c-seg" role="radiogroup" aria-label="Celular">
              <button type="button" className={so === 'ios' ? 'on' : undefined} role="radio" aria-checked={so === 'ios'} onClick={() => setSo('ios')}>
                iPhone · {pecaAtual.ios}
              </button>
              <button type="button" className={so === 'android' ? 'on' : undefined} role="radio" aria-checked={so === 'android'} onClick={() => setSo('android')}>
                Android · {pecaAtual.android}
              </button>
            </div>
            {modelo && (
              <figure style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ overflowX: 'auto', borderRadius: 'var(--c-r2)', border: 'var(--c-bw) solid var(--c-line)', overscrollBehaviorX: 'contain' }}>
                  <img src={modelo.img} alt={modelo.alt} style={{ display: 'block', height: 150, width: 'auto', maxWidth: 'none' }} />
                </div>
                <figcaption className="c-xs c-mute">Deslize pro lado: o mesmo widget em cada tema. Ele segue o seu, {nomeTema}.</figcaption>
              </figure>
            )}
            {peca === 'saude' && (
              <div className="c-row" style={{ gap: 10, padding: '4px 0' }}>
                <span className="c-col c-f1" style={{ gap: 2 }}>
                  <span className="c-b">Saúde do celular</span>
                  <span className="c-xs c-mute">Minutos, passos e copos. Só você vê; nunca vira XP sem você deixar.</span>
                </span>
                <button type="button" className={`c-sw${s.privacidade.saudeCelular ? ' on' : ''}`} aria-pressed={s.privacidade.saudeCelular} aria-label="Ligar a Saúde do celular" onClick={ligarSaude} />
              </div>
            )}
            {peca === 'bloqueio' && (
              <div className="c-row" style={{ gap: 10, padding: '4px 0' }}>
                <span className="c-b c-f1">Esconder nomes na tela de bloqueio</span>
                <button type="button" className={`c-sw${esconder ? ' on' : ''}`} aria-pressed={esconder} aria-label="Esconder nomes na tela de bloqueio" onClick={esconderNomes} />
              </div>
            )}
            {COMO_POR[so]
              .filter((c, i) => (peca === 'bloqueio' ? c.titulo !== 'Na tela inicial' : i === 0))
              .map((c) => (
                <section key={c.titulo} className="c-col" style={{ gap: 6 }}>
                  <span className="c-lbl">{c.titulo}</span>
                  <ol className="c-sm" style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {c.passos.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ol>
                </section>
              ))}
          </>
        )}
      </Sheet>
    </Screen>
  )
}

/** "Corrida · Praça" (sem repetir "Academia · Academia") */
function lugarCurto(mod: string, local: string) {
  const l = local.length <= 12 ? local : local.split(' ')[0]
  return l.toLowerCase().startsWith(mod.toLowerCase()) ? local : `${mod} · ${l}`
}

function ProximoCol({ prox, quando }: { prox: ReturnType<typeof S.proximoTreino>; quando: string }) {
  return (
    <div className="c-col" style={{ flex: 1, gap: 3, paddingLeft: 14, borderLeft: '1px solid var(--c-div)' }}>
      <span className="c-lbl">Próximo</span>
      <span className="c-d c-h2">{prox ? quando : 'Nada marcado'}</span>
      <span className="c-xs c-mute">{prox ? lugarCurto(MOD_NOME[prox.session.modalidade] ?? prox.session.modalidade, prox.session.localTexto) : 'Marque na Agenda'}</span>
      <span className="c-btn sm c-mta" style={{ height: 34, padding: '0 12px', fontSize: 'calc(17px * var(--c-dz))' }}>
        {prox ? 'Entrar' : 'Marcar'}
      </span>
    </div>
  )
}
