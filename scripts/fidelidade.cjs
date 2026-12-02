// Medição canônica de fidelidade: roda TODAS as receitas de docs/FIDELIDADE.json nos 8 temas
// (ou só no tema próprio do desenho) e grava docs/relatorios/fidelidade.json e docs/relatorios/FIDELIDADE.md.
// Uso:
//   node scripts/fidelidade.cjs                       tudo, 2 navegadores em paralelo
//   node scripts/fidelidade.cjs --par 1               um navegador só
//   node scripts/fidelidade.cjs --tela CPainel,CFeed  só essas telas (por id ou nome do desenho)
//   node scripts/fidelidade.cjs --tema neon           só esse tema (neon, simply/energia, ...; aceita lista)
//   node scripts/fidelidade.cjs --novo                começa o relatório do zero (sem isso, junta com o anterior)
//   node scripts/fidelidade.cjs --relatorio           só refaz o FIDELIDADE.md a partir do fidelidade.json
// A medição completa (423 medições) leva uns 45 min com --par 2: rode em segundo plano com tempo de sobra.
// Os motivos prováveis de cada diferença ficam em docs/relatorios/fidelidade-motivos.json e entram no .md.
// As imagens (desenho | app | diferenças) ficam em scratchpad/fidelidade/lote/<Tela>-<tema>-<paleta>.png.
// Uma tela que falha é registrada com o erro e a medição segue. O relatório é gravado a cada medição.
// Antes de cada medição confere o servidor (http://localhost:3000): se a porta ficar fechada por mais de
// 1 minuto, religa o servidor de desenvolvimento (next dev --turbopack -p 3000) e espera ele responder.
const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')
const { chromium } = require('playwright')
const { comparar, lerReceitas, temasDa, opcoesDaReceita, portaAberta, TEMAS_PADRAO, PALETA_PADRAO, BASE, RAIZ } = require('./comparar.cjs')

const SCRATCH = '/tmp/claude-0/-home-user/c1b2db4f-b1a2-5e90-9fa1-61320ca6c0e6/scratchpad'
const LOTE = path.join(SCRATCH, 'fidelidade/lote')
const LOG_SERVIDOR = path.join(SCRATCH, 'dev3000.log')
const REL_DIR = path.join(RAIZ, 'docs/relatorios')
const REL_JSON = path.join(REL_DIR, 'fidelidade.json')
const REL_MD = path.join(REL_DIR, 'FIDELIDADE.md')
const MOTIVOS = path.join(REL_DIR, 'fidelidade-motivos.json') // opcional: { "Tela": "motivo", "Tela|tema/paleta": "motivo" }
const RECICLAR = 20 // relança o navegador a cada N medições (memória)

const a = process.argv.slice(2)
const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined && !a[i + 1].startsWith('--') ? a[i + 1] : d }
const par = Math.max(1, Math.min(4, +arg('par', 2)))
const filtroTela = arg('tela') ? arg('tela').split(',').map((s) => s.trim()).filter(Boolean) : null
const filtroTema = arg('tema') ? arg('tema').split(',').map((s) => s.trim()).filter(Boolean) : null
const novo = a.includes('--novo')
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
const hora = () => new Date().toISOString().slice(11, 19)
const log = (m) => console.log(`[${hora()}] ${m}`)

const receitas = lerReceitas()
const LIMITE = receitas.limite ?? 0.3
const ORDEM_TEMAS = receitas.temas || TEMAS_PADRAO

function combina(combo, filtro) {
  const [t, p] = combo.split('/')
  return filtro.some((f) => (f.includes('/') ? f === combo : f === t || (f === 'energia' && p === 'energia')))
}

// ---------- fila ----------
const fila = []
for (const e of receitas.telas) {
  if (filtroTela && !filtroTela.includes(e.id) && !filtroTela.includes(e.tela)) continue
  for (const combo of temasDa(e)) {
    if (filtroTema && !combina(combo, filtroTema)) continue
    const [tema, paleta] = combo.split('/')
    fila.push({ e, tema, paleta: paleta || PALETA_PADRAO[tema] })
  }
}
const soRelatorio = a.includes('--relatorio')
if (!fila.length && !soRelatorio) { console.error('nada para medir (confira --tela e --tema)'); process.exit(1) }

// ---------- relatório (junta com o anterior, a não ser com --novo) ----------
let rel = { geradoEm: null, servidor: BASE, limite: LIMITE, temas: ORDEM_TEMAS, resultados: [] }
if (!novo && fs.existsSync(REL_JSON)) {
  try { rel = { ...rel, ...JSON.parse(fs.readFileSync(REL_JSON, 'utf8')) } } catch {}
}
const chave = (r) => `${r.id || r.tela}|${r.tema}/${r.paleta}`
// tira do relatório o que não tem mais receita
const ids = new Set(receitas.telas.map((e) => e.id))
rel.resultados = rel.resultados.filter((r) => ids.has(r.id || r.tela))

function gravar(r) {
  const k = chave(r)
  const i = rel.resultados.findIndex((x) => chave(x) === k)
  if (i >= 0) rel.resultados[i] = r; else rel.resultados.push(r)
  rel.geradoEm = new Date().toISOString()
  rel.limite = LIMITE
  rel.temas = ORDEM_TEMAS
  fs.mkdirSync(REL_DIR, { recursive: true })
  fs.writeFileSync(REL_JSON, JSON.stringify(ordenar(rel), null, 1) + '\n')
}

function ordenar(r) {
  const ordemTela = new Map(receitas.telas.map((e, i) => [e.id, i]))
  const ordemTema = new Map(ORDEM_TEMAS.map((t, i) => [t, i]))
  r.resultados.sort((x, y) => (ordemTela.get(x.id) ?? 999) - (ordemTela.get(y.id) ?? 999) || (ordemTema.get(`${x.tema}/${x.paleta}`) ?? 99) - (ordemTema.get(`${y.tema}/${y.paleta}`) ?? 99))
  return r
}

// ---------- servidor ----------
let religando = null
async function status(url) {
  try {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 60000)
    const r = await fetch(url, { signal: ctl.signal, redirect: 'manual' })
    clearTimeout(t)
    return r.status
  } catch { return 0 }
}

async function garantirServidor() {
  if (religando) return religando
  if ((await status(BASE + '/demo')) === 200) return
  let fechadaDesde = null
  const inicio = Date.now()
  while (Date.now() - inicio < 6 * 60000) {
    if ((await status(BASE + '/demo')) === 200) return
    if (await portaAberta()) { fechadaDesde = null; await dormir(3000); continue } // compilando: espera
    fechadaDesde = fechadaDesde || Date.now()
    if (Date.now() - fechadaDesde > 65000) {
      if (!religando) {
        religando = (async () => {
          log('servidor fora há mais de 1 minuto: religando next dev na porta 3000')
          const out = fs.openSync(LOG_SERVIDOR, 'a')
          const p = spawn('npx', ['next', 'dev', '--turbopack', '-p', '3000'], { cwd: RAIZ, detached: true, stdio: ['ignore', out, out] })
          p.unref()
          for (let i = 0; i < 90; i++) { await dormir(2000); if ((await status(BASE + '/demo')) === 200) { log('servidor de volta'); return } }
          log('o servidor não voltou em 3 minutos')
        })().finally(() => { religando = null })
      }
      await religando
      return
    }
    await dormir(5000)
  }
}

// ---------- execução ----------
const fmt = (n) => (n == null ? '—' : n.toFixed(2).replace('.', ','))
let feitos = 0
const total = fila.length
const t0 = Date.now()

async function medir(job, browser) {
  const { e, tema, paleta } = job
  await garantirServidor()
  const saida = path.join(LOTE, `${e.id}-${tema}-${paleta}.png`)
  const o = opcoesDaReceita(e, { tema, paleta, dir: LOTE, saida, log: (m) => log(m) })
  const base = { id: e.id, tela: e.tela, pacote: e.pacote, rota: e.rota, tema, paleta, momento: e.momento, persona: e.persona }
  try {
    const r = await comparar(o, { browser })
    return { ...base, pct: r.pct, pctExata: +r.pctExata.toFixed(4), pixels: r.pixels, imagem: r.imagem, errosDePagina: r.erros, ms: r.ms, medidoEm: new Date().toISOString() }
  } catch (err) {
    return { ...base, pct: null, erro: String(err.message).split('\n')[0].slice(0, 400), medidoEm: new Date().toISOString() }
  }
}

async function trabalhador(n) {
  let browser = null
  let usos = 0
  while (fila.length) {
    const job = fila.shift()
    if (!browser || !browser.isConnected() || usos >= RECICLAR) {
      if (browser) await browser.close().catch(() => {})
      browser = await chromium.launch()
      usos = 0
    }
    usos++
    let r = await medir(job, browser)
    if (r.erro && /Target.*closed|Browser.*closed|browser has been closed/i.test(r.erro)) {
      // o navegador caiu no meio: relança e tenta mais uma vez
      await browser.close().catch(() => {})
      browser = await chromium.launch(); usos = 1
      r = await medir(job, browser)
    }
    gravar(r)
    feitos++
    const resto = Math.round(((Date.now() - t0) / feitos) * (total - feitos) / 60000)
    log(`[${feitos}/${total}] w${n} ${job.e.id} ${job.tema}/${job.paleta}: ${r.erro ? 'ERRO ' + r.erro.slice(0, 160) : fmt(r.pct) + '%'}${r.pct > LIMITE ? '  <-- acima de ' + fmt(LIMITE) : ''}  (faltam ~${resto} min)`)
  }
  if (browser) await browser.close().catch(() => {})
}

function relatorioMD() {
  const motivos = fs.existsSync(MOTIVOS) ? JSON.parse(fs.readFileSync(MOTIVOS, 'utf8')) : {}
  const nomes = { 'petroleo/laranja': 'Petróleo', 'simply/grafite': 'Simply', 'simply/energia': 'Energia', 'pb/puro': 'PB', 'sobrio/laranja': 'Sóbrio', 'neon/limao': 'Neon', 'brasa/rosa': 'Brasa', 'dourada/ouro': 'Dourada' }
  const porChave = new Map(rel.resultados.map((r) => [chave(r), r]))
  const medidos = rel.resultados.filter((r) => r.pct != null)
  const acima = medidos.filter((r) => r.pct > LIMITE)
  const erros = rel.resultados.filter((r) => r.erro)
  const L = []
  L.push('# Fidelidade aos desenhos')
  L.push('')
  L.push(`Medição canônica de cada desenho (docs/telas/C*.html) contra a tela do app no **mesmo estado** do desenho (receitas em \`docs/FIDELIDADE.json\`), em cada tema. Gerado por \`node scripts/fidelidade.cjs\` em ${rel.geradoEm ? rel.geradoEm.replace('T', ' ').slice(0, 16) + ' UTC' : '—'}.`)
  L.push('')
  L.push(`- Medições: **${medidos.length}** · acima de ${fmt(LIMITE)}%: **${acima.length}** · com erro: **${erros.length}**`)
  L.push(`- % = pixels com diferença > 40 (no canal mais diferente) na janela 390 × altura do desenho. Imagens com 3 colunas (desenho, app, diferenças) em \`${LOTE}\`.`)
  L.push('- Valor em **negrito**: acima do limite. "—": o desenho não vale nesse tema (desenhos de tema próprio). "erro": a medição falhou (detalhe no fim).')
  L.push('')
  L.push(`| Tela | Pacote | ${ORDEM_TEMAS.map((t) => nomes[t] || t).join(' | ')} |`)
  L.push(`|---|---|${ORDEM_TEMAS.map(() => '---:').join('|')}|`)
  for (const e of receitas.telas) {
    const cel = ORDEM_TEMAS.map((t) => {
      const r = porChave.get(`${e.id}|${t}`)
      if (!temasDa(e).includes(t)) return '—'
      if (!r) return ' '
      if (r.erro) return 'erro'
      return r.pct > LIMITE ? `**${fmt(r.pct)}**` : fmt(r.pct)
    })
    L.push(`| ${e.id} | ${e.pacote} | ${cel.join(' | ')} |`)
  }
  L.push('')
  L.push(`## Acima de ${fmt(LIMITE)}%`)
  L.push('')
  if (!acima.length) L.push('Nenhuma.')
  for (const e of receitas.telas) {
    const rs = acima.filter((r) => r.id === e.id)
    if (!rs.length) continue
    L.push(`### ${e.id} · ${e.pacote} · \`${e.rota}\``)
    L.push('')
    L.push(`- Estado: ${e.estado || '—'}`)
    L.push(`- Medido: ${rs.map((r) => `${nomes[`${r.tema}/${r.paleta}`] || r.tema} ${fmt(r.pct)}%`).join(' · ')}`)
    const m = motivos[e.id]
    if (m) L.push(`- Motivo provável: ${m}`)
    for (const r of rs) { const mt = motivos[`${e.id}|${r.tema}/${r.paleta}`]; if (mt) L.push(`  - ${nomes[`${r.tema}/${r.paleta}`]}: ${mt}`) }
    for (const x of e.aceitas || []) L.push(`- Conhecida/aceita: ${x.diferenca} — ${x.motivo}`)
    L.push(`- Imagens: ${rs.map((r) => '`' + path.basename(r.imagem || '') + '`').join(', ')}`)
    L.push('')
  }
  if (erros.length) {
    L.push('## Erros')
    L.push('')
    for (const r of erros) L.push(`- ${r.id} ${r.tema}/${r.paleta}: ${r.erro}`)
    L.push('')
  }
  L.push('## Sem rota')
  L.push('')
  for (const s of receitas.semRota || []) L.push(`- **${s.tela}** (${s.pacote}): ${s.motivo}`)
  L.push('')
  L.push('## Não comparáveis (widgets do sistema do celular)')
  L.push('')
  for (const s of receitas.naoComparaveis || []) L.push(`- **${s.tela}**: ${s.motivo} No app: ${s.ondeNoApp}`)
  L.push('')
  L.push('## Como rodar')
  L.push('')
  L.push('```')
  L.push('node scripts/fidelidade.cjs                    # tudo (8 temas ou o tema próprio), 2 navegadores')
  L.push('node scripts/fidelidade.cjs --tela CFeed,CGrupo --tema neon,simply/energia')
  L.push('node scripts/comparar.cjs --tela CEditarPainel --receita --tema pb   # uma só, com a receita')
  L.push('```')
  L.push('')
  fs.writeFileSync(REL_MD, L.join('\n'))
}

;(async () => {
  if (soRelatorio) { relatorioMD(); log(`relatório refeito: ${REL_MD}`); return }
  fs.mkdirSync(LOTE, { recursive: true })
  log(`fidelidade: ${total} medições, ${par} em paralelo, servidor ${BASE}`)
  await garantirServidor()
  await Promise.all(Array.from({ length: Math.min(par, total) }, (_, i) => trabalhador(i + 1)))
  ordenar(rel)
  fs.mkdirSync(REL_DIR, { recursive: true })
  fs.writeFileSync(REL_JSON, JSON.stringify(rel, null, 1) + '\n')
  relatorioMD()
  const medidos = rel.resultados.filter((r) => r.pct != null)
  const acima = medidos.filter((r) => r.pct > LIMITE).length
  log(`fim em ${Math.round((Date.now() - t0) / 60000)} min: ${medidos.length} medidas, ${acima} acima de ${fmt(LIMITE)}%, ${rel.resultados.filter((r) => r.erro).length} com erro`)
  log(`relatório: ${REL_MD}`)
})().catch((e) => { console.error(e); process.exit(1) })
