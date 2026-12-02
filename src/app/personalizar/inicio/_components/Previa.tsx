'use client'
// Conteúdo real, em miniatura e sem clique, de cada widget no modo edição (.c-wprev).
// Dentro da prévia o botão cheio vira tingido sozinho (c.css).
import { Avatar, Icon, LevelBadge, XPBar, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { fmtHoras, fmtKm, fmtNum, horaCurta } from '@/lib/economy'
import type { Tamanho, WidgetId } from '@/lib/types'
import { ENTRAR_MODALIDADE, FOTO_MODALIDADE, NOME_MODALIDADE, estadoSequencia, estadoTreinar, fraseTreino, grupoAgora, podioInicio, premiosGratisGanhos, proximoGratis, proximoPremioReal } from '@/app/(inicio)/_lib/inicio'
import { Copo, DiasSemana } from '@/app/(inicio)/_components/w/comum'
import { gEu, nomesNutris } from '@/lib/pessoa'

export function Previa({ id, size }: { id: WidgetId; size: Tamanho }) {
  const { db } = useDB()
  const { completo, leve } = useModoJogo()
  const P = size === 'P'

  switch (id) {
    case 'sequencia': {
      const st = estadoSequencia(db)
      const n = st?.seq.semanas ?? 0
      const dias = st?.dias ?? S.semanaAtual(db)
      if (P)
        return (
          <>
            <div className="c-row" style={{ gap: 6, alignItems: 'baseline' }}>
              <Icon name="chama" size={18} color="var(--c-fire)" />
              <span className="c-num c-tf" style={{ fontSize: 'calc(30px * var(--c-dz))' }}>
                {n}
              </span>
              <span className="c-xs c-mute">semanas</span>
            </div>
            <DiasSemana dias={dias} xs />
          </>
        )
      return (
        <>
          <div className="c-photo" style={{ height: 76, borderRadius: 12, ['--c-photo-ov' as string]: 'linear-gradient(90deg, rgba(5,13,18,.86) 0%, rgba(5,13,18,.7) 55%, rgba(5,13,18,.35) 100%)' }}>
            <img src={st?.grupo.capa || '/fotos/hero.jpg'} alt="" style={{ objectPosition: 'center 30%' }} />
            <div className="c-row" style={{ position: 'absolute', left: 12, right: 12, top: 0, bottom: 0, gap: 10 }}>
              <span className="c-num" style={{ fontSize: 'calc(46px * var(--c-dz))', color: 'var(--c-fire)' }}>
                {n}
              </span>
              <span className="c-col">
                <span className="c-d c-h3" style={{ color: '#FFFFFF' }}>
                  {st ? (n === 1 ? 'semana seguida' : 'semanas seguidas') : 'sem grupo ainda'}
                </span>
                <span className="c-xs" style={{ color: '#FFFFFF' }}>
                  {st?.des ? `${st.des.meus} de ${st.des.meta} nesta semana` : st ? `${S.resumoSemana(db).treinos} treinos nesta semana` : 'a chama acende com um grupo'}
                </span>
              </span>
            </div>
          </div>
          <DiasSemana dias={dias} size={26} label={false} />
        </>
      )
    }
    case 'treinarJunto': {
      const st = estadoTreinar(db)
      const titulo = st.agora ? st.agora.session.titulo : st.surpresa ? 'Treino surpresa' : st.prox ? st.prox.session.titulo : 'Bora treinar junto?'
      const tag = st.agora ? st.agora.quando : st.surpresa ? `até ${horaCurta(st.surpresa.surprise.ate)}` : st.prox?.quando
      const btn = st.agora ? ENTRAR_MODALIDADE[st.agora.session.modalidade] : st.surpresa ? 'Registrar o surpresa' : 'Treinar junto agora'
      return (
        <>
          <div className={P ? 'c-col' : 'c-row c-sb'} style={{ gap: 6 }}>
            <span className="c-d c-h3">{titulo}</span>
            {tag && (
              <span className="c-tag g" style={P ? { alignSelf: 'flex-start', height: 22 } : undefined}>
                {tag}
              </span>
            )}
          </div>
          <div className="c-btn sm">{P ? 'Entrar' : btn}</div>
          {!P && (
            <div className="c-g2" style={{ gap: 8 }}>
              <div className="c-btn sec sm in" style={{ height: 38, fontSize: 'calc(13px * var(--c-fs))' }}>
                Entrar com QR
              </div>
              <div className="c-btn sec sm in" style={{ height: 38, fontSize: 'calc(13px * var(--c-fs))' }}>
                {`Treinar ${gEu(db, 'sozinho', 'sozinha')}`}
              </div>
            </div>
          )}
        </>
      )
    }
    case 'dica': {
      const t = S.dicaDoDia(db)
      const autor = t && t.autorId !== 'ambos' ? S.pessoa(db, t.autorId) : null
      return (
        <div className="c-row" style={{ gap: 12, padding: '8px 12px', borderRadius: 12, background: 'var(--c-inv)', color: 'var(--c-inv-text)' }}>
          {autor && !P && <Avatar person={autor} size="s" decorative style={{ borderColor: 'var(--c-inv-line)' }} />}
          <span className="c-col c-f1">
            <span className="c-b">{t?.titulo ?? 'Dica do dia'}</span>
            <span className="c-xs" style={{ color: 'var(--c-inv-mute)' }}>
              {autor?.nome ?? nomesNutris(db)} · orientação geral
            </span>
          </span>
        </div>
      )
    }
    case 'passe': {
      if (leve) {
        const real = proximoPremioReal(db)
        return (
          <div className="c-row" style={{ gap: 10 }}>
            <span className="c-lico a" style={{ width: 32, height: 32 }}>
              <Icon name="medalha" size={17} />
            </span>
            <span className="c-col c-f1" style={{ gap: 0 }}>
              <span className="c-sm c-b">{real ? real.curto : 'Trilha fechada'}</span>
              <span className="c-xs c-mute">{real ? `faltam uns ${real.treinos} treinos` : ''} · {premiosGratisGanhos(db)} prêmios são seus</span>
            </span>
          </div>
        )
      }
      const prog = S.passe(db).progresso
      const prox = proximoGratis(db)
      // o tracejado do que o treino de hoje pode render, como no widget de verdade
      const agora = S.treinoDeAgora(db)
      const gain = S.temporadaAgora(db).terminou || prog.naTrilhaExtra ? 0 : S.previsaoXP(db, agora?.session.id ?? null).total
      return (
        <>
          <div className="c-row" style={{ gap: 12 }}>
            <LevelBadge n={prog.nivel} size={36} sm />
            <span className="c-col c-f1" style={{ gap: 6 }}>
              <span className={P ? 'c-col' : 'c-row c-sb'} style={{ gap: P ? 0 : 8 }}>
                <span className="c-b">Passe · Nível {prog.nivel}</span>
                <span className="c-xs c-ta c-b">{prog.naTrilhaExtra ? `★${prog.estrelas}` : `Faltam ${prog.faltam} pro ${prog.proximo}`}</span>
              </span>
              <span className="c-row" style={{ gap: 8 }}>
                <XPBar value={prog.feito} max={prog.total} gain={gain} className="c-f1" style={{ height: 10 }} />
                {!P && (
                  <span className="c-xs c-tn">
                    <b>{fmtNum(prog.feito)}</b>
                    <span className="c-mute"> / {fmtNum(prog.total)} XP</span>
                  </span>
                )}
              </span>
            </span>
          </div>
          {!P && prox && (
            <div className="c-row" style={{ gap: 10, paddingTop: 8, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
              <span className="c-lico a" style={{ width: 32, height: 32 }}>
                <Icon name="ingresso" size={17} />
              </span>
              <span className="c-col c-f1" style={{ gap: 0 }}>
                <span className="c-sm c-b">
                  Nível {prox.nivel} {prox.marco ? '★' : '·'} {prox.curto}
                </span>
                <span className="c-xs c-mute">Grátis: {prox.desc}</span>
              </span>
            </div>
          )}
        </>
      )
    }
    case 'desafio': {
      const g = S.grupoPrincipal(db)
      const des = g ? S.desafioDaSemana(db, g.id) : null
      if (!des) return <span className="c-sm c-mute">Sem desafio nesta semana</span>
      return (
        <>
          <div className="c-row" style={{ gap: 6, alignItems: 'baseline' }}>
            <span className="c-num c-tg" style={{ fontSize: 'calc(30px * var(--c-dz))' }}>
              {des.meus}
              <span style={{ fontSize: '.6em', color: 'var(--c-mute)' }}>/{des.meta}</span>
            </span>
            <span className="c-xs c-mute">treinos{completo && !P ? ` · +${des.challenge.premio.xp} XP` : ''}</span>
          </div>
          <div className="c-steps" style={{ gap: 3 }}>
            {Array.from({ length: des.meta }, (_, i) => des.dias[i] ?? null).map((d, i) => (
              <i key={i} className={d ? (d.emGrupo ? '' : 's') : 'nx'} />
            ))}
          </div>
        </>
      )
    }
    case 'proximo': {
      const info = S.proximoTreino(db)
      if (!info) return <span className="c-sm c-mute">Nada marcado ainda</span>
      const foto = FOTO_MODALIDADE[info.session.modalidade]
      if (P)
        return (
          <>
            <span className="c-tag" style={{ alignSelf: 'flex-start', height: 22 }}>
              {NOME_MODALIDADE[info.session.modalidade]}
            </span>
            <span className="c-d c-h3">{info.quando}</span>
          </>
        )
      return (
        <div className="c-row" style={{ gap: 12 }}>
          <img src={foto.src} alt="" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover', flex: 'none' }} />
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-d c-h3">{info.quando}</span>
            <span className="c-xs c-mute">
              {NOME_MODALIDADE[info.session.modalidade]} · {info.eu?.rsvp === 'vou' ? 'confirmado' : 'Eu vou / Não dá'}
            </span>
          </span>
        </div>
      )
    }
    case 'atividade': {
      if (completo) {
        const pd = podioInicio(db)
        return (
          <div className="c-row" style={{ gap: P ? 6 : 14, flexWrap: 'wrap' }}>
            {pd.top.map((l, i) => (
              <span key={l.person.id} className="c-row" style={{ gap: 6 }}>
                <img className={`c-av xs ${l.person.id === db.meId ? 'me' : 'g'}`} src={l.person.foto} alt="" />
                <span className="c-xs">
                  <b>{i + 1}º</b> {l.person.id === db.meId ? 'Você' : l.person.nome} {l.treinos}
                </span>
              </span>
            ))}
          </div>
        )
      }
      const f = grupoAgora(db, 1)[0]
      if (!f) return <span className="c-sm c-mute">Ainda sem treinos do grupo</span>
      return (
        <div className="c-row" style={{ gap: 10 }}>
          <img className="c-av s g" src={f.autor.foto} alt="" />
          <span className="c-sm c-b c-f1">{f.activity ? fraseTreino(f.autor.nome, f.activity) : f.autor.nome}</span>
          {!P && <span className={f.reacoes.euMandei ? 'c-react sent' : 'c-react'}>{f.reacoes.euMandei ? 'Mandou' : 'Boa!'}</span>}
        </div>
      )
    }
    case 'semana': {
      const r = S.resumoSemana(db)
      return (
        <>
          <span className="c-sm">
            <b>{r.treinos}</b> {r.treinos === 1 ? 'treino' : 'treinos'} · {fmtKm(r.km)} km · {fmtHoras(r.minutos)}
          </span>
          <DiasSemana dias={r.dias} xs />
        </>
      )
    }
    case 'agua': {
      const n = db.health.copos[S.hoje(db)] ?? 0
      return (
        <>
          <div className="c-row" style={{ gap: 6 }}>
            {Array.from({ length: P ? 4 : 5 }, (_, i) => (
              <Copo key={i} cheio={i < n} />
            ))}
          </div>
          <span className="c-xs c-mute">
            {n} {n === 1 ? 'copo' : 'copos'} hoje · sem meta
          </span>
        </>
      )
    }
    case 'missoes': {
      const m = S.missoes(db)
      const total = Math.max(1, m.prontas.length + m.abertas.length)
      return (
        <>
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
        </>
      )
    }
    case 'passos': {
      const sd = S.saudeHoje(db)
      return sd.permitido ? (
        <span className="c-sm">
          <b>{fmtNum(sd.passos)}</b> passos hoje · só você vê
        </span>
      ) : (
        <span className="c-sm c-mute">Precisa ligar a Saúde do celular</span>
      )
    }
  }
  return null
}
