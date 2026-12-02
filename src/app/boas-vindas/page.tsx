'use client'
// CBoas · /boas-vindas — a capa do app pra quem chega: a promessa, quem treinou junto hoje, o que tem no app,
// "do seu jeito" (o mesmo Início em três temas), o passe de quem começa (no Completo; sem números no Leve;
// no Zen, só o aviso do modo) e as ações presas embaixo: Criar conta → cadastro, Já tenho conta → Início.
import Link from 'next/link'
import { Suspense, type CSSProperties } from 'react'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { fmtNum } from '@/lib/economy'
import { LIGHT_THEMES, Screen, useModoJogo } from '@/components'
import type { Tema } from '@/lib/types'
import { MiniInicio } from '../cadastro/_components/MiniInicio'
import { FigIcone } from '../comeco/_components/FigIcone'
import { juntar, presentesIniciais, quemTreinouHoje, TREINOS_LARGADA } from '../cadastro/_lib/entrada'
import { AcoesPresas } from './_components/AcoesPresas'
import { ConviteBanner, CriarConta } from './_components/ConviteBanner'

const SetaDir = () => (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

const MODALIDADES = ['Caminhada', 'Corrida', 'Academia', 'Natação']
const fs = (px: number) => `calc(${px}px * var(--c-dz) * var(--c-fs))`
// as três prévias do "Do seu jeito": o padrão, o claro e o primeiro tema que sai no passe
const PREVIAS: Tema[] = ['petroleo', 'simply', 'neon']

function Ingresso() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
    </svg>
  )
}

export default function BoasVindas() {
  const { db } = useDB()
  const modo = useModoJogo()
  const hoje = quemTreinouHoje(db)
  const nutris = db.people.filter((p) => p.papel === 'nutricionista').sort((a, b) => a.nome.localeCompare(b.nome))
  const t = S.temporadaAgora(db).temporada
  const pres = presentesIniciais(db)
  const album = S.album(db, 'T1')
  const fig1 = S.figurinha(db, pres.figurinhaId)

  const previa = (id: Tema) => {
    const th = db.themes.find((x) => x.id === id)
    if (!th) return null
    const padrao = db.themes[0]?.id === id
    const claro = LIGHT_THEMES.includes(id)
    const tag =
      th.origem === 'gratis' ? (
        <>Grátis · {padrao ? 'padrão' : claro ? 'claro' : 'grátis'}</>
      ) : th.origem === 'passe' ? (
        <>
          <Ingresso />
          Passe {th.nivel}
        </>
      ) : (
        <>Premium · {th.nivel}</>
      )
    const desc = th.origem === 'gratis' ? (padrao ? 'o padrão' : claro ? 'claro' : 'grátis') : th.origem === 'passe' ? `que sai no nível ${th.nivel} do passe, trilha grátis` : `da trilha Premium, nível ${th.nivel}`
    return (
      <div key={id} className="c-col c-ctr" style={{ gap: 6 }}>
        <MiniInicio escopo={`t-${id} a-${th.paletaPadrao}`} label={`Prévia do Início no tema ${th.nome}, ${desc}`} />
        <span className="c-sm c-b">{th.nome}</span>
        <span className="c-tag" style={{ height: 22, marginTop: -2 }}>
          {tag}
        </span>
      </div>
    )
  }

  return (
    <Screen>
      {/* capa: foto real, marca no topo e as quatro modalidades; a foto some no fundo do tema */}
      <header
        className="c-photo"
        style={
          {
            margin: 'calc(-52px - env(safe-area-inset-top, 0px)) -18px 0',
            height: 330,
            border: 0,
            borderRadius: 0,
            '--c-photo-ov': 'linear-gradient(180deg, rgba(0,0,0,.66) 0%, rgba(0,0,0,.3) 22%, rgba(0,0,0,0) 40%)',
          } as CSSProperties
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/fotos/selfie.jpg"
          alt="Duda e amigos sorrindo juntos na largada de uma corrida de rua"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '100% 0%',
            WebkitMaskImage: 'linear-gradient(180deg, black 0%, black 68%, transparent 92%)',
            maskImage: 'linear-gradient(180deg, black 0%, black 68%, transparent 92%)',
          }}
        />
        <div className="c-row" role="img" aria-label="TB3 Move Junto" data-tb3-logo="" style={{ position: 'absolute', top: 36, left: 52, right: 0, justifyContent: 'center', gap: 10 }}>
          <span className="c-appic" aria-hidden="true" style={{ width: 46, height: 46, borderRadius: 13 }}>
            <svg aria-hidden="true" width="34" height="34" viewBox="0 0 48 48" fill="none">
              <path d="M8 40C16 37 19 30 24.5 24S33 14 41 9" stroke="var(--c-text)" strokeWidth="6" strokeLinecap="round" opacity="0.3" />
              <circle cx="12" cy="34" r="6" fill="var(--c-grp2)" />
              <circle cx="24.5" cy="24" r="6" fill="var(--c-acc2)" />
              <circle cx="37" cy="13.5" r="6.5" fill="var(--c-text)" />
            </svg>
          </span>
          <span className="c-col" aria-hidden="true" style={{ gap: 1, color: '#FFFFFF', textShadow: '0 2px 12px rgba(0,0,0,.6)' }}>
            <span className="c-d" style={{ fontSize: 'calc(30px * var(--c-dz))', lineHeight: 0.9 }}>
              TB3
            </span>
            <span className="c-d" style={{ fontSize: 'calc(16px * var(--c-dz))', lineHeight: 1 }}>
              Move Junto
            </span>
          </span>
        </div>
        <ul className="c-row c-wrap" aria-label="Modalidades" style={{ position: 'absolute', left: 18, right: 18, bottom: 106, gap: 6, margin: 0, padding: 0, listStyle: 'none' }}>
          {MODALIDADES.map((m) => (
            <li key={m} className="c-tag ov" style={{ letterSpacing: 0.5 }}>
              {m}
            </li>
          ))}
        </ul>
      </header>

      {/* promessa da marca */}
      <div className="c-col" style={{ gap: 10, marginTop: -40, position: 'relative' }}>
        <h1 className="c-d" style={{ fontSize: fs(52), lineHeight: 0.98 }}>
          Ninguém começa <span className="c-ta">sozinho.</span>
        </h1>
        <p className="c-lg c-mute" style={{ lineHeight: 1.45 }}>
          <b style={{ color: 'var(--c-text)' }}>Saúde de verdade é melhor em grupo.</b> Chama um amigo, abre uma sessão e se mexe junto.
        </p>
      </div>

      {/* quem chegou por link de convite vê quem chamou */}
      <Suspense fallback={null}>
        <ConviteBanner />
      </Suspense>

      {/* prova social: quem treinou junto hoje */}
      <section className="c-card" aria-label="Quem treinou junto hoje" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '12px 14px' }}>
        {hoje.length > 0 && (
          <div className="c-stk" role="img" aria-label={`${juntar(hoje.map((p) => p.nome))} ${hoje.length === 1 ? 'treinou' : 'treinaram'} hoje`}>
            {hoje.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} className="c-av" src={p.foto} alt="" style={{ width: 36, height: 36 }} />
            ))}
          </div>
        )}
        <div className="c-col c-f1" style={{ gap: 3 }}>
          <span className="c-row" style={{ gap: 8 }}>
            <span className="c-num c-tg" style={{ fontSize: fs(30) }}>
              {fmtNum(db.meta.aoVivoHoje)}
            </span>
            <span className="c-row c-xs c-b c-tl" style={{ gap: 5 }}>
              <i className="c-dot live" />
              ao vivo
            </span>
          </span>
          <span className="c-sm c-mute" style={{ lineHeight: 1.3 }}>
            pessoas da Baixada treinaram juntas hoje
          </span>
        </div>
      </section>

      {/* o que tem no app */}
      <div className="c-g3" role="list" aria-label="O que tem no app" style={{ gap: 8 }}>
        <div className="c-card" role="listitem" style={{ padding: '12px 8px 12px 11px', gap: 5 }}>
          <span className="c-lico g" style={{ width: 34, height: 34, marginBottom: 2 }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
              <circle cx="12" cy="10.5" r="2.5" />
            </svg>
          </span>
          <span className="c-d" style={{ fontSize: fs(18) }}>
            Mapa ao vivo
          </span>
          <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
            a galera na rota, só no treino
          </span>
        </div>
        <div className="c-card" role="listitem" style={{ padding: '12px 8px 12px 11px', gap: 5 }}>
          <span className="c-lico f" style={{ width: 34, height: 34, marginBottom: 2 }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
            </svg>
          </span>
          <span className="c-d" style={{ fontSize: fs(18) }}>
            Sequência
          </span>
          <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
            semana junto acende a chama
          </span>
        </div>
        <div className="c-card" role="listitem" style={{ padding: '12px 8px 12px 11px', gap: 5 }}>
          <span className="c-stk" aria-hidden="true" style={{ height: 34, marginBottom: 2, alignItems: 'center' }}>
            {nutris.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} className="c-av" src={p.foto} alt="" style={{ width: 32, height: 32 }} />
            ))}
          </span>
          <span className="c-d" style={{ fontSize: fs(18) }}>
            Dicas de nutri
          </span>
          <span className="c-xs c-mute" style={{ lineHeight: 1.3 }}>
            {juntar(nutris.map((p) => p.nome))}, sem dieta pronta
          </span>
        </div>
      </div>

      {/* "do seu jeito": o mesmo Início em três temas */}
      <div className="c-sec" style={{ marginTop: 4 }}>
        <h2 className="c-st">Do seu jeito</h2>
        <span className="c-xs c-mute">o grupo vê tudo igual</span>
      </div>
      <div className="c-g3" style={{ gap: 9, marginTop: 4 }}>
        {PREVIAS.map(previa)}
      </div>
      <p className="c-sm c-mute" style={{ textAlign: 'center', marginTop: -2, lineHeight: 1.4 }}>
        Tema, cor e quanto de jogo aparece. Escolhe no fim do cadastro e troca quando quiser.
      </p>

      {/* camada de jogo: o presente de toda temporada e a Largada. Completo com nível; Leve sem números; Zen sem jogo */}
      {modo.passe ? (
        <section className="c-card" aria-label={`Passe da Temporada ${t.nome}`} style={{ gap: 12 }}>
          <div className="c-row" style={{ gap: 12 }}>
            {modo.completo && (
              <div className="c-lvl sm" role="img" aria-label={`Nível ${pres.nivel} do passe`}>
                <b>{pres.nivel}</b>
              </div>
            )}
            <div className="c-col c-f1" style={{ gap: 3 }}>
              <span className="c-lbl">Passe · Temporada {t.nome}</span>
              <h2 className="c-d c-h3" style={{ fontSize: fs(22) }}>
                {modo.completo ? `Você já entra no nível ${pres.nivel}` : `Você já entra com ${pres.nivel} prêmios`}
              </h2>
            </div>
          </div>
          <div className="c-row" style={{ gap: 10, padding: '10px 12px', borderRadius: 14, background: 'var(--c-card2)' }}>
            <span className="c-lico a" style={{ width: 36, height: 36 }}>
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3.5" y="8" width="17" height="4" rx="1" />
                <path d="M5 12v8h14v-8M12 8v12M12 8C10.5 5 7 4.5 7 6.8 7 8 9 8 12 8zM12 8c1.5-3 5-3.5 5-1.2C17 8 15 8 12 8z" />
              </svg>
            </span>
            <p className="c-sm c-f1" style={{ lineHeight: 1.35 }}>
              Já vem com a figurinha <b>{pres.figurinhaCompleta}</b> e a moldura <b>{pres.moldura}</b>.{' '}
              <span className="c-mute">{modo.completo ? `Os ${TREINOS_LARGADA} primeiros treinos valem XP em dobro.` : `Os ${TREINOS_LARGADA} primeiros treinos contam em dobro.`}</span>
            </p>
          </div>
          <div className="c-g2" role="list" aria-label="Como se ganha" style={{ gap: 12 }}>
            <div className="c-row" role="listitem" style={{ gap: 10, alignItems: 'center' }}>
              {modo.completo ? (
                <span className="c-xptag">+XP</span>
              ) : (
                <span className="c-lico f" aria-hidden="true" style={{ width: 36, height: 36 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                  </svg>
                </span>
              )}
              <span className="c-col c-xs" style={{ gap: 1, lineHeight: 1.3 }}>
                <b>{modo.completo ? 'Treino vale XP' : 'Treino conta no passe'}</b>
                <span className="c-mute">junto vale mais</span>
              </span>
            </div>
            <div className="c-row" role="listitem" style={{ gap: 10, alignItems: 'center' }}>
              <span className="c-fig sm g" aria-hidden="true" style={{ width: 42, height: 42, borderRadius: 12, borderWidth: 2.5, padding: 2 }}>
                <FigIcone icone={fig1?.icone ?? 'estrela'} size={20} />
              </span>
              <span className="c-col c-xs" style={{ gap: 1, lineHeight: 1.3 }}>
                <b>{album.total} figurinhas</b>
                <span className="c-mute">no álbum da&nbsp;{t.id}</span>
              </span>
            </div>
          </div>
          <p className="c-col c-xs c-mute" style={{ gap: 2, marginTop: -2 }}>
            <span>Sem sorte nem caixa surpresa: é só treinar.</span>
            <span>Prefere sem jogo? No cadastro tem o modo Zen.</span>
          </p>
        </section>
      ) : (
        <section className="c-card" aria-label="Modo Zen" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <span className="c-lico" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
            </svg>
          </span>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-sm c-b">Modo Zen: só treino e grupo</span>
            <span className="c-xs c-mute">Sem XP, passe nem pódio. Trocar não apaga nada.</span>
          </span>
          <Link className="c-lk" href={R.jogo}>
            Ver modos
          </Link>
        </section>
      )}

      {/* ação: presa embaixo enquanto a tela rola */}
      <AcoesPresas
        depois={
          <>
            <p className="c-row c-xs c-mute" style={{ justifyContent: 'center', gap: 6 }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              Sem ranking de velocidade: aqui conta quem aparece
            </p>
            <p className="c-xs c-mute" style={{ textAlign: 'center' }}>
              App pra maiores de 18 anos.
            </p>
          </>
        }
      >
        <Suspense
          fallback={
            <Link className="c-btn xl" href={R.cadastro}>
              Criar conta
              <SetaDir />
            </Link>
          }
        >
          <CriarConta>
            Criar conta
            <SetaDir />
          </CriarConta>
        </Suspense>
        <Link className="c-btn sec" href={R.inicio}>
          Já tenho conta
        </Link>
      </AcoesPresas>
    </Screen>
  )
}
