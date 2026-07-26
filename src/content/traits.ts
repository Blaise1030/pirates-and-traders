import type { Effect } from '../engine/effects'

export interface TraitDef {
  id: string
  name: string
  description: string
  incompatibleWith?: string[]
  modifiers?: {
    tradePriceMul?: number
    boardingBonus?: number
    gunneryBonus?: number
    moraleDrift?: number
    fameGainMul?: number
    notorietyGainMul?: number
    supplyDrainMul?: number
    diplomacyBonus?: number
    wageMul?: number
  }
  onGain?: Effect[]
}

export const TRAITS: TraitDef[] = [
  {
    id: 'ambitious',
    name: 'Ambitious',
    description: 'Fame comes easier; patience does not.',
    modifiers: { fameGainMul: 1.2, moraleDrift: -1 },
    incompatibleWith: ['content'],
  },
  {
    id: 'content',
    name: 'Content',
    description: 'Steady morale, quieter legend.',
    modifiers: { fameGainMul: 0.85, moraleDrift: 1 },
    incompatibleWith: ['ambitious'],
  },
  {
    id: 'silver_tongue',
    name: 'Silver Tongue',
    description: 'Merchants and governors listen longer.',
    modifiers: { tradePriceMul: 0.94, diplomacyBonus: 1 },
  },
  {
    id: 'iron_discipline',
    name: 'Iron Discipline',
    description: 'The lash keeps order — and resentment.',
    modifiers: { moraleDrift: 1, boardingBonus: 1, wageMul: 1.1 },
  },
  {
    id: 'sea_legs',
    name: 'Sea Legs',
    description: 'Born for salt air and rolling decks.',
    modifiers: { supplyDrainMul: 0.9 },
  },
  {
    id: 'bloodthirsty',
    name: 'Bloodthirsty',
    description: 'Boarding is sport; mercy is rare.',
    modifiers: { boardingBonus: 2, notorietyGainMul: 1.25 },
    incompatibleWith: ['merciful'],
  },
  {
    id: 'merciful',
    name: 'Merciful',
    description: 'Sparing foes softens your name.',
    modifiers: { notorietyGainMul: 0.8, fameGainMul: 1.1 },
    incompatibleWith: ['bloodthirsty'],
  },
  {
    id: 'sharp_trader',
    name: 'Sharp Trader',
    description: 'You smell a bargain before the ink dries.',
    modifiers: { tradePriceMul: 0.9 },
  },
  {
    id: 'marked_man',
    name: 'Marked Man',
    description: 'Hunters know your silhouette.',
    modifiers: { notorietyGainMul: 1.15 },
  },
  {
    id: 'pious',
    name: 'Pious',
    description: 'Church doors open a little wider.',
    modifiers: { diplomacyBonus: 1 },
  },
  {
    id: 'superstitious',
    name: 'Superstitious',
    description: 'Omens rule the deck.',
    modifiers: { moraleDrift: -1 },
  },
  {
    id: 'lucky',
    name: 'Lucky',
    description: 'Fortune smiles — until it doesn’t.',
    modifiers: { fameGainMul: 1.05 },
  },
]

export const TRAIT_BY_ID = Object.fromEntries(TRAITS.map((t) => [t.id, t])) as Record<
  string,
  TraitDef
>

export function traitModifiers(traitIds: string[]) {
  const mods = {
    tradePriceMul: 1,
    boardingBonus: 0,
    gunneryBonus: 0,
    moraleDrift: 0,
    fameGainMul: 1,
    notorietyGainMul: 1,
    supplyDrainMul: 1,
    diplomacyBonus: 0,
    wageMul: 1,
  }
  for (const id of traitIds) {
    const t = TRAIT_BY_ID[id]
    if (!t?.modifiers) continue
    const m = t.modifiers
    if (m.tradePriceMul) mods.tradePriceMul *= m.tradePriceMul
    if (m.boardingBonus) mods.boardingBonus += m.boardingBonus
    if (m.gunneryBonus) mods.gunneryBonus += m.gunneryBonus
    if (m.moraleDrift) mods.moraleDrift += m.moraleDrift
    if (m.fameGainMul) mods.fameGainMul *= m.fameGainMul
    if (m.notorietyGainMul) mods.notorietyGainMul *= m.notorietyGainMul
    if (m.supplyDrainMul) mods.supplyDrainMul *= m.supplyDrainMul
    if (m.diplomacyBonus) mods.diplomacyBonus += m.diplomacyBonus
    if (m.wageMul) mods.wageMul *= m.wageMul
  }
  return mods
}
