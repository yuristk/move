'use client'
// Folhas da CConfig: editar a conta, horário de silêncio, termos e privacidade, apagar a conta e
// cancelar o Premium (simulação). Tudo grava no store.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Sheet, useToast } from '@/components'
import { useDB } from '@/lib/store'
import { R } from '@/lib/routes'
import * as S from '@/lib/selectors'
import { cancelPremium, diaBR, difDias, fmtReais, idade, temPremium } from '@/lib/economy'
import { diaMes } from '@/app/perfil/_lib/perfil'
import { fotoDePerfil } from '@/lib/foto'
import { generoDe, nomesNutris } from '@/lib/pessoa'
import { generoDaPessoa, nomeDoSeed, renomearNosTextos } from '@/data/mundo'
import type { Genero, Modalidade } from '@/lib/types'

export const CIDADES = ['Belford Roxo', 'Duque de Caxias', 'Japeri', 'Magé', 'Mesquita', 'Nilópolis', 'Nova Iguaçu', 'Queimados', 'São João de Meriti', 'Seropédica', 'Guapimirim', 'Itaguaí', 'Paracambi']

// ───────────────────────────── conta ─────────────────────────────
const MODALIDADES: { id: Modalidade; nome: string }[] = [
  { id: 'caminhada', nome: 'Caminhada' },
  { id: 'corrida', nome: 'Corrida' },
  { id: 'academia', nome: 'Academia' },
  { id: 'natacao', nome: 'Natação' },
  { id: 'funcional', nome: 'Funcional' },
  { id: 'em-casa', nome: 'Em casa' },
]

/** Editar o perfil da conta: foto (do celular ou da câmera), nome, sobrenome, como te chamam, como o app fala
 *  de você, cidade, bairro, nascimento (18+) e o que você treina. Grava no estado da conta; o perfil público
 *  (nome, foto, bairro...) vai pros colegas sozinho (src/lib/persist.ts). */
export function ContaSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const me = S.me(db)
  const inicial = () => ({
    nome: me.nome,
    sobrenome: me.sobrenome ?? '',
    apelido: me.apelido ?? '',
    genero: (me.genero === 'f' ? 'f' : me.genero === 'm' ? 'm' : generoDe(me)) as Genero,
    cidade: me.cidade,
    bairro: me.bairro,
    nascimento: me.nascimento ?? '',
    foto: me.foto,
    modalidades: [...(me.modalidades ?? [])] as Modalidade[],
  })
  const [f, setF] = useState(inicial)
  const [erro, setErro] = useState('')
  const [lendo, setLendo] = useState(false)
  const arquivo = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (open) {
      setF(inicial())
      setErro('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const hoje = S.hoje(db)
  function salvar() {
    if (!f.nome.trim()) return setErro('Escreve como a galera te chama.')
    if (f.nascimento && idade(f.nascimento, hoje) < 18) return setErro('O TB3 Move Junto é só pra maiores de 18 anos.')
    if (!f.modalidades.length) return setErro('Marca pelo menos uma coisa que você treina.')
    if (!f.bairro.trim()) return setErro('Escreve o seu bairro (aparece no seu perfil e pros colegas).')
    update((d) => {
      const p = d.people.find((x) => x.id === d.meId)
      if (!p) return
      const antes = { nome: p.nome, genero: generoDaPessoa(p) }
      p.nome = f.nome.trim().slice(0, 24)
      p.sobrenome = f.sobrenome.trim().slice(0, 40) || undefined
      p.apelido = f.apelido.trim().slice(0, 24) || undefined
      p.genero = f.genero
      p.cidade = f.cidade
      p.bairro = f.bairro.trim().slice(0, 40)
      if (f.nascimento) p.nascimento = f.nascimento
      p.foto = f.foto
      p.modalidades = f.modalidades
      // os avisos e posts que citam você passam a usar o nome novo (e o artigo, se o gênero mudou)
      if (p.nome !== antes.nome || generoDaPessoa(p) !== antes.genero) renomearNosTextos(d, [antes.nome, nomeDoSeed(p.id)], p.nome, { de: antes.genero, para: generoDaPessoa(p) })
    })
    toast('Perfil atualizado')
    onClose()
  }
  async function escolheu(a: File | undefined) {
    if (!a) return
    setLendo(true)
    try {
      const url = await fotoDePerfil(a)
      setF((x) => ({ ...x, foto: url }))
      setErro('')
    } catch {
      setErro('Não deu pra usar essa foto. Tenta outra.')
    } finally {
      setLendo(false)
    }
  }
  const alternar = (m: Modalidade) => setF((x) => ({ ...x, modalidades: x.modalidades.includes(m) ? x.modalidades.filter((y) => y !== m) : [...x.modalidades, m] }))
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Sua conta"
      title="Editar perfil"
      footer={
        <div className="c-g2" style={{ gap: 8 }}>
          <button type="button" className="c-btn sec in" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="c-btn in" onClick={salvar} disabled={lendo}>
            Salvar
          </button>
        </div>
      }
    >
      <div className="c-col" style={{ gap: 14 }}>
        <div className="c-row" style={{ gap: 14 }}>
          <img className="c-av l me" src={f.foto} alt="Sua foto" style={{ width: 72, height: 72 }} aria-busy={lendo} />
          <div className="c-col c-f1" style={{ gap: 6 }}>
            <div className="c-row" style={{ gap: 6 }}>
              <button type="button" className="c-btn sec sm in" onClick={() => arquivo.current?.click()} style={{ padding: '0 12px', minHeight: 44 }}>
                Do celular
              </button>
              <button type="button" className="c-btn sec sm in" onClick={() => camera.current?.click()} style={{ padding: '0 12px', minHeight: 44 }}>
                Câmera
              </button>
            </div>
            <span className="c-xs c-mute">{lendo ? 'Preparando a foto…' : 'A gente corta quadrada e deixa leve.'}</span>
          </div>
          <input
            ref={arquivo}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const a = e.target.files?.[0]
              e.target.value = ''
              void escolheu(a)
            }}
          />
          <input
            ref={camera}
            type="file"
            accept="image/*"
            capture="user"
            hidden
            onChange={(e) => {
              const a = e.target.files?.[0]
              e.target.value = ''
              void escolheu(a)
            }}
          />
        </div>
        <div className="c-g2" style={{ gap: 10 }}>
          <div className="c-field">
            <label className="c-lbl" htmlFor="cf-nome">
              Nome
            </label>
            <input className="c-in" id="cf-nome" value={f.nome} maxLength={24} autoComplete="given-name" onChange={(e) => setF({ ...f, nome: e.target.value })} />
          </div>
          <div className="c-field">
            <label className="c-lbl" htmlFor="cf-sobrenome">
              Sobrenome
            </label>
            <input className="c-in" id="cf-sobrenome" value={f.sobrenome} maxLength={40} autoComplete="family-name" onChange={(e) => setF({ ...f, sobrenome: e.target.value })} />
          </div>
        </div>
        <div className="c-field">
          <label className="c-lbl" htmlFor="cf-apelido">
            Como te chamam
          </label>
          <input className="c-in" id="cf-apelido" value={f.apelido} maxLength={24} autoComplete="nickname" placeholder={f.nome || 'Apelido'} onChange={(e) => setF({ ...f, apelido: e.target.value })} />
          <span className="c-xs c-mute">Opcional. É assim que o grupo te vê.</span>
        </div>
        <div className="c-field">
          <span className="c-lbl" id="cf-genero">
            Como o app fala de você
          </span>
          <div className="c-seg" role="radiogroup" aria-labelledby="cf-genero">
            {(
              [
                ['m', 'Ele · sozinho'],
                ['f', 'Ela · sozinha'],
              ] as const
            ).map(([v, n]) => (
              <button key={v} type="button" role="radio" aria-checked={f.genero === v} className={f.genero === v ? 'on' : undefined} onClick={() => setF({ ...f, genero: v })}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="c-field">
          <label className="c-lbl" htmlFor="cf-cidade">
            Cidade
          </label>
          <select className="c-in" id="cf-cidade" value={f.cidade} onChange={(e) => setF({ ...f, cidade: e.target.value })}>
            {Array.from(new Set([f.cidade, ...CIDADES])).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="c-field">
          <label className="c-lbl" htmlFor="cf-bairro">
            Bairro
          </label>
          <input className="c-in" id="cf-bairro" value={f.bairro} maxLength={40} onChange={(e) => setF({ ...f, bairro: e.target.value })} />
        </div>
        <div className="c-field">
          <label className="c-lbl" htmlFor="cf-nasc">
            Nascimento
          </label>
          <input className="c-in" id="cf-nasc" type="date" value={f.nascimento} max={hoje} onChange={(e) => setF({ ...f, nascimento: e.target.value })} />
          <span className="c-xs c-mute">Só pra confirmar que você tem 18 anos ou mais. Ninguém vê.</span>
        </div>
        <div className="c-field">
          <span className="c-lbl" id="cf-mods">
            O que você treina
          </span>
          <div className="c-g3" role="group" aria-labelledby="cf-mods" style={{ gap: 6 }}>
            {MODALIDADES.map((m) => {
              const on = f.modalidades.includes(m.id)
              return (
                <button key={m.id} type="button" className={`c-opt sm${on ? ' on' : ''}`} aria-pressed={on} onClick={() => alternar(m.id)} style={{ padding: '0 6px', minHeight: 44 }}>
                  {m.nome}
                </button>
              )
            })}
          </div>
          <span className="c-xs c-mute">A meta da semana muda no Perfil, em “Mudar meta”.</span>
        </div>
        {erro ? (
          <p className="c-sm c-b" role="alert" style={{ color: 'var(--c-acc-t)' }}>
            {erro}
          </p>
        ) : null}
      </div>
    </Sheet>
  )
}

// ───────────────────────────── horário de silêncio ─────────────────────────────
const fmtHora = (h: string) => {
  if (!h) return ''
  const [hh, mm] = h.split(':').map(Number)
  return mm ? `${hh}h${String(mm).padStart(2, '0')}` : `${hh}h`
}
export const textoSilencio = (de: string, ate: string) => (de && ate ? `${fmtHora(de)} às ${fmtHora(ate)} · nada toca` : 'Desligado · tudo toca na hora')

export function SilencioSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const n = db.settings.notificacoes
  const [de, setDe] = useState(n.silencioDe)
  const [ate, setAte] = useState(n.silencioAte)
  useEffect(() => {
    if (open) {
      setDe(n.silencioDe)
      setAte(n.silencioAte)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const salvar = (a: string, b: string) => {
    const antes = { de: n.silencioDe, ate: n.silencioAte }
    update((d) => {
      d.settings.notificacoes.silencioDe = a
      d.settings.notificacoes.silencioAte = b
    })
    toast(a && b ? <>Silêncio das <b>{fmtHora(a)}</b> às <b>{fmtHora(b)}</b></> : 'Horário de silêncio desligado', {
      undo: () =>
        update((d) => {
          d.settings.notificacoes.silencioDe = antes.de
          d.settings.notificacoes.silencioAte = antes.ate
        }),
    })
    onClose()
  }
  const presets: [string, string, string][] = [
    ['22:00', '06:00', '22h às 6h'],
    ['23:00', '07:00', '23h às 7h'],
    ['21:00', '05:30', '21h às 5h30'],
  ]
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Avisos"
      title="Horário de silêncio"
      footer={
        <div className="c-g2" style={{ gap: 8 }}>
          <button type="button" className="c-btn sec in" onClick={() => salvar('', '')}>
            Desligar
          </button>
          <button type="button" className="c-btn in" onClick={() => salvar(de || '22:00', ate || '06:00')}>
            Salvar
          </button>
        </div>
      }
    >
      <div className="c-col" style={{ gap: 14 }}>
        <p className="c-sm">Nesse horário nada toca nem vibra. O treino surpresa nunca chega entre 22h e 6h.</p>
        <div className="c-row c-wrap" role="radiogroup" aria-label="Horários prontos" style={{ gap: 8 }}>
          {presets.map(([a, b, nome]) => (
            <button key={nome} type="button" className={`c-chip${de === a && ate === b ? ' on' : ''}`} role="radio" aria-checked={de === a && ate === b} onClick={() => (setDe(a), setAte(b))}>
              {nome}
            </button>
          ))}
        </div>
        <div className="c-g2" style={{ gap: 10 }}>
          <div className="c-field">
            <label className="c-lbl" htmlFor="sil-de">
              Começa
            </label>
            <input className="c-in" id="sil-de" type="time" value={de} onChange={(e) => setDe(e.target.value)} />
          </div>
          <div className="c-field">
            <label className="c-lbl" htmlFor="sil-ate">
              Termina
            </label>
            <input className="c-in" id="sil-ate" type="time" value={ate} onChange={(e) => setAte(e.target.value)} />
          </div>
        </div>
      </div>
    </Sheet>
  )
}

// ───────────────────────────── termos e privacidade ─────────────────────────────
export function TermosSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db } = useDB()
  const blocos: [string, string][] = [
    ['Quem pode usar', 'O TB3 Move Junto é só pra maiores de 18 anos. Treino guiado sempre tem um profissional com registro no conselho (CREF).'],
    ['O que a gente guarda', 'Seus treinos, presença nos grupos, o que você personaliza e o XP da temporada. A rota fica com as pontas escondidas se você quiser, e a localização ao vivo só aparece pra quem está na mesma sessão, até o treino acabar.'],
    ['Dados de saúde', 'Passos, batimentos e treinos de relógio só entram se você ligar. Não são vendidos nem usados em propaganda. Cada parceiro pede a permissão dele, separada.'],
    ['Premium', 'O XP é igual pra quem paga e pra quem não paga. Dá pra cancelar quando quiser; nos 7 primeiros dias o dinheiro volta inteiro.'],
    ['Dicas de alimentação', `Orientação geral, não substitui consulta. ${nomesNutris(db)} são nutricionistas e sócios do TB3: não conduzem treino.`],
    ['Seus direitos (LGPD)', 'Você pode ver, baixar, corrigir e apagar seus dados a qualquer hora, aqui mesmo nos ajustes. Desligar uma permissão não tira o XP já ganho.'],
  ]
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Versão de nov 2026" title="Termos e privacidade" footer={<button type="button" className="c-btn sec in" onClick={onClose}>Entendi</button>}>
      <div className="c-col" style={{ gap: 12 }}>
        {blocos.map(([t, x]) => (
          <div key={t} className="c-col" style={{ gap: 3 }}>
            <span className="c-b">{t}</span>
            <span className="c-sm c-mute">{x}</span>
          </div>
        ))}
      </div>
    </Sheet>
  )
}

// ───────────────────────────── apagar a conta ─────────────────────────────
export function ApagarSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { reset } = useDB()
  const router = useRouter()
  const toast = useToast()
  const [txt, setTxt] = useState('')
  useEffect(() => {
    if (open) setTxt('')
  }, [open])
  const ok = txt.trim().toUpperCase() === 'APAGAR'
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Sem volta"
      title="Apagar a conta"
      footer={
        <div className="c-g2" style={{ gap: 8 }}>
          <button type="button" className="c-btn sec in" onClick={onClose}>
            Manter a conta
          </button>
          <button
            type="button"
            className="c-btn sec in"
            disabled={!ok}
            onClick={() => {
              reset()
              toast('Conta apagada. Nesta demonstração, os dados voltam ao começo.')
              router.push(R.boas)
            }}
          >
            Apagar tudo
          </button>
        </div>
      }
    >
      <div className="c-col" style={{ gap: 12 }}>
        <p className="c-sm">Leva seus treinos, fotos, XP, figurinhas, prêmios e a vitrine. Os grupos continuam, sem você.</p>
        <p className="c-xs c-mute">Quer guardar uma cópia antes? Use “Baixar dados”.</p>
        <div className="c-field">
          <label className="c-lbl" htmlFor="apagar-ok">
            Escreva APAGAR pra confirmar
          </label>
          <input className="c-in" id="apagar-ok" value={txt} autoComplete="off" onChange={(e) => setTxt(e.target.value)} />
        </div>
      </div>
    </Sheet>
  )
}

// ───────────────────────────── cancelar Premium (simulação) ─────────────────────────────
export function CancelarPremiumSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update } = useDB()
  const toast = useToast()
  const p = temPremium(db)
  const dias = p ? difDias(diaBR(p.em), S.hoje(db)) : 0
  const estorno = dias < 7
  return (
    <Sheet
      open={open && !!p}
      onClose={onClose}
      eyebrow="Simulação · nenhuma cobrança"
      title="Cancelar o Premium"
      footer={
        <div className="c-g2" style={{ gap: 8 }}>
          <button type="button" className="c-btn sec in" onClick={onClose}>
            Manter
          </button>
          <button
            type="button"
            className="c-btn sec in"
            onClick={() => {
              update((d) => {
                cancelPremium(d, estorno ? 'estornada' : 'cancelada')
              })
              toast(estorno ? 'Premium cancelado e estornado. Simulação: nada foi cobrado.' : 'Premium cancelado. Simulação: nada foi cobrado.')
              onClose()
            }}
          >
            Cancelar Premium
          </button>
        </div>
      }
    >
      {p ? (
        <div className="c-col" style={{ gap: 12 }}>
          <div className="c-list">
            <div className="c-li" style={{ minHeight: 48 }}>
              <span className="c-sm c-f1">Plano</span>
              <span className="c-sm c-b">{p.nome}</span>
            </div>
            <div className="c-li" style={{ minHeight: 48 }}>
              <span className="c-sm c-f1">Valor (simulado)</span>
              <span className="c-sm c-b">{fmtReais(p.preco)}</span>
            </div>
            <div className="c-li" style={{ minHeight: 48 }}>
              <span className="c-sm c-f1">Vale até</span>
              <span className="c-sm c-b">{diaMes(diaBR(p.valeAte))}</span>
            </div>
          </div>
          <p className="c-sm">{estorno ? 'Ainda está nos 7 dias de arrependimento: o valor volta inteiro.' : 'O Premium para agora e não renova.'} Os prêmios Premium que você ainda não retirou voltam a ficar “alcançados”.</p>
          <p className="c-xs c-mute">Seu XP, seu nível, as figurinhas e tudo da trilha grátis continuam iguais.</p>
          <Link className="c-lk" href={R.passe} style={{ alignSelf: 'flex-start' }}>
            Ver o passe
          </Link>
        </div>
      ) : null}
    </Sheet>
  )
}
