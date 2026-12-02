'use client'
// Widgets Sua semana, Água, Missões e Passos (os da galeria do editor).
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon, Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { addDias, addWater, claimMissions, fmtHoras, fmtKm, fmtNum, segundaDe } from '@/lib/economy'
import { DiasSemana, Copo, quebra, wattr, type WProps } from './comum'
import { simular } from '../../_lib/inicio'

// ───────────────────────── Sua semana ─────────────────────────
export function Semana(p: WProps) {
  const { db } = useDB()
  const r = S.resumoSemana(db)
  const meta = S.metaPessoal(db)
  const aria = `Sua semana: ${r.treinos} ${r.treinos === 1 ? 'treino' : 'treinos'}, ${fmtKm(r.km)} km, ${fmtHoras(r.minutos)} em movimento. Meta de ${meta.meta} dias. Ver evolução`
  if (p.size === 'P') {
    return (
      <Link {...wattr(p)} className="c-card c-w sm" href={R.evolucao} aria-label={aria} style={{ gap: 6 }}>
        <div className="c-wh">
          <span className="c-lbl">Sua semana</span>
        </div>
        <span className="c-num" style={{ fontSize: 'calc(44px * var(--c-dz) * var(--c-fs))' }}>
          {r.treinos}
          <span className="c-sm c-mute" style={{ fontFamily: 'var(--c-font)', fontWeight: 600 }}>
            {' '}
            {r.treinos === 1 ? 'treino' : 'treinos'}
          </span>
        </span>
        <span className="c-xs c-mute">
          {fmtKm(r.km)} km · {fmtHoras(r.minutos)}
        </span>
        <div className="c-mta" style={{ marginTop: 6 }}>
          <DiasSemana dias={r.dias} xs />
        </div>
      </Link>
    )
  }
  return (
    <section {...wattr(p)} className="c-card c-w" aria-label="Sua semana">
      <div className="c-wh">
        <span className="c-lbl">{meta.feitos >= meta.meta ? `Sua semana · meta de ${meta.meta} dias batida` : `Sua semana · meta ${meta.feitos} de ${meta.meta} dias`}</span>
        <Link className="c-lk" href={R.evolucao}>
          Evolução
        </Link>
      </div>
      <div className="c-g3">
        <div className="c-stat">
          <b>{r.treinos}</b>
          <span>{r.treinos === 1 ? 'treino' : 'treinos'} · {r.emGrupo} em grupo</span>
        </div>
        <div className="c-stat">
          <b>{fmtKm(r.km)}</b>
          <span>km</span>
        </div>
        <div className="c-stat">
          <b>{fmtHoras(r.minutos).replace(' min', '')}</b>
          <span>{r.minutos < 60 ? 'minutos' : 'em movimento'}</span>
        </div>
      </div>
      <DiasSemana dias={r.dias} />
    </section>
  )
}

// ───────────────────────── Água ─────────────────────────
export function Agua(p: WProps) {
  const { db, update } = useDB()
  const toast = useToast()
  const hoje = S.hoje(db)
  const copos = db.health.copos[hoje] ?? 0
  const marcar = (n: number) => {
    update((d) => addWater(d, n))
    if (n > 0) toast(`${copos + 1} ${copos + 1 === 1 ? 'copo' : 'copos'} hoje. Só você vê.`, { undo: () => update((d) => addWater(d, -1)) })
  }
  const mostrar = Math.max(5, Math.min(10, copos + 1))
  if (p.size === 'P') {
    return (
      <section {...wattr(p)} className="c-card c-w sm" aria-label={`Água: ${copos} ${copos === 1 ? 'copo' : 'copos'} hoje`} style={{ gap: 8 }}>
        <div className="c-wh">
          <span className="c-lbl">Água</span>
        </div>
        <div className="c-row" style={{ gap: 4, flexWrap: 'wrap' }} aria-hidden="true">
          {Array.from({ length: Math.min(mostrar, 6) }, (_, i) => (
            <Copo key={i} cheio={i < copos} w={15} h={20} />
          ))}
        </div>
        <span className="c-sm">
          <b>{copos}</b> {copos === 1 ? 'copo' : 'copos'} hoje
        </span>
        <button type="button" className="c-btn sec sm in c-mta" style={{ ...quebra, paddingLeft: 6, paddingRight: 6, fontSize: 'calc(13px * var(--c-fs))' }} onClick={() => marcar(1)}>
          <Icon name="mais" size={16} />
          Marcar 1 copo
        </button>
      </section>
    )
  }
  const semana = Array.from({ length: 7 }, (_, i) => {
    const dia = addDias(segundaDe(db.clock), i)
    return { dia, n: db.health.copos[dia] ?? 0, futuro: dia > hoje, hoje: dia === hoje }
  })
  const max = Math.max(4, ...semana.map((d) => d.n))
  return (
    <section {...wattr(p)} className="c-card c-w" aria-label={`Água: ${copos} ${copos === 1 ? 'copo' : 'copos'} hoje`}>
      <div className="c-wh">
        <span className="c-lbl">Água · só você vê</span>
        {copos > 0 && (
          <button type="button" className="c-lk" onClick={() => update((d) => addWater(d, -1))} aria-label="Desmarcar 1 copo">
            Desmarcar 1
          </button>
        )}
      </div>
      <div className="c-row" style={{ gap: 6, flexWrap: 'wrap' }} aria-hidden="true">
        {Array.from({ length: mostrar }, (_, i) => (
          <Copo key={i} cheio={i < copos} />
        ))}
      </div>
      <div className="c-row c-sb" style={{ gap: 12 }}>
        <span className="c-col">
          <span className="c-d c-h2">
            {copos} {copos === 1 ? 'copo' : 'copos'} hoje
          </span>
          <span className="c-xs c-mute">Sem meta imposta. Água não vale XP.</span>
        </span>
        <button type="button" className="c-btn sec sm in" onClick={() => marcar(1)} style={quebra}>
          <Icon name="agua" size={18} color="var(--c-grp-t)" />
          Marcar 1 copo
        </button>
      </div>
      <div className="c-g7" role="img" aria-label={`Copos na semana: ${semana.map((d) => `${S.semanaAtual(db).find((x) => x.dia === d.dia)?.sigla ?? ''} ${d.n}`).join(', ')}`} style={{ alignItems: 'end', height: 56 }}>
        {semana.map((d) => (
          <div key={d.dia} className="c-col c-ctr" style={{ gap: 4, justifyContent: 'flex-end', height: '100%' }}>
            <i style={{ display: 'block', width: 10, borderRadius: 5, height: d.futuro ? 4 : Math.max(4, (d.n / max) * 38), background: d.futuro ? 'var(--c-card2)' : 'var(--c-grp)', opacity: d.hoje ? 1 : 0.75 }} />
            <span className={d.hoje ? 'c-xs c-bb' : 'c-xs c-mute'}>{d.hoje ? 'hoje' : S.semanaAtual(db).find((x) => x.dia === d.dia)?.letra}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

// ───────────────────────── Missões (só no Completo) ─────────────────────────
export function Missoes(p: WProps) {
  const { db, update } = useDB()
  const toast = useToast()
  const router = useRouter()
  const m = S.missoes(db)
  const total = m.prontas.length + m.abertas.length
  const resgatar = () => {
    const r = simular(db, (d) => claimMissions(d))
    if (!r.ok) return
    update((d) => {
      claimMissions(d)
    })
    const subiu = r.award.subiu && r.award.niveis.length > 0
    const nivel = r.award.niveis[r.award.niveis.length - 1]
    toast(
      <>
        <b>+{fmtNum(r.xp)} XP</b> de {r.missoes} {r.missoes === 1 ? 'missão' : 'missões'}
        {subiu ? ` · subiu pro nível ${nivel}` : ''}
      </>,
      subiu ? { action: { label: 'Ver', onClick: () => router.push(R.passeNivel(nivel)) } } : undefined,
    )
  }
  const barra = (
    <div className="c-row" style={{ gap: 3 }} aria-hidden="true">
      {Array.from({ length: Math.max(total, 1) }, (_, i) => (
        <i key={i} className={i < m.prontas.length ? 'c-sk a' : 'c-sk m'} style={{ flex: 1, height: 8, opacity: i < m.prontas.length ? 1 : 0.35 }} />
      ))}
    </div>
  )
  const botao = m.prontas.length ? (
    <button type="button" className="c-btn sec sm in" onClick={resgatar} style={p.size === 'P' ? { ...quebra, paddingLeft: 6, paddingRight: 6, fontSize: 'calc(13px * var(--c-fs))', width: '100%' } : quebra}>
      Resgatar tudo
    </button>
  ) : (
    <Link className="c-btn sec sm in" href={R.missoes}>
      Ver missões
    </Link>
  )
  if (p.size === 'P') {
    return (
      <section {...wattr(p)} className="c-card c-w sm" aria-label={`Missões: ${m.prontas.length} prontas, ${m.xpProntas} XP`} style={{ gap: 8 }}>
        <div className="c-row c-sb">
          <span className="c-lbl">Missões</span>
          {m.xpProntas > 0 && <span className="c-xs c-ta c-b">+{m.xpProntas}</span>}
        </div>
        <Link href={R.missoes} className="c-d c-h2" aria-label="Ver missões">
          {m.prontas.length} {m.prontas.length === 1 ? 'pronta' : 'prontas'}
        </Link>
        {barra}
        <div className="c-mta">{botao}</div>
      </section>
    )
  }
  return (
    <section {...wattr(p)} className="c-card c-w" aria-label="Missões">
      <div className="c-wh">
        <span className="c-lbl">Missões · {m.prontas.length} prontas</span>
        <Link className="c-lk" href={R.missoes}>
          Ver todas
        </Link>
      </div>
      {barra}
      {m.prontas.length ? (
        <div className="c-col" style={{ gap: 6 }}>
          {m.prontas.slice(0, 4).map((x) => (
            <div key={x.id} className="c-row c-sb" style={{ gap: 8 }}>
              <span className="c-row c-sm" style={{ gap: 8 }}>
                <span className="c-ck on" aria-hidden="true">
                  <Icon name="check" size={12} strokeWidth={3.2} />
                </span>
                {x.titulo}
              </span>
              <span className="c-xs c-ta c-b">+{x.xp}</span>
            </div>
          ))}
          {m.prontas.length > 4 && <span className="c-xs c-mute">e mais {m.prontas.length - 4}</span>}
        </div>
      ) : (
        <p className="c-sm c-mute">Nenhuma pronta agora. {m.abertas.length ? `${m.abertas.length} em andamento.` : ''}</p>
      )}
      <div className="c-row c-sb">
        <span className="c-sm">
          {m.xpProntas > 0 ? (
            <>
              <b className="c-ta">+{m.xpProntas} XP</b> pra resgatar
            </>
          ) : (
            <span className="c-mute">Missões não contam no teto do dia</span>
          )}
        </span>
        {botao}
      </div>
    </section>
  )
}

// ───────────────────────── Passos (só com a Saúde do celular) ─────────────────────────
export function Passos(p: WProps) {
  const { db } = useDB()
  const [ligar, setLigar] = useState(false)
  const sd = S.saudeHoje(db)
  if (!sd.permitido) {
    return (
      <section {...wattr(p)} className={`c-card c-w${p.size === 'P' ? ' sm' : ''}`} aria-label="Passos: precisa ligar a Saúde do celular" style={{ borderStyle: 'dashed', gap: 8 }}>
        <div className="c-wh">
          <span className="c-lbl">Passos</span>
        </div>
        <span className="c-sm c-mute">Precisa ligar a Saúde do celular. Só você vê.</span>
        <button type="button" className="c-lk c-mta" onClick={() => setLigar(true)}>
          <Icon name="cadeado-aberto" size={16} />
          Ligar a Saúde
        </button>
        <SaudeSheet open={ligar} onClose={() => setLigar(false)} />
      </section>
    )
  }
  const hoje = S.hoje(db)
  const semana = Array.from({ length: 7 }, (_, i) => {
    const dia = addDias(segundaDe(db.clock), i)
    return { dia, n: dia === hoje ? sd.passos : (db.health.passosSemana[dia] ?? 0), futuro: dia > hoje, hoje: dia === hoje, letra: S.semanaAtual(db)[i]?.letra ?? '' }
  })
  const max = Math.max(1000, ...semana.map((d) => d.n))
  if (p.size === 'P') {
    return (
      <Link {...wattr(p)} className="c-card c-w sm" href={R.evolucao} aria-label={`Passos hoje: ${fmtNum(sd.passos)}. Só você vê`} style={{ gap: 6 }}>
        <div className="c-wh">
          <span className="c-lbl">Passos</span>
        </div>
        <span className="c-num" style={{ fontSize: 'calc(36px * var(--c-dz) * var(--c-fs))' }}>
          {fmtNum(sd.passos)}
        </span>
        <span className="c-xs c-mute">hoje · {sd.minutos} min se mexendo</span>
        <span className="c-xs c-mute c-mta">Só você vê. Não vale XP.</span>
      </Link>
    )
  }
  return (
    <section {...wattr(p)} className="c-card c-w" aria-label="Passos">
      <div className="c-wh">
        <span className="c-lbl">Passos · só você vê</span>
        <Link className="c-lk" href={R.config}>
          Saúde
        </Link>
      </div>
      <div className="c-row c-sb" style={{ alignItems: 'flex-end' }}>
        <span className="c-col">
          <span className="c-num" style={{ fontSize: 'calc(40px * var(--c-dz) * var(--c-fs))' }}>
            {fmtNum(sd.passos)}
          </span>
          <span className="c-xs c-mute">passos hoje · {sd.minutos} min se mexendo</span>
        </span>
        <div className="c-g7" role="img" aria-label={`Passos na semana: ${semana.filter((d) => !d.futuro).map((d) => fmtNum(d.n)).join(', ')}`} style={{ width: 160, alignItems: 'end', height: 56 }}>
          {semana.map((d) => (
            <div key={d.dia} className="c-col c-ctr" style={{ gap: 4, justifyContent: 'flex-end', height: '100%' }}>
              <i style={{ display: 'block', width: 9, borderRadius: 4, height: d.futuro ? 4 : Math.max(4, (d.n / max) * 38), background: d.futuro ? 'var(--c-card2)' : 'var(--c-mute)', opacity: d.hoje ? 1 : 0.7 }} />
              <span className={d.hoje ? 'c-xs c-bb' : 'c-xs c-mute'}>{d.letra}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="c-xs c-mute">Os passos vêm da Saúde do celular e nunca viram XP.</p>
    </section>
  )
}

/** Folha "Ligar a Saúde do celular" (simulação: grava a permissão em settings). */
export function SaudeSheet({ open, onClose, onLigou }: { open: boolean; onClose: () => void; onLigou?: () => void }) {
  const { update } = useDB()
  const ligar = () => {
    update((d) => {
      d.settings.privacidade.saudeCelular = true
    })
    onLigou?.()
    onClose()
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Permissão"
      title="Ligar a Saúde do celular"
      footer={
        <div className="c-g2">
          <button type="button" className="c-btn sec" onClick={onClose}>
            Agora não
          </button>
          <button type="button" className="c-btn" onClick={ligar}>
            Ligar
          </button>
        </div>
      }
    >
      <div className="c-col" style={{ gap: 12 }}>
        <p>Com a Saúde ligada, o app lê os seus passos e os minutos em que você se mexeu.</p>
        <ul className="c-col c-sm" style={{ gap: 8, margin: 0, paddingLeft: 18 }}>
          <li>Só você vê. O grupo nunca vê seus passos.</li>
          <li>Passos não valem XP.</li>
          <li>Dá pra desligar quando quiser em Config.</li>
        </ul>
        <p className="c-xs c-mute">Nesta demonstração, ligar é simulado: nenhum dado sai do aparelho.</p>
        <Link className="c-lk" href={R.permissoes} onClick={onClose}>
          Ver todas as permissões
        </Link>
      </div>
    </Sheet>
  )
}
