// Ajudantes de TELA do pacote "passe" (CPasse, CPasseLeve, CPasseNivel, CPasseLista, CMissoes).
// Só leem: XP, nível e prêmio vêm de src/lib/economy.ts e dos seletores. Aqui ficam rótulos,
// textos e a geometria da régua da faixa (que é desenho, não regra).
import type { DB, Mission, PassLevel, PassPrize, Reward } from '@/lib/types'
import { addDias, diaBR, diaMesCurto, difDias, fmtNum, levelForXP, mediaSemanal, passLevel, semanaDaTemporada, temPremium, treinosParaXP } from '@/lib/economy'
import { R } from '@/lib/routes'

export const MARCOS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50] as const
/** Marcos de prêmio de verdade (físico ou serviço): o que o modo Leve mostra. */
export const MARCOS_REAIS = [15, 25, 35, 50] as const

/** Nome curto do marco (rótulo da faixa e do cartão). */
const NOME_MARCO: Record<number, string> = {
  5: 'Turbo',
  10: 'Sóbrio',
  15: 'Pulseira',
  20: 'Turbo',
  25: 'Aula aberta',
  30: 'Neon',
  35: 'Academia',
  40: 'Reta Final',
  45: 'Rara',
  50: 'Fechei a T1',
}
export function nomeMarco(n: number): string {
  if (NOME_MARCO[n]) return NOME_MARCO[n]
  const r = passLevel(n).gratis.rotulo ?? ''
  return r ? r[0].toUpperCase() + r.slice(1) : `Nível ${n}`
}

export type Faixa = 'gratis' | 'premium'
export interface PremioVista {
  nivel: number
  faixa: Faixa
  tipo: PassPrize['tipo']
  refs: string[]
  nome: string
  reward: Reward | null
}

/** O prêmio de um nível numa faixa (do estado quando existe; senão, do catálogo). */
export function premioDe(db: DB, nivel: number, faixa: Faixa): PremioVista | null {
  const l = passLevel(nivel)
  const p = faixa === 'gratis' ? l.gratis : l.premium
  if (!p || p.tipo === 'vazio') return null
  const reward = db.rewards.find((r) => r.nivel === nivel && r.faixa === faixa) ?? null
  return { nivel, faixa, tipo: reward?.tipo ?? p.tipo, refs: reward?.refs ?? p.refs ?? [], nome: reward?.nome ?? p.nome ?? '', reward }
}

const aspas = (s: string) => s.replace(/"([^"]+)"/g, '“$1”')

/** Rótulo curto embaixo da arte (faixa horizontal). */
export function rotuloCurto(db: DB, p: PremioVista): string {
  const r = p.refs
  switch (p.tipo) {
    case 'figurinha': {
      if (r.includes('f01')) return 'Fundador'
      const s = db.stickers.find((x) => r.includes(x.id))
      return s?.raro ? 'Figurinha rara' : 'Figurinha'
    }
    case 'figurinha-ouro':
      return 'Ouro'
    case 'moldura':
      if (r.includes('frame:chama-dourada')) return 'Chama Dourada'
      if (r.includes('frame:fundador-dourado')) return 'Fundador ouro'
      return 'Moldura'
    case 'adesivos':
      return 'Adesivos'
    case 'turbo':
      return r.some((x) => x.startsWith('medalha:')) ? 'Turbo + medalha' : 'Turbo 24 h'
    case 'cartao':
      return p.faixa === 'premium' ? 'Cartão dourado' : 'Cartão'
    case 'titulo':
      return 'Título'
    case 'paleta':
      return 'Paleta'
    case 'tema': {
      const id = temaRef(p)
      if (id === 'dourada') return 'Noite Dourada'
      return `Tema ${db.themes.find((t) => t.id === id)?.nome ?? ''}`.trim()
    }
    case 'icone':
      return r.includes('icon:dourado') ? 'Ícone Dourado' : 'Ícone'
    case 'escudo':
      return 'Escudo'
    case 'fisico':
      if (r.includes('fisico:pulseira-preta')) return 'Pulseira preta'
      if (r.includes('fisico:pulseira-dourada')) return 'Pulseira dourada'
      if (r.includes('fisico:bone')) return 'Boné TB3'
      return 'Prêmio físico'
    case 'servico':
      return r.includes('servico:aula-aberta') ? 'Aula aberta' : 'Academia'
    case 'fechamento':
      return p.faixa === 'premium' ? 'Cartão dourado' : 'Fechei a T1'
    default:
      return p.nome
  }
}

/** Nome do prêmio por extenso, pra lista e pra folha: Figurinha “Ladeira Vencida”. */
export function nomeLongo(p: PremioVista): string {
  let n = p.nome
  if (p.tipo === 'turbo' && n.includes(':')) n = n.split(':').slice(1).join(':').trim()
  else if (p.tipo === 'fechamento' && p.faixa === 'premium') n = n.split(' + ')[0]
  else if (n.includes(':')) n = n.split(':')[0]
  n = n.replace(/\s*\([^)]*\)\s*$/, '').replace(/, com brilho$/, '')
  if (p.tipo === 'servico' && p.refs.includes('servico:academia-mes')) n = '1 mês na academia parceira'
  return aspas(n).trim()
}

/** Junta o que não pode quebrar na linha, como no desenho: "24 h", "a T1" e a última palavra do nome entre aspas. */
export function semQuebra(t: string): string {
  return t
    .replace(/(\d) h\b/g, '$1\u00a0h')
    .replace(/ a T(\d)/g, ' a\u00a0T$1')
    .replace(/“([^”]*) ([^”\s]+)”/g, '“$1\u00a0$2”')
}

/** O complemento da lista: "álbum 10/16", "pacote 4", "7/10". */
export function detalheCurto(db: DB, p: PremioVista): string {
  if (p.tipo === 'figurinha') {
    const s = db.stickers.find((x) => p.refs.includes(x.id))
    return s ? `álbum ${s.numero}/16` : ''
  }
  if (p.tipo === 'figurinha-ouro') {
    const s = db.stickers.find((x) => p.refs.includes(x.id))
    return s ? `${s.numero}/10` : ''
  }
  if (p.tipo === 'adesivos') {
    const m = p.nome.match(/pacote (\d+)/)
    return m ? `pacote ${m[1]}` : ''
  }
  return ''
}

/** O que o prêmio é, em uma frase (folha do nível). */
export function descricao(db: DB, p: PremioVista): string {
  const r = p.refs
  switch (p.tipo) {
    case 'figurinha': {
      const s = db.stickers.find((x) => r.includes(x.id))
      return s ? `Figurinha ${s.numero} de 16 do Álbum da Temporada.${s.raro ? ' Rara, com brilho.' : ''}` : 'Figurinha do Álbum da Temporada.'
    }
    case 'figurinha-ouro': {
      const s = db.stickers.find((x) => r.includes(x.id))
      return s ? `Figurinha ${s.numero} de 10 do Álbum Ouro.` : 'Figurinha do Álbum Ouro.'
    }
    case 'moldura':
      return r.includes('frame:chama-dourada') ? 'Moldura animada do avatar. Aparece na lista do grupo e no QR da sessão.' : 'Moldura do seu avatar no Perfil e na lista do grupo.'
    case 'adesivos':
      return 'Pacote de adesivos TB3 pra mandar no WhatsApp.'
    case 'turbo':
      return 'Treino e junto valem em dobro por 24 h. Você ativa quando quiser.'
    case 'cartao':
      return p.faixa === 'premium' ? 'O story do grupo sai com moldura dourada quando você está na sessão.' : 'Fundo novo pro cartão do treino.'
    case 'titulo':
      return 'Título que aparece embaixo do seu nome no Perfil.'
    case 'paleta': {
      const pal = db.palettes.find((x) => r.includes(`palette:${x.id}`))
      return pal ? `${pal.descricao} Muda as cores de ação do app.` : 'Paleta de cores pro app.'
    }
    case 'tema': {
      const t = db.themes.find((x) => x.id === temaRef(p))
      return t ? `${t.descricao} Muda só o seu app.` : 'Tema do app.'
    }
    case 'icone':
      return r.includes('icon:dourado') ? 'Ícone do app dourado, com a paleta Ouro Velho.' : 'Ícone do app na tela do celular.'
    case 'escudo':
      return 'Segura a sua parte da sequência do grupo numa semana difícil.'
    case 'fisico':
      return r.includes('fisico:bone') ? 'Boné TB3, item físico da T1. Retira com documento com foto.' : r.includes('fisico:pulseira-dourada') ? 'A pulseira do nível 15 vem dourada em vez de preta.' : 'Pulseira TB3 de silicone. Retira com documento com foto, sem correio.'
    case 'servico':
      return r.includes('servico:aula-aberta') ? 'Aula em grupo com professor parceiro: natação, corrida ou funcional.' : r.includes('servico:academia-mes') ? 'A semana da faixa grátis vira 1 mês na academia parceira.' : '1 semana na academia parceira. Ativa quando quiser, em até 12 meses.'
    case 'fechamento':
      return p.faixa === 'premium'
        ? 'Cartão dourado “Fechei a T1” e 1 de 3 trilhas Premium rumo à camisa Fecha-Trilha (no Anual, a camisa sai já).'
        : 'Figurinha 16/16, título “Fechou a T1”, nome no Mural da Temporada (se quiser), Passe da T2 por R$ 39,90 e o direito de comprar a camisa Fecha-Trilha.'
    default:
      return aspas(p.nome)
  }
}

export function temaRef(p: { refs: string[] }) {
  return p.refs.find((x) => x.startsWith('theme:'))?.slice(6) ?? null
}

// ─────────────── estado de cada prêmio, como aparece na tela ───────────────
export type TagCls = 'sel' | 'g' | 'a' | 'A' | '' | 'lock'
export interface EstadoVista {
  /** etiqueta (.c-tag) ou texto "faltam" */
  tipo: 'tag' | 'faltam' | 'alcancado'
  cls: TagCls
  texto: string
  check: boolean
  /** o prêmio pede ação (retirar, escolher, ativar, abrir) */
  acao: boolean
  href: string | null
}

export function estadoVista(db: DB, p: PremioVista, leve = false): EstadoVista {
  const xp = db.people.find((x) => x.id === db.meId)?.xp ?? 0
  const e = p.reward?.estado ?? (levelForXP(xp) >= p.nivel ? (p.faixa === 'gratis' ? 'ganho' : 'alcancado') : 'bloqueado')
  const id = p.reward?.id ?? `${p.faixa === 'gratis' ? 'g' : 'p'}${p.nivel}`
  const tag = (cls: TagCls, texto: string, check = false, acao = false, href: string | null = null): EstadoVista => ({ tipo: 'tag', cls, texto, check, acao, href })
  switch (e) {
    case 'bloqueado': {
      if (p.faixa === 'premium' && !premiumAtivo(db)) return tag('lock', 'Premium')
      const faltam = Math.max(0, passLevel(p.nivel).xpAcumulado - xp)
      return { tipo: 'faltam', cls: '', texto: leve ? faltamTreinos(treinosParaXP(db, faltam)) : `faltam ${fmtNum(faltam)} XP`, check: false, acao: false, href: null }
    }
    case 'alcancado':
      return { tipo: 'alcancado', cls: '', texto: 'disponível no Premium', check: false, acao: false, href: null }
    case 'pronto':
      return tag('A', 'Abrir', false, true, R.passeAbrir)
    case 'ganho':
      return tag('sel', 'Ganho', true)
    case 'guardado':
      return tag('g', 'Guardado', true)
    case 'ativo':
      return tag('a', 'Ativo')
    case 'usado':
      return tag('', 'Usado')
    case 'retirar': {
      // físico do Premium: só retira a partir do 8º dia depois da compra
      const de = p.reward?.retirarAPartirDe
      if (de && Date.parse(de) > Date.parse(db.clock)) return tag('', `A partir de ${diaMesCurto(de)}`, false, true, R.resgate(id))
      return tag('a', 'Retirar', false, true, R.resgate(id))
    }
    case 'retirado':
      return tag('sel', 'Retirado', true)
    case 'escolher':
      return tag('a', 'Escolher', false, true, R.resgate(id))
    case 'cupom':
      return tag('a', 'Cupom', false, true, R.resgate(id))
    case 'ativar':
      return tag('a', 'Ativar', false, true, R.resgate(id))
    case 'ativado':
      return tag('sel', 'Ativado', true)
    default:
      return tag('', String(e))
  }
}

export function premiumAtivo(db: DB) {
  return !!temPremium(db)
}

/** Faixa Premium da trilha recolhida numa linha ("Ocultar prévias Premium" ou 2 "Agora não"). */
export function premiumRecolhido(db: DB) {
  if (premiumAtivo(db)) return null
  if (db.settings.ocultarPreviasPremium) return 'ocultar' as const
  if ((db.settings.premiumAgoraNao ?? 0) >= 2) return 'agora-nao' as const
  return null
}

// ─────────────── texto do "Esperando por você" ───────────────
export interface EsperaVista {
  id: string
  nivel: number
  faixa: Faixa
  titulo: string
  acao: string
  foto: string
  pos: string
  /** etiqueta sobre a foto no modo Leve (onde e quando) */
  leve: string
  aria: string
}
export function esperaVista(db: DB, r: Reward): EsperaVista {
  const p: PremioVista = { nivel: r.nivel, faixa: r.faixa, tipo: r.tipo, refs: r.refs, nome: r.nome, reward: r }
  const titulo = r.tipo === 'servico' && !r.refs.includes('servico:aula-aberta') ? 'Academia' : rotuloCurto(db, p)
  const enc = proximoEncontro(db)
  const quando = enc ? `${diaCurtoCap(enc.inicio)}, ${horaSimples(enc.inicio)}` : 'Ponto parceiro'
  const dias = r.refs.includes('servico:academia-mes') ? '1 mês' : '7 dias'
  if (r.tipo === 'fisico') {
    const pulseira = r.refs.some((x) => x.includes('pulseira'))
    const depois = r.estado === 'retirar' && !!r.retirarAPartirDe && Date.parse(r.retirarAPartirDe) > Date.parse(db.clock) ? r.retirarAPartirDe : null
    return {
      id: r.id, nivel: r.nivel, faixa: r.faixa, titulo, acao: r.estado === 'retirado' ? 'Ver ingresso' : depois ? `Retira ${diaMesCurto(depois)}` : 'Retirar', foto: pulseira ? '/fotos/movimento.jpg' : '/fotos/rua.jpg', pos: pulseira ? '50% 62%' : '50% 35%', leve: depois ? `A partir de ${diaMesCurto(depois)}` : quando,
      aria: depois
        ? `${nomeLongo(p)}, do Premium ${r.nivel}. Retira a partir de ${diaLongo(depois)}, ${diaMesCurto(depois)}, com documento com foto`
        : `${nomeLongo(p)}, do nível ${r.nivel}. Pronta pra retirar${enc ? ` no encontro de ${diaLongo(enc.inicio)}, ${horaSimples(enc.inicio)},` : ''} ou num ponto parceiro`,
    }
  }
  if (r.refs.includes('servico:aula-aberta')) {
    return { id: r.id, nivel: r.nivel, faixa: r.faixa, titulo, acao: r.estado === 'cupom' ? 'Ver cupom' : 'Ver turmas', foto: '/fotos/rua.jpg', pos: '50% 35%', leve: 'Em grupo', aria: `Aula aberta em grupo com professor parceiro, do nível ${r.nivel}. ${r.estado === 'cupom' ? 'Turma escolhida: ver o cupom' : 'Falta escolher a turma: natação, corrida ou funcional'}` }
  }
  return { id: r.id, nivel: r.nivel, faixa: r.faixa, titulo, acao: r.estado === 'ativar' ? `Ativar ${dias}` : 'Ver', foto: '/fotos/academia.jpg', pos: '40% 45%', leve: dias, aria: `${dias === '1 mês' ? '1 mês' : '1 semana'} grátis na academia parceira, do nível ${r.nivel}. Falta ativar` }
}

const DIAS_CAP = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
function dow(iso: string) {
  const [y, m, d] = diaBR(iso).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}
export const diaCurtoCap = (iso: string) => DIAS_CAP[dow(iso)]
export const diaLongo = (iso: string) => DIAS_LONGOS[dow(iso)]
export function horaSimples(iso: string) {
  const t = iso.slice(11, 16)
  const [h, m] = t.split(':').map(Number)
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}
export function proximoEncontro(db: DB) {
  return db.events.filter((e) => e.tipo === 'encontro' && Date.parse(e.inicio) >= Date.parse(db.clock)).sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))[0] ?? null
}

// ─────────────── projeção e treinos (modo Leve) ───────────────
/** Quando chega num XP no ritmo das últimas 4 semanas. */
export function projecaoAte(db: DB, xpAlvo: number) {
  const xp = db.people.find((x) => x.id === db.meId)?.xp ?? 0
  const faltam = Math.max(0, xpAlvo - xp)
  const m = mediaSemanal(db)
  const hoje = diaBR(db.clock)
  if (!faltam) return { faltam, data: hoje, treinos: 0, porSemana: Math.round(m.treinos) }
  if (m.xp <= 0) return { faltam, data: null as string | null, treinos: treinosParaXP(db, faltam), porSemana: 0 }
  const dias = Math.ceil(faltam / (m.xp / 7))
  return { faltam, data: addDias(hoje, dias), treinos: treinosParaXP(db, faltam), porSemana: Math.round(m.treinos) }
}

/** "1 treino" ou "uns 7 treinos" (modo Leve: falar em treinos, nunca em XP). */
export function unsTreinos(n: number) {
  return n <= 1 ? '1 treino' : `uns ${n} treinos`
}
/** "falta 1 treino" ou "faltam uns 7 treinos". */
export function faltamTreinos(n: number) {
  return n <= 1 ? 'falta 1 treino' : `faltam uns ${n} treinos`
}

/** "em mais 1 ou 2 treinos", "no próximo treino", "em uns 5 treinos". */
export function emTreinos(n: number) {
  if (n <= 1) return 'no próximo treino'
  if (n === 2) return 'em mais 1 ou 2 treinos'
  return `em uns ${n} treinos`
}

/** Semana da temporada em que o prêmio saiu. */
export function semanaDoPremio(r: Reward | null) {
  return r?.ganhoEm ? semanaDaTemporada(r.ganhoEm) : null
}

/** "termina em 27 dez · faltam 29 dias" ou o fim. */
export function linhaTemporada(db: DB) {
  const t = db.seasons.find((s) => s.status === 'ativa') ?? db.seasons[0]
  const hoje = diaBR(db.clock)
  const sem = Math.max(1, Math.min(t.semanas, semanaDaTemporada(hoje, t.inicio)))
  const faltam = difDias(hoje, t.fim)
  const label = `Temporada ${t.numero} · ${t.nome.replace(/^Temporada \d+ · /, '')}`
  // o encerramento da temporada vem do catálogo ("28 dez a 3 jan: retirada de prêmios e ...")
  const ateRetirada = t.encerramento.match(/^\s*\d+\s+\S+\s+a\s+(\d+\s+[^\s:]+)/)?.[1]
  if (hoje > t.fim) return { label, semana: sem, acabou: true, texto: `Terminou em ${diaMesCurto(t.fim)} · retirada de prêmios ${ateRetirada ? `até ${ateRetirada}` : 'no encerramento'}` }
  return { label, semana: sem, acabou: false, texto: `Semana ${sem} de ${t.semanas} · termina em ${diaMesCurto(t.fim)} · ${faltam === 0 ? 'último dia' : `faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`}` }
}

/** Próximo fim de semana em dobro ("12 e 13 dez"). */
export function proximoDobro(db: DB) {
  const hoje = diaBR(db.clock)
  for (const s of db.seasons) for (const e of s.eventosDobro) if (e.ate >= hoje) return `${Number(e.de.slice(8))} e ${diaMesCurto(e.ate)}`
  return null
}

// ─────────────── régua da faixa ───────────────
const acc = (n: number) => passLevel(Math.max(1, Math.min(50, n))).xpAcumulado
/** Fração (0 a 1) da largura da célula do nível n que a régua cobre com `xp`.
 * Como no desenho, a régua anda em linha reta de um centro de nível ao próximo: o trecho
 * entre os níveis n-1 e n mede metade da célula n-1 mais metade da célula n (`larg` dá a
 * largura de cada célula; as células têm larguras diferentes: marco, você, comum). */
export function fracNaCelula(n: number, xp: number, larg: (k: number) => number = () => 1) {
  const c = acc(n)
  const w = larg(n)
  if (xp < c) {
    if (n <= 1) return 0
    const p = acc(n - 1)
    if (xp <= p) return 0
    const wp = larg(n - 1)
    return Math.max(0, Math.min(1, ((((xp - p) / (c - p)) * (wp + w)) / 2 - wp / 2) / w))
  }
  if (n >= 50) return Math.min(1, 0.5 + 0.5 * ((xp - c) / 300))
  const nx = acc(n + 1)
  if (xp >= nx) return 1
  const wn = larg(n + 1)
  return Math.min(1, (w / 2 + (((xp - c) / (nx - c)) * (w + wn)) / 2) / w)
}

// ─────────────── blocos de 10 (mapa da temporada e lista) ───────────────
export interface BlocoVista {
  idx: number
  de: number
  ate: number
  extra: boolean
  alcancados: number
  esperando: Reward[]
  temAtual: boolean
  aria: string
  rotulo: string
}
export function blocos(db: DB): BlocoVista[] {
  const xp = db.people.find((x) => x.id === db.meId)?.xp ?? 0
  const nivel = levelForXP(xp)
  const esperando = db.rewards.filter((r) => ['retirar', 'escolher', 'ativar', 'cupom', 'pronto'].includes(r.estado))
  const out: BlocoVista[] = []
  for (let i = 0; i < 5; i++) {
    const de = i * 10 + 1
    const ate = de + 9
    const alc = Math.max(0, Math.min(10, nivel - de + 1))
    const esp = esperando.filter((r) => r.nivel >= de && r.nivel <= ate)
    const marcos = MARCOS.filter((m) => m >= de && m <= ate).map((m) => `${m}, ${nomeMarco(m)}`).join('; ')
    const tem = nivel >= de && nivel <= ate
    const estado = alc === 0 ? 'Ainda não alcançados' : `${tem ? `Você está no ${nivel}. ` : ''}${alc} de 10 alcançados`
    const esperaTxt = esp.length ? ` Esperando por você: ${esp.map((r) => `${rotuloCurto(db, { nivel: r.nivel, faixa: r.faixa, tipo: r.tipo, refs: r.refs, nome: r.nome, reward: r }).toLowerCase()} do nível ${r.nivel}`).join(', ')}.` : ''
    out.push({ idx: i, de, ate, extra: false, alcancados: alc, esperando: esp, temAtual: tem, rotulo: `${de}–${ate}`, aria: `Níveis ${de} a ${ate}. ${estado}.${esperaTxt} Marcos: ${marcos}` })
  }
  out.push({ idx: 5, de: 51, ate: 55, extra: true, alcancados: 0, esperando: [], temAtual: false, rotulo: 'Extra', aria: 'Trilha extra, depois do nível 50: 1 estrela a cada 600 XP, e cada uma vira 1 Turbo de presente pra alguém do grupo. Igual pra todos' })
  return out
}

// ─────────────── missões ───────────────
export function grupoDasProntas(ms: Mission[]) {
  const dia = ms.filter((m) => m.tipo === 'dia')
  const out: { id: string; xp: number; texto: string }[] = []
  if (dia.length) out.push({ id: 'dia', xp: dia.reduce((s, m) => s + m.xp, 0), texto: dia.length === 1 ? '1 do dia' : `${dia.length} do dia` })
  for (const m of ms.filter((x) => x.tipo !== 'dia')) {
    const texto = m.regra === 'meta-semana' ? `Meta ${m.progresso} de ${m.meta}` : m.regra === 'junto-semana' ? `Junto ${m.progresso} de ${m.meta}` : m.tipo === 'mega' ? (m.detalhe.split(' · ')[0] || 'Mega') : m.titulo
    out.push({ id: m.id, xp: m.xp, texto })
  }
  return out
}

/** "Do dia · 0/1 · a corrida das 6h15 conta" */
export function linhaMissao(m: Mission) {
  const min = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s)
  const prog = `${m.progresso}/${m.meta}`
  if (m.tipo === 'mega') {
    const [cab, ...resto] = m.detalhe.split(' · ')
    return [cab || 'Mega', prog, min(resto.join(' · '))].filter(Boolean).join(' · ')
  }
  const tipo = m.tipo === 'dia' ? 'Do dia' : m.rotativa ? 'Da semana, rotativa' : 'Da semana'
  const det = m.regra === 'outra-modalidade' ? 'natação ou aula' : min(m.detalhe)
  return [tipo, prog, det].filter(Boolean).join(' · ')
}

/** Pra onde a missão leva (onde dá pra fazer). */
export function rotaDaMissao(m: Mission): string | null {
  switch (m.regra) {
    case 'treino-junto-hoje':
    case 'treino-hoje':
    case 'junto-semana':
    case 'meta-semana':
    case 'treinos-total':
    case 'pessoas-diferentes':
      return R.treinar
    case 'marcar-treino':
    case 'encontro':
      return R.agenda
    case 'quiz':
    case 'quizzes-semana':
      return R.dicas
    case 'boa':
      return R.atividades
    case 'alongamento':
      return R.rotinas
    case 'outra-modalidade':
    case 'modalidade-nova':
      return R.profissionais
    case 'sequencia':
      return R.grupos
    default:
      return null
  }
}

export function nivelLevel(n: number): PassLevel {
  return passLevel(n)
}
