import Phaser from 'phaser'
import type { Flight, Cue } from './flight'

// Draw the weather fleet at double resolution once, then reuse the textures.
function artwork(scene: Phaser.Scene) {
  function texture(
    name: string,
    size: number,
    paint: (c: CanvasRenderingContext2D) => void,
  ) {
    const canvas = scene.textures.createCanvas(name, size * 2, size * 2)!
    const c = canvas.context
    c.scale(2, 2)
    c.translate(size / 2, size / 2)
    c.lineJoin = 'round'
    paint(c)
    canvas.refresh()
  }
  const ink = '#111b39'
  function shape(
    c: CanvasRenderingContext2D,
    d: string,
    color: string,
    stroke = 1.5,
  ) {
    const p = new Path2D(d)
    c.fillStyle = color
    c.fill(p)
    if (stroke) {
      c.strokeStyle = ink
      c.lineWidth = stroke
      c.stroke(p)
    }
  }
  for (const heavy of [false, true]) {
    texture(heavy ? 'sniper' : 'scout', 56, (c) => {
      if (!heavy) c.scale(0.73, 0.73)
      for (let i = 0; i < 2; i++) {
        c.scale(-1, 1)
        shape(c, 'M0 -7L12 -17L16 -15L14 -6L23 2L22 11L8 5L0 6Z', '#453655')
        shape(c, 'M6 -3L14 -8L23 1L22 7L12 2L6 5Z', '#b25670')
        shape(c, 'M13 -6L17 -3L17 3L13 2Z', '#ffd28b', 0)
        if (heavy) {
          shape(c, 'M13 -13L21 -15L25 -9L23 13L18 17L14 13Z', '#68577c')
          shape(c, 'M17 -9H23L22 3H17Z', '#201f40')
          shape(c, 'M17 6H22V10H17Z', '#ff7357', 0)
        }
      }
      shape(c, 'M-8 -8L0 -15L8 -8L10 4L4 15H-4L-10 4Z', '#302948')
      shape(c, 'M-6 -6L0 -12L6 -6L5 -3H-5Z', '#9c91ab', 0)
      shape(c, 'M-7 1L0 -2L7 1L4 8H-4Z', '#ff465c')
      shape(c, 'M-4 2H4L2 5H-2Z', '#ffe29c', 0)
      if (heavy) shape(c, 'M-4 11H4V19H-4Z', '#b56782')
    })
  }
  texture('round', 14, (c) => {
    for (const [r, color] of [
      [6.5, ink],
      [5, '#ff3952'],
      [2.65, '#fff6aa'],
    ] as const) {
      c.fillStyle = color
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.fill()
    }
  })
  texture('pow', 36, (c) => {
    shape(c, 'M0 -16L16 0L0 16L-16 0Z', '#ee8913', 2)
    shape(c, 'M0 -13L13 0L0 11L-13 0Z', '#ffe54a', 0)
    shape(c, 'M-7 -6L0 -13L7 -6L0 -9Z', '#fffacd', 0)
    c.fillStyle = ink
    c.font = '900 9px sans-serif'
    c.textAlign = 'center'
    c.fillText('POW', 0, 3, 21)
  })
}

export class CombatView {
  private lines: Phaser.GameObjects.Graphics
  private effects: Phaser.GameObjects.Graphics
  private fleet: Phaser.GameObjects.Image[]
  private rounds: Phaser.GameObjects.Image[]
  private pickups: Phaser.GameObjects.Image[]
  private sparks: Cue[] = []
  private active?: Flight
  constructor(scene: Phaser.Scene) {
    artwork(scene)
    this.lines = scene.add.graphics().setDepth(1)
    const sprites = (count: number, key: string, depth: number) =>
      Array.from({ length: count }, () =>
        scene.add
          .image(0, 0, key)
          .setDepth(depth)
          .setScale(0.5)
          .setVisible(false),
      )
    this.fleet = sprites(40, 'scout', 3)
    this.pickups = sprites(32, 'pow', 4)
    this.effects = scene.add.graphics().setDepth(5)
    this.rounds = sprites(350, 'round', 8)
  }

  draw(f: Flight, reduced: boolean) {
    if (this.active !== f) {
      this.active = f
      this.sparks.length = 0
    }
    const g = this.lines.clear()
    const fx = this.effects.clear()
    let n = 0
    for (const e of f.enemies) {
      if (e.hp <= 0 || e.y < -26) continue
      const sprite = this.fleet[n++]
      sprite
        .setVisible(true)
        .setTexture(e.sniper ? 'sniper' : 'scout')
        .setPosition(e.x, e.y)
      if (e.flash && !reduced) sprite.setTintFill(0xffb766)
      else sprite.clearTint()
      if (e.sniper && e.age >= 48 && e.age <= 146) {
        const locked = e.age >= 72
        const dx = Math.cos(e.angle),
          dy = Math.sin(e.angle)
        g.lineStyle(locked ? 6 : 3, 0x400e35, 0.4).lineBetween(
          e.x,
          e.y,
          e.x + dx * 620,
          e.y + dy * 620,
        )
        for (let d = 0; d < 620; d += 16)
          g.lineStyle(
            locked ? 2 : 1.5,
            locked ? 0xff5e67 : 0xffdb81,
          ).lineBetween(
            e.x + d * dx,
            e.y + d * dy,
            e.x + (d + 11) * dx,
            e.y + (d + 11) * dy,
          )
        g.lineStyle(2, 0xffbe65).strokeCircle(e.x, e.y, 26)
      } else if (
        !e.sniper &&
        e.age >= 44 &&
        e.age < 66 &&
        (e.supply || f.tick >= 420)
      ) {
        g.fillStyle(0xff855c).fillCircle(e.x, e.y + 12, 2 + (e.age - 44) / 6)
      }
    }
    while (n < this.fleet.length && this.fleet[n].visible)
      this.fleet[n++].setVisible(false)
    n = 0
    for (const c of f.chips)
      this.pickups[n++].setVisible(true).setPosition(c.x, c.y)
    while (n < this.pickups.length && this.pickups[n].visible)
      this.pickups[n++].setVisible(false)
    n = 0
    for (const b of f.hostile)
      if (b.active)
        this.rounds[n++]
          .setVisible(true)
          .setPosition(b.x, b.y)
          .setScale(b.sniper ? 0.5 : 0.42)
    while (n < this.rounds.length && this.rounds[n].visible)
      this.rounds[n++].setVisible(false)

    if (f.immunity) fx.lineStyle(2, 0xffed9f, 0.85).strokeCircle(f.x, f.y, 26)
    if (f.burst) {
      fx.lineStyle(3, 0x67ffff).strokeCircle(f.x, f.y, 30)
      for (const side of [-1, 1]) {
        const x = f.x + side * 22
        const zig = reduced ? 4 : Math.sin(Math.floor(f.tick / 4)) * 5
        fx.lineStyle(2, 0xa5ffff)
          .beginPath()
          .moveTo(x, f.y)
          .lineTo(x + zig, f.y - 12)
          .lineTo(x - zig, f.y - 20)
          .lineTo(f.x, f.y - 66)
          .strokePath()
      }
    }
    for (const event of f.cues) {
      if (
        ['kill', 'hit', 'bomb', 'graze', 'power', 'burst', 'chip'].includes(
          event.name,
        )
      )
        this.sparks.push(event)
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const { name, x, y, tick } = this.sparks[i]
      const t = (f.tick - tick) / (name === 'bomb' ? 30 : 18)
      if (t >= 1) {
        this.sparks.splice(i, 1)
        continue
      }
      const color =
        name === 'hit'
          ? 0xff5042
          : name === 'burst' || name === 'graze'
            ? 0x64ffff
            : 0xffdc65
      const r = reduced ? 17 : name === 'bomb' ? 600 * t : 6 + 26 * t
      fx.lineStyle(reduced ? 1 : 3 * (1 - t), color, 1 - t).strokeCircle(
        x,
        y,
        r,
      )
      if (!reduced)
        for (let j = 0; j < 9; j++) {
          const a = j * 2.4
          const length = r * (1 + (j % 3) * 0.4)
          fx.fillStyle(j % 2 ? color : 0xff914e, 1 - t).fillCircle(
            x + Math.cos(a) * length,
            y + Math.sin(a) * length,
            3 * (1 - t),
          )
        }
    }
  }
}
