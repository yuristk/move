// Compara o DESENHO com a TELA DO APP, no mesmo tema, lado a lado, com mapa de diferenças.
// Uso:
//   node scripts/comparar.cjs --tela CPainel --rota / [--tema neon --paleta limao] [--momento depois]
//        [--persona iniciante] [--premium] [--modo leve] [--altura 1800] [--saida /caminho/arquivo.png]
//   node scripts/comparar.cjs --tela CEditarPainel --receita [--tema pb]
//        --receita aplica a entrada da tela em docs/FIDELIDADE.json: rota, momento, persona, premium,
//        preparo (código que roda dentro de window.__tb3.update(d => { ... }) antes de abrir a rota),
//        preparoPagina (código da página antes de abrir a rota, ex.: sessionStorage), acoes (passos depois
//        de abrir a rota) e altura. As opções da linha de comando valem por cima da receita.
//        Sem --tema, uma tela de tema próprio (CPainelNeon...) usa o tema dela.
// Saída: PNG com 3 colunas (desenho | app | diferenças em vermelho) e a % de pixels diferentes (2 casas).
// O desenho é renderizado a partir de docs/telas/<Tela>.html com o MESMO c.css e o tema trocado na raiz
// (sem o globals.css do app), então dá para comparar qualquer tela em qualquer tema.
// Nos dois lados: animações e transições desligadas, cursor de texto escondido e as fontes carregadas antes
// da captura. O lado do app repete sozinho quando o servidor devolve 404/500 passageiro ou estoura o tempo.
//
// Também é um módulo: const { comparar } = require('./comparar.cjs'), usado pelo scripts/fidelidade.cjs.
//
// Passos aceitos em "acoes" (na ordem):
//   { "clicar": "<seletor do Playwright: css, text=..., role=button[name=\"...\"], ... >> nth=-1>", "opcional": true? }
//   { "esperar": 1000 }                       espera em ms
//   { "avaliar": "<js da página>" }           roda na página (pode ter await; se a página recarregar, espera)
//   { "tecla": "ArrowUp" }  { "focar": "<seletor>" }  { "rolar": 0 }  { "recarregar": true }
//   { "ir": "/rota" }                         abre outra rota (com a mesma repetição em 404/500)
//   { "pw": "<js do Node com p = página>" }   para gestos (arrastar com o mouse etc.)
// "mouseFica": true na receita deixa o mouse onde a última ação deixou (ex.: arrasto em andamento);
// sem isso o mouse vai para (0,0) antes da captura, para não deixar hover.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const net = require('net')
const { execFileSync } = require('child_process')

const RAIZ = path.resolve(__dirname, '..')
const SAIDA_DIR = '/tmp/claude-0/-home-user/c1b2db4f-b1a2-5e90-9fa1-61320ca6c0e6/scratchpad/fidelidade'
const BASE = (process.env.TB3_URL || 'http://localhost:3000').replace(/\/$/, '')
const RECEITAS = path.join(RAIZ, 'docs/FIDELIDADE.json')
const PALETA_PADRAO = { petroleo: 'laranja', simply: 'grafite', pb: 'puro', sobrio: 'laranja', neon: 'limao', brasa: 'rosa', dourada: 'ouro' }
// as 8 combinações de tema e paleta que a medição cobre
const TEMAS_PADRAO = ['petroleo/laranja', 'simply/grafite', 'simply/energia', 'pb/puro', 'sobrio/laranja', 'neon/limao', 'brasa/rosa', 'dourada/ouro']
const CSS_PARADO = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'
// as fontes do app e dos desenhos (layout.tsx e o <helmet> de cada desenho): carrega todas antes da captura
const FONTES = ['400 16px Inter', '500 16px Inter', '600 16px Inter', '700 16px Inter', '800 16px Inter', '600 16px "Barlow Condensed"', '700 16px "Barlow Condensed"', '800 16px Unbounded']
let seq = 0

const dormir = (ms) => new Promise((r) => setTimeout(r, ms))

function lerReceitas() {
  return JSON.parse(fs.readFileSync(RECEITAS, 'utf8'))
}

/** Entrada da tela no FIDELIDADE.json (por "id" ou por "tela"). */
function receitaDa(tela, id) {
  const r = lerReceitas()
  const e = r.telas.find((x) => (id && x.id === id) || (!id && (x.id === tela || x.tela === tela)))
  if (!e) throw new Error(`sem receita para ${id || tela} em docs/FIDELIDADE.json`)
  return e
}

/** Combinações de tema que valem para a entrada ('todos' = as 8). */
function temasDa(entrada) {
  if (!entrada || !entrada.temas || entrada.temas === 'todos') return TEMAS_PADRAO.slice()
  return entrada.temas.map((t) => (t.includes('/') ? t : `${t}/${PALETA_PADRAO[t]}`))
}

function alturaDoDesenho(tela) {
  const src = fs.readFileSync(path.join(RAIZ, 'docs/telas', tela + '.html'), 'utf8')
  const prev = src.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/) || []
  return +(prev[2] || 844)
}

/** HTML do desenho no tema pedido: o mesmo c.css, sem o globals.css do app, com as animações paradas. */
function htmlDoDesenho(tela, tema, paleta) {
  const src = fs.readFileSync(path.join(RAIZ, 'docs/telas', tela + '.html'), 'utf8')
  const helmet = (src.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1]
  let corpo = (src.match(/<x-dc>([\s\S]*?)<\/x-dc>/) || [, ''])[1].replace(/<helmet>[\s\S]*?<\/helmet>/, '')
  corpo = corpo.replace(/<div class="c ([^"]*)"/, (all, cls) => {
    const resto = cls.split(/\s+/).filter((c) => c && !/^(t-|a-)/.test(c))
    return `<div class="c t-${tema} a-${paleta} ${resto.join(' ')}"`
  })
  corpo = corpo.replace(/(src|href)="\/fotos\//g, `$1="file://${RAIZ}/public/fotos/`).replace(/url\(\/fotos\//g, `url(file://${RAIZ}/public/fotos/`)
  const css = fs.readFileSync(path.join(RAIZ, 'src/styles/c.css'), 'utf8')
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">${helmet}<style>${css}</style><style>body{margin:0}</style><style>${CSS_PARADO}</style></head><body>${corpo}</body></html>`
}

async function esperarFontes(page) {
  await page.evaluate(async (lista) => {
    try { await Promise.all(lista.map((f) => document.fonts.load(f).catch(() => null))) } catch {}
    await document.fonts.ready
  }, FONTES).catch(() => {})
}

/** O servidor responde na porta? (conexão aceita, mesmo que ainda compilando) */
function portaAberta(url = BASE) {
  const u = new URL(url)
  return new Promise((res) => {
    const s = net.connect({ host: u.hostname, port: +(u.port || 80) })
    const fim = (v) => { s.destroy(); res(v) }
    s.setTimeout(3000, () => fim(false))
    s.once('connect', () => fim(true))
    s.once('error', () => fim(false))
  })
}

/** Abre a URL e repete em 404/500 passageiro, tela de erro do Next ou tempo estourado. */
async function irPara(page, url, { tentativas = 6, log } = {}) {
  let ultimo = null
  for (let i = 1; i <= tentativas; i++) {
    try {
      const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 })
      const st = resp ? resp.status() : 0
      if (st >= 400) throw new Error(`HTTP ${st}`)
      // a raiz do app (ThemeRoot) tem de existir: sem ela é a tela de erro ou de 404 do Next
      await page.waitForSelector('.app-root', { timeout: 20000 })
      return resp
    } catch (e) {
      ultimo = e
      if (log) log(`  ${url}: ${String(e.message).split('\n')[0]} (tentativa ${i}/${tentativas})`)
      // servidor fora: espera ele voltar antes da próxima tentativa
      for (let k = 0; k < 20 && !(await portaAberta()); k++) await dormir(3000)
      await dormir(2000 * i)
    }
  }
  throw new Error(`não abriu ${url}: ${ultimo && ultimo.message}`)
}

/** Espera o estado do app ser gravado no localStorage (o store grava 150 ms depois de cada mudança). */
async function esperarGravado(page, cond) {
  await page.waitForFunction((c) => {
    try {
      const raw = localStorage.getItem('tb3-demo')
      if (!raw || !window.__tb3) return false
      const salvo = JSON.parse(raw)
      if (c.tema && (salvo.settings.tema !== c.tema || salvo.settings.paleta !== c.paleta)) return false
      if (c.persona && salvo.persona !== c.persona) return false
      return raw === JSON.stringify(window.__tb3.db)
    } catch { return false }
  }, cond, { timeout: 15000, polling: 100 })
}

/** Monta o estado do desenho no app: persona, momento, Premium, tema, modo, preparo. */
async function prepararApp(page, o, log) {
  await irPara(page, BASE + '/demo', { log })
  await page.waitForFunction(() => !!window.__tb3, null, { timeout: 30000 })
  // o store lê o localStorage de forma assíncrona logo depois de montar: espera assentar
  await dormir(800)
  // contexto novo = seed do Yuri no momento 'antes': só troca o que for diferente disso
  // (moment('antes') recomeçaria do seed do Yuri e desfaria a persona iniciante)
  if (o.persona && o.persona !== 'yuri') {
    await page.evaluate((p) => window.__tb3.setPersona(p), o.persona)
    await page.waitForFunction((p) => window.__tb3 && window.__tb3.db.persona === p, o.persona, { timeout: 15000 })
    await dormir(400)
  }
  if (o.momento && o.momento !== 'antes') { await page.evaluate((m) => window.__tb3.moment(m), o.momento); await dormir(400) }
  if (o.premium) { await page.evaluate(() => window.__tb3.premium(true)); await dormir(300) }
  await page.evaluate(([t, p, m]) => window.__tb3.update((d) => {
    d.settings.tema = t; d.settings.paleta = p; d.settings.claroEscuro = 'escuro'
    if (m) d.settings.modoJogo = m
  }), [o.tema, o.paleta, o.modo || null])
  if (o.preparo) {
    await page.evaluate((code) => window.__tb3.update(new Function('d', code)), o.preparo)
  }
  if (o.preparoPagina) {
    await page.evaluate(`(async () => { ${o.preparoPagina}\n })()`)
  }
  await dormir(300)
  await esperarGravado(page, { tema: o.tema, paleta: o.paleta, persona: o.persona && o.persona !== 'yuri' ? o.persona : null })
}

const ehNavegacao = (e) => /Execution context was destroyed|navigation|Target closed|frame was detached/i.test(String(e && e.message))

async function executarAcoes(page, acoes, log) {
  for (const [i, a] of (acoes || []).entries()) {
    const quem = `ação ${i + 1} ${JSON.stringify(a).slice(0, 90)}`
    try {
      if (a.clicar) {
        const alvo = page.locator(a.clicar).first()
        if (a.opcional && !(await alvo.waitFor({ state: 'visible', timeout: 2500 }).then(() => true, () => false))) continue
        await alvo.click({ timeout: a.tempo || 15000 })
        await dormir(a.depois ?? 300)
      } else if (a.esperar != null) {
        await dormir(+a.esperar)
      } else if (a.avaliar) {
        try {
          await page.evaluate(`(async () => { ${a.avaliar}\n })()`)
        } catch (e) {
          if (!ehNavegacao(e)) throw e
        }
        await page.waitForLoadState('networkidle').catch(() => {})
        await dormir(a.depois ?? 300)
      } else if (a.tecla) {
        await page.keyboard.press(a.tecla); await dormir(a.depois ?? 200)
      } else if (a.focar) {
        await page.locator(a.focar).first().focus(); await dormir(100)
      } else if (a.rolar != null) {
        await page.evaluate((y) => window.scrollTo(0, y), +a.rolar); await dormir(200)
      } else if (a.recarregar) {
        await page.reload({ waitUntil: 'networkidle', timeout: 90000 }); await page.waitForSelector('.app-root', { timeout: 20000 })
        await esperarFontes(page); await dormir(a.depois ?? 900)
      } else if (a.ir) {
        await irPara(page, BASE + a.ir, { log }); await esperarFontes(page); await dormir(a.depois ?? 900)
      } else if (a.pw) {
        const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
        await new AsyncFunction('p', a.pw)(page)
      } else {
        throw new Error('ação desconhecida')
      }
    } catch (e) {
      throw new Error(`${quem}: ${String(e.message).split('\n')[0]}`)
    }
  }
}

/** % de pixels diferentes (canal mais diferente > 40) e o PNG de 3 colunas. */
function diferenca(fD, fA, saida) {
  const py = `
import sys
from PIL import Image, ImageChops, ImageDraw
d=Image.open(sys.argv[1]).convert('RGB'); a=Image.open(sys.argv[2]).convert('RGB')
W,H=d.size; a=a.resize((W,H)) if a.size!=(W,H) else a
diff=ImageChops.difference(d,a).convert('L').point(lambda v: 255 if v>40 else 0)
n=diff.histogram()[255]; pct=100*n/(W*H)
red=Image.new('RGB',(W,H),(255,40,40)); base=Image.blend(d,Image.new('RGB',(W,H),(0,0,0)),0.6)
mapa=Image.composite(red,base,diff)
out=Image.new('RGB',(W*3+40,H+40),(40,44,48)); dr=ImageDraw.Draw(out)
for i,(im,t) in enumerate([(d,'DESENHO'),(a,'APP'),(mapa,'DIFERENCAS %.2f%%'%pct)]):
    out.paste(im,(i*(W+20),40)); dr.text((i*(W+20)+6,12),t,fill=(255,255,255))
out.save(sys.argv[3]); print('%.4f %d'%(pct,n))
`
  const [pct, n] = execFileSync('python3', ['-c', py, fD, fA, saida]).toString().trim().split(' ')
  return { pct: +pct, pixels: +n }
}

/**
 * Uma comparação. o = { tela, rota, tema, paleta, momento, persona, premium, modo, preparo, preparoPagina,
 * acoes, altura, mouseFica, saida, tentativas, log }. Com { browser } reaproveita o navegador.
 */
async function comparar(o, { browser } = {}) {
  const tela = o.tela
  const tema = o.tema || 'petroleo'
  const paleta = o.paleta || PALETA_PADRAO[tema] || 'laranja'
  const altura = +(o.altura || alturaDoDesenho(tela))
  const largura = 390
  const log = o.log || null
  const dir = o.dir || SAIDA_DIR
  fs.mkdirSync(dir, { recursive: true })
  const unico = `${process.pid}-${Date.now().toString(36)}-${++seq}`
  const base = `${tela}-${tema}-${paleta}${o.momento ? '-' + o.momento : ''}${o.persona ? '-' + o.persona : ''}`
  const tmp = path.join(dir, `_desenho_${base}-${unico}.html`)
  const fD = path.join(dir, `_d_${base}-${unico}.png`)
  const fA = path.join(dir, `_a_${base}-${unico}.png`)
  const saida = o.saida || path.join(dir, base + '.png')
  fs.writeFileSync(tmp, htmlDoDesenho(tela, tema, paleta))
  const meu = !browser
  const b = browser || (await chromium.launch())
  const erros = []
  const t0 = Date.now()
  try {
    // desenho
    const cd = await b.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1 })
    try {
      const pd = await cd.newPage()
      await pd.goto('file://' + tmp, { waitUntil: 'networkidle', timeout: 90000 })
      await esperarFontes(pd)
      await dormir(300)
      await pd.screenshot({ path: fD })
    } finally { await cd.close() }
    // app (com repetição do lado inteiro se algo passageiro falhar no meio)
    const tentativas = o.tentativas || 3
    for (let i = 1; ; i++) {
      const ca = await b.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1 })
      erros.length = 0
      try {
        await ca.addInitScript((css) => {
          const por = () => {
            if (document.getElementById('__fid_parado')) return
            const s = document.createElement('style'); s.id = '__fid_parado'; s.textContent = css
            ;(document.head || document.documentElement).appendChild(s)
          }
          if (document.readyState === 'loading') document.addEventListener("DOMContentLoaded", por); else por()
        }, CSS_PARADO)
        const pa = await ca.newPage()
        pa.on('pageerror', (e) => erros.push(e.message.slice(0, 200)))
        await prepararApp(pa, { ...o, tema, paleta }, log)
        await irPara(pa, BASE + (o.rota || '/'), { log })
        await esperarFontes(pa)
        await dormir(900)
        await executarAcoes(pa, o.acoes, log)
        if (!o.mouseFica) { await pa.mouse.move(0, 0).catch(() => {}); await dormir(250) }
        await esperarFontes(pa)
        await pa.screenshot({ path: fA })
        break
      } catch (e) {
        if (i >= tentativas) throw e
        if (log) log(`  ${tela} ${tema}/${paleta}: ${String(e.message).split('\n')[0]} — repetindo (${i}/${tentativas})`)
        await dormir(3000 * i)
      } finally { await ca.close().catch(() => {}) }
    }
    const { pct, pixels } = diferenca(fD, fA, saida)
    return { tela, rota: o.rota || '/', tema, paleta, momento: o.momento || null, persona: o.persona || null, pct: Math.round(pct * 100) / 100, pctExata: pct, pixels, diferenca: pct.toFixed(2) + '%', imagem: saida, erros: [...new Set(erros)], ms: Date.now() - t0 }
  } finally {
    if (meu) await b.close().catch(() => {})
    for (const f of [tmp, fD, fA]) { try { fs.unlinkSync(f) } catch {} }
  }
}

/** Junta a receita (FIDELIDADE.json) com as opções explícitas. */
function opcoesDaReceita(entrada, extra = {}) {
  const o = {
    tela: entrada.tela, rota: entrada.rota, momento: entrada.momento || null, persona: entrada.persona || null,
    premium: !!entrada.premium, modo: entrada.modo || null, preparo: entrada.preparo || null,
    preparoPagina: entrada.preparoPagina || null, acoes: entrada.acoes || [], altura: entrada.altura || null,
    mouseFica: !!entrada.mouseFica,
  }
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== null) o[k] = v
  return o
}

module.exports = { comparar, lerReceitas, receitaDa, temasDa, opcoesDaReceita, htmlDoDesenho, portaAberta, PALETA_PADRAO, TEMAS_PADRAO, SAIDA_DIR, BASE, RAIZ }

if (require.main === module) {
  const a = process.argv.slice(2)
  const tem = (k) => a.includes('--' + k)
  const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined && !a[i + 1].startsWith('--') ? a[i + 1] : d }
  const tela = arg('tela')
  if (!tela) { console.error('falta --tela'); process.exit(1) }
  let o
  const explicito = {
    tela, rota: arg('rota'), momento: arg('momento'), persona: arg('persona'), premium: tem('premium') ? true : undefined,
    modo: arg('modo'), altura: arg('altura') ? +arg('altura') : undefined, saida: arg('saida'),
  }
  let tema = arg('tema')
  let paleta = arg('paleta')
  if (tem('receita')) {
    const entrada = receitaDa(tela, arg('receita'))
    o = opcoesDaReceita(entrada, explicito)
    if (!tema) { const [t, p] = temasDa(entrada)[0].split('/'); tema = t; paleta = paleta || p }
  } else {
    o = { ...explicito, rota: explicito.rota || '/', premium: !!explicito.premium }
  }
  o.tema = tema || 'petroleo'
  o.paleta = paleta || PALETA_PADRAO[o.tema] || 'laranja'
  o.log = (m) => console.error(m)
  comparar(o)
    .then((r) => console.log(JSON.stringify(r)))
    .catch((e) => { console.error(e.message); console.log(JSON.stringify({ tela, rota: o.rota, tema: o.tema, paleta: o.paleta, erro: e.message })); process.exit(2) })
}
