import type { GameState, NationId, SkillId } from './types'

export type Effect =
  | { op: 'add_gold'; amount: number }
  | { op: 'add_fame'; amount: number }
  | { op: 'add_notoriety'; amount: number }
  | { op: 'add_morale'; amount: number }
  | { op: 'add_food'; amount: number }
  | { op: 'add_water'; amount: number }
  | { op: 'add_hull'; amount: number }
  | { op: 'add_crew'; amount: number }
  | { op: 'add_reputation'; nation: NationId; amount: number }
  | { op: 'add_skill'; skill: SkillId; amount: number }
  | { op: 'add_trait'; traitId: string }
  | { op: 'remove_trait'; traitId: string }
  | { op: 'add_cargo'; goodId: string; amount: number }
  | { op: 'set_flag'; key: string; value: boolean | number | string }
  | { op: 'log'; text: string; tone?: 'neutral' | 'good' | 'bad' | 'story' }
  | { op: 'market_shock'; portId: string; goodId: string; priceMul: number; weeks: number }
  | { op: 'start_quest'; questId: string }
  | { op: 'advance_quest'; questId: string }
  | { op: 'complete_quest'; questId: string }
  | { op: 'end'; kind: GameState['ending'] }

export function cargoUsed(cargo: Record<string, number>): number {
  return Object.values(cargo).reduce((sum, n) => sum + n, 0)
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

let logSeq = 0

export function pushLog(
  state: GameState,
  text: string,
  tone: 'neutral' | 'good' | 'bad' | 'story' = 'neutral',
): void {
  logSeq += 1
  state.log.unshift({
    id: `log-${state.week}-${logSeq}`,
    week: state.week,
    text,
    tone,
  })
  if (state.log.length > 80) state.log.length = 80
}

export function applyEffects(state: GameState, effects: Effect[]): void {
  for (const effect of effects) {
    switch (effect.op) {
      case 'add_gold':
        state.gold = Math.max(0, state.gold + effect.amount)
        break
      case 'add_fame':
        state.captain.fame = Math.max(0, state.captain.fame + effect.amount)
        break
      case 'add_notoriety':
        state.captain.notoriety = clamp(state.captain.notoriety + effect.amount, 0, 100)
        break
      case 'add_morale':
        state.morale = clamp(state.morale + effect.amount, 0, 100)
        break
      case 'add_food':
        state.ship.food = Math.max(0, state.ship.food + effect.amount)
        break
      case 'add_water':
        state.ship.water = Math.max(0, state.ship.water + effect.amount)
        break
      case 'add_hull':
        state.ship.hull = clamp(state.ship.hull + effect.amount, 0, state.ship.hullMax)
        break
      case 'add_crew':
        state.ship.crew = clamp(state.ship.crew + effect.amount, 0, state.ship.crewMax)
        break
      case 'add_reputation':
        state.captain.reputation[effect.nation] = clamp(
          state.captain.reputation[effect.nation] + effect.amount,
          -100,
          100,
        )
        break
      case 'add_skill':
        state.captain.skills[effect.skill] = clamp(
          state.captain.skills[effect.skill] + effect.amount,
          1,
          10,
        )
        break
      case 'add_trait':
        if (!state.captain.traitIds.includes(effect.traitId)) {
          state.captain.traitIds.push(effect.traitId)
        }
        break
      case 'remove_trait':
        state.captain.traitIds = state.captain.traitIds.filter((t) => t !== effect.traitId)
        break
      case 'add_cargo': {
        const next = (state.ship.cargo[effect.goodId] ?? 0) + effect.amount
        if (next <= 0) {
          delete state.ship.cargo[effect.goodId]
        } else {
          const used = cargoUsed(state.ship.cargo) - (state.ship.cargo[effect.goodId] ?? 0)
          const room = state.ship.cargoMax - used
          state.ship.cargo[effect.goodId] = Math.min(next, room)
        }
        break
      }
      case 'set_flag':
        state.flags[effect.key] = effect.value
        break
      case 'log':
        pushLog(state, effect.text, effect.tone)
        break
      case 'market_shock':
        state.marketShocks.push({
          portId: effect.portId,
          goodId: effect.goodId,
          priceMul: effect.priceMul,
          weeksLeft: effect.weeks,
        })
        break
      case 'start_quest': {
        if (
          !state.activeQuests.some((q) => q.questId === effect.questId) &&
          !state.completedQuestIds.includes(effect.questId)
        ) {
          state.activeQuests.push({ questId: effect.questId, step: 0, flags: {} })
        }
        break
      }
      case 'advance_quest': {
        const q = state.activeQuests.find((x) => x.questId === effect.questId)
        if (q) q.step += 1
        break
      }
      case 'complete_quest': {
        state.activeQuests = state.activeQuests.filter((q) => q.questId !== effect.questId)
        if (!state.completedQuestIds.includes(effect.questId)) {
          state.completedQuestIds.push(effect.questId)
        }
        break
      }
      case 'end':
        state.ending = effect.kind
        break
      default:
        break
    }
  }
}
