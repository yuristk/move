'use client'
// Fim do ritual (ou nada pra abrir): o que você abriu agora, o que ficou guardado com você
// (turbos e escudos), o que espera retirada e o próximo prêmio grátis. Honesto, sem Premium.
import Link from 'next/link'
import { Screen, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { activateTurbo, fmtNum, horaCurta, treinosParaXP } from '@/lib/economy'
import type { Reward, RewardItem } from '@/lib/types'
import { ArteMini, IconeLinha, SvgRaio } from '@/app/premium/_components/arte'
import { diaSemanaCurto, faltamTreinosTxt, nomePremio, proximoDobro, simular, turboRodando } from '@/app/premium/_lib/premio'

const chev = (
  <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)

const estadoTexto: Record<string, string> = {
  retirar: 'Pronto pra retirar',
  escolher: 'Falta escolher a turma',
  cupom: 'Turma escolhida · cupom pronto',
  ativar: 'Falta ativar',
}

export function Restante({ abertos }: { abertos: { chave: string; r: Reward; item: RewardItem | null; nome: string; msg: string | null }[] }) {
  const { db, update } = useDB()
  const modo = useModoJogo()
  const toast = useToast()
  const rodando = turboRodando(db)
  const turbos = db.inventory.turbos.filter((t) => t.estado === 'guardado' && !t.origem.startsWith('estrela-'))
  const presentes = db.inventory.turbos.filter((t) => t.estado === 'guardado' && t.origem.startsWith('estrela-'))
  const escudos = db.inventory.escudos.filter((e) => e.estado === 'guardado')
  const esperando = S.esperandoPorVoce(db)
  const prox = S.nextFreePrize(db)
  const dobro = proximoDobro(db)
  const abriu = abertos.length

  const ativar = (id: string) => {
    const res = simular(db, (d) => activateTurbo(d, id))
    update((d) => {
      activateTurbo(d, id)
    })
    toast(res.ok ? (res.evento ? 'Turbo ligado. Hoje já é dobro: o máximo continua o dobro.' : 'Turbo ligado por 24 h') : res.motivo)
  }

  return (
    <Screen nav={false} padTop={28}>
      <div className="c-row c-sb" style={{ gap: 12 }}>
        <span className="c-lbl">Passe da temporada</span>
        <Link className="c-icobtn sm" href={R.passe} aria-label="Fechar e voltar pro Passe">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </div>

      <section className="c-col c-ctr" aria-labelledby="resto-t" style={{ gap: 6 }}>
        <span aria-hidden="true" className={abriu ? 'c-lico a' : 'c-lico'} style={{ width: 72, height: 72 }}>
          {abriu ? (
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
          ) : (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="8" width="18" height="5" rx="1" />
              <path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z" />
            </svg>
          )}
        </span>
        <h1 id="resto-t" className="c-d c-x" style={{ textAlign: 'center' }}>
          {abriu ? 'Tudo aberto' : 'Nada pra abrir agora'}
        </h1>
        <p className="c-sm c-mute" style={{ textAlign: 'center' }}>
          {abriu
            ? `Você abriu ${abriu} ${abriu > 1 ? 'prêmios' : 'prêmio'} agora. O que não usou fica guardado.`
            : 'Quando você chegar num nível novo, o prêmio aparece aqui, pronto pra abrir.'}
        </p>
      </section>

      {abriu > 0 && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Abriu agora</h2>
          </div>
          <div className="c-list">
            {abertos.map((a) => (
              <div key={a.chave} className="c-li" style={{ cursor: 'default' }}>
                {a.r.itens.length > 1 && a.item ? (
                  <span className="c-lico a" aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 10 }}>
                    {a.item.tipo === 'turbo' ? <SvgRaio size={18} /> : <IconeLinha nome="medalha" size={20} />}
                  </span>
                ) : (
                  <ArteMini db={db} r={a.r} estreito />
                )}
                <span className="c-col c-f1">
                  <b className="c-b">{a.nome}</b>
                  <span className="c-xs c-mute">{a.msg ?? 'Guardado no Passe'}</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {(turbos.length > 0 || rodando || presentes.length > 0 || escudos.length > 0) && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Guardado com você</h2>
          </div>
          <div className="c-list">
            {rodando && (
              <div className="c-li" style={{ cursor: 'default' }}>
                <span className="c-lico a">
                  <SvgRaio size={18} />
                </span>
                <span className="c-col c-f1">
                  <b className="c-b">Turbo rodando</b>
                  <span className="c-xs c-mute">
                    Até {diaSemanaCurto(rodando)}, {horaCurta(rodando)}: treino e junto em dobro
                  </span>
                </span>
              </div>
            )}
            {turbos.map((t) => (
              <div key={t.id} className="c-li" style={{ cursor: 'default' }}>
                <span className="c-lico a">
                  <SvgRaio size={18} />
                </span>
                <span className="c-col c-f1">
                  <b className="c-b">Turbo 24 h guardado</b>
                  <span className="c-xs c-mute">{rodando ? 'Liga quando o outro acabar' : dobro && !dobro.hoje ? `Não soma com o dobro de ${dobro.texto}` : 'Dobra treino e junto por 24 h'}</span>
                </span>
                <button type="button" className="c-btn sec sm in" disabled={!!rodando} onClick={() => ativar(t.id)} aria-label="Ativar o Turbo 24 h agora">
                  Ativar
                </button>
              </div>
            ))}
            {presentes.length > 0 && (
              <Link className="c-li" href={R.passe}>
                <span className="c-lico f">
                  <SvgRaio size={18} />
                </span>
                <span className="c-col c-f1">
                  <b className="c-b">
                    {presentes.length} Turbo{presentes.length > 1 ? 's' : ''} de presente
                  </b>
                  <span className="c-xs c-mute">Pra dar a alguém do grupo, no Passe</span>
                </span>
                {chev}
              </Link>
            )}
            {escudos.length > 0 && (
              <div className="c-li" style={{ cursor: 'default' }}>
                <span className="c-lico">
                  <IconeLinha nome="escudo" size={20} />
                </span>
                <span className="c-col c-f1">
                  <b className="c-b">
                    {escudos.length} escudo{escudos.length > 1 ? 's' : ''} guardado{escudos.length > 1 ? 's' : ''}
                  </b>
                  <span className="c-xs c-mute">Seguram a sua parte da sequência numa semana difícil</span>
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {esperando.length > 0 && (
        <>
          <div className="c-sec">
            <h2 className="c-st">Esperando por você</h2>
            <span className="c-xs c-mute">prêmios de verdade</span>
          </div>
          <div className="c-list">
            {esperando.map((r) => (
              <Link key={r.id} className="c-li" href={R.resgate(r.id)}>
                <ArteMini db={db} r={r} />
                <span className="c-col c-f1">
                  <b className="c-b">{nomePremio(db, r)}</b>
                  <span className="c-xs c-mute">{r.estado === 'retirar' && r.retirarAPartirDe && r.retirarAPartirDe > db.clock ? `Retira a partir de ${diaSemanaCurto(r.retirarAPartirDe)}` : estadoTexto[r.estado]}</span>
                </span>
                {chev}
              </Link>
            ))}
          </div>
        </>
      )}

      {prox && (
        <Link className="c-card" href={R.passeNivel(prox.nivel)} aria-label={`Próximo prêmio grátis: ${prox.nome}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: '10px 12px', textDecoration: 'none', color: 'inherit' }}>
          {prox.reward ? <ArteMini db={db} r={prox.reward} estreito /> : null}
          <span className="c-col c-f1" style={{ gap: 1 }}>
            <span className="c-lbl">{modo.completo ? `Nível ${prox.nivel} · ` : ''}Próximo grátis</span>
            <b className="c-sm">{prox.reward ? nomePremio(db, prox.reward) : prox.nome}</b>
            <span className="c-xs c-mute c-tn">{modo.completo ? `faltam ${fmtNum(prox.faltam)} XP` : faltamTreinosTxt(treinosParaXP(db, prox.faltam))}</span>
          </span>
          {chev}
        </Link>
      )}

      <div className="c-col c-mta" style={{ gap: 8 }}>
        <Link className="c-btn" href={R.passe}>
          Ver o Passe
        </Link>
      </div>
    </Screen>
  )
}
