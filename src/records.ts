import type { Fleet } from './mastery'
import { pilot, callsigns, modules } from './workshop'
import type { Difficulty, Flight } from './flight'

import type { Plane } from './lab'
export const medals = ['Clear', 'Rescue', 'Untouched']
type Route = {
  needleBest?: number
  atlasBest?: number
  mantaBest?: number
  best: number
  medals: string[]
}
export interface Logbook {
  mastery?: Fleet
  exp: number
  pilots: number
  routes?: Record<number, Record<Difficulty, Route>>
  atolls: Record<Difficulty, Route>
}
export const freshLog = (): Logbook => ({
  exp: 0,
  pilots: 0,
  atolls: { Standard: { best: 0, medals: [] }, Cadet: { best: 0, medals: [] } },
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
    | 'route'
    | 'plane'
    | 'difficulty'
    | 'tick'
    | 'score'
    | 'cleared'
    | 'medals'
    | 'rescued'
  >,
  log: Logbook,
  final: boolean,
) {
  const route = page(log, f.route)[f.difficulty]
  const key = bestKey(f.plane)
  const previous = route[key] ?? 0
  const sectors = Math.min(4, Math.floor(f.tick / 3600))
  const earned = final ? f.medals : []
  const first = earned.filter((m) => !route.medals.includes(m))
  route.medals.push(...first)
  if (final) route[key] = Math.max(previous, f.score)
  const exp = 50 * sectors + (final && f.cleared ? 100 : 0) + 100 * first.length
  const scrap = sectors * 10 + (final && f.cleared ? 20 : 0)
  return { previous, best: route[key] ?? 0, first, exp, scrap }
}
