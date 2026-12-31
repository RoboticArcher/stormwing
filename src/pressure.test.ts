import { it, expect } from 'vitest'
import { Flight, STEP_MS } from './flight'

// Repeat a dense section between scheduled spawns. Reset positions outside
// the measured region to maintain pressure without allocating projectiles.
it('keeps all 350 threats, 150 tracers and 40 enemies live under load', () => {
  const f = new Flight()
  f.advance(STEP_MS)
  const scout = f.enemies[0]
  f.enemies.length = 0
  for (let i = 0; i < 40; i++) {
    const x = 22 + (i % 10) * 35
    f.enemies.push({ ...scout, id: i + 1, x, origin: x, hp: 1e9, bank: 0 })
  }
  for (let i = 0; i < 350; i++) {
    Object.assign(f.hostile[i], {
      active: true,
      x: (i % 25) * 14 + 8,
      vy: 2,
      r: 3,
    })
    if (i < 150)
      Object.assign(f.shots[i], {
        active: true,
        x: (i % 15) * 23 + 12,
        vy: -8,
        r: 3,
        pierce: true,
      })
  }
  const frames = process.env.STORMWING_SOAK ? 54000 : 600
  const times = new Float64Array(frames)
  for (let t = 0; t < frames; t++) {
    f.tick = f.lastShot = 1
    f.immunity = 2
    for (const e of f.enemies) {
      e.age = 20
      e.y = 45 + Math.floor((e.id - 1) / 10) * 65
    }
    for (let i = 0; i < 350; i++) {
      f.hostile[i].y = (i * 31 + 2 * t) % 480
      if (i < 150) {
        const s = f.shots[i]
        s.y = 480 - ((i * 47 + 8 * t) % 480)
        s.life = 100
        if (s.y > 472) s.hits.clear()
      }
    }
    const start = performance.now()
    f.advance(STEP_MS)
    times[t] = performance.now() - start
  }
  expect(f.enemies).toHaveLength(40)
  expect(f.hostile.filter((b) => b.active)).toHaveLength(350)
  expect(f.shots.filter((s) => s.active)).toHaveLength(150)
  if (process.env.STORMWING_SOAK)
    console.log(
      frames,
      'steps, p95 simulation ms',
      times.sort()[Math.ceil(frames * 0.95) - 1],
    )
}, 30000)
