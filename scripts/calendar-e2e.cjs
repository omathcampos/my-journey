// Calendar flows against the app running in local mode on :3111. Run: NODE_PATH=$(npm root -g) node scripts/calendar-e2e.cjs
const { chromium } = require('playwright')
const assert = require('node:assert')
const out = 'test-results/shots'
require('fs').mkdirSync(out, { recursive: true })
;(async () => {
  const b = await chromium.launch()
  const errors = []
  for (const [name, vp] of [
    ['desktop', { width: 1280, height: 860 }],
    ['mobile', { width: 390, height: 844 }],
  ]) {
    const p = await (await b.newContext({ viewport: vp })).newPage()
    p.on('pageerror', (e) => errors.push(`${name} ${e.message}`))
    p.on('console', (m) => m.type() === 'error' && errors.push(`${name} ${m.text()}`))
    await p.goto('http://localhost:3111/')
    await p.getByRole('button', { name: /Carregar exemplo/ }).click()
    await p.waitForSelector('text=Agenda de hoje')
    const link = (re) => p.locator('nav a:visible, aside a:visible').filter({ hasText: re }).first()
    const go = async (re) => {
      await link(re).click()
      await p.waitForTimeout(250)
    }

    // quick add from dashboard: registered today => realizada
    await p.getByLabel('Título da atividade').fill('Caminhada')
    await p.getByRole('button', { name: 'Adicionar', exact: true }).click()
    await p.waitForSelector('[data-testid=activity] >> text=Caminhada')
    assert.equal(await p.locator('[data-testid=activity][data-status=realizada]').count(), 1)
    // complete a planned one from dashboard
    await p.getByRole('button', { name: 'Concluir Musculação' }).click()
    await p.waitForSelector('[data-testid=activity][data-status=planejada] >> text=Musculação', {
      state: 'detached',
    })

    // calendar
    await go(/Calend|Agenda/i)
    await p.waitForSelector('text=Adicionar atividade')
    await p.screenshot({ path: `${out}/${name}-calendar-month.png` })
    // pick today, add planned future activity via full form with weekly recurrence
    await p.getByRole('button', { name: 'Adicionar atividade' }).click()
    await p.getByLabel('O que é').fill('Musculação semanal')
    await p.locator('label[for=a-repeat]').click()
    for (const d of ['Seg', 'Qua', 'Sex']) await p.getByRole('button', { name: d, exact: true }).click()
    await p.getByRole('button', { name: 'Criar série' }).click()
    await p.waitForSelector('text=atividades criadas')
    // week view
    await p.getByRole('tab', { name: 'Semana' }).click()
    await p.screenshot({ path: `${out}/${name}-calendar-week.png` })
    await p.getByRole('tab', { name: 'Dia' }).click()
    await p.screenshot({ path: `${out}/${name}-calendar-day.png` })
    // go to a future date with the date picker and add planned item
    await p.getByLabel('Ir para a data').fill('2027-03-10')
    await p.getByLabel('Título da atividade').fill('Jantar de aniversário')
    await p.getByRole('button', { name: 'Adicionar', exact: true }).click()
    await p.waitForSelector('[data-testid=activity][data-status=planejada] >> text=Jantar de aniversário')
    // reschedule
    await p.getByRole('button', { name: 'Ações de Jantar de aniversário' }).click()
    await p.getByRole('button', { name: /Reagendar/ }).click()
    await p.getByLabel('Nova data').fill('2027-03-12')
    await p.getByRole('button', { name: 'Reagendar', exact: true }).click()
    await p.waitForSelector('text=Nada neste dia')
    // cancel + filter by status in history
    await p.getByLabel('Ir para a data').fill('2027-03-12')
    await p.getByRole('button', { name: 'Ações de Jantar de aniversário' }).click()
    await p.getByRole('button', { name: /Cancelar/ }).click()
    await p.waitForSelector('[data-testid=activity][data-status=cancelada]')
    // month view click day opens panel
    await p.getByRole('tab', { name: 'Mês' }).click()
    await p.getByRole('gridcell', { name: /12\/03\/2027/ }).click()
    await p.waitForSelector('.offcanvas.show')
    await p.screenshot({ path: `${out}/${name}-calendar-panel.png` })
    await p.keyboard.press('Escape')
    // history
    await p.getByRole('tab', { name: 'Histórico' }).click()
    if (name === 'mobile') await p.getByRole('button', { name: /^Filtros/ }).click()
    await p.getByLabel('Buscar atividade').fill('caminhada')
    await p.waitForSelector('[data-testid=activity] >> text=Caminhada')
    await p.screenshot({ path: `${out}/${name}-calendar-history.png` })
    console.log(name, 'ok')
  }
  console.log('errors:', errors)
  await b.close()
  if (errors.length) process.exit(1)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
