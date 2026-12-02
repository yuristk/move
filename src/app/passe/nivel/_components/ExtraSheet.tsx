'use client'
// Folha da trilha extra (depois do 50): as estrelas, quanto falta e o Turbo de presente
// pra dar a alguém do grupo (economia: giftTurbo). Igual pra quem paga e quem não paga.
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { fmtNum, giftTurbo, levelForXP, treinosParaXP } from '@/lib/economy'
import { Avatar, Sheet, useToast } from '@/components'
import { Ic, TagEstado } from './art'
import { unsTreinos } from '../_lib/passe'

export function ExtraSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const eu = S.me(db)
  const leve = db.settings.modoJogo === 'leve'
  const extras = S.trilhaExtra(db)
  const nivel = levelForXP(eu.xp)
  const presentes = db.inventory.turbos.filter((t) => t.origem.startsWith('estrela-') && t.estado === 'guardado')
  const dados = db.inventory.turbosPresenteDados
  const ids = Array.from(new Set(S.meusGrupos(db).flatMap((g) => S.membros(db, g.id).map((p) => p.id)))).filter((id) => id !== db.meId)
  const pessoas = S.pessoas(db, ids)

  const dar = (paraId: string) => {
    const nome = S.pessoa(db, paraId)?.nome ?? ''
    // as mesmas condições da economia (giftTurbo), conferidas antes pra dar o aviso certo
    if (!presentes.length) return toast('Nenhum Turbo de presente guardado.')
    if (dados.filter((x) => x.paraId === paraId).length >= 2) return toast('Cada pessoa recebe no máximo 2 por temporada.')
    update((d) => {
      giftTurbo(d, paraId)
    })
    onClose()
    toast(
      <>
        Turbo de presente pra <b>{nome}</b>: treino e junto em dobro por 24 h quando ativar.
      </>,
    )
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow="Depois do nível 50" title="Trilha extra" footer={<button type="button" className="c-btn sec" onClick={onClose}>Fechar</button>}>
      <p className="c-sm c-mute">{leve ? `1 estrela a cada ${unsTreinos(treinosParaXP(db, 600))}` : '1 estrela a cada 600 XP'}, igual pra todos. Cada estrela vira 1 Turbo de presente pra dar a alguém do grupo. A 5ª ainda dá o título Estrela do Bonde.</p>
      <div className="c-list">
        {extras.map((e) => {
          const faltam = Math.max(0, e.xp - eu.xp)
          return (
            <div key={e.estrela} className="c-li" style={{ cursor: 'default' }}>
              <span className="c-lico f" aria-hidden="true">
                <Ic.estrela size={18} />
              </span>
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-b">{e.titulo ?? `Estrela ${e.estrela}`}</span>
                <span className="c-xs c-mute">{leve ? (e.titulo ? 'Título e Turbo de presente' : 'Turbo de presente') : `${fmtNum(e.xp)} XP na temporada · ${e.titulo ? 'título e Turbo' : 'Turbo de presente'}`}</span>
              </span>
              {e.ganha ? (
                <TagEstado cls="sel" texto="Ganha" check />
              ) : nivel < 50 ? (
                <span className="c-xs c-mute">{leve ? 'depois da trilha' : 'depois do 50'}</span>
              ) : (
                <span className="c-xs c-ta c-b" style={{ whiteSpace: 'nowrap' }}>
                  {leve ? unsTreinos(treinosParaXP(db, faltam)) : `faltam ${fmtNum(faltam)} XP`}
                </span>
              )}
            </div>
          )
        })}
      </div>
      <section className="c-card" aria-labelledby="extra-presente" style={{ gap: 8 }}>
        <h3 id="extra-presente" className="c-lbl">
          Turbo de presente · {presentes.length} {presentes.length === 1 ? 'guardado' : 'guardados'}
        </h3>
        {presentes.length === 0 ? (
          <p className="c-xs c-mute">Quando você ganhar uma estrela, o turbo aparece aqui pra você dar a alguém do grupo. Cada pessoa recebe no máximo 2 por temporada.</p>
        ) : (
          <div className="c-col" style={{ gap: 0 }}>
            {pessoas.map((p) => {
              const recebeu = dados.filter((x) => x.paraId === p.id).length
              return (
                <div key={p.id} className="c-row" style={{ gap: 10, minHeight: 52, borderBottom: 'var(--c-bw) solid var(--c-div)' }}>
                  <Avatar person={p} size="s" decorative />
                  <span className="c-col c-f1" style={{ gap: 1 }}>
                    <span className="c-sm c-b">{p.nome}</span>
                    {recebeu > 0 && <span className="c-xs c-mute">{recebeu === 1 ? 'Já recebeu 1 de você' : 'Já recebeu 2: o máximo'}</span>}
                  </span>
                  <button type="button" className="c-chip" disabled={recebeu >= 2} onClick={() => dar(p.id)} aria-label={`Dar 1 Turbo de presente pra ${p.nome}`} style={{ opacity: recebeu >= 2 ? 0.5 : 1 }}>
                    <Ic.raio size={16} />
                    Dar
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </Sheet>
  )
}

export default ExtraSheet
