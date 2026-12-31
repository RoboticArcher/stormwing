import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

// Locate the white hit core and cyan fire in the composited frame.
async function frame(page: Page) {
  const { data, width, height } = PNG.sync.read(
    await page.locator('canvas').screenshot(),
  )
  let sumX = 0,
    sumY = 0,
    count = 0,
    cyan = 0
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x)
      if (data[i] > 250 && data[i + 1] > 250 && data[i + 2] > 250) {
        count++
        sumX += x
        sumY += y
      }
      if (data[i] < 100 && data[i + 1] > 210 && data[i + 2] > 220) cyan++
    }
  return {
    x: (sumX / count / width) * 360,
    y: (sumY / count / height) * 480,
    cyan,
  }
}

for (const [width, height] of [
  [390, 844],
  [844, 390],
]) {
  test('flight and re-grip ' + width + 'x' + height, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.getByRole('button', { name: 'Launch' }).tap()
    const instruments = page.locator('#hud > :visible')
    await expect(page.locator('header > :visible:not(button)')).toHaveCount(1)
    expect(await instruments.count()).toBeLessThanOrEqual(4)
    await expect(page.locator('#hud #score')).toBeVisible()
    await expect(page.locator('#hud #pips i')).toHaveCount(5)
    await expect(page.locator('header meter')).toHaveCount(0)
    await expect(page.locator('#toast')).toHaveText('Tap the pad: bomb')
    const field = (await page.locator('#field').boundingBox())!
    const pad = (await page.locator('#pad').boundingBox())!
    expect(field.width / field.height).toBeCloseTo(0.75, 2)
    if (width < height) {
      expect(pad.y).toBeGreaterThanOrEqual(field.y + field.height - 1)
      expect(pad.height).toBeGreaterThanOrEqual(112)
    } else expect(pad.x).toBeGreaterThanOrEqual(field.x + field.width - 1)
    await expect.poll(async () => (await frame(page)).cyan).toBeGreaterThan(5)
    const initial = await frame(page)
    expect(Math.abs(initial.x - 180)).toBeLessThan(4)
    expect(Math.abs(initial.y - 380)).toBeLessThan(4)

    const cdp = await page.context().newCDPSession(page)
    const touch = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      x = 0,
      y = 0,
    ) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      })
    const x = pad.x + pad.width * 0.45,
      y = pad.y + pad.height * 0.6
    await touch('touchStart', x, y)
    await touch('touchMove', x + 34, y - 38)
    await touch('touchEnd')
    await expect.poll(async () => (await frame(page)).x).toBeGreaterThan(200)
    const moved = await frame(page)
    expect(moved.y).toBeLessThan(360)
    await expect(page.locator('#bombs')).toHaveText('2')
    await page.touchscreen.tap(x - 52, y + 32)
    await expect(page.locator('#bombs')).toHaveText('1')
    await page.touchscreen.tap(field.x + 40, field.y + 40)
    const held = await frame(page)
    expect(Math.abs(held.x - moved.x)).toBeLessThan(2)
    expect(Math.abs(held.y - moved.y)).toBeLessThan(2)

    await page.setViewportSize({ width: height, height: width })
    await expect(page.locator('#status')).toHaveText('Paused')
    await expect(page.locator('#overlay')).toBeVisible()
    await page.locator('#pad').tap()
    await expect(page.locator('#overlay')).toBeHidden({ timeout: 12000 })
    expect(Math.abs((await frame(page)).x - moved.x)).toBeLessThan(4)
    await expect(page.locator('#bombs')).toHaveText('1')
    await page.locator('#pause').tap()
    await page.locator('#home').tap()
    await expect(page.locator('#launch')).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('offline launch with saved left-handed controls', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await page.locator('#controls').tap()
  await page.locator('#hand').selectOption('left')
  await page.locator('#trigger').selectOption('button')
  await page.getByText('Done').tap()
  await expect(page.locator('body')).toHaveClass(/left/)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await page.locator('#launch').tap()
  await expect(page.locator('body')).toHaveClass(/left/)
  expect((await page.locator('#pad').boundingBox())!.x).toBe(0)
  await expect.poll(async () => (await frame(page)).cyan).toBeGreaterThan(5)
})

test('button-only bombs, personal best and a fresh one-tap retry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('#controls').tap()
  await page.locator('#trigger').selectOption('button')
  await page.getByText('Done').tap()
  await page.locator('#launch').tap()
  await page.locator('#pad').tap()
  await expect(page.locator('#bombs')).toHaveText('2')
  await page.locator('#bomb').tap()
  await expect(page.locator('#bombs')).toHaveText('1')
  await expect(page.locator('#results')).toBeVisible({ timeout: 35000 })
  await expect(page.locator('#best')).toContainText('Personal best')
  await expect(page.locator('#recap')).toContainText('Final hit')
  await page.locator('#retry').tap()
  await expect(page.locator('#overlay')).toBeHidden({ timeout: 2000 })
  await expect(page.locator('#hull')).toHaveText('♥♥♥')
  await expect(page.locator('#bombs')).toHaveText('2')
  await expect(page.locator('#level')).toHaveText('Gun Lv1')
  await expect(page.locator('#toast')).toBeHidden()
})

test('Cadet settings survive reload and launch the five-minute crossing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('#difficulty').selectOption('Cadet')
  await page.locator('#controls').tap()
  await page.locator('#auto').uncheck()
  await page.getByText('Done').tap()
  await page.waitForFunction(
    () => document.querySelector('dialog')?.open === false,
  )
  await page.reload()
  await expect(page.locator('#difficulty')).toHaveValue('Cadet')
  await page.locator('#launch').tap()
  await expect(page.locator('#toast')).toHaveText('POW: gun power up')
  await page.locator('#pause').tap()
  await expect(page.locator('#brief')).toBeVisible()
  await expect(page.locator('#clock')).toHaveText(/5:00|4:5\d/)
  await expect(page.locator('#sector')).toContainText('Pearl Shoals')
  await expect(page.locator('#hull')).toHaveText('♥♥♥♥♥')
  await expect(page.locator('#rescued')).toHaveText('Pilots 0/3')
  await expect(page.locator('#mission')).toContainText('Cadet')
  await expect(page.locator('#rules')).toContainText('Auto bombs off')
})

test('keeps prior Atolls records per mode and shows the next goal on landing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('#launch')).toBeEnabled()
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('stormwing')
        open.onsuccess = () => {
          const tx = open.result.transaction('snapshots', 'readwrite')
          tx.objectStore('snapshots').put(
            765432,
            'sunlit-atolls:kestrel:Standard:v1',
          )
          tx.oncomplete = () => {
            open.result.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
  )
  await page.reload()
  await expect(page.locator('#routeBest')).toContainText('765,432')
  await page.locator('#difficulty').selectOption('Cadet')
  await expect(page.locator('#routeBest')).toBeEmpty()
  await page.locator('#difficulty').selectOption('Standard')
  await page.locator('#launch').tap()
  await expect(page.locator('#results')).toBeVisible({ timeout: 35000 })
  await expect(page.locator('#best')).toContainText('765,432 · −')
  await expect(page.locator('#dodge')).toContainText('Best dodge')
  await expect(page.locator('#goal')).toContainText('Next unlock')
  await expect(page.locator('#medals .earned')).toHaveCount(0)
  await expect(page.locator('#home')).toBeInViewport({ ratio: 0.99 })
  await page.locator('#home').tap()
  await page.reload()
  await expect(page.locator('#routeBest')).toContainText('765,432')
})

// Keep real touch/capture events while advancing Phaser's animation clock.
test('draft waits for lift, survives rotation and needs a fresh grip', async ({
  page,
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
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 190, y: 700 }],
  })
  await expect(page.locator('#choose')).toHaveText('Lift thumb to choose', {
    timeout: 70000,
  })
  await expect(page.locator('#cards button:disabled')).toHaveCount(3)
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await expect(page.locator('#cards button:enabled')).toHaveCount(3)
  await page.screenshot({ path: test.info().outputPath('draft.png') })
  const before = await page.locator('#cards').innerText()
  await page.locator('#redraw').tap()
  await expect(page.locator('#redraw')).toBeDisabled()
  expect(await page.locator('#cards').innerText()).not.toBe(before)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.screenshot({ path: test.info().outputPath('draft-wide.png') })
  await page.locator('#cards button').first().tap()
  await expect(page.locator('#hint')).toHaveText('Touch to fly')
  await page.locator('#pad').tap()
  await expect(page.locator('#status')).toHaveText(/^[123]$/)
  await expect(page.locator('#hint')).toHaveText('Drag to steer')
  await page.locator('#pause').tap()
  await expect(page.locator('#paths')).toContainText('I +')
})

test('try locked Manta without changing the equipped courier', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('#hangar').tap()
  await page.locator('#manta').tap()
  await expect(page.locator('#access')).toContainText('Clear Sunlit Atolls')
  await page.screenshot({ path: test.info().outputPath('bay.png') })
  await page.locator('#range').tap()
  await expect(page.locator('#toast')).toContainText('Swarm')
  await page.screenshot({ path: test.info().outputPath('manta.png') })
  await page.locator('#pause').tap()
  await page.locator('#home').tap()
  await expect(page.locator('#bay')).toBeVisible()
  await page.locator('#equip').tap()
  await expect(page.locator('#hangar')).toContainText('Kestrel')
  await expect(page.locator('#routeBest')).toBeEmpty()
})

test('a prior Cadet clear unlocks Manta and keeps both plane bests', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('#launch')).toBeEnabled()
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const db = indexedDB.open('stormwing')
        db.onsuccess = () => {
          const tx = db.result.transaction('snapshots', 'readwrite')
          tx.objectStore('snapshots').put(
            {
              exp: 400,
              pilots: 1,
              atolls: {
                Standard: { best: 4321, mantaBest: 555, medals: [] },
                Cadet: { best: 9000, medals: ['Clear'] },
              },
            },
            'logbook:v2',
          )
          tx.oncomplete = () => {
            db.result.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
  )
  await page.reload()
  await expect(page.locator('#routeBest')).toContainText('4,321')
  await page.locator('#hangar').tap()
  await page.locator('#manta').tap()
  await expect(page.locator('#equip')).toBeInViewport({ ratio: 0.99 })
  await page.locator('#equip').tap()
  await expect(page.locator('#routeBest')).toContainText('555')
  await page.reload()
  await expect(page.locator('#hangar')).toContainText('Manta')
  await expect(page.locator('#routeBest')).toContainText('555')
})

for (const [width, height] of [
  [390, 844],
  [844, 390],
]) {
  test(
    'campaign map, hangar and canyon ' + width + 'x' + height,
    async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await expect(page.locator('#launch')).toBeEnabled()
      await page.locator('#map').tap()
      await expect(page.locator('#ports button:disabled')).toHaveCount(11)
      await page.locator('#closeChart').tap()
      await page.evaluate(
        () =>
          new Promise<void>((resolve, reject) => {
            const db = indexedDB.open('stormwing')
            db.onsuccess = () => {
              const tx = db.result.transaction('snapshots', 'readwrite')
              const cleared = {
                Standard: { best: 0, medals: [] },
                Cadet: { best: 500, medals: ['Clear'] },
              }
              tx.objectStore('snapshots').put(
                {
                  exp: 5000,
                  pilots: 6,
                  atolls: cleared,
                  routes: {
                    2: cleared,
                    3: cleared,
                    4: cleared,
                    5: cleared,
                    6: cleared,
                  },
                },
                'logbook:v2',
              )
              tx.oncomplete = () => {
                db.result.close()
                resolve()
              }
              tx.onabort = () => reject(tx.error)
            }
          }),
      )
      await page.reload()
      await expect(page.locator('#launch')).toBeEnabled()
      await page.locator('#map').tap()
      await expect(page.locator('#ports .lit')).toHaveCount(6)
      await expect(page.locator('#closeChart')).toBeInViewport({ ratio: 0.99 })
      await page.locator('[data-route="6"]').tap()
      await page.locator('#hangar').tap()
      await page.locator('#needle').tap()
      await expect(page.locator('#equip')).toHaveText('Equip Needle')
      await page.locator('#atlas').tap()
      await page.locator('#equip').tap()
      await page.reload()
      await expect(page.locator('#destination')).toContainText('Brass Canyon')
      await expect(page.locator('#hangar')).toContainText('Atlas')
      await page.locator('#launch').tap()
      await expect(page.locator('#hull')).toHaveText('♥♥♥♥')
      await page.locator('#pause').tap()
      await expect(page.locator('#mission')).toContainText('Brass Canyon')
      await page.locator('#home').tap()
      await page.locator('#map').tap()
      await page.locator('[data-route="2"]').tap()
      await page.locator('#launch').tap()
      await page.locator('#pause').tap()
      await expect(page.locator('#mission')).toContainText('Coral Run')
    },
  )
}
