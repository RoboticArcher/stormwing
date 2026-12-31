import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [844, 390],
]) {
  test(
    'Weather Crown, practice and Ace ' + width + 'x' + height,
    async ({ page }, info) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setViewportSize({ width, height })
      if (width === 390)
        await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.goto('/')
      await page.locator('#hangar').tap()
      await page.locator('#logTab').tap()
      await expect(page.locator('#practice')).toBeHidden()
      await page.locator('#saveTab').tap()
      const cleared = {
        Standard: { best: 100, medals: ['Clear'] },
        Cadet: { best: 0, medals: [] },
      }
      const data = {
        version: 3,
        game: 'Stormwing',
        plane: 'Kestrel',
        route: 12,
        controls: {
          hand: 'right',
          gain: 1,
          reduce: false,
          music: 32,
          volume: 0,
          contrast: width > 390,
        },
        log: {
          exp: 4000,
          pilots: 6,
          atolls: cleared,
          routes: Object.fromEntries(
            Array.from({ length: 10 }, (_, i) => [i + 2, cleared]),
          ),
          seen: { 12: 2 },
          trophies: { grazes: 58, evolutions: ['Rockets'], clean: false },
          scrap: 60,
          ranks: { Magnet: 0, Plating: 0, Capacitor: 0 },
          fitted: null,
          callsign: 0,
        },
      }
      await page
        .locator('#file')
        .setInputFiles({
          name: 'eye.json',
          mimeType: 'application/json',
          buffer: Buffer.from(JSON.stringify(data)),
        })
      await page.locator('#replace').tap()
      await expect(page.locator('#destination')).toContainText(
        '12 · Eye of the Storm',
      )
      await expect(page.locator('#ace')).toBeDisabled()
      await page.locator('#map').tap()
      await page.screenshot({ path: info.outputPath('map.png') })
      await page.locator('[data-route="11"]').tap()
      await page.locator('#difficulty').selectOption('Ace')
      await page.locator('#controls').tap()
      await expect(page.locator('#music')).toHaveValue('32')
      await expect(page.locator('#contrast')).toBeChecked({
        checked: width > 390,
      })
      await page.getByText('Done').tap()
      await page.locator('#hangar').tap()
      await page.locator('#logTab').tap()
      await expect(page.locator('#trophies .won')).toHaveCount(1)
      await page
        .locator('#encounter')
        .selectOption(width === 390 ? '121' : '122')
      await page.locator('#power').selectOption('4')
      await page.locator('#aux1').selectOption('Torpedo')
      await page.screenshot({ path: info.outputPath('log.png') })
      await page.locator('#practice').tap()
      await expect(page.locator('#level')).toHaveText('Gun Lv4')
      await expect(page.locator('#toast')).toContainText('Weather Crown')
      await page.waitForTimeout(3100)
      await page.screenshot({ path: info.outputPath('crown.png') })
      await page.locator('#pause').tap()
      await expect(page.locator('#mission')).toContainText(
        'Practice · Weather Crown',
      )
      await expect(page.locator('#rescued')).toHaveText('No rewards')
      await page.locator('#home').tap()
      await page.locator('#closeBay').tap()
      await page.reload()
      await expect(page.locator('#launch')).toBeEnabled()
      await expect(page.locator('#recovery')).toBeHidden()
      await expect(page.locator('#difficulty')).toHaveValue('Ace')
      await page.locator('#launch').tap()
      await expect(page.locator('#toast')).toContainText('Ace')
      await page.locator('#pause').tap()
      await expect(page.locator('#mission')).toContainText('Black Spire · Ace')
      expect(errors).toEqual([])
    },
  )
}
