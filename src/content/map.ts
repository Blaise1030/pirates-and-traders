import { Direction, Orientation, defineHex, Grid, neighborOf } from 'honeycomb-grid'
import type { Axial, Terrain } from '../engine/types'
import { PORTS } from './ports'

export const MAP_WIDTH = 20
export const MAP_HEIGHT = 16
export const HEX_SIZE = 28

export const Tile = defineHex({
  dimensions: HEX_SIZE,
  orientation: Orientation.POINTY,
})

export type TileHex = InstanceType<typeof Tile>

const landSet = new Set<string>()
const shoalSet = new Set<string>()

function key(q: number, r: number): string {
  return `${q},${r}`
}

// Soft landmass silhouettes for Cuba / Hispaniola / Jamaica / Main
const landBlobs: Axial[] = [
  // Cuba-ish
  ...rectBlob(1, 2, 6, 2),
  // Jamaica-ish
  ...rectBlob(6, 6, 3, 2),
  // Hispaniola-ish
  ...rectBlob(10, 3, 4, 3),
  // Main / south
  ...rectBlob(9, 12, 8, 3),
  // Bahamas-ish dots
  { q: 8, r: 0 },
  { q: 9, r: 0 },
  { q: 10, r: 0 },
]

function rectBlob(q0: number, r0: number, w: number, h: number): Axial[] {
  const out: Axial[] = []
  for (let r = r0; r < r0 + h; r += 1) {
    for (let q = q0; q < q0 + w; q += 1) {
      out.push({ q, r })
    }
  }
  return out
}

for (const cell of landBlobs) {
  landSet.add(key(cell.q, cell.r))
}

// Shoals near some coasts
for (const port of PORTS) {
  shoalSet.add(key(port.q + 1, port.r))
  shoalSet.add(key(port.q, port.r - 1))
}

// Ports sit on coast hexes (sea-accessible)
for (const port of PORTS) {
  landSet.delete(key(port.q, port.r))
}

export function terrainAt(q: number, r: number): Terrain {
  if (q < 0 || r < 0 || q >= MAP_WIDTH || r >= MAP_HEIGHT) return 'land'
  const k = key(q, r)
  if (landSet.has(k)) return 'land'
  if (shoalSet.has(k)) return 'shoal'
  // Coast if adjacent to land
  const dirs = [
    Direction.E,
    Direction.NE,
    Direction.NW,
    Direction.W,
    Direction.SW,
    Direction.SE,
  ]
  const hex = new Tile({ q, r })
  for (const dir of dirs) {
    const n = neighborOf(hex, dir)
    if (landSet.has(key(n.q, n.r))) return 'coast'
  }
  return 'sea'
}

export function isPassable(q: number, r: number): boolean {
  const t = terrainAt(q, r)
  return t === 'sea' || t === 'coast' || t === 'shoal'
}

export function hexDistance(a: Axial, b: Axial): number {
  const aq = a.q
  const ar = a.r
  const as = -aq - ar
  const bq = b.q
  const br = b.r
  const bs = -bq - br
  return Math.max(Math.abs(aq - bq), Math.abs(ar - br), Math.abs(as - bs)) / 1
}

export function neighbors(hex: Axial): Axial[] {
  const h = new Tile({ q: hex.q, r: hex.r })
  const dirs = [
    Direction.E,
    Direction.NE,
    Direction.NW,
    Direction.W,
    Direction.SW,
    Direction.SE,
  ]
  return dirs
    .map((d) => {
      const n = neighborOf(h, d)
      return { q: n.q, r: n.r }
    })
    .filter((n) => isPassable(n.q, n.r))
}

export function createMapGrid(): Grid<TileHex> {
  // Build an axial rectangle explicitly so port q/r match rendered tiles.
  const hexes: TileHex[] = []
  for (let r = 0; r < MAP_HEIGHT; r += 1) {
    for (let q = 0; q < MAP_WIDTH; q += 1) {
      hexes.push(new Tile({ q, r }))
    }
  }
  return new Grid(Tile, hexes)
}

export function portAt(q: number, r: number) {
  return PORTS.find((p) => p.q === q && p.r === r)
}

export const DIRECTION_LABELS = [
  { id: 'ne', label: 'NE', dir: Direction.NE },
  { id: 'e', label: 'E', dir: Direction.E },
  { id: 'se', label: 'SE', dir: Direction.SE },
  { id: 'sw', label: 'SW', dir: Direction.SW },
  { id: 'w', label: 'W', dir: Direction.W },
  { id: 'nw', label: 'NW', dir: Direction.NW },
] as const
