'use client'
// Store do app: um estado só (DB), imutável com immer, salvo no aparelho e, se configurado, no Supabase.
// CONTRATO: useDB() -> { db, update, reset, setPersona, ready }  e  useMe() -> Person.
// Contas: useConta() -> { sessao, conta, checada, entrar, entrarComoVisitante, sair, aviso }.
// Cada conta (Yuri, Roger, Ana) tem o seu mundo (src/data/mundo.ts) e o seu estado por persona; o visitante
// vê o mundo do Yuri salvo só no aparelho. Sem sessão, o Portao (src/components/Portao.tsx) leva pro /acesso.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { produce } from 'immer'
import type { DB, Person, PersonaId } from './types'
import { seedDB } from '@/data/seed'
import { aplicarPerfis, ehConta, mundoDe, preservarIdentidades, preservarPerfil, type ContaId } from '@/data/mundo'
import {
  abriuMundoNovo,
  abrirEstado,
  buscarPerfis,
  buscarRemoto,
  carregarEstadoSalvo,
  chegouDoBanco,
  clearSaved,
  cortarEnvios,
  escutarBanco,
  estadoSalvo,
  flush,
  lerPerfisLocais,
  loadInitial,
  mundoNovo,
  persist,
  SessaoInvalida,
  subirPendentes,
  usarSessao,
} from './persist'
import { contaDe, entrar as entrarConta, entrarNoBanco, gravarSessao, lerSessao, sairNoBanco, sessaoVisitante, type ResultadoEntrar, type Sessao } from './contas'
import { applyMoment, setPremium, type MomentId } from './demo'

interface Ctx {
  db: DB
  update: (fn: (draft: DB) => void) => void
  reset: () => void
  setPersona: (p: PersonaId) => void
  ready: boolean
}

interface ContaCtx {
  /** quem entrou neste aparelho (null: ninguém) */
  sessao: Sessao | null
  /** a conta (yuri, roger, ana) ou null no visitante */
  conta: ContaId | null
  /** já leu a sessão do aparelho (antes disso, não dá pra saber se precisa do /acesso) */
  checada: boolean
  entrar: (usuario: string, senha: string) => Promise<ResultadoEntrar>
  entrarComoVisitante: () => void
  /** encerra a sessão (grava antes o que estiver pendente). O estado da conta fica guardado. */
  sair: () => Promise<void>
  /** aviso pro /acesso (ex.: a sessão do banco acabou) */
  aviso: string | null
  /** true logo depois de "Sair": o /acesso abre sem "volta" */
  saiu: boolean
}

const DBContext = createContext<Ctx | null>(null)
const ContaContext = createContext<ContaCtx | null>(null)

/** Quem não recebe o perfil do banco: a pessoa da conta que está com o celular (a identidade dela vem do estado). */
const pularDe = (db: DB) => (ehConta(db.meId) ? db.meId : null)
/** O estado com o perfil guardado dos colegas (sem mexer no original, que pode estar congelado). */
const comPerfis = (db: DB) =>
  produce(db, (d) => {
    aplicarPerfis(d as DB, lerPerfisLocais(), pularDe(d as DB))
  })
const espera = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

export function DBProvider({ children }: { children: ReactNode }) {
  // 1º render: seed em código (igual no servidor e no cliente, sem erro de hidratação)
  const [db, setDb] = useState<DB>(() => seedDB('yuri'))
  const [ready, setReadyEstado] = useState(false)
  const readyRef = useRef(false)
  const setReady = useCallback((v: boolean) => {
    readyRef.current = v
    setReadyEstado(v)
  }, [])
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [checada, setChecada] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [saiu, setSaiu] = useState(false)
  const dbRef = useRef(db)
  dbRef.current = db
  const sessaoRef = useRef<Sessao | null>(null)
  const geracao = useRef(0) // cada troca de sessão invalida as buscas da anterior
  const mexeu = useRef(false) // a pessoa já mexeu depois de abrir (o banco não passa por cima)
  const abertoEm = useRef(0) // as mudanças automáticas de quando a tela monta (missões do dia...) não contam como mexer
  const mundoNovoRef = useRef(false) // o estado aberto veio do seed (nada salvo aqui): o perfil publicado da conta vale
  const ultimaBuscaPerfis = useRef(0)
  const ultimaSincronia = useRef(0)
  // só pra sessão que entrou sem banco (fora do ar) ganhar um token quando ele voltar; nunca é gravada
  const senhaNaMemoria = useRef<{ usuario: string; senha: string } | null>(null)

  const trocarDb = useCallback((n: DB) => {
    dbRef.current = n
    setDb(n)
  }, [])

  /** Põe o perfil real dos colegas (tabela perfis ou o guardado no aparelho) no mundo atual. */
  const atualizarPerfis = useCallback(
    async (g: number, forcar = false) => {
      if (!forcar && Date.now() - ultimaBuscaPerfis.current < 15000) return
      ultimaBuscaPerfis.current = Date.now()
      const perfis = await buscarPerfis()
      if (g !== geracao.current) return
      const atual = dbRef.current
      // mundo recém-montado do seed: o perfil que a conta publicou também vale pra ela mesma
      const pular = mundoNovoRef.current && !mexeu.current ? null : pularDe(atual)
      const n = produce(atual, (d) => {
        aplicarPerfis(d as DB, perfis, pular)
      })
      if (n !== atual) trocarDb(n)
    },
    [trocarDb],
  )

  const sairLocal = useCallback(
    (msg: string | null) => {
      geracao.current++
      senhaNaMemoria.current = null
      gravarSessao(null)
      usarSessao(null)
      sessaoRef.current = null
      setSessao(null)
      setReady(false)
      setAviso(msg)
      setSaiu(true)
      // o /acesso volta ao visual padrão (o estado da conta fica guardado nas chaves dela)
      trocarDb(seedDB('yuri'))
    },
    [trocarDb, setReady],
  )

  /**
   * Em segundo plano: o estado do banco (se mudou em outro aparelho) e os perfis dos colegas.
   * `forcar`: outro aparelho gravou depois (conflito): vale o do banco, mesmo com mudança aqui.
   */
  const sincronizar = useCallback(
    async (g: number, forcar = false) => {
      ultimaSincronia.current = Date.now()
      try {
        const antes = dbRef.current
        const remoto = await buscarRemoto(antes.persona, forcar)
        if (g !== geracao.current) return
        // vale se a pessoa não mexeu desde que abriu, ou se nada mudou enquanto o banco respondia
        if (remoto && remoto.persona === dbRef.current.persona && (forcar || !mexeu.current || dbRef.current === antes)) {
          chegouDoBanco(remoto)
          mundoNovoRef.current = false
          trocarDb(remoto)
        }
      } catch (e) {
        if (e instanceof SessaoInvalida && g === geracao.current) {
          sairLocal('Sua sessão terminou. Entre de novo.')
          return
        }
      }
      await atualizarPerfis(g, true)
    },
    [atualizarPerfis, sairLocal, trocarDb],
  )

  /** Abre o mundo de quem entrou (o salvo no aparelho primeiro; o banco chega depois). */
  const abrir = useCallback(
    async (s: Sessao | null) => {
      const g = ++geracao.current
      void flush() // o que estava pendente da sessão anterior vai pras chaves dela (e pro banco)
      usarSessao(s)
      sessaoRef.current = s
      setSessao(s)
      mexeu.current = false
      if (!s) {
        setReady(false)
        return
      }
      setReady(false)
      const lido = await loadInitial()
      if (g !== geracao.current) return
      if (lido) {
        mundoNovoRef.current = abriuMundoNovo()
        // o estado pode ser um que já passou pela tela (congelado pelo immer): os perfis entram por produce
        const inicial = comPerfis(lido)
        abrirEstado(inicial, s)
        trocarDb(inicial)
        // a outra persona já fica aberta na memória (trocar no /demo sem esperar)
        void carregarEstadoSalvo(inicial.persona === 'yuri' ? 'iniciante' : 'yuri')
      }
      abertoEm.current = Date.now()
      setReady(true)
      return sincronizar(g)
    },
    [sincronizar, trocarDb, setReady],
  )

  useEffect(() => {
    const s = lerSessao()
    setChecada(true)
    if (s) void abrir(s)
  }, [abrir])

  // o banco avisa: outro aparelho gravou depois (abre o do banco) ou a sessão acabou
  useEffect(() => {
    escutarBanco({
      conflito: (conta, persona) => {
        if (contaDe(sessaoRef.current) === conta && dbRef.current.persona === persona) void sincronizar(geracao.current, true)
      },
      sessaoInvalida: (conta, token) => {
        const s = sessaoRef.current
        if (s && contaDe(s) === conta && s.token === token) sairLocal('Sua sessão terminou. Entre de novo.')
      },
    })
    return () => escutarBanco({})
  }, [sincronizar, sairLocal])

  // grava no aparelho (e no Supabase) a cada mudança, fora do setDb (o atualizador do React tem de ser puro).
  // Só depois de carregar o estado salvo (antes disso o db ainda é o seed do 1º render) e só na sessão que
  // renderizou este estado: se a pessoa saiu ou trocou de conta no meio, o estado não vai pra chave da outra.
  useEffect(() => {
    if (ready && sessao && sessaoRef.current === sessao) persist(db, sessao)
  }, [db, ready, sessao])

  // ao esconder a página: grava já e manda pro banco; ao voltar: o estado do banco (outro aparelho) e os perfis
  useEffect(() => {
    const esconder = () => void flush(true)
    const voltar = () => {
      if (!sessaoRef.current) return
      if (Date.now() - ultimaSincronia.current < 4000) return
      void sincronizar(geracao.current)
    }
    const vis = () => {
      if (document.visibilityState === 'hidden') esconder()
      else voltar()
    }
    // a rede voltou: o que estava pendurado na conexão velha é cortado e vai de novo
    const online = () => {
      cortarEnvios()
      void flush()
    }
    window.addEventListener('pagehide', esconder)
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('focus', voltar)
    window.addEventListener('online', online)
    return () => {
      window.removeEventListener('pagehide', esconder)
      document.removeEventListener('visibilitychange', vis)
      window.removeEventListener('focus', voltar)
      window.removeEventListener('online', online)
    }
  }, [sincronizar])

  // sessão que entrou sem banco (fora do ar): tenta de novo a cada 20 s (e quando a rede volta) até ganhar um token
  useEffect(() => {
    if (!sessao?.offline || !senhaNaMemoria.current) return
    let parado = false
    const tentar = async () => {
      const cred = senhaNaMemoria.current
      const s = sessaoRef.current
      if (parado || !cred || !s || !s.offline) return
      const r = await entrarNoBanco(cred.usuario, cred.senha)
      if (parado || sessaoRef.current !== s) return
      if (r.tipo === 'ok' && r.sessao.conta === s.conta) {
        const nova: Sessao = { ...s, token: r.sessao.token, nome: r.sessao.nome }
        delete nova.offline
        senhaNaMemoria.current = null
        gravarSessao(nova)
        usarSessao(nova)
        sessaoRef.current = nova
        setSessao(nova)
        // o que ficou pendente sobe (o banco confere se outro aparelho gravou antes)
        subirPendentes(s.conta as ContaId)
        void sincronizar(geracao.current)
      } else if (r.tipo === 'senha' || r.tipo === 'sem-funcoes') senhaNaMemoria.current = null
    }
    const t = setInterval(() => void tentar(), 20000)
    window.addEventListener('online', tentar)
    return () => {
      parado = true
      clearInterval(t)
      window.removeEventListener('online', tentar)
    }
  }, [sessao, sincronizar])

  // A mudança é calculada na hora sobre o estado mais novo (dbRef): um sair() ou flush() logo depois já vê ela.
  const update = useCallback((fn: (draft: DB) => void) => {
    if (Date.now() - abertoEm.current > 1500) mexeu.current = true
    const n = produce(dbRef.current, (d) => {
      fn(d as DB)
    })
    if (n === dbRef.current) return
    dbRef.current = n
    setDb(n)
  }, [])

  /** Abre uma persona da conta: a salva (deste aparelho) ou o começo dela; o banco chega depois. */
  const abrirPersona = useCallback(
    (conta: ContaId, p: PersonaId, salvo: DB | null, atual: DB) => {
      let n: DB
      if (salvo) n = salvo
      else {
        clearSaved(p)
        n = mundoNovo(conta, p)
        preservarIdentidades(atual, n)
      }
      mundoNovoRef.current = !salvo
      n = comPerfis(n)
      mexeu.current = false
      abertoEm.current = Date.now()
      abrirEstado(n, sessaoRef.current)
      trocarDb(n)
      setReady(true)
      // a outra persona pode ter mudado em outro aparelho
      void sincronizar(geracao.current)
    },
    [sincronizar, trocarDb, setReady],
  )

  // Nas contas, cada persona tem o seu estado: trocar de persona abre o que ficou salvo dela (ou o começo);
  // a identidade e o perfil editado das contas ficam. No visitante, recomeça do seed (síncrono: um update()
  // logo depois já roda no estado novo).
  const setPersona = useCallback(
    (p: PersonaId) => {
      const s = sessaoRef.current
      const conta = contaDe(s)
      const atual = dbRef.current
      if (!conta) {
        mexeu.current = true
        clearSaved()
        const n = seedDB(p)
        preservarIdentidades(atual, n)
        if (p === atual.persona) preservarPerfil(atual, n, 'reiniciar')
        aplicarPerfis(n, lerPerfisLocais(), pularDe(n))
        trocarDb(n)
        setReady(!!s)
        return
      }
      if (p === atual.persona) return
      void flush()
      const salvo = estadoSalvo(p)
      if (salvo !== 'abrindo') return abrirPersona(conta, p, salvo, atual)
      // guardado comprimido e ainda não aberto: abre (é rápido) e troca
      const g = geracao.current
      void carregarEstadoSalvo(p).then((db) => {
        if (g !== geracao.current || contaDe(sessaoRef.current) !== conta) return
        abrirPersona(conta, p, db, dbRef.current)
      })
    },
    [abrirPersona, trocarDb, setReady],
  )

  // "Reiniciar a demonstração": volta ao começo da persona, com a identidade e o perfil editado (modalidades,
  // meta, privacidade) de quem está com o celular.
  const reset = useCallback(() => {
    const atual = dbRef.current
    const conta = contaDe(sessaoRef.current)
    if (!conta) return setPersona(atual.persona)
    mexeu.current = true
    clearSaved(atual.persona)
    const n = mundoDe(conta, atual.persona)
    preservarIdentidades(atual, n)
    preservarPerfil(atual, n, 'reiniciar')
    aplicarPerfis(n, lerPerfisLocais(), pularDe(n))
    trocarDb(n)
  }, [setPersona, trocarDb])

  /** Fecha a sessão atual: grava (até 1,5 s esperando o banco) e encerra o token no banco depois do envio. */
  const encerrar = useCallback(async () => {
    const s = sessaoRef.current
    senhaNaMemoria.current = null
    // a última mudança pode não ter passado pelo efeito de gravar ainda (sair logo depois de mexer)
    if (s && readyRef.current) persist(dbRef.current, s)
    const f = flush()
    await Promise.race([f, espera(1500)])
    // o token só sai do banco depois que o que estava pendente subiu (senão a gravação seria recusada)
    void f.finally(() => void sairNoBanco(s))
  }, [])

  const entrar = useCallback(
    async (usuario: string, senha: string) => {
      const r = await entrarConta(usuario, senha)
      if (r.ok) {
        // trocar de conta direto (sem passar pelo Sair): a anterior grava e encerra do mesmo jeito
        if (sessaoRef.current) await encerrar()
        senhaNaMemoria.current = r.sessao.offline ? { usuario, senha } : null
        gravarSessao(r.sessao)
        setAviso(null)
        setSaiu(false)
        // na entrada, espera um pouco o estado do banco (outro aparelho) antes de abrir as telas; sem token
        // (sem banco ou fora do ar) não tem o que esperar
        await Promise.race([abrir(r.sessao), espera(r.sessao.token ? 4000 : 400)])
      }
      return r
    },
    [abrir, encerrar],
  )

  const entrarComoVisitante = useCallback(() => {
    const s = sessaoVisitante()
    const antes = sessaoRef.current
    if (antes) void encerrar()
    gravarSessao(s)
    setAviso(null)
    setSaiu(false)
    void abrir(s)
  }, [abrir, encerrar])

  const sair = useCallback(async () => {
    await encerrar()
    sairLocal(null)
  }, [encerrar, sairLocal])

  // Atalho de teste (Playwright e console): window.__tb3.update(d => { d.settings.tema = 'neon' }),
  // window.__tb3.moment('depois'), window.__tb3.premium(true), window.__tb3.db, window.__tb3.sessao,
  // window.__tb3.entrar('roger', '...'), window.__tb3.visitante(), window.__tb3.sair()
  useEffect(() => {
    const w = window as unknown as { __tb3?: unknown }
    w.__tb3 = {
      get db() {
        return dbRef.current
      },
      get sessao() {
        return sessaoRef.current
      },
      update,
      reset,
      setPersona,
      entrar,
      visitante: entrarComoVisitante,
      sair,
      flush,
      moment: (id: MomentId) => update((d) => applyMoment(d, id)),
      premium: (on: boolean) => update((d) => setPremium(d, on)),
    }
  }, [update, reset, setPersona, entrar, entrarComoVisitante, sair])

  const value = useMemo(() => ({ db, update, reset, setPersona, ready }), [db, update, reset, setPersona, ready])
  const conta = contaDe(sessao)
  const contaValue = useMemo(() => ({ sessao, conta, checada, entrar, entrarComoVisitante, sair, aviso, saiu }), [sessao, conta, checada, entrar, entrarComoVisitante, sair, aviso, saiu])
  return (
    <ContaContext.Provider value={contaValue}>
      <DBContext.Provider value={value}>{children}</DBContext.Provider>
    </ContaContext.Provider>
  )
}

export function useDB(): Ctx {
  const c = useContext(DBContext)
  if (!c) throw new Error('useDB fora do DBProvider')
  return c
}

export function useConta(): ContaCtx {
  const c = useContext(ContaContext)
  if (!c) throw new Error('useConta fora do DBProvider')
  return c
}

export function useMe(): Person {
  const { db } = useDB()
  return db.people.find((p) => p.id === db.meId) as Person
}
