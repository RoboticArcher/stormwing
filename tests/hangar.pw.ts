import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('offline recovery keeps the actual redraw, then restores the chosen sidearm', async ({
  page,
  context,
}) => {
  test.setTimeout(90000)
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window)
    let stamp = performance.now()
    window.requestAnimationFrame = (cb) => frame(() => cb((stamp += 95)))
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('#difficulty').selectOption('Cadet')
  await page.locator('#launch').tap()
  await expect(page.locator('#redraw')).toBeVisible({ timeout: 60000 })
  await page.locator('#redraw').tap()
  const cards = await page.locator('#cards').innerText()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('#checkpoint')).toContainText('0:30')
  await page.locator('#resume').tap()
  await expect(page.locator('#redraw')).toBeDisabled()
  expect(await page.locator('#cards').innerText()).toBe(cards)
  await page.locator('#cards button').first().tap()
  await expect(page.locator('#hint')).toHaveText('Touch to fly')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.reload()
  await page.locator('#resume').tap()
  await expect(page.locator('#status')).toHaveText('Paused')
  await expect(page.locator('#paths')).toContainText('I +')
  await page.locator('#home').tap()
  await expect(page.locator('#launch')).toBeVisible()
  await page.reload()
  await expect(page.locator('#launch')).toBeEnabled()
  await expect(page.locator('#recovery')).toBeHidden()
})

test('preview, import, equip one part and transfer a saved pilot', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('#hangar').tap()
  await page.locator('#saveTab').tap()
  const download = page.waitForEvent('download')
  await page.locator('#export').tap()
  const profile = JSON.parse(
    await readFile(await (await download).path(), 'utf8'),
  )
  const upload = async (data: unknown) =>
    page
      .locator('#file')
      .setInputFiles({
        name: 'pilot.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
  await upload({ ...profile, version: 999 })
  await expect(page.locator('#validation')).toContainText('Invalid')
  await expect(page.locator('#replace')).toBeHidden()
  profile.log.exp = 1000
  profile.log.scrap = 160
  await upload(profile)
  await expect(page.locator('#validation')).toContainText('Lv5')
  await expect(page.locator('#pilot')).toContainText('Lv1')
  await page.locator('#replace').tap()
  await expect(page.locator('#bay')).toBeHidden()
  await page.locator('#hangar').tap()
  await page.locator('#shopTab').tap()
  await expect(page.locator('#pilot')).toContainText('Lv5')
  await page.locator('#callsign').selectOption('Tailwind')
  await expect(page.locator('#pilot')).toContainText('Tailwind')
  await page.locator('#parts .purchase').first().tap()
  await expect(page.locator('.fitted')).toContainText('Magnet')
  await page.locator('#parts .purchase').last().tap()
  await expect(page.locator('#scrap')).toHaveText('80 scrap')
  await page.getByRole('button', { name: 'Equip', exact: true }).tap()
  await expect(page.locator('.fitted')).toContainText('Capacitor')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.locator('#parts .fitted')).toBeInViewport({ ratio: 0.99 })
  await page.locator('#saveTab').tap()
  const backup = page.waitForEvent('download')
  await page.locator('#export').tap()
  const saved = JSON.parse(await readFile(await (await backup).path(), 'utf8'))
  expect(saved.log).toMatchObject({
    fitted: 'Capacitor',
    scrap: 80,
    callsign: 1,
  })
  await upload(saved)
  await page.locator('#replace').tap()
  await expect(page.locator('#bay')).toBeHidden()
  await page.locator('#launch').tap()
  await expect(page.locator('#toast')).toContainText('Capacitor')
})
