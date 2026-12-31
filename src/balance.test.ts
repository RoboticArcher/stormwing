import { it, expect } from 'vitest'
import { Flight, STEP_MS } from './flight'
import { planes } from './lab'
import { BOSS_START } from './atolls'
import { routes } from './campaign'

it.each([1, 3, 5])(
  'compares all bosses with matched Lv%i equipment across airframes',
  (level) => {
    for (const [i, spec] of routes.entries()) {
      const times = planes.map((plane) => {
        const f = new Flight('Standard', false, plane, undefined, false, i + 1)
        f.tick = BOSS_START
        f.immunity = 20000
        f.power = 2 * (level - 1)
        if (level === 3) {
          f.build.guns.push('Rockets')
          f.build.rank.Rockets = 2
        }
        for (let t = 0; t < 12000 && !f.cleared; t++) {
          const b = f.boss
          if (b)
            f.x = b.sealed
              ? b.guns.find((g) => g.hp > 0)!.x
              : b.polar && b.route !== 8 && !b.exposed
                ? 180 + 86 * b.unlit
                : b.x
          f.advance(STEP_MS)
        }
        expect(f.cleared, spec.boss + ' ' + plane).toBe(true)
        return Math.round((f.tick - BOSS_START) / 60)
      })
      // Allow weak flanks and coupling hits, but catch double damage or
      // unwinnable lanes. These are ideal aim times, not player clear times.
      expect(Math.max(...times), spec.boss).toBeLessThanOrEqual(
        level === 1 ? 140 : 75,
      )
      expect(Math.max(...times) / Math.min(...times), spec.boss).toBeLessThan(
        1.8,
      )
      if (process.env.STORMWING_BALANCE) console.log(level, spec.boss, times)
    }
  },
)
