export const ARMOR = 1440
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
  hp = ARMOR
  age = 0
  flash = 0
  guns = [turret(94), turret(266)]
  exposed = false
  fan = 0
  phaseTick = 0
  wreck = 0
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
    for (const g of this.guns) {
      g.y = this.y + 17
      if (g.flash) g.flash--
    }
  }
}
