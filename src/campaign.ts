import { waves, type Order } from './atolls'

export const routes = [
  { name: 'Sunlit Atolls', boss: 'Outrider', hp: 1080 },
  { name: 'Coral Run', boss: 'Riptide', hp: 900 },
  { name: 'Beacon Bay', boss: 'Breakwater', hp: 1440 },
  { name: 'Copper Pass', boss: 'Longshot', hp: 760 },
  { name: 'Iron Gorge', boss: 'Boxcar', hp: 920 },
  { name: 'Brass Canyon', boss: 'Switchback', hp: 1560 },
]
export const canyonLegs = [
  'Windcut Mesa',
  'Red River',
  'Foundry Bend',
  'High Trestle',
]

// Half-minute formations. Mirror alternate passes and reserve the last
// seconds for the formation to exit before each draft.
const formations: Record<string, Order[]> = {
  surf: [
    [0, 'barge', 180],
    [5, 'v', 100],
    [7, 'v', 255],
    [10, 'supply', 145],
    [12, 'barge', 87],
    [15, 'right', 105],
    [18, 'sniper', 278],
    [21, 'trio', 92, 250],
    [23, 'v', 180],
  ],
  tide: [
    [0, 'left', 246],
    [2, 'right', 114],
    [4, 'sniper', 180],
    [6, 'trio', 75, 285],
    [9, 'supply', 250],
    [11, 'barge', 242],
    [13, 'v', 105],
    [16, 'sniper', 84],
    [18, 'trio', 235],
    [20, 'barge', 170],
    [23, 'v', 240],
  ],
  reef: [
    [0, 'sniper', 80, 280],
    [1, 'v', 180],
    [4, 'left', 224],
    [6, 'barge', 115],
    [8, 'trio', 264],
    [10, 'supply', 180],
    [12, 'right', 105],
    [14, 'v', 184],
    [16, 'barge', 264],
    [18, 'sniper', 95],
    [20, 'v', 155],
    [23, 'trio', 85, 275],
  ],
  gate: [
    [0, 'barge', 84, 276],
    [3, 'v', 180],
    [6, 'right', 110],
    [8, 'sniper', 250],
    [10, 'supply', 95],
    [12, 'trio', 98, 264],
    [14, 'v', 180],
    [16, 'sniper', 62, 298],
    [18, 'barge', 180],
    [20, 'right', 110],
    [23, 'left', 240],
  ],
  dust: [
    [0, 'layer', 94],
    [4, 'layer', 260],
    [8, 'v', 180],
    [10, 'supply', 100],
    [12, 'trio', 240],
    [14, 'layer', 180],
    [17, 'v', 267],
    [19, 'right', 100],
    [22, 'sniper', 265],
  ],
  freight: [
    [0, 'train', 56],
    [6, 'v', 240],
    [8, 'sniper', 91],
    [10, 'supply', 230],
    [12, 'layer', 140],
    [15, 'right', 115],
    [17, 'train', 305],
    [20, 'v', 180],
    [23, 'trio', 84, 278],
  ],
  ore: [
    [0, 'layer', 100, 265],
    [3, 'v', 180],
    [6, 'barge', 240],
    [9, 'supply', 100],
    [11, 'left', 245],
    [13, 'train', 50],
    [15, 'sniper', 278],
    [18, 'trio', 90, 260],
    [20, 'layer', 175],
    [22, 'v', 265],
  ],
  bridge: [
    [0, 'train', 310],
    [2, 'trio', 80, 275],
    [4, 'layer', 180],
    [6, 'sniper', 84],
    [9, 'supply', 250],
    [11, 'v', 100, 260],
    [14, 'barge', 90],
    [16, 'layer', 250],
    [18, 'right', 124],
    [20, 'train', 52],
    [23, 'v', 180],
  ],
  express: [
    [0, 'layer', 80],
    [1, 'train', 310],
    [4, 'v', 240],
    [6, 'sniper', 90, 260],
    [8, 'v', 180],
    [10, 'supply', 110],
    [12, 'layer', 104, 256],
    [15, 'barge', 180],
    [17, 'left', 230],
    [19, 'train', 50],
    [21, 'trio', 110, 270],
    [23, 'v', 180],
  ],
  petrel: [
    [0, 'supply', 180],
    [1, 'trio', 85, 275],
    [3, 'sniper', 180],
    [5, 'v', 108, 252],
    [11, 'petrel', 180],
  ],
}
const scripts = [
  'surf tide reef petrel tide surf reef gate',
  'tide gate reef petrel gate tide gate reef',
  'dust freight dust petrel freight tide dust ore',
  'freight ore tide petrel bridge freight ore bridge',
  'ore bridge express petrel gate express bridge express',
]
export const schedules = [
  waves,
  ...scripts.map((script, index) =>
    script.split(' ').flatMap((name, i) => {
      const orders = [...formations[name]]
      if (i === 0 || i === 4 || i === 6)
        orders.push([
          i === 4 ? 8 : 18,
          'pilot',
          [99, 140, 220, 263, 180][(index + i) % 5],
        ])
      return orders
        .sort((a, b) => a[0] - b[0])
        .flatMap(([second, pattern, ...lanes]) =>
          lanes.map((x) => ({
            tick: i * 1800 + second * 60,
            pattern,
            x: (i + index) % 2 ? 360 - x : x,
          })),
        )
    }),
  ),
]
