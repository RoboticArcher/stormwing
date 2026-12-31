import { ARMOR, Breakwater, ENTRY, LOCK, type Turret } from './breakwater'
import {
  BOSS_START,
  isBreak,
  PETREL_HP,
  RESCUE_TICKS,
  RING,
  cargo,
  waves,
  type Cargo,
} from './atolls'
export { DURATION } from './atolls'
export type Difficulty = 'Standard' | 'Cadet'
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
  dropsPow: boolean
  cargo?: Cargo
  midboss: boolean
  warning: number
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
  | 'rescue'
  | 'supply'
  | 'block'
  | 'alert'
  | 'flagship'
  | 'rupture'
  | 'beacon'
export type Cue = Point & { name: EventName; tick: number }
const projectile = () => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  r: 0,
  active: false,
  near: false,
  closest: Infinity,
  closestTick: 0,
  flagship: false,
  grazed: false,
  pierce: false,
  armor: 1,
  hits: new Set<number>(),
  sniper: false,
  midboss: false,
})

function sweep(x: number, y: number, dx: number, dy: number) {
  const t = clamp(-(x * dx + y * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return (x + t * dx) ** 2 + (y + t * dy) ** 2
}

const hull = [
  [0, 5, 39],
  [-43, 0, 23],
  [43, 0, 23],
  [-86, 4, 30],
  [86, 4, 30],
  [-123, -5, 16],
  [123, -5, 16],
]
export class Flight {
  x = 180
  y = 380
  private lastX = this.x
  private lastY = this.y
  tick = 0
  hull: number
  readonly maxHull: number
  shield = false
  private nextPow = 0
  readonly lessons = new Set<string>()
  readonly rewards: (Point & { tick: number; text: string; color: string })[] =
    []
  rescued = 0
  pilot?: Point & { held: number }
  private supplyIndex = 0
  notice = ''
  noticeUntil = 0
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
  boss?: Breakwater
  dodge?: { gap: number; tick: number; source: string }
  get cleared() {
    return this.boss?.hp === 0
  }
  get medals() {
    return this.cleared
      ? [
          'Clear',
          ...(this.rescued === 3 ? ['Rescue'] : []),
          ...(this.hull === this.maxHull ? ['Untouched'] : []),
        ]
      : []
  }
  lastShot = -10
  private wave = 0
  private serial = 0
  private elapsed = 0
  private rng = randomStream(194)
  readonly shots = Array.from({ length: 160 }, projectile)
  readonly hostile = Array.from({ length: 350 }, projectile)
  readonly enemies: Enemy[] = []
  readonly chips: (Point & {
    age: number
    cargo?: Cargo
    recovery: boolean
    vx: number
  })[] = []
  readonly cues: Cue[] = []

  constructor(
    readonly difficulty: Difficulty = 'Standard',
    readonly autoBomb = false,
  ) {
    this.hull = this.maxHull = difficulty === 'Cadet' ? 5 : 3
  }
  get leg() {
    return Math.min(4, Math.floor(this.tick / 3600))
  }
  private announce(text: string) {
    this.notice = text
    this.noticeUntil = this.tick + 120
  }
  get gunLevel() {
    return 1 + Math.floor(this.power / 2)
  }
  get multiplier() {
    return Math.min(5, 1 + Math.floor(this.chain / 10))
  }
  get done() {
    return (this.boss?.wreck ?? 0) >= 155 || this.hull === 0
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
    if (this.done || this.cleared || !this.bombs) return
    this.bombs--
    this.cue('bomb')
    this.immunity = Math.max(this.immunity, 72)
    for (const b of this.hostile) b.active = false
    if (this.boss?.ready) {
      for (const gun of this.boss.guns)
        if (this.boss.ready && gun.hp > 0) this.strike(this.boss, 12, gun)
      if (this.boss.ready) this.strike(this.boss, 12)
    }
    for (const e of this.enemies)
      if (e.y >= 0 && e.y <= 480 && e.hp > 0) this.damage(e, 12)
  }

  private strike(b: Breakwater, amount: number, gun?: Turret) {
    this.chainTime = 150
    if (gun) {
      gun.flash = 3
      gun.hp = Math.max(0, gun.hp - amount)
      if (!gun.hp) {
        gun.warning = 0
        this.cue('kill', gun)
        this.announce(gun.x < 180 ? 'Left gun down' : 'Right gun down')
        this.drop(gun)
      }
    } else b.flash = 3
    b.hp = Math.max(0, b.hp - amount)
    if (!b.hp) {
      for (const bullet of this.hostile) bullet.active = false
      for (const shot of this.shots) shot.active = false
      for (const g of b.guns) g.warning = 0
      this.score += 5000 * this.multiplier + 2000 * this.medals.length
      this.kills++
      this.bestChain = Math.max(++this.chain, this.bestChain)
      this.cue('rupture', b)
      this.announce('Breakwater down')
    } else if (!b.exposed && b.hp <= ARMOR / 2) {
      b.exposed = true
      b.phaseTick = 0
      this.lessons.add('Hit the core for double damage')
      this.cue('rupture', b)
      for (const dx of [-32, 32]) this.cue('kill', { x: b.x + dx, y: b.y })
    }
  }

  private flagship() {
    if (this.tick === BOSS_START) {
      this.boss = new Breakwater()
      this.cue('flagship')
      this.announce('Breakwater')
    }
    const b = this.boss
    if (!b) return
    const oldY = b.y
    b.move()
    if (!b.ready) return
    if (b.age === 121) this.lessons.add('Break a side gun to stop its fire')
    // Hull and outboard nacelles use separate swept circles.
    for (const [dx, dy, r] of hull) {
      if (
        !this.immunity &&
        sweep(
          b.x + dx - this.lastX,
          oldY + dy - this.lastY,
          this.lastX - this.x,
          b.y - oldY + this.lastY - this.y,
        ) <=
          (CORE + r) ** 2
      )
        this.hit('Breakwater collision')
    }
    if (!this.hull || !b.ready) return
    const time = b.age - ENTRY
    for (const [i, g] of b.guns.entries()) {
      if (!g.hp) continue
      const age = (time + 120 * i) % 240
      g.warning = age < 108 ? age + 1 : 0
      if (age <= 24) b.track(g, this.x, this.y)
      if (age === 24) this.cue('lock', g)
      const fire = age - 24 - LOCK
      if (fire >= 0 && fire <= 30 && fire % 5 === 0) {
        if (!fire) this.cue('snipe', g)
        this.shoot(g, 0, true, true)
      }
    }
    if (!b.exposed) return
    const beat = ++b.phaseTick % 105
    b.fan = beat >= 65 ? beat - 64 : 0
    if (!beat) {
      const muzzle = { x: b.x, y: b.y + 42, angle: Math.PI / 2 }
      const count = b.phaseTick % 210 ? 4 : 3.5
      for (let i = -count; i <= count; i++)
        this.shoot(muzzle, i * 0.25, false, true)
      this.cue('alert', muzzle)
    }
  }

  private impact(b: Breakwater, s: ReturnType<typeof projectile>) {
    const touches = (x: number, y: number, r: number) =>
      sweep(s.x - x, s.y - y, s.vx, s.vy) <= (r + s.r) ** 2
    const damage = (s.pierce ? 2 : 1) * s.armor
    const gun = b.guns.find((g) => g.hp > 0 && touches(g.x, g.y - 5, 26))
    if (gun) this.strike(b, damage, gun)
    else if (touches(b.x, b.y + 10, 34))
      this.strike(b, b.exposed ? damage * 2 : damage)
    else if (hull.some(([dx, dy, r]) => touches(b.x + dx, b.y + dy, r)))
      this.strike(b, damage * 0.5)
    else return
    s.active = false
  }

  private energize(amount: number) {
    if (this.immunity || this.burst) return
    this.charge += amount
    if (this.charge >= 100) {
      this.charge = 0
      this.burst = 240
      this.cue('burst')
      this.lessons.add('Full ring: automatic Lightning')
    }
  }

  private damage(e: Enemy, amount: number) {
    e.hp -= amount
    e.flash = 4
    if (e.midboss) this.chainTime = 150
    if (e.hp > 0) return
    this.cue('kill', e)
    this.score += (e.midboss ? 5000 : e.sniper ? 500 : 100) * this.multiplier
    this.bestChain = Math.max(this.bestChain, ++this.chain)
    this.chainTime = 150
    if (this.chain === 10)
      this.lessons.add('Chain kills to multiply your score')
    this.kills++
    this.energize(2)
    if (e.midboss) {
      this.announce('Petrel down')
      for (const b of this.hostile) b.active = false
      for (const dx of [-36, 36]) this.cue('kill', { x: e.x + dx, y: e.y - 6 })
    }
    if (e.cargo) {
      this.supplyIndex++
      // The second crate from each transport now banks directly.
      this.score += 100
      this.drop(e, e.cargo)
    } else if (e.dropsPow) this.drop(e)
  }

  get canDropPow() {
    return this.tick >= this.nextPow && !this.chips.length
  }

  private drop({ x, y }: Point, cargo?: Cargo) {
    // Only one routine drop in play. Reserve a second slot for hit recovery.
    if (!cargo && !this.canDropPow) {
      this.score += 100
      return
    }
    const previous = this.chips.findIndex((c) => !c.recovery)
    if (previous >= 0) {
      this.chips.splice(previous, 1)
      this.score += 100
    }
    this.nextPow = this.tick + (this.tick < 420 ? 180 : 360)
    this.chips.push({ x, y, cargo, age: 0, recovery: false, vx: 0 })
    this.lessons.add(
      cargo === 'shield'
        ? 'Blue shield: block one hit'
        : cargo === 'bomb'
          ? 'Red bomb: refill one bomb'
          : 'POW: gun power up',
    )
  }

  private hit(source: string) {
    if (this.shield) {
      this.shield = false
      this.immunity = 90
      this.cue('block')
      this.announce('Shield spent')
      return
    }
    if (this.difficulty === 'Cadet' && this.autoBomb && this.bombs) {
      this.thunderclap()
      this.announce('Auto Thunderclap')
      return
    }
    this.hull--
    this.lastHit = source
    this.chain = this.chainTime = 0
    this.immunity = 90
    this.cue('hit')
    if (this.gunLevel > 1) {
      this.power -= 2
      this.lessons.add('Hit! Recover the lost POW')
      const old = this.chips.findIndex((c) => c.recovery)
      if (old >= 0) {
        this.chips.splice(old, 1)
        this.score += 100
      }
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

  private reward(text: string, color: string) {
    this.rewards.push({ x: this.x, y: this.y, tick: this.tick, text, color })
  }

  private collect(item: Cargo) {
    this.cue('supply')
    if (item === 'shield' && !this.shield) {
      this.shield = true
      this.reward('+SHIELD', '#85dbff')
    } else if (item === 'bomb' && this.bombs < 3) {
      this.bombs++
      this.reward('+BOMB', '#ff988d')
    } else {
      this.score += 250
      this.reward('+250', '#ffdf64')
    }
  }

  private pickups() {
    const p = this.pilot
    if (p) {
      p.y += 1
      p.held = Math.hypot(this.x - p.x, this.y - p.y) <= RING ? p.held + 1 : 0
      if (p.held === RESCUE_TICKS) {
        this.rescued++
        this.cue('rescue', p)
        this.announce('Pilot aboard')
        this.pilot = undefined
      } else if (p.y > 480 + RING) this.pilot = undefined
    }
    for (let i = this.chips.length - 1; i >= 0; i--) {
      const c = this.chips[i]
      c.age++
      if (c.recovery && c.age <= 36) {
        c.x += c.vx
        c.y = clamp(c.y - 2, 14, 466)
        continue
      }
      const dx = this.x - c.x,
        dy = this.y - c.y
      const distance = Math.hypot(dx, dy)
      const pull = clamp(((c.recovery ? 68 : 90) - distance) / 55, 0, 1)
      c.x += dx * pull * 0.12
      c.y += dy * pull * 0.12 + 1.65 * (1 - pull)
      if (distance <= 48) {
        if (c.cargo) this.collect(c.cargo)
        else {
          const before = this.gunLevel
          const full = this.power === 8
          if (full) {
            this.score += 250
            this.energize(8)
          } else this.power = Math.min(8, this.power + (c.recovery ? 2 : 1))
          this.peakLevel = Math.max(this.gunLevel, this.peakLevel)
          this.reward(
            full
              ? '+250'
              : before === this.gunLevel
                ? '+POW  1/2'
                : 'GUN LV' + this.gunLevel + '!',
            '#ffdf64',
          )
          this.cue(before === this.gunLevel ? 'chip' : 'power')
        }
      } else if (c.y < 496) continue
      this.chips.splice(i, 1)
    }
  }

  private fire() {
    const level = this.gunLevel
    const interval = 10 - level
    if (this.tick - this.lastShot < interval) return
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
      // Spread pellets share penetration against the flagship’s thick plating.
      s.armor = 1 - (level - 1) / 8
      s.hits.clear()
    }
  }

  private spawn() {
    while (waves[this.wave]?.tick === this.tick) {
      const { pattern, x: lane } = waves[this.wave++]
      if (pattern === 'pilot') {
        this.pilot = { x: lane, y: -RING, held: 0 }
        this.cue('alert')
        this.lessons.add('Hold in the SOS ring to rescue')
        continue
      }
      const sniper = pattern === 'sniper'
      const midboss = pattern === 'petrel'
      const item =
        pattern === 'supply'
          ? cargo[this.supplyIndex % cargo.length]
          : undefined
      if (midboss) this.cue('alert')
      const diagonal = pattern === 'left' || pattern === 'right'
      const drift = diagonal
        ? pattern === 'left'
          ? -1
          : 1
        : this.rng() < 0.5
          ? -1
          : 1
      const wing = pattern === 'trio' ? 1 : sniper || midboss || item ? 0 : 2
      for (let j = -wing; j <= wing; j++) {
        const offset = diagonal ? 2 + drift * j : Math.abs(j)
        const x = lane + j * 38
        this.enemies.push({
          id: ++this.serial,
          x,
          y: midboss ? -44 : -20 - offset * 30,
          origin: x,
          sniper,
          midboss,
          cargo: item,
          warning: 0,
          age: -offset * 16,
          leader: offset === 0,
          bank: drift * (this.tick < 420 ? 15 : 34),
          hp: midboss ? PETREL_HP : sniper ? 22 : item ? 6 : 2,
          angle: 0,
          radius: midboss ? 34 : sniper ? 17 : item ? 15 : 12,
          flash: 0,
          dropsPow: j === 0 || (this.tick < 420 && Math.abs(j) === 2),
        })
      }
    }
  }

  private shoot(
    e: Point & { angle: number; sniper?: boolean; midboss?: boolean },
    offset: number,
    aimed = !!e.sniper,
    flagship = false,
  ) {
    if (e.x < 0 || e.x > 360 || e.y < 0 || e.y > 480) return
    this.lessons.add('Skim bullets to charge Lightning')
    const b = this.hostile.find((b) => !b.active)!
    b.active = true
    b.x = e.x
    b.y = e.y
    b.r = aimed ? 5 : 4
    b.sniper = aimed
    b.midboss = !!e.midboss
    b.flagship = flagship
    b.closest = Infinity
    b.grazed = false
    b.near = false
    const speed =
      (aimed ? 6.6 : e.midboss || flagship ? 2.45 : 2.1) *
      (this.difficulty === 'Cadet' ? 0.75 : 1)
    b.vx = Math.cos(e.angle + offset) * speed
    b.vy = Math.sin(e.angle + offset) * speed
  }

  // Both gunships use the same tracking, lock and 54-tick escape window.
  private volley(e: Enemy, age: number) {
    e.warning = age >= 48 && age <= 146 ? age : 0
    if (age <= 72) e.angle = Math.atan2(this.y - e.y, this.x - e.x)
    if (age === 48) this.lessons.add('Dodge when the line turns red')
    if (age === 72) this.cue('lock', e)
    if (age >= 126 && age <= 146 && (age - 126) % 5 === 0) {
      if (age === 126) this.cue('snipe', e)
      this.shoot(e, 0, true)
    }
  }

  private petrel(e: Enemy) {
    // Four passes, then withdraw above the reef before the sector break.
    if (e.age > 960) {
      e.y -= 2
      if (e.y < -50) e.hp = 0
      return
    }
    const phase = ((e.age - 1) % 240) + 1
    if (e.age <= 60) e.y += 2
    if (phase <= 48 || phase > 146)
      e.x += Math.sin((e.age * Math.PI) / 240) * 1.6
    this.volley(e, phase)
    if (phase === 164 || phase === 214) {
      e.angle = Math.PI / 2
      const width = phase === 164 ? 3 : 3.5
      for (let i = -width; i <= width; i++) this.shoot(e, i * 0.27)
    }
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
      if (e.midboss) this.petrel(e)
      else if (e.cargo) {
        e.y += 1.35
        e.x = e.origin + Math.sin(age / 54) * 27
      } else if (e.sniper) {
        if (age <= 48) e.y += 2
        this.volley(e, age)
        if (age > 165) e.y += 3
      } else {
        e.y += 1.875
        e.x = clamp(
          e.origin + e.bank * Math.sin(Math.max(age, 0) / 46),
          16,
          344,
        )
        if (age === 66 && (e.dropsPow || this.tick >= 420)) {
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
        this.hit(
          e.midboss
            ? 'Petrel collision'
            : e.sniper
              ? 'Gunship collision'
              : 'Scout collision',
        )
        if (!e.midboss) e.hp = 0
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
      if (s.active && this.boss?.ready) this.impact(this.boss, s)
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
      const source = b.flagship
        ? b.sniper
          ? 'Turret lane'
          : 'Core fan'
        : b.midboss
          ? 'Petrel volley'
          : b.sniper
            ? 'Sniper volley'
            : 'Scout round'
      if (!this.immunity && d <= contact ** 2) {
        b.active = false
        this.hit(source)
      } else if (!this.immunity && !b.grazed && d <= (contact + 10) ** 2) {
        if (!b.near || d < b.closest) {
          b.closest = d
          b.closestTick = this.tick
        }
        b.near = true
      }
      if (
        b.near &&
        (b.x - this.x) ** 2 + (b.y - this.y) ** 2 > (contact + 10) ** 2
      ) {
        b.near = false
        if (!this.immunity) {
          const gap = Math.sqrt(b.closest) - contact
          if (!this.dodge || this.dodge.gap > gap)
            this.dodge = { gap, tick: b.closestTick, source }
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
    while (this.rewards.length && this.tick - this.rewards[0].tick >= 60)
      this.rewards.shift()
    if (this.boss && this.cleared) {
      const b = this.boss
      const t = ++b.wreck
      // Four frames of hit stop, then detonate from the tips inwards.
      if (t <= 4) return
      if (t <= 77 && (t - 5) % 6 === 0) {
        const i = (t - 5) / 6
        this.cue('kill', {
          x: b.x + (i % 2 ? 1 : -1) * (120 - i * 10),
          y: b.y + Math.sin(i * 8) * 20,
        })
      }
      if (t === 105) {
        this.announce('Beacon lit')
        this.cue('beacon')
      }
      this.tick++
      return
    }
    if (this.immunity) this.immunity--
    if (this.burst) this.burst--
    const intermission =
      (isBreak(this.tick) || (this.tick >= BOSS_START && !this.boss?.ready)) &&
      !this.enemies.some((e) => e.hp > 0)
    if (!intermission && this.chainTime && --this.chainTime === 0)
      this.chain = 0
    this.fleet()
    this.flagship()
    if (this.hull) this.incoming()
    if (this.hull && !this.cleared) {
      this.friendlyFire()
      if (this.cleared) return
      this.fire()
      this.pickups()
    }
    this.lastX = this.x
    this.lastY = this.y
    this.tick++
  }
}
