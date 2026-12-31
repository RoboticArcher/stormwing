import { FlagshipView } from './flagship'
import { RING, RESCUE_TICKS, PETREL_HP } from './atolls'
import Phaser from 'phaser'
import { clamp, type Flight, type Cue } from './flight'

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
  for (const name of ['seeker', 'heavy'])
    texture(name, 24, (c) => {
      c.scale(name === 'heavy' ? 1 : 0.75, 1)
      shape(c, 'M0-11L6-5V3L10 8L3 6L0 11L-3 6L-10 8L-6 3V-5Z', '#38dafa', 2)
      shape(c, 'M0-9L3-4V4H-3V-4Z', '#edffff', 0)
      shape(c, 'M-4 3H4L0 11Z', name === 'heavy' ? '#70ffe6' : '#ffc366', 0)
    })
  for (const rotor of [false, true])
    texture(rotor ? 'rotor' : 'drone', 64, (c) => {
      const coat = c.createLinearGradient(0, -20, 0, 20)
      ;['#62509a', '#dbf7ff', '#8494d3', '#463d85'].forEach((v, i) =>
        coat.addColorStop(i / 3, v),
      )
      if (!rotor) c.scale(0.72, 0.72)
      for (const d of [-1, 1]) {
        c.save()
        c.scale(d, 1)
        shape(
          c,
          rotor ? 'M0-13L28-19L24 9L14 20L0 15Z' : 'M0-16L24-24L20 4L9 16H0Z',
          coat,
          2,
        )
        shape(c, 'M13-9L23-15L19 1L10 9Z', '#6034a5')
        shape(c, 'M14-5L21-10L18-4L13 0Z', '#fbb1fe', 0)
        c.restore()
      }
      shape(c, 'M0-21L16-11V10L0 23L-16 10V-11Z', coat, 2)
      shape(c, 'M0-16L12-8V7L0 17L-12 7V-8Z', '#242042')
      if (rotor) {
        for (let i = 0; i < 6; i++) {
          shape(c, 'M0-3L-6-10L1-13L4-6Z', '#ff9162', 0.8)
          c.rotate(Math.PI / 3)
        }
      } else shape(c, 'M0-11L9-7V0Q8 7 0 12Q-8 7-9 0V-7Z', '#ce89ff', 0)
      shape(c, 'M0-6L4 0L0 6L-4 0Z', '#fffcdc', 0)
    })
  texture('shell', 28, (c) => {
    shape(c, 'M0-13Q10-10 11 1L8 8H-8L-11 1Q-10-10 0-13Z', '#16bdda', 2)
    shape(c, 'M0-11Q6-7 6 1H-6Q-6-7 0-11Z', '#dffffd', 0)
    shape(c, 'M-8 3H8V6H-8Z', '#103561', 0)
    shape(c, 'M-5 7H5L0 14Z', '#9dfcff', 0)
  })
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
  for (const kind of ['barge', 'layer', 'train', 'mine']) {
    texture(kind, 92, (c) => {
      const metal = c.createLinearGradient(0, -22, 0, 24)
      ;['#48354d', '#edcf9b', '#a16c60', '#66455a', '#252341'].forEach((v, i) =>
        metal.addColorStop(i / 4, v),
      )
      const enamel = c.createLinearGradient(-12, -14, 6, 18)
      ;['#ffca67', '#eb5229', '#ae2340', '#511d42'].forEach((v, i) =>
        enamel.addColorStop(i / 3, v),
      )
      const disc = (r: number, color: string | CanvasGradient) => {
        c.fillStyle = color
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI * 2)
        c.fill()
      }
      if (kind === 'mine') {
        for (let i = 0; i < 8; i++) {
          c.rotate(Math.PI / 4)
          shape(c, 'M-3-7L0-15L3-7Z', '#ffa35a', 1.8)
        }
        disc(11, ink)
        disc(8, enamel)
        disc(5, ink)
        disc(3, '#ffeb89')
        return
      }
      if (kind === 'layer') c.scale(0.72, 0.85)
      for (let j = 0; j < 2; j++) {
        c.scale(-1, 1)
        if (kind === 'train') {
          shape(c, 'M0-17H33L41-9V10L33 17H0Z', metal, 2)
          shape(c, 'M20-12H34V11H20Z', ink)
          for (let i = 0; i < 4; i++)
            shape(c, 'M23 ' + (i * 5 - 10) + 'h9v3h-9Z', '#ffb444', 0)
        } else {
          shape(
            c,
            kind === 'layer'
              ? 'M0-15L26-24L32 11L22 22L0 12Z'
              : 'M0-22L36-12L31 16L16 24L0 17Z',
            metal,
            2.5,
          )
          shape(c, 'M11-11L28-14L26 11L16 17Z', enamel)
          shape(c, 'M16-9L26-11L25-7L16-5ZM17-2L25-4L24 0L17 2Z', '#ffdd81', 0)
          shape(c, 'M18 8L25 6L23 15L18 18Z', ink)
          shape(c, 'M20 10L23 9V13L20 15Z', '#ff5933', 0)
        }
      }
      if (kind !== 'layer') shape(c, 'M-5 5H5V25H-5Z', metal, 2)
      disc(17, ink)
      disc(15, metal)
      disc(12, ink)
      disc(10, enamel)
      shape(c, 'M-9-4L0-7L9-4L5 4L0 8L-5 4Z', ink)
      shape(c, 'M-6-2L0-4L6-2L0 4Z', '#ffde79', 0)
      for (let i = 0; i < 10; i++) {
        c.rotate(Math.PI / 5)
        c.fillStyle = '#fff4c4'
        c.fillRect(-1, 13, 2, 2)
      }
    })
  }
  // Petrel's gull wings wrap around two armoured radial engines.
  texture('petrel', 144, (c) => {
    const metal = c.createLinearGradient(-17, 0, 17, 0)
    ;['#111934', '#7e7b9b', '#ece0d8', '#7e7898', '#3a3857', '#161832'].forEach(
      (v, i) => metal.addColorStop(i / 5, v),
    )
    const red = c.createLinearGradient(0, -24, 0, 22)
    ;['#421e46', '#a3254e', '#fe6041', '#ffb16a'].forEach((v, i) =>
      red.addColorStop(i / 3, v),
    )
    for (let side = 0; side < 2; side++) {
      c.scale(-1, 1)
      shape(
        c,
        'M0 -20L25 -39L35 -37L31 -21L56 -15L66 -23L69 -5L59 18L42 23L0 13Z',
        '#292b48',
        2.5,
      )
      shape(c, 'M12 -14L29 -35L25 -13L60 -8L64 -13L55 13L35 17L13 9Z', red)
      shape(c, 'M40 -10L55 -7L49 7L39 10Z', '#653458', 1)
      shape(c, 'M47 -9L52 -8L46 8L41 9ZM58 -8L61 -9L54 11L50 12Z', '#ffb749', 0)
      shape(c, 'M44 13L55 10L54 13L44 16Z', '#ffdb96', 0)
      c.save()
      c.translate(31, 0)
      shape(
        c,
        'M-11 -18L-7 -26H7L12 -18L14 12L7 26L0 29L-9 24L-14 12Z',
        metal,
        2,
      )
      shape(c, 'M-9 -12L-6 -21H6L9 -12Z', '#2a213c')
      for (let i = -1; i <= 1; i++)
        shape(c, `M${i * 4 - 1} -18h2v6h-2Z`, '#ff935a', 0)
      shape(c, 'M-11 8H11L7 22L0 26L-7 21Z', red)
      for (const [r, color] of [
        [12, ink],
        [10, '#ab99ae'],
        [8, '#35233b'],
        [5, '#f6423a'],
        [3, '#ffcf76'],
      ] as const) {
        c.fillStyle = color
        c.beginPath()
        c.arc(0, 1, r, 0, Math.PI * 2)
        c.fill()
      }
      for (let j = 0; j < 8; j++) {
        c.rotate(Math.PI / 4)
        c.fillStyle = '#ffe7b7'
        c.fillRect(-0.7, -9, 1.4, 1.4)
      }
      c.restore()
    }
    shape(c, 'M0 -41L15 -19L18 8L11 29L0 36L-11 29L-18 8L-15 -19Z', metal, 2.5)
    shape(c, 'M0 -32L12 -13L11 -6L0 -11L-11 -6L-12 -13Z', red)
    shape(c, 'M-14 -3L0 -8L14 -3L9 12L0 18L-9 12Z', '#211630', 2)
    shape(c, 'M-11 0L0 -5L11 0L6 8L0 12L-6 8Z', red, 0)
    shape(c, 'M-9 0L0 -3L9 0L0 5Z', '#fff2a3', 0)
    shape(c, 'M-6 20L0 23L6 20V37L0 41L-6 37Z', metal, 2)
    shape(c, 'M-5 32H5V36H-5Z', '#ff5d38', 0)
  })
  texture('freighter', 64, (c) => {
    shape(
      c,
      'M-26 -16L-9 -9L0 -19L9 -9L26 -16L30 8L17 14L0 20L-17 14L-30 8Z',
      '#3b3053',
      2,
    )
    for (let i = 0; i < 2; i++) {
      c.scale(-1, 1)
      shape(c, 'M15 -7L24 -12L27 6L14 11Z', '#ffc54e')
      shape(c, 'M15 -2L26 -6V-2L15 3Z', '#512849', 0)
      shape(c, 'M10 -15L16 -19L20 -15V13L14 17L10 12Z', '#837d98')
      shape(c, 'M12 -9H18V8H12Z', '#262742')
      shape(c, 'M12 9H18L16 14H14Z', '#ff7859', 0)
    }
    shape(c, 'M-10 -13H10L12 8L6 21H-6L-12 8Z', '#e88723', 2)
    shape(c, 'M-8 -11H8V6H-8Z', '#ffde6d', 0)
    shape(c, 'M0 -10L7 -3L0 4L-7 -3Z', ink, 0)
    shape(c, 'M-7 10H7L4 15H-4Z', '#ff4935')
  })
  texture('shield', 42, (c) => {
    shape(c, 'M0 -18L16 -12V-3Q16 11 0 19Q-16 11 -16 -3V-12Z', '#92eaff', 2.5)
    shape(c, 'M0 -14L12 -9V-3Q12 8 0 15Q-12 8 -12 -3V-9Z', '#1469e4', 0)
    shape(c, 'M0 -14L12 -9V-3Q12 8 0 15Z', '#1446ae', 0)
    shape(c, 'M-2 -9H2V-4H8V1H2V7H-2V1H-8V-4H-2Z', '#eefaff', 0)
  })
  texture('bomb', 42, (c) => {
    shape(c, 'M-17 -11L-11 -17H11L17 -11V11L11 17H-11L-17 11Z', '#ff453f', 2.5)
    shape(c, 'M-15 1L15 -6V10L10 15H-10L-15 10Z', '#bc163c', 0)
    shape(c, 'M-14 -8V-10L-10 -14H10L13 -11H-8Z', '#ffb697', 0)
    shape(c, 'M-1 -6L2 -10L8 -6L5 -2A9 9 0 1 1 -1 -6Z', '#fff4d3', 1.6)
    shape(c, 'M-7 3Q-7 -3 -1 -3Q-5 -1 -5 3Z', '#c4393e', 0)
    shape(c, 'M8 -11L9 -15L11 -12L15 -12L12 -9L13 -6L9 -8L6 -9Z', '#ffeb70', 0)
  })
  texture('raft', 64, (c) => {
    c.fillStyle = '#092a44ad'
    c.beginPath()
    c.ellipse(2, 5, 18, 13, 0, 0, Math.PI * 2)
    c.fill()
    shape(
      c,
      'M-15 4Q-15 -10 0 -10Q15 -10 15 4Q13 15 0 15Q-13 15 -15 4Z',
      '#ff922b',
      2,
    )
    shape(c, 'M-11 3Q-10 -6 0 -6Q10 -6 11 3Q8 9 0 9Q-8 9 -11 3Z', '#833837')
    shape(c, 'M-4 10H4V14H-4ZM10 0H14V5H10ZM-14 0H-10V5H-14Z', '#fff4be', 0)
    shape(c, 'M-6 6L-11 0L-8 -3L-4 0H4L10 -9L13 -7L8 5Z', '#ffe1a1')
    shape(c, 'M-6 -5Q0 -13 6 -5V0Q0 7 -6 0Z', '#fff2c0')
    shape(c, 'M-5 -4H5V-1H-5Z', '#267b94')
    shape(c, 'M-19 16H19V29H-19Z', ink, 0)
    c.fillStyle = '#89ffd1'
    c.font = 'bold 11px sans-serif'
    c.textAlign = 'center'
    c.fillText('SOS', 0, 26)
  })
  for (const aimed of [false, true])
    texture(aimed ? 'bolt' : 'diamond', 20, (c) => {
      shape(
        c,
        aimed ? 'M0 -9L7 -2V3L0 9L-7 3V-2Z' : 'M0 -8L8 0L0 8L-8 0Z',
        '#fff96e',
        3,
      )
      shape(
        c,
        aimed
          ? 'M0 -6L4 -1L0 1L-4 -1ZM0 2L3 3L0 6L-3 3Z'
          : 'M0 -4L4 0L0 4L-4 0Z',
        '#210923',
        0,
      )
    })
  texture('sweeper', 74, (c) => {
    const metal = c.createLinearGradient(0, -29, 0, 28)
    ;['#3b3259', '#af9ade', '#ffedb8', '#9576be', '#302454'].forEach((v, i) =>
      metal.addColorStop(i / 4, v),
    )
    for (const d of [1, -1]) {
      c.save()
      c.scale(d, 1)
      shape(c, 'M0-15L17-12L31-27L30 3L20 17L8 11L0 20Z', metal, 2)
      shape(c, 'M14-6L29-18L25 5L17 10Z', '#502150')
      shape(c, 'M16-4L27-13L23 3L17 6Z', '#ff8054')
      shape(c, 'M18-2L25-9L21 2L18 3Z', '#fff396', 0)
      for (let j = 0; j < 3; j++) c.fillRect(9 + j * 4, -12 - j, 2, 2)
      c.restore()
    }
    shape(c, 'M0-25L12-8L10 10L0 27L-10 10L-12-8Z', metal, 2)
    shape(c, 'M0-14L7 2L0 18L-7 2Z', '#ff3349', 2)
    shape(c, 'M0-6L4 2L0 12L-4 2Z', '#fffbc7', 0)
  })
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
  texture('pow', 46, (c) => {
    shape(c, 'M-20 0L-12 -15H12L20 0L12 15H-12Z', '#ed861b', 2.5)
    shape(c, 'M-18 -1L-11 -13H11L18 -1L11 10H-11Z', '#ffdc40', 0)
    shape(c, 'M-15 -6L-11 -13H11L13 -10H-9Z', '#fff6ac', 0)
    shape(c, 'M-5 10L0 7L5 10V13L0 10L-5 13Z', ink, 0)
    c.fillStyle = ink
    c.font = '900 14px sans-serif'
    c.textAlign = 'center'
    c.fillText('POW', 0, 4, 30)
  })
}

export class CombatView {
  private lasers: Phaser.GameObjects.Graphics
  private shade: Phaser.GameObjects.Rectangle
  private flagship: FlagshipView
  private exhaust: Phaser.GameObjects.Image[]
  private raft: Phaser.GameObjects.Image
  private lines: Phaser.GameObjects.Graphics
  private effects: Phaser.GameObjects.Graphics
  private fleet: Phaser.GameObjects.Image[]
  private rounds: Phaser.GameObjects.Image[]
  private pickups: Phaser.GameObjects.Image[]
  private shadows: Phaser.GameObjects.Image[]
  private smoke: Phaser.GameObjects.Image[]
  private fire: Phaser.GameObjects.Image[]
  private sparks: Cue[] = []
  private labels: Phaser.GameObjects.Text[]
  private active?: Flight
  constructor(scene: Phaser.Scene) {
    artwork(scene)
    this.lasers = scene.add.graphics().setDepth(7.5)
    this.shade = scene.add
      .rectangle(180, 240, 360, 480, 0x020e21, 0.53)
      .setDepth(-0.1)
      .setVisible(false)
    this.flagship = new FlagshipView(scene)
    this.raft = scene.add
      .image(0, 0, 'raft')
      .setDepth(1.5)
      .setScale(0.5)
      .setVisible(false)
    this.lines = scene.add.graphics().setDepth(1)
    const sprites = (count: number, key: string, depth: number) =>
      Array.from({ length: count }, () =>
        scene.add
          .image(0, 0, key)
          .setDepth(depth)
          .setScale(0.5)
          .setVisible(false),
      )
    this.exhaust = sprites(4, 'smoke', 2.5)
    this.shadows = sprites(40, 'scout', 0)
    for (const shadow of this.shadows)
      shadow.setTintFill(0x001837).setAlpha(0.29)
    this.smoke = sprites(16, 'smoke', 1)
    this.fire = sprites(16, 'fireball', 3.5)
    this.fleet = sprites(40, 'scout', 3)
    this.pickups = sprites(2, 'pow', 4)
    this.labels = Array.from({ length: 2 }, () =>
      scene.add
        .text(0, 0, '', {
          fontFamily: '"Barlow Condensed", sans-serif',
          fontStyle: 'bold',
          fontSize: '24px',
          stroke: '#061b35',
          strokeThickness: 5,
          resolution: 2,
        })
        .setOrigin(0.5)
        .setDepth(7)
        .setVisible(false),
    )
    this.effects = scene.add.graphics().setDepth(5)
    this.rounds = sprites(350, 'round', 8)
  }

  draw(f: Flight, reduced: boolean, contrast = false) {
    this.flagship.draw(f.boss, reduced)
    this.shade.setVisible(contrast)
    const laser = this.lasers.clear()
    for (const { x, y, end, live } of f.beams) {
      const dir = Math.sign(end - x)
      laser
        .fillStyle(0xff5063, 0.1)
        .fillRect(Math.min(x, end), y, Math.abs(x - end), 480 - y)
      if (live) {
        for (const [width, color] of [
          [14, 0x360f34],
          [10, 0xff344e],
          [4, 0xffffc0],
        ])
          laser.lineStyle(width, color).lineBetween(x, y, x, 480)
      }
      for (let h = y; h < 480; h += 16) {
        laser.lineStyle(2, 0xffdf86).lineBetween(end, h, end, h + 8)
        if (!live) laser.lineStyle(3, 0xff7065).lineBetween(x, h, x, h + 10)
        if ((h - y) % 80 === 0 && Math.abs(x - end) > 15) {
          const a = x + dir * 7
          laser
            .lineStyle(2, 0xffed92)
            .lineBetween(a, h, a + dir * 6, h + 6)
            .lineBetween(a + dir * 6, h + 6, a, h + 12)
        }
      }
    }
    if (this.active !== f) {
      this.active = f
      this.sparks.length = 0
    }
    const g = this.lines.clear()
    const fx = this.effects.clear()
    for (const arc of f.arcs) {
      const steps = reduced ? 1 : 10
      for (const [width, color] of [
        [4, 0x078dc5],
        [1.6, 0xcaffff],
      ]) {
        fx.lineStyle(width, color, 1 - (f.tick - arc.tick) / 12)
          .beginPath()
          .moveTo(arc.x, arc.y)
        for (let i = 1; i <= steps; i++) {
          const j = i === steps ? 0 : Math.sin(i * 17 + arc.tick) * 7
          fx.lineTo(
            arc.x + ((arc.end.x - arc.x) * i) / steps + j,
            arc.y + ((arc.end.y - arc.y) * i) / steps - j,
          )
        }
        fx.strokePath()
      }
    }
    for (const blast of f.blasts) {
      const age = (f.tick - blast.tick) / 16
      fx.lineStyle(2, 0x87ffff, 0.85 * (1 - age)).strokeCircle(
        blast.x,
        blast.y,
        blast.radius * (reduced ? 1 : Math.sqrt(age)),
      )
    }
    const p = f.pilot
    this.raft.setVisible(!!p)
    if (p) {
      this.raft.setPosition(p.x, p.y)
      g.fillStyle(0x003f42, 0.32).fillCircle(p.x, p.y, RING)
      g.lineStyle(5, 0x062842).strokeCircle(p.x, p.y, RING)
      g.lineStyle(2, 0x72ffbc).strokeCircle(p.x, p.y, RING)
      if (p.held)
        g.lineStyle(5, 0xffef82)
          .beginPath()
          .arc(
            p.x,
            p.y,
            RING,
            -Math.PI / 2,
            (Math.PI * 2 * p.held) / RESCUE_TICKS - Math.PI / 2,
          )
          .strokePath()
    }
    for (const puff of this.exhaust) puff.setVisible(false)
    let n = 0
    for (const e of f.enemies) {
      if (e.hp <= 0 || e.y < -45) continue
      const drone = f.protector(e)
      if (drone) {
        g.lineStyle(6, 0x471783).lineBetween(e.x, e.y, drone.x, drone.y)
        g.lineStyle(2, 0xf1bbff).lineBetween(e.x, e.y, drone.x, drone.y)
        fx.fillStyle(0x963bff, 0.44).fillCircle(e.x, e.y, 31)
        fx.lineStyle(2.5, 0xe1a7ff).strokeCircle(e.x, e.y, 31)
      }
      if (e.special === 'rotor' && e.age <= 160 && e.age % 50 >= 35) {
        for (let j = -2; j <= 2; j++) {
          const a = e.angle + j * 0.32
          const dx = Math.cos(a),
            dy = Math.sin(a)
          fx.lineStyle(2, 0xffcc71).lineBetween(
            e.x + dx * 25,
            e.y + dy * 25,
            e.x + dx * 33,
            e.y + dy * 33,
          )
        }
      }
      if (e.special === 'train') {
        for (const dy of [-9, 9]) {
          g.lineStyle(5, 0x231c35, 0.7).lineBetween(0, e.y + dy, 360, e.y + dy)
          g.lineStyle(1.5, 0xffbc74, 0.8).lineBetween(
            0,
            e.y + dy - 2,
            360,
            e.y + dy - 2,
          )
        }
      }
      if (e.special === 'mine')
        fx.lineStyle(1.6, 0xff5c57).strokeCircle(
          e.x,
          e.y,
          reduced ? 15 : 15 + Math.sin(e.age * 0.18) * 2,
        )
      if (
        e.special === 'barge' &&
        ((e.age > 55 && e.age < 85) || (e.age > 125 && e.age < 155))
      )
        fx.lineStyle(2, 0xffc25a)
          .beginPath()
          .arc(e.x, e.y, 28, 0.7, 2.44)
          .strokePath()
      const key =
        e.special ??
        (e.midboss
          ? 'petrel'
          : e.cargo
            ? 'freighter'
            : e.sniper
              ? 'sniper'
              : e.dropsPow && f.canDropPow
                ? 'supply'
                : 'scout')
      const bank =
        reduced || e.sniper || e.midboss || e.special
          ? 0
          : -e.bank * 0.24 * Math.cos(e.age / 46)
      const shadow = this.shadows[n]
      if (shadow.texture.key !== key) shadow.setTexture(key)
      shadow
        .setVisible(true)
        .setPosition(e.x + 7, e.y + 11)
        .setAngle(bank)
      const sprite = this.fleet[n++]
      if (sprite.texture.key !== key) sprite.setTexture(key)
      sprite.setVisible(true).setAngle(bank).setPosition(e.x, e.y)
      if (e.midboss) {
        if (e.hp < PETREL_HP / 2) {
          const x = e.x + 31
          fx.fillStyle(0x231830, 0.85).fillCircle(x, e.y, 10)
          fx.lineStyle(2, 0xff8546).lineBetween(x - 5, e.y + 6, x + 3, e.y - 5)
          if (!reduced)
            this.exhaust.forEach((puff, i) => {
              const t = ((e.age + i * 9) % 36) / 36
              puff
                .setVisible(true)
                .setAlpha(0.82 * (1 - t))
                .setScale(0.18 + 0.34 * t)
                .setPosition(x + 9 * Math.sin(t * 5), e.y - 15 - 50 * t)
            })
        }
        if (!reduced)
          for (const side of [-1, 1]) {
            fx.lineStyle(1.8, 0xffca74)
              .beginPath()
              .arc(e.x + 31 * side, e.y + 1, 7, e.age * 0.14, e.age * 0.14 + 3)
              .strokePath()
          }
      }
      if (e.flash && !reduced && !e.midboss) sprite.setTintFill(0xffb766)
      else sprite.clearTint()
      if (e.warning) {
        const locked = e.warning >= 72
        const dx = Math.cos(e.angle),
          dy = Math.sin(e.angle)
        fx.lineStyle(locked ? 6 : 3, 0x400e35, 0.4).lineBetween(
          e.x,
          e.y,
          e.x + dx * 620,
          e.y + dy * 620,
        )
        for (let d = 0; d < 620; d += 16)
          fx.lineStyle(
            locked ? 2 : 1.5,
            locked ? 0xff5e67 : 0xffdb81,
          ).lineBetween(
            e.x + d * dx,
            e.y + d * dy,
            e.x + (d + 11) * dx,
            e.y + (d + 11) * dy,
          )
        fx.lineStyle(2, 0xffbe65).strokeCircle(e.x, e.y, e.midboss ? 39 : 26)
      } else if (
        !e.special &&
        !e.sniper &&
        !e.cargo &&
        !e.midboss &&
        e.age >= 44 &&
        e.age < 66 &&
        (e.dropsPow || f.tick >= 420)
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
      this.pickups[n++]
        .setTexture(c.cargo ?? 'pow')
        .setVisible(true)
        .setPosition(c.x, c.y)
    while (n < this.pickups.length && this.pickups[n].visible)
      this.pickups[n++].setVisible(false)
    n = 0
    for (const b of f.hostile)
      if (b.active) {
        const sprite = this.rounds[n++]
        const key = contrast ? (b.sniper ? 'bolt' : 'diamond') : 'round'
        if (sprite.texture.key !== key) sprite.setTexture(key)
        if (!sprite.visible) sprite.setVisible(true)
        const scale = b.sniper ? 0.5 : 0.42
        if (sprite.scaleX !== scale) sprite.setScale(scale)
        sprite.setPosition(b.x, b.y)
      }
    while (n < this.rounds.length && this.rounds[n].visible)
      this.rounds[n++].setVisible(false)

    for (const [i, label] of this.labels.entries()) {
      const reward = f.rewards[i]
      label.setVisible(!!reward)
      if (!reward) continue
      const age = (f.tick - reward.tick) / 60
      if (label.text !== reward.text)
        label.setText(reward.text).setColor(reward.color)
      const dy = 50 + 30 * i + (reduced ? 0 : 24 * age)
      label
        .setPosition(
          clamp(reward.x, 65, 295),
          reward.y < 128 ? reward.y + dy : reward.y - dy,
        )
        .setAlpha(reduced ? 1 : Math.min(1, (1 - age) * 4))
    }
    if (f.shield) {
      fx.fillStyle(0x267cff, 0.3).fillCircle(f.x, f.y, 25)
      fx.lineStyle(2, 0x91ceff).strokeCircle(f.x, f.y, 25)
    }
    if (f.immunity) fx.lineStyle(2, 0xffed9f, 0.85).strokeCircle(f.x, f.y, 26)
    const fraction = f.burst ? f.burst / 240 : f.charge / 100
    const start = -Math.PI / 2
    fx.lineStyle(4, 0x062543, 0.55).strokeCircle(f.x, f.y, 31)
    if (fraction)
      fx.lineStyle(2.5, 0x65ffff)
        .beginPath()
        .arc(f.x, f.y, 31, start, start + 2 * Math.PI * fraction)
        .strokePath()
    const y = f.y + 31
    fx.fillStyle(0x062543).fillCircle(f.x, y, 7)
    fx.fillStyle(0x8cffff)
      .fillTriangle(f.x + 2, y - 6, f.x - 4, y + 1, f.x + 1, y + 1)
      .fillTriangle(f.x - 2, y + 6, f.x + 4, y - 1, f.x - 1, y - 1)
    if (f.burst) {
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
        [
          'kill',
          'hit',
          'bomb',
          'graze',
          'power',
          'burst',
          'chip',
          'rescue',
          'supply',
          'block',
        ].includes(event.name)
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
