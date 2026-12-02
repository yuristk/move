// Gera src/data/passe.ts a partir de docs/passe.json (fonte de verdade dos 50 níveis).
// Uso: node scripts/gen-passe.mjs
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const P = JSON.parse(fs.readFileSync(path.join(root, 'docs/passe.json'), 'utf8'))

const FRAMES = { '1p': 'largada-dourada', '2g': 'largada', '5p': 'chama-dourada', '19g': 'chama', '32g': 'onda', '42g': 'medalha', '45p': 'fundador-dourado' }
const TITLES = { '8g': 'bonde-da-largada', '8p': 'largada-de-ouro', '17g': 'constante', '27g': 'chama-firme', '37g': 'motor-da-largada', '47g': 'inabalavel' }
const CARDS = { '6g': 'largada', '16g': 'por-do-sol', '29g': 'temporada', '43g': 'reta-final', '49g': 'fechando-t1', '30p': 'dourado' }
const PALS = { '9g': 'sol-das-6h', '22g': 'mare', '36g': 'noite-na-praca', '44g': 'fim-de-ano' }
const ADES = { '3g': 'pacote-1', '13g': 'pacote-2', '24g': 'pacote-3', '39g': 'pacote-4', '17p': 'animados' }
const ICONS = { '34g': 'chama', '48g': 'largada' }
let fig = 0, ouro = 0
function prize(n, f, pr) {
  const k = `${n}${f}`
  const out = { nome: pr.nome, tipo: pr.tipo, digital: !['fisico', 'servico'].includes(pr.tipo) && pr.tipo !== 'vazio', refs: [] }
  if (pr.rotulo) out.rotulo = pr.rotulo
  if (pr.trava) { out.trava = pr.trava; out.travaTreinos = parseInt(pr.trava, 10) || (n === 50 ? 24 : null) }
  switch (pr.tipo) {
    case 'figurinha': fig++; out.refs = ['f' + String(fig).padStart(2, '0')]; break
    case 'figurinha-ouro': ouro++; out.refs = ['o' + String(ouro).padStart(2, '0')]; break
    case 'moldura': out.refs = ['frame:' + FRAMES[k]]; if (k === '45p') out.refs.push('title:fundador-tb3-dourado'); break
    case 'titulo': out.refs = ['title:' + TITLES[k]]; break
    case 'cartao': out.refs = ['card:' + CARDS[k]]; break
    case 'paleta': out.refs = ['palette:' + PALS[k]]; break
    case 'adesivos': out.refs = ['adesivo:' + ADES[k]]; break
    case 'icone': out.refs = k === '10p' ? ['icon:dourado', 'palette:ouro-velho'] : ['icon:' + ICONS[k]]; break
    case 'tema': out.refs = ['theme:' + ({ '10g': 'sobrio', '30g': 'neon', '20p': 'brasa', '40p': 'dourada' })[k]]; break
    case 'turbo': out.refs = n === 40 ? ['turbo', 'medalha:reta-final'] : ['turbo']; break
    case 'escudo': out.refs = ['escudo']; break
    case 'fisico': out.refs = [n === 15 ? (f === 'g' ? 'fisico:pulseira-preta' : 'fisico:pulseira-dourada') : 'fisico:bone']; break
    case 'servico': out.refs = [n === 25 ? 'servico:aula-aberta' : f === 'g' ? 'servico:academia-semana' : 'servico:academia-mes']; break
    case 'fechamento':
      if (f === 'g') { fig++; out.refs = ['f16', 'title:fechou-t1', 'frame:album-completo', 'mural', 'camisa:direito', 'passe-t2:39,90'] }
      else out.refs = ['card:fechei-dourado', 'camisa:trilha-premium']
      break
  }
  return out
}
const levels = P.niveis.map((l) => ({ nivel: l.nivel, xpAcumulado: l.xpAcumulado, marco: l.marco, gratis: prize(l.nivel, 'g', l.gratis), premium: prize(l.nivel, 'p', l.premium) }))
const ts = `// GERADO por scripts/gen-passe.mjs a partir de docs/passe.json. Não edite à mão.
import type { PassLevel } from '@/lib/types'

export const XP_POR_NIVEL: number[] = ${JSON.stringify(P.xpPorNivel)}

export const PASS_LEVELS: PassLevel[] = ${JSON.stringify(levels, null, 1)}

export const PASSE_TEMPORADA = ${JSON.stringify(P.temporada, null, 1)} as const

export const PREMIUM_PRECOS = { mensal: ${P.premium.precoMensal}, temporada: ${P.premium.precoTemporada}, anual: ${P.premium.precoAnual} } as const

export const MISSOES_EXEMPLO = ${JSON.stringify(P.missoesExemplo, null, 1)} as const
`
fs.mkdirSync(path.join(root, 'src/data'), { recursive: true })
fs.writeFileSync(path.join(root, 'src/data/passe.ts'), ts)
console.log('src/data/passe.ts', levels.length, 'níveis; figurinhas', fig, 'ouro', ouro)
