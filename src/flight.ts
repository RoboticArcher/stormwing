import { dispatch, type Splits } from './daily'
import { outfit as defaultOutfit, alternates } from './mastery'
import { effect, type loadout } from './workshop'
import { aceSchedules, schedules, routes } from './campaign'
import {
  partner,
  Build,
  effects,
  pathFor,
  type Card,
  type Plane,
  type Weapon,
} from './lab'
import { Breakwater, ENTRY, LOCK, type Turret } from './breakwater'
import {
  BOSS_START,
  isBreak,
  PETREL_HP,
  RESCUE_TICKS,
  RING,
  cargo,
  type Cargo,
} from './atolls'
export { DURATION } from './atolls'
export type Difficulty = 'Standard' | 'Cadet' | 'Ace'
export type Practice = { phase: number; level: number; weapons: Weapon[] }
export const STEP_MS = 1000 / 60
export const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n))

const nextSeed = (state: number) =>
  (Math.imul(state, 1664525) + 1013904223) >>> 0
export function randomStream(seed: number) {
  let state = seed >>> 0
  return () => {
    state = nextSeed(state)
    return state / 4294967296
  }
}

export const CORE = 4
type Point = { x: number; y: number }
type Enemy = Point & {
  id: number
  origin: number
  age: number
  guard?: number
  special?: 'sweeper' | 'drone' | 'rotor' | 'barge' | 'layer' | 'mine' | 'train'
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
type Round = ReturnType<typeof projectile>
const projectile = () => ({
  kind: 'main' as Weapon | 'main' | 'fragment',
  damage: 1,
  life: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  r: 0,
  active: false,
  near: false,
  closest: Infinity,
  closestTick: 0,
  source: '' as string,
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
  bombsUsed = 0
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
  beams: { x: number; y: number; end: number; live: boolean }[] = []
  get isolated() {
    return this.range || !!this.practice
  }
  get phaseComplete() {
    return this.practice?.phase === 1 && !!this.boss?.exposed
  }
  dodge?: { gap: number; tick: number; source: string }
  get cleared() {
    return this.boss?.hp === 0
  }
  get medals() {
    return this.cleared && !this.isolated
      ? [
          'Clear',
          ...(this.rescued === 3 ? ['Rescue'] : []),
          ...(!this.lastHit && this.hull === this.maxHull ? ['Untouched'] : []),
        ]
      : []
  }
  lastShot = -10
  private wave = 0
  private serial = 0
  private elapsed = 0
  private waveSeed = 194
  daily?: ReturnType<typeof dispatch>
  readonly splits: Splits = {}
  static sortie(day: string) {
    const order = dispatch(day)
    const f = new Flight(
      'Standard',
      false,
      order.plane,
      order.cards,
      false,
      order.route,
    )
    f.daily = order
    f.waveSeed = order.waves
    f.lessons.add('Daily · Same gear on every retry')
    return f
  }
  private cardSeed: number
  private pickupBonus = 0
  readonly shots = Array.from({ length: 240 }, projectile)
  readonly hostile = Array.from({ length: 350 }, projectile)
  readonly enemies: Enemy[] = []
  readonly chips: (Point & {
    age: number
    cargo?: Cargo
    recovery: boolean
    vx: number
  })[] = []
  readonly cues: Cue[] = []

  readonly build: Build
  readonly arcs: (Point & { end: Point; tick: number })[] = []
  readonly blasts: (Point & { radius: number; tick: number })[] = []
  private cooldown: Record<Weapon, number> = {
    Rockets: 0,
    'Wing guns': 0,
    'Arc gun': 0,
    Torpedo: 0,
  }
  private shotRemainder = 0
  constructor(
    readonly difficulty: Difficulty = 'Standard',
    readonly autoBomb = false,
    readonly plane: Plane = 'Kestrel',
    // Leave the seed unset for base-gun combat replays.
    private readonly draftSeed?: number,
    readonly range = false,
    readonly route = 1,
    gear?: ReturnType<typeof loadout>,
    readonly outfit = defaultOutfit(),
    readonly practice?: Practice,
  ) {
    if (outfit.alternate) this.lessons.add(alternates[plane][0] + ' equipped')
    this.cardSeed = draftSeed ?? 0
    this.build = new Build(
      () => (this.cardSeed = nextSeed(this.cardSeed)) / 4294967296,
    )
    if (practice) {
      this.tick = BOSS_START
      this.power = (practice.level - 1) * 2
      this.peakLevel = practice.level
      for (const w of new Set(practice.weapons)) {
        this.build.guns.push(w)
        this.build.rank[w] = 3
        this.build.parts.push(partner(w))
      }
    }
    if (difficulty === 'Ace')
      this.lessons.add('Ace · Extra wings and faster bosses')
    if (gear && !range) {
      const { part, rank } = gear
      if (part === 'Magnet') this.pickupBonus = 8 * rank
      if (part === 'Plating') this.immunity = 120 * rank
      if (part === 'Capacitor') this.charge = 10 * rank
      this.lessons.add(part + ' · ' + effect(part, rank))
    }
    this.hull = this.maxHull =
      (difficulty === 'Cadet' ? 5 : 3) + (plane === 'Atlas' ? 1 : 0)
    if (plane === 'Atlas' || outfit.alternate) this.lastShot = -30
  }
  // IndexedDB preserves Sets and Infinity. Keep empty pool slots implicit and
  // restore each active projectile at its original index for stable hit order.
  checkpoint() {
    const { shots, hostile, cues, build, ...state } = this
    const active = (pool: Round[]) =>
      pool.flatMap((round, i) => (round.active ? [{ i, round }] : []))
    return structuredClone({
      state,
      build: build.snapshot(),
      shots: active(shots),
      hostile: active(hostile),
    })
  }
  static restore(data: ReturnType<Flight['checkpoint']>) {
    const { state, build, shots, hostile } = structuredClone(data)
    const f = new Flight(
      state.difficulty,
      state.autoBomb,
      state.plane,
      undefined,
      false,
      state.route,
    )
    Object.assign(f, state)
    Object.assign(f.build, build)
    if (state.boss)
      f.boss = Object.assign(new Breakwater(state.route), state.boss)
    for (const { i, round } of shots) f.shots[i] = round
    for (const { i, round } of hostile) f.hostile[i] = round
    return f
  }
  get destination() {
    return routes[this.route - 1]
  }
  get canyon() {
    return this.route >= 4 && this.route <= 6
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
    return (
      this.phaseComplete ||
      (this.range && this.tick >= 1800) ||
      (this.boss?.wreck ?? 0) >= 155 ||
      this.hull === 0
    )
  }
  private cue(name: EventName, at: Point = this) {
    this.cues.push({ name, x: at.x, y: at.y, tick: this.tick })
  }

  drag(dx: number, dy: number, ms: number, sensitivity = 1) {
    if (this.build.hand.length) return
    const speed = Math.hypot(dx, dy) / Math.max(ms, 1)
    const t = clamp((speed - 0.15) / 0.8, 0, 1)
    const ramp = t * t * (3 - 2 * t)
    this.x = clamp(this.x + dx * (1 + 2 * ramp) * sensitivity, 24, 336)
    this.y = clamp(this.y + dy * (1 + 4 * ramp) * sensitivity, 24, 456)
  }

  advance(delta: number) {
    if (this.build.hand.length) return
    this.elapsed += Math.min(delta, 100)
    while (!this.done && this.elapsed + 1e-8 >= STEP_MS) {
      this.elapsed -= STEP_MS
      this.step()
      if (
        !this.done &&
        !this.range &&
        this.draftSeed !== undefined &&
        this.tick === 1800 * (this.build.picks + 1) &&
        this.tick <= BOSS_START
      ) {
        this.build.deal(this.hull < this.maxHull)
        this.elapsed = 0
        break
      }
    }
  }

  choose(card: Card) {
    const evolves = this.build.evolves(card)
    const effect = this.build.effect(card)
    if (!this.build.pick(card)) return
    if (card === 'Repair') this.hull = Math.min(this.hull + 1, this.maxHull)
    this.announce(
      (evolves ? 'Evolved!' : card) +
        ' · ' +
        (evolves ? effects[pathFor(card)!][3] : effect),
    )
    this.cue(evolves ? 'burst' : 'power')
  }

  thunderclap() {
    if (this.build.hand.length) return
    if (this.done || this.cleared || !this.bombs) return
    this.bombs--
    this.bombsUsed++
    this.cue('bomb')
    this.immunity = Math.max(this.immunity, 72)
    for (const b of this.hostile) b.active = false
    if (this.boss?.ready) {
      for (const gun of this.boss.guns)
        if (this.boss.ready && !this.boss.rail && gun.hp > 0)
          this.strike(this.boss, 12, gun)
      if (this.boss.ready) this.strike(this.boss, 12)
    }
    for (const e of this.enemies)
      if (e.y >= 0 && e.y <= 480 && e.hp > 0) this.damage(e, 12)
  }

  private strike(b: Breakwater, amount: number, gun?: Turret) {
    if (b.sealed && !gun) return
    if (this.build.parts.includes('Lens')) amount *= 1.25
    this.chainTime = 150
    if (gun && !b.rail) {
      gun.flash = 3
      gun.hp = Math.max(0, gun.hp - amount)
      if (!gun.hp) {
        gun.warning = 0
        this.cue('kill', gun)
        this.announce(
          b.storm
            ? b.sealed
              ? 'One generator left'
              : 'Center armor unlocked'
            : gun.x < 180
              ? 'Left gun down'
              : 'Right gun down',
        )
        this.drop(gun)
      }
    } else b.flash = 3
    b.hp = Math.max(0, b.hp - amount)
    if (this.daily && b.hp <= b.maxHp / 2) this.splits.half ??= this.tick
    if (!b.hp) {
      if (this.daily) this.splits.finish = this.tick
      this.beams.length = 0
      for (const bullet of this.hostile) bullet.active = false
      for (const shot of this.shots) shot.active = false
      for (const g of b.guns) g.warning = 0
      this.score += 5000 * this.multiplier + 2000 * this.medals.length
      this.kills++
      this.bestChain = Math.max(++this.chain, this.bestChain)
      this.cue('rupture', b)
      this.announce(b.name + ' down')
    } else if (b.route % 3 === 0 && !b.exposed && b.hp <= b.maxHp / 2) {
      b.exposed = true
      this.beams.length = 0
      for (const g of b.guns) g.warning = 0
      b.phaseTick = 0
      this.lessons.add(
        b.storm
          ? 'Skim the spiral and fire into the eye'
          : 'Hit the core for double damage',
      )
      this.cue('rupture', b)
      for (const dx of [-32, 32]) this.cue('kill', { x: b.x + dx, y: b.y })
    }
  }

  private flagship() {
    if (this.tick === BOSS_START) {
      this.boss = new Breakwater(this.route)
      if (this.practice?.phase === 2) {
        this.boss.exposed = true
        this.boss.hp /= 2
        if (this.boss.storm) for (const g of this.boss.guns) g.hp = 0
      }
      this.cue('flagship')
      if (this.tick >= this.noticeUntil) this.announce(this.boss.name)
      else this.lessons.add(this.boss.name + ' incoming')
    }
    const b = this.boss
    if (!b) return
    const oldY = b.y,
      oldX = b.x
    b.move()
    if (!b.ready) return
    if (b.age === 121)
      this.lessons.add(
        b.storm
          ? b.sealed
            ? 'Break both gold generators'
            : b.exposed
              ? 'Fire into the open eye'
              : 'Stay outside the beam sweep'
          : b.polar
            ? b.route === 8
              ? 'Follow the turn of the fan'
              : 'Shoot the engine without a shield'
            : b.rail
              ? b.route === 5
                ? 'Shoot glowing brass couplings'
                : 'Bait the cannon, then dodge'
              : b.route === 2
                ? 'Weave between the fan shots'
                : 'Break a side gun to stop its fire',
      )
    // Hull and outboard nacelles use separate swept circles.
    for (const [dx, dy, r] of hull) {
      if (
        !this.immunity &&
        sweep(
          oldX + dx - this.lastX,
          oldY + dy - this.lastY,
          b.x - oldX + this.lastX - this.x,
          b.y - oldY + this.lastY - this.y,
        ) <=
          (CORE + r) ** 2
      )
        this.hit(b.name + ' collision')
    }
    if (!this.hull || !b.ready) return
    const ace = b.exposed && this.difficulty === 'Ace'
    if (b.storm) {
      this.crown(b, ace)
      return
    }
    if (b.polar) {
      b.phaseTick++
      const beat = b.exposed ? b.phaseTick % (ace ? 38 : 48) : b.cycle % 60
      b.fan = beat < 24 ? beat + 1 : 0
      if (beat === 24) {
        const muzzle = { x: b.x, y: b.y + 42, angle: b.fanAngle }
        if (b.route === 7) {
          for (const dx of [-110, -55, 0, 55, 110])
            this.shoot(
              { ...muzzle, x: b.x + dx, angle: Math.PI / 2 },
              0,
              false,
              true,
            )
        } else {
          for (let i = -3; i <= 3; i++)
            this.shoot(muzzle, i * 0.27, false, true)
        }
        this.cue('alert', muzzle)
      }
      if (b.route === 9 && b.cycle === 150)
        this.lessons.add('The fan reverses as shields swap')
      return
    }
    const time = b.age - ENTRY
    for (const [i, g] of b.guns.entries()) {
      if (!g.hp) continue
      const age = b.rail ? (time + 180) % 240 : (time + 120 * i) % 240
      g.warning = age < 108 ? age + 1 : 0
      if (age <= 24) {
        if (b.rail)
          g.angle = Math.atan2(Math.max(40, this.y - g.y), this.x - g.x)
        else b.track(g, this.x, this.y)
      }
      if (age === 24) this.cue('lock', g)
      const fire = age - 24 - LOCK
      if (fire >= 0 && fire <= 30 && fire % 5 === 0) {
        if (!fire) this.cue('snipe', g)
        this.shoot(g, 0, true, true)
      }
    }
    if (b.open && time % 240 === 152)
      this.lessons.add('Shoot glowing brass couplings')
    if (!b.exposed && b.route !== 2 && b.route !== 5) return
    const period = ace ? (b.rail ? 96 : 84) : b.rail ? 120 : 105
    const beat = ++b.phaseTick % period
    b.fan = beat >= period - 40 ? beat - period + 41 : 0
    if (!beat) {
      const muzzle = { x: b.x, y: b.y + 42, angle: Math.PI / 2 }
      const count = b.phaseTick % (2 * period) ? 4 : 3.5
      for (let i = -count; i <= count; i++)
        this.shoot(muzzle, i * 0.25, false, true)
      this.cue('alert', muzzle)
    }
  }

  // The dotted path shows the full sweep before the beam ignites.
  private sweepBeam(start: number, end: number, y: number, time: number) {
    if (time < 0 || time >= 150) return
    const x = start + ((end - start) * Math.max(0, time - 60)) / 90
    const live = time >= 60
    this.beams.push({ x, y, end, live })
    if (!time) this.cue('lock', { x, y })
    if (time === 60) this.cue('snipe', { x, y })
    if (!live || this.immunity || !this.hull) return
    // Clip the relative motion to the half-plane below the emitter.
    const dy = this.y - this.lastY
    if (Math.max(this.y, this.lastY) < y - CORE) return
    const u = dy ? clamp((y - CORE - this.lastY) / dy, 0, 1) : 0
    const a = this.lastX - x + (time === 60 ? 0 : (end - start) / 90),
      z = this.x - x
    const edge = a + (z - a) * u
    const left = this.lastY < y - CORE ? edge : a,
      right = this.y < y - CORE ? edge : z
    if (Math.min(left, right) <= 9 && Math.max(left, right) >= -9)
      this.hit('Sweeping beam')
  }
  private crown(b: Breakwater, ace: boolean) {
    const t = b.phaseTick++
    const muzzle = { x: b.x, y: b.y + 42, angle: Math.PI / 2 }
    if (b.exposed) {
      const period = ace ? 14 : 18
      if (t % period === 0) {
        for (let i = 0; i < 6; i++)
          this.shoot(
            muzzle,
            (i * Math.PI) / 3 + (t / period) * 0.154,
            false,
            true,
          )
      }
      return
    }
    const beat = t % 210,
      cycle = Math.floor(t / 210)
    const pattern = b.route === 10 ? 0 : b.route === 11 ? 1 : cycle % 4
    if (pattern === 0) {
      const dir = (b.route === 10 ? cycle : cycle / 4) % 2 ? 1 : -1
      this.sweepBeam(180 + dir * 114, 180 - dir * 52, muzzle.y, beat)
    } else if (pattern === 1 || pattern === 3) {
      // Alternating batteries, then a single tracking cannon.
      const gun = b.guns[b.route === 11 ? cycle % 2 : pattern === 1 ? 0 : 1]
      if (gun.hp) {
        gun.warning = beat < 109 ? beat + 1 : 0
        if (beat <= 24) {
          if (pattern === 1) b.track(gun, this.x, this.y)
          else
            gun.angle = Math.atan2(Math.max(40, this.y - gun.y), this.x - gun.x)
        }
        if (beat === 24) this.cue('lock', gun)
        const fire = beat - 24 - LOCK
        if (fire >= 0 && fire <= 30 && fire % 5 === 0) {
          if (fire === 0) this.cue('snipe', gun)
          this.shoot(gun, 0, true, true)
        }
      }
    }
    if ((pattern === 2 && beat % 70 === 30) || beat === 170) {
      this.cue('alert', muzzle)
      if (pattern === 2) muzzle.angle = b.fanAngle
      for (let j = -3; j <= 3; j++) this.shoot(muzzle, j * 0.27, false, true)
    }
  }

  private impact(b: Breakwater, s: ReturnType<typeof projectile>) {
    const touches = (x: number, y: number, r: number) =>
      sweep(s.x - x, s.y - y, s.vx, s.vy) <= (r + s.r) ** 2
    const damage = s.damage * s.armor
    const coupling =
      b.open && [-52, 52].some((dx) => touches(b.x + dx, b.y + 9, 17))
    const gun =
      !b.rail && b.guns.find((g) => g.hp > 0 && touches(g.x, g.y - 5, 26))
    if (b.polar && b.route !== 8 && touches(b.x - 86 * b.unlit, b.y + 4, 31)) {
      s.active = false
      return
    }
    if (b.polar && b.route !== 8 && touches(b.x + 86 * b.unlit, b.y + 4, 29))
      this.strike(b, damage * 1.75)
    else if (coupling) this.strike(b, damage * 3)
    else if (gun) this.strike(b, damage, gun)
    else if (touches(b.x, b.y + 10, 34))
      this.strike(
        b,
        b.exposed
          ? damage * 2
          : b.polar && b.route !== 8
            ? damage * 0.35
            : damage,
      )
    else if (hull.some(([dx, dy, r]) => touches(b.x + dx, b.y + dy, r)))
      this.strike(b, damage * 0.5)
    else return
    if (b.ready) this.detonate(s, true)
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

  protector(e: Enemy) {
    return e.guard === undefined
      ? undefined
      : this.enemies.find((d) => d.id === e.guard && d.hp > 0)
  }
  private damage(e: Enemy, amount: number) {
    if (this.protector(e)) return
    if (
      (e.sniper ||
        e.midboss ||
        e.special === 'train' ||
        e.special === 'sweeper' ||
        e.special === 'rotor' ||
        e.special === 'barge') &&
      this.build.parts.includes('Lens')
    )
      amount *= 1.25
    e.hp -= amount
    e.flash = 4
    if (e.midboss) this.chainTime = 150
    if (e.hp > 0) return
    this.cue('kill', e)
    this.score +=
      (e.midboss
        ? 5000
        : e.sniper || (e.special && e.special !== 'mine')
          ? 500
          : 100) * this.multiplier
    this.bestChain = Math.max(this.bestChain, ++this.chain)
    this.chainTime = 150
    if (this.chain === 10)
      this.lessons.add('Chain kills to multiply your score')
    this.kills++
    this.energize(this.build.parts.includes('Coil') ? 2.4 : 2)
    if (e.midboss) {
      if (this.daily) this.splits.petrel = this.tick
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
    if (this.range) return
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
      const pull = clamp(
        ((c.recovery ? 68 : 90) + this.pickupBonus - distance) / 55,
        0,
        1,
      )
      c.x += dx * pull * 0.12
      c.y += dy * pull * 0.12 + 1.65 * (1 - pull)
      if (distance <= 48 + this.pickupBonus) {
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

  private echo?: Point
  escortX(side: number) {
    return clamp(this.x + side * 39, 8, 352)
  }
  private burstIndex = 0
  private fire() {
    const alt = this.outfit.alternate
    const triple = alt && this.plane === 'Kestrel'
    const level = this.gunLevel
    const atlas = this.plane === 'Atlas'
    const needle = this.plane === 'Needle'
    const interval =
      (atlas
        ? (28 - level * 2) * (alt ? 0.66 : 1)
        : (10 - level) * (triple ? (this.burstIndex ? 0.44 : 2.25) : 1)) /
      (this.rate + this.build.rapid * 0.08)
    const elapsed = this.tick - this.lastShot + this.shotRemainder
    if (elapsed < interval) return
    if (triple) this.burstIndex = (this.burstIndex + 1) % 3
    this.shotRemainder = elapsed - interval < 1 ? elapsed - interval : 0
    this.lastShot = this.tick
    this.cue('fire')
    const tuning = 1 + this.build.tuning * 0.08
    if (needle) {
      const count = Math.ceil(level / 2) + (alt ? 1 : 0)
      const rail = (at: Point) => {
        for (let i = 0; i < count; i++)
          this.launch(
            'main',
            { x: at.x + (i - (count - 1) / 2) * (alt ? 24 : 11), y: at.y - 19 },
            0,
            13,
            ((2 + 0.55 * (level - 1)) * tuning) / count,
            1.9 + level * 0.52,
            true,
          )
      }
      rail(this)
      if (this.burst && this.echo) rail(this.echo)
      this.echo = { x: this.x, y: this.y }
      return
    }
    if (atlas) {
      for (const side of this.burst ? [-1, 0, 1] : [0]) {
        this.launch(
          'main',
          { x: this.escortX(side), y: this.y + (side ? 0 : -18) },
          0,
          5,
          (5 + level * 1.4) * tuning * (alt ? 0.63 : 1),
          (4 + level) * (alt ? 0.65 : 1),
        )
      }
      return
    }
    const manta = this.plane === 'Manta'
    const target = manta && this.burst ? this.toughest() : undefined
    const count = manta ? (alt ? level + 1 : 2 * level + 1) : level + 1
    for (let i = 0; i < count + (this.burst && !manta ? 2 : 0); i++) {
      const s = this.shots.find((b) => !b.active)
      if (!s) return
      s.kind = 'main'
      s.life = 100
      s.damage = (this.burst ? 2 : 1) * (1 + this.build.tuning * 0.08)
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
      if (manta) {
        s.vx = fraction * (alt ? 0.16 + (level - 1) * 0.36 : 2.1 + level * 0.66)
        if (target) {
          const aim = this.aimPoint(target)
          const a = Math.atan2(aim.y - s.y, aim.x - s.x)
          s.vx = 8 * Math.cos(a)
          s.vy = 8 * Math.sin(a)
        }
      }
      s.r = 1.6 + level * 0.34
      s.pierce = !!this.burst
      // Spread pellets share penetration against the flagship’s thick plating.
      s.armor =
        manta && target ? 2 / count : 1 - (level - 1) * (manta ? 0.08 : 0.1)
      s.hits.clear()
    }
  }

  private get rate() {
    return this.build.parts.includes('Gyro') ? 1.15 : 1
  }
  // Seekers and Lightning follow a live generator while the hull is sealed.
  private aimPoint(target: Enemy | Breakwater) {
    if (!(target instanceof Breakwater) || !target.sealed) return target
    return (
      target.guns.find((g) => g.hp && g.x < 180 === this.x < 180) ??
      target.guns.find((g) => g.hp)!
    )
  }

  private toughest(): Enemy | Breakwater | undefined {
    if (this.boss?.ready) return this.boss
    let best: Enemy | undefined
    for (const e of this.enemies)
      if (
        e.hp > 0 &&
        e.y >= 0 &&
        e.y <= 480 &&
        !this.protector(e) &&
        (!best || e.hp > best.hp)
      )
        best = e
    return best
  }

  private launch(
    kind: Round['kind'],
    from: Point,
    a: number,
    speed: number,
    damage: number,
    r: number,
    pierce = false,
  ) {
    const s = this.shots.find((s) => !s.active)
    if (!s) return
    s.active = true
    s.kind = kind
    s.x = from.x
    s.y = from.y
    s.vx = speed * Math.sin(a)
    s.vy = -speed * Math.cos(a)
    s.r = r
    s.damage = damage
    // Extra rails already penetrate the full column. Keep focused boss
    // damage in step with the spread guns as POW climbs.
    s.armor =
      kind === 'main'
        ? 1 - (this.gunLevel - 1) * (this.plane === 'Needle' ? 0.08 : 0.04)
        : 1
    s.pierce = pierce
    s.hits.clear()
    s.life = kind === 'fragment' ? 18 : 120
  }

  private detonate(s: Round, armor: boolean) {
    const shell = s.kind === 'main' && this.plane === 'Atlas'
    const rocket = s.kind === 'Rockets'
    if (
      !shell &&
      !rocket &&
      !(armor && s.kind === 'Torpedo' && this.build.evolved('Torpedo'))
    )
      return
    const radius =
      (shell ? 8 * s.r : rocket ? 42 : 78) *
      (this.build.parts.includes('Fuse') ? 1.25 : 1)
    this.blasts.push({ x: s.x, y: s.y, radius, tick: this.tick })
    for (const e of this.enemies)
      if (
        e.hp > 0 &&
        e.y >= 0 &&
        Math.hypot(e.x - s.x, e.y - s.y) <= radius + e.radius
      )
        this.damage(e, shell ? s.damage * 0.55 : rocket ? 1.5 : 4)
    // Keep shell splash on the fleet. The boss already took the direct hit.
    if (!shell && this.boss?.ready) this.strike(this.boss, rocket ? 1.5 : 4)
    if (this.cleared) return
    if (rocket && this.build.evolved('Rockets'))
      for (let i = 0; i < 5; i++)
        this.launch('fragment', s, (i * Math.PI * 2) / 5, 5, 0.65, 2)
  }

  private arc(first: Enemy | Breakwater, jumps: number) {
    let from: Point = this
    const hit = new Set<Point>()
    const zap = (target: Enemy | Breakwater) => {
      const aim = this.aimPoint(target)
      this.arcs.push({
        x: from.x,
        y: from.y,
        end: { x: aim.x, y: aim.y },
        tick: this.tick,
      })
      if (target instanceof Breakwater)
        this.strike(
          target,
          4,
          target.guns.find((g) => g === aim),
        )
      else this.damage(target, 4)
      hit.add(target)
      from = aim
    }
    zap(first)
    for (let i = 0; i < jumps; i++) {
      let next: Enemy | undefined
      let nearest = 170
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.y < 0 || hit.has(e)) continue
        const d = Math.hypot(e.x - from.x, e.y - from.y)
        if (d < nearest) {
          nearest = d
          next = e
        }
      }
      if (!next) break
      zap(next)
    }
    if (this.build.evolved('Arc gun') && first.hp > 0) {
      if (from === first) from = this
      zap(first)
    }
  }

  private sidearms() {
    for (const w of this.build.guns) {
      if (this.cleared) return
      if ((this.cooldown[w] -= this.rate) > 0) continue
      const rank = this.build.rank[w]
      const count = 2 ** (rank - 1)
      if (w === 'Arc gun' || w === 'Rockets') {
        const target = this.toughest()
        if (!target) continue
        if (w === 'Arc gun') this.arc(target, count)
        else
          for (let i = 0; i < count; i++)
            this.launch(w, this, (i - (count - 1) / 2) * 0.65, 6, 2.5, 3)
      } else if (w === 'Torpedo') {
        const offset = rank === 3 ? 14 : 0
        this.launch(w, { x: this.x - offset, y: this.y }, 0, 6, 8, 5, rank > 1)
        if (offset)
          this.launch(w, { x: this.x + offset, y: this.y }, 0, 6, 8, 5, true)
      } else {
        const orbit = this.build.evolved(w)
        for (const sign of [-1, 1]) {
          if (orbit) {
            for (let i = 0; i < 4; i++)
              this.launch(
                w,
                this,
                this.tick * 0.018 + (sign * (i + 0.5) * Math.PI) / 4,
                8,
                1.5,
                2,
              )
            continue
          }
          this.launch(w, this, (sign * Math.PI) / 2, 8, 1.5, 2)
          if (rank >= 2)
            for (const a of [0.32, 0.78])
              this.launch(w, this, sign * a, 8, 1.5, 2)
          if (rank === 3) this.launch(w, this, sign * 2.5, 8, 1.5, 2)
        }
      }
      this.cooldown[w] =
        Math.max(-1, this.cooldown[w]) +
        (w === 'Wing guns' ? 14 : w === 'Torpedo' ? 84 : 60)
    }
  }

  private targets() {
    const t = this.tick % 600
    const stage = Math.floor(this.tick / 600)
    if (!t) {
      this.enemies.length = 0
      this.announce(
        [
          'Swarm · Sweep the formation',
          'Armor · Line up the column',
          'Boss · Focus your fire',
        ][stage],
      )
      if (stage === 2) {
        this.burst = 240
        this.cue('burst')
      }
    }
    const add = (x: number, y: number) => {
      this.enemies.push({
        id: ++this.serial,
        x,
        y,
        origin: x,
        age: 0,
        sniper: stage === 1,
        midboss: stage === 2,
        hp: [2, 22, 280][stage],
        radius: [12, 17, 34][stage],
        angle: 0,
        leader: false,
        bank: 0,
        flash: 0,
        dropsPow: false,
        warning: 0,
      })
    }
    if (stage === 0 && t % 96 === 0)
      for (let i = -3; i <= 3; i++) add(180 + 42 * i, -20 - 18 * Math.abs(i))
    if (stage === 1 && t % 75 === 0) add(180, -20)
    if (stage === 2 && !this.enemies.some((e) => e.hp > 0)) add(180, 80)
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      if (e.hp <= 0 || e.y > 505) {
        this.enemies.splice(i, 1)
        continue
      }
      e.age++
      if (e.flash) e.flash--
      e.y += [1.8, 1, 0][stage]
      if (stage !== 1)
        e.x = e.origin + Math.sin(t / 61) * (stage === 2 ? 80 : 30)
    }
  }

  private spawn() {
    const waves = (this.difficulty === 'Ace' ? aceSchedules : schedules)[
      this.route - 1
    ]
    while (waves[this.wave]?.tick === this.tick) {
      const { pattern, x: lane } = waves[this.wave++]
      if (pattern === 'pilot') {
        this.pilot = { x: lane, y: -RING, held: 0 }
        this.cue('alert')
        this.lessons.add('Hold in the SOS ring to rescue')
        continue
      }
      const special =
        pattern === 'pair'
          ? 'barge'
          : pattern === 'sweeper' ||
              pattern === 'rotor' ||
              pattern === 'layer' ||
              pattern === 'train' ||
              pattern === 'barge'
            ? pattern
            : undefined
      if (special === 'sweeper')
        this.lessons.add('Move clear of the dotted sweep')
      if (special === 'layer') this.lessons.add('Shoot mines to clear a path')
      if (special === 'train')
        this.lessons.add('Dodge the train’s marked cannon')
      if (pattern === 'pair')
        this.lessons.add('Shoot the linked drone to drop the shield')
      if (special === 'rotor') this.lessons.add('Follow the turn of the fan')
      if (pattern === 'barge') this.lessons.add('Slip through gaps in the fan')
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
        : (this.waveSeed = nextSeed(this.waveSeed)) < 2147483648
          ? -1
          : 1
      const wing =
        pattern === 'trio' ? 1 : special || sniper || midboss || item ? 0 : 2
      for (let j = -wing; j <= wing; j++) {
        const offset = diagonal ? 2 + drift * j : Math.abs(j)
        const x = lane + j * 38
        this.enemies.push({
          id: ++this.serial,
          x,
          y: midboss ? -44 : -20 - offset * 30,
          origin: x,
          special,
          sniper,
          midboss,
          cargo: item,
          warning: 0,
          age: -offset * 16,
          leader: offset === 0,
          bank: drift * (this.tick < 420 ? 15 : 34),
          hp: special
            ? special === 'layer'
              ? 12
              : 32
            : midboss
              ? PETREL_HP
              : sniper
                ? 22
                : item
                  ? 6
                  : 2,
          angle: 0,
          radius: special
            ? special === 'layer'
              ? 16
              : 24
            : midboss
              ? 34
              : sniper
                ? 17
                : item
                  ? 15
                  : 12,
          flash: 0,
          dropsPow: j === 0 || (this.tick < 420 && Math.abs(j) === 2),
        })
        if (pattern === 'pair') {
          const ship = this.enemies[this.enemies.length - 1]
          const dx = lane < 180 ? 62 : -62
          this.enemies.push({
            ...ship,
            id: ++this.serial,
            x: lane + dx,
            origin: lane + dx,
            special: 'drone',
            hp: 6,
            radius: 15,
            dropsPow: false,
          })
          ship.guard = this.serial
        }
      }
    }
  }

  private shoot(
    e: Point & {
      angle: number
      sniper?: boolean
      midboss?: boolean
      special?: Enemy['special']
    },
    offset: number,
    aimed = !!e.sniper,
    flagship = false,
  ) {
    if (e.x < 0 || e.x > 360 || e.y < 0 || e.y > 480) return
    this.lessons.add('Skim bullets to charge Lightning')
    const b = this.hostile.find((b) => !b.active)
    if (!b) return
    b.active = true
    b.x = e.x
    b.y = e.y
    b.r = aimed ? 5 : 4
    b.sniper = aimed
    b.midboss = !!e.midboss
    b.source =
      flagship && this.boss?.storm && this.boss.exposed
        ? 'Eye spiral'
        : e.special === 'rotor'
          ? 'Turning fan'
          : e.special === 'train'
            ? 'Rail cannon'
            : e.special === 'barge'
              ? 'Barge fan'
              : ''
    b.flagship = flagship
    b.closest = Infinity
    b.grazed = false
    b.near = false
    const speed =
      (aimed ? 6.6 : e.midboss || flagship ? 2.45 : 2.1) *
      (this.difficulty === 'Cadet'
        ? 0.75
        : this.difficulty === 'Ace' && this.boss?.exposed
          ? 1.15
          : 1)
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
      if (e.special === 'mine') {
        e.y += 0.67
        if (age > 228) e.hp = 0
      } else if (e.special === 'layer') {
        e.y += 1.75
        e.x = e.origin + Math.sin(age / 34) * 43
        if (age === 52 || age === 105 || age === 158) {
          this.enemies.push({
            ...e,
            id: ++this.serial,
            special: 'mine',
            age: 0,
            hp: 3,
            radius: 11,
            flash: 0,
            dropsPow: false,
          })
        }
      } else if (e.special === 'train') {
        if (age <= 48) e.y += 2.35
        else if (age > 165) e.x += e.origin < 180 ? 3.25 : -3.25
        if (e.x < -54 || e.x > 414) e.hp = 0
        this.volley(e, age)
      } else if (e.special === 'sweeper') {
        if (age <= 48) e.y += 2
        if (age > 210) e.y += 3
        this.sweepBeam(e.x, e.x + (e.x < 180 ? 138 : -138), e.y + 18, age - 48)
      } else if (e.special === 'rotor') {
        if (age <= 55) e.y += 1.85
        e.angle = Math.PI / 2 + (age - 110) * 0.006 * (e.origin < 180 ? 1 : -1)
        if (age >= 60 && age <= 160 && age % 50 === 10)
          for (let j = -2; j <= 2; j++) this.shoot(e, j * 0.32)
        if (age > 165) e.y += 3.3
      } else if (e.special === 'drone') {
        if (age <= 60) e.y += 1.85
        if (age > 165) e.y += 3.3
        e.x = e.origin + Math.sin(age / 26) * 12
      } else if (e.special === 'barge') {
        if (age <= 60) e.y += 1.85
        if (age === 85 || age === 155) {
          e.angle = Math.PI / 2
          const n = age === 85 ? 2 : 2.5
          for (let j = -n; j <= n; j++) this.shoot(e, j * 0.34)
        }
        if (age > 165) e.y += 3.3
      } else if (e.midboss) this.petrel(e)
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
          e.special
            ? e.special === 'mine'
              ? 'Drift mine'
              : e.special === 'train'
                ? 'Rail collision'
                : 'Fleet collision'
            : e.midboss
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
      if (s.kind === 'Rockets') {
        const target = this.toughest()
        if (target) {
          const aim = this.aimPoint(target)
          const a = Math.atan2(aim.y - s.y, aim.x - s.x)
          s.vx = 0.8 * s.vx + 1.4 * Math.cos(a)
          s.vy = 0.8 * s.vy + 1.4 * Math.sin(a)
        }
      }
      // Reject disjoint swept bounds before touching the piercing-hit set
      // or projecting onto the segment. Fast diagonal shots still sweep.
      const travelX = Math.abs(s.vx),
        travelY = Math.abs(s.vy)
      for (const e of this.enemies) {
        const radius = e.radius + s.r
        const dx = s.x - e.x,
          dy = s.y - e.y
        if (
          Math.abs(dx) > radius + travelX ||
          Math.abs(dy) > radius + travelY ||
          e.hp <= 0 ||
          e.y < 0 ||
          s.hits.has(e.id)
        )
          continue
        if (sweep(dx, dy, s.vx, s.vy) <= radius ** 2) {
          this.damage(e, s.damage)
          this.detonate(
            s,
            e.sniper ||
              e.midboss ||
              e.special === 'train' ||
              e.special === 'barge',
          )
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
      if (--s.life <= 0 || s.y > 490 || s.y < -10 || s.x < -10 || s.x > 370)
        s.active = false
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
      const source =
        b.source ||
        (b.flagship
          ? b.sniper
            ? this.canyon
              ? 'Rail cannon'
              : 'Turret lane'
            : 'Core fan'
          : b.midboss
            ? 'Petrel volley'
            : b.sniper
              ? 'Sniper volley'
              : 'Scout round')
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
    this.beams.length = 0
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
      if (t === 105 && !this.practice) {
        this.announce(
          this.route === 12 && !this.daily
            ? 'All twelve beacons lit'
            : 'Beacon lit',
        )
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
    while (this.arcs.length && this.tick - this.arcs[0].tick >= 10)
      this.arcs.shift()
    while (this.blasts.length && this.tick - this.blasts[0].tick >= 16)
      this.blasts.shift()
    if (this.range) this.targets()
    else {
      this.fleet()
      this.flagship()
    }
    if (this.hull) this.incoming()
    if (this.hull && !this.cleared) {
      this.friendlyFire()
      if (this.cleared) return
      this.fire()
      this.sidearms()
      if (this.cleared) return
      this.pickups()
    }
    this.lastX = this.x
    this.lastY = this.y
    this.tick++
  }
}
