// Eight bars at 128 BPM. All three stems share the same sample clock.
// Print the instruments once, keeping the render loop free of note scheduling.
import { randomStream } from './flight'

export function soundtrack(ctx: AudioContext) {
  const rate = 22050,
    unit = 60 / 128 / 4,
    length = Math.round(128 * unit * rate)
  const buffers = Array.from({ length: 3 }, () =>
    ctx.createBuffer(1, length, rate),
  )
  const [pulse, drums, brass] = buffers.map((b) => b.getChannelData(0))
  const random = randomStream(7924)
  function note(
    track: Float32Array,
    step: number,
    midi: number,
    beats: number,
    gain: number,
    voice: 'pluck' | 'horn' | 'kick' | 'snare' | 'hat',
  ) {
    const start = Math.round(step * rate * unit),
      duration = beats * unit
    const w = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12)
    let last = 0
    for (let i = 0; i < duration * rate; i++) {
      const t = i / rate,
        p = t / duration,
        a = w * t
      let v = 0
      if (voice === 'horn') {
        const bloom = Math.min(1, t * 16)
        v =
          (Math.sin(a) +
            0.82 * Math.sin(a * 1.004) +
            bloom *
              (0.65 * Math.sin(2 * a) +
                0.45 * Math.sin(3 * a) +
                0.2 * Math.sin(4 * a))) *
          bloom *
          Math.min(1, (1 - p) * 5)
      } else if (voice === 'pluck') {
        v =
          (Math.sin(a) + 0.44 * Math.sin(2 * a) + 0.22 * Math.sin(3 * a)) *
          Math.exp(-4 * p)
      } else if (voice === 'kick') {
        v = Math.sin(310 * t + 11 * (1 - Math.exp(-68 * t))) * Math.exp(-6 * p)
      } else {
        const noise = random() * 2 - 1
        v =
          (noise - last + (voice === 'snare' ? Math.sin(1120 * t) : 0)) *
          Math.exp(-5 * p)
        last = noise
      }
      track[(start + i) % length] +=
        v * gain * Math.min(1, t * 400, (duration - t) * 150)
    }
  }
  // A rolling propeller ostinato against an answering five-note figure.
  const chords = [
    [38, 45, 53, 57, 64],
    [34, 41, 53, 57, 62],
    [41, 48, 52, 57, 60],
    [36, 43, 52, 55, 62],
    [38, 45, 53, 57, 65],
    [34, 41, 50, 53, 60],
    [31, 38, 50, 58, 65],
    [33, 40, 52, 57, 61],
  ]
  chords.forEach((c, bar) => {
    const s = bar * 16
    for (let j = 0; j < 16; j++) {
      if (j % 2 === 0)
        note(
          pulse,
          s + j,
          c[j % 8 === 6 ? 1 : 0],
          2.3,
          j % 4 ? 0.085 : 0.16,
          'pluck',
        )
      if (j % 4 === 2 || j === 15)
        note(pulse, s + j, c[2 + ((bar + j) % 3)] + 12, 3, 0.048, 'pluck')
      if (j % 4 === 0) note(drums, s + j, 0, 2.5, 0.19, 'kick')
      if (j % 8 === 4 || (bar % 4 === 3 && j > 12))
        note(drums, s + j, 0, 1.6, 0.08, 'snare')
      if (j % 2 === 0 || j === 11)
        note(drums, s + j, 0, 0.8, j % 4 ? 0.048 : 0.025, 'hat')
    }
    for (const [j, index, len] of bar % 2
      ? [
          [0, 3, 6],
          [7, 4, 3],
          [10, 2, 6],
        ]
      : [
          [0, 2, 3],
          [3, 3, 2],
          [6, 4, 9],
        ]) {
      note(brass, s + j, c[index], len, 0.074, 'horn')
      note(brass, s + j, c[1], len, 0.048, 'horn')
    }
    if (bar % 2 === 0)
      for (const [j, k] of [
        [0, 3],
        [6, 4],
        [10, 2],
        [15, 4],
        [20, 3],
      ])
        note(pulse, s + j, c[k] + 12, 5, 0.074, 'pluck')
  })
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const start = ctx.currentTime + 0.02
  const layers = buffers.map((buffer, i) => {
    const gain = ctx.createGain(),
      source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    gain.gain.value = i ? 0 : 1
    source.connect(gain).connect(master)
    source.start(start)
    return gain.gain
  })
  let rhythm = false,
    horns = false
  return {
    level(volume: number) {
      master.gain.setTargetAtTime(volume, ctx.currentTime, 0.025)
    },
    mix(chain: boolean, boss: boolean) {
      if (rhythm !== chain)
        layers[1].setTargetAtTime(Number(chain), ctx.currentTime, 0.09)
      if (horns !== boss)
        layers[2].setTargetAtTime(Number(boss), ctx.currentTime, 0.06)
      rhythm = chain
      horns = boss
    },
  }
}
