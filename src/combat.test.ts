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
  expect(f.rewards.map((r) => r.text)).toContain('GUN LV3!')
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
  expect(f.chips).toHaveLength(1)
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

it('ends immediately on hull loss', () => {
  const idle = new Flight()
  step(idle, DURATION)
  expect(idle.hull).toBe(0)
  expect(idle.tick).toBeLessThan(DURATION)
})

it('replays the same five minutes of pad inputs twice, including the Petrel kill', () => {
  // Capture a scripted trace once. Playback has no access to enemy positions.
  const trace = Array.from({ length: 18000 }, (_, t) => ({
    dx: (t < 14400 ? 108 : 100) * (Math.sin((t + 1) / 38) - Math.sin(t / 38)),
    bomb: t === 6300 || t === 6710,
  }))
  const replay = () => {
    const f = new Flight()
    const splits = []
    let petrel = false
    for (const { dx, bomb } of trace) {
      f.drag(dx, 0, STEP_MS)
      if (bomb) f.thunderclap()
      step(f)
      if (f.notice === 'Petrel down') petrel = true
      if (f.tick % 3600 === 0 && !f.done)
        splits.push([
          f.score,
          f.hull,
          f.grazes,
          f.kills,
          f.bestChain,
          f.rescued,
        ])
    }
    step(f, 10)
    expect(f.done).toBe(true)
    expect(f.cleared).toBe(true)
    expect(f.tick).toBeGreaterThan(17000)
    splits.push([f.score, f.tick, f.grazes])
    expect(f.hull).toBeGreaterThan(0)
    expect(f.rescued).toBeGreaterThan(0)
    expect(petrel).toBe(true)
    expect(splits).toHaveLength(5)
    expect(f.score).toBeGreaterThan(0)
    return splits
  }
  expect(replay()).toEqual(replay())
})

it('slows all Cadet fire by a quarter and uses auto bombs only when enabled', () => {
  for (const mode of ['Standard', 'Cadet'] as const) {
    const f = new Flight(mode, true)
    f.immunity = 800
    step(f, 110)
    for (const sniper of [false, true]) {
      if (sniper) step(f, 546 - f.tick)
      const b = f.hostile.find((b) => b.active && b.sniper === sniper)!
      expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(
        (sniper ? 6.6 : 2.1) * (mode === 'Cadet' ? 0.75 : 1),
      )
    }
    f.immunity = 0
    round(f)
    step(f)
    expect([f.hull, f.bombs, f.immunity]).toEqual(
      mode === 'Cadet' ? [5, 1, 72] : [2, 2, 90],
    )
  }
  const manual = new Flight('Cadet')
  round(manual)
  step(manual)
  expect([manual.hull, manual.bombs]).toEqual([4, 2])
})

it('requires 42 consecutive ticks in each of three moving rescue rings', () => {
  const f = new Flight()
  f.immunity = DURATION
  let count = 0
  while (f.tick < 14400) {
    step(f)
    const pilot = f.pilot
    if (!pilot || pilot.y !== 200) continue
    f.x = pilot.x
    f.y = 220
    step(f, 41)
    expect(pilot.held).toBe(41)
    f.x = 24
    step(f)
    expect(pilot.held).toBe(0)
    f.x = pilot.x
    f.y = 262
    step(f, 41)
    expect(f.rescued).toBe(count)
    step(f)
    expect(f.pilot).toBeUndefined()
    expect(f.rescued).toBe(++count)
  }
  expect(count).toBe(3)
})

it('banks surplus formation drops as points and reserves room for recovery', () => {
  const f = new Flight()
  step(f, 46)
  const first = f.chips[0]
  f.thunderclap()
  expect(f.chips).toEqual([first])
  expect([f.kills, f.score]).toEqual([5, 700])
  f.power = 4
  step(f, 72)
  round(f)
  step(f)
  expect(f.gunLevel).toBe(2)
  expect(f.chips.map((c) => c.recovery)).toEqual([false, true])
})

it('drops only one alternating shield or bomb from transports', () => {
  const f = new Flight()
  f.x = 24
  f.immunity = DURATION
  const drops = []
  for (let t = 0; t < 6000; t++) {
    step(f)
    const plane = f.enemies.find((e) => e.cargo && e.hp > 0 && e.y > 0)
    if (!plane) continue
    f.bombs = 1
    f.thunderclap()
    const loot = f.chips.filter((c) => c.y === plane.y)
    expect(loot).toHaveLength(1)
    drops.push(loot.find((c) => c.cargo)?.cargo)
  }
  expect(drops).toEqual(['shield', 'bomb', 'shield', 'bomb'])
})

it('pulls nearby drops gently, blocks one hit and converts excess bombs', () => {
  const f = new Flight('Cadet', true)
  const drop = (cargo: 'shield' | 'bomb', dx = 0) => {
    f.chips.push({
      x: f.x + dx,
      y: f.y - 1.65,
      age: 0,
      recovery: false,
      vx: 0,
      cargo,
    })
    step(f)
  }
  drop('shield', 55)
  expect(f.chips[0].x).toBeLessThan(f.x + 55)
  expect(f.shield).toBe(false)
  step(f, 18)
  expect(f.rewards[0].text).toBe('+SHIELD')
  f.power = 4
  round(f)
  step(f)
  expect([f.shield, f.hull, f.bombs, f.power]).toEqual([false, 5, 2, 4])
  drop('bomb')
  expect(f.bombs).toBe(3)
  const score = f.score
  drop('bomb')
  expect([f.score - score, f.bombs]).toEqual([250, 3])
  expect(f.rewards.map((r) => r.text)).toEqual(['+SHIELD', '+BOMB', '+250'])
})

it('locks Petrel for 54 ticks, alternates fans and lets an undefeated ship withdraw before sector three', () => {
  const f = new Flight()
  f.immunity = 7200
  f.x = 24
  step(f, 101 * 60 + 72)
  const boss = f.enemies.find((e) => e.midboss)!
  expect(boss.warning).toBe(72)
  const { x, y, angle } = boss
  f.x = 70
  step(f, 53)
  expect(f.hostile.some((b) => b.active && b.midboss)).toBe(false)
  step(f)
  expect([boss.x, boss.y, boss.angle]).toEqual([x, y, angle])
  const first = f.hostile.find((b) => b.active && b.midboss)!
  expect(Math.atan2(first.vy, first.vx)).toBeCloseTo(angle)
  step(f, 38)
  const fan = () => f.hostile.filter((b) => b.active && b.midboss && !b.sniper)
  expect(fan()).toHaveLength(7)
  step(f, 50)
  expect(fan()).toHaveLength(15)
  step(f, 7200 - f.tick)
  expect(f.leg).toBe(2)
  expect(f.enemies.some((e) => e.midboss)).toBe(false)
  expect(f.cues.some((c) => c.name === 'kill' && c.tick >= 6060)).toBe(false)
})
