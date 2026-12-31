import { it, expect } from 'vitest'
import { BOSS_START } from './atolls'
import { ENTRY, LOCK } from './breakwater'
import { aceSchedules, routes, schedules } from './campaign'
import { Flight, STEP_MS } from './flight'
import { planes } from './lab'
import { available, freshLog, page, report, unlocked } from './records'

function step(f: Flight, count = 1) {
  for (let i = 0; i < count; i++) f.advance(STEP_MS)
}

it('flies all twelve schedules and opens the fleet on a fresh Cadet log', () => {
  const log = freshLog()
  expect(planes.filter((p) => available(log, p))).toEqual(['Kestrel'])
  expect(new Set(schedules.map((s) => JSON.stringify(s))).size).toBe(12)
  for (const [index, spec] of routes.entries()) {
    const route = index + 1
    const f = new Flight('Cadet', true, 'Kestrel', 99, false, route)
    // Isolate scheduling and rewards from survival and aim balance.
    f.immunity = 50000
    let peak = 0
    for (let i = 0; i < 40000 && !f.done; i++) {
      if (f.build.hand.length) f.choose(f.build.hand[0])
      f.x =
        f.pilot?.x ??
        (f.boss?.sealed
          ? f.boss.guns.find((g) => g.hp > 0)!.x
          : f.boss?.polar && route !== 8
            ? 180 + 86 * f.boss.unlit
            : (f.boss?.x ?? 180))
      f.advance(STEP_MS)
      peak = Math.max(peak, f.enemies.length)
      f.cues.length = 0
    }
    expect(peak).toBeLessThanOrEqual(40)
    expect(f.boss?.name).toBe(spec.boss)
    expect(f.build.picks).toBe(8)
    expect(f.cleared).toBe(true)
    expect(f.rescued).toBe(3)
    expect(unlocked(log, route)).toBe(false)
    expect(report(f, log, true).exp).toBe(600)
    log.pilots += f.rescued
    expect(unlocked(log, route)).toBe(true)
    expect(available(log, 'Manta')).toBe(true)
    expect(available(log, 'Needle')).toBe(route >= 2)
    expect(available(log, 'Atlas')).toBe(route >= 6)
    expect(page(log, route).Standard.best).toBe(0)
    expect(page(log, route).Cadet.best).toBe(f.score)
  }
})

it('locks Switchback at a station before firing, then opens both couplings', () => {
  const f = new Flight('Standard', false, 'Needle', undefined, false, 6)
  f.tick = BOSS_START
  f.immunity = 5000
  f.x = 40
  step(f, ENTRY + 84)
  const b = f.boss!,
    gun = b.guns[0]
  expect(b.x).toBe(253)
  expect(gun.warning).toBe(25)
  const angle = gun.angle
  f.x = 330
  step(f, LOCK - 1)
  expect(gun.angle).toBe(angle)
  expect(f.hostile.some((b) => b.active)).toBe(false)
  step(f)
  expect(f.hostile[0].vx).toBeLessThan(0)
  expect(b.open).toBe(false)
  step(f, 14)
  expect(b.open).toBe(true)
  f.x = b.x - 52
  const hp = b.hp
  step(f, 50)
  expect(hp - b.hp).toBeGreaterThanOrEqual(12)
  b.hp = b.maxHp / 2 + 1
  f.thunderclap()
  expect(b.exposed).toBe(true)
  expect(b.hp).toBeLessThan(b.maxHp / 2)
  step(f, 120)
  expect(b.open).toBe(false)
  expect(b.x).toBeLessThan(253)
  expect(f.hostile.some((b) => b.active && !b.sniper)).toBe(true)
})

it('thickens Needle rails and echoes the last lane during Lightning', () => {
  const f = new Flight('Standard', false, 'Needle')
  step(f)
  const first = f.shots[0]
  expect(first.pierce).toBe(true)
  f.power = 8
  f.burst = 240
  f.x = 90
  step(f, 5)
  const salvo = f.shots.filter((s) => s.active && s.y === 361)
  expect(salvo.map((s) => s.x)).toEqual([79, 90, 101, 169, 180, 191])
  expect(salvo.every((s) => s.pierce && s.r > first.r)).toBe(true)
})

it('adds one Atlas hull, heavier splash and two mirrored escorts', () => {
  for (const power of [0, 8]) {
    const f = new Flight('Cadet', false, 'Atlas', undefined, true)
    expect(f.hull).toBe(6)
    f.burst = 120
    f.power = power
    step(f)
    expect(f.shots.filter((s) => s.active).map((s) => s.x)).toEqual([
      141, 180, 219,
    ])
    step(f, 60)
    expect(f.blasts.some((b) => b.radius === (power ? 72 : 40))).toBe(true)
  }
})

it('breaks the escort link by shooting the drone, then damages the barge', () => {
  const f = new Flight('Standard', false, 'Kestrel', undefined, false, 7)
  f.immunity = 500
  step(f)
  const ship = f.enemies[0]
  const guard = f.protector(ship)!
  if (!guard) throw Error('Missing drone')
  f.x = ship.x
  step(f, 68)
  expect(ship.hp).toBe(32)
  f.x = guard.origin
  step(f, 78)
  expect(guard.hp).toBeLessThanOrEqual(0)
  expect(f.protector(ship)).toBeFalsy()
  f.x = ship.x
  step(f, 51)
  expect(ship.hp).toBeLessThan(32)
})

it('reverses Glacier’s fan on a shield swap and carries damage through rupture', () => {
  const f = new Flight('Standard', false, 'Kestrel', undefined, false, 9)
  f.tick = BOSS_START
  f.immunity = 5000
  f.x = 266
  step(f, ENTRY + 150)
  const b = f.boss!
  expect(b.hp).toBe(b.maxHp)
  expect(b.unlit).toBe(-1)
  expect(f.hostile.some((s) => s.active)).toBe(true)
  const angle = b.fanAngle
  step(f, 90)
  expect(b.unlit).toBe(1)
  expect(b.fanAngle).toBeGreaterThan(angle)
  step(f, 90)
  expect(b.fanAngle).toBeCloseTo(angle)
  expect(b.hp).toBeLessThan(b.maxHp)
  b.hp = b.maxHp / 2 + 2
  f.thunderclap()
  expect(b.hp).toBe(b.maxHp / 2 - 10)
  expect(b.exposed).toBe(true)
  const copy = Flight.restore(f.checkpoint())
  step(f, 300)
  step(copy, 300)
  expect(copy.checkpoint()).toEqual(f.checkpoint())
})

it.each([3, 6, 9, 12])(
  'lets every stock Lv1 plane defeat flagship %i without parts or drafts',
  (route) => {
    for (const plane of planes) {
      const f = new Flight('Standard', false, plane, undefined, false, route)
      f.tick = BOSS_START
      f.immunity = 20000
      for (let i = 0; i < 12000 && !f.done; i++) {
        if (f.boss)
          f.x = f.boss.sealed
            ? f.boss.guns.find((g) => g.hp > 0)!.x
            : f.boss.polar && !f.boss.exposed
              ? 180 + 86 * f.boss.unlit
              : f.boss.x
        step(f)
      }
      expect(f.cleared, plane).toBe(true)
      expect(f.gunLevel).toBe(1)
    }
  },
)

it('warns for a full second and catches a fast swipe through a moving beam', () => {
  const f = new Flight('Standard', false, 'Kestrel', undefined, false, 10)
  step(f, 48)
  const { x, end } = f.beams[0]
  expect(Math.abs(x - end)).toBe(138)
  step(f, 59)
  expect(f.beams[0].live).toBe(false)
  step(f)
  expect(f.beams[0].live).toBe(true)
  expect(f.hull).toBe(3)
  f.x = x < 180 ? 35 : 325
  step(f)
  expect(f.hull).toBe(2)
  expect(f.lastHit).toBe('Sweeping beam')
})

it('locks the Crown center until both generators break and ends practice at rupture', () => {
  const f = new Flight(
    'Standard',
    false,
    'Kestrel',
    1,
    false,
    12,
    undefined,
    undefined,
    { phase: 1, level: 1, weapons: [] },
  )
  f.immunity = 5000
  step(f, 400)
  const boss = f.boss!
  expect(boss.hp).toBe(boss.maxHp)
  for (const g of boss.guns) {
    f.x = g.x
    step(f, 520)
    expect(g.hp).toBe(0)
  }
  expect(boss.sealed).toBe(false)
  f.x = 180
  step(f, 4300)
  expect(f.done).toBe(true)
  expect(f.phaseComplete).toBe(true)
  expect(boss.hp).toBeCloseTo(boss.maxHp / 2, -1)
  expect(f.cleared).toBe(false)
})

it('adds an Ace wing each sector and accelerates the exposed spiral', () => {
  for (const [i, script] of schedules.entries())
    expect(aceSchedules[i]).toHaveLength(script.length + 4)
  const counts = ['Standard', 'Ace'].map((mode) => {
    const f = new Flight(
      mode as 'Standard' | 'Ace',
      false,
      'Needle',
      2,
      false,
      12,
      undefined,
      undefined,
      { phase: 2, level: 4, weapons: ['Arc gun', 'Torpedo'] },
    )
    step(f, ENTRY - 1)
    expect(f.boss?.sealed).toBe(false)
    expect(f.boss!.hp).toBe(f.boss!.maxHp / 2)
    expect(f.build.evolved('Arc gun')).toBe(true)
    expect(f.gunLevel).toBe(4)
    step(f, 17)
    return f.hostile.filter((b) => b.active).length
  })
  expect(counts).toEqual([6, 12])
})
