const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch()
  const out = 'test-results/shots'
  require('fs').mkdirSync(out, { recursive: true })
  const errors = []
  for (const [name, vp] of [
    ['desktop', { width: 1280, height: 800 }],
    ['mobile', { width: 390, height: 844 }],
  ]) {
    const ctx = await b.newContext({ viewport: vp })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(name + ' pageerror ' + e.message))
    p.on('console', (m) => m.type() === 'error' && errors.push(name + ' console ' + m.text()))
    await p.goto('http://localhost:3111/')
    await p.getByRole('button', { name: /Carregar exemplo/ }).click()
    await p.waitForSelector('text=Progresso geral do ciclo')
    await p.screenshot({ path: `${out}/${name}-dashboard.png` })
    // navigate client side (memory data)
    for (const [label, file] of [
      ['metas', 'metas'],
      ['Atividades', 'atividades'],
      ['Finan', 'financeiro'],
    ]) {
      await p
        .locator(`nav[aria-label="Navegação"] a:visible, aside a:visible`)
        .filter({ hasText: new RegExp(label, 'i') })
        .first()
        .click()
      await p.waitForTimeout(300)
      await p.screenshot({ path: `${out}/${name}-${file}.png` })
    }
  }
  console.log('errors:', errors)
  await b.close()
})()
