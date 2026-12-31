import type { Logbook } from './records'

export const modules = ['Magnet', 'Plating', 'Capacitor'] as const
export type Module = (typeof modules)[number]
export const prices = [40, 100, 180]
export const callsigns = [
  'Courier',
  'Tailwind',
  'Sunray',
  'Osprey',
  'Nimbus',
  'Zephyr',
  'Firecrest',
  'Skylark',
  'Thunderhead',
  'North Star',
  'Stormwing',
]

export function pilot(exp: number) {
  let level = 1
  while (level < 50 && exp >= 200 + level * 10) {
    exp -= 200 + level * 10
    level++
  }
  return {
    level,
    progress: level === 50 ? 0 : exp,
    cost: level === 50 ? 0 : 200 + level * 10,
  }
}
export const stock = () => ({
  scrap: 0,
  ranks: { Magnet: 0, Plating: 0, Capacitor: 0 },
  fitted: null as Module | null,
  callsign: 0,
})
export type Profile = Logbook & ReturnType<typeof stock>
export function upgrade(p: Profile, part: Module) {
  const price = prices[p.ranks[part]]
  if (
    price === undefined ||
    p.scrap < price ||
    pilot(p.exp).level < modules.indexOf(part) + 2
  )
    throw Error('Rank unavailable')
  p.scrap -= price
  p.ranks[part]++
}
export function fit(p: Profile, part: Module | null) {
  if (part && !p.ranks[part]) throw Error('Part not owned')
  p.fitted = part
}
export function loadout(p: Profile) {
  const part = p.fitted
  return part ? { part, rank: p.ranks[part] } : undefined
}
export function effect(part: Module, rank: number) {
  if (part === 'Plating') return rank * 2 + 's opening shield'
  if (part === 'Magnet') return '+' + rank * 8 + ' pickup radius'
  return '+' + rank * 10 + ' starting charge'
}
