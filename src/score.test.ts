import { expect, it } from 'vitest'
import { soundtrack } from './score'

it('keeps three audible loops in sync and mixes percussion and brass independently', () => {
  const samples: Float32Array[] = []
  const gains: { value: number }[] = []
  const starts: number[] = []
  const ctx = {
    currentTime: 2,
    createBuffer(_: number, length: number) {
      const data = new Float32Array(length)
      samples.push(data)
      return { getChannelData: () => data }
    },
    createGain() {
      const gain = {
        value: 1,
        setTargetAtTime(value: number) {
          this.value = value
        },
      }
      gains.push(gain)
      return { gain, connect() {} }
    },
    createBufferSource() {
      return {
        loop: false,
        connect: (node: GainNode) => node,
        start(time: number) {
          expect(this.loop).toBe(true)
          starts.push(time)
        },
      }
    },
  }
  const music = soundtrack(ctx as unknown as AudioContext)
  expect(starts).toEqual([2.02, 2.02, 2.02])
  for (const part of samples) {
    expect(part.length).toBe(15 * 22050)
    expect(part.some((v) => Math.abs(v) > 0.05)).toBe(true)
  }
  let peak = 0
  for (let i = 0; i < samples[0].length; i++)
    peak = Math.max(
      peak,
      Math.abs(samples[0][i] + samples[1][i] + samples[2][i]),
    )
  expect(peak).toBeLessThan(1)
  const levels = () => gains.map((g) => g.value)
  music.level(0.45)
  expect(levels()).toEqual([0.45, 1, 0, 0])
  music.mix(true, false)
  expect(levels()).toEqual([0.45, 1, 1, 0])
  music.mix(false, true)
  expect(levels()).toEqual([0.45, 1, 0, 1])
  music.level(0)
  expect(levels()[0]).toBe(0)
})
