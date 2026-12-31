export const weapons = ['Rockets', 'Arc gun', 'Wing guns', 'Torpedo'] as const
export const parts = ['Fuse', 'Coil', 'Gyro', 'Lens'] as const
export type Weapon = (typeof weapons)[number]
export type Part = (typeof parts)[number]
export type Card = Weapon | Part | 'Tune' | 'Repair' | 'Rapid fire'
export const planes = ['Kestrel', 'Manta', 'Needle', 'Atlas'] as const
export type Plane = (typeof planes)[number]
export const ranks = ['', 'I', 'II', 'III']
export const effects: Record<Weapon, string[]> = {
  Rockets: [
    'Fire a homing rocket',
    '1 → 2 seekers',
    '2 → 4 seekers',
    'Split on impact',
  ],
  'Arc gun': [
    'Zap 2 nearby targets',
    '1 → 2 jumps',
    '2 → 4 jumps',
    'Strike the first target again',
  ],
  'Wing guns': [
    'Shoot to both sides',
    'Add diagonal pairs',
    'Add rear coverage',
    'Rotate a ring of guns',
  ],
  Torpedo: [
    'Launch a heavy shot',
    'Pierce through enemies',
    '1 → 2 heavy shots',
    'Armor emits shockwaves',
  ],
}
const bonuses: Record<Exclude<Card, Weapon>, string> = {
  Fuse: '+25% blast radius',
  Coil: '+20% charge from kills',
  Gyro: '+15% firing rate',
  Lens: '+25% armor damage',
  Tune: '+8% main gun damage',
  Repair: 'Restore 1 hull',
  'Rapid fire': '+8% main gun speed',
}
export const isWeapon = (c: Card): c is Weapon => weapons.some((w) => w === c)
export const isPart = (c: Card): c is Part => parts.some((p) => p === c)
export function partner(w: Weapon) {
  return parts[weapons.indexOf(w)]
}
export function pathFor(c: Card) {
  return isWeapon(c) ? c : isPart(c) ? weapons[parts.indexOf(c)] : undefined
}

export class Build {
  rank: Record<Weapon, number> = {
    Rockets: 0,
    'Arc gun': 0,
    'Wing guns': 0,
    Torpedo: 0,
  }
  guns: Weapon[] = []
  parts: Part[] = []
  tuning = 0
  rapid = 0
  picks = 0
  hand: Card[] = []
  redrawn = false
  canRedraw = false
  constructor(private random: () => number) {}
  snapshot() {
    const { random, ...state } = this
    return state
  }
  evolved(w: Weapon) {
    return this.rank[w] === 3 && this.parts.includes(partner(w))
  }
  evolves(c: Card) {
    const w = pathFor(c)
    return (
      !!w &&
      (isWeapon(c)
        ? this.rank[w] === 2 && this.parts.includes(partner(w))
        : this.rank[w] === 3)
    )
  }
  conflict(c: Card) {
    if (isPart(c) && this.parts.length === 1)
      return this.guns.some(
        (w) => partner(w) !== c && !this.parts.includes(partner(w)),
      )
    if (isWeapon(c) && !this.rank[c] && this.guns.length === 1)
      return this.parts.some(
        (p) => p !== partner(c) && p !== partner(this.guns[0]),
      )
    return false
  }
  effect(c: Card) {
    if (!isWeapon(c)) return bonuses[c]
    return effects[c][this.rank[c]]
  }
  // Enumerate valid triples so a redraw always changes at least one card.
  deal(hurt: boolean) {
    const old = this.hand
    if (this.picks >= 8 || (old.length && !this.canRedraw)) return
    const pool: Card[] = weapons.filter(
      (w) => this.rank[w] < 3 && (this.rank[w] || this.guns.length < 2),
    )
    if (this.picks) {
      if (this.parts.length < 2)
        pool.push(
          ...parts.filter(
            (p) =>
              !this.parts.includes(p) &&
              (p !== 'Fuse' ||
                this.rank.Rockets > 0 ||
                this.evolved('Torpedo')),
          ),
        )
      if (hurt) pool.push('Repair')
      if (pool.length <= 3 || old.length) pool.push('Tune')
      // At full hull the last rank can be the only legal equipment left.
      if (pool.length < 3) pool.push('Rapid fire')
    }
    const required =
      this.parts.length < 2
        ? this.guns
            .filter(
              (w) => this.rank[w] >= 2 && !this.parts.includes(partner(w)),
            )
            .map(partner)
        : []
    const upgrade = this.guns.filter((w) => this.rank[w] < 3)
    const hands: Card[][] = []
    for (let i = 0; i < pool.length; i++)
      for (let j = i + 1; j < pool.length; j++)
        for (let k = j + 1; k < pool.length; k++) {
          const h = [pool[i], pool[j], pool[k]]
          if (!required.every((p) => h.includes(p))) continue
          if (upgrade.length && !upgrade.some((w) => h.includes(w))) continue
          if (h.every((c) => old.includes(c))) continue
          hands.push(h)
        }
    if (!hands.length) {
      this.canRedraw = false
      return
    }
    if (old.length) this.redrawn = true
    this.canRedraw = !this.redrawn && hands.length > 1
    this.hand = hands[Math.floor(this.random() * hands.length)]
  }
  pick(c: Card) {
    if (!this.hand.includes(c)) return false
    if (isWeapon(c)) {
      if (!this.rank[c]) this.guns.push(c)
      this.rank[c]++
    } else if (isPart(c)) this.parts.push(c)
    else if (c === 'Tune') this.tuning++
    else if (c === 'Rapid fire') this.rapid++
    this.picks++
    this.hand = []
    return true
  }
}
