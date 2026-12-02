'use client'
// Folhas da página do grupo: mais opções, personalizar (só o criador muda; os outros veem e
// sugerem), chamar alguém pro treino e o mural inteiro.
import Link from 'next/link'
import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, Icon, Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { horaCurta, postToWall } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Group, Person } from '@/lib/types'
import { CAPAS, CORES_GRUPO, EMBLEMAS, capaPos, chamarPessoa, comArtigo, doGrupo, emblemaDe, jaChamei, meuRsvp, nomeModalidade, quandoCurto, sairDoGrupo, sessoesDoGrupo, type EmblemaId } from '../_lib/grupos'
import { Emblema } from './ui'
import { fotoReduzida } from './CriarGrupoSheet'
import { FormRecado, Recado } from './GrupoSecoes'

// ─────────────────────────── mais opções ───────────────────────────
export function OpcoesSheet({ g, open, onClose, onPersonalizar, onConvidar }: { g: Group; open: boolean; onClose: () => void; onPersonalizar: () => void; onConvidar: () => void }) {
  const { db, update } = useDB()
  const router = useRouter()
  const toast = useToast()
  const avisos = db.settings.avisosPorGrupo[g.id] !== false
  const fixado = db.settings.gruposFixados.includes(g.id)
  const souDono = g.criadorId === db.meId

  function sair() {
    const fix = [...db.settings.gruposFixados]
    update((d) => sairDoGrupo(d, g.id))
    onClose()
    toast(
      <>
        Você saiu {doGrupo(g).split(' ')[0]} <b>{g.nome}</b>. Seus treinos ficam com você.
      </>,
      {
        undo: () =>
          update((d) => {
            if (!d.groupMembers.some((m) => m.grupoId === g.id && m.personId === d.meId)) {
              d.groupMembers.push({ id: `gm-${g.id}-${d.meId}`, grupoId: g.id, personId: d.meId, papel: g.criadorId === d.meId ? 'criador' : 'membro', desde: g.desde, status: 'ativo', metaPessoal: d.settings.metaSemana })
              const gg = d.groups.find((x) => x.id === g.id)
              if (gg) gg.totalPessoas += 1
            }
            d.settings.gruposFixados = fix
          }),
      },
    )
    router.push(R.grupos)
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow="Mais opções" title={g.nome}>
      <div className="c-list">
        <button type="button" className="c-li" onClick={() => { onClose(); onPersonalizar() }} style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
          <span className="c-lico g" aria-hidden="true">
            <Icon name="paleta" size={20} />
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Personalizar grupo</span>
            <span className="c-xs c-mute">{souDono ? 'Capa, cor, emblema, nome e regras' : `Só ${comArtigo(S.pessoa(db, g.criadorId))} muda. Dá pra sugerir`}</span>
          </span>
          <Icon name="seta-dir" size={18} />
        </button>
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-lico g" aria-hidden="true">
            <Icon name="sino" size={20} />
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Avisos deste grupo</span>
            <span className="c-xs c-mute">Treino, recado e quem chegou</span>
          </span>
          <button type="button" className={`c-sw${avisos ? ' on' : ''}`} aria-pressed={avisos} aria-label={avisos ? 'Avisos deste grupo ligados' : 'Avisos deste grupo desligados'} onClick={() => update((d) => void (d.settings.avisosPorGrupo[g.id] = !avisos))} />
        </div>
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-lico g" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 3h6l-1 6 3 3H7l3-3z" />
              <path d="M12 12v9" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Fixar no topo</span>
            <span className="c-xs c-mute">Aparece primeiro em Meus grupos e no Início</span>
          </span>
          <button
            type="button"
            className={`c-sw${fixado ? ' on' : ''}`}
            aria-pressed={fixado}
            aria-label={fixado ? `${g.nome} fixado no topo` : `Fixar ${g.nome} no topo`}
            onClick={() => update((d) => void (d.settings.gruposFixados = fixado ? d.settings.gruposFixados.filter((x) => x !== g.id) : [g.id, ...d.settings.gruposFixados]))}
          />
        </div>
        <button type="button" className="c-li" onClick={() => { onClose(); onConvidar() }} style={{ background: 'none', border: 0, borderBottom: 'var(--c-bw) solid var(--c-div)', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
          <span className="c-lico g" aria-hidden="true">
            <Icon name="compartilhar" size={20} />
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Convidar pro grupo</span>
            <span className="c-xs c-mute">Link, WhatsApp ou QR code</span>
          </span>
          <Icon name="seta-dir" size={18} />
        </button>
        <Link className="c-li" href={`${R.desafios}?grupo=${g.id}`}>
          <span className="c-lico g" aria-hidden="true">
            <Icon name="desafios" size={20} />
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Desafios do grupo</span>
            <span className="c-xs c-mute">Ativos, concluídos e criar um novo</span>
          </span>
          <Icon name="seta-dir" size={18} />
        </Link>
        <Link className="c-li" href={`${R.agenda}?grupo=${g.id}`}>
          <span className="c-lico g" aria-hidden="true">
            <Icon name="agenda" size={20} />
          </span>
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-b">Marcar treino</span>
            <span className="c-xs c-mute">Dia, hora, lugar e lembrete</span>
          </span>
          <Icon name="seta-dir" size={18} />
        </Link>
      </div>
      <button type="button" className="c-btn sec sm in" onClick={sair} style={{ color: 'var(--c-fire-t)' }}>
        Sair do grupo
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
        Sair não apaga seus treinos nem suas figurinhas.
      </p>
    </Sheet>
  )
}

// ─────────────────────────── personalizar ───────────────────────────
export function PersonalizarSheet({ g, open, onClose }: { g: Group; open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const souDono = g.criadorId === db.meId
  const dono = S.pessoa(db, g.criadorId)
  const [nome, setNome] = useState(g.nome)
  const [capa, setCapa] = useState(g.capa)
  const [cor, setCor] = useState(g.cor)
  const [emb, setEmb] = useState<EmblemaId>(g.emblema)
  const [regras, setRegras] = useState(g.regras)
  const [sugestao, setSugestao] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setNome(g.nome)
    setCapa(g.capa)
    setCor(g.cor)
    setEmb(g.emblema)
    setRegras(g.regras)
    setSugestao('')
  }, [open, g])

  async function onFoto(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setCapa(await fotoReduzida(f))
    } catch {
      toast('Não deu pra abrir essa foto. Tenta outra.')
    }
  }

  function salvar() {
    const antes = { nome: g.nome, capa: g.capa, cor: g.cor, emblema: g.emblema, emblemaLabel: g.emblemaLabel, regras: g.regras }
    update((d) => {
      const x = d.groups.find((y) => y.id === g.id)
      if (!x) return
      x.nome = nome.trim() || x.nome
      x.capa = capa
      x.cor = cor
      x.emblema = emb
      x.emblemaLabel = `${emblemaDe(emb).nome}, ${CORES_GRUPO.find((c) => c.id === cor)?.nome ?? cor}`
      x.regras = regras.trim() || x.regras
    })
    onClose()
    toast('Grupo atualizado. Todo mundo vê igual.', { undo: () => update((d) => void Object.assign(d.groups.find((y) => y.id === g.id) ?? {}, antes)) })
  }
  function sugerir() {
    const t = sugestao.trim()
    if (!t) {
      toast('Escreve a sugestão antes de mandar.')
      return
    }
    update((d) => {
      postToWall(d, g.id, `Sugestão pro ${dono?.nome ?? 'grupo'}: ${t}`)
    })
    onClose()
    toast('Sugestão mandada no mural do grupo')
  }

  const prev = { cor, emblema: emb, nome: nome || g.nome, emblemaLabel: '' }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={souDono ? 'Você criou o grupo' : `Só ${comArtigo(dono)} muda`}
      title="Personalizar grupo"
      footer={
        souDono ? (
          <button type="button" className="c-btn" onClick={salvar}>
            Salvar pra todo mundo
          </button>
        ) : (
          <button type="button" className="c-btn" onClick={sugerir}>
            Mandar sugestão
          </button>
        )
      }
    >
      <section className="c-card ph" aria-label="Assim o grupo vê">
        <div className="c-photo" style={{ minHeight: 120, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, padding: '8px 10px 10px 14px' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={capa} alt="" style={{ objectPosition: capaPos(capa) }} />
          <div className="c-row" style={{ justifyContent: 'flex-end' }}>
            <span className="c-tag ov">Assim o grupo vê</span>
          </div>
          <div className="c-row" style={{ gap: 12, alignItems: 'flex-end', color: '#FFFFFF' }}>
            <Emblema g={prev} size={46} label={false} />
            <span className="c-d c-h2">{nome || g.nome}</span>
          </div>
        </div>
      </section>

      {souDono ? (
        <>
          <div className="c-field">
            <label className="c-lbl" htmlFor="pg-nome">
              Nome
            </label>
            <input id="pg-nome" className="c-in" value={nome} maxLength={32} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="c-col" style={{ gap: 6 }}>
            <span className="c-lbl">Capa</span>
            <div className="c-row" role="radiogroup" aria-label="Capa" style={{ gap: 8, overflowX: 'auto', margin: '0 -18px', padding: '0 18px 4px', scrollbarWidth: 'none' }}>
              <button type="button" className="c-opt col" onClick={() => fileRef.current?.click()} style={{ width: 78, minHeight: 66, flex: 'none', padding: 4, gap: 4, fontSize: 'calc(12px * var(--c-fs))' }} aria-label="Tirar ou escolher uma foto do celular">
                <Icon name="camera" size={22} />
                Sua foto
              </button>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onFoto} hidden />
              {(capa.startsWith('data:') ? [{ src: capa, alt: 'sua foto', pos: 'center' }, ...CAPAS] : CAPAS).map((c) => (
                <button key={c.src.slice(0, 60)} type="button" role="radio" aria-checked={capa === c.src} aria-label={`Capa: ${c.alt}`} onClick={() => setCapa(c.src)} style={{ position: 'relative', width: 78, height: 66, flex: 'none', padding: 0, borderRadius: 14, overflow: 'hidden', cursor: 'pointer', border: capa === c.src ? '3px solid var(--c-sel)' : 'var(--c-bw) solid var(--c-line2)', background: 'var(--c-card2)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.src} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: c.pos }} />
                </button>
              ))}
            </div>
          </div>
          <div className="c-col" style={{ gap: 6 }}>
            <span className="c-lbl">Cor</span>
            <div className="c-row c-wrap" role="radiogroup" aria-label="Cor do grupo" style={{ gap: 8 }}>
              {CORES_GRUPO.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={cor === c.id} aria-label={`Cor ${c.nome}`} className="a-livre" onClick={() => setCor(c.id)} style={{ '--pick': c.hex, width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))', border: '2px solid var(--c-card)', boxShadow: cor === c.id ? '0 0 0 3px var(--c-sel)' : '0 0 0 1px var(--c-line2)' } as CSSProperties} />
              ))}
            </div>
          </div>
          <div className="c-col" style={{ gap: 6 }}>
            <span className="c-lbl">Emblema</span>
            <div className="c-row c-sb" role="radiogroup" aria-label="Emblema">
              {EMBLEMAS.map((e) => (
                <button key={e.id} type="button" role="radio" aria-checked={emb === e.id} aria-label={`Emblema ${e.nome}`} onClick={() => setEmb(e.id)} style={{ padding: 0, border: 0, background: 'none', borderRadius: 14, cursor: 'pointer', boxShadow: emb === e.id ? '0 0 0 3px var(--c-bg), 0 0 0 6px var(--c-sel)' : 'none' }}>
                  <Emblema g={{ ...prev, emblema: e.id }} size={44} border={false} radius={14} label={false} />
                </button>
              ))}
            </div>
          </div>
          <div className="c-field">
            <label className="c-lbl" htmlFor="pg-regras">
              Regras do desafio
            </label>
            <textarea id="pg-regras" className="c-in" value={regras} onChange={(e) => setRegras(e.target.value)} rows={4} style={{ height: 'auto', padding: '12px 14px', lineHeight: 1.4, resize: 'vertical' }} />
          </div>
        </>
      ) : (
        <>
          <div className="c-list">
            <div className="c-li" style={{ cursor: 'default' }}>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <span className="c-xs c-mute">Cor e emblema</span>
                <span className="c-b">{g.emblemaLabel}</span>
              </span>
              <Emblema g={g} size={36} border={false} radius={10} label={false} />
            </div>
            <div className="c-li" style={{ cursor: 'default', alignItems: 'flex-start' }}>
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-xs c-mute">Regras do desafio</span>
                <span className="c-sm">{g.regras}</span>
              </span>
            </div>
          </div>
          <div className="c-field">
            <label className="c-lbl" htmlFor="pg-sug">
              Sugerir pro {dono?.nome}
            </label>
            <textarea id="pg-sug" className="c-in" value={sugestao} onChange={(e) => setSugestao(e.target.value)} rows={3} placeholder="Ex.: que tal a capa da praça no sábado?" style={{ height: 'auto', padding: '12px 14px', lineHeight: 1.4, resize: 'vertical' }} />
            <p className="c-xs c-mute">Vai como recado no mural. Só o grupo vê.</p>
          </div>
        </>
      )}
    </Sheet>
  )
}

// ─────────────────────────── chamar alguém pro treino ───────────────────────────
export function ChamarSheet({ g, pessoa, open, onClose }: { g: Group; pessoa: Person | null; open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const sessoes = sessoesDoGrupo(db, g.id, 14).filter((s) => !db.activities.some((a) => a.sessionId === s.id && a.personId === db.meId))
  const [sid, setSid] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  useEffect(() => {
    if (!open || !pessoa) return
    const alvo = sessoes.find((s) => db.sessionParticipants.find((p) => p.sessionId === s.id && p.personId === pessoa.id)?.rsvp !== 'vou') ?? sessoes[0]
    setSid(alvo?.id ?? null)
    setTexto(`Bora, ${pessoa.nome}? ${alvo && meuRsvp(db, alvo.id) === 'vou' ? 'Eu vou!' : 'Vamo junto!'}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pessoa?.id])
  if (!pessoa) return null

  function mandar() {
    if (!pessoa) return
    const s = sid ? db.sessions.find((x) => x.id === sid) : null
    update((d) => chamarPessoa(d, pessoa.id, sid, g.id, texto))
    onClose()
    toast(
      <>
        Você chamou {comArtigo(pessoa)}
        {s ? ` pro treino de ${quandoCurto(db, s.inicio).toLowerCase()}` : ''}
      </>,
      {
        undo: () =>
          update((d) => {
            for (let i = d.invites.length - 1; i >= 0; i--) {
              const x = d.invites[i]
              if (x.deId === d.meId && x.paraId === pessoa.id && x.sessionId === sid && x.tipo === 'treino' && x.status === 'pendente') {
                d.invites.splice(i, 1)
                break
              }
            }
          }),
      },
    )
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow={g.nome} title={`Chamar ${comArtigo(pessoa)}`} footer={
      <button type="button" className="c-btn" onClick={mandar} style={{ gap: 8 }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
        </svg>
        Mandar
      </button>
    }>
      <div className="c-row" style={{ gap: 12 }}>
        <Avatar person={pessoa} size="l" ring="grupo" decorative />
        <p className="c-sm c-f1">
          {pessoa.nome} recebe um aviso com o treino e o seu recado. Sem cobrança: chamar é carinho, não vale XP.
        </p>
      </div>
      {sessoes.length > 0 ? (
        <div className="c-col" style={{ gap: 6 }} role="radiogroup" aria-label="Pra qual treino">
          <span className="c-lbl">Pra qual treino</span>
          {sessoes.slice(0, 4).map((s) => {
            const r = db.sessionParticipants.find((p) => p.sessionId === s.id && p.personId === pessoa.id)?.rsvp
            const on = sid === s.id
            const ja = jaChamei(db, pessoa.id, s.id)
            return (
              <button key={s.id} type="button" role="radio" aria-checked={on} className={`c-opt${on ? ' on' : ''}`} onClick={() => setSid(s.id)} style={{ justifyContent: 'flex-start', padding: '8px 14px', gap: 12, textAlign: 'left' }}>
                <span className="c-col c-f1" style={{ gap: 1 }}>
                  <span className="c-b">
                    {nomeModalidade(s.modalidade)} · {quandoCurto(db, s.inicio)}
                  </span>
                  <span className="c-xs" style={{ opacity: 0.85 }}>
                    {r === 'vou' ? `${pessoa.nome} já confirmou` : r === 'nao' ? `${pessoa.nome} disse que não dá` : ja ? 'você já chamou' : 'ainda não respondeu'}
                  </span>
                </span>
                <span className="c-xs">{horaCurta(s.inicio)}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="c-sm c-mute">Nada marcado nos próximos dias. O recado vai como convite pro próximo treino que alguém marcar.</p>
      )}
      <div className="c-field">
        <label className="c-lbl" htmlFor="chamar-txt">
          Recado
        </label>
        <input id="chamar-txt" className="c-in" value={texto} maxLength={140} onChange={(e) => setTexto(e.target.value)} />
      </div>
    </Sheet>
  )
}

// ─────────────────────────── mural inteiro ───────────────────────────
export function MuralSheet({ g, open, onClose }: { g: Group; open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const recados = S.mural(db, g.id)
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Só o grupo vê" title={`Mural ${doGrupo(g)}`} footer={<FormRecado grupoId={g.id} placeholder="Manda um recado" />}>
      {recados.map((p) => (
        <Recado key={p.id} postId={p.id} />
      ))}
    </Sheet>
  )
}

