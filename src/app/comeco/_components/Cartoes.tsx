'use client'
// Os cartões do Início de quem começa (CComeco): plano da semana, treinar junto, convite/próximo treino,
// dica do dia, sua semana e o passe (Leve: marcos de verdade, sem XP).
import Link from 'next/link'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { useDB, useMe } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { answerInvite, ms, rsvp } from '@/lib/economy'
import { useModoJogo, useToast, XPTag } from '@/components'
import type { Modalidade, Person } from '@/lib/types'
import { FigIcone, PinCadeado } from './FigIcone'
import { OutroDiaSheet, MudarSheet } from './Folhas'
import { MINUTOS_DE, PALAVRA, cartaoTreino, ele, figurinhaDoTreino, frasePlano, naDia, plano, proximaFigurinha, proximoPremioReal, treinarJunto, diaNome } from '../_lib/comeco'
import { juntar, quando } from '../../cadastro/_lib/entrada'
import { art, deArt, gEu } from '@/lib/pessoa'

const fs = (px: number) => `calc(${px}px * var(--c-dz) * var(--c-fs))`
const FOTO_ALT: Record<string, string> = {
  '/fotos/caminhada.jpg': 'Duas pessoas caminhando num parque',
  '/fotos/hero.jpg': 'Três amigos correndo juntos ao amanhecer',
  '/fotos/academia.jpg': 'Pessoa treinando na academia',
}
const Chama = ({ acesa, size = 16 }: { acesa: boolean; size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={acesa ? 'var(--c-fire)' : 'none'} stroke={acesa ? 'var(--c-fire)' : 'var(--c-mute)'} strokeWidth="2" strokeLinejoin="round" style={{ marginTop: 2, flex: 'none' }}>
    <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
  </svg>
)
const Check = ({ size = 16, sw = 3.5 }: { size?: number; sw?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5 9-10" />
  </svg>
)

// ─────────────────────────── 1. plano da semana ───────────────────────────
export function PlanoSemana() {
  const { db } = useDB()
  const modo = useModoJogo()
  const pl = plano(db)
  const w = PALAVRA[pl.modalidade]
  const frase = frasePlano(pl)
  const fig = proximaFigurinha(db)
  const faltam = Math.max(0, pl.meta - pl.feitas)
  const foto = pl.rotina?.rotina.foto ?? '/fotos/caminhada.jpg'
  const grade = pl.meta === 2 || pl.meta === 4 ? 'c-g2' : 'c-g3'
  const ordinal = (n: number) => `${n}${w.fem ? 'ª' : 'º'} ${w.nome}`
  return (
    <section className="c-card ph c-w" aria-label="Seu plano desta semana">
      <div className="c-photo" style={{ height: 'calc(150px * var(--c-fs))', border: 0, borderRadius: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto} alt={FOTO_ALT[foto] ?? `Foto da rotina ${pl.rotina?.rotina.titulo ?? ''}`} style={{ objectPosition: '70% 40%' }} />
        <div className="c-row c-sb" style={{ position: 'absolute', top: 12, left: 14, right: 14 }}>
          <span className="c-tag ov">Seu plano desta semana</span>
          <span className="c-tag ov">
            {pl.feitas} de {pl.meta}
          </span>
        </div>
        <div className="c-row" style={{ position: 'absolute', left: 16, right: 16, bottom: 8, gap: 10, alignItems: 'flex-end' }}>
          <span className="c-num" style={{ fontSize: fs(84), lineHeight: 0.86, color: '#FFFFFF', textShadow: '0 2px 14px rgba(0,0,0,.45)' }}>
            {pl.minutosPorTreino}
          </span>
          <span className="c-col c-f1" style={{ paddingBottom: 6, gap: 2 }}>
            <span className="c-d c-h2" style={{ color: '#FFFFFF' }}>
              minutos de {MINUTOS_DE[pl.modalidade]}
            </span>
            <span className="c-xs" style={{ color: '#FFFFFF' }}>
              no seu ritmo, {pl.meta} {pl.meta === 1 ? 'vez' : 'vezes'} na semana
            </span>
          </span>
        </div>
      </div>
      <div className="c-col" style={{ padding: '14px 16px 16px', gap: 12 }}>
        <ol className={grade} aria-label={`${cap1(porN(pl.meta))} ${w.plural} da semana`} style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          {pl.itens.map((it) =>
            it.feito && it.dia ? (
              <li
                key={it.n}
                className="c-col c-ctr"
                aria-label={`${ordinal(it.n)}: feita ${naDia(it.dia)}, ${it.junto ? 'junto' : gEu(db, 'sozinho', 'sozinha')}`}
                style={{ gap: 6, padding: '10px 4px 9px', borderRadius: 'var(--c-r2)', border: `var(--c-bw) solid var(${it.junto ? '--c-grp' : '--c-solo'})`, background: `var(${it.junto ? '--c-grp-soft' : '--c-solo-soft'})` }}
              >
                <span className={`c-dayck ${it.junto ? 'g' : 's'}`} aria-hidden="true">
                  <Check />
                </span>
                <span className="c-sm c-b">{diaNome(it.dia)}</span>
                <span className={`c-xs c-b ${it.junto ? 'c-tg' : 'c-ts'}`}>
                  {w.fem ? 'feita' : 'feito'} · {it.junto ? 'junto' : gEu(db, 'sozinho', 'sozinha')}
                </span>
              </li>
            ) : (
              <li key={it.n} className="c-col c-ctr" aria-label={`${ordinal(it.n)}: ${pl.ate}`} style={{ gap: 6, padding: '10px 4px 9px', borderRadius: 'var(--c-r2)', border: 'var(--c-bw) solid var(--c-line2)', background: 'var(--c-ctl)' }}>
                <span className="c-dayck c-num" aria-hidden="true" style={{ borderStyle: 'dashed', color: 'var(--c-text)', fontSize: fs(18) }}>
                  {it.n}
                </span>
                <span className="c-sm c-b">{ordinal(it.n)}</span>
                <span className="c-xs c-mute">{pl.ate}</span>
              </li>
            ),
          )}
        </ol>
        <p className="c-mute" style={{ lineHeight: 1.45 }}>
          {frase.texto} <b style={{ color: 'var(--c-text)' }}>{frase.forte}</b>
        </p>
        {/* Leve e Completo: a chama (acende quando fecha a semana) e a próxima figurinha do álbum, sem XP */}
        {modo.passe && (
          <div className="c-row" style={{ gap: 14, padding: '10px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
            {fig ? (
              <div
                className="c-fig sm soon"
                role="img"
                aria-label={`Figurinha ${fig.nome}, ${fig.numero} de ${fig.total} do álbum, ainda não ganha: ${fig.treinos <= Math.max(1, faltam) ? `chega até a ${ordinal(Math.min(pl.meta, pl.feitas + fig.treinos))}` : `faltam uns ${fig.treinos} treinos`}`}
              >
                <FigIcone icone={fig.icone} size={26} />
                <PinCadeado />
              </div>
            ) : (
              <div className="c-fig sm a" role="img" aria-label="Álbum da temporada completo">
                <FigIcone icone="trofeu" size={26} />
              </div>
            )}
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-row c-b" style={{ gap: 6, alignItems: 'flex-start' }}>
                <Chama acesa={pl.fechou} />
                <span>{pl.fechou ? `Fechou ${pl.meta === 1 ? 'a semana' : `as ${pl.meta}`}: a chama acendeu` : `Fecha ${pl.meta === 1 ? 'a semana' : `as ${pl.meta}`} e a chama acende`}</span>
              </span>
              {fig ? (
                <span className="c-xs c-mute">
                  {fig.treinos <= Math.max(1, faltam) && !pl.fechou ? 'Até lá vem a figurinha ' : 'Próxima figurinha: '}
                  <b style={{ color: 'var(--c-text)' }}>{fig.nome}</b> · álbum {fig.numero}/{fig.total}
                  {fig.treinos > Math.max(1, faltam) || pl.fechou ? ` · faltam uns ${fig.treinos} treinos` : ''}
                </span>
              ) : (
                <span className="c-xs c-mute">Álbum da temporada completo. Boa demais!</span>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
const NUM = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete']
const porN = (n: number) => (n === 1 ? 'a' : (NUM[n] ?? String(n)))
const cap1 = (s: string) => (s === 'a' ? 'A' : s.charAt(0).toUpperCase() + s.slice(1))

// ─────────────────────────── 2. treinar junto ───────────────────────────
export function TreinarJunto() {
  const { db } = useDB()
  const modo = useModoJogo()
  const ct = cartaoTreino(db)
  const pl = plano(db)
  const tj = treinarJunto(db, ct?.session.id ?? null)
  const w = PALAVRA[pl.modalidade]
  const sozinho = pl.modalidade === 'academia' ? R.academia : pl.modalidade === 'natacao' ? R.natacao : `${R.aoVivo}?sozinho=1&mod=${pl.modalidade}`
  const btnP: CSSProperties = { height: 'auto', minHeight: 44, padding: '6px 8px', gap: 6, whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.1, fontSize: fs(16) }
  return (
    <section className="c-card c-w" aria-label="Treinar junto">
      {tj.amigos.length > 0 && (
        <div className="c-row" style={{ gap: 10 }}>
          <span className="c-stk" aria-hidden="true">
            {tj.amigos.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} className="c-av s" src={p.foto} alt="" />
            ))}
          </span>
          <span className="c-xs c-mute c-f1">
            <b style={{ color: 'var(--c-text)' }}>{juntar(tj.amigos.map((p) => p.nome))}</b> também {tj.amigos.length === 1 ? 'tá' : 'tão'} no app
          </span>
        </div>
      )}
      <Link className="c-btn xl" href={R.treinar} style={{ marginTop: tj.amigos.length ? -2 : 0, height: 'auto', minHeight: 'var(--c-bxl)', padding: '8px 16px', whiteSpace: 'normal', textAlign: 'center', fontSize: fs(23) }}>
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
        </svg>
        Chamar alguém e {w.verbo}
      </Link>
      <div className="c-g2">
        <Link className="c-btn sec sm" href={R.entrar} style={btnP}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
            <path d="M14 14h2v2h-2zM20 14v2M14 20h2M18 18h2v2" />
          </svg>
          Entrar com QR
        </Link>
        <Link className="c-btn sec sm" href={sozinho} style={btnP}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-solo-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="14" cy="5" r="2" />
            <path d="M6 12l4-3 3 3 3 1M10 9l-1 6 4 2 1 4M9 15l-4 3" />
          </svg>
          {cap1(w.verbo)}{` ${gEu(db, 'sozinho', 'sozinha')}`}
        </Link>
      </div>
      {/* Leve: a dica do Completo numa linha. Completo: o quanto vale junto. Zen: nada de jogo */}
      {modo.leve && (
        <div className="c-row c-sb" style={{ margin: '-8px 0 -12px', gap: 8 }}>
          <span className="c-xs c-mute">
            <b style={{ color: 'var(--c-text)' }}>Modo Leve</b>
            {tj.xpJunto > 0 ? (
              <>
                {' '}
                · no Completo, valia <b style={{ color: 'var(--c-text)' }}>+{tj.xpJunto} XP</b>
              </>
            ) : (
              ' · passe e figurinhas, sem números'
            )}
          </span>
          <Link className="c-lk" href={R.jogo}>
            Ver modos
          </Link>
        </div>
      )}
      {modo.completo && tj.xpJunto > 0 && (
        <div className="c-row c-sb" style={{ margin: '-8px 0 -12px', gap: 8, minHeight: 44 }}>
          <span className="c-xs c-mute">Indo junto, {pl.modalidade === 'caminhada' ? 'a caminhada' : 'o treino'} vale</span>
          <XPTag xp={tj.xpJunto} />
        </div>
      )}
    </section>
  )
}

// ─────────────────────────── 3. convite / próximo treino ───────────────────────────
const NOME_MOD: Record<Modalidade, string> = { corrida: 'Corrida', caminhada: 'Caminhada', academia: 'Academia', natacao: 'Natação', funcional: 'Funcional', 'em-casa': 'Treino em casa' }
const artigo = (p: Person) => art(p)

export function ProximoTreino() {
  const { db, update } = useDB()
  const eu = useMe()
  const modo = useModoJogo()
  const toast = useToast()
  const [outro, setOutro] = useState(false)
  const [mudar, setMudar] = useState(false)
  const ct = cartaoTreino(db)
  const pl = plano(db)

  if (!ct) {
    return (
      <section className="c-card hi c-w" aria-label="Próximo treino">
        <div className="c-wh">
          <span className="c-lbl">Próximo treino</span>
        </div>
        <div className="c-col" style={{ gap: 4 }}>
          <h2 className="c-d c-h2">Nada marcado ainda</h2>
          <span className="c-mute c-sm">Marca um dia na agenda e o grupo recebe o convite. Sozinho também vale.</span>
        </div>
        <div className="c-g2">
          <Link className="c-btn sec" href={R.agenda}>
            Marcar na agenda
          </Link>
          <Link className="c-btn sec" href={R.treinar}>
            Abrir uma sala
          </Link>
        </div>
      </section>
    )
  }

  const s = ct.session
  const de = ct.de
  const w = PALAVRA[s.modalidade]
  const nome = de?.nome ?? 'O grupo'
  const fig = modo.passe ? figurinhaDoTreino(db, s.id) : null
  const conta = s.modalidade === pl.modalidade && pl.feitas < pl.meta ? `Conta como sua ${pl.feitas + 1}${w.fem ? 'ª' : 'º'} ${w.nome}.` : 'Conta pra sua semana.'
  const ritmo = ct.invite?.texto && /ritmo/i.test(ct.invite.texto) && de ? `${ele(de)} vai no seu ritmo.` : ct.invite?.texto ? `“${ct.invite.texto}”` : ''
  const quandoTxt = quando(db, s.inicio)
  const perto = Math.round((ms(s.inicio) - ms(db.clock)) / 60000)

  const euVou = () => {
    let xp = 0
    update((d) => {
      const antes = d.xpEvents.length
      if (ct.invite) answerInvite(d, ct.invite.id, true)
      else rsvp(d, s.id, 'vou')
      // o +10 do "Eu vou" (só em treino de grupo) é a economia que decide
      xp = d.xpEvents.slice(antes).filter((e) => e.tipo === 'eu-vou').reduce((t, e) => t + e.xp, 0)
    })
    toast(
      <>
        Combinado: <b>{quandoTxt.replace(/^./, (c) => c.toLowerCase())}</b>
        {de ? ` com ${artigo(de)} ${de.nome}` : ''}
        {modo.completo && xp ? ` · +${xp} XP` : ''}
      </>,
    )
  }

  const titulo =
    ct.tipo === 'convite' ? `${nome} te chamou pra ${w.verbo}` : ct.tipo === 'sugerido' ? `${NOME_MOD[s.modalidade]} com ${de ? `${artigo(de)} ${de.nome}` : 'o grupo'}` : s.titulo
  const sub =
    ct.tipo === 'convite'
      ? `${ritmo} ${conta}`.trim()
      : ct.tipo === 'sugerido'
        ? `Você sugeriu esse dia. ${de ? `Esperando ${artigo(de)} ${de.nome} responder.` : ''}`
        : ct.quem.length
          ? `Você vai com ${juntar(ct.quem.map((p) => p.nome))}. ${conta}`
          : `Você confirmou. ${conta}`
  const rotulo = ct.tipo === 'convite' ? `Convite pra ${w.verbo}` : ct.tipo === 'sugerido' ? 'Você sugeriu' : 'Próximo treino'
  const pessoa = de ?? ct.quem[0] ?? null

  return (
    <section className="c-card hi c-w" aria-label={ct.tipo === 'convite' && de ? `Convite d${artigo(de)} ${de.nome} pra ${w.verbo}` : 'Próximo treino'}>
      <div className="c-wh">
        <span className="c-lbl">{rotulo}</span>
        {ct.tipo === 'convite' && ct.novo && <span className="c-tag sel">novo</span>}
        {ct.tipo === 'confirmado' && <span className="c-tag sel">confirmado</span>}
      </div>
      <div className="c-row" style={{ gap: 14 }}>
        <div className="c-stk">
          {pessoa && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="c-av l g" src={pessoa.foto} alt={pessoa.papel === 'nutricionista' ? `${pessoa.nome}, nutricionista` : pessoa.nome} />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-av l me" src={eu.foto} alt="Você" />
        </div>
        <div className="c-col c-f1" style={{ gap: 3 }}>
          <h2 className="c-d c-h2">{titulo}</h2>
          <span className="c-mute c-sm">{sub}</span>
        </div>
      </div>
      <div className="c-row c-wrap" style={{ gap: 6 }}>
        <Tag icone={<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>}>{quandoTxt}</Tag>
        {s.localTexto && <Tag icone={<><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>}>{s.localTexto}</Tag>}
        <Tag icone={<><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M10 2h4" /></>}>{s.duracaoMin} min</Tag>
      </div>
      {ct.tipo === 'convite' ? (
        <div className="c-g2">
          <button type="button" className="c-btn sec" aria-pressed="false" onClick={euVou}>
            Eu vou
          </button>
          <button type="button" className="c-btn sec" aria-pressed="false" onClick={() => setOutro(true)}>
            Outro dia
          </button>
        </div>
      ) : (
        <div className="c-row c-sb" style={{ gap: 10 }}>
          <span className="c-conf">
            <i>
              <Check size={14} />
            </i>
            {ct.tipo === 'sugerido' ? 'Você vai' : 'Confirmado'}
          </span>
          <button type="button" className="c-btn sec sm" onClick={() => setMudar(true)} style={{ width: 'auto', padding: '0 18px' }}>
            Mudar
          </button>
        </div>
      )}
      {/* treino de hoje que já abriu (ou começa em até 90 min): entra direto na sala */}
      {ct.tipo !== 'convite' && (s.status === 'aberta' || s.status === 'ao-vivo' || (perto >= 0 && perto <= 90)) && (
        <Link className="c-btn" href={`${R.treinar}?sala=${encodeURIComponent(s.id)}`}>
          Entrar na sala
        </Link>
      )}
      {/* a figurinha que esse treino já entrega (Leve e Completo; no Completo, com o XP) */}
      {fig && (fig.figurinha || fig.proxima) && (
        <div className="c-row" style={{ gap: 12, marginTop: -2 }}>
          <div className="c-fig sm soon" aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 2, padding: 2 }}>
            <FigIcone icone={(fig.figurinha ?? fig.proxima)!.icone} size={20} />
          </div>
          <span className="c-xs c-mute c-f1">
            {fig.figurinha ? (
              <>
                {fig.previsao.linhas.some((l) => l.tipo === 'junto') ? 'Indo junto, a' : 'Indo, a'} <b style={{ color: 'var(--c-text)' }}>{fig.figurinha.nome}</b> já vem nessa
              </>
            ) : (
              <>
                Mais perto da <b style={{ color: 'var(--c-text)' }}>{fig.proxima!.nome}</b>, a próxima do álbum
              </>
            )}
          </span>
          {modo.completo && fig.previsao.total > 0 && <XPTag xp={fig.previsao.total} />}
        </div>
      )}
      <OutroDiaSheet open={outro} onClose={() => setOutro(false)} card={ct} />
      <MudarSheet open={mudar} onClose={() => setMudar(false)} card={ct} onOutroDia={() => setOutro(true)} />
    </section>
  )
}

function Tag({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <span className="c-tag" style={{ height: 32, padding: '0 12px', gap: 6, fontSize: 'calc(13px * var(--c-fs))' }}>
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-grp-t)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {icone}
      </svg>
      {children}
    </span>
  )
}

// ─────────────────────────── 4. dica do dia ───────────────────────────
export function DicaDoDia() {
  const { db } = useDB()
  const tip = S.dicaDoDia(db)
  if (!tip) return null
  const autor = S.pessoa(db, tip.autorId)
  const primeira = !db.tips.some((t) => t.lidaEm)
  const rotulo = `${primeira ? 'Primeira dica' : 'Dica do dia'}${autor ? ` · ${autor.nome}` : ''}`
  return (
    <section className="c-card inv c-w" aria-label={`${primeira ? 'Primeira dica' : 'Dica do dia'}${autor ? ` ${deArt(autor)} ${autor.nome}` : ''}`} style={{ overflow: 'hidden' }}>
      <svg aria-hidden="true" width="76" height="76" viewBox="0 0 24 24" fill="var(--c-inv-mute)" style={{ position: 'absolute', right: 12, top: 10, opacity: 0.12 }}>
        <path d="M4 17c0-5 2-8 6-10l1 2c-2 1-3 3-3 4h3v6H4zM13 17c0-5 2-8 6-10l1 2c-2 1-3 3-3 4h3v6h-7z" />
      </svg>
      <Link href={R.dica(tip.id)} className="c-row" aria-label={`${rotulo}: ${tip.titulo}. Ler a dica`} style={{ gap: 12, color: 'inherit', textDecoration: 'none' }}>
        {autor && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="c-av m" src={autor.foto} alt={`${autor.nome}, nutricionista`} style={{ borderColor: 'var(--c-inv-line)' }} />
        )}
        <div className="c-col c-f1">
          <span className="c-lbl">{rotulo}</span>
          <span className="c-d c-h3">{tip.titulo}</span>
        </div>
      </Link>
      <p className="c-b c-lg" style={{ lineHeight: 1.4 }}>
        {tip.texto}
      </p>
      {tip.troca && (
        <div className="c-row" style={{ gap: 8 }} role="img" aria-label={`Trocar ${tip.troca.de.toLowerCase()} por ${tip.troca.para.toLowerCase()}`}>
          <span className="c-row c-sm c-b" style={{ gap: 6, height: 36, padding: '0 12px', borderRadius: 18, background: 'color-mix(in srgb, var(--c-inv-text) 8%, transparent)', color: 'var(--c-inv-mute)', textDecoration: 'line-through' }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 7h10l-1.5 14h-7zM12 7l2-4h3" />
            </svg>
            {tip.troca.de}
          </span>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--c-inv-sel)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
          <span className="c-row c-sm c-b" style={{ gap: 6, height: 36, padding: '0 14px', borderRadius: 18, background: 'var(--c-inv-grp)', color: 'var(--c-inv)' }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z" />
            </svg>
            {tip.troca.para}
          </span>
        </div>
      )}
      <div className="c-row c-sb" style={{ marginBottom: -12 }}>
        <span className="c-mute c-xs">{tip.aviso || 'Orientação geral, não substitui consulta.'}</span>
        <Link className="c-lk" href={R.dicas}>
          Mais dicas
        </Link>
      </div>
    </section>
  )
}

// ─────────────────────────── 5. sua semana (pequeno) ───────────────────────────
export function SuaSemana() {
  const { db } = useDB()
  const pl = plano(db)
  const pct = Math.min(1, pl.metaMinutos ? pl.minutos / pl.metaMinutos : 0)
  const faltam = Math.max(0, pl.metaMinutos - pl.minutos)
  const C = 251.3
  return (
    <Link
      className="c-card c-w sm"
      href={R.evolucao}
      aria-label={`Sua semana: ${pl.minutos} de ${pl.metaMinutos} minutos em movimento. ${faltam ? `Faltam ${faltam} pra fechar.` : 'Fechou a semana.'} Ver evolução`}
      style={{ gap: 8 }}
    >
      <div className="c-wh">
        <span className="c-lbl">Sua semana</span>
      </div>
      <div style={{ position: 'relative', width: 76, height: 76, flex: 'none' }} aria-hidden="true">
        <svg width="76" height="76" viewBox="0 0 96 96" style={{ display: 'block', transform: 'rotate(-90deg)' }}>
          <circle cx="48" cy="48" r="40" fill="none" stroke="var(--c-card2)" strokeWidth="11" />
          {pct > 0 && <circle cx="48" cy="48" r="40" fill="none" stroke="var(--c-solo)" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(pct * C).toFixed(1)} ${C}`} />}
        </svg>
        <div className="c-col c-ctr" style={{ position: 'absolute', inset: 0, gap: 0 }}>
          <span className="c-num" style={{ fontSize: fs(30) }}>
            {pl.minutos}
          </span>
          <span className="c-xs c-mute">min</span>
        </div>
      </div>
      <span className="c-col c-mta" style={{ gap: 1 }}>
        <span className="c-sm c-b">{faltam ? `Faltam ${faltam} de ${pl.metaMinutos}` : `Meta de ${pl.metaMinutos} fechada`}</span>
        <span className="c-xs c-mute">cada uma soma {pl.minutosPorTreino}</span>
      </span>
    </Link>
  )
}

// ─────────────────────────── 6. passe (pequeno, Leve) ───────────────────────────
export function PasseLeve() {
  const { db } = useDB()
  const p = S.passe(db)
  const real = proximoPremioReal(db)
  const ganhos = p.gratisGanhos
  const t = p.temporada
  const aria = `Passe da Temporada ${t.nome}, trilha grátis: ${ganhos} prêmios já são seus. ${real ? `Próximo prêmio de verdade: ${real.desc || real.curto}, faltam uns ${real.treinos} treinos.` : 'Trilha grátis completa.'} Ver passe`
  return (
    <Link className="c-card c-w sm" href={R.passe} aria-label={aria} style={{ gap: 8 }}>
      <div className="c-wh">
        <span className="c-lbl">Passe · {t.nome}</span>
      </div>
      <span className="c-lico a" aria-hidden="true" style={{ width: 40, height: 40 }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="12" rx="9" ry="5.5" />
          <path d="M5 10.5c1.8 1.4 4.3 2.2 7 2.2s5.2-.8 7-2.2" />
          <path d="M10.5 15.2v2.3M13.5 15.2v2.3" />
        </svg>
      </span>
      <span className="c-col" style={{ gap: 1 }}>
        <span className="c-sm c-b">{real ? real.curto : 'Trilha grátis feita'}</span>
        <span className="c-xs c-mute">{real ? `faltam uns ${real.treinos} ${real.treinos === 1 ? 'treino' : 'treinos'}` : 'tudo da trilha grátis é seu'}</span>
      </span>
      <div className="c-bar a" aria-hidden="true" style={{ height: 6 }}>
        <i style={{ width: `${Math.round((real?.pct ?? 1) * 100)}%` }} />
      </div>
      <span className="c-xs c-mute c-mta">
        <b style={{ color: 'var(--c-text)' }}>{ganhos} prêmios</b> já são seus
      </span>
    </Link>
  )
}

