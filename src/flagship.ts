import type Phaser from 'phaser'
import { GUN_HP, type Breakwater } from './breakwater'

type Paint = string | CanvasGradient
// Stamped steel ribs, ochre hazard bands and ceramic red armour. Separate
// textures let the barrels track and the two halves of the casing detach.
function paintFleet(scene: Phaser.Scene) {
  const ink = '#11152e'
  function plate(
    name: string,
    w: number,
    h: number,
    paint: (c: CanvasRenderingContext2D) => void,
  ) {
    const atlas = scene.textures.createCanvas(name, w * 2, h * 2)!
    const c = atlas.context
    c.scale(2, 2)
    c.translate(w / 2, h / 2)
    c.lineJoin = 'round'
    paint(c)
    atlas.refresh()
  }
  function tools(c: CanvasRenderingContext2D) {
    function fill(p: Path2D, color: Paint, width: number) {
      c.fillStyle = color
      c.fill(p)
      if (width) {
        c.lineWidth = width
        c.strokeStyle = ink
        c.stroke(p)
      }
    }
    const panel = (d: string, color: Paint, width = 1.5) =>
      fill(new Path2D(d), color, width)
    function disc(x: number, y: number, r: number, color: Paint, width = 0) {
      const p = new Path2D()
      p.arc(x, y, r, 0, Math.PI * 2)
      fill(p, color, width)
    }
    function wash(dx: number, dy: number, ...palette: string[]) {
      const g = c.createLinearGradient(-dx, -dy, dx, dy)
      palette.forEach((color, i) =>
        g.addColorStop(i / (palette.length - 1), color),
      )
      return g
    }
    const steel = (x: number) =>
      wash(
        x,
        0,
        '#222641',
        '#7d7896',
        '#eee1c7',
        '#9791a8',
        '#676485',
        '#363659',
        '#171932',
      )
    const scarlet = wash(
      0,
      30,
      '#522346',
      '#a72141',
      '#df3c36',
      '#ff7451',
      '#ffd17d',
    )
    function radial(n: number, r: number, w: number, h: number, color: string) {
      c.save()
      c.fillStyle = color
      for (let i = 0; i < n; i++) {
        c.fillRect(-w / 2, r, w, h)
        c.rotate((2 * Math.PI) / n)
      }
      c.restore()
    }
    return { disc, panel, steel, scarlet, radial, wash }
  }
  plate('crown', 320, 156, (c) => {
    const { panel, disc, radial, wash, steel } = tools(c)
    const gold = wash(
      0,
      34,
      '#6a334b',
      '#e88c38',
      '#fff5a4',
      '#ffb944',
      '#9d4637',
    )
    const violet = wash(
      0,
      42,
      '#221831',
      '#754884',
      '#e0c5ef',
      '#764d94',
      '#341c50',
    )
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      panel(
        'M0-48L43-13L65-40L95-22L141-48L133 9L111 23L86 38L48 18L0 52Z',
        violet,
        3,
      )
      panel('M32-2L68-28L90-9L137-38L131-13L100 8L66 5L47 16Z', gold, 2)
      panel('M28 8L60-10L105 4L99 28L60 17L28 29Z', steel(95), 2)
      panel('M110-5L144-30L134 6L120 17L108 7Z', violet)
      panel('M117-3L139-22L130-3L119 6Z', gold)
      for (let j = 0; j < 5; j++) {
        panel('M' + (39 + j * 5) + ' 10l3 -10 3 -1 -3 11Z', ink, 0)
        disc(39 + j * 5, 15, 1.1, '#fff5b1')
      }
      c.translate(86, 14)
      disc(0, 0, 30, ink, 2)
      disc(0, 0, 27, gold, 2)
      disc(0, 0, 23, ink)
      radial(18, 23, 2, 3, '#fff9ab')
      c.restore()
    }
    panel('M-42-11L-44-47L-21-27L0-66L21-27L44-47L42-11Z', gold, 2)
    panel('M-11-33L0-57L11-33L0-20Z', '#742760')
    panel('M-6-35L0-50L6-35L0-27Z', '#ff8462', 0)
    c.translate(0, 10)
    disc(0, 0, 43, violet, 3)
    disc(0, 0, 37, gold, 2)
    radial(32, 38, 2, 3, '#fdeaac')
    disc(0, 0, 32, ink, 2)
    for (let j = 0; j < 14; j++) {
      panel('M-4-29L8-29L16-7L0-14Z', violet)
      c.rotate(Math.PI / 7)
    }
    disc(0, 0, 19, gold, 2)
    panel('M-17 0Q0-24 17 0Q0 24-17 0Z', '#fdf1bb', 2)
    panel('M0-11Q10 0 0 11Q-10 0 0-11Z', '#cf1841', 1)
    disc(-2, -3, 2.5, '#ffffff')
  })
  plate('generator', 70, 70, (c) => {
    const { panel, disc, radial, wash } = tools(c)
    disc(0, 0, 23, wash(0, 21, '#fff9a1', '#fdb53d', '#bb533e'), 2)
    disc(0, 0, 17, ink, 2)
    radial(12, 17, 4, 5, '#ffda69')
    disc(0, 0, 13, '#f46827')
    panel('M2-13L-9 2H-2L-4 13L10-3H3Z', '#fffeca')
  })
  plate('glacier', 310, 132, (c) => {
    const { panel, disc, radial, wash, steel } = tools(c)
    const ceramic = wash(
      0,
      39,
      '#384074',
      '#66a7d6',
      '#fafaff',
      '#b4c5f5',
      '#605491',
    )
    const prism = wash(
      0,
      33,
      '#231842',
      '#674bb2',
      '#bb88fe',
      '#57448d',
      '#232245',
    )
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      panel('M0-34L55-21L93-34L142-29L127 13L78 33L42 20L0 36Z', steel(111), 3)
      panel('M9-16L74-34L108-25L145-48L132-4L82 21L21 17Z', ceramic, 2.5)
      panel('M111-23L138-39L122-13L107-7Z', prism)
      panel('M17-19L45-51L69-35L53-19L61 22L30 33Z', ceramic, 2.5)
      panel('M26-21L44-42L51-33L36-11L52 14L29 22Z', prism)
      for (let i = 0; i < 4; i++) {
        const y = -16 + i * 8
        panel('M45 ' + y + 'l10 -5v4l-10 5Z', '#13244b', 0.7)
      }
      for (const x of [59, 118]) disc(x, 6, 2, '#fffce4', 1)
      c.translate(86, 4)
      panel('M-24-22L-14-44H14L24-22L30 10L17 34L0 41L-17 34L-30 10Z', prism, 3)
      disc(0, 0, 29, ceramic, 2)
      disc(0, 0, 23, ink, 1.5)
      radial(16, 17, 2, 5, '#99b1ce')
      disc(0, 0, 15, steel(13), 2)
      disc(0, 0, 10, '#191c3b', 2)
      panel('M-7-4L0 3L7-4V1L0 8L-7 1Z', '#ffb85e', 0)
      c.restore()
    }
    panel('M-37-6L0-55L37-6L24 34L0 53L-24 34Z', ceramic, 3)
    c.translate(0, 10)
    disc(0, 0, 32, ink, 2)
    radial(18, 26, 3, 4, '#cbdcff')
    disc(0, 0, 24, wash(0, 20, '#76134a', '#ff4736', '#ffd960'), 2)
    panel('M0-19L14 0L0 19L-14 0Z', '#fff9b8', 2)
    panel('M0-9L6 0L0 9L-6 0Z', '#ff5939', 0)
  })
  plate('locomotive', 300, 122, (c) => {
    const { panel, steel, scarlet, disc, radial } = tools(c)
    const brass = c.createLinearGradient(0, -32, 0, 36)
    ;['#663335', '#ffe399', '#e78b31', '#9e4333', '#53203a'].forEach((v, i) =>
      brass.addColorStop(i / 4, v),
    )
    panel('M-132-14H132V18H-132Z', steel(50), 3)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      panel('M59-25L72-36H122L142-17V15L123 31H62Z', brass, 3)
      panel('M106-30H120L136-16V10L123 20H106Z', ink)
      for (let i = 0; i < 4; i++) {
        panel('M110-23L126-16V-12L110-18Z', '#ffa041', 0)
        c.translate(0, 8)
      }
      c.translate(0, -32)
      panel('M62-24L74-35H99L110-21V22L99 38H73L62 23Z', steel(29), 2)
      panel('M66-15H106V19L95 30H77L66 19Z', scarlet)
      panel('M66-8H106V-3H66Z', '#ffcb5d', 0)
      for (const y of [-28, 29])
        for (const x of [77, 94]) disc(x, y, 2, '#fff9cd', 1)
      disc(52, 9, 15, ink, 1)
      disc(52, 9, 11, steel(60), 2)
      c.translate(86, 7)
      disc(0, 0, 18, ink, 2)
      disc(0, 0, 14, brass)
      radial(9, 10, 2, 4, '#45253a')
      disc(0, 0, 8, '#541533', 1)
      disc(0, 0, 5, '#ff452e')
      disc(-1, -1, 3, '#ffeda4')
      c.restore()
    }
    panel('M-42-28L-29-49H29L42-28V28L25 48H-25L-42 28Z', brass, 3)
    panel('M-36-26L-23-40H23L36-26V21H-36Z', steel(36), 2)
    panel('M-31-23L-17-34H17L31-23L22-16H-22Z', ink)
    for (let i = -3; i <= 3; i++) {
      c.fillStyle = '#ffc464'
      c.fillRect(i * 6 - 2, -29, 4, 9)
    }
    c.translate(0, 10)
    disc(0, 0, 36, ink, 2)
    radial(24, 31, 2, 3, '#ffdf85')
    disc(0, 0, 28, brass, 2)
    disc(0, 0, 22, scarlet, 2)
    panel('M0-18L13 0L0 18L-13 0Z', '#fff7af', 2)
    panel('M0-11L6 0L0 11L-6 0Z', '#ff4629', 0)
  })
  plate('dreadnought', 320, 164, (c) => {
    const { disc, panel, steel, scarlet, radial } = tools(c)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      panel(
        'M0 -42L44 -60L56 -56L50 -31L116 -25L145 -47L154 -38L146 6L127 19L55 28L0 50Z',
        '#343553',
        3,
      )
      panel(
        'M25 -23L48 -55L43 -25L122 -14L146 -38L141 1L111 10L54 23L23 15Z',
        scarlet,
      )
      panel(
        'M118 -12L145 -33L141 -25L119 -7ZM43 -23L75 -19L65 -15Z',
        '#ffa260',
        0,
      )
      panel('M123 -6L143 -19L139 -6L122 2Z', '#591f3c')
      panel(
        'M124 -7L131 -12L128 -1L122 3ZM134 -14L138 -17L135 -5L131 -3Z',
        '#ffc249',
        0,
      )
      panel('M115 12L139 4L132 11L115 17ZM36 18L63 11L61 20L38 25Z', '#b1a1af')
      for (let i = 0; i < 5; i++) {
        panel('M40 -4l20 -3v4l-20 3Z', ink, 0)
        c.translate(0, 4)
      }
      c.translate(0, -20)
      for (let i = 0; i < 4; i++) disc(48 + 5 * i, -14, 1.3, '#ffe6ad')
      c.translate(86, 0)
      panel(
        'M-23 -34L-15 -54H15L23 -34L30 13L23 32L9 43H-9L-23 32L-30 13Z',
        steel(29),
        3,
      )
      panel('M-17 -34L-12 -49H12L17 -34L12 -16H-12Z', '#28233c', 2)
      for (let i = -2; i <= 2; i++) {
        c.fillStyle = '#ff8551'
        c.fillRect(5 * i - 1.5, -43, 3, 19)
        c.fillStyle = '#ffd58b'
        c.fillRect(5 * i - 1.5, -43, 3, 6)
      }
      panel('M-22 -22L0 -14L22 -22L25 -8L0 7L-25 -8Z', scarlet)
      panel('M-20 -16L0 -9L20 -16L21 -13L0 -4L-21 -13Z', '#ffda8a', 0)
      c.translate(0, 15)
      disc(0, 0, 27, ink)
      disc(0, 0, 24, '#656684')
      disc(0, 0, 20, '#241828')
      radial(14, 21, 2, 2, '#e7d3af')
      radial(9, 5, 3, 11, '#643444')
      c.restore()
    }
    panel(
      'M0 -70L14 -58L20 -38L34 -29L45 5L32 40L0 61L-32 40L-45 5L-34 -29L-20 -38L-14 -58Z',
      steel(46),
      3,
    )
    panel('M-18 -36L0 -62L18 -36L0 -42Z', scarlet)
    panel('M-23 -29L0 -37L23 -29L18 -21H-18Z', ink)
    for (let i = -3; i <= 3; i++) {
      c.fillStyle = '#ffb35d'
      c.fillRect(5 * i - 1.8, -32 + Math.abs(i) * 1.6, 3.6, 5)
    }
    c.translate(0, 10)
    disc(0, 0, 38, steel(39), 2)
    disc(0, 0, 33, ink)
    radial(24, 34, 2, 2, '#ffe8bb')
    radial(16, 20, 4, 11, '#d15e39')
    const heart = c.createRadialGradient(-3, -4, 1, 0, 0, 25)
    ;['#fffee4', '#fff679', '#ff6b18', '#f22c46', '#53133c'].forEach((v, i) =>
      heart.addColorStop(i / 4, v),
    )
    disc(0, 0, 25, heart, 2)
    panel('M0 -16L13 0L0 16L-13 0Z', '#fff7af', 2)
    panel('M0 -9L6 0L0 9L-6 0Z', '#ff572e', 0)
  })
  plate('carapace', 84, 94, (c) => {
    const { panel, scarlet, disc } = tools(c)
    panel('M0 -35L25 -27L38 2L24 29L0 41Z', scarlet, 2)
    panel('M0 -29L20 -22L26 -11L0 -20ZM0 27L23 15L19 23L0 34Z', '#ffcb74', 0)
    panel('M0 -13L31 -3L23 9L0 20Z', ink)
    panel('M0 -7L23 -2L0 6Z', '#ff3841', 0)
    panel('M0 -6L16 -2L0 0Z', '#fff6a3', 0)
    for (const y of [-14, 13]) disc(27, y, 1.6, '#ffe8b5', 0.8)
  })
  plate('battery', 90, 90, (c) => {
    const { disc, panel, steel, scarlet, radial } = tools(c)
    panel('M-9 8H9V33L6 41H-6L-9 33Z', steel(9), 2)
    panel('M-9 27H9V33H-9Z', '#ff8b43')
    disc(0, 0, 20, steel(20), 2)
    disc(0, 0, 15, scarlet, 2)
    radial(12, 16, 2, 2, '#fff9ca')
    panel('M-12 -4L0 -10L12 -4L6 9H-6Z', ink)
    panel('M-8 -3L0 -6L8 -3L0 4Z', '#ffce5a', 0)
  })
}

export class FlagshipView {
  private rails: Phaser.GameObjects.Graphics
  private ship: Phaser.GameObjects.Image
  private shadow: Phaser.GameObjects.Image
  private plates: Phaser.GameObjects.Image[]
  private guns: Phaser.GameObjects.Image[]
  private ink: Phaser.GameObjects.Graphics
  private smoke: Phaser.GameObjects.Image[]
  constructor(scene: Phaser.Scene) {
    paintFleet(scene)
    this.rails = scene.add.graphics().setDepth(0.1)
    const sprite = (name: string, z: number) =>
      scene.add.image(0, 0, name).setDepth(z).setScale(0.5).setVisible(false)
    this.shadow = sprite('dreadnought', 0).setTintFill(0x071636).setAlpha(0.42)
    this.ship = sprite('dreadnought', 3)
    this.plates = [
      sprite('carapace', 3.1).setFlipX(true),
      sprite('carapace', 3.1),
    ]
    this.guns = [sprite('battery', 3.2), sprite('battery', 3.2)]
    this.smoke = Array.from({ length: 8 }, () => sprite('smoke', 3.3))
    this.ink = scene.add.graphics().setDepth(3.4)
  }
  draw(b: Breakwater | undefined, reduced: boolean) {
    const g = this.ink.clear()
    this.rails.clear()
    if (!b || b.wreck > 82) {
      if (this.ship.visible)
        for (const s of [
          this.ship,
          this.shadow,
          ...this.plates,
          ...this.guns,
          ...this.smoke,
        ])
          s.setVisible(false)
      return
    }
    const { x, y, age, wreck } = b
    const key = b.storm
      ? 'crown'
      : b.polar
        ? 'glacier'
        : b.rail
          ? 'locomotive'
          : 'dreadnought'
    this.ship.setTexture(key)
    this.shadow.setTexture(key)
    if (b.route % 3 !== 0)
      this.ship.setTint(b.route === 1 || b.route === 4 ? 0xffdfa3 : 0xa5dfff)
    else this.ship.clearTint()
    if (b.rail) {
      const rails = this.rails
      rails.fillStyle(0x191830, 0.63).fillRect(0, y - 15, 360, 40)
      for (let i = 0; i < 360; i += 13)
        rails.fillStyle(0x986757).fillRect(i, y - 19, 6, 38)
      for (const d of [-11, 11]) {
        rails.fillStyle(0x1a1632).fillRect(0, y + d, 360, 7)
        rails.fillStyle(0xc9b198).fillRect(0, y + d, 360, 3)
      }
      if (b.open && !wreck)
        for (const dx of [-52, 52]) {
          const radius = reduced ? 19 : 19 + Math.sin(age * 0.2) * 2
          g.fillStyle(0xffb528, 0.5).fillCircle(x + dx, y + 9, radius)
          g.lineStyle(2, 0xfffbac).strokeCircle(x + dx, y + 9, radius)
          g.fillStyle(0xfff188).fillCircle(x + dx, y + 9, 7)
        }
    }
    const fade = Math.min(1, (83 - wreck) / 26)
    this.ship.setVisible(true).setPosition(x, y).setAlpha(fade)
    this.shadow
      .setVisible(true)
      .setPosition(x + 9, y + 18)
      .setAlpha(0.42 * fade)
    const t = !b.exposed ? 0 : reduced ? 1 : Math.min(1, b.phaseTick / 32)
    this.plates.forEach((p, i) => {
      const sign = i * 2 - 1
      if (b.storm) p.setTint(0xe8b2ff)
      else if (b.polar) p.setTint(0x97a4ff)
      else p.clearTint()
      p.setVisible(t < 1)
        .setAlpha((1 - t) * fade)
        .setPosition(x + sign * t * 72, y + 10 + t * t * 96)
        .setRotation(-sign * t * 2)
    })
    if (b.sealed && !wreck) {
      // The shield and its two feeds disappear as the generators fail.
      for (const gun of b.guns)
        if (gun.hp) {
          const d = Math.sign(gun.x - x)
          g.lineStyle(4, 0x361a58).lineBetween(
            x + d * 37,
            y + 11,
            x + d * 62,
            y + 16,
          )
          g.lineStyle(2, 0xffed9a).lineBetween(
            x + d * 37,
            y + 11,
            x + d * 62,
            y + 16,
          )
        }
      g.fillStyle(0x422077, 0.55).fillCircle(x, y + 10, 36)
      g.lineStyle(2, 0xdeb6ff).strokeCircle(x, y + 10, 36)
      g.fillStyle(0x21133c).fillRoundedRect(x - 12, y + 4, 24, 18, 4)
      g.lineStyle(3, 0xffedab)
        .beginPath()
        .arc(x, y + 4, 7, Math.PI, 2 * Math.PI)
        .strokePath()
      g.fillStyle(0xffedab).fillRoundedRect(x - 10, y + 5, 20, 15, 3)
      g.fillStyle(0x311744)
        .fillCircle(x, y + 11, 3)
        .fillRect(x - 1, y + 11, 2, 6)
    }
    if (b.polar && !wreck) {
      if (b.route !== 8) {
        const sx = x - b.unlit * 86,
          sy = y + 4
        const phase = b.cycle % 240
        g.fillStyle(0x8046ff, 0.6).fillCircle(sx, sy, 32)
        g.lineStyle(3, 0xc69aff).strokeCircle(sx, sy, 32)
        g.lineStyle(2, 0xffffff)
          .beginPath()
          .arc(
            sx,
            sy,
            35,
            -Math.PI / 2,
            -Math.PI / 2 + 6.28 * (1 - phase / 240),
          )
          .strokePath()
        g.fillStyle(0x31165d, 0.94).fillCircle(sx, sy, 17)
        g.lineStyle(2.5, 0xf1cdff)
          .beginPath()
          .moveTo(sx, sy - 11)
          .lineTo(sx + 10, sy - 7)
          .lineTo(sx + 9, sy + 3)
          .lineTo(sx, sy + 12)
          .lineTo(sx - 9, sy + 3)
          .lineTo(sx - 10, sy - 7)
          .closePath()
          .strokePath()
        if (b.flash && !reduced)
          g.lineStyle(2, 0xffea95).strokeCircle(x + b.unlit * 86, sy, 27)
      }
      if (b.fan && b.route !== 7) {
        for (let j = -3; j <= 3; j++) {
          const a = b.fanAngle + j * 0.27
          const dx = Math.cos(a),
            dy = Math.sin(a)
          g.lineStyle(2, 0xffca76, 0.78).lineBetween(
            x + dx * 10,
            y + 42 + dy * 10,
            x + dx * 26,
            y + 42 + dy * 26,
          )
        }
      }
    }
    if (!wreck && b.exposed) {
      const a = reduced ? 0 : age * 0.038
      for (let i = 0; i < 4; i++)
        g.lineStyle(3, 0xffdf85)
          .beginPath()
          .arc(x, y + 10, 29, a + i * 1.57, a + i * 1.57 + 0.92)
          .strokePath()
      if (b.fan)
        g.lineStyle(2, 0xfff39d).strokeCircle(x, y + 10, 37 - b.fan * 0.45)
    }
    if (b.flash && !reduced && !wreck)
      g.lineStyle(2, 0xffea95, b.flash * 0.25).strokeCircle(x, y + 10, 37)
    if (!wreck && b.hp < b.maxHp / 4)
      for (const side of [-1, 1])
        g.lineStyle(3, 0xff9546).lineBetween(
          x + side * 37,
          y - 18,
          x + side * 51,
          y + 7,
        )
    for (const gun of this.guns) gun.setVisible(false)
    for (const puff of this.smoke) puff.setVisible(false)
    for (const [i, gun] of b.guns.entries()) {
      const { x, y, angle, hp, warning } = gun
      const dx = Math.cos(angle),
        dy = Math.sin(angle)
      if (b.storm && hp && !wreck) {
        const r = reduced ? 27 : 27 + Math.sin(age * 0.09) * 2
        g.lineStyle(2, 0xfff5a3)
          .beginPath()
          .arc(
            x,
            y,
            r,
            -Math.PI / 2,
            -Math.PI / 2 + (Math.PI * 2 * hp) / GUN_HP,
          )
          .strokePath()
      }
      this.guns[i]
        .setTexture(b.storm ? 'generator' : 'battery')
        .setVisible(hp > 0)
        .setPosition(x, y)
        .setRotation(angle - Math.PI / 2)
        .setAlpha(fade)
      for (let j = 0; j < 4; j++) {
        const p = this.smoke[i * 4 + j]
        const u = ((age + 10 * j) % 40) / 40
        p.setVisible(!hp && !reduced)
          .setScale(0.16 + 0.4 * u)
          .setPosition(x + Math.sin(u * 6) * 9, y - u * 88)
          .setAlpha(0.87 * (1 - u) * fade)
      }
      if (wreck) continue
      if (!hp) {
        g.lineStyle(2, 0xff722b)
          .lineBetween(x - 10, y + 3, x + 6, y - 9)
          .lineBetween(x + 1, y - 4, x + 7, y + 7)
        continue
      }
      if (hp < GUN_HP / 2)
        g.lineStyle(2, 0xff9546)
          .lineBetween(x - 13, y - 9, x - 6, y + 4)
          .lineBetween(x - 6, y + 4, x - 11, y + 11)
      if (gun.flash && !reduced) g.lineStyle(2, 0xffefaa).strokeCircle(x, y, 21)
      if (warning) {
        const locked = warning >= 25
        g.lineStyle(locked ? 14 : 5, 0x591536, 0.36).lineBetween(
          x + 40 * dx,
          y + 40 * dy,
          x + 600 * dx,
          y + 600 * dy,
        )
        for (let j = 42; j < 600; j += 16)
          g.lineStyle(locked ? 3 : 2, locked ? 0xff5456 : 0xffe38f).lineBetween(
            x + j * dx,
            y + j * dy,
            x + (j + 10) * dx,
            y + (j + 10) * dy,
          )
        g.lineStyle(2, 0xffde70)
          .beginPath()
          .arc(
            x,
            y,
            23,
            -Math.PI / 2,
            Math.min(1, warning / 79) * Math.PI * 2 - Math.PI / 2,
          )
          .strokePath()
      }
    }
  }
}
