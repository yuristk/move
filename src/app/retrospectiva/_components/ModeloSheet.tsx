'use client'
// "Trocar modelo" da retrospectiva: com ou sem a foto do mês e o fundo do pôster
// (os do tema e os cartões de story ganhos na trilha grátis). O editor do cartão do treino fica a um toque.
import Link from 'next/link'
import { Sheet } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import type { CSSProperties } from 'react'
import { fundosDisponiveis } from '@/app/treinar/cartao/_lib/cartao'
import { retroAjustes, RETRO_PADRAO, type RetroStoryAjustes } from '../_lib/retro'

type Vars = CSSProperties & Record<`--${string}`, string | number>

export function ModeloSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const aj = retroAjustes(db.settings)
  const fundos = fundosDisponiveis(db).filter((f) => f.liberado)
  const salvar = (n: Partial<RetroStoryAjustes>) =>
    update((d) => {
      d.settings.retroStory = { ...aj, ...n }
    })
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Retrospectiva"
      title="Modelo do story"
      footer={
        <div className="c-g2">
          <button type="button" className="c-btn sec sm" onClick={() => salvar(RETRO_PADRAO)}>
            Voltar ao padrão
          </button>
          <button type="button" className="c-btn sm" onClick={onClose}>
            Pronto
          </button>
        </div>
      }
    >
      <div className="c-sec" style={{ marginTop: 2 }}>
        <h3 className="c-st">Foto do mês</h3>
      </div>
      <div className="c-seg" role="radiogroup" aria-label="Foto no topo do pôster">
        <button type="button" role="radio" aria-checked={aj.foto} className={aj.foto ? 'on' : undefined} onClick={() => salvar({ foto: true })}>
          Com foto
        </button>
        <button type="button" role="radio" aria-checked={!aj.foto} className={!aj.foto ? 'on' : undefined} onClick={() => salvar({ foto: false })}>
          Só os números
        </button>
      </div>
      <div className="c-sec" style={{ marginTop: 6 }}>
        <h3 className="c-st">Fundo</h3>
        <span className="c-xs c-mute">{fundos.find((f) => f.id === aj.fundo)?.nome ?? 'Do tema'}</span>
      </div>
      <div className="c-row c-wrap" role="radiogroup" aria-label="Fundo do pôster" style={{ gap: 4 }}>
        {fundos.map((f) => {
          const on = aj.fundo === f.id
          const cores: Vars = f.id === 'tema' ? { '--c-acc2': 'var(--c-card)', '--c-acc3': 'var(--c-card2)', '--c-acc-ink': 'var(--c-text)' } : f.id === 'invertido' ? { '--c-acc2': 'var(--c-inv)', '--c-acc3': 'var(--c-inv)', '--c-acc-ink': 'var(--c-inv-text)' } : f.id === 'grupo' ? { '--c-acc2': 'var(--c-grp2)', '--c-acc3': 'var(--c-grp3)', '--c-acc-ink': 'var(--c-grp-ink)' } : {}
          return (
            <button key={f.id} type="button" className={`c-color${on ? ' on' : ''}`} role="radio" aria-checked={on} aria-label={`${f.nome}${on ? '. Em uso' : ''}`} onClick={() => salvar({ fundo: f.id })} style={cores}>
              {f.foto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.foto} alt="" style={{ position: 'absolute', inset: 6, width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
              )}
              {on && (
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" style={f.foto ? { position: 'relative', color: '#FFFFFF', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.6))' } : undefined}>
                  <path d="M5 12l5 5 9-10" />
                </svg>
              )}
            </button>
          )
        })}
      </div>
      <p className="c-xs c-mute">O nível do passe nunca sai no story. Cartões de story novos saem na trilha grátis do passe.</p>
      <Link className="c-lk" href={R.cartaoEditor} style={{ alignSelf: 'flex-start' }}>
        Editar o cartão do último treino
      </Link>
    </Sheet>
  )
}
