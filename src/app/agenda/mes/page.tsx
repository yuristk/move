'use client'
// Agenda do mês (tela auxiliar do CAgenda, no mesmo estilo): o calendário com os treinos do grupo,
// os seus, os encontros TB3 de domingo e as aulas abertas; o dia escolhido com Eu vou / Não dá
// (treino do grupo: economia rsvp; evento: inscrição) e o lembrete de cada item.
// ?dia=AAAA-MM-DD abre o mês e o dia.
import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Avatar, Icon, Screen, ScreenSkeleton, TopBar, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP, addDias, diaBR, diaSemana, horaCurta, mesDe, ms, MESES, DIAS_CURTOS } from '@/lib/economy'
import { R } from '@/lib/routes'
import { DIAS_LONGOS, artigoGrupo, diaMes, nomeDiaRel, quemVai } from '@/app/grupos/_lib/grupos'
import { useRsvp } from '@/app/grupos/_components/useRsvp'
import { Emblema } from '@/app/grupos/_components/ui'
import { dobroNoDia, itensDoDia, marcasDoDia, proximosItens, type ItemAgenda } from '../_lib/agenda'
import { lembreteSalvo, salvarLembrete, tirarLembrete, ultimoLembrete } from '../_lib/lembrete'
import { gEu } from '@/lib/pessoa'

export default function AgendaMesPage() {
  return (
    <Suspense fallback={<ScreenSkeleton padTop={32} header="interna" />}>
      <AgendaMes />
    </Suspense>
  )
}

function AgendaMes() {
  const { db, ready } = useDB()
  const busca = useSearchParams()
  const hj = S.hoje(db)
  const pedido = busca?.get('dia')
  const [dia, setDia] = useState(pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido) ? pedido : hj)
  const [mes, setMes] = useState(dia.slice(0, 7))
  useEffect(() => {
    if (pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido)) {
      setDia(pedido)
      setMes(pedido.slice(0, 7))
    } else {
      // o 1º render é o seed: depois de carregar, "hoje" pode ser outro dia (outro momento ou persona)
      setDia(hj)
      setMes(hj.slice(0, 7))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, ready, hj])

  const { de, ate } = mesDe(`${mes}-01`)
  const [ano, m] = mes.split('-').map(Number)
  const vazios = diaSemana(de) // domingo primeiro
  const total = Number(ate.slice(8))
  const itens = itensDoDia(db, dia)
  const dobro = dobroNoDia(db, dia)
  const proximos = proximosItens(db)
  const mudarMes = (k: number) => {
    const d = new Date(Date.UTC(ano, m - 1 + k, 1))
    const novo = d.toISOString().slice(0, 7)
    setMes(novo)
    setDia(novo === hj.slice(0, 7) ? hj : `${novo}-01`)
  }

  return (
    <Screen nav={db.settings.barra?.includes('agenda') ? 'agenda' : false} padTop={32}>
      <TopBar
        label="Agenda"
        title={`${MESES[m - 1].charAt(0).toUpperCase()}${MESES[m - 1].slice(1)}${ano !== Number(hj.slice(0, 4)) ? ` ${ano}` : ''}`}
        back={`${R.agenda}`}
        backLabel="Voltar pra Marcar treino"
        titleStyle={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}
        right={
          <div className="c-row" style={{ gap: 6 }}>
            <button type="button" className="c-icobtn sm" aria-label="Mês anterior" onClick={() => mudarMes(-1)}>
              <Icon name="voltar" size={20} />
            </button>
            <button type="button" className="c-icobtn sm" aria-label="Próximo mês" onClick={() => mudarMes(1)}>
              <Icon name="seta-dir" size={20} />
            </button>
          </div>
        }
      />

      {/* o mês: pontinho do grupo, de quando é sozinho e de evento TB3 */}
      <section className="c-card" aria-label={`Calendário de ${MESES[m - 1]}`} style={{ gap: 8, padding: '12px 12px 14px' }}>
        <div className="c-g7" aria-hidden="true" style={{ gap: 4 }}>
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((l, i) => (
            <span key={i} className="c-lbl" style={{ textAlign: 'center' }}>
              {l}
            </span>
          ))}
        </div>
        <div className="c-g7" role="grid" aria-label="Dias do mês" style={{ gap: 4 }}>
          {Array.from({ length: vazios }, (_, i) => (
            <span key={`v${i}`} aria-hidden="true" />
          ))}
          {Array.from({ length: total }, (_, i) => {
            const d = `${mes}-${String(i + 1).padStart(2, '0')}`
            const mk = marcasDoDia(db, d)
            const on = d === dia
            const ehHoje = d === hj
            const passado = d < hj
            const desc = [mk.grupo && 'treino do grupo', mk.sozinho && `treino ${gEu(db, 'sozinho', 'sozinha')}`, mk.evento && 'evento TB3', mk.dobro && 'fim de semana em dobro'].filter(Boolean).join(', ')
            return (
              <button
                key={d}
                type="button"
                role="gridcell"
                aria-selected={on}
                aria-label={`${ehHoje ? 'Hoje, ' : ''}${DIAS_LONGOS[diaSemana(d)]}, ${i + 1}${desc ? `: ${desc}` : ''}`}
                onClick={() => setDia(d)}
                className={`c-opt${on ? ' on' : ''}`}
                style={{ minHeight: 46, padding: '4px 0 10px', borderRadius: 12, position: 'relative', flexDirection: 'column', gap: 0, opacity: passado && !on ? 0.55 : 1, ...(ehHoje && !on ? { borderColor: 'var(--c-text)' } : null), ...(mk.dobro && !on ? { background: 'var(--c-acc-soft)' } : null) }}
              >
                <span className="c-num" style={{ fontSize: 'calc(19px * var(--c-dz) * var(--c-fs))' }}>
                  {i + 1}
                </span>
                <span aria-hidden="true" style={{ position: 'absolute', bottom: 4, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 2 }}>
                  {mk.grupo && <i className="c-dot" style={{ width: 6, height: 6 }} />}
                  {mk.sozinho && <i className="c-dot s" style={{ width: 6, height: 6 }} />}
                  {mk.evento && <i className="c-dot" style={{ width: 6, height: 6, background: 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--c-text)' }} />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="c-legend c-wrap" style={{ rowGap: 4 }}>
          <span>
            <i className="c-dot" />
            grupo
          </span>
          <span>
            <i className="c-dot s" />
            {gEu(db, 'sozinho', 'sozinha')}
          </span>
          <span>
            <i className="c-dot" style={{ background: 'transparent', boxShadow: 'inset 0 0 0 2px var(--c-text)' }} />
            evento TB3
          </span>
          <span>
            <i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--c-acc-soft)' }} />
            em dobro
          </span>
        </div>
      </section>

      {/* o dia escolhido */}
      <div className="c-sec">
        <h2 className="c-st">
          {nomeDiaRel(db, dia)}, {diaMes(dia)}
        </h2>
        {dia >= hj && (
          <Link className="c-lk" href={`${R.agenda}?dia=${dia}`}>
            <Icon name="mais" size={15} strokeWidth={2.4} />
            Marcar treino
          </Link>
        )}
      </div>
      {dobro && (
        <section className="c-card" aria-label={dobro.titulo} style={{ gap: 4, borderColor: 'var(--c-acc-line)' }}>
          <span className="c-lbl" style={{ color: 'var(--c-acc-t)' }}>
            {dobro.titulo}
          </span>
          <p className="c-sm">{dobro.descricao}</p>
        </section>
      )}
      {itens.length === 0 ? (
        <section className="c-card" style={{ gap: 6 }}>
          <p className="c-b">Nada marcado nesse dia</p>
          <p className="c-sm c-mute">{dia >= hj ? 'Marca um treino e chama a turma. Quem vai fica sabendo na hora.' : 'Esse dia já passou.'}</p>
          {dia >= hj && (
            <Link className="c-btn sec sm in" href={`${R.agenda}?dia=${dia}`} style={{ alignSelf: 'flex-start' }}>
              Marcar treino nesse dia
            </Link>
          )}
        </section>
      ) : (
        itens.map((it) => <ItemCard key={it.id} it={it} />)
      )}

      {/* o que vem por aí */}
      {proximos.length > 0 && (
        <>
          <div className="c-sec" style={{ marginTop: 4 }}>
            <h2 className="c-st">Próximos</h2>
            <span className="c-xs c-mute">treinos, encontros e aulas</span>
          </div>
          <div className="c-list">
            {proximos.map((it) => {
              const d = diaBR(it.inicio)
              return (
                <button
                  key={it.id}
                  type="button"
                  className="c-li"
                  onClick={() => {
                    setDia(d)
                    setMes(d.slice(0, 7))
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                    document.querySelector('.app-root')?.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', font: 'inherit', textAlign: 'left', cursor: 'pointer', color: 'var(--c-text)' }}
                >
                  <span className="c-col c-ctr" aria-hidden="true" style={{ width: 46, flex: 'none', gap: 0 }}>
                    <span className="c-lbl">{DIAS_CURTOS[diaSemana(d)]}</span>
                    <span className="c-num" style={{ fontSize: 'calc(22px * var(--c-dz) * var(--c-fs))' }}>
                      {Number(d.slice(8))}
                    </span>
                  </span>
                  <span className="c-col c-f1" style={{ gap: 1, minWidth: 0 }}>
                    <span className="c-b">{it.titulo}</span>
                    <span className="c-xs c-mute">
                      {horaCurta(it.inicio)} · {it.grupo ? it.grupo.nome : it.local}
                    </span>
                  </span>
                  {it.meu === 'vou' ? <span className="c-tag sel">Vou</span> : it.meu === 'nao' ? <span className="c-tag">Não vou</span> : it.tipo === 'sessao' ? <span className="c-tag a">Responder</span> : <span className="c-tag">{it.event?.tipo === 'encontro' ? 'Encontro' : it.event?.tipo === 'roda' ? 'Online' : 'Aberta'}</span>}
                </button>
              )
            })}
          </div>
        </>
      )}
      <Link className="c-btn" href={`${R.agenda}?dia=${dia >= hj ? dia : addDias(hj, 1)}`} style={{ marginTop: 4, gap: 8 }}>
        <Icon name="mais" size={20} strokeWidth={2.4} />
        Marcar treino
      </Link>
    </Screen>
  )
}

/** Um treino ou evento do dia, com Eu vou / Não dá e o lembrete. */
function ItemCard({ it }: { it: ItemAgenda }) {
  const { db, update } = useDB()
  const toast = useToast()
  const responder = useRsvp()
  const { completo } = useModoJogo()
  const passou = ms(it.fim) < ms(db.clock)
  const lemb = lembreteSalvo(db, it.id)
  const lembrar = !!lemb?.ligado
  const e = it.event
  const s = it.session
  const vao = s
    ? quemVai(db, s.id).map((p) => p.id)
    : e
      ? // quem está com o celular não aparece na lista de quem vai (na conta do Roger e da Ana, eles são anfitriões)
        [...e.anfitrioes.filter((id) => id !== db.meId), ...e.inscritosIds.filter((id) => !e.anfitrioes.includes(id) && id !== db.meId)]
      : []
  const amigosVao = vao.filter((id) => S.pessoa(db, id)?.amigo || e?.anfitrioes.includes(id))

  function responderEvento(vou: boolean) {
    if (!e) return
    const antes = { inscritos: [...e.inscritosIds], nao: [...((db.settings.eventosNaoVou as string[] | undefined) ?? [])] }
    update((d) => {
      const ev = d.events.find((x) => x.id === e.id)
      if (!ev) return
      const nao = ((d.settings.eventosNaoVou as string[] | undefined) ?? []).filter((x) => x !== e.id)
      if (vou) {
        if (!ev.inscritosIds.includes(d.meId)) ev.inscritosIds.push(d.meId)
        d.settings.eventosNaoVou = nao
      } else {
        ev.inscritosIds = ev.inscritosIds.filter((x) => x !== d.meId)
        d.settings.eventosNaoVou = [...nao, e.id]
      }
    })
    toast(vou ? (e.tipo === 'encontro' && completo ? <>Você vai no {e.titulo}. No dia, o check-in vale <b className="c-ta">+{e.xp} XP</b>.</> : <>Presença confirmada: {e.titulo}</>) : <>Tudo certo, fica pra próxima.</>, {
      undo: () =>
        update((d) => {
          const ev = d.events.find((x) => x.id === e.id)
          if (ev) ev.inscritosIds = antes.inscritos
          d.settings.eventosNaoVou = antes.nao
        }),
    })
  }

  function alternarLembrete() {
    if (lembrar) {
      update((d) => tirarLembrete(d, it.id))
      toast('Lembrete desligado')
      return
    }
    const l = { ...ultimoLembrete(db), ligado: true }
    update((d) =>
      salvarLembrete(d, it.id, l, {
        titulo: it.titulo,
        inicio: it.inicio,
        href: it.grupo ? R.grupo(it.grupo.id) : `${R.agenda}/mes?dia=${diaBR(it.inicio)}`,
        texto: it.local,
        ...(s ? { sessionId: s.id } : {}),
        ...(e ? { eventId: e.id, tipo: e.tipo === 'encontro' ? 'encontro' : 'sessao' } : {}),
      }),
    )
    toast(<>Lembrete ligado: {l.quando.map((q) => (q === 'vespera' ? 'na véspera às 20h' : q === '2h' ? '2 horas antes' : q === '1h' ? '1 hora antes' : '30 min antes')).join(' e ')}</>)
  }

  const tipoTag = e ? (e.tipo === 'encontro' ? 'Encontro TB3' : e.tipo === 'aula-aberta' ? 'Aula aberta' : e.tipo === 'roda' ? 'Roda de conversa' : 'Aulão') : it.grupo ? it.grupo.nome : it.sozinho ? gEu(db, 'Sozinho', 'Sozinha') : 'Com amigos'
  return (
    <section className={`c-card${it.meu === 'vou' && !passou ? ' hi' : ''}`} aria-label={`${it.titulo}, ${horaCurta(it.inicio)}`} style={{ gap: 10 }}>
      <div className="c-row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <div className="c-col c-ctr" style={{ width: 56, minHeight: 50, flex: 'none', justifyContent: 'center', gap: 2, borderRadius: 14, background: e ? 'var(--c-acc-soft)' : it.sozinho ? 'var(--c-solo-soft)' : 'var(--c-grp-soft)', padding: '6px 0' }}>
          <span className={e ? 'c-ta' : it.sozinho ? 'c-ts' : 'c-tg'} style={{ font: '700 calc(11px * var(--c-fs))/1 var(--c-font)', letterSpacing: 1 }}>
            {['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'][diaSemana(diaBR(it.inicio))]}
          </span>
          <span className={`c-num ${e ? 'c-ta' : it.sozinho ? 'c-ts' : 'c-tg'}`} style={{ fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>
            {horaCurta(it.inicio)}
          </span>
        </div>
        <div className="c-col c-f1" style={{ gap: 3, minWidth: 0 }}>
          <span className="c-row" style={{ gap: 6 }}>
            {it.grupo && <Emblema g={it.grupo} size={18} icon={11} radius={5} border={false} label={false} />}
            <span className="c-lbl">{tipoTag}</span>
          </span>
          <span className="c-b c-lg">{it.titulo}</span>
          <span className="c-xs c-mute">
            {it.local}
            {e?.cidade && e.cidade !== 'online' && !it.local.includes(e.cidade) ? ` · ${e.cidade}` : ''}
          </span>
          {e?.responsavel && <span className="c-xs c-mute">Conduz: {e.responsavel.nome} ({e.responsavel.cref})</span>}
          {e && e.anfitrioes.length > 0 && <span className="c-xs c-mute">{S.juntarNomes(db, e.anfitrioes, false)} recebem a turma</span>}
        </div>
        <button type="button" className="c-icobtn sm" aria-pressed={lembrar} aria-label={lembrar ? `Lembrete ligado pra ${it.titulo}. Toque pra desligar` : `Me lembrar: ${it.titulo}`} onClick={alternarLembrete} disabled={passou} style={lembrar ? { background: 'var(--c-sel-soft)', borderColor: 'var(--c-sel)', color: 'var(--c-sel-t)' } : { background: 'transparent' }}>
          <Icon name="sino" size={20} />
        </button>
      </div>
      {amigosVao.length > 0 && (
        <div className="c-row c-xs c-mute" style={{ gap: 8 }}>
          <span className="c-stk">
            {amigosVao.slice(0, 4).map((id) => (
              <Avatar key={id} person={id} size="xs" ring="grupo" decorative />
            ))}
          </span>
          <span>
            {S.juntarNomes(db, amigosVao.slice(0, 3), false)}
            {amigosVao.length > 3 ? ` e mais ${amigosVao.length - 3}` : ''} {amigosVao.length === 1 ? 'vai' : 'vão'}
            {e?.vagas ? ` · ${Math.max(0, e.vagas - e.inscritosIds.length)} vagas` : ''}
          </span>
        </div>
      )}
      {e && e.descricao && <p className="c-xs c-mute">{e.descricao}</p>}
      {passou || it.feito ? (
        <span className="c-tag" style={{ alignSelf: 'flex-start' }}>
          {it.feito ? (e ? 'Check-in feito' : 'Treino feito') : 'Já passou'}
        </span>
      ) : (
        <div className="c-row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {it.meu === 'vou' ? (
            <>
              <span className="c-conf" role="status">
                <i>
                  <Icon name="check" size={15} strokeWidth={3.2} />
                </i>
                {s && s.criadorId === db.meId ? 'Você marcou' : 'Confirmado'}
              </span>
              {s ? (
                <Link className="c-lk" href={`${R.agenda}?sessao=${s.id}`} style={{ minWidth: 44, justifyContent: 'center' }} aria-label={`Mudar presença em ${it.titulo}`}>
                  Mudar
                </Link>
              ) : (
                <button type="button" className="c-lk" onClick={() => responderEvento(false)} style={{ background: 'none', border: 0, padding: '0 6px', cursor: 'pointer' }} aria-label={`Mudar: não vou em ${it.titulo}`}>
                  Não vou mais
                </button>
              )}
            </>
          ) : (
            <>
              <button type="button" className="c-btn sec sm in" aria-pressed={false} onClick={() => (s ? responder(s.id, 'vou') : responderEvento(true))} style={{ gap: 8 }} aria-label={`Eu vou: ${it.titulo}`}>
                <Icon name="check" size={18} strokeWidth={2.6} />
                Eu vou
              </button>
              <button type="button" className={`c-btn sm in ${it.meu === 'nao' ? 'ln' : 'sec'}`} aria-pressed={it.meu === 'nao'} onClick={() => (s ? responder(s.id, 'nao') : responderEvento(false))} style={{ gap: 8 }} aria-label={`Não dá: ${it.titulo}`}>
                <Icon name="fechar" size={18} strokeWidth={2.4} />
                Não dá
              </button>
              {completo && s?.grupoId && !db.sessionParticipants.find((p) => p.sessionId === s.id && p.personId === db.meId)?.xpEuVou && <span className="c-xptag" style={{ alignSelf: 'center' }}>+{XP.euVou} XP</span>}
            </>
          )}
        </div>
      )}
      {it.grupo && (
        <Link className="c-lk" href={R.grupo(it.grupo.id)} style={{ alignSelf: 'flex-start', minHeight: 32 }}>
          Ver {artigoGrupo(it.grupo)} {it.grupo.nome}
          <Icon name="seta-dir" size={14} />
        </Link>
      )}
    </section>
  )
}
