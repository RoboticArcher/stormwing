import { z } from 'zod'
import { freshLog, report, nextGoal, available, unlocked } from './records'
import type { Flight } from './flight'
import { planes, weapons } from './lab'
import { modules, pilot, stock, type Profile } from './workshop'

const count = z.int().nonnegative()
const controls = z.strictObject({
  hand: z.enum(['left', 'right']),
  gain: z.literal([0.75, 1, 1.25]),
  reduce: z.boolean(),
  button: z.boolean().optional(),
  autoBomb: z.boolean().optional(),
  difficulty: z.enum(['Standard', 'Cadet', 'Ace']).optional(),
  music: count.max(100).optional(),
  contrast: z.boolean().optional(),
  volume: count.max(100).optional(),
})
export type Controls = z.infer<typeof controls>
const score = z.strictObject({
  best: count,
  mantaBest: count.optional(),
  needleBest: count.optional(),
  atlasBest: count.optional(),
  medals: z
    .array(z.enum(['Clear', 'Rescue', 'Untouched']))
    .max(3)
    .refine(
      (m) => new Set(m).size === m.length && (!m.length || m.includes('Clear')),
    ),
})
const leg = z.strictObject({
  Standard: score,
  Cadet: score,
  Ace: score.default(() => ({ best: 0, medals: [] })),
})
const legacy = z.strictObject({
  exp: count,
  pilots: count,
  atolls: leg,
  routes: z.record(z.string().regex(/^([2-9]|1[0-2])$/), leg).optional(),
})
const rank = count.max(3)
const date = z.iso.date()
const profile = legacy
  .extend({
    daily: z
      .record(
        z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}\/v[1-9]\d*$/)
          .refine((k) => date.safeParse(k.slice(0, 10)).success),
        z.strictObject({
          best: count,
          petrel: count.positive().optional(),
          half: count.min(14400).optional(),
          finish: count.min(14400).optional(),
        }),
      )
      .optional(),
    seen: z
      .record(z.string().regex(/^([1-9]|1[0-2])$/), count.min(1).max(2))
      .optional(),
    trophies: z
      .strictObject({
        grazes: count,
        evolutions: z
          .array(z.enum(weapons))
          .max(4)
          .refine((a) => new Set(a).size === a.length),
        clean: z.boolean(),
      })
      .optional(),
    mastery: z
      .partialRecord(
        z.enum(planes),
        z
          .strictObject({
            marks: count,
            alternate: z.boolean().optional(),
            challenge: z.boolean().optional(),
            classic: z.boolean().optional(),
          })
          .refine(
            (m) =>
              (!m.alternate || m.marks >= 12) &&
              (!m.challenge || m.marks >= 40) &&
              (!m.classic || m.marks >= 60),
          ),
      )
      .optional(),
    scrap: count,
    ranks: z.strictObject({ Magnet: rank, Plating: rank, Capacitor: rank }),
    fitted: z.enum(modules).nullable(),
    callsign: count.max(10),
  })
  .refine((p) => {
    const level = pilot(p.exp).level
    return (
      (!p.fitted || p.ranks[p.fitted] > 0) &&
      p.callsign * 5 <= level &&
      modules.every((name, i) => !p.ranks[name] || level >= i + 2)
    )
  })
const transfer = z
  .strictObject({
    game: z.literal('Stormwing'),
    version: z.literal(3),
    log: profile,
    controls,
    plane: z.enum(planes),
    route: count.min(1).max(12),
  })
  .refine(
    (p) =>
      available(p.log, p.plane) &&
      (p.route === 1 || unlocked(p.log, p.route - 1)),
  )
export type Transfer = Omit<z.infer<typeof transfer>, 'log'> & { log: Profile }
export const transferLimit = 2_000_000
export function parseTransfer(json: string) {
  if (json.length > transferLimit) throw Error('Oversized save')
  return transfer.parse(JSON.parse(json))
}

const key = 'controls:v1'
const current = 'logbook:v3'
const previous = current + ':previous'
const old = 'logbook:v2'
const modes = ['Standard', 'Cadet'] as const
const scores = modes.map((m) => 'sunlit-atolls:kestrel:' + m + ':v1')
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const open = indexedDB.open('stormwing')
  open.onupgradeneeded = () => open.result.createObjectStore('snapshots')
  open.onsuccess = () => resolve(open.result)
  open.onerror = () => reject(open.error)
})

// Issue reads together, then stage all writes synchronously in the final
// success callback. Safari may close an idle transaction across an await.
async function transaction<T>(
  keys: string[],
  apply: (store: IDBObjectStore, ...values: unknown[]) => T,
) {
  const tx = (await db).transaction('snapshots', 'readwrite')
  const store = tx.objectStore('snapshots')
  return new Promise<T>((resolve, reject) => {
    let result: T
    const reads = keys.map((k) => store.get(k))
    reads[reads.length - 1].onsuccess = () => {
      try {
        result = apply(store, ...reads.map((r) => r.result))
      } catch (error) {
        tx.abort()
        reject(error)
      }
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(tx.error ?? Error('Interrupted save'))
  })
}
export function readControls() {
  return transaction(
    [key, key + ':previous'],
    (_, a, b) => controls.safeParse(a).data ?? controls.safeParse(b).data,
  )
}
export function saveControls(value: Controls) {
  return transaction([key], (store, a) => {
    if (controls.safeParse(a).success) store.put(a, key + ':previous')
    store.put(controls.parse(value), key)
  })
}
type Checkpoint = ReturnType<Flight['checkpoint']>
type Run = {
  id: string
  revision: number
  sectors: number
  rescued: number
  checkpoint?: Checkpoint
}
type Save = { version: 3; log: Profile; run?: Run }
const runHeader = z.strictObject({
  id: z.string().min(1),
  revision: count,
  sectors: count.max(4),
  rescued: count.max(3),
  checkpoint: z
    .custom<Checkpoint>((v) => {
      const c = v as Checkpoint
      return (
        !!c?.state &&
        c.state.tick > 0 &&
        c.state.tick % 1800 === 0 &&
        c.state.tick <= 14400 &&
        c.state.lessons instanceof Set &&
        Array.isArray(c.build?.hand) &&
        Array.isArray(c.shots) &&
        Array.isArray(c.hostile)
      )
    })
    .optional(),
})
const snapshot = z.strictObject({
  version: z.literal(3),
  log: profile,
  run: runHeader.optional(),
})
function readSnapshot(a: unknown, b: unknown): Save | undefined {
  if (a === undefined && b === undefined) return
  // A newer format must never be overwritten by an old offline tab.
  if ((a as Save)?.version > 3) throw Error('Newer save')
  return snapshot.safeParse(a).data ?? snapshot.parse(b)
}
export function readSave() {
  return transaction(
    [current, previous, old, old + ':previous', ...scores],
    (store, a, b, v2, backup, ...bests): Save => {
      const saved = readSnapshot(a, b)
      if (saved) {
        if (!snapshot.safeParse(a).success) store.put(saved, current)
        return saved
      }
      const log: Profile = {
        ...stock(),
        ...(v2 === undefined && backup === undefined
          ? freshLog()
          : (legacy.safeParse(v2).data ?? legacy.parse(backup))),
      }
      modes.forEach((m, i) => {
        const best = count.safeParse(bests[i]).data
        if (best !== undefined)
          log.atolls[m].best = Math.max(log.atolls[m].best, best)
      })
      const initial: Save = { version: 3, log }
      // Preserve the original slots and a migrated fallback before first use.
      if (
        v2 !== undefined ||
        backup !== undefined ||
        bests.some((v) => v !== undefined)
      ) {
        store.put(initial, previous)
        store.put(initial, current)
      }
      return initial
    },
  )
}
function change<T>(apply: (s: Save, store: IDBObjectStore) => T) {
  return transaction([current, previous], (store, a, b) => {
    const saved = readSnapshot(a, b) ?? {
      version: 3,
      log: { ...freshLog(), ...stock() },
    }
    store.put(saved, previous)
    const result = apply(saved, store)
    store.put(snapshot.parse(saved), current)
    return result
  })
}
export function editProfile(edit: (p: Profile) => void) {
  return change((s) => {
    edit(s.log)
    return s.log
  })
}
export function replaceSave(data: Transfer) {
  const incoming = transfer.parse(data)
  return transaction([current, previous, key], (store, a, b, prefs) => {
    const before = readSnapshot(a, b) ?? {
      version: 3,
      log: { ...freshLog(), ...stock() },
    }
    store.put(before, previous)
    store.put({ save: before, controls: prefs }, current + ':before-import')
    if (controls.safeParse(prefs).success) store.put(prefs, key + ':previous')
    store.put(incoming.controls, key)
    store.put({ version: 3, log: incoming.log }, current)
  })
}

export class FlightRecord {
  private id: string
  private revision: number
  constructor(run?: Run) {
    this.id = run?.id ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
    this.revision = run?.revision ?? 0
  }
  begin() {
    return change((s) => {
      s.run = { id: this.id, revision: 0, sectors: 0, rescued: 0 }
    })
  }
  save(f: Flight, final = false, exit = false) {
    if (f.isolated)
      return Promise.reject(
        Error(f.range ? 'Range has no rewards' : 'Practice has no rewards'),
      )
    const stats = {
      daily: f.daily,
      splits: { ...f.splits },
      route: f.route,
      plane: f.plane,
      difficulty: f.difficulty,
      tick: f.tick,
      score: f.score,
      medals: f.medals,
      cleared: f.cleared,
      rescued: f.rescued,
      phase: f.boss ? (f.boss.exposed ? 2 : 1) : 0,
      grazes: f.grazes,
      evolutions: f.build.guns.filter((w) => f.build.evolved(w)),
      clean: f.route % 3 === 0 && f.cleared && !f.bombsUsed,
      challenge: f.outfit.rank >= 4 && f.outfit.alternate && !f.bombsUsed,
    }
    const checkpoint =
      !final && !exit && f.tick > 0 && f.tick <= 14400 && f.tick % 1800 === 0
        ? f.checkpoint()
        : undefined

    return change((s) => {
      const r = s.run
      if (!r || r.id !== this.id || r.revision !== this.revision)
        throw Error('Stale flight')
      const result = report(stats, s.log, final)
      if (stats.phase) {
        const seen = (s.log.seen ??= {})
        seen[stats.route] = Math.max(seen[stats.route] ?? 0, stats.phase)
      }
      if (stats.grazes || stats.evolutions.length || stats.clean) {
        const t = (s.log.trophies ??= {
          grazes: 0,
          evolutions: [],
          clean: false,
        })
        t.grazes = Math.max(t.grazes, stats.grazes)
        t.evolutions = [...new Set([...t.evolutions, ...stats.evolutions])]
        if (final && stats.clean) t.clean = true
      }
      // A failed checkpoint followed by a successful background save can
      // leave the last playable break behind the paid sector.
      const sectors = Math.min(4, Math.floor(stats.tick / 3600))
      const paid = Math.min(sectors, r.sectors)
      const marks = sectors - paid + (final && stats.cleared ? 2 : 0)
      if (marks) {
        const m = ((s.log.mastery ??= {})[stats.plane] ??= { marks: 0 })
        m.marks += marks
        if (final && stats.cleared && stats.challenge) m.challenge = true
      }
      s.log.exp += result.exp - 50 * paid
      s.log.scrap += result.scrap - 10 * paid
      s.log.pilots += Math.max(0, stats.rescued - r.rescued)
      r.rescued = Math.max(stats.rescued, r.rescued)
      r.sectors = Math.max(sectors, r.sectors)
      r.revision++
      if (checkpoint) r.checkpoint = checkpoint
      if (final || exit) delete s.run
      return { ...result, goal: nextGoal(s.log), log: s.log }
    }).then((result) => {
      this.revision++
      return result
    })
  }
}
