// e2e da ficha na nuvem, nos emuladores do Firebase (auth 9099, database 9000, hosting 5000).
// Porta .playwright-mcp/cloud-e2e.js (que rodava na V3) para o app React. As edições são digitadas nos campos
// reais (#charName, #photoInput, a barra da campanha); window.__arc (só existe no build com VITE_EMULATORS=1)
// serve para entrar com uma conta de teste, ler o estado da ficha, ligar/desligar a rede e olhar o banco.
// O estado da nuvem é lido de #cloudLbl / #cloudBtn.
//
// Uso (na raiz do repositório):
//   VITE_EMULATORS=1 npm --prefix app run build
//   firebase emulators:exec --only auth,database,hosting --project intitulations "node app/scripts/e2e.mjs"
//   npm --prefix app run build   # deixa public/ no modo normal
import { chromium } from 'playwright'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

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
// digita o nome no campo da aba Ficha (o app abre nela): o mesmo caminho de uma edição de verdade
const typeName = (p, n) => p.locator('#charName').fill(n)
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
  await typeName(B, 'Kael II')
  ok('edição em B chega em A', await waitName(A, 'Kael II'), await name(A))
  await waitLbl(A, 'SALVO NA NUVEM')
  let navs = 0
  A.on('framenavigated', () => navs++)
  B.on('framenavigated', () => navs++)
  await A.waitForTimeout(5000)
  ok('sem recarregamento em ciclo', navs === 0, navs)

  // fechar a aba logo depois de editar: a página escondida envia já, sem esperar a pausa de 1,5 s
  const before = await A.evaluate(async (uid) => (await window.__arc.dbGet('arc_sheets/' + uid)).rev, await A.evaluate(() => window.__arc.uid()))
  await typeName(A, 'Fechou rápido')
  await A.evaluate(() => {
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
  await typeName(B, 'Offline B')
  ok('offline avisa', await waitLbl(B, 'SEM INTERNET'), await lbl(B))
  await typeName(A, 'Online A')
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
  await typeName(B, 'Fechou aba')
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
  // campanha: conecta pela barra do rodapé (sala, apelido, modal do Firebase), edita o nome e salva
  const G = await device(null)
  await G.locator('#syncRoomInp').fill('SALAE2E')
  await G.locator('#syncPlayerNameInp').fill('Jogador E2E')
  await G.getByRole('button', { name: '[ CONECTAR ]' }).click()
  await G.locator('#fbSetupModal').waitFor({ timeout: 5000 })
  await G.getByRole('button', { name: '[ SALVAR & CONECTAR ]' }).click()
  await G.getByRole('button', { name: '[ CONECTAR ]' }).click()
  let camp = false
  try {
    await G.waitForFunction(() => document.getElementById('syncLbl').textContent.includes('SINCRONIZADO'), null, { timeout: 15000 })
    await typeName(G, 'Heroi da Campanha')
    await G.getByRole('button', { name: '[ SALVAR ]' }).click()
    await G.waitForFunction(
      async () => Object.values((await window.__arc.dbGet('arc_campaigns/SALAE2E/players')) || {}).some((p) => p.charName === 'Heroi da Campanha'),
      null,
      { timeout: 15000 },
    )
    camp = true
  } catch {
    /* camp fica falso */
  }
  const players = Object.values((await G.evaluate(() => window.__arc.dbGet('arc_campaigns/SALAE2E/players'))) || {})
  ok('campanha: conecta pela barra, [ SALVAR ] envia o nome digitado', camp && players.some((p) => p._playerName === 'Jogador E2E' && p.charName === 'Heroi da Campanha'), [await G.locator('#syncLbl').textContent(), players])

  // Mestre: abre a ficha completa em ?ver=SALA/pid, só para leitura
  const pid = await G.evaluate(() => localStorage.getItem('arc_pid_SALAE2E'))
  const M = await device({ name: 'Ficha do Mestre' })
  await M.evaluate(() => {
    localStorage.setItem('arc_sync_room', 'SALAE2E')
    localStorage.setItem('arc_sync_name', 'Mestre')
    localStorage.setItem('arc_fb_config', '{"a":1}')
  })
  const store = () => M.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('arc_') && k !== 'arc_rules_cache').sort()))
  const before2 = await store()
  const open = () => M.goto(BASE + '?ver=' + encodeURIComponent('SALAE2E/' + pid))
  const see = (t) => M.getByText(t).first().waitFor({ timeout: 15000 }).then(() => true, () => false)
  await open()
  ok('mestre: sem login pede para entrar', await see('Entre com a conta Google do Mestre'))
  await login(M, u + 'gm')
  ok('mestre: conta comum é negada e vê o próprio UID', await see('UID desta conta: '))
  const gmUid = (await M.locator('[role=status]').textContent()).split('UID desta conta: ')[1].trim().split('[')[0].trim()
  const selfGm = await G.evaluate((x) => window.__arc.dbSet('arc_gms/' + x, true).then(() => 'PERMITIU', () => 'negado'), gmUid)
  ok('mestre: ninguém se promove a mestre pelo app', selfGm === 'negado', selfGm)
  // o dono do banco cadastra o mestre no console (no emulador, com o token de administrador)
  const adm = await fetch(`http://127.0.0.1:9000/arc_gms/${gmUid}.json?ns=intitulations-default-rtdb`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: 'true' })
  ok('mestre: cadastro no emulador', adm.ok, adm.status)
  await open()
  const nameShown = () => M.waitForFunction(() => document.getElementById('hdrName')?.textContent === 'HEROI DA CAMPANHA', null, { timeout: 15000 }).then(() => true, () => false)
  ok('mestre: vê a ficha do jogador', await nameShown())
  ok('mestre: campos e botões travados', await M.evaluate(() => [...document.querySelectorAll('.sheet-fs :is(input,select,textarea,button)')].every((e) => e.matches(':disabled'))))
  await M.locator('.pip, .degradpip').first().click()
  await M.getByRole('button', { name: 'NOTAS', exact: true }).click()
  ok('mestre: troca de aba', await M.locator('#tab-notas').isVisible())
  await M.getByRole('button', { name: 'FICHA', exact: true }).click()
  if (process.env.SHOT) await M.screenshot({ path: process.env.SHOT })
  await typeName(G, 'Heroi Atualizado')
  await G.getByRole('button', { name: '[ SALVAR ]' }).click()
  ok('mestre: mudança do jogador aparece sozinha', await M.waitForFunction(() => document.getElementById('hdrName')?.textContent === 'HEROI ATUALIZADO', null, { timeout: 15000 }).then(() => true, () => false))
  ok('mestre: nada gravado na ficha nem na campanha deste navegador', (await store()) === before2, [before2, await store()])
  const n = Object.keys(await G.evaluate(() => window.__arc.dbGet('arc_campaigns/SALAE2E/players'))).length
  ok('mestre: visualizar não cria jogador na campanha', n === 1, n)
  const spy = await G.evaluate((p) => window.__arc.dbGet('arc_campaign_sheets/SALAE2E/' + p).then(() => 'PERMITIU', () => 'negado'), pid)
  ok('ficha completa não é lida por quem não é mestre', spy === 'negado', spy)
  ok('mestre: sem erros de JS', !M.errs.length, M.errs)

  // foto grande escolhida no campo da aba Personagem: reduzida antes de gravar (aparelho sem login, para não enviar a foto à nuvem)
  const P = await device(null)
  const png = await P.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 1600
    c.height = 1200
    const x = c.getContext('2d')
    const d = x.createImageData(1600, 1200)
    for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 255
    x.putImageData(d, 0, 0)
    return c.toDataURL('image/png').split(',')[1]
  })
  await P.evaluate(() => {
    window.maxArc = 0
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === 'arc_v1') window.maxArc = Math.max(window.maxArc, v.length)
      return set.call(this, k, v)
    }
  })
  await P.getByRole('button', { name: 'PERSONAGEM', exact: true }).click()
  // por arquivo em disco: o playwright entrega o caminho ao navegador em vez de empurrar os bytes pelo protocolo
  const file = path.join(os.tmpdir(), 'arc-e2e-foto.png')
  fs.writeFileSync(file, Buffer.from(png, 'base64'))
  await P.locator('#photoInput').setInputFiles(file) // o navegador lê o arquivo depois: só apagar ao final
  const len = await P.evaluate(async () => {
    const t0 = Date.now()
    while (Date.now() - t0 < 15000 && !(window.__arc.sheet().photo || '').startsWith('data:image/webp')) await new Promise((r) => setTimeout(r, 100))
    await new Promise((r) => setTimeout(r, 500))
    return [window.__arc.sheet().photo.length, (JSON.parse(localStorage.getItem('arc_v1')).photo || '').length, window.maxArc, document.getElementById('charPhoto')?.getAttribute('src')?.length]
  })
  fs.rmSync(file, { force: true })
  ok('foto reduzida e salva', len[0] < png.length / 5 && len[0] === len[1] && len[2] < 400000 && len[3] === len[0], [png.length, len])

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
  const early = await C.evaluate(() => typeof window.__arc)
  ok('abrir devagar não apaga a ficha (nada grava antes de montar)', during === 'Antiga' && (await waitName(C, 'Antiga')), during)
  ok('a nuvem só inicia depois de a ficha montar', early === 'undefined', early)
  await typeName(C, 'Antiga editada')
  await C.waitForTimeout(300)
  ok('depois de abrir, digitar grava a ficha', (await C.evaluate(() => JSON.parse(localStorage.getItem('arc_v1')).name)) === 'Antiga editada')

  ok('sem erros de JS', !A.errs.length && !B.errs.length && !P.errs.length && !C.errs.length && !G.errs.length, [A.errs, B.errs, P.errs, C.errs, G.errs])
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
