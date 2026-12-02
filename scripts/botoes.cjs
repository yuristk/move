// Detector de botão morto.
// Para cada rota (Yuri antes e depois da corrida, e a persona iniciante) lista os elementos interativos
// visíveis (a, button, [role=button|tab|switch|checkbox|radio|link|menuitem], input, select, textarea, label,
// summary e elementos com cursor:pointer) e clica em cada um, um por vez, numa página recém-aberta com o
// estado recém-semeado. Conta como efeito, em até 1,5 s: mudança de URL, mutação no DOM (fora do que já
// muda sozinho, como cronômetros), gravação do estado (window.__tb3.db / localStorage), download,
// navigator.share/clipboard (stub), window.open, seletor de arquivo, câmera/GPS (stub), diálogo, nova aba
// ou foco num campo de texto. Registra os "sem efeito" com rota, seletor e texto.
//
// Uso:
//   node scripts/botoes.cjs                    # 3 estados × todas as rotas
//   node scripts/botoes.cjs --filtro /passe    # só rotas que começam com /passe
//   node scripts/botoes.cjs --combo depois     # só um estado
// Saída: docs/relatorios/botoes.json e BOTOES.md (ou --saida <pasta>)
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const C = require('./_varredura-comum.cjs')

const a = process.argv.slice(2)
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d }
const FILTRO = arg('filtro', '')
const SO_COMBO = arg('combo', '')
const CONC = Math.max(1, Math.min(4, +arg('conc', 2)))
const SAIDA = path.resolve(C.RAIZ, arg('saida', 'docs/relatorios'))
const JANELA = +arg('janela', 1500) // ms para o efeito aparecer
const POR_ASSINATURA = 2 // itens repetidos de lista: testa os 2 primeiros
const MAX_POR_ROTA = 90

const COMBOS = [
  { persona: 'yuri', momento: 'antes', tema: 'petroleo' },
  { persona: 'yuri', momento: 'depois', tema: 'petroleo' },
  { persona: 'iniciante', tema: 'petroleo' },
].filter((c) => !SO_COMBO || C.combosNome(c).includes(SO_COMBO))

function rotasDoCombo(db) {
  const r = C.ESTATICAS.filter((x) => !x.startsWith('/demo/componentes'))
  const primeiro = (col) => (Array.isArray(db[col]) && db[col][0] ? db[col][0].id : null)
  const add = (x) => x && r.push(x)
  add(primeiro('tips') && `/dicas/${primeiro('tips')}`)
  const tipQuiz = (db.tips || []).find((t) => t.quiz)
  add(tipQuiz && `/dicas/${tipQuiz.id}`)
  add(primeiro('recipes') && `/receitas/${primeiro('recipes')}`)
  add(primeiro('professionals') && `/profissionais/${primeiro('professionals')}`)
  for (const g of (db.groups || []).slice(0, 2)) add(`/grupos/${g.id}`)
  add('/passe/nivel/40')
  add('/passe/nivel/1')
  for (const rw of (db.rewards || []).filter((x) => !['bloqueado', 'alcancado'].includes(x.estado)).slice(0, 3)) add(`/passe/resgate?premio=${encodeURIComponent(rw.id)}`)
  add(primeiro('routines') && `/rotinas/treino?rotina=${primeiro('routines')}`)
  add('/treinar/ao-vivo?sozinho=1')
  add('/premium/confirmar?plano=anual')
  return [...new Set(r)].filter((x) => !FILTRO || x.startsWith(FILTRO))
}

// ───────────── no navegador ─────────────
// init script: marca gravações do estado e prepara o observador de DOM
function instalarSensores() {
  window.__gravou = 0
  try {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) { if (k === 'tb3-demo' && window.__sensorLigado) window.__gravou++; return set.call(this, k, v) }
  } catch {}
}

function caminhoDe(el) {
  const p = []
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const pai = e.parentElement
    if (!pai) break
    p.unshift([...pai.children].indexOf(e))
  }
  return p.join('.')
}

/** Lista os candidatos visíveis na ordem do documento. */
function listarInterativos() {
  const SEL = 'a,button,[role=button],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=link],[role=menuitem],input:not([type=hidden]),select,textarea,label,summary'
  const FORTE = 'a,button,[role],input,select,textarea,summary'
  const visivel = (el) => {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: false, visibilityProperty: true })) return false
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return false
    if (r.right <= 0 || r.left >= window.innerWidth) return false
    return true
  }
  const cand = new Set()
  for (const el of document.querySelectorAll(SEL)) cand.add(el)
  for (const el of document.querySelectorAll('body *')) {
    if (cand.has(el)) continue
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue
    const cs = getComputedStyle(el)
    if (cs.cursor !== 'pointer') continue
    const pai = el.parentElement
    if (pai && getComputedStyle(pai).cursor === 'pointer') continue // herdou do pai
    cand.add(el)
  }
  const lista = []
  // folha de baixo aberta (modal): só o que está dentro dela pode ser tocado
  const folhas = [...document.querySelectorAll('#tb3-overlays .tb3-sheet-wrap')]
  const modal = folhas[folhas.length - 1] || null
  for (const el of cand) {
    if (!el.isConnected || !visivel(el)) continue
    if (modal && !modal.contains(el)) continue
    { const cs = getComputedStyle(el); if (cs.pointerEvents === 'none' || cs.opacity === '0') continue }
    // decorativo ou só para leitor de tela: não é alvo de toque
    if (el.closest('[aria-hidden=true],[inert],.tb3-sr')) continue
    { const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue }
    if (el.closest('.leaflet-control-attribution')) continue
    // descendente de outro candidato: só fica se for interativo "de verdade"
    const anc = el.parentElement && el.parentElement.closest(SEL)
    if (anc && cand.has(anc) && !el.matches(FORTE)) continue
    // input escondido dentro de um label (o label é o alvo)
    if (el.matches('input') && el.closest('label')) {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el)
      if (r.width <= 2 || r.height <= 2 || cs.opacity === '0' || el.classList.contains('tb3-sr')) continue
    }
    if (el.tagName === 'LABEL' && el.htmlFor && !el.querySelector('input,select,textarea') && !document.getElementById(el.htmlFor)) { /* label órfão: ainda testa */ }
    lista.push(el)
  }
  const txt = (el) => (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || el.value || el.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim().slice(0, 70)
  const sel = (el) => {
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
  window.__cands = lista
  return lista.map((el, i) => {
    const cls = [...el.classList].join(' ')
    const ativo = el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-current') === 'page' || el.getAttribute('aria-current') === 'true' ||
      (el.matches('input[type=radio],input[type=checkbox]') && el.checked) || /(^|\s)(sel|on|is-on|ativo|active|is-active|is-sel|atual)(\s|$)/.test(cls) || !!el.querySelector('input[type=radio]:checked')
    return {
      i,
      tag: el.tagName.toLowerCase(),
      tipo: el.getAttribute('type') || '',
      role: el.getAttribute('role') || '',
      href: el.getAttribute('href'),
      texto: txt(el),
      sel: sel(el),
      cls: cls.replace(/\b(is-[\w-]+|sel|on|ativo|active)\b/g, '').trim().slice(0, 60),
      ativo,
      desabilitado: !!el.disabled || el.getAttribute('aria-disabled') === 'true',
      naBarra: !!el.closest('.c-nav'),
      soCursor: !el.matches(SEL),
      temControle: !!el.querySelector('button,a[href],input,select,textarea,[role=switch],[role=button],[role=checkbox]'),
      naPrevia: !!el.closest('.c-scope,.c-mini,.c-wprev,[class*=previa],[class*=prev-],[data-previa]'),
      linhaDeLista: el.classList.contains('c-li'),
      caminho: (function c(e) { const p = []; for (; e && e !== document.body; e = e.parentElement) { const pai = e.parentElement; if (!pai) break; p.unshift([...pai.children].indexOf(e)) } return p.join('.') })(el),
    }
  })
}

/** Liga os sensores: observador de DOM que ignora o que já muda sozinho (caminhos ruidosos). */
function ligarSensores(ruido) {
  const ignorar = []
  for (const c of ruido || []) {
    let e = document.body
    for (const k of c.split('.').filter((x) => x !== '')) { e = e && e.children[+k]; if (!e) break }
    if (e) ignorar.push(e)
  }
  window.__mut = 0
  window.__mutAlvos = []
  window.__efeitos = []
  window.__gravou = 0
  window.__sensorLigado = true
  window.__focoAntes = document.activeElement
  window.__toasts = []
  if (window.__obs) window.__obs.disconnect()
  window.__obs = new MutationObserver((ms) => {
    for (const m of ms) {
      const alvo = m.target.nodeType === 1 ? m.target : m.target.parentElement
      if (!alvo) continue
      if (ignorar.some((x) => x.contains(alvo))) continue
      if (m.type === 'attributes' && /^(data-varredura|style)$/.test(m.attributeName) && alvo.closest('[data-tb3-ruido]')) continue
      window.__mut++
      if (window.__mutAlvos.length < 5) window.__mutAlvos.push((alvo.className && String(alvo.className).slice(0, 40)) || alvo.tagName)
      const t = alvo.closest && alvo.closest('.tb3-toast-host')
      if (t) window.__toasts.push((t.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 140))
    }
  })
  window.__obs.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })
}

/** Soma das posições de rolagem da janela e de toda caixa que rola (pra ver se o clique rolou a tela). */
function posicaoRolagem() {
  let t = window.scrollX * 7 + window.scrollY
  for (const el of document.querySelectorAll('.app-root,.c-screen,.tb3-sheet-body,[style*="overflow"],[class*="scroll"],[class*="faixa"],[class*="trilha"]')) t += el.scrollTop * 3 + el.scrollLeft * 11
  return Math.round(t)
}

function lerSensores() {
  const ae = document.activeElement
  const campo = ae && ae !== window.__focoAntes && (ae.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select,[contenteditable=true]'))
  // foco levado pra outro lugar (ex.: rolar até uma seção e focar nela)
  const alvo = window.__alvoClique
  const focoMovido = ae && ae !== document.body && ae !== window.__focoAntes && alvo && !alvo.contains(ae) && !ae.contains(alvo)
  const folha = [...document.querySelectorAll('.tb3-sheet')].map((s) => (s.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80))
  let rolou = false
  try { rolou = !!window.__posRol && Math.abs(window.__posRol() - (window.__rolAntes || 0)) > 4 } catch {}
  return { mut: window.__mut || 0, alvos: window.__mutAlvos || [], efeitos: window.__efeitos || [], gravou: window.__gravou || 0, foco: !!campo, focoMovido: !!focoMovido, rolou, toasts: [...new Set(window.__toasts || [])].filter(Boolean), folha }
}

/** Observa a página parada por um tempo e devolve os caminhos que mudaram sozinhos (cronômetros, animações). */
async function medirRuido(page, ms) {
  await page.evaluate(() => {
    window.__ruido = new Set()
    window.__ruidoGravou = 0
    const cam = (el) => { const p = []; for (let e = el; e && e !== document.body; e = e.parentElement) { const pai = e.parentElement; if (!pai) break; p.unshift([...pai.children].indexOf(e)) } return p.join('.') }
    window.__obsR = new MutationObserver((ms) => {
      for (const m of ms) {
        let alvo = m.target.nodeType === 1 ? m.target : m.target.parentElement
        if (!alvo) continue
        // sobe um nível: o contêiner do que muda sozinho
        if (m.type === 'childList' && alvo.parentElement && alvo.parentElement !== document.body) alvo = alvo.parentElement
        window.__ruido.add(cam(alvo))
      }
    })
    window.__obsR.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })
    window.__sensorLigado = true
    window.__gravou = 0
  })
  await page.waitForTimeout(ms)
  return page.evaluate(() => { window.__obsR.disconnect(); window.__sensorLigado = false; const r = { caminhos: [...window.__ruido].slice(0, 300), gravou: window.__gravou }; window.__gravou = 0; return r })
}

// ───────────── execução ─────────────
function assinatura(c) {
  const h = c.href ? C.padraoDe(c.href) || c.href.replace(/\d+/g, '#') : ''
  return [c.tag, c.role, c.tipo, c.cls.replace(/\d+/g, '#'), c.texto.replace(/\d+/g, '#').replace(/["“”].*$/, '').slice(0, 24), h].join('|')
}

async function abrir(page, url) {
  const resp = await C.gotoComRetentativa(page, url)
  await C.esperarApp(page, { extra: 450 })
  return resp
}

const comEfeito = new Set() // rota|assinatura que já teve efeito em algum estado

async function testarRota(ctx, rota, combo, estado, cacheGlobal, registro, apenas = null) {
  const page = await ctx.newPage()
  const erros = []
  const sinais = { download: 0, arquivo: 0, dialogo: 0, aba: 0, doc404: [], nav: [] }
  page.on('pageerror', (e) => erros.push(String(e.message || e).split('\n')[0].slice(0, 200)))
  page.on('download', (d) => { sinais.download++; d.cancel().catch(() => {}) })
  page.on('filechooser', () => sinais.arquivo++)
  page.on('dialog', (d) => { sinais.dialogo++; d.dismiss().catch(() => {}) })
  page.on('popup', (p) => { sinais.aba++; p.close().catch(() => {}) })
  // navegação do roteador do Next (busca RSC da rota nova): conta como efeito mesmo se a rota ainda compila
  page.on('request', (q) => {
    const h = q.headers()
    if ((h['rsc'] === '1' || /[?&]_rsc=/.test(q.url())) && !h['next-router-prefetch']) sinais.nav.push(q.url().replace(C.BASE, '').replace(/[?&]_rsc=[^&]*/, ''))
  })
  page.on('response', (r) => { if (r.request().resourceType() === 'document' && r.status() >= 400) sinais.doc404.push(`${r.status()} ${r.url().replace(C.BASE, '')}`) })
  const res = { rota, combo: C.combosNome(combo), pacote: C.pacoteDaRota(rota), total: 0, testados: 0, pulados: 0, desabilitados: 0, semEfeito: [], provavelOk: [], linhaSemAcao: [], naoAchados: [], coberto: [], erroAoClicar: [], erroDePagina: [], avisos: [], destinosRuins: [] }
  try {
    await abrir(page, C.BASE + rota)
    const ruido = await medirRuido(page, 1700)
    const dbRuidoso = ruido.gravou > 0
    if (dbRuidoso) res.avisos.push(`a tela grava o estado sozinha (${ruido.gravou}× em 1,7 s): o sinal "estado mudou" foi ignorado aqui`)
    let lista = await page.evaluate(listarInterativos)
    res.total = lista.length
    const porAssin = new Map()
    const fila = []
    for (const c of lista) {
      if (apenas) {
        // reteste: só os elementos pedidos, sem caches
        if (apenas.some((x) => x.sel === c.sel && x.texto === c.texto) || apenas.some((x) => x.texto === c.texto && x.tag === c.tag && x.texto)) { c.chaveRota = 'reteste'; fila.push(c) }
        continue
      }
      if (c.desabilitado) { res.desabilitados++; continue }
      const s = assinatura(c)
      const n = porAssin.get(s) || 0
      porAssin.set(s, n + 1)
      if (n >= POR_ASSINATURA) { res.pulados++; continue }
      // componentes que se repetem em toda tela (barra de baixo, links com o mesmo destino): uma vez por estado
      const chaveGlobal = c.naBarra ? 'barra|' + c.href + '|' + c.texto : c.tag === 'a' && c.href && c.href.startsWith('/') ? 'a|' + c.href + '|' + c.texto : null
      if (chaveGlobal) { if (cacheGlobal.has(chaveGlobal)) { res.pulados++; continue } cacheGlobal.add(chaveGlobal) }
      // nos outros estados, o mesmo elemento da mesma rota que já teve efeito não é clicado de novo
      const chaveRota = rota.split('?')[0] + '|' + s
      if (comEfeito.has(chaveRota)) { res.pulados++; continue }
      c.chaveRota = chaveRota
      fila.push(c)
    }
    if (fila.length > MAX_POR_ROTA) { res.avisos.push(`${fila.length} elementos: testados só os ${MAX_POR_ROTA} primeiros`); res.pulados += fila.length - MAX_POR_ROTA; fila.length = MAX_POR_ROTA }
    let sujo = false
    for (const c of fila) {
      if (sujo) {
        await abrir(page, C.BASE + rota)
        lista = await page.evaluate(listarInterativos)
        sujo = false
      } else {
        await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {})
        // a página continua "recém-aberta" (o clique anterior não fez nada): só remonta a lista de alvos
        lista = await page.evaluate(listarInterativos)
      }
      // acha o mesmo elemento na página nova (mesmo caminho e texto; senão, mesmo seletor e texto)
      const alvo = lista.find((x) => x.caminho === c.caminho && x.texto === c.texto) || lista.find((x) => x.sel === c.sel && x.texto === c.texto) || lista.find((x) => x.texto === c.texto && x.tag === c.tag && x.href === c.href)
      if (!alvo) { res.avisos.push(`não achei de novo: ${c.sel} "${c.texto}" (em ${page.url().replace(C.BASE, '')}, ${lista.length} alvos)`); res.naoAchados.push({ sel: c.sel, texto: c.texto, tag: c.tag }); sujo = true; continue }
      const urlAntes = page.url()
      const errosAntes = erros.length
      const s0 = { ...sinais, doc404: sinais.doc404.length, nav: sinais.nav.length }
      await page.evaluate(ligarSensores, ruido.caminhos)
      const handle = await page.evaluateHandle((i) => window.__cands[i], alvo.i)
      const el = handle.asElement()
      await el.evaluate((x, src) => { window.__alvoClique = x; window.__posRol = (0, eval)('(' + src + ')'); window.__rolAntes = window.__posRol(); window.__focoAntes = document.activeElement }, posicaoRolagem.toString()).catch(() => {})
      let modo = 'clique'
      try {
        if (c.tag === 'select') {
          modo = 'escolher opção'
          const ok = await el.evaluate((s) => {
            const atual = s.selectedIndex
            const outra = [...s.options].findIndex((o, k) => k !== atual && !o.disabled)
            if (outra < 0) return false
            s.selectedIndex = outra
            s.dispatchEvent(new Event('input', { bubbles: true }))
            s.dispatchEvent(new Event('change', { bubbles: true }))
            return true
          })
          if (!ok) { res.provavelOk.push({ sel: c.sel, texto: c.texto, motivo: 'select com uma opção só' }); continue }
        } else if (c.tag === 'input' && c.tipo === 'color') {
          modo = 'mudar cor'
          await el.evaluate((inp) => {
            const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
            set.call(inp, inp.value === '#123456' ? '#654321' : '#123456')
            inp.dispatchEvent(new Event('input', { bubbles: true }))
            inp.dispatchEvent(new Event('change', { bubbles: true }))
          })
        } else {
          await el.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {})
          await page.waitForTimeout(60)
          await el.evaluate((x, src) => { window.__alvoClique = x; window.__posRol = (0, eval)('(' + src + ')'); window.__rolAntes = window.__posRol() ; window.__focoAntes = document.activeElement }, posicaoRolagem.toString())
          await el.click({ timeout: 2500 })
        }
      } catch (e) {
        const msg = String(e.message || e)
        if (/intercepts pointer events/.test(msg)) {
          const quem = (msg.match(/<([^>]{1,120})>[^<]*intercepts pointer events/) || [])[1] || ''
          res.coberto.push({ sel: c.sel, texto: c.texto, por: quem.slice(0, 120) })
        } else if (!/Target closed|detached|navigat/i.test(msg)) {
          res.erroAoClicar.push({ sel: c.sel, texto: c.texto, erro: msg.split('\n')[0].slice(0, 160) })
        }
        modo = 'clique via JS'
        await el.evaluate((x) => x.click()).catch(() => {})
      }
      // espera o efeito (sai cedo se algo aconteceu)
      let efeito = null
      const t0 = Date.now()
      let ultimo = null
      while (Date.now() - t0 < JANELA) {
        await page.waitForTimeout(120)
        if (page.url() !== urlAntes) { efeito = 'url → ' + page.url().replace(C.BASE, ''); break }
        if (sinais.download > s0.download) { efeito = 'download'; break }
        if (sinais.arquivo > s0.arquivo) { efeito = 'seletor de arquivo'; break }
        if (sinais.dialogo > s0.dialogo) { efeito = 'diálogo'; break }
        if (sinais.aba > s0.aba) { efeito = 'nova aba'; break }
        if (sinais.nav.length > s0.nav) {
          // o roteador começou a navegar: espera a URL mudar (rota compilando no dev) por até 8 s
          await page.waitForURL((u) => u.toString() !== urlAntes, { timeout: 8000 }).catch(() => {})
          efeito = page.url() !== urlAntes ? 'url → ' + page.url().replace(C.BASE, '') : 'navegação iniciada → ' + sinais.nav[s0.nav]
          break
        }
        let l
        try { l = await page.evaluate(lerSensores) } catch { efeito = 'navegou'; break }
        ultimo = l
        if (l.efeitos.length) { efeito = 'aparelho: ' + l.efeitos.join(', '); break }
        if (l.gravou && !dbRuidoso) { efeito = 'estado gravado'; break }
        if (l.foco) { efeito = 'foco no campo'; break }
        if (l.rolou) { efeito = 'rolou a tela'; break }
        if (l.focoMovido) { efeito = 'foco levado a outro elemento'; break }
        if (l.mut > 0) { efeito = `DOM mudou (${l.mut}: ${l.alvos.slice(0, 2).join(', ')})`; /* espera um pouco por toasts */ await page.waitForTimeout(150); try { ultimo = await page.evaluate(lerSensores) } catch {} ; break }
      }
      res.testados++
      if (erros.length > errosAntes) res.erroDePagina.push({ sel: c.sel, texto: c.texto, erro: erros.slice(errosAntes).join(' | ').slice(0, 240) })
      if (sinais.doc404.length > s0.doc404) res.destinosRuins.push({ sel: c.sel, texto: c.texto, destino: sinais.doc404.slice(s0.doc404).join(', ') })
      if (efeito && efeito.startsWith('url → ')) {
        const destino = page.url().replace(C.BASE, '')
        const ruim = C.conferirHref(destino, estado.db)
        if (ruim) res.destinosRuins.push({ sel: c.sel, texto: c.texto, destino: `${destino} (${ruim})` })
      }
      const toasts = (ultimo && ultimo.toasts) || []
      for (const t of toasts) if (/em breve|indispon|não disponível|ainda não (dá|funciona)|simulad[oa] .*não/i.test(t)) res.avisos.push(`aviso suspeito depois de "${c.texto}": ${t}`)
      if (ultimo && ultimo.folha && ultimo.folha.some((f) => f.length < 3)) res.avisos.push(`folha vazia depois de "${c.texto}"`)
      if (efeito) {
        comEfeito.add(c.chaveRota)
        registro.push({ rota, combo: res.combo, sel: c.sel, texto: c.texto, modo, efeito, toast: toasts[0] || null })
        sujo = true
      } else {
        const item = { sel: c.sel, texto: c.texto, tag: c.tag, href: c.href, modo, soCursor: c.soCursor }
        if (c.ativo) res.provavelOk.push({ ...item, motivo: 'já estava selecionado' })
        else if (c.tag === 'label' && !c.texto) res.provavelOk.push({ ...item, motivo: 'label sem texto' })
        else if (c.soCursor && c.temControle) res.provavelOk.push({ ...item, motivo: 'linha com cursor de mão; o controle de dentro (chave/botão) é o alvo e foi testado à parte' })
        else if (c.soCursor && c.naPrevia) res.provavelOk.push({ ...item, motivo: 'peça de prévia (ilustração da tela), cursor herdado da classe' })
        else if (c.soCursor && c.linhaDeLista) res.linhaSemAcao.push(item)
        else res.semEfeito.push(item)
        // sem efeito nenhum: a página segue recém-aberta, não precisa recarregar
        sujo = modo !== 'clique'
      }
    }
  } catch (e) {
    res.avisos.push('falhou: ' + String(e.message || e).split('\n')[0].slice(0, 200))
  }
  await page.close().catch(() => {})
  return res
}

/** Reabre só os "sem efeito" do botoes.json com o detector atual e atualiza o relatório. */
async function reteste() {
  const arq = path.join(SAIDA, 'botoes.json')
  const rel = JSON.parse(fs.readFileSync(arq, 'utf8'))
  const browser = await chromium.launch()
  try {
    const ger = await browser.newContext({ viewport: { width: C.LARGURA, height: C.ALTURA } })
    const estados = {}
    for (const c of COMBOS) estados[C.combosNome(c)] = { c, ...(await C.gerarEstado(ger, c)) }
    await ger.close()
    for (const r of rel.rotas) {
      r.linhaSemAcao ||= []
      r.naoAchados ||= (r.avisos || []).map((x) => x.match(/^não achei de novo: (.*?) "(.*)" \(em /)).filter(Boolean).map((m) => ({ sel: m[1], texto: m[2], tag: '' }))
      r.avisos = (r.avisos || []).filter((x) => !x.startsWith('não achei de novo'))
      r.pedidos = [...r.semEfeito, ...r.naoAchados, ...(r.erroDePagina || []).map((x) => ({ sel: x.sel, texto: x.texto, tag: '' }))]
    }
    const alvos = rel.rotas.filter((r) => r.pedidos.length && estados[r.combo] && (!FILTRO || r.rota.startsWith(FILTRO)))
    process.stdout.write(`reteste: ${alvos.length} rotas, ${alvos.reduce((s, r) => s + r.semEfeito.length, 0)} elementos\n`)
    const porCombo = {}
    for (const r of alvos) (porCombo[r.combo] ||= []).push(r)
    for (const [nome, rs] of Object.entries(porCombo)) {
      const e = estados[nome]
      const ctx = await browser.newContext({ viewport: { width: C.LARGURA, height: C.ALTURA }, deviceScaleFactor: 1, hasTouch: false })
      await ctx.addInitScript(instalarSensores)
      await C.stubsDoAparelho(ctx)
      await C.semear(ctx, e.json)
      const fila = [...rs]
      const trabalhar = async () => {
        while (fila.length) {
          const r = fila.shift()
          const novo = await testarRota(ctx, r.rota, e.c, e, new Set(), rel.efeitos, r.pedidos)
          const antes = r.semEfeito.length
          r.semEfeito = novo.semEfeito
          r.linhaSemAcao = [...r.linhaSemAcao, ...novo.linhaSemAcao]
          r.naoAchados = novo.naoAchados
          r.avisos = [...r.avisos, ...novo.avisos.filter((x) => !r.avisos.includes(x))]
          delete r.pedidos
          r.provavelOk = [...r.provavelOk, ...novo.provavelOk]
          r.coberto = [...r.coberto, ...novo.coberto.filter((x) => !r.coberto.some((y) => y.sel === x.sel))]
          r.erroDePagina = novo.erroDePagina // os elementos com erro foram todos clicados de novo
          r.retestado = true
          process.stdout.write(`${nome} ${r.rota}: ${antes} → ${r.semEfeito.length} sem efeito\n`)
        }
      }
      await Promise.all(Array.from({ length: CONC }, trabalhar))
      await ctx.close()
    }
  } finally {
    await browser.close()
  }
  for (const r of rel.rotas) { delete r.pedidos; r.linhaSemAcao ||= []; r.naoAchados ||= [] }
  for (const k of ['semEfeito', 'provavelOk', 'coberto', 'erroDePagina', 'linhaSemAcao', 'naoAchados']) rel.totais[k] = rel.rotas.reduce((s, r) => s + r[k].length, 0)
  rel.retestadoEm = new Date().toISOString()
  fs.writeFileSync(arq, JSON.stringify(rel, null, 1))
  fs.writeFileSync(path.join(SAIDA, 'BOTOES.md'), markdown(rel))
  process.stdout.write(`ok: ${rel.totais.semEfeito} sem efeito depois do reteste\n`)
}

async function main() {
  fs.mkdirSync(SAIDA, { recursive: true })
  if (a.includes('--reteste')) return reteste()
  if (a.includes('--relatorio')) {
    const rel = JSON.parse(fs.readFileSync(path.join(SAIDA, 'botoes.json'), 'utf8'))
    fs.writeFileSync(path.join(SAIDA, 'BOTOES.md'), markdown(rel))
    return process.stdout.write('relatório refeito\n')
  }
  const browser = await chromium.launch()
  const inicio = Date.now()
  const rotas = []
  const efeitos = []
  try {
    const ger = await browser.newContext({ viewport: { width: C.LARGURA, height: C.ALTURA } })
    const estados = []
    for (const c of COMBOS) {
      const e = await C.gerarEstado(ger, c)
      estados.push({ c, ...e, rotas: rotasDoCombo(e.db) })
    }
    await ger.close()
    const total = estados.reduce((s, e) => s + e.rotas.length, 0)
    process.stdout.write(`${total} rotas em ${estados.length} estados\n`)
    let feitas = 0
    for (const e of estados) {
      const ctx = await browser.newContext({ viewport: { width: C.LARGURA, height: C.ALTURA }, deviceScaleFactor: 1, hasTouch: false })
      await ctx.addInitScript(instalarSensores)
      await C.stubsDoAparelho(ctx)
      await C.semear(ctx, e.json)
      const cache = new Set()
      const fila = [...e.rotas]
      const trabalhar = async () => {
        while (fila.length) {
          const rota = fila.shift()
          const r = await testarRota(ctx, rota, e.c, e, cache, efeitos)
          rotas.push(r)
          feitas++
          process.stdout.write(`${feitas}/${total} ${r.combo} ${rota}: ${r.testados} testados, ${r.semEfeito.length} sem efeito (${Math.round((Date.now() - inicio) / 1000)} s)\n`)
          if (feitas % 10 === 0) fs.writeFileSync(path.join(SAIDA, 'botoes.parcial.json'), JSON.stringify({ rotas, efeitos }))
        }
      }
      await Promise.all(Array.from({ length: CONC }, trabalhar))
      await ctx.close()
    }
  } finally {
    await browser.close()
  }
  const rel = {
    geradoEm: new Date().toISOString(),
    duracaoMin: Math.round((Date.now() - inicio) / 600) / 100,
    estados: COMBOS.map(C.combosNome),
    totais: {
      rotas: rotas.length,
      elementos: rotas.reduce((s, r) => s + r.total, 0),
      testados: rotas.reduce((s, r) => s + r.testados, 0),
      semEfeito: rotas.reduce((s, r) => s + r.semEfeito.length, 0),
      provavelOk: rotas.reduce((s, r) => s + r.provavelOk.length, 0),
      coberto: rotas.reduce((s, r) => s + r.coberto.length, 0),
      erroDePagina: rotas.reduce((s, r) => s + r.erroDePagina.length, 0),
    },
    rotas,
    efeitos,
  }
  fs.writeFileSync(path.join(SAIDA, 'botoes.json'), JSON.stringify(rel, null, 1))
  fs.writeFileSync(path.join(SAIDA, 'BOTOES.md'), markdown(rel))
  try { fs.unlinkSync(path.join(SAIDA, 'botoes.parcial.json')) } catch {}
  process.stdout.write(`ok: ${rel.totais.testados} cliques, ${rel.totais.semEfeito} sem efeito · ${path.join(SAIDA, 'BOTOES.md')}\n`)
}

function markdown(rel) {
  const L = []
  const t = rel.totais
  L.push('# Botões mortos (detector de clique)', '')
  L.push(`Gerado em ${rel.geradoEm} · ${rel.duracaoMin} min · estados: ${rel.estados.join(', ')}.`, '')
  L.push(`${t.rotas} rotas, ${t.elementos} elementos interativos visíveis, ${t.testados} clicados um por um (itens repetidos de lista e links iguais da barra testados uma vez).`, '')
  L.push('Efeito = em até 1,5 s mudou a URL (ou o roteador começou a navegar), o DOM (fora do que já muda sozinho, como cronômetros e o mapa), o estado salvo, a rolagem da tela, o foco (campo de texto ou seção), ou houve download, compartilhar/copiar, nova aba, seletor de arquivo ou de cor, câmera/GPS, wake lock, voz ou diálogo. Recursos do aparelho são simulados (stubs) e registrados.', '')
  L.push('Como rodar de novo: `node scripts/botoes.cjs` (ou `TB3_BASE=http://localhost:3200 node scripts/botoes.cjs` contra o build de produção); `--reteste` reabre só os "sem efeito"; `--relatorio` refaz este arquivo a partir do botoes.json.', '')
  L.push('| resultado | quantos |', '|---|---|')
  L.push(`| sem efeito | ${t.semEfeito} |`, `| provável ok (já selecionado) | ${t.provavelOk} |`, `| coberto por outro elemento | ${t.coberto} |`, `| erro de página ao clicar | ${t.erroDePagina} |`, '')
  // agrupa "sem efeito" por (pacote, seletor-sem-índice, texto)
  const grupos = new Map()
  for (const r of rel.rotas) for (const s of r.semEfeito) {
    const k = r.pacote + '|' + r.rota.split('?')[0] + '|' + s.texto
    if (!grupos.has(k)) grupos.set(k, { pacote: r.pacote, rota: r.rota, texto: s.texto, sel: s.sel, combos: new Set(), soCursor: s.soCursor, tag: s.tag })
    grupos.get(k).combos.add(r.combo)
  }
  L.push(`## Sem efeito (${grupos.size} agrupados)`, '')
  const gs = [...grupos.values()].sort((x, y) => x.pacote.localeCompare(y.pacote) || x.rota.localeCompare(y.rota))
  for (const g of gs) L.push(`- **${g.pacote}** \`${g.rota}\` · ${g.tag}${g.soCursor ? ' (só cursor:pointer)' : ''} "${g.texto.replace(/\|/g, '/')}" · \`${g.sel}\` · ${[...g.combos].join('; ')}`)
  L.push('')
  const sec = (titulo, campo, fmt) => {
    const it = []
    for (const r of rel.rotas) for (const x of r[campo] || []) it.push(fmt(r, x))
    if (!it.length) return
    L.push(`## ${titulo} (${it.length})`, '', ...[...new Set(it)], '')
  }
  sec('Linha de lista com cursor de mão e sem ação (a classe .c-li do c.css põe cursor:pointer em toda linha)', 'linhaSemAcao', (r, x) => `- **${r.pacote}** \`${r.rota}\` "${x.texto}"`)
  sec('Não testados (a tela mudou depois de recarregar)', 'naoAchados', (r, x) => `- \`${r.rota}\` (${r.combo}) "${x.texto}"`)
  sec('Erro de página ao clicar', 'erroDePagina', (r, x) => `- **${r.pacote}** \`${r.rota}\` (${r.combo}) "${x.texto}": ${x.erro}`)
  sec('Destino quebrado', 'destinosRuins', (r, x) => `- **${r.pacote}** \`${r.rota}\` (${r.combo}) "${x.texto}" → ${x.destino}`)
  sec('Coberto por outro elemento (o clique de verdade cai em outro)', 'coberto', (r, x) => `- **${r.pacote}** \`${r.rota}\` "${x.texto}" · \`${x.sel}\` coberto por \`${x.por}\``)
  sec('Erro do teste ao clicar', 'erroAoClicar', (r, x) => `- \`${r.rota}\` "${x.texto}": ${x.erro}`)
  sec('Provável ok', 'provavelOk', (r, x) => `- \`${r.rota}\` "${x.texto}" (${x.motivo})`)
  sec('Avisos', 'avisos', (r, x) => `- \`${r.rota}\` (${r.combo}): ${x}`)
  return L.join('\n')
}

main().catch((e) => { console.error(e); process.exit(1) })
