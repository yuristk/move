'use client'
// CGrupos · Meus grupos: os grupos (fixado no topo em destaque), o convite esperando, montar a
// turma (criar grupo, entrar com convite, chamar amigo), os desafios ativos e os grupos perto.
import Link from 'next/link'
import { useState } from 'react'
import { Avatar, Icon, Screen, useModoJogo, useToast } from '@/components'
import { useDB, useMe } from '@/lib/store'
import * as S from '@/lib/selectors'
import { fmtDiaLongo, now } from '@/lib/clock'
import { XP, progressoDesafio } from '@/lib/economy'
import { R } from '@/lib/routes'
import type { Challenge, Group } from '@/lib/types'
import { ateQuando, capaPos, entrarNoGrupo, fmtValor, gruposPerto, noGrupo, sairDoGrupo } from './_lib/grupos'
import { Emblema } from './_components/ui'
import { GrupoCard } from './_components/GrupoCard'
import { ConviteCard } from './_components/ConviteCard'
import { CriarGrupoSheet } from './_components/CriarGrupoSheet'
import { EntrarConviteSheet } from './_components/EntrarConviteSheet'
import { ConvidarSheet } from './_components/ConvidarSheet'

export default function GruposPage() {
  const { db, update } = useDB()
  const me = useMe()
  const toast = useToast()
  const { completo } = useModoJogo()
  const [sheet, setSheet] = useState<null | 'criar' | 'entrar' | 'chamar'>(null)
  const [gps, setGps] = useState<[number, number] | null>(null)
  const [gpsMsg, setGpsMsg] = useState('')

  // fixados primeiro, na ordem em que foram fixados (o último fixado sobe pro topo)
  const fix = db.settings.gruposFixados
  const pos = (id: string) => (fix.includes(id) ? fix.indexOf(id) : 99)
  const meus = [...S.meusGrupos(db)].sort((a, b) => pos(a.id) - pos(b.id))
  const convites = S.convitesPendentes(db).filter((i) => i.tipo === 'grupo' && i.grupoId && S.grupo(db, i.grupoId))
  const naoLidos = S.avisosNaoLidos(db)
  // quem treina com você: os amigos dos seus grupos (gente que você ainda não conhece num grupo grande não conta)
  const turma = Array.from(new Map(meus.flatMap((g) => S.membros(db, g.id)).filter((p) => p.id !== db.meId && p.amigo).map((p) => [p.id, p])).values())
  const perto = gruposPerto(db, gps)

  // desafios ativos: o principal de cada grupo (o emblema mostra de qual grupo é)
  const desafios: { g: Group; ch: Challenge }[] = []
  for (const g of meus) {
    const semanal = S.desafioDaSemana(db, g.id)
    const ch = semanal && semanal.challenge.estado === 'ativo' ? semanal.challenge : S.desafiosAtivos(db, g.id).find((c) => c.participantes.includes(db.meId))
    if (ch) desafios.push({ g, ch })
  }

  function usarGps() {
    setGpsMsg('')
    if (!navigator.geolocation) {
      setGpsMsg('Esse aparelho não tem localização. A lista usa a praça do seu grupo.')
      return
    }
    setGpsMsg('Procurando onde você está…')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGps([p.coords.latitude, p.coords.longitude])
        setGpsMsg('Pela sua localização agora (ela não sai do celular).')
      },
      () => setGpsMsg('Sem permissão de localização. A lista usa a praça do seu grupo.'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    )
  }

  function entrarPerto(g: Group) {
    update((d) => entrarNoGrupo(d, g.id))
    toast(
      <>
        Você entrou {noGrupo(g).split(' ')[0]} <b>{g.nome}</b>
      </>,
      { undo: () => update((d) => sairDoGrupo(d, g.id)) },
    )
  }

  return (
    <Screen nav="grupos" padTop={34}>
      {/* cabeçalho da aba: perfil, título e avisos */}
      <div className="c-row" style={{ gap: 12 }}>
        <Avatar person={me} size={52} ring="eu" href={R.perfil} alt="Seu perfil" />
        <div className="c-col c-f1">
          <span className="c-mute c-xs">{fmtDiaLongo(now(db))}</span>
          <h1 className="c-d c-h1">Meus grupos</h1>
        </div>
        <Link className="c-icobtn" href={R.avisos} aria-label={naoLidos ? `Avisos, ${naoLidos} ${naoLidos === 1 ? 'novo' : 'novos'}` : 'Avisos'}>
          <Icon name="sino" size={22} strokeWidth={2} />
          {naoLidos > 0 && <span className="c-ping">{naoLidos}</span>}
        </Link>
      </div>
      <div className="c-row" style={{ gap: 10, marginTop: -2 }}>
        {turma.length > 0 && (
          <div className="c-stk" role="img" aria-label={`Quem treina com você: ${S.juntarNomes(db, turma.slice(0, 3).map((p) => p.id))}`}>
            {turma.slice(0, 3).map((p) => (
              <Avatar key={p.id} person={p} size="s" ring="grupo" decorative />
            ))}
          </div>
        )}
        <p className="c-sm c-mute c-f1">
          {meus.length ? `${meus.length} ${meus.length === 1 ? 'grupo' : 'grupos'}` : 'Nenhum grupo ainda'}
          {turma.length ? ` · ${turma.length} ${turma.length === 1 ? 'amigo' : 'amigos'}` : ''}
          {convites.length > 0 && (
            <>
              {' · '}
              <a href="#convites" className="c-ta c-bb" style={{ textDecoration: 'none' }}>
                {convites.length} {convites.length === 1 ? 'convite' : 'convites'}
              </a>{' '}
              pra você
            </>
          )}
        </p>
      </div>

      {meus.length === 0 && (
        <section className="c-card hi" aria-label="Seu primeiro grupo" style={{ gap: 8 }}>
          <span className="c-lbl">Treinar junto</span>
          <h2 className="c-d c-h2">Seu primeiro grupo</h2>
          <p className="c-sm c-mute">Aceita o convite aí embaixo, entra num grupo perto de você ou monta a sua turma. Casal, dupla ou a galera: o que vale é aparecer.</p>
        </section>
      )}

      {meus.map((g, i) => (
        <GrupoCard key={g.id} g={g} destaque={i === 0} />
      ))}

      {convites.length > 0 && (
        <div id="convites" className="c-col" style={{ gap: 'var(--c-gap)', scrollMarginTop: 20 }}>
          {convites.map((inv) => (
            <ConviteCard key={inv.id} inv={inv} />
          ))}
        </div>
      )}

      {/* montar a turma */}
      <div className="c-sec" style={{ marginTop: 4 }}>
        <h2 className="c-st">Montar a turma</h2>
        <span className="c-xs c-mute">casal, dupla ou a galera</span>
      </div>
      <div className="c-g3" style={{ marginTop: 4 }}>
        <button type="button" className="c-opt col" style={{ minHeight: 84 }} onClick={() => setSheet('criar')}>
          <span className="c-add" aria-hidden="true" style={{ width: 40, height: 40 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20c.5-3.5 3-5 6-5s5.5 1.5 6 5M18 7v6M15 10h6" />
            </svg>
          </span>
          Criar grupo
        </button>
        <button type="button" className="c-opt col" style={{ minHeight: 84 }} onClick={() => setSheet('entrar')}>
          <span className="c-lico g" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" />
              <path d="M15 7v2M15 11v2M15 15v2" />
            </svg>
          </span>
          Entrar com convite
        </button>
        <button type="button" className="c-opt col" style={{ minHeight: 84 }} onClick={() => setSheet('chamar')}>
          <span className="c-lico g" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="2.5" />
              <circle cx="6" cy="12" r="2.5" />
              <circle cx="18" cy="19" r="2.5" />
              <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
            </svg>
          </span>
          Chamar amigo
        </button>
      </div>
      <p className="c-xs c-mute" style={{ marginTop: -4 }}>
        Quem cria escolhe capa, cor e emblema, e todo mundo vê igual.
        {completo ? (
          <>
            {' '}
            Amigo que você chamou fez o 1º treino? <b className="c-ta">+{XP.convite} XP</b> pra você e +{XP.contaNova} pra ele (até 3 na temporada).
          </>
        ) : null}{' '}
        Só maiores de 18.
      </p>

      {/* desafios ativos de cada grupo */}
      {desafios.length > 0 && (
        <>
          <div className="c-sec" style={{ marginTop: 4 }}>
            <h2 className="c-st">Desafios ativos</h2>
            <Link className="c-lk" href={`${R.desafios}?grupo=${desafios[0].g.id}`}>
              Ver desafios
            </Link>
          </div>
          <nav className="c-list" aria-label="Desafios ativos">
            {desafios.map(({ g, ch }) => {
              const prog = progressoDesafio(db, ch)
              const valor = ch.porPessoa ? (prog.porPessoa[db.meId] ?? 0) : prog.total
              const semanal = ch.semana !== null
              const unidade = ch.tipo === 'km' ? 'km' : ch.tipo === 'minutos' ? 'minutos' : ch.tipo === 'dias-sem-faltar' ? 'dias' : 'treinos'
              const grande = String(ch.meta).length >= 3
              return (
                <Link
                  key={ch.id}
                  className="c-li"
                  href={`${R.desafios}?grupo=${g.id}`}
                  aria-label={`${ch.titulo}, ${g.nome}${semanal ? `, cada um ${ateQuando(db, ch.fim)}` : ''}: ${fmtValor(valor)} de ${ch.meta} ${ch.porPessoa ? 'feitos' : `${unidade} somados`}`}
                >
                  <Emblema g={g} size={40} icon={g.emblema === 'folha' ? 20 : 22} radius={12} border={false} label={false} />
                  <span className="c-col c-f1" style={{ gap: 4, minWidth: 0 }}>
                    <span className="c-b">{ch.titulo}</span>
                    <span className="c-xs c-mute">
                      {g.nome}
                      {semanal ? ` · ${ateQuando(db, ch.fim)}` : ''}
                    </span>
                    <span className="c-bar" style={{ display: 'block', height: 6, marginTop: 3 }}>
                      <i style={{ width: `${prog.pct}%` }} />
                    </span>
                  </span>
                  <span className="c-num c-tg" style={{ fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))', flex: 'none', width: 76, textAlign: 'right' }}>
                    {fmtValor(Math.round(valor))}
                    <span style={{ fontSize: grande ? '.55em' : '.6em', color: 'var(--c-mute)' }}>/{ch.meta}</span>
                  </span>
                </Link>
              )
            })}
          </nav>
        </>
      )}

      {/* grupos perto: entrar direto nos grupos abertos da Baixada */}
      {perto.length > 0 && (
        <>
          <div className="c-sec" style={{ marginTop: 4 }}>
            <h2 className="c-st">Grupos perto</h2>
            <button type="button" className="c-lk" onClick={usarGps} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
              <Icon name="local" size={15} />
              {gps ? 'Atualizar' : 'Perto de mim'}
            </button>
          </div>
          {gpsMsg && (
            <p className="c-xs c-mute" role="status" style={{ marginTop: -4 }}>
              {gpsMsg}
            </p>
          )}
          <div className="c-list" aria-label="Grupos abertos perto de você">
            {perto.slice(0, 5).map(({ grupo: g, km }) => (
              <div key={g.id} className="c-li" style={{ cursor: 'default', alignItems: 'center' }}>
                <Link href={R.grupo(g.id)} className="c-row c-f1" style={{ gap: 12, minWidth: 0, color: 'var(--c-text)', textDecoration: 'none' }} aria-label={`${g.nome}: ${g.totalPessoas} pessoas, ${g.agenda}${km !== null ? `, a ${km.toFixed(1).replace('.', ',')} km` : ''}. Ver o grupo`}>
                  <span aria-hidden="true" style={{ position: 'relative', width: 52, height: 52, flex: 'none', borderRadius: 14, overflow: 'hidden', background: 'var(--c-card2)' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.capa} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: capaPos(g.capa) }} />
                    <Emblema g={g} size={22} icon={13} radius={7} label={false} style={{ position: 'absolute', left: 3, bottom: 3 }} />
                  </span>
                  <span className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
                    <span className="c-b">{g.nome}</span>
                    <span className="c-xs c-mute">
                      {g.totalPessoas} pessoas · {g.agenda}
                    </span>
                    <span className="c-xs c-mute">
                      {km !== null ? (km < 0.1 ? 'pertinho · ' : `${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} km · `) : ''}
                      {db.places.find((p) => p.id === g.placeId)?.nome ?? g.descricao}
                    </span>
                  </span>
                </Link>
                <button type="button" className="c-btn sec sm in" onClick={() => entrarPerto(g)} aria-label={`Entrar ${noGrupo(g)}`} style={{ padding: '0 14px' }}>
                  Entrar
                </button>
              </div>
            ))}
          </div>
          <p className="c-xs c-mute" style={{ marginTop: -4 }}>
            Grupos abertos: dá pra entrar direto e sair quando quiser. Seu endereço nunca aparece.
          </p>
        </>
      )}

      <CriarGrupoSheet open={sheet === 'criar'} onClose={() => setSheet(null)} />
      <EntrarConviteSheet open={sheet === 'entrar'} onClose={() => setSheet(null)} />
      <ConvidarSheet open={sheet === 'chamar'} onClose={() => setSheet(null)} />
    </Screen>
  )
}
