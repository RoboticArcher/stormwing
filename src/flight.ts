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

export const DURATION = 3600
export const CORE = 4
type Point = { x: number; y: number }
type Enemy = Point & {
  id: number
  origin: number
  age: number
  sniper: boolean
  hp: number
  angle: number
  leader: boolean
  bank: number
  flash: number
  radius: number
  supply: boolean
}
type EventName =
  | 'fire'
  | 'kill'
  | 'graze'
  | 'bomb'
  | 'hit'
  | 'power'
  | 'burst'
  | 'lock'
  | 'snipe'
  | 'chip'
export type Cue = Point & { name: EventName; tick: number }
const projectile = () => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  r: 0,
  active: false,
  near: false,
  grazed: false,
  pierce: false,
  hits: new Set<number>(),
  sniper: false,
})

// A positive lane is a five-scout V. Negative lanes mark the heavy gunships.
const waves = [
  [0, 180],
  [2, 100],
  [4, 260],
  [7, -85],
  [9, -265],
  [11, 180],
  [13, 94],
  [14, -285],
  [15, 246],
  [17, 154],
  [19, 270],
  [21, -95],
  [21, 255],
  [23, 130],
  [25, -248],
  [25, 100],
  [27, 266],
  [29, 180],
  [31, -70],
  [31, -290],
  [32, 180],
  [34, 96],
  [36, 262],
  [37, -180],
  [38, 110],
  [40, 246],
  [41, -84],
  [42, 180],
  [44, 94],
  [45, -278],
  [46, 262],
  [48, 154],
  [49, -92],
  [50, 238],
  [51, -266],
  [52, 110],
  [54, 262],
  [55, -85],
  [55, -275],
  [56, 180],
  [58, 180],
]

function sweep(x: number, y: number, dx: number, dy: number) {
  const t = clamp(-(x * dx + y * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return (x + t * dx) ** 2 + (y + t * dy) ** 2
}

export class Flight {
  x = 180
  y = 380
  private lastX = this.x
  private lastY = this.y
  tick = 0
  hull = 3
  immunity = 0
  bombs = 2
  power = 0
  charge = 0
  burst = 0
  score = 0
  chain = 0
  bestChain = 0
  chainTime = 0
  grazes = 0
  kills = 0
  peakLevel = 1
  lastHit = ''
  lastShot = -10
  private wave = 0
  private serial = 0
  private elapsed = 0
  private rng = randomStream(194)
  readonly shots = Array.from({ length: 160 }, projectile)
  readonly hostile = Array.from({ length: 350 }, projectile)
  readonly enemies: Enemy[] = []
  readonly chips: (Point & { age: number; recovery: boolean; vx: number })[] =
    []
  readonly cues: Cue[] = []
  get gunLevel() {
    return 1 + Math.floor(this.power / 2)
  }
  get multiplier() {
    return Math.min(5, 1 + Math.floor(this.chain / 10))
  }
  get done() {
    return this.tick >= DURATION || this.hull === 0
  }
  private cue(name: EventName, at: Point = this) {
    this.cues.push({ name, x: at.x, y: at.y, tick: this.tick })
  }

  drag(dx: number, dy: number, ms: number, sensitivity = 1) {
    const speed = Math.hypot(dx, dy) / Math.max(ms, 1)
    const t = clamp((speed - 0.15) / 0.8, 0, 1)
    const ramp = t * t * (3 - 2 * t)
    this.x = clamp(this.x + dx * (1 + 2 * ramp) * sensitivity, 24, 336)
    this.y = clamp(this.y + dy * (1 + 4 * ramp) * sensitivity, 24, 456)
  }

  advance(delta: number) {
    this.elapsed += Math.min(delta, 100)
    while (!this.done && this.elapsed + 1e-8 >= STEP_MS) {
      this.elapsed -= STEP_MS
      this.step()
    }
  }

  thunderclap() {
    if (this.done || !this.bombs) return
    this.bombs--
    this.cue('bomb')
    this.immunity = Math.max(this.immunity, 72)
    for (const b of this.hostile) b.active = false
    for (const e of this.enemies)
      if (e.y >= 0 && e.y <= 480 && e.hp > 0) this.damage(e, 12)
  }

  private energize(amount: number) {
    if (this.immunity || this.burst) return
    this.charge += amount
    if (this.charge >= 100) {
      this.charge = 0
      this.burst = 240
      this.cue('burst')
    }
  }

  private damage(e: Enemy, amount: number) {
    e.hp -= amount
    e.flash = 4
    if (e.hp > 0) return
    this.cue('kill', e)
    this.score += (e.sniper ? 500 : 100) * this.multiplier
    this.bestChain = Math.max(this.bestChain, ++this.chain)
    this.chainTime = 150
    this.kills++
    this.energize(2)
    if (e.supply)
      this.chips.push({ x: e.x, y: e.y, age: 0, recovery: false, vx: 0 })
  }

  private hit(source: string) {
    this.hull--
    this.lastHit = source
    this.chain = this.chainTime = 0
    this.immunity = 90
    this.cue('hit')
    if (this.gunLevel > 1) {
      this.power -= 2
      this.chips.push({
        x: this.x,
        y: this.y,
        age: 0,
        recovery: true,
        vx: this.x > 180 ? -2 : 2,
      })
    }
    for (const b of this.hostile) {
      if (!b.active) continue
      b.near = false
      if ((b.x - this.x) ** 2 + (b.y - this.y) ** 2 <= 80 ** 2) b.active = false
    }
  }

  private pickups() {
    for (let i = this.chips.length - 1; i >= 0; i--) {
      const c = this.chips[i]
      c.age++
      if (c.recovery && c.age <= 36) {
        c.x += c.vx
        c.y = clamp(c.y - 2, 14, 466)
        continue
      }
      c.y += 1.65
      if (Math.hypot(this.x - c.x, this.y - c.y) <= 48) {
        const before = this.gunLevel
        if (this.power === 8) {
          this.score += 250
          this.energize(8)
        } else this.power = Math.min(8, this.power + (c.recovery ? 2 : 1))
        this.peakLevel = Math.max(this.gunLevel, this.peakLevel)
        this.cue(before === this.gunLevel ? 'chip' : 'power')
      } else if (c.y < 496) continue
      this.chips.splice(i, 1)
    }
  }

  private fire() {
    const level = this.gunLevel
    if (this.tick - this.lastShot < 10 - level) return
    this.lastShot = this.tick
    this.cue('fire')
    const count = level + 1
    for (let i = 0; i < count + (this.burst ? 2 : 0); i++) {
      const s = this.shots.find((b) => !b.active)!
      const cross = i >= count
      const fraction = cross
        ? i === count
          ? -1
          : 1
        : (2 * i) / (count - 1) - 1
      s.active = true
      s.x = this.x + fraction * (cross ? 19 : 11)
      s.y = this.y - 17
      s.vx = fraction * (cross ? -2.9 : (level - 1) * 0.42)
      s.vy = -8
      s.r = 1.6 + level * 0.34
      s.pierce = !!this.burst
      s.hits.clear()
    }
  }

  private spawn() {
    while (waves[this.wave]?.[0] * 60 === this.tick) {
      const lane = waves[this.wave++][1]
      const sniper = lane < 0
      const drift = this.rng() < 0.5 ? -1 : 1
      const wing = sniper ? 0 : 2
      for (let j = -wing; j <= wing; j++) {
        const x = Math.abs(lane) + j * 38
        this.enemies.push({
          id: ++this.serial,
          x,
          y: -20 - Math.abs(j) * 30,
          origin: x,
          sniper,
          age: -Math.abs(j) * 16,
          leader: j === 0,
          bank: drift * (this.tick < 420 ? 15 : 34),
          hp: sniper ? 22 : 2,
          angle: 0,
          radius: sniper ? 17 : 12,
          flash: 0,
          supply: j === 0 || Math.abs(j) === 2,
        })
      }
    }
  }

  private shoot(e: Enemy, offset: number) {
    if (e.x < 0 || e.x > 360 || e.y < 0 || e.y > 480) return
    const b = this.hostile.find((b) => !b.active)!
    b.active = true
    b.x = e.x
    b.y = e.y
    b.r = e.sniper ? 5 : 4
    b.sniper = e.sniper
    b.grazed = false
    b.near = false
    const speed = e.sniper ? 6.6 : 2.1
    b.vx = Math.cos(e.angle + offset) * speed
    b.vy = Math.sin(e.angle + offset) * speed
  }

  private fleet() {
    this.spawn()
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      if (e.hp <= 0 || e.y > 505) {
        this.enemies.splice(i, 1)
        continue
      }
      const x = e.x,
        y = e.y
      const age = ++e.age
      if (e.flash) e.flash--
      if (e.sniper) {
        if (age <= 48) e.y += 2
        if (age <= 72) e.angle = Math.atan2(this.y - e.y, this.x - e.x)
        if (age === 72) this.cue('lock', e)
        if (age >= 126 && age <= 146 && (age - 126) % 5 === 0) {
          if (age === 126) this.cue('snipe', e)
          this.shoot(e, 0)
        }
        if (age > 165) e.y += 3
      } else {
        e.y += 1.875
        e.x = clamp(
          e.origin + e.bank * Math.sin(Math.max(age, 0) / 46),
          16,
          344,
        )
        if (age === 66 && (e.supply || this.tick >= 420)) {
          e.angle = Math.atan2(this.y - e.y, this.x - e.x)
          // The lead drone spreads a fan, wingmen leave straight lanes.
          if (e.leader) {
            this.shoot(e, -0.32)
            this.shoot(e, 0.32)
          } else e.angle = Math.PI / 2
          this.shoot(e, 0)
        }
      }
      if (
        !this.immunity &&
        sweep(
          x - this.lastX,
          y - this.lastY,
          e.x - x - this.x + this.lastX,
          e.y - y - this.y + this.lastY,
        ) <=
          (CORE + e.radius) ** 2
      ) {
        this.hit(e.sniper ? 'Gunship collision' : 'Scout collision')
        e.hp = 0
      }
    }
  }

  private friendlyFire() {
    for (const s of this.shots) {
      if (!s.active) continue
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.y < 0 || s.hits.has(e.id)) continue
        if (sweep(s.x - e.x, s.y - e.y, s.vx, s.vy) <= (e.radius + s.r) ** 2) {
          this.damage(e, s.pierce ? 2 : 1)
          if (!s.pierce) {
            s.active = false
            break
          }
          s.hits.add(e.id)
        }
      }
      s.x += s.vx
      s.y += s.vy
      if (s.y < -10 || s.x < -10 || s.x > 370) s.active = false
    }
  }

  private incoming() {
    for (const b of this.hostile) {
      if (!b.active) continue
      const d = sweep(
        b.x - this.lastX,
        b.y - this.lastY,
        b.vx - this.x + this.lastX,
        b.vy - this.y + this.lastY,
      )
      b.x += b.vx
      b.y += b.vy
      const contact = CORE + b.r
      if (!this.immunity && d <= contact ** 2) {
        b.active = false
        this.hit(b.sniper ? 'Sniper volley' : 'Scout round')
      } else if (!this.immunity && !b.grazed && d <= (contact + 10) ** 2) {
        b.near = true
      }
      if (
        b.near &&
        (b.x - this.x) ** 2 + (b.y - this.y) ** 2 > (contact + 10) ** 2
      ) {
        b.near = false
        if (!this.immunity) {
          this.grazes++
          this.score += 25
          this.energize(4)
          this.cue('graze')
          // Retire this round from further graze scoring.
          b.grazed = true
        }
      }
      if (b.x < -8 || b.x > 368 || b.y < -8 || b.y > 488) b.active = false
    }
  }

  private step() {
    if (this.immunity) this.immunity--
    if (this.burst) this.burst--
    // Hold the chain during the introduction to the first sniper.
    const intermission =
      this.tick >= 360 && this.tick < 420 && !this.enemies.some((e) => e.hp > 0)
    if (!intermission && this.chainTime && --this.chainTime === 0)
      this.chain = 0
    this.fleet()
    if (this.hull) this.incoming()
    if (this.hull) {
      this.friendlyFire()
      this.fire()
      this.pickups()
    }
    this.lastX = this.x
    this.lastY = this.y
    this.tick++
  }
}
