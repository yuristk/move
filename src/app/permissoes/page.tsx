'use client'
// CPermissoes · /permissoes — passo 3 de 3: "Só o necessário". Cada chave grava em db.settings.privacidade
// e, quando existe no navegador, pede a permissão de verdade (localização, notificação, câmera) na hora
// em que a pessoa liga. Cada item diz onde mudar depois. "Entrar no app" conclui o primeiro uso
// (completeOnboarding) e vai pro /comeco (persona iniciante) ou pro Início.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useDB, useMe } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { completeOnboarding, horaCurta } from '@/lib/economy'
import { Screen, ScreenSkeleton, useModoJogo, useToast } from '@/components'
import type { Modalidade, Person, Session } from '@/lib/types'
import { PassosHeader } from '../cadastro/_components/Passos'
import { amigosNoApp, entrarNoGrupoDoConvite, grupoDoConvite, juntar, noGrupo, nomeDoDia, presentesIniciais, quemTeEspera } from '../cadastro/_lib/entrada'
import { NOME, avisoDaResposta, estadoNavegador, gravar, pedir, type Chave, type EstadoNavegador } from './_lib/permissoes'

const ESTADO: Record<Chave, [string, string]> = {
  localizacao: ['ligada', 'desligada'],
  avisosGrupo: ['ligados', 'desligados'],
  saudeCelular: ['ligada', 'desligada'],
  camera: ['ligada', 'desligada'],
}
// "marcou uma corrida", "abriu uma sessão de academia"
const UM: Record<Modalidade, string> = { corrida: 'uma corrida', caminhada: 'uma caminhada', academia: 'um treino de academia', natacao: 'uma natação', funcional: 'um funcional', 'em-casa': 'um treino em casa' }
const DE: Record<Modalidade, string> = { corrida: 'corrida', caminhada: 'caminhada', academia: 'academia', natacao: 'natação', funcional: 'funcional', 'em-casa': 'treino em casa' }

const Seta = ({ size = 24, sw = 2.4 }: { size?: number; sw?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

export default function Permissoes() {
  const { db, ready } = useDB()
  if (!ready) return <ScreenSkeleton nav={false} padTop={36} header="interna" cards={[300, 220, 220, 220, 120, 190]} />
  return <Tela key={db.meId} />
}

function Tela() {
  const { db, update } = useDB()
  const eu = useMe()
  const router = useRouter()
  const toast = useToast()
  const modo = useModoJogo()
  const pv = db.settings.privacidade
  const [pedindo, setPedindo] = useState<Chave | null>(null)
  const [navegador, setNavegador] = useState<Partial<Record<Chave, EstadoNavegador>>>({})
  const [pediu, setPediu] = useState<Chave[]>([])

  // o que o navegador já respondeu antes (pra avisar quando está bloqueado)
  const lerNavegador = () => {
    for (const ch of ['localizacao', 'avisosGrupo', 'camera'] as Chave[]) estadoNavegador(ch).then((e) => setNavegador((x) => ({ ...x, [ch]: e })))
  }
  useEffect(lerNavegador, [])

  const alternar = async (ch: Chave) => {
    if (pedindo) return
    const on = !pv[ch]
    update((d) => gravar(d, ch, on))
    const desfazer = () => update((d) => gravar(d, ch, !on))
    if (!on) {
      toast(
        <>
          {NOME[ch]} <b>{ESTADO[ch][1]}</b>
        </>,
        { undo: desfazer },
      )
      return
    }
    if (ch === 'saudeCelular') {
      toast(
        <>
          Saúde ligada: o widget <b>Passos</b> aparece no seu Início
        </>,
        { undo: desfazer },
      )
      return
    }
    setPedindo(ch)
    const r = await pedir(ch)
    setPedindo(null)
    setPediu((x) => (x.includes(ch) ? x : [...x, ch]))
    lerNavegador()
    const aviso = avisoDaResposta(ch, r)
    if (aviso && !aviso.manter) {
      update((d) => gravar(d, ch, false))
      toast(aviso.texto, { duration: 8000 })
      return
    }
    toast(
      aviso ? (
        aviso.texto
      ) : (
        <>
          {NOME[ch]} <b>{ESTADO[ch][0]}</b>
        </>
      ),
      { undo: () => update((d) => gravar(d, ch, false)), duration: aviso ? 8000 : undefined },
    )
  }

  const entrar = () => {
    // quem veio por link de convite com grupo já entra no grupo (o convite das boas-vindas promete)
    const g = grupoDoConvite(db)
    update((d) => {
      completeOnboarding(d)
      entrarNoGrupoDoConvite(d)
    })
    if (g) toast(<>Você entrou {noGrupo(g).slice(0, 2)} <b>{g.nome}</b></>)
    router.push(db.persona === 'iniciante' ? R.comeco : R.inicio)
  }

  const espera = quemTeEspera(db)
  const pres = presentesIniciais(db)
  const p = S.passe(db)
  const comeco = p.nivel <= pres.nivel
  // no mapa: quem te espera (ou amigos) e você no meio da rota
  const naRota = espera?.pessoas.length ? espera.pessoas : amigosNoApp(db, 2)
  const grupoNome = espera?.grupo.nome ?? S.grupoPrincipal(db)?.nome ?? null

  const chave = (ch: Chave, label: string) => {
    const on = !!pv[ch]
    const ocupado = pedindo === ch
    return (
      <button
        type="button"
        className={`c-sw${on ? ' on' : ''}`}
        aria-pressed={on}
        aria-label={label}
        aria-busy={ocupado || undefined}
        disabled={!!pedindo && !ocupado}
        onClick={() => alternar(ch)}
        style={{ margin: '-4px -4px 0 0', opacity: ocupado ? 0.6 : undefined }}
      />
    )
  }
  // bloqueado no navegador com a chave ligada: localização e câmera não funcionam; os avisos ficam só no app
  // (dos avisos, só avisa depois de pedir aqui: o app mostra os avisos de qualquer jeito)
  const bloqueado = (ch: Chave) =>
    pv[ch] && navegador[ch] === 'denied' && (ch !== 'avisosGrupo' || pediu.includes(ch)) ? (
      <p className="c-row c-xs c-mute" role="status" style={{ gap: 6, marginTop: -4 }}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16v.01" />
        </svg>
        <span>{ch === 'avisosGrupo' ? 'As notificações estão bloqueadas no navegador: os avisos aparecem só aqui no app.' : 'O navegador está bloqueando. Libera nos ajustes do navegador.'}</span>
      </p>
    ) : null
  const mudaEm = (href: string, texto: string) => (
    <>
      <hr className="c-hr" />
      <div className="c-row c-wrap" style={{ gap: '0 6px', margin: '-8px 0 -12px' }}>
        <span className="c-xs c-mute">Muda depois em</span>
        <Link className="c-lk" href={href}>
          {texto}
        </Link>
      </div>
    </>
  )
  const topo = (icone: ReactNode, titulo: string, texto: ReactNode, ch: Chave, mute = false) => (
    <div className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
      <span className="c-lico" aria-hidden="true" style={mute ? { color: 'var(--c-mute)' } : undefined}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {icone}
        </svg>
      </span>
      <div className="c-col c-f1" style={{ gap: 3, paddingTop: 1 }}>
        <h2 className="c-b c-lg">{titulo}</h2>
        <p className="c-sm c-mute">{texto}</p>
      </div>
      {chave(ch, titulo)}
    </div>
  )

  return (
    <Screen padTop={36} label="Permissões: só o necessário">
      <PassosHeader passo={3} voltar={R.cadastro} voltarLabel="Voltar pro cadastro" />

      <div className="c-col" style={{ gap: 6, marginTop: -4 }}>
        <h1 className="c-d c-h1">
          Só o <span className="c-ta">necessário</span>
        </h1>
        <p className="c-mute" style={{ fontSize: 'calc(15px * var(--c-fs))' }}>
          Você escolhe o que liga. Cada item diz onde mudar depois, em Personalizar.
        </p>
      </div>

      {/* 1. localização: o cartão em destaque (o mais sensível) */}
      <section className="c-card hi" aria-label="Localização durante o treino" style={{ gap: 12 }}>
        {topo(
          <>
            <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
            <circle cx="12" cy="9.5" r="2.5" />
          </>,
          'Localização no treino',
          'Só com a sessão aberta e só pra quem treina com você.',
          'localizacao',
        )}
        {bloqueado('localizacao')}
        <MapaExemplo eu={eu} pessoas={naRota} grupo={grupoNome} />
        <p className="c-row c-sm c-mute" style={{ gap: 8 }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span>Fechou a sessão, o mapa some na hora.</span>
        </p>
        {mudaEm(R.telaTreino, 'Personalizar › Tela do treino')}
      </section>

      {/* 2. avisos do grupo */}
      <section className="c-card" aria-label="Avisos do grupo" style={{ gap: 12 }}>
        {topo(<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />, 'Avisos do grupo', 'Quando alguém marcar treino, te chamar ou abrir uma sessão.', 'avisosGrupo')}
        {bloqueado('avisosGrupo')}
        <AvisoExemplo db={db} sessao={espera?.proxima ?? null} grupo={espera?.grupo.nome ?? null} quem={espera?.pessoas[0] ?? naRota[0]} />
        {mudaEm(R.widgets, 'Personalizar › Na tela do celular')}
      </section>

      {/* 3. dados de saúde: opcional, começa desligado */}
      <section className="c-card" aria-label="Dados de saúde do celular" style={{ gap: 12 }}>
        {topo(
          <>
            <path d="M20.5 8.8a4.8 4.8 0 0 0-8.5-3.1 4.8 4.8 0 0 0-8.5 3.1c0 5.2 8.5 11.2 8.5 11.2s8.5-6 8.5-11.2z" />
            <path d="M4 12.5h4l1.8-2.8 2.8 5.3 1.8-2.5H20" />
          </>,
          'Saúde do celular',
          <>
            <span className="c-tag" style={{ height: 22, marginRight: 6, verticalAlign: 1 }}>
              Opcional
            </span>
            Importa passos e treinos do celular.
          </>,
          'saudeCelular',
          !pv.saudeCelular,
        )}
        <div className="c-row" style={{ gap: 12, padding: '10px 12px', borderRadius: 'var(--c-r2)', border: `var(--c-bw) ${pv.saudeCelular ? 'solid' : 'dashed'} var(--c-line2)` }}>
          <div aria-hidden="true" style={{ width: 64, height: 44, flex: 'none', borderRadius: 10, background: 'var(--c-card2)', padding: '7px 8px', display: 'flex', alignItems: 'flex-end', gap: 4 }}>
            {[10, 20, 15, 28, 17, 8].map((h, i) => (
              <i key={i} className={`c-sk ${pv.saudeCelular ? 's' : 'm'}`} style={{ width: 6, height: h }} />
            ))}
          </div>
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-sm c-b">{pv.saudeCelular ? 'Ligada: o widget Passos tá no seu Início' : 'Ligada, aparece o widget Passos'}</span>
            <span className="c-xs c-mute">Só você vê. Seu XP não muda: vem de treino, nunca de permissão.</span>
          </div>
        </div>
        {mudaEm(R.editarInicio, 'Personalizar › Início')}
      </section>

      {/* 4. câmera: só pra QR e foto do treino */}
      <section className="c-card" aria-label="Câmera" style={{ gap: 12 }}>
        {topo(
          <>
            <path d="M4 8.5h3l2-3h6l2 3h3V19H4z" />
            <circle cx="12" cy="13" r="3.3" />
          </>,
          'Câmera',
          'Pra ler o QR code do amigo e tirar a foto do treino.',
          'camera',
        )}
        {bloqueado('camera')}
        <span className="c-lbl" style={{ marginBottom: -4 }}>
          Só usada pra isso
        </span>
        <div className="c-g2" style={{ gap: 8 }}>
          <div className="c-row" style={{ gap: 10, minHeight: 56, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
            <span aria-hidden="true" style={{ width: 40, height: 40, flex: 'none', borderRadius: 10, background: 'var(--c-inv)', color: 'var(--c-inv-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4" width="6" height="6" rx="1" />
                <rect x="14" y="4" width="6" height="6" rx="1" />
                <rect x="4" y="14" width="6" height="6" rx="1" />
                <path d="M14 14h3v3M20 14v.01M14 20h.01M17 20h3v-3" />
              </svg>
            </span>
            <span className="c-sm c-b" style={{ lineHeight: 1.25 }}>
              Ler QR do amigo
            </span>
          </div>
          <div className="c-row" style={{ gap: 10, minHeight: 56, padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={db.settings.cartao.foto || '/fotos/selfie.jpg'} alt="Foto do grupo depois do treino" style={{ width: 40, height: 40, flex: 'none', borderRadius: 10, objectFit: 'cover', objectPosition: '35% center' }} />
            <span className="c-sm c-b" style={{ lineHeight: 1.25 }}>
              Foto do treino
            </span>
          </div>
        </div>
        {mudaEm(R.cartaoEditor, 'Personalizar › Cartão de postar')}
      </section>

      {/* privacidade */}
      <section
        className="c-card"
        aria-label="Privacidade"
        style={{
          flexDirection: 'row',
          gap: 12,
          alignItems: 'flex-start',
          background: 'linear-gradient(color-mix(in srgb, var(--c-sel) 8%, transparent), color-mix(in srgb, var(--c-sel) 8%, transparent)), var(--c-card)',
          borderColor: 'color-mix(in srgb, var(--c-sel) 35%, var(--c-line))',
        }}
      >
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
          <path d="M8.5 12l2.5 2.5 4.5-5" />
        </svg>
        <div className="c-col c-f1" style={{ gap: 4 }}>
          <span className="c-b">Seus dados de saúde não são vendidos nem usados em propaganda.</span>
          <span className="c-sm c-mute">Dá pra baixar ou apagar tudo quando quiser.</span>
          <Link className="c-lk" href={R.config} style={{ marginBottom: -12 }}>
            Ver privacidade e ajustes
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </section>

      {/* quem te espera + o que já é seu no passe (sem XP: permissão não é moeda). No Zen, só quem te espera */}
      {(espera || modo.passe) && (
        <section className="c-card ph" aria-label={modo.passe ? 'Quem te espera e o que já é seu no passe' : 'Quem te espera'}>
          {espera && (
            <div className="c-photo" style={{ height: 104, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={espera.grupo.capa} alt={`Capa do ${espera.grupo.nome}`} style={{ objectPosition: 'center 2%' }} />
              <div className="c-cap c-row" style={{ gap: 10, padding: '12px 14px' }}>
                <span className="c-stk">
                  {espera.pessoas.map((x) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={x.id} className="c-av s g" src={x.foto} alt={x.nome} />
                  ))}
                </span>
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span className="c-sm" style={{ color: '#FFFFFF' }}>
                    {juntar(espera.pessoas.map((x) => x.nome))} já {espera.pessoas.length === 1 ? 'tá' : 'tão'} te esperando {noGrupo(espera.grupo).slice(0, 2)} <b>{espera.grupo.nome}</b>
                  </span>
                  {espera.proxima && (
                    <span className="c-xs" style={{ color: '#FFFFFF' }}>
                      {nomeDoDia(espera.proxima.inicio.slice(0, 10))}, {horaCurta(espera.proxima.inicio)}
                      {espera.proxima.localTexto ? ` · ${espera.proxima.localTexto}` : ''}
                    </span>
                  )}
                </span>
              </div>
            </div>
          )}
          {modo.passe && (
            <div className="c-row" style={{ gap: 14, padding: '14px 16px' }}>
              <div className="c-fig sm a" role="img" aria-label={`Figurinha ${pres.figurinhaCompleta}, já é sua`}>
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 21V4" />
                  <path d="M6 4h11l-2.5 4L17 12H6" />
                </svg>
                <span className="c-ft">{p.temporada.id}</span>
              </div>
              <div className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-lbl">Passe da temporada</span>
                <span className="c-b">
                  {comeco
                    ? modo.completo
                      ? `Níveis 1 e ${pres.nivel} já são seus`
                      : `Os ${pres.nivel} primeiros prêmios já são seus`
                    : modo.completo
                      ? `Você tá no nível ${p.nivel}`
                      : `${p.gratisGanhos} prêmios já são seus`}
                </span>
                <span className="c-xs c-mute">
                  Figurinha <b style={{ color: 'var(--c-text)' }}>{pres.figurinha}</b> e moldura <b style={{ color: 'var(--c-text)' }}>{pres.moldura}</b>, já no seu perfil
                </span>
              </div>
              {modo.completo && (
                <div className="c-lvl sm" role="img" aria-label={`Você já está no nível ${p.nivel} do passe`} style={{ '--s': '36px' } as CSSProperties}>
                  <b>{p.nivel}</b>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <button type="button" className="c-btn c-mta" onClick={entrar}>
        Entrar no app
        <Seta />
      </button>
    </Screen>
  )
}

/** O exemplo de mapa ao vivo: a rota do grupo, quem treina junto e você (só ilustra; nada de GPS aqui). */
function MapaExemplo({ eu, pessoas, grupo }: { eu: Person; pessoas: Person[]; grupo: string | null }) {
  const [atras, frente] = pessoas.length >= 2 ? [pessoas[1], pessoas[0]] : [null, pessoas[0] ?? null]
  const nomes = [eu.nome, ...pessoas.map((x) => x.nome)]
  return (
    <div style={{ position: 'relative', height: 124, borderRadius: 'var(--c-r2)', overflow: 'hidden', border: 'var(--c-bw) solid var(--c-line)' }}>
      <svg role="img" aria-label={`Exemplo de mapa ao vivo com ${juntar(nomes)} na mesma rota`} width="100%" height="124" viewBox="0 0 322 124" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
        <rect x="0" y="0" width="322" height="124" fill="var(--c-field)" />
        <path d="M-10 34 L340 18 M-10 98 L340 84 M58 -10 L74 140 M176 -10 L188 140 M276 -10 L290 140" stroke="var(--c-card2)" strokeWidth="10" fill="none" />
        <path d="M-10 64 L340 52 M118 -10 L128 140 M232 -10 L240 140" stroke="var(--c-card2)" strokeWidth="5" fill="none" opacity=".7" />
        <path d="M22 104 C 50 104, 70 66, 112 64 S 180 96, 222 74 S 282 30, 304 34" fill="none" stroke="var(--c-grp)" strokeWidth="10" strokeLinecap="round" opacity=".22" />
        <path d="M22 104 C 50 104, 70 66, 112 64 S 180 96, 222 74 S 282 30, 304 34" fill="none" stroke="var(--c-grp)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="22" cy="104" r="5" fill="var(--c-text)" stroke="var(--c-grp)" strokeWidth="2.5" />
      </svg>
      {atras && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="c-av s g" src={atras.foto} alt={`${atras.nome} no mapa`} style={{ position: 'absolute', left: 96, top: 48, width: 32, height: 32 }} />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="c-av me" src={eu.foto} alt={`${eu.nome} no mapa`} style={{ position: 'absolute', left: 204, top: 56, width: 36, height: 36 }} />
      {frente && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="c-av s g" src={frente.foto} alt={`${frente.nome} no mapa`} style={{ position: 'absolute', left: 280, top: 18, width: 32, height: 32 }} />
      )}
      <span className="c-live" style={{ position: 'absolute', left: 10, top: 10, height: 26, padding: '0 10px', background: 'color-mix(in srgb, var(--c-live) 12%, var(--c-card))' }}>
        <i />
        Ao vivo{grupo ? ` · ${grupo}` : ''}
      </span>
    </div>
  )
}

/** O exemplo de aviso: o próximo treino do grupo, como chega no celular. */
function AvisoExemplo({ db, sessao, grupo, quem }: { db: ReturnType<typeof useDB>['db']; sessao: Session | null; grupo: string | null; quem: Person | undefined }) {
  const autor = (sessao ? S.pessoa(db, sessao.criadorId) : undefined) ?? quem
  if (!autor) return null
  const aberta = sessao && (sessao.status === 'aberta' || sessao.status === 'ao-vivo')
  const texto = sessao ? (aberta ? `abriu uma sessão de ${DE[sessao.modalidade]}` : `marcou ${UM[sessao.modalidade]}`) : 'te chamou pra treinar junto'
  const quando = sessao ? `${nomeDoDia(sessao.inicio.slice(0, 10)).toLowerCase()}, ${horaCurta(sessao.inicio)}` : null
  const meta = [grupo, quando, 'agora'].filter(Boolean).join(' · ')
  return (
    <div style={{ position: 'relative', paddingBottom: 7 }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 12, right: 12, bottom: 0, height: 24, borderRadius: '0 0 12px 12px', background: 'var(--c-card2)', border: 'var(--c-bw) solid var(--c-line2)', borderTop: 0 }} />
      <div className="c-row" role="img" aria-label={`Exemplo de aviso: ${autor.nome} ${texto}. ${meta}`} style={{ position: 'relative', gap: 10, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card)', border: 'var(--c-bw) solid var(--c-line2)', boxShadow: 'var(--c-card-sh)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="c-av g" src={autor.foto} alt="" style={{ width: 36, height: 36 }} />
        <span className="c-col c-f1" style={{ gap: 1 }}>
          <span className="c-sm">
            <b>{autor.nome}</b> {texto}
          </span>
          <span className="c-xs c-mute">{meta}</span>
        </span>
      </div>
    </div>
  )
}
