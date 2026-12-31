// Seconds are local to each leg. Lanes mark formation centres or solo craft.
// The final minute is a target. Breakwater can fight into overtime.
export const legs = [
  'Pearl Shoals',
  'Squall Pass',
  'Jade Lagoon',
  'Sunset Strait',
  'Breakwater',
]
export const DURATION = legs.length * 3600
export const BOSS_START = 4 * 3600
export const RESCUE_TICKS = 42
export const RING = 40
export const PETREL_HP = 280
export const cargo = ['shield', 'bomb'] as const
export type Cargo = (typeof cargo)[number]
export type Pattern =
  | 'sweeper'
  | 'pair'
  | 'rotor'
  | 'barge'
  | 'layer'
  | 'train'
  | 'v'
  | 'left'
  | 'right'
  | 'trio'
  | 'sniper'
  | 'supply'
  | 'pilot'
  | 'petrel'
export type Order = [second: number, pattern: Pattern, ...lanes: number[]]
// Chain time stops when the sky is clear during a scheduled break.
export function isBreak(tick: number) {
  const second = tick / 60
  return (
    (second >= 6 && second < 7) ||
    (second >= 101 && second < 120) ||
    (second < 240 && second % 30 >= 24)
  )
}

const script: Order[][] = [
  // Pearl Shoals
  [
    [0, 'v', 180],
    [2, 'v', 100],
    [4, 'v', 260],
    [7, 'sniper', 85],
    [9, 'sniper', 265],
    [11, 'supply', 180],
    [13, 'v', 94],
    [14, 'sniper', 285],
    [15, 'v', 246],
    [17, 'v', 154],
    [19, 'v', 270],
    [20, 'pilot', 114],
    [21, 'sniper', 255],
    [23, 'v', 130],
    [30, 'v', 180],
    [32, 'sniper', 70, 290],
    [33, 'v', 180],
    [35, 'left', 240],
    [37, 'right', 120],
    [39, 'sniper', 180],
    [41, 'supply', 265],
    [42, 'v', 94],
    [44, 'v', 262],
    [46, 'sniper', 84],
    [47, 'right', 110],
    [49, 'left', 245],
    [51, 'sniper', 275],
    [52, 'v', 154],
    [54, 'v', 230],
  ],
  // Squall Pass
  [
    [0, 'trio', 86, 274],
    [2, 'v', 180],
    [4, 'sniper', 94],
    [5, 'left', 235],
    [7, 'sniper', 265],
    [8, 'right', 115],
    [10, 'supply', 100],
    [11, 'v', 260],
    [13, 'v', 100],
    [14, 'sniper', 275],
    [16, 'trio', 85, 250],
    [18, 'v', 180],
    [20, 'sniper', 65, 295],
    [21, 'right', 148],
    [23, 'left', 214],
    [24, 'v', 180],
    [30, 'supply', 180],
    [31, 'trio', 80, 280],
    [33, 'sniper', 180],
    [34, 'v', 113],
    [35, 'v', 255],
    [41, 'petrel', 180],
  ],
  // Jade Lagoon
  [
    [0, 'right', 110],
    [1, 'left', 250],
    [3, 'trio', 90, 270],
    [4, 'sniper', 180],
    [6, 'v', 235],
    [8, 'v', 116],
    [9, 'pilot', 258],
    [10, 'sniper', 74],
    [12, 'left', 156],
    [15, 'supply', 262],
    [16, 'v', 100],
    [18, 'v', 265],
    [19, 'sniper', 110, 245],
    [21, 'trio', 65, 285],
    [22, 'v', 180],
    [24, 'right', 125],
    [30, 'sniper', 58, 302],
    [31, 'v', 180],
    [33, 'trio', 104, 256],
    [35, 'left', 220],
    [36, 'sniper', 88],
    [37, 'v', 254],
    [39, 'right', 116],
    [40, 'supply', 135],
    [42, 'trio', 62, 298],
    [43, 'v', 180],
    [45, 'sniper', 245],
    [46, 'left', 170],
    [48, 'v', 96],
    [49, 'v', 270],
    [51, 'sniper', 75, 285],
    [52, 'trio', 102, 258],
    [54, 'v', 180],
  ],
  // Sunset Strait
  [
    [0, 'v', 98, 262],
    [2, 'sniper', 178],
    [3, 'trio', 72, 288],
    [5, 'left', 200],
    [6, 'sniper', 96],
    [7, 'right', 125],
    [9, 'supply', 224],
    [10, 'v', 132],
    [12, 'sniper', 50, 310],
    [13, 'v', 180],
    [15, 'left', 235],
    [16, 'right', 110],
    [18, 'pilot', 168],
    [19, 'trio', 60, 300],
    [21, 'sniper', 265],
    [23, 'v', 96],
    [30, 'v', 180],
    [31, 'sniper', 76, 288],
    [33, 'v', 94, 266],
    [35, 'supply', 96],
    [36, 'left', 238],
    [38, 'right', 116],
    [39, 'sniper', 270],
    [40, 'trio', 68, 224],
    [42, 'v', 180],
    [43, 'sniper', 65],
    [44, 'v', 265],
    [46, 'trio', 92, 268],
    [47, 'sniper', 180],
    [48, 'right', 130],
    [50, 'left', 228],
    [51, 'sniper', 75, 285],
    [53, 'v', 180],
    [54, 'trio', 66, 294],
  ],
]
export const waves = script.flatMap((orders, leg) =>
  orders.flatMap(([second, pattern, ...lanes]) =>
    lanes.map((x) => ({ tick: leg * 3600 + second * 60, pattern, x })),
  ),
)
