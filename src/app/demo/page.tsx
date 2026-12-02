'use client'
// Painel de demonstração (só pro time, não existe no app de verdade): quem você é agora, trocar
// persona, momento da história, Premium, visual e o mapa de todas as telas.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, type CSSProperties } from 'react'
import { useConta, useDB, useMe } from '@/lib/store'
import { now, fmtDiaLongo, fmtHora } from '@/lib/clock'
import { R } from '@/lib/routes'
import type { ModoJogo, Paleta, PersonaId, Settings, Tema } from '@/lib/types'
import { applyMoment, setPremium, momentoAtual, momentosDe, type MomentId } from '@/lib/demo'
import { Avatar, Icon, Screen, TopBar, useToast, TEMAS, PALETAS, effectiveTema } from '@/components'
import { mundoDe } from '@/data/mundo'
import { doNome, nomeCurto } from '@/lib/pessoa'
import { temPremium } from '@/lib/economy'
import { mapaDoApp } from './mapa'

const PERSONAS: { id: PersonaId; nome: string; sobre: string; foto: string }[] = [
  { id: 'yuri', nome: 'Ativo', sobre: 'Padrão. Treina com o Trio das 6h, passe no nível 39', foto: '/fotos/av4.jpg' },
  { id: 'iniciante', nome: 'Quem está começando', sobre: 'Entrou porque um amigo chamou, começa caminhando', foto: '/fotos/av3.jpg' },
]

const MODOS: { id: ModoJogo; nome: string }[] = [
  { id: 'zen', nome: 'Zen' },
  { id: 'leve', nome: 'Leve' },
  { id: 'completo', nome: 'Completo' },
]

const lbl: CSSProperties = { marginTop: 4 }

export default function Demo() {
  const { db, update, reset, setPersona } = useDB()
  const { sessao, conta, sair } = useConta()
  const me = useMe()
  const toast = useToast()
  const router = useRouter()
  // quem é a pessoa da conta (na persona ativa é quem está com o celular; na iniciante, um colega do Léo)
  const pessoaDaConta = db.people.find((x) => x.id === (conta ?? 'yuri'))
  // foto e nome de quem está com o celular em cada persona (do mundo da conta, pra bater com o app)
  const rostosSeed = useMemo(() => {
    const r: Partial<Record<PersonaId, { nome: string; foto: string }>> = {}
    for (const p of PERSONAS) {
      try {
        const sd = mundoDe(conta, p.id)
        const eu = sd.people.find((x) => x.id === sd.meId)
        if (eu) r[p.id] = { nome: nomeCurto(eu), foto: eu.foto }
      } catch {}
    }
    return r
  }, [conta])
  // a persona ativa mostra a foto e o nome que a conta pôs no perfil
  const rostos = pessoaDaConta ? { ...rostosSeed, yuri: { nome: nomeCurto(pessoaDaConta), foto: pessoaDaConta.foto } } : rostosSeed
  const nomePersona = (p: (typeof PERSONAS)[number]) => {
    const n = rostos[p.id]?.nome
    return p.id === 'yuri' ? `${nomeCurto(pessoaDaConta) || n || 'Yuri'} · ativo` : n ? `${n} · começando` : p.nome
  }
  const MOMENTS = momentosDe(db)
  const s = db.settings
  // os momentos são da história da persona ativa; na persona iniciante nenhum fica marcado
  const momento = db.persona === 'yuri' ? momentoAtual(db) : undefined
  const premium = (() => {
    try {
      return !!temPremium(db)
    } catch {
      return false
    }
  })()
  const temaAgora = effectiveTema(s)
  const nomeTema = TEMAS.find((t) => t.id === temaAgora)?.nome ?? temaAgora
  const nomePaleta = PALETAS.find((p) => p.id === s.paleta)?.nome ?? s.paleta
  const mapa = mapaDoApp(db)
  const totalTelas = mapa.reduce((n, f) => n + f.rotas.length, 0)

  // ajuste solto com desfazer: guarda o que mudou e volta se tocar em Desfazer
  const ajustar = (msg: string, patch: Partial<Settings>) => {
    const antes: Partial<Settings> = {}
    for (const k of Object.keys(patch)) antes[k] = s[k]
    update((d) => {
      Object.assign(d.settings, patch)
    })
    toast(msg, {
      undo: () =>
        update((d) => {
          Object.assign(d.settings, antes)
        }),
    })
  }

  const escolherTema = (t: Tema) => {
    const def = TEMAS.find((x) => x.id === t)
    // escolher aqui mostra o tema na hora: desliga o claro automático e o "Claro de dia"
    ajustar(`Tema ${def?.nome ?? t} aplicado`, { tema: t, paleta: def?.paleta ?? s.paleta, claroEscuro: 'escuro', claroDeDia: false })
  }

  const escolherMomento = (id: MomentId) => {
    const m = MOMENTS.find((x) => x.id === id)
    update((d) => {
      applyMoment(d, id)
    })
    toast(`Momento: ${m?.titulo ?? id}`, m?.rota ? { action: { label: 'Ver no app', onClick: () => router.push(m.rota) } } : undefined)
  }

  const trocarPremium = () => {
    const liga = !premium
    update((d) => {
      setPremium(d, liga)
    })
    toast(liga ? 'Premium ligado (simulado, sem pagar nada)' : 'Premium desligado')
  }

  const trocarPersona = (id: PersonaId, nome: string) => {
    if (id === db.persona) return
    setPersona(id)
    toast(`Agora o celular é de: ${nome}`)
  }

  return (
    <Screen nav={false} padTop={28} label="Painel da demonstração">
      <TopBar label="Só pro time · não existe no app" title="Painel da demonstração" back={R.inicio} backLabel="Voltar pro Início" titleStyle={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }} />
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Troque quem está com o celular, o momento da história e o visual. O mapa lá embaixo abre qualquer tela.
      </p>

      {/* a conta deste aparelho: sair ou trocar */}
      <section className="c-card" aria-labelledby="demo-conta" style={{ gap: 10 }}>
        <div className="c-row" style={{ gap: 12 }}>
          <span className="c-lico a" aria-hidden="true">
            <Icon name={conta ? 'perfil' : 'olho'} size={20} />
          </span>
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-lbl" id="demo-conta">
              Conta neste aparelho
            </span>
            <span className="c-b">{conta ? `${sessao?.nome ?? nomeCurto(pessoaDaConta)} · usuário ${conta}` : 'Visitante · só olhar'}</span>
            <span className="c-xs c-mute">{conta
                ? sessao?.token
                  ? 'Salva no banco: abre igual em qualquer aparelho'
                  : sessao?.offline
                    ? 'O banco não respondeu na entrada: o que você mudar fica guardado aqui e sobe quando ele voltar (ou ao sair e entrar de novo)'
                    : 'Salva neste aparelho'
                : 'O mundo do Yuri, salvo só neste aparelho'}</span>
          </div>
        </div>
        <div className="c-g2" style={{ gap: 8 }}>
          <button
            type="button"
            className="c-btn sec sm in"
            onClick={async () => {
              await sair()
              router.replace('/acesso?volta=%2Fdemo')
            }}
          >
            Trocar de conta
          </button>
          <button
            type="button"
            className="c-btn ln sm in"
            onClick={async () => {
              await sair()
              router.replace('/acesso')
            }}
          >
            Sair
          </button>
        </div>
      </section>

      {/* quem você é agora */}
      <section className="c-card hi" aria-labelledby="demo-quem">
        <div className="c-row" style={{ gap: 14 }}>
          {me && <Avatar person={me} size="l" ring="eu" decorative />}
          <div className="c-col c-f1" style={{ gap: 3 }}>
            <span className="c-lbl" id="demo-quem">
              Você agora
            </span>
            <span className="c-d c-h2">{nomeCurto(me) || 'Yuri'}</span>
            <span className="c-xs c-mute">{PERSONAS.find((p) => p.id === db.persona)?.sobre}</span>
          </div>
        </div>
        <div className="c-g2" style={{ gap: 8 }}>
          <div className="c-stat">
            <span>Momento</span>
            <strong className="c-sm c-b">{momento?.titulo ?? 'Começo do app'}</strong>
          </div>
          <div className="c-stat">
            <span>Relógio da simulação</span>
            <strong className="c-sm c-b">
              {fmtDiaLongo(now(db)).split(',')[0]}, {fmtHora(now(db))}
            </strong>
          </div>
          <div className="c-stat">
            <span>Premium</span>
            <strong className={premium ? 'c-sm c-b c-ta' : 'c-sm c-b'}>{premium ? 'Ligado' : 'Desligado'}</strong>
          </div>
          <div className="c-stat">
            <span>Visual</span>
            <strong className="c-sm c-b">
              {nomeTema} · {nomePaleta} · {MODOS.find((m) => m.id === s.modoJogo)?.nome}
            </strong>
          </div>
        </div>
      </section>

      {/* persona */}
      <div className="c-sec">
        <h2 className="c-st">Quem está com o celular</h2>
      </div>
      <div className="c-g2" role="radiogroup" aria-label="Quem está com o celular" style={{ gap: 8 }}>
        {PERSONAS.map((p) => {
          const on = db.persona === p.id
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={on}
              className={on ? 'c-opt col on' : 'c-opt col'}
              style={{ minHeight: 132, padding: '12px 8px', gap: 6 }}
              onClick={() => trocarPersona(p.id, nomePersona(p))}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={on ? 'c-av m me' : 'c-av m'} src={rostos[p.id]?.foto || p.foto} alt="" />
              <span>{nomePersona(p)}</span>
              <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
                {p.sobre}
              </span>
            </button>
          )
        })}
      </div>

      {/* momento */}
      <div className="c-sec">
        <h2 className="c-st">Momento da história</h2>
        <span className="c-xs c-mute">a história {doNome(pessoaDaConta) || 'do Yuri'}</span>
      </div>
      <div className="c-list" role="radiogroup" aria-label="Momento da história">
        {MOMENTS.map((m, i) => {
          const on = momento?.id === m.id
          return (
            <button key={m.id} type="button" role="radio" aria-checked={on} className="c-li" onClick={() => escolherMomento(m.id)} style={{ alignItems: 'flex-start', paddingTop: 12, paddingBottom: 12 }}>
              <span className={on ? 'c-lico a' : 'c-lico'} aria-hidden="true">
                <span className="c-num" style={{ fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>
                  {i + 1}
                </span>
              </span>
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-b">{m.titulo}</span>
                <span className="c-xs c-tsel c-b">{m.quando}</span>
                <span className="c-xs c-mute">{m.descricao}</span>
              </span>
              <span className={on ? 'c-ck on' : 'c-ck'} aria-hidden="true" style={{ marginTop: 9 }}>
                <Icon name="check" size={13} strokeWidth={3.4} />
              </span>
            </button>
          )
        })}
      </div>

      {/* premium */}
      <section className="c-card" aria-label="Premium simulado" style={{ gap: 6 }}>
        <div className="c-row" style={{ gap: 12 }}>
          <span className="c-lico a" aria-hidden="true">
            <Icon name="coroa" size={20} />
          </span>
          <div className="c-col c-f1">
            <span className="c-b" id="demo-premium">
              Premium
            </span>
            <span className="c-xs c-mute">{premium ? 'Ligado: trilha Premium liberada' : 'Desligado: só a trilha grátis'}</span>
          </div>
          <button type="button" className={premium ? 'c-sw on' : 'c-sw'} aria-pressed={premium} aria-labelledby="demo-premium" onClick={trocarPremium} />
        </div>
        <p className="c-xs c-mute">Liga e desliga na hora, sem pagar nada. Ligar no meio da temporada libera os prêmios Premium dos níveis já alcançados.</p>
      </section>

      {/* visual */}
      <div className="c-sec">
        <h2 className="c-st">Visual</h2>
        <Link className="c-lk" href={R.personalizar}>
          Personalizar de verdade
        </Link>
      </div>
      <section className="c-card" aria-label="Tema, paleta e modo de jogo" style={{ gap: 10 }}>
        <span className="c-lbl" id="demo-tema">
          Tema
        </span>
        <div className="c-row c-wrap" role="radiogroup" aria-labelledby="demo-tema" style={{ gap: 6 }}>
          {TEMAS.map((t) => {
            const on = temaAgora === t.id
            return (
              <button key={t.id} type="button" role="radio" aria-checked={on} className={on ? 'c-chip on' : 'c-chip'} onClick={() => escolherTema(t.id)}>
                {t.nome}
              </button>
            )
          })}
        </div>

        <span className="c-lbl" id="demo-paleta" style={lbl}>
          Paleta
        </span>
        <div className="c-row c-wrap" role="radiogroup" aria-labelledby="demo-paleta" style={{ gap: 4 }}>
          {PALETAS.filter((p) => p.id !== 'livre').map((p) => {
            const on = s.paleta === p.id
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={p.nome}
                title={p.nome}
                className={`c-color a-${p.id}${p.id === 'laranja' ? ' duo' : ''}${on ? ' on' : ''}`}
                onClick={() => ajustar(`Paleta ${p.nome} aplicada`, { paleta: p.id as Paleta })}
              >
                {on && <Icon name="check" size={16} strokeWidth={3.2} />}
              </button>
            )
          })}
          <label className="c-pick" title="Sua cor" style={s.paleta === 'livre' ? { boxShadow: '0 0 0 2px var(--c-text)' } : undefined}>
            <span className="tb3-sr">Sua cor: escolher outra cor</span>
            <input
              type="color"
              value={/^#[0-9a-f]{6}$/i.test(s.corLivre) ? s.corLivre : '#7C5CFF'}
              onChange={(e) => update((d) => {
                d.settings.paleta = 'livre'
                d.settings.corLivre = e.target.value
              })}
              style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
            />
            <Icon name="lapis" size={18} />
          </label>
        </div>

        <span className="c-lbl" id="demo-modo" style={lbl}>
          Modo de jogo
        </span>
        <div className="c-seg" role="radiogroup" aria-labelledby="demo-modo">
          {MODOS.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={s.modoJogo === m.id} className={s.modoJogo === m.id ? 'on' : undefined} onClick={() => ajustar(`Modo ${m.nome}`, { modoJogo: m.id })}>
              {m.nome}
            </button>
          ))}
        </div>

        <span className="c-lbl" id="demo-texto" style={lbl}>
          Texto e densidade
        </span>
        <div className="c-seg" role="radiogroup" aria-labelledby="demo-texto">
          {(
            [
              ['normal', 'Padrão'],
              ['g', 'Grande'],
              ['xg', 'Maior'],
            ] as const
          ).map(([v, n]) => (
            <button key={v} type="button" role="radio" aria-checked={s.texto === v} className={s.texto === v ? 'on' : undefined} onClick={() => ajustar(`Texto ${n.toLowerCase()}`, { texto: v })}>
              {n}
            </button>
          ))}
        </div>
        <div className="c-seg" role="radiogroup" aria-label="Densidade">
          {(
            [
              ['normal', 'Confortável'],
              ['compacto', 'Compacto'],
            ] as const
          ).map(([v, n]) => (
            <button key={v} type="button" role="radio" aria-checked={s.densidade === v} className={s.densidade === v ? 'on' : undefined} onClick={() => ajustar(`Densidade ${n.toLowerCase()}`, { densidade: v })}>
              {n}
            </button>
          ))}
        </div>

        <span className="c-lbl" id="demo-claro" style={lbl}>
          Claro ou escuro
        </span>
        <div className="c-seg" role="radiogroup" aria-labelledby="demo-claro">
          {(
            [
              ['escuro', 'Tema escolhido'],
              ['claro', 'Claro'],
              ['auto', 'Segue o celular'],
            ] as const
          ).map(([v, n]) => (
            <button key={v} type="button" role="radio" aria-checked={s.claroEscuro === v} className={s.claroEscuro === v ? 'on' : undefined} onClick={() => ajustar(n, { claroEscuro: v })} style={{ padding: '0 6px' }}>
              {n}
            </button>
          ))}
        </div>
      </section>

      <button
        type="button"
        className="c-btn ln in"
        style={{ gap: 8 }}
        onClick={() => {
          reset()
          toast('Demonstração reiniciada')
        }}
      >
        <Icon name="voltar-padrao" size={18} />
        Reiniciar a demonstração
      </button>
      <p className="c-xs c-mute" style={{ marginTop: -6, textAlign: 'center' }}>
        Volta tudo ao começo de quem está com o celular: treinos, passe, figurinhas e visual.
      </p>

      {/* mapa do app */}
      <div className="c-sec" style={{ marginTop: 8 }}>
        <h2 className="c-st">Mapa do app</h2>
        <span className="c-xs c-mute">{totalTelas} telas</span>
      </div>
      {mapa.map((f) => (
        <section key={f.id} aria-labelledby={`fluxo-${f.id}`} className="c-col" style={{ gap: 6 }}>
          <h3 className="c-lbl c-row" id={`fluxo-${f.id}`} style={{ gap: 6 }}>
            <Icon name={f.icone} size={14} strokeWidth={2.4} />
            {f.nome}
          </h3>
          <nav className="c-list" aria-label={f.nome}>
            {f.rotas.map((r) => (
              <Link key={r.href + r.nome} className="c-li" href={r.href} style={{ minHeight: 52 }}>
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span className="c-b">{r.nome}</span>
                  <span className="c-xs c-mute" style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', overflowWrap: 'anywhere' }}>
                    {r.href}
                  </span>
                </span>
                <Icon name="seta-dir" size={18} className="c-chev" />
              </Link>
            ))}
          </nav>
        </section>
      ))}
      <Link className="c-btn sec in" href="/demo/componentes" style={{ gap: 8, marginTop: 4 }}>
        <Icon name="figurinha" size={18} />
        Vitrine dos componentes
      </Link>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: 4 }}>
        Atalho escondido: 5 toques no cabeçalho de qualquer tela, ou toque longo na marca TB3, abrem este painel.
      </p>
    </Screen>
  )
}
