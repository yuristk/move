'use client'
// CPersonalizar · /personalizar — o hub do desenho: prévia ao vivo do Início no tema atual, temas,
// paleta e Sua cor, cada parte do app (Início, tela do treino, modo de jogo, passe, widgets, ícone,
// vitrine, cartão), a barra de baixo e "Voltar tudo ao padrão". Ajuste solto: muda na hora, com Desfazer.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { BARRA_PADRAO, Icon, NAV_ITEMS, NAV_TROCAVEIS, PALETAS, Screen, ScreenSkeleton, TEMAS, barraDe, themeClasses, themeStyle, useModoJogo, useToast, type NavKey } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { horaBR, treinosParaXP } from '@/lib/economy'
import { DEFAULT_TELA_TREINO } from '@/data/catalogo'
import type { DB, NavItem, Paleta, Settings, Tema } from '@/lib/types'
import { emTreinos, nomeDaCapa, vitrinePersonalizada } from '@/app/perfil/_lib/perfil'
import { Grudada } from '@/app/perfil/_components/Grudada'
import { doNutri } from '@/lib/pessoa'

const Chev = () => (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
const Cadeado = ({ s = 12 }: { s?: number }) => (
  <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)
const Personalizado = () => (
  <span className="c-custom" style={{ height: 20 }}>
    Personalizado
  </span>
)

// o que "Voltar tudo ao padrão" e o Desfazer mexem (o que foi ganho não muda)
const CHAVES = ['tema', 'paleta', 'corLivre', 'paletaPasse', 'claroEscuro', 'claroDeDia', 'texto', 'densidade', 'icone', 'minhaCor', 'inicio', 'barra', 'telaTreino'] as const
type Snap = Partial<Record<(typeof CHAVES)[number], unknown>>
const snap = (s: Settings): Snap => JSON.parse(JSON.stringify(Object.fromEntries(CHAVES.map((k) => [k, s[k]]))))
function restaurar(d: DB, x: Snap) {
  for (const k of CHAVES) {
    if (x[k] === undefined) delete (d.settings as Record<string, unknown>)[k]
    else (d.settings as Record<string, unknown>)[k] = JSON.parse(JSON.stringify(x[k]))
  }
}
/** Usa um tema: vem com a paleta padrão dele (Sua cor e as da trilha continuam) e sai do "claro" forçado. */
function aplicarTema(d: DB, id: Tema) {
  const t = d.themes.find((x) => x.id === id)
  if (!t) return
  const s = d.settings
  if (s.tema !== id && s.paleta !== 'livre') {
    s.paleta = t.paletaPadrao
    s.paletaPasse = null
  }
  s.tema = id
  if (s.claroEscuro === 'claro' && id !== 'simply') s.claroEscuro = 'escuro'
}
const mesmoLayout = (a: Settings['inicio'], b: Settings['inicio']) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.tamanho === b[i].tamanho && x.visivel === b[i].visivel)

/** "trocar a Agenda", "trocar as Dicas", "trocar o Perfil", "trocar os Desafios" */
const ARTIGO: Partial<Record<NavKey, string>> = { agenda: 'a', evolucao: 'a', atividades: 'as', dicas: 'as', desafios: 'os', grupos: 'os', perfil: 'o' }
const ICO_NAV: Record<NavKey, ReactNode> = Object.fromEntries((Object.keys(NAV_ITEMS) as NavKey[]).map((k) => [k, <Icon key={k} name={NAV_ITEMS[k].icon} size={18} strokeWidth={2} />])) as Record<NavKey, ReactNode>

export default function Personalizar() {
  const { db, update, ready } = useDB()
  const router = useRouter()
  const toast = useToast()
  const modo = useModoJogo()
  const [pos, setPos] = useState<0 | 1 | 2>(1)
  const cor = useRef<HTMLInputElement>(null)
  const avisoCor = useRef<ReturnType<typeof setTimeout> | null>(null)
  const previa = useRef<HTMLElement>(null)
  if (!ready) return <ScreenSkeleton nav={false} header="interna" />

  const st = db.settings
  const me = S.me(db)
  const hora = Number(horaBR(db.clock).slice(0, 2))
  const temaEf = (themeClasses(st, { hour: hora }).split(' ')[0] ?? 't-petroleo').slice(2) as Tema
  const tema = db.themes.find((t) => t.id === st.tema)!
  const temaNome = TEMAS.find((t) => t.id === st.tema)?.nome ?? tema.nome
  const temaEfNome = TEMAS.find((t) => t.id === temaEf)?.nome ?? temaNome
  const paletaItem = st.paletaPasse ? db.palettes.find((p) => p.id === st.paletaPasse) : st.paleta === 'livre' ? db.palettes.find((p) => p.id === 'livre') : db.palettes.find((p) => p.paleta === st.paleta && (p.origem === 'tema' || p.id === 'ouro-velho'))
  const paletaNome = paletaItem?.nome ?? PALETAS.find((p) => p.id === st.paleta)?.nome ?? st.paleta
  const modoNome = { zen: 'Zen', leve: 'Leve', completo: 'Completo' }[st.modoJogo]
  const minhaCor = typeof st.minhaCor === 'string' && /^#[0-9a-f]{6}$/i.test(st.minhaCor) ? st.minhaCor : /^#[0-9a-f]{6}$/i.test(st.corLivre) ? st.corLivre : '#7C5CFF'
  const claro = temaEf === 'simply'
  const outroTema: Tema = claro ? 'petroleo' : 'simply'
  // Sua cor: com a cor livre em uso, mostra a SUA cor no tema de agora e no outro (claro x escuro);
  // sem ela, os 2 exemplos do desenho (um escuro que clareia no Petróleo, um claro que escurece no Simply)
  const nomeTema = (t: Tema) => TEMAS.find((x) => x.id === t)?.nome ?? t
  const exemplosCor: { tema: Tema; cor: string; texto: string; label: string }[] =
    st.paleta === 'livre' && !st.paletaPasse
      ? [temaEf, outroTema].map((t) => ({ tema: t, cor: minhaCor, texto: `No ${nomeTema(t)}`, label: `Sua cor no ${nomeTema(t)}: o botão fica assim` }))
      : [
          { tema: 'petroleo', cor: '#1E2A78', texto: 'Azul-escuro clareia', label: 'Azul-escuro escolhido; no Petróleo fica mais claro pra dar leitura' },
          { tema: 'simply', cor: '#F5E663', texto: 'Amarelo-claro escurece', label: 'Amarelo-claro escolhido; no Simply fica mais escuro pra dar leitura' },
        ]
  const ps = S.passe(db)

  const solto = (fn: (d: DB) => void, msg: ReactNode) => {
    const antes = snap(st)
    update(fn)
    toast(msg, { undo: () => update((d) => restaurar(d, antes)) })
  }

  // ─── temas: 3 grátis, Sóbrio e Neon do passe; Brasa e Noite Dourada da faixa Premium numa amostra só
  const temasGrade = (['petroleo', 'simply', 'pb', 'sobrio', 'neon'] as Tema[]).map((id) => db.themes.find((t) => t.id === id)!).filter(Boolean)
  const tocarTema = (id: Tema) => {
    const t = db.themes.find((x) => x.id === id)!
    if (!db.inventory.temas.includes(id)) {
      router.push(`${R.temas}?previa=${id}`)
      return
    }
    if (st.tema === id) return
    solto((d) => aplicarTema(d, id), <>Tema <b>{t.nome}</b> aplicado</>)
  }
  const premiumTemas = db.themes.filter((t) => t.origem === 'premium')
  const temPremiumTema = premiumTemas.some((t) => db.inventory.temas.includes(t.id))

  // ─── paleta do tema + Sua cor
  const paletasTema = tema.paletas.filter((p) => p !== 'livre')
  const itemDaPaleta = (p: Paleta) => db.palettes.find((x) => x.paleta === p && x.origem === 'tema') ?? db.palettes.find((x) => x.paleta === p)
  const escolherPaleta = (p: Paleta) => {
    if (!st.paletaPasse && st.paleta === p) return
    const it = itemDaPaleta(p)
    solto(
      (d) => {
        d.settings.paleta = p
        d.settings.paletaPasse = null
      },
      <>Paleta <b>{it?.nome ?? p}</b></>,
    )
  }
  const usarCor = (hex: string) => {
    const primeira = !avisoCor.current
    if (primeira) {
      const antes = snap(st)
      toast(<>Sua cor aplicada</>, { undo: () => update((d) => restaurar(d, antes)) })
    }
    update((d) => {
      d.settings.paleta = 'livre'
      d.settings.paletaPasse = null
      d.settings.corLivre = hex
      d.settings.minhaCor = hex
    })
    if (avisoCor.current) clearTimeout(avisoCor.current)
    avisoCor.current = setTimeout(() => {
      avisoCor.current = null
    }, 1500)
  }
  const livreOn = st.paleta === 'livre' && !st.paletaPasse
  const descPaleta = livreOn ? (
    <>
      <b style={{ color: 'var(--c-text)' }}>Sua cor em uso:</b>
      {` ${minhaCor.toUpperCase()}. Toque no lápis pra trocar.`}
    </>
  ) : (
    <>
      <b style={{ color: 'var(--c-text)' }}>{`${paletaNome}:`}</b>
      {` ${(paletaItem?.descricao ?? '').replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.`}
    </>
  )

  // ─── cada parte do app
  // qualquer layout de fábrica (o do modo ou o de quem começa) é padrão; personalizado é o que a pessoa mexeu
  const inicioPers = !Object.values(db.homeLayouts).some((l) => mesmoLayout(st.inicio, l))
  const vis = S.inicio(db).filter((s) => s.vale)
  const mostra = vis.filter((s) => s.visivel).length
  const esc = vis.length - mostra
  const tt = st.telaTreino
  const ttPers = JSON.stringify(tt) !== JSON.stringify(DEFAULT_TELA_TREINO)
  const voz = tt.voz === 'nenhuma' ? 'sem voz' : `voz ${doNutri(db, tt.voz)}`
  const iconePers = st.icone !== 'petroleo'
  const vitPers = vitrinePersonalizada(db, me)
  const modelo = db.cardTemplates.find((c) => c.id === st.cartao.modelo)
  const nPers = [inicioPers, ttPers, iconePers, vitPers].filter(Boolean).length
  const subModo = modo.completo ? 'Completo: XP, passe e pódio' : modo.leve ? 'Leve: passe e figurinhas, sem números' : 'Zen: só treino e grupo, sem jogo'
  const subPasse = modo.completo
    ? ps.progresso.proximo
      ? `Nível ${ps.nivel} · faltam ${ps.progresso.faltam} pro ${ps.progresso.proximo}`
      : `Trilha fechada · ${ps.estrelas} ${ps.estrelas === 1 ? 'estrela' : 'estrelas'}`
    : ps.proximoGratis
      ? `Próximo prêmio ${emTreinos(treinosParaXP(db, ps.proximoGratis.faltam))}`
      : 'Trilha fechada'
  const figs = me.figurinhasDestaque.length

  // ─── barra de baixo: posições 2, 4 e 5
  const barra = barraDe(st)
  const POS_NOME = ['Posição 2', 'Posição 4', 'Posição 5']
  const trocar = (k: NavKey) => {
    const atual = barra[pos]
    if (atual === k) return
    const nova = [...barra] as [NavKey, NavKey, NavKey]
    const onde = nova.indexOf(k)
    if (onde >= 0) nova[onde] = atual
    nova[pos] = k
    solto(
      (d) => {
        d.settings.barra = nova as unknown as [NavItem, NavItem, NavItem]
      },
      onde >= 0 ? (
        <>
          <b>{NAV_ITEMS[k].label}</b> e <b>{NAV_ITEMS[atual].label}</b> trocaram de lugar
        </>
      ) : (
        <>
          <b>{NAV_ITEMS[k].label}</b> no lugar de {NAV_ITEMS[atual].label}
        </>
      ),
    )
  }
  const slots: { k: NavKey | 'inicio' | 'treinar'; fixo: boolean; p?: 0 | 1 | 2 }[] = [
    { k: 'inicio', fixo: true },
    { k: barra[0], fixo: false, p: 0 },
    { k: 'treinar', fixo: true },
    { k: barra[1], fixo: false, p: 1 },
    { k: barra[2], fixo: false, p: 2 },
  ]

  // ─── voltar tudo ao padrão
  const padrao = () => {
    const ehPadrao = st.tema === 'petroleo' && st.paleta === 'laranja' && !st.paletaPasse && st.claroEscuro === 'escuro' && !st.claroDeDia && st.texto === 'normal' && st.densidade === 'normal' && st.icone === 'petroleo' && !inicioPers && !ttPers && barra.join() === BARRA_PADRAO.join()
    if (ehPadrao) {
      toast('Já está tudo no padrão')
      return
    }
    solto((d) => {
      const s = d.settings
      s.tema = 'petroleo'
      s.paleta = 'laranja'
      s.paletaPasse = null
      s.claroEscuro = 'escuro'
      s.claroDeDia = false
      s.texto = 'normal'
      s.densidade = 'normal'
      s.icone = 'petroleo'
      s.inicio = JSON.parse(JSON.stringify(d.homeLayouts[s.modoJogo] ?? d.homeLayouts.completo))
      s.barra = [...BARRA_PADRAO] as unknown as [NavItem, NavItem, NavItem]
      s.telaTreino = JSON.parse(JSON.stringify(DEFAULT_TELA_TREINO))
    }, 'Tudo de volta ao padrão. O que você ganhou continua guardado.')
  }

  const linha = (href: string, icone: ReactNode, titulo: string, sub: string, tag?: ReactNode) => (
    <Link className="c-li" href={href} style={{ minHeight: 54, padding: '6px 0' }}>
      {icone}
      <span className="c-col c-f1" style={{ gap: 2 }}>
        <span className="c-row" style={{ gap: 8 }}>
          <span className="c-b">{titulo}</span>
          {tag}
        </span>
        <span className="c-xs c-mute">{sub}</span>
      </span>
      <Chev />
    </Link>
  )
  const caixa: CSSProperties = { width: 42, height: 42, flex: 'none', borderRadius: 11, background: 'var(--c-card2)' }

  return (
    <Screen nav={false} padTop={52}>
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <Link className="c-bk" href={R.inicio} aria-label="Voltar pro Início">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Personalizar</span>
          <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
            Do seu jeito, <span className="c-ta">{me.nome}</span>
          </h1>
        </div>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Muda na hora, dá pra desfazer e o grupo vê tudo igual.
      </p>

      {/* prévia ao vivo */}
      <section ref={previa} className="c-card hi" aria-label="Prévia ao vivo" style={{ flexDirection: 'row', gap: 14, padding: 14 }}>
        <div className="c-mini" role="img" aria-label={`Prévia do seu Início no tema ${temaEfNome}, paleta ${paletaNome}`}>
          <div className={`c-scope ${themeClasses(st, { hour: hora })}`} style={{ height: 222, ...themeStyle(st) } as CSSProperties}>
            <div className="c-row" style={{ gap: 5 }}>
              <i className="c-sk av" />
              <span className="c-col" style={{ gap: 3, flex: 1 }}>
                <i className="c-sk m" style={{ width: '55%', height: 3 }} />
                <i className="c-sk" style={{ width: '75%', height: 6 }} />
              </span>
              <i className="c-sk dot" style={{ width: 12, height: 12, background: 'var(--c-sel)' }} />
            </div>
            <div className="c-sk card hi" style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
              <div style={{ position: 'relative', height: 36 }}>
                <img src="/fotos/hero.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }} />
                <i className="c-sk f" style={{ position: 'absolute', left: 6, bottom: 5, width: 9, height: 15, borderRadius: 2 }} />
                <i className="c-sk" style={{ position: 'absolute', left: 19, bottom: 7, width: 44, height: 5, background: '#FFFFFF' }} />
              </div>
              <div className="c-row" style={{ gap: 3, padding: '5px 6px 6px', justifyContent: 'space-between' }}>
                {S.semanaAtual(db).map((d) => (
                  <i
                    key={d.dia}
                    className={`c-sk dot${d.tipo === 'grupo' ? ' g' : d.tipo === 'sozinho' ? ' s' : ''}`}
                    style={d.tipo === 'hoje' ? { background: 'transparent', border: '1px dashed var(--c-text)' } : d.tipo === 'grupo' || d.tipo === 'sozinho' ? undefined : { background: 'var(--c-card2)' }}
                  />
                ))}
              </div>
            </div>
            <i className="c-sk btn" style={{ height: 17 }} />
            <div className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 7, borderRadius: 'var(--c-r)' }}>
              <span className="c-d" style={{ fontSize: 'calc(22px * var(--c-dz))', lineHeight: 1 }}>
                Aa
              </span>
              <span className="c-col" style={{ gap: 4, flex: 1 }}>
                <i className="c-sk" style={{ width: '80%', height: 4 }} />
                <span className="c-row" style={{ gap: 2 }}>
                  <i className="c-sk g" style={{ flex: 1, height: 4 }} />
                  <i className="c-sk s" style={{ flex: 1, height: 4 }} />
                  <i className="c-sk g" style={{ flex: 1, height: 4 }} />
                  <i className="c-sk m" style={{ flex: 1, height: 4, opacity: 0.35 }} />
                </span>
              </span>
            </div>
            <div className="c-row" style={{ gap: 4 }}>
              <i className="c-sk card" style={{ flex: 1, height: 18 }} />
              <i className="c-sk card" style={{ flex: 1, height: 18 }} />
            </div>
            <div className="c-sk nav">
              <i className="on" />
              <i />
              <i className="go" />
              <i />
              <i />
            </div>
          </div>
        </div>
        <div className="c-col c-f1" style={{ gap: 6, minWidth: 0 }}>
          <span className="c-row c-lbl" style={{ gap: 7 }}>
            <i className="c-dot live" />
            Prévia ao vivo
          </span>
          <span className="c-d c-h2" style={{ marginTop: 2 }}>
            {temaEfNome}
          </span>
          <span className="c-xs c-mute">
            {`${paletaNome} · modo ${modoNome}${temaEf !== st.tema ? ` · ${temaNome} depois das 18h` : ''}`}
          </span>
          <Link className="c-btn sec sm in" href={`${R.temas}/previa?tema=${st.tema}`} style={{ marginTop: 4, padding: '0 10px', gap: 6, fontSize: 'calc(13px * var(--c-fs))' }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
            Ver em tela cheia
          </Link>
          <hr className="c-hr" style={{ margin: '4px 0 0' }} />
          <div className="c-row" style={{ gap: 6, marginBottom: -6 }}>
            <span className="c-sm c-b c-f1">Claro de dia</span>
            <button
              type="button"
              className={`c-sw${st.claroDeDia ? ' on' : ''}`}
              aria-pressed={st.claroDeDia}
              aria-label="Claro de dia: usar o Simply até as 18h"
              onClick={() =>
                solto(
                  (d) => {
                    d.settings.claroDeDia = !st.claroDeDia
                  },
                  st.claroDeDia ? 'Claro de dia desligado' : 'Claro de dia ligado: Simply das 6h às 18h',
                )
              }
            />
          </div>
          <span className="c-xs c-mute">Simply até as 18h</span>
          <Link className="c-lk c-mta" href={R.cores} style={{ marginBottom: -10, whiteSpace: 'normal', lineHeight: 1.25 }}>
            Texto e densidade
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </section>

      {/* no app a prévia gruda no topo enquanto rola: quando a grande sai da tela, fica esta faixa */}
      <Grudada alvo={previa}>
        <div className="c-card hi" role="group" aria-label={`Prévia ao vivo: ${temaEfNome}, ${paletaNome}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '8px 8px 8px 10px' }}>
          <span className={`c-tprev c-scope ${themeClasses(st, { hour: hora })}`} aria-hidden="true" style={{ width: 64, height: 48, flex: 'none', padding: 6, gap: 4, ...themeStyle(st) } as CSSProperties}>
            <span className="c-row c-sb" style={{ gap: 4 }}>
              <span className="c-d" style={{ fontSize: 'calc(18px * var(--c-dz))' }}>
                Aa
              </span>
              <i className="c-tbtn" style={{ width: 20, height: 9 }} />
            </span>
            <span className="c-tcard" style={{ padding: 4 }}>
              <i className="c-sk dot g" />
              <i className="c-sk dot s" />
            </span>
          </span>
          <span className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
            <span className="c-row c-lbl" style={{ gap: 6 }}>
              <i className="c-dot live" />
              Prévia ao vivo
            </span>
            <span className="c-sm c-b">
              {temaEfNome} · <span className="c-mute" style={{ fontWeight: 500 }}>{paletaNome}</span>
            </span>
          </span>
          <Link className="c-icobtn sm" href={`${R.temas}/previa?tema=${st.tema}`} aria-label="Ver em tela cheia">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
          </Link>
        </div>
      </Grudada>

      {/* tema: de onde vem cada um */}
      <div className="c-sec" style={{ marginTop: 2 }}>
        <h2 className="c-st">Tema</h2>
        <Link className="c-lk" href={modo.passe ? R.passe : R.temas}>
          {modo.passe ? 'Como ganhar temas' : 'Ver todos'}
        </Link>
      </div>
      <div className="c-g3" role="radiogroup" aria-label="Tema" style={{ gap: 10, marginTop: 6 }}>
        {temasGrade.map((t) => {
          const tem = db.inventory.temas.includes(t.id)
          const on = st.tema === t.id
          const nome = TEMAS.find((x) => x.id === t.id)?.nome ?? t.nome
          const pal = on && !st.paletaPasse && st.paleta !== 'livre' ? st.paleta : t.paletaPadrao
          return (
            <button
              key={t.id}
              type="button"
              className={`c-theme${on ? ' on' : ''}${tem ? '' : ' lk'}`}
              role="radio"
              aria-checked={on}
              aria-label={`${nome}, ${t.origem === 'gratis' ? `grátis${t.id === 'petroleo' ? ', o padrão' : ''}` : tem ? `ganho no nível ${t.nivel} do passe` : `sai no nível ${t.nivel} do passe. Toque pra ver como fica`}${on ? '. Em uso' : ''}`}
              onClick={() => tocarTema(t.id)}
            >
              <span className={`c-tprev c-scope t-${t.id} a-${pal}`} aria-hidden="true" style={{ height: 64 }}>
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
              <span>{nome}</span>
              {t.origem === 'gratis' ? (
                <span className="c-tag" style={{ height: 22 }}>
                  Grátis
                </span>
              ) : tem ? (
                <span className="c-tag sel" style={{ height: 22 }}>
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                  Ganho
                </span>
              ) : (
                <span className="c-tag lock" style={{ height: 22 }}>
                  <Cadeado />
                  {modo.completo ? `Nível ${t.nivel}` : 'No passe'}
                </span>
              )}
            </button>
          )
        })}
        <Link
          className={`c-theme${premiumTemas.some((t) => t.id === st.tema) ? ' on' : ''}`}
          href={`${R.temas}?previa=brasa`}
          aria-label={`Brasa e Noite Dourada, temas exclusivos da faixa Premium do passe. ${premiumTemas.map((t) => `${t.nome} no nível ${t.nivel}${db.inventory.temas.includes(t.id) ? ': seu' : S.passe(db).nivel >= (t.nivel ?? 99) ? ': alcançado, disponível no Premium' : ''}`).join('. ')}. Toque pra ver como ficam`}
        >
          <span className="c-tprev" aria-hidden="true" style={{ height: 49, padding: 0, gap: 0 }}>
            <span className="c-scope t-brasa a-rosa c-row c-sb" style={{ flex: 1, gap: 6, padding: '0 8px' }}>
              <span className="c-d" style={{ fontSize: 'calc(19px * var(--c-dz))' }}>
                Aa
              </span>
              <i className="c-tbtn" />
            </span>
            <span className="c-scope t-dourada a-ouro c-row c-sb" style={{ flex: 1, gap: 6, padding: '0 8px' }}>
              <span className="c-d" style={{ fontSize: 'calc(19px * var(--c-dz))' }}>
                Aa
              </span>
              <i className="c-tbtn" />
            </span>
          </span>
          <span style={{ lineHeight: 1.15 }}>Brasa e Noite Dourada</span>
          {temPremiumTema ? (
            <span className="c-tag sel" style={{ height: 22 }}>
              Seus no Premium
            </span>
          ) : (
            <span className="c-tag lock" style={{ height: 22 }}>
              <Cadeado />
              Premium
            </span>
          )}
        </Link>
      </div>

      {/* paleta do tema escolhido + a cor livre */}
      <div className="c-sec" style={{ marginTop: 2 }}>
        <h2 className="c-st">Paleta do {temaNome}</h2>
        <span className="c-xs c-mute">{paletaNome}</span>
      </div>
      <section className="c-card" aria-label="Paleta" style={{ gap: 10, padding: 14 }}>
        <div className="c-row" role="radiogroup" aria-label="Paleta" style={{ gap: 0, justifyContent: paletasTema.length >= 4 ? 'space-between' : 'flex-start', columnGap: paletasTema.length >= 4 ? 0 : 10 }}>
          {paletasTema.map((p) => {
            const it = itemDaPaleta(p)
            const on = !st.paletaPasse && st.paleta === p
            const duo = p === 'laranja' && tema.id !== 'simply'
            return (
              <button key={p} type="button" className={`c-color${duo ? ' duo' : ''} a-${p}${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={`${it?.nome ?? p}: ${(it?.descricao ?? '').replace(/\.$/, '')}`} onClick={() => escolherPaleta(p)}>
                {on ? (
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                ) : null}
              </button>
            )
          })}
          <button type="button" className={`c-pick${livreOn ? ' on' : ''}`} role="radio" aria-checked={livreOn} aria-label="Escolher outra cor" onClick={() => cor.current?.click()} style={livreOn ? { boxShadow: '0 0 0 2px var(--c-text)' } : undefined}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 4l5 5-2 2-5-5zM13 6l-8 8v5h5l8-8" />
            </svg>
          </button>
          <input ref={cor} type="color" value={minhaCor} onChange={(e) => usarCor(e.target.value)} aria-label="Sua cor" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} tabIndex={-1} />
        </div>
        <p className="c-xs c-mute">{descPaleta}</p>
        <p className="c-sm" style={{ marginTop: 2 }}>
          <b>Sua cor:</b> <span className="c-mute">a gente ajusta o tom pra ficar legível.</span>
        </p>
        <div className="c-g2" style={{ gap: 8 }}>
          {exemplosCor.map((x) => (
            <Link key={x.tema} href={R.cores} className="c-col" style={{ gap: 4, color: 'inherit', textDecoration: 'none' }} aria-label={`${x.label}. Abrir cores`}>
              <div className="c-fix" style={{ '--pick': x.cor } as CSSProperties}>
                <i />
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-mute)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
                <span className={`c-scope t-${x.tema} a-livre c-f1`} aria-hidden="true" style={{ flex: 1, '--pick': x.cor } as CSSProperties}>
                  <span className="c-btn sm" style={{ height: 32, padding: '0 10px', width: '100%' }}>
                    Bora
                  </span>
                </span>
              </div>
              <span className="c-xs c-mute">{x.texto}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* cada parte do app */}
      <div className="c-sec" style={{ marginTop: 2 }}>
        <h2 className="c-st">Cada parte do app</h2>
        <span className="c-xs c-mute">{nPers === 0 ? 'tudo no padrão' : `${nPers} ${nPers === 1 ? 'personalizada' : 'personalizadas'}`}</span>
      </div>
      <nav className="c-list" aria-label="Partes que você pode personalizar">
        {linha(
          R.editarInicio,
          <span aria-hidden="true" style={{ ...caixa, padding: 6, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <i className="c-sk card" style={{ height: 11, padding: 0, borderRadius: 3, borderColor: 'var(--c-grp)' }} />
            <i className="c-sk btn" style={{ height: 6 }} />
            <span className="c-row" style={{ gap: 3 }}>
              <i className="c-sk card" style={{ flex: 1, height: 10, padding: 0, borderRadius: 3 }} />
              <i className="c-sk card" style={{ flex: 1, height: 10, padding: 0, borderRadius: 3 }} />
            </span>
          </span>,
          'Início',
          `${mostra} à mostra${esc ? `, ${esc} ${esc === 1 ? 'escondido' : 'escondidos'}` : ''}`,
          inicioPers ? <Personalizado /> : undefined,
        )}
        {linha(
          R.telaTreino,
          <span aria-hidden="true" style={{ ...caixa, padding: 6, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <svg width="32" height="12" viewBox="0 0 36 14" fill="none">
              <path d="M1 12 C8 11 10 4 17 5 S28 9 35 2" stroke="var(--c-grp)" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            <span className="c-row" style={{ gap: 3 }}>
              <i className="c-sk" style={{ flex: 1.4, height: 8 }} />
              <i className="c-sk m" style={{ flex: 1, height: 8 }} />
            </span>
            <span className="c-row" style={{ gap: 3 }}>
              <i className="c-sk m" style={{ flex: 1, height: 5 }} />
              <i className="c-sk m" style={{ flex: 1, height: 5 }} />
            </span>
          </span>,
          'Tela do treino',
          `${tt.dados.length} dados, ${tt.mapa ? 'mapa' : 'sem mapa'} e ${voz}`,
          ttPers ? <Personalizado /> : undefined,
        )}
        {linha(
          R.jogo,
          <span aria-hidden="true" style={{ ...caixa, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {modo.completo ? (
              <span className="c-lvl sm" style={{ '--s': '28px' } as CSSProperties}>
                <b>{ps.nivel}</b>
              </span>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--c-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {modo.zen ? <path d="M12 21c-4-2-7-5.5-7-10 3 0 5.5 1.5 7 4 1.5-2.5 4-4 7-4 0 4.5-3 8-7 10zM12 15V5M9 7.5L12 5l3 2.5" /> : <path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />}
              </svg>
            )}
          </span>,
          'Modo de jogo',
          subModo,
        )}
        {modo.passe
          ? linha(
              R.passe,
              <span aria-hidden="true" style={{ ...caixa, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--c-acc-t)' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
                  <path d="M14 7v2M14 12v1M14 16v1" />
                </svg>
              </span>,
              'Passe da temporada',
              subPasse,
            )
          : null}
        {linha(
          R.widgets,
          <span aria-hidden="true" style={{ ...caixa, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ width: 24, height: 36, borderRadius: 6, border: '2px solid var(--c-mute)', padding: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <i className="c-sk g" style={{ height: 9, borderRadius: 2 }} />
              <span className="c-row" style={{ gap: 2 }}>
                <i className="c-sk a" style={{ flex: 1, height: 7, borderRadius: 2 }} />
                <i className="c-sk m" style={{ flex: 1, height: 7, borderRadius: 2 }} />
              </span>
            </span>
          </span>,
          'Na tela do celular',
          'Widgets, tela de bloqueio e ícone',
          iconePers ? (
            <Personalizado />
          ) : (
            <span className="c-tag sel" style={{ height: 20 }}>
              Novo
            </span>
          ),
        )}
        {linha(
          R.vitrine,
          <span aria-hidden="true" style={{ ...caixa, overflow: 'hidden', position: 'relative' }}>
            <img src={me.capa} alt="" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 19, objectFit: 'cover' }} />
            <img src={me.foto} alt="" style={{ position: 'absolute', left: 11, top: 9, width: 22, height: 22, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--c-acc)' }} />
            <i className="c-sk" style={{ position: 'absolute', left: 11, bottom: 5, width: 22, height: 3 }} />
          </span>,
          'Vitrine do perfil',
          `${nomeDaCapa(me.capa).curto}${modo.passe && figs ? ` e ${figs} ${figs === 1 ? 'figurinha' : 'figurinhas'}` : ''}`,
          vitPers ? <Personalizado /> : undefined,
        )}
        {linha(
          R.cartaoEditor,
          <span aria-hidden="true" style={{ ...caixa, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ position: 'relative', width: 24, height: 36, borderRadius: 5, overflow: 'hidden', border: '1.5px solid var(--c-text)' }}>
              <img src={st.cartao.foto || '/fotos/selfie.jpg'} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </span>
          </span>,
          'Cartão de postar',
          `Modelo ${modelo?.nome ?? 'Foto do grupo'}`,
        )}
      </nav>

      {/* barra de baixo: Início e Treinar fixos */}
      <section className="c-card" aria-label="Barra de baixo" style={{ gap: 10, padding: 14 }}>
        <div className="c-row c-sb">
          <span className="c-b">Barra de baixo</span>
          <span className="c-row c-xs c-mute" style={{ gap: 4 }}>
            <Cadeado />
            Início e Treinar são fixos
          </span>
        </div>
        <div className="c-g5" role="radiogroup" aria-label="Sua barra hoje: toque numa posição pra trocar" style={{ gap: 4, padding: 4, borderRadius: 16, background: 'var(--c-nav-bg)', border: '1px solid var(--c-nav-line)' }}>
          {slots.map((s, i) => {
            if (s.fixo)
              return (
                <span key={i} className="c-col c-ctr c-xs" style={{ minHeight: 52, gap: 3, borderRadius: 12, position: 'relative', color: 'var(--c-mute)' }} aria-label={`${s.k === 'inicio' ? 'Início' : 'Treinar'}, fixo`}>
                  <span style={{ position: 'absolute', top: 4, right: 8, color: 'var(--c-mute)' }}>
                    <Cadeado />
                  </span>
                  {s.k === 'treinar' ? (
                    <span style={{ width: 30, height: 22, borderRadius: 11, background: 'var(--c-acc)', color: 'var(--c-acc-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
                      <Icon name="treinar" size={15} strokeWidth={2.4} />
                    </span>
                  ) : (
                    <Icon name="inicio" size={18} strokeWidth={2} />
                  )}
                  {s.k === 'inicio' ? 'Início' : 'Treinar'}
                </span>
              )
            const on = pos === s.p
            const k = s.k as NavKey
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${POS_NOME[s.p!]}: ${NAV_ITEMS[k].label}${on ? '. Escolhida pra trocar' : '. Toque pra trocar'}`}
                onClick={() => setPos(s.p!)}
                className="c-col c-ctr c-xs"
                style={{ minHeight: 52, gap: 3, padding: 0, borderRadius: 12, position: 'relative', cursor: 'pointer', lineHeight: 'inherit', ...(on ? { border: '1.5px dashed var(--c-sel)', background: 'var(--c-sel-soft)', color: 'var(--c-text)', fontWeight: 700 } : { border: 0, background: 'transparent', color: 'var(--c-mute)' }) }}
              >
                {ICO_NAV[k]}
                {NAV_ITEMS[k].label}
              </button>
            )
          })}
        </div>
        <span className="c-xs c-b">
          {POS_NOME[pos]} · trocar {ARTIGO[barra[pos]] ?? 'o'} {NAV_ITEMS[barra[pos]].label} por:
        </span>
        <div data-bleed="" style={{ margin: '-4px -14px 0', padding: '0 14px', overflowX: 'auto' }}>
          <div className="c-row" role="radiogroup" aria-label={`O que fica na ${POS_NOME[pos].toLowerCase()}`} style={{ gap: 6, width: 'max-content' }}>
            {[barra[pos], ...NAV_TROCAVEIS.filter((k) => k !== barra[pos] && !barra.includes(k)), ...barra.filter((k) => k !== barra[pos])].map((k) => {
              const on = k === barra[pos]
              const naBarra = !on && barra.includes(k)
              return (
                <button key={k} type="button" className={`c-chip${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={naBarra ? `${NAV_ITEMS[k].label}, já está na barra: troca de lugar` : NAV_ITEMS[k].label} style={{ padding: '0 13px' }} onClick={() => trocar(k)}>
                  {NAV_ITEMS[k].label}
                  {naBarra ? (
                    <span aria-hidden="true" style={{ opacity: 0.7 }}>
                      {' '}
                      ⇄
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* voltar tudo ao padrão */}
      <button type="button" className="c-btn ln in" style={{ marginTop: 2, gap: 8 }} onClick={padrao}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        Voltar tudo ao padrão
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6, marginBottom: 8 }}>
        Treinos, grupos, figurinhas e temas ganhos não mudam.
      </p>
    </Screen>
  )
}
