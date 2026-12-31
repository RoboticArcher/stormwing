import { describe, expect, it } from 'vitest'
import { Flight, randomStream, STEP_MS } from './flight'

describe('Kestrel', () => {
  it('keeps small adjustments precise and holds position between inputs', () => {
    const flight = new Flight()
    flight.drag(1, -1, 16)
    flight.advance(100)
    expect([flight.x, flight.y]).toEqual([181, 379])
  })
  it('ramps to 3x and 5x for fast swipes and clamps both axes', () => {
    const flight = new Flight()
    flight.drag(20, -20, 16)
    expect([flight.x, flight.y]).toEqual([240, 280])
    flight.drag(500, -500, 10)
    expect([flight.x, flight.y]).toEqual([336, 24])
    flight.drag(-500, 500, 10)
    expect([flight.x, flight.y]).toEqual([24, 456])
  })
  it('simulates 60 Hz across different display clocks', () => {
    const a = new Flight(),
      b = new Flight()
    for (let i = 0; i < 120; i++) a.advance(1000 / 120)
    for (let i = 0; i < 30; i++) b.advance(1000 / 30)
    expect(a.tick).toBe(60)
    expect(b.tick).toBe(60)
    expect(a.shots).toEqual(b.shots)
  })
  it('fires twin Lv1 streams and reuses projectiles', () => {
    const game = new Flight()
    const pool = [...game.shots]
    game.advance(STEP_MS)
    expect(game.gunLevel).toBe(1)
    expect(game.shots.filter((s) => s.active).map((s) => s.x)).toEqual([
      169, 191,
    ])
    for (let i = 0; i < 3000; i++) {
      game.chips.length = 0 // Keep the firing pattern at Lv1.
      game.advance(STEP_MS)
    }
    expect(game.gunLevel).toBe(1)
    expect(game.shots.length).toBe(pool.length)
    expect(game.shots.every((shot, i) => shot === pool[i])).toBe(true)
    expect(game.shots.filter((s) => s.active).length).toBeLessThanOrEqual(14)
  })
  it('keeps seeded streams independent', () => {
    const a = randomStream(42),
      b = randomStream(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    expect(a()).not.toBe(randomStream(5)())
  })
})
