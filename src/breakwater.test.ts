import { expect, it } from 'vitest'
import { BOSS_START, DURATION } from './atolls'
import { ARMOR, ENTRY, LOCK } from './breakwater'
import { Flight, STEP_MS } from './flight'
import { freshLog, nextGoal, report } from './records'

function step(f: Flight, count = 1) {
  for (let i = 0; i < count; i++) f.advance(STEP_MS)
}
function encounter(difficulty: 'Standard' | 'Cadet' = 'Standard') {
  const f = new Flight(difficulty, false, 'Kestrel', undefined, false, 3)
  f.tick = BOSS_START
  return f
}

it('alternates marked lanes, freezes aim and respects Cadet speed', () => {
  for (const difficulty of ['Standard', 'Cadet'] as const) {
    const f = encounter(difficulty)
    step(f, ENTRY + 24)
    const [left, right] = f.boss!.guns
    expect(right.warning).toBe(0)
    const angle = left.angle
    f.x = 40
    step(f, LOCK - 1)
    expect(left.angle).toBe(angle)
    expect(f.hostile.some((b) => b.active)).toBe(false)
    step(f)
    const shot = f.hostile.find((b) => b.active)!
    expect(Math.atan2(shot.vy, shot.vx)).toBeCloseTo(angle)
    expect(Math.hypot(shot.vx, shot.vy)).toBeCloseTo(
      difficulty === 'Cadet' ? 4.95 : 6.6,
    )
    step(f, 120 - 24 - LOCK)
    expect(left.warning).toBe(0)
    expect(right.warning).toBe(1)
  }
})

it('opens a permanent lane with gunfire, retains hull damage and adds a fan at half', () => {
  const f = encounter()
  f.x = 94
  f.immunity = 1800
  step(f, ENTRY + 520)
  const b = f.boss!
  expect(b.guns[0].hp).toBe(0)
  expect(b.guns[1].hp).toBeGreaterThan(0)
  expect(b.hp).toBeLessThan(ARMOR)
  b.hp = ARMOR / 2 + 1
  f.thunderclap()
  expect(b.exposed).toBe(true)
  expect(b.hp).toBeLessThan(ARMOR / 2)
  step(f, 105)
  expect(f.hostile.filter((s) => s.active && !s.sniper)).toHaveLength(9)
  step(f, 240)
  expect(b.guns[0].warning).toBe(0)
  expect(f.hostile.some((s) => s.active && s.sniper && s.vx > 0)).toBe(false)
})

it('clears untouched in overtime with Lv1 by crossing after each lock', () => {
  const f = encounter()
  f.drag(-16, 0, 200)
  for (let t = 0; t < 9000 && !f.done; t++) {
    const a = t - ENTRY - 52
    if (a >= 0 && a % 120 === 0) f.drag(a % 240 === 0 ? 32 : -32, 0, 400)
    step(f)
  }
  expect(f.tick).toBeGreaterThan(DURATION)
  expect(f.done).toBe(true)
  expect(f.medals).toEqual(['Clear', 'Untouched'])
  expect(f.peakLevel).toBe(1)
  expect(f.bombs).toBe(2)
  expect(f.dodge?.source).toBe('Core fan')
  expect(f.hostile.some((b) => b.active)).toBe(false)
})

it('adds flat medals after chain points, pauses four ticks and rewards first medals once per mode', () => {
  const log = freshLog()
  expect(nextGoal(log)).toContain('Manta')
  for (const [mode, exp] of [
    ['Standard', 600],
    ['Standard', 300],
    ['Cadet', 600],
  ] as const) {
    const f = encounter(mode)
    step(f, ENTRY)
    f.rescued = 3
    f.chain = 40
    f.boss!.hp = 1
    f.thunderclap()
    expect(f.score).toBe(25000 + 6000)
    const t = f.tick
    step(f, 4)
    expect(f.tick).toBe(t)
    step(f, 151)
    expect(f.done).toBe(true)
    expect(report(f, log, true).exp).toBe(exp)
    expect(log.routes![3][mode].medals).toEqual([
      'Clear',
      'Rescue',
      'Untouched',
    ])
  }
  const loss = encounter()
  loss.rescued = 3
  loss.hull = 0
  expect(loss.medals).toEqual([])
  expect(report(loss, log, true)).toMatchObject({
    best: 31000,
    first: [],
    exp: 200,
  })
  log.exp = 200
  expect(nextGoal(log)).toContain('Magnet')
  log.exp = 210
  log.pilots = 5
  expect(nextGoal(log)).toContain('Needle')
})
