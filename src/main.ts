import { setupDispatch } from './dispatch'
import { splitTime } from './daily'
import { Storm } from './storm'
import { Aurora } from './aurora'
import { alternates, milestones, outfit } from './mastery'
import { setupHangar } from './hangar'
import { stock, loadout, pilot } from './workshop'
import { Canyon } from './canyon'
import { cardFace, paths } from './cards'
import { weapons, type Weapon, planes, type Plane } from './lab'
import { stormLegs, routes, canyonLegs, polarLegs } from './campaign'
import {
  aceOpen,
  seenPhases,
  trophies,
  medals,
  page,
  unlocked,
  freshLog,
  available,
  bestKey,
} from './records'
import { legs } from './atolls'
import { CombatView } from './combat'
import { Engine } from './sound'
import Phaser from 'phaser'
import { type Practice, Flight, clamp, DURATION, CORE } from './flight'
import { Atolls } from './terrain'
import {
  editProfile,
  readControls,
  saveControls,
  readSave,
  type Controls,
  FlightRecord,
} from './preferences'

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
const contrast = element('contrast') as HTMLInputElement
const music = element('music') as HTMLInputElement
const volume = element('volume') as HTMLInputElement
const bomb = element('bomb') as HTMLButtonElement
const difficulty = element('difficulty') as HTMLSelectElement
const auto = element('auto') as HTMLInputElement
const sound = new Engine()
const toast = element('toast')
const pips = Array.from(element('pips').children)
const seen = new Set<string>()
let toastEnd = 0
let noticeEnd = 0
function teach() {
  if (sim.noticeUntil > noticeEnd) {
    noticeEnd = sim.noticeUntil
    toastEnd = noticeEnd
    show('toast', sim.notice)
  }
  if (!sim.range && sim.tick >= toastEnd) {
    for (const lesson of sim.lessons) {
      sim.lessons.delete(lesson)
      const key = (sim.practice ? 'practice:' : 'stormwing:lesson:v1:') + lesson
      if (!seen.has(key)) {
        seen.add(key)
        try {
          if (!sim.practice) {
            if (localStorage.getItem(key)) continue
            localStorage.setItem(key, '1')
          }
        } catch {
          /* Session-only hints if storage is unavailable. */
        }
        toastEnd = sim.tick + 120
        show('toast', lesson)
        break
      }
    }
  }
  const hide = sim.tick >= toastEnd
  if (toast.hidden !== hide) toast.hidden = hide
}
const show = (id: string, value: string) => {
  const el = element(id)
  if (el.textContent !== value) el.textContent = value
}
function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function instruments() {
  teach()
  show('score', String(sim.score).padStart(6, '0'))
  show('chain', 'Chain ×' + sim.multiplier)
  show('hull', '♥'.repeat(sim.hull))
  const hull = element('hull')
  hull.classList.toggle('six', sim.maxHull === 6)
  const lost = '♥'.repeat(sim.maxHull - sim.hull)
  if (hull.dataset.lost !== lost) hull.dataset.lost = lost
  show('bombs', String(sim.bombs))
  show('level', 'Gun Lv' + sim.gunLevel)
  for (let i = 0; i < pips.length; i++) {
    const state =
      i < sim.gunLevel
        ? 'lit'
        : i === sim.gunLevel && sim.power % 2
          ? 'half'
          : ''
    if (pips[i].className !== state) pips[i].className = state
  }
  if (bomb.disabled !== !sim.bombs) bomb.disabled = !sim.bombs
}
let sim = new Flight()
let record = new FlightRecord()
let receipt:
  Promise<Awaited<ReturnType<FlightRecord['save']>> | undefined> | undefined
function settle() {
  return (receipt ??= record.save(sim, true).catch(() => undefined))
}
function saveWarning() {
  sim.lessons.add('Save interrupted · Check storage')
}
function checkpoint() {
  record.save(sim).catch(saveWarning)
}
let savedPhase = 0,
  banked = 0
function bankProgress() {
  if (sim.isolated) return
  if (sim.cleared) {
    settle()
    return
  }
  const stop = Math.min(8, Math.floor(sim.tick / 1800))
  const phase = sim.boss ? (sim.boss.exposed ? 2 : 1) : 0
  if (stop !== banked || phase !== savedPhase || mode === 'paused') {
    if (stop === 2 && banked < stop)
      sim.lessons.add('Each sector earns a mastery mark')
    if (stop === 2 && banked < stop)
      sim.lessons.add('Sectors earn scrap for the workshop')
    savedPhase = phase
    banked = stop
    checkpoint()
  }
}
let mode:
  'title' | 'draft' | 'ready' | 'flying' | 'paused' | 'countdown' | 'results' =
  'title'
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

let equipped: Plane = 'Kestrel'
let preview: Plane = 'Kestrel'
let log = { ...freshLog(), ...stock() }
let route = 1
const bay = element('bay') as HTMLDialogElement
const chart = element('chart') as HTMLDialogElement
const equip = element('equip') as HTMLButtonElement
const descriptions = {
  Kestrel: 'Lightning adds piercing crossfire.',
  Manta: 'Fly close. Lightning focuses the fan.',
  Needle: 'Lightning repeats your last rail shot.',
  Atlas: 'Lightning adds two escort planes.',
}
function mastery(plane: Plane) {
  const m = log.mastery?.[plane]
  const { rank, alternate, gold } = outfit(m)
  const [name, trade] = alternates[plane]
  show('rank', plane + ' · Rank ' + rank)
  show('marks', (m?.marks ?? 0) + ' marks · +1 per sector · +2 per clear')
  const img = element('portrait') as HTMLImageElement
  img.src = '/' + plane.toLowerCase() + '.svg'
  img.classList.toggle('gilded', gold)
  element('milestones').replaceChildren(
    ...milestones.map((n, i) => {
      const node = document.createElement('span')
      node.classList.toggle('earned', rank > i)
      node.innerHTML =
        '<b>' +
        (rank > i ? '✓ ' : '') +
        n +
        '</b>' +
        ['Decal', 'Gun', 'Trail', 'Trial', 'Gold'][i]
      return node
    }),
  )
  show('trade', name + ' · ' + trade)
  show(
    'gun',
    rank < 2
      ? 'Unlock at 12 marks'
      : alternate
        ? 'Switch to standard gun'
        : 'Equip ' + name,
  )
  const gun = element('gun') as HTMLButtonElement
  gun.disabled = rank < 2
  gun.onclick = () => changeMastery(plane, 'alternate', !alternate)
  show('finish', gold ? 'Use original colors' : 'Use gold finish')
  element('finish').hidden = rank < 5
  element('finish').onclick = () => changeMastery(plane, 'classic', gold)
  show(
    'challenge',
    rank < 4
      ? 'At 40 marks, unlock the flight trial.'
      : m?.challenge
        ? '★ Flight trial complete'
        : 'Trial · Clear with ' + name + ' and no bombs.',
  )
}
async function changeMastery(
  plane: Plane,
  key: 'alternate' | 'classic',
  value: boolean,
) {
  try {
    log = await editProfile((p) => {
      p.mastery![plane]![key] = value
    })
    renderTitle()
    show('saveError', '')
  } catch {
    show('saveError', 'Could not save changes. Try again.')
  }
}
function inspect(plane: Plane) {
  mastery(plane)
  preview = plane
  const locked = !available(log, plane)
  for (const p of planes) {
    const card = element(p.toLowerCase())
    card.setAttribute('aria-pressed', String(p === plane))
    card.classList.toggle('locked', !available(log, p))
    card
      .querySelector('img')!
      .classList.toggle('gilded', outfit(log.mastery?.[p]).gold)
    const gunLabel = card.querySelector('small')!
    gunLabel.dataset.standard ??= gunLabel.textContent ?? ''
    gunLabel.textContent = outfit(log.mastery?.[p]).alternate
      ? alternates[p][0]
      : gunLabel.dataset.standard
    card.title = available(log, p) ? p : p + ' · Range only'
  }
  show(
    'access',
    !locked
      ? descriptions[plane]
      : plane === 'Manta'
        ? 'Clear Sunlit Atolls to equip Manta.'
        : plane === 'Atlas'
          ? 'Clear route 6 to equip Atlas.'
          : 'Rescue pilots to equip Needle · ' + log.pilots + '/6',
  )
  show('equip', locked ? 'Back' : 'Equip ' + plane)
}
const displayHangar = setupHangar(
  () => ({
    game: 'Stormwing',
    version: 3,
    log,
    controls: settings(),
    plane: equipped,
    route,
  }),
  (p) => {
    log = p
  },
)
const openDaily = setupDispatch(
  () => log,
  (day) => start({ day }),
)
const select = (id: string) => element(id) as HTMLSelectElement
const encounter = select('encounter')
const level = select('power')
for (let n = 1; n <= 5; n++) level.add(new Option('Lv' + n, String(n)))
const aux = [select('aux1'), select('aux2')]
for (const slot of aux) {
  slot.add(new Option('None', ''))
  for (const w of weapons) slot.add(new Option(w + ' ★', w))
  slot.onchange = () => {
    const other = aux.find((s) => s !== slot)!
    if (slot.value === other.value) other.value = ''
  }
}
function logPanel() {
  element('trophies').innerHTML = trophies(log)
    .map(
      ({ name, goal, value, total }, i) =>
        '<div class="' +
        (value >= total ? 'won' : '') +
        '"><i>' +
        ['ϟ', '✦', '♜', '✈'][i] +
        '</i><div><strong>' +
        name +
        '</strong><small>' +
        goal +
        ' · ' +
        Math.min(value, total) +
        '/' +
        total +
        '</small></div></div>',
    )
    .join('')
  const old = encounter.value
  encounter.replaceChildren()
  routes.forEach(({ boss }, i) => {
    for (let p = 1; p <= seenPhases(log, i + 1); p++)
      encounter.add(
        new Option(
          boss + ((i + 1) % 3 ? '' : ' · ' + p),
          String((i + 1) * 10 + p),
        ),
      )
  })
  const preferred = old || String(route * 10 + 1)
  if (Array.from(encounter.options).some((o) => o.value === preferred))
    encounter.value = preferred
  element('drill').hidden = !encounter.length
  show(
    'practiceHint',
    encounter.length
      ? equipped + ' · Evolved sidearms · No rewards or records'
      : 'Reach a boss to practice its attacks here.',
  )
}
function hangar() {
  logPanel()
  displayHangar(log)
  inspect(preview)
  bay.showModal()
}
element('hangar').onclick = () => {
  preview = equipped
  hangar()
}
for (const p of planes) element(p.toLowerCase()).onclick = () => inspect(p)
equip.onclick = () => {
  if (available(log, preview)) {
    equipped = preview
    try {
      localStorage.setItem('stormwing:plane:v1', equipped)
    } catch {}
    renderTitle()
  }
  bay.close()
}
const selectedMode = () =>
  difficulty.value === 'Ace' && aceOpen(log, route)
    ? 'Ace'
    : difficulty.value === 'Cadet'
      ? 'Cadet'
      : 'Standard'
const canFly = (id: number) => id === 1 || unlocked(log, id - 1)
function map() {
  const points = [
    [49, 40],
    [150, 40],
    [251, 40],
    [251, 141],
    [150, 141],
    [49, 141],
    [49, 242],
    [150, 242],
    [251, 242],
    [251, 343],
    [150, 343],
    [49, 343],
  ]
  const ports = element('ports')
  ports.replaceChildren()
  let lines = '',
    lit = 0
  routes.forEach(({ name, boss }, i) => {
    const id = i + 1
    const [x, y] = points[i]
    const clear = unlocked(log, id)
    const open = canFly(id)
    if (clear) lit++
    if (i)
      lines +=
        '<path d="M' +
        points[i - 1].join(' ') +
        ' L' +
        x +
        ' ' +
        y +
        '" stroke="' +
        (open ? '#ffdf75' : '#bfdceb') +
        '" ' +
        (open ? '' : 'stroke-dasharray="4 4"') +
        '/>'
    const port = document.createElement('button')
    port.disabled = !open
    port.dataset.route = String(id)
    port.classList.toggle('lit', clear)
    port.setAttribute('aria-pressed', String(route === id))
    const medals = page(log, id)[selectedMode()].medals.length
    port.innerHTML =
      '<i>' +
      id +
      '</i>' +
      name +
      '<small>' +
      (!open ? 'Beat route ' + i : clear ? 'Lit · ' + medals + '/3 ★' : boss) +
      '</small>'
    port.onclick = () => {
      route = id
      try {
        localStorage.setItem('stormwing:route:v1', String(route))
      } catch {}
      renderTitle()
      chart.close()
    }
    ports.append(port)
  })
  element('links').innerHTML = lines
  show('lit', lit + '/' + routes.length + ' lit')
  if (!chart.open) chart.showModal()
}
element('map').onclick = map
element('closeChart').onclick = () => chart.close()
function renderTitle() {
  const ace = element('ace') as HTMLOptionElement
  ace.disabled = !aceOpen(log, route)
  ace.textContent = ace.disabled ? 'Ace · Clear Standard first' : 'Ace'
  ace.value = 'Ace'
  difficulty.value = selectedMode()
  show(
    'destination',
    String(route).padStart(2, '0') + ' · ' + routes[route - 1].name,
  )
  show('hangar', 'Hangar · ' + equipped)
  const hero = document.querySelector<HTMLImageElement>('.hero img')!
  hero.src =
    equipped === 'Kestrel'
      ? '/kestrel-poster.svg'
      : '/' + equipped.toLowerCase() + '.svg'
  hero.classList.toggle('gilded', outfit(log.mastery?.[equipped]).gold)
  hero.alt = equipped + ' courier plane'
  const stats = page(log, route)[selectedMode()]
  const best = stats[bestKey(equipped)]
  show(
    'routeBest',
    best
      ? 'Best ' +
          best.toLocaleString('en-US') +
          ' · ' +
          stats.medals.length +
          '/3'
      : '',
  )
  if (bay.open) inspect(preview)
  if (chart.open) map()
}
let pendingRun: Awaited<ReturnType<typeof readSave>>['run']
function routeInfo(boot = false) {
  return readSave()
    .then((value) => {
      log = value.log
      if (boot) pendingRun = value.run
      try {
        const saved = localStorage.getItem('stormwing:plane:v1') as Plane
        if (planes.includes(saved) && available(log, saved)) equipped = saved
        const id = Number(localStorage.getItem('stormwing:route:v1'))
        if (routes[id - 1] && canFly(id)) route = id
      } catch {}
      renderTitle()
    })
    .catch(() => show('routeBest', 'Storage unavailable'))
}
const loaded = readControls()
  .then((value) => {
    if (!value) return
    if (mode === 'title') difficulty.value = value.difficulty ?? 'Standard'
    auto.checked = value.autoBomb ?? true
    hand.value = value.hand
    gain.value = String(value.gain)
    reduce.checked = value.reduce
    contrast.checked = value.contrast ?? false
    music.value = String(value.music ?? 45)
    trigger.value = value.button ? 'button' : 'tap'
    volume.value = String(value.volume ?? 60)
    applyControls()
  })
  .catch(() => console.warn('Using session controls'))
  .then(() => routeInfo(true))
motion.addEventListener('change', applyControls)
element('controls').onclick = () => prefs.showModal()
difficulty.onchange = () => {
  renderTitle()
  saveSettings()
}
prefs.onclose = saveSettings
function settings(): Controls {
  return {
    hand: hand.value === 'left' ? 'left' : 'right',
    gain: +gain.value as Controls['gain'],
    reduce: reduce.checked,
    button: trigger.value === 'button',
    music: +music.value,
    contrast: contrast.checked,
    volume: +volume.value,
    autoBomb: auto.checked,
    difficulty: selectedMode(),
  }
}
function saveSettings() {
  applyControls()
  saveControls(settings()).catch(() => console.warn('Storage unavailable'))
}

function release() {
  contact = undefined
  pad.classList.remove('active')
}
let interruptedDraft = false
const draft = element('draft')
const redraw = element('redraw') as HTMLButtonElement
function deal() {
  mode = 'draft'
  sound.stop()
  toast.hidden = true
  const b = sim.build
  show('pick', 'Flight upgrade   /   ' + (b.picks + 1) + ' of 8')
  show(
    'choose',
    contact
      ? 'Lift thumb to choose'
      : b.picks
        ? 'Choose one upgrade'
        : 'Choose a sidearm',
  )
  element('cards').replaceChildren(
    ...b.hand.map((card) => {
      const button = document.createElement('button')
      button.innerHTML = cardFace(b, card)
      button.disabled = !!contact
      button.className = b.conflict(card)
        ? 'warning'
        : b.evolves(card)
          ? 'evolve'
          : ''
      button.onclick = () => {
        if (contact || mode !== 'draft') return
        sim.choose(card)
        checkpoint()
        draft.hidden = true
        mode = 'ready'
        show('hint', 'Touch to fly')
        instruments()
      }
      return button
    }),
  )
  redraw.disabled = !!contact || !b.canRedraw
  show(
    'redraw',
    b.redrawn
      ? 'Redraw used'
      : b.canRedraw
        ? '↻ Free redraw'
        : 'Only legal hand',
  )
  draft.hidden = false
}
redraw.onclick = () => {
  sim.build.deal(sim.hull < sim.maxHull)
  checkpoint()
  deal()
}
function pause() {
  if (mode === 'draft') {
    interruptedDraft = true
    release()
    deal()
    return
  }
  if (mode === 'title' || mode === 'results') return
  show('home', sim.isolated ? 'Back to hangar' : 'Return to title')
  sound.stop()
  release()
  mode = 'paused'
  bankProgress()
  overlay.hidden = false
  element('status').textContent = 'Paused'
  show(
    'mission',
    sim.range
      ? 'Firing range · ' + sim.plane
      : sim.practice
        ? 'Practice · ' + sim.destination.boss
        : sim.daily
          ? 'Daily · ' + sim.daily.day + ' · ' + sim.plane
          : (sim.boss?.name ?? sim.destination.name) + ' · ' + sim.difficulty,
  )
  toast.hidden = true
  const seconds = Math.ceil(((sim.range ? 1800 : DURATION) - sim.tick) / 60)
  show('clock', seconds < 0 ? '+' + clock(-seconds) : clock(seconds))
  show('paths', paths(sim.build))
  show(
    'sector',
    sim.range
      ? 'Range'
      : (sim.boss?.name ??
          (sim.route >= 10
            ? stormLegs
            : sim.route >= 7
              ? polarLegs
              : sim.canyon
                ? canyonLegs
                : legs)[sim.leg]),
  )
  show('rescued', sim.isolated ? 'No rewards' : 'Pilots ' + sim.rescued + '/3')
  show(
    'bombHelp',
    trigger.value === 'button'
      ? 'Tap Bomb to clear bullets.'
      : 'Tap the pad to clear bullets.',
  )
  show(
    'tactics',
    sim.range
      ? 'Targets do not fire back.'
      : sim.boss
        ? [
            'Break a side gun to silence it.',
            'Weave through the fan.',
            'Break a side gun. Hit the exposed core.',
            'Bait the cannon, then dodge.',
            'Shoot the glowing couplings.',
            'Dodge the cannon. Hit glowing couplings.',
            'Shoot the unshielded engine.',
            'Move with the turning fan.',
            'Follow the unlit engine. Hit the exposed core.',
            'Stay outside the dotted sweep.',
            'Break both gold generators.',
            'Break the generators, then hit the eye.',
          ][sim.route - 1]
        : 'Dodge red lines. Hold in SOS rings to rescue.',
  )
  show(
    'rules',
    sim.range
      ? 'Swarm · Armor · Boss'
      : sim.difficulty === 'Cadet'
        ? sim.maxHull +
          ' hull · 25% slower rounds · Auto bombs ' +
          (sim.autoBomb ? 'on' : 'off')
        : sim.maxHull + ' hull · Chain kills within 2.5 seconds',
  )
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
  toast.hidden = true
  overlay.hidden = false
  element('home').hidden = false
  show('home', sim.daily ? 'Daily records' : 'Hangar')
  element('brief').hidden = true
  element('results').hidden = false
  const fmt = (n: number) => n.toLocaleString('en-US')
  show(
    'status',
    sim.cleared
      ? sim.route === 12
        ? 'Storm cleared'
        : 'Beacon lit'
      : 'Plane down',
  )
  show('total', fmt(sim.score))
  show('best', 'Saving best…')
  show('goal', '')
  show('award', '')
  show(
    'summaryMode',
    sim.daily
      ? 'Daily · ' + sim.daily.day + ' · ' + sim.plane
      : sim.destination.name + ' · ' + sim.plane + ' · ' + sim.difficulty,
  )
  const d = sim.dodge
  show(
    'dodge',
    d
      ? 'Best dodge · ' +
          d.source +
          ' at ' +
          clock(Math.floor(d.tick / 60)) +
          ' · ' +
          (d.gap < 0.1 ? '<0.1' : d.gap.toFixed(1)) +
          ' px'
      : 'Best dodge · No grazes',
  )
  show(
    'recap',
    sim.kills +
      ' kills · ' +
      sim.grazes +
      ' grazes · Chain ' +
      sim.bestChain +
      ' · Lv' +
      sim.peakLevel +
      ' peak\n' +
      sim.rescued +
      '/3 rescued · ' +
      (sim.cleared
        ? 'Hull ' + sim.hull + '/' + sim.maxHull
        : 'Final hit · ' + sim.lastHit),
  )
  const badges = element('medals').children
  medals.forEach((m, i) => {
    badges[i].classList.toggle('earned', sim.medals.includes(m))
    badges[i].classList.remove('first')
  })
  show('hint', 'Flight ended')
  show('near', '')
  element('medals').hidden = !!sim.practice
  if (sim.practice) {
    show(
      'status',
      sim.phaseComplete || sim.cleared ? 'Phase clear' : 'Plane down',
    )
    show('summaryMode', sim.destination.boss + ' · Phase ' + sim.practice.phase)
    show('best', 'Practice · No rewards or records')
    show('goal', 'Retry this phase with the same gear')
    show(
      'recap',
      sim.lastHit ? 'Last hit · ' + sim.lastHit : sim.grazes + ' grazes',
    )
    return
  }
  const run = sim
  settle().then((result) => {
    if (run !== sim) return
    if (!result) {
      show('best', 'Storage unavailable · Unsaved')
      return
    }
    const { previous, best, first, exp, scrap, goal } = result
    const levelUp = pilot(result.log.exp).level > pilot(log.exp).level
    const newlyOpen = run.cleared && !unlocked(log, run.route)
    const newPlanes = planes.filter(
      (p) => !available(log, p) && available(result.log, p),
    )
    const goals = trophies(result.log)
    const closest = goals
      .filter((g) => g.value < g.total)
      .sort((a, b) => b.value / b.total - a.value / a.total)[0]
    show(
      'near',
      closest
        ? closest.goal + ' · ' + closest.value + '/' + closest.total
        : 'All trophies earned',
    )
    if (run.daily && run.splits.half)
      show(
        'near',
        'Boss at 50% · ' +
          splitTime(run.splits.half) +
          '   Finish · ' +
          splitTime(run.splits.finish),
      )
    log = result.log
    const delta = run.score - previous
    show(
      'best',
      (run.daily ? 'Daily best ' : 'Personal best ') +
        fmt(best) +
        (delta > 0
          ? previous
            ? ' · +' + fmt(delta)
            : ' · New!'
          : delta < 0
            ? ' · −' + fmt(-delta)
            : ' · Tied'),
    )
    if (mode === 'title') renderTitle()
    show(
      'award',
      '+' +
        exp +
        ' EXP · +' +
        scrap +
        ' scrap' +
        (levelUp ? ' · Pilot Lv' + pilot(log.exp).level : ''),
    )
    show(
      'goal',
      run.cleared && first.includes('Clear') && run.difficulty === 'Standard'
        ? 'Ace unlocked · Route ' + run.route
        : newPlanes.length
          ? newPlanes.join(' + ') + ' unlocked · Visit Hangar'
          : newlyOpen && run.route < routes.length
            ? 'Route ' + (run.route + 1) + ' open · Visit route map'
            : goal === 'Pilot level 50'
              ? 'Pilot level 50 · Fleet complete'
              : 'Next unlock · ' + goal,
    )
    medals.forEach((m, i) =>
      badges[i].classList.toggle('first', first.includes(m)),
    )
  })
}
launch.onclick = () => start()
element('retry').onclick = () =>
  start({ day: sim.daily?.day, practice: sim.practice, destination: sim.route })
element('practice').onclick = () => {
  const id = Number(encounter.value),
    r = Math.floor(id / 10)
  if (!id || id % 10 > seenPhases(log, r)) return
  bay.close()
  start({
    destination: r,
    practice: {
      phase: id % 10,
      level: +level.value,
      weapons: aux.map((s) => s.value).filter(Boolean) as Weapon[],
    },
  })
}
element('range').onclick = () => {
  bay.close()
  start({ range: true })
}
let paintRestored = false
function recover() {
  const run = pendingRun
  if (!run?.checkpoint) return
  const restored = Flight.restore(run.checkpoint)
  const dialog = element('recovery') as HTMLDialogElement
  show(
    'checkpoint',
    (restored.daily ? 'Daily · ' + restored.daily.day + ' · ' : '') +
      restored.plane +
      ' · Route ' +
      restored.route +
      ' · ' +
      restored.difficulty +
      ' · ' +
      clock(restored.tick / 60),
  )
  dialog.oncancel = (e) => e.preventDefault()
  element('resume').onclick = () => {
    dialog.close()
    if (!restored.daily) {
      equipped = restored.plane
      route = restored.route
      difficulty.value = restored.difficulty
    }
    start({ restored })
    pendingRun = undefined
  }
  element('abandon').onclick = () => {
    new FlightRecord(run)
      .save(restored, false, true)
      .then(() => {
        dialog.close()
        pendingRun = undefined
      })
      .catch(() => show('checkpoint', 'Save changed · Reload to try again'))
  }
  dialog.showModal()
}
function start({
  range = false,
  restored,
  practice,
  destination = route,
  day,
}: {
  range?: boolean
  restored?: Flight
  practice?: Practice
  destination?: number
  day?: string
} = {}) {
  game.resume()
  savedPhase = 0
  interruptedDraft = false
  sound.start(+volume.value / 100, +music.value / 100)
  element('results').hidden = true
  bomb.hidden = trigger.value !== 'button'
  receipt = undefined
  record = new FlightRecord(restored ? pendingRun : undefined)
  banked = restored ? restored.tick / 1800 : 0
  sim =
    restored ??
    (day
      ? Flight.sortie(day)
      : new Flight(
          practice ? 'Standard' : selectedMode(),
          auto.checked,
          range ? preview : equipped,
          crypto.getRandomValues(new Uint32Array(1))[0],
          range,
          range ? 1 : destination,
          loadout(log),
          outfit(log.mastery?.[range ? preview : equipped]),
          practice,
        ))
  if (!sim.isolated && !restored) record.begin().catch(saveWarning)
  mode = 'flying'
  toastEnd = noticeEnd = 0
  toast.hidden = true
  if (!sim.isolated)
    sim.lessons.add(
      trigger.value === 'button'
        ? 'Tap Bomb to clear bullets'
        : 'Tap the pad: bomb',
    )
  instruments()
  title.hidden = true
  overlay.hidden = true
  flight.hidden = false
  element('hint').textContent = 'Drag to steer'
  if (restored) {
    interruptedDraft = true
    paintRestored = true
    if (sim.build.hand.length) deal()
    else pause()
  }
  navigator.storage?.persist?.().catch(() => {})
}
element('home').onclick = home
async function home() {
  if (mode === 'title') return
  const results = mode === 'results'
  release()
  sound.stop()
  mode = 'title'
  paintRestored = false
  // Finish the exit transaction before exposing Launch or activating a
  // waiting shell. An immediate reload must not resurrect the old break.
  flight.inert = true
  if (!sim.isolated) {
    if (results || sim.cleared) await settle()
    else await record.save(sim, false, true).catch(saveWarning)
    await routeInfo()
  }
  flight.hidden = true
  flight.inert = false
  title.hidden = false
  if (sim.isolated) {
    hangar()
    if (sim.practice) element('logTab').click()
  } else if (results) {
    if (sim.daily) openDaily(sim.daily.day)
    else {
      preview = equipped
      hangar()
    }
  }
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
    mode === 'draft' ||
    mode === 'title' ||
    mode === 'results'
  )
    return
  if (mode === 'paused' || mode === 'ready') game.resume()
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
  if (mode === 'ready' && !interruptedDraft) {
    mode = 'flying'
    sound.start(+volume.value / 100, +music.value / 100)
    show('hint', 'Drag to steer')
  }
  if (mode === 'paused' || mode === 'ready') {
    interruptedDraft = false
    overlay.hidden = false
    sound.start(+volume.value / 100, +music.value / 100)
    mode = 'countdown'
    countdown = 3000
    element('status').textContent = '3'
    element('brief').hidden = true
    element('home').hidden = true
  }
}
pad.onpointermove = (e) => {
  if (contact?.id !== e.pointerId || mode === 'draft') return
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
  if (mode === 'draft') deal()
}
pad.onpointercancel = pad.onlostpointercapture = (e) => {
  if (contact?.id === e.pointerId) pause()
}
document.oncontextmenu = () => false

const resolution = Math.min(2, Math.max(1, Math.ceil(window.devicePixelRatio)))
class Sky extends Phaser.Scene {
  private combat!: CombatView
  private escorts!: Phaser.GameObjects.Image[]
  private plane!: Phaser.GameObjects.Image
  private core!: Phaser.GameObjects.Arc
  private shadow!: Phaser.GameObjects.Image
  private storm?: Storm
  private aurora?: Aurora
  private canyon?: Canyon
  private sea!: Atolls
  private bullets: Phaser.GameObjects.Image[] = []
  private flash: Phaser.GameObjects.Image[] = []
  private prop!: Phaser.GameObjects.Image
  private trail!: Phaser.GameObjects.Graphics
  private history = Array.from({ length: 15 }, () => ({
    x: 0,
    y: 0,
    tick: -100,
  }))
  private lastFlight?: Flight
  private previousX = 180

  preload() {
    this.load.svg('needle', '/needle.svg')
    this.load.svg('atlas', '/atlas.svg')
    this.load.svg('manta', '/manta.svg')
    this.load.svg('kestrel', '/kestrel.svg')
  }

  create() {
    this.cameras.main.setZoom(resolution).centerOn(180, 240)
    this.sea = new Atolls(this)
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
    this.prop = this.add.image(0, 0, 'prop').setDepth(6)
    this.trail = this.add.graphics().setDepth(1)
    this.flash = [-1, 1].map(() =>
      this.add.image(0, 0, 'flare').setScale(0.5).setDepth(6),
    )
    this.plane = this.add
      .image(0, 0, 'kestrel')
      .setDisplaySize(48, 48)
      .setDepth(6)
    this.escorts = [-1, 1].map(() =>
      this.add
        .image(0, 0, 'atlas')
        .setDisplaySize(30, 30)
        .setTint(0x86ffff)
        .setDepth(5)
        .setVisible(false),
    )
    this.core = this.add
      .circle(0, 0, CORE, 0xffffff)
      .setDepth(9)
      .setStrokeStyle(1.5, 0x07182e)
    loaded.then(() => {
      launch.textContent = 'Launch'
      launch.disabled = false
      ;(element('daily') as HTMLButtonElement).disabled = false
      ;(element('hangar') as HTMLButtonElement).disabled = false
      recover()
    })
  }

  private livery() {
    const base = sim.plane.toLowerCase()
    const { rank, gold } = sim.outfit
    if (!rank) return base
    const key = base + (gold ? '-gold' : '-star')
    if (this.textures.exists(key)) return key
    const texture = this.textures.createCanvas(key, 200, 200)!
    const c = texture.context
    c.drawImage(
      this.textures.get(base).getSourceImage() as HTMLImageElement,
      0,
      0,
      200,
      200,
    )
    if (gold) {
      const pixels = c.getImageData(0, 0, 200, 200)
      const d = pixels.data
      for (let i = 0; i < d.length; i += 4) {
        const v = 0.35 * d[i] + 0.5 * d[i + 1] + 0.15 * d[i + 2]
        if (v < 50) continue
        d[i] = v * 1.65
        d[i + 1] = v * 1.29 - 23
        d[i + 2] = v > 177 ? (v - 177) * 2.5 + 34 : 22
      }
      c.putImageData(pixels, 0, 0)
    }
    c.translate(56, 101)
    c.fillStyle = '#15294a'
    c.beginPath()
    c.arc(0, 0, 15, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#ffe985'
    c.fill(new Path2D('M0-13L4-4L13-4L6 3L8 12L0 7L-8 12L-6 3L-13-4L-4-4Z'))
    texture.refresh()
    return key
  }
  private contrails(reduced: boolean) {
    const g = this.trail.clear()
    if (this.lastFlight !== sim) {
      this.lastFlight = sim
      const manta = sim.plane !== 'Kestrel'
      this.prop.setVisible(!manta)
      this.plane
        .setTexture(this.livery())
        .setDisplaySize(manta ? 57 : 48, manta ? 57 : 48)
      this.shadow
        .setTexture(sim.plane.toLowerCase())
        .setDisplaySize(manta ? 54 : 44, manta ? 54 : 44)
      this.previousX = sim.x
      for (const p of this.history) p.tick = -100
    }
    if (reduced) return
    const { x, y, tick } = sim
    const head = this.history[tick % this.history.length]
    head.x = x
    head.y = y
    head.tick = tick
    let previous = head
    for (let age = 1; age < this.history.length; age++) {
      const point =
        this.history[(tick + this.history.length - age) % this.history.length]
      if (point.tick !== tick - age || point.tick < 0) continue
      const fade = 1 - age / this.history.length
      g.lineStyle(
        1 + 2 * fade,
        sim.outfit.rank >= 3 ? (age < 6 ? 0x64ffcc : 0xc099ff) : 0xdcffff,
        fade * 0.64,
      )
      for (const side of [-1, 1]) {
        const offset = 19 * side
        g.lineBetween(
          previous.x + offset,
          previous.y + 5 + (tick - previous.tick) * 4,
          point.x + offset,
          point.y + 5 + age * 4,
        )
      }
      previous = point
    }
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
    if (mode !== 'flying' && !paintRestored) {
      // Menus are DOM overlays. Leave the last frame on screen and stop
      // re-rasterizing every layer while waiting for the next touch.
      if (mode !== 'countdown') this.game.pause()
      return
    }
    if (!paintRestored) sim.advance(delta)
    const { x, y, tick, shots } = sim
    const reduced = still()
    instruments()
    this.combat.draw(sim, reduced, contrast.checked)
    sound.play(sim)
    sim.cues.length = 0
    if (sim.route >= 10 && !this.storm) this.storm = new Storm(this)
    this.storm?.draw(tick, sim.route, reduced)
    if (sim.route >= 7 && sim.route < 10 && !this.aurora)
      this.aurora = new Aurora(this)
    this.aurora?.draw(tick, sim.route, reduced)
    if (sim.canyon && !this.canyon) this.canyon = new Canyon(this)
    this.canyon?.draw(tick, sim.route, reduced)
    this.sea.draw(tick, reduced, sim.practice ? 0 : sim.boss?.wreck, sim.route)
    this.contrails(reduced)
    const bank = reduced ? 0 : clamp((x - this.previousX) * 1.2, -12, 12)
    this.previousX = x
    this.plane.setPosition(x, y).setAngle(bank)
    this.shadow.setPosition(x + 9, y + 14).setAngle(bank)
    const roll = (bank * Math.PI) / 180
    this.prop
      .setPosition(x + 18 * Math.sin(roll), y - 18 * Math.cos(roll))
      .setAngle(bank)
      .setScale(
        reduced ? 0.45 : 0.12 + 0.41 * Math.abs(Math.cos(tick * 0.69)),
        0.5,
      )
    this.escorts.forEach((s, i) =>
      s
        .setVisible(sim.plane === 'Atlas' && !!sim.burst)
        .setPosition(sim.escortX(2 * i - 1), y + 12),
    )
    this.core.setPosition(x, y)
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i]
      const sprite = this.bullets[i]
      if (s.active !== sprite.visible) sprite.setVisible(s.active)
      if (s.active) {
        const key =
          s.kind === 'Rockets'
            ? 'seeker'
            : s.kind === 'main' && sim.plane === 'Atlas'
              ? 'shell'
              : s.kind === 'Torpedo'
                ? 'heavy'
                : 'tracer'
        if (sprite.texture.key !== key) sprite.setTexture(key)
        sprite
          .setPosition(s.x, s.y)
          .setDisplaySize(
            s.r * 2.3,
            key === 'shell'
              ? s.r * 3.4
              : s.kind === 'Wing guns' || s.kind === 'fragment'
                ? 10
                : s.pierce
                  ? 24
                  : 17,
          )
          .setRotation(Math.atan2(s.vx, -s.vy))
          .setAlpha(s.pierce ? 1 : 0.86)
      }
    }
    for (let i = 0; i < 2; i++)
      this.flash[i]
        .setVisible(
          !reduced &&
            tick - sim.lastShot <= 2 &&
            (i === 0 || sim.plane === 'Kestrel' || sim.plane === 'Manta'),
        )
        .setPosition(
          x +
            (sim.plane === 'Atlas' || sim.plane === 'Needle'
              ? 0
              : 22 * i - 11) +
            14 * Math.sin(roll),
          y - 15 + (22 * i - 11) * Math.sin(roll),
        )
    if (paintRestored) {
      paintRestored = false
      toast.hidden = true
      return
    }
    if (sim.range)
      show('hint', 'Range · ' + Math.ceil((1800 - tick) / 60) + 's')
    if (sim.done) {
      if (sim.range) home()
      else finish()
    } else {
      bankProgress()
      if (sim.build.hand.length) deal()
    }
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: field,
  width: 360 * resolution,
  height: 480 * resolution,
  scene: Sky,
  audio: { noAudio: true },
  input: { mouse: false, touch: false, keyboard: false },
  banner: false,
  backgroundColor: '#196a91',
})

let registration: ServiceWorkerRegistration | undefined
let updateReady = false
function activateUpdate() {
  if (
    mode !== 'title' ||
    title.hidden ||
    document.querySelector('dialog[open]')
  )
    return
  if (updateReady) location.reload()
  else registration?.waiting?.postMessage('activate')
}
document.addEventListener('close', activateUpdate, true)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let controlled = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) {
      updateReady = true
      activateUpdate()
    }
    controlled = true
  })
  navigator.serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      registration = reg
      activateUpdate()
      reg.onupdatefound = () =>
        reg.installing?.addEventListener('statechange', activateUpdate)
    })
    .then(() => navigator.serviceWorker.ready)
    .then(() => show('cache', 'Ready offline · All twelve routes'))
    .catch(() => show('cache', 'Offline cache unavailable'))
}
