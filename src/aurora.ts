import type Phaser from 'phaser'
import { randomStream } from './flight'

type Pen = CanvasRenderingContext2D
function wash(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  ...colors: string[]
) {
  const g = c.createLinearGradient(x, y, x + w, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function shape(c: Pen, color: string | CanvasGradient, path: string) {
  c.fillStyle = color
  c.fill(new Path2D(path))
}

// Each floe casts a submerged blue shelf and a long violet shadow.
// Extrude its broken edge into individual columns of translucent ice.
export function floe(c: Pen, x: number, y: number, r: number, seed: number) {
  const rng = randomStream(seed)
  c.save()
  c.translate(x, y)
  c.scale(r / 80, r / 80)
  const edge = Array.from({ length: 20 }, (_, i) => {
    const a = (i * Math.PI) / 10
    return [Math.cos(a) * (68 + rng() * 24), Math.sin(a) * (42 + rng() * 18)]
  })
  const outline = 'M' + edge.map((p) => p.join(' ')).join('L') + 'Z'
  for (const [offset, scale, color] of [
    [36, 1.23, '#10173d80'],
    [19, 1.23, '#16e7d324'],
    [16, 1.1, '#83fff680'],
  ] as const) {
    c.save()
    c.translate(offset === 36 ? 32 : 0, offset)
    c.scale(scale, scale)
    shape(c, color, outline)
    c.restore()
  }
  for (let i = 0; i < 10; i++) {
    const [a, b] = edge[i],
      [u, v] = edge[i + 1]
    shape(
      c,
      wash(
        c,
        a,
        b,
        0,
        17,
        '#99e2f3',
        rng() > 0.4 ? '#338bb3' : '#5464a0',
        '#204873',
      ),
      'M' +
        a +
        ' ' +
        b +
        'L' +
        u +
        ' ' +
        v +
        'l1 16L' +
        a +
        ' ' +
        (b + 17) +
        'Z',
    )
    c.fillStyle = '#c1fffd70'
    c.fillRect(a, b, 1.6, 15)
  }
  shape(c, wash(c, -65, -50, 115, 92, '#eafcff', '#a1cde5', '#6f91cb'), outline)
  c.clip(new Path2D(outline))
  c.translate(0, -5)
  shape(c, '#d2f9ff87', outline)
  // Vary the ridgeline within the clipped snow shelf.
  c.save()
  c.translate(rng() * 34 - 17, rng() * 24 - 12)
  c.rotate((rng() - 0.5) * 0.8)
  c.scale(0.8 + rng() * 0.55, 0.5 + rng() * 0.85)
  shape(c, '#658abb', 'M-80 -3L-20 -18L39 1L22 17L73 28L100 65L14 53Z')
  shape(c, '#8cb4d8', 'M-85 16L-28 -46L24 -15L68 30L5 14L-23 28Z')
  shape(c, '#ebfaff', 'M-86 17L-28 -46L-36 -15L-21 -8L-52 -4L-62 14Z')
  shape(c, '#5d7cab', 'M-28 -46L-14 -27L-6 -5L29 12L-17 2L-36 -15Z')
  shape(c, '#bcdbed', 'M-28 -46L-20 -20L-4 -8L-6 -20L39 9L22 -14Z')
  shape(c, '#f4fdff', 'M-19 24L17 -22L23 -12L7 -10L9 -1Z')
  shape(c, '#415f99', 'M17 -22L62 15L31 12L14 -4Z')
  c.restore()
  shape(c, '#567fa5', 'M-38 60L-32 41L-42 35L-15 21L-37 35L-27 40Z')
  for (let i = 0; i < 60; i++) {
    c.fillStyle = i % 3 ? '#ffffff50' : '#435e9d36'
    c.fillRect(rng() * 158 - 79, rng() * 92 - 46, 2 + rng() * 6, 0.8)
  }
  c.restore()
}

export class Aurora {
  private layers: {
    image: Phaser.GameObjects.Image
    speed: number
    start: number
  }[] = []
  constructor(scene: Phaser.Scene) {
    const layer = (
      key: string,
      speed: number,
      depth: number,
      paint: (c: Pen) => void,
    ) => {
      // Soft atmospheric layers need only one texel per field unit.
      const scale = key === 'curtains' || key === 'spindrift' ? 1 : 2
      const tex = scene.textures.createCanvas(key, 360 * scale, 960 * scale)!
      tex.context.scale(scale, scale)
      paint(tex.context)
      tex.refresh()
      for (const start of [0, -960]) {
        const image = scene.add
          .image(0, start, key)
          .setOrigin(0)
          .setDepth(depth)
          .setScale(1 / scale)
        this.layers.push({ image, speed, start })
      }
    }
    const rand = randomStream(847)
    layer('polarSea', 0.35, -7, (c) => {
      c.fillStyle = wash(
        c,
        0,
        0,
        360,
        0,
        '#186287',
        '#184166',
        '#132d54',
        '#224978',
        '#145974',
      )
      c.fillRect(0, 0, 360, 960)
      for (let i = 0; i < 2700; i++) {
        const x = rand() * 360,
          y = rand() * 960
        c.fillStyle = i % 4 ? '#8ae8e81c' : '#04184230'
        c.fillRect(x, y, rand() * 17, rand() * 1.6)
      }
      for (let i = 0; i < 145; i++) {
        const x = rand() * 360,
          y = rand() * 960
        c.save()
        c.translate(x, y)
        c.rotate(rand() * 3)
        c.scale(0.15 + rand(), 0.15 + rand())
        shape(c, '#6ee8e472', 'M-10 -3L2 -6L7 0L-2 6L-12 4Z')
        shape(c, '#c4edfcac', 'M-10 -4L2 -7L6 -1L-3 4L-12 2Z')
        c.restore()
      }
    })
    layer('curtains', 0.46, -6, (c) => {
      for (let band = 0; band < 4; band++) {
        const green = band % 2 === 0
        for (let x = 0; x < 360; x++) {
          const y =
            185 +
            band * 225 -
            0.21 * x +
            29 * Math.sin(x * 0.026 + band * 4) +
            6 * Math.sin(0.094 * x)
          const h = 58 + rand() * 22 + 44 * Math.sin(x * 0.024 + band)
          c.fillStyle = wash(
            c,
            x,
            y - h,
            0,
            h + 15,
            '#695be000',
            green ? '#53ffc62a' : '#9271ff40',
            green ? '#50ffb980' : '#9281ff7a',
            '#62c3ff00',
          )
          c.fillRect(x, y - h, 1, h + 15)
          c.fillStyle = green ? '#75ffd64c' : '#c296ff42'
          c.fillRect(x, y - h * 0.24, 1, 2 + rand() * 4)
        }
      }
    })
    layer('ice', 0.78, -4, (c) => {
      for (let i = 0; i < 10; i++) {
        const x = i % 2 ? 331 + (i % 3) * 14 : 12 + (i % 4) * 12,
          y = 55 + 96 * i,
          r = 52 + 42 * rand()
        // Only the first and last shores cross the texture seam.
        for (const dy of i === 0 ? [0, 960] : i === 9 ? [-960, 0] : [0]) {
          floe(c, x, y + dy, r, 642 + i)
          floe(
            c,
            x + (i % 2 ? -91 : 90),
            y + 54 + dy,
            16 + (i % 3) * 6,
            926 + i,
          )
          if (i % 3 === 1) {
            c.save()
            c.translate(x + (i % 2 ? -27 : 27), y + dy + 21)
            for (let j = 0; j < 5; j++) {
              c.translate(j % 2 ? 10 : -4, j % 2 ? -5 : 10)
              shape(c, '#3a5378', 'M-4 -4H5L12 8H2L-4 3Z')
              shape(c, '#efd8a2', 'M-4 -4H4V3H-4Z')
              shape(c, '#af4650', 'M-6 -2L-3 -6H3L6 -2Z')
              c.fillStyle = '#ffc341'
              c.fillRect(-2, 0, 4, 2)
            }
            c.restore()
          }
        }
      }
    })
    layer('spindrift', 1.45, -2, (c) => {
      for (let i = 0; i < 14; i++) {
        c.save()
        c.translate(rand() * 360, 100 + rand() * 760)
        c.rotate(-0.32)
        c.scale(2, 0.6)
        const mist = c.createRadialGradient(0, 0, 0, 0, 0, 75)
        mist.addColorStop(0, '#cceeff44')
        mist.addColorStop(1, '#aaddff00')
        c.fillStyle = mist
        c.fillRect(-75, -75, 150, 150)
        c.restore()
      }
      for (let i = 0; i < 215; i++) {
        c.fillStyle = '#cbfaff74'
        c.fillRect(rand() * 360, rand() * 960, 1, 1 + rand() * 2)
      }
    })
  }
  draw(tick: number, route: number, reduced: boolean) {
    const t = (reduced ? 0 : tick) + (route - 7) * 410
    for (const { image, start, speed } of this.layers) {
      image.setVisible(route >= 7 && route < 10)
      if (route < 7 || route >= 10) continue
      image.setY(start + ((t * speed) % 960))
      if (speed === 0.46) image.setAlpha(0.79 + 0.19 * Math.sin(t * 0.014))
      if (speed === 0.78)
        image.setTint([0xffffff, 0xc7edff, 0xc4c1ff][route - 7])
    }
  }
}
