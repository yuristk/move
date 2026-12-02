'use client'
// Vitrine dos componentes comuns (pra quem constrói as telas conferir no tema atual).
import { useState } from 'react'
import Link from 'next/link'
import { R } from '@/lib/routes'
import {
  Avatar,
  AvatarStack,
  Icon,
  ICON_NAMES,
  LevelBadge,
  LiveDot,
  Logo,
  PhotoCaption,
  PhotoImg,
  QR,
  Screen,
  Sheet,
  TopBar,
  XPBar,
  XPTag,
  useToast,
} from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'

export default function Componentes() {
  const [folha, setFolha] = useState(false)
  const toast = useToast()
  const { db } = useDB()
  // quem está com o celular e os outros dois do Trio (na conta da Ana, o Yuri aparece como colega)
  const [c1, c2] = S.membros(db, 'trio').map((p) => p.id).filter((id) => id !== db.meId)
  return (
    <Screen nav="inicio" padTop={28} label="Componentes">
      <TopBar label="Painel da demonstração" title="Componentes" back={R.demo} backLabel="Voltar pro painel" />

      <section className="c-card" aria-label="Avatares">
        <span className="c-lbl">Avatar e pilha</span>
        <div className="c-row c-wrap" style={{ gap: 12 }}>
          <Avatar person={db.meId} size="l" />
          <Avatar person={c1 ?? 'roger'} size="m" ring="grupo" status="cheguei" />
          <Avatar person={c2 ?? 'ana'} size="m" ring="grupo" status="indo" />
          <Avatar person="ju" size="md" ring="sozinho" />
          <Avatar person="duda" size="s" ring="aoVivo" />
          <AvatarStack people={[db.meId, c1, c2, 'ju', 'duda', 'marcos'].filter((x): x is string => !!x)} size="s" ring="grupo" max={4} label="Seis pessoas" />
        </div>
      </section>

      <section className="c-card" aria-label="XP e nível">
        <div className="c-row" style={{ gap: 14 }}>
          <LevelBadge n={39} />
          <div className="c-col c-f1" style={{ gap: 3 }}>
            <span className="c-d c-h2">
              Faltam <span className="c-ta">80 XP</span> pro 40
            </span>
            <span className="c-sm c-mute">Temporada 1 · Largada</span>
          </div>
        </div>
        <XPBar value={110} max={190} gain={270} next={40} />
        <XPBar value={60} max={190} gain={50} />
        <div className="c-row c-sb">
          <span className="c-mute c-sm">Praça do Pacificador · 5 km</span>
          <XPTag xp={50} label="junto" />
        </div>
        <div className="c-row" style={{ gap: 10 }}>
          <LevelBadge n={40} sm />
          <LevelBadge n={41} size={30} ghost />
          <LiveDot />
          <LiveDot chip>Ao vivo · 3 juntos</LiveDot>
        </div>
      </section>

      <section className="c-card ph" aria-label="Foto">
        <PhotoImg src="/fotos/grupo.jpg" alt="Grupo correndo na areia da praia" height={150} flush>
          <PhotoCaption>
            <b className="c-d c-h3">Foto com degradê</b>
          </PhotoCaption>
        </PhotoImg>
      </section>

      <section className="c-card" aria-label="Folha e aviso">
        <span className="c-lbl">Folha de baixo e aviso</span>
        <div className="c-g2">
          <button type="button" className="c-btn sec sm in" onClick={() => setFolha(true)}>
            Abrir folha
          </button>
          <button type="button" className="c-btn sec sm in" onClick={() => toast(<>Ícone <b>Escuro</b> aplicado</>, { undo: () => toast('Desfeito') })}>
            Mostrar aviso
          </button>
        </div>
      </section>

      <section className="c-card" aria-label="QR e marca">
        <div className="c-row" style={{ gap: 16 }}>
          <QR value="https://tb3.app/treinar/entrar?sala=TRIO6" size={120} label="QR de exemplo" />
          <div className="c-col" style={{ gap: 10 }}>
            <Logo size={46} withName />
            <Logo size={46} variant="tema" />
          </div>
        </div>
      </section>

      <section className="c-card" aria-label="Ícones">
        <span className="c-lbl">Ícones ({ICON_NAMES.length})</span>
        <div className="c-g5" style={{ gap: 10 }}>
          {ICON_NAMES.map((n) => (
            <span key={n} className="c-col c-ctr" style={{ gap: 4 }}>
              <Icon name={n} />
              <span className="c-xs c-mute" style={{ overflowWrap: 'anywhere', textAlign: 'center' }}>
                {n}
              </span>
            </span>
          ))}
        </div>
      </section>

      <Sheet
        open={folha}
        onClose={() => setFolha(false)}
        eyebrow="Marco · próximo prêmio grátis"
        title="Nível 40 · Reta Final"
        footer={
          <>
            <Link className="c-btn" href={R.passe}>
              Ver o passe
            </Link>
            <button type="button" className="c-btn sec in" onClick={() => setFolha(false)}>
              Fechar
            </button>
          </>
        }
      >
        <section className="c-card hi">
          <span className="c-lbl">Grátis · todo mundo que chega ganha</span>
          <p>Turbo 24 h e a medalha Reta Final.</p>
        </section>
        <p className="c-sm c-mute">Arraste pra baixo, toque fora ou aperte Esc pra fechar.</p>
      </Sheet>
    </Screen>
  )
}
