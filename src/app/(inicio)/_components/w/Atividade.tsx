'use client'
// Widget Atividade do grupo. No Completo vira o pódio de PRESENÇA (nunca velocidade); no Leve e no Zen,
// os últimos treinos do grupo com "Boa!" (0 XP) e "Mandou".
import Link from 'next/link'
import { AvatarStack, Icon, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { sendBoa } from '@/lib/economy'
import type { FeedItem } from '@/lib/selectors'
import type { Person } from '@/lib/types'
import { comArtigo, fraseTreino, grupoAgora, metaTreino, podioInicio } from '../../_lib/inicio'
import { wattr, type WProps } from './comum'

const pra = (x: Person) => (comArtigo(x).startsWith('a ') ? `pra ${x.nome}` : `pro ${x.nome}`)

export function Atividade(p: WProps) {
  const { completo } = useModoJogo()
  return completo ? <Podio {...p} /> : <GrupoAgora {...p} />
}

function Podio(p: WProps) {
  const { db } = useDB()
  const pd = podioInicio(db)
  const ordem = [pd.top[1], pd.top[0], pd.top[2]].filter(Boolean)
  const steps = ['p2', 'p1', 'p3']
  const pos = ['2º', '1º', '3º']
  const resto = pd.resto.slice(0, 3)

  if (p.size === 'P') {
    return (
      <Link {...wattr(p)} className="c-card c-w sm" href={R.atividades} aria-label={`Quem mais apareceu em ${pd.mes}: ${pd.top.map((l, i) => `${i + 1}º ${l.person.id === db.meId ? 'você' : l.person.nome}, ${l.treinos} treinos`).join('; ')}. Ver atividades`} style={{ gap: 8 }}>
        <span className="c-lbl">Quem mais apareceu</span>
        <div className="c-col" style={{ gap: 6 }}>
          {pd.top.map((l, i) => {
            const eu = l.person.id === db.meId
            return (
              <div key={l.person.id} className="c-row" style={{ gap: 8 }}>
                <span className="c-xs c-mute" style={{ width: 18 }}>
                  {i + 1}º
                </span>
                <img className={`c-av xs ${eu ? 'me' : 'g'}`} src={l.person.foto} alt="" />
                <span className={`c-sm c-b c-f1${eu ? ' c-ta' : ''}`}>{eu ? 'Você' : l.person.nome}</span>
                <span className="c-num" style={{ fontSize: 'calc(18px * var(--c-dz) * var(--c-fs))' }}>
                  {l.treinos}
                </span>
              </div>
            )
          })}
        </div>
        <span className="c-xs c-mute c-mta">treinos em {pd.mes}</span>
      </Link>
    )
  }

  return (
    <section {...wattr(p)} className="c-card c-w" aria-label={`Quem mais apareceu em ${pd.mes}`}>
      <div className="c-wh">
        <span className="c-lbl">Quem mais apareceu · {pd.mes}</span>
        <Link className="c-lk" href={R.atividades}>
          Atividades
        </Link>
      </div>
      <div className="c-pod" style={{ marginTop: 2 }}>
        {ordem.map((l, i) => {
          const eu = l.person.id === db.meId
          const k = pd.top.indexOf(l)
          return (
            <div key={l.person.id}>
              <div style={{ position: 'relative' }}>
                <img className={`c-av m ${eu ? 'me' : 'g'}`} src={l.person.foto} alt={eu ? `Você, ${l.person.nome}` : l.person.nome} style={k === 0 ? { width: 54, height: 54 } : undefined} />
                <span className="c-badge">{pos[i]}</span>
              </div>
              <span className={`c-sm c-b${eu ? ' c-ta' : ''}`}>{eu ? 'Você' : l.person.nome}</span>
              <div className={`c-step ${steps[i]}${eu ? ' me' : ''}`}>
                <b>{l.treinos}</b>
                <span>{l.treinos === 1 ? 'treino' : 'treinos'}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="c-col" style={{ gap: 2 }}>
        {pd.frase && <p className="c-b">{pd.frase}</p>}
        {resto.length > 0 && <p className="c-xs c-mute">Depois vêm {resto.map((l) => `${l.person.id === db.meId ? 'Você' : l.person.nome} ${l.treinos}`).join(' · ')}</p>}
      </div>
    </section>
  )
}

function GrupoAgora(p: WProps) {
  const { db, update } = useDB()
  const toast = useToast()
  const itens = grupoAgora(db, p.size === 'P' ? 1 : 2)
  const boa = (f: FeedItem) => {
    update((d) => {
      sendBoa(d, f.post.id)
    })
    toast(`Boa! mandado ${pra(f.autor)}`)
  }
  const linha = (f: FeedItem, pequeno: boolean) => {
    const a = f.activity
    const frase = a ? fraseTreino(f.autor.nome, a) : f.post.titulo ?? `${f.autor.nome} treinou`
    const meta = a ? metaTreino(db, a) : ''
    const outros = f.reacoes.pessoas
    const botao = f.reacoes.euMandei ? (
      <span className="c-react sent" role="status" aria-label={`Você já mandou boa ${pra(f.autor)}`}>
        <Icon name="check" size={15} strokeWidth={3.2} />
        Mandou
      </span>
    ) : (
      <button type="button" className="c-react" aria-pressed="false" aria-label={`Mandar boa ${pra(f.autor)}`} onClick={() => boa(f)}>
        <Icon name="chama" size={16} color="var(--c-fire)" />
        Boa!
      </button>
    )
    if (pequeno) {
      return (
        <div className="c-col" style={{ gap: 6 }}>
          <div className="c-row" style={{ gap: 8 }}>
            <img className="c-av s g" src={f.autor.foto} alt={f.autor.nome} />
            <span className="c-sm c-b c-f1">{frase}</span>
          </div>
          <span className="c-xs c-mute">{meta}</span>
          <div className="c-mta">{botao}</div>
        </div>
      )
    }
    return (
      <div className="c-row" style={{ gap: 12 }}>
        <img className="c-av m g" src={f.autor.foto} alt={f.autor.nome} />
        <div className="c-col c-f1" style={{ gap: 3 }}>
          <span className="c-b">{frase}</span>
          <span className="c-mute c-xs">{meta}</span>
          {f.reacoes.frase && (
            <span className="c-row c-mute c-xs" style={{ gap: 6 }}>
              <AvatarStack people={outros.slice(0, 3)} size="xs" />
              {f.reacoes.frase}
            </span>
          )}
        </div>
        {botao}
      </div>
    )
  }

  if (!itens.length) {
    return (
      <Link {...wattr(p)} className={`c-card c-w${p.size === 'P' ? ' sm' : ''}`} href={S.meusGrupos(db).length ? R.atividades : R.grupos} aria-label="Seu grupo agora: ainda sem treinos. Ver mais">
        <span className="c-lbl">Seu grupo agora</span>
        <span className="c-sm">Quando seu grupo treinar, aparece aqui pra mandar um Boa!</span>
        <span className="c-lk c-mta">{S.meusGrupos(db).length ? 'Ver atividades' : 'Ver grupos'}</span>
      </Link>
    )
  }

  if (p.size === 'P') {
    return (
      <section {...wattr(p)} className="c-card c-w sm" aria-label="Seu grupo agora" style={{ gap: 8 }}>
        <div className="c-wh">
          <span className="c-lbl">Seu grupo</span>
          <Link className="c-lk" href={R.atividades} aria-label="Ver todas as atividades">
            Ver
          </Link>
        </div>
        {linha(itens[0], true)}
      </section>
    )
  }

  return (
    <section {...wattr(p)} className="c-card c-w" aria-label="Seu grupo agora">
      <div className="c-wh">
        <span className="c-lbl">Seu grupo agora</span>
        <Link className="c-lk" href={R.atividades}>
          Ver tudo
        </Link>
      </div>
      {itens.map((f, i) => (
        <div key={f.post.id} className="c-col" style={{ gap: 12 }}>
          {i > 0 && <hr className="c-hr" />}
          {linha(f, false)}
        </div>
      ))}
    </section>
  )
}
