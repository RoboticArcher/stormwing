import type { Difficulty, Flight } from './flight'

export const medals = ['Clear', 'Rescue', 'Untouched']
type Route = { mantaBest?: number; best: number; medals: string[] }
export interface Logbook {
  exp: number
  pilots: number
  atolls: Record<Difficulty, Route>
}
export const freshLog = (): Logbook => ({
  exp: 0,
  pilots: 0,
  atolls: { Standard: { best: 0, medals: [] }, Cadet: { best: 0, medals: [] } },
})
export function unlocked(log: Logbook) {
  return Object.values(log.atolls).some((r) => r.medals.includes('Clear'))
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
  let threshold = 0
  for (let level = 1; level < 50; level++) {
    const cost = 200 + 10 * level
    threshold += cost
    if (log.exp < threshold) {
      const name =
        ['', 'Magnet', 'Plating', 'Capacitor'][level] ??
        'Pilot Lv' + (level + 1)
      goals.push({
        label: name + ' · ' + (threshold - log.exp) + ' EXP left',
        progress: 1 - (threshold - log.exp) / cost,
      })
      break
    }
  }
  return (
    goals.sort((a, b) => b.progress - a.progress)[0]?.label ?? 'Pilot level 50'
  )
}
export function report(
  f: Pick<
    Flight,
    'plane' | 'difficulty' | 'tick' | 'score' | 'cleared' | 'medals' | 'rescued'
  >,
  log: Logbook,
  final: boolean,
) {
  const route = log.atolls[f.difficulty]
  const key = f.plane === 'Manta' ? 'mantaBest' : 'best'
  const previous = route[key] ?? 0
  const sectors = Math.min(4, Math.floor(f.tick / 3600))
  const earned = final ? f.medals : []
  const first = earned.filter((m) => !route.medals.includes(m))
  route.medals.push(...first)
  if (final) route[key] = Math.max(previous, f.score)
  const exp = 50 * sectors + (final && f.cleared ? 100 : 0) + 100 * first.length
  return { previous, best: route[key] ?? 0, first, exp }
}
