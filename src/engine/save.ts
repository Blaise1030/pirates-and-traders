import { get, set, del } from 'idb-keyval'
import { z } from 'zod'
import type { GameState, LegacyEntry } from './types'

const SAVE_KEY = 'pirates-traders-save-v1'
const LEGACY_KEY = 'pirates-traders-legacy-v1'

const gameStateSchema = z.object({
  version: z.literal(1),
  seed: z.string(),
  week: z.number(),
  year: z.number(),
  monthIndex: z.number(),
  gold: z.number(),
  morale: z.number(),
  sharePlunder: z.boolean(),
  captain: z.object({
    name: z.string(),
    gender: z.enum(['male', 'female', 'other']),
    appearance: z.enum(['weathered', 'dashing', 'scholarly', 'fierce']),
    backgroundId: z.string(),
    age: z.number(),
    skills: z.object({
      navigation: z.number(),
      gunnery: z.number(),
      boarding: z.number(),
      commerce: z.number(),
      diplomacy: z.number(),
      leadership: z.number(),
    }),
    traitIds: z.array(z.string()),
    fame: z.number(),
    notoriety: z.number(),
    reputation: z.object({
      spain: z.number(),
      britain: z.number(),
      france: z.number(),
      netherlands: z.number(),
    }),
  }),
  ship: z.object({
    classId: z.string(),
    name: z.string(),
    hull: z.number(),
    hullMax: z.number(),
    crew: z.number(),
    crewMax: z.number(),
    cargo: z.record(z.string(), z.number()),
    cargoMax: z.number(),
    cannons: z.number(),
    food: z.number(),
    water: z.number(),
    movementMax: z.number(),
    movementLeft: z.number(),
  }),
  officers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      role: z.string(),
      loyalty: z.number(),
      bonusSkill: z
        .enum(['navigation', 'gunnery', 'boarding', 'commerce', 'diplomacy', 'leadership'])
        .optional(),
      bonusAmount: z.number().optional(),
    }),
  ),
  location: z.union([
    z.object({ kind: z.literal('sea'), hex: z.object({ q: z.number(), r: z.number() }) }),
    z.object({ kind: z.literal('port'), portId: z.string() }),
  ]),
  activeQuests: z.array(
    z.object({
      questId: z.string(),
      step: z.number(),
      flags: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])),
    }),
  ),
  completedQuestIds: z.array(z.string()),
  flags: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])),
  portStocks: z.record(z.string(), z.record(z.string(), z.number())),
  marketShocks: z.array(
    z.object({
      portId: z.string(),
      goodId: z.string(),
      priceMul: z.number(),
      weeksLeft: z.number(),
    }),
  ),
  wars: z.array(
    z.object({
      a: z.enum(['spain', 'britain', 'france', 'netherlands']),
      b: z.enum(['spain', 'britain', 'france', 'netherlands']),
    }),
  ),
  log: z.array(
    z.object({
      id: z.string(),
      week: z.number(),
      text: z.string(),
      tone: z.enum(['neutral', 'good', 'bad', 'story']).optional(),
    }),
  ),
  pendingChoice: z
    .object({
      id: z.string(),
      title: z.string(),
      body: z.string(),
      source: z.enum(['event', 'quest', 'combat_prize', 'system']),
      options: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          hint: z.string().optional(),
        }),
      ),
      payload: z.record(z.string(), z.unknown()).optional(),
    })
    .nullable(),
  combat: z
    .object({
      foeName: z.string(),
      foeShipClassId: z.string(),
      foeHull: z.number(),
      foeHullMax: z.number(),
      foeCrew: z.number(),
      foeCannons: z.number(),
      goldReward: z.number(),
      cargoReward: z.record(z.string(), z.number()),
      canCapture: z.boolean(),
      log: z.array(z.string()),
    })
    .nullable(),
  ending: z.enum(['sunk', 'executed', 'mutiny', 'old_age', 'starvation']).nullable(),
  weeksAtSea: z.number(),
  rumoursHeard: z.array(z.string()),
})

const legacySchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    backgroundId: z.string(),
    ending: z.enum(['sunk', 'executed', 'mutiny', 'old_age', 'starvation']),
    fame: z.number(),
    gold: z.number(),
    age: z.number(),
    weeksLived: z.number(),
    yearDied: z.number(),
    notable: z.string(),
    createdAt: z.number(),
  }),
)

export async function saveGame(state: GameState): Promise<void> {
  await set(SAVE_KEY, state)
}

export async function loadGame(): Promise<GameState | null> {
  const raw = await get(SAVE_KEY)
  if (!raw) return null
  const parsed = gameStateSchema.safeParse(raw)
  if (!parsed.success) {
    console.warn('Save invalid', parsed.error)
    return null
  }
  return parsed.data as GameState
}

export async function clearSave(): Promise<void> {
  await del(SAVE_KEY)
}

export async function loadLegacy(): Promise<LegacyEntry[]> {
  const raw = await get(LEGACY_KEY)
  if (!raw) return []
  const parsed = legacySchema.safeParse(raw)
  return parsed.success ? parsed.data : []
}

export async function appendLegacy(entry: LegacyEntry): Promise<LegacyEntry[]> {
  const list = await loadLegacy()
  list.unshift(entry)
  if (list.length > 40) list.length = 40
  await set(LEGACY_KEY, list)
  return list
}
