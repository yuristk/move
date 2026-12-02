'use client'
// Galeria de widgets do modo edição: o que ainda não está no Início. Item travado sempre diz o motivo e o atalho.
import Link from 'next/link'
import { Icon } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import type { HomeSlot, WidgetId } from '@/lib/types'
import { MODO_NOME } from '@/app/(inicio)/_lib/inicio'
import { Copo } from '@/app/(inicio)/_components/w/comum'

export function Galeria({ rascunho, onAdd, onLigarSaude }: { rascunho: HomeSlot[]; onAdd: (id: WidgetId) => void; onLigarSaude: () => void }) {
  const { db } = useDB()
  const modo = db.settings.modoJogo
  const fora = db.homeWidgets.filter((w) => !rascunho.some((s) => s.id === w.id))
  const ocultos = rascunho.filter((s) => !s.visivel).length
  const hoje = S.hoje(db)
  const copos = db.health.copos[hoje] ?? 0
  const m = S.missoes(db)

  const gprev = (id: WidgetId) => {
    if (id === 'agua')
      return (
        <div className="c-gprev" aria-hidden="true" style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-start', gap: 6 }}>
          {Array.from({ length: 5 }, (_, i) => (
            <Copo key={i} cheio={i < copos} />
          ))}
        </div>
      )
    if (id === 'missoes') {
      const total = Math.max(m.prontas.length + m.abertas.length, 9)
      return (
        <div className="c-gprev" aria-hidden="true">
          <div className="c-row c-sb" style={{ gap: 6 }}>
            <span className="c-xs c-b">{m.prontas.length} prontas</span>
            {m.xpProntas > 0 && (
              <span className="c-xs c-b" style={{ color: 'var(--c-acc-t)' }}>
                +{m.xpProntas}
              </span>
            )}
          </div>
          <div className="c-row" style={{ gap: 3 }}>
            {Array.from({ length: total }, (_, i) => (
              <i key={i} className={i < m.prontas.length ? 'c-sk a' : 'c-sk m'} style={{ flex: 1, height: 8, opacity: i < m.prontas.length ? 1 : 0.35 }} />
            ))}
          </div>
        </div>
      )
    }
    if (id === 'passos')
      return (
        <div className="c-gprev" aria-hidden="true" style={{ width: 84, flex: 'none', flexDirection: 'row', alignItems: 'flex-end', gap: 5 }}>
          {[14, 26, 20, 34, 22, 10].map((h, i) => (
            <i key={i} className="c-sk m" style={{ width: 9, height: h }} />
          ))}
        </div>
      )
    return (
      <div className="c-gprev" aria-hidden="true">
        <i className="c-sk" style={{ width: '60%' }} />
        <i className="c-sk m" style={{ width: '80%' }} />
        <i className="c-sk g" style={{ width: '40%' }} />
      </div>
    )
  }

  return (
    <>
      <div className="c-sec" style={{ marginTop: 8 }}>
        <h2 className="c-st">Galeria de widgets</h2>
        <span className="c-tag">{fora.length ? `${fora.length} pra adicionar` : 'todos no Início'}</span>
      </div>
      {fora.length > 0 ? (
        <div className="c-gal">
          {fora.map((w) => {
            const semSaude = w.precisa === 'saude' && !db.settings.privacidade.saudeCelular
            const foraDoModo = !w.modos.includes(modo)
            if (semSaude || foraDoModo) {
              return (
                <div key={w.id} className="c-gi lock" style={{ gridColumn: '1 / -1', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {w.id === 'passos' ? gprev(w.id) : <div style={{ width: 84, flex: 'none' }}>{gprev(w.id)}</div>}
                  <div className="c-col c-f1" style={{ gap: 2 }}>
                    <b>{w.nome}</b>
                    <span>{semSaude ? 'Precisa ligar a Saúde do celular. Só você vê.' : `Só aparece no modo ${w.modos.map((x) => MODO_NOME[x]).join(' e ')}. Você está no ${MODO_NOME[modo]}.`}</span>
                    {semSaude ? (
                      <button type="button" className="c-lk" style={{ marginBottom: -10 }} onClick={onLigarSaude}>
                        Ligar a Saúde
                      </button>
                    ) : (
                      <Link className="c-lk" href={R.jogo} style={{ marginBottom: -10 }}>
                        Ver modos
                      </Link>
                    )}
                  </div>
                  <span className="c-add" aria-hidden="true">
                    <Icon name="cadeado" size={18} strokeWidth={2.2} />
                  </span>
                </div>
              )
            }
            return (
              <div key={w.id} className="c-gi">
                {gprev(w.id)}
                <div className="c-row" style={{ gap: 8, alignItems: 'flex-end' }}>
                  <div className="c-col c-f1">
                    <b>{w.nome}</b>
                    <span>{w.descricao}</span>
                  </div>
                  <button type="button" className="c-add" aria-label={`Adicionar o widget ${w.nome}`} onClick={() => onAdd(w.id)}>
                    <Icon name="mais" size={20} strokeWidth={2.6} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="c-sm c-mute">Todos os widgets já estão no seu Início. Esconder nunca apaga: os escondidos continuam na lista acima.</p>
      )}
      <p className="c-xs c-mute" style={{ marginTop: -4 }}>
        {fora.length ? `Os outros ${rascunho.length} já estão no seu Início${ocultos ? `, inclusive ${ocultos === 1 ? 'o escondido' : `os ${ocultos} escondidos`}` : ''}.` : `${rascunho.length} widgets no seu Início${ocultos ? `, ${ocultos} escondidos` : ''}.`}
      </p>
    </>
  )
}
