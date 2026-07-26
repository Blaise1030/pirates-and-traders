import type { Skills } from '../engine/types'

export interface BackgroundDef {
  id: string
  name: string
  blurb: string
  startingAge: number
  startingGold: number
  shipClassId: string
  shipName: string
  crew: number
  food: number
  water: number
  skills: Skills
  traitIds: string[]
  startPortId: string
  cargo?: Record<string, number>
  fame?: number
  notoriety?: number
  reputationBias?: Partial<Record<'spain' | 'britain' | 'france' | 'netherlands', number>>
}

export const BACKGROUNDS: BackgroundDef[] = [
  {
    id: 'apprentice',
    name: 'Apprentice',
    blurb: 'Young, hungry, and light on coin — the sea is your school.',
    startingAge: 19,
    startingGold: 180,
    shipClassId: 'sloop',
    shipName: 'Eager Gull',
    crew: 22,
    food: 40,
    water: 40,
    skills: {
      navigation: 3,
      gunnery: 2,
      boarding: 2,
      commerce: 3,
      diplomacy: 3,
      leadership: 3,
    },
    traitIds: ['ambitious', 'lucky'],
    startPortId: 'port_royal',
  },
  {
    id: 'midshipman',
    name: 'Midshipman',
    blurb: 'Navy drill still rings in your ears. Gunnery is second nature.',
    startingAge: 23,
    startingGold: 220,
    shipClassId: 'cutter',
    shipName: 'HMS Sparrow',
    crew: 28,
    food: 45,
    water: 45,
    skills: {
      navigation: 4,
      gunnery: 5,
      boarding: 3,
      commerce: 2,
      diplomacy: 3,
      leadership: 4,
    },
    traitIds: ['iron_discipline', 'sea_legs'],
    startPortId: 'kingston',
    fame: 5,
    reputationBias: { britain: 20, spain: -5 },
  },
  {
    id: 'pirate',
    name: 'Pirate',
    blurb: 'Black flag, red reputation. Boarding is your handshake.',
    startingAge: 27,
    startingGold: 160,
    shipClassId: 'schooner',
    shipName: 'Night Wind',
    crew: 36,
    food: 50,
    water: 50,
    skills: {
      navigation: 3,
      gunnery: 3,
      boarding: 5,
      commerce: 2,
      diplomacy: 1,
      leadership: 4,
    },
    traitIds: ['bloodthirsty', 'marked_man'],
    startPortId: 'tortuga',
    notoriety: 25,
    fame: 8,
    reputationBias: { britain: -20, spain: -20, france: -10 },
  },
  {
    id: 'smuggler',
    name: 'Smuggler',
    blurb: 'Quiet coves, quieter ledgers. Contraband pays the bills.',
    startingAge: 26,
    startingGold: 240,
    shipClassId: 'schooner',
    shipName: 'Fog Runner',
    crew: 30,
    food: 45,
    water: 45,
    skills: {
      navigation: 4,
      gunnery: 2,
      boarding: 2,
      commerce: 5,
      diplomacy: 3,
      leadership: 3,
    },
    traitIds: ['sharp_trader', 'silver_tongue'],
    startPortId: 'nassau',
    cargo: { smuggled_silk: 4, rum: 6 },
    notoriety: 10,
  },
  {
    id: 'merchant_son',
    name: 'Son of a Merchant',
    blurb: 'Family coin and a fat hold. Prove you can keep both.',
    startingAge: 24,
    startingGold: 420,
    shipClassId: 'fluyt',
    shipName: 'Golden Ledger',
    crew: 40,
    food: 70,
    water: 70,
    skills: {
      navigation: 3,
      gunnery: 2,
      boarding: 1,
      commerce: 5,
      diplomacy: 4,
      leadership: 3,
    },
    traitIds: ['sharp_trader', 'content'],
    startPortId: 'havana',
    cargo: { sugar: 20, cloth: 10 },
    fame: 3,
    reputationBias: { spain: 15, netherlands: 10 },
  },
]

export const BACKGROUND_BY_ID = Object.fromEntries(BACKGROUNDS.map((b) => [b.id, b])) as Record<
  string,
  BackgroundDef
>
