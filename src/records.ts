import type { DailyRecord } from './daily'
import type { Fleet } from './mastery'
import { pilot, callsigns, modules } from './workshop'
import type { Difficulty, Flight } from './flight'

import type { Plane, Weapon } from './lab'
export const medals = ['Clear', 'Rescue', 'Untouched']
type Route = {
  needleBest?: number
  atlasBest?: number
  mantaBest?: number
  best: number
  medals: string[]
}
export interface Logbook {
  daily?: Record<string, DailyRecord>
  mastery?: Fleet
  seen?: Record<number, number>
  trophies?: { grazes: number; evolutions: Weapon[]; clean: boolean }
  exp: number
  pilots: number
  routes?: Record<number, Record<Difficulty, Route>>
  atolls: Record<Difficulty, Route>
}
export const freshLog = (): Logbook => ({
  exp: 0,
  pilots: 0,
  atolls: {
    Ace: { best: 0, medals: [] },
    Standard: { best: 0, medals: [] },
    Cadet: { best: 0, medals: [] },
  },
})
// Route one stays in the original v2 slot, including pre-campaign clears.
export function page(log: Logbook, route: number) {
  if (route === 1) return log.atolls
  return ((log.routes ??= {})[route] ??= freshLog().atolls)
}
export const bestKey = (plane: Plane) =>
  (
    ({
      Kestrel: 'best',
      Manta: 'mantaBest',
      Needle: 'needleBest',
      Atlas: 'atlasBest',
    }) as const
  )[plane]
export function available(log: Logbook, plane: Plane) {
  return (
    plane === 'Kestrel' ||
    (plane === 'Manta'
      ? unlocked(log)
      : plane === 'Needle'
        ? log.pilots >= 6
        : unlocked(log, 6))
  )
}
export function unlocked(log: Logbook, route = 1) {
  return Object.values(page(log, route)).some((r) => r.medals.includes('Clear'))
}
export function nextGoal(log: Logbook) {
  const clear = unlocked(log)
  const goals: { label: string; progress: number }[] = []
  if (!clear) goals.push({ label: 'Manta · Clear Sunlit Atolls', progress: 0 })
  if (log.pilots < 6)
    goals.push({
      label: 'Needle · ' + log.pilots + '/6 pilots',
      progress: log.pilots / 6,
    })
  if (clear && !unlocked(log, 6))
    goals.push({
      label: 'Atlas · Clear route 6',
      progress: [1, 2, 3, 4, 5].filter((i) => unlocked(log, i)).length / 6,
    })
  const { level, progress, cost } = pilot(log.exp)
  if (cost) {
    const name =
      modules[level - 1] ??
      ((level + 1) % 5 === 0
        ? callsigns[(level + 1) / 5]
        : 'Pilot Lv' + (level + 1))
    goals.push({
      label: name + ' · ' + (cost - progress) + ' EXP left',
      progress: progress / cost,
    })
  }
  return (
    goals.sort((a, b) => b.progress - a.progress)[0]?.label ?? 'Pilot level 50'
  )
}
export function report(
  f: Pick<
    Flight,
    | 'daily'
    | 'route'
    | 'plane'
    | 'difficulty'
    | 'tick'
    | 'score'
    | 'cleared'
    | 'medals'
    | 'rescued'
  > &
    Partial<Pick<Flight, 'splits'>>,
  log: Logbook,
  final: boolean,
) {
  const route = page(log, f.route)[f.difficulty]
  const key = bestKey(f.plane)
  const daily = f.daily
  const record = daily ? log.daily?.[daily.key] : undefined
  const previous = (daily ? record?.best : route[key]) ?? 0
  const best = final ? Math.max(previous, f.score) : previous
  const sectors = Math.min(4, Math.floor(f.tick / 3600))
  const earned = final ? f.medals : []
  const first = earned.filter((m) => !route.medals.includes(m))
  route.medals.push(...first)
  // Standard medals and earnings apply as usual. The loaner's score
  // competes only with other attempts at this dispatch.
  if (final && daily) {
    const entry = ((log.daily ??= {})[daily.key] ??= { best: 0 })
    entry.best = best
    for (const split of ['petrel', 'half', 'finish'] as const) {
      const tick = f.splits?.[split]
      if (tick) entry[split] = Math.min(tick, entry[split] ?? Infinity)
    }
  } else if (final) route[key] = best
  const exp = 50 * sectors + (final && f.cleared ? 100 : 0) + 100 * first.length
  const scrap = sectors * 10 + (final && f.cleared ? 20 : 0)
  return { previous, best, first, exp, scrap }
}

export const aceOpen = (log: Logbook, route: number) =>
  page(log, route).Standard.medals.includes('Clear')
export function seenPhases(log: Logbook, route: number) {
  const max = route % 3 === 0 ? 2 : 1
  return unlocked(log, route) ? max : Math.min(max, log.seen?.[route] ?? 0)
}
export function trophies(log: Logbook) {
  const t = log.trophies
  return [
    {
      name: 'Live wire',
      goal: 'Grazes in one flight',
      value: t?.grazes ?? 0,
      total: 50,
    },
    {
      name: 'Inventor',
      goal: 'Distinct evolutions',
      value: t?.evolutions.length ?? 0,
      total: 4,
    },
    {
      name: 'Steady hand',
      goal: 'Clear a flagship without bombs',
      value: Number(!!t?.clean),
      total: 1,
    },
    {
      name: 'Stormwing',
      goal: 'Light all beacons',
      value: Array.from({ length: 12 }, (_, i) => unlocked(log, i + 1)).filter(
        Boolean,
      ).length,
      total: 12,
    },
  ]
}
