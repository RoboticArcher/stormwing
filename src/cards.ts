import {
  effects,
  isWeapon,
  partner,
  pathFor,
  ranks,
  weapons,
  type Build,
  type Card,
} from './lab'

// Enamel insignia stamped into the left edge of each requisition slip.
const insignia: Record<Card, string> = {
  Rockets:
    'M13 27L19 16Q30 4 42 5Q43 18 32 29L21 35Z M15 23L6 24L14 15L20 15ZM26 32L25 41L34 32V26Z M12 31L5 43L17 36Z',
  'Arc gun': 'M27 3L6 28H21L16 45L42 18H28L34 3Z',
  'Wing guns':
    'M21 17L3 9L6 17L21 24ZM27 17L45 9L42 17L27 24ZM7 22L21 29V36L10 30ZM41 22L27 29V36L38 30Z M24 9L29 39L24 43L19 39Z',
  Torpedo:
    'M16 34V14L24 3L32 14V34L24 30Z M17 26L10 31V42L17 36ZM31 26L38 31V42L31 36ZM21 35H27L24 45Z',
  Fuse: 'M24 3L28 16L40 9L33 22L46 26L32 29L37 42L24 34L12 43L16 30L2 26L15 22L8 9L20 16Z',
  Coil: 'M10 13L38 5V11L10 19ZM10 22L38 14V20L10 28ZM10 31L38 23V29L10 37ZM10 40L38 32V38L10 46Z',
  Gyro: 'M24 3A21 21 0 1 1 23.9 3ZM24 10A14 14 0 1 0 24.1 10ZM24 12L30 24L24 36L18 24Z',
  Lens: 'M21 4A17 17 0 1 1 20.9 4ZM21 11A10 10 0 1 0 21.1 11ZM30 35L36 30L46 41L41 46Z',
  Tune: 'M4 26L24 6L44 26H33L24 17L15 26ZM4 42L24 22L44 42H33L24 33L15 42Z',
  Repair: 'M17 5H31V17H43V31H31V43H17V31H5V17H17Z',
  'Rapid fire':
    'M5 5L24 24L5 43V31L12 24L5 17ZM23 5L42 24L23 43V31L30 24L23 17Z',
}

export function cardFace(b: Build, c: Card) {
  const w = pathFor(c)
  const rank = isWeapon(c) ? b.rank[c] : 0
  const title = isWeapon(c)
    ? c + ' ' + (rank ? ranks[rank] + ' → ' : '') + ranks[rank + 1]
    : c
  const recipe = w ? w + ' III + ' + partner(w) : ''
  const note = b.conflict(c)
    ? 'Last slot · Blocks a recipe'
    : b.evolves(c)
      ? 'Evolve · ' + effects[w!][3]
      : w
        ? recipe +
          ' → ' +
          ['Cluster', 'Rebound', 'Orbit', 'Shockwave'][weapons.indexOf(w)]
        : 'No slot needed'
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill-rule="evenodd" d="${insignia[c]}"/></svg><span>${title}<small>${b.effect(c)}</small><em>${note}</em></span>`
}

export function paths(b: Build) {
  const rows = b.guns.map((w) => {
    const p = partner(w)
    const state = b.evolved(w)
      ? '★ ' + effects[w][3]
      : b.parts.includes(p)
        ? p + ' ✓ · Reach III'
        : b.parts.length === 2
          ? 'No slot for ' + p
          : 'III + ' + p
    return w + ' ' + ranks[b.rank[w]] + ' · ' + state
  })
  const extra = b.parts.filter((p) => !b.rank[pathFor(p)!])
  if (extra.length) rows.push('Parts · ' + extra.join(' + '))
  return rows.join('\n')
}
