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
    color: string | CanvasGradient,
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
  // A pair of foreshortened blades. Varying the projected width shows
  // the rotation about the nose without spinning in the plane of the wings.
  texture('prop', 32, (c) => {
    c.fillStyle = '#fffedd42'
    c.beginPath()
    c.ellipse(0, 0, 15, 3, 0, 0, Math.PI * 2)
    c.fill()
    shape(c, 'M-15 0L-13-2L0 0L14-1L15 1L13 2L0 .5Z', '#ffedb5dc', 0)
    shape(c, 'M-15-1H-12V1H-15ZM12-1H15V1H12Z', '#ffb92c', 0)
  })
  texture('flare', 20, (c) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 10)
    g.addColorStop(0, '#fffcc3')
    g.addColorStop(1, '#ff780000')
    c.fillStyle = g
    c.fillRect(-10, -10, 20, 20)
    shape(c, 'M0-10L2-2L7-4L3 1L5 4L0 2L-5 4L-3 0L-7-4L-1-2Z', '#ffac33', 0)
    shape(c, 'M0-7L1-1L4 0L0 2L-4 0L-1-1Z', '#fffbc2', 0)
  })
  texture('smoke', 56, (c) => {
    for (let i = 0; i < 11; i++) {
      const x = Math.sin(i * 2.4) * 12,
        y = Math.cos(i * 2.4) * 11
      const g = c.createRadialGradient(x - 3, y - 4, 1, x, y, 14)
      g.addColorStop(0, '#9b8a84')
      g.addColorStop(0.5, '#564860')
      g.addColorStop(1, '#222b4700')
      c.fillStyle = g
      c.fillRect(x - 14, y - 14, 28, 28)
    }
  })
  texture('fireball', 60, (c) => {
    for (let i = 0; i < 8; i++) {
      const x = Math.sin(i * 2.4) * 12,
        y = Math.cos(i * 2.4) * 12
      const g = c.createRadialGradient(x, y, 0, x, y, 16)
      g.addColorStop(0, '#fffac0')
      g.addColorStop(0.46, '#ffb525')
      g.addColorStop(0.74, '#fa5018')
      g.addColorStop(1, '#fd371900')
      c.fillStyle = g
      c.fillRect(x - 16, y - 16, 32, 32)
    }
    shape(
      c,
      'M0-21L4-6L16-12L8 0L21 6L5 6L1 19L-4 8L-18 13L-9 1L-22-6L-4-5Z',
      '#fff9bb',
      0,
    )
  })
  for (const kind of ['sniper', 'scout', 'supply']) {
    const heavy = kind === 'sniper'
    texture(kind, 56, (c) => {
      if (!heavy) c.scale(0.76, 0.76)
      const alloy = c.createLinearGradient(-10, 0, 10, 0)
      alloy.addColorStop(0, '#292741')
      alloy.addColorStop(0.26, '#9284a8')
      alloy.addColorStop(0.48, '#575677')
      alloy.addColorStop(0.52, '#353452')
      alloy.addColorStop(1, '#171e3e')
      const enamel = c.createLinearGradient(0, -13, 0, 9)
      enamel.addColorStop(0, '#63386a')
      enamel.addColorStop(0.56, '#b6325a')
      enamel.addColorStop(0.82, '#fd6548')
      enamel.addColorStop(1, '#ffbd80')
      for (let i = 0; i < 2; i++) {
        c.scale(-1, 1)
        shape(c, 'M0-6L12-17L16-16L15-7L24 0L22 12L8 6L0 7Z', '#363352', 2)
        shape(c, 'M9-6L13-14L13-6L22 1L21 8L10 3Z', enamel, 1)
        shape(c, 'M10 4L22 9L21 10L10 6Z', '#a195b2', 0)
        if (kind === 'supply') {
          shape(c, 'M12-6L16-3L15 5L12 4ZM18-2L20 0L19 7L17 6Z', '#ffcd54', 0)
        }
        if (heavy) {
          shape(c, 'M12-14L21-18L26-9L24 13L18 18L13 13Z', alloy, 2)
          shape(c, 'M14-8L22-11L24-6L22 5L16 7Z', '#221d3d')
          shape(c, 'M16 9L23 6L22 12L18 15L16 13Z', enamel, 1)
          shape(
            c,
            'M16-12L21-15L23-12L16-10ZM17-4L22-6V-4L17-2ZM17 0L22-2V0L17 2Z',
            '#ccabb7',
            0,
          )
        }
      }
      shape(c, 'M-8-9L0-16L8-9L11 4L4 15H-4L-11 4Z', alloy, 2)
      shape(c, 'M-7-6L0-13L7-6L0-8Z', '#dfd3d2', 0)
      shape(c, 'M-8 0L0-4L8 0L5 8H-5Z', '#ff2847', 2)
      shape(c, 'M-6 1L0-1L6 1L3 4H-3Z', '#fff1ae', 0)
      shape(c, 'M-4 10H4L2 13H-2Z', '#766e91', 0)
      c.fillStyle = '#ecd3ba'
      for (const x of [-7, 7, -20, 20])
        c.fillRect(x - 1, Math.abs(x) < 10 ? -6 : 2, 2, 2)
      if (heavy) {
        shape(c, 'M-4 10H4V21H-4Z', alloy, 2)
        shape(c, 'M-3 16H3V19H-3Z', '#ff8b4c', 0)
      }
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
  private shadows: Phaser.GameObjects.Image[]
  private smoke: Phaser.GameObjects.Image[]
  private fire: Phaser.GameObjects.Image[]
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
    this.shadows = sprites(40, 'scout', 0)
    for (const shadow of this.shadows)
      shadow.setTintFill(0x001837).setAlpha(0.29)
    this.smoke = sprites(16, 'smoke', 1)
    this.fire = sprites(16, 'fireball', 3.5)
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
      const key = e.sniper ? 'sniper' : e.supply ? 'supply' : 'scout'
      const bank =
        reduced || e.sniper ? 0 : -e.bank * 0.24 * Math.cos(e.age / 46)
      this.shadows[n]
        .setTexture(key)
        .setVisible(true)
        .setPosition(e.x + 7, e.y + 11)
        .setAngle(bank)
      const sprite = this.fleet[n++]
      sprite
        .setVisible(true)
        .setTexture(key)
        .setAngle(bank)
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
    while (n < this.fleet.length && this.fleet[n].visible) {
      this.shadows[n].setVisible(false)
      this.fleet[n++].setVisible(false)
    }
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
    let explosions = 0
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const { name, x, y, tick } = this.sparks[i]
      const blast = !reduced && (name === 'kill' || name === 'hit')
      const t = (f.tick - tick) / (blast ? 36 : name === 'bomb' ? 30 : 18)
      if (t >= 1) {
        this.sparks.splice(i, 1)
        continue
      }
      if (blast && explosions < this.fire.length) {
        this.smoke[explosions]
          .setVisible(true)
          .setPosition(x + 9 * t, y + 19 * t)
          .setScale(0.24 + 0.64 * t)
          .setRotation(t * 1.6)
          .setAlpha(0.9 * (1 - t))
        this.fire[explosions++]
          .setVisible(true)
          .setPosition(x, y)
          .setScale(0.22 + 0.44 * Math.sin(Math.min(1, t * 2) * Math.PI * 0.75))
          .setRotation(t + tick)
          .setAlpha(Math.max(0, 1 - t * 2))
        for (let j = 0; j < 8; j++) {
          const a = j * 2.4 + tick
          const d = (24 + 8 * (j % 4)) * Math.sqrt(t)
          const px = x + Math.cos(a) * d,
            py = y + Math.sin(a) * d + t * t * 24
          fx.lineStyle(2, 0x321f36, 1 - t).lineBetween(
            px,
            py,
            px + 4 * Math.cos(a + t * 10),
            py + 4 * Math.sin(a + t * 10),
          )
          fx.lineStyle(1.5, 0xffc34e, 1 - t).lineBetween(
            px,
            py,
            px - 6 * Math.cos(a),
            py - 6 * Math.sin(a),
          )
        }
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
    while (explosions < this.fire.length && this.fire[explosions].visible) {
      this.smoke[explosions].setVisible(false)
      this.fire[explosions++].setVisible(false)
    }
  }
}
