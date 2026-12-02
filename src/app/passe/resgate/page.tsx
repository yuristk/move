'use client'
// CResgate · /passe/resgate?premio=<id> — os prêmios de verdade: o vale com QR do físico (onde e quando retirar,
// documento com foto, autorizar alguém, lembrete), a turma da aula aberta (cupom) e a semana na academia (ativar).
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import QRCode from 'qrcode'
import { QR, ScreenSkeleton, Screen, useModoJogo, useToast, XPTag } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { XP, addDias, diaSemana, diaBR, horaCurta, ms, redeemReward } from '@/lib/economy'
import type { DB, Reward } from '@/lib/types'
import { ArteMini } from '@/app/premium/_components/arte'
import { dataCurta, diaSemanaCurto, hhmm, nomeModalidade, nomePremio, quandoEvento } from '@/app/premium/_lib/premio'
import { Ingresso } from './_components/Ingresso'
import { AcademiaSheet, AutorizarSheet, AvisarSheet, QRSheet, TurmaSheet } from './_components/Folhas'
import { ajustesResgate, encontroDeRetirada, idLembrete, mexerResgate, pontosDeRetirada, quandoLembrar, tipoResgate, xpDoEncontro } from './_lib/resgate'
import { fotoNutri, nomesNutris, nutri } from '@/lib/pessoa'

const chev = (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)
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

const NOMES_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** "no domingo" / "hoje" / "amanhã" pelo relógio da simulação. */
function quandoFalar(db: DB, iso: string) {
  const d = diaBR(iso)
  const hoje = diaBR(db.clock)
  if (d === hoje) return 'hoje'
  if (d === addDias(hoje, 1) && diaSemana(d) !== 0) return 'amanhã'
  const w = diaSemana(d)
  return `${w === 0 || w === 6 ? 'no' : 'na'} ${NOMES_DIA[w]}`
}

function Resgate() {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const toast = useToast()
  const params = useSearchParams()
  const [folha, setFolha] = useState<null | { tipo: 'qr' | 'turma' | 'academia' | 'autorizar' | 'avisar'; r: Reward }>(null)
  const fechar = () => setFolha(null)

  const esperando = S.esperandoPorVoce(db)
  const pedido = params.get('premio')
  const doPedido = pedido ? db.rewards.find((r) => r.id === pedido && r.estado !== 'bloqueado' && r.estado !== 'alcancado') : undefined
  const foco: Reward | undefined = doPedido ?? esperando.find((r) => r.tipo === 'fisico' && r.estado === 'retirar') ?? esperando[0]
  const nivel = S.passe(db).nivel
  const aj = ajustesResgate(db)

  // a academia Premium cobre a semana grátis: mostra só o mês
  const mesPremium = db.rewards.find((r) => r.id.startsWith('p') && r.refs.includes('servico:academia-mes') && (r.estado === 'ativar' || r.estado === 'ativado'))
  const outros = esperando.filter((r) => r.id !== foco?.id && !(mesPremium && r.refs.includes('servico:academia-semana') && r.id !== mesPremium.id))

  const cabecalho = (
    <div className="c-hd">
      <Link className="c-bk" href={R.passe} aria-label="Voltar pro passe da temporada">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </Link>
      <div className="c-col c-f1" style={{ gap: 2 }}>
        <h1 className="c-d" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
          Resgatar <span className="c-ta">prêmio</span>
        </h1>
        <span className="c-xs c-mute">{modo.completo ? `Passe da temporada · você tá no nível ${nivel}` : modo.leve ? 'Passe da temporada · prêmios de verdade' : 'Seus prêmios de verdade'}</span>
      </div>
      <Link className="c-icobtn sm" href={R.inicio} aria-label="Fechar e voltar pro Início" style={{ background: 'transparent' }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </Link>
    </div>
  )

  // nada esperando: estado vazio honesto, com o histórico do que já foi resgatado
  if (!foco) {
    const feitos = db.rewards.filter((r) => ['retirado', 'ativado', 'usado'].includes(r.estado) && (r.tipo === 'fisico' || r.tipo === 'servico'))
    return (
      <Screen nav={false} padTop={24}>
        {cabecalho}
        <section className="c-card" style={{ gap: 6, alignItems: 'center', textAlign: 'center' }}>
          <span className="c-lico" aria-hidden="true" style={{ width: 56, height: 56 }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="8" width="18" height="5" rx="1" />
              <path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z" />
            </svg>
          </span>
          <h2 className="c-d c-h2">Nada esperando por você</h2>
          <p className="c-sm c-mute">Pulseira, aula aberta e semana na academia aparecem aqui quando você chegar nos níveis 15, 25 e 35.</p>
        </section>
        {feitos.length > 0 && (
          <>
            <div className="c-sec">
              <h2 className="c-st">Já resgatados</h2>
            </div>
            <div className="c-list">
              {feitos.map((r) => (
                <Link key={r.id} className="c-li" href={R.resgate(r.id)}>
                  <ArteMini db={db} r={r} />
                  <span className="c-col c-f1">
                    <b className="c-b">{nomePremio(db, r)}</b>
                    <span className="c-xs c-mute">{r.estado === 'retirado' ? `Retirado em ${dataCurta(db, r.retiradoEm ?? db.clock)}` : r.estado === 'ativado' ? `Ativado · até ${dataCurta(db, r.ativoAte ?? db.clock)}` : 'Usado'}</span>
                  </span>
                  {chev}
                </Link>
              ))}
            </div>
          </>
        )}
        <Link className="c-btn c-mta" href={R.passe}>
          Ver o Passe
        </Link>
      </Screen>
    )
  }

  const tipo = tipoResgate(foco)
  const coupon = foco.couponId ? (db.coupons.find((c) => c.id === foco.couponId) ?? null) : null

  // ───── painel do físico: onde retirar, combinar, avisar, salvar o QR e o "antes de ir"
  const fisico = () => {
    const ev = encontroDeRetirada(db, foco.retirarAPartirDe)
    const pontos = pontosDeRetirada(db)
    const combinado = aj.combinado[foco.id]
    const onde = combinado?.onde ?? (aj.onde === 'encontro' && !ev ? pontos[0]?.id ?? 'encontro' : aj.onde)
    const escolhido = onde === 'encontro' ? null : pontos.find((p) => p.id === onde) ?? null
    const retirado = foco.estado === 'retirado'
    const lembrete = quandoLembrar(db, onde === 'encontro' ? ev : null)
    const lembreteLigado = db.notifications.some((n) => n.id === idLembrete(foco))
    const autorizada = aj.autorizado[foco.id] ? S.pessoa(db, aj.autorizado[foco.id]) : null
    const g = S.grupoPrincipal(db)
    const dica = S.dicas(db).find((t) => t.id === 'come-leve-encontro')
    const xpEnc = ev ? xpDoEncontro(db, ev) : 0
    const anfitrioes = ev ? ev.anfitrioes.map((id) => S.pessoa(db, id)).filter(Boolean) : []
    const salvo = coupon ? aj.qrSalvos.includes(coupon.codigo) : false

    const escolher = (id: string) => {
      update((d) =>
        mexerResgate(d, (a) => {
          a.onde = id
          delete a.combinado[foco.id]
        }),
      )
    }
    const combinar = () => {
      const placeId = onde === 'encontro' ? (ev?.placeId ?? null) : onde
      update((d) => {
        const res = redeemReward(d, foco.id, placeId ? { placeId } : {})
        if (res.ok) res.coupon.eventId = onde === 'encontro' ? (ev?.id ?? null) : null
        if (onde === 'encontro' && ev) {
          const e = d.events.find((x) => x.id === ev.id)
          if (e && !e.inscritosIds.includes(d.meId)) e.inscritosIds.push(d.meId)
        }
        mexerResgate(d, (a) => {
          a.onde = onde
          a.combinado[foco.id] = { onde, eventId: onde === 'encontro' ? (ev?.id ?? null) : null, placeId, em: d.clock }
        })
      })
      toast(onde === 'encontro' && ev ? <>Combinado: tenda TB3 {quandoFalar(db, ev.inicio)}{ev.retirada ? `, das ${hhmm(ev.retirada.de)} às ${hhmm(ev.retirada.ate)}` : ''}</> : <>Combinado: {escolhido?.nome}</>)
    }
    const salvarQR = async () => {
      if (!coupon) return
      try {
        const url = await QRCode.toDataURL(coupon.qr, { width: 720, margin: 2, color: { dark: '#000000', light: '#FFFFFF' } })
        const a = document.createElement('a')
        a.href = url
        a.download = `qr-${coupon.codigo}.png`
        document.body.appendChild(a)
        a.click()
        a.remove()
        update((d) =>
          mexerResgate(d, (x) => {
            if (!x.qrSalvos.includes(coupon.codigo)) x.qrSalvos.push(coupon.codigo)
          }),
        )
        toast(<>QR <b>{coupon.codigo}</b> salvo no aparelho. Abre sem internet</>)
      } catch {
        toast('Não deu pra salvar o QR agora. Tenta de novo.')
      }
    }
    const alternarLembrete = () => {
      if (!lembrete && !lembreteLigado) return
      update((d) => {
        const id = idLembrete(foco)
        if (d.notifications.some((n) => n.id === id)) d.notifications = d.notifications.filter((n) => n.id !== id)
        else d.notifications.unshift({ id, tipo: 'sistema', em: lembrete!.em, titulo: 'Separa o documento', texto: `${nomePremio(d, foco)}: leva RG ou CNH${onde === 'encontro' && ev?.retirada ? `. Tenda TB3 das ${hhmm(ev.retirada.de)} às ${hhmm(ev.retirada.ate)}` : ''}.`, lido: false, href: R.resgate(foco.id), xp: null, refs: { rewardId: foco.id }, respondido: false })
      })
      toast(lembreteLigado ? 'Lembrete desligado' : <>Te lembro {lembrete!.hoje ? 'hoje' : diaSemanaCurto(lembrete!.em)}, às 20h</>)
    }

    if (retirado) {
      return (
        <section className="c-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <span className="c-conf" style={{ padding: 0, background: 'none' }}>
            <i>{check}</i>
          </span>
          <p className="c-sm c-f1">
            <b>Retirada em {dataCurta(db, foco.retiradoEm ?? db.clock)}.</b> Valeu a presença! O vale foi usado e não vale mais.
          </p>
        </section>
      )
    }

    return (
      <>
        <div className="c-sec">
          <h2 className="c-st">Onde retirar</h2>
          <span className="c-xs c-mute">Nada vai pelo correio</span>
        </div>
        <div className="c-col" role="radiogroup" aria-label={`Onde retirar: ${nomePremio(db, foco)}`} style={{ gap: 8 }}>
          {ev && (
            <button
              type="button"
              className={`c-opt${onde === 'encontro' ? ' on' : ''}`}
              role="radio"
              aria-checked={onde === 'encontro'}
              onClick={() => escolher('encontro')}
              aria-label={`Encontro TB3, ${quandoEvento(ev.inicio)}, ${ev.localTexto}. ${anfitrioes.map((p) => p!.nome).join(' e ')} recebem a turma e o treino é conduzido por professor com CREF. Retirada na tenda TB3 das ${ev.retirada?.de} às ${ev.retirada?.ate}${modo.completo ? `. O check-in e a missão do encontro valem ${xpEnc} XP` : ''}`}
              style={{ justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', padding: '12px 14px', gap: 12, fontWeight: 400 }}
            >
              <span className="c-stk" aria-hidden="true" style={{ paddingTop: 2 }}>
                {anfitrioes.map((p) => (
                  <img key={p!.id} className="c-av s g" src={p!.foto} alt="" />
                ))}
              </span>
              <span className="c-col c-f1" style={{ gap: 3, color: 'var(--c-text)' }}>
                <b className="c-b">Encontro TB3 · {diaSemanaCurto(ev.inicio)}</b>
                <span className="c-xs">
                  {horaCurta(ev.inicio)} · {ev.localTexto}
                </span>
                <span className="c-xs">Treino com professor CREF</span>
                <span className="c-row c-sb" style={{ gap: 8 }}>
                  <span className="c-xs c-b">
                    Tenda: {ev.retirada ? `${hhmm(ev.retirada.de)} às ${hhmm(ev.retirada.ate)}` : 'no encontro'}
                  </span>
                  <XPTag xp={xpEnc} />
                </span>
              </span>
              <span className="c-ck">{onde === 'encontro' ? check : null}</span>
            </button>
          )}
          {pontos.map((p) => (
            <button key={p.id} type="button" className={`c-opt${onde === p.id ? ' on' : ''}`} role="radio" aria-checked={onde === p.id} onClick={() => escolher(p.id)} aria-label={`Ponto parceiro na Baixada: ${p.nome}, ${p.bairro} de ${p.cidade}. ${p.horarios ?? ''}`} style={{ justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', padding: '12px 14px', gap: 12, fontWeight: 400 }}>
              <span className="c-lico" style={{ width: 47, height: 36, borderRadius: 18 }}>
                <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 9l1.6-5h12.8L20 9M4 9v11h16V9M4 9h16M9.5 20v-5.5h5V20" />
                </svg>
              </span>
              <span className="c-col c-f1" style={{ gap: 3, color: 'var(--c-text)' }}>
                <b className="c-b">Ponto parceiro na Baixada</b>
                <span className="c-xs c-mute">
                  {p.nome} · {p.bairro} de {p.cidade}
                </span>
                {p.horarios && <span className="c-xs c-b">{p.horarios}</span>}
              </span>
              <span className="c-ck">{onde === p.id ? check : null}</span>
            </button>
          ))}
        </div>

        {combinado ? (
          <div className="c-row" style={{ gap: 10 }}>
            <span className="c-conf c-f1" role="status" style={{ minWidth: 0, minHeight: 'var(--c-bh)', borderRadius: 'var(--c-br)', whiteSpace: 'normal' }}>
              <i>{check}</i>
              <span className="c-col" style={{ gap: 1, minWidth: 0 }}>
                <span className="c-sm c-b">Combinado</span>
                <span className="c-xs" style={{ color: 'var(--c-text)' }}>{combinado.onde === 'encontro' && ev ? `${diaSemanaCurto(ev.inicio)}, ${horaCurta(ev.inicio)}, na tenda TB3` : (escolhido?.nome ?? 'ponto parceiro')}</span>
              </span>
            </span>
            <button type="button" className="c-btn sec sm in" onClick={() => update((d) => mexerResgate(d, (a) => delete a.combinado[foco.id]))}>
              Mudar
            </button>
          </div>
        ) : (
          <button type="button" className="c-btn xl" onClick={combinar} disabled={onde === 'encontro' && !ev}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
            {onde === 'encontro' && ev ? `Vou retirar ${quandoFalar(db, ev.inicio)}` : 'Vou retirar lá'}
          </button>
        )}
        <div className="c-g2" style={{ marginTop: -4 }}>
          <button type="button" className="c-btn sec in" disabled={!g} onClick={() => setFolha({ tipo: 'avisar', r: foco })} style={{ padding: '0 10px', gap: 8 }} aria-haspopup="dialog">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-sel-t)' }}>
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
              <circle cx="17" cy="9" r="2.5" />
              <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
            </svg>
            Avisar o {g ? g.nome.replace(/ das? .*$/, '') : 'grupo'}
          </button>
          <button type="button" className="c-btn sec in" disabled={!coupon} onClick={salvarQR} style={{ padding: '0 10px', gap: 8 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-sel-t)' }}>
              {salvo ? <path d="M5 12l5 5 9-10" /> : <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />}
            </svg>
            {salvo ? 'QR salvo' : 'Salvar QR'}
          </button>
        </div>
        <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', padding: '0 2px' }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', marginTop: 1, stroke: 'var(--c-sel-t)' }}>
            <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <span>
            Na retirada e na aula aparecem <b style={{ color: 'var(--c-text)' }}>só seu nome e o código</b>. O QR salvo abre sem internet.
          </span>
        </p>

        <div className="c-sec">
          <h2 className="c-st">Antes de ir</h2>
        </div>
        <div className="c-list">
          <div className="c-li" style={{ cursor: 'default' }}>
            <span className="c-lico">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <circle cx="8.5" cy="11" r="2" />
                <path d="M5.8 16c.5-1.4 1.5-2 2.7-2s2.2.6 2.7 2M14 10h4M14 13.5h3" />
              </svg>
            </span>
            <span className="c-col c-f1">
              <b className="c-b">Leva documento com foto</b>
              <span className="c-xs c-mute">RG ou CNH · retirada só pra maiores de 18</span>
            </span>
          </div>
          <button type="button" className="c-li" aria-haspopup="dialog" onClick={() => setFolha({ tipo: 'autorizar', r: foco })} style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
            <span className="c-lico">
              {autorizada ? (
                <img className="c-av" src={autorizada.foto} alt="" style={{ width: 40, height: 40 }} />
              ) : (
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5M19 8v6M16 11h6" />
                </svg>
              )}
            </span>
            <span className="c-col c-f1">
              <b className="c-b">{autorizada ? `${autorizada.nome} pode retirar` : 'Autorizar outra pessoa'}</b>
              <span className="c-xs c-mute">{autorizada ? 'Leva o documento dela e o seu QR · trocar' : 'Ela leva o documento dela e o seu QR'}</span>
            </span>
            {chev}
          </button>
          {(lembrete || lembreteLigado) && (
            <div className="c-li" style={{ cursor: 'default' }}>
              <span className="c-lico">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
                </svg>
              </span>
              <span className="c-col c-f1">
                <b className="c-b" id="lembrete-t">
                  Me lembrar {lembrete ? (lembrete.hoje ? 'hoje' : diaSemanaCurto(lembrete.em)) : 'hoje'}, 20h
                </b>
                <span className="c-xs c-mute">Pra separar o documento</span>
              </span>
              <button type="button" className={`c-sw${lembreteLigado ? ' on' : ''}`} aria-pressed={lembreteLigado} aria-labelledby="lembrete-t" onClick={alternarLembrete} />
            </div>
          )}
          {dica && (
            <Link className="c-li" href={R.dica(dica.id)}>
              <img className="c-av" src={fotoNutri(db, dica.autorId === 'roger' ? 'roger' : 'ana')} alt={`${dica.autorId === 'ambos' ? `${nomesNutris(db)}, nutricionistas` : `${nutri(db, dica.autorId).nome}, nutricionista`}`} />
              <span className="c-col c-f1">
                <b className="c-b">
                  {dica.autorId === 'ambos' ? nomesNutris(db) : nutri(db, dica.autorId).nome}: {dica.titulo.charAt(0).toLowerCase() + dica.titulo.slice(1)}
                </b>
                <span className="c-xs c-mute">{dica.aviso}</span>
              </span>
              {chev}
            </Link>
          )}
        </div>
      </>
    )
  }

  // ───── painel da aula aberta (como foco): escolher ou trocar a turma
  const aulaFoco = () => (
    <>
      {foco.estado === 'cupom' ? null : (
        <p className="c-sm">Escolha a turma e o cupom com QR sai na hora. Conta como treino{modo.completo ? `, +${XP.treino} XP` : ''}.</p>
      )}
      <button type="button" className="c-btn xl" onClick={() => setFolha({ tipo: 'turma', r: foco })} aria-haspopup="dialog" disabled={foco.estado === 'usado'}>
        {foco.estado === 'cupom' ? 'Trocar turma' : 'Escolher turma'}
      </button>
    </>
  )

  // ───── painel da academia (como foco): ativar ou mostrar até quando vale
  const academiaFoco = () =>
    foco.estado === 'ativar' ? (
      <button type="button" className="c-btn xl" onClick={() => setFolha({ tipo: 'academia', r: foco })} aria-haspopup="dialog">
        Ativar {foco.faixa === 'premium' ? '1 mês' : '1 semana'}
      </button>
    ) : null

  // ───── os outros prêmios que esperam
  const aula = outros.find((r) => tipoResgate(r) === 'aula')
  const academias = outros.filter((r) => tipoResgate(r) === 'academia')
  const fisicos = outros.filter((r) => tipoResgate(r) === 'fisico')

  const cupomAula = (r: Reward) => {
    const c = r.couponId ? db.coupons.find((x) => x.id === r.couponId) : null
    const ev = c?.eventId ? db.events.find((e) => e.id === c.eventId) : null
    const prof = c?.profissionalId ? db.professionals.find((p) => p.id === c.profissionalId) : null
    const place = ev?.placeId ? db.places.find((p) => p.id === ev.placeId) : null
    if (!c || !ev) {
      return (
        <>
          <div className="c-sec">
            <h2 className="c-st">Aula aberta</h2>
            <Link className="c-lk" href={R.profissionais}>
              Ver professores
            </Link>
          </div>
          <section className="c-card" aria-label={`Aula aberta${modo.completo ? `, prêmio do nível ${r.nivel} da trilha grátis` : ''}`} style={{ gap: 12 }}>
            <div className="c-row" style={{ gap: 12 }}>
              <span className="c-lico g" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
                  <circle cx="17" cy="9" r="2.5" />
                </svg>
              </span>
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-lbl">{modo.completo ? `Nível ${r.nivel} · trilha grátis` : 'Trilha grátis'}</span>
                <b className="c-sm">Natação, corrida ou funcional</b>
                <span className="c-xs c-mute">Escolhe a turma e o cupom com QR sai na hora</span>
              </span>
            </div>
            <button type="button" className="c-btn sec in" onClick={() => setFolha({ tipo: 'turma', r })} aria-haspopup="dialog">
              Escolher turma
            </button>
          </section>
        </>
      )
    }
    return (
      <>
        <div className="c-sec">
          <h2 className="c-st">Cupom da aula aberta</h2>
          <button type="button" className="c-lk" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={() => setFolha({ tipo: 'turma', r })} aria-haspopup="dialog">
            Trocar turma
          </button>
        </div>
        <section className="c-card" aria-label={`Cupom da aula aberta${modo.completo ? `, prêmio do nível ${r.nivel} da trilha grátis` : ''}`}>
          <div className="c-row" style={{ gap: 14 }}>
            <button type="button" onClick={() => setFolha({ tipo: 'qr', r })} aria-label="Ampliar o QR do cupom da aula aberta" style={{ width: 92, height: 92, flex: 'none', padding: 6, borderRadius: 'calc(var(--c-r2) * .85)', background: 'var(--c-on-photo)', display: 'flex', border: 0, cursor: 'pointer' }}>
              <QR value={c.qr} size={80} margin={0} radius={0} bg="transparent" fg="#000000" label="QR do cupom da aula aberta" />
            </button>
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-lbl">{modo.completo ? `Nível ${r.nivel} · trilha grátis` : 'Trilha grátis'}</span>
              <span className="c-num c-tn" style={{ fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))', letterSpacing: '.04em' }}>
                {c.codigo}
              </span>
              <span className="c-xs c-mute">Uso único · vale até {dataCurta(db, c.validoAte)}</span>
              <span className="c-xs c-b">
                {nomeModalidade(ev.modalidade) || ev.titulo} · {quandoEvento(ev.inicio)}
              </span>
            </div>
          </div>
          {ev.modalidade === 'natacao' && (
            <p className="c-row c-xs" role="note" style={{ gap: 8, alignItems: 'flex-start', padding: '8px 10px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
                <path d="M12 3.5L2.5 20h19z" />
                <path d="M12 10v4.5M12 17.4v.1" />
              </svg>
              <span className="c-f1">Aula só em piscina com guarda-vidas. Avise o professor se você não sabe nadar.</span>
            </p>
          )}
          {prof && (
            <Link className="c-row" href={R.profissional(prof.id)} aria-label={`Sua turma: ${prof.nome}, ${prof.profissao.toLowerCase()}, registro verificado ${prof.registro}. Aula aberta ${quandoEvento(ev.inicio)}, ${place?.nome ?? ev.localTexto}. Conta como treino${modo.completo ? `, mais ${XP.treino} XP` : ''}`} style={{ gap: 12, minHeight: 64, margin: '0 -16px -16px', padding: '10px 16px 12px', borderTop: 'var(--c-bw) solid var(--c-div)', textDecoration: 'none', color: 'inherit' }}>
              <img className="c-av m" src={prof.foto} alt="" style={{ objectPosition: '50% 30%' }} />
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-row c-sb" style={{ gap: 8 }}>
                  <span className="c-sm c-b">
                    {prof.nome} · {prof.tipo === 'natacao' ? 'natação' : prof.tipo === 'corrida' ? 'corrida' : prof.tipo === 'personal' ? 'personal' : prof.profissao.toLowerCase()}
                  </span>
                  <XPTag xp={XP.treino} />
                </span>
                <span className="c-row c-xs c-b" style={{ gap: 4 }}>
                  {selo}
                  Registro verificado
                </span>
                <span className="c-xs c-mute c-tn">
                  {prof.registro} · {place ? `${place.nome.replace('Clube Raia Mansa', 'Clube')} ${place.bairro}` : ev.localTexto}
                </span>
              </span>
              {chev}
            </Link>
          )}
        </section>
      </>
    )
  }

  return (
    <Screen nav={false} padTop={24}>
      {cabecalho}
      <Ingresso db={db} r={foco} coupon={coupon} nivel={!modo.zen && modo.completo} atras={outros} onAmpliar={() => setFolha({ tipo: 'qr', r: foco })} />

      {tipo === 'fisico' && fisico()}
      {tipo === 'aula' && aulaFoco()}
      {tipo === 'academia' && academiaFoco()}

      {aula && cupomAula(aula)}

      {(academias.length > 0 || fisicos.length > 0) && (
        <div className="c-list">
          {academias.map((r) => (
            <div key={r.id} className="c-li" style={{ cursor: 'default' }}>
              <span aria-hidden="true" style={{ width: 44, height: 44, flex: 'none', position: 'relative', overflow: 'hidden', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
                <img src="/fotos/academia.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '40% 45%' }} />
              </span>
              <span className="c-col c-f1">
                <b className="c-b">{nomePremio(db, r)}</b>
                <span className="c-xs c-mute">
                  {r.estado === 'ativado' && r.ativoAte
                    ? `Ativa até ${diaSemanaCurto(r.ativoAte)}`
                    : `${modo.completo ? `Nível ${r.nivel} · ` : ''}${r.faixa === 'premium' ? 'a semana grátis vira 1 mês · ' : ''}os ${r.faixa === 'premium' ? '30' : '7'} dias começam quando você ativar`}
                </span>
              </span>
              {r.estado === 'ativado' ? (
                <Link className="c-btn sec sm in" href={R.resgate(r.id)}>
                  Ver cupom
                </Link>
              ) : (
                <button type="button" className="c-btn sec sm in" aria-label={`Ativar ${nomePremio(db, r)} parceira`} onClick={() => setFolha({ tipo: 'academia', r })} aria-haspopup="dialog">
                  Ativar
                </button>
              )}
            </div>
          ))}
          {fisicos.map((r) => (
            <Link key={r.id} className="c-li" href={R.resgate(r.id)}>
              <ArteMini db={db} r={r} />
              <span className="c-col c-f1">
                <b className="c-b">{nomePremio(db, r)}</b>
                <span className="c-xs c-mute">
                  {r.faixa === 'premium' ? 'Premium · ' : ''}
                  {r.retirarAPartirDe && ms(r.retirarAPartirDe) > ms(db.clock) ? `retira a partir de ${diaSemanaCurto(r.retirarAPartirDe)}` : 'pronto pra retirar'}
                </span>
              </span>
              {chev}
            </Link>
          ))}
        </div>
      )}

      <QRSheet open={folha?.tipo === 'qr'} onClose={fechar} r={folha?.tipo === 'qr' ? folha.r : null} coupon={folha?.tipo === 'qr' && folha.r.couponId ? (db.coupons.find((c) => c.id === folha.r.couponId) ?? null) : null} />
      <TurmaSheet open={folha?.tipo === 'turma'} onClose={fechar} r={folha?.tipo === 'turma' ? folha.r : null} />
      <AcademiaSheet open={folha?.tipo === 'academia'} onClose={fechar} r={folha?.tipo === 'academia' ? folha.r : null} />
      <AutorizarSheet open={folha?.tipo === 'autorizar'} onClose={fechar} r={folha?.tipo === 'autorizar' ? folha.r : null} coupon={coupon} />
      <AvisarSheet open={folha?.tipo === 'avisar'} onClose={fechar} texto={folha?.tipo === 'avisar' ? avisoTexto(db, folha.r) : ''} />
    </Screen>
  )
}

/** Texto pronto do recado no mural. */
function avisoTexto(db: DB, r: Reward) {
  const aj = ajustesResgate(db)
  const onde = aj.combinado[r.id]?.onde ?? aj.onde
  const ev = encontroDeRetirada(db, r.retirarAPartirDe)
  const ponto = pontosDeRetirada(db).find((p) => p.id === onde)
  const coisa = r.refs.includes('fisico:bone') ? 'o boné' : 'a pulseira'
  if (onde === 'encontro' && ev) return `Vou retirar ${coisa} no encontro TB3 ${quandoFalar(db, ev.inicio)}, ${horaCurta(ev.inicio)}, ${ev.localTexto}. Bora junto?`
  if (ponto) return `Vou retirar ${coisa} na ${ponto.nome}. Alguém mais vai?`
  return `Chegou ${coisa} do TB3! Quem vai retirar junto?`
}

export default function ResgatePage() {
  return (
    <Suspense fallback={<ScreenSkeleton nav={false} header="interna" />}>
      <Resgate />
    </Suspense>
  )
}

