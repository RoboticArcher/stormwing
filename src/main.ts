import { CombatView } from './combat'
import { Engine } from './sound'
import Phaser from 'phaser'
import { Flight, clamp, DURATION, CORE } from './flight'
import { paintAtolls } from './terrain'
import { readControls, saveControls, recordScore } from './preferences'

const element = (id: string) => document.getElementById(id)!
const title = element('title')
const flight = element('flight')
const field = element('field')
const pad = element('pad')
const overlay = element('overlay')
const launch = element('launch') as HTMLButtonElement
const prefs = element('prefs') as HTMLDialogElement
const hand = element('hand') as HTMLSelectElement
const gain = element('gain') as HTMLSelectElement
const reduce = element('reduce') as HTMLInputElement
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const trigger = element('trigger') as HTMLSelectElement
const volume = element('volume') as HTMLInputElement
const bomb = element('bomb') as HTMLButtonElement
const sound = new Engine()
const hint = () =>
  trigger.value === 'button'
    ? 'Drag to steer'
    : 'Drag to steer\nTap for Thunderclap'
const show = (id: string, value: string) => {
  const el = element(id)
  if (el.textContent !== value) el.textContent = value
}
function instruments() {
  const seconds = Math.ceil((DURATION - sim.tick) / 60)
  show('score', String(sim.score).padStart(6, '0'))
  show('chain', '×' + sim.multiplier + ' · ' + sim.chain)
  show(
    'clock',
    seconds === 60 ? '1:00' : '0:' + String(seconds).padStart(2, '0'),
  )
  show('hull', '♥'.repeat(sim.hull) + '♡'.repeat(3 - sim.hull))
  show('bombs', '◆ ' + sim.bombs)
  show('level', 'POW Lv' + sim.gunLevel)
  show('coil', sim.burst ? 'Burst!' : 'Lightning')
  for (const [id, value] of [
    ['power', sim.power],
    ['charge', sim.burst ? sim.burst / 2.4 : sim.charge],
  ] as const) {
    const meter = element(id) as HTMLMeterElement
    if (meter.value !== value) meter.value = value
  }
  if (bomb.disabled !== !sim.bombs) bomb.disabled = !sim.bombs
}
let sim = new Flight()
let mode: 'title' | 'flying' | 'paused' | 'countdown' | 'results' = 'title'
let countdown = 0
let contact:
  | {
      id: number
      x: number
      y: number
      time: number
      start: number
      travel: number
      tap: boolean
    }
  | undefined
const still = () => reduce.checked || motion.matches

function applyControls() {
  document.body.classList.toggle('left', hand.value === 'left')
  document.body.classList.toggle('still', still())
}

readControls()
  .then((value) => {
    if (!value) return
    hand.value = value.hand
    gain.value = String(value.gain)
    reduce.checked = value.reduce
    trigger.value = value.button ? 'button' : 'tap'
    volume.value = String(value.volume ?? 60)
    applyControls()
  })
  .catch(() => console.warn('Using session controls'))
motion.addEventListener('change', applyControls)
element('controls').onclick = () => prefs.showModal()
prefs.onclose = () => {
  applyControls()
  saveControls({
    hand: hand.value === 'left' ? 'left' : 'right',
    gain: +gain.value,
    reduce: reduce.checked,
    button: trigger.value === 'button',
    volume: +volume.value,
  }).catch(() => console.warn('Storage unavailable'))
}

function release() {
  contact = undefined
  pad.classList.remove('active')
}
function pause() {
  if (mode === 'title' || mode === 'results') return
  sound.stop()
  release()
  mode = 'paused'
  overlay.hidden = false
  element('status').textContent = 'Paused'
  element('brief').hidden = false
  element('home').hidden = false
  element('hint').textContent = 'Touch to resume'
}
element('pause').onclick = pause
window.addEventListener('blur', pause)
window.addEventListener('pagehide', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
const landscape = matchMedia('(orientation: landscape)')
landscape.addEventListener('change', pause)
window.addEventListener('orientationchange', pause)

function finish() {
  release()
  mode = 'results'
  overlay.hidden = false
  element('home').hidden = false
  element('brief').hidden = true
  element('results').hidden = false
  show('status', sim.hull ? 'Flight complete' : 'Plane down')
  show('total', sim.score.toLocaleString('en-US'))
  show('best', 'Saving best…')
  show(
    'recap',
    sim.kills +
      ' kills · ' +
      sim.grazes +
      ' grazes\nBest chain ' +
      sim.bestChain +
      ' · Peak Lv' +
      sim.peakLevel +
      '\n' +
      (sim.hull
        ? 'Hull remaining ' + sim.hull + '/3'
        : 'Final hit · ' + sim.lastHit),
  )
  show('hint', 'Flight ended')
  const run = sim
  recordScore(run.score)
    .then((best) => {
      if (run === sim)
        show('best', 'Personal best · ' + best.toLocaleString('en-US'))
    })
    .catch(() => show('best', 'Storage unavailable'))
}
launch.onclick = element('retry').onclick = () => {
  sound.start(+volume.value / 100)
  element('results').hidden = true
  bomb.hidden = trigger.value !== 'button'
  sim = new Flight()
  mode = 'flying'
  instruments()
  title.hidden = true
  overlay.hidden = true
  flight.hidden = false
  element('hint').textContent = hint()
  navigator.storage?.persist?.().catch(() => {})
}
element('home').onclick = () => {
  sound.stop()
  mode = 'title'
  flight.hidden = true
  title.hidden = false
  activateUpdate()
}

function feedback(x: number, y: number) {
  const ring = pad.querySelector('i')!
  ring.style.left = x + 'px'
  ring.style.top = y + 'px'
}
bomb.onpointerdown = (e) => {
  e.stopPropagation()
  if (mode === 'flying' && e.pointerType === 'touch') sim.thunderclap()
}
pad.onpointerdown = (e) => {
  if (
    e.pointerType !== 'touch' ||
    contact ||
    mode === 'title' ||
    mode === 'results'
  )
    return
  pad.setPointerCapture(e.pointerId)
  contact = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    time: e.timeStamp,
    start: e.timeStamp,
    travel: 0,
    tap: mode === 'flying',
  }
  pad.classList.add('active')
  feedback(e.offsetX, e.offsetY)
  if (mode === 'paused') {
    sound.start(+volume.value / 100)
    mode = 'countdown'
    countdown = 3000
    element('status').textContent = '3'
    element('brief').hidden = true
    element('home').hidden = true
  }
}
pad.onpointermove = (e) => {
  if (contact?.id !== e.pointerId) return
  const rect = pad.getBoundingClientRect()
  const x = clamp(e.clientX, rect.left, rect.right)
  const y = clamp(e.clientY, rect.top, rect.bottom)
  const scale = field.getBoundingClientRect().width / 360
  if (mode === 'flying') {
    sim.drag(
      (x - contact.x) / scale,
      (y - contact.y) / scale,
      e.timeStamp - contact.time,
      +gain.value,
    )
  }
  feedback(x - rect.left, y - rect.top)
  contact.travel += Math.hypot(e.clientX - contact.x, e.clientY - contact.y)
  contact.x = x
  contact.y = y
  contact.time = e.timeStamp
  const towardField = landscape.matches
    ? hand.value === 'right'
      ? e.clientX < rect.left
      : e.clientX > rect.right
    : e.clientY < rect.top
  if (towardField) pause()
}
pad.onpointerup = (e) => {
  if (contact?.id !== e.pointerId) return
  if (
    mode === 'flying' &&
    contact.tap &&
    trigger.value === 'tap' &&
    e.timeStamp - contact.start < 160 &&
    contact.travel + Math.hypot(e.clientX - contact.x, e.clientY - contact.y) <
      6
  )
    sim.thunderclap()
  release()
}
pad.onpointercancel = pad.onlostpointercapture = (e) => {
  if (contact?.id === e.pointerId) pause()
}
document.oncontextmenu = () => false

class Sky extends Phaser.Scene {
  private combat!: CombatView
  private plane!: Phaser.GameObjects.Image
  private core!: Phaser.GameObjects.Arc
  private shadow!: Phaser.GameObjects.Image
  private sea!: Phaser.GameObjects.TileSprite
  private bullets: Phaser.GameObjects.Image[] = []
  private flash: Phaser.GameObjects.Arc[] = []
  private previousX = 180

  preload() {
    this.load.svg('kestrel', '/kestrel.svg')
  }

  create() {
    this.cameras.main.setZoom(2).centerOn(180, 240)
    const chart = this.textures.createCanvas('chart', 720, 1920)!
    paintAtolls(chart.context)
    chart.refresh()
    this.sea = this.add.tileSprite(180, 240, 720, 960, 'chart').setScale(0.5)
    this.combat = new CombatView(this)
    this.shadow = this.add
      .image(0, 0, 'kestrel')
      .setDisplaySize(44, 44)
      .setTintFill(0x00243a)
      .setAlpha(0.35)
    const tracer = this.textures.createCanvas('tracer', 12, 40)!
    const pen = tracer.context
    for (const [x, y, w, h, color] of [
      [0, 0, 12, 40, '#043753'],
      [2, 2, 8, 35, '#14faff'],
      [4, 3, 4, 24, '#b8ffff'],
    ] as const) {
      pen.fillStyle = color
      pen.fillRect(x, y, w, h)
    }
    tracer.refresh()
    this.bullets = sim.shots.map(() =>
      this.add
        .image(0, 0, 'tracer')
        .setDepth(2)
        .setScale(0.5)
        .setVisible(false),
    )
    this.flash = [-1, 1].map(() =>
      this.add.circle(0, 0, 4, 0xffef91).setDepth(6),
    )
    this.plane = this.add
      .image(0, 0, 'kestrel')
      .setDisplaySize(48, 48)
      .setDepth(6)
    this.core = this.add
      .circle(0, 0, CORE, 0xffffff)
      .setDepth(9)
      .setStrokeStyle(1.5, 0x07182e)
    launch.textContent = 'Launch'
    launch.disabled = false
  }

  update(_time: number, delta: number) {
    if (mode === 'countdown') {
      countdown -= delta
      element('status').textContent = String(Math.ceil(countdown / 1000))
      if (countdown <= 0) {
        mode = 'flying'
        overlay.hidden = true
        element('hint').textContent = hint()
      }
    }
    if (mode !== 'flying') return
    sim.advance(delta)
    const { x, y, tick, shots } = sim
    const reduced = still()
    instruments()
    this.combat.draw(sim, reduced)
    sound.play(sim)
    sim.cues.length = 0
    if (!reduced) this.sea.tilePositionY = -((tick * 1.5) % 1920)
    const bank = reduced ? 0 : clamp((x - this.previousX) * 1.2, -12, 12)
    this.previousX = x
    this.plane.setPosition(x, y).setAngle(bank)
    this.shadow.setPosition(x + 9, y + 14).setAngle(bank)
    this.core.setPosition(x, y)
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i]
      const sprite = this.bullets[i]
      if (s.active !== sprite.visible) sprite.setVisible(s.active)
      if (s.active)
        sprite
          .setPosition(s.x, s.y)
          .setDisplaySize(s.r * 2.3, s.pierce ? 24 : 17)
          .setRotation(Math.atan2(s.vx, 8))
          .setAlpha(s.pierce ? 1 : 0.86)
    }
    for (let i = 0; i < 2; i++)
      this.flash[i]
        .setVisible(!reduced && tick - sim.lastShot <= 2)
        .setPosition(x + 22 * i - 11, y - 13)
    if (sim.done) finish()
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: field,
  width: 720,
  height: 960,
  scene: Sky,
  audio: { noAudio: true },
  input: { mouse: false, touch: false, keyboard: false },
  banner: false,
  backgroundColor: '#196a91',
})

let registration: ServiceWorkerRegistration | undefined
function activateUpdate() {
  if (mode === 'title') registration?.waiting?.postMessage('activate')
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const controlled = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled && mode === 'title') location.reload()
  })
  navigator.serviceWorker
    .register('/sw.js')
    .then((reg) => {
      registration = reg
      activateUpdate()
      reg.onupdatefound = () =>
        reg.installing?.addEventListener('statechange', activateUpdate)
    })
    .catch(() => console.warn('Offline cache unavailable'))
}
