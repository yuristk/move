'use client'
// O treino ao vivo sem mapa (academia e natação) como hook: acha a sessão, começa ou retoma o
// cronômetro guardado no aparelho, anda a cada segundo, simula a resposta de quem foi chamado,
// mantém a tela acesa (se a pessoa quiser) e oferece pausar, chamar e mandar recado.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useToast } from '@/components'
import { useDB } from '@/lib/store'
import type { DB, Session } from '@/lib/types'
import * as S from '@/lib/selectors'
import { R } from '@/lib/routes'
import { telaSempreAcesa } from '@/app/personalizar/tela-treino/_lib/campos'
import { manterAcesa } from './aparelho'
import { pro, feminino } from './texto'
import {
  abrirSalaAgora,
  addRecado,
  agoraSim,
  chamar,
  chegar,
  comecar,
  lerTreino,
  novoTreino,
  quemJunto,
  resolver,
  respostaDe,
  responder,
  salvarTreino,
  salvoValido,
  segDe,
  segTotalDe,
  uma,
  type ModSemMapa,
  type Resolucao,
  type TreinoLocal,
} from './treino'

export interface Ctx {
  t: TreinoLocal
  db: DB
  agora: number
  seg: number
  segTotal: number
  update: (fn: (d: DB) => void) => void
  toast: ReturnType<typeof useToast>
}

export function useTreinoVivo(mod: ModSemMapa, extra?: (c: Ctx) => void) {
  const { db, update, ready } = useDB()
  const router = useRouter()
  const params = useSearchParams()
  const pedida = params.get('sessao')
  const toast = useToast()
  const ref = useRef<TreinoLocal | null>(null)
  const [, setTique] = useState(0)
  const [res, setRes] = useState<Resolucao | null>(null)
  const dbRef = useRef(db)
  dbRef.current = db
  const extraRef = useRef(extra)
  extraRef.current = extra
  const toastRef = useRef(toast)
  toastRef.current = toast

  const render = useCallback(() => setTique((x) => x + 1), [])
  const salvar = useCallback(() => {
    if (ref.current) salvarTreino(mod, ref.current)
    render()
  }, [mod, render])

  // começa ou retoma
  useEffect(() => {
    if (!ready || ref.current) return
    const salvo = lerTreino(mod)
    const r = resolver(db, mod, pedida, salvo)
    setRes(r)
    if (r.tipo === 'outra') {
      const m = r.sessao.modalidade
      router.replace(`${m === 'academia' ? R.academia : m === 'natacao' ? R.natacao : R.aoVivo}?sessao=${r.sessao.id}`)
      return
    }
    if (r.tipo === 'acabou' || r.tipo === 'cedo') return
    const sessao = r.tipo === 'sessao' ? r.sessao : null
    let t: TreinoLocal
    if (salvoValido(db, salvo) && (salvo.sessionId ?? null) === (sessao?.id ?? null)) t = salvo
    else {
      t = novoTreino(db, { modalidade: mod, sessao, agora: Date.now() })
      if (sessao) update((d) => comecar(d, sessao.id))
      // sem aviso solto aqui: ele cobriria Pausar e Encerrar; a própria tela já diz "ao vivo"
    }
    ref.current = t
    salvarTreino(mod, t)
    render()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // o relógio: anda a cada segundo e roda o que acontece sozinho
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = ref.current
      if (!t) return
      const agora = Date.now()
      const c: Ctx = { t, db: dbRef.current, agora, seg: segDe(t, agora), segTotal: segTotalDe(t, agora), update, toast: toastRef.current }
      roteiroComum(c)
      extraRef.current?.(c)
      salvarTreino(mod, t)
      render()
    }, 1000)
    return () => window.clearInterval(id)
  }, [mod, update, render])

  // tela sempre acesa durante o treino (CTelaTreino)
  const acesa = telaSempreAcesa(db.settings)
  const temTreino = !!ref.current
  useEffect(() => {
    if (!acesa || !temTreino) return
    return manterAcesa()
  }, [acesa, temTreino])

  const t = ref.current
  const agora = Date.now()
  const seg = t ? segDe(t, agora) : 0
  const segTotal = t ? segTotalDe(t, agora) : 0
  const sessao: Session | null = t?.sessionId ? (db.sessions.find((s) => s.id === t.sessionId) ?? null) : null
  const grupo = sessao?.grupoId ? (S.grupo(db, sessao.grupoId) ?? null) : t?.grupoId ? (S.grupo(db, t.grupoId) ?? null) : null
  const juntos = t ? quemJunto(db, t, sessao) : []

  const pausar = () => {
    const x = ref.current
    if (!x) return
    const ag = Date.now()
    if (x.pausadoEm) {
      x.pausadoMs += ag - x.pausadoEm
      x.pausadoEm = null
      toast('Bora de novo!')
    } else {
      x.pausadoEm = ag
      x.pausas += 1
      toast(juntos.some((j) => !j.eu && j.aqui) ? 'Pausado. Seu tempo parou; o grupo segue.' : 'Pausado. Seu tempo parou.')
    }
    salvar()
  }

  /** Manda o toque pra alguém do grupo vir treinar junto (sem XP). */
  const chamarPessoa = (personId: string) => {
    const x = ref.current
    if (!x) return
    const pessoa = S.pessoa(db, personId)
    if (!pessoa) return
    const st = segTotalDe(x, Date.now())
    let sid = x.sessionId
    if (!sid) {
      const gid = x.grupoId
      if (!gid) return
      sid = `s-${mod}-${x.inicioReal}`
      const novo = sid
      update((d) => abrirSalaAgora(d, { id: novo, modalidade: mod, grupoId: gid, placeId: x.placeId, inicio: x.inicioSim, duracaoMin: mod === 'academia' ? 50 : 40 }))
      x.sessionId = sid
    }
    const alvo = sid
    update((d) => chamar(d, alvo, personId))
    const resp = respostaDe(db, sessao, personId, mod)
    x.chamados = x.chamados.filter((c) => c.id !== personId)
    x.chamados.push({ id: personId, em: st, resposta: resp, respondeu: false, chegaEm: resp === 'indo' ? st + 30 : null, chegou: false })
    const aqui = juntos.filter((j) => j.aqui).length
    toast(`Toque enviado ${pro(pessoa.nome)}: ${feminino(pessoa.nome) ? 'ela' : 'ele'} vê que ${aqui > 1 ? 'vocês tão' : 'você tá'} aqui`)
    salvar()
  }

  /** Recado rápido pro grupo (Boa!, Falta pouco). Quem está junto responde. */
  const mandar = (tipo: 'boa' | 'falta', texto: string, respostas: string[]) => {
    const x = ref.current
    if (!x) return
    const st = segTotalDe(x, Date.now())
    addRecado(x, { deId: db.meId, texto, em: st, tipo })
    const outros = juntos.filter((j) => !j.eu && j.aqui)
    if (outros.length) {
      const n = x.recados.filter((r) => r.deId === db.meId && r.tipo === tipo).length
      const quem = outros[n % outros.length]
      addRecado(x, { deId: quem.person.id, texto: respostas[n % respostas.length].replace('{eu}', S.me(db).nome), em: st + 3, tipo: 'msg' })
    }
    salvar()
  }

  const encerrarLocal = () => {
    salvarTreino(mod, null)
    ref.current = null
  }

  return { ready, res, t, seg, segTotal, sessao, grupo, juntos, salvar, pausar, chamarPessoa, mandar, encerrarLocal, ref, toast, update, db, router }
}

function roteiroComum(c: Ctx) {
  const { t, db, update, segTotal, agora, toast } = c
  const sid = t.sessionId
  for (const ch of t.chamados) {
    const p = S.pessoa(db, ch.id)
    if (!p) continue
    if (!ch.respondeu && segTotal >= ch.em + 6) {
      ch.respondeu = true
      if (sid) update((d) => responder(d, sid, ch.id, ch.resposta === 'indo'))
      addRecado(t, { deId: ch.id, texto: ch.resposta === 'indo' ? 'Tô indo! Chego rapidinho.' : 'Hoje não dá, mas tô torcendo por vocês!', em: segTotal, tipo: 'resposta' })
    }
    if (ch.resposta === 'indo' && !ch.chegou && ch.chegaEm !== null && segTotal >= ch.chegaEm && sid) {
      ch.chegou = true
      const quando = agoraSim(t, agora)
      update((d) => chegar(d, sid, ch.id, quando))
      addRecado(t, { deId: ch.id, texto: 'Cheguei! Bora junto.', em: segTotal, tipo: 'msg' })
      toast(`${p.nome} chegou. Agora é treino junto!`)
    }
  }
  // quem já está aqui manda um Boa! logo no começo
  if (sid && segTotal >= 15) {
    const outro = db.sessionParticipants.find((x) => x.sessionId === sid && x.personId !== db.meId && x.presente)
    if (outro && uma(t, 'oi')) addRecado(t, { deId: outro.personId, texto: `Boa, ${S.me(db).nome}!`, em: segTotal, tipo: 'boa' })
  }
}
