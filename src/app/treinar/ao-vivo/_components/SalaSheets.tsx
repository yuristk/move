'use client'
// Folhas da sala (CSala): convidar, quem vê a sala, aviso por voz, o que aparece pra todos e o seu status.
import { useMemo } from 'react'
import { Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import type { Person, PresencaStatusTipo, Session } from '@/lib/types'
import * as S from '@/lib/selectors'
import { horaCurta, setPresenceStatus } from '@/lib/economy'
import { artigo, codigoBonito, convidar, doNome, noLugar } from '../_lib/sala'
import { falar } from '../_lib/voz'
import { fotoNutri, g, nutri } from '@/lib/pessoa'

/** Texto do convite (WhatsApp e compartilhar). */
export function textoConvite(s: Session, origin: string, meNome: string) {
  const link = `${origin}/treinar/entrar?codigo=${s.codigo}`
  const quando = s.status === 'ao-vivo' ? 'já tá rolando' : `às ${horaCurta(s.inicio)}`
  const onde = s.localTexto ? ` na ${s.localTexto}` : ''
  return `Bora treinar junto? ${s.titulo} ${quando}${onde}. Entra pelo link ${link} ou com o código ${codigoBonito(s.codigo)} no TB3 Move Junto. (${meNome})`
}

export function abrirWhatsApp(texto: string) {
  const url = `https://wa.me/?text=${encodeURIComponent(texto)}`
  // com "noopener" o window.open sempre devolve null; abre sem ele e corta o opener na mão
  const w = window.open(url, '_blank')
  if (!w) return false
  try {
    w.opener = null
  } catch {
    // janela de outra origem: nada a fazer
  }
  return true
}

export async function compartilhar(texto: string, url: string, titulo: string) {
  try {
    if (navigator.share) {
      await navigator.share({ title: titulo, text: texto, url })
      return 'compartilhado'
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'cancelado'
  }
  try {
    await navigator.clipboard.writeText(`${texto}`)
    return 'copiado'
  } catch {
    return 'falhou'
  }
}

// ─────────────────────────── convidar ───────────────────────────
export function SheetConvidar({ open, onClose, s, origin }: { open: boolean; onClose: () => void; s: Session; origin: string }) {
  const { db, update } = useDB()
  const toast = useToast()
  const me = S.me(db)
  const naSessao = new Set(db.sessionParticipants.filter((p) => p.sessionId === s.id).map((p) => p.personId))
  const convidados = new Set(db.invites.filter((i) => i.sessionId === s.id && i.status === 'pendente').map((i) => i.paraId))
  const grupo = s.grupoId ? S.grupo(db, s.grupoId) : null
  const candidatos = useMemo(() => {
    const ids: string[] = []
    if (s.grupoId) for (const m of db.groupMembers.filter((x) => x.grupoId === s.grupoId && x.status !== 'convidado')) ids.push(m.personId)
    for (const p of db.people.filter((x) => x.amigo)) ids.push(p.id)
    return Array.from(new Set(ids))
      .filter((id) => id !== db.meId)
      .map((id) => S.pessoa(db, id))
      .filter((p): p is Person => !!p && p.papel !== 'usuario')
  }, [db, s.grupoId])
  const texto = textoConvite(s, origin, me.nome)
  const link = `${origin}/treinar/entrar?codigo=${s.codigo}`
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={grupo ? `Sala ${doNome(grupo.nome)}` : 'Sua sala'}
      title="Chamar mais alguém"
      footer={
        <div className="c-row" style={{ gap: 8 }}>
          <button type="button" className="c-btn sec in" style={{ flex: 1 }} onClick={() => (abrirWhatsApp(texto) ? toast('Convite aberto no WhatsApp') : toast('Não deu pra abrir o WhatsApp aqui'))}>
            WhatsApp
          </button>
          <button
            type="button"
            className="c-btn sec"
            style={{ flex: 1 }}
            onClick={async () => {
              const r = await compartilhar(texto, link, s.titulo)
              if (r === 'copiado') toast('Convite copiado: é só colar na conversa')
              else if (r === 'compartilhado') toast('Convite enviado')
              else if (r === 'falhou') toast(`Código da sala: ${codigoBonito(s.codigo)}`)
            }}
          >
            Compartilhar link
          </button>
        </div>
      }
    >
      <p className="c-sm c-mute">Quem você chamar recebe o aviso no app e entra com o QR ou o código {codigoBonito(s.codigo)}.</p>
      {candidatos.length === 0 && <p className="c-sm">Ainda não tem ninguém no seu círculo. Manda o link pelo WhatsApp.</p>}
      <div className="c-list" role="list" aria-label="Pessoas pra chamar">
        {candidatos.map((p) => {
          const dentro = naSessao.has(p.id) && !convidados.has(p.id)
          const ja = convidados.has(p.id)
          const part = db.sessionParticipants.find((x) => x.sessionId === s.id && x.personId === p.id)
          const sub = part?.presente ? 'já tá na sala' : part?.rsvp === 'vou' ? 'confirmou' : ja ? `${g(p, 'convidado', 'convidada')} agora` : grupo && db.groupMembers.some((m) => m.grupoId === grupo.id && m.personId === p.id) ? doNome(grupo.nome) : `${p.bairro}, ${p.cidade}`
          return (
            <div className="c-li" role="listitem" key={p.id}>
              <img className="c-av" src={p.foto} alt="" />
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-b">{p.nome}</span>
                <span className="c-xs c-mute">{sub}</span>
              </span>
              <button
                type="button"
                className={ja || dentro ? 'c-btn sec sm' : 'c-btn sm'}
                aria-disabled={ja || dentro}
                aria-label={ja ? `${p.nome} já foi ${g(p, 'convidado', 'convidada')}` : dentro ? `${p.nome} já está na sala` : `Convidar ${p.nome}`}
                onClick={() => {
                  if (ja || dentro) return
                  update((d) => convidar(d, s.id, p.id))
                  toast(`${p.nome} recebeu o convite`)
                }}
              >
                {ja ? 'Convidado' : dentro ? 'Na sala' : 'Convidar'}
              </button>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

// ─────────────────────────── quem vê a sala ───────────────────────────
export function SheetQuemVe({ open, onClose, s }: { open: boolean; onClose: () => void; s: Session }) {
  const { db, update } = useDB()
  const toast = useToast()
  const grupo = s.grupoId ? S.grupo(db, s.grupoId) : null
  const ops: { id: Session['quemVe']; t: string; d: string }[] = [
    { id: 'grupo', t: grupo ? `Só ${artigo(grupo.nome)} ${grupo.nome}` : 'Só quem tiver o código', d: grupo ? 'A sala aparece pra quem é do grupo. Os outros entram com o código.' : 'Ninguém vê a sala na lista: entra quem tiver o QR ou o código.' },
    { id: 'amigos', t: 'Amigos também', d: 'Aparece em "Sessões dos amigos" pra quem é do seu círculo. Só o lugar marcado, nunca a localização.' },
  ]
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Ajuste da sessão · vale pra todos" title="Quem vê a sala">
      <div className="c-col" role="radiogroup" aria-label="Quem vê a sala" style={{ gap: 8 }}>
        {ops.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={s.quemVe === o.id}
            className={s.quemVe === o.id ? 'c-opt on' : 'c-opt'}
            style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '12px 14px', gap: 12 }}
            onClick={() => {
              update((d) => {
                const x = d.sessions.find((y) => y.id === s.id)
                if (x) x.quemVe = o.id
              })
              toast(`Quem vê a sala: ${o.t}`)
              onClose()
            }}
          >
            <span className={s.quemVe === o.id ? 'c-ck on' : 'c-ck'} aria-hidden="true">
              {s.quemVe === o.id && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
              )}
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">{o.t}</span>
              <span className="c-xs c-mute" style={{ fontWeight: 400 }}>
                {o.d}
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="c-xs c-mute">Ritmo, cada um vê o seu. Localização ao vivo só pra quem tá na sala.</p>
    </Sheet>
  )
}

// ─────────────────────────── aviso por voz ───────────────────────────
export function SheetVoz({ open, onClose, s }: { open: boolean; onClose: () => void; s: Session }) {
  const { db, update } = useDB()
  const toast = useToast()
  const freq = db.settings.telaTreino.frequenciaVoz
  const vol = db.settings.telaTreino.volume
  const ops: { id: Session['vozAviso']; t: string; foto?: string }[] = [
    { id: 'ana', t: nutri(db, 'ana').nome, foto: fotoNutri(db, 'ana') },
    { id: 'roger', t: nutri(db, 'roger').nome, foto: fotoNutri(db, 'roger') },
    { id: 'nenhuma', t: 'Sem voz' },
  ]
  const exemplo = `${freq === '500m' ? 'Quinhentos metros' : 'Um quilômetro'} juntos. Tempo: 6 minutos e 12 segundos.`
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Ajuste da sessão · vale pra todos"
      title="Aviso por voz"
      footer={
        <button
          type="button"
          className="c-btn sec"
          disabled={s.vozAviso === 'nenhuma'}
          onClick={() => {
            const ok = falar(exemplo, s.vozAviso, vol)
            if (!ok) toast('Esse aparelho não tem voz em português. O aviso aparece como recado na tela.')
          }}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z" />
          </svg>
          Ouvir exemplo
        </button>
      }
    >
      <div className="c-seg" role="radiogroup" aria-label="Quem fala durante o treino">
        {ops.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={s.vozAviso === o.id}
            className={s.vozAviso === o.id ? 'on' : ''}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            onClick={() =>
              update((d) => {
                const x = d.sessions.find((y) => y.id === s.id)
                if (x) x.vozAviso = o.id
              })
            }
          >
            {o.foto && <img className="c-av xs" src={o.foto} alt="" />}
            {o.t}
          </button>
        ))}
      </div>
      <span className="c-lbl">De quanto em quanto</span>
      <div className="c-seg" role="radiogroup" aria-label="Frequência do aviso">
        {(['km', '500m'] as const).map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={freq === f}
            className={freq === f ? 'on' : ''}
            onClick={() =>
              update((d) => {
                d.settings.telaTreino.frequenciaVoz = f
              })
            }
          >
            {f === 'km' ? 'A cada 1 km' : 'A cada 500 m'}
          </button>
        ))}
      </div>
      <p className="c-xs c-mute">Fala os km juntos e o tempo, sem comparar ninguém. O volume e a sua voz pessoal ficam em Dados na tela.</p>
    </Sheet>
  )
}

// ─────────────────────────── aparece pra todos ───────────────────────────
export function SheetAparece({ open, onClose, s }: { open: boolean; onClose: () => void; s: Session }) {
  const { update } = useDB()
  const toast = useToast()
  const comMapa = s.modalidade === 'corrida' || s.modalidade === 'caminhada'
  const metas = s.modalidade === 'caminhada' ? [0, 2, 3, 5] : [0, 3, 5, 8, 10]
  const mapa = s.mapaSala !== false
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Ajuste da sessão · vale pra todos" title="Aparece pra todos">
      <p className="c-sm c-mute">Km juntos e tempo aparecem sempre. O ritmo, cada um vê o seu.</p>
      {comMapa ? (
        <>
          <span className="c-lbl">Meta do treino</span>
          <div className="c-row c-wrap" role="radiogroup" aria-label="Meta do treino em km" style={{ gap: 8 }}>
            {metas.map((m) => {
              const on = (s.metaKm ?? 0) === m
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={on ? 'c-chip on' : 'c-chip'}
                  onClick={() => {
                    update((d) => {
                      const x = d.sessions.find((y) => y.id === s.id)
                      if (x) x.metaKm = m || null
                    })
                    toast(m ? `Meta da sala: ${m} km juntos` : 'Sala sem meta de km')
                  }}
                >
                  {m ? `${m} km` : 'Sem meta'}
                </button>
              )
            })}
          </div>
          <div className="c-li" style={{ paddingLeft: 0, paddingRight: 0 }}>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Mapa ao vivo pra sala</span>
              <span className="c-xs c-mute">Só quem tá na sala vê. Desligado, ninguém vê a posição de ninguém.</span>
            </span>
            <button
              type="button"
              className={mapa ? 'c-sw on' : 'c-sw'}
              role="switch"
              aria-checked={mapa}
              aria-label="Mapa ao vivo pra sala"
              onClick={() => {
                update((d) => {
                  const x = d.sessions.find((y) => y.id === s.id)
                  if (x) x.mapaSala = !mapa
                })
                toast(mapa ? 'Mapa da sala desligado' : 'Mapa da sala ligado')
              }}
            />
          </div>
        </>
      ) : (
        <p className="c-sm">{s.modalidade === 'natacao' ? 'Natação: metros, sem mapa. Cada um marca as voltas no seu celular.' : 'Academia: sem mapa. Aparece o tempo e quem tá junto.'}</p>
      )}
    </Sheet>
  )
}

// ─────────────────────────── seu status ───────────────────────────
export function SheetStatus({ open, onClose, s }: { open: boolean; onClose: () => void; s: Session }) {
  const { db, update } = useDB()
  const toast = useToast()
  const lugar = noLugar(db, s.placeId) || 'no lugar'
  const atual = db.sessionParticipants.find((p) => p.sessionId === s.id && p.personId === db.meId)?.status ?? null
  const ops: { t: string; tipo: PresencaStatusTipo }[] = [
    { t: `cheguei ${lugar}`, tipo: 'cheguei' },
    { t: 'tô indo', tipo: 'indo' },
    { t: g(S.me(db), 'pronto', 'pronta'), tipo: 'pronto' },
    { t: 'e aí, bora?', tipo: 'eai' },
  ]
  return (
    <Sheet open={open} onClose={onClose} eyebrow="O grupo vê o que você marcar · nunca o GPS" title="Seu status">
      <div className="c-row c-wrap" role="radiogroup" aria-label="Seu status na sala" style={{ gap: 8 }}>
        {ops.map((o) => (
          <button
            key={o.t}
            type="button"
            role="radio"
            aria-checked={atual === o.t}
            className={atual === o.t ? 'c-chip on' : 'c-chip'}
            onClick={() => {
              update((d) => setPresenceStatus(d, o.t, o.tipo))
              toast(`Status: “${o.t}”`)
              onClose()
            }}
          >
            {o.t}
          </button>
        ))}
      </div>
      {atual && (
        <button
          type="button"
          className="c-btn sec"
          onClick={() => {
            update((d) => setPresenceStatus(d, null))
            toast('Status apagado')
            onClose()
          }}
        >
          Apagar meu status
        </button>
      )}
      <p className="c-xs c-mute">Aparece pro grupo no Início e na sala. Some quando o treino acaba.</p>
    </Sheet>
  )
}
