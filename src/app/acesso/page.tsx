'use client'
// /acesso — entrar com a conta de teste da demonstração (Yuri, Roger e Ana: cada um com o seu app e o seu
// perfil) ou "Só olhar, sem conta" (o mundo do Yuri salvo só neste aparelho). Sem sessão, qualquer tela traz
// pra cá com ?volta=<tela>; depois de entrar, volta pra ela. A sessão fica no aparelho até "Sair".
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon, LogoMark, Screen } from '@/components'
import { useConta } from '@/lib/store'
import { destinoSeguro } from '@/lib/destino'

const fs = (px: number) => `calc(${px}px * var(--c-dz) * var(--c-fs))`

function Acesso() {
  const { sessao, entrar, entrarComoVisitante, sair, aviso } = useConta()
  const params = useSearchParams()
  const router = useRouter()
  const volta = destinoSeguro(params.get('volta'))
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)
  const [indo, setIndo] = useState(false)
  const senhaRef = useRef<HTMLInputElement>(null)
  const usuarioRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (aviso) setErro(aviso)
  }, [aviso])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (entrando) return
    // Enter (ou o "próximo" do teclado) com um campo vazio: vai pro campo, sem dizer que a senha está errada
    if (!usuario.trim()) {
      setErro('')
      usuarioRef.current?.focus()
      return
    }
    if (!senha) {
      setErro('')
      senhaRef.current?.focus()
      return
    }
    setErro('')
    setEntrando(true)
    const r = await entrar(usuario, senha)
    if (!r.ok) {
      setEntrando(false)
      setErro(r.erro)
      setSenha('')
      senhaRef.current?.focus()
      return
    }
    setIndo(true)
    router.replace(volta)
  }

  function soOlhar() {
    entrarComoVisitante()
    setIndo(true)
    router.replace(volta)
  }

  const nomeSessao = sessao ? (sessao.conta === 'visitante' ? 'visitante (só olhar)' : sessao.nome) : null

  return (
    <Screen nav={false} padTop={56} label="Entrar no TB3 Move Junto" style={{ gap: 18 }}>
      <header className="c-col" style={{ alignItems: 'center', gap: 12, textAlign: 'center', marginTop: 8 }}>
        <span role="img" aria-label="TB3 Move Junto" data-tb3-logo="">
          <LogoMark size={68} />
        </span>
        <h1 className="c-d" style={{ fontSize: fs(30), lineHeight: 1.05, margin: 0 }}>
          TB3 Move Junto
        </h1>
        <p className="c-sm c-mute" style={{ maxWidth: 300 }}>
          Entre com a sua conta: o app abre com você no centro, do seu jeito.
        </p>
      </header>

      {sessao && !indo ? (
        <section className="c-card hi" aria-label="Quem está neste aparelho" style={{ gap: 10 }}>
          <span className="c-lbl">Neste aparelho</span>
          <p className="c-sm">
            Você entrou como <b>{nomeSessao}</b>.
          </p>
          <div className="c-g2" style={{ gap: 8 }}>
            <button type="button" className="c-btn in" onClick={() => router.replace(volta)}>
              Continuar
            </button>
            <button
              type="button"
              className="c-btn sec in"
              onClick={async () => {
                await sair()
                setErro('')
                usuarioRef.current?.focus()
              }}
            >
              Trocar de conta
            </button>
          </div>
        </section>
      ) : null}

      <form className="c-card" onSubmit={enviar} aria-label="Entrar com usuário e senha" noValidate style={{ gap: 14 }}>
        <div className="c-field">
          <label className="c-lbl" htmlFor="acesso-usuario">
            Usuário
          </label>
          <input
            ref={usuarioRef}
            className="c-in"
            id="acesso-usuario"
            name="username"
            value={usuario}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            aria-invalid={!!erro}
            aria-describedby={erro ? 'acesso-erro' : undefined}
            onChange={(e) => {
              setUsuario(e.target.value)
              if (erro) setErro('')
            }}
          />
        </div>
        <div className="c-field">
          <label className="c-lbl" htmlFor="acesso-senha">
            Senha
          </label>
          <div style={{ position: 'relative' }}>
            <input
              ref={senhaRef}
              className="c-in"
              id="acesso-senha"
              name="password"
              type={ver ? 'text' : 'password'}
              value={senha}
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-invalid={!!erro}
              aria-describedby={erro ? 'acesso-erro' : undefined}
              style={{ paddingRight: 58 }}
              onChange={(e) => {
                setSenha(e.target.value)
                if (erro) setErro('')
              }}
            />
            <button
              type="button"
              aria-label={ver ? 'Ocultar a senha' : 'Mostrar a senha'}
              aria-pressed={ver}
              aria-controls="acesso-senha"
              onClick={() => setVer((v) => !v)}
              style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 0, borderRadius: 'var(--c-r2)', background: 'transparent', color: 'var(--c-mute)', cursor: 'pointer' }}
            >
              <Icon name={ver ? 'olho-off' : 'olho'} size={22} />
            </button>
          </div>
        </div>
        {erro ? (
          // nos temas sem cor (Simply, Preto e branco) o erro se destaca pela caixa e pelo ícone, não só pela cor
          <p
            className="c-sm c-b c-row"
            id="acesso-erro"
            role="alert"
            style={{ color: 'var(--c-acc-t)', margin: 0, gap: 8, alignItems: 'flex-start', padding: '9px 12px', borderRadius: 'var(--c-r2)', border: 'var(--c-bw) solid currentColor', background: 'var(--c-acc-soft)' }}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', marginTop: 1 }}>
              <circle cx="12" cy="12" r="9.5" />
              <path d="M12 7v6M12 16.5v.1" />
            </svg>
            <span>{erro}</span>
          </p>
        ) : null}
        <button type="submit" className="c-btn in" disabled={entrando} aria-busy={entrando}>
          {entrando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <button type="button" className="c-lk" onClick={soOlhar} style={{ alignSelf: 'center', background: 'none', border: 0, padding: '0 12px', cursor: 'pointer' }}>
        Só olhar, sem conta
      </button>
      <p className="c-xs c-mute" style={{ textAlign: 'center', marginTop: -10 }}>
        Acesso de teste da demonstração · só maiores de 18
      </p>
    </Screen>
  )
}

export default function PaginaAcesso() {
  return (
    <Suspense fallback={<Screen nav={false} label="Entrar no TB3 Move Junto" />}>
      <Acesso />
    </Suspense>
  )
}
