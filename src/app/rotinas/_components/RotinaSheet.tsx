'use client'
// Detalhes de uma rotina (folha de baixo): responsável com registro verificado, fases, os treinos da
// semana, quem faz, avisos e a missão; "Começar essa rotina" (a atual fica pausada de onde parou,
// com Desfazer) ou "Fazer o 1º treino agora" no player de passos.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Sheet, useModoJogo, useToast } from '@/components'
import { useDB } from '@/lib/store'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { XP } from '@/lib/economy'
import { comecarRotina, etiquetaDa, fraseDa, linkPlayer, listaDias, horaBonita, pausadas, POS_FOTO_ROTINA, quemFazDa, retratoRotinas, treinoDa, voltarRetrato, xpDaMissao } from '../_lib/rotinas'
import { PoolArte, SeloVerificado } from './icones'
import { FotoPro } from '@/app/profissionais/_components/FotoPro'
import { gEu } from '@/lib/pessoa'

export function RotinaSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const router = useRouter()
  const { completo, leve } = useModoJogo()
  const r = id ? db.routines.find((x) => x.id === id) : undefined
  const minha = S.minhaRotina(db)
  const ehMinha = !!r && minha?.rotina.id === r.id
  const pausa = r ? pausadas(db)[r.id] : undefined
  const pro = r?.responsavel.profissionalId ? db.professionals.find((p) => p.id === r.responsavel.profissionalId) : undefined
  const semana = r ? (r.progresso?.semanaAtual ?? pausa?.progresso.semanaAtual ?? 1) : 1
  const treinosSemana = r ? r.treinos.filter((t) => t.semana === semana) : []
  const primeiro = r ? treinoDa(r) : null
  const q = r ? quemFazDa(db, r) : null

  const comecar = () => {
    if (!r) return
    const antes = retratoRotinas(db)
    const anterior = minha?.rotina
    update((d) => comecarRotina(d, r.id))
    onClose()
    toast(
      <>
        {pausa ? 'Voltou pra' : 'Começou'} <b>{r.titulo}</b>
        {anterior ? `. ${anterior.titulo} ficou pausada na semana ${minha!.semana}` : ''}
      </>,
      { undo: () => update((d) => voltarRetrato(d, antes)) },
    )
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <Sheet
      open={!!r}
      onClose={onClose}
      eyebrow={r ? `${r.resumo}${ehMinha ? ' · sua rotina' : ''}` : ''}
      title={r?.titulo ?? ''}
      footer={
        r ? (
          ehMinha ? (
            <Link className="c-btn" href={primeiro ? linkPlayer(r.id, primeiro.semana, primeiro.n) : R.rotinas} onClick={onClose}>
              Fazer o treino {primeiro?.n ?? 1} agora
            </Link>
          ) : (
            <div className="c-col" style={{ gap: 8 }}>
              <button type="button" className="c-btn" onClick={comecar}>
                {pausa ? `Voltar pra semana ${pausa.progresso.semanaAtual}` : 'Começar essa rotina'}
              </button>
              {primeiro && (
                <button
                  type="button"
                  className="c-btn sec in"
                  onClick={() => {
                    onClose()
                    router.push(linkPlayer(r.id, primeiro.semana, primeiro.n))
                  }}
                >
                  Experimentar o treino {primeiro.n}{` ${gEu(db, 'sozinho', 'sozinha')}`}
                </button>
              )}
            </div>
          )
        ) : null
      }
    >
      {r && (
        <>
          <div style={{ position: 'relative', height: 120, borderRadius: 'var(--c-r2)', overflow: 'hidden', flex: 'none', background: 'var(--c-card2)' }}>
            {r.categoria === 'natacao' ? (
              <PoolArte height={120} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: POS_FOTO_ROTINA[r.foto] ?? '50% 50%', display: 'block' }} />
            )}
            <span className="c-tag ov" style={{ position: 'absolute', top: 8, left: 8 }}>
              {etiquetaDa(r)}
            </span>
          </div>
          <p className="c-sm">{r.descricao}</p>
          {!ehMinha && <p className="c-xs c-mute" style={{ marginTop: -6 }}>{fraseDa(db, r)}</p>}

          {/* responsável com registro verificado (CREF) */}
          <div className="c-row" style={{ gap: 10, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)' }}>
            {pro && <FotoPro p={pro} lado={40} raio="50%" />}
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-xs c-mute">Responsável</span>
              <b className="c-sm">{r.responsavel.nome}</b>
              <span className="c-row c-xs" style={{ gap: 5 }}>
                <SeloVerificado size={14} fundo="var(--c-card2)" />
                <span>
                  <b>Registro verificado</b> · <span className="c-tn">{r.responsavel.cref}</span>
                </span>
              </span>
            </span>
            {pro && (
              <Link className="c-lk" href={R.profissional(pro.id)} onClick={onClose}>
                Perfil
              </Link>
            )}
          </div>

          {/* fases */}
          <div className="c-col" style={{ gap: 6 }}>
            <span className="c-lbl">Fases · {r.semanas} semanas</span>
            <ol className="c-col" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 4 }}>
              {r.fases.map((f, i) => {
                const agora = (ehMinha || pausa) && f.semanas.includes(semana)
                return (
                  <li key={f.nome} className="c-row c-sm" style={{ gap: 10 }}>
                    <span className="c-num" style={{ width: 24, height: 24, flex: 'none', borderRadius: '50%', border: '2px solid var(--c-line2)', background: agora ? 'var(--c-text)' : 'var(--c-card2)', color: agora ? 'var(--c-card)' : 'var(--c-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'calc(13px * var(--c-fs))' }}>
                      {i + 1}
                    </span>
                    <span className="c-f1">
                      <b>{f.nome}</b> <span className="c-mute">· {f.semanas.length > 1 ? `semanas ${f.semanas[0]} a ${f.semanas[f.semanas.length - 1]}` : `semana ${f.semanas[0]}`}</span>
                    </span>
                    {agora && <span className="c-tag g">{ehMinha ? 'você tá aqui' : 'pausada aqui'}</span>}
                  </li>
                )
              })}
            </ol>
          </div>

          {/* os treinos da semana */}
          {treinosSemana.length > 0 && (
            <div className="c-col" style={{ gap: 6 }}>
              <span className="c-lbl">
                Treinos da semana {semana} · {r.vezesSemana}x
              </span>
              <div className="c-list" style={{ boxShadow: 'none' }}>
                {treinosSemana.map((t) => (
                  <Link key={t.n} className="c-li" href={linkPlayer(r.id, t.semana, t.n)} onClick={onClose} style={{ minHeight: 48 }}>
                    <span className="c-col c-f1" style={{ gap: 1 }}>
                      <b className="c-sm">Treino {t.n}</b>
                      <span className="c-xs c-mute">{t.titulo}</span>
                    </span>
                    <span className="c-xs c-mute c-tn">{t.totalMin} min</span>
                    <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <p className="c-xs c-mute">
            Sugerido: {listaDias(r.diasSugeridos)}, {horaBonita(r.horaSugerida)}. Dá pra trocar os dias no Seu plano.
          </p>

          {q && q.pessoas.length > 0 && (
            <div className="c-row c-sm" style={{ gap: 8 }}>
              <span className="c-stk">
                {q.pessoas.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.id} className="c-av s" src={p.foto} alt="" />
                ))}
              </span>
              <span>{r.quemFaz.length > 1 ? `${q.texto} fazem essa` : q.texto}</span>
            </div>
          )}

          {r.missao && (completo || leve) && (
            <p className="c-row c-sm" style={{ gap: 8, alignItems: 'flex-start' }}>
              <span className="c-tag a" style={{ flex: 'none' }}>
                {completo && xpDaMissao(r) ? `Missão +${xpDaMissao(r)} XP` : 'Missão'}
              </span>
              <span className="c-f1">{completo ? r.missao : r.missao.replace(/\s*\(\+\d+ XP\)/, '')}</span>
            </p>
          )}

          {r.emCasa && (completo || leve) && <p className="c-xs c-mute">Treino em casa vale 1 por semana{completo ? ` (+${XP.emCasa} XP)` : ''} e fica fora da meta do grupo.</p>}

          {r.aviso && (
            <p className="c-row" role="note" style={{ gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-card2)', boxShadow: 'inset 3px 0 0 var(--c-text)' }}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 1, flex: 'none' }}>
                <path d="M12 3.5L2.5 20h19z" />
                <path d="M12 10v4.5M12 17.4v.1" />
              </svg>
              <span className="c-sm c-b c-f1">{r.aviso}</span>
            </p>
          )}
          <p className="c-xs c-mute">Sentiu dor ou mal-estar, pare e procure um profissional.</p>
        </>
      )}
    </Sheet>
  )
}
