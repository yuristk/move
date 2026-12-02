// Peças comuns de scripts/varredura.cjs e scripts/botoes.cjs.
// - descobre as rotas estáticas pelos page.tsx de src/app;
// - gera o estado (localStorage 'tb3-demo') de cada combinação (persona, momento, modo, premium, tema...)
//   usando o atalho window.__tb3 do /demo, e semeia esse estado antes de cada página abrir;
// - monta as rotas dinâmicas pelos ids do estado (dicas, receitas, profissionais, grupos, níveis, prêmios...);
// - confere se um link interno aponta para uma rota que existe.
const fs = require('fs')
const path = require('path')

const RAIZ = path.resolve(__dirname, '..')
const BASE = process.env.TB3_BASE || 'http://localhost:3000'
const LARGURA = 390
const ALTURA = 844
const CHAVE = 'tb3-demo'

const PALETA_PADRAO = { petroleo: 'laranja', simply: 'grafite', pb: 'puro', sobrio: 'laranja', neon: 'limao', brasa: 'rosa', dourada: 'ouro' }

// ───────────── rotas ─────────────
/** Lista os padrões de rota a partir dos page.tsx (ignora grupos de rota "(x)" e pastas "_x"). */
function padroesDeRota() {
  const out = []
  const andar = (dir, partes) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) {
        if (e.name.startsWith('_') || e.name === 'api') continue
        const seg = /^\(.*\)$/.test(e.name) ? null : e.name
        andar(path.join(dir, e.name), seg ? [...partes, seg] : partes)
      } else if (/^page\.(t|j)sx?$/.test(e.name)) {
        out.push('/' + partes.join('/'))
      }
    }
  }
  andar(path.join(RAIZ, 'src/app'), [])
  return [...new Set(out)].sort()
}

function padraoParaRegex(p) {
  if (p === '/') return /^\/$/
  const r = p
    .split('/')
    .map((s) => (/^\[\[?\.\.\./.test(s) ? '.*' : /^\[.*\]$/.test(s) ? '[^/]+' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('/')
  return new RegExp('^' + r + '/?$')
}

const PADROES = padroesDeRota()
const ESTATICAS = PADROES.filter((p) => !p.includes('['))
const REGEX = PADROES.map((p) => [p, padraoParaRegex(p)])

/** Qual padrão de rota atende este caminho (ou null). */
function padraoDe(caminho) {
  const c = caminho.split('#')[0].split('?')[0] || '/'
  for (const [p, re] of REGEX) if (re.test(c)) return p
  return null
}

/** Confere se um href interno abre uma tela de verdade (rota existe e, se for de detalhe, o id existe no estado). */
function conferirHref(href, db) {
  if (!href || !href.startsWith('/') || href.startsWith('//')) return null
  const [semHash] = href.split('#')
  const [caminho, query = ''] = semHash.split('?')
  if (/^\/(fotos|icons|widgets|manifest|_next|favicon|apple-touch|demo\/)/.test(caminho) && !caminho.startsWith('/demo/componentes')) return null
  if (/\.(png|jpe?g|svg|webp|gif|ico|webmanifest|json|pdf|mp4)$/i.test(caminho)) return null
  const p = padraoDe(caminho)
  if (!p) return `rota inexistente (${caminho})`
  const id = decodeURIComponent(caminho.split('/').filter(Boolean).pop() || '')
  const has = (col) => Array.isArray(db?.[col]) && db[col].some((x) => x.id === id || x.slug === id)
  if (db) {
    if (p === '/dicas/[id]' && !has('tips')) return `dica inexistente (${id})`
    if (p === '/receitas/[id]' && !has('recipes')) return `receita inexistente (${id})`
    if (p === '/profissionais/[id]' && !has('professionals')) return `profissional inexistente (${id})`
    if (p === '/grupos/[id]' && !has('groups')) return `grupo inexistente (${id})`
    if (p === '/passe/nivel/[n]' && !(Number(id) >= 1 && Number(id) <= 50)) return `nível inexistente (${id})`
    const q = new URLSearchParams(query)
    if (q.get('premio') && caminho === '/passe/resgate' && !db.rewards?.some((r) => r.id === q.get('premio'))) return `prêmio inexistente (${q.get('premio')})`
    if (q.get('rotina') && !db.routines?.some((r) => r.id === q.get('rotina'))) return `rotina inexistente (${q.get('rotina')})`
    if (q.get('sessao') && !db.sessions?.some((r) => r.id === q.get('sessao'))) return `sessão inexistente (${q.get('sessao')})`
    if (q.get('grupo') && caminho !== '/boas-vindas' && !db.groups?.some((r) => r.id === q.get('grupo'))) return `grupo inexistente (${q.get('grupo')})`
  }
  return null
}

// ───────────── estado ─────────────
/**
 * combo: { persona: 'yuri'|'iniciante', momento, modo, premium, tema, paleta, texto, densidade, corLivre, claroEscuro }
 * Devolve { json, db } do estado semeado (o que fica em localStorage 'tb3-demo').
 */
async function gerarEstado(context, combo) {
  const p = await context.newPage()
  try {
    await p.addInitScript(() => {
      try { if (!sessionStorage.getItem('__limpo')) { localStorage.clear(); sessionStorage.setItem('__limpo', '1') } } catch {}
    })
    await gotoComRetentativa(p, BASE + '/demo')
    await p.waitForFunction(() => !!window.__tb3, null, { timeout: 60000 })
    const persona = combo.persona || 'yuri'
    await p.evaluate((pe) => window.__tb3.setPersona(pe), persona)
    await p.waitForFunction((pe) => window.__tb3.db.persona === pe && !!localStorage.getItem('tb3-demo'), persona, { timeout: 30000 })
    if (persona === 'yuri' && combo.momento && combo.momento !== 'antes') {
      await p.evaluate((m) => window.__tb3.moment(m), combo.momento)
      await p.waitForFunction((m) => window.__tb3.db.meta?.momento === m, combo.momento, { timeout: 30000 })
    }
    if (combo.premium) {
      await p.evaluate(() => window.__tb3.premium(true))
      await p.waitForFunction(() => (window.__tb3.db.purchases || []).some((x) => x.status === 'ativa'), null, { timeout: 30000 }).catch(() => {})
    }
    const s = {
      tema: combo.tema || 'petroleo',
      paleta: combo.paleta || PALETA_PADRAO[combo.tema || 'petroleo'],
      modoJogo: combo.modo || 'completo',
      texto: combo.texto || 'normal',
      densidade: combo.densidade || 'normal',
    }
    if (combo.corLivre) { s.paleta = 'livre'; s.corLivre = combo.corLivre }
    if (combo.claroEscuro) s.claroEscuro = combo.claroEscuro
    await p.evaluate((s) => window.__tb3.update((d) => { Object.assign(d.settings, s) }), s)
    await p.waitForFunction((s) => {
      const raw = localStorage.getItem('tb3-demo')
      if (!raw) return false
      const d = JSON.parse(raw)
      return Object.entries(s).every(([k, v]) => d.settings[k] === v)
    }, s, { timeout: 30000 })
    const json = await p.evaluate(() => localStorage.getItem('tb3-demo'))
    return { json, db: JSON.parse(json) }
  } finally {
    await p.close()
  }
}

/** Faz o contexto abrir toda página já com o estado semeado (cada carregamento recomeça do mesmo estado). */
async function semear(context, json) {
  await context.addInitScript((j) => {
    // página recém-aberta: só o estado semeado; preferências de tela guardadas por outras abas/cliques somem
    try {
      for (const k of Object.keys(localStorage)) if (k !== 'tb3-demo' && k !== 'tb3-viewer') localStorage.removeItem(k)
      sessionStorage.clear()
      localStorage.setItem('tb3-demo', j)
    } catch {}
  }, json)
}

/** Stubs de recursos do aparelho para não abrir diálogos de verdade e para registrar o uso. */
async function stubsDoAparelho(context) {
  await context.addInitScript(() => {
    window.__efeitos = []
    const marca = (t, extra) => { try { window.__efeitos.push(t + (extra ? ':' + String(extra).slice(0, 80) : '')) } catch {} }
    try {
      Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { marca('share', d && (d.title || d.text || d.url)); return Promise.resolve() } })
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    } catch {}
    try {
      const cb = { writeText: (t) => { marca('clipboard', t); return Promise.resolve() }, write: () => { marca('clipboard'); return Promise.resolve() }, readText: () => Promise.resolve('') }
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: cb })
    } catch {}
    const abrir = window.open
    window.open = function (u) { marca('window.open', u); return null }
    void abrir
    try { const ex = document.execCommand.bind(document); document.execCommand = (c, ...r) => { if (c === 'copy') marca('clipboard'); return ex(c, ...r) } } catch {}
    try {
      if (navigator.vibrate) navigator.vibrate = () => { marca('vibrate'); return true }
    } catch {}
    try {
      const md = navigator.mediaDevices
      if (md) md.getUserMedia = () => { marca('camera'); return Promise.reject(new DOMException('sem câmera no teste', 'NotFoundError')) }
    } catch {}
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition = (ok, err) => { marca('gps'); err && err({ code: 1, message: 'negado no teste' }) }
        navigator.geolocation.watchPosition = (ok, err) => { marca('gps'); err && err({ code: 1, message: 'negado no teste' }); return 1 }
      }
    } catch {}
    try {
      if (window.Notification) window.Notification.requestPermission = () => { marca('notificacao'); return Promise.resolve('denied') }
    } catch {}
    try {
      // clique programático em <a download> e em input file
      const clk = HTMLAnchorElement.prototype.click
      HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) { marca('download', this.getAttribute('download')); return } return clk.call(this) }
      const iclk = HTMLInputElement.prototype.click
      HTMLInputElement.prototype.click = function () { if (/^(file|color|date|time|datetime-local|month|week)$/.test(this.type)) { marca(this.type === 'file' ? 'arquivo' : 'seletor', this.type); return } return iclk.call(this) }
      if (HTMLInputElement.prototype.showPicker) {
        const sp = HTMLInputElement.prototype.showPicker
        HTMLInputElement.prototype.showPicker = function () { marca('picker', this.type); try { return sp.call(this) } catch {} }
      }
      if (HTMLDialogElement && HTMLDialogElement.prototype.showModal) {
        const sm = HTMLDialogElement.prototype.showModal
        HTMLDialogElement.prototype.showModal = function () { marca('dialog'); return sm.call(this) }
      }
      if (Element.prototype.requestFullscreen) Element.prototype.requestFullscreen = function () { marca('fullscreen'); return Promise.resolve() }
      if (navigator.wakeLock) navigator.wakeLock.request = () => { marca('wakelock'); return Promise.resolve({ released: false, type: 'screen', release() { return Promise.resolve() }, addEventListener() {}, removeEventListener() {} }) }
      if (window.speechSynthesis) window.speechSynthesis.speak = () => marca('voz')
    } catch {}
    window.alert = (m) => marca('alert', m)
    window.confirm = (m) => { marca('confirm', m); return true }
    window.prompt = (m) => { marca('prompt', m); return '' }
  })
}

/** Rotas dinâmicas (e com parâmetros) que existem para este estado. */
function rotasDinamicas(db, { completo = true } = {}) {
  const r = []
  const ids = (col) => (Array.isArray(db[col]) ? db[col].map((x) => x.id) : [])
  const lim = (a, n) => (completo ? a : a.slice(0, n))
  for (const id of lim(ids('tips'), 3)) r.push(`/dicas/${id}`)
  for (const id of lim(ids('recipes'), 2)) r.push(`/receitas/${id}`)
  for (const id of lim(ids('professionals'), 2)) r.push(`/profissionais/${id}`)
  for (const id of lim(ids('groups'), 2)) r.push(`/grupos/${id}`)
  const niveis = completo ? Array.from({ length: 50 }, (_, i) => i + 1) : [1, 10, 25, 40, 50]
  for (const n of niveis) r.push(`/passe/nivel/${n}`)
  for (const rw of db.rewards || []) {
    if (rw.estado === 'bloqueado' || rw.estado === 'alcancado') continue
    if (completo || r.filter((x) => x.startsWith('/passe/resgate')).length < 2) r.push(`/passe/resgate?premio=${encodeURIComponent(rw.id)}`)
  }
  for (const id of lim(ids('routines'), 1)) {
    r.push(`/rotinas?rotina=${id}`)
    r.push(`/rotinas/treino?rotina=${id}`)
  }
  for (const g of lim(ids('groups'), 1)) {
    r.push(`/desafios?grupo=${g}`)
    r.push(`/agenda?grupo=${g}`)
  }
  if (completo) {
    r.push('/desafios?aba=concluidos')
    for (const f of ['salvas', 'alimentacao', 'treino']) r.push(`/dicas?filtro=${f}`)
    for (const pl of ['passe', 'anual', 'digital']) r.push(`/premium/confirmar?plano=${pl}`)
    for (const t of Object.keys(PALETA_PADRAO)) r.push(`/personalizar/temas/previa?tema=${t}`)
    for (const so of ['iphone', 'android']) r.push(`/personalizar/widgets/catalogo?so=${so}`)
    for (const b of [1, 2, 3, 4, 5]) r.push(`/passe/lista?bloco=${b}`)
    r.push('/treinar/ao-vivo?sozinho=1')
    for (const m of ['corrida', 'caminhada', 'bike', 'academia', 'natacao']) r.push(`/personalizar/tela-treino?mod=${m}`)
    // sessões do usuário (próximas e de hoje) para ao vivo, academia e sala
    const meus = new Set((db.groupMembers || []).filter((m) => m.personId === db.meId).map((m) => m.grupoId))
    const sess = (db.sessions || []).filter((s) => meus.has(s.grupoId) && s.status !== 'encerrada' && s.status !== 'cancelada').sort((a, b) => (a.inicio < b.inicio ? -1 : 1)).slice(0, 4)
    for (const s of sess) {
      r.push(`/treinar/ao-vivo?sessao=${s.id}`)
      if (s.modalidade === 'academia') r.push(`/treinar/academia?sessao=${s.id}`)
      r.push(`/agenda?sessao=${s.id}`)
      if (s.codigo) {
        r.push(`/treinar?sala=${s.codigo}`)
        r.push(`/treinar/entrar?codigo=${s.codigo}`)
      }
    }
  }
  return [...new Set(r)]
}

// ───────────── navegação ─────────────
async function gotoComRetentativa(page, url, { tentativas = 4, timeout = 90000 } = {}) {
  let ultimo
  for (let i = 0; i < tentativas; i++) {
    try {
      const resp = await page.goto(url, { waitUntil: 'load', timeout })
      const st = resp ? resp.status() : 0
      // o servidor de dev dá 404/500 passageiro enquanto recompila
      if ((st === 404 || st >= 500) && i < tentativas - 1) { await page.waitForTimeout(2500); continue }
      return resp
    } catch (e) {
      ultimo = e
      await page.waitForTimeout(3000)
    }
  }
  if (ultimo) throw ultimo
  return null
}

/** Espera o app montar (DBProvider carregou o estado semeado e a tela pintou). */
async function esperarApp(page, { extra = 500 } = {}) {
  await page.waitForFunction(() => !!window.__tb3, null, { timeout: 30000 }).catch(() => {})
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {})
  await page.waitForTimeout(extra)
}

// ruído do servidor de dev (HMR, Fast Refresh, DevTools)
function consoleRuido(t) {
  return /\[HMR\]|\[Fast Refresh\]|Download the React DevTools|webpack-hmr|turbopack-hmr|_next\/webpack|hot-update|__nextjs_original-stack-frame|ws:\/\/localhost|WebSocket connection|Failed to load resource: net::ERR_ABORTED|tile\.openstreetmap|fonts\.(googleapis|gstatic)|sem câmera no teste|negado no teste/i.test(t)
}

function combosNome(c) {
  return [c.persona || 'yuri', c.persona === 'iniciante' ? null : c.momento || 'antes', c.modo || 'completo', c.premium ? 'premium' : null, c.tema || 'petroleo', c.paleta && c.paleta !== PALETA_PADRAO[c.tema || 'petroleo'] ? c.paleta : null, c.corLivre ? 'livre' + c.corLivre : null, c.texto && c.texto !== 'normal' ? 'txt-' + c.texto : null, c.densidade === 'compacto' ? 'compacto' : null, c.claroEscuro ? c.claroEscuro : null]
    .filter(Boolean)
    .join('/')
}

/** Pacote do docs/PACOTES.json dono de uma rota (pela pasta). */
const PACOTES = JSON.parse(fs.readFileSync(path.join(RAIZ, 'docs/PACOTES.json'), 'utf8'))
function pacoteDaRota(rota) {
  const p = padraoDe(rota) || rota.split('?')[0]
  const arq = p === '/' ? 'src/app/page.tsx' : 'src/app' + p.replace(/\/$/, '')
  let melhor = null
  for (const pk of PACOTES) {
    for (const pasta of pk.pastas) {
      const base = pasta.replace(/\/page\.tsx$/, '')
      const exato = pasta.endsWith('page.tsx')
      const ok = exato ? arq === base || arq + '/page.tsx' === pasta || (p === '/' && pasta === 'src/app/page.tsx') : arq === base || arq.startsWith(base + '/')
      if (ok && (!melhor || base.length > melhor.len)) melhor = { id: pk.id, len: base.length }
    }
  }
  if (melhor) return melhor.id
  if (p.startsWith('/demo')) return 'comum'
  if (p.startsWith('/rotinas')) return 'conteudo'
  if (p.startsWith('/agenda')) return 'grupos'
  if (p.startsWith('/passe/nivel')) return 'passe'
  if (p.startsWith('/personalizar/temas')) return 'personalizacao'
  if (p.startsWith('/personalizar/widgets')) return 'personalizacao'
  return 'comum'
}

module.exports = {
  RAIZ, BASE, LARGURA, ALTURA, CHAVE, PALETA_PADRAO, PADROES, ESTATICAS,
  padraoDe, conferirHref, gerarEstado, semear, stubsDoAparelho, rotasDinamicas,
  gotoComRetentativa, esperarApp, consoleRuido, combosNome, pacoteDaRota,
}
