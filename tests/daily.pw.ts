import { test, expect, type Page } from '@playwright/test'

async function prepare(page: Page, day: string) {
  await page.clock.setFixedTime(new Date(day + 'T23:59:59Z'))
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window)
    let stamp = performance.now()
    window.requestAnimationFrame = (cb) => frame(() => cb((stamp += 95)))
  })
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.locator('#difficulty').selectOption('Cadet')
  await page.locator('#daily').tap()
  await expect(page.locator('#day')).toHaveValue(day)
  await expect(page.locator('#flyDaily')).toBeInViewport({ ratio: 0.99 })
}

test('UTC rollover preserves the flight and offline retry, then opens its archive record', async ({
  page,
  context,
}) => {
  test.setTimeout(70000)
  await page.setViewportSize({ width: 390, height: 844 })
  await prepare(page, '2026-12-31')
  await expect(page.locator('#newer')).toBeDisabled()
  await expect(page.locator('#mailPlane')).toContainText('Needle')
  await page.locator('#flyDaily').tap()
  await expect(page.locator('#hull')).toHaveText('♥♥♥')
  await page.clock.setFixedTime(new Date('2027-01-01T00:00:01Z'))
  await context.setOffline(true)
  await expect(page.locator('#best')).toContainText('Daily best 400', {
    timeout: 30000,
  })
  await page.locator('#retry').tap()
  await expect(page.locator('#overlay')).toBeHidden({ timeout: 2000 })
  await expect(page.locator('#best')).toContainText('Daily best 400 · Tied', {
    timeout: 30000,
  })
  await page.locator('#home').tap()
  await expect(page.locator('#day')).toHaveValue('2026-12-31')
  await expect(page.locator('#dailyBest')).toHaveText('400')
  await page.reload()
  await expect(page.locator('#difficulty')).toHaveValue('Cadet')
  await expect(page.locator('#hangar')).toContainText('Kestrel')
  await page.locator('#daily').tap()
  await expect(page.locator('#day')).toHaveValue('2027-01-01')
  await expect(page.locator('#dailyBest')).toHaveText('No flights yet')
  await page.locator('#older').tap()
  await expect(page.locator('#dailyBest')).toHaveText('400')
})

test('loaner draft repeats across orientations and profiles and resumes offline', async ({
  page,
  context,
}) => {
  test.setTimeout(100000)
  await page.setViewportSize({ width: 844, height: 390 })
  await prepare(page, '2026-12-31')
  await page.locator('#day').fill('2026-12-25')
  await expect(page.locator('#mailPlane')).toContainText('Atlas')
  await page.locator('#flyDaily').tap()
  await expect(page.locator('#choose')).toBeVisible({ timeout: 40000 })
  const cards = await page.locator('#cards').innerText()
  const score = await page.locator('#score').innerText()
  await context.setOffline(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.locator('#checkpoint')).toContainText('2026-12-25')
  await page.locator('#resume').tap()
  expect(await page.locator('#cards').innerText()).toBe(cards)
  await page.locator('#cards button').first().tap()
  await page.reload()
  await page.locator('#abandon').tap()
  await expect(page.locator('#hangar')).toContainText('Kestrel')
  await page.locator('#hangar').tap()
  await page.locator('#saveTab').tap()
  const route = {
    Standard: { best: 0, medals: [] },
    Cadet: { best: 0, medals: [] },
  }
  const copy = {
    version: 3,
    game: 'Stormwing',
    plane: 'Kestrel',
    route: 1,
    controls: { hand: 'left', gain: 1, reduce: true },
    log: {
      exp: 4000,
      scrap: 0,
      pilots: 0,
      atolls: route,
      ranks: { Magnet: 0, Plating: 3, Capacitor: 0 },
      fitted: 'Plating',
      callsign: 0,
      mastery: { Atlas: { marks: 60, alternate: true } },
    },
  }
  await page
    .locator('#file')
    .setInputFiles({
      name: 'pilot.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(copy)),
    })
  await page.locator('#replace').tap()
  await page.locator('#daily').tap()
  await page.locator('#day').fill('2026-12-25')
  await page.locator('#flyDaily').tap()
  await expect(page.locator('#choose')).toBeVisible({ timeout: 40000 })
  expect(await page.locator('#score').innerText()).toBe(score)
  expect(await page.locator('#cards').innerText()).toBe(cards)
})
