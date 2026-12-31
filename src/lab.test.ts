import { expect, it } from 'vitest'
import {
  Build,
  isWeapon,
  isPart,
  partner,
  weapons,
  type Card,
  type Weapon,
} from './lab'
import { Flight, randomStream, STEP_MS } from './flight'
import { BOSS_START } from './atolls'
import { freshLog, report, unlocked } from './records'

it('deals legal triples through 1,000 seeded eight-pick flights including redraws', () => {
  const evolved = new Set<Weapon>()
  let doubles = 0
  for (let seed = 0; seed < 1000; seed++) {
    const rng = randomStream(seed)
    const b = new Build(randomStream(seed * 1234567))
    const redraw = seed % 8
    for (let i = 0; i < 8; i++) {
      const hurt = rng() < 0.5
      function check() {
        const h = b.hand
        expect(h.length === 3 && new Set(h).size === 3).toBe(true)
        expect(
          h.every((c) =>
            isWeapon(c)
              ? b.rank[c] < 3 && (!!b.rank[c] || b.guns.length < 2)
              : i > 0 &&
                (isPart(c)
                  ? b.parts.length < 2 && !b.parts.includes(c)
                  : c !== 'Repair' || hurt),
          ),
        ).toBe(true)
        if (h.includes('Fuse'))
          expect(b.rank.Rockets > 0 || b.evolved('Torpedo')).toBe(true)
        const owned = b.guns.filter((w) => b.rank[w] < 3)
        if (owned.length) expect(owned.some((w) => h.includes(w))).toBe(true)
        if (b.parts.length < 2)
          for (const w of b.guns)
            if (b.rank[w] >= 2 && !b.parts.includes(partner(w)))
              expect(h).toContain(partner(w))
      }
      b.deal(hurt)
      check()
      if (i === redraw && b.canRedraw) {
        const old = b.hand
        b.deal(hurt)
        check()
        expect(b.hand.some((c) => !old.includes(c))).toBe(true)
        const second = b.hand
        b.deal(hurt)
        expect(b.hand).toBe(second)
      }
      const recipe = b.guns
        .flatMap((w) => [partner(w), w])
        .find((c) => b.hand.includes(c))
      const choice =
        seed % 2
          ? b.hand[Math.floor(rng() * 3)]
          : (recipe ?? b.hand.find(isWeapon) ?? b.hand[0])
      expect(b.pick(choice)).toBe(true)
    }
    const done = weapons.filter((w) => b.evolved(w))
    done.forEach((w) => evolved.add(w))
    if (done.length === 2) doubles++
  }
  expect(evolved.size).toBe(4)
  expect(doubles).toBeGreaterThan(0)
})

function step(f: Flight, n: number) {
  for (let i = 0; i < n; i++) f.advance(STEP_MS)
}
it('freezes eight times at the exact break even across batched frames', () => {
  const f = new Flight('Cadet', true, 'Manta', 42)
  f.immunity = 20000
  for (let i = 1; i <= 8; i++) {
    while (f.tick < i * 1800 && !f.build.hand.length) f.advance(97)
    const before = f.bombs
    f.advance(85)
    f.thunderclap()
    expect([f.tick, f.bombs, f.boss]).toEqual([1800 * i, before, undefined])
    f.choose(f.build.hand[0])
  }
  step(f, 1)
  expect(f.boss).toBeDefined()
  expect(f.build.picks).toBe(8)
})
function install(f: Flight, ...cards: Card[]) {
  for (const c of cards) {
    f.build.hand = [c]
    f.choose(c)
  }
}
it('beats Breakwater faster with two evolutions under identical stationary aim', () => {
  function time(strong: boolean) {
    const f = new Flight('Standard', false, 'Kestrel', undefined, false, 3)
    f.tick = BOSS_START
    f.immunity = 10000
    if (strong)
      install(
        f,
        'Rockets',
        'Rockets',
        'Fuse',
        'Rockets',
        'Torpedo',
        'Torpedo',
        'Lens',
        'Torpedo',
      )
    for (let i = 0; i < 10000 && !f.done; i++) f.advance(STEP_MS)
    expect(f.cleared).toBe(true)
    return (f.tick - BOSS_START) / 60
  }
  const weak = time(false),
    strong = time(true)

  expect(strong).toBeLessThan(weak)
})
it('Manta widens at each level and focuses Lightning in the reward-free range', () => {
  for (let level = 1; level <= 5; level++) {
    const f = new Flight('Standard', false, 'Manta', 42, true)
    f.power = (level - 1) * 2
    step(f, 1)
    const shots = f.shots.filter((s) => s.active)
    expect(shots).toHaveLength(2 * level + 1)
    expect(shots[0].vx).toBeCloseTo(-2.1 - level * 0.66)
    step(f, 599)
    expect(f.enemies.some((e) => !e.sniper)).toBe(true)
    step(f, 600)
    expect(f.enemies.every((e) => e.sniper)).toBe(true)
    step(f, 10)
    expect(f.enemies[0].midboss).toBe(true)
    expect(
      f.shots
        .filter((s) => s.active && s.pierce)
        .every((s) => Math.abs(s.vx) < 1),
    ).toBe(true)
    step(f, 600)
    expect(f.done && f.tick === 1800 && !f.build.hand.length).toBe(true)
  }
})
it('keeps separate plane records, shares medals and never repairs an untouched medal', () => {
  const f = new Flight('Cadet')
  f.tick = BOSS_START
  step(f, 120)
  f.boss!.hp = 1
  f.lastHit = 'Scout'
  f.hull--
  install(f, 'Repair')
  f.thunderclap()
  expect(f.medals).toEqual(['Clear'])
  const log = freshLog()
  report(f, log, true)
  expect(unlocked(log)).toBe(true)
  const m = new Flight('Cadet', false, 'Manta')
  m.score = 40
  expect(report(m, log, true).previous).toBe(0)
  expect(log.atolls.Cadet).toEqual({
    best: f.score,
    mantaBest: 40,
    medals: ['Clear'],
  })
})
it('checks Cadet intro', () => {
  const f = new Flight('Cadet', true, 'Kestrel', 42)
  step(f, 1800)

  expect(f.tick).toBe(1800)
})
it('fires the four evolved patterns and keeps the equipment after a hit', () => {
  const f = new Flight('Standard', false, 'Kestrel', 9, true)
  f.tick = 600
  install(
    f,
    'Arc gun',
    'Arc gun',
    'Arc gun',
    'Coil',
    'Wing guns',
    'Wing guns',
    'Gyro',
    'Wing guns',
  )
  step(f, 1)
  const target = f.enemies[0]
  target.y = 120
  f.enemies.push({ ...target, id: 50, x: 100 })
  step(f, 1)
  expect(f.arcs.map((a) => a.end.x)).toEqual([180, 100, 180])
  expect(target.hp).toBe(14)
  const ring = f.shots.filter((s) => s.active && s.kind === 'Wing guns')
  expect(ring).toHaveLength(8)
  expect(new Set(ring.map((s) => Math.atan2(s.vy, s.vx))).size).toBe(8)
  f.power = 4
  Object.assign(f.hostile[0], { active: true, x: f.x, y: f.y, r: 4 })
  step(f, 1)
  expect(f.gunLevel).toBe(2)
  expect(f.build.evolved('Wing guns') && f.build.evolved('Arc gun')).toBe(true)

  const g = new Flight('Standard', false, 'Manta', 9, true)
  g.tick = 1200
  install(
    g,
    'Rockets',
    'Rockets',
    'Fuse',
    'Rockets',
    'Torpedo',
    'Lens',
    'Torpedo',
    'Torpedo',
  )
  step(g, 1)
  expect(g.shots.filter((s) => s.kind === 'Torpedo' && s.pierce)).toHaveLength(
    2,
  )
  expect(g.shots.filter((s) => s.kind === 'Rockets')).toHaveLength(4)
  let split = false,
    wave = false
  for (let i = 0; i < 80; i++) {
    g.enemies[0].origin = 180 - 80 * Math.sin((g.tick % 600) / 61)
    step(g, 1)
    split ||= g.shots.some((s) => s.active && s.kind === 'fragment')
    wave ||= g.blasts.some((b) => b.radius === 78 * 1.25)
  }
  expect(split && wave).toBe(true)
})
it('warns before an incompatible final slot and rejects stale choices', () => {
  const f = new Flight()
  install(f, 'Rockets', 'Arc gun', 'Fuse')
  expect(f.build.conflict('Lens')).toBe(true)
  expect(f.build.conflict('Coil')).toBe(false)
  expect(f.build.pick('Lens')).toBe(false)
  expect(f.build.parts).toEqual(['Fuse'])
})
