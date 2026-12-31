import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { adjacent, dispatch, splitTime, utcDay } from './daily'
import { Flight, STEP_MS } from './flight'
import {
  FlightRecord,
  parseTransfer,
  readSave,
  replaceSave,
} from './preferences'
import { freshLog, page, report } from './records'

it('uses the UTC calendar across offsets, leap years and New Year', () => {
  expect(utcDay(new Date('2027-01-01T02:00:00+03:00'))).toBe('2026-12-31')
  expect(adjacent('2028-03-01', -1)).toBe('2028-02-29')
  expect(adjacent('2026-12-31', 1)).toBe('2027-01-01')
  expect(() => dispatch('2026-02-29')).toThrow()
  expect(splitTime(60 * 59 + 59)).toBe('0:59.98')
  const year = Array.from({ length: 365 }, (_, i) =>
    dispatch(adjacent('2026-01-01', i)),
  )
  expect(new Set(year.map((d) => d.plane)).size).toBe(4)
  expect(new Set(year.map((d) => d.route)).size).toBe(12)
  expect(new Set(year.flatMap((d) => [d.waves, d.cards])).size).toBe(730)
})

it('replays daily choices, waves and splits through eight restores on a different display clock', () => {
  const a = Flight.sortie('2026-12-06')
  let b = Flight.sortie('2026-12-06')
  expect(a).toMatchObject({
    difficulty: 'Standard',
    autoBomb: false,
    route: 12,
    plane: 'Kestrel',
    gunLevel: 1,
    charge: 0,
    immunity: 0,
    outfit: { rank: 0, alternate: false },
  })
  a.immunity = b.immunity = 50000
  for (let n = 0; n < 8; n++) {
    while (!a.build.hand.length) a.advance(100)
    while (!b.build.hand.length) b.advance(STEP_MS)
    b = Flight.restore(b.checkpoint())
    expect(b.checkpoint()).toEqual(a.checkpoint())
    const card = a.build.hand[0]
    a.choose(card)
    b.choose(card)
  }
  for (const f of [a, b]) {
    while (!f.done && f.tick < 40000) {
      f.x = f.boss?.sealed ? f.boss.guns.find((g) => g.hp)!.x : 180
      f.advance(STEP_MS)
    }
    expect(f.splits.half).toBeGreaterThan(14400)
    expect(f.splits.finish).toBeGreaterThan(f.splits.half!)
  }
  expect(a.score).toBe(b.score)
  expect(a.splits).toEqual(b.splits)
})

it('keeps personal high scores and fastest individual splits per date and ruleset', () => {
  const log = freshLog()
  const f = Flight.sortie('2026-12-31')
  f.score = 13000
  f.splits.petrel = 6650
  f.splits.half = 15400
  f.splits.finish = 16800
  expect(report(f, log, true)).toMatchObject({ previous: 0, best: 13000 })
  const retry = Flight.sortie('2026-12-31')
  retry.score = 12000
  retry.splits.petrel = 6500
  expect(report(retry, log, true)).toMatchObject({
    previous: 13000,
    best: 13000,
  })
  expect(log.daily).toEqual({
    '2026-12-31/v1': { best: 13000, petrel: 6500, half: 15400, finish: 16800 },
  })
  expect(page(log, 1).Standard.needleBest).toBeUndefined()
  expect(report(Flight.sortie('2027-01-01'), log, true).previous).toBe(0)
})

it('banks rewards once and preserves the dispatch across recovery and transfer', async () => {
  const record = new FlightRecord()
  const f = Flight.sortie('2026-12-31')
  await record.begin()
  f.tick = 3600
  await record.save(f)
  const snapshot = await readSave()
  expect(snapshot.log.daily).toBeUndefined()
  const resume = Flight.restore(snapshot.run!.checkpoint!)
  expect(resume.daily).toEqual(f.daily)
  resume.score = 4400
  const saved = await new FlightRecord(snapshot.run).save(resume, true)
  expect(saved.log).toMatchObject({
    exp: 50,
    scrap: 10,
    mastery: { Needle: { marks: 1 } },
  })
  await expect(record.save(f, true)).rejects.toThrow('Stale flight')
  const json = JSON.stringify({
    game: 'Stormwing',
    version: 3,
    log: saved.log,
    plane: 'Kestrel',
    route: 1,
    controls: { hand: 'left', gain: 1, reduce: false },
  })
  await replaceSave(parseTransfer(json))
  expect((await readSave()).log.daily).toEqual({
    '2026-12-31/v1': { best: 4400 },
  })
  expect(() =>
    parseTransfer(json.replace('2026-12-31', '2026-02-31')),
  ).toThrow()
})
