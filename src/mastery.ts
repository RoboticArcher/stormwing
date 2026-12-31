import type { Plane } from './lab'

export const milestones = [4, 12, 24, 40, 60]
export const alternates = {
  Kestrel: ['Triple burst', 'Three quick volleys, longer reload'],
  Manta: ['Dart fan', 'Tighter spread, fewer pellets'],
  Needle: ['Fork rail', 'Wider lanes, less damage per rail'],
  Atlas: ['Skip shells', 'Faster shots, smaller blasts'],
}
export type Mastery = {
  marks: number
  alternate?: boolean
  classic?: boolean
  challenge?: boolean
}
export function outfit(record?: Mastery) {
  const rank = milestones.filter((n) => n <= (record?.marks ?? 0)).length
  return {
    rank,
    alternate: rank >= 2 && !!record?.alternate,
    gold: rank >= 5 && !record?.classic,
  }
}
export type Fleet = Partial<Record<Plane, Mastery>>
