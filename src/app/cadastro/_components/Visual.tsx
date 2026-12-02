'use client'
// "Escolha seu visual" do cadastro: tema, cor de destaque e modo de jogo, aplicados ao vivo em db.settings.
// A prévia herda o tema do app (muda junto). Sua cor usa o seletor de cor do aparelho; o c.css ajusta o tom.
import Link from 'next/link'
import { useRef, type CSSProperties, type ReactNode } from 'react'
import { useDB, useMe } from '@/lib/store'
import { R } from '@/lib/routes'
import { levelForXP } from '@/lib/economy'
import { PALETAS } from '@/components'
import type { ModoJogo, Paleta, Tema } from '@/lib/types'
import { MiniInicio } from './MiniInicio'
import { nivelInicial, presentesIniciais } from '../_lib/entrada'

/** O jeito curto de dizer cada cor ("Clássico: laranja e ciano"). */
const COR_CURTA: Partial<Record<Paleta, string>> = {
  laranja: 'laranja e ciano',
  ciano: 'ciano pra tudo',
  rosa: 'rosa forte',
  limao: 'verde-limão',
  violeta: 'violeta suave',
  grafite: 'preto e cinzas',
  energia: 'laranja vivo',
  puro: 'preto no branco',
  ouro: 'dourado antigo',
}
const COR_ARIA: Partial<Record<Paleta, string>> = { laranja: 'Clássico: laranja pra agir, ciano pra escolher' }
const MODOS: { id: ModoJogo; nome: string; sub: string; icone: ReactNode }[] = [
  {
    id: 'zen',
    nome: 'Zen',
    sub: 'Só treino e grupo',
    icone: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  },
  {
    id: 'leve',
    nome: 'Leve',
    sub: 'Sequência e figurinhas',
    icone: <path d="M12 2.5c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />,
  },
  {
    id: 'completo',
    nome: 'Completo',
    sub: 'XP, passe e pódio',
    icone: (
      <>
        <path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z" />
        <path d="M8.5 13.5L12 10l3.5 3.5" />
      </>
    ),
  },
]

export function Visual() {
  const { db, update } = useDB()
  const eu = useMe()
  const s = db.settings
  const corInput = useRef<HTMLInputElement>(null)
  const temaAtual = db.themes.find((t) => t.id === s.tema) ?? db.themes[0]
  const nomeTema = temaAtual?.nome ?? 'Petróleo'

  // os temas grátis (e o de agora, se for outro); os do passe contam no "+N"
  const lista = db.themes.filter((t) => t.origem === 'gratis' || t.id === s.tema)
  const doPasse = db.themes.filter((t) => t.origem === 'passe')
  const ganhos = doPasse.filter((t) => db.inventory.temas.includes(t.id))

  const paletas = (temaAtual?.paletas ?? []).filter((p) => p !== 'livre')
  const livre = s.paleta === 'livre'
  const nomePaleta = livre ? (s.paletaPasse ? db.palettes.find((p) => p.id === s.paletaPasse)?.nome ?? 'Sua cor' : 'Sua cor') : PALETAS.find((p) => p.id === s.paleta)?.nome ?? s.paleta
  const descPaleta = livre ? 'ajustada pra ficar legível' : COR_CURTA[s.paleta] ?? ''
  const modoNome = MODOS.find((m) => m.id === s.modoJogo)?.nome ?? 'Completo'

  const escolherTema = (id: Tema) => {
    const th = db.themes.find((t) => t.id === id)
    if (!th) return
    update((d) => {
      d.settings.tema = id
      // a cor continua se o tema tiver; senão, a do tema
      if (d.settings.paleta !== 'livre' && !th.paletas.includes(d.settings.paleta)) d.settings.paleta = th.paletaPadrao
      // escolher aqui mostra o tema na hora: desliga o claro automático e o "Claro de dia"
      d.settings.claroEscuro = 'escuro'
      d.settings.claroDeDia = false
    })
  }
  const escolherCor = (p: Paleta) =>
    update((d) => {
      d.settings.paleta = p
      d.settings.paletaPasse = null
    })
  const suaCor = (hex: string) =>
    update((d) => {
      d.settings.paleta = 'livre'
      d.settings.paletaPasse = null
      d.settings.corLivre = hex
    })
  const escolherModo = (m: ModoJogo) =>
    update((d) => {
      d.settings.modoJogo = m
    })

  const nivel = levelForXP(eu.xp)
  const pres = presentesIniciais(db)
  const comeco = nivel <= nivelInicial()

  return (
    <section className="c-card hi" aria-label="Escolha seu visual" style={{ gap: 12, padding: 14 }}>
      <div className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <div className="c-col" style={{ gap: 8, flex: 'none' }}>
          <span className="c-row c-lbl" style={{ gap: 6 }}>
            <i className="c-dot live" />
            Prévia
          </span>
          {/* a prévia herda o tema e a cor escolhidos: muda junto com o app */}
          <MiniInicio tipo="cadastro" altura={196} modo={s.modoJogo} label={`Prévia do seu Início com o tema ${nomeTema}, a cor ${nomePaleta} e o modo ${modoNome}`} />
        </div>
        <div className="c-col c-f1" style={{ gap: 8, minWidth: 0 }}>
          <div className="c-row c-sb">
            <span className="c-lbl">Tema</span>
            {doPasse.length > 0 && (
              <Link
                className="c-row c-xs c-mute"
                href={R.temas}
                aria-label={`Mais ${doPasse.length} temas no passe${ganhos.length ? `, ${ganhos.length} já ${ganhos.length === 1 ? 'ganho' : 'ganhos'}` : ''}. Ver todos os temas`}
                style={{ gap: 5, minHeight: 0, padding: '15px 0', margin: '-15px 0', textDecoration: 'none' }}
              >
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
                  <path d="M14 7v2M14 12v1M14 16v1" />
                </svg>
                +{doPasse.length} no passe
              </Link>
            )}
          </div>
          <div className="c-col" role="radiogroup" aria-label="Tema" style={{ gap: 8 }}>
            {lista.map((t, i) => {
              const on = s.tema === t.id
              const padrao = i === 0 && t.origem === 'gratis'
              const desc = t.origem === 'gratis' ? (padrao ? 'grátis, o padrão' : t.id === 'simply' ? 'claro e minimalista, grátis' : 'grátis') : t.origem === 'passe' ? `ganho no nível ${t.nivel} do passe` : 'da trilha Premium'
              return (
                <button key={t.id} type="button" className={`c-theme${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={`${t.nome}, ${desc}${on ? '. Escolhido' : ''}`} onClick={() => escolherTema(t.id)} style={{ gap: 4, paddingBottom: 6 }}>
                  <span className={`c-tprev c-scope t-${t.id} a-${t.paletaPadrao}`} aria-hidden="true" style={{ height: 30, padding: '4px 8px', flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <span className="c-d">Aa</span>
                    <span className="c-tcard">
                      <i className="c-sk dot g" />
                      <i className="c-sk dot s" />
                      <i className="c-sk m" style={{ flex: 1, height: 4 }} />
                    </span>
                    <i className="c-tbtn" style={{ width: 22 }} />
                  </span>
                  <span>
                    {t.nome}
                    {padrao && (
                      <span className="c-mute" style={{ fontWeight: 500 }}>
                        {' '}
                        · padrão
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <hr className="c-hr" />
      <div className="c-col" style={{ gap: 6 }}>
        <div className="c-row c-sb">
          <span className="c-lbl">Cor de destaque</span>
          <span className="c-xs c-mute">
            {nomePaleta}
            {descPaleta ? `: ${descPaleta}` : ''}
          </span>
        </div>
        <div className="c-row" role="radiogroup" aria-label="Cor de destaque" style={{ gap: 0, justifyContent: paletas.length >= 4 ? 'space-between' : 'flex-start', columnGap: paletas.length >= 4 ? 0 : 10 }}>
          {paletas.map((p, i) => {
            const on = !livre && s.paleta === p
            const nome = PALETAS.find((x) => x.id === p)?.nome ?? p
            return (
              <button key={p} type="button" className={`c-color${i === 0 && p === 'laranja' ? ' duo' : ''} a-${p}${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={COR_ARIA[p] ?? nome} onClick={() => escolherCor(p)}>
                {on && (
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                )}
              </button>
            )
          })}
          <button
            type="button"
            className="c-pick"
            role="radio"
            aria-checked={livre}
            aria-label={livre ? `Sua cor, escolhida. Trocar a cor` : 'Escolher outra cor'}
            onClick={() => {
              const el = corInput.current
              if (!el) return
              const x = el as HTMLInputElement & { showPicker?: () => void }
              try {
                if (typeof x.showPicker === 'function') x.showPicker()
                else x.click()
              } catch {
                x.click()
              }
            }}
            style={livre ? { boxShadow: '0 0 0 2px var(--c-text)' } : undefined}
          >
            {/* a bolinha mostra a cor já ajustada (a que vai nos botões), então o check fica legível em qualquer cor */}
            {livre && <span aria-hidden="true" style={{ position: 'absolute', inset: 9, borderRadius: '50%', background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))' }} />}
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={livre ? { color: 'var(--c-acc-ink)', position: 'relative' } : undefined}>
              {livre ? <path d="M5 12l5 5 9-10" /> : <path d="M15 4l5 5-2 2-5-5zM13 6l-8 8v5h5l8-8" />}
            </svg>
          </button>
          <input
            ref={corInput}
            type="color"
            aria-label="Sua cor"
            tabIndex={-1}
            value={/^#[0-9a-f]{6}$/i.test(s.corLivre) ? s.corLivre : '#7c5cff'}
            onChange={(e) => suaCor(e.target.value)}
            style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' } as CSSProperties}
          />
        </div>
        <p className="c-xs c-mute">
          <b style={{ color: 'var(--c-text)' }}>Sua cor:</b> a gente ajusta o tom pra ficar legível.
        </p>
      </div>

      <hr className="c-hr" />
      <div className="c-col" style={{ gap: 8 }}>
        <div className="c-row c-sb">
          <span className="c-lbl">Modo de jogo</span>
          <span className="c-xs c-mute">Trocar não apaga nada</span>
        </div>
        <div className="c-g3" role="radiogroup" aria-label="Modo de jogo">
          {MODOS.map((m) => {
            const on = s.modoJogo === m.id
            return (
              <button key={m.id} type="button" className={`c-opt col${on ? ' on' : ''}`} role="radio" aria-checked={on} onClick={() => escolherModo(m.id)} style={{ minHeight: 64, gap: 3, padding: '8px 4px' }}>
                <span className="c-row c-wrap" style={{ gap: '2px 4px', justifyContent: 'center' }}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    {m.icone}
                  </svg>
                  <b style={{ fontSize: 'calc(14px * var(--c-fs))' }}>{m.nome}</b>
                </span>
                <span className={`c-xs${on ? '' : ' c-mute'}`} style={{ lineHeight: 1.25, ...(on ? { color: 'var(--c-text)', fontWeight: 400 } : null) }}>
                  {m.sub}
                </span>
              </button>
            )
          })}
        </div>
        {/* camada de jogo de cada modo: onde você começa no passe (Completo), os presentes sem número (Leve), nada de jogo (Zen) */}
        {s.modoJogo === 'completo' ? (
          <div className="c-row" style={{ gap: 12, padding: '6px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
            <div className="c-lvl" aria-hidden="true" style={{ ['--s' as string]: '36px' } as CSSProperties}>
              <b>{nivel}</b>
            </div>
            <div className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-sm c-b">
                {comeco ? 'Já começa no ' : 'Você tá no '}
                <span className="c-ta">nível {nivel}</span> do passe
              </span>
              <span className="c-xs c-mute">{comeco ? `Os níveis 1 e ${pres.nivel} vêm de presente` : 'Trocar de modo não muda seu XP'}</span>
            </div>
          </div>
        ) : s.modoJogo === 'leve' ? (
          <div className="c-row" style={{ gap: 12, padding: '6px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
            <span className="c-lico f" aria-hidden="true" style={{ width: 36, height: 36 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
              </svg>
            </span>
            <div className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-sm c-b">Passe e figurinhas, sem números</span>
              <span className="c-xs c-mute">
                A figurinha {pres.figurinha} e a moldura {pres.moldura} já são suas
              </span>
            </div>
          </div>
        ) : (
          <div className="c-row" style={{ gap: 12, padding: '6px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
            <span className="c-lico" aria-hidden="true" style={{ width: 36, height: 36 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
              </svg>
            </span>
            <div className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-sm c-b">Sem XP, passe nem pódio</span>
              <span className="c-xs c-mute">Seus treinos e o grupo continuam iguais</span>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
