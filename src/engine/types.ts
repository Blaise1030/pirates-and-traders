export type NationId = 'spain' | 'britain' | 'france' | 'netherlands'
export type Terrain = 'sea' | 'coast' | 'shoal' | 'land'
export type SkillId =
  | 'navigation'
  | 'gunnery'
  | 'boarding'
  | 'commerce'
  | 'diplomacy'
  | 'leadership'
export type Gender = 'male' | 'female' | 'other'
export type AppearanceId = 'weathered' | 'dashing' | 'scholarly' | 'fierce'

export type EndingKind =
  | 'sunk'
  | 'executed'
  | 'mutiny'
  | 'old_age'
  | 'starvation'

export interface Axial {
  q: number
  r: number
}

export interface Skills {
  navigation: number
  gunnery: number
  boarding: number
  commerce: number
  diplomacy: number
  leadership: number
}

export interface Officer {
  id: string
  name: string
  role: string
  loyalty: number
  bonusSkill?: SkillId
  bonusAmount?: number
}

export interface CargoHold {
  [goodId: string]: number
}

export interface ShipState {
  classId: string
  name: string
  hull: number
  hullMax: number
  crew: number
  crewMax: number
  cargo: CargoHold
  cargoMax: number
  cannons: number
  food: number
  water: number
  movementMax: number
  movementLeft: number
}

export interface CaptainState {
  name: string
  gender: Gender
  appearance: AppearanceId
  backgroundId: string
  age: number
  skills: Skills
  traitIds: string[]
  fame: number
  notoriety: number
  reputation: Record<NationId, number>
}

export interface QuestProgress {
  questId: string
  step: number
  flags: Record<string, boolean | number | string>
}

export interface MarketShock {
  portId: string
  goodId: string
  priceMul: number
  weeksLeft: number
}

export interface PortStock {
  [goodId: string]: number
}

export interface WarPair {
  a: NationId
  b: NationId
}

export interface LogEntry {
  id: string
  week: number
  text: string
  tone?: 'neutral' | 'good' | 'bad' | 'story'
}

export interface ChoiceOption {
  id: string
  label: string
  hint?: string
}

export interface PendingChoice {
  id: string
  title: string
  body: string
  source: 'event' | 'quest' | 'combat_prize' | 'system'
  options: ChoiceOption[]
  payload?: Record<string, unknown>
}

export interface CombatState {
  foeName: string
  foeShipClassId: string
  foeHull: number
  foeHullMax: number
  foeCrew: number
  foeCannons: number
  goldReward: number
  cargoReward: CargoHold
  canCapture: boolean
  log: string[]
}

export type LocationState =
  | { kind: 'sea'; hex: Axial }
  | { kind: 'port'; portId: string }

export interface GameState {
  version: 1
  seed: string
  week: number
  year: number
  monthIndex: number
  gold: number
  morale: number
  sharePlunder: boolean
  captain: CaptainState
  ship: ShipState
  officers: Officer[]
  location: LocationState
  activeQuests: QuestProgress[]
  completedQuestIds: string[]
  flags: Record<string, boolean | number | string>
  portStocks: Record<string, PortStock>
  marketShocks: MarketShock[]
  wars: WarPair[]
  log: LogEntry[]
  pendingChoice: PendingChoice | null
  combat: CombatState | null
  ending: EndingKind | null
  weeksAtSea: number
  rumoursHeard: string[]
}

export interface LegacyEntry {
  id: string
  name: string
  backgroundId: string
  ending: EndingKind
  fame: number
  gold: number
  age: number
  weeksLived: number
  yearDied: number
  notable: string
  createdAt: number
}

export interface CreateCaptainInput {
  name: string
  gender: Gender
  appearance: AppearanceId
  backgroundId: string
  seed?: string
}
