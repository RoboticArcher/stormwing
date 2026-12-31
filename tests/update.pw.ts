import { test, expect } from '@playwright/test'

test('a waiting shell updates after flight and keeps the pilot offline', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.locator('#difficulty').selectOption('Cadet')
  await page.locator('#launch').tap()
  await page.locator('#pause').tap()
  // A second script URL forces a new install without changing the server.
  await page.evaluate(() =>
    navigator.serviceWorker.register('/sw.js?update').then(() => true),
  )
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration()
        return reg?.waiting?.state
      }),
    )
    .toBe('installed')
  await expect(page.locator('#status')).toHaveText('Paused')
  await context.setOffline(true)
  await Promise.all([
    page.waitForEvent('load', { timeout: 8000 }),
    page.locator('#home').tap(),
  ])
  await expect(page.locator('#launch')).toBeEnabled()
  await expect(page.locator('#difficulty')).toHaveValue('Cadet')
  await expect(page.locator('#recovery')).toBeHidden()
  await page.locator('#daily').tap()
  await expect(page.locator('#mailPlane')).toContainText('on loan')
})
