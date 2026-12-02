'use client'
// Folhas (Sheets) do Perfil: um treino, a meta da semana, o álbum inteiro, chamar amigo e compartilhar o perfil.
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Avatar, AvatarStack, QR, Sheet, useModoJogo } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { XP, fmtKm, fmtRitmo, horaCurta, setWeeklyGoal } from '@/lib/economy'
import type { Activity } from '@/lib/types'
import { Figurinha } from './Figurinha'
import { KM_MI, NOME_MODALIDADE, compartilhar, diaCurto, juntar, ritmoNa, tempoTreino, tituloTreino, unidadeDe, vitrineDe } from '../_lib/perfil'
import { nomesNutris } from '@/lib/pessoa'

const Seta = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
)

// ───────────────────────────── um treino ─────────────────────────────
export function TreinoSheet({ a, onClose }: { a: Activity | null; onClose: () => void }) {
  const { db } = useDB()
  const { xp } = useModoJogo()
  const t = a ? S.treino(db, a.id) : null
  const un = unidadeDe(db)
  const com = t ? t.com.map((p) => p.nome) : []
  return (
    <Sheet
      open={!!a}
      onClose={onClose}
      eyebrow={t ? `${diaCurto(t.inicio)} · ${horaCurta(t.inicio)}` : ''}
      title={t ? tituloTreino(t, un) : ''}
      footer={
        <div className="c-g2" style={{ gap: 8 }}>
          <Link className="c-btn sec in" href={R.evolucao}>
            Sua evolução
          </Link>
          <Link className="c-btn sec in" href={R.atividades}>
            Ver no histórico
          </Link>
        </div>
      }
    >
      {t ? (
        <div className="c-col" style={{ gap: 12 }}>
          <div className="c-row" style={{ gap: 12 }}>
            {t.com.length ? <AvatarStack people={t.com} size="s" ring="grupo" label={`Com ${juntar(com)}`} /> : null}
            <span className="c-sm">
              {t.emGrupo ? (
                <>
                  Junto com <b>{juntar(com)}</b>
                  {t.grupo ? <span className="c-mute"> · {t.grupo.nome}</span> : null}
                </>
              ) : (
                <>Sozinho{t.localTexto ? <span className="c-mute"> · {t.localTexto}</span> : null}</>
              )}
            </span>
          </div>
          <div className="c-g3" style={{ gap: 8 }}>
            <div className="c-card" style={{ padding: 10, gap: 2 }}>
              <span className="c-num" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>{tempoTreino(t)}</span>
              <span className="c-xs c-mute">{t.tempoSeg ? 'tempo' : 'duração'}</span>
            </div>
            <div className="c-card" style={{ padding: 10, gap: 2 }}>
              <span className="c-num" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>{t.km ? fmtKm(un === 'mi' ? t.km / KM_MI : t.km) : t.metros ? t.metros : t.duracaoMin}</span>
              <span className="c-xs c-mute">{t.km ? un : t.metros ? 'metros' : 'minutos'}</span>
            </div>
            <div className="c-card" style={{ padding: 10, gap: 2 }}>
              <span className="c-num" style={{ fontSize: 'calc(24px * var(--c-dz) * var(--c-fs))' }}>{t.ritmo ? fmtRitmo(ritmoNa(t.ritmo, un)) : t.voltas ?? t.duracaoMin}</span>
              <span className="c-xs c-mute">{t.ritmo ? `min/${un}` : t.voltas ? 'voltas' : 'min no total'}</span>
            </div>
          </div>
          <p className="c-xs c-mute">Ritmo é só seu: no grupo não tem ranking de velocidade.</p>
          <div className="c-list">
            <div className="c-li" style={{ minHeight: 48 }}>
              <span className="c-col c-f1" style={{ gap: 2 }}>
                <span className="c-sm c-b">{NOME_MODALIDADE[t.modalidade]}{t.titulo ? ` · ${t.titulo}` : ''}</span>
                <span className="c-xs c-mute">{t.localTexto || 'Sem lugar marcado'}</span>
              </span>
              {t.validado ? <span className="c-tag sel">Validado</span> : <span className="c-tag">Não validou</span>}
            </div>
            {!t.validado && t.motivo ? (
              <p className="c-xs c-mute" style={{ padding: '8px 0' }}>
                {t.motivo}
              </p>
            ) : null}
            {xp && t.xp ? (
              <div className="c-li" style={{ minHeight: 44 }}>
                <span className="c-sm c-f1">O que rendeu</span>
                <span className="c-sm c-b c-ta">+{t.xp} XP</span>
              </div>
            ) : null}
            {t.nota ? (
              <div className="c-li" style={{ minHeight: 44 }}>
                <span className="c-sm c-f1">
                  <span className="c-mute">Sua anotação: </span>
                  {t.nota}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}

// ───────────────────────────── meta da semana ─────────────────────────────
export function MetaSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const { xp } = useModoJogo()
  const atual = db.settings.metaSemana
  const valor = db.settings.metaSemanaProxima ?? atual
  // o Desfazer fica dentro da folha (o aviso solto ficaria por baixo dela): guarda a meta de antes desta abertura
  const [antes, setAntes] = useState<number | null | undefined>(undefined)
  useEffect(() => {
    if (open) setAntes(undefined)
  }, [open])
  const muda = (n: number) => {
    if (antes === undefined) setAntes(db.settings.metaSemanaProxima)
    update((d) => {
      setWeeklyGoal(d, n)
    })
  }
  const desfazer = () => {
    const volta = antes ?? atual
    update((d) => {
      setWeeklyGoal(d, volta)
    })
    setAntes(undefined)
  }
  const mudou = antes !== undefined && (antes ?? atual) !== valor
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Sua semana" title="Mudar a meta" footer={<Link className="c-btn sec in" href={R.config}>Mais ajustes do jogo</Link>}>
      <div className="c-col" style={{ gap: 12 }}>
        <div className="c-row" style={{ gap: 12 }}>
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">Meta da semana: {valor} dias</span>
            <span className="c-xs c-mute">
              {xp ? (
                <>
                  Bater conta pro desafio do grupo, que vale <b className="c-ta">{`+${XP.desafio} XP`}</b>.{' '}
                </>
              ) : null}
              Mudou? Vale a partir da próxima segunda.
            </span>
          </span>
          <div className="c-row" role="group" aria-label={`Meta da semana: ${valor} dias, mínimo 2`} style={{ gap: 4, flex: 'none' }}>
            <button type="button" className="c-icobtn sm" aria-label={`Diminuir a meta pra ${valor - 1} dias`} disabled={valor <= 2} onClick={() => muda(valor - 1)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M5 12h14" />
              </svg>
            </button>
            <b className="c-num" aria-live="polite" style={{ minWidth: 28, textAlign: 'center', fontSize: 'calc(30px * var(--c-dz) * var(--c-fs))' }}>
              {valor}
            </b>
            <button type="button" className="c-icobtn sm" aria-label={`Aumentar a meta pra ${valor + 1} dias`} disabled={valor >= 7} onClick={() => muda(valor + 1)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M5 12h14M12 5v14" />
              </svg>
            </button>
          </div>
        </div>
        <div className="c-row" role="status" style={{ gap: 8, minHeight: 44, paddingTop: 6, borderTop: 'var(--c-bw) solid var(--c-div)' }}>
          <p className="c-xs c-mute c-f1">
            {db.settings.metaSemanaProxima ? (
              <>
                Esta semana continua com <b style={{ color: 'var(--c-text)' }}>{atual} dias</b>. A nova meta, <b style={{ color: 'var(--c-text)' }}>{valor} dias</b>, vale na segunda.
              </>
            ) : mudou ? (
              <>
                Meta de volta a <b style={{ color: 'var(--c-text)' }}>{atual} dias</b>.
              </>
            ) : (
              'Mínimo de 2 dias. Dá pra mudar quando quiser, sem perder nada.'
            )}
          </p>
          {mudou ? (
            <button type="button" className="c-lk" onClick={desfazer} aria-label={`Desfazer: voltar a meta pra ${antes ?? atual} dias`}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 14L4 9l5-5" />
                <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
              </svg>
              Desfazer
            </button>
          ) : null}
        </div>
      </div>
    </Sheet>
  )
}

// ───────────────────────────── álbum inteiro ─────────────────────────────
export function AlbumSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const al = S.album(db)
  const nivel = S.passe(db).nivel
  const { xp } = useModoJogo()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Temporada 1 · Largada"
      title={`Álbum da temporada · ${al.ganhas}/${al.total}`}
      footer={
        <Link className="c-btn sec in" href={R.passe}>
          Ver no passe
        </Link>
      }
    >
      <div className="c-g4" style={{ gap: '12px 8px', alignItems: 'start' }}>
        {al.lista.map((s) => {
          const estado = s.tenho ? 'ganha' : s.nivel === (al.proxima?.nivel ?? -1) ? 'logo' : 'trava'
          const sub = s.tenho ? (xp ? `ganhou no ${s.nivel}` : 'ganha') : xp ? `${s.raro ? 'rara · ' : ''}sai no ${s.nivel}` : s.raro ? 'rara · vem no passe' : 'vem no passe'
          return (
            <div key={s.id} className="c-col c-ctr" style={{ gap: 5, textAlign: 'center' }}>
              <Figurinha s={s} estado={estado} lado={58} etiqueta={String(s.numero)} label={`Figurinha ${s.numero}, ${s.nome}, ${s.tenho ? 'ganha' : `ainda não ganha: sai no nível ${s.nivel}`}`} />
              <span className="c-xs c-b" style={{ lineHeight: 1.2 }}>
                {s.nome}
              </span>
              <span className="c-xs c-mute" style={{ marginTop: -3 }}>
                {sub}
              </span>
            </div>
          )
        })}
      </div>
      <p className="c-xs c-mute" style={{ marginTop: 12 }}>
        {al.ganhas === al.total ? (
          <>Álbum completo. A moldura <b style={{ color: 'var(--c-text)' }}>Álbum completo</b> é sua.</>
        ) : xp ? (
          <>
            Você está no nível {nivel}. Faltam {al.total - al.ganhas}: saem nos níveis <b style={{ color: 'var(--c-text)' }}>{juntar(al.faltamNiveis.map(String))}</b> do passe.
          </>
        ) : (
          <>Faltam {al.total - al.ganhas}. Elas vêm no passe, treinando com a galera.</>
        )}
      </p>
    </Sheet>
  )
}

// ───────────────────────────── chamar amigo ─────────────────────────────
export function ConvidarSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const { xp } = useModoJogo()
  const me = S.me(db)
  const g = S.grupoPrincipal(db)
  const [origem, setOrigem] = useState('')
  useEffect(() => setOrigem(window.location.origin), [])
  // o retorno fica dentro da folha (o aviso solto ficaria por baixo dela)
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    if (open) setAviso('')
  }, [open])
  const url = `${origem}${R.boas}?convite=${encodeURIComponent(me.id)}${g ? `&grupo=${encodeURIComponent(g.id)}` : ''}`
  const texto = g ? `Bora treinar junto? Entra no ${g.nome} comigo no TB3 Move Junto.` : 'Bora treinar junto? Baixa o TB3 Move Junto e treina comigo.'
  const usados = db.xpEvents.filter((e) => e.personId === db.meId && e.tipo === 'convite').length
  const limite = parseInt(db.xpRules.find((x) => x.id === 'convite')?.limite ?? '', 10) || 3
  const restam = Math.max(0, limite - usados)
  async function onShare() {
    const r = await compartilhar({ title: 'Convite TB3 Move Junto', text: texto, url })
    if (r === 'copy') setAviso('Link copiado. É só colar na conversa.')
    else if (r === 'fail') setAviso('Não deu pra compartilhar daqui. Mostra o QR pra pessoa.')
  }
  async function onCopy() {
    try {
      await navigator.clipboard.writeText(url)
      setAviso('Link do convite copiado')
    } catch {
      setAviso('Não deu pra copiar. Mostra o QR pra pessoa.')
    }
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={g ? g.nome : 'Convite'}
      title="Chamar amigo"
      footer={
        <>
          {aviso ? (
            <p className="c-xs c-b" role="status" style={{ textAlign: 'center' }}>
              {aviso}
            </p>
          ) : null}
          <div className="c-g2" style={{ gap: 8 }}>
            <button type="button" className="c-btn sec in" onClick={onCopy}>
              Copiar link
            </button>
            <button type="button" className="c-btn in" onClick={onShare}>
              Compartilhar
            </button>
          </div>
        </>
      }
    >
      <div className="c-col" style={{ gap: 12 }}>
        <p className="c-sm">
          Manda o link ou mostra o QR. Quem chega entra {g ? <>no <b>{g.nome}</b></> : 'no app'} e treina com você. Só maiores de 18.
        </p>
        <div className="c-row c-ctr">{origem ? <QR value={url} size={184} label="QR do convite pro TB3 Move Junto" /> : <span style={{ width: 184, height: 184 }} />}</div>
        {xp ? (
          <p className="c-xs c-mute">
            Quando a pessoa fizer o 1º treino validado, você ganha <b className="c-ta">{`+${XP.convite} XP`}</b>
            {` e ela, +${XP.contaNova}. Vale ${limite} por temporada (${restam} ${restam === 1 ? 'restante' : 'restantes'}). Convidar nunca é obrigatório.`}
          </p>
        ) : (
          <p className="c-xs c-mute">Convidar nunca é obrigatório. Treinar junto é que é bom.</p>
        )}
        {g ? (
          <Link className="c-lk" href={R.grupo(g.id)} style={{ alignSelf: 'flex-start' }}>
            Ver o {g.nome}
            <Seta />
          </Link>
        ) : null}
      </div>
    </Sheet>
  )
}

// ───────────────────────────── compartilhar o perfil ─────────────────────────────
export function CompartilharPerfilSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const me = S.me(db)
  const [origem, setOrigem] = useState('')
  useEffect(() => setOrigem(window.location.origin), [])
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    if (open) setAviso('')
  }, [open])
  const url = `${origem}${R.perfil}?de=${encodeURIComponent(me.id)}`
  const v = vitrineDe(db)
  const ultimo = S.ultimoTreino(db)
  const privado = me.quemVeVitrine === 'eu'
  async function onShare() {
    const r = await compartilhar({ title: `${me.nome} no TB3 Move Junto`, text: `${me.nome} treina junto no TB3 Move Junto. ${v.numeros.map((n) => `${n.valor} ${n.label}`).join(' · ')}.`, url })
    if (r === 'copy') setAviso('Link do perfil copiado')
    else if (r === 'fail') setAviso('Não deu pra compartilhar daqui')
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Compartilhar"
      title="Seu perfil"
      footer={
        <>
          {aviso ? (
            <p className="c-xs c-b" role="status" style={{ textAlign: 'center' }}>
              {aviso}
            </p>
          ) : null}
          <div className="c-g2" style={{ gap: 8 }}>
            <Link className="c-btn sec in" href={R.vitrine}>
              Editar vitrine
            </Link>
            <button type="button" className="c-btn in" onClick={onShare} disabled={privado}>
              Compartilhar link
            </button>
          </div>
        </>
      }
    >
      <div className="c-col" style={{ gap: 12 }}>
        <div className="c-row" style={{ gap: 12 }}>
          <Avatar person={me} size="m" decorative />
          <span className="c-col c-f1" style={{ gap: 2 }}>
            <span className="c-b">{me.nome}</span>
            <span className="c-xs c-mute">{v.numeros.map((n) => `${n.valor} ${n.label}`).join(' · ')}</span>
          </span>
        </div>
        {privado ? (
          <p className="c-sm">
            Sua vitrine está em <b>Só você</b>. Pra mandar o link, troque quem vê na vitrine.
          </p>
        ) : (
          <>
            <p className="c-xs c-mute">{me.quemVeVitrine === 'link' ? 'Quem tiver o link vê a vitrine. ' : 'O link abre pra quem está nos seus grupos. '}Sem localização, sem ritmo, sem XP.</p>
            <div className="c-row c-ctr">{origem ? <QR value={url} size={168} label="QR do seu perfil" /> : <span style={{ width: 168, height: 168 }} />}</div>
          </>
        )}
        {ultimo ? (
          <Link className="c-li" href={R.cartao} style={{ minHeight: 56 }}>
            <span className="c-lico a" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="6" y="3" width="12" height="18" rx="2" />
                <path d="M9 15c1.5-2 2.5-1 3.5-3s2-2 2.5-3" />
              </svg>
            </span>
            <span className="c-col c-f1" style={{ gap: 2 }}>
              <span className="c-b">Cartão do último treino</span>
              <span className="c-xs c-mute">{tituloTreino(ultimo, unidadeDe(db))} · {diaCurto(ultimo.inicio)}</span>
            </span>
            <svg className="c-chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        ) : null}
      </div>
    </Sheet>
  )
}

// ───────────────────────────── dicas e receitas salvas ─────────────────────────────
const CATEGORIA: Record<string, string> = { alimentacao: 'Alimentação', treino: 'Treino', sono: 'Sono', hidratacao: 'Água' }
export function SalvasSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  // o que foi tirado nesta abertura continua na lista, apagado, com o Desfazer na própria linha
  // (o aviso solto ficaria por baixo da folha)
  const [tirados, setTirados] = useState<string[]>([])
  useEffect(() => {
    if (open) setTirados([])
  }, [open])
  const chave = (tipo: 'dica' | 'receita', id: string) => `${tipo}:${id}`
  const dicas = db.tips.filter((t) => t.salva || tirados.includes(chave('dica', t.id)))
  const receitas = db.recipes.filter((r) => r.salva || tirados.includes(chave('receita', r.id)))
  const total = db.tips.filter((t) => t.salva).length + db.recipes.filter((r) => r.salva).length
  const autor = (id: string) => (id === 'ambos' ? nomesNutris(db) : S.pessoa(db, id)?.nome ?? '')
  const marcar = (tipo: 'dica' | 'receita', id: string, salva: boolean) => {
    update((d) => {
      const x = tipo === 'dica' ? d.tips.find((t) => t.id === id) : d.recipes.find((r) => r.id === id)
      if (x) x.salva = salva
    })
    setTirados((l) => (salva ? l.filter((k) => k !== chave(tipo, id)) : [...l, chave(tipo, id)]))
  }
  const linha = (tipo: 'dica' | 'receita', id: string, href: string, foto: string | null, titulo: string, sub: string, salva: boolean) => (
    <div key={href} className="c-li" style={{ minHeight: 60, gap: 10 }}>
      <Link href={href} className="c-row c-f1" style={{ gap: 12, minHeight: 52, color: 'inherit', textDecoration: 'none', minWidth: 0, opacity: salva ? 1 : 0.55 }}>
        {foto ? (
          <img src={foto} alt="" style={{ width: 44, height: 44, flex: 'none', borderRadius: 12, objectFit: 'cover' }} />
        ) : (
          <span className="c-lico" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3z" />
            </svg>
          </span>
        )}
        <span className="c-col c-f1" style={{ gap: 2, minWidth: 0 }}>
          <span className="c-sm c-b">{titulo}</span>
          <span className="c-xs c-mute">{salva ? sub : 'Tirou das salvas'}</span>
        </span>
      </Link>
      {salva ? (
        <button type="button" className="c-icobtn sm" aria-label={`Tirar ${titulo} das salvas`} onClick={() => marcar(tipo, id, false)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="M6 4h12v17l-6-4-6 4z" />
          </svg>
        </button>
      ) : (
        <button type="button" className="c-lk" aria-label={`Desfazer: salvar ${titulo} de novo`} onClick={() => marcar(tipo, id, true)} style={{ flex: 'none' }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
          </svg>
          Desfazer
        </button>
      )}
    </div>
  )
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Dicas e receitas"
      title={`Salvas · ${total}`}
      footer={
        <Link className="c-btn sec in" href={R.dicas}>
          Ver todas as dicas
        </Link>
      }
    >
      {dicas.length + receitas.length ? (
        <div className="c-col" style={{ gap: 12 }}>
          {dicas.length ? (
            <div className="c-col" style={{ gap: 4 }}>
              <span className="c-lbl">Dicas · {dicas.filter((t) => t.salva).length}</span>
              <div className="c-list">{dicas.map((t) => linha('dica', t.id, R.dica(t.id), t.foto ?? t.video?.foto ?? null, t.titulo, `${CATEGORIA[t.categoria] ?? 'Dica'} · ${autor(t.autorId)}`, t.salva))}</div>
            </div>
          ) : null}
          {receitas.length ? (
            <div className="c-col" style={{ gap: 4 }}>
              <span className="c-lbl">Receitas · {receitas.filter((r) => r.salva).length}</span>
              <div className="c-list">{receitas.map((r) => linha('receita', r.id, R.receita(r.id), r.foto, r.titulo, `Receita · ${autor(r.autorId)}`, r.salva))}</div>
            </div>
          ) : null}
          <p className="c-xs c-mute">Orientação geral, não substitui consulta.</p>
        </div>
      ) : (
        <p className="c-sm">Nada salvo ainda. Nas dicas, toque no marcador pra guardar aqui.</p>
      )}
    </Sheet>
  )
}
