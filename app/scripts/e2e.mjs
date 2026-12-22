// e2e da ficha na nuvem, nos emuladores do Firebase (auth 9099, database 9000, hosting 5000).
// Porta .playwright-mcp/cloud-e2e.js (que rodava na V3) para o app React. As abas ainda não têm campos,
// então a ficha é lida e editada por window.__arc (só existe no build com VITE_EMULATORS=1) e o estado da
// nuvem é lido de #cloudLbl / #cloudBtn.
//
// Uso (na raiz do repositório):
//   VITE_EMULATORS=1 npm --prefix app run build
//   firebase emulators:exec --only auth,database,hosting --project intitulations "node app/scripts/e2e.mjs"
//   npm --prefix app run build   # deixa public/ no modo normal
import { chromium } from 'playwright'

const BASE = 'http://127.0.0.1:5000/'
const out = []
let failed = 0
const ok = (n, c, x) => {
  const line = (c ? 'OK    ' : 'FALHA ') + n + (c ? '' : ' -> ' + JSON.stringify(x))
  if (!c) failed++
  out.push(line)
  console.log(line)
}

const browser = await chromium.launch()
const contexts = []

// Um "aparelho": contexto novo (localStorage e login próprios). As regras do Doc (Firebase de produção)
// ficam fora do teste: a ficha abre com as embutidas, sem depender de rede.
const device = async (init) => {
  const ctx = await browser.newContext({ acceptDownloads: true })
  contexts.push(ctx)
  await ctx.route('**/arc_rules.json*', (r) => r.abort())
  const p = await ctx.newPage()
  p.errs = []
  p.downs = []
  p.on('pageerror', (e) => p.errs.push(e.message))
  p.on('download', (d) => p.downs.push(d.suggestedFilename()))
  await p.goto(BASE)
  if (init) {
    await p.evaluate((i) => localStorage.setItem('arc_v1', JSON.stringify(i)), init)
    await p.reload()
  }
  await p.waitForFunction(() => window.__arc?.ready && document.getElementById('cloudBtn')?.style.display === '', null, { timeout: 20000 })
  return p
}
const login = (p, sub) => p.evaluate((s) => window.__arc.signIn(s), sub)
const lbl = (p) => p.locator('#cloudLbl').textContent()
const waitLbl = async (p, t) => {
  try {
    await p.waitForFunction((t) => window.__arc?.ready && document.getElementById('cloudLbl').textContent.includes(t), t, { timeout: 15000 })
    return true
  } catch {
    return false
  }
}
const name = (p) => p.evaluate(() => window.__arc.sheet().name)
const edit = (p, patch) => p.evaluate((x) => window.__arc.update(x), patch)
const waitName = async (p, n) => {
  try {
    await p.waitForFunction((n) => window.__arc?.ready && window.__arc.sheet().name === n, n, { timeout: 15000 })
    return true
  } catch {
    return false
  }
}

let A, B
try {
  const u = 'jog' + Date.now()

  A = await device({ name: 'Kael', nivel: 3, inventory: [], classSkillAcquired: { 'X:a/b.c': true } })
  ok('deslogado mostra só neste aparelho', (await lbl(A)) === 'SÓ NESTE APARELHO', await lbl(A))
  await login(A, u)
  ok('primeiro login envia ficha', await waitLbl(A, 'SALVO NA NUVEM'), await lbl(A))

  B = await device(null)
  await login(B, u)
  ok('aparelho novo carrega a ficha', await waitName(B, 'Kael'), await name(B))
  ok('chave com / e . sobrevive', await B.evaluate(() => {
    const s = window.__arc.sheet()
    return s.classSkillAcquired['X:a/b.c'] === true && Array.isArray(s.inventory)
  }))
  await waitLbl(B, 'SALVO NA NUVEM')
  await edit(B, { name: 'Kael II' })
  ok('edição em B chega em A', await waitName(A, 'Kael II'), await name(A))
  await waitLbl(A, 'SALVO NA NUVEM')
  let navs = 0
  A.on('framenavigated', () => navs++)
  B.on('framenavigated', () => navs++)
  await A.waitForTimeout(5000)
  ok('sem recarregamento em ciclo', navs === 0, navs)

  // fechar a aba logo depois de editar: a página escondida envia já, sem esperar a pausa de 1,5 s
  const before = await A.evaluate(async (uid) => (await window.__arc.dbGet('arc_sheets/' + uid)).rev, await A.evaluate(() => window.__arc.uid()))
  await A.evaluate(() => {
    window.__arc.update({ name: 'Fechou rápido' })
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const sent = await A.evaluate(async ([uid, rev]) => {
    const t0 = Date.now()
    while (Date.now() - t0 < 1000) {
      const r = await window.__arc.dbGet('arc_sheets/' + uid)
      if (r && r.rev > rev) return { ms: Date.now() - t0, name: JSON.parse(r.json).name }
      await new Promise((z) => setTimeout(z, 50))
    }
    return null
  }, [await A.evaluate(() => window.__arc.uid()), before])
  ok('visibilitychange envia a edição sem esperar o atraso', sent?.name === 'Fechou rápido', sent)
  await A.evaluate(() => {
    delete document.hidden // volta ao getter da página
    document.dispatchEvent(new Event('visibilitychange'))
  })
  ok('a outra aba recebe a edição enviada ao esconder', await waitName(B, 'Fechou rápido'), await name(B))
  await waitLbl(A, 'SALVO NA NUVEM')
  await waitLbl(B, 'SALVO NA NUVEM')

  // conflito: B offline edita, A edita
  await B.evaluate(() => window.__arc.goOffline())
  await edit(B, { name: 'Offline B' })
  ok('offline avisa', await waitLbl(B, 'SEM INTERNET'), await lbl(B))
  await edit(A, { name: 'Online A' })
  await A.waitForTimeout(2500)
  await waitLbl(A, 'SALVO NA NUVEM')
  await B.evaluate(() => window.__arc.goOnline())
  await B.waitForSelector('.arc-dlg', { timeout: 15000 })
  ok('conflito pergunta', (await B.locator('.arc-dlg').textContent()).includes('Online A'))
  await B.keyboard.press('Escape')
  ok('Esc pausa sem decidir', (await waitLbl(B, 'NUVEM PAUSADA')) && (await name(B)) === 'Offline B')
  await B.locator('#cloudBtn').click()
  await B.locator('.arc-dlg-cancel').click()
  ok('manter a local vence e chega em A', await waitName(A, 'Offline B'), await name(A))
  ok('versão descartada foi baixada', B.downs.length === 1 && B.downs[0].includes('nuvem'), B.downs)

  // offline sem conflito + recarregar
  await B.evaluate(() => window.__arc.goOffline())
  await edit(B, { name: 'Fechou aba' })
  await B.reload()
  ok('pendente é enviado ao reabrir', await waitName(A, 'Fechou aba'), await name(A))

  // conta diferente no mesmo navegador
  await waitLbl(B, 'SALVO NA NUVEM')
  await B.locator('#cloudBtn').click()
  await waitLbl(B, 'SÓ NESTE APARELHO')
  await login(B, u + 'x')
  await B.waitForSelector('.arc-dlg', { timeout: 15000 })
  await B.locator('.arc-dlg-ok').click()
  await B.waitForTimeout(500)
  ok('outra conta começa em branco', (await waitName(B, '')) && (await waitLbl(B, 'SALVO NA NUVEM')), [await name(B), await lbl(B)])
  ok('ficha da 1a conta intacta', (await name(A)) === 'Fechou aba')

  // regras do banco
  const uidA = await A.evaluate(() => window.__arc.uid())
  const deny = await B.evaluate(async (uidA) => {
    const r = {}
    const ops = {
      ler: () => window.__arc.dbGet('arc_sheets/' + uidA),
      listar: () => window.__arc.dbGet('arc_sheets'),
      escrever: () => window.__arc.dbSet('arc_sheets/' + uidA, { rev: 1, json: '{}', at: 1 }),
      regras: () => window.__arc.dbSet('arc_rules', { a: 1 }),
    }
    for (const [k, f] of Object.entries(ops)) {
      try {
        await f()
        r[k] = 'PERMITIU'
      } catch {
        r[k] = 'negado'
      }
    }
    return r
  }, uidA)
  ok('outra conta não acessa ficha nem escreve regras', Object.values(deny).every((v) => v === 'negado'), deny)
  ok('campanha segue funcionando', await B.evaluate(() => window.__arc.dbSet('arc_campaigns/T/players/p', { _playerName: 'x', _lastSync: 1 }).then(() => true, () => false)))

  // foto grande: reduzida e salva (aparelho sem login, para não enviar a foto bruta à nuvem)
  const P = await device(null)
  const len = await P.evaluate(async () => {
    const c = document.createElement('canvas')
    c.width = 2400
    c.height = 1800
    const x = c.getContext('2d')
    const d = x.createImageData(2400, 1800)
    for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 255
    x.putImageData(d, 0, 0)
    const src = c.toDataURL('image/png')
    window.__arc.update({ photo: src })
    await new Promise((r) => setTimeout(r, 6000))
    return [src.length, window.__arc.sheet().photo.length, (JSON.parse(localStorage.getItem('arc_v1')).photo || '').length]
  })
  ok('foto reduzida e salva', len[1] < len[0] / 5 && len[1] === len[2], len)

  // nada grava na ficha salva enquanto o app ainda abre (regras lentas)
  const C = await device(null)
  await C.context().unroute('**/arc_rules.json*')
  await C.context().route('**/arc_rules.json*', async (r) => {
    await new Promise((z) => setTimeout(z, 2500))
    await r.abort()
  })
  await C.evaluate(() => localStorage.setItem('arc_v1', JSON.stringify({ name: 'Antiga', nivel: 5 })))
  await C.reload({ waitUntil: 'commit' })
  await C.waitForTimeout(1000)
  const during = await C.evaluate(() => JSON.parse(localStorage.getItem('arc_v1')).name)
  ok('abrir devagar não apaga a ficha (nada grava antes de montar)', during === 'Antiga' && (await waitName(C, 'Antiga')), during)

  ok('sem erros de JS', !A.errs.length && !B.errs.length && !P.errs.length && !C.errs.length, [A.errs, B.errs, P.errs, C.errs])
} catch (e) {
  failed++
  const line = 'PAROU: ' + e.message.split('\n')[0]
  out.push(line)
  console.log(line)
  for (const p of [A, B]) {
    if (!p) continue
    try {
      console.log(JSON.stringify(await p.evaluate(() => [document.getElementById('cloudLbl').textContent, window.__arc.sheet().name, localStorage.getItem('arc_cloud_meta')])), JSON.stringify(p.errs))
    } catch {
      /* página fechada */
    }
  }
} finally {
  for (const c of contexts) await c.close().catch(() => {})
  await browser.close()
}
const nOk = out.filter((l) => l.startsWith('OK')).length
console.log(`\n${nOk} OK, ${failed} FALHA`)
process.exit(failed ? 1 : 0)
