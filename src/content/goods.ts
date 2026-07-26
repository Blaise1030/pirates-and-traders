export interface GoodDef {
  id: string
  name: string
  basePrice: number
  contraband?: boolean
  unit: string
}

export const GOODS: GoodDef[] = [
  { id: 'sugar', name: 'Sugar', basePrice: 12, unit: 'crate' },
  { id: 'rum', name: 'Rum', basePrice: 18, unit: 'barrel' },
  { id: 'tobacco', name: 'Tobacco', basePrice: 16, unit: 'bale' },
  { id: 'coffee', name: 'Coffee', basePrice: 20, unit: 'sack' },
  { id: 'cotton', name: 'Cotton', basePrice: 10, unit: 'bale' },
  { id: 'indigo', name: 'Indigo', basePrice: 22, unit: 'cask' },
  { id: 'hardwood', name: 'Hardwood', basePrice: 14, unit: 'log' },
  { id: 'cordage', name: 'Cordage', basePrice: 9, unit: 'coil' },
  { id: 'tools', name: 'Tools', basePrice: 15, unit: 'crate' },
  { id: 'cloth', name: 'Cloth', basePrice: 11, unit: 'bolt' },
  { id: 'small_arms', name: 'Small Arms', basePrice: 28, unit: 'crate' },
  { id: 'gunpowder', name: 'Gunpowder', basePrice: 24, unit: 'keg' },
  { id: 'spices', name: 'Spices', basePrice: 32, unit: 'chest' },
  { id: 'silver', name: 'Silver', basePrice: 45, unit: 'ingot' },
  { id: 'smuggled_silk', name: 'Smuggled Silk', basePrice: 55, unit: 'bolt', contraband: true },
]

export const GOOD_BY_ID = Object.fromEntries(GOODS.map((g) => [g.id, g])) as Record<string, GoodDef>
