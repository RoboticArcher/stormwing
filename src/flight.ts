export const STEP_MS = 1000 / 60
export const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n))

export function randomStream(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export class Flight {
  x = 180
  y = 380
  tick = 0
  readonly gunLevel = 1
  readonly shots = Array.from({ length: 160 }, () => ({
    x: 0,
    y: 0,
    active: false,
  }))
  private next = 0
  private elapsed = 0

  // Input is expressed in field units, independent of the rendered size.
  drag(dx: number, dy: number, ms: number, sensitivity = 1) {
    const speed = Math.hypot(dx, dy) / Math.max(ms, 1)
    const t = clamp((speed - 0.15) / 0.8, 0, 1)
    const ramp = t * t * (3 - 2 * t)
    this.x = clamp(this.x + dx * (1 + 2 * ramp) * sensitivity, 24, 336)
    this.y = clamp(this.y + dy * (1 + 4 * ramp) * sensitivity, 24, 456)
  }

  advance(delta: number) {
    this.elapsed += Math.min(delta, 100)
    while (this.elapsed + 1e-8 >= STEP_MS) {
      this.elapsed -= STEP_MS
      this.step()
    }
  }

  private step() {
    for (const shot of this.shots) {
      if (!shot.active) continue
      shot.y -= 8
      if (shot.y < -10) shot.active = false
    }
    if (this.tick % 9 === 0) {
      for (const offset of [-11, 11]) {
        const shot = this.shots[this.next]
        this.next = (this.next + 1) % this.shots.length
        shot.x = this.x + offset
        shot.y = this.y - 17
        shot.active = true
      }
    }
    this.tick++
  }
}
