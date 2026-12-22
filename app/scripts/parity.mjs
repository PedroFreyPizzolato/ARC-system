// Comparação visual V3 x app: abre as duas com a mesma ficha em arc_v1 (rede cortada, regras embutidas)
// e salva um screenshot de cada em .playwright-mcp/parity/ (fora do git).
// Uso: node app/scripts/parity.mjs <ficha.json> [aba=ficha] [url do app=http://localhost:5173/]
// Pré-requisito: `npm --prefix app run dev` rodando.
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const [, , sheetPath, tab = 'ficha', appUrl = 'http://localhost:5173/'] = process.argv
if (!sheetPath || !fs.existsSync(sheetPath)) {
  console.error('Uso: node app/scripts/parity.mjs <ficha.json> [aba] [url]')
  process.exit(1)
}
const raw = fs.readFileSync(sheetPath, 'utf8')
const out = path.join(root, '.playwright-mcp', 'parity')
fs.mkdirSync(out, { recursive: true })

const browser = await chromium.launch()
try {
  for (const [name, url, ready] of [
    ['v3', pathToFileURL(path.join(root, 'ARC_System_V3.html')).href, 'ready === true'],
    ['app', appUrl, "document.querySelector('#tab-ficha')?.children.length > 0"],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.route(/^https?:/, (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()))
    const page = await ctx.newPage()
    page.on('dialog', (d) => d.dismiss())
    page.on('pageerror', (e) => console.error(`[${name}] erro na página:`, e.message))
    await page.goto(url)
    await page.evaluate((json) => localStorage.setItem('arc_v1', json), raw)
    await page.reload()
    await page.waitForFunction(ready, null, { timeout: 15000 })
    await page.evaluate(() => document.fonts.ready)
    await page.getByRole('button', { name: tab.toUpperCase(), exact: true }).click()
    await page.waitForTimeout(800) // transições da V3 (barras: .4s)
    const file = path.join(out, `${name}-${tab}.png`)
    await page.screenshot({ path: file, fullPage: true })
    console.log('salvo:', path.relative(root, file))
    await ctx.close()
  }
} finally {
  await browser.close()
}
