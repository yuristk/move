'use client'
// O vale do prêmio (CResgate): foto, arte, nome, estado, trava de treinos e o QR com o código.
// Atrás, em leque, os outros prêmios que esperam por você.
import type { CSSProperties, ReactNode } from 'react'
import { QR } from '@/components'
import type { Coupon, DB, Reward } from '@/lib/types'
import { horaCurta, ms } from '@/lib/economy'
import { IconeLinha, SvgBone, SvgCheck, SvgEstrela } from '@/app/premium/_components/arte'
import { dataCurta, detalhePremio, diaSemanaCurto, nomeModalidade, nomePremio, quandoEvento } from '@/app/premium/_lib/premio'
import { fotoDoPremio, tipoResgate, treinosDaTrava } from '../_lib/resgate'
import { gEu } from '@/lib/pessoa'

/** Pulseira de silicone com TB3 MOVE JUNTO em baixo-relevo, sobre a foto escurecida. Dourada: cores do escopo t-brasa. */
function PulseiraGrande({ dourada }: { dourada: boolean }) {
  const corpo = dourada ? 'var(--c-grp)' : '#000000'
  const dentro = dourada ? 'var(--c-grp3)' : '#000000'
  const texto = dourada ? 'var(--c-grp-ink)' : '#FFFFFF'
  const svg = (
    <svg role="img" aria-label={`Ilustração da pulseira TB3 ${dourada ? 'dourada' : 'preta'} de silicone, com TB3 Move Junto em baixo-relevo`} width="236" height="128" viewBox="0 0 236 128" style={{ position: 'absolute', left: 32, top: 27 }}>
      <defs>
        <radialGradient id="rg-luz" cx="50%" cy="55%" r="50%">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".30" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rg-sombra" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#000000" stopOpacity=".7" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rg-frente" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".26" />
          <stop offset=".35" stopColor="#FFFFFF" stopOpacity=".07" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rg-lado" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".16" />
          <stop offset=".22" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset=".78" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity=".12" />
        </linearGradient>
        <path id="rg-arco" d="M34 64 A84 30 0 0 0 202 64" />
      </defs>
      <ellipse cx="118" cy="62" rx="112" ry="60" fill="url(#rg-luz)" />
      <ellipse cx="118" cy="108" rx="92" ry="14" fill="url(#rg-sombra)" />
      <path d="M30 50 A88 32 0 0 1 206 50 L206 74 A88 32 0 0 0 30 74 Z" fill={dentro} fillOpacity=".92" />
      <path d="M30 50 A88 32 0 0 1 206 50 L206 74 A88 32 0 0 0 30 74 Z" fill="#FFFFFF" fillOpacity=".05" />
      <path d="M30 50 A88 32 0 0 0 206 50 L206 74 A88 32 0 0 1 30 74 Z" fill={corpo} />
      <path d="M30 50 A88 32 0 0 0 206 50 L206 74 A88 32 0 0 1 30 74 Z" fill="url(#rg-frente)" />
      <path d="M30 50 A88 32 0 0 0 206 50 L206 74 A88 32 0 0 1 30 74 Z" fill="url(#rg-lado)" />
      <ellipse cx="118" cy="50" rx="88" ry="32" fill="none" stroke="#FFFFFF" strokeOpacity=".42" strokeWidth="1.4" />
      <path d="M30 74 A88 32 0 0 0 206 74" fill="none" stroke="#FFFFFF" strokeOpacity=".14" strokeWidth="1" />
      <text fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="700" fontSize="12.5" letterSpacing="2.4" fill={texto} fillOpacity=".62">
        <textPath href="#rg-arco" startOffset="50%" textAnchor="middle">
          TB3 · MOVE JUNTO
        </textPath>
      </text>
    </svg>
  )
  return dourada ? (
    <span className="c-scope t-brasa a-laranja" style={{ position: 'absolute', inset: 0, background: 'none' }}>
      {svg}
    </span>
  ) : (
    svg
  )
}

/** Arte sobre a foto, por tipo de prêmio. */
function ArteNaFoto({ db, r }: { db: DB; r: Reward }) {
  const t = tipoResgate(r)
  if (t === 'fisico') {
    if (r.refs.includes('fisico:bone'))
      return (
        <span className="c-scope t-brasa a-laranja" style={{ position: 'absolute', left: 0, right: 0, top: 34, display: 'flex', justifyContent: 'center', background: 'none' }}>
          <SvgBone w={170} h={110} mt={0} />
        </span>
      )
    return <PulseiraGrande dourada={r.faixa === 'premium'} />
  }
  const grande: CSSProperties = { position: 'absolute', left: 16, right: 16, bottom: 14, color: '#FFFFFF', textShadow: '0 1px 8px rgba(0,0,0,.6)' }
  if (t === 'academia') {
    const c = r.couponId ? db.coupons.find((x) => x.id === r.couponId) : null
    const lugar = c?.placeIds[0] ? db.places.find((p) => p.id === c.placeIds[0]) : null
    return (
      <div className="c-col" style={{ ...grande, gap: 0 }}>
        <b className="c-num" style={{ fontSize: 'calc(44px * var(--c-dz))', lineHeight: 1 }}>{r.faixa === 'premium' ? '1 mês' : '7 dias'}</b>
        <span className="c-sm c-b">{lugar ? lugar.nome : 'na academia parceira'}</span>
      </div>
    )
  }
  if (t === 'aula') {
    return (
      <div className="c-row" style={{ ...grande, gap: 10 }}>
        <span className="c-lico" style={{ width: 52, height: 52, background: 'rgba(0,0,0,.45)', color: '#FFFFFF' }}>
          <IconeLinha nome="aula" size={26} sw={2.2} />
        </span>
        <span className="c-col" style={{ gap: 1 }}>
          <b className="c-sm">Aula em grupo</b>
          <span className="c-xs">natação, corrida ou funcional</span>
        </span>
      </div>
    )
  }
  return null
}

export interface IngressoProps {
  db: DB
  r: Reward
  coupon: Coupon | null
  /** mostra "Nível N" (fora do Zen) */
  nivel: boolean
  /** os outros prêmios que esperam (as cartas do leque) */
  atras: Reward[]
  onAmpliar: () => void
}

export function Ingresso({ db, r, coupon, nivel, atras, onAmpliar }: IngressoProps) {
  const t = tipoResgate(r)
  const foto = fotoDoPremio(r)
  const nome = nomePremio(db, r)
  const futuro = r.retirarAPartirDe && ms(r.retirarAPartirDe) > ms(db.clock)
  const ev = coupon?.eventId ? db.events.find((e) => e.id === coupon.eventId) : null
  const prof = coupon?.profissionalId ? db.professionals.find((p) => p.id === coupon.profissionalId) : null
  const ativoAte = r.ativoAte && ms(r.ativoAte) > ms(db.clock) ? r.ativoAte : null

  let tag: ReactNode = null
  let sub = ''
  if (t === 'fisico') {
    if (r.estado === 'retirado') {
      tag = (
        <span className="c-tag sel" style={{ gap: 4 }}>
          <SvgCheck size={12} sw={3.2} />
          Retirada
        </span>
      )
      sub = `${detalhePremio(db, r)} · retirada em ${dataCurta(db, r.retiradoEm ?? db.clock)}`
    } else if (futuro) {
      tag = <span className="c-tag lock">A partir de {dataCurta(db, r.retirarAPartirDe!)}</span>
      sub = `${detalhePremio(db, r)} · retira a partir de ${diaSemanaCurto(r.retirarAPartirDe!)}`
    } else {
      tag = (
        <span className="c-tag a" style={{ gap: 4 }}>
          <SvgCheck size={12} sw={3.2} />
          {r.refs.includes('fisico:bone') ? 'Pronto' : 'Pronta'}
        </span>
      )
      sub = `${detalhePremio(db, r)} · ${r.refs.includes('fisico:bone') ? 'pronto' : 'pronta'} desde ${dataCurta(db, r.retirarAPartirDe ?? r.abertoEm ?? r.ganhoEm ?? db.clock)}`
    }
  } else if (t === 'aula') {
    if (r.estado === 'cupom' && ev) {
      tag = (
        <span className="c-tag sel" style={{ gap: 4 }}>
          <SvgCheck size={12} sw={3.2} />
          Turma escolhida
        </span>
      )
      sub = `${nomeModalidade(ev.modalidade) || ev.titulo} · ${quandoEvento(ev.inicio)}${prof ? ` · ${prof.nome}` : ''}`
    } else if (r.estado === 'usado') {
      tag = <span className="c-tag sel">Usada</span>
      sub = 'Aula feita. Valeu como treino.'
    } else {
      tag = <span className="c-tag a">Escolher turma</span>
      sub = 'Natação, corrida ou funcional, com professor parceiro'
    }
  } else if (t === 'academia') {
    if (r.estado === 'ativado') {
      tag = ativoAte ? (
        <span className="c-tag sel" style={{ gap: 4 }}>
          <SvgCheck size={12} sw={3.2} />
          Ativa
        </span>
      ) : (
        <span className="c-tag lock">Usada</span>
      )
      sub = ativoAte ? `Ativa até ${diaSemanaCurto(ativoAte)}, ${horaCurta(ativoAte)}` : `Terminou em ${dataCurta(db, r.ativoAte ?? db.clock)}`
    } else {
      tag = <span className="c-tag a">Pronta pra ativar</span>
      sub = r.faixa === 'premium' ? 'A semana grátis vira 1 mês · os dias começam quando você ativar' : `Os 7 dias começam quando você ativar`
    }
  }

  const trava = t === 'fisico' && r.travaTreinos ? treinosDaTrava(db, r.travaTreinos) : null
  const feitos = trava ? trava.length : 0

  return (
    <section aria-label={`Seu vale: ${nome}`} style={{ position: 'relative', flex: 'none', margin: '-4px -18px 0', display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(180px 220px at 50% 44%, color-mix(in srgb, var(--c-grp) calc(20% * var(--c-glow)), transparent) 0%, transparent 100%), radial-gradient(140px 90px at 74% 82%, color-mix(in srgb, var(--c-acc) calc(16% * var(--c-glow)), transparent) 0%, transparent 100%)' }} />
      {atras.slice(0, 2).map((x, i) => {
        const f = fotoDoPremio(x)
        return (
          <div key={x.id} aria-hidden="true" className="c-card ph" style={{ position: 'absolute', top: 14, left: '50%', width: 270, height: 'calc(100% - 40px)', maxHeight: 358, marginLeft: -135, backgroundColor: 'var(--c-card)', borderColor: 'var(--c-line2)', transform: i === 0 ? 'translateX(-34px) rotate(-7deg)' : 'translateX(34px) rotate(6deg)', opacity: i === 0 ? 0.85 : 0.6 }}>
            <div className="c-photo" style={{ height: 120, border: 0, borderRadius: 0 }}>
              <img src={f.src} alt="" style={{ objectPosition: f.pos }} />
            </div>
          </div>
        )
      })}

      <article
        className="c-card ph"
        style={{
          width: 300,
          maxWidth: 'calc(100% - 36px)',
          flex: 'none',
          backgroundColor: 'var(--c-card)',
          WebkitMask: 'radial-gradient(circle at 0 152px, transparent 11px, var(--c-text) 11.5px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 152px, transparent 11px, var(--c-text) 11.5px) right / 51% 100% no-repeat',
          mask: 'radial-gradient(circle at 0 152px, transparent 11px, var(--c-text) 11.5px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 152px, transparent 11px, var(--c-text) 11.5px) right / 51% 100% no-repeat',
        }}
      >
        <div className="c-photo" style={{ height: 152, border: 0, borderRadius: 0, ['--c-photo-ov' as string]: 'linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.38) 45%, rgba(0,0,0,.6) 100%)' } as CSSProperties}>
          <img src={foto.src} alt="" style={{ objectPosition: foto.pos }} />
          <div className="c-row c-sb" style={{ position: 'absolute', top: 10, left: 10, right: 10, zIndex: 2 }}>
            {nivel ? (
              <span className="c-tag ov" style={{ gap: 5, letterSpacing: 0.6 }}>
                <SvgEstrela size={12} />
                Nível {r.nivel}
              </span>
            ) : (
              <span />
            )}
            <span className="c-tag ov" style={{ letterSpacing: 0.6 }}>
              {r.faixa === 'premium' ? 'Premium' : 'Trilha grátis'}
            </span>
          </div>
          <ArteNaFoto db={db} r={r} />
        </div>

        <div className="c-col" style={{ gap: 8, padding: '12px 16px 0' }}>
          <div className="c-col" style={{ gap: 2 }}>
            <div className="c-row c-sb" style={{ gap: 10 }}>
              <h2 className="c-d c-h2">{nome}</h2>
              {tag}
            </div>
            <span className="c-xs c-mute">{sub}</span>
          </div>
          {trava && r.travaTreinos ? (
            <div className="c-row" style={{ gap: 10 }}>
              <div className="c-steps c-f1" role="img" aria-label={`${feitos} de ${r.travaTreinos} treinos fora de casa: ${trava.filter(Boolean).length} em grupo e ${trava.filter((g) => !g).length} ${gEu(db, 'sozinho', 'sozinha')}`} style={{ gap: 4 }}>
                {Array.from({ length: r.travaTreinos }, (_, i) => (
                  <i key={i} className={i >= feitos ? 'nx' : trava[i] ? undefined : 's'} />
                ))}
              </div>
              <span className="c-xs c-b c-tn">
                {feitos}/{r.travaTreinos} treinos fora de casa
              </span>
            </div>
          ) : null}
        </div>

        {coupon ? (
          <div className="c-row" style={{ gap: 14, padding: '12px 16px 14px', marginTop: 12, borderTop: '1.5px dashed var(--c-line2)', alignItems: 'flex-start' }}>
            <span style={{ width: 100, height: 100, flex: 'none', padding: 7, borderRadius: 'calc(var(--c-r2) * .85)', background: 'var(--c-on-photo)', display: 'flex' }}>
              <QR value={coupon.qr} size={86} margin={0} radius={0} bg="transparent" fg="#000000" label={`QR de ${t === 'fisico' ? 'retirada' : 'uso'}: ${nome}`} />
            </span>
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-lbl">Código</span>
              <span className="c-num c-tn" style={{ fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))', letterSpacing: '.04em' }}>
                {coupon.codigo}
              </span>
              <span className="c-xs c-mute">{coupon.usado ? `Usado em ${dataCurta(db, coupon.usadoEm ?? db.clock)}` : `Vale até ${dataCurta(db, coupon.validoAte)}`}</span>
              <button type="button" className="c-lk" onClick={onAmpliar} style={{ margin: '0 0 -10px', alignSelf: 'flex-start', background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
                Ampliar QR
              </button>
            </div>
          </div>
        ) : (
          <p className="c-row c-xs c-mute" style={{ gap: 10, padding: '12px 16px 14px', marginTop: 12, borderTop: '1.5px dashed var(--c-line2)', alignItems: 'center' }}>
            <span className="c-lico" aria-hidden="true" style={{ width: 34, height: 34 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4" width="6" height="6" rx="1" />
                <rect x="14" y="4" width="6" height="6" rx="1" />
                <rect x="4" y="14" width="6" height="6" rx="1" />
                <path d="M14 14h2v2M20 14v6h-6" />
              </svg>
            </span>
            <span className="c-f1">{t === 'fisico' ? 'O vale com QR sai quando você combinar onde retirar.' : t === 'aula' ? 'O cupom com QR sai quando você escolher a turma.' : 'O cupom com QR sai quando você ativar.'}</span>
          </p>
        )}
      </article>
    </section>
  )
}
