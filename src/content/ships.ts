export interface ShipClassDef {
  id: string
  name: string
  tier: number
  hull: number
  crewMax: number
  cargo: number
  cannons: number
  movement: number
  price: number
}

export const SHIP_CLASSES: ShipClassDef[] = [
  { id: 'dinghy', name: 'Dinghy', tier: 1, hull: 20, crewMax: 8, cargo: 10, cannons: 0, movement: 4, price: 80 },
  { id: 'piragua', name: 'Piragua', tier: 1, hull: 28, crewMax: 16, cargo: 18, cannons: 2, movement: 5, price: 160 },
  { id: 'sloop', name: 'Sloop', tier: 2, hull: 45, crewMax: 40, cargo: 35, cannons: 8, movement: 5, price: 420 },
  { id: 'cutter', name: 'Cutter', tier: 2, hull: 40, crewMax: 35, cargo: 28, cannons: 6, movement: 6, price: 380 },
  { id: 'schooner', name: 'Schooner', tier: 2, hull: 55, crewMax: 50, cargo: 45, cannons: 10, movement: 5, price: 560 },
  { id: 'brigantine', name: 'Brigantine', tier: 3, hull: 70, crewMax: 80, cargo: 55, cannons: 14, movement: 4, price: 900 },
  { id: 'brig', name: 'Brig', tier: 3, hull: 80, crewMax: 100, cargo: 60, cannons: 16, movement: 4, price: 1100 },
  { id: 'fluyt', name: 'Fluyt', tier: 3, hull: 75, crewMax: 70, cargo: 110, cannons: 8, movement: 3, price: 1000 },
  { id: 'barque', name: 'Barque', tier: 3, hull: 85, crewMax: 90, cargo: 80, cannons: 12, movement: 4, price: 1200 },
  { id: 'merchantman', name: 'Merchantman', tier: 3, hull: 90, crewMax: 85, cargo: 120, cannons: 10, movement: 3, price: 1300 },
  { id: 'galleon', name: 'Galleon', tier: 4, hull: 130, crewMax: 160, cargo: 140, cannons: 28, movement: 3, price: 2400 },
  { id: 'frigate', name: 'Frigate', tier: 4, hull: 120, crewMax: 180, cargo: 70, cannons: 32, movement: 4, price: 2600 },
  { id: 'corvette', name: 'Corvette', tier: 4, hull: 100, crewMax: 140, cargo: 55, cannons: 24, movement: 5, price: 2100 },
  { id: 'west_indiaman', name: 'West Indiaman', tier: 4, hull: 140, crewMax: 120, cargo: 180, cannons: 18, movement: 3, price: 2800 },
  { id: 'man_o_war', name: "Man-o'-War", tier: 5, hull: 200, crewMax: 280, cargo: 90, cannons: 50, movement: 3, price: 5000 },
  { id: 'ship_of_the_line', name: 'Ship of the Line', tier: 5, hull: 240, crewMax: 350, cargo: 100, cannons: 74, movement: 2, price: 7000 },
]

export const SHIP_BY_ID = Object.fromEntries(SHIP_CLASSES.map((s) => [s.id, s])) as Record<
  string,
  ShipClassDef
>
