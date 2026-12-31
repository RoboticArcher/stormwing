import { routes } from './campaign'
export const ARMOR = routes[2].hp
export const GUN_HP = 100
export const ENTRY = 108
export const LOCK = 54
export const turret = (x: number) => ({
  x,
  y: 0,
  hp: GUN_HP,
  angle: Math.PI / 2,
  warning: 0,
  flash: 0,
})
export type Turret = ReturnType<typeof turret>

export class Breakwater {
  x = 180
  y = -78
  readonly maxHp: number
  hp: number
  readonly rail: boolean
  readonly name: string
  open = false
  constructor(readonly route = 3) {
    const spec = routes[route - 1]
    this.name = spec.boss
    this.maxHp = this.hp = spec.hp
    this.rail = route >= 4 && route <= 6
    if (this.rail) this.guns = [turret(180)]
    if (route === 10 || route === 2 || route === 5 || this.polar) this.guns = []
  }
  age = 0
  flash = 0
  guns = [turret(94), turret(266)]
  exposed = false
  fan = 0
  phaseTick = 0
  wreck = 0
  get polar() {
    return this.route >= 7 && this.route <= 9
  }
  get storm() {
    return this.route >= 10
  }
  get sealed() {
    return this.storm && this.guns.some((g) => g.hp > 0)
  }
  get cycle() {
    return Math.max(0, this.age - ENTRY) % 480
  }
  get unlit() {
    return this.cycle < 240 ? -1 : 1
  }
  get fanAngle() {
    const sweep = this.cycle < 240 ? this.cycle : 480 - this.cycle
    return Math.PI / 2 + (sweep - 120) * 0.0035
  }
  get ready() {
    return this.age >= ENTRY && this.hp > 0
  }
  // A battery can track up to the centre line. Losing it leaves that
  // flank permanently free of targeted fire.
  track(g: Turret, x: number, y: number) {
    const target = g.x < this.x ? Math.min(x, 180) : Math.max(x, 180)
    g.angle = Math.atan2(Math.max(40, y - g.y), target - g.x)
  }
  move() {
    this.age++
    if (this.flash) this.flash--
    const t = Math.min(1, this.age / ENTRY)
    this.y = 92 - 170 * (1 - t) ** 2
    if (this.rail) {
      // Traverse to the next station, then keep the cannon still for
      // tracking, lock, recoil and the counterattack window.
      const time = Math.max(0, this.age - ENTRY)
      const beat = time % 240
      const station = Math.floor(time / 240)
      const stops = [180, 253, 107, 225, 135]
      const travel = (1 - Math.cos(Math.PI * Math.min(1, beat / 60))) / 2
      this.x =
        stops[station % 5] * (1 - travel) + stops[(station + 1) % 5] * travel
      this.open = this.route !== 4 && beat >= 152
    }
    for (const g of this.guns) {
      if (this.rail) g.x = this.x
      g.y = this.y + (this.rail ? -25 : 17)
      if (g.flash) g.flash--
    }
  }
}
