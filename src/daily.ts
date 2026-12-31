import { planes } from './lab'

// Keep the rules in the record key so a balance revision can never overwrite
// a score earned under different rules.
export const rules = 1
export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10)
export function adjacent(day: string, offset: number) {
  return utcDay(new Date(Date.parse(day) + offset * 86400000))
}

export function dispatch(day: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || utcDay(new Date(day)) !== day)
    throw Error('Invalid UTC date')
  const key = day + '/v' + rules
  // Hash each label independently. Drawing cards cannot advance wave RNG.
  function seed(label: string) {
    let value = 2166136261
    for (const c of label + key)
      value = Math.imul(value ^ c.charCodeAt(0), 16777619)
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
    return (value ^ (value >>> 16)) >>> 0
  }
  return {
    day,
    key,
    route: (seed('route') % 12) + 1,
    plane: planes[seed('plane') % 4],
    waves: seed('waves'),
    cards: seed('cards'),
  }
}

export type Splits = { petrel?: number; half?: number; finish?: number }
export type DailyRecord = Splits & { best: number }
export function splitTime(tick?: number) {
  if (!tick) return '—'
  const cs = Math.round((tick * 100) / 60)
  return (
    Math.floor(cs / 6000) +
    ':' +
    String(Math.floor(cs / 100) % 60).padStart(2, '0') +
    '.' +
    String(cs % 100).padStart(2, '0')
  )
}
