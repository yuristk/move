'use client'
// CCartao: a prévia 9:16 que sai no story (segue o seu tema e o seu modelo), a escolha do modelo,
// postar (compartilhar do celular com a imagem gerada), mandar no grupo e salvar a imagem.
// O cartão público não mostra XP nem nível; o "Ganhou hoje" fica só com você.
import Link from 'next/link'
import { useRef, type CSSProperties } from 'react'
import { Screen, ScreenSkeleton, useToast } from '@/components'
import { R } from '@/lib/routes'
import { fmtNum } from '@/lib/economy'
import type { DB } from '@/lib/types'
import { deGrupo, liberouComArtigo, nomesE, useTreinoAtual } from '@/app/treinar/resumo/_lib/treino'
import { NotaPrevia, SemTreino } from '@/app/treinar/resumo/_components/SemTreino'
import { DicaTreino } from '@/app/treinar/resumo/_components/DicaTreino'
import { Cartao } from './_components/Cartao'
import { Modelos, opcoesDeModelo, type ModeloOpcao } from './_components/Modelos'
import { adesivosDisponiveis, dadosDoCartao, extra, fundosDisponiveis, posDe } from './_lib/cartao'
import { apelidoGrupo, grupoDoCartao, useAcoesCartao } from './_lib/acoes'
import { useCartao } from './_lib/useCartao'

type Vars = CSSProperties & Record<`--${string}`, string | number>
const CHEV = (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)

export default function CartaoPage() {
  const t = useTreinoAtual()
  const { ready, view: db, preview, r } = t
  const cartao = useCartao(t)
  const acoes = useAcoesCartao(t, cartao)
  const toast = useToast()
  const cardRef = useRef<HTMLElement>(null)

  if (!ready) return <ScreenSkeleton header="interna" cards={[490, 90, 64, 200]} />
  if (!r || !cartao) return <SemTreino titulo="Cartão do treino" texto="Depois do treino, o cartão sai com a foto do grupo e os números, pronto pros stories. XP e nível ficam só com você." />

  const modo = db.settings.modoJogo
  const completo = modo === 'completo'
  const zen = modo === 'zen'
  const g = grupoDoCartao(db, r)
  const ap = apelidoGrupo(g)
  const dados = dadosDoCartao(db, r, cartao)
  const adesivos = adesivosDisponiveis(db, r)
  const fundos = fundosDisponiveis(db)
  const opcoes = opcoesDeModelo(db, cartao.modelo, 'neon')
  const outros = r.com.map((p) => p.nome)
  const priv = db.settings.privacidade

  const escolherModelo = (o: ModeloOpcao) => {
    if (!o.liberado) {
      toast(`O modelo ${o.t.nome} sai no nível ${o.t.nivel} do passe, na trilha grátis.`)
      return
    }
    if (o.t.id === cartao.modelo) return
    const antes = cartao.modelo
    t.update((d: DB) => {
      d.settings.cartao = { ...cartao, modelo: o.t.id }
      extra(d.settings).cartaoTreino = r.act.id
    })
    toast(
      <>
        Modelo <b>{o.t.nome}</b> no cartão
      </>,
      {
        undo: () =>
          t.update((d: DB) => {
            d.settings.cartao.modelo = antes
          }),
      },
    )
  }

  return (
    <Screen nav={false} label="Cartão do treino">
      {/* cabeçalho: voltar pro resumo, título e fechar (vai pro Início) */}
      <div className="c-hd">
        <Link className="c-bk" href={R.resumo} aria-label="Voltar pro resumo do treino">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className="c-col c-f1" style={{ gap: 2 }}>
          <h1 className="c-d" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
            Treino <span className="c-ta">concluído!</span>
          </h1>
          <span className="c-xs c-mute">
            {r.modalidade}
            {r.grupo ? ` ${deGrupo(r.grupo.nome)}` : ''} · {r.dia}
          </span>
        </div>
        <Link className="c-icobtn sm" href={R.inicio} aria-label="Fechar e voltar pro Início" style={{ background: 'transparent' }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </div>

      {/* prévia 9:16: é exatamente o que sai no story */}
      <section aria-label="Prévia do cartão" style={{ position: 'relative', flex: 'none', height: 490, margin: '-4px -18px 0', display: 'flex', justifyContent: 'center', paddingTop: 12 }}>
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(180px 220px at 50% 46%, color-mix(in srgb, var(--c-grp) calc(22% * var(--c-glow)), transparent) 0%, transparent 100%), radial-gradient(140px 90px at 72% 80%, color-mix(in srgb, var(--c-fire) calc(18% * var(--c-glow)), transparent) 0%, transparent 100%)' }} />
        {/* os outros modelos ficam atrás, em leque */}
        <div aria-hidden="true" style={{ position: 'absolute', top: 12, left: '50%', width: 252, height: 448, marginLeft: -126, borderRadius: 'var(--c-r)', background: 'var(--c-card)', border: 'var(--c-bw) solid var(--c-line2)', transform: 'translateX(-26px) rotate(-7deg)', opacity: 0.85, overflow: 'hidden' }}>
          <svg width="252" height="448" viewBox="0 0 252 448" style={{ display: 'block' }}>
            <path d="M28 372 C 28 306, 66 280, 102 280 C 140 280, 140 326, 176 318 C 214 308, 196 232, 224 214" fill="none" strokeWidth="5" strokeLinecap="round" style={{ stroke: 'var(--c-grp)', opacity: 0.6 }} />
          </svg>
        </div>
        <div aria-hidden="true" style={{ position: 'absolute', top: 12, left: '50%', width: 252, height: 448, marginLeft: -126, borderRadius: 'var(--c-r)', background: 'var(--c-inv)', transform: 'translateX(26px) rotate(6deg)', opacity: 0.5 }} />
        <Cartao ref={cardRef} dados={dados} ajustes={cartao} adesivos={adesivos} pos={(id) => posDe(db.settings, id)} zen={zen} fundos={fundos} style={{ transform: 'rotate(calc(-3deg * var(--c-tilt)))' } as Vars} />
        <span className="c-row c-xs c-mute" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'center', gap: 6 }}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <b style={{ color: 'var(--c-text)' }}>Assim o grupo vê</b> · formato stories
        </span>
      </section>

      {/* o modelo que fica salvo e o editor completo */}
      <div className="c-sec">
        <div className="c-col" style={{ gap: 2 }}>
          <h2 className="c-st">Modelo do cartão</h2>
          <span className="c-xs c-mute">O seu fica salvo pra próxima</span>
        </div>
        <Link className="c-btn sec sm in" href={R.cartaoEditor} style={{ gap: 7, padding: '0 14px', fontSize: 'calc(14px * var(--c-fs))' }}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-sel-t)' }}>
            <path d="M4 20h4L19 9l-4-4L4 16z" />
            <path d="M13.5 6.5l4 4" />
          </svg>
          Editar cartão
        </Link>
      </div>
      <Modelos opcoes={opcoes} atual={cartao.modelo} foto={cartao.foto} valor={r.principal.valor} variante="cartao" onEscolher={escolherModelo} />

      {/* postar: a única ação cheia */}
      <button type="button" className="c-btn xl" style={{ marginTop: 2 }} onClick={() => acoes.postar(cardRef.current)} disabled={!!acoes.ocupado} aria-busy={acoes.ocupado === 'postar'}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" strokeDasharray="4 2.5" />
          <path d="M12 8.5v7M8.5 12h7" />
        </svg>
        {acoes.ocupado === 'postar' ? 'Gerando o cartão…' : 'Postar nos stories'}
      </button>
      <div className="c-row c-wrap" style={{ gap: 10 }}>
        <button type="button" className="c-btn sec in" onClick={acoes.mandar} style={{ flex: '1 1 150px', padding: '0 10px', gap: 8 }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp-t)' }}>
            <circle cx="9" cy="8" r="3" />
            <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5" />
            <circle cx="17" cy="9" r="2.5" />
            <path d="M17 14.5c2.2.2 3.6 1.7 4 4.5" />
          </svg>
          Mandar {ap.no}
        </button>
        <button type="button" className="c-btn sec in" onClick={() => acoes.salvar(cardRef.current)} disabled={!!acoes.ocupado} aria-busy={acoes.ocupado === 'salvar'} style={{ flex: '1 1 150px', padding: '0 10px', gap: 8 }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--c-grp-t)' }}>
            <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
          </svg>
          {acoes.ocupado === 'salvar' ? 'Salvando…' : 'Salvar imagem'}
        </button>
      </div>
      <p className="c-row c-sm c-mute" style={{ gap: 9, alignItems: 'flex-start', padding: '0 2px' }}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, stroke: 'var(--c-grp-t)', flex: 'none' }}>
          <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
        <span>
          {outros.length ? `${nomesE(outros)} ${outros.length === 1 ? 'topou' : 'toparam'} aparecer na foto. ` : 'Só você aparece na foto. '}
          {dados.rota ? (
            priv.esconderPontas ? (
              <>
                A rota sai <b style={{ color: 'var(--c-text)' }}>sem o início e o fim</b>: ninguém vê de onde {outros.length ? 'vocês saíram' : 'você saiu'}.
              </>
            ) : (
              <>
                A rota sai <b style={{ color: 'var(--c-text)' }}>inteira</b>.{' '}
                <Link className="c-tsel c-b" href={R.config} style={{ textDecoration: 'none' }}>
                  Esconder o início e o fim
                </Link>
              </>
            )
          ) : (
            <>
              <b style={{ color: 'var(--c-text)' }}>Sem mapa</b> no cartão.
            </>
          )}
        </span>
      </p>
      {typeof (r.act as Record<string, unknown>).storyEm === 'string' && <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -6 }}>Cartão já postado hoje · pode postar de novo quando quiser</p>}

      {/* camada de jogo: o que entrou hoje. XP e nível não saem no cartão */}
      {!zen && (r.subiu || r.xp > 0 || (r.sequencia?.semanas ?? 0) > 0) && (
        <>
          <div className="c-sec" style={{ marginTop: 4 }}>
            <h2 className="c-st">Ganhou hoje</h2>
            <span className="c-row c-xs c-mute" style={{ gap: 5 }}>
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              {completo ? 'XP e nível ficam com você' : 'Fica só com você'}
            </span>
          </div>
          <nav className="c-list" aria-label="Ganhou hoje">
            {r.subiu && (
              <Link className="c-li" href={R.passe} aria-label={`Passe: subiu ${completo ? `pro nível ${r.nivelDepois}, ` : 'pra '}${r.nomeNivel}. Liberou ${liberouComArtigo(r.premios)}. Ver no Passe`}>
                <span style={{ width: 44, display: 'flex', justifyContent: 'center', flex: 'none' }}>
                  {completo ? (
                    <span className="c-lvl sm" aria-hidden="true" style={{ '--s': '38px' } as Vars}>
                      <b>{r.nivelDepois}</b>
                    </span>
                  ) : (
                    <span className="c-fig sm a" aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 11, padding: 2 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" />
                      </svg>
                    </span>
                  )}
                </span>
                <span className="c-col c-f1" style={{ gap: 2 }}>
                  <span className="c-b">
                    Passe{completo ? ` · Nível ${r.nivelDepois}` : ''}{' '}
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" style={{ fill: 'var(--c-acc-t)', verticalAlign: -1 }}>
                      <path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6L12 17l-5.3 2.8 1-6-4.4-4.2 6-.9z" />
                    </svg>{' '}
                    <span className="c-ta">{r.nomeNivel}</span>
                  </span>
                  <span className="c-xs c-mute">Liberou {liberouComArtigo(r.premios)}</span>
                </span>
                {CHEV}
              </Link>
            )}
            {completo && r.xp > 0 && (
              <Link className="c-li" href={R.conquista} aria-label={`Mais ${r.xp} XP neste treino: ${r.linhas.map((l) => `${l.xp} de ${l.label}`).join(', ')}. Ver a comemoração`}>
                <span className="c-lico a" aria-hidden="true" style={{ width: 44, height: 44 }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
                <span className="c-col c-f1" style={{ gap: 2 }}>
                  <span className="c-b">
                    <span className="c-ta">+{fmtNum(r.xp)} XP</span> nesta {r.modalidade.toLowerCase()}
                  </span>
                  <span className="c-xs c-mute">{nomesE(r.linhas.map((l) => `+${l.xp} ${l.label === 'treino feito' ? 'treino' : l.label}`))}</span>
                </span>
                {CHEV}
              </Link>
            )}
            {r.sequencia && r.sequencia.semanas > 0 && r.grupo && (
              <Link className="c-li" href={R.grupo(r.grupo.id)} aria-label={`Sequência ${deGrupo(r.grupo.nome)}: ${r.sequencia.semanas} semanas seguidas${r.sequencia.subiu ? `, era ${r.sequencia.era}` : ''}. Ver o grupo`}>
                <span className="c-lico f" aria-hidden="true" style={{ width: 44, height: 44 }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" style={{ fill: 'var(--c-fire)' }}>
                    <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                  </svg>
                </span>
                <span className="c-col c-f1" style={{ gap: 2 }}>
                  <span className="c-b">
                    {r.grupo.nome}: <span className="c-tf">{r.sequencia.semanas} {r.sequencia.semanas === 1 ? 'semana' : 'semanas'}</span> seguidas
                  </span>
                  <span className="c-xs c-mute">
                    {r.sequencia.subiu ? `Era ${r.sequencia.era}` : 'Segue contando'}
                    {r.desafio ? ` · desafio ${deGrupo(ap.nome)} ${r.desafio.feitos}/${r.desafio.meta}` : ''}
                  </span>
                </span>
                {CHEV}
              </Link>
            )}
          </nav>
        </>
      )}

      {/* dica depois do treino */}
      <DicaTreino db={db} r={r} tituloDaDica style={{ marginTop: 2 }} />
      {preview && <NotaPrevia />}
    </Screen>
  )
}
