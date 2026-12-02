'use client'
// Convidar pro grupo: link (compartilhar do celular, WhatsApp, copiar), QR pra mostrar na hora,
// salvar o QR e chamar direto quem já está no app. Só maiores de 18.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Avatar, Icon, QR, Sheet, useToast, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { XP, novoId, diaBR } from '@/lib/economy'
import { codigoConvite, compartilhar, linkConvite, noGrupo, proGrupo, whatsappLink } from '../_lib/grupos'

export function ConvidarSheet({ open, onClose, grupoId }: { open: boolean; onClose: () => void; grupoId?: string | null }) {
  const { db, update } = useDB()
  const toast = useToast()
  const { xp } = useModoJogo()
  const meus = S.meusGrupos(db)
  const [gid, setGid] = useState<string | null>(grupoId ?? meus[0]?.id ?? null)
  useEffect(() => {
    if (open) setGid(grupoId ?? meus[0]?.id ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, grupoId])
  const g = gid ? S.grupo(db, gid) : undefined
  const me = S.me(db)
  const [origem, setOrigem] = useState('')
  useEffect(() => setOrigem(window.location.origin), [])

  const url = g ? linkConvite(g) : `${origem}/boas-vindas?convite=${encodeURIComponent(me.id)}`
  const texto = g ? `Bora treinar junto? Entra ${noGrupo(g)} no TB3 Move Junto. Código: ${codigoConvite(g)}` : `Bora treinar junto? Baixa o TB3 Move Junto e treina comigo.`

  const membros = new Set(g ? db.groupMembers.filter((m) => m.grupoId === g.id).map((m) => m.personId) : [])
  const amigos = db.people.filter((p) => p.amigo && p.id !== db.meId && !membros.has(p.id))
  const convidados = new Set(g ? db.invites.filter((i) => i.tipo === 'grupo' && i.grupoId === g.id && i.deId === db.meId && i.status === 'pendente').map((i) => i.paraId) : [])

  async function onShare() {
    const r = await compartilhar({ title: g ? `Convite ${proGrupo(g)}` : 'TB3 Move Junto', text: texto, url })
    if (r === 'copy') toast('Link copiado. É só colar na conversa.')
    else if (r === 'fail') toast('Não deu pra compartilhar daqui. Mostra o QR pra pessoa.')
  }
  async function onCopy() {
    try {
      await navigator.clipboard.writeText(url)
      toast('Link do convite copiado')
    } catch {
      toast('Não deu pra copiar. Mostra o QR pra pessoa.')
    }
  }
  async function onBaixar() {
    try {
      const data = await QRCode.toDataURL(url, { margin: 2, width: 720, color: { dark: '#0A0F12', light: '#FFFFFF' } })
      const a = document.createElement('a')
      a.href = data
      a.download = `convite-${g ? g.id : 'tb3'}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      toast('QR do convite salvo')
    } catch {
      toast('Não deu pra salvar o QR agora')
    }
  }
  function chamar(pid: string) {
    if (!g) return
    const nome = S.pessoa(db, pid)?.nome ?? ''
    update((d) => {
      d.invites.push({ id: novoId(d, 'inv'), tipo: 'grupo', grupoId: g.id, sessionId: null, deId: d.meId, paraId: pid, em: d.clock, status: 'pendente', texto: null })
      if (!d.groupMembers.some((m) => m.grupoId === g.id && m.personId === pid)) d.groupMembers.push({ id: `gm-${g.id}-${pid}`, grupoId: g.id, personId: pid, papel: 'membro', desde: diaBR(d.clock), status: 'convidado', metaPessoal: 3 })
    })
    toast(
      <>
        Convite mandado pra <b>{nome}</b>
      </>,
      {
        undo: () =>
          update((d) => {
            const i = d.invites.findIndex((x) => x.tipo === 'grupo' && x.grupoId === g.id && x.paraId === pid && x.deId === d.meId && x.status === 'pendente')
            if (i >= 0) d.invites.splice(i, 1)
            const m = d.groupMembers.findIndex((x) => x.grupoId === g.id && x.personId === pid && x.status === 'convidado')
            if (m >= 0) d.groupMembers.splice(m, 1)
          }),
      },
    )
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow={g ? 'Convidar pro grupo' : 'Chamar pro app'} title={g ? g.nome : 'Chamar amigo'} footer={
      <button type="button" className="c-btn" onClick={onShare} style={{ gap: 10 }}>
        <Icon name="compartilhar" size={20} />
        Compartilhar link
      </button>
    }>
      {meus.length > 1 && !grupoId && (
        <div className="c-row c-wrap" role="radiogroup" aria-label="Pra qual grupo" style={{ gap: 8 }}>
          {meus.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={x.id === gid} className={`c-chip${x.id === gid ? ' on' : ''}`} onClick={() => setGid(x.id)}>
              {x.nome}
            </button>
          ))}
        </div>
      )}
      <section className="c-card" aria-label="QR do convite" style={{ alignItems: 'center', gap: 10 }}>
        <QR value={url} size={196} label={g ? `QR do convite ${proGrupo(g)}` : 'QR do convite pro app'} />
        {g && (
          <div className="c-col c-ctr" style={{ gap: 2 }}>
            <span className="c-lbl">Código do convite</span>
            <span className="c-num" style={{ fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))', letterSpacing: 1 }}>
              {codigoConvite(g)}
            </span>
          </div>
        )}
        <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
          Mostra o QR pra quem tá do seu lado, ou manda o link. {g ? 'Quem entra vê a capa, a cor e o emblema iguais aos seus.' : ''}
        </p>
      </section>
      <div className="c-g3" style={{ gap: 8 }}>
        <a className="c-btn sec sm in" href={whatsappLink(`${texto} ${url}`)} target="_blank" rel="noreferrer" style={{ padding: '0 8px', gap: 6 }}>
          <Icon name="chat" size={18} color="var(--c-grp-t)" />
          WhatsApp
        </a>
        <button type="button" className="c-btn sec sm in" onClick={onCopy} style={{ padding: '0 8px', gap: 6 }}>
          <Icon name="link" size={18} color="var(--c-grp-t)" />
          Copiar
        </button>
        <button type="button" className="c-btn sec sm in" onClick={onBaixar} style={{ padding: '0 8px', gap: 6 }}>
          <Icon name="baixar" size={18} color="var(--c-grp-t)" />
          Salvar QR
        </button>
      </div>
      {g && amigos.length > 0 && (
        <section className="c-col" aria-label="Chamar quem já está no app" style={{ gap: 6 }}>
          <span className="c-lbl">Já estão no app</span>
          <div className="c-list">
            {amigos.map((p) => {
              const ja = convidados.has(p.id)
              return (
                <div key={p.id} className="c-li" style={{ cursor: 'default' }}>
                  <Avatar person={p} size="md" decorative />
                  <span className="c-col c-f1" style={{ gap: 1 }}>
                    <span className="c-b">{p.nome}</span>
                    <span className="c-xs c-mute">{p.bairro}, {p.cidade}</span>
                  </span>
                  {ja ? (
                    <span className="c-tag sel" role="status">
                      <Icon name="check" size={13} />
                      Chamado
                    </span>
                  ) : (
                    <button type="button" className="c-btn sec sm in" onClick={() => chamar(p.id)} aria-label={`Chamar ${p.nome} ${proGrupo(g)}`}>
                      Chamar
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}
      <p className="c-xs c-mute">
        {xp ? (
          <>
            Amigo que você chamou fez o 1º treino? <b className="c-ta">+{XP.convite} XP</b> pra você e +{XP.contaNova} pra ele (até 3 na temporada).{' '}
          </>
        ) : null}
        Só maiores de 18.
      </p>
    </Sheet>
  )
}
