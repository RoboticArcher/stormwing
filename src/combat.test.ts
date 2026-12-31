import { expect, it } from 'vitest'
import { DURATION, Flight, STEP_MS } from './flight'

function step(f: Flight, count = 1) {
  for (let i = 0; i < count; i++) f.advance(STEP_MS)
}
function round(f: Flight, x = 0, y = 0, vy = 0) {
  const b = f.hostile.find((b) => !b.active)!
  Object.assign(b, {
    x: f.x + x,
    y: f.y + y,
    vx: 0,
    vy,
    r: 4,
    active: true,
    near: false,
    grazed: false,
  })
  return b
}
function chip(f: Flight) {
  f.chips.push({ x: f.x, y: f.y, age: 0, vx: 0, recovery: false })
  step(f)
}

it('sweeps both a fast bullet and a fast-moving core, clears locally and grants 90 ticks of safety', () => {
  const f = new Flight()
  const near = round(f, 70),
    far = round(f, 95)
  round(f, 8, -50, 100)
  step(f)
  expect([f.hull, f.immunity, near.active, far.active]).toEqual([
    2,
    90,
    false,
    true,
  ])
  step(f, 89)
  expect(f.immunity).toBe(1)
  f.drag(60, 0, 10)
  step(f)
  expect(f.hull).toBe(1)
})

it('awards each near miss on exit once, even across a single tick, and triggers piercing crossfire', () => {
  const f = new Flight()
  const b = round(f, 9)
  step(f)
  expect(f.score).toBe(0)
  b.vy = 40
  step(f)
  expect([f.score, f.charge]).toEqual([25, 4])
  b.vy = -80
  step(f)
  expect(f.grazes).toBe(1)
  f.charge = 96
  round(f, 18, -40, 80)
  step(f)
  expect([f.burst, f.charge, f.score]).toEqual([240, 0, 50])
  step(f, 6)
  expect(f.shots.filter((s) => s.pierce)).toHaveLength(4)
  step(f, 233)
  expect([f.burst, f.charge]).toEqual([1, 0])
  step(f)
  expect(f.burst).toBe(0)
})

it('clears bullets without grazes and damages the fleet with two Thunderclaps', () => {
  const f = new Flight()
  step(f, 30)
  round(f, 10)
  step(f)
  f.thunderclap()
  expect([f.immunity, f.bombs, f.kills, f.grazes, f.charge]).toEqual([
    72, 1, 3, 0, 0,
  ])
  expect(f.hostile.some((b) => b.active)).toBe(false)
  f.thunderclap()
  f.thunderclap()
  expect(f.bombs).toBe(0)
})

it('adds streams, converts surplus chips and scatters one recoverable level on damage', () => {
  const f = new Flight()
  for (let i = 1; i <= 8; i++) {
    chip(f)
    expect(f.gunLevel).toBe(1 + Math.floor(i / 2))
  }
  step(f, 4)
  expect(f.shots.filter((s) => s.active && s.y === f.y - 17)).toHaveLength(6)
  chip(f)
  expect([f.score, f.charge]).toEqual([250, 8])
  f.chain = 15
  round(f)
  step(f)
  expect([f.chain, f.gunLevel, f.chips.length]).toEqual([0, 4, 1])
  step(f, 36)
  expect(f.gunLevel).toBe(4)
  f.x = f.chips[0].x
  f.y = f.chips[0].y
  step(f)
  expect(f.gunLevel).toBe(5)
  expect(new Flight().gunLevel).toBe(1)
})

it('scores the tenth kill at the old multiplier, caps at five and expires after 150 ticks', () => {
  const f = new Flight()
  f.chain = 9
  f.chainTime = 1 + 30
  step(f, 30)
  f.thunderclap()
  expect(f.score).toBe(500)
  f.chain = 60
  expect(f.multiplier).toBe(5)
  f.enemies.length = 0
  f.x = 336
  step(f, 149)
  expect(f.chain).toBe(60)
  step(f)
  expect(f.chain).toBe(0)
})

it('locks a sniper lane for 54 ticks before firing along the warning', () => {
  const f = new Flight()
  f.immunity = 700
  step(f, 420 + 72)
  const e = f.enemies.find((e) => e.sniper)!
  const aim = e.angle
  f.x = 320
  step(f, 53)
  expect(e.angle).toBe(aim)
  expect(f.hostile.some((b) => b.active && b.sniper)).toBe(false)
  step(f)
  const shot = f.hostile.find((b) => b.active && b.sniper)!
  expect(Math.atan2(shot.vy, shot.vx)).toBeCloseTo(aim)
})

it('ends on hull loss or exactly one minute, replaying the same waves and score', () => {
  const idle = new Flight()
  step(idle, DURATION)
  expect(idle.hull).toBe(0)
  expect(idle.tick).toBeLessThan(DURATION)
  const run = () => {
    const f = new Flight()
    for (let t = 0; t < DURATION + 10; t++) {
      f.x = 180 + 120 * Math.sin(t / 33)
      step(f)
    }
    return [f.tick, f.score, f.bestChain, f.grazes, f.peakLevel]
  }
  const result = run()
  expect(result[0]).toBe(DURATION)
  expect(result).toEqual(run())
})
