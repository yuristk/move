'use client'
// CConfig · /config — privacidade e ajustes: aparência (atalho pro Personalizar), conta, quem vê os treinos,
// localização, o seu jogo (modo, o que o grupo vê, meta), avisos e silêncio, celular, unidades, fontes de
// dados (saúde, GPS, câmera), baixar e apagar os dados, cancelar o Premium (simulação) e sair. Tudo grava.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { PALETAS, Screen, ScreenSkeleton, TEMAS, useModoJogo, useToast } from '@/components'
import { useConta, useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { XP, diaBR, setWeeklyGoal, temPremium } from '@/lib/economy'
import type { DB, NotificacoesAjustes, PrivacidadeAjustes } from '@/lib/types'
import { amigosNoApp, baixarJSON, diaMes, diaPorExtenso, juntar, meusDados, quemVeMeusGrupos, unidadeDe } from '@/app/perfil/_lib/perfil'
import { ApagarSheet, CancelarPremiumSheet, ContaSheet, SilencioSheet, TermosSheet, textoSilencio } from './_components/Folhas'
import { deArt, dosNutris, nomesNutris } from '@/lib/pessoa'

const Check = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)
const Chev = ({ s = 20 }: { s?: number }) => (
  <svg className="c-chev" aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
const fs = (px: number): CSSProperties => ({ fontSize: `calc(${px}px * var(--c-dz) * var(--c-fs))` })

/** Chave dupla (.c-opt com .c-ck), como no desenho: título + linha de baixo. */
function Opcao({ on, titulo, sub, label, onClick }: { on: boolean; titulo: string; sub: string; label: string; onClick: () => void }) {
  return (
    <button type="button" className={`c-opt${on ? ' on' : ''}`} aria-pressed={on} aria-label={label} onClick={onClick} style={{ justifyContent: 'flex-start', textAlign: 'left', gap: 8, padding: '6px 10px', minHeight: 48 }}>
      <span className="c-ck" aria-hidden="true">
        {on ? <Check /> : null}
      </span>
      <span className="c-col" style={{ gap: 1 }}>
        <span className="c-sm c-b" style={on ? { color: 'var(--c-text)' } : undefined}>
          {titulo}
        </span>
        <span className={on ? 'c-xs' : 'c-xs c-mute'} style={on ? { color: 'var(--c-sel-t)', fontWeight: 500 } : undefined}>
          {sub}
        </span>
      </span>
    </button>
  )
}

function Linha({ icone, titulo, sub, on, label, onClick, alto }: { icone: ReactNode; titulo: string; sub: string; on: boolean; label: string; onClick: () => void; alto?: boolean }) {
  return (
    <div className="c-li" style={{ minHeight: alto ? 64 : 60, alignItems: alto ? 'flex-start' : 'center', padding: '8px 0' }}>
      {icone}
      <span className="c-col c-f1" style={{ gap: 2 }}>
        <span className="c-b">{titulo}</span>
        <span className="c-xs c-mute">{sub}</span>
      </span>
      <button type="button" className={`c-sw${on ? ' on' : ''}`} aria-pressed={on} aria-label={label} onClick={onClick} />
    </div>
  )
}

const ICO = {
  olhoOff: (
    <span className="c-lico g" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      </svg>
    </span>
  ),
  saude: (
    <span className="c-lico" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.5 8.8a4.8 4.8 0 0 0-8.5-3.1 4.8 4.8 0 0 0-8.5 3.1c0 5.2 8.5 11.2 8.5 11.2s8.5-6 8.5-11.2z" />
        <path d="M4 12.5h4l1.8-2.8 2.8 5.3 1.8-2.5H20" />
      </svg>
    </span>
  ),
  passos: (
    <span className="c-lico" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 3c1.6 0 2.5 1.8 2.5 4s-.9 3.8-2.5 3.8S6 9.2 6 7s.9-4 2.5-4zM6.5 13.5h4l-.4 2.6a1.6 1.6 0 0 1-3.2 0zM15.5 7c1.6 0 2.5 1.8 2.5 4s-.9 3.8-2.5 3.8S13 13.2 13 11s.9-4 2.5-4zM13.5 17.5h4l-.4 2.1a1.6 1.6 0 0 1-3.2 0z" />
      </svg>
    </span>
  ),
  gps: (
    <span className="c-lico" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" />
        <circle cx="12" cy="9" r="2.5" />
      </svg>
    </span>
  ),
  camera: (
    <span className="c-lico" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
    </span>
  ),
  bloqueio: (
    <span className="c-lico" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
        <path d="M9.5 9h5M9.5 12.5h5" />
      </svg>
    </span>
  ),
  grupo: (
    <span className="c-lico g" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
        <circle cx="17" cy="9" r="2.5" />
      </svg>
    </span>
  ),
}

export default function Config() {
  const { db, update, ready } = useDB()
  const { sair, sessao } = useConta()
  const router = useRouter()
  const toast = useToast()
  const modo = useModoJogo()
  const [folha, setFolha] = useState<null | 'conta' | 'silencio' | 'termos' | 'apagar' | 'premium'>(null)
  if (!ready) return <ScreenSkeleton nav={false} header="interna" />

  const me = S.me(db)
  const st = db.settings
  const pv = st.privacidade
  const nt = st.notificacoes
  const grupos = S.meusGrupos(db)
  const g = grupos[0]
  const des = g ? S.desafioDaSemana(db, g.id) : null
  const premium = temPremium(db)
  const unidade = unidadeDe(db)

  // ajustes soltos: grava e oferece Desfazer
  const setPriv = <K extends keyof PrivacidadeAjustes>(k: K, v: PrivacidadeAjustes[K], msg: ReactNode) => {
    const antes = pv[k]
    update((d) => {
      d.settings.privacidade[k] = v
    })
    toast(msg, {
      undo: () =>
        update((d) => {
          d.settings.privacidade[k] = antes
        }),
    })
  }
  const setAviso = (k: keyof NotificacoesAjustes, v: boolean, nome: string) => {
    update((d) => {
      ;(d.settings.notificacoes as unknown as Record<string, unknown>)[k] = v
    })
    toast(
      <>
        Aviso de <b>{nome}</b> {v ? 'ligado' : 'desligado'}
      </>,
      {
        undo: () =>
          update((d) => {
            ;(d.settings.notificacoes as unknown as Record<string, unknown>)[k] = !v
          }),
      },
    )
  }
  const setSolto = (fn: (d: DB) => void, desfaz: (d: DB) => void, msg: ReactNode) => {
    update(fn)
    toast(msg, { undo: () => update(desfaz) })
  }

  // aparência
  const temaNome = TEMAS.find((t) => t.id === st.tema)?.nome ?? st.tema
  const paletaNome = st.paletaPasse ? db.palettes.find((p) => p.id === st.paletaPasse)?.nome ?? 'Sua cor' : PALETAS.find((p) => p.id === st.paleta)?.nome ?? st.paleta
  const modoNome = { zen: 'Zen', leve: 'Leve', completo: 'Completo' }[st.modoJogo]
  const temasPasse = db.inventory.temas.filter((t) => db.themes.find((x) => x.id === t)?.origem !== 'gratis').length

  // quem vê
  const veemGrupo = quemVeMeusGrupos(db)
  const amigos = amigosNoApp(db)
  const veem = pv.quemVeTreinos === 'grupos' ? veemGrupo : pv.quemVeTreinos === 'amigos' ? amigos : []
  const nomesVeem = veem.length > 3 ? `${veem.slice(0, 3).map((p) => p.nome).join(', ')} e mais ${veem.length - 3}` : juntar(veem.map((p) => p.nome))
  const parceiro = g ? S.membros(db, g.id).find((p) => p.id !== db.meId) : undefined

  // avisos
  const AVISOS: { k: keyof NotificacoesAjustes; titulo: string; sub: string; label: string }[] = [
    { k: 'convites', titulo: 'Convites', sub: 'pra treinar', label: 'Convites pra treinar: quando marcam treino com você' },
    { k: 'sessao', titulo: 'Sessão aberta', sub: 'por um amigo', label: 'Sessão aberta por um amigo, pra entrar na hora' },
    { k: 'desafio', titulo: 'Desafio', sub: des ? (des.fechou ? 'fechado essa semana' : des.faltam ? `falta${des.faltam > 1 ? 'm' : ''} ${des.faltam} ${des.faltam === 1 ? 'treino' : 'treinos'}` : 'sua parte feita') : 'do seu grupo', label: `Lembrete do desafio${g ? ` do ${g.nome}` : ' do grupo'}` },
    { k: 'surpresa', titulo: 'Treino surpresa', sub: '1 por semana', label: 'Treino surpresa do grupo: no máximo 1 por semana, registro com foto até 23h59, nunca entre 22h e 6h nem, no calor, entre 10h e 16h' },
    { k: 'dicas', titulo: 'Dicas novas', sub: nomesNutris(db, ['ana', 'roger']), label: `Dicas novas ${dosNutris(db, false, ['ana', 'roger'])}, depois do treino` },
    { k: 'resumo', titulo: 'Resumo', sub: 'todo domingo', label: 'Resumo da semana, todo domingo, com o grupo' },
  ]
  const MAIS: { k: keyof NotificacoesAjustes; titulo: string; sub: string; label: string; so?: 'passe' }[] = [
    { k: 'reacoes', titulo: 'Boa! e comentários', sub: 'no seu treino', label: 'Quando mandam Boa! ou comentam no seu treino' },
    { k: 'encontros', titulo: 'Encontros TB3', sub: 'e aulas abertas', label: 'Encontros TB3 e aulas abertas perto de você' },
    { k: 'passe', titulo: 'Passe', sub: 'prêmio pronto', label: 'Quando um prêmio do passe fica pronto', so: 'passe' },
    { k: 'conquistas', titulo: 'Conquistas', sub: 'figurinha e patente', label: 'Figurinha nova e patente nova', so: 'passe' },
    { k: 'numeroNoIcone', titulo: 'Número no ícone', sub: 'avisos novos', label: 'Mostrar o número de avisos novos no ícone do app' },
    { k: 'atalhosNoIcone', titulo: 'Atalhos no ícone', sub: 'toque longo', label: 'Atalhos no toque longo do ícone: treinar, entrar com QR' },
  ]
  const ligados = AVISOS.filter((a) => nt[a.k]).length
  const maisVisiveis = MAIS.filter((a) => a.so !== 'passe' || modo.passe)
  const ligadosMais = maisVisiveis.filter((a) => nt[a.k]).length

  // fontes de dados: pede a permissão do aparelho quando dá
  async function ligarLocalizacao(v: boolean) {
    if (!v) return setPriv('localizacao', false, 'Localização desligada. A rota não é gravada.')
    if (!('geolocation' in navigator)) return toast('Este aparelho não tem localização. Dá pra treinar sem mapa.')
    navigator.geolocation.getCurrentPosition(
      () => setPriv('localizacao', true, 'Localização ligada só durante o treino'),
      () => toast('O celular não deixou usar a localização. Libere nos ajustes do navegador.'),
      { timeout: 8000, maximumAge: 600000 },
    )
  }
  async function ligarCamera(v: boolean) {
    if (!v) return setPriv('camera', false, 'Câmera desligada. Dá pra entrar com o código.')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true })
      s.getTracks().forEach((t) => t.stop())
      setPriv('camera', true, 'Câmera liberada pro QR e pras fotos')
    } catch {
      toast('O celular não deixou usar a câmera. Libere nos ajustes do navegador.')
    }
  }

  const mapaOn = pv.esconderPontas
  const meta = st.metaSemanaProxima ?? st.metaSemana
  const restoMeta = st.metaSemanaProxima ? `Esta semana segue com ${st.metaSemana}; a nova vale na segunda.` : 'Mudou? Vale a partir da próxima segunda.'

  return (
    <Screen nav={false} padTop={52}>
      {/* topo com foto: texto branco sobre a foto escurecida; a foto some no fundo do tema */}
      <div data-photo="" style={{ position: 'relative', flex: 'none', margin: '-52px -18px -36px', padding: '36px 18px 44px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 calc(100% - 48px), rgba(0,0,0,0) 100%)', maskImage: 'linear-gradient(180deg, #000 0%, #000 calc(100% - 48px), rgba(0,0,0,0) 100%)' }}>
          <img src="/fotos/casal.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 34%' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.46) 55%, rgba(0,0,0,.6) 100%)' }} />
        </div>
        <div className="c-hd" style={{ position: 'relative' }}>
          <Link className="c-bk" href={R.perfil} aria-label="Voltar pro perfil" style={{ color: '#FFFFFF' }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
          <span className="c-lbl c-f1" style={{ color: '#FFFFFF' }}>
            Privacidade e ajustes
          </span>
          <button type="button" onClick={() => setFolha('conta')} aria-label="Editar sua conta" style={{ position: 'relative', flex: 'none', display: 'flex', padding: 0, border: 0, background: 'none', cursor: 'pointer', minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
            <img className="c-av m" src={me.foto} alt={`Foto ${deArt(me)} ${me.nome}`} style={{ borderColor: '#FFFFFF' }} />
            <span aria-hidden="true" style={{ position: 'absolute', right: -5, bottom: -4, width: 24, height: 24, borderRadius: '50%', background: 'var(--c-sel)', color: 'var(--c-sel-ink)', border: '2px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
              </svg>
            </span>
          </button>
        </div>
        <div className="c-col" style={{ position: 'relative', gap: 4 }}>
          <h1 className="c-d c-h1" style={{ color: '#FFFFFF' }}>
            Seu treino, suas regras
          </h1>
          <p className="c-sm" style={{ color: '#FFFFFF' }}>
            Você escolhe quem vê e o que aparece. Vale na hora.
          </p>
        </div>
      </div>

      {/* entrada em destaque pra central de personalização */}
      <Link
        className="c-card hi"
        href={R.personalizar}
        aria-label={`Aparência: tema ${temaNome}, paleta ${paletaNome}, modo ${modoNome}.${modo.passe && temasPasse ? ` ${temasPasse} ${temasPasse === 1 ? 'tema ganho' : 'temas ganhos'} no passe.` : ''} Abrir Personalizar`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: '12px 8px 12px 12px', zIndex: 1 }}
      >
        <span className="c-tprev" aria-hidden="true" style={{ width: 86, height: 74, flex: 'none', background: 'var(--c-bg-img), var(--c-bg)', borderColor: 'var(--c-line2)' }}>
          <span className="c-row c-sb">
            <span className="c-d">Aa</span>
            <i className="c-tbtn" />
          </span>
          <span className="c-tcard">
            <i className="c-sk dot g" />
            <i className="c-sk dot s" />
            <i className="c-sk m" style={{ flex: 1, height: 4 }} />
          </span>
        </span>
        <span className="c-col c-f1" style={{ gap: 3 }}>
          <span className="c-lbl">Aparência</span>
          <span className="c-d c-h3">Tema, cores e seu Início</span>
          <span className="c-xs c-mute">
            {`${temaNome} · ${paletaNome} · ${modoNome}`}
          </span>
          {modo.passe && temasPasse ? (
            <span className="c-row c-xs c-b c-ta" style={{ gap: 5, marginTop: 1 }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
                <path d="M14 7v2M14 12v1M14 16v1" />
              </svg>
              {`${temasPasse} ${temasPasse === 1 ? 'tema ganho' : 'temas ganhos'} no passe`}
            </span>
          ) : null}
        </span>
        <Chev />
      </Link>

      {/* quem vê seus treinos */}
      <div className="c-sec">
        <h2 className="c-st">Quem vê seus treinos</h2>
      </div>
      <section className="c-card" aria-label="Quem vê seus treinos" style={{ gap: 12, padding: 14 }}>
        <div className="c-g3" role="radiogroup" aria-label="Quem vê seus treinos">
          {(
            [
              ['grupos', 'Meus grupos', <svg key="g" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="7" r="2.6" /><circle cx="5.5" cy="10" r="2.2" /><circle cx="18.5" cy="10" r="2.2" /><path d="M7.5 20c.4-3 2.2-4.5 4.5-4.5s4.1 1.5 4.5 4.5M2 19c.3-2 1.5-3.2 3.5-3.2M22 19c-.3-2-1.5-3.2-3.5-3.2" /></svg>],
              ['amigos', 'Amigos', <svg key="a" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="9" r="3" /><circle cx="16" cy="9" r="3" /><path d="M2 20c.5-3 3-4.5 6-4.5s5.5 1.5 6 4.5M14.5 15.6c.5-.1 1-.1 1.5-.1 3 0 5.5 1.5 6 4.5" /></svg>],
              ['eu', 'Só eu', <svg key="e" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>],
            ] as const
          ).map(([k, nome, ico]) => (
            <button
              key={k}
              type="button"
              className={`c-opt col${pv.quemVeTreinos === k ? ' on' : ''}`}
              role="radio"
              aria-checked={pv.quemVeTreinos === k}
              style={{ minHeight: 62 }}
              onClick={() => pv.quemVeTreinos !== k && setPriv('quemVeTreinos', k, <>Seus treinos: <b>{nome.toLowerCase()}</b> veem</>)}
            >
              {ico}
              {nome}
            </button>
          ))}
        </div>
        <div className="c-row" style={{ gap: 12, paddingTop: 12, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          {veem.length ? (
            <div className="c-stk">
              {veem.slice(0, 3).map((p) => (
                <img key={p.id} className="c-av s g" src={p.foto} alt={p.nome} />
              ))}
            </div>
          ) : (
            <span className="c-lico" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
          )}
          <div className="c-col c-f1" style={{ gap: 1 }}>
            {veem.length ? (
              <span className="c-sm">
                <b>{nomesVeem}</b>
                {` ${veem.length === 1 ? 'vê' : 'veem'} agora`}
              </span>
            ) : (
              <span className="c-sm">
                <b>Só você</b> vê seus treinos
              </span>
            )}
            <span className="c-xs c-mute">{pv.quemVeTreinos === 'grupos' ? (grupos.length ? grupos.map((x) => x.nome).join(' · ') : 'Você ainda não está num grupo') : pv.quemVeTreinos === 'amigos' ? 'Seus grupos e os amigos no app' : 'O treino em grupo ainda conta pro grupo, sem mapa nem números'}</span>
          </div>
        </div>
      </section>

      {/* localização: ao vivo só na sessão, pontas da rota escondidas */}
      <div className="c-sec">
        <h2 className="c-st">Localização</h2>
        <span className="c-tag">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--c-sel-t)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
          </svg>
          {mapaOn ? 'Protegida' : 'Pontas à mostra'}
        </span>
      </div>
      <section className="c-card" aria-label="Localização" style={{ gap: 0, padding: '14px 14px 2px' }}>
        <div style={{ position: 'relative', height: 92, marginBottom: 4, borderRadius: 'var(--c-r2)', overflow: 'hidden', border: 'var(--c-bw) solid var(--c-div)', background: 'var(--c-card2)' }}>
          <svg role="img" aria-label={mapaOn ? 'Exemplo de rota com os primeiros e os últimos 300 metros escondidos' : 'Exemplo de rota inteira, com o começo e o fim à mostra'} width="100%" height="92" viewBox="0 0 322 100" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
            <path d="M-10 22 L340 10 M-10 86 L340 76 M52 -10 L68 120 M172 -10 L184 120 M268 -10 L282 120" style={{ stroke: 'var(--c-line)', strokeWidth: 10, fill: 'none' }} />
            <path d="M-10 54 L340 46 M114 -10 L124 120 M226 -10 L234 120" style={{ stroke: 'var(--c-div)', strokeWidth: 5, fill: 'none' }} />
            {mapaOn ? (
              <>
                <path d="M22 94 C 40 96, 58 88, 78 78" style={{ fill: 'none', stroke: 'var(--c-mute)', strokeWidth: 3, strokeLinecap: 'round', strokeDasharray: '2 6' }} />
                <path d="M248 42 C 262 30, 280 22, 300 20" style={{ fill: 'none', stroke: 'var(--c-mute)', strokeWidth: 3, strokeLinecap: 'round', strokeDasharray: '2 6' }} />
                <circle cx="40" cy="84" r="30" style={{ fill: 'var(--c-card2)', opacity: 0.88 }} />
                <circle cx="286" cy="28" r="30" style={{ fill: 'var(--c-card2)', opacity: 0.88 }} />
                <circle cx="40" cy="84" r="22" style={{ fill: 'none', stroke: 'var(--c-mute)', strokeWidth: 1.5, strokeDasharray: '3 4' }} />
                <circle cx="286" cy="28" r="22" style={{ fill: 'none', stroke: 'var(--c-mute)', strokeWidth: 1.5, strokeDasharray: '3 4' }} />
              </>
            ) : (
              <path d="M22 94 C 40 96, 58 88, 78 78 M248 42 C 262 30, 280 22, 300 20" style={{ fill: 'none', stroke: 'var(--c-grp)', strokeWidth: 4, strokeLinecap: 'round' }} />
            )}
            <path d="M78 78 C 100 66, 116 46, 150 48 S 206 64, 248 42" style={{ fill: 'none', stroke: 'var(--c-grp)', strokeWidth: 11, strokeLinecap: 'round', opacity: 0.22 }} />
            <path d="M78 78 C 100 66, 116 46, 150 48 S 206 64, 248 42" style={{ fill: 'none', stroke: 'var(--c-grp)', strokeWidth: 4, strokeLinecap: 'round' }} />
            <circle cx={mapaOn ? 78 : 22} cy={mapaOn ? 78 : 94} r="5" style={{ fill: 'var(--c-text)', stroke: 'var(--c-grp)', strokeWidth: 2.5 }} />
            <circle cx={mapaOn ? 248 : 300} cy={mapaOn ? 42 : 20} r="5" style={{ fill: 'var(--c-text)', stroke: 'var(--c-grp)', strokeWidth: 2.5 }} />
            {mapaOn ? (
              <>
                <path d="M32 86 l8 -7 8 7 v8 h-16 z" style={{ fill: 'none', stroke: 'var(--c-mute)', strokeWidth: 2, strokeLinejoin: 'round' }} />
                <path d="M28 76 L52 98" style={{ stroke: 'var(--c-mute)', strokeWidth: 2, strokeLinecap: 'round' }} />
              </>
            ) : (
              <path d="M12 96 l8 -7 8 7 v8 h-16 z" style={{ fill: 'none', stroke: 'var(--c-text)', strokeWidth: 2, strokeLinejoin: 'round' }} />
            )}
          </svg>
          <img className="c-av s me" src={me.foto} alt={`${me.nome} no mapa da sessão`} style={{ position: 'absolute', left: 114, top: 32, width: 30, height: 30 }} />
          {parceiro ? <img className="c-av s g" src={parceiro.foto} alt={`${parceiro.nome} no mapa da sessão`} style={{ position: 'absolute', left: 182, top: 35, width: 26, height: 26 }} /> : null}
          <span className="c-live" style={{ position: 'absolute', left: 8, top: 7, height: 26, padding: '0 10px', fontSize: 'calc(11px * var(--c-fs))', background: 'var(--c-card)' }}>
            <i />
            Ao vivo · só a sessão vê · some no fim
          </span>
          {mapaOn ? (
            <span className="c-tag" style={{ position: 'absolute', right: 8, bottom: 7, background: 'var(--c-card)', boxShadow: 'inset 0 0 0 1px var(--c-line2)' }}>
              <svg aria-hidden="true" width="14" height="10" viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="2 4">
                <path d="M2 6h20" />
              </svg>
              300 m escondidos
            </span>
          ) : null}
        </div>
        <Linha
          alto
          icone={ICO.olhoOff}
          titulo="Esconder início e fim da rota"
          sub="Corta 300 m de cada ponta, pra não mostrar onde você mora."
          on={pv.esconderPontas}
          label="Esconder início e fim da rota"
          onClick={() => setPriv('esconderPontas', !pv.esconderPontas, pv.esconderPontas ? 'Rota inteira à mostra pro grupo' : 'Início e fim da rota escondidos')}
        />
        <Linha
          icone={
            <span style={{ position: 'relative', width: 40, height: 44, flex: 'none', borderRadius: 9, overflow: 'hidden', border: 'var(--c-bw) solid var(--c-line2)' }}>
              <img src="/fotos/selfie.jpg" alt="Miniatura do cartão do treino" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '30% center', display: 'block' }} />
              {st.privacidade.mapaNoCartao ? (
                <svg aria-hidden="true" width="40" height="44" viewBox="0 0 40 44" style={{ position: 'absolute', inset: 0 }}>
                  <path d="M6 36 C 10 26, 18 32, 21 22 S 31 14, 34 7" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              ) : null}
            </span>
          }
          titulo="Mapa no cartão postado"
          sub="Só o desenho, sem nome de rua"
          on={pv.mapaNoCartao}
          label="Mostrar o mapa no cartão postado"
          onClick={() => setPriv('mapaNoCartao', !pv.mapaNoCartao, pv.mapaNoCartao ? 'Cartão sem o mapa' : 'Cartão com o desenho da rota')}
        />
      </section>

      {/* seu jogo: o que o grupo vê, a meta da semana e as prévias Premium do passe */}
      <div className="c-sec">
        <h2 className="c-st">Seu jogo</h2>
        <Link className="c-lk" href={R.jogo} aria-label={`Modo de jogo ${modoNome}. Trocar modo`} style={{ margin: '-9px 0' }}>
          Modo {modoNome}
        </Link>
      </div>
      <section className="c-card" aria-label="Seu jogo: o que o grupo vê, sua meta e as prévias Premium" style={{ gap: 10, padding: 14 }}>
        <div className={modo.completo ? 'c-g3' : 'c-g2'}>
          {modo.completo ? (
            <button
              type="button"
              className={`c-opt col${pv.mostrarNivel ? ' on' : ''}`}
              aria-pressed={pv.mostrarNivel}
              aria-label={`Mostrar pro grupo meu nível no passe: ${S.passe(db).nivel}`}
              style={{ minHeight: 62 }}
              onClick={() => setPriv('mostrarNivel', !pv.mostrarNivel, pv.mostrarNivel ? 'O grupo não vê mais seu nível' : 'O grupo vê seu nível no passe')}
            >
              <span className="c-lvl sm" aria-hidden="true" style={{ '--s': '26px' } as CSSProperties}>
                <b>{S.passe(db).nivel}</b>
              </span>
              Meu nível
            </button>
          ) : null}
          {modo.completo ? (
            <button
              type="button"
              className={`c-opt col${st.mostrarNoPodio ? ' on' : ''}`}
              aria-pressed={st.mostrarNoPodio}
              aria-label="Aparecer no pódio de presença"
              style={{ minHeight: 62 }}
              onClick={() =>
                setSolto(
                  (d) => {
                    d.settings.mostrarNoPodio = !st.mostrarNoPodio
                  },
                  (d) => {
                    d.settings.mostrarNoPodio = st.mostrarNoPodio
                  },
                  st.mostrarNoPodio ? 'Você saiu do pódio de presença' : 'Você aparece no pódio de presença',
                )
              }
            >
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 20v-6h6v6M9 20V8h6v12M15 20v-9h6v9M2 20h20" />
              </svg>
              Pódio
            </button>
          ) : null}
          <button
            type="button"
            className={`c-opt col${pv.mostrarStatus ? ' on' : ''}`}
            aria-pressed={pv.mostrarStatus}
            aria-label="Mostrar pro grupo o status que você marca: cheguei, tô indo"
            style={{ minHeight: 62 }}
            onClick={() => setPriv('mostrarStatus', !pv.mostrarStatus, pv.mostrarStatus ? 'O grupo não vê mais seu status' : 'O grupo vê o status que você marca')}
          >
            <span aria-hidden="true" style={{ position: 'relative', display: 'flex' }}>
              <img className="c-av xs me" src={me.foto} alt="" style={{ width: 24, height: 24 }} />
              <i className="c-st-dot go" style={{ width: 10, height: 10, right: -3, bottom: -2, borderColor: 'var(--c-card)' }} />
            </span>
            Meu status
          </button>
          {!modo.completo ? (
            <Link className="c-opt col" href={R.jogo} style={{ minHeight: 62 }} aria-label={`Modo ${modoNome}: nível e pódio ficam escondidos. Trocar modo`}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3a9 9 0 0 0 0 18M12 3c3 3 3 15 0 18" />
              </svg>
              Modo {modoNome}
            </Link>
          ) : null}
        </div>
        <p className="c-xs c-mute">{modo.completo ? 'O grupo vê o que está marcado. Pódio é só presença; status, só quando você marca.' : `No modo ${modoNome}, nível e pódio não aparecem. O status, só quando você marca.`}</p>
        <div className="c-row" style={{ gap: 12, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{`Meta da semana: ${meta} dias`}</span>
            <span className="c-xs c-mute">
              {modo.completo ? (
                <>
                  Bater vale <b className="c-ta">{`+${XP.desafio} XP`}</b>
                  {`. ${restoMeta}`}
                </>
              ) : (
                restoMeta
              )}
            </span>
          </span>
          <div className="c-row" role="group" aria-label={`Meta da semana: ${meta} dias, mínimo 2`} style={{ gap: 4, flex: 'none' }}>
            <button
              type="button"
              className="c-icobtn sm"
              aria-label={`Diminuir a meta pra ${meta - 1} dias`}
              disabled={meta <= 2}
              onClick={() =>
                setSolto(
                  (d) => {
                    setWeeklyGoal(d, meta - 1)
                  },
                  (d) => {
                    setWeeklyGoal(d, meta)
                  },
                  <>Meta de <b>{meta - 1} dias</b> a partir da próxima segunda</>,
                )
              }
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M5 12h14" />
              </svg>
            </button>
            <b className="c-num" aria-live="polite" style={{ minWidth: 28, textAlign: 'center', ...fs(30) }}>
              {meta}
            </b>
            <button
              type="button"
              className="c-icobtn sm"
              aria-label={`Aumentar a meta pra ${meta + 1} dias`}
              disabled={meta >= 7}
              onClick={() =>
                setSolto(
                  (d) => {
                    setWeeklyGoal(d, meta + 1)
                  },
                  (d) => {
                    setWeeklyGoal(d, meta)
                  },
                  <>Meta de <b>{meta + 1} dias</b> a partir da próxima segunda</>,
                )
              }
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M5 12h14M12 5v14" />
              </svg>
            </button>
          </div>
        </div>
        {modo.passe ? (
          <div className="c-g2" style={{ gap: 8, paddingTop: 10, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <Opcao
              on={st.ocultarPreviasPremium}
              titulo="Sem prévias"
              sub="do Premium"
              label="Ocultar prévias Premium: no Passe, a faixa Premium vira uma linha só"
              onClick={() =>
                setSolto(
                  (d) => {
                    d.settings.ocultarPreviasPremium = !st.ocultarPreviasPremium
                  },
                  (d) => {
                    d.settings.ocultarPreviasPremium = st.ocultarPreviasPremium
                  },
                  st.ocultarPreviasPremium ? 'Prévias do Premium de volta no Passe' : 'No Passe, a faixa Premium vira uma linha só',
                )
              }
            />
            <Opcao on={pv.muralSeFechar} titulo="Nome no Mural" sub="se fechar a trilha" label="Seu nome no Mural da Temporada, se você fechar a trilha" onClick={() => setPriv('muralSeFechar', !pv.muralSeFechar, pv.muralSeFechar ? 'Seu nome fica fora do Mural' : 'Se fechar a trilha, seu nome vai pro Mural')} />
          </div>
        ) : null}
      </section>

      {/* avisos por tipo + horário de silêncio (âncora dos atalhos /config#avisos da tela Avisos) */}
      <div className="c-sec" id="avisos" style={{ scrollMarginTop: 16 }}>
        <h2 className="c-st">Avisos</h2>
        <span className="c-xs c-mute">
          {`${ligados} de ${AVISOS.length} ligados`}
        </span>
      </div>
      <section className="c-card" aria-label="Avisos por tipo" style={{ gap: 12, padding: 14 }}>
        <div className="c-g2" style={{ gap: 8 }}>
          {AVISOS.map((a) => (
            <Opcao key={a.k} on={!!nt[a.k]} titulo={a.titulo} sub={a.sub} label={a.label} onClick={() => setAviso(a.k, !nt[a.k], a.titulo.toLowerCase())} />
          ))}
        </div>
        <div className="c-row" style={{ gap: 12, paddingTop: 6, marginBottom: -6, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          <span className="c-lico" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Horário de silêncio</span>
            <span className="c-xs c-mute">{textoSilencio(nt.silencioDe, nt.silencioAte)}</span>
          </span>
          <button type="button" className="c-lk" aria-label={`Mudar o horário de silêncio${nt.silencioDe ? `, hoje ${textoSilencio(nt.silencioDe, nt.silencioAte).split(' · ')[0]}` : ', hoje desligado'}`} onClick={() => setFolha('silencio')}>
            Mudar
          </button>
        </div>
      </section>

      {/* celular e dados */}
      <div className="c-sec">
        <h2 className="c-st">Celular e dados</h2>
        <span className="c-xs c-mute">{st.pouparBateria && st.poucoDado ? 'Modo leve ligado' : st.pouparBateria || st.poucoDado ? '1 de 2 ligado' : 'Tudo no máximo'}</span>
      </div>
      <section className="c-card" aria-label="Celular e dados" style={{ padding: 14 }}>
        <div className="c-g2" style={{ gap: 8 }}>
          <Opcao
            on={st.pouparBateria}
            titulo="Poupar bateria"
            sub="mapa a cada 10 s"
            label="Economia de bateria: mapa ao vivo a cada 10 segundos"
            onClick={() =>
              setSolto(
                (d) => {
                  d.settings.pouparBateria = !st.pouparBateria
                },
                (d) => {
                  d.settings.pouparBateria = st.pouparBateria
                },
                st.pouparBateria ? 'Mapa ao vivo atualiza a cada segundo' : 'Mapa ao vivo a cada 10 s, pra poupar bateria',
              )
            }
          />
          <Opcao
            on={st.poucoDado}
            titulo="Pouco dado"
            sub="vídeo só no Wi-Fi"
            label="Usar pouco dado móvel: vídeos das dicas só no Wi-Fi"
            onClick={() =>
              setSolto(
                (d) => {
                  d.settings.poucoDado = !st.poucoDado
                },
                (d) => {
                  d.settings.poucoDado = st.poucoDado
                },
                st.poucoDado ? 'Vídeos das dicas tocam no dado móvel' : 'Vídeos das dicas só no Wi-Fi',
              )
            }
          />
        </div>
      </section>

      {/* seus dados: consentimentos separados (LGPD), baixar e apagar */}
      <div className="c-sec">
        <h2 className="c-st">Seus dados</h2>
        <button type="button" className="c-lk" style={{ margin: '-9px 0' }} onClick={() => setFolha('termos')}>
          Termos e privacidade
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
      <section className="c-card" aria-label="Seus dados e o que você autoriza" style={{ gap: 0, padding: 14 }}>
        <div className="c-row" style={{ gap: 12, alignItems: 'flex-start', paddingBottom: 12 }}>
          <span className="c-lico" style={{ color: 'var(--c-sel-t)', background: 'var(--c-sel-soft)' }} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
              <path d="M8.5 12l2.5 2.5 4.5-5" />
            </svg>
          </span>
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-sm c-b">Dados de saúde não são vendidos nem usados em propaganda.</span>
            <span className="c-xs c-mute">Cada permissão é separada, parceiro pede a dele. Desligar não tira o XP já ganho.</span>
          </div>
        </div>
        <div className="c-li" style={{ minHeight: 56, borderTop: 'var(--c-bw) solid var(--c-div)', borderBottom: 0 }}>
          {ICO.saude}
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{modo.xp ? 'Saúde do celular no XP' : 'Treinos de outros apps'}</span>
            <span className="c-xs c-mute">Treinos de relógio e outros apps</span>
          </span>
          <button
            type="button"
            className={`c-sw${pv.saudeNoXP ? ' on' : ''}`}
            aria-pressed={pv.saudeNoXP}
            aria-label="Usar treinos da Saúde do celular no XP"
            onClick={() => setPriv('saudeNoXP', !pv.saudeNoXP, pv.saudeNoXP ? 'Treinos de outros apps não contam mais' : 'Treinos de relógio e outros apps passam a contar')}
          />
        </div>
        <div className="c-g2" style={{ gap: 8, paddingTop: 12, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          <button
            type="button"
            className="c-btn sec sm in"
            aria-label="Baixar meus dados: treinos, rotas e fotos num arquivo só"
            style={{ padding: '0 10px', gap: 7, fontSize: 'calc(14px * var(--c-fs))' }}
            onClick={() => {
              baixarJSON(`tb3-meus-dados-${S.hoje(db)}.json`, meusDados(db))
              toast('Seus dados foram baixados num arquivo só')
            }}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
            </svg>
            Baixar dados
          </button>
          <button type="button" className="c-btn sec sm in" aria-label="Apagar minha conta e todos os meus dados, sem volta" style={{ padding: '0 10px', gap: 7, fontSize: 'calc(14px * var(--c-fs))' }} onClick={() => setFolha('apagar')}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
            </svg>
            Apagar a conta
          </button>
        </div>
        <p className="c-xs c-mute" style={{ paddingTop: 6 }}>
          Baixar é grátis. Apagar a conta leva tudo, sem volta.
        </p>
      </section>

      {/* mais avisos: os outros tipos e a tela de bloqueio */}
      <div className="c-sec">
        <h2 className="c-st">Mais avisos</h2>
        <span className="c-xs c-mute">
          {`${ligadosMais} de ${maisVisiveis.length} ligados`}
        </span>
      </div>
      <section className="c-card" aria-label="Mais tipos de aviso" style={{ gap: 12, padding: 14 }}>
        <div className="c-g2" style={{ gap: 8 }}>
          {maisVisiveis.map((a) => (
            <Opcao key={a.k} on={!!nt[a.k]} titulo={a.titulo} sub={a.sub} label={a.label} onClick={() => setAviso(a.k, !nt[a.k], a.titulo.toLowerCase())} />
          ))}
        </div>
        <div className="c-row" style={{ gap: 12, paddingTop: 6, marginBottom: -6, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          {ICO.bloqueio}
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Esconder nomes na tela de bloqueio</span>
            <span className="c-xs c-mute">Durante o treino, só km, tempo e ritmo</span>
          </span>
          <button
            type="button"
            className={`c-sw${pv.esconderNomesBloqueio ? ' on' : ''}`}
            aria-pressed={pv.esconderNomesBloqueio}
            aria-label="Esconder nomes na tela de bloqueio"
            onClick={() => setPriv('esconderNomesBloqueio', !pv.esconderNomesBloqueio, pv.esconderNomesBloqueio ? 'Nomes de quem treina junto aparecem na tela de bloqueio' : 'Nomes escondidos na tela de bloqueio')}
          />
        </div>
      </section>

      {/* fontes de dados: cada permissão separada */}
      <div className="c-sec">
        <h2 className="c-st">Fontes de dados</h2>
        <span className="c-xs c-mute">{[pv.saudeCelular, pv.localizacao, pv.camera, pv.avisosGrupo].filter(Boolean).length} de 4 ligadas</span>
      </div>
      <section className="c-card" aria-label="Fontes de dados: saúde do celular, localização, câmera e avisos do grupo" style={{ gap: 0, padding: '4px 14px' }}>
        <Linha
          icone={ICO.passos}
          titulo="Saúde do celular"
          sub="Passos e batimentos no Início. Só você vê."
          on={pv.saudeCelular}
          label="Ler passos e batimentos da Saúde do celular"
          onClick={() => setPriv('saudeCelular', !pv.saudeCelular, pv.saudeCelular ? 'Saúde do celular desligada. O widget Passos fica travado.' : 'Saúde do celular conectada (simulação)')}
        />
        <Linha icone={ICO.gps} titulo="Localização no treino" sub="Só durante o treino, pro mapa e pra validar" on={pv.localizacao} label="Usar a localização durante o treino" onClick={() => void ligarLocalizacao(!pv.localizacao)} />
        <Linha icone={ICO.camera} titulo="Câmera" sub="Ler o QR da sala e as fotos do treino" on={pv.camera} label="Usar a câmera pro QR e pras fotos" onClick={() => void ligarCamera(!pv.camera)} />
        <Linha icone={ICO.grupo} titulo="Avisos do grupo" sub="Treino surpresa e recados do mural" on={pv.avisosGrupo} label="Receber avisos do grupo" onClick={() => setPriv('avisosGrupo', !pv.avisosGrupo, pv.avisosGrupo ? 'Avisos do grupo desligados' : 'Avisos do grupo ligados')} />
      </section>

      {/* unidades */}
      <div className="c-sec">
        <h2 className="c-st">Unidades</h2>
        <span className="c-xs c-mute">Ritmo em min/{unidade}</span>
      </div>
      <div className="c-seg" role="radiogroup" aria-label="Unidade de distância">
        {(
          [
            ['km', 'Quilômetros'],
            ['mi', 'Milhas'],
          ] as const
        ).map(([k, nome]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={unidade === k}
            className={unidade === k ? 'on' : undefined}
            onClick={() =>
              unidade !== k &&
              setSolto(
                (d) => {
                  d.settings.unidades = { ...((d.settings.unidades as object) ?? {}), distancia: k }
                },
                (d) => {
                  d.settings.unidades = { ...((d.settings.unidades as object) ?? {}), distancia: unidade }
                },
                <>Distância em <b>{nome.toLowerCase()}</b></>,
              )
            }
          >
            {nome}
          </button>
        ))}
      </div>

      {/* sua conta */}
      <div className="c-sec">
        <h2 className="c-st">Sua conta</h2>
        <button type="button" className="c-lk" style={{ margin: '-9px 0' }} onClick={() => setFolha('conta')}>
          Editar
        </button>
      </div>
      <section className="c-card" aria-label="Sua conta" style={{ gap: 0, padding: '4px 14px' }}>
        <button type="button" className="c-li" onClick={() => setFolha('conta')} style={{ minHeight: 64 }} aria-label={`Editar perfil: ${me.nome}${me.sobrenome ? ` ${me.sobrenome}` : ''}, ${me.bairro}, ${me.cidade}`}>
          <img className="c-av md me" src={me.foto} alt="" />
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">
              {me.nome}
              {me.sobrenome ? ` ${me.sobrenome}` : ''}
            </span>
            <span className="c-xs c-mute">
              {me.bairro}, {me.cidade} · no app desde {diaPorExtenso(me.desde)}
            </span>
          </span>
          <Chev s={18} />
        </button>
        {premium ? (
          <div className="c-li" style={{ minHeight: 60 }}>
            <span className="c-lico a" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
                <path d="M14 7v2M14 12v1M14 16v1" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Premium ativo</span>
              <span className="c-xs c-mute">
                {premium.nome} · vale até {diaMes(diaBR(premium.valeAte))}
              </span>
            </span>
            <button type="button" className="c-lk" onClick={() => setFolha('premium')} style={{ whiteSpace: 'normal', textAlign: 'right', lineHeight: 1.2, maxWidth: 120 }}>
              Cancelar Premium (simulação)
            </button>
          </div>
        ) : null}
      </section>

      {/* sair */}
      <button
        type="button"
        className="c-btn ln in"
        style={{ marginTop: 2, gap: 8 }}
        onClick={async () => {
          await sair()
          router.replace('/acesso')
        }}
        aria-label={sessao && sessao.conta !== 'visitante' ? `Sair da conta de ${sessao.nome}` : 'Sair do modo visitante'}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
        </svg>
        {sessao && sessao.conta !== 'visitante' ? 'Sair da conta' : 'Sair do modo visitante'}
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6, marginBottom: 8 }}>
        TB3 Move Junto · só maiores de 18
      </p>

      <ContaSheet open={folha === 'conta'} onClose={() => setFolha(null)} />
      <SilencioSheet open={folha === 'silencio'} onClose={() => setFolha(null)} />
      <TermosSheet open={folha === 'termos'} onClose={() => setFolha(null)} />
      <ApagarSheet open={folha === 'apagar'} onClose={() => setFolha(null)} />
      <CancelarPremiumSheet open={folha === 'premium'} onClose={() => setFolha(null)} />
    </Screen>
  )
}
