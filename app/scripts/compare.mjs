// Paridade V3 x app novo, para cada ficha de teste (sintéticas em app/src/test/fixtures + fixtures-local/).
//   1. Abre a V3 (ARC_System_V3.html) e o app (public/index.html) com a mesma ficha em arc_v1, rede de
//      fora cortada: as regras vêm dos dados embutidos dos dois lados.
//   2. Captura as 7 abas de cada um e grava, em .playwright-mcp/parity/compare/<ficha>/ (fora do git),
//      <aba>-v3.png, <aba>-app.png e <aba>-lado.png (lado a lado), e imprime a diferença de pixels.
//   3. Confere o arc_v1:
//        a) abrir não grava nada (arc_v1 continua como entrou) nos dois;
//        b) o que cada um salvaria ao abrir sem editar (o arquivo de [ EXPORTAR ]) é igual;
//        c) depois de uma mesma edição de verdade (acrescentar texto ao nome) o arc_v1 gravado é igual.
//      As únicas diferenças aceitas são as listadas em ALLOWED, cada uma ligada a um item do arquivo
//      docs/superpowers/specs/2026-12-21-ficha-react-diferencas.md. Qualquer outra imprime o caminho da
//      chave e faz o script sair com código 1.
//
// Uso (na raiz):  npm --prefix app run build && node app/scripts/compare.mjs [nome-da-ficha ...]
import { chromium } from 'playwright'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const publicDir = path.join(root, 'public')
const outDir = path.join(root, '.playwright-mcp', 'parity', 'compare')

const TABS = ['FICHA', 'PERSONAGEM', 'TÍTULOS', 'CLASSES', 'ARSENAL', 'REGRAS', 'NOTAS']

// ── diferenças aceitas (item = número no arquivo de diferenças) ───────────────────────────────────
// Cada regra recebe o caminho da chave ("inventory[0].type"), o valor da V3, o do app e o valor que a ficha
// original tinha nessa chave. Devolve true se a diferença é a descrita no item.
const isEmpty = (v) => v === '' || v === null || v === undefined
const ALLOWED = [
  {
    item: 2,
    why: 'valor fora da lista fica no app (a V3 trocava por vazio ou pela primeira opção)',
    match: (p, v3, app, orig) =>
      app === orig &&
      /^(natureza|classe)$|^(implSup|implInf|implInt|implBli)\[\d+\]\.(qual|membro)$|^artifacts\[\d+\]\.cat$|^inventory\[\d+\]\.(type|action)$|^relations\[\d+\]\.rel$|^dotExtras\[\d+\]\.(effect|type)$|^multiclass\[\d+\]\.(cls|sk)$/.test(
        p,
      ),
  },
  { item: 3, why: 'rank inválido vira C ao abrir', match: (p, v3, app) => p === 'rank' && app === 'C' && isEmpty(v3) },
  {
    item: 4,
    why: 'ações e fala em 0 ficam 0 (a V3 trocava por 1)',
    match: (p, v3, app, orig) => /^(actPadrao|actBonus|actMov|actReacao|falaMax)$/.test(p) && app === 0 && v3 === 1 && orig === 0,
  },
  {
    item: 6,
    why: 'DoT incompleto ganha on e stacks',
    match: (p, v3, app) => /^dot(Sang|Queim|Env)\.(on|stacks)$/.test(p) && v3 === undefined,
  },
  {
    item: 7,
    why: 'a V3 perde a quebra de linha do começo da descrição (textarea via innerHTML)',
    match: (p, v3, app) =>
      /^(inventory|implSup|implInf|implInt|implBli|artifacts)\[\d+\]\.desc$/.test(p) &&
      typeof app === 'string' &&
      typeof v3 === 'string' &&
      /^\r?\n/.test(app) &&
      app.replace(/^\r?\n/, '') === v3,
  },
]

// ── comparação ────────────────────────────────────────────────────────────────────────────────────
const isObj = (v) => v !== null && typeof v === 'object'
const getPath = (o, p) => p.split(/[.\[\]]+/).filter(Boolean).reduce((x, k) => (isObj(x) ? x[k] : undefined), o)
// Lista de { path, v3, app } de tudo que difere (chave faltando de um lado também conta).
function diff(a, b, p = '', out = []) {
  if (isObj(a) && isObj(b) && Array.isArray(a) === Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    for (const k of keys) {
      const sub = Array.isArray(a) ? `${p}[${k}]` : p ? `${p}.${k}` : k
      diff(a[k], b[k], sub, out)
    }
  } else if (JSON.stringify(a) !== JSON.stringify(b)) {
    out.push({ path: p, v3: a, app: b })
  }
  return out
}
const short = (v) => {
  const s = JSON.stringify(v)
  return s === undefined ? '(ausente)' : s.length > 80 ? s.slice(0, 77) + '...' : s
}

// ── servidor estático: public/ + a V3 congelada em /v3.html ───────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x').pathname
    const file =
      url === '/v3.html'
        ? path.join(root, 'ARC_System_V3.html')
        : path.join(publicDir, url === '/' ? 'index.html' : decodeURIComponent(url))
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end('não achei')
      return
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' })
    fs.createReadStream(file).pipe(res)
  })
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)))
}

// ── fichas ────────────────────────────────────────────────────────────────────────────────────────
function listFixtures(filter) {
  const dirs = [path.join(root, 'app/src/test/fixtures'), path.join(root, 'fixtures-local')]
  const all = []
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.json') && !f.endsWith('.v3.json')) all.push({ name: f.replace(/\.json$/, ''), file: path.join(dir, f) })
    }
  }
  return filter.length ? all.filter((f) => filter.includes(f.name)) : all
}

// ── script ────────────────────────────────────────────────────────────────────────────────────────
if (!fs.existsSync(path.join(publicDir, 'index.html'))) {
  console.error('public/index.html não existe: rode `npm --prefix app run build` antes.')
  process.exit(1)
}
const bundle = fs
  .readdirSync(path.join(publicDir, 'assets'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => fs.readFileSync(path.join(publicDir, 'assets', f), 'utf8'))
  .join('\n')
if (bundle.includes('127.0.0.1:9099') || bundle.includes('__arc')) {
  console.error('public/ é um build de emulador (VITE_EMULATORS=1). Rode `npm --prefix app run build` sem a variável.')
  process.exit(1)
}

const filter = process.argv.slice(2)
const fixtures = listFixtures(filter)
if (!fixtures.length) {
  console.error('nenhuma ficha encontrada')
  process.exit(1)
}
fs.mkdirSync(outDir, { recursive: true })

const server = await serve()
const base = `http://127.0.0.1:${server.address().port}`
// Um Chromium por ficha: depois de muitas capturas inteiras seguidas ele passava a falhar em Page.captureScreenshot.
let browser = null
let failures = 0
const fail = (msg) => {
  failures++
  console.log('  FALHA ' + msg)
}

// Compara dois estados salvos; imprime as diferenças aceitas (com o item) e devolve as não aceitas.
function compareSaved(label, v3Obj, appObj, orig) {
  const found = diff(v3Obj, appObj)
  const used = new Map()
  const bad = []
  for (const d of found) {
    const rule = ALLOWED.find((r) => r.match(d.path, d.v3, d.app, getPath(orig, d.path)))
    if (rule) used.set(rule.item, (used.get(rule.item) ?? 0) + 1)
    else bad.push(d)
  }
  const acc = [...used.entries()].map(([i, n]) => `item ${i} x${n}`).join(', ')
  if (bad.length) {
    fail(`${label}: ${bad.length} diferença(s) não listada(s)`)
    for (const d of bad) console.log(`      ${d.path}: V3 = ${short(d.v3)} | app = ${short(d.app)}`)
  } else {
    console.log(`  OK    ${label}${acc ? ` (aceitas: ${acc})` : ''}`)
  }
}

// Nada pode travar em silêncio: passou do prazo, falha com o nome da etapa.
const within = (ms, what, p) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`travou em: ${what} (${ms} ms)`)), ms).unref())])

// Abre uma das duas versões numa página nova (contexto limpo, rede de fora cortada).
async function open(kind, raw) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  await ctx.route(/^https?:/, (r) => (new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort()))
  const page = await ctx.newPage()
  page.errs = []
  page.on('dialog', (d) => d.dismiss())
  page.on('pageerror', (e) => page.errs.push(e.message))
  const url = kind === 'v3' ? `${base}/v3.html` : `${base}/index.html`
  await page.goto(url)
  await page.evaluate((json) => localStorage.setItem('arc_v1', json), raw)
  await page.reload()
  if (kind === 'v3') await page.waitForFunction('ready === true', null, { timeout: 15000 })
  else await page.waitForFunction("document.querySelector('#tab-ficha')?.children.length > 0", null, { timeout: 15000 })
  await page.evaluate(() => document.fonts.ready)
  return { ctx, page }
}

const exportJson = async (page) => {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '[ EXPORTAR ]' }).click()])
  return JSON.parse(fs.readFileSync(await dl.path(), 'utf8'))
}
const stored = (page) => page.evaluate(() => localStorage.getItem('arc_v1'))

// Imagem lado a lado + % de pixels diferentes, desenhados numa página à parte.
// Uma página nova por imagem (e fechada ao fim): as capturas inteiras são enormes e acumulavam memória numa só.
async function sideBySide(helperCtx, a, b, file) {
  try {
    return await sideBySideOnce(helperCtx, a, b, file)
  } catch {
    return await sideBySideOnce(helperCtx, a, b, file) // máquina cheia de memória: uma segunda tentativa
  }
}
async function sideBySideOnce(helperCtx, a, b, file) {
  const helper = await helperCtx.newPage()
  const r = await within(90000, 'lado a lado', helper.evaluate(
    async ([a, b]) => {
      const load = (src) => new Promise((res) => Object.assign(new Image(), { onload() { res(this) }, src }))
      const [ia, ib] = await Promise.all([load(a), load(b)])
      const w = Math.max(ia.width, ib.width)
      const h = Math.max(ia.height, ib.height)
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = h
      const x = cv.getContext('2d', { willReadFrequently: true })
      x.drawImage(ia, 0, 0)
      const da = x.getImageData(0, 0, w, h).data
      x.clearRect(0, 0, w, h)
      x.drawImage(ib, 0, 0)
      const db = x.getImageData(0, 0, w, h).data
      let n = 0
      for (let i = 0; i < da.length; i += 4) {
        if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 48) n++
      }
      const both = document.createElement('canvas')
      both.width = ia.width + ib.width + 10
      both.height = h
      const y = both.getContext('2d')
      y.fillStyle = '#f0f'
      y.fillRect(0, 0, both.width, both.height)
      y.drawImage(ia, 0, 0)
      y.drawImage(ib, ia.width + 10, 0)
      return { png: both.toDataURL('image/png'), pct: (100 * n) / (w * h), hA: ia.height, hB: ib.height }
    },
    [a, b],
  ))
  await helper.close().catch(() => {})
  fs.writeFileSync(file, Buffer.from(r.png.split(',')[1], 'base64'))
  return r
}

try {
  // Falha de infraestrutura (Chromium sem memória: captura que estoura o prazo) repete a ficha uma vez.
  // As falhas de paridade (`fail`) da tentativa que deu erro são descartadas junto.
  const runFixture = async (fx) => {
    await browser?.close()
    browser = await chromium.launch()
    const helperCtx = await browser.newContext()
    console.log(`\n== ${fx.name}`)
    const raw = fs.readFileSync(fx.file, 'utf8')
    const dir = path.join(outDir, fx.name)
    fs.mkdirSync(dir, { recursive: true })
    const v3 = await open('v3', raw)
    const app = await open('app', raw)

    // 1) abas lado a lado
    for (const tab of TABS) {
      const shots = {}
      for (const [k, { page }] of [['v3', v3], ['app', app]]) {
        await page.getByRole('button', { name: tab, exact: true }).click()
        await page.waitForTimeout(800) // transições da V3 (barras: .4s)
        const file = path.join(dir, `${tab.toLowerCase()}-${k}.png`)
        const shoot = () => within(60000, `captura ${k} ${tab}`, page.screenshot({ path: file, fullPage: true }))
        shots[k] = (await shoot().catch(shoot)).toString('base64') // uma segunda tentativa: o Chromium às vezes recusa a primeira
      }
      const r = await sideBySide(helperCtx, 'data:image/png;base64,' + shots.v3, 'data:image/png;base64,' + shots.app, path.join(dir, `${tab.toLowerCase()}-lado.png`))
      console.log(`  aba ${tab.padEnd(10)} altura V3 ${r.hA}px, app ${r.hB}px, pixels diferentes ${r.pct.toFixed(1)}%`)
    }
    await v3.page.getByRole('button', { name: 'FICHA', exact: true }).click()
    await app.page.getByRole('button', { name: 'FICHA', exact: true }).click()

    // 2) arc_v1
    const [sv3, sapp] = [await stored(v3.page), await stored(app.page)]
    if (sv3 !== raw) fail('V3 gravou arc_v1 ao abrir')
    if (sapp !== raw) fail('app gravou arc_v1 ao abrir')
    if (sv3 === raw && sapp === raw) console.log('  OK    abrir não grava arc_v1 (nos dois)')

    const [e3, eApp] = [await exportJson(v3.page), await exportJson(app.page)]
    const orig = JSON.parse(raw)
    compareSaved('salvo ao abrir sem editar ([ EXPORTAR ])', e3, eApp, orig)

    // mesma edição de verdade nos dois: acrescenta texto ao nome e espera o salvamento
    for (const { page } of [v3, app]) {
      const cur = await page.locator('#charName').inputValue()
      await page.locator('#charName').fill(cur + ' Z')
      await page.waitForTimeout(1500)
    }
    const [w3, wApp] = [JSON.parse(await stored(v3.page)), JSON.parse(await stored(app.page))]
    compareSaved('arc_v1 depois de editar o nome', w3, wApp, orig)
    if (isObj(w3) && isObj(wApp) && w3.name !== wApp.name) fail(`nome salvo difere: V3 ${short(w3.name)} | app ${short(wApp.name)}`)

    // chaves da ficha original (inclusive desconhecidas) continuam no salvo do app
    const lost = isObj(orig) ? Object.keys(orig).filter((k) => !(k in wApp)) : []
    if (lost.length) fail('app perdeu chaves da ficha: ' + lost.join(', '))
    else console.log('  OK    nenhuma chave da ficha original se perdeu no app')

    for (const [k, { page }] of [['V3', v3], ['app', app]]) {
      if (page.errs.length) fail(`erro de JS na ${k}: ${page.errs.join(' | ')}`)
    }
    await v3.ctx.close()
    await app.ctx.close()
    await helperCtx.close()
  }
  for (const fx of fixtures) {
    const before = failures
    try {
      await runFixture(fx)
    } catch (e) {
      failures = before
      console.log(`  (travou: ${e.message.split('\n')[0]}; repetindo a ficha)`)
      await runFixture(fx)
    }
  }
} finally {
  await browser?.close()
  server.close()
}

console.log(failures ? `\n${failures} FALHA(S)` : '\nparidade OK')
console.log('capturas em ' + path.relative(root, outDir))
process.exit(failures ? 1 : 0)
