import type Phaser from 'phaser'
import { randomStream } from './flight'

type Brush = CanvasRenderingContext2D
type Paint = string | CanvasGradient
export function rock(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
) {
  const random = randomStream(seed)
  const edge = Array.from({ length: 26 }, (_, i) => {
    const a = (i * Math.PI) / 13
    const r = 0.8 + random() * 0.24
    return [Math.cos(a) * w * r, Math.sin(a) * h * r]
  })
  c.save()
  c.translate(x, y)
  const slab = (size: number, offset: number, color: Paint) => {
    c.beginPath()
    for (const [u, v] of edge)
      c.lineTo(u * size + offset * 0.52, v * size + offset)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  slab(1.24, h * 1.08, '#2d223f60')
  slab(1.25, h * 0.75, '#633548')
  for (let i = 18; i > 0; i--) {
    const d = i / 18
    const size = 1 + d * 0.26 + Math.sin(i * 1.35) * 0.04
    slab(
      size,
      h * 0.72 * d,
      ['#824249', '#ac5947', '#844148', '#633747'][i % 4],
    )
    for (let j = 0; j < 13; j++) {
      const [a, b] = edge[j],
        [u, v] = edge[j + 1]
      c.fillStyle =
        j % 3 === 0 ? '#40213a4d' : j > 8 ? '#ffb85846' : '#42223c22'
      c.beginPath()
      c.moveTo(a * size, b * size)
      c.lineTo(u * size, v * size)
      c.lineTo(u * size + h * 0.37 * d, v * size + h * 0.72 * d)
      c.lineTo(a * size + h * 0.37 * d, b * size + h * 0.72 * d)
      c.fill()
    }
  }
  const wash = c.createLinearGradient(-w, -h, w, h)
  wash.addColorStop(0, '#ffc982')
  wash.addColorStop(0.58, '#d88150')
  wash.addColorStop(1, '#a65343')
  slab(1, 0, '#ffd98a')
  slab(0.96, 2, wash)
  slab(0.83, 3, '#ad564447')
  slab(0.8, 2, wash)
  for (let i = 0; i < w * 0.72; i++) {
    const a = random() * 6.28,
      r = random() * 0.78
    const u = Math.cos(a) * w * r,
      v = Math.sin(a) * h * r
    c.fillStyle = '#863b3957'
    c.fillRect(u, v, 2 + random() * 6, 1.6)
    c.fillStyle = '#ffda895c'
    c.fillRect(u - 1, v - 1, 3, 1)
  }
  c.restore()
}
function trestle(c: Brush, y: number, slope: number) {
  c.save()
  c.translate(180, y)
  c.rotate(slope)
  c.fillStyle = '#321d3666'
  c.fillRect(-220, 20, 440, 17)
  for (let i = -210; i < 220; i += 46) {
    c.fillStyle = '#45283c'
    c.fillRect(i, 0, 8, 31)
    c.fillStyle = '#c4784a'
    c.fillRect(i, 0, 3, 28)
  }
  c.fillStyle = '#45283c'
  c.fillRect(-220, -9, 440, 20)
  for (let i = -220; i < 220; i += 5) {
    c.fillStyle = '#a26549'
    c.fillRect(i, -8, 3, 16)
  }
  for (const k of [-6, 5]) {
    c.fillStyle = '#edd59a'
    c.fillRect(-220, k, 440, 1.4)
    c.fillStyle = '#291d31'
    c.fillRect(-220, k + 1.4, 440, 1)
  }
  for (let i = -95; i < 75; i += 31) {
    c.fillStyle = '#291f37'
    c.fillRect(i, -6, 30, 14)
    c.fillStyle = i < 0 ? '#935944' : '#617179'
    c.fillRect(i, -6, 28, 11)
    c.fillStyle = '#dfb172'
    c.fillRect(i, -6, 28, 2)
    for (let j = 3; j < 28; j += 6) c.fillRect(i + j, -6, 1, 10)
  }
  c.restore()
}
function valley(c: Brush) {
  const random = randomStream(765)
  c.fillStyle = '#a6614e'
  c.fillRect(0, 0, 360, 960)
  const center = (y: number) =>
    180 + 51 * Math.sin((y * Math.PI) / 240) + 24 * Math.cos((y * Math.PI) / 80)
  c.beginPath()
  for (let y = -50; y < 1020; y += 2) c.lineTo(center(y), y)
  for (const [w, color] of [
    [200, '#884a49'],
    [168, '#663849'],
    [146, '#5b384b'],
    [101, '#a57357'],
    [88, '#daaa71'],
    [78, '#528e88'],
    [69, '#326f79'],
    [47, '#28536a'],
  ] as const) {
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  for (let i = 0; i < 3600; i++) {
    const y = random() * 960,
      x = center(y) + (random() - 0.5) * 208
    const wet = Math.abs(x - center(y)) < 40
    c.fillStyle = wet ? '#afffe538' : random() < 0.5 ? '#49283e60' : '#ffb87170'
    c.fillRect(x, y, random() * 5 + 1, wet ? 0.8 : 2)
  }
  for (let i = 0; i < 20; i++) {
    const y = i * 48 + 21
    for (const side of [-1, 1]) {
      const x = center(y) + side * (107 + random() * 65)
      for (const dy of [-960, 0, 960])
        rock(
          c,
          x,
          y + dy,
          50 + 14 * Math.sin(i),
          34 + 10 * Math.cos(i),
          32 * i + side,
        )
    }
  }
  trestle(c, 230, -0.26)
  trestle(c, 705, 0.36)
  for (const [x, y] of [
    [59, 260],
    [311, 730],
    [74, 570],
  ]) {
    rock(c, x, y, 48, 32, x)
    for (let j = 0; j < 12; j++) {
      const a = x + random() * 58 - 30,
        b = y + random() * 30 - 16
      c.fillStyle = '#341f3980'
      c.fillRect(a + 4, b + 5, 12, 9)
      c.fillStyle = '#864036'
      c.fillRect(a, b, 11, 10)
      c.fillStyle = '#ffd793'
      c.fillRect(a, b, 11, 7)
      c.fillStyle = j % 2 ? '#408987' : '#cb5936'
      c.fillRect(a + 1, b + 1, 9, 5)
    }
  }
  const haze = c.createLinearGradient(0, 0, 360, 0)
  haze.addColorStop(0, '#ffb75c36')
  haze.addColorStop(0.5, '#3025414a')
  haze.addColorStop(1, '#432c4752')
  c.fillStyle = haze
  c.fillRect(0, 0, 360, 960)
}

export class Canyon {
  private layers: Phaser.GameObjects.Image[][] = []
  private light: Phaser.GameObjects.Image
  constructor(scene: Phaser.Scene) {
    const tile = (name: string, z: number, paint: (c: Brush) => void) => {
      // Soft atmospheric layers need only one texel per field unit.
      const scale = name === 'sirocco' ? 1 : 2
      const tex = scene.textures.createCanvas(name, 360 * scale, 960 * scale)!
      tex.context.scale(scale, scale)
      paint(tex.context)
      tex.refresh()
      this.layers.push(
        [0, 1].map(() =>
          scene.add
            .image(0, 0, name)
            .setOrigin(0)
            .setScale(1 / scale)
            .setDepth(z),
        ),
      )
    }
    tile('river', -5, valley)
    tile('mesas', -4, (c) => {
      for (let i = 0; i < 8; i++) {
        const x = i % 2 ? 370 : -8,
          y = i * 116 + 58
        rock(c, x, y, 72, 49, 986 + i)
        if (i === 0) rock(c, x, y + 960, 72, 49, 986 + i)
        rock(c, x, y - 7, 51, 32, 46 + i)
      }
    })
    tile('sirocco', -2, (c) => {
      const random = randomStream(456)
      for (let i = 0; i < 20; i++) {
        const x = random() * 360,
          y = 100 + random() * 760
        c.save()
        c.translate(x, y)
        c.rotate(-0.42)
        c.scale(2, 0.65)
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 74)
        g.addColorStop(0, '#ffe49f42')
        g.addColorStop(1, '#ffcf6900')
        c.fillStyle = g
        c.fillRect(-74, -74, 148, 148)
        c.restore()
      }
      for (let i = 0; i < 180; i++) {
        c.fillStyle = '#ffde9f70'
        c.fillRect(random() * 360, random() * 960, 1, random() * 5)
      }
    })
    this.light = scene.add
      .image(180, 240, '__WHITE')
      .setDisplaySize(360, 480)
      .setDepth(-1)
  }
  draw(tick: number, route: number, reduced: boolean) {
    const t = (reduced ? 0 : tick) + 230 * (route - 4)
    this.layers.forEach((pair, i) =>
      pair.forEach((sprite, j) =>
        sprite
          .setVisible(route >= 4 && route <= 6)
          .setY(((t * [0.61, 0.89, 1.7][i]) % 960) - 960 * j),
      ),
    )
    this.light
      .setVisible(route >= 4 && route <= 6)
      .setTintFill([0xffb764, 0x692341, 0x232451][route - 4] ?? 0)
      .setAlpha(0.08 + 0.06 * (route - 4) + 0.05 * Math.sin(t * 0.001))
  }
}
