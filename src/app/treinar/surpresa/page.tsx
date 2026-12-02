'use client'
// CSurpresa · /treinar/surpresa — treino surpresa do grupo: foto do treino de hoje (câmera de trás,
// com a selfie pequena no canto), quem do grupo já registrou (com Boa!, 0 XP), o que vale (+30 fixo,
// só no Completo) e Registrar (economia: surpriseWorkout). Sem cronômetro: até 23h59.
// ?grupo=<id> escolhe a surpresa do grupo quando há mais de uma aberta.
import Link from 'next/link'
import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Screen, ScreenSkeleton, Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { XP, horaCurta, sendBoa, surpriseWorkout } from '@/lib/economy'
import type { Surprise } from '@/lib/types'
import { reduzirFoto } from '@/app/treinar/academia/_lib/aparelho'
import { IcoCamera } from '@/app/treinar/academia/_components/comum'
import { apelidoGrupo, diaData, diaHora, doGrupoCurto, idRegistro, lerRascunho, salvarRascunho, surpresasPassadas, textoDoMeuRegistro, vistaSurpresa, type Rascunho, type Registro } from './_lib/surpresa'

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton header={false} padTop={34} cards={[60, 260, 120, 80]} />}>
      <Surpresa />
    </Suspense>
  )
}

const BOTAO_FOTO: CSSProperties = { height: 44, padding: '0 14px 0 11px', borderRadius: 22, border: '1.5px solid rgba(255,255,255,.55)', background: 'rgba(0,0,0,.55)', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', font: '600 calc(13px * var(--c-fs))/1 var(--c-font)' }
const BOTAO_FOTO_ICO: CSSProperties = { width: 44, height: 44, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,.55)', background: 'rgba(0,0,0,.55)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }

function Surpresa() {
  const { db, update, ready } = useDB()
  const { completo, zen } = useModoJogo()
  const toast = useToast()
  const params = useSearchParams()
  const router = useRouter()
  const v = vistaSurpresa(db, params.get('grupo'))
  const s = v.surprise
  const me = S.me(db)
  const [rasc, setRasc] = useState<Rascunho | null>(null)
  const [ver, setVer] = useState<Registro | null>(null)
  const [enviando, setEnviando] = useState(false)
  const camTras = useRef<HTMLInputElement>(null)
  const camFrente = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)

  // o rascunho da foto volta se a pessoa saiu e voltou (até registrar)
  const sid = s?.id ?? null
  useEffect(() => {
    if (!ready || !sid) return
    setRasc(lerRascunho(sid, db.meId))
  }, [ready, sid, db.meId])

  if (!ready) return <ScreenSkeleton header={false} padTop={34} cards={[60, 260, 120, 80]} />
  if (v.tipo === 'nenhuma' || !s || !v.grupo) return <SemSurpresa />

  const g = v.grupo
  const doG = doGrupoCurto(g)
  const ap = apelidoGrupo(g)
  const outros = v.registros.filter((r) => r.personId !== db.meId)
  const meu = v.registros.find((r) => r.personId === db.meId) ?? null
  const feitos = v.registros.length
  const ate = horaCurta(s.ate)
  const boaIds = outros.map((r) => idRegistro(s, r.personId))
  const mandeiBoa = boaIds.length > 0 && boaIds.every((id) => db.reactions.some((r) => r.postId === id && r.personId === db.meId))
  const nomesOutros = outros.map((r) => r.person.nome)
  // o XP que o meu registro rendeu de verdade (0 quando passou do limite da semana)
  const xpMeu = db.xpEvents.filter((e) => e.personId === db.meId && e.tipo === 'surpresa' && e.ref === s.id).reduce((t, e) => t + e.xp, 0)
  const juntarE = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`)

  const atual = (r: Rascunho | null) => r ?? { surpriseId: s.id, meId: db.meId, foto: null, selfie: null, em: null, trocado: false }
  const guardar = (r: Rascunho) => {
    setRasc(r)
    salvarRascunho(r)
  }
  const escolheu = async (f: File | undefined, qual: 'foto' | 'selfie') => {
    if (!f) return
    try {
      const src = await reduzirFoto(f, 760)
      const r = atual(rasc)
      guardar({ ...r, [qual]: src, em: qual === 'foto' || !r.em ? db.clock : r.em })
      toast(qual === 'foto' ? 'Foto pronta. Confere e registra.' : 'Selfie pronta.')
    } catch {
      toast('Não deu pra abrir essa foto. Tenta outra?')
    }
  }

  const foto = meu?.foto ?? rasc?.foto ?? null
  const selfie = meu?.selfie ?? rasc?.selfie ?? me.foto
  const trocado = !meu && !!rasc?.trocado && !!foto
  const grande = trocado ? selfie : foto
  const pequena = trocado ? foto : selfie
  const quando = meu?.em ?? rasc?.em ?? db.clock

  const registrar = () => {
    if (meu) return
    if (!rasc?.foto) {
      camTras.current?.click()
      return
    }
    setEnviando(true)
    let r: ReturnType<typeof surpriseWorkout> | null = null
    const texto = textoDoMeuRegistro(db)
    update((d) => {
      r = surpriseWorkout(d, { grupoId: g.id, foto: rasc.foto!, selfie: rasc.selfie ?? undefined, texto })
    })
    setEnviando(false)
    const res = r as ReturnType<typeof surpriseWorkout> | null
    if (!res) return
    if (!res.ok) {
      toast(res.motivo ?? 'Não deu pra registrar agora.')
      return
    }
    salvarRascunho(null)
    setRasc(null)
    toast(completo && res.xp ? `Registrado! +${res.xp} XP` : res.motivo ? `Registrado. ${res.motivo}` : `Registrado! Já tá no feed ${doG}.`, { action: { label: 'Ver no feed', onClick: () => router.push(R.atividades) } })
  }

  const mandarBoa = () => {
    if (mandeiBoa || !outros.length) return
    update((d) => {
      for (const id of boaIds) sendBoa(d, id)
    })
    toast(`Boa! pra ${juntarE(nomesOutros)}. Carinho não vale XP.`)
  }

  const legenda = `${trocado ? 'Câmera da frente: sua selfie' : meu ? 'Seu registro: a foto do treino de hoje' : foto ? 'Câmera de trás: a foto do treino de hoje' : 'Câmera de trás: ainda sem foto'}`

  return (
    <Screen nav={false} padTop={34} style={{ gap: 'calc(var(--c-gap) - 2px)' }}>
      {/* cabeçalho: fechar (dá pra voltar até 23h59), de onde veio o aviso e o ajuste do treino surpresa */}
      <div className="c-row c-sb" style={{ gap: 10 }}>
        <Link className="c-icobtn sm" href={R.inicio} aria-label={`Fechar. Dá pra registrar até ${ate} de hoje`}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
        <Link className="c-tag g" href={R.grupo(g.id)} style={{ textDecoration: 'none', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }} aria-label={`${g.nome}, aviso das ${horaCurta(s.avisoEm)}. Abrir o grupo`}>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
            <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
          </svg>
          {g.nome} · aviso das {horaCurta(s.avisoEm)}
        </Link>
        <Link className="c-icobtn sm" href={R.config} aria-label="Ajustar o treino surpresa: receber ou não. Nunca chega entre 22h e 6h nem, no calor, entre 10h e 16h" style={{ background: 'transparent' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
            <circle cx="15" cy="7" r="2.2" />
            <circle cx="9" cy="17" r="2.2" />
          </svg>
        </Link>
      </div>
      <div className="c-col" style={{ gap: 4, marginTop: -2 }}>
        <h1 className="c-d c-h1" style={{ textWrap: 'balance' }}>
          Treino surpresa {doG}
        </h1>
        <p className="c-mute">{meu ? `Você registrou às ${horaCurta(meu.em)}. Valeu por aparecer!` : `Registra até ${ate} com uma foto do treino de hoje.`}</p>
      </div>

      {/* prévia da câmera dupla: a de trás grande, a selfie pequena no canto */}
      <div
        className="c-photo"
        style={
          {
            flex: '1 1 0',
            minHeight: 128,
            background: 'var(--c-card2)',
            '--c-photo-ov': grande ? 'linear-gradient(180deg, rgba(0,0,0,.38) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 66%, rgba(0,0,0,.55) 100%)' : 'none',
          } as CSSProperties
        }
      >
        {grande ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={grande} alt={legenda} style={{ objectPosition: 'center 40%' }} />
        ) : (
          <button type="button" onClick={() => camTras.current?.click()} aria-label="Tirar a foto do treino de hoje com a câmera de trás" className="c-col c-ctr" style={{ position: 'absolute', inset: 0, zIndex: 1, gap: 8, border: 0, background: 'transparent', color: 'var(--c-text)', cursor: 'pointer', padding: '40px 16px 60px', font: 'inherit' }}>
            <span className="c-lico g" aria-hidden="true" style={{ width: 60, height: 60 }}>
              <IcoCamera size={28} w={2.1} />
            </span>
            <span className="c-b">Tirar a foto do treino</span>
            <span className="c-xs c-mute">Câmera de trás · a selfie vai no canto</span>
          </button>
        )}
        {pequena && (
          <button
            type="button"
            onClick={() => !meu && camFrente.current?.click()}
            aria-label={meu ? 'Sua selfie' : trocado ? 'Foto do treino pequena. Toque pra tirar outra selfie' : 'Câmera da frente: sua selfie. Toque pra tirar uma agora'}
            style={{ position: 'absolute', left: 12, top: 12, height: 'min(112px, calc(100% - 66px))', aspectRatio: '11 / 14', borderRadius: 14, overflow: 'hidden', border: '2px solid #FFFFFF', boxShadow: '0 8px 18px rgba(0,0,0,.4)', padding: 0, background: 'transparent', cursor: meu ? 'default' : 'pointer' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pequena} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%', display: 'block' }} />
          </button>
        )}
        <span className="c-tag ov" style={{ position: 'absolute', top: 12, right: 12, gap: 6 }}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          Só {ap === 'Trio' ? 'o Trio' : 'o grupo'} vê
        </span>
        <span className="c-tag ov" style={{ position: 'absolute', left: 12, bottom: 17 }}>
          {diaHora(quando)}
        </span>
        {!meu && (
          <div className="c-row" style={{ position: 'absolute', right: 10, bottom: 8, gap: 8 }}>
            {foto ? (
              <>
                <button type="button" style={BOTAO_FOTO} onClick={() => camTras.current?.click()}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6" />
                    <path d="M4 4v4.6h4.6" />
                  </svg>
                  Tirar de novo
                </button>
                <button type="button" aria-label={trocado ? 'Trocar as fotos: rua grande, selfie pequena' : 'Trocar as fotos: selfie grande, rua pequena'} style={BOTAO_FOTO_ICO} onClick={() => guardar({ ...atual(rasc), trocado: !trocado })}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <path d="M9 12.5a3 3 0 0 1 5.2-2M15 13.5a3 3 0 0 1-5.2 2M14.2 8.6v2h-2M9.8 17.4v-2h2" />
                  </svg>
                </button>
              </>
            ) : (
              <button type="button" style={BOTAO_FOTO} onClick={() => galeria.current?.click()}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <circle cx="9" cy="10" r="1.8" />
                  <path d="M21 16l-5-5-8 8" />
                </svg>
                Da galeria
              </button>
            )}
          </div>
        )}
        <input ref={camTras} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void escolheu(e.target.files?.[0], 'foto'); e.target.value = '' }} />
        <input ref={camFrente} type="file" accept="image/*" capture="user" hidden onChange={(e) => { void escolheu(e.target.files?.[0], 'selfie'); e.target.value = '' }} />
        <input ref={galeria} type="file" accept="image/*" hidden onChange={(e) => { void escolheu(e.target.files?.[0], 'foto'); e.target.value = '' }} />
      </div>

      {/* quem do grupo já registrou */}
      <section className="c-col" aria-label={`Quem ${doG} já registrou`} style={{ gap: 10 }}>
        <div className="c-row" style={{ gap: 8, margin: '-4px 0 -6px' }}>
          <h2 className="c-st">Já registraram</h2>
          <span className="c-tag g" role="status" aria-label={`${feitos} de ${v.total}`}>
            {feitos} de {v.total}
          </span>
          {outros.length > 0 && (
            <button type="button" className={mandeiBoa ? 'c-react sent' : 'c-react'} aria-label={mandeiBoa ? `Boa! enviado pra ${juntarE(nomesOutros)}` : `Mandar Boa! pra ${juntarE(nomesOutros)}. Não vale XP`} onClick={mandarBoa} style={{ marginLeft: 'auto' }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)' }}>
                <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
              </svg>
              {mandeiBoa ? 'Mandou' : 'Boa!'}
            </button>
          )}
        </div>
        <div className="c-g3" style={{ gap: 10 }}>
          {outros.map((r) => (
            <Tile key={r.personId} r={r} rotulo={`${r.person.nome} · ${horaCurta(r.em)}`} onClick={() => setVer(r)} aria={`Registro ${r.person.nome.match(/(a|ú)$/i) ? 'da' : 'do'} ${r.person.nome} às ${horaCurta(r.em)}${r.texto ? `: ${r.texto}` : ''}. Ver o registro`} />
          ))}
          {meu ? (
            <Tile r={meu} rotulo={`Você · ${horaCurta(meu.em)}`} onClick={() => setVer(meu)} aria={`Seu registro às ${horaCurta(meu.em)}. Ver o registro`} />
          ) : (
            <button type="button" className="c-col c-ctr" onClick={registrar} aria-label={`Sua vez: registrar até ${ate}`} style={{ height: 100, borderRadius: 'var(--c-r2)', border: '2px dashed var(--c-line2)', gap: 3, padding: '0 6px', background: 'transparent', color: 'var(--c-text)', cursor: 'pointer', font: 'inherit' }}>
              <span style={{ color: 'var(--c-mute)', display: 'flex' }}>
                <IcoCamera size={22} />
              </span>
              <span className="c-sm c-b">Sua vez</span>
              <span className="c-xs c-mute">até {ate}</span>
            </button>
          )}
        </div>
        {v.registros.some((r) => r.texto) && (
          <p className="c-xs c-mute" style={{ marginTop: -2 }}>
            {v.registros
              .filter((r) => r.texto)
              .map((r, i) => (
                <span key={r.personId}>
                  {i > 0 && ' · '}
                  {r.personId === db.meId ? 'Você' : r.person.nome}: <b style={{ color: 'var(--c-text)' }}>“{r.texto}”</b>
                </span>
              ))}
          </p>
        )}
      </section>

      {/* o que vale: XP fixo por critério conhecido, sem dobro (só o Completo mostra número) */}
      {!zen && (
        <section className="c-card" aria-label="O que o treino surpresa vale" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: '12px 14px' }}>
          <span className="c-lico g" aria-hidden="true" style={{ width: 52, height: 52, flex: 'none' }}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h3.5l2-3h7l2 3H21v11H3z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
          <div className="c-col c-f1" style={{ gap: 2 }}>
            <div className="c-row c-sb" style={{ gap: 8 }}>
              <span className="c-b">{completo ? 'Vale XP fixo' : 'Conta pro grupo'}</span>
              {completo && (meu ? xpMeu > 0 && <span className="c-xptag">Ganhou +{xpMeu} XP</span> : <span className="c-xptag">+{XP.surpresa} XP</span>)}
            </div>
            <span className="c-xs c-mute">Critério: 1 foto do treino de hoje, até {ate}</span>
            <span className="c-xs c-mute">{completo ? 'XP fixo: turbo e evento não dobram' : 'Sem cronômetro e sem comparar ninguém'}</span>
          </div>
        </section>
      )}

      {/* ação: o único botão cheio da tela */}
      {meu ? (
        <Link className="c-btn xl" href={R.atividades}>
          Ver no feed {doG}
        </Link>
      ) : (
        <button type="button" className="c-btn xl" onClick={registrar} disabled={enviando} aria-label={rasc?.foto ? 'Registrar o treino surpresa' : 'Registrar: primeiro, tirar a foto do treino de hoje'}>
          <IcoCamera size={24} w={2.2} />
          Registrar
        </button>
      )}
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -4, textWrap: 'balance' }}>
        Sem cronômetro: dá pra registrar depois da corrida, até {ate}. No máximo 1 por semana em cada grupo e nunca entre 22h e 6h.
      </p>

      <SheetRegistro r={ver} s={s} onClose={() => setVer(null)} />
    </Screen>
  )
}

function Tile({ r, rotulo, onClick, aria }: { r: Registro; rotulo: string; onClick: () => void; aria: string }) {
  return (
    <button
      type="button"
      className="c-photo"
      onClick={onClick}
      aria-label={aria}
      style={{ display: 'block', height: 100, borderRadius: 'var(--c-r2)', border: '2px solid var(--c-grp)', background: 'var(--c-card2)', padding: 0, cursor: 'pointer', lineHeight: 'inherit', '--c-photo-ov': 'linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.72) 100%)' } as CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.foto} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: /caminhada/.test(r.foto) ? '72% 50%' : '45% 40%', display: 'block' }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.selfie} alt="" style={{ position: 'absolute', left: 6, top: 6, width: 30, height: 38, borderRadius: 8, border: '1.5px solid #FFFFFF', objectFit: 'cover', display: 'block' }} />
      <span aria-hidden="true" style={{ position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: '50%', background: 'var(--c-grp)', color: 'var(--c-grp-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
      <span className="c-xs c-b" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '0 8px 6px', color: '#FFFFFF', textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {rotulo}
      </span>
    </button>
  )
}

/** O registro em tamanho grande, com o Boa! (0 XP) e o caminho pro feed. */
function SheetRegistro({ r, s, onClose }: { r: Registro | null; s: Surprise; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const eu = r?.personId === db.meId
  const id = r ? idRegistro(s, r.personId) : ''
  const rs = r ? S.reacoes(db, id) : null
  return (
    <Sheet
      open={!!r}
      onClose={onClose}
      eyebrow={r ? `Treino surpresa · ${diaHora(r.em)}` : ''}
      title={r ? (eu ? 'Seu registro' : `Registro ${r.person.nome.match(/(a|ú)$/i) ? 'da' : 'do'} ${r.person.nome}`) : ''}
      footer={
        r && (
          <div className="c-g2">
            {eu ? (
              <button type="button" className="c-btn sec" onClick={onClose}>
                Fechar
              </button>
            ) : (
              <button
                type="button"
                className="c-btn sec"
                disabled={rs?.euMandei}
                onClick={() => {
                  update((d) => void sendBoa(d, id))
                  toast(`Boa! pra ${r.person.nome}. Carinho não vale XP.`)
                }}
              >
                {rs?.euMandei ? 'Mandou Boa!' : 'Mandar Boa!'}
              </button>
            )}
            <Link className="c-btn" href={R.atividades}>
              Ver o feed
            </Link>
          </div>
        )
      }
    >
      {r && (
        <>
          <div className="c-photo" style={{ height: 300 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.foto} alt={`Foto do treino de ${eu ? 'você' : r.person.nome}`} style={{ objectPosition: 'center 40%' }} />
            <div style={{ position: 'absolute', left: 12, top: 12, width: 70, height: 90, borderRadius: 14, overflow: 'hidden', border: '2px solid #FFFFFF', boxShadow: '0 8px 18px rgba(0,0,0,.4)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.selfie} alt={`Selfie de ${eu ? 'você' : r.person.nome}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          </div>
          {r.texto && <p className="c-b">“{r.texto}”</p>}
          <p className="c-sm c-mute">{rs?.frase ? rs.frase : eu ? 'Só o grupo vê. Sem número, sem comparar ninguém.' : 'Ninguém mandou Boa! ainda.'}</p>
        </>
      )}
    </Sheet>
  )
}

/** Quando não tem treino surpresa aberto agora: como funciona, o aviso e os que já passaram. */
function SemSurpresa() {
  const { db, update } = useDB()
  const toast = useToast()
  const { completo } = useModoJogo()
  const passadas = surpresasPassadas(db)
  const xpDe = (sid: string) => db.xpEvents.filter((e) => e.personId === db.meId && e.tipo === 'surpresa' && e.ref === sid).reduce((t, e) => t + e.xp, 0)
  const recebe = db.settings.notificacoes.surpresa
  const h = Number(horaCurta(db.clock).split('h')[0])
  const noturno = h >= 22 || h < 6
  return (
    <Screen nav={false} padTop={34}>
      <div className="c-row c-sb" style={{ gap: 10 }}>
        <Link className="c-icobtn sm" href={R.inicio} aria-label="Fechar">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
        <span className="c-tag g">
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
          </svg>
          Treino surpresa
        </span>
        <Link className="c-icobtn sm" href={R.config} aria-label="Ajustar os avisos de treino surpresa" style={{ background: 'transparent' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
            <circle cx="15" cy="7" r="2.2" />
            <circle cx="9" cy="17" r="2.2" />
          </svg>
        </Link>
      </div>
      <div className="c-col" style={{ gap: 4 }}>
        <h1 className="c-d c-h1" style={{ textWrap: 'balance' }}>
          Nenhum treino surpresa aberto agora
        </h1>
        <p className="c-mute">
          {noturno ? 'Ele nunca chega entre 22h e 6h. ' : ''}
          Quando chegar, é só uma foto do treino do dia, até 23h59. Sem cronômetro.
        </p>
      </div>
      <section className="c-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '10px 10px 10px 14px' }}>
        <span className="c-lico g" aria-hidden="true">
          <IcoCamera size={20} />
        </span>
        <span className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-b">Receber treino surpresa</span>
          <span className="c-xs c-mute">No máximo 1 por semana em cada grupo. Nunca entre 22h e 6h nem, no calor, entre 10h e 16h.</span>
        </span>
        <button
          type="button"
          className={recebe ? 'c-sw on' : 'c-sw'}
          aria-pressed={recebe}
          aria-label={recebe ? 'Receber treino surpresa: ligado. Toque pra desligar' : 'Receber treino surpresa: desligado. Toque pra ligar'}
          onClick={() => {
            update((d) => {
              d.settings.notificacoes.surpresa = !recebe
            })
            toast(recebe ? 'Treino surpresa desligado' : 'Treino surpresa ligado', { undo: () => update((d) => void (d.settings.notificacoes.surpresa = recebe)) })
          }}
        />
      </section>
      <div className="c-sec">
        <h2 className="c-st">Os que já passaram</h2>
      </div>
      {passadas.length ? (
        <div className="c-list">
          {passadas.slice(0, 6).map(({ s, grupo, registros }) => {
            const euFiz = registros.some((r) => r.personId === db.meId)
            return (
              <div key={s.id} className="c-li" style={{ gap: 12, minHeight: 60 }}>
                <span className="c-stk" aria-hidden="true">
                  {registros.slice(0, 3).map((r) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={r.personId} className="c-av s g" src={r.selfie} alt="" />
                  ))}
                </span>
                <span className="c-col c-f1" style={{ gap: 2 }}>
                  <span className="c-b">{grupo?.nome ?? 'Grupo'}</span>
                  <span className="c-xs c-mute">
                    {diaData(s.avisoEm)} · {registros.length} {registros.length === 1 ? 'registro' : 'registros'}
                    {euFiz ? ' · você foi' : ''}
                  </span>
                </span>
                {euFiz && completo && xpDe(s.id) > 0 && <span className="c-xptag">+{xpDe(s.id)} XP</span>}
              </div>
            )
          })}
        </div>
      ) : (
        <p className="c-sm c-mute">Ainda não chegou nenhum treino surpresa nos seus grupos. O primeiro chega de surpresa, num dia de semana.</p>
      )}
      <Link className="c-btn c-mta" href={R.treinar}>
        Treinar agora
      </Link>
      <Link className="c-lk" href={R.inicio} style={{ alignSelf: 'center' }}>
        Voltar pro Início
      </Link>
    </Screen>
  )
}
