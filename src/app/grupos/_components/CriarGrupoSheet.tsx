'use client'
// Criar grupo: nome, foto (capa), horário, modalidade, cor, emblema e quem chamar.
// Quem cria escolhe a cara do grupo e todo mundo vê igual.
import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, Icon, Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { createGroup } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Group, Modalidade } from '@/lib/types'
import { CAPAS, CORES_GRUPO, EMBLEMAS, MODALIDADES, capaPos, emblemaDe, type EmblemaId } from '../_lib/grupos'
import { Emblema } from './ui'

const DIAS = [
  { id: 'seg', nome: 'Seg' },
  { id: 'ter', nome: 'Ter' },
  { id: 'qua', nome: 'Qua' },
  { id: 'qui', nome: 'Qui' },
  { id: 'sex', nome: 'Sex' },
  { id: 'sab', nome: 'Sáb' },
  { id: 'dom', nome: 'Dom' },
]
const HORAS = ['06:00', '12:00', '18:30', '20:00']
const horaTxt = (h: string) => {
  const [a, b] = h.split(':').map(Number)
  return b ? `${a}h${String(b).padStart(2, '0')}` : `${a}h`
}
const SIGLA: Record<string, string> = { seg: 'seg', ter: 'ter', qua: 'qua', qui: 'qui', sex: 'sex', sab: 'sáb', dom: 'dom' }

/** Lê uma foto do celular e reduz pra caber no aparelho (JPEG ~1000 px). */
export async function fotoReduzida(file: File, max = 1000): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = erro
      i.src = url
    })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k)
    c.height = Math.round(img.height * k)
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.72)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function CriarGrupoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const router = useRouter()
  const toast = useToast()
  const [nome, setNome] = useState('')
  const [capa, setCapa] = useState(CAPAS[4].src)
  const [dias, setDias] = useState<string[]>(['sab'])
  const [hora, setHora] = useState('06:00')
  const [mods, setMods] = useState<Modalidade[]>([db.settings.modalidadeLembrada === 'em-casa' || db.settings.modalidadeLembrada === 'funcional' ? 'caminhada' : db.settings.modalidadeLembrada])
  const [cor, setCor] = useState('verde')
  const [emb, setEmb] = useState<EmblemaId>('raio')
  const [chamados, setChamados] = useState<string[]>([])
  const [erro, setErro] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setErro('')
  }, [open])

  const amigos = db.people.filter((p) => p.amigo && p.id !== db.meId)
  const preview: Pick<Group, 'cor' | 'emblema' | 'nome' | 'emblemaLabel'> = { cor, emblema: emb, nome: nome || 'Seu grupo', emblemaLabel: `${emblemaDe(emb).nome}, ${cor}` }
  const diasOrdem = DIAS.map((x) => x.id).filter((x) => dias.includes(x))
  const agendaTxt = diasOrdem.length ? `${diasOrdem.map((d) => SIGLA[d]).join(', ').replace(/, ([^,]*)$/, ' e $1')}, ${horaTxt(hora)}` : 'a combinar'
  const descricao = mods.length ? mods.map((m) => MODALIDADES.find((x) => x.id === m)?.nome ?? m).join(' e ').replace(/^(.)/, (c) => c.toUpperCase()) : 'Treino junto'

  const toggle = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v])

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

  function criar() {
    const n = nome.trim()
    if (n.length < 3) {
      setErro('Dá um nome com pelo menos 3 letras.')
      return
    }
    if (!mods.length) {
      setErro('Escolhe pelo menos uma modalidade.')
      return
    }
    let id = ''
    update((d) => {
      id = createGroup(d, { nome: n, descricao: descricao.charAt(0).toUpperCase() + descricao.slice(1).toLowerCase(), capa, cor, emblema: emb, convidados: chamados })
      const g = d.groups.find((x) => x.id === id)
      if (g) {
        g.agenda = agendaTxt
        g.modalidades = mods
        g.dias = diasOrdem
        g.hora = hora
        g.emblemaLabel = `${emblemaDe(emb).nome}, ${cor}`
      }
    })
    onClose()
    setNome('')
    setChamados([])
    toast(
      <>
        Grupo <b>{n}</b> criado
      </>,
    )
    if (id) router.push(R.grupo(id))
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Montar a turma"
      title="Criar grupo"
      footer={
        <>
          {erro && (
            <p className="c-xs" role="alert" style={{ color: 'var(--c-fire-t)' }}>
              {erro}
            </p>
          )}
          <button type="button" className="c-btn" onClick={criar}>
            Criar grupo
          </button>
        </>
      }
    >
      {/* prévia: assim o grupo vê */}
      <section className="c-card ph" aria-label="Prévia: assim o grupo vê">
        <div className="c-photo" style={{ minHeight: 120, border: 0, borderRadius: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, padding: '8px 10px 10px 14px' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={capa} alt="" style={{ objectPosition: capaPos(capa) }} />
          <div className="c-row" style={{ justifyContent: 'flex-end' }}>
            <span className="c-tag ov">Assim o grupo vê</span>
          </div>
          <div className="c-row" style={{ gap: 12, alignItems: 'flex-end' }}>
            <Emblema g={preview} size={46} label={false} />
            <span className="c-col c-f1" style={{ gap: 2, color: '#FFFFFF' }}>
              <span className="c-d c-h2">{nome.trim() || 'Seu grupo'}</span>
              <span className="c-xs">
                {descricao} · {agendaTxt}
              </span>
            </span>
          </div>
        </div>
      </section>

      <div className="c-field">
        <label className="c-lbl" htmlFor="cg-nome">
          Nome
        </label>
        <input id="cg-nome" className="c-in" type="text" maxLength={32} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Caminhada do Prédio" autoComplete="off" />
      </div>

      <div className="c-col" style={{ gap: 6 }}>
        <span className="c-lbl">Foto da capa</span>
        <div className="c-row" style={{ gap: 8, overflowX: 'auto', paddingBottom: 4, margin: '0 -18px', paddingLeft: 18, paddingRight: 18, scrollbarWidth: 'none' }} role="radiogroup" aria-label="Foto da capa">
          <button type="button" className="c-opt col" onClick={() => fileRef.current?.click()} style={{ width: 78, minHeight: 66, flex: 'none', padding: 4, gap: 4, fontSize: 'calc(12px * var(--c-fs))' }} aria-label="Tirar ou escolher uma foto do celular">
            <Icon name="camera" size={22} />
            Sua foto
          </button>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onFoto} hidden />
          {(capa.startsWith('data:') ? [{ src: capa, alt: 'sua foto', pos: 'center' }, ...CAPAS] : CAPAS).map((c) => (
            <button
              key={c.src.slice(0, 60)}
              type="button"
              role="radio"
              aria-checked={capa === c.src}
              aria-label={`Capa: ${c.alt}`}
              onClick={() => setCapa(c.src)}
              style={{ position: 'relative', width: 78, height: 66, flex: 'none', padding: 0, borderRadius: 14, overflow: 'hidden', cursor: 'pointer', border: capa === c.src ? '3px solid var(--c-sel)' : 'var(--c-bw) solid var(--c-line2)', background: 'var(--c-card2)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.src} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: c.pos }} />
            </button>
          ))}
        </div>
      </div>

      <div className="c-col" style={{ gap: 6 }}>
        <span className="c-lbl">Modalidade · dá pra marcar mais de uma</span>
        <div className="c-g4" role="group" aria-label="Modalidade" style={{ gap: 6 }}>
          {MODALIDADES.map((m) => (
            <button key={m.id} type="button" className={`c-opt${mods.includes(m.id) ? ' on' : ''}`} aria-pressed={mods.includes(m.id)} onClick={() => setMods(toggle(mods, m.id))} style={{ padding: '0 4px', fontSize: 'calc(13px * var(--c-fs))' }}>
              {m.nome}
            </button>
          ))}
        </div>
      </div>

      <div className="c-col" style={{ gap: 6 }}>
        <span className="c-lbl">Horário · os dias que a turma treina</span>
        <div className="c-g7" role="group" aria-label="Dias" style={{ gap: 4 }}>
          {DIAS.map((d) => (
            <button key={d.id} type="button" className={`c-opt${dias.includes(d.id) ? ' on' : ''}`} aria-pressed={dias.includes(d.id)} onClick={() => setDias(toggle(dias, d.id))} style={{ padding: 0, fontSize: 'calc(12px * var(--c-fs))' }}>
              {d.nome}
            </button>
          ))}
        </div>
        <div className="c-row" role="radiogroup" aria-label="Hora" style={{ gap: 6 }}>
          {HORAS.map((h) => (
            <button key={h} type="button" role="radio" aria-checked={hora === h} className={`c-opt${hora === h ? ' on' : ''}`} onClick={() => setHora(h)} style={{ flex: 1, padding: 0 }}>
              <span className="c-num" style={{ fontSize: 'calc(20px * var(--c-dz) * var(--c-fs))' }}>
                {horaTxt(h)}
              </span>
            </button>
          ))}
          <label className="c-opt" style={{ flex: 1.2, padding: '0 4px', position: 'relative' }}>
            <span className="tb3-sr">Outro horário</span>
            <input type="time" value={hora} onChange={(e) => e.target.value && setHora(e.target.value)} style={{ width: '100%', border: 0, background: 'transparent', color: 'inherit', font: 'inherit', textAlign: 'center' }} />
          </label>
        </div>
      </div>

      <div className="c-col" style={{ gap: 6 }}>
        <span className="c-lbl">Cor do grupo</span>
        <div className="c-row c-wrap" role="radiogroup" aria-label="Cor do grupo" style={{ gap: 8 }}>
          {CORES_GRUPO.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={cor === c.id}
              aria-label={`Cor ${c.nome}`}
              className="a-livre"
              onClick={() => setCor(c.id)}
              style={{ '--pick': c.hex, width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))', border: '2px solid var(--c-card)', boxShadow: cor === c.id ? '0 0 0 3px var(--c-sel)' : '0 0 0 1px var(--c-line2)' } as CSSProperties}
            />
          ))}
        </div>
      </div>

      <div className="c-col" style={{ gap: 6 }}>
        <span className="c-lbl">Emblema</span>
        <div className="c-row c-sb" role="radiogroup" aria-label="Emblema">
          {EMBLEMAS.map((e) => (
            <button key={e.id} type="button" role="radio" aria-checked={emb === e.id} aria-label={`Emblema ${e.nome}`} onClick={() => setEmb(e.id)} style={{ padding: 0, border: 0, background: 'none', borderRadius: 14, cursor: 'pointer', boxShadow: emb === e.id ? '0 0 0 3px var(--c-bg), 0 0 0 6px var(--c-sel)' : 'none' }}>
              <Emblema g={{ ...preview, emblema: e.id }} size={44} border={false} radius={14} label={false} />
            </button>
          ))}
        </div>
      </div>

      {amigos.length > 0 && (
        <div className="c-col" style={{ gap: 6 }}>
          <span className="c-lbl">Chamar agora · recebem o convite</span>
          <div className="c-row c-wrap" style={{ gap: 8 }}>
            {amigos.map((p) => {
              const on = chamados.includes(p.id)
              return (
                <button key={p.id} type="button" aria-pressed={on} onClick={() => setChamados(toggle(chamados, p.id))} className={`c-chip${on ? ' on' : ''}`} style={{ paddingLeft: 4, gap: 8 }}>
                  <Avatar person={p} size="s" decorative />
                  {p.nome}
                </button>
              )
            })}
          </div>
        </div>
      )}
      <p className="c-xs c-mute">Só quem criou muda a capa, a cor e o emblema. Todo mundo do grupo vê igual. Só maiores de 18.</p>
    </Sheet>
  )
}
