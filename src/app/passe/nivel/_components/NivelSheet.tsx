'use client'
// CPasseNivel: a folha de detalhe de QUALQUER nível (1 a 50). Onde você está, o prêmio grátis
// (o pico), o Premium discreto (sem botão de comprar e sem contagem) e como chegar hoje.
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { activateTurbo, diaMesCurto, fmtNum, levelForXP, levelProgress, passLevel, treinosParaXP } from '@/lib/economy'
import { R } from '@/lib/routes'
import { Sheet, useToast } from '@/components'
import type { DB, Tema } from '@/lib/types'
import { descricao, estadoVista, MARCOS, nomeLongo, nomeMarco, premioDe, premiumAtivo, premiumRecolhido, projecaoAte, proximoDobro, temaRef, faltamTreinos, unsTreinos, type PremioVista } from '../_lib/passe'
import { HexNivel, Ic, PrizeArt, TagEstado } from './art'
import { SessaoAgora } from './pecas'

interface Acao {
  texto: string
  href?: string
  onClick?: () => void
}

/** A ação principal do prêmio grátis, conforme o estado (abrir, retirar, usar no app...). */
function acaoDoPremio(db: DB, p: PremioVista, fazer: (fn: (d: DB) => void, msg: ReactNode, desfazer?: (d: DB) => void) => void): Acao | null {
  const r = p.reward
  const e = r?.estado
  if (!r || !e || e === 'bloqueado' || e === 'alcancado') return null
  if (e === 'pronto') return { texto: 'Abrir prêmio', href: R.passeAbrir }
  if (e === 'retirar') return { texto: 'Retirar', href: R.resgate(r.id) }
  if (e === 'retirado') return { texto: 'Ver ingresso', href: R.resgate(r.id) }
  if (e === 'escolher') return { texto: 'Escolher a turma', href: R.resgate(r.id) }
  if (e === 'cupom') return { texto: 'Ver cupom', href: R.resgate(r.id) }
  if (e === 'ativar') return { texto: 'Ativar', href: R.resgate(r.id) }
  if (e === 'ativado') return { texto: 'Ver academia', href: R.resgate(r.id) }
  const refs = r.refs
  const eu = S.me(db)
  if (p.tipo === 'turbo' && e === 'guardado') {
    const rodando = !!db.inventory.turboAtivoAte && Date.parse(db.inventory.turboAtivoAte) > Date.parse(db.clock)
    if (rodando) return null
    return { texto: 'Ativar turbo agora', onClick: () => fazer((d) => void activateTurbo(d, `turbo-${r.id}`), 'Turbo ligado: treino e junto em dobro por 24 h.') }
  }
  if (p.tipo === 'tema') {
    const id = temaRef(p) as Tema | null
    const t = db.themes.find((x) => x.id === id)
    if (!t || !db.inventory.temas.includes(t.id)) return null
    if (db.settings.tema === t.id) return { texto: 'Ver temas', href: R.temas }
    const antes = { tema: db.settings.tema, paleta: db.settings.paleta }
    return {
      texto: `Usar o ${t.nome}`,
      onClick: () =>
        fazer(
          (d) => {
            d.settings.tema = t.id
            d.settings.paleta = t.paletaPadrao
          },
          <>
            Tema <b>{t.nome}</b> aplicado
          </>,
          (d) => {
            d.settings.tema = antes.tema
            d.settings.paleta = antes.paleta
          },
        ),
    }
  }
  if (p.tipo === 'paleta') {
    const pal = db.palettes.find((x) => refs.includes(`palette:${x.id}`))
    if (!pal || !db.inventory.paletas.includes(pal.id)) return null
    if (db.settings.paletaPasse === pal.id && db.settings.paleta === 'livre') return { texto: 'Ver cores', href: R.cores }
    const antes = { paleta: db.settings.paleta, cor: db.settings.corLivre, pp: db.settings.paletaPasse }
    return {
      texto: 'Usar a paleta',
      onClick: () =>
        fazer(
          (d) => {
            d.settings.paleta = 'livre'
            d.settings.corLivre = pal.cor
            d.settings.paletaPasse = pal.id
          },
          <>
            Paleta <b>{pal.nome}</b> aplicada
          </>,
          (d) => {
            d.settings.paleta = antes.paleta
            d.settings.corLivre = antes.cor
            d.settings.paletaPasse = antes.pp
          },
        ),
    }
  }
  if (p.tipo === 'icone') {
    const ic = db.icons.find((x) => refs.includes(`icon:${x.id}`))
    if (!ic || !db.inventory.icones.includes(ic.id)) return null
    if (db.settings.icone === ic.id) return { texto: 'Ver ícones', href: R.icone }
    const antes = db.settings.icone
    return {
      texto: 'Usar o ícone',
      onClick: () =>
        fazer(
          (d) => {
            d.settings.icone = ic.id
          },
          <>
            Ícone <b>{ic.nome}</b> aplicado
          </>,
          (d) => {
            d.settings.icone = antes
          },
        ),
    }
  }
  if (p.tipo === 'moldura') {
    const fr = db.frames.find((x) => refs.includes(`frame:${x.id}`))
    if (!fr || !db.inventory.molduras.includes(fr.id)) return null
    if (eu.moldura === fr.id) return { texto: 'Ver no Perfil', href: R.vitrine }
    const antes = eu.moldura
    return {
      texto: 'Usar no Perfil',
      onClick: () =>
        fazer(
          (d) => {
            const x = d.people.find((y) => y.id === d.meId)
            if (x) x.moldura = fr.id
          },
          <>
            Moldura <b>{fr.nome}</b> no seu avatar
          </>,
          (d) => {
            const x = d.people.find((y) => y.id === d.meId)
            if (x) x.moldura = antes
          },
        ),
    }
  }
  if (p.tipo === 'titulo') {
    const ti = db.titles.find((x) => refs.includes(`title:${x.id}`))
    if (!ti || !db.inventory.titulos.includes(ti.id)) return null
    if (eu.titulo === ti.id) return { texto: 'Ver no Perfil', href: R.vitrine }
    const antes = eu.titulo
    return {
      texto: 'Usar no Perfil',
      onClick: () =>
        fazer(
          (d) => {
            const x = d.people.find((y) => y.id === d.meId)
            if (x) x.titulo = ti.id
          },
          <>
            Título <b>{ti.nome}</b> no seu Perfil
          </>,
          (d) => {
            const x = d.people.find((y) => y.id === d.meId)
            if (x) x.titulo = antes
          },
        ),
    }
  }
  if (p.tipo === 'cartao') {
    const c = db.cardBackgrounds.find((x) => refs.includes(`card:${x.id}`))
    if (!c || !db.inventory.cartoes.includes(c.id)) return null
    if (db.settings.cartao.fundo === c.id) return { texto: 'Abrir o editor do cartão', href: R.cartaoEditor }
    const antes = db.settings.cartao.fundo
    return {
      texto: 'Usar no cartão',
      onClick: () =>
        fazer(
          (d) => {
            d.settings.cartao.fundo = c.id
          },
          <>
            Fundo <b>{c.nome}</b> no cartão do treino
          </>,
          (d) => {
            d.settings.cartao.fundo = antes
          },
        ),
    }
  }
  if (p.tipo === 'figurinha' || p.tipo === 'figurinha-ouro' || p.tipo === 'fechamento') return { texto: 'Ver álbum', href: R.perfil }
  return null
}

export interface NivelSheetProps {
  n: number
  open: boolean
  onClose: () => void
}

export function NivelSheet({ n, open, onClose }: NivelSheetProps) {
  const { db, update } = useDB()
  const toast = useToast()
  const eu = S.me(db)
  const leve = db.settings.modoJogo === 'leve'
  const nivel = levelForXP(eu.xp)
  const lp = levelProgress(eu.xp)
  const l = passLevel(n)
  const marco = (MARCOS as readonly number[]).includes(n)
  const alcancado = n <= nivel
  const proximoGratis = S.passe(db).proximoGratis
  const ehProximo = proximoGratis?.nivel === n
  const faltam = Math.max(0, l.xpAcumulado - eu.xp)
  const g = premioDe(db, n, 'gratis')
  const pr = premioDe(db, n, 'premium')
  const evG = g ? estadoVista(db, g, leve) : null
  const evP = pr ? estadoVista(db, pr, leve) : null
  const prem = premiumAtivo(db)
  const mostrarPremium = !!pr && !leve && (prem || !premiumRecolhido(db))
  const agora = S.treinoDeAgora(db)
  const prev = agora ? S.previsaoXP(db, agora.session.id) : null
  const ms = S.missoes(db)
  const kit = !!g && g.tipo === 'turbo' && g.refs.some((x) => x.startsWith('medalha:'))
  const proj = projecaoAte(db, l.xpAcumulado)
  const dobro = proximoDobro(db)

  // aplica, fecha a folha (o aviso fica atrás dela) e mostra o aviso com Desfazer no Passe
  const fazer = (fn: (d: DB) => void, msg: ReactNode, desfazer?: (d: DB) => void) => {
    update(fn)
    onClose()
    window.setTimeout(() => toast(msg, desfazer ? { undo: () => update(desfazer) } : undefined), 220)
  }
  const acao = g && alcancado ? acaoDoPremio(db, g, fazer) : null
  const acaoP = pr && alcancado && prem ? acaoDoPremio(db, pr, fazer) : null

  const eyebrow = (
    <span className="c-row" style={{ gap: 5, color: marco || ehProximo ? 'var(--c-acc-t)' : undefined }}>
      {marco && <Ic.estrela />}
      {[marco ? (leve ? `Marco ${nomeMarco(n)}` : 'Marco') : null, ehProximo ? 'próximo prêmio grátis' : alcancado ? (n === nivel ? 'você está aqui' : leve ? 'já é seu' : 'já alcançado') : leve ? faltamTreinos(treinosParaXP(db, faltam)) : `faltam ${fmtNum(faltam)} XP`].filter(Boolean).join(' · ').replace(/^./, (c) => c.toUpperCase())}
    </span>
  )
  // no Leve não tem número de nível: o título é o prêmio
  const titulo = leve ? (n === 50 ? 'Fechei a T1' : g ? nomeLongo(g) : `Marco ${nomeMarco(n)}`) : `Nível ${n}${marco ? ` · ${nomeMarco(n)}` : ''}`

  // caminhos de hoje
  const vaiTreino = !!prev && prev.total > 0
  const vaiMissoes = ms.xpProntas > 0
  const cadaUm = vaiTreino && vaiMissoes && prev!.total >= faltam && ms.xpProntas >= faltam
  const juntos = (prev?.total ?? 0) + ms.xpProntas >= faltam
  const resumoCaminhos = leve ? (proj.data ? `por volta de ${diaMesCurto(proj.data)}` : '') : cadaUm ? `cada um já passa do ${n}` : vaiTreino && prev!.total >= faltam ? `o treino já passa do ${n}` : vaiMissoes && ms.xpProntas >= faltam ? `as missões já passam do ${n}` : juntos && (vaiTreino || vaiMissoes) ? `juntos passam do ${n}` : `faltam ${fmtNum(faltam)} XP`

  const footer = (
    <div className="c-row" style={{ gap: 10 }}>
      {acao ? (
        acao.href ? (
          <Link className="c-btn" href={acao.href} style={{ flex: 1.45, padding: '0 12px', gap: 8 }}>
            {acao.texto}
          </Link>
        ) : (
          <button type="button" className="c-btn" onClick={acao.onClick} style={{ flex: 1.45, padding: '0 12px', gap: 8 }}>
            {acao.texto}
          </button>
        )
      ) : !alcancado && ms.prontas.length ? (
        <Link className="c-btn" href={R.missoes} style={{ flex: 1.45, padding: '0 12px', gap: 8 }}>
          <Ic.missoes size={20} />
          Ver missões
        </Link>
      ) : !alcancado ? (
        <Link className="c-btn" href={agora ? R.treinar : R.agenda} style={{ flex: 1.45, padding: '0 12px', gap: 8 }}>
          {agora ? 'Ir pro treino' : 'Ver a agenda'}
        </Link>
      ) : (
        <Link className="c-btn" href={R.passeLista} style={{ flex: 1.45, padding: '0 12px', gap: 8 }}>
          <Ic.lista size={18} />
          Ver em lista
        </Link>
      )}
      <button type="button" className="c-btn sec" onClick={onClose} style={{ flex: 1, padding: '0 12px' }}>
        Fechar
      </button>
    </div>
  )

  return (
    <Sheet open={open} onClose={onClose} eyebrow={eyebrow} title={titulo} footer={footer}>
      {/* o espaçamento do desenho: alça a 13 px do rótulo, 10 px até o corpo e rodapé sem linha */}
      {/* onde você está */}
      {!leve ? (
        <div className="c-col" style={{ flex: 'none', gap: 4 }}>
          <div className="c-row" style={{ gap: 8 }}>
            <span style={{ position: 'relative', display: 'flex', flex: 'none' }}>
              <img className="c-av s me" src={eu.foto} alt={`Você, ${eu.nome}, no nível ${nivel}`} />
              <span className="c-badge" aria-hidden="true" style={{ right: -10, bottom: -6, minWidth: 22, height: 20, background: 'var(--c-acc)', color: 'var(--c-acc-ink)', borderColor: 'var(--c-bg)' }}>
                {nivel}
              </span>
            </span>
            {alcancado ? (
              <div className="c-xp c-f1" role="img" aria-label={`Nível ${n} alcançado`} style={{ marginLeft: 8 }}>
                <i style={{ width: '100%' }} />
              </div>
            ) : (
              <BarraAte db={db} n={n} ganho={prev?.total ?? 0} />
            )}
            {alcancado ? (
              <span className="c-lvl sm" role="img" aria-label={`Nível ${n}, alcançado`} style={{ '--s': '32px' } as CSSProperties}>
                <b style={{ fontSize: 'calc(14px * var(--c-fs))' }}>{n}</b>
              </span>
            ) : (
              <span role="img" aria-label={`Nível ${n}, ainda não alcançado`} style={{ display: 'flex' }}>
                <HexNivel n={n} proximo />
              </span>
            )}
          </div>
          <div className="c-row c-sb c-xs" style={{ gap: 8 }}>
            {alcancado ? (
              <>
                <span className="c-mute">{g?.reward?.ganhoEm ? `Alcançado em ${diaMesCurto(g.reward.ganhoEm)}` : n <= 2 ? 'Presente de largada da temporada' : 'Alcançado'}</span>
                <span className="c-tsel c-b">{l.xpAcumulado ? `${fmtNum(l.xpAcumulado)} XP na temporada` : 'de presente'}</span>
              </>
            ) : (
              <>
                <span className="c-tn">
                  {n === nivel + 1 ? (
                    <>
                      <b>{fmtNum(lp.feito)}</b>
                      <span className="c-mute"> / {fmtNum(lp.total)} XP no nível {nivel}</span>
                    </>
                  ) : (
                    <>
                      <b>{fmtNum(eu.xp)}</b>
                      <span className="c-mute"> / {fmtNum(l.xpAcumulado)} XP na temporada</span>
                    </>
                  )}
                </span>
                <span className="c-ta c-b">
                  faltam {fmtNum(faltam)} pro {n}
                </span>
              </>
            )}
          </div>
        </div>
      ) : (
        <p className="c-row c-sm" style={{ gap: 10 }}>
          <img className="c-av s me" src={eu.foto} alt="" />
          <span className="c-f1">{alcancado ? (g?.reward?.ganhoEm ? `Alcançado em ${diaMesCurto(g.reward.ganhoEm)}.` : 'Já é seu.') : <>{faltamTreinos(treinosParaXP(db, faltam)).replace(/^f/, 'F')}{proj.data ? `, por volta de ${diaMesCurto(proj.data)}` : ''}.</>}</span>
        </p>
      )}

      {/* grátis: o pico */}
      {g && evG && (
        <section className="c-card hi" aria-labelledby={`nv${n}-gr`} style={{ flex: 'none', padding: 14, gap: 10 }}>
          <h3 id={`nv${n}-gr`} className="c-lbl">
            Grátis · todo mundo que chega ganha
          </h3>
          {kit ? (
            <>
              <div className="c-g2" style={{ gap: 10 }}>
                <div className="c-col c-ctr" style={{ gap: 2 }}>
                  <MedalhaArte />
                  <span className="c-sm c-b">Medalha “{nomeMarco(n)}”</span>
                  <span className="c-xs c-mute">No seu Perfil pra sempre</span>
                </div>
                <div className="c-col c-ctr" style={{ gap: 2 }}>
                  <TurboArte xp={!leve} />
                  <span className="c-sm c-b">Turbo 24 h</span>
                  <span className="c-xs c-mute">Treino e junto em dobro</span>
                </div>
              </div>
              {evG.tipo === 'tag' && (
                <div className="c-row" style={{ justifyContent: 'center' }}>
                  <TagEstado cls={evG.cls} texto={evG.texto} check={evG.check} h={26} />
                </div>
              )}
              <p className="c-row c-xs c-mute" style={{ gap: 8, alignItems: 'flex-start', paddingTop: 8, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
                <Ic.relogio style={{ marginTop: 1 }} />
                <span className="c-f1">
                  {leve ? 'Você ativa quando quiser: o treino e o junto contam em dobro por 24 h.' : 'Você ativa quando quiser: +150 vira +300.'}
                  {dobro ? ` Não soma com o dobro de ${dobro}.` : ''}
                </span>
              </p>
            </>
          ) : (
            <div className="c-row" style={{ gap: 14, alignItems: 'center' }}>
              <span className="c-ctr" style={{ display: 'flex', flex: 'none', minWidth: 72, minHeight: 72, position: 'relative' }}>
                <PrizeArt db={db} p={g} size="folha" wide={['servico', 'fechamento', 'fisico'].includes(g.tipo) || (g.tipo === 'turbo')} />
              </span>
              <div className="c-col c-f1" style={{ gap: 4 }}>
                <span className="c-sm c-b">{nomeLongo(g)}</span>
                <span className="c-xs c-mute">{descricao(db, g)}</span>
                {g.reward?.trava && g.reward.travaTreinos ? <span className="c-xs c-mute">Precisa de {g.reward.travaTreinos} treinos validados fora de casa na temporada.</span> : null}
                <span style={{ marginTop: 2 }}>{evG.tipo === 'faltam' ? <span className="c-xs c-ta c-b">{evG.texto}</span> : evG.tipo === 'tag' ? <TagEstado cls={evG.cls} texto={evG.texto} check={evG.check} /> : null}</span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Premium: discreto, sem botão de comprar e sem contagem */}
      {mostrarPremium && pr && evP && (
        <section className="c-card" aria-labelledby={`nv${n}-pr`} style={{ flex: 'none', flexDirection: 'row', gap: 12, padding: pr.tipo === 'tema' ? '12px 0 0 14px' : '12px 14px', overflow: 'hidden', borderStyle: prem ? 'solid' : 'dashed', borderColor: 'var(--c-line2)' }}>
          <div className="c-col c-f1" style={{ gap: 4, paddingBottom: pr.tipo === 'tema' ? 12 : 0 }}>
            {prem ? (
              evP.tipo === 'tag' ? (
                <span style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
                  <TagEstado cls={evP.cls} texto={`Premium · ${evP.texto}`} check={evP.check} h={26} />
                </span>
              ) : (
                <span className="c-xs c-ta c-b" style={{ marginBottom: 4 }}>
                  Premium · {evP.texto}
                </span>
              )
            ) : evP.tipo === 'alcancado' ? (
              <span className="c-row c-xs c-wrap" style={{ gap: '2px 6px', marginBottom: 4, lineHeight: 1.25 }}>
                <span className="c-tag lock" style={{ gap: 5 }}>
                  <Ic.cadeado />
                  Alcançado
                </span>
                <span className="c-mute">disponível no Premium</span>
              </span>
            ) : (
              <span className="c-tag lock" style={{ alignSelf: 'flex-start', gap: 5, marginBottom: 4 }}>
                <Ic.cadeado />
                Disponível no Premium
              </span>
            )}
            <h3 id={`nv${n}-pr`} className="c-d c-h3">
              {pr.tipo === 'tema' ? (db.themes.find((t) => t.id === temaRef(pr))?.nome ?? nomeLongo(pr)) : nomeLongo(pr)}
            </h3>
            <span className="c-xs c-mute">{pr.tipo === 'tema' && temaRef(pr) === 'dourada' ? 'Tema exclusivo: madrugada azul e ação em ouro. Muda só o seu app.' : descricao(db, pr)}</span>
            {acaoP && (
              <span style={{ marginTop: 6 }}>
                {acaoP.href ? (
                  <Link className="c-lk" href={acaoP.href}>
                    {acaoP.texto}
                    <Ic.dir size={14} />
                  </Link>
                ) : (
                  <button type="button" className="c-lk" onClick={acaoP.onClick} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer' }}>
                    {acaoP.texto}
                    <Ic.dir size={14} />
                  </button>
                )}
              </span>
            )}
          </div>
          {pr.tipo === 'tema' ? (
            <MiniInicio tema={temaRef(pr) ?? 'dourada'} nome={eu.nome} />
          ) : (
            <span className="c-ctr" style={{ display: 'flex', flex: 'none', alignSelf: 'center' }}>
              <PrizeArt db={db} p={pr} size="folha" wide={['servico', 'fechamento', 'fisico', 'cartao'].includes(pr.tipo)} lock={!prem} />
            </span>
          )}
        </section>
      )}

      {/* como chegar hoje */}
      {!alcancado && (
        <div className="c-col" style={{ flex: 'none', gap: 6 }}>
          <div className="c-row c-sb" style={{ gap: 8 }}>
            <h3 className="c-lbl">{vaiTreino || vaiMissoes ? 'Como chegar hoje' : 'Como chegar'}</h3>
            {resumoCaminhos && <span className="c-xs c-mute">{resumoCaminhos}</span>}
          </div>
          <div className="c-list">
            <SessaoAgora db={db} variante="nivel" completo={!leve} style={{ gap: 12, minHeight: 60, padding: '8px 0', borderBottom: 'var(--c-bw) solid var(--c-div)' }} />
            {ms.prontas.length > 0 ? (
              <Link className="c-li" href={R.missoes} aria-label={`${ms.prontas.length} missões prontas${leve ? '' : `, ${ms.xpProntas} XP`}. É só tocar em Resgatar tudo`}>
                <span className="c-lico a" aria-hidden="true">
                  <Ic.missoes size={20} />
                </span>
                <span className="c-col c-f1" style={{ gap: 3 }}>
                  <span className="c-row c-sb" style={{ gap: 8 }}>
                    <span className="c-sm c-b">
                      {ms.prontas.length} {ms.prontas.length === 1 ? 'missão pronta' : 'missões prontas'}
                    </span>
                    {!leve && <span className="c-sm c-bb c-ta c-tn">+{ms.xpProntas} XP</span>}
                  </span>
                  <span className="c-xs c-mute">É só tocar em “Resgatar tudo”</span>
                </span>
              </Link>
            ) : (
              <div className="c-li" style={{ cursor: 'default' }}>
                <span className="c-lico" aria-hidden="true">
                  <Ic.relogio size={20} />
                </span>
                <span className="c-col c-f1" style={{ gap: 3 }}>
                  <span className="c-sm c-b">{proj.data ? `No seu ritmo: por volta de ${diaMesCurto(proj.data)}` : 'No seu ritmo'}</span>
                  <span className="c-xs c-mute">{leve ? `${unsTreinos(treinosParaXP(db, faltam)).replace(/^u/, 'U')} a partir de hoje` : proj.porSemana ? `Uns ${proj.porSemana} treinos por semana, ${fmtNum(S.passe(db).media.xp)} XP` : 'Cada treino validado soma +100 XP'}</span>
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      {alcancado && leve && <span className="c-xs c-mute">Os prêmios Premium ficam no modo Completo.</span>}
    </Sheet>
  )
}


/** Barra do onde você está até o nível n (o mesmo trilho da faixa). */
function BarraAte({ db, n, ganho }: { db: DB; n: number; ganho: number }) {
  const eu = S.me(db)
  const nivel = levelForXP(eu.xp)
  const lp = levelProgress(eu.xp)
  const base = passLevel(nivel).xpAcumulado
  const alvo = passLevel(n).xpAcumulado
  const total = Math.max(1, alvo - base)
  const feito = eu.xp - base
  const pct = Math.min(100, (feito / total) * 100)
  const passa = feito + ganho >= total
  const ghost = Math.max(0, Math.min(100 - pct, (ganho / total) * 100))
  const aria = n === nivel + 1 ? `${fmtNum(lp.feito)} de ${fmtNum(lp.total)} XP no nível ${nivel}. Faltam ${fmtNum(lp.faltam)} pro nível ${n}.${ganho ? ` O treino de hoje pode somar ${ganho}${passa ? ` e passar do ${n}` : ''}.` : ''}` : `${fmtNum(eu.xp)} de ${fmtNum(alvo)} XP na temporada. Faltam ${fmtNum(alvo - eu.xp)} pro nível ${n}.`
  return (
    <div className="c-xp c-f1" role="img" aria-label={aria} style={{ marginLeft: 8 }}>
      <i style={{ width: `${pct}%` }} />
      {ganho > 0 && <u style={passa ? undefined : { flex: 'none', width: `calc(${ghost}% + 7px)` }} />}
    </div>
  )
}

/** Arte da medalha "Reta Final": hexágono com estrela e faixa quadriculada de chegada, presa numa fita. */
function MedalhaArte() {
  return (
    <span role="img" aria-label="Arte da medalha: hexágono com estrela e faixa quadriculada de chegada, presa numa fita" style={{ position: 'relative', display: 'block', width: 96, height: 84, flex: 'none', marginBottom: 4 }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 12, top: 12, width: 72, height: 72, borderRadius: '50%', background: 'var(--c-acc-soft)', border: '1.5px dashed var(--c-acc-line)' }} />
      <svg aria-hidden="true" width="96" height="34" viewBox="0 0 96 34" style={{ position: 'absolute', left: 0, top: 0 }}>
        <polygon points="26,0 40,0 50,33 36,33" fill="var(--c-grp)" />
        <polygon points="56,0 70,0 60,33 46,33" fill="var(--c-grp3)" />
        <polygon points="56,0 70,0 60,33 46,33" fill="var(--c-frame)" opacity=".2" />
      </svg>
      <span aria-hidden="true" style={{ position: 'absolute', left: 25, top: 31, width: 50, height: 55, clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)', background: 'var(--c-frame)', opacity: 0.35 }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: 23, top: 28, width: 50, height: 55, clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)', background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))' }} />
      <svg aria-hidden="true" width="50" height="55" viewBox="0 0 54 59" style={{ position: 'absolute', left: 23, top: 28, color: 'var(--c-acc-ink)' }}>
        <polygon points="27,6 46,17 46,42 27,53 8,42 8,17" fill="none" stroke="currentColor" strokeOpacity=".3" strokeWidth="2" />
        <path d="M27 13.5l2.7 5.3 5.9.4-4.4 4 1.4 5.8L27 26l-5.6 3 1.4-5.8-4.4-4 5.9-.4z" fill="currentColor" />
        <g fill="currentColor" opacity=".62">
          <rect x="15" y="33" width="4" height="4" />
          <rect x="23" y="33" width="4" height="4" />
          <rect x="31" y="33" width="4" height="4" />
          <rect x="19" y="37" width="4" height="4" />
          <rect x="27" y="37" width="4" height="4" />
          <rect x="35" y="37" width="4" height="4" />
        </g>
      </svg>
    </span>
  )
}

/** Arte do Turbo 24 h: raio com 24 h e XP em dobro. */
function TurboArte({ xp }: { xp: boolean }) {
  return (
    <span role="img" aria-label={`Arte do Turbo 24 h: raio com 24 h${xp ? ' e XP em dobro' : ''}`} style={{ position: 'relative', display: 'block', width: 96, height: 84, flex: 'none', marginBottom: 4 }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 12, top: 12, width: 72, height: 72, borderRadius: '50%', background: 'var(--c-acc-soft)', border: '1.5px dashed var(--c-acc-line)' }} />
      <span aria-hidden="true" className="c-col c-ctr" style={{ position: 'absolute', left: 20, top: 20, width: 56, height: 56, gap: 1, borderRadius: 17, background: 'linear-gradient(160deg, var(--c-acc2), var(--c-acc3))', color: 'var(--c-acc-ink)', boxShadow: 'var(--c-bevel), 2px 3px 0 color-mix(in srgb, var(--c-frame) 40%, transparent)', transform: 'rotate(calc(-6deg * var(--c-tilt)))' }}>
        <Ic.raio size={20} />
        <span className="c-num" style={{ fontSize: 'calc(18px * var(--c-dz))' }}>
          24 h
        </span>
      </span>
      {xp && (
        <span className="c-xptag" aria-hidden="true" style={{ position: 'absolute', right: -2, top: 4, height: 24, padding: '0 8px' }}>
          ×2 XP
        </span>
      )}
    </span>
  )
}

/** Prévia real do Início no tema (a miniatura do desenho). */
function MiniInicio({ tema, nome }: { tema: string; nome: string }) {
  const pal = tema === 'dourada' ? 'ouro' : tema === 'brasa' ? 'rosa' : tema === 'neon' ? 'limao' : 'laranja'
  return (
    <div className="c-mini sm" role="img" aria-label={`Prévia do seu Início no tema: fundo, botão e títulos do tema`} style={{ alignSelf: 'flex-start', margin: '0 14px -134px 0' }}>
      <div className={`c-scope t-${tema} a-${pal}`} aria-hidden="true">
        <div className="c-row" style={{ gap: 4, justifyContent: 'space-between' }}>
          <span className="c-d" style={{ fontSize: 'calc(15px * var(--c-dz))', lineHeight: 1, whiteSpace: 'nowrap' }}>
            Fala, {nome}!
          </span>
          <i className="c-sk av" />
        </div>
        <div className="c-sk card hi" style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <div style={{ position: 'relative', height: 26 }}>
            <img src="/fotos/noite.jpg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 60%' }} />
            <i className="c-sk f" style={{ position: 'absolute', left: 6, bottom: 5, width: 7, height: 12, borderRadius: 2 }} />
            <i className="c-sk" style={{ position: 'absolute', left: 17, bottom: 6, width: 40, height: 5, background: '#FFFFFF' }} />
          </div>
          <div className="c-row" style={{ gap: 2, padding: '5px 5px 6px', justifyContent: 'space-between' }}>
            <i className="c-sk dot g" style={{ width: 8, height: 8 }} />
            <i className="c-sk dot" style={{ width: 8, height: 8, background: 'var(--c-card2)' }} />
            <i className="c-sk dot s" style={{ width: 8, height: 8 }} />
            <i className="c-sk dot g" style={{ width: 8, height: 8 }} />
            <i className="c-sk dot" style={{ width: 8, height: 8, background: 'var(--c-card2)' }} />
            <i className="c-sk dot" style={{ width: 8, height: 8, background: 'transparent', border: '1px dashed var(--c-text)' }} />
            <i className="c-sk dot" style={{ width: 8, height: 8, background: 'var(--c-card2)' }} />
          </div>
        </div>
        <i className="c-sk btn" style={{ height: 16 }} />
        <div className="c-sk card" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 6 }}>
          <span className="c-d" style={{ fontSize: 'calc(18px * var(--c-dz))', lineHeight: 1 }}>
            Aa
          </span>
          <span className="c-col" style={{ gap: 4, flex: 1 }}>
            <i className="c-sk" style={{ width: '80%', height: 4 }} />
            <i className="c-sk a" style={{ width: '55%', height: 4 }} />
          </span>
        </div>
        <div className="c-sk nav">
          <i className="on" />
          <i />
          <i className="go" />
          <i />
          <i />
        </div>
      </div>
    </div>
  )
}

export default NivelSheet
