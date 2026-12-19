// Goal detail flow (local mode on :3111). Run: NODE_PATH=$(npm root -g) node scripts/goals-e2e.cjs
const { chromium } = require('playwright')
const assert = require('node:assert')
require('fs').mkdirSync('test-results/shots', { recursive: true })
;(async () => {
  const b = await chromium.launch()
  const errors = []
  for (const [name, vp] of [
    ['desktop', { width: 1280, height: 860 }],
    ['mobile', { width: 390, height: 844 }],
  ]) {
    const p = await (await b.newContext({ viewport: vp, colorScheme: 'dark' })).newPage()
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto('http://localhost:3111/')
    await p.getByRole('button', { name: /Carregar exemplo/ }).click()
    await p.waitForSelector('text=Agenda de hoje')
    await p.locator('nav a:visible, aside a:visible').filter({ hasText: /metas/i }).first().click()
    await p.getByRole('button', { name: /Abrir detalhes de Baixar o tempo/ }).click()
    await p.waitForSelector('.offcanvas.show >> text=Melhor marca')
    await p.waitForTimeout(500)
    await p.screenshot({ path: `test-results/shots/${name}-goal-detail.png` })
    await p.getByRole('button', { name: 'Editar' }).click()
    await p.waitForSelector('text=Editar meta')
    // clicking the card body also opens the detail
    await p.keyboard.press('Escape')
    console.log(name, 'ok')
  }
  console.log('errors:', errors)
  await b.close()
  assert.equal(errors.length, 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
