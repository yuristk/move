'use client'
// Catálogo dos widgets (tela auxiliar do CWidgets) · /personalizar/widgets/catalogo?so=ios|android
// Como fica no celular, como pôr (passo a passo) e cada modelo em cada tema, com as imagens leves.
import { useEffect, useState } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import { BackButton, Screen, Sheet, effectiveTema } from '@/components'
import { nomePaleta } from '../../temas/_lib/visual'
import { COMO_POR, MODELOS, TELAS, sobreDaConta, type Modelo, type SO, type Tela } from '../_lib/modelos'

export default function CatalogoWidgets() {
  const { db } = useDB()
  const [so, setSo] = useState<SO>('ios')
  const [tela, setTela] = useState<Tela | null>(null)
  const [modelo, setModelo] = useState<Modelo | null>(null)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('so')
    if (q === 'ios' || q === 'android') setSo(q)
    else if (/android/i.test(navigator.userAgent)) setSo('android')
  }, [])

  const trocar = (x: SO) => {
    setSo(x)
    window.history.replaceState(window.history.state, '', `${R.widgets}/catalogo?so=${x}`)
  }

  const efetivo = effectiveTema(db.settings, { hour: new Date(Date.parse(db.clock) - 3 * 3600_000).getUTCHours() })
  const nomeTema = db.themes.find((t) => t.id === efetivo)?.nome ?? 'Petróleo'
  const nomeSO = so === 'ios' ? 'iPhone' : 'Android'

  return (
    <Screen nav={false}>
      <div className="c-hd" style={{ alignItems: 'flex-end' }}>
        <BackButton href={R.widgets} label="Voltar pra Na tela do celular" />
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <span className="c-lbl">Na tela do celular</span>
          <h1 className="c-d c-h1" style={{ fontSize: 'calc(32px * var(--c-dz) * var(--c-fs))' }}>
            Widgets e como pôr
          </h1>
        </div>
      </div>
      <p className="c-sm c-mute" style={{ marginTop: -6 }}>
        {MODELOS.ios.length + MODELOS.android.length} jeitos de ter o grupo na tela. Todos seguem o seu tema:{' '}
        <b style={{ color: 'var(--c-text)' }}>
          {nomeTema} · {nomePaleta(db)}
        </b>
        .
      </p>

      <div className="c-seg" role="radiogroup" aria-label="Qual celular">
        <button type="button" role="radio" aria-checked={so === 'ios'} className={so === 'ios' ? 'on' : undefined} onClick={() => trocar('ios')}>
          iPhone
        </button>
        <button type="button" role="radio" aria-checked={so === 'android'} className={so === 'android' ? 'on' : undefined} onClick={() => trocar('android')}>
          Android
        </button>
      </div>

      {/* como pôr */}
      <div className="c-sec">
        <h2 className="c-st">Como pôr no {nomeSO}</h2>
      </div>
      <section className="c-card" aria-label={`Passo a passo no ${nomeSO}`} style={{ gap: 14 }}>
        {COMO_POR[so].map((c, i) => (
          <div key={c.titulo} className="c-col" style={{ gap: 8 }}>
            {i > 0 && <hr className="c-hr" style={{ marginBottom: 4 }} />}
            <span className="c-lbl">{c.titulo}</span>
            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {c.passos.map((p, k) => (
                <li key={p} className="c-row c-sm" style={{ gap: 10, alignItems: 'flex-start' }}>
                  <span aria-hidden="true" className="c-tn" style={{ width: 24, height: 24, flex: 'none', borderRadius: '50%', background: 'var(--c-sel-soft)', color: 'var(--c-sel-t)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '700 calc(12px * var(--c-fs))/1 var(--c-font)' }}>
                    {k + 1}
                  </span>
                  <span style={{ paddingTop: 2 }}>{p}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      {/* como fica no celular */}
      <div className="c-sec">
        <h2 className="c-st">Como fica</h2>
        <span className="c-xs c-mute">toque pra ver grande</span>
      </div>
      <div className="c-g2" style={{ gap: 10 }}>
        {TELAS[so].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTela(t)}
            aria-label={`${t.nome}: ${sobreDaConta(db, t.sobre)} Toque pra ver grande`}
            className="c-col"
            style={{ gap: 6, padding: 8, borderRadius: 'var(--c-r2)', border: 'var(--c-bw) solid var(--c-line)', background: 'var(--c-card-bg)', cursor: 'pointer', textAlign: 'left', gridColumn: t.deitada ? 'span 2' : undefined }}
          >
            <img src={t.mini} alt="" loading="lazy" style={{ width: '100%', aspectRatio: t.deitada ? '844 / 390' : '390 / 844', objectFit: 'cover', borderRadius: 10, display: 'block', background: 'var(--c-card2)' }} />
            <span className="c-b c-sm">{t.nome}</span>
            <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
              {sobreDaConta(db, t.sobre)}
            </span>
          </button>
        ))}
      </div>

      {/* cada modelo em cada tema */}
      <div className="c-sec">
        <h2 className="c-st">Os modelos</h2>
        <span className="c-xs c-mute">{MODELOS[so].length} no {nomeSO}</span>
      </div>
      <div className="c-list" style={{ padding: '4px 14px' }}>
        {MODELOS[so].map((m) => (
          <button key={m.id} type="button" className="c-li" onClick={() => setModelo(m)} aria-label={`${m.nome}, ${m.tamanho}: ${sobreDaConta(db, m.sobre)} Toque pra ver em cada tema`} style={{ alignItems: 'flex-start', padding: '12px 0' }}>
            <span className="c-col c-f1" style={{ gap: 6 }}>
              <span className="c-row c-sb" style={{ gap: 8 }}>
                <span className="c-b">{m.nome}</span>
                <span className="c-tag" style={{ height: 22 }}>
                  {m.tamanho}
                </span>
              </span>
              <span className="c-xs c-mute" style={{ lineHeight: 1.35 }}>
                {sobreDaConta(db, m.sobre)}
              </span>
              <span style={{ display: 'block', height: 64, borderRadius: 10, overflow: 'hidden', background: 'var(--c-card2)' }}>
                <img src={m.img} alt="" loading="lazy" style={{ height: 64, width: 'auto', maxWidth: 'none', display: 'block' }} />
              </span>
            </span>
          </button>
        ))}
      </div>

      <a className="c-btn sec in" href={`/widgets/modelos/${so}-catalogo.webp`} target="_blank" rel="noopener" style={{ gap: 8 }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 4h6v6M20 4l-8 8M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
        </svg>
        Abrir o catálogo inteiro do {nomeSO}
      </a>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6 }}>
        Os widgets mostram só o próximo prêmio grátis, nunca Premium. Mapa e localização, nunca.
      </p>

      <Sheet open={!!tela} onClose={() => setTela(null)} eyebrow={nomeSO} title={tela?.nome} footer={<button type="button" className="c-btn in" onClick={() => setTela(null)}>Fechar</button>}>
        {tela && (
          <>
            <img src={tela.img} alt={tela.alt} style={{ width: '100%', height: 'auto', borderRadius: 'var(--c-r2)', display: 'block', border: 'var(--c-bw) solid var(--c-line)' }} />
            <p className="c-sm">{sobreDaConta(db, tela.sobre)}</p>
          </>
        )}
      </Sheet>
      <Sheet open={!!modelo} onClose={() => setModelo(null)} eyebrow={`${nomeSO} · ${modelo?.tamanho ?? ''}`} title={modelo?.nome} footer={<button type="button" className="c-btn in" onClick={() => setModelo(null)}>Fechar</button>}>
        {modelo && (
          <>
            <p className="c-sm">{sobreDaConta(db, modelo.sobre)}</p>
            <div style={{ overflowX: 'auto', borderRadius: 'var(--c-r2)', border: 'var(--c-bw) solid var(--c-line)', overscrollBehaviorX: 'contain' }}>
              <img src={modelo.img} alt={modelo.alt} style={{ display: 'block', height: 200, width: 'auto', maxWidth: 'none' }} />
            </div>
            <p className="c-xs c-mute">Deslize pro lado: Petróleo, Neon, Simply e Preto e branco. O seu segue o {nomeTema}.</p>
            <a className="c-lk" href={modelo.img} target="_blank" rel="noopener">
              Abrir em tamanho grande
            </a>
          </>
        )}
      </Sheet>
    </Screen>
  )
}
