import { floe } from './aurora'
import { rock } from './canyon'
import type Phaser from 'phaser'
import { randomStream } from './flight'

type Pen = CanvasRenderingContext2D
type Paint = string | CanvasGradient
const turn = 2 * Math.PI

function gradient(g: CanvasGradient, ...colors: string[]) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function oval(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Paint,
  a = 0,
) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, a, 0, turn)
  c.fill()
}

function path(c: Pen, color: Paint, d: string) {
  c.fillStyle = color
  c.fill(new Path2D(d))
}

// Seamless ocean wash. Stagger long swells with shorter broken brush strokes.
function ocean(c: Pen) {
  const rand = randomStream(519)
  c.fillStyle = gradient(
    c.createLinearGradient(0, 0, 360, 0),
    '#159ca9',
    '#0b839c',
    '#11608a',
    '#144e7c',
    '#197c98',
  )
  c.fillRect(0, 0, 360, 640)
  for (let i = 0; i < 55; i++) {
    const x = rand() * 400,
      y = rand() * 640,
      r = 30 + rand() * 116
    const color = ['#00356352', '#19eac12c', '#08366950', '#4dbdc336'][i % 4]
    for (const dy of [y, y - 640, y + 640]) {
      const g = gradient(
        c.createRadialGradient(x, dy, 0, x, dy, r),
        color,
        color.slice(0, 7) + '00',
      )
      c.fillStyle = g
      c.fillRect(x - r, dy - r, r * 2, r * 2)
    }
  }
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 420 - 30,
      y = rand() * 640
    const w = 1 + rand() ** 3 * 32,
      h = 0.18 + rand() * w * 0.13
    const color = ['#89fbec14', '#043d6521', '#6be0e513', '#0337641c'][i % 4]
    const angle = -0.28 + 0.13 * Math.sin((y * turn) / 160 + x * 0.04)
    oval(c, x, y, w, h, color, angle)
    if (y < 20 || y > 620)
      oval(c, x, y + (y < 20 ? 640 : -640), w, h, color, angle)
    if (i % 7 === 0) oval(c, x, y - h, w * 0.45, 0.36, '#acf9e833', angle)
  }
}

function contour(a: number, seed: number) {
  return (
    1 +
    0.13 * Math.sin(3 * a + seed) +
    0.08 * Math.cos(5 * a - seed) +
    0.05 * Math.sin(9 * a) +
    0.027 * Math.cos(17 * a + seed)
  )
}

// Thin interrupted breakers advance toward the same coastline as the beach.
function surf(c: Pen, seed: number) {
  const random = randomStream(seed)
  for (let i = 0; i < 480; i++) {
    const a = (i * turn) / 480
    if (Math.sin(7 * a + seed) < -0.4) continue
    const d = 58 * contour(a, seed) + random() * 2
    const x = 80 + d * Math.cos(a),
      y = 80 + d * (0.71 * Math.sin(a) + 0.21 * Math.cos(a + seed))
    oval(c, x, y, 1.6, 0.65, '#fffde4cd', a + Math.PI / 2)
    oval(c, x + random() * 4 - 2, y + random() * 5 - 2.5, 0.65, 0.54, '#e6fff5')
  }
}

// The reef, foam, dry sand and headland share a contour, with smaller
// ripples on the outer shelves and an offset inland to expose the beach.
function island(c: Pen, x: number, y: number, r: number, seed: number) {
  const rand = randomStream(seed)
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  const coast = (radius: number, rough: number, fill: string, dy = 0) => {
    c.beginPath()
    for (let i = 0; i < 240; i++) {
      const a = (turn * i) / 240
      const d = radius * (contour(a, seed) + rough * (rand() - 0.5))
      c.lineTo(
        d * Math.cos(a),
        dy + d * (0.71 * Math.sin(a) + 0.21 * Math.cos(a + seed)),
      )
    }
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  for (let j = 0; j < 16; j++) coast(1.98 - j * 0.05, 0.16, '#20d6bd14')
  for (let j = 0; j < 460; j++) {
    const a = turn * rand(),
      d = 0.95 + rand() * 0.88
    const px = d * Math.cos(a),
      py = d * (0.71 * Math.sin(a) + 0.21 * Math.cos(a + seed))
    oval(
      c,
      px,
      py,
      rand() * 0.13,
      0.005 + rand() * 0.05,
      j % 3 ? '#13587820' : '#baffdb32',
      -0.32,
    )
  }
  coast(1.32, 0.08, '#69e1c878')
  coast(1.22, 0.04, '#8df1d3aa')
  coast(1.15, 0.06, '#e1ffdaab')
  coast(1.13, 0.045, '#55cfc5')
  coast(1.07, 0.045, '#ddffeb')
  coast(1.02, 0.018, '#e3bd78')
  coast(1, 0.016, '#fff0bd', -0.015)
  coast(0.92, 0.025, '#f2d38d', -0.036)
  coast(0.83, 0.049, '#bb945e', -0.05)
  coast(0.79, 0.05, '#465961', -0.06)
  coast(0.78, 0.055, '#26665c', -0.13)
  coast(0.72, 0.06, '#73a755', -0.16)
  // Clusters of sunlit crowns with cool shadow faces.
  for (let i = 0; i < 110; i++) {
    const a = turn * rand(),
      d = 0.66 * Math.sqrt(rand()),
      s = 0.03 + 0.115 * rand()
    const px = d * Math.cos(a),
      py = d * (0.71 * Math.sin(a) + 0.21 * Math.cos(a + seed)) - 0.16
    oval(c, px + s * 0.4, py + s * 0.8, s * 1.2, s, '#0a495591')
    oval(c, px, py, s, s * 0.96, '#23695b')
    oval(
      c,
      px - 0.015,
      py - 0.023,
      s * 0.89,
      s * 0.78,
      i % 2 ? '#419056' : '#58a356',
    )
    oval(
      c,
      px - s * 0.32,
      py - s * 0.68,
      s * 0.6,
      s * 0.38,
      i % 3 ? '#91bd56' : '#b9cc68',
      -0.4,
    )
  }
  c.restore()
}

function palm(c: Pen, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  oval(c, 6, 3, 10, 2, '#15454c70', 0.55)
  path(c, '#753e2a', 'M-1 0Q-5-7 0-14Q-2-6 1 0Z')
  c.translate(0, -13)
  for (let i = 0; i < 7; i++) {
    c.rotate(2.7)
    path(c, '#174d44', 'M0 0Q5-6 11 1L7 0L8 1L4 0L5 1Z')
    path(c, i % 2 ? '#b2d454' : '#7ab74a', 'M0 0Q5-6 11 1Q5-2 0 0')
  }
  c.restore()
}

function village(c: Pen, x: number, y: number, side: number) {
  c.save()
  c.translate(x, y)
  c.scale(side, 1)
  // Breakwater and timber jetties
  path(c, '#1456699a', 'M-32 4L35 23V30L-32 11Z')
  c.rotate(0.26)
  c.fillStyle = '#724c39'
  c.fillRect(-28, 5, 60, 5)
  for (let i = -27; i < 32; i += 2) {
    c.fillStyle = '#d49a5e'
    c.fillRect(i, 4, 1.75, 4)
    if (i % 10 === 3) {
      c.fillStyle = '#5e4743'
      c.fillRect(i, 3, 1.7, 2.8)
    }
  }
  c.fillStyle = '#845338'
  c.fillRect(26, -3, 5, 18)
  c.fillStyle = '#eeb977'
  c.fillRect(26, -4, 4, 17)
  c.rotate(-0.26)
  for (const [dx, dy] of [
    [37, 13],
    [18, 23],
    [-2, 19],
  ]) {
    c.save()
    c.translate(dx, dy)
    c.rotate(dx * 0.04)
    oval(c, 2, 2, 2.4, 6, '#03456799')
    path(c, '#faf4cd', 'M0-7Q4-2 2 5H-2Q-4-2 0-7')
    c.fillStyle = '#38647a'
    c.fillRect(-1, -2, 2, 5)
    c.restore()
  }
  for (const [dx, dy] of [
    [-42, -32],
    [-26, -31],
    [-12, -27],
    [-48, -20],
    [-34, -16],
    [-19, -13],
    [-6, -10],
    [6, -5],
    [-41, -3],
    [-26, 0],
  ]) {
    c.save()
    c.translate(dx, dy)
    c.rotate(0.23)
    path(c, '#193d4e96', 'M-6 3L7 10H15L5-4Z')
    path(c, '#fff0b9', 'M-6-4H6V6H-6Z')
    path(c, '#a57354', 'M2-4H6V6H2Z')
    path(c, '#813b36', 'M-8 0L-4-7H4L8 0Z')
    path(c, dx % 3 ? '#e37449' : '#4c8890', 'M-8-1L-4-7H3L0-1Z')
    c.fillStyle = '#33475a'
    c.fillRect(-4, 1, 2, 3)
    c.fillRect(0, 2, 2, 4)
    c.restore()
  }
  c.restore()
}

function beacon(c: Pen, x: number, y: number) {
  c.save()
  c.translate(x, y)
  path(c, '#20445188', 'M-5 1L20 17L27 14L5-3Z')
  oval(c, 0, 0, 9, 4, '#435356')
  oval(c, 0, -2, 9, 3, '#f3da9b')
  path(c, '#fdf2c9', 'M-6-2L-3-26H3L6-2Q0 1-6-2')
  path(c, '#d74f35', 'M-5-9L-4-16Q0-14 4-16L5-9Q0-7-5-9')
  path(c, '#38446874', 'M0 0V-26H3L6-2Z')
  path(c, '#233751', 'M-6-25H6L4-22H-4ZM-4-25V-32H4V-25ZM-1 0V-6H2V0Z')
  path(c, '#ffce56', 'M-3-31H2V-26H-3Z')
  path(c, '#b43d31', 'M-6-31L0-37L6-31Z')
  path(c, '#fc9555', 'M-6-31L0-37L-1-31Z')
  oval(
    c,
    -1,
    -28,
    14,
    14,
    gradient(
      c.createRadialGradient(-1, -28, 0, -1, -28, 14),
      '#fff384ec',
      '#ffdf5000',
    ),
  )
  c.restore()
}

const islands = [
  [29, 76, 79, 3],
  [116, 118, 13, 4],
  [92, 138, 9, 2],
  [330, 278, 65, 5],
  [271, 234, 18, 4],
  [248, 253, 6, 3],
  [65, 504, 49, 1],
  [4, 544, 33, 7],
  [108, 470, 14, 8],
  [333, 687, 84, 2],
  [234, 692, 15, 3],
  [17, 856, 59, 6],
  [90, 830, 20, 5],
  [312, 933, 36, 1],
]
function archipelago(c: Pen) {
  for (const [x, y, r, seed] of islands) island(c, x, y, r, seed)
  village(c, 59, 101, 1)
  // A high volcanic ridge breaks up the inhabited coast.
  path(c, '#1649599c', 'M299 280L342 250L374 278L355 307L324 300Z')
  path(
    c,
    '#41586b',
    'M296 279L315 248L324 251L338 221L363 266L340 291L316 281Z',
  )
  path(
    c,
    '#6a9280',
    'M296 279L315 248L311 269L338 221L327 263L315 281L315 266Z',
  )
  path(
    c,
    '#afd06e',
    'M296 279L315 248L302 275L316 262L338 221L327 252L322 247L308 275Z',
  )
  path(
    c,
    '#24455a',
    'M338 221L363 266L340 291L349 261L336 277L341 249L330 263Z',
  )
  path(
    c,
    '#80bdcb',
    'M330 263L334 263L324 284L323 298L308 307L300 318L291 321L306 303L319 296L321 281Z',
  )
  path(c, '#d8f6df', 'M330 263L332 263L322 284L322 297L320 297L321 281Z')
  oval(c, 321, 297, 5, 2, '#d8f6dfee')
  village(c, 41, 523, -1)
  village(c, 290, 712, -1)
  village(c, 40, 869, 1)
  for (const [x, y, s] of [
    [25, 60, 1.2],
    [43, 70, 0.85],
    [12, 104, 1],
    [68, 79, 1],
    [116, 119, 0.55],
    [318, 278, 1.1],
    [347, 301, 1.3],
    [294, 258, 0.85],
    [80, 521, 1],
    [17, 493, 1.3],
    [316, 675, 1.3],
    [267, 700, 1],
    [31, 836, 1],
    [90, 832, 0.85],
    [298, 938, 0.8],
  ])
    palm(c, x, y, s)
  for (const [x, y] of [
    [86, 89],
    [271, 235],
    [102, 480],
    [346, 694],
    [69, 855],
  ])
    beacon(c, x, y)
}

function cloud(c: Pen, shadow: boolean) {
  const rand = randomStream(67)
  for (let i = 0; i < 46; i++) {
    const x = rand() * 166 + 45
    const y = 87 + (x - 128) * 0.15 + rand() * 25 - 25
    const r = (1 - Math.abs(x - 128) / 140) * (15 + rand() * 28)
    if (shadow) {
      const g = gradient(
        c.createRadialGradient(x, y, 0, x, y, r * 1.65),
        '#08234ec0',
        '#08234e70',
        '#08234e00',
      )
      oval(c, x, y, r * 1.65, r * 1.65, g)
    } else {
      const g = gradient(
        c.createLinearGradient(125, 48, 104, 126),
        '#fffadb',
        '#edf9ee',
        '#c8e2e5',
        '#92b4d1',
        '#7698bd',
      )
      oval(c, x, y, r * 1.28, r, g)
      if (y - r < 64)
        oval(
          c,
          x - r * 0.47,
          y - r * 0.63,
          r * 0.59,
          r * 0.24,
          '#fffce050',
          -0.52,
        )
    }
  }
  if (!shadow) {
    // Highlights pool on the upper edges of the bank and fade into its shade.
    for (let i = 0; i < 23; i++) {
      const x = rand() * 152 + 52,
        y = 62 + (x - 120) * 0.16 + rand() * 25,
        r = 9 + rand() * 16
      const g = gradient(
        c.createLinearGradient(x - r * 0.4, y - r, x, y + r * 0.5),
        '#fffdeacc',
        '#ebfbf58c',
        '#d7ebf000',
      )
      oval(c, x, y, 1.25 * r, r, g)
    }
  }
}

function sky(c: Pen) {
  // Warm, broken shafts from the northwest meet the cool storm front.
  const light = gradient(
    c.createLinearGradient(0, 0, 175, 310),
    '#fff0ae65',
    '#ffeaae17',
    '#fff1cb00',
  )
  for (const [x, w] of [
    [-150, 46],
    [-89, 11],
    [-70, 65],
    [-2, 17],
    [35, 5],
    [54, 24],
  ]) {
    path(c, light, `M${x} 0h${w}l${270 + w} 385h${-w * 2}Z`)
  }
  c.fillStyle = gradient(
    c.createLinearGradient(28, 0, 333, 164),
    '#ffe8a73b',
    '#9cccd500',
    '#24295940',
  )
  c.fillRect(0, 0, 360, 480)
  c.fillStyle = gradient(
    c.createRadialGradient(378, -15, 0, 378, -15, 224),
    '#312e62cc',
    '#45417557',
    '#4a559000',
  )
  c.fillRect(0, 0, 360, 480)
  const rand = randomStream(60)
  for (let i = 0; i < 110; i++) {
    const x = 228 + rand() * 176,
      y = rand() * 165
    if (x - y * 0.65 > 225)
      oval(c, x, y, 0.45, 4 + rand() * 16, '#becae82b', 0.49)
  }
}

export class Atolls {
  private layers: {
    image: Phaser.GameObjects.Image
    speed: number
    period: number
    start: number
  }[] = []
  private banks: {
    mist: Phaser.GameObjects.Image
    shade: Phaser.GameObjects.Image
    x: number
    y: number
    speed: number
  }[] = []
  private weather: Phaser.GameObjects.Image[]
  private rain: Phaser.GameObjects.Image[]
  private harbour: Phaser.GameObjects.Image
  private beam: Phaser.GameObjects.Image
  private still?: Phaser.GameObjects.Image
  private scenery: Phaser.GameObjects.Image[] = []
  private foam: { image: Phaser.GameObjects.Image; y: number; r: number }[] = []
  private waves: Phaser.GameObjects.Image[] = []
  constructor(private scene: Phaser.Scene) {
    const texture = (
      key: string,
      w: number,
      h: number,
      paint: (c: Pen) => void,
      scale = 2,
    ) => {
      const t = scene.textures.createCanvas(key, w * scale, h * scale)!
      t.context.scale(scale, scale)
      paint(t.context)
      t.refresh()
    }
    const layer = (
      key: string,
      period: number,
      speed: number,
      depth: number,
    ) => {
      // Two adjacent images avoid power-of-two resampling in TileSprite.
      for (const start of [0, -period]) {
        const image = scene.add
          .image(0, start, key)
          .setOrigin(0)
          .setScale(0.5)
          .setDepth(depth)
        this.scenery.push(image)
        this.layers.push({ image, start, speed, period })
      }
    }
    texture('sea', 360, 640, ocean)
    layer('sea', 640, 0.35, -7)
    texture('isles', 360, 1024, (c) => {
      archipelago(c)
      c.translate(0, 1024)
      island(c, 29, 76, 79, 3)
      c.translate(0, -2048)
      island(c, 312, 933, 36, 1)
    })
    layer('isles', 1024, 0.73, -5)
    for (const [x, y, r, seed] of islands) {
      if (r < 30) continue
      const key = 'foam' + seed
      if (!scene.textures.exists(key))
        texture(key, 160, 160, (c) => surf(c, seed), 1)
      const image = scene.add.image(x, y, key).setDepth(-4.5)
      this.foam.push({ image, y, r })
      this.scenery.push(image)
    }
    texture('ripple', 44, 10, (c) => {
      path(c, '#c9fff3', 'M0 8Q9 4 16 5T36 1Q25 7 17 6T0 8M22 9L39 5L34 7Z')
    })
    texture('glint', 24, 16, (c) => {
      oval(
        c,
        12,
        8,
        12,
        8,
        gradient(
          c.createRadialGradient(12, 8, 0, 12, 8, 10),
          '#ffe898a0',
          '#fff4ae00',
        ),
      )
      path(c, '#fffbd0', 'M0 8L11 7L12 2L13 7L24 8L13 9L12 14L11 9Z')
    })
    for (let i = 0; i < 100; i++) {
      const sprite = scene.add
        .image(0, 0, i < 70 ? 'ripple' : 'glint')
        .setDepth(-6)
      this.scenery.push(sprite)
      this.waves.push(sprite)
    }
    texture('shade', 256, 160, (c) => cloud(c, true), 1)
    texture('mist', 256, 160, (c) => cloud(c, false))
    for (const [x, y, s, speed] of [
      [-12, 96, 0.82, 1.12],
      [366, 70, 1.18, 1.17],
      [28, 390, 1, 1.12],
      [342, 559, 0.88, 1.17],
      [0, 641, 0.8, 1.12],
    ]) {
      const shade = scene.add
        .image(0, 0, 'shade')
        .setScale(s)
        .setAlpha(0.36)
        .setDepth(-4)
      const mist = scene.add
        .image(0, 0, 'mist')
        .setScale(0.5 * s)
        .setAlpha(0.82)
        .setDepth(-3)
      this.scenery.push(shade, mist)
      this.banks.push({ shade, mist, x, y, speed })
    }
    texture('sky', 360, 480, sky, 1)
    this.scenery.push(scene.add.image(0, 0, 'sky').setOrigin(0).setDepth(-2))

    // Layer changing light over the moving water, always below gameplay.
    this.weather = [
      ['#27224ba6', '#28285674', '#18416355'],
      ['#f7f09145', '#17dfa93c', '#086d8840'],
      ['#ffb25980', '#fb736537', '#5424616a'],
      ['#fff79976', '#ffbb4433', '#22628c39'],
    ].map((colors, i) => {
      const key = 'wash' + i
      texture(
        key,
        360,
        480,
        (c) => {
          c.fillStyle = gradient(
            c.createLinearGradient(40, 0, 320, 440),
            ...colors,
          )
          c.fillRect(0, 0, 360, 480)
          if (i >= 2)
            for (let j = 0; j < 9; j++) {
              const x = 80 - 32 * j
              path(
                c,
                gradient(
                  c.createLinearGradient(x, 0, x + 150, 360),
                  '#fff6b54a',
                  '#ffce7200',
                ),
                `M${x} 0h${6 + j}l${170 + 14 * j} 400h${-12 - 5 * j}Z`,
              )
            }
        },
        1,
      )
      return scene.add.image(180, 240, key).setDepth(-0.9)
    })
    texture(
      'squall',
      360,
      540,
      (c) => {
        const rand = randomStream(32)
        for (let j = 0; j < 240; j++)
          oval(
            c,
            rand() * 360,
            rand() * 540,
            0.5,
            4 + rand() * 13,
            '#d7ecff47',
            0.45,
          )
      },
      1,
    )
    this.rain = [0, 1].map(() =>
      scene.add.image(0, 0, 'squall').setOrigin(0).setDepth(-0.8),
    )
    texture('harbour', 280, 240, (c) => {
      island(c, 140, 130, 72, 15)
      village(c, 145, 166, 1)
      for (let i = 0; i < 6; i++)
        palm(c, 95 + 18 * i, 125 + Math.sin(i * 4) * 15, 1)
      c.translate(140, 124)
      c.scale(2, 2)
      beacon(c, 0, 0)
    })
    texture('railport', 280, 240, (c) => {
      rock(c, 140, 138, 90, 48, 255)
      rock(c, 140, 122, 54, 23, 172)
      village(c, 101, 148, 0.9)
      village(c, 176, 155, 0.72)
      c.translate(140, 124)
      c.scale(2, 2)
      beacon(c, 0, 0)
    })
    // A ring of golden landing lights on the weather station above the eye.
    texture('stormport', 280, 240, (c) => {
      const brass = gradient(
        c.createLinearGradient(47, 0, 234, 0),
        '#a04f3e',
        '#fff8be',
        '#e79041',
        '#fff1a2',
        '#9b513d',
      )
      const slate = gradient(
        c.createLinearGradient(0, 105, 0, 189),
        '#938bc7',
        '#444678',
        '#152c50',
      )
      oval(c, 151, 165, 103, 58, '#121d4977')
      for (const side of [-1, 1]) {
        c.save()
        c.translate(140, 138)
        c.scale(side, 1)
        path(c, slate, 'M50 -18L110 -52L102 5L69 29Z')
        path(c, brass, 'M66 -19L105 -45L99 -31L75 -11Z')
        c.restore()
      }
      for (const dy of [15, 9, 0]) {
        oval(c, 140, 134 + dy, 91, 49, brass)
        oval(c, 140, 134 + dy, 87, 46, slate)
      }
      for (let i = 0; i < 36; i++) {
        const a = (turn * i) / 36
        oval(
          c,
          140 + 80 * Math.cos(a),
          134 + 42 * Math.sin(a),
          2.6,
          1.9,
          '#fffbc0',
        )
      }
      oval(c, 140, 134, 70, 35, '#2b345c')
      village(c, 100, 132, 0.79)
      village(c, 175, 140, 0.86)
      oval(c, 140, 135, 28, 16, brass)
      c.translate(140, 124)
      c.scale(2, 2)
      beacon(c, 0, 0)
    })
    texture('iceport', 280, 240, (c) => {
      floe(c, 140, 139, 82, 122)
      village(c, 126, 155, 0.86)
      c.translate(140, 124)
      c.scale(2, 2)
      beacon(c, 0, 0)
    })
    this.harbour = scene.add
      .image(180, 0, 'harbour')
      .setScale(0.5)
      .setDepth(-0.95)
    texture(
      'beam',
      300,
      100,
      (c) => {
        path(
          c,
          gradient(
            c.createLinearGradient(0, 50, 300, 50),
            '#fff99bc0',
            '#fffac400',
          ),
          'M0 49L300 0V100L0 51Z',
        )
      },
      1,
    )
    this.beam = scene.add.image(180, 0, 'beam').setOrigin(0, 0.5).setDepth(-0.7)
    this.scenery.sort((a, b) => a.depth - b.depth)
  }

  private hidden = false
  draw(tick: number, reduced = false, wreck = 0, route = 1) {
    if (this.hidden !== route >= 4) {
      this.hidden = route >= 4
      for (const s of [...this.scenery, ...this.weather, ...this.rain])
        s.setVisible(!this.hidden)
      this.still?.setVisible(false)
    }
    if (wreck)
      this.harbour.setTexture(
        route >= 10
          ? 'stormport'
          : route >= 7
            ? 'iceport'
            : this.hidden
              ? 'railport'
              : 'harbour',
      )
    const shift = route >= 4 ? 0 : (route - 1) * 390
    const t = reduced ? 0 : tick + shift
    const fade = (start: number) =>
      Math.min(1, Math.max(0, (tick - start + 150) / 300))
    for (let i = 0; i < 4; i++)
      this.weather[i].setAlpha(
        fade(3600 * (i + 1)) - (i === 3 ? 0 : fade(3600 * (i + 2))),
      )
    for (let i = 0; i < 2; i++)
      this.rain[i]
        .setAlpha(reduced ? 0 : this.weather[0].alpha)
        .setY(((t * 5) % 540) - i * 540)
    const arrival = Math.max(0, 120 - wreck)
    const y = reduced ? 191 : 191 - arrival * 2.85
    this.harbour.setVisible(wreck > 0).setY(y)
    this.beam
      .setVisible(wreck >= 105)
      .setY(y - 52)
      .setRotation(reduced ? -0.65 : t * 0.022)

    if (this.hidden || (this.still?.visible && reduced)) return
    if (this.still?.visible) {
      this.still.setVisible(false)
      for (const image of this.scenery) image.setVisible(true)
    }
    for (const l of this.layers)
      l.image.y = l.start + ((t * l.speed) % l.period)
    for (const f of this.foam) {
      const phase = ((t + f.y) % 154) / 154
      f.image.y = ((f.y + t * 0.73 + 200) % 1024) - 200
      f.image
        .setScale((f.r / 50) * (1.14 - 0.21 * phase))
        .setAlpha(0.76 * Math.sin(Math.PI * phase))
    }
    for (const b of this.banks) {
      const y = ((b.y + 160 + t * b.speed) % 856) - 160
      const x = b.x + Math.sin(t * 0.006 + b.y) * 23
      b.shade.setPosition(x + 24, y + 48)
      b.mist.setPosition(x, y)
    }
    for (let i = 0; i < this.waves.length; i++) {
      const sun = i >= 70
      const phase = t * (sun ? 0.085 : 0.033) + i * 39
      const strength = (1 + Math.sin(phase)) * 0.5
      const y = ((i * 113.7 + t * 0.47) % 500) - 10
      const x = sun ? 30 + y * 0.18 + Math.sin(i * 8) * 43 : (i * 127.6) % 360
      this.waves[i]
        .setPosition(x + Math.cos(phase) * 5, y)
        .setScale(0.15 + 0.39 * strength, 0.35)
        .setAlpha(sun ? 0.8 * strength ** 4 : 0.36 * strength)
    }
    if (reduced) {
      if (!this.still) {
        const frame = this.scene.textures.createCanvas('still', 720, 960)!
        frame.context.scale(2, 2)
        for (const image of this.scenery) {
          const {
            x,
            y,
            displayWidth: w,
            displayHeight: h,
            originX,
            originY,
          } = image
          frame.context.globalAlpha = image.alpha
          frame.context.drawImage(
            image.texture.getSourceImage() as HTMLCanvasElement,
            x - w * originX,
            y - h * originY,
            w,
            h,
          )
        }
        frame.refresh()
        this.still = this.scene.add
          .image(180, 240, 'still')
          .setScale(0.5)
          .setDepth(-1)
      }
      this.still.setVisible(true)
      for (const image of this.scenery) image.setVisible(false)
    }
  }
}
