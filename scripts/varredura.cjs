// Varredura do app inteiro no tamanho do celular (390 px).
// Abre TODAS as rotas (estáticas pelos page.tsx; dinâmicas pelos ids do estado) numa matriz de estados
// (momentos, personas, modos de jogo, Premium, temas, texto xg + compacto, cor livre) e registra em cada página:
// status HTTP, pageerror, console.error, rolagem horizontal, elementos fora da tela ou cortados,
// imagens quebradas, textos proibidos ou quebrados, links internos para rotas que não existem e
// alvos de toque menores que 44 px (aviso).
//
// Uso:
//   node scripts/varredura.cjs                  # matriz completa (≈ 40 min com 2 abas)
//   node scripts/varredura.cjs --rapido         # só petróleo, Yuri antes/depois e iniciante
//   node scripts/varredura.cjs --filtro /passe  # só rotas que começam com /passe
//   node scripts/varredura.cjs --conc 2 --saida docs/relatorios
// Precisa do servidor de dev em http://localhost:3000 (ou TB3_BASE). Saída: docs/relatorios/varredura.json e VARREDURA.md
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const C = require('./_varredura-comum.cjs')

const a = process.argv.slice(2)
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d }
const RAPIDO = a.includes('--rapido')
const FILTRO = arg('filtro', '')
const CONC = Math.max(1, Math.min(4, +arg('conc', 2)))
const SAIDA = path.resolve(C.RAIZ, arg('saida', 'docs/relatorios'))
const SO_COMBO = arg('combo', '') // filtra combos pelo nome (substring)
const PLANO = a.includes('--plano') // só lista quantas páginas cada estado abriria

// ───────────── matriz ─────────────
// todas as rotas (estáticas + todas as dinâmicas) em petróleo nos estados principais;
// rotas estáticas + amostra das dinâmicas nos modos, no Premium e em cada um dos outros temas.
const T = (tema, paleta) => ({ tema, paleta: paleta || C.PALETA_PADRAO[tema] })
const COMBOS = [
  // petróleo: tudo
  { persona: 'yuri', momento: 'antes', ...T('petroleo'), todas: true },
  { persona: 'yuri', momento: 'depois', ...T('petroleo'), todas: true },
  { persona: 'yuri', momento: 'domingo', ...T('petroleo'), todas: true },
  { persona: 'yuri', momento: 'fim', ...T('petroleo'), todas: true },
  { persona: 'iniciante', ...T('petroleo'), todas: true },
  // petróleo: modos e Premium
  { persona: 'yuri', momento: 'antes', modo: 'leve', ...T('petroleo') },
  { persona: 'yuri', momento: 'antes', modo: 'zen', ...T('petroleo') },
  { persona: 'yuri', momento: 'depois', modo: 'leve', ...T('petroleo') },
  { persona: 'yuri', momento: 'depois', modo: 'zen', ...T('petroleo') },
  { persona: 'yuri', momento: 'domingo', modo: 'leve', ...T('petroleo') },
  { persona: 'yuri', momento: 'fim', modo: 'zen', ...T('petroleo') },
  { persona: 'yuri', momento: 'antes', premium: true, ...T('petroleo') },
  { persona: 'yuri', momento: 'depois', premium: true, ...T('petroleo') },
  { persona: 'yuri', momento: 'fim', premium: true, ...T('petroleo') },
  { persona: 'iniciante', modo: 'leve', ...T('petroleo') },
  { persona: 'iniciante', modo: 'zen', ...T('petroleo') },
  // outros temas (Yuri antes, completo)
  { persona: 'yuri', momento: 'antes', ...T('simply') },
  { persona: 'yuri', momento: 'antes', ...T('simply', 'energia') },
  { persona: 'yuri', momento: 'antes', ...T('pb') },
  { persona: 'yuri', momento: 'antes', ...T('sobrio') },
  { persona: 'yuri', momento: 'antes', ...T('neon') },
  { persona: 'yuri', momento: 'antes', ...T('brasa') },
  { persona: 'yuri', momento: 'antes', ...T('dourada') },
  // texto extragrande + compacto (o caso que mais estoura largura)
  { persona: 'yuri', momento: 'antes', ...T('petroleo'), texto: 'xg', densidade: 'compacto' },
  { persona: 'yuri', momento: 'depois', ...T('neon'), texto: 'xg', densidade: 'compacto' },
  { persona: 'yuri', momento: 'antes', ...T('pb'), texto: 'xg', densidade: 'compacto' },
  { persona: 'yuri', momento: 'antes', ...T('dourada'), texto: 'xg', densidade: 'compacto' },
  { persona: 'iniciante', ...T('simply'), texto: 'xg', densidade: 'compacto' },
  // cor livre (azul escuro e amarelo claro: os dois extremos de contraste)
  { persona: 'yuri', momento: 'antes', ...T('petroleo'), corLivre: '#1E2A78' },
  { persona: 'yuri', momento: 'antes', ...T('simply'), corLivre: '#F5E663' },
  { persona: 'yuri', momento: 'depois', ...T('brasa'), corLivre: '#F5E663' },
  { persona: 'yuri', momento: 'antes', ...T('sobrio'), corLivre: '#1E2A78' },
]
const COMBOS_RAPIDO = [COMBOS[0], COMBOS[1], COMBOS[4]].map((c) => ({ ...c, todas: false }))

// ───────────── inspeção dentro da página ─────────────
function inspecionar() {
  const W = window.innerWidth
  const out = { url: location.pathname + location.search, titulo: document.title, scrollW: 0, fora: [], cortes: [], reticencias: 0, imgs: [], textos: [], links: [], toques: [], toquesN: 0 }
  const de = document.documentElement
  out.scrollW = Math.max(de.scrollWidth, document.body.scrollWidth)
  const sel = (el) => {
    if (!el || el === document.body) return 'body'
    const parts = []
    let e = el
    for (let i = 0; e && e !== document.body && i < 4; i++) {
      let s = e.tagName.toLowerCase()
      if (e.id) { s += '#' + e.id; parts.unshift(s); break }
      const cls = [...e.classList].filter((c) => !/^(is-|tb3-pulse)/.test(c)).slice(0, 2)
      if (cls.length) s += '.' + cls.join('.')
      const pai = e.parentElement
      if (pai) { const irm = [...pai.children].filter((x) => x.tagName === e.tagName); if (irm.length > 1) s += `:nth-of-type(${irm.indexOf(e) + 1})` }
      parts.unshift(s)
      e = e.parentElement
    }
    return parts.join(' > ')
  }
  const txt = (el) => (el.innerText || el.getAttribute('aria-label') || el.getAttribute('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 60)
  const visivel = (el) => {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
    const r = el.getBoundingClientRect()
    return r.width > 0.5 && r.height > 0.5
  }
  const temTextoProprio = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0)
  const INTER = 'a[href],button,[role=button],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=link],[role=menuitem],input:not([type=hidden]),select,textarea,summary'
  const todos = [...document.querySelectorAll('body *')]
  const vistos = new Set()
  for (const el of todos) {
    if (el.closest('.leaflet-container,[data-varredura-ignora],svg,.tb3-sr,script,style,noscript')) continue
    const inter = el.matches(INTER)
    const img = el.tagName === 'IMG'
    const texto = temTextoProprio(el)
    if (!inter && !img && !texto) continue
    if (!visivel(el)) continue
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    if (cs.position === 'fixed' && (r.right <= 0 || r.left >= W)) continue
    // dentro de uma faixa que rola de lado (carrossel desenhado)? então pode passar da tela.
    // Senão, recorta pelos contêineres com overflow escondido para saber o que aparece de fato.
    let rolaDeLado = false
    let vis = { l: r.left, r: r.right }
    let corteDe = null
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const pcs = getComputedStyle(p)
      if (/(auto|scroll)/.test(pcs.overflowX)) { rolaDeLado = true; break }
      const mascara = (pcs.maskImage && pcs.maskImage !== 'none') || (pcs.webkitMaskImage && pcs.webkitMaskImage !== 'none')
      if (mascara && /(hidden|clip)/.test(pcs.overflowX)) { rolaDeLado = true; break } // faixa com as pontas esmaecidas: o corte é o desenho
      if (/(hidden|clip)/.test(pcs.overflowX) && !p.classList.contains('c-screen') && !p.classList.contains('app-root') && !p.classList.contains('tb3-phone')) {
        const pr = p.getBoundingClientRect()
        const nl = Math.max(vis.l, pr.left), nr = Math.min(vis.r, pr.right)
        if ((nl > vis.l + 1.5 || nr < vis.r - 1.5) && !corteDe) corteDe = p
        vis = { l: nl, r: nr }
      }
    }
    const inteiroFora = vis.r <= 0 || vis.l >= W
    if (!rolaDeLado && !inteiroFora && vis.r > vis.l && (vis.r > W + 1.5 || vis.l < -1.5)) {
      const k = sel(el)
      if (!vistos.has(k)) { vistos.add(k); out.fora.push({ sel: k, texto: txt(el), esq: Math.round(vis.l), dir: Math.round(vis.r) }) }
    } else if (!rolaDeLado && !inteiroFora && corteDe && texto && !img) {
      const k = sel(el)
      if (!vistos.has(k)) { vistos.add(k); out.cortes.push({ sel: k, texto: txt(el), por: sel(corteDe), tipo: `cortado pelo contêiner (${Math.round(r.left)}…${Math.round(r.right)} visível ${Math.round(vis.l)}…${Math.round(vis.r)})` }) }
    }
    // texto que não cabe na própria caixa
    if (texto && !rolaDeLado) {
      const sw = el.scrollWidth, cw = el.clientWidth, sh = el.scrollHeight, ch = el.clientHeight
      const ox = cs.overflowX, oy = cs.overflowY
      if (cw > 0 && sw > cw + 1 && /(hidden|clip)/.test(ox)) {
        if (cs.textOverflow === 'ellipsis') out.reticencias++
        else { const k = sel(el); if (!vistos.has(k)) { vistos.add(k); out.cortes.push({ sel: k, texto: txt(el), tipo: `texto cortado na largura (${sw}>${cw})` }) } }
      }
      if (ch > 0 && sh > ch + 3 && /(hidden|clip)/.test(oy) && cs.webkitLineClamp === 'none' && !(cs.display || '').includes('box')) {
        const k = sel(el); if (!vistos.has(k)) { vistos.add(k); out.cortes.push({ sel: k, texto: txt(el), tipo: `texto cortado na altura (${sh}>${ch})` }) }
      }
    }
    // imagens quebradas
    if (img && el.complete && el.getAttribute('src') && el.naturalWidth === 0) out.imgs.push({ src: el.getAttribute('src'), sel: sel(el) })
    // alvos de toque
    if (inter && !el.closest('[aria-hidden=true]') && !el.disabled) {
      const pequeno = (r.width < 43.5 || r.height < 43.5) && !(el.tagName === 'INPUT' && /^(checkbox|radio)$/.test(el.type) && el.closest('label'))
      if (pequeno) {
        out.toquesN++
        if (out.toques.length < 12) out.toques.push({ sel: sel(el), texto: txt(el), w: Math.round(r.width), h: Math.round(r.height) })
      }
    }
  }
  // imagens de fundo quebradas são pegas pelas requisições que falham (fora daqui)
  // textos proibidos ou quebrados: texto visível + atributos + texto oculto do DOM
  const visivelTxt = document.body.innerText || ''
  const attrs = [...document.querySelectorAll('[alt],[title],[aria-label],[placeholder]')].map((e) => [e.getAttribute('alt'), e.getAttribute('title'), e.getAttribute('aria-label'), e.getAttribute('placeholder')].filter(Boolean).join(' | ')).join('\n')
  const partes = []
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && n.parentElement.closest('script,style,noscript,template') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) })
  for (let n = tw.nextNode(); n; n = tw.nextNode()) partes.push(n.textContent)
  const oculto = partes.join(' ')
  const REGRAS = [
    ['undefined', /\bundefined\b/],
    ['NaN', /\bNaN\b/],
    ['null', /\bnull\b/],
    ['[object Object]', /\[object Object\]/],
    ['Invalid Date', /Invalid Date/i],
    ['TODO', /\bTODO(:|\b(?!\s+[A-ZÀ-Ú]))/],
    ['lorem', /lorem ipsum|\blorem\b/i],
    ['em breve', /em breve/i],
    ['homologado', /homologad/i],
    ['Apple', /\bapple\b/i],
    ['Strava', /strava/i],
    ['sorteio', /sorte(io|ar|ado)/i],
    ['template', /\$\{|\{\{|\}\}/],
    ['Infinity', /\bInfinity\b/],
  ]
  const trecho = (s, re) => { const m = s.match(re); if (!m) return ''; const i = m.index; return s.slice(Math.max(0, i - 40), i + m[0].length + 40).replace(/\s+/g, ' ') }
  for (const [nome, re] of REGRAS) {
    for (const [onde, s0] of [['visível', visivelTxt], ['atributo', attrs], ['oculto', oculto]]) {
      const s = nome === 'sorteio' ? s0.replace(/(nada é|nada de|sem|não é|nunca|nenhum) sorteio/gi, '') : s0
      if (re.test(s)) { out.textos.push({ regra: nome, onde, trecho: trecho(s, re) }); break }
    }
  }
  out.links = [...new Set([...document.querySelectorAll('a[href]')].map((x) => x.getAttribute('href')))]
  out.hrefMortos = [...document.querySelectorAll('a[href="#"],a[href=""],a[href^="javascript:"]')].map((x) => ({ sel: sel(x), texto: txt(x) })).slice(0, 10)
  return out
}

// ───────────── execução ─────────────
async function visitar(context, rota, db) {
  const page = await context.newPage()
  const r = { rota, status: 0, urlFinal: null, pageerror: [], consoleError: [], requisicoes: [], ms: 0 }
  page.on('pageerror', (e) => r.pageerror.push(String(e.message || e).split('\n')[0].slice(0, 240)))
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const t = m.text()
    if (C.consoleRuido(t)) return
    r.consoleError.push(t.split('\n')[0].slice(0, 240))
  })
  page.on('response', (resp) => {
    const u = resp.url()
    if (!u.startsWith(C.BASE)) return
    if (resp.status() >= 400 && !/webpack-hmr|__nextjs|hot-update|\.map$/.test(u)) r.requisicoes.push(`${resp.status()} ${u.replace(C.BASE, '')}`)
  })
  page.on('requestfailed', (req) => {
    const u = req.url()
    if (!u.startsWith(C.BASE)) return
    const f = req.failure()?.errorText || ''
    if (/ERR_ABORTED/.test(f) || /webpack-hmr|__nextjs/.test(u)) return
    r.requisicoes.push(`falhou ${f} ${u.replace(C.BASE, '')}`)
  })
  const t0 = Date.now()
  try {
    const resp = await C.gotoComRetentativa(page, C.BASE + rota)
    r.status = resp ? resp.status() : 0
    await C.esperarApp(page, { extra: 700 })
    // rola até o fim e volta (imagens preguiçosas, elementos que entram ao rolar)
    await page.evaluate(async () => {
      const alvo = document.scrollingElement
      const h = alvo.scrollHeight
      for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 40)) }
      window.scrollTo(0, 0)
      await new Promise((ok) => setTimeout(ok, 250))
    })
    Object.assign(r, await page.evaluate(inspecionar))
    r.urlFinal = r.url
    r.linksRuins = (r.links || []).map((h) => [h, C.conferirHref(h, db)]).filter(([, e]) => e).map(([h, e]) => `${h} → ${e}`)
    delete r.links
  } catch (e) {
    r.erroScript = String(e.message || e).split('\n')[0].slice(0, 240)
  }
  r.ms = Date.now() - t0
  await page.close().catch(() => {})
  return r
}

async function main() {
  fs.mkdirSync(SAIDA, { recursive: true })
  if (a.includes('--relatorio')) {
    // refaz só o relatório a partir das páginas já abertas (varredura.paginas.json)
    const rs = JSON.parse(fs.readFileSync(path.join(SAIDA, 'varredura.paginas.json'), 'utf8'))
    const rel = resumir(rs, 0)
    const antigo = (() => { try { return JSON.parse(fs.readFileSync(path.join(SAIDA, 'varredura.json'), 'utf8')) } catch { return null } })()
    if (antigo) { rel.duracaoMin = antigo.duracaoMin; rel.geradoEm = antigo.geradoEm }
    fs.writeFileSync(path.join(SAIDA, 'varredura.json'), JSON.stringify(rel, null, 1))
    fs.writeFileSync(path.join(SAIDA, 'VARREDURA.md'), markdown(rel))
    process.stdout.write(`relatório refeito: ${rel.problemas.length} problemas\n`)
    return
  }
  const combos = (RAPIDO ? COMBOS_RAPIDO : COMBOS).filter((c) => !SO_COMBO || C.combosNome(c).includes(SO_COMBO))
  const browser = await chromium.launch()
  const resultados = []
  const inicio = Date.now()
  let feitas = 0
  try {
    // estados primeiro (um por combo)
    const geradorCtx = await browser.newContext({ viewport: { width: C.LARGURA, height: C.ALTURA } })
    const estados = []
    for (const c of combos) {
      const { json, db } = await C.gerarEstado(geradorCtx, c)
      const estaticas = C.ESTATICAS.filter((r) => !r.startsWith('/demo'))
      estaticas.push('/demo')
      const rotas = [...estaticas, ...C.rotasDinamicas(db, { completo: !!c.todas })].filter((r) => !FILTRO || r.startsWith(FILTRO))
      estados.push({ c, json, db, rotas })
      process.stdout.write(`estado ${C.combosNome(c)}: ${rotas.length} rotas\n`)
    }
    await geradorCtx.close()
    const total = estados.reduce((s, e) => s + e.rotas.length, 0)
    process.stdout.write(`total: ${total} páginas em ${estados.length} estados\n`)
    if (PLANO) { for (const e of estados) process.stdout.write(`${C.combosNome(e.c)}: ${e.rotas.filter((r) => /\[|\?|\/\w+\/[\w-]+\d/.test(r)).length} dinâmicas\n`); return }
    for (const e of estados) {
      const ctx = await browser.newContext({ viewport: { width: C.LARGURA, height: C.ALTURA }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })
      await C.stubsDoAparelho(ctx)
      await C.semear(ctx, e.json)
      const fila = [...e.rotas]
      const nome = C.combosNome(e.c)
      const trabalhar = async () => {
        while (fila.length) {
          const rota = fila.shift()
          const r = await visitar(ctx, rota, e.db)
          r.combo = nome
          r.pacote = C.pacoteDaRota(rota)
          resultados.push(r)
          feitas++
          if (feitas % 25 === 0) {
            const seg = (Date.now() - inicio) / 1000
            process.stdout.write(`${feitas}/${total} (${Math.round(seg)} s, ~${Math.round((seg / feitas) * (total - feitas))} s restantes)\n`)
            fs.writeFileSync(path.join(SAIDA, 'varredura.parcial.json'), JSON.stringify(resultados))
          }
        }
      }
      await Promise.all(Array.from({ length: CONC }, trabalhar))
      await ctx.close()
    }
  } finally {
    await browser.close()
  }
  fs.writeFileSync(path.join(SAIDA, 'varredura.paginas.json'), JSON.stringify(resultados))
  const relatorio = resumir(resultados, Date.now() - inicio)
  fs.writeFileSync(path.join(SAIDA, 'varredura.json'), JSON.stringify(relatorio, null, 1))
  fs.writeFileSync(path.join(SAIDA, 'VARREDURA.md'), markdown(relatorio))
  try { fs.unlinkSync(path.join(SAIDA, 'varredura.parcial.json')) } catch {}
  process.stdout.write(`ok: ${resultados.length} páginas · ${relatorio.problemas.length} problemas agrupados · ${path.join(SAIDA, 'VARREDURA.md')}\n`)
}

// ───────────── relatório ─────────────
// Achados que a revisão humana já conferiu e são o desenho (não defeito). Ficam numa seção à parte.
const CONHECIDOS = [
  { tipo: 'corte', rota: /^\/passe\/fim/, detalhe: /section\.c-card\.hi.*> a/, motivo: 'minitrilha com as pontas esmaecidas (máscara), igual ao CPasseFim' },
  { tipo: 'corte', rota: /./, detalhe: /left: -9\d{3}|\(-9\d{3}…/, motivo: 'pôster montado fora da tela para gerar a imagem (html-to-image)' },
]
function conhecido(tipo, rota, detalhe) {
  return CONHECIDOS.find((k) => k.tipo === tipo && k.rota.test(rota) && k.detalhe.test(detalhe))
}

function resumir(rs, ms) {
  const grupos = new Map()
  const add = (tipo, chave, detalhe, r, extra) => {
    const kc = conhecido(tipo, r.rota, detalhe)
    if (kc) { tipo = 'conhecido'; detalhe = `${detalhe} → ${kc.motivo}` }
    const k = tipo + '|' + chave
    if (!grupos.has(k)) grupos.set(k, { tipo, detalhe, rotas: new Set(), combos: new Set(), pacotes: new Set(), n: 0, exemplo: extra || null })
    const g = grupos.get(k)
    g.rotas.add(r.rota)
    g.combos.add(r.combo)
    g.pacotes.add(r.pacote)
    g.n++
  }
  for (const r of rs) {
    if (r.erroScript) add('erro', 'script:' + r.erroScript.slice(0, 80), `a página não terminou de abrir: ${r.erroScript}`, r)
    if (r.status && r.status >= 400) add('erro', 'http:' + r.status + r.rota.split('?')[0], `HTTP ${r.status}`, r)
    for (const e of r.pageerror) add('erro', 'pageerror:' + e.slice(0, 120), `pageerror: ${e}`, r)
    for (const e of r.consoleError) add('erro', 'console:' + e.replace(/\d+/g, '#').slice(0, 120), `console.error: ${e}`, r)
    for (const q of r.requisicoes || []) add(/\.(png|jpe?g|webp|svg|gif)/i.test(q) ? 'imagem' : 'erro', 'req:' + q, `requisição falhou: ${q}`, r)
    if (r.scrollW > C.LARGURA + 1) add('rolagem', 'scroll:' + r.rota.split('?')[0], `rolagem horizontal: a página tem ${r.scrollW}px de largura`, r)
    for (const f of r.fora || []) add('corte', 'fora:' + r.rota.split('?')[0] + f.sel, `sai da tela (${f.esq}…${f.dir}px): ${f.sel} "${f.texto}"`, r)
    for (const f of r.cortes || []) add('corte', 'corte:' + r.rota.split('?')[0] + f.sel, `${f.tipo}${f.por ? ' ' + f.por : ''}: ${f.sel} "${f.texto}"`, r)
    for (const i of r.imgs || []) add('imagem', 'img:' + i.src, `imagem quebrada: ${i.src}`, r)
    for (const t of r.textos || []) add('texto', 'txt:' + t.regra + ':' + t.trecho.replace(/\d+/g, '#').slice(0, 90), `texto '${t.regra}' (${t.onde}): …${t.trecho}…`, r)
    for (const l of r.linksRuins || []) add('link', 'link:' + l, `link interno quebrado: ${l}`, r)
    for (const l of r.hrefMortos || []) add('link', 'href#:' + r.rota.split('?')[0] + l.sel, `link sem destino (href="#"): ${l.sel} "${l.texto}"`, r)
    if (r.toquesN) add('toque', 'toque:' + r.rota.split('?')[0], `${r.toquesN} alvos de toque < 44 px (ex.: ${(r.toques || []).slice(0, 4).map((t) => `"${t.texto || t.sel}" ${t.w}×${t.h}`).join('; ')})`, r)
  }
  const problemas = [...grupos.values()]
    .map((g) => ({ tipo: g.tipo, detalhe: g.detalhe, pacotes: [...g.pacotes], rotas: [...g.rotas].slice(0, 40), nRotas: g.rotas.size, combos: [...g.combos].slice(0, 12), nCombos: g.combos.size, ocorrencias: g.n }))
    .sort((x, y) => ORDEM.indexOf(x.tipo) - ORDEM.indexOf(y.tipo) || y.nRotas - x.nRotas)
  const porCombo = {}
  for (const r of rs) {
    const c = (porCombo[r.combo] ||= { paginas: 0, comErro: 0, msMedio: 0 })
    c.paginas++
    c.msMedio += r.ms
    if (r.pageerror.length || r.consoleError.length || r.erroScript || r.status >= 400) c.comErro++
  }
  for (const c of Object.values(porCombo)) c.msMedio = Math.round(c.msMedio / c.paginas)
  return {
    geradoEm: new Date().toISOString(),
    duracaoMin: Math.round(ms / 600) / 100,
    paginas: rs.length,
    rotasDistintas: new Set(rs.map((r) => r.rota)).size,
    estados: porCombo,
    problemas,
    paginasComProblema: rs.filter((r) => r.erroScript || r.status >= 400 || r.pageerror.length || r.consoleError.length || (r.fora || []).length || (r.cortes || []).length || (r.imgs || []).length || (r.textos || []).length || (r.linksRuins || []).length || r.scrollW > C.LARGURA + 1),
  }
}
const ORDEM = ['erro', 'rolagem', 'corte', 'imagem', 'texto', 'link', 'toque', 'conhecido']

/** Rotas da tabela do docs/BRIEF-APP.md que não existem e desenhos docs/telas/C*.html sem rota no mapa do /demo. */
function faltando() {
  const out = []
  try {
    const brief = fs.readFileSync(path.join(C.RAIZ, 'docs/BRIEF-APP.md'), 'utf8')
    const tabela = brief.slice(brief.indexOf('## Rotas'), brief.indexOf('## Componentes comuns'))
    const rotas = [...tabela.matchAll(/`(\/[^`\s]*)`/g)].map((m) => m[1].split('?')[0])
    for (const r of new Set(rotas)) if (!C.PADROES.includes(r) && !C.padraoDe(r.replace(/\[[^\]]+\]/g, 'x'))) out.push(`rota da tabela do BRIEF-APP sem page.tsx: \`${r}\``)
    const mapa = fs.readFileSync(path.join(C.RAIZ, 'src/app/demo/mapa.ts'), 'utf8')
    const variantes = /^CPainel(Neon|Simply|Energia|PB|Sobrio|Brasa|Dourada|Claro)$|^CPasseLeve$/ // o mesmo Início/Passe em outro tema ou modo
    for (const t of fs.readdirSync(path.join(C.RAIZ, 'docs/telas')).filter((x) => /^C.*\.html$/.test(x)).map((x) => x.replace('.html', ''))) {
      if (!mapa.includes(`'${t}'`) && !variantes.test(t)) out.push(`desenho sem rota no mapa do /demo: ${t}`)
    }
  } catch (e) {
    out.push('não consegui conferir: ' + e.message)
  }
  return out
}

function markdown(rel) {
  const L = []
  L.push('# Varredura do app (390 px)', '')
  L.push(`Gerado em ${rel.geradoEm} · ${rel.paginas} páginas abertas (${rel.rotasDistintas} rotas distintas) em ${Object.keys(rel.estados).length} estados · ${rel.duracaoMin} min.`, '')
  L.push('Como rodar de novo: `node scripts/varredura.cjs` (matriz completa) ou `node scripts/varredura.cjs --rapido`. Contra o build de produção: `NEXT_DIST_DIR=.next-build npm run build`, `NEXT_DIST_DIR=.next-build npx next start -p 3200` e `TB3_BASE=http://localhost:3200 node scripts/varredura.cjs`. Os estados marcados com `[dev]` vieram de uma passada no servidor de desenvolvimento (avisos do React que só aparecem lá). Os detalhes de cada página estão em `varredura.json` (`paginasComProblema`) e `varredura.paginas.json`.', '')
  const porTipo = {}
  for (const p of rel.problemas) porTipo[p.tipo] = (porTipo[p.tipo] || 0) + 1
  L.push('## Resumo', '', '| tipo | problemas agrupados |', '|---|---|')
  for (const t of ORDEM) L.push(`| ${t} | ${porTipo[t] || 0} |`)
  L.push('')
  for (const t of ORDEM) {
    const ps = rel.problemas.filter((p) => p.tipo === t)
    if (!ps.length) continue
    L.push(`## ${t} (${ps.length})`, '')
    for (const p of ps.slice(0, t === 'toque' ? 80 : 200)) {
      L.push(`- **${p.pacotes.join(', ')}** · ${p.detalhe.replace(/\|/g, '\\|')}`)
      L.push(`  - ${p.nRotas} rota(s): ${p.rotas.slice(0, 8).map((r) => '`' + r + '`').join(', ')}${p.nRotas > 8 ? ' …' : ''} · ${p.nCombos} estado(s): ${p.combos.slice(0, 4).join('; ')}${p.nCombos > 4 ? ' …' : ''}`)
    }
    L.push('')
  }
  const f = faltando()
  L.push(`## Faltando (rotas e desenhos sem tela) (${f.length})`, '')
  if (!f.length) L.push('Nada: toda rota da tabela do BRIEF-APP existe e todo desenho C* tem rota no mapa do /demo.')
  for (const x of f) L.push(`- ${x}`)
  L.push('')
  L.push('## Estados', '', '| estado | páginas | com erro | ms médio |', '|---|---|---|---|')
  for (const [k, v] of Object.entries(rel.estados)) L.push(`| ${k} | ${v.paginas} | ${v.comErro} | ${v.msMedio} |`)
  L.push('')
  return L.join('\n')
}

main().catch((e) => { console.error(e); process.exit(1) })
