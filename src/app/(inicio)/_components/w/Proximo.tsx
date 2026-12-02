'use client'
// Widget Próximo treino: "Eu vou" e "Não dá" neutros (nada pré-marcado) ou "Confirmado" + "Mudar".
// Responder usa a economia (rsvp: +10 no "Eu vou", 1 por dia e 3 por semana, só treino de grupo).
import Link from 'next/link'
import { useState } from 'react'
import { AvatarStack, Icon, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { rsvp } from '@/lib/economy'
import { diaMesCurto, horaCurta } from '@/lib/economy'
import type { RSVP } from '@/lib/types'
import { deArt } from '@/lib/pessoa'
import { FOTO_MODALIDADE, NOME_MODALIDADE, doGrupo, juntar, simular } from '../../_lib/inicio'
import { LinhaChip, quebra, wattr, type WProps } from './comum'

export function Proximo(p: WProps) {
  const { db, update } = useDB()
  const { completo } = useModoJogo()
  const toast = useToast()
  const [mudar, setMudar] = useState(false)
  const info = S.proximoTreino(db)

  if (!info) {
    return (
      <Link {...wattr(p)} className={`c-card c-w${p.size === 'P' ? ' sm' : ''}`} href={R.agenda} aria-label="Próximo treino: nada marcado. Abrir a Agenda" style={{ gap: 6 }}>
        <div className="c-wh">
          <span className="c-lbl">Próximo</span>
        </div>
        <span className="c-lico g" style={{ width: 40, height: 40 }}>
          <Icon name="calendario" size={20} />
        </span>
        <span className="c-sm c-b">Nada marcado ainda</span>
        <span className="c-xs c-mute c-mta">Marque um treino na Agenda</span>
      </Link>
    )
  }

  const s = info.session
  const eu = info.eu?.rsvp ?? null
  const criador = info.grupo?.criadorId ?? s.criadorId
  const vao = info.participantes
    .filter((x) => x.rsvp === 'vou')
    .map((x) => x.person)
    .sort((a, b) => Number(b.id === criador) - Number(a.id === criador))
  const hoje = S.hoje(db) === s.inicio.slice(0, 10)
  const convite = db.invites.find((i) => i.sessionId === s.id && i.paraId === db.meId && i.status === 'pendente') ?? null
  const de = convite ? S.pessoa(db, convite.deId) : null

  const responder = (r: RSVP) => {
    const res = simular(db, (d) => rsvp(d, s.id, r))
    update((d) => {
      rsvp(d, s.id, r)
    })
    setMudar(false)
    if (!res.ok) {
      if (res.motivo) toast(res.motivo)
      return
    }
    if (r === 'vou') toast(completo && res.xp ? <>Presença confirmada · <b>+{res.xp} XP</b></> : res.motivo && completo ? `Presença confirmada. ${res.motivo}` : `Presença confirmada. ${vao.length ? `${juntar(vao.map((x) => x.nome))} ${vao.length === 1 ? 'vai' : 'vão'} saber.` : 'O grupo vai saber.'}`)
    else if (r === 'talvez') toast('Marcado como talvez. Dá pra mudar até a hora.')
    else toast('Tudo certo. O grupo fica sabendo que não dá.')
  }

  const naoDa = hoje ? 'Hoje não dá' : 'Não dá'
  const sheet = (
    <Sheet
      open={mudar}
      onClose={() => setMudar(false)}
      eyebrow={`${info.quando} · ${NOME_MODALIDADE[s.modalidade]}`}
      title={s.titulo}
      footer={
        <Link className="c-btn sec sm in" href={R.agenda} onClick={() => setMudar(false)}>
          Ver na Agenda
        </Link>
      }
    >
      <div className="c-col" style={{ gap: 12 }}>
        <p className="c-sm c-mute">
          {s.localTexto} · {diaMesCurto(s.inicio)}, {horaCurta(s.inicio)}
          {s.responsavel ? ` · com ${s.responsavel.nome} (${s.responsavel.cref})` : ''}
        </p>
        {vao.length > 0 && (
          <div className="c-row" style={{ gap: 8 }}>
            <AvatarStack people={vao} size="s" ring="grupo" label={`${juntar(vao.map((x) => x.nome))} confirmaram`} />
            <span className="c-sm c-mute">{juntar(vao.map((x) => x.nome))} {vao.length === 1 ? 'vai' : 'vão'}</span>
          </div>
        )}
        <div className="c-col" role="radiogroup" aria-label="Sua resposta" style={{ gap: 8 }}>
          {(
            [
              ['vou', 'Eu vou', completo ? 'Confirma presença (+10 XP, 1 por dia)' : 'Confirma presença'],
              ['talvez', 'Talvez', 'O grupo vê que você ainda não sabe'],
              ['nao', naoDa, 'Sem culpa: o grupo só fica sabendo'],
            ] as [RSVP, string, string][]
          ).map(([v, t, sub]) => (
            <button key={v} type="button" role="radio" aria-checked={eu === v} className={`c-opt${eu === v ? ' on' : ''}`} style={{ justifyContent: 'flex-start', textAlign: 'left', minHeight: 56 }} onClick={() => responder(v)}>
              <span className="c-ck">
                <Icon name="check" size={13} strokeWidth={3.2} />
              </span>
              <span className="c-col">
                <span>{t}</span>
                <span className="c-xs c-mute">{sub}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  )

  const estado = (pequeno: boolean) =>
    eu === 'vou' ? (
      <div className={pequeno ? 'c-col c-mta' : 'c-row c-sb'} style={pequeno ? { gap: 0, marginTop: 6 } : { marginBottom: -4 }}>
        <span className="c-conf" role="status" style={pequeno ? { alignSelf: 'flex-start', fontSize: 'calc(13px * var(--c-fs))' } : undefined}>
          <i>
            <Icon name="check" size={15} strokeWidth={3.2} />
          </i>
          Confirmado
        </span>
        <button type="button" className="c-lk" style={{ padding: '0 4px', alignSelf: pequeno ? 'flex-start' : undefined }} onClick={() => setMudar(true)} aria-label={`Mudar a resposta pro ${s.titulo}`}>
          Mudar
        </button>
      </div>
    ) : eu === 'nao' || eu === 'talvez' ? (
      <div className={pequeno ? 'c-col c-mta' : 'c-row c-sb'} style={pequeno ? { gap: 0, marginTop: 6 } : { marginBottom: -4 }}>
        <span className="c-sm c-mute" role="status">
          {eu === 'nao' ? 'Você avisou que não dá' : 'Você marcou talvez'}
        </span>
        <button type="button" className="c-lk" style={{ padding: '0 4px', alignSelf: pequeno ? 'flex-start' : undefined }} onClick={() => setMudar(true)} aria-label={`Mudar a resposta pro ${s.titulo}`}>
          Mudar
        </button>
      </div>
    ) : (
      <div className={`c-g2${pequeno ? ' c-mta' : ''}`} style={pequeno ? { gap: 6, marginTop: 6 } : undefined}>
        <button type="button" className="c-btn sec sm in" aria-pressed="false" style={pequeno ? { ...quebra, paddingLeft: 4, paddingRight: 4, fontSize: 'calc(13px * var(--c-fs))' } : quebra} onClick={() => responder('vou')}>
          Eu vou
        </button>
        <button type="button" className="c-btn sec sm in" aria-pressed="false" style={pequeno ? { ...quebra, paddingLeft: 4, paddingRight: 4, fontSize: 'calc(13px * var(--c-fs))' } : quebra} onClick={() => responder('nao')}>
          {pequeno ? 'Não dá' : naoDa}
        </button>
      </div>
    )

  if (p.size === 'P') {
    return (
      <section {...wattr(p)} className="c-card c-w sm" aria-label="Próximo treino" style={{ gap: 6 }}>
        <LinhaChip
          chip={
            <span className="c-tag" style={{ height: 24 }}>
              {NOME_MODALIDADE[s.modalidade]}
            </span>
          }
        >
          <span className="c-lbl">Próximo</span>
        </LinhaChip>
        <Link href={R.agenda} className="c-d c-h2" style={{ marginTop: 2 }} aria-label={`${s.titulo}, ${info.quando}. Ver na Agenda`}>
          {info.quando}
        </Link>
        {vao.length > 0 && (
          <div className="c-row" style={{ gap: 6 }}>
            <AvatarStack people={vao} size="xs" ring="grupo" max={3} label={`${juntar(vao.map((x) => x.nome))} confirmaram`} />
            <span className="c-xs c-mute">confirmaram</span>
          </div>
        )}
        {estado(true)}
        {sheet}
      </section>
    )
  }

  const foto = FOTO_MODALIDADE[s.modalidade]
  const rotulo = convite && de && eu === null ? `Convite ${deArt(de)} ${de.nome}` : `Próximo treino${info.grupo ? ` ${doGrupo(info.grupo)}` : ''}`
  return (
    <section {...wattr(p)} className="c-card c-w" aria-label={eu === 'vou' ? 'Próximo treino marcado' : 'Próximo treino'}>
      <div className="c-wh">
        <span className="c-lbl">{rotulo}</span>
        <Link className="c-lk" href={R.agenda}>
          Agenda
        </Link>
      </div>
      <div className="c-row" style={{ gap: 14 }}>
        <img src={foto.src} alt={foto.alt} style={{ width: 68, height: 68, borderRadius: 16, objectFit: 'cover', objectPosition: foto.pos, flex: 'none' }} />
        <div className="c-col c-f1" style={{ gap: 4 }}>
          <span className="c-tag" style={{ alignSelf: 'flex-start', height: 24 }}>
            {NOME_MODALIDADE[s.modalidade]}
          </span>
          <span className="c-d c-h2">{info.quando}</span>
          {vao.length > 0 ? (
            <div className="c-row" style={{ gap: 8 }}>
              <AvatarStack people={vao} size="xs" ring="grupo" max={3} label={`${juntar(vao.map((x) => x.nome))} confirmaram`} />
              <span className="c-mute c-xs">
                {juntar(vao.map((x) => x.nome))} {eu === 'vou' ? 'também ' : 'já '}
                {vao.length === 1 ? 'vai' : 'vão'}
              </span>
            </div>
          ) : (
            <span className="c-mute c-xs">{s.localTexto}</span>
          )}
        </div>
      </div>
      {estado(false)}
      {sheet}
    </section>
  )
}
