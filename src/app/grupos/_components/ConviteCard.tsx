'use client'
// Convite pendente de grupo (CGrupos): a cara que o grupo escolheu, quem chamou, quem você
// conhece lá, o próximo treino deles e o que vale. "Entrar no grupo" e "Agora não".
import Link from 'next/link'
import { Avatar, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP, diaBR, horaCurta } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Invite } from '@/lib/types'
import { capaAlt, capaPos, desfazerRecusa, doGrupo, entrarNoGrupo, haQuanto, noGrupo, nomeModalidade, sairDoGrupo, sessoesDoGrupo, siglaDia, totalDoGrupo } from '../_lib/grupos'
import { Chama, DiaBox, Emblema } from './ui'

export function ConviteCard({ inv }: { inv: Invite }) {
  const { db, update } = useDB()
  const toast = useToast()
  const { completo } = useModoJogo()
  const g = inv.grupoId ? S.grupo(db, inv.grupoId) : undefined
  if (!g) return null
  const de = S.pessoa(db, inv.deId)
  const seq = S.sequencia(db, g.id)
  const membros = S.membros(db, g.id).filter((p) => p.id !== inv.deId && p.id !== db.meId)
  const conhecidos = membros.filter((p) => p.amigo)
  const pilha = [...conhecidos, ...membros.filter((p) => !p.amigo)].slice(0, 3)
  const resto = Math.max(0, totalDoGrupo(db, g) - 1 - pilha.length - (S.membros(db, g.id).some((p) => p.id === db.meId) ? 1 : 0))
  const prox = sessoesDoGrupo(db, g.id, 14)[0]
  const titulo = `g-conv-${g.id}`
  const verboMod = (g.modalidades as string[] | undefined)?.[0] ?? prox?.modalidade ?? 'corrida'
  const plural = conhecidos.slice(0, 2).length > 1
  const correm = verboMod === 'caminhada' ? (plural ? 'caminham' : 'caminha') : verboMod === 'natacao' ? (plural ? 'nadam' : 'nada') : verboMod === 'academia' || verboMod === 'corrida' && (g.modalidades as string[] | undefined)?.includes('academia') ? (plural ? 'treinam' : 'treina') : plural ? 'correm' : 'corre'

  function entrar() {
    update((d) => entrarNoGrupo(d, g!.id))
    toast(
      <>
        Você entrou {noGrupo(g!).split(' ')[0]} <b>{g!.nome}</b>
      </>,
      {
        undo: () =>
          update((d) => {
            sairDoGrupo(d, g!.id)
            desfazerRecusa(d, inv.id)
          }),
      },
    )
  }
  function agoraNao() {
    update((d) => {
      const i = d.invites.find((x) => x.id === inv.id)
      if (i && i.status === 'pendente') {
        // answerInvite(false) também tira o "convidado" do grupo
        const m = d.groupMembers.findIndex((x) => x.grupoId === g!.id && x.personId === d.meId && x.status === 'convidado')
        i.status = 'recusado'
        if (m >= 0) d.groupMembers.splice(m, 1)
        for (const n of d.notifications.filter((n) => n.refs.inviteId === inv.id)) {
          n.respondido = true
          n.lido = true
        }
      }
    })
    toast(
      <>
        Convite {doGrupo(g!)} guardado. {de?.nome} não fica sabendo.
      </>,
      { undo: () => update((d) => desfazerRecusa(d, inv.id)) },
    )
  }

  return (
    <section className="c-card" aria-labelledby={titulo} style={{ gap: 12, borderColor: 'var(--c-acc-line)', marginTop: 4 }}>
      <div className="c-row c-sb">
        <span className="c-lbl c-row" style={{ gap: 8, color: 'var(--c-acc-t)' }}>
          <i className="c-dot a" style={{ boxShadow: '0 0 0 4px var(--c-acc-soft)' }} />
          Convite esperando você
        </span>
        <span className="c-xs c-mute">{haQuanto(db, inv.em)}</span>
      </div>
      <Link
        href={R.grupo(g.id)}
        className="c-photo"
        aria-label={`Ver o grupo ${g.nome}`}
        style={{ minHeight: 116, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, padding: '10px 10px 12px 14px', textDecoration: 'none', ['--c-photo-ov' as string]: 'linear-gradient(180deg, rgba(0,0,0,.3) 0%, rgba(0,0,0,.04) 26%, color-mix(in srgb, var(--c-photo-end) 82%, transparent) 64%, var(--c-photo-end) 100%)' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={g.capa} alt={capaAlt(g)} style={{ objectPosition: capaPos(g.capa) }} />
        <div className="c-row" style={{ justifyContent: 'flex-end' }}>
          {seq.semanas > 0 && (
            <span className="c-tag ov" role="img" aria-label={`Chama ${doGrupo(g)}: ${seq.semanas} semanas seguidas`} style={{ gap: 5, letterSpacing: 0.4 }}>
              <Chama size={13} />
              {seq.semanas} {seq.semanas === 1 ? 'semana' : 'semanas'}
            </span>
          )}
        </div>
        <div className="c-row" style={{ gap: 12, alignItems: 'flex-end' }}>
          <Emblema g={g} size={46} />
          <div className="c-col c-f1" style={{ gap: 4, color: '#FFFFFF' }}>
            <h2 id={titulo} className="c-d c-h2">
              {g.nome}
            </h2>
            <span className="c-xs">
              <b>{totalDoGrupo(db, g)} pessoas</b> · {g.agenda}
            </span>
          </div>
        </div>
      </Link>
      <div className="c-row" style={{ gap: 12 }}>
        {de && <Avatar person={de} size="m" />}
        <div className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-sm">
            <b>{de?.nome}</b> te chamou
          </span>
          {conhecidos.length > 0 && (
            <span className="c-xs c-mute">
              {S.juntarNomes(db, conhecidos.slice(0, 2).map((p) => p.id))} {correm} lá
            </span>
          )}
        </div>
        {pilha.length > 0 && (
          <div className="c-stk" role="img" aria-label={`${pilha.map((p) => p.nome).join(', ')}${resto ? ` e mais ${resto}` : ''} no grupo`}>
            {pilha.map((p) => (
              <Avatar key={p.id} person={p} size="s" ring="nenhum" decorative />
            ))}
            {resto > 0 && <span className="c-more">+{resto}</span>}
          </div>
        )}
      </div>
      {prox && (
        <div className="c-row" style={{ gap: 12, padding: '10px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
          <DiaBox top={siglaDia(diaBR(prox.inicio))} num={Number(diaBR(prox.inicio).slice(8))} numSize={24} />
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-xs c-mute">Próximo treino deles</span>
            <span className="c-b">
              {nomeModalidade(prox.modalidade)}, {horaCurta(prox.inicio)}
            </span>
          </div>
          {completo && (
            <span className="c-xptag" role="img" aria-label={`Vale ${XP.treino + XP.junto} XP: ${XP.treino} do treino e ${XP.junto} por treinar junto`}>
              +{XP.treino + XP.junto} XP
            </span>
          )}
        </div>
      )}
      <div className="c-row c-wrap" style={{ gap: 10 }}>
        <button type="button" className="c-btn" onClick={entrar} style={{ flex: '1.35 1 auto', padding: '0 14px', gap: 8 }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
          Entrar no grupo
        </button>
        <button type="button" className="c-btn sec" onClick={agoraNao} style={{ flex: '1 1 auto', padding: '0 14px' }}>
          Agora não
        </button>
      </div>
    </section>
  )
}
