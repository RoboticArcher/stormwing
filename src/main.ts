import Phaser from 'phaser'
import { Flight, clamp } from './flight'
import { paintAtolls } from './terrain'
import { readControls, saveControls } from './preferences'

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
let sim = new Flight()
let mode: 'title' | 'flying' | 'paused' | 'countdown' = 'title'
let countdown = 0
let contact: { id: number; x: number; y: number; time: number } | undefined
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
  }).catch(() => console.warn('Storage unavailable'))
}

function release() {
  contact = undefined
  pad.classList.remove('active')
}
function pause() {
  if (mode === 'title') return
  release()
  mode = 'paused'
  overlay.hidden = false
  element('status').textContent = 'Paused'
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

launch.onclick = () => {
  sim = new Flight()
  mode = 'flying'
  title.hidden = true
  overlay.hidden = true
  flight.hidden = false
  element('hint').textContent = 'Drag to steer'
  navigator.storage?.persist?.().catch(() => {})
}
element('home').onclick = () => {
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
pad.onpointerdown = (e) => {
  if (e.pointerType !== 'touch' || contact || mode === 'title') return
  pad.setPointerCapture(e.pointerId)
  contact = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp }
  pad.classList.add('active')
  feedback(e.offsetX, e.offsetY)
  if (mode === 'paused') {
    mode = 'countdown'
    countdown = 3000
    element('status').textContent = '3'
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
  contact = { id: e.pointerId, x, y, time: e.timeStamp }
  const towardField = landscape.matches
    ? hand.value === 'right'
      ? e.clientX < rect.left
      : e.clientX > rect.right
    : e.clientY < rect.top
  if (towardField) pause()
}
pad.onpointerup = (e) => {
  if (contact?.id === e.pointerId) release()
}
pad.onpointercancel = pad.onlostpointercapture = (e) => {
  if (contact?.id === e.pointerId) pause()
}
document.oncontextmenu = () => false

class Sky extends Phaser.Scene {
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
      this.add.image(0, 0, 'tracer').setScale(0.5).setVisible(false),
    )
    this.flash = [-1, 1].map(() => this.add.circle(0, 0, 4, 0xffef91))
    this.plane = this.add.image(0, 0, 'kestrel').setDisplaySize(48, 48)
    this.core = this.add.circle(0, 0, 4, 0xffffff).setStrokeStyle(1.5, 0x07182e)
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
        element('hint').textContent = 'Drag to steer'
      }
    }
    if (mode !== 'flying') return
    sim.advance(delta)
    const { x, y, tick, shots } = sim
    const reduced = still()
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
      if (s.active) sprite.setPosition(s.x, s.y)
    }
    for (let i = 0; i < 2; i++)
      this.flash[i]
        .setVisible(!reduced && (tick - 1) % 9 < 2)
        .setPosition(x + 22 * i - 11, y - 13)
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
