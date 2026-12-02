'use client'
// CCadastro · /cadastro — passo 2 de 3: "Monta teu perfil" (foto, nome, nascimento 18+, modalidades, dias por
// semana, momento de hoje) e "Escolha seu visual" (tema, cor e modo de jogo, aplicados ao vivo).
// Continuar salva o perfil e vai pras permissões; Pular volta o visual ao padrão e segue.
import { useRouter } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { seedDB } from '@/data/seed'
import { Screen, ScreenSkeleton } from '@/components'
import type { Person } from '@/lib/types'
import { PassosHeader } from './_components/Passos'
import { Visual } from './_components/Visual'
import { FotoSheet } from './_components/FotoSheet'
import { DIAS_OPCOES, MODALIDADES_FOTO, MODALIDADES_OPT, formDe, mascaraData, salvarPerfil, validar, type Erros, type Escolha, type FormPerfil } from './_lib/cadastro'
import { MOMENTOS, amigosNoApp, ele, genteQueTreinaJunto, juntar, noGrupo, quemTeEspera } from './_lib/entrada'
import { eles } from '@/lib/pessoa'

const fs = (px: number) => `calc(${px}px * var(--c-dz) * var(--c-fs))`

const ICONE_OPT: Record<string, ReactNode> = {
  natacao: (
    <>
      <circle cx="16.5" cy="6" r="2" />
      <path d="M6 12.5l4-3.5 3 2.5 3.5-2" />
      <path d="M3 16.5c1.5 0 2.5-1 4.5-1s3 1 4.5 1 2.5-1 4.5-1 3 1 4.5 1M3 20.5c1.5 0 2.5-1 4.5-1s3 1 4.5 1 2.5-1 4.5-1 3 1 4.5 1" />
    </>
  ),
  bike: (
    <>
      <circle cx="5.5" cy="16.5" r="3.5" />
      <circle cx="18.5" cy="16.5" r="3.5" />
      <path d="M5.5 16.5L9 9h6l3.5 7.5M9 9l3.5 7.5h-7M14 5.5h2.5L18 9" />
    </>
  ),
  'em-casa': <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
}
const ICONE_MOMENTO: Record<Person['momento'], ReactNode> = {
  zero: (
    <>
      <path d="M12 21v-9" />
      <path d="M12 12C12 8 9.5 5.5 5 5.5 5 10 7.5 12 12 12z" />
      <path d="M12 14.5c0-3.5 2.2-5.5 6.5-5.5 0 3.5-2.2 5.5-6.5 5.5z" />
    </>
  ),
  para: (
    <>
      <path d="M17 2.5l3.5 3.5L17 9.5" />
      <path d="M3.5 11v-1a4 4 0 0 1 4-4h13" />
      <path d="M7 21.5L3.5 18 7 14.5" />
      <path d="M20.5 13v1a4 4 0 0 1-4 4h-13" />
    </>
  ),
  firme: <path d="M12 2.5c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />,
}
const Check = ({ size = 14, sw = 3.2 }: { size?: number; sw?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)
const Seta = () => (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

export default function Cadastro() {
  const { db, ready } = useDB()
  if (!ready) return <ScreenSkeleton nav={false} padTop={36} header="interna" cards={[260, 180, 120, 300]} />
  return <Formulario key={db.meId} />
}

function Formulario() {
  const { db, update } = useDB()
  const router = useRouter()
  const [f, setF] = useState<FormPerfil>(() => formDe(db))
  const original = useRef(f.foto)
  const [erros, setErros] = useState<Erros>({})
  const [tentou, setTentou] = useState(false)
  const [fotoAberta, setFotoAberta] = useState(false)
  const nomeRef = useRef<HTMLInputElement>(null)
  const nascRef = useRef<HTMLInputElement>(null)
  const modsRef = useRef<HTMLDivElement>(null)
  const hoje = S.hoje(db)

  const mudar = (p: Partial<FormPerfil>) =>
    setF((x) => {
      const n = { ...x, ...p }
      if (tentou) setErros(validar(n, hoje))
      return n
    })
  const alternar = (id: Escolha) => mudar({ escolhas: f.escolhas.includes(id) ? f.escolhas.filter((x) => x !== id) : [...f.escolhas, id] })

  // quem te espera: o convite do Roger pro Trio (ou o seu grupo principal)
  const espera = quemTeEspera(db)
  const grupoGente = genteQueTreinaJunto(db)
  const rotinaZero = db.routines.find((r) => r.categoria === 'do-zero')
  const quemFazZero = rotinaZero ? S.pessoas(db, rotinaZero.quemFaz.map((q) => q.personId)) : []
  const amigos = amigosNoApp(db)
  const inicial = (f.nome.trim()[0] ?? '?').toUpperCase()

  const seguir = (pularVisual: boolean) => {
    setTentou(true)
    const e = validar(f, hoje)
    setErros(e)
    if (e.nome || e.nascimento || e.escolhas) {
      const alvo = e.nome ? nomeRef.current : e.nascimento ? nascRef.current : modsRef.current
      alvo?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      if (alvo instanceof HTMLInputElement) alvo.focus({ preventScroll: true })
      return
    }
    update((d) => {
      if (pularVisual) {
        // "Pular": fica com o visual padrão de quem está começando (o do seed dessa persona)
        const padrao = seedDB(d.persona).settings
        for (const k of ['tema', 'paleta', 'paletaPasse', 'corLivre', 'modoJogo', 'claroEscuro', 'claroDeDia'] as const) (d.settings as Record<string, unknown>)[k] = padrao[k]
      }
      salvarPerfil(d, f)
    })
    router.push(R.permissoes)
  }

  const erroCampo = (msg?: string, id?: string) =>
    msg ? (
      <span className="c-xs c-b" id={id} role="alert" style={{ color: 'var(--c-acc-t)' }}>
        {msg}
      </span>
    ) : null

  return (
    <Screen padTop={36} label="Cadastro: monta teu perfil">
      <PassosHeader passo={2} voltar={R.boas} voltarLabel="Voltar pras boas-vindas" />

      <div className="c-col" style={{ gap: 6, marginTop: -4 }}>
        <h1 className="c-d c-h1">
          Monta teu <span className="c-ta">perfil</span>
        </h1>
        <p className="c-mute" style={{ fontSize: 'calc(15px * var(--c-fs))' }}>
          Pro grupo te achar e o app pegar teu ritmo.
        </p>
      </div>

      {/* perfil: foto, nome, data de nascimento (18+) e quem já está te esperando */}
      <section className="c-card" aria-label="Seu perfil" style={{ gap: 14 }}>
        <div className="c-row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <button
            type="button"
            aria-label={f.foto ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'}
            onClick={() => setFotoAberta(true)}
            style={{
              position: 'relative',
              width: 88,
              height: 88,
              flex: 'none',
              borderRadius: '50%',
              border: f.foto ? '2px solid var(--c-sel)' : '2px dashed var(--c-sel)',
              background: 'var(--c-sel-soft)',
              color: 'var(--c-sel-t)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              padding: 0,
              cursor: 'pointer',
              font: '600 calc(12px * var(--c-fs))/1 var(--c-font)',
            }}
          >
            {f.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.foto} alt="" style={{ position: 'absolute', inset: 2, width: 'calc(100% - 4px)', height: 'calc(100% - 4px)', borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <>
                <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8.5h3l2-3h6l2 3h3V19H4z" />
                  <circle cx="12" cy="13" r="3.3" />
                </svg>
                <span>Foto</span>
              </>
            )}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: -2,
                bottom: 0,
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: 'linear-gradient(180deg, var(--c-acc2), var(--c-acc3))',
                color: 'var(--c-acc-ink)',
                border: '3px solid var(--c-card)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {f.foto ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 4l5 5-2 2-5-5zM13 6l-8 8v5h5l8-8" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
            </span>
          </button>
          <div className="c-field c-f1">
            <label className="c-lbl" htmlFor="nome">
              Como te chamam
            </label>
            <input
              ref={nomeRef}
              className="c-in"
              id="nome"
              name="nome"
              type="text"
              autoComplete="nickname"
              placeholder="Seu nome ou apelido"
              value={f.nome}
              maxLength={30}
              aria-invalid={!!erros.nome}
              aria-describedby={erros.nome ? 'nome-erro' : 'nome-dica'}
              onChange={(e) => mudar({ nome: e.target.value })}
              style={{ borderColor: erros.nome ? 'var(--c-acc)' : f.nome.trim() ? 'var(--c-sel)' : undefined, fontWeight: 600 }}
            />
            {erroCampo(erros.nome, 'nome-erro') ?? (
              <span className="c-xs c-mute" id="nome-dica">
                É assim que o grupo te vê.
              </span>
            )}
          </div>
        </div>
        <div className="c-field">
          <label className="c-lbl" htmlFor="nasc">
            Data de nascimento
          </label>
          <div className="c-row" style={{ gap: 12 }}>
            <input
              ref={nascRef}
              className="c-in"
              id="nasc"
              name="nascimento"
              type="text"
              inputMode="numeric"
              autoComplete="bday"
              placeholder="dd/mm/aaaa"
              value={f.nascimento}
              aria-invalid={!!erros.nascimento}
              aria-describedby={erros.nascimento ? 'nasc-erro nasc-dica' : 'nasc-dica'}
              onChange={(e) => mudar({ nascimento: mascaraData(e.target.value) })}
              style={{ width: 'calc(150px * var(--c-fs))', flex: 'none', fontVariantNumeric: 'tabular-nums', borderColor: erros.nascimento ? 'var(--c-acc)' : undefined }}
            />
            <span className="c-xs c-mute c-f1" id="nasc-dica">
              App só pra maiores de 18. O grupo não vê.
            </span>
          </div>
          {erroCampo(erros.nascimento, 'nasc-erro')}
        </div>
        {espera && espera.pessoas.length > 0 && (
          <div className="c-row" style={{ gap: 12, paddingTop: 12, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
            <span className="c-stk" aria-hidden="true">
              {espera.pessoas.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} className="c-av g" src={p.foto} alt="" style={{ width: 34, height: 34 }} />
              ))}
              {f.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="c-av me" src={f.foto} alt="" style={{ width: 34, height: 34 }} />
              ) : (
                <span className="c-av" style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', color: 'var(--c-mute)', font: '700 calc(13px * var(--c-fs))/1 var(--c-font)' }}>
                  {inicial}
                </span>
              )}
            </span>
            <span className="c-sm c-f1">
              {juntar(espera.pessoas.map((p) => p.nome))} já {espera.pessoas.length === 1 ? 'tá' : 'tão'} {noGrupo(espera.grupo).slice(0, 2)} <b className="c-tg">{espera.grupo.nome}</b>. Com foto,{' '}
              {espera.pessoas.length === 1 ? `${ele(espera.pessoas[0]).toLowerCase()} te acha` : `${eles(espera.pessoas)} te acham`} rapidinho.
            </span>
          </div>
        )}
      </section>

      {/* modalidades: pode marcar várias */}
      <div className="c-sec">
        <h2 className="c-d c-h3">O que você faz ou quer fazer</h2>
        <span className="c-xs c-mute" style={{ flex: 'none' }}>
          Marca quantos quiser
        </span>
      </div>
      <div ref={modsRef} className="c-g3" role="group" aria-label="O que você faz ou quer fazer" style={{ gap: 8 }}>
        {MODALIDADES_FOTO.map((m) => {
          const on = f.escolhas.includes(m.id)
          return (
            <button
              key={m.id}
              type="button"
              data-photo=""
              aria-pressed={on}
              onClick={() => alternar(m.id)}
              style={{
                position: 'relative',
                height: 82,
                padding: 0,
                border: `2px solid ${on ? 'var(--c-sel)' : 'var(--c-line)'}`,
                borderRadius: 'var(--c-r2)',
                overflow: 'hidden',
                background: 'var(--c-card2)',
                cursor: 'pointer',
                boxShadow: on ? '0 6px 20px color-mix(in srgb, var(--c-sel) calc(24% * var(--c-glow)), transparent)' : undefined,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.foto} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: m.pos, filter: on ? undefined : 'saturate(.55) brightness(.8)' }} />
              <span style={{ position: 'absolute', inset: 0, background: on ? 'linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.82) 100%)' : 'linear-gradient(180deg, rgba(0,0,0,.12) 20%, rgba(0,0,0,.82) 100%)' }} />
              {on ? (
                <span className="c-ck on" style={{ position: 'absolute', top: 7, right: 7, width: 24, height: 24 }}>
                  <Check />
                </span>
              ) : (
                <span style={{ position: 'absolute', top: 7, right: 7, width: 24, height: 24, borderRadius: '50%', border: '2px solid #FFFFFF', background: 'rgba(0,0,0,.4)' }} />
              )}
              <span className="c-d" style={{ position: 'absolute', left: 10, right: 6, bottom: 9, textAlign: 'left', fontSize: fs(17), color: '#FFFFFF' }}>
                {m.nome}
              </span>
            </button>
          )
        })}
      </div>
      <div className="c-g3" style={{ gap: 8, marginTop: -4 }}>
        {MODALIDADES_OPT.map((m) => {
          const on = f.escolhas.includes(m.id)
          return (
            <button key={m.id} type="button" className={`c-opt sm${on ? ' on' : ''}`} aria-pressed={on} onClick={() => alternar(m.id)} style={{ padding: '0 6px', gap: 6, flex: 1 }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ color: on ? undefined : 'var(--c-mute)' }} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {ICONE_OPT[m.id]}
              </svg>
              {m.nome}
            </button>
          )
        })}
      </div>
      {erroCampo(erros.escolhas)}

      {/* meta de dias */}
      <div className="c-sec">
        <h2 className="c-d c-h3">Quantos dias por semana quer se mexer</h2>
      </div>
      <div className="c-g4" role="radiogroup" aria-label="Dias por semana" style={{ gap: 8 }}>
        {DIAS_OPCOES.map((n, i) => {
          const on = f.meta === n
          const ultimo = i === DIAS_OPCOES.length - 1
          return (
            <button
              key={n}
              type="button"
              className={`c-opt${on ? ' on' : ''}`}
              role="radio"
              aria-checked={on}
              aria-label={`${n}${ultimo ? ' ou mais' : ''} dias`}
              onClick={() => mudar({ meta: n })}
              style={{ flexDirection: 'column', gap: 2, minHeight: 54, padding: 0 }}
            >
              <span className="c-num" style={{ fontSize: fs(28), ...(on ? { color: 'var(--c-text)' } : null) }}>
                {n}
                {ultimo ? '+' : ''}
              </span>
              <span className={`c-xs${on ? '' : ' c-mute'}`} style={on ? { color: 'var(--c-text)' } : undefined}>
                dias
              </span>
            </button>
          )
        })}
      </div>
      <p className="c-xs c-mute" style={{ marginTop: -6 }}>
        {db.settings.onboardingConcluido && f.meta !== db.settings.metaSemana ? 'A meta nova vale a partir da próxima segunda.' : 'Dá pra ajustar quando quiser. Começar leve ajuda a manter.'}
      </p>

      {/* momento de hoje */}
      <div className="c-sec">
        <h2 className="c-d c-h3">Seu momento hoje</h2>
      </div>
      <div className="c-col" role="radiogroup" aria-label="Seu momento hoje" style={{ gap: 8 }}>
        {(Object.keys(MOMENTOS) as Person['momento'][]).map((id) => {
          const m = MOMENTOS[id]
          const on = f.momento === id
          if (!on)
            return (
              <button key={id} type="button" className="c-opt" role="radio" aria-checked={false} onClick={() => mudar({ momento: id })} style={{ justifyContent: 'flex-start', gap: 12, minHeight: 58, padding: '8px 14px', textAlign: 'left' }}>
                <span className="c-lico" style={{ color: 'var(--c-mute)' }}>
                  <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {ICONE_MOMENTO[id]}
                  </svg>
                </span>
                <span className="c-col c-f1">
                  <span style={{ fontSize: 'calc(15px * var(--c-fs))' }}>{m.titulo}</span>
                  <span className="c-sm c-mute">{m.sub}</span>
                </span>
                <span className="c-ck" />
              </button>
            )
          // o escolhido abre e diz o que muda no app
          const gente = id === 'zero' ? quemFazZero : id === 'para' ? grupoGente : (espera?.pessoas.length ? espera.pessoas : amigos)
          const frase =
            id === 'zero'
              ? rotinaZero
                ? `A rotina ${rotinaZero.titulo} começa com ${rotinaZero.treinos[0]?.totalMin ?? 25} min, ${rotinaZero.vezesSemana} vezes na semana.${rotinaZero.quemFaz[0] ? ` ${rotinaZero.quemFaz[0].texto}.` : ''}`
                : 'Começa caminhando, no seu ritmo, sem pressa.'
              : id === 'para'
                ? 'O grupo te chama no dia combinado. Sem cobrança, com companhia.'
                : 'Marca o treino e chama a galera: o app avisa todo mundo e conta a presença.'
          return (
            <button key={id} type="button" className="c-opt on" role="radio" aria-checked onClick={() => mudar({ momento: id })} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10, padding: '11px 14px', textAlign: 'left' }}>
              <span className="c-row" style={{ gap: 12 }}>
                <span className="c-lico" style={{ background: 'var(--c-sel-soft)' }}>
                  <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {ICONE_MOMENTO[id]}
                  </svg>
                </span>
                <span className="c-col c-f1">
                  <span style={{ fontSize: 'calc(15px * var(--c-fs))', color: 'var(--c-text)' }}>{m.titulo}</span>
                  <span className="c-sm" style={{ fontWeight: 400, color: 'var(--c-text)' }}>
                    {m.sub}
                  </span>
                </span>
                <span className="c-ck on">
                  <Check size={13} sw={3.5} />
                </span>
              </span>
              <span className="c-row" style={{ gap: 10, paddingTop: 10, borderTop: '1px solid var(--c-sel-line)' }}>
                {gente.length > 0 && (
                  <span className="c-stk" aria-hidden="true">
                    {gente.slice(0, 3).map((p) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={p.id} className="c-av s" src={p.foto} alt="" />
                    ))}
                  </span>
                )}
                <span className="c-sm c-f1" style={{ fontWeight: 500, color: 'var(--c-text)' }}>
                  {frase}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {/* escolha seu visual: tema, cor de destaque e modo de jogo, com prévia ao vivo */}
      <div className="c-sec">
        <span className="c-row" style={{ gap: 8, minWidth: 0 }}>
          <h2 className="c-d c-h3">Escolha seu visual</h2>
          <span className="c-tag">Opcional</span>
        </span>
        <button type="button" className="c-lk" aria-label="Pular e ficar com o visual padrão" onClick={() => seguir(true)} style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: 0 }}>
          Pular
        </button>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        Muda na hora, dá pra trocar depois e o grupo vê igual.
      </p>
      <Visual />

      <button type="button" className="c-btn c-mta" onClick={() => seguir(false)}>
        Continuar
        <Seta />
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6 }}>
        Nome, foto, treinos e meta dá pra mudar depois no teu Perfil.
      </p>

      <FotoSheet open={fotoAberta} onClose={() => setFotoAberta(false)} foto={f.foto} original={original.current} onFoto={(foto) => mudar({ foto })} />
    </Screen>
  )
}
