'use client'
// Widget Treinar junto: o treino de agora + quem do grupo já marcou status (nunca GPS),
// ou, depois do treino, o surpresa do grupo / o próximo marcado.
import Link from 'next/link'
import { AvatarStack, Icon, LiveDot, XPTag, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { XP, diaMesCurto, horaCurta } from '@/lib/economy'
import { ENTRAR_MODALIDADE, NOME_MODALIDADE, estadoTreinar, juntar, rotuloTrio } from '../../_lib/inicio'
import { quebra, quebraXL, useTextoGrande, wattr, type WProps } from './comum'
import { gEu } from '@/lib/pessoa'

const SOZINHO = `${R.aoVivo}?sozinho=1`

export function TreinarJunto(p: WProps) {
  const { db } = useDB()
  const { completo, leve } = useModoJogo()
  const grande = useTextoGrande()
  const st = estadoTreinar(db)
  const { agora, surpresa, feitoHoje, prox, prev, trio } = st

  // ── pequeno: botão Entrar + quando ──
  if (p.size === 'P') {
    const titulo = agora ? agora.session.titulo : surpresa ? 'Treino surpresa' : prox ? prox.session.titulo : 'Treinar junto'
    const quando = agora ? (agora.minutos <= 0 ? 'rolando agora' : agora.quando) : surpresa ? `até ${horaCurta(surpresa.surprise.ate)}` : prox ? prox.quando : 'quando quiser'
    const href = agora ? R.aoVivo : surpresa ? R.surpresa : R.treinar
    const btn = agora ? 'Entrar' : surpresa ? 'Registrar' : 'Treinar'
    return (
      <section {...wattr(p)} className="c-card c-w sm" aria-label="Treinar junto" style={{ gap: 8 }}>
        <div className="c-wh">
          <span className="c-lbl">Treinar junto</span>
        </div>
        <span className="c-d c-h3">{titulo}</span>
        <span className={agora && agora.minutos <= 0 ? 'c-tag' : surpresa ? 'c-tag f' : 'c-tag g'} style={{ alignSelf: 'flex-start', height: 24 }}>
          {agora && agora.minutos <= 0 && <LiveDot size={7} />}
          {quando}
        </span>
        <Link className="c-btn sm c-mta" href={href} aria-label={agora ? `${ENTRAR_MODALIDADE[agora.session.modalidade]}: ${agora.session.titulo}` : surpresa ? 'Registrar o treino surpresa' : 'Abrir uma sala e treinar junto'}>
          {btn}
        </Link>
      </section>
    )
  }

  // como no desenho: "padding: 0 10px; gap: 8px", numa linha só; com texto grande, quebra em duas
  const btnSec = grande ? { ...quebra, paddingLeft: 10, paddingRight: 10, gap: 8 } : { paddingLeft: 10, paddingRight: 10, gap: 8 }
  const botoes = (
    <div className="c-g2">
      <Link className="c-btn sec sm" href={R.entrar} style={btnSec}>
        <Icon name="qr" size={20} color="var(--c-grp-t)" strokeWidth={2} />
        Entrar com QR
      </Link>
      <Link className="c-btn sec sm" href={SOZINHO} style={btnSec}>
        <Icon name="treinar" size={20} color="var(--c-solo-t)" strokeWidth={2} />
        {`Treinar ${gEu(db, 'sozinho', 'sozinha')}`}
      </Link>
    </div>
  )
  const feito = feitoHoje ? (
    <div className="c-row c-sb" style={{ gap: 8, margin: '-6px 0 -10px' }}>
      <span className="c-xs c-mute">
        <b style={{ color: 'var(--c-text)' }}>
          Hoje: {NOME_MODALIDADE[feitoHoje.modalidade].toLowerCase()} {feitoHoje.km ? `de ${String(feitoHoje.km.toFixed(1)).replace('.', ',')} km` : `de ${feitoHoje.duracaoMin} min`}
        </b>
        {feitoHoje.com.length ? ` com ${juntar(feitoHoje.com.map((x) => x.nome))}` : ''}
      </span>
      <Link className="c-lk" href={R.resumo}>
        Ver resumo
      </Link>
    </div>
  ) : null
  const dicaModo = (xp: number, oque: string) =>
    leve && xp > 0 ? (
      <div className="c-row c-sb" style={{ margin: '-8px 0 -12px', gap: 8 }}>
        <span className="c-xs c-mute">
          No modo Completo, {oque} valia <b style={{ color: 'var(--c-text)' }}>+{xp} XP</b>
        </span>
        <Link className="c-lk" href={R.jogo}>
          Ver modos
        </Link>
      </div>
    ) : null

  // ── o treino de agora (Corrida das 6h15 em 25 min) ──
  if (agora) {
    const s = agora.session
    const rolando = agora.minutos <= 0
    const junto = prev.linhas.find((l) => l.tipo === 'junto')
    const treino = prev.linhas.find((l) => l.tipo === 'treino')
    const itens = trio?.itens ?? []
    const ehTrio = !!agora.grupo && /^Trio/i.test(agora.grupo.nome)
    const tituloTrio = ehTrio ? 'Seu trio agora' : 'Seu grupo agora'
    return (
      <section {...wattr(p)} className="c-card c-w" aria-label="Treinar junto">
        <div className="c-col" style={{ gap: 4 }}>
          <div className="c-row c-wrap" style={{ gap: 8 }}>
            <h2 className="c-d c-h2">{s.titulo}</h2>
            {rolando ? (
              <LiveDot chip>Rolando agora</LiveDot>
            ) : (
              <span className="c-tag g">{agora.quando}</span>
            )}
          </div>
          <div className="c-row c-sb">
            <span className="c-mute c-sm">
              {s.localTexto}
              {s.metaKm ? ` · ${String(s.metaKm).replace('.', ',')} km` : ''}
            </span>
            {completo && (junto ? <XPTag xp={junto.xp} label="junto" /> : treino ? <XPTag xp={treino.xp} label="treino" /> : null)}
          </div>
        </div>
        {itens.length > 0 && (
          <div className="c-row" style={{ gap: 10, marginTop: -4 }}>
            <div className="c-row" style={{ gap: 4 }} role="group" aria-label={rotuloTrio(itens, tituloTrio)}>
              {itens.slice(0, 3).map((i) => (
                <span key={i.person.id} style={{ position: 'relative', display: 'flex' }}>
                  <img className="c-av s g" src={i.person.foto} alt={i.person.nome} />
                  {(i.tipo === 'cheguei' || i.tipo === 'indo') && <i className={i.tipo === 'indo' ? 'c-st-dot go' : 'c-st-dot'} />}
                </span>
              ))}
            </div>
            <div className="c-col c-f1" style={{ gap: 1 }}>
              <span className="c-xs c-b">{tituloTrio}</span>
              <span className="c-xs c-mute">
                {itens.map((i, k) => (
                  <span key={i.person.id}>
                    {k > 0 && ' · '}
                    {i.person.nome}: {i.tipo === 'cheguei' ? <b className="c-tl">“{i.status}”</b> : `“${i.status}”`}
                  </span>
                ))}
              </span>
            </div>
          </div>
        )}
        <Link className="c-btn xl" href={R.aoVivo} style={quebraXL}>
          <Icon name="juntos" size={26} />
          {ENTRAR_MODALIDADE[s.modalidade]}
        </Link>
        {botoes}
        {dicaModo(prev.total, s.modalidade === 'corrida' ? 'essa corrida' : s.modalidade === 'caminhada' ? 'essa caminhada' : 'esse treino')}
      </section>
    )
  }

  // ── depois do treino: o treino surpresa do grupo ──
  if (surpresa) {
    const quem = surpresa.registros.map((r) => r.person)
    return (
      <section {...wattr(p)} className="c-card c-w" aria-label="Treinar junto: treino surpresa">
        <div className="c-col" style={{ gap: 4 }}>
          <div className="c-row c-wrap" style={{ gap: 8 }}>
            <h2 className="c-d c-h2">Treino surpresa</h2>
            <span className="c-tag f">até {horaCurta(surpresa.surprise.ate)}</span>
          </div>
          <div className="c-row c-sb">
            <span className="c-mute c-sm">{surpresa.grupo.nome} · qualquer treino, com foto</span>
            <XPTag xp={XP.surpresa} label="surpresa" />
          </div>
        </div>
        {quem.length > 0 && (
          <div className="c-row" style={{ gap: 10, marginTop: -4 }}>
            <AvatarStack people={quem} size="s" ring="grupo" label={`${juntar(quem.map((x) => x.nome))} já registraram`} />
            <span className="c-xs c-mute c-f1">
              <b style={{ color: 'var(--c-text)' }}>{juntar(quem.map((x) => x.nome))}</b> já {quem.length === 1 ? 'registrou' : 'registraram'} · {quem.length} de {surpresa.total}
            </span>
          </div>
        )}
        <Link className="c-btn xl" href={R.surpresa} style={quebraXL}>
          <Icon name="camera" size={26} />
          Registrar o surpresa
        </Link>
        {botoes}
        {feito}
        {dicaModo(XP.surpresa, 'o treino surpresa')}
      </section>
    )
  }

  // ── sem treino agora: o próximo marcado (ou abrir uma sala) ──
  const criador = prox?.grupo?.criadorId ?? prox?.session.criadorId
  const vao = prox
    ? prox.participantes
        .filter((x) => x.rsvp === 'vou')
        .map((x) => x.person)
        .sort((a, b) => Number(b.id === criador) - Number(a.id === criador))
    : []
  return (
    <section {...wattr(p)} className="c-card c-w" aria-label="Treinar junto">
      <div className="c-col" style={{ gap: 4 }}>
        <div className="c-row c-wrap" style={{ gap: 8 }}>
          <h2 className="c-d c-h2">{prox ? prox.session.titulo : 'Bora treinar junto?'}</h2>
          {prox && <span className="c-tag g">{prox.quando}</span>}
        </div>
        <span className="c-mute c-sm">
          {prox
            ? `${prox.session.localTexto || NOME_MODALIDADE[prox.session.modalidade]}${prox.session.metaKm ? ` · ${String(prox.session.metaKm).replace('.', ',')} km` : ''} · ${diaMesCurto(prox.session.inicio)}`
            : 'Abra uma sala e chame o grupo com QR ou código.'}
        </span>
      </div>
      {vao.length > 0 && (
        <div className="c-row" style={{ gap: 10, marginTop: -4 }}>
          <AvatarStack people={vao} size="s" ring="grupo" label={`${juntar(vao.map((x) => x.nome))} vão`} />
          <span className="c-xs c-mute c-f1">
            <b style={{ color: 'var(--c-text)' }}>{juntar(vao.map((x) => x.nome))}</b> {vao.length === 1 ? 'vai' : 'vão'}
          </span>
        </div>
      )}
      <Link className="c-btn xl" href={R.treinar} style={quebraXL}>
        <Icon name="juntos" size={26} />
        Treinar junto agora
      </Link>
      {botoes}
      {feito}
      {!prox && (
        <div className="c-row c-sb" style={{ margin: '-8px 0 -12px', gap: 8 }}>
          <span className="c-xs c-mute">Nenhum treino marcado nos próximos dias.</span>
          <Link className="c-lk" href={R.agenda}>
            Marcar na Agenda
          </Link>
        </div>
      )}
    </section>
  )
}
