import type Phaser from 'phaser'
import { randomStream } from './flight'

type Pen = CanvasRenderingContext2D
const tau = Math.PI * 2
// Paint two banks of spiralling cumulonimbus. The trailing edge of each
// bank falls into the shadow of the next. Only the textures move in flight.
function clouds(c: Pen, high: boolean) {
  const rand = randomStream(high ? 121 : 774)
  if (!high) {
    const sea = c.createRadialGradient(0, 0, 0, 0, 0, 410)
    ;['#154870', '#4285a1', '#193357', '#241f4d', '#12233e'].forEach(
      (color, i) => sea.addColorStop([0, 0.12, 0.22, 0.7, 1][i], color),
    )
    c.fillStyle = sea
    c.fillRect(-410, -410, 820, 820)
    for (let i = 0; i < 550; i++) {
      const a = rand() * tau,
        r = rand() * 98
      c.beginPath()
      c.arc(0, 0, r, a, a + rand() * 0.45)
      c.strokeStyle = i % 4 ? '#a2eff91f' : '#0d284c55'
      c.stroke()
    }
  }
  for (let arm = 0; arm < (high ? 3 : 6); arm++) {
    const turn = (arm * tau) / (high ? 3 : 6)
    for (let j = 0; j < 125; j++) {
      const t = j / 125
      const r = (high ? 94 : 53) + 340 * t + (rand() - 0.5) * (high ? 22 : 37)
      const angle = turn + 3.7 * Math.log(1 + t * 3) + rand() * 0.12
      const size = (high ? 11 : 23) * (0.46 + 1.36 * t) * (0.7 + rand() * 0.7)
      c.save()
      c.translate(r * Math.cos(angle), r * Math.sin(angle))
      c.rotate(angle + 1.14)
      c.scale(size, size * 0.77)
      c.fillStyle = '#0b142f48'
      c.beginPath()
      c.ellipse(0.6, -0.38, 2.3, 1.3, 0, 0, tau)
      c.fill()
      for (let k = 0; k < 6; k++) {
        const x = rand() * 2.9 - 1.45,
          y = rand() - 0.42,
          s = 0.4 + rand() * 0.63
        const g = c.createLinearGradient(x - 0.4 * s, y + s, x + 0.4 * s, y - s)
        const palette = high
          ? ['#d2cce6', '#8f9acc', '#525d95', '#252e5c']
          : arm % 2
            ? ['#acbbdc', '#637dae', '#35406d', '#131f43']
            : ['#bc9ed3', '#7374aa', '#3e4075', '#191f41']
        palette.forEach((color, i) =>
          g.addColorStop([0, 0.19, 0.57, 1][i], color),
        )
        c.fillStyle = g
        c.beginPath()
        c.ellipse(x, y, s * 1.34, s, 0, 0, tau)
        c.fill()
        c.strokeStyle = '#e1eeff4a'
        c.lineWidth = 0.039
        c.beginPath()
        c.ellipse(x, y, s * 1.31, s * 0.94, 0, 0.9, 2.56)
        c.stroke()
      }
      c.restore()
    }
  }
  for (let i = 0; i < 450; i++) {
    const a = rand() * tau,
      r = (high ? 110 : 55) + rand() * 260
    c.strokeStyle = i % 2 ? '#afdafa24' : '#19274733'
    c.lineWidth = rand() * 2
    c.beginPath()
    c.arc(0, 0, r, a, a + 0.04 + rand() * 0.45)
    c.stroke()
  }
}
function lightning(c: Pen) {
  const rand = randomStream(634)
  for (let i = 0; i < 5; i++) {
    c.rotate(tau / 5)
    const path = new Path2D()
    let x = 90 + rand() * 68,
      y = -72
    path.moveTo(x, y)
    for (let j = 0; j < 21; j++) {
      x += rand() * 28 - 10
      y += rand() * 13
      path.lineTo(x, y)
      if (j % 5 === 0) {
        path.lineTo(x - 10, y + 8)
        path.lineTo(x - 9, y + 13)
        path.lineTo(x - 27, y + 28)
        path.moveTo(x, y)
      }
    }
    for (const [width, color] of [
      [19, '#599dff20'],
      [7, '#699dff55'],
      [2.7, '#8adeffab'],
      [1, '#ffffff'],
    ] as const) {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke(path)
    }
  }
}
export class Storm {
  private layers: Phaser.GameObjects.Image[] = []
  constructor(scene: Phaser.Scene) {
    for (const [i, paint] of [
      (c: Pen) => clouds(c, false),
      lightning,
      (c: Pen) => clouds(c, true),
    ].entries()) {
      const key = 'storm' + i,
        tex = scene.textures.createCanvas(key, 1024, 1024)!
      tex.context.translate(512, 512)
      tex.context.scale(1.25, 1.25)
      paint(tex.context)
      tex.refresh()
      this.layers.push(
        scene.add
          .image(180, 240, key)
          .setDepth(-6 + i)
          .setScale(0.8),
      )
    }
    const rain = scene.textures.createCanvas('slipstream', 360, 600)!
    const c = rain.context,
      rand = randomStream(4)
    for (let i = 0; i < 250; i++) {
      const x = rand() * 360,
        y = rand() * 600
      c.strokeStyle = '#c6dbff40'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - 3, y + 11)
      c.stroke()
    }
    rain.refresh()
    for (const y of [0, -600])
      this.layers.push(
        scene.add.image(0, y, 'slipstream').setOrigin(0).setDepth(-2),
      )
  }
  draw(tick: number, route: number, reduced: boolean) {
    const t = reduced ? 0 : tick
    const phase = (route - 10) * 2.3
    this.layers.forEach((image, i) => {
      image.setVisible(route >= 10 && (!reduced || i < 3))
      if (route < 10) return
      if (i >= 3) {
        image.y = ((t * 5) % 600) - (i - 3) * 600
        return
      }
      image.setPosition(
        180 + 44 * Math.cos(t * 0.0019 + phase),
        231 + 57 * Math.sin(t * 0.0023 + phase),
      )
      image.rotation = phase - t * (i === 2 ? 0.00165 : 0.00085)
      if (i === 0) image.setTint([0xb7dfea, 0xd0b7d8, 0xabbcef][route - 10])
      image.alpha =
        i === 2
          ? 0.42
          : i === 1
            ? reduced
              ? 0.21
              : 0.11 + 0.57 * Math.max(0, Math.cos(t * 0.026)) ** 14
            : 1
    })
  }
}
