'use client'
// Folhas do Premium: regulamento da T1, como cancelar, cancelar o Premium (simulação) e a "loja" simulada.
import { Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { NOMES_PLANO, PRECOS, cancelPremium, fmtReais, temPremium } from '@/lib/economy'
import { dataCurta, diaSemanaCurto } from '../_lib/premio'

/** Regulamento da temporada: tabela de XP publicada, regras dos prêmios, físicos, Premium e dados. */
export function RegulamentoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const t = db.seasons.find((s) => s.id === db.meta.temporadaAtual) ?? db.seasons[0]
  const regras = db.xpRules.filter((r) => r.xp > 0 || ['largada', 'turbo', 'evento'].includes(r.id))
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={`Temporada ${t.numero} · ${t.nome} · versão 1`}
      title="Regulamento da T1"
      footer={
        <button type="button" className="c-btn sec" onClick={onClose}>
          Fechar
        </button>
      }
    >
      <p className="c-xs c-mute">
        Publicado antes do 1º dia. De {dataCurta(db, t.inicio)} a {dataCurta(db, t.fim)}, 50 níveis. No meio da temporada, as regras só mudam a seu favor.
      </p>
      <section className="c-col" style={{ gap: 6 }}>
        <h3 className="c-sm c-bb">1. XP: igual pra todo mundo</h3>
        <p className="c-xs">Quem paga e quem não paga ganha o mesmo XP. Nunca por km ou ritmo. Teto de 350 por dia (encontro, semana, desafio e missões ficam fora).</p>
        <div className="c-list" style={{ padding: '2px 12px' }}>
          {regras.map((r) => (
            <div key={r.id} className="c-li" style={{ minHeight: 0, padding: '7px 0', cursor: 'default', alignItems: 'flex-start' }}>
              <span className="c-col c-f1" style={{ gap: 1 }}>
                <b className="c-xs">{r.acao}</b>
                <span className="c-xs c-mute">{r.limite}</span>
              </span>
              <b className="c-xs c-tn" style={{ flex: 'none' }}>
                {r.xp > 0 ? `+${r.xp}` : 'dobro'}
              </b>
            </div>
          ))}
        </div>
      </section>
      <section className="c-col" style={{ gap: 6 }}>
        <h3 className="c-sm c-bb">2. Prêmios: todo mundo que chega no nível ganha</h3>
        <p className="c-xs">Programa de fidelidade: tabela fixa, sem sorteio, sem caixa surpresa, sem &ldquo;primeiros N&rdquo; e sem &ldquo;enquanto durar o estoque&rdquo;. Figurinhas saem por critério conhecido.</p>
      </section>
      <section className="c-col" style={{ gap: 6 }}>
        <h3 className="c-sm c-bb">3. Prêmios físicos</h3>
        <p className="c-xs">Pulseira, boné e camisa têm trava de treinos validados fora de casa (6, 10 e 24). Retirada com documento com foto, só pra maiores de 18, num encontro TB3 ou num ponto parceiro da Baixada. Nada vai pelo correio. Dá pra autorizar outra pessoa. Vale e cupom valem 12 meses.</p>
      </section>
      <section className="c-col" style={{ gap: 6 }}>
        <h3 className="c-sm c-bb">4. Premium</h3>
        <p className="c-xs">
          Passe da Temporada {fmtReais(PRECOS.passe)} (pagamento único, não renova), Anual {fmtReais(PRECOS.anual)} (renova por ano, com aviso 30 dias antes) e Digital {fmtReais(PRECOS.digital)} por mês (só os digitais). O Premium não vende XP, nível, turbo, escudo nem missão. Os físicos do Premium saem a partir do 8º dia, depois dos 7 dias de arrependimento pela loja. Se a loja estornar, o Premium sai e o que não foi retirado volta.
        </p>
      </section>
      <section className="c-col" style={{ gap: 6 }}>
        <h3 className="c-sm c-bb">5. Seus dados</h3>
        <p className="c-xs">Na retirada e na aula aparecem só o seu nome e o código. Professores e parceiros não veem treinos, XP nem dados de saúde. Contestar um treino: resposta em até 5 dias.</p>
      </section>
    </Sheet>
  )
}

/** Como cancelar: o Passe não renova; o Anual e o Digital cancelam na loja. Pedido à TB3 com protocolo. */
export function ComoCancelarSheet({ open, onClose, onCancelar }: { open: boolean; onClose: () => void; onCancelar?: () => void }) {
  const { db } = useDB()
  const p = temPremium(db)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Premium"
      title="Como cancelar"
      footer={
        <>
          {p && onCancelar && (
            <button type="button" className="c-btn sec" onClick={onCancelar}>
              Cancelar Premium (simulação)
            </button>
          )}
          <button type="button" className="c-btn sec" onClick={onClose}>
            Fechar
          </button>
        </>
      }
    >
      <ol className="c-col" style={{ gap: 10, margin: 0, paddingLeft: 18 }}>
        <li className="c-sm">
          <b>Passe da Temporada:</b> é pagamento único e não renova. Não tem nada pra cancelar: ele acaba sozinho no fim da temporada.
        </li>
        <li className="c-sm">
          <b>Desistir em 7 dias:</b> peça o reembolso na loja do celular (iPhone: Ajustes, seu nome, Assinaturas · Android: Play Store, Pagamentos e assinaturas). O Premium sai e o que você não retirou volta.
        </li>
        <li className="c-sm">
          <b>Anual e Digital:</b> cancele na loja, no mesmo lugar. Vale até o fim do período já pago e não cobra de novo.
        </li>
        <li className="c-sm">
          <b>Pelo app:</b> mande o pedido em Ajustes, Ajuda. Você recebe um protocolo e a resposta em até 5 dias.
        </li>
      </ol>
      {p && (
        <p className="c-xs c-mute">
          Seu plano: {p.nome}, {p.renova ? `renova em ${dataCurta(db, p.valeAte)}` : `vale até ${diaSemanaCurto(p.valeAte)} e não renova`}.
        </p>
      )}
    </Sheet>
  )
}

/** Confirma o cancelamento simulado (estorno): o Premium sai e o que não foi retirado volta a "Alcançado". */
export function CancelarPremiumSheet({ open, onClose, onFeito }: { open: boolean; onClose: () => void; onFeito?: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const p = temPremium(db)
  if (!p) return null
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Simulação: nenhuma cobrança"
      title="Cancelar o Premium?"
      footer={
        <>
          <button
            type="button"
            className="c-btn sec"
            onClick={() => {
              update((d) => {
                cancelPremium(d, 'estornada')
              })
              toast('Premium cancelado. Seu XP e seu nível continuam iguais.')
              onClose()
              onFeito?.()
            }}
          >
            Cancelar Premium (simulação)
          </button>
          <button type="button" className="c-btn sec" onClick={onClose}>
            Manter o Premium
          </button>
        </>
      }
    >
      <p className="c-sm">
        Aqui é como o estorno pela loja: o {p.nome} sai na hora. Os prêmios Premium que você ainda não retirou voltam pra &ldquo;Alcançado&rdquo;, e você pode comprar de novo quando quiser.
      </p>
      <p className="c-sm">
        <b>Seu XP, seu nível e tudo da faixa grátis não mudam.</b>
      </p>
      <p className="c-xs c-mute">Na loja de verdade: o Passe não renova, e a desistência em 7 dias é pedida na própria loja.</p>
    </Sheet>
  )
}

/** A folha da loja do celular, simulada: confirma preço, período e renovação. Nenhuma cobrança. */
export function LojaSheet({ open, onClose, plano, onConfirmar }: { open: boolean; onClose: () => void; plano: 'passe' | 'anual' | 'digital'; onConfirmar: () => void }) {
  const { db } = useDB()
  const t = db.seasons.find((s) => s.status === 'ativa') ?? db.seasons[0]
  const nome = plano === 'passe' ? `Passe da Temporada ${t.numero} · ${t.nome}` : `Premium ${NOMES_PLANO[plano].replace('Premium ', '')}`
  const periodo = plano === 'passe' ? `Pagamento único · vale até ${dataCurta(db, t.fim)} · não renova` : plano === 'anual' ? 'Por ano · renova com aviso 30 dias antes' : 'Por mês · renova todo mês'
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Loja do celular"
      title="Confirmar compra"
      footer={
        <>
          <button type="button" className="c-btn" onClick={onConfirmar}>
            Confirmar (simulação)
          </button>
          <button type="button" className="c-btn sec" onClick={onClose}>
            Cancelar
          </button>
        </>
      }
    >
      <p className="c-row c-sm c-b" role="note" style={{ gap: 10, padding: '10px 12px', borderRadius: 'var(--c-r2)', background: 'var(--c-sel-soft)', color: 'var(--c-sel-t)' }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16.5v.1" />
        </svg>
        Simulação: nenhuma cobrança. Nada sai do seu cartão.
      </p>
      <div className="c-list">
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-col c-f1">
            <b className="c-b">{nome}</b>
            <span className="c-xs c-mute">TB3 Move Junto</span>
          </span>
        </div>
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-col c-f1">
            <span className="c-xs c-mute">Preço total</span>
            <b className="c-num" style={{ fontSize: 'calc(28px * var(--c-dz) * var(--c-fs))' }}>
              {fmtReais(PRECOS[plano])}
            </b>
          </span>
        </div>
        <div className="c-li" style={{ cursor: 'default' }}>
          <span className="c-col c-f1">
            <span className="c-xs c-mute">Período e renovação</span>
            <b className="c-sm">{periodo}</b>
          </span>
        </div>
      </div>
      <p className="c-xs c-mute">Só pra maiores de 18. Na loja de verdade, ela pede sua senha ou o seu rosto antes de cobrar.</p>
    </Sheet>
  )
}
