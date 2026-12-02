// Ajudantes de leitura do pacote "premium" (Abrir prêmios, Resgate, Fim da temporada e Premium).
// Só leem o DB ou mexem no draft com as ações da economia; nenhuma regra de XP ou nível mora aqui.
import { produce } from 'immer'
import type { DB, Reward, RewardItem, Tema } from '@/lib/types'
import { activateTurbo, diaBR, difDias, diaMesCurto, levelForXP, meDe, ms, openReward, passLevel, MESES_CURTOS, DIAS_CURTOS, diaSemana, horaCurta } from '@/lib/economy'

/** Aspas retas viram curvas (“Largada”). */
export const aspas = (s: string) => s.replace(/"([^"]*)"/g, '“$1”')

/** Ref com prefixo ('frame:largada' → 'largada'). */
export function ref(r: Pick<Reward, 'refs'>, prefixo: string): string | null {
  const x = r.refs.find((v) => v.startsWith(`${prefixo}:`))
  return x ? x.slice(prefixo.length + 1) : null
}

/** Figurinha que o prêmio entrega (f13, o08...). */
export function figurinhaDoPremio(db: DB, r: Pick<Reward, 'refs'>) {
  const id = r.refs.find((v) => /^[fo]\d\d$/.test(v))
  return id ? (db.stickers.find((s) => s.id === id) ?? null) : null
}

/** Nome curto de um prêmio, pra título de cartão. */
export function nomePremio(db: DB, r: Reward): string {
  switch (r.tipo) {
    case 'fisico':
      if (r.refs.includes('fisico:pulseira-preta')) return 'Pulseira TB3'
      if (r.refs.includes('fisico:pulseira-dourada')) return 'Pulseira dourada'
      if (r.refs.includes('fisico:bone')) return 'Boné TB3'
      return aspas(r.nome.split(':')[0])
    case 'servico':
      if (r.refs.includes('servico:aula-aberta')) return 'Aula aberta'
      if (r.refs.includes('servico:academia-mes')) return '1 mês na academia'
      return '1 semana na academia'
    case 'figurinha':
    case 'figurinha-ouro': {
      const f = figurinhaDoPremio(db, r)
      return f ? f.nome : aspas(r.nome)
    }
    case 'tema': {
      const t = db.themes.find((x) => x.id === ref(r, 'theme'))
      return t ? `Tema ${t.nome}` : aspas(r.nome)
    }
    case 'turbo':
      return r.itens.length > 1 ? aspas(r.nome.split(':')[0]) : 'Turbo 24 h'
    case 'escudo':
      return 'Escudo da sequência'
    case 'moldura': {
      const f = db.frames.find((x) => r.refs.includes(`frame:${x.id}`))
      return f ? `Moldura “${f.nome}”` : aspas(r.nome.split(' (')[0])
    }
    case 'titulo': {
      const t = db.titles.find((x) => r.refs.includes(`title:${x.id}`))
      return t ? `Título “${t.nome}”` : aspas(r.nome)
    }
    case 'icone': {
      const i = db.icons.find((x) => r.refs.includes(`icon:${x.id}`))
      if (r.refs.some((v) => v.startsWith('palette:'))) return `Ícone e paleta ${i ? `“${i.nome}”` : ''}`.trim()
      return i ? `Ícone “${i.nome}”` : aspas(r.nome)
    }
    case 'paleta': {
      const pl = db.palettes.find((x) => r.refs.includes(`palette:${x.id}`))
      return pl ? `Paleta “${pl.nome}”` : aspas(r.nome)
    }
    case 'cartao': {
      const c = db.cardBackgrounds.find((x) => r.refs.includes(`card:${x.id}`))
      return c ? (/^cart[aã]o/i.test(c.nome) ? c.nome : `Cartão “${c.nome}”`) : aspas(r.nome.split(':')[0])
    }
    case 'adesivos':
      return r.faixa === 'premium' ? 'Adesivos animados' : 'Adesivos TB3'
    case 'fechamento':
      return r.faixa === 'premium' ? 'Fechei a T1 dourado' : 'Fechei a T1'
    default:
      return aspas(r.nome.replace(/\s*\(.*\)\s*$/, '').split(': ')[0])
  }
}

/** Uma linha que diz o que o prêmio é (subtítulo). */
export function detalhePremio(db: DB, r: Reward): string {
  switch (r.tipo) {
    case 'figurinha': {
      const f = figurinhaDoPremio(db, r)
      return f ? `Figurinha ${f.numero} de 16 do álbum da temporada` : 'Figurinha do álbum'
    }
    case 'figurinha-ouro': {
      const f = figurinhaDoPremio(db, r)
      return f ? `Figurinha Ouro ${f.numero} de 10, cidades da Baixada` : 'Figurinha Ouro'
    }
    case 'fisico':
      if (r.refs.includes('fisico:pulseira-preta')) return 'Preta, de silicone'
      if (r.refs.includes('fisico:pulseira-dourada')) return 'No lugar da preta'
      if (r.refs.includes('fisico:bone')) return 'O item físico da T1'
      return 'Prêmio físico'
    default: {
      const m = r.nome.match(/\(([^)]*)\)\s*$/)
      if (m) return aspas(m[1].charAt(0).toUpperCase() + m[1].slice(1))
      const parts = r.nome.split(': ')
      if (parts.length > 1) return aspas(parts.slice(1).join(': ').replace(/^./, (c) => c.toUpperCase()))
      const tema = db.themes.find((t) => r.refs.includes(`theme:${t.id}`))
      if (tema) return tema.descricao
      const porTipo: Record<string, string> = {
        moldura: 'Moldura do seu avatar: aparece na lista do grupo e no seu Perfil',
        titulo: 'Título que aparece embaixo do seu nome, no Perfil',
        icone: 'Ícone do app na tela do celular',
        paleta: 'Paleta de cores pro app',
        adesivos: 'Pacote de adesivos pro WhatsApp',
        cartao: 'Fundo do cartão do treino pra postar',
        turbo: 'Dobra treino e junto por 24 h',
        escudo: 'Segura a sua parte da sequência numa semana',
      }
      return porTipo[r.tipo] ?? aspas(r.nome)
    }
  }
}

/** Nome de um item de kit (Turbo 24 h, Medalha “Reta Final”). */
export const nomeItem = (i: RewardItem) => aspas(i.nome)

/** O item de kit é a medalha? */
export const ehMedalha = (i: RewardItem | null | undefined) => !!i && /^medalha/i.test(i.nome)

/** "14 out" / "14 out 2027" (com o ano quando não é o da simulação). */
export function dataCurta(db: DB, isoOuDia: string) {
  const dia = isoOuDia.length === 10 ? isoOuDia : diaBR(isoOuDia)
  const ano = dia.slice(0, 4)
  return ano === diaBR(db.clock).slice(0, 4) ? diaMesCurto(dia) : `${diaMesCurto(dia)} ${ano}`
}

/** "dom, 6 dez" */
export function diaSemanaCurto(isoOuDia: string) {
  const dia = isoOuDia.length === 10 ? isoOuDia : diaBR(isoOuDia)
  return `${DIAS_CURTOS[diaSemana(dia)]}, ${diaMesCurto(dia)}`
}

/** "dom, 29 nov, 7h" */
export function quandoEvento(isoInicio: string) {
  return `${diaSemanaCurto(isoInicio)}, ${horaCurta(isoInicio)}`
}

/** Mês curto pelo índice (para montar datas sem formatar à mão). */
export const mesCurto = (i: number) => MESES_CURTOS[i]

/** Dias entre hoje (relógio) e uma data. */
export const diasAte = (db: DB, isoOuDia: string) => difDias(diaBR(db.clock), isoOuDia.length === 10 ? isoOuDia : diaBR(isoOuDia))

/** Já chegou a hora? */
export const jaPassou = (db: DB, iso: string | null | undefined) => !!iso && ms(iso) <= ms(db.clock)

/** Nível atual de quem usa. */
export const nivelAtual = (db: DB) => levelForXP(meDe(db).xp)

/**
 * Como chegou ao prêmio: o treino do XP que cruzou o nível (com quem estava junto) ou o rótulo do XP.
 * "Chegou no 40 na corrida com Roger e Ana".
 */
export function comoChegou(db: DB, r: Reward) {
  if (!r.ganhoEm) return null
  const evs = db.xpEvents.filter((e) => e.personId === db.meId && e.em === r.ganhoEm)
  for (const e of evs) {
    const act = e.ref ? db.activities.find((a) => a.id === e.ref) : undefined
    if (act) {
      const pessoas = act.comIds.map((id) => db.people.find((p) => p.id === id)).filter(Boolean) as DB['people']
      const modo = act.modalidade === 'corrida' ? 'na corrida' : act.modalidade === 'caminhada' ? 'na caminhada' : act.modalidade === 'natacao' ? 'na natação' : act.modalidade === 'academia' ? 'na academia' : 'no treino'
      return { pessoas, texto: modo, quando: r.ganhoEm }
    }
  }
  const e = evs[0]
  const porTipo: Record<string, string> = {
    missao: `com a missão “${e?.label ?? ''}”`,
    mega: `com a mega missão “${e?.label ?? ''}”`,
    encontro: 'no encontro TB3',
    semana: 'com a semana fechada do grupo',
    desafio: 'com o desafio da semana',
    'grupo-inteiro': 'com o grupo inteiro na semana',
    quiz: 'com o quiz da dica',
    receita: 'com a receita feita',
    surpresa: 'com o treino surpresa',
    'eu-vou': 'confirmando presença no treino',
    convite: 'com um amigo que começou',
    'conta-nova': 'no primeiro treino',
  }
  return { pessoas: [] as DB['people'], texto: (e && porTipo[e.tipo]) || `em ${diaMesCurto(r.ganhoEm)}`, quando: r.ganhoEm }
}

/** Próximo fim de semana em dobro (ou o de hoje) da temporada ativa. */
export function proximoDobro(db: DB) {
  const hoje = diaBR(db.clock)
  const t = db.seasons.find((s) => s.status === 'ativa') ?? db.seasons[0]
  const ev = t.eventosDobro.find((e) => e.ate >= hoje)
  if (!ev) return null
  const [, m1, d1] = ev.de.split('-').map(Number)
  const [, m2, d2] = ev.ate.split('-').map(Number)
  const texto = m1 === m2 ? `${d1} e ${d2} ${MESES_CURTOS[m1 - 1]}` : `${d1} ${MESES_CURTOS[m1 - 1]} e ${d2} ${MESES_CURTOS[m2 - 1]}`
  return { ...ev, texto, hoje: hoje >= ev.de && hoje <= ev.ate }
}

/** Turbo rodando agora? */
export function turboRodando(db: DB) {
  const ate = db.inventory.turboAtivoAte
  return ate && ms(ate) > ms(db.clock) ? ate : null
}

/** Usa na hora um prêmio digital já aberto (tema, paleta, ícone, moldura, título, cartão). Devolve o que fez. */
export function usarPremio(d: DB, r: Reward): string | null {
  const eu = d.people.find((p) => p.id === d.meId)
  const tema = ref(r, 'theme')
  if (tema) {
    const t = d.themes.find((x) => x.id === tema)
    if (t && d.inventory.temas.includes(t.id)) {
      d.settings.tema = t.id as Tema
      d.settings.paleta = t.paletaPadrao
      d.settings.paletaPasse = null
      return `Tema ${t.nome} aplicado`
    }
  }
  const icone = ref(r, 'icon')
  if (icone && d.inventory.icones.includes(icone)) {
    d.settings.icone = icone
    const nome = d.icons.find((i) => i.id === icone)?.nome ?? icone
    return `Ícone ${nome} aplicado`
  }
  const paleta = ref(r, 'palette')
  if (paleta && d.inventory.paletas.includes(paleta)) {
    const p = d.palettes.find((x) => x.id === paleta)
    if (p) {
      if (p.paleta === 'livre') {
        d.settings.paleta = 'livre'
        d.settings.corLivre = p.cor
        d.settings.paletaPasse = p.id
      } else {
        d.settings.paleta = p.paleta
        d.settings.paletaPasse = null
      }
      return `Paleta ${p.nome} aplicada`
    }
  }
  const moldura = ref(r, 'frame')
  if (moldura && eu && d.inventory.molduras.includes(moldura)) {
    eu.moldura = moldura
    return `Moldura ${d.frames.find((f) => f.id === moldura)?.nome ?? ''} no seu avatar`
  }
  const titulo = ref(r, 'title')
  if (titulo && eu && d.inventory.titulos.includes(titulo)) {
    eu.titulo = titulo
    return `Título ${aspas(`"${d.titles.find((t) => t.id === titulo)?.nome ?? ''}"`)} no seu perfil`
  }
  const cartao = ref(r, 'card')
  if (cartao && d.inventory.cartoes.includes(cartao)) {
    d.settings.cartao.fundo = cartao
    return `Fundo ${d.cardBackgrounds.find((c) => c.id === cartao)?.nome ?? ''} no próximo cartão`
  }
  return null
}

/** O prêmio tem algo pra "usar agora"? */
export function temUso(r: Reward) {
  return r.refs.some((v) => /^(theme|icon|palette|frame|title|card):/.test(v))
}

/** Abre o próximo item e, se pedir, liga o turbo ou usa o prêmio. Tudo dentro de um update. */
export function abrirItem(d: DB, rewardId: string, acao: 'guardar' | 'ativar' | 'usar') {
  const res = openReward(d, rewardId)
  if (!res.ok) return { ok: false as const, msg: res.motivo }
  const r = d.rewards.find((x) => x.id === rewardId)!
  if (acao === 'ativar' && res.item?.tipo === 'turbo') {
    const t = activateTurbo(d, `turbo-${rewardId}`)
    // kit (turbo + medalha): o activateTurbo marca o prêmio inteiro como 'ativo'; enquanto falta abrir
    // a medalha, ele continua 'pronto' (senão a medalha não abre mais).
    if (t.ok && res.faltam > 0) r.estado = 'pronto'
    return { ok: true as const, msg: t.ok ? 'Turbo ligado por 24 h' : t.motivo }
  }
  // kit terminou de abrir com o turbo já rodando: o prêmio fica 'ativo', não 'guardado'
  if (res.faltam === 0 && r.tipo === 'turbo' && d.inventory.turbos.some((t) => t.id === `turbo-${rewardId}` && t.estado === 'ativo')) r.estado = 'ativo'
  if (acao === 'usar' && res.faltam === 0) {
    const m = usarPremio(d, r)
    return { ok: true as const, msg: m ?? 'Guardado no Passe' }
  }
  return { ok: true as const, msg: null }
}

/** Prêmios Premium que a compra liberou (na ordem da trilha). */
export function liberadosDaCompra(db: DB, compra: { liberados: string[] } | null) {
  if (!compra) return []
  return compra.liberados.map((id) => db.rewards.find((r) => r.id === id)).filter(Boolean).sort((a, b) => a!.nivel - b!.nivel) as Reward[]
}

/** Quantos XP faltam pro nível N. */
export const faltamPro = (db: DB, n: number) => Math.max(0, passLevel(n).xpAcumulado - meDe(db).xp)

/** Roda uma ação num rascunho descartável e devolve o resultado (pra montar o aviso antes do update de verdade). */
export function simular<T>(db: DB, fn: (d: DB) => T): T {
  let r: T | undefined
  produce(db, (d) => {
    r = fn(d as DB)
  })
  return r as T
}

/** '06:30' → '6h30'; '09:00' → '9h' */
export function hhmm(h: string) {
  const [a, b] = h.split(':').map(Number)
  return b ? `${a}h${String(b).padStart(2, '0')}` : `${a}h`
}

const NOME_MOD: Record<string, string> = { corrida: 'Corrida', caminhada: 'Caminhada', natacao: 'Natação', academia: 'Academia', funcional: 'Funcional', 'em-casa': 'Em casa' }
/** Nome curto da turma: "Aula de natação", "Corrida: dos 5 aos 10 km". */
export function nomeTurma(ev: { titulo: string; modalidade: string | null }) {
  if (ev.titulo.startsWith('Aula aberta de ')) return `Aula de ${ev.titulo.slice('Aula aberta de '.length)}`
  if (ev.titulo.startsWith('Aula aberta: ')) return `${NOME_MOD[ev.modalidade ?? ''] ?? 'Aula'}: ${ev.titulo.slice('Aula aberta: '.length)}`
  return ev.titulo
}
export const nomeModalidade = (m: string | null) => NOME_MOD[m ?? ''] ?? ''

/** "falta 1 treino" / "faltam uns 3 treinos" (modo Leve: fala em treinos, nunca em XP). */
export function faltamTreinosTxt(n: number) {
  return n <= 1 ? 'falta 1 treino' : `faltam uns ${n} treinos`
}
