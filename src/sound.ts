import { soundtrack } from './score'
import type { Flight } from './flight'

// Short, enveloped Web Audio effects. No downloads or audio before a gesture.
export class Engine {
  private score?: ReturnType<typeof soundtrack>
  private ctx?: AudioContext
  private output?: GainNode
  private motor?: GainNode
  private motorLevel = 0
  private lastFire = -1
  private lastGraze = -1
  private pitch = 0

  start(volume: number, music: number) {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      this.output = ctx.createGain()
      this.output.connect(ctx.destination)
      this.motor = ctx.createGain()
      this.motor.gain.value = 0
      this.motor.connect(this.output)
      for (const hz of [62, 77]) {
        const o = ctx.createOscillator()
        o.type = 'triangle'
        o.frequency.value = hz
        o.connect(this.motor)
        o.start()
      }
    }
    if (!this.score && music) this.score = soundtrack(this.ctx)
    this.score?.level(music)
    this.output!.gain.value = volume
    this.ctx.resume().catch(() => {})
  }
  stop() {
    this.score?.level(0)
    if (this.ctx) this.output!.gain.value = 0
  }
  play(f: Flight) {
    const ctx = this.ctx
    this.score?.mix(f.multiplier >= 3, !!f.boss && !f.cleared)
    if (f.done) this.score?.level(0)
    if (!ctx || !this.output!.gain.value) return
    const t = ctx.currentTime
    const level = f.charge >= 94 || f.done ? 0 : 0.045
    if (level !== this.motorLevel) {
      this.motor!.gain.setTargetAtTime(level, t, 0.03)
      this.motorLevel = level
    }
    const tone = (
      hz: number,
      end: number,
      duration: number,
      volume: number,
      type: OscillatorType = 'sine',
    ) => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(hz, t)
      osc.frequency.exponentialRampToValueAtTime(end, t + duration)
      gain.gain.setValueAtTime(volume, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      osc.connect(gain).connect(this.output!)
      osc.start(t)
      osc.stop(t + duration)
    }
    let exploded = false
    for (const { name } of f.cues) {
      switch (name) {
        case 'fire':
          if (t - this.lastFire > 0.065) {
            this.lastFire = t
            tone(
              (f.plane === 'Atlas' ? 120 : f.plane === 'Needle' ? 740 : 320) +
                75 * f.gunLevel,
              f.burst ? 290 : 110,
              0.085,
              0.055,
              'triangle',
            )
          }
          break
        case 'kill':
          if (!exploded) tone(155, 29, 0.22, 0.16, 'triangle')
          exploded = true
          break
        case 'rescue':
          tone(520, 1560, 0.52, 0.13, 'triangle')
          tone(780, 2340, 0.55, 0.07)
          break
        case 'flagship':
          tone(73, 146, 1.7, 0.08, 'sawtooth')
          tone(110, 220, 1.7, 0.1, 'triangle')
          break
        case 'rupture':
          tone(205, 22, 1.1, 0.26, 'sawtooth')
          break
        case 'beacon':
          tone(430, 1720, 1, 0.15)
          break
        case 'alert':
          tone(520, 390, 0.55, 0.095, 'triangle')
          break
        case 'block':
          tone(1100, 170, 0.32, 0.12)
          break
        case 'supply':
          tone(330, 1320, 0.3, 0.14, 'triangle')
          break
        case 'chip':
          tone(660, 1050, 0.17, 0.12)
          break
        case 'power':
          tone(440, 1760, 0.38, 0.17, 'triangle')
          break
        case 'bomb':
          tone(175, 23, 0.85, 0.28, 'sawtooth')
          break
        case 'hit':
          tone(270, 44, 0.35, 0.18, 'square')
          break
        case 'lock':
          tone(880, 660, 0.21, 0.11)
          break
        case 'snipe':
          tone(1150, 98, 0.38, 0.095, 'sawtooth')
          break
        case 'graze':
          this.pitch = t - this.lastGraze < 1 ? Math.min(7, this.pitch + 1) : 0
          this.lastGraze = t
          tone(850 + this.pitch * 110, 1900, 0.13, 0.15)
          break
        case 'burst':
          tone(80, 1580, 0.6, 0.19, 'sawtooth')
          break
      }
    }
    if (f.done) tone(330, f.hull ? 1320 : 55, 0.8, 0.18, 'triangle')
  }
}
