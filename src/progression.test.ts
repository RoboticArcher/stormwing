import { outfit } from './mastery'
import 'fake-indexeddb/auto'
import { beforeEach, it, expect, vi } from 'vitest'
import { Flight, STEP_MS } from './flight'
import { Breakwater } from './breakwater'
import {
  aceOpen,
  page,
  seenPhases,
  trophies,
  freshLog,
  available,
  unlocked,
} from './records'
import { partner, planes, weapons } from './lab'
import {
  stock,
  pilot,
  fit,
  upgrade,
  loadout,
  modules,
  callsigns,
} from './workshop'
import {
  FlightRecord,
  readSave,
  editProfile,
  parseTransfer,
  replaceSave,
  readControls,
} from './preferences'

async function database(fn: (store: IDBObjectStore) => void) {
  await new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('stormwing')
    open.onsuccess = () => {
      const tx = open.result.transaction('snapshots', 'readwrite')
      fn(tx.objectStore('snapshots'))
      tx.oncomplete = () => {
        open.result.close()
        resolve()
      }
      tx.onabort = () => reject(tx.error)
    }
  })
}
beforeEach(() => database((s) => s.clear()))

it('tracks all fifty levels and ten callsigns at their exact thresholds', () => {
  let exp = 0
  for (let level = 1; level < 50; level++) {
    const cost = 200 + level * 10
    expect(pilot(exp)).toEqual({ level, cost, progress: 0 })
    exp += cost
    expect(pilot(exp - 1).level).toBe(level)
    if ((level + 1) % 5 === 0) expect(callsigns[(level + 1) / 5]).toBeTruthy()
  }
  expect(pilot(exp)).toEqual({ level: 50, progress: 0, cost: 0 })
  expect(pilot(exp + 10000).level).toBe(50)
})

it('enforces unlocks, prices, one free slot and no benefits on the range', () => {
  const p = { ...freshLog(), ...stock() }
  expect(() => fit(p, 'Magnet')).toThrow()
  p.scrap = 960
  for (const [i, m] of modules.entries()) {
    expect(() => upgrade(p, m)).toThrow()
    p.exp += 210 + 10 * i
    const balance = p.scrap
    for (const [rank, cost] of [40, 140, 320].entries()) {
      upgrade(p, m)
      expect(p.ranks[m]).toBe(rank + 1)
      expect(p.scrap).toBe(balance - cost)
    }
    expect(() => upgrade(p, m)).toThrow()
  }
  function fly(range = false) {
    return new Flight('Standard', false, 'Kestrel', 1, range, 1, loadout(p))
  }
  fit(p, 'Magnet')
  const magnet = fly()
  magnet.chips.push({ x: 249, y: 380, vx: 0, age: 0, recovery: false })
  magnet.advance(STEP_MS)
  expect(magnet.power).toBe(1)
  fit(p, 'Plating')
  expect(fly().immunity).toBe(360)
  fit(p, 'Capacitor')
  expect(fly()).toMatchObject({ immunity: 0, charge: 30 })
  expect(fly(true).charge).toBe(0)
  fit(p, null)
  expect(fly().charge).toBe(0)
  expect(p.scrap).toBe(0)
})

it('restores identical offers, POW and combat across all eight breaks and boss entry', () => {
  const f = new Flight('Cadet', true, 'Needle', 715, false, 6)
  f.immunity = 50000
  let copy = Flight.restore(f.checkpoint())
  for (let stop = 1; stop <= 8; stop++) {
    for (const sim of [f, copy]) {
      for (let t = 0; t < 1800; t++) sim.advance(STEP_MS)
      if (stop === 2) sim.build.deal(sim.hull < sim.maxHull)
    }
    expect(copy.checkpoint()).toEqual(f.checkpoint())
    copy = Flight.restore(copy.checkpoint())
    for (const sim of [f, copy]) sim.choose(sim.build.hand[0])
    copy = Flight.restore(copy.checkpoint())
  }
  for (const sim of [f, copy]) {
    for (let t = 0; t < 500; t++) sim.advance(STEP_MS)
    expect(sim.boss?.ready).toBe(true)
  }
  expect(copy.checkpoint()).toEqual(f.checkpoint())
  const resumed = Flight.restore(copy.checkpoint())
  resumed.advance(STEP_MS)
  expect(resumed.boss?.age).toBe(copy.boss!.age + 1)
})

it('aborts after staging rewards, restores the prior break, and rejects duplicate payouts', async () => {
  const run = new FlightRecord()
  await run.begin()
  const f = new Flight('Cadet', true, 'Manta', 99)
  f.tick = 1800
  await run.save(f)
  f.tick = 3600
  f.rescued = 1
  const put = IDBObjectStore.prototype.put
  const spy = vi
    .spyOn(IDBObjectStore.prototype, 'put')
    .mockImplementation(function (this: IDBObjectStore, value, key) {
      const req = put.call(this, value, key)
      if (key === 'logbook:v3') this.transaction.abort()
      return req
    })
  try {
    await expect(run.save(f)).rejects.toThrow()
  } finally {
    spy.mockRestore()
  }
  const rollback = await readSave()
  expect(rollback.log).toMatchObject({ exp: 0, pilots: 0, scrap: 0 })
  expect(rollback.run?.checkpoint?.state.tick).toBe(1800)
  await run.save(f)
  const latest = await readSave()
  expect(latest.log).toMatchObject({ exp: 50, pilots: 1, scrap: 10 })
  const resumed = new FlightRecord(latest.run)
  const restored = Flight.restore(latest.run!.checkpoint!)
  await Promise.all([resumed.save(restored), resumed.save(restored)])
  await expect(run.save(f, true)).rejects.toThrow('Stale')
  restored.tick = 14400
  await resumed.save(restored)
  restored.boss = new Breakwater(1)
  restored.boss.hp = 0
  await resumed.save(restored, true)
  await expect(resumed.save(restored, true)).rejects.toThrow()
  const saved = await readSave()
  expect(saved.run).toBeUndefined()
  expect(saved.log).toMatchObject({ exp: 500, scrap: 60, pilots: 1 })
})

it('keeps rescues through background, exit and death without paying twice', async () => {
  const f = new Flight('Standard', false, 'Kestrel', 1)
  const record = new FlightRecord()
  await record.begin()
  f.tick = 3600
  await record.save(f)
  f.tick = 4100
  f.rescued = 1
  await record.save(f)
  const r = (await readSave()).run!
  const restart = Flight.restore(r.checkpoint!)
  restart.rescued = 1
  await new FlightRecord(r).save(restart, false, true)
  expect((await readSave()).run).toBeUndefined()
  await new FlightRecord().begin()
  const next = new FlightRecord((await readSave()).run)
  f.hull = 0
  await next.save(f, true)
  expect((await readSave()).log).toMatchObject({
    exp: 100,
    scrap: 20,
    pilots: 2,
  })
})

it('migrates prior records, recovers from corruption and validates portable saves', async () => {
  const log = freshLog()
  log.exp = 600
  log.atolls.Cadet.medals = ['Clear']
  await database((s) => {
    s.put(log, 'logbook:v2')
    s.put(780, 'sunlit-atolls:kestrel:Standard:v1')
  })
  const migrated = await readSave()
  expect(migrated.log.atolls.Standard.best).toBe(780)
  await editProfile((p) => {
    p.scrap = 100
  })
  await database((s) => s.put({ version: 3, log: {} }, 'logbook:v3'))
  expect(await readSave()).toEqual(migrated)
  const portable = {
    game: 'Stormwing',
    version: 3,
    log: migrated.log,
    route: 2,
    plane: 'Manta',
    controls: { hand: 'left', gain: 1, reduce: true },
  }
  for (const data of [
    { version: 4 },
    { plane: 'Atlas' },
    { log: { ...portable.log, scrap: -10 } },
    { log: { ...portable.log, fitted: 'Magnet' } },
    { controls: {} },
  ]) {
    expect(() =>
      parseTransfer(JSON.stringify({ ...portable, ...data })),
    ).toThrow()
  }
  await replaceSave(parseTransfer(JSON.stringify(portable)))
  expect(await readSave()).toEqual(migrated)
  expect(await readControls()).toEqual(portable.controls)
})

it('banks six Cadet clears from a fresh pilot and keeps all four unlocks through transfer', async () => {
  const fresh = await readSave()
  expect(planes.filter((p) => available(fresh.log, p))).toEqual(['Kestrel'])
  for (let route = 1; route <= 6; route++) {
    const flight = new Flight('Cadet', true, 'Kestrel', 99, false, route)
    // Isolate progress from human aiming. Fly the real waves and draft breaks.
    flight.immunity = 50000
    const record = new FlightRecord()
    await record.begin()
    for (let t = 0; t < 40000 && !flight.cleared; t++) {
      flight.x = flight.pilot?.x ?? flight.boss?.x ?? 180
      flight.advance(STEP_MS)
      flight.cues.length = 0
      if (flight.build.hand.length) {
        await record.save(flight)
        flight.choose(flight.build.hand[0])
        await record.save(flight)
      }
    }
    expect(flight.cleared).toBe(true)
    await record.save(flight, true)
    const { log } = await readSave()
    expect(unlocked(log, route)).toBe(true)
    expect(log).toMatchObject({
      exp: 600 * route,
      scrap: 60 * route,
      pilots: 3 * route,
    })
    expect(available(log, 'Manta')).toBe(true)
    expect(available(log, 'Needle')).toBe(route >= 2)
    expect(available(log, 'Atlas')).toBe(route === 6)
  }
  const { log } = await readSave()
  const file = JSON.stringify({
    game: 'Stormwing',
    version: 3,
    log,
    route: 6,
    plane: 'Atlas',
    controls: { hand: 'right', gain: 1, reduce: false },
  })
  await database((s) => s.clear())
  await replaceSave(parseTransfer(file))
  const restored = await readSave()
  expect(restored.log).toEqual(log)
  expect(planes.every((p) => available(restored.log, p))).toBe(true)
})

it('banks mastery once per sector and clear on the flown plane, including exits', async () => {
  const record = new FlightRecord()
  await record.begin()
  const interrupted = new Flight()
  interrupted.tick = 3600
  await record.save(interrupted)
  await record.save(interrupted)
  const saved = await readSave()
  const resumed = new FlightRecord(saved.run)
  await resumed.save(Flight.restore(saved.run!.checkpoint!), false, true)
  expect((await readSave()).log.mastery).toEqual({ Kestrel: { marks: 1 } })
  for (let i = 0; i < 10; i++) {
    const flight = new FlightRecord()
    await flight.begin()
    const f = new Flight(
      'Standard',
      false,
      'Manta',
      undefined,
      false,
      1,
      undefined,
      outfit({ marks: i * 6, alternate: true }),
    )
    f.tick = 14400
    await flight.save(f)
    if (i === 7) f.thunderclap()
    f.boss = new Breakwater(1)
    f.boss.hp = 0
    await flight.save(f, true)
    await expect(flight.save(f, true)).rejects.toThrow()
    const m = (await readSave()).log.mastery!
    expect(m.Kestrel!.marks).toBe(1)
    expect(m.Manta!.marks).toBe(6 * (i + 1))
    expect(!!m.Manta!.challenge).toBe(i >= 8)
    expect(outfit(m.Manta).gold).toBe(i === 9)
  }
  for (const [i, n] of [4, 12, 24, 40, 60].entries()) {
    expect(outfit({ marks: n - 1 }).rank).toBe(i)
    expect(outfit({ marks: n }).rank).toBe(i + 1)
  }
})

it('keeps alternate gun trade-offs through checkpoint and POW levels', async () => {
  for (const plane of planes)
    for (const power of [0, 8]) {
      const f = new Flight(
        'Standard',
        false,
        plane,
        undefined,
        true,
        1,
        undefined,
        outfit({ marks: 60, alternate: true }),
      )
      f.power = power
      f.advance(STEP_MS)
      const rounds = f.shots.filter((s) => s.active)
      if (plane === 'Needle') expect(rounds.length).toBe(power ? 4 : 2)
      if (plane === 'Manta') expect(rounds.length).toBe(power ? 6 : 2)
      if (plane === 'Atlas') expect(rounds[0].r).toBeLessThan(4 + f.gunLevel)
      const copy = Flight.restore(f.checkpoint())
      for (let i = 0; i < 18; i++)
        for (const sim of [f, copy]) sim.advance(STEP_MS)
      expect(copy.checkpoint()).toEqual(f.checkpoint())
      if (plane === 'Kestrel' && !power)
        expect(
          f.cues.filter((c) => c.name === 'fire').map((c) => c.tick),
        ).toEqual([0, 4, 8])
    }
})

it('preserves v3 clears and opens Ace per Standard route, with separate records', async () => {
  const cleared = { best: 1245, medals: ['Clear'] }
  const blank = { best: 0, medals: [] }
  await database((store) =>
    store.put(
      {
        version: 3,
        log: {
          ...stock(),
          exp: 600,
          pilots: 2,
          atolls: { Standard: cleared, Cadet: blank },
          routes: { 2: { Standard: blank, Cadet: cleared } },
        },
      },
      'logbook:v3',
    ),
  )
  const { log } = await readSave()
  expect(aceOpen(log, 1)).toBe(true)
  expect(aceOpen(log, 2)).toBe(false)
  expect(seenPhases(log, 2)).toBe(1)
  expect(seenPhases(log, 3)).toBe(0)
  const record = new FlightRecord()
  await record.begin()
  const f = new Flight('Ace')
  f.score = 4789
  f.boss = new Breakwater(1)
  f.boss.hp = 0
  await record.save(f, true)
  const p = page((await readSave()).log, 1)
  expect(p.Standard).toEqual(cleared)
  expect(p.Ace.best).toBe(4789)
  expect(p.Cadet).toEqual(blank)
})

it('banks seen phases, unique evolutions and single-flight grazes while excluding practice', async () => {
  for (const i of [0, 1]) {
    const record = new FlightRecord()
    await record.begin()
    const f = new Flight('Standard', false, 'Kestrel', undefined, false, 12)
    f.tick = 14400
    f.boss = new Breakwater(12)
    f.grazes = i ? 50 : 35
    f.build.guns.push(...weapons.slice(2 * i, 2 * i + 2))
    for (const w of f.build.guns) {
      f.build.rank[w] = 3
      f.build.parts.push(partner(w))
    }
    await record.save(f)
    const before = await readSave()
    expect(seenPhases(before.log, 12)).toBe(i ? 2 : 1)
    const drill = new Flight(
      'Standard',
      false,
      'Kestrel',
      undefined,
      false,
      12,
      undefined,
      undefined,
      { phase: 1, level: 5, weapons: ['Rockets'] },
    )
    drill.grazes = 90
    await expect(record.save(drill, true)).rejects.toThrow('Practice')
    expect(await readSave()).toEqual(before)
    f.boss.exposed = true
    f.boss.hp = 0
    if (!i) f.bombsUsed = 1
    await record.save(f, true)
    const end = await readSave()
    expect(trophies(end.log).map((t) => t.value)).toEqual([
      i ? 50 : 35,
      i ? 4 : 2,
      i,
      1,
    ])
  }
})
