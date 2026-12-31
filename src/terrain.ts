import { randomStream } from './flight'

// A repeating aerial chart. Draw once at boot, then scroll as a single texture.
export function paintAtolls(ctx: CanvasRenderingContext2D) {
  const rand = randomStream(124)
  const oval = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    angle = 0,
  ) => {
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }
  ctx.scale(2, 2)
  const sea = ctx.createLinearGradient(0, 0, 360, 0)
  sea.addColorStop(0, '#2c9ea7')
  sea.addColorStop(0.46, '#196a91')
  sea.addColorStop(1, '#207f99')
  ctx.fillStyle = sea
  ctx.fillRect(0, 0, 360, 960)
  for (let i = 0; i < 600; i++) {
    oval(
      rand() * 360,
      rand() * 960,
      rand() * 11 + 1,
      rand() * 0.7 + 0.2,
      '#b0f8eb30',
      -0.22,
    )
  }
  for (const [x, y, r] of [
    [26, 146, 68],
    [97, 209, 18],
    [344, 400, 62],
    [268, 360, 14],
    [300, 328, 10],
    [66, 672, 48],
    [19, 730, 22],
    [330, 824, 35],
  ]) {
    for (const [scale, color] of [
      [1.36, '#41c8bd88'],
      [1.16, '#80d2be'],
      [1.04, '#c6e6cd'],
      [1, '#e4c182'],
      [0.86, '#245769'],
      [0.73, '#377868'],
    ] as const)
      oval(x, y, r * scale, r * scale * 0.68, color, 0.67)
    for (let i = 0; i < r; i++) {
      const a = rand() * Math.PI * 2,
        length = rand() * r * 0.53
      const dx = x + length * Math.cos(a),
        dy = y + length * Math.sin(a)
      const size = r * (0.04 + rand() * 0.16)
      oval(dx + size * 0.5, dy + size * 0.7, size, size, '#19465b99')
      oval(dx, dy, size, size, rand() > 0.5 ? '#4c9666' : '#388566')
      oval(dx - size * 0.3, dy - size * 0.35, size * 0.6, size * 0.5, '#81b15e')
    }
  }
  for (const [x, y] of [
    [300, 130],
    [32, 380],
    [288, 596],
    [76, 861],
  ]) {
    for (let i = 0; i < 14; i++) {
      const dx = x + rand() * 150 - 75,
        dy = y + rand() * 30 - 15,
        s = rand() * 26 + 10
      oval(dx + 32, dy + 48, s * 1.4, s, '#0a446525')
      oval(dx, dy, s * 1.4, s, '#d3eeef54')
      oval(dx - 5, dy - 7, s, s * 0.8, '#ffffef48')
    }
  }
}
