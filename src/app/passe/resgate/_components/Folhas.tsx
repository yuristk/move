'use client'
// Folhas (Sheet) do Resgate: QR ampliado, escolher turma, ativar academia, autorizar outra pessoa e avisar o grupo.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { QR, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { DIA_MS, XP, horaCurta, isoDe, markPickedUp, ms, postToWall, redeemReward } from '@/lib/economy'
import type { Coupon, Reward } from '@/lib/types'
import { dataCurta, diaSemanaCurto, nomePremio, nomeTurma, quandoEvento, simular } from '@/app/premium/_lib/premio'
import { academiasParceiras, ajustesResgate, mexerResgate, turmasAbertas } from '../_lib/resgate'

const check = (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)

const selo = (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24">
    <path d="M12 2.5l8 3v6.2c0 4.8-3.4 8.6-8 9.8-4.6-1.2-8-5-8-9.8V5.5z" fill="currentColor" />
    <path d="M8.6 12.2l2.4 2.4 4.5-5" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-card)' }} />
  </svg>
)

/** QR grande pra mostrar na tenda ou na aula. */
export function QRSheet({ open, onClose, r, coupon }: { open: boolean; onClose: () => void; r: Reward | null; coupon: Coupon | null }) {
  const { db, update } = useDB()
  const toast = useToast()
  if (!r || !coupon) return null
  const nome = nomePremio(db, r)
  const podeRetirar = r.tipo === 'fisico' && r.estado === 'retirar' && (!r.retirarAPartirDe || ms(r.retirarAPartirDe) <= ms(db.clock))
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={r.tipo === 'fisico' ? 'Vale de retirada' : 'Cupom'}
      title={nome}
      footer={
        <button type="button" className="c-btn sec" onClick={onClose}>
          Fechar
        </button>
      }
    >
      <div className="c-col c-ctr" style={{ gap: 10 }}>
        <span style={{ padding: 12, borderRadius: 'var(--c-r)', background: 'var(--c-on-photo)', display: 'flex' }}>
          <QR value={coupon.qr} size={236} margin={1} radius={0} bg="transparent" fg="#000000" label={`QR de ${nome}, código ${coupon.codigo}`} />
        </span>
        <span className="c-num c-tn" style={{ fontSize: 'calc(34px * var(--c-dz) * var(--c-fs))', letterSpacing: '.06em' }}>
          {coupon.codigo}
        </span>
        <span className="c-xs c-mute">
          {coupon.usado ? `Usado em ${dataCurta(db, coupon.usadoEm ?? db.clock)}` : `${coupon.usoUnico ? 'Uso único · ' : ''}vale até ${dataCurta(db, coupon.validoAte)}`}
        </span>
        <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
          Aumente o brilho da tela. Quem lê vê só o seu nome e o código.
        </p>
        {podeRetirar && (
          <button
            type="button"
            className="c-lk"
            style={{ background: 'none', border: 0, cursor: 'pointer' }}
            onClick={() => {
              update((d) => {
                markPickedUp(d, r.id)
              })
              toast(<><b>{nome}</b> retirada. Aproveita!</>)
              onClose()
            }}
          >
            Simular a leitura na tenda (demonstração)
          </button>
        )}
      </div>
    </Sheet>
  )
}

/** Escolher a turma da aula aberta: aulas que ainda vão acontecer, com professores que aceitam o Vale. */
export function TurmaSheet({ open, onClose, r }: { open: boolean; onClose: () => void; r: Reward | null }) {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const toast = useToast()
  const c = r?.couponId ? db.coupons.find((x) => x.id === r.couponId) : null
  const [sel, setSel] = useState<string | null>(c?.eventId ?? null)
  useEffect(() => {
    if (open) setSel(c?.eventId ?? null)
  }, [open, c?.eventId])
  if (!r) return null
  const turmas = turmasAbertas(db)
  const confirmar = () => {
    if (!sel) return
    const res = simular(db, (d) => redeemReward(d, r.id, { eventId: sel }))
    update((d) => {
      redeemReward(d, r.id, { eventId: sel })
    })
    const t = turmas.find((x) => x.ev.id === sel)
    if (res.ok) toast(<>Turma escolhida: <b>{t ? nomeTurma(t.ev) : ''}</b> · {t ? quandoEvento(t.ev.inicio) : ''}. Cupom {res.coupon.codigo}</>)
    else toast(res.motivo)
    onClose()
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={`Aula aberta${modo.completo ? ` · nível ${r.nivel}` : ''}`}
      title={c?.eventId ? 'Trocar turma' : 'Escolher turma'}
      footer={
        <>
          <button type="button" className="c-btn" disabled={!sel || sel === c?.eventId} onClick={confirmar}>
            {c?.eventId ? 'Trocar pra essa turma' : 'Confirmar turma'}
          </button>
          <Link className="c-btn sec" href={R.profissionais}>
            Ver todos os profissionais
          </Link>
        </>
      }
    >
      <p className="c-xs c-mute">Professores parceiros que aceitam o Vale TB3, com registro verificado. O cupom sai na hora, com QR e código de uso único.</p>
      {turmas.length === 0 && <p className="c-sm">Nenhuma turma aberta agora. Novas aulas aparecem aqui toda semana.</p>}
      <div className="c-col" role="radiogroup" aria-label="Turmas de aula aberta" style={{ gap: 8 }}>
        {turmas.map(({ ev, prof, place, vagas }) => {
          const on = sel === ev.id
          const lotada = vagas === 0 && !ev.inscritosIds.includes(db.meId)
          return (
            <button key={ev.id} type="button" role="radio" aria-checked={on} disabled={lotada} className={`c-opt${on ? ' on' : ''}`} onClick={() => setSel(ev.id)} style={{ justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', padding: '12px 14px', gap: 12, fontWeight: 400, opacity: lotada ? 0.55 : 1 }}>
              <img className="c-av m" src={prof.foto} alt="" style={{ objectPosition: '50% 30%' }} />
              <span className="c-col c-f1" style={{ gap: 3, color: 'var(--c-text)' }}>
                <b className="c-b">{nomeTurma(ev)}</b>
                <span className="c-xs">{quandoEvento(ev.inicio)} · {place?.nome ?? ev.localTexto}</span>
                <span className="c-row c-xs c-b" style={{ gap: 4 }}>
                  {selo}
                  {prof.nome} · {prof.registro}
                </span>
                <span className="c-xs c-mute">
                  {lotada ? 'Lotada' : vagas === null ? 'Vagas abertas' : `${vagas} ${vagas === 1 ? 'vaga' : 'vagas'}`}
                  {ev.modalidade === 'natacao' ? ' · piscina com guarda-vidas' : ''}
                  {modo.completo ? ` · conta como treino, +${XP.treino} XP` : ' · conta como treino'}
                </span>
              </span>
              <span className="c-ck">{on ? check : null}</span>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

/** Ativar a semana (ou o mês) na academia parceira: escolhe a academia e os dias começam agora. */
export function AcademiaSheet({ open, onClose, r }: { open: boolean; onClose: () => void; r: Reward | null }) {
  const { db, update } = useDB()
  const toast = useToast()
  const acads = academiasParceiras(db)
  const [sel, setSel] = useState<string>(acads[0]?.id ?? '')
  if (!r) return null
  const dias = r.faixa === 'premium' ? 30 : 7
  const ate = isoDe(ms(db.clock) + dias * DIA_MS)
  const ativar = () => {
    const res = simular(db, (d) => redeemReward(d, r.id, { placeId: sel }))
    update((d) => {
      redeemReward(d, r.id, { placeId: sel })
    })
    toast(res.ok ? <>Ativado até <b>{diaSemanaCurto(ate)}</b>. Cupom {res.coupon.codigo}</> : res.motivo)
    onClose()
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={r.faixa === 'premium' ? 'Premium · 1 mês' : 'Trilha grátis · 1 semana'}
      title={`Ativar ${dias === 30 ? '1 mês' : '1 semana'} na academia`}
      footer={
        <>
          <button type="button" className="c-btn" disabled={!sel} onClick={ativar}>
            Ativar agora
          </button>
          <button type="button" className="c-btn sec" onClick={onClose}>
            Agora não
          </button>
        </>
      }
    >
      <p className="c-sm">
        Os {dias} dias começam agora e vão até <b>{diaSemanaCurto(ate)}, {horaCurta(ate)}</b>. Só ativa quando for usar.
      </p>
      <div className="c-col" role="radiogroup" aria-label="Academia parceira" style={{ gap: 8 }}>
        {acads.map((p) => {
          const on = sel === p.id
          return (
            <button key={p.id} type="button" role="radio" aria-checked={on} className={`c-opt${on ? ' on' : ''}`} onClick={() => setSel(p.id)} style={{ justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', padding: '12px 14px', gap: 12, fontWeight: 400 }}>
              <span aria-hidden="true" style={{ width: 44, height: 44, flex: 'none', position: 'relative', overflow: 'hidden', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                <img src="/fotos/academia.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '40% 45%' }} />
              </span>
              <span className="c-col c-f1" style={{ gap: 3, color: 'var(--c-text)' }}>
                <b className="c-b">{p.nome}</b>
                <span className="c-xs">
                  {p.bairro} · {p.cidade}
                </span>
                {p.horarios && <span className="c-xs c-mute">{p.horarios}</span>}
              </span>
              <span className="c-ck">{on ? check : null}</span>
            </button>
          )
        })}
      </div>
      <p className="c-xs c-mute">Na recepção, mostre o QR. A academia vê só o seu nome e o código.</p>
    </Sheet>
  )
}

/** Autorizar outra pessoa a retirar: ela leva o documento dela e o seu QR. */
export function AutorizarSheet({ open, onClose, r, coupon }: { open: boolean; onClose: () => void; r: Reward | null; coupon: Coupon | null }) {
  const { db, update } = useDB()
  const toast = useToast()
  const atual = r ? ajustesResgate(db).autorizado[r.id] ?? null : null
  const [sel, setSel] = useState<string | null>(atual)
  useEffect(() => {
    if (open) setSel(atual)
  }, [open, atual])
  if (!r) return null
  const ids = new Set<string>()
  for (const g of S.meusGrupos(db)) for (const p of S.membros(db, g.id)) if (p.id !== db.meId) ids.add(p.id)
  for (const p of db.people) if (p.amigo && p.id !== db.meId) ids.add(p.id)
  const gente = [...ids].map((id) => S.pessoa(db, id)!).filter(Boolean).slice(0, 8)
  const nome = nomePremio(db, r)
  const salvar = async () => {
    update((d) =>
      mexerResgate(d, (a) => {
        if (sel) a.autorizado[r.id] = sel
        else delete a.autorizado[r.id]
      }),
    )
    const p = sel ? S.pessoa(db, sel) : null
    if (p && coupon) {
      const texto = `Oi, ${p.nome}! Te autorizei a retirar a minha ${nome} no TB3. Leva o seu documento com foto e mostra este código: ${coupon.codigo}.`
      try {
        if (navigator.share) await navigator.share({ title: 'Retirada TB3', text: texto })
        else {
          await navigator.clipboard.writeText(texto)
          toast(<><b>{p.nome}</b> autorizada. Mensagem copiada pra mandar no WhatsApp</>)
          onClose()
          return
        }
      } catch {
        /* a pessoa fechou o compartilhar */
      }
      toast(<><b>{p.nome}</b> autorizada a retirar</>)
    } else toast(sel ? 'Autorização salva' : 'Autorização tirada')
    onClose()
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={nome}
      title="Autorizar outra pessoa"
      footer={
        <>
          <button type="button" className="c-btn" onClick={salvar} disabled={sel === atual}>
            {sel ? 'Autorizar e mandar o QR' : 'Tirar a autorização'}
          </button>
          <button type="button" className="c-btn sec" onClick={onClose}>
            Agora não
          </button>
        </>
      }
    >
      <p className="c-sm">Ela leva o documento dela e o seu QR. Na tenda aparecem só o seu nome, o dela e o código.</p>
      <div className="c-col" role="radiogroup" aria-label="Quem pode retirar" style={{ gap: 8 }}>
        {gente.map((p) => {
          const on = sel === p.id
          return (
            <button key={p.id} type="button" role="radio" aria-checked={on} className={`c-opt${on ? ' on' : ''}`} onClick={() => setSel(on ? null : p.id)} style={{ justifyContent: 'flex-start', padding: '8px 14px', gap: 12, fontWeight: 600 }}>
              <img className="c-av" src={p.foto} alt="" />
              <span className="c-f1" style={{ textAlign: 'left', color: 'var(--c-text)' }}>
                {p.nome}
                {p.sobrenome ? ` ${p.sobrenome}` : ''}
              </span>
              <span className="c-ck">{on ? check : null}</span>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

/** Avisar o grupo no mural (recado), com o texto pronto e editável. */
export function AvisarSheet({ open, onClose, texto }: { open: boolean; onClose: () => void; texto: string }) {
  const { db, update } = useDB()
  const toast = useToast()
  const router = useRouter()
  const g = S.grupoPrincipal(db)
  const [t, setT] = useState(texto)
  useEffect(() => {
    if (open) setT(texto)
  }, [open, texto])
  if (!g) return null
  const mandar = () => {
    update((d) => {
      postToWall(d, g.id, t)
    })
    toast(<>Recado no mural do <b>{g.nome}</b></>)
    onClose()
    router.push(R.grupo(g.id))
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Mural do grupo"
      title={`Avisar o ${g.nome.replace(/ das? .*$/, '')}`}
      footer={
        <>
          <button type="button" className="c-btn" disabled={!t.trim()} onClick={mandar}>
            Mandar no mural
          </button>
          <button type="button" className="c-btn sec" onClick={onClose}>
            Agora não
          </button>
        </>
      }
    >
      <label className="c-field">
        <span className="c-xs c-b">Recado pro {g.nome}</span>
        <textarea className="c-in" value={t} onChange={(e) => setT(e.target.value)} rows={3} maxLength={240} style={{ height: 'auto', minHeight: 96, padding: '12px 14px', resize: 'none', lineHeight: 1.4 }} />
      </label>
      <p className="c-xs c-mute">Vai no mural do grupo. Só quem está no grupo vê.</p>
    </Sheet>
  )
}
