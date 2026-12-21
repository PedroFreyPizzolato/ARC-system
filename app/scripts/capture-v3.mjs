// Captura a referência da V3: para cada <pasta>/X.json (menos *.v3.json), abre a ARC_System_V3.html
// no Chromium, grava a ficha em arc_v1, recarrega, espera init() terminar e guarda ao lado
// X.v3.json = { saved, payload }:
//   saved   = o estado S depois que a V3 abriu a ficha (o que ela salvaria sem nenhuma edição)
//   payload = o que buildGMPayload('Teste') mandaria ao mestre (sem _lastSync, que muda a cada chamada)
// Uso: node app/scripts/capture-v3.mjs <pasta>
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const v3Url = pathToFileURL(path.resolve(here, '../../ARC_System_V3.html')).href

const dir = path.resolve(process.argv[2] ?? '')
if (!process.argv[2] || !fs.existsSync(dir)) {
  console.error('Uso: node app/scripts/capture-v3.mjs <pasta>')
  process.exit(1)
}
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !f.endsWith('.v3.json'))

const browser = await chromium.launch()
try {
  for (const f of files) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8')
    // contexto novo por ficha: localStorage limpo. Rede cortada: a V3 usa só as regras embutidas
    // (o resultado não depende do que estiver no Firebase naquele dia) e não espera o timeout de 4 s.
    const ctx = await browser.newContext()
    await ctx.route(/^https?:/, (r) => r.abort())
    const page = await ctx.newPage()
    page.on('dialog', (d) => d.dismiss())
    page.on('pageerror', (e) => console.error(`  [${f}] erro na página:`, e.message))
    await page.goto(v3Url)
    await page.evaluate((json) => localStorage.setItem('arc_v1', json), raw)
    await page.reload()
    await page.waitForFunction('ready === true', null, { timeout: 15000 })
    const saved = JSON.parse(await page.evaluate('JSON.stringify(S)'))
    const payload = await page.evaluate(() => buildGMPayload('Teste'))
    delete payload._lastSync
    const out = path.join(dir, f.replace(/\.json$/, '.v3.json'))
    fs.writeFileSync(out, JSON.stringify({ saved, payload }, null, 2) + '\n')
    console.log('capturado:', path.relative(process.cwd(), out))
    await ctx.close()
  }
} finally {
  await browser.close()
}
