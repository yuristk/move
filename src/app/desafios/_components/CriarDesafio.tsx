'use client'
// Criar um desafio pro grupo: tipo, meta, duração, quem participa e a arte do selo do mural.
// Sem XP: o +80 é só do desafio da semana, com a meta do app (economia createChallenge).
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Avatar, Icon, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP, addDias, createChallenge, diaSemana, iso, postToWall, segundaDe } from '@/lib/economy'
import type { Challenge, Group } from '@/lib/types'
import { diaMes, doGrupo, type SeloArte } from '@/app/grupos/_lib/grupos'
import { SeloIcone } from '@/app/grupos/_components/ui'

type Tipo = Challenge['tipo']
const TIPOS: { id: Tipo; nome: string; icone: ReactNode }[] = [
  {
    id: 'treinos-semana',
    nome: 'Treinos na semana',
    icone: (
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="5" width="16" height="15" rx="3" />
        <path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4" />
      </svg>
    ),
  },
  {
    id: 'minutos',
    nome: 'Minutos somados',
    icone: (
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l3 2M10 2h4" />
      </svg>
    ),
  },
  {
    id: 'km',
    nome: 'Km somados',
    icone: (
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h2M18 9v6a4 4 0 0 1-4 4h-2" />
      </svg>
    ),
  },
  {
    id: 'dias-sem-faltar',
    nome: 'Dias sem faltar',
    icone: (
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3c1 3.5 4.5 5.5 4.5 10a4.5 4.5 0 0 1-9 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3.5-.8-5.5.5-9z" />
      </svg>
    ),
  },
]
const META: Record<Tipo, { def: number; passo: number; min: number; max: number; un: string; unLongo: string }> = {
  'treinos-semana': { def: 4, passo: 1, min: 2, max: 7, un: 'treinos', unLongo: 'treinos' },
  minutos: { def: 600, passo: 30, min: 60, max: 3000, un: 'min', unLongo: 'minutos' },
  km: { def: 50, passo: 5, min: 5, max: 500, un: 'km', unLongo: 'km' },
  'dias-sem-faltar': { def: 5, passo: 1, min: 2, max: 30, un: 'dias', unLongo: 'dias' },
}
const ARTES: { id: SeloArte; nome: string; cls: string }[] = [
  { id: 'relogio', nome: 'Relógio', cls: 'g' },
  { id: 'chama', nome: 'Chama', cls: '' },
  { id: 'tenis', nome: 'Tênis na rua', cls: 's' },
  { id: 'trofeu', nome: 'Troféu', cls: 'a' },
]
const ARTE_PADRAO: Record<Tipo, SeloArte> = { 'treinos-semana': 'trofeu', minutos: 'relogio', km: 'tenis', 'dias-sem-faltar': 'chama' }

export function CriarDesafio({ g, onCriado }: { g: Group; onCriado: (id: string) => void }) {
  const { db, update, ready } = useDB()
  const toast = useToast()
  const { zen, completo } = useModoJogo()
  const membros = S.membros(db, g.id).filter((p) => p.id !== db.meId)
  const [tipo, setTipo] = useState<Tipo>('minutos')
  const [meta, setMeta] = useState(META.minutos.def)
  const [dias, setDias] = useState(14)
  // quem já vem marcado: o grupo e quem treina com você nos seus outros grupos (dá pra tirar)
  const padraoQuem = () => {
    const doGrupo = S.membros(db, g.id).filter((p) => p.id !== db.meId).map((p) => p.id)
    const outros = S.meusGrupos(db)
      .filter((x) => x.id !== g.id)
      .flatMap((x) => S.membros(db, x.id).map((p) => p.id))
      .filter((id) => id !== db.meId && !doGrupo.includes(id))
    return Array.from(new Set([...doGrupo, ...outros]))
  }
  const [quem, setQuem] = useState<string[]>(padraoQuem)
  const [arte, setArte] = useState<SeloArte>('relogio')
  const [arteMexida, setArteMexida] = useState(false)
  const [maisGente, setMaisGente] = useState(false)

  useEffect(() => {
    setQuem(padraoQuem())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.id, ready, db.meId])

  const m = META[tipo]
  // o desafio criado começa na segunda (como no desenho: criado no sábado, vale de 30 nov a 13 dez);
  // criado numa segunda, começa no mesmo dia
  const hj = S.hoje(db)
  const ini = diaSemana(hj) === 1 ? hj : addDias(segundaDe(hj), 7)
  const fim = addDias(ini, dias - 1)
  const total = quem.length + 1
  const soma = tipo === 'minutos' || tipo === 'km'
  const extras = quem.filter((id) => !membros.some((p) => p.id === id))
  const nomesQuem = S.juntarNomes(db, quem)
  const grupoTodo = membros.every((p) => quem.includes(p.id))
  const resumoQuem = grupoTodo && membros.length ? `${g.nome.split(' ')[0]}${extras.length ? ` + ${S.juntarNomes(db, extras)}` : ' inteiro'}` : quem.length ? `você e ${nomesQuem}` : 'só você'
  const amigosFora = db.people.filter((p) => p.amigo && p.id !== db.meId && !membros.some((x) => x.id === p.id))

  function escolherTipo(t: Tipo) {
    setTipo(t)
    setMeta(META[t].def)
    if (!arteMexida) setArte(ARTE_PADRAO[t])
  }
  function criar() {
    let id = ''
    const selo = `${meta} ${m.un}`
    update((d) => {
      const ch = createChallenge(d, { grupoId: g.id, tipo, meta, dias, participantes: quem, selo })
      id = ch.id
      ch.inicio = iso(ini, '00:00')
      ch.fim = iso(fim, '23:59')
      const artes = ((d.settings.selosArte as Record<string, string> | undefined) ?? {}) as Record<string, string>
      d.settings.selosArte = { ...artes, [ch.id]: arte }
      postToWall(d, g.id, `Desafio novo: ${ch.titulo}, de ${diaMes(ini)} a ${diaMes(fim)}. Bora?`)
    })
    toast(
      <>
        Desafio criado. {quem.length ? `${nomesQuem} ${quem.length === 1 ? 'recebe' : 'recebem'} o convite no grupo.` : 'Ficou só seu por enquanto.'}
      </>,
      {
        undo: () =>
          update((d) => {
            const i = d.challenges.findIndex((c) => c.id === id)
            if (i >= 0) d.challenges.splice(i, 1)
            const pi = d.posts.findIndex((p) => p.grupoId === g.id && p.tipo === 'recado' && p.autorId === d.meId && (p.texto ?? '').startsWith('Desafio novo:'))
            if (pi >= 0) d.posts.splice(pi, 1)
          }),
      },
    )
    onCriado(id)
  }

  return (
    <section className="c-card" aria-label="Novo desafio" style={{ gap: 12 }}>
      <div className="c-col" style={{ gap: 6 }}>
        <span className="c-lbl">Tipo</span>
        <div className="c-g4" role="radiogroup" aria-label="Tipo de desafio">
          {TIPOS.map((t) => (
            <button key={t.id} type="button" className={`c-opt col${tipo === t.id ? ' on' : ''}`} role="radio" aria-checked={tipo === t.id} onClick={() => escolherTipo(t.id)} style={{ minHeight: 66, padding: '7px 2px', gap: 5, fontSize: 'calc(12px * var(--c-fs))' }}>
              {t.icone}
              {t.nome}
            </button>
          ))}
        </div>
        <p className="c-xs c-mute">Vale caminhada, corrida, academia e natação.</p>
      </div>

      <div className="c-col" style={{ gap: 0 }}>
        <div className="c-row" style={{ gap: 10, minHeight: 52, padding: '2px 0', borderBottom: 'var(--c-bw) solid var(--c-div)' }}>
          <div className="c-col c-f1">
            <span className="c-b">Meta</span>
            <span className="c-xs c-mute">{soma ? `soma ${total === 1 ? 'sua' : `dos ${total}`} · vale sozinho` : tipo === 'dias-sem-faltar' ? 'cada um, dias seguidos' : 'cada um · vale sozinho'}</span>
          </div>
          <div className="c-row" style={{ gap: 6, flex: 'none' }}>
            <button type="button" className="c-icobtn sm" aria-label={`Diminuir a meta em ${m.passo} ${m.unLongo}`} disabled={meta <= m.min} onClick={() => setMeta(Math.max(m.min, meta - m.passo))}>
              <Icon name="menos" size={18} strokeWidth={2.6} />
            </button>
            <span className="c-col c-ctr" style={{ gap: 0, minWidth: 48 }} aria-live="polite">
              <span className="c-num" style={{ fontSize: 'calc(26px * var(--c-dz) * var(--c-fs))' }}>
                {meta}
              </span>
              <span className="c-xs c-mute">{m.un}</span>
            </span>
            <button type="button" className="c-icobtn sm" aria-label={`Aumentar a meta em ${m.passo} ${m.unLongo}`} disabled={meta >= m.max} onClick={() => setMeta(Math.min(m.max, meta + m.passo))}>
              <Icon name="mais" size={18} strokeWidth={2.6} />
            </button>
          </div>
        </div>
        <div className="c-row" style={{ gap: 10, minHeight: 52, padding: '2px 0', borderBottom: 'var(--c-bw) solid var(--c-div)' }}>
          <div className="c-col c-f1">
            <span className="c-b">Duração</span>
            <span className="c-xs c-mute">
              {diaMes(ini).replace('º', '')} a {diaMes(fim).replace('º', '')}
            </span>
          </div>
          <div className="c-seg" role="radiogroup" aria-label="Duração" style={{ flex: 'none' }}>
            {[7, 14, 30].map((n) => (
              <button key={n} type="button" className={dias === n ? 'on' : undefined} role="radio" aria-checked={dias === n} onClick={() => setDias(n)} style={{ padding: '0 9px' }}>
                {n} dias
              </button>
            ))}
          </div>
        </div>
        <div className="c-row" style={{ gap: 10, minHeight: 52, padding: '2px 0' }}>
          <div className="c-col c-f1" style={{ minWidth: 0 }}>
            <span className="c-b">Quem</span>
            <span className="c-xs c-mute">{resumoQuem}</span>
          </div>
          {/* em tela estreita as fotos encostam umas nas outras (nunca quebram a linha) */}
          <div className="c-row" style={{ gap: 6, flex: 'none', flexWrap: 'nowrap', justifyContent: 'flex-end', ['--enc' as string]: 'clamp(-12px, calc(100vw - 390px), 0px)' } as CSSProperties}>
            <span style={{ position: 'relative', display: 'flex' }}>
              <Avatar person={db.meId} size={44} ring="eu" alt="Você, que cria, sempre participa" />
            </span>
            {[...membros.map((p) => p.id), ...extras].map((id) => {
              const p = S.pessoa(db, id)
              const on = quem.includes(id)
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  aria-label={on ? `${p?.nome} participa${extras.includes(id) ? ', convidada de fora do grupo' : ''}. Toque pra tirar` : `${p?.nome} não participa. Toque pra pôr`}
                  onClick={() => setQuem(on ? quem.filter((x) => x !== id) : [...quem, id])}
                  style={{ position: 'relative', width: 44, height: 44, flex: 'none', padding: 0, border: 0, background: 'none', borderRadius: '50%', cursor: 'pointer', opacity: on ? 1 : 0.45, marginLeft: 'var(--enc)' }}
                >
                  <Avatar person={id} size={44} ring="grupo" decorative />
                  <span className={`c-ck${on ? ' on' : ''}`} style={{ position: 'absolute', right: -4, bottom: -3, width: 19, height: 19, boxShadow: '0 0 0 2px var(--c-card)', background: on ? undefined : 'var(--c-card)' }}>
                    {on && (
                      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12l5 5 9-10" />
                      </svg>
                    )}
                  </span>
                </button>
              )
            })}
            <button type="button" className="c-icobtn sm" aria-label="Chamar mais gente" onClick={() => setMaisGente(true)} style={{ borderStyle: 'dashed', background: 'transparent', marginLeft: 'var(--enc)' }}>
              <Icon name="mais" size={18} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </div>

      {/* prêmio: o grupo escolhe a arte do selo do mural; XP de desafio é só o da semana (no Zen, sem prêmio) */}
      {!zen && (
      <div className="c-col" style={{ gap: 10, padding: 12, borderRadius: 14, background: 'var(--c-card2)' }}>
        <div className="c-row c-sb">
          <span className="c-lbl">Prêmio pro grupo</span>
          <span className="c-tag">Selo no mural</span>
        </div>
        <div className="c-row c-sb" role="radiogroup" aria-label="Arte do selo do mural" style={{ padding: '4px 6px' }}>
          {ARTES.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`c-fig sm flat${a.cls ? ` ${a.cls}` : ''}`}
              role="radio"
              aria-checked={arte === a.id}
              aria-label={`Selo ${a.nome}${arte === a.id ? ', escolhido' : ''}`}
              onClick={() => {
                setArte(a.id)
                setArteMexida(true)
              }}
              style={{ cursor: 'pointer', boxShadow: arte === a.id ? '0 0 0 3px var(--c-card2), 0 0 0 6px var(--c-sel)' : undefined }}
            >
              <SeloIcone arte={a.id} />
            </button>
          ))}
        </div>
        <p className="c-xs c-mute">{completo ? `Sem XP: o +${XP.desafio} é só do desafio da semana.` : 'Vale o selo no mural. A figurinha é só do desafio da semana.'}</p>
      </div>
      )}

      <button type="button" className="c-btn" onClick={criar}>
        Criar e chamar o grupo
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -4 }}>
        {quem.length ? `${nomesQuem} ${quem.length === 1 ? 'recebe' : 'recebem'} o convite no grupo.` : 'Toque nas fotos pra chamar alguém.'}
      </p>

      <Sheet open={maisGente} onClose={() => setMaisGente(false)} eyebrow={`Fora ${doGrupo(g)}`} title="Chamar mais gente">
        <p className="c-sm c-mute">Quem você chamar entra só nesse desafio, não no grupo.</p>
        <div className="c-list">
          {amigosFora.map((p) => {
            const on = quem.includes(p.id)
            return (
              <button key={p.id} type="button" className="c-li" aria-pressed={on} onClick={() => setQuem(on ? quem.filter((x) => x !== p.id) : [...quem, p.id])} style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', font: 'inherit', textAlign: 'left', cursor: 'pointer', color: 'var(--c-text)' }}>
                <Avatar person={p} size="md" decorative />
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span className="c-b">{p.nome}</span>
                  <span className="c-xs c-mute">{S.meusGrupos(db).find((x) => S.membros(db, x.id).some((m) => m.id === p.id))?.nome ?? `${p.bairro}, ${p.cidade}`}</span>
                </span>
                <span className={`c-ck${on ? ' on' : ''}`} aria-hidden="true">
                  {on && <Icon name="check" size={12} strokeWidth={4} />}
                </span>
              </button>
            )
          })}
        </div>
        <button type="button" className="c-btn" onClick={() => setMaisGente(false)}>
          Pronto
        </button>
      </Sheet>
    </section>
  )
}
