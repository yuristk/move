// Cadastro (CCadastro): formulário do perfil, validação (app só pra maiores de 18) e o que é salvo.
// O visual (tema, cor e modo de jogo) não passa por aqui: muda direto em db.settings, ao vivo.
import type { DB, Modalidade, Person } from '@/lib/types'
import { idade, meDe, setWeeklyGoal } from '@/lib/economy'

/** O que dá pra marcar em "O que você faz ou quer fazer". Bike não é modalidade do app: vai em `outrasModalidades`. */
export type Escolha = Modalidade | 'bike'
export const MODALIDADES_FOTO: { id: Escolha; nome: string; foto: string; pos: string }[] = [
  { id: 'caminhada', nome: 'Caminhada', foto: '/fotos/caminhada.jpg', pos: '40% center' },
  { id: 'corrida', nome: 'Corrida', foto: '/fotos/casal.jpg', pos: 'center 40%' },
  { id: 'academia', nome: 'Academia', foto: '/fotos/academia.jpg', pos: '30% center' },
]
export const MODALIDADES_OPT: { id: Escolha; nome: string }[] = [
  { id: 'natacao', nome: 'Natação' },
  { id: 'bike', nome: 'Bike' },
  { id: 'em-casa', nome: 'Em casa' },
]
export const DIAS_OPCOES = [2, 3, 4, 5]

export interface FormPerfil {
  nome: string
  nascimento: string // dd/mm/aaaa (como digitado)
  foto: string | null
  escolhas: Escolha[]
  meta: number
  momento: Person['momento']
}

/** O formulário começa com o que já está no perfil de quem está com o celular. */
export function formDe(db: DB): FormPerfil {
  const eu = meDe(db)
  const outras = Array.isArray(eu.outrasModalidades) ? (eu.outrasModalidades as string[]).filter((x): x is 'bike' => x === 'bike') : []
  return {
    nome: eu.apelido || eu.nome || '',
    nascimento: eu.nascimento ? isoParaBR(eu.nascimento) : '',
    foto: eu.foto || null,
    escolhas: [...eu.modalidades, ...outras],
    meta: Math.min(5, Math.max(2, db.settings.metaSemanaProxima ?? eu.metaSemana ?? db.settings.metaSemana ?? 3)),
    momento: eu.momento ?? 'para',
  }
}

/** '1996-03-14' → '14/03/1996' */
export const isoParaBR = (iso: string) => {
  const [a, m, d] = iso.split('-')
  return a && m && d ? `${d}/${m}/${a}` : ''
}
/** '14/03/1996' → '1996-03-14' (ou null se não for uma data de verdade). */
export function brParaISO(br: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br.trim())
  if (!m) return null
  const [, d, mes, a] = m.map(Number)
  if (mes < 1 || mes > 12 || d < 1) return null
  const ultimo = new Date(Date.UTC(a, mes, 0)).getUTCDate()
  if (d > ultimo) return null
  return `${a}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
/** Máscara enquanto digita: só números, barras no lugar. */
export function mascaraData(v: string) {
  const n = v.replace(/\D/g, '').slice(0, 8)
  if (n.length <= 2) return n
  if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`
}

export interface Erros {
  nome?: string
  nascimento?: string
  escolhas?: string
}
/** Valida o perfil. `hoje` é o dia da simulação (YYYY-MM-DD). */
export function validar(f: FormPerfil, hoje: string): Erros {
  const e: Erros = {}
  if (!f.nome.trim()) e.nome = 'Escreve como te chamam: é assim que o grupo te vê.'
  else if (f.nome.trim().length > 30) e.nome = 'Até 30 letras.'
  const iso = brParaISO(f.nascimento)
  if (!f.nascimento.trim()) e.nascimento = 'Põe tua data de nascimento: o app é só pra maiores de 18.'
  else if (!iso) e.nascimento = 'Confere a data: dia/mês/ano, tipo 14/03/1996.'
  else {
    const anos = idade(iso, hoje)
    if (anos < 0 || anos > 110) e.nascimento = 'Confere o ano da data.'
    else if (anos < 18) e.nascimento = 'O app é só pra maiores de 18. Quando fizer 18, a gente te espera.'
  }
  if (!f.escolhas.length) e.escolhas = 'Marca pelo menos uma: dá pra mudar depois.'
  return e
}

/**
 * Salva o perfil no "Continuar" (os mesmos campos do completeOnboarding, que marca o fim no passo 3).
 * Quem já usa o app e muda a meta: vale a partir da próxima segunda (setWeeklyGoal).
 */
export function salvarPerfil(d: DB, f: FormPerfil) {
  const eu = meDe(d)
  const nome = f.nome.trim()
  eu.nome = nome
  if (eu.apelido) eu.apelido = nome
  const iso = brParaISO(f.nascimento)
  if (iso) eu.nascimento = iso
  if (f.foto) eu.foto = f.foto
  const mods = f.escolhas.filter((x): x is Modalidade => x !== 'bike')
  eu.modalidades = mods
  eu.outrasModalidades = f.escolhas.filter((x) => x === 'bike')
  eu.momento = f.momento
  if (mods.length && !mods.includes(d.settings.modalidadeLembrada)) d.settings.modalidadeLembrada = mods[0]
  if (!d.settings.onboardingConcluido) {
    eu.metaSemana = f.meta
    d.settings.metaSemana = f.meta
    d.settings.metaSemanaProxima = null
  } else if (f.meta !== (d.settings.metaSemanaProxima ?? d.settings.metaSemana)) {
    setWeeklyGoal(d, f.meta)
  }
}

/** Foto escolhida (câmera ou galeria) → quadrado de 256 px em JPEG, pra caber no aparelho. */
export function fotoQuadrada(file: File, lado = 256): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader()
    r.onerror = () => erro(new Error('não deu pra ler a foto'))
    r.onload = () => {
      const img = new Image()
      img.onerror = () => erro(new Error('não deu pra abrir a foto'))
      img.onload = () => {
        const c = document.createElement('canvas')
        c.width = lado
        c.height = lado
        const ctx = c.getContext('2d')
        if (!ctx) return erro(new Error('sem canvas'))
        const s = Math.min(img.width, img.height)
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, lado, lado)
        ok(c.toDataURL('image/jpeg', 0.84))
      }
      img.src = String(r.result)
    }
    r.readAsDataURL(file)
  })
}
