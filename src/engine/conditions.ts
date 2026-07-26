import type { GameState, NationId } from './types'

export type Condition =
  | { op: 'true' }
  | { op: 'flag'; key: string; equals?: boolean | number | string; exists?: boolean }
  | { op: 'gold_gte'; amount: number }
  | { op: 'fame_gte'; amount: number }
  | { op: 'notoriety_gte'; amount: number }
  | { op: 'notoriety_lte'; amount: number }
  | { op: 'morale_gte'; amount: number }
  | { op: 'has_trait'; traitId: string }
  | { op: 'has_cargo'; goodId: string; amount?: number }
  | { op: 'at_port'; portId?: string }
  | { op: 'at_sea' }
  | { op: 'reputation_gte'; nation: NationId; amount: number }
  | { op: 'reputation_lte'; nation: NationId; amount: number }
  | { op: 'quest_active'; questId: string; step?: number }
  | { op: 'quest_complete'; questId: string }
  | { op: 'quest_not_started'; questId: string }
  | { op: 'background'; backgroundId: string }
  | { op: 'week_gte'; week: number }
  | { op: 'and'; of: Condition[] }
  | { op: 'or'; of: Condition[] }
  | { op: 'not'; of: Condition }

export function checkCondition(state: GameState, condition: Condition): boolean {
  switch (condition.op) {
    case 'true':
      return true
    case 'flag': {
      const value = state.flags[condition.key]
      if (condition.exists !== undefined) return (value !== undefined) === condition.exists
      if (condition.equals !== undefined) return value === condition.equals
      return value !== undefined && value !== false && value !== 0
    }
    case 'gold_gte':
      return state.gold >= condition.amount
    case 'fame_gte':
      return state.captain.fame >= condition.amount
    case 'notoriety_gte':
      return state.captain.notoriety >= condition.amount
    case 'notoriety_lte':
      return state.captain.notoriety <= condition.amount
    case 'morale_gte':
      return state.morale >= condition.amount
    case 'has_trait':
      return state.captain.traitIds.includes(condition.traitId)
    case 'has_cargo':
      return (state.ship.cargo[condition.goodId] ?? 0) >= (condition.amount ?? 1)
    case 'at_port':
      if (state.location.kind !== 'port') return false
      return condition.portId ? state.location.portId === condition.portId : true
    case 'at_sea':
      return state.location.kind === 'sea'
    case 'reputation_gte':
      return state.captain.reputation[condition.nation] >= condition.amount
    case 'reputation_lte':
      return state.captain.reputation[condition.nation] <= condition.amount
    case 'quest_active': {
      const q = state.activeQuests.find((x) => x.questId === condition.questId)
      if (!q) return false
      return condition.step === undefined ? true : q.step === condition.step
    }
    case 'quest_complete':
      return state.completedQuestIds.includes(condition.questId)
    case 'quest_not_started':
      return (
        !state.completedQuestIds.includes(condition.questId) &&
        !state.activeQuests.some((q) => q.questId === condition.questId)
      )
    case 'background':
      return state.captain.backgroundId === condition.backgroundId
    case 'week_gte':
      return state.week >= condition.week
    case 'and':
      return condition.of.every((c) => checkCondition(state, c))
    case 'or':
      return condition.of.some((c) => checkCondition(state, c))
    case 'not':
      return !checkCondition(state, condition.of)
    default:
      return false
  }
}
